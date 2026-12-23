"""
The landing page's pictures, made from the game's own art and from the finished logos.

    python3 tools/pictures.py <checkout of ruyadorno/fuga-de-adorninho> <folder with the logo PNGs>

The second folder holds adorninho-logo.png and adorninho-logo-small.png. Everything is written to
site/img/. Needs Pillow and numpy. Run it again when the game's art or the logo changes.
"""
import json
import os
import shutil
import sys

import numpy as np
from PIL import Image

GAME, LOGOS = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'site', 'img')
PUBLIC = os.path.join(GAME, 'public')
ASSETS = os.path.join(PUBLIC, 'assets')

# The stickers shown on the page, by their place on the game's sheet (five to a row, 38 pixels each).
# None of them is a secret one.
STICKERS = {'today': 0, 'kitty': 3, 'cafe': 11, 'first': 12}
SIDE = 38


def logos():
    for name, width in (('adorninho-logo', 1080), ('adorninho-logo-small', 640)):
        im = Image.open(os.path.join(LOGOS, name + '.png')).convert('RGBA')
        im = im.resize((width, round(width * im.height / im.width)), Image.LANCZOS)
        im.save(os.path.join(OUT, name + '.webp'), quality=92, method=6)
        print(name, im.size)


def copies():
    shutil.copy(os.path.join(ASSETS, 'share', 'key-art.png'), os.path.join(OUT, 'key-art.png'))
    shutil.copy(os.path.join(PUBLIC, 'favicon.png'), os.path.join(OUT, 'favicon.png'))
    # The icons are the game's own: his face for a browser tab, and him running on the beach for a home screen.
    for name in ('apple-touch-icon.png', 'icon-192.png', 'icon-512.png'):
        shutil.copy(os.path.join(PUBLIC, name), os.path.join(OUT, name))


def places():
    """The four places, as the game's test bot photographed them: 240 pixels square, doubled pixel for pixel."""
    for name in ('city', 'road', 'forest', 'beach'):
        im = Image.open(os.path.join(GAME, 'tools', 'art', 'photos', name + '.png')).convert('RGB')
        im.resize((480, 480), Image.NEAREST).save(os.path.join(OUT, f'place-{name}.png'))


def stickers():
    sheet = Image.open(os.path.join(ASSETS, 'sprites', 'stickers.png')).convert('RGBA')
    for name, i in STICKERS.items():
        x, y = (i % 5) * SIDE, (i // 5) * SIDE
        sheet.crop((x, y, x + SIDE, y + SIDE)).resize((SIDE * 4, SIDE * 4), Image.NEAREST).save(os.path.join(OUT, f'sticker-{name}.png'))


def beach():
    """
    A wide strip of the midday beach with Adorninho running on it, at the game's own size: the page
    doubles it. The game's sky is one screen wide with a glow in it, so over a wide strip only its
    colours from top to bottom are kept, and no cloud is left in the middle, where the words go.
    """
    wide = 640

    def layer(name):
        return Image.open(os.path.join(ASSETS, 'scenery', f'beach-noon-{name}.png')).convert('RGBA')

    def tiled(im, y, skip=0):
        out = Image.new('RGBA', (wide, 240))
        x = -skip
        while x < wide:
            if x >= 0:
                out.alpha_composite(im, (x, y))
            else:
                out.alpha_composite(im.crop((-x, 0, im.width, im.height)), (0, y))
            x += im.width
        return out

    sky = np.array(layer('sky'))
    column = sky[:, np.argmin(sky[:, :, :3].sum(axis=(0, 2)))][:, None, :]
    scene = Image.new('RGBA', (wide, 240))
    scene.alpha_composite(Image.fromarray(np.repeat(column, wide, axis=1)))
    clouds = tiled(layer('clouds'), 8, 40)
    clouds.paste((0, 0, 0, 0), (190, 0, 450, 240))
    scene.alpha_composite(clouds)
    scene.alpha_composite(tiled(layer('coast'), 53, 96))
    scene.alpha_composite(tiled(layer('sea'), 104))
    scene.alpha_composite(tiled(layer('back'), 164, 60))
    scene.alpha_composite(tiled(layer('lane'), 188))
    scene.alpha_composite(layer('palms').crop((0, 0, wide, 125)), (0, 188 - 125 + 4))
    meta = json.load(open(os.path.join(ASSETS, 'sprites', 'adorninho.json')))
    tag = next(t for t in meta['meta']['frameTags'] if t['name'] == 'aloha-run')
    f = meta['frames'][tag['from'] + 3]['frame']
    hero = Image.open(os.path.join(ASSETS, 'sprites', 'adorninho.png')).convert('RGBA').crop((f['x'], f['y'], f['x'] + f['w'], f['y'] + f['h']))
    hero = hero.crop(hero.getbbox())
    scene.alpha_composite(hero, (wide // 2 - hero.width // 2, 212 - hero.height))
    strip = scene.crop((0, 40, wide, 226)).convert('RGB')
    strip.save(os.path.join(OUT, 'beach.png'))
    print('beach', strip.size, 'sky at the top: #%02x%02x%02x' % strip.getpixel((wide // 2, 0)))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    logos()
    copies()
    places()
    stickers()
    beach()
