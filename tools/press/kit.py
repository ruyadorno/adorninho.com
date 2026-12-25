"""
The rest of the press kit: what is not a picture taken from the running game.

    python3 tools/press/kit.py <checkout of ruyadorno/fuga-de-adorninho> <folder with the logos> <the trailer, an mp4>

The logo folder holds adorninho-logo and adorninho-logo-small, each as .png and .svg. Everything is
written to site/press/: the kit's own files into adorninhos-escape-press-kit/, and the smaller
pictures the page itself shows into img/. Run tools/press/shots.cjs first: the page's small
pictures of the phone and of the clips are made from what it takes. Needs Pillow and ffmpeg.
"""
import os
import shutil
import subprocess
import sys

from PIL import Image

GAME, LOGOS, TRAILER = sys.argv[1], sys.argv[2], sys.argv[3]
PRESS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'site', 'press')
KIT = os.path.join(PRESS, 'adorninhos-escape-press-kit')
IMG = os.path.join(PRESS, 'img')
PUBLIC = os.path.join(GAME, 'public')
LANGS = ('en', 'pt', 'fr')

README = """ADORNINHO'S ESCAPE: PRESS KIT

The facts, the game in a paragraph (English, Portuguese and French) and whom to write to:
https://adorninho.com/press/

Play the game: https://ruyadorno.com/fuga-de-adorninho/

screenshots/  The play view, 960 pixels square (four screen pixels to a game pixel), and three
              pictures of the whole game on a phone.
clips/        Four short loops of the game, each as a GIF (480 pixels square) and as a video.
video/        The trailer: 27 seconds, upright, 1080 by 1920, with the title tune.
key-art/      The game's picture for a link or a header, 1200 by 630, in each of its languages.
logos/        The game's title in each of its languages, and the Adorninho.com logo
              (PNG without a ground, and SVG).
icon/         The game's icon, 512 pixels square.

Everything here may be used to write about the game or to show it.
"""


def folder(*parts):
    path = os.path.join(*parts)
    os.makedirs(path, exist_ok=True)
    return path


def suffix(lang):
    """The game names its English pictures without a language."""
    return '' if lang == 'en' else '-' + lang


def key_art():
    out = folder(KIT, 'key-art')
    for lang in LANGS:
        shutil.copy(os.path.join(PUBLIC, 'assets', 'share', f'key-art{suffix(lang)}.png'), os.path.join(out, f'key-art-{lang}.png'))


def logos():
    out = folder(KIT, 'logos')
    for lang in LANGS:
        # The title is pixel art: six screen pixels to each of its own.
        im = Image.open(os.path.join(PUBLIC, 'assets', 'scenery', f'title-logo{suffix(lang)}.png')).convert('RGBA')
        im.resize((im.width * 6, im.height * 6), Image.NEAREST).save(os.path.join(out, f'adorninhos-escape-title-{lang}.png'))
    for name in ('adorninho-logo', 'adorninho-logo-small'):
        for kind in ('png', 'svg'):
            shutil.copy(os.path.join(LOGOS, f'{name}.{kind}'), os.path.join(out, f'{name}.{kind}'))
    shutil.copy(os.path.join(PUBLIC, 'icon-512.png'), os.path.join(folder(KIT, 'icon'), 'adorninhos-escape-icon-512.png'))


def trailer():
    shutil.copy(TRAILER, os.path.join(folder(KIT, 'video'), 'adorninhos-escape-trailer.mp4'))
    # What the page shows before the video is asked for: its closing card.
    poster = os.path.join(folder(IMG), 'trailer.jpg')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', POSTER_AT, '-i', TRAILER, '-frames:v', '1', '-vf', 'scale=540:-2', '-q:v', '3', poster], check=True)


def small_pictures():
    """
    The phone screenshots are heavy with the frame's leather: the page shows them at two thirds of
    the size. A clip shows its first picture until it is played.
    """
    clips = os.path.join(KIT, 'clips')
    for name in sorted(os.listdir(clips)):
        if name.endswith('.mp4'):
            still = os.path.join(folder(IMG), 'clip-' + name.replace('.mp4', '.webp'))
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(clips, name), '-frames:v', '1', '-vf', 'scale=480:-2:flags=neighbor', '-quality', '90', still], check=True)
    shots = os.path.join(KIT, 'screenshots')
    for name in sorted(os.listdir(shots)):
        if not name.startswith('phone-'):
            continue
        im = Image.open(os.path.join(shots, name)).convert('RGB')
        im.resize((im.width // 3 * 2, im.height // 3 * 2), Image.LANCZOS).save(os.path.join(folder(IMG), name.replace('.png', '.webp')), quality=86, method=6)


POSTER_AT = '24.5'

key_art()
logos()
trailer()
small_pictures()
with open(os.path.join(KIT, 'README.txt'), 'w', encoding='utf-8') as f:
    f.write(README)
