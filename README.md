# adorninho.com

The page behind [adorninho.com](https://adorninho.com): the home of Adorninho and his games. Today it
presents [Adorninho's Escape](https://ruyadorno.com/fuga-de-adorninho/) and sends people there to play.

The game is not here. It lives at `ruyadorno.com/fuga-de-adorninho/`, where its players' scores and
stickers are kept, and this page only links to it.

## Layout

- `site/` is what gets published, file for file. There is no build step and no script from anywhere
  else: the fonts, pictures and styles are all in the folder. The one file made on the way out is the
  press kit's zip (see The press kit).
- `site/index.html` is the page, `site/css/site.css` its looks.
- `site/fuga-de-adorninho/index.html` forwards `adorninho.com/fuga-de-adorninho` to the game, keeping
  whatever follows a `?` or `#`.
- `site/404.html` is what every address the site does not have gets. Anything below
  `/fuga-de-adorninho/` (a sticker's page, for one) is forwarded from there to the same address at
  `ruyadorno.com`. Everything else gets a small page that points home and to the game.
- `site/press/index.html` is the press kit's page, at `adorninho.com/press/`: the facts, the game in a
  paragraph in each of its languages, the trailer, clips, screenshots, logos and key art.
- `site/img/share.jpg` is the picture a link to the site shows in a chat or a feed (1200 by 630), and
  the tags that name it are at the top of `site/index.html`. `site/manifest.webmanifest` and the icons
  beside it give a home screen the site's name and picture.
- `site/js/counter.js` is the visit counter, as in the game: one request to a GoatCounter address
  (`COUNTER` in that file), no cookie, nothing about who visits, and no script of theirs loaded. It
  counts a visit and a press on anything with a `data-count` name: the PLAY buttons, and on the press
  page the download of the kit. Empty `COUNTER` turns it off. The same account counts the game at
  `ruyadorno.com`, and the counter keeps no domain of its own, so a page is counted under its address
  with the domain in front (`adorninho.com/`, `adorninho.com/press/`). The forward to the game is
  counted on its way through (`adorninho.com/fuga-de-adorninho/`), and the game counts its own arrival.
- `site/robots.txt` and `site/sitemap.xml` are for search engines.
- `.github/workflows/deploy.yml` publishes `site/` to GitHub Pages on every push to `main`, the same
  way the game's repository does. A pull request only runs the check, it publishes nothing.
- `CNAME` is not used by this way of publishing: the domain is set in the repository's settings
  (Settings, Pages, Custom domain). The file stays so that the domain is not dropped if Pages is ever
  switched back to publishing from the branch.

## One-time setup in the repository's settings

Settings, Pages, Build and deployment, Source: **GitHub Actions**. Until that is chosen the deploy job
fails, and nothing else changes.

## Looking at it locally

    node tools/serve.cjs

It serves `site/` at `http://localhost:8000/` the way GitHub Pages does, with `404.html` for unknown
addresses, so the forward can be tried too.

## The pictures

The pictures come from the game's own art and from the finished logos, and are kept in the repository.
To make them again after the game's art or the logo changes (needs Python with Pillow and numpy, and
Playwright for the last one):

    python3 tools/pictures.py <checkout of ruyadorno/fuga-de-adorninho> <folder with the logo PNGs>
    node tools/share.cjs <the logo as SVG>

## The press kit

`site/press/adorninhos-escape-press-kit/` is the kit itself, and every file in it can be linked to on
its own: `screenshots/`, `clips/` (each as GIF and as video), `video/` (the trailer), `key-art/`,
`logos/`, `icon/` and a `README.txt`. `site/press/img/` holds the smaller pictures that only the page
shows. The page offers the whole folder as `adorninhos-escape-press-kit.zip`, which is not kept in the
repository: the deploy packs it (`sh tools/press/zip.sh`, which also makes it for a look at the page
locally). The size the page states for it is written by hand in `site/press/index.html`.
The page's panel on where the game is set shows four of the kit's own screenshots.

To make the kit again after the game changes (needs Playwright, ffmpeg and Python with Pillow):

    npm run dev                                   # in a checkout of ruyadorno/fuga-de-adorninho
    node tools/press/shots.cjs                    # screenshots and clips, from the running game
    python3 tools/press/kit.py <that checkout> <folder with the logos> <the trailer, an mp4>

`tools/press/shots.json` says which moments of which phases are taken, in seconds of the test bot's
game. A picture's words on the page (its caption and its description for whoever cannot see it) are
in `site/press/index.html`, so a new picture is a line in both. The text of the page is written once
in English, and the paragraph about the game once for each language the game speaks: a change to one
goes into all three.

## Fonts

[Fredoka](https://github.com/hafontia/Fredoka-One) for the text and
[Shrikhand](https://github.com/jonpinhorn/Shrikhand) for the line over the beach, both under the SIL
Open Font License. Their licences are beside them in `site/fonts/`.
