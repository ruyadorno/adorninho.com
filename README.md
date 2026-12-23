# adorninho.com

The page behind [adorninho.com](https://adorninho.com). For now it forwards every visitor to
[Adorninho's Escape](https://ruyadorno.com/fuga-de-adorninho/), keeping whatever follows a `?` or `#`
in the address. A landing page for the game is on its way to replace it.

## Layout

- `site/` is what gets published, file for file. There is no build step.
- `site/index.html` is the page. `site/404.html` is what any other address under the domain gets:
  today a copy of the forwarding page, so those forward too. Change one and copy it over the other.
- `.github/workflows/deploy.yml` publishes `site/` to GitHub Pages on every push to `main`, the same
  way the game's repository does. A pull request only runs the check, it publishes nothing.
- `CNAME` is not used by this way of publishing: the domain is set in the repository's settings
  (Settings, Pages, Custom domain). The file stays so that the domain is not dropped if Pages is ever
  switched back to publishing from the branch.

## One-time setup in the repository's settings

Settings, Pages, Build and deployment, Source: **GitHub Actions**. Until that is chosen the deploy job
fails, and nothing else changes.

## Looking at it locally

    python3 -m http.server --directory site 8000
