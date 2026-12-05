# Gonçalo Dião — Portfolio

Personal portfolio site. Plain HTML, CSS and JavaScript: no build step and no dependencies. The only third-party request is
the Plus Jakarta Sans font from [Bunny Fonts](https://fonts.bunny.net) (linked in `index.html`).

## Run it locally

```bash
python -m http.server 8124
```

Then open http://localhost:8124.

## Structure

| Path | What |
| --- | --- |
| `index.html` | The whole page: intro, links, toolbox, project tiles and the full-screen project pages |
| `assets/css/style.css` | Styles (bento grid, project tiles, project pages and their entrance, responsive rules) |
| `assets/js/main.js` | Opens a project page when its tile is clicked or the URL has `#<project>`, growing the page out of the tile while its screenshot flies into place (pages just appear when reduced motion is on) |
| `assets/img/` | Project screenshots: `<name>.webp` (1440×900, project pages), `<name>-960.webp` (tiles) and `<name>-mobile.webp` (780×1120 phone-size capture, used on screens up to 600 px) |
| `proposals/` | The four original style mockups. Local only (in `.gitignore`), not published |

## Adding or editing a project

1. Add a screenshot as `assets/img/<id>.webp` and `assets/img/<id>-960.webp`.
2. In `index.html`, copy one of the `<a class="tile project …" href="#<id>">` tiles and give it a
   gradient class (see `.perugel`, `.azeol`… in `style.css`).
3. Copy one of the `<dialog class="profile" id="<id>">` blocks for the project page. Its `id` must
   match the tile's `href`, and its hero (`.p-hero`) and "Next project" band (`.p-next`) take the
   same gradient class. Point the previous project's `.p-next` link at the new one.

To show extra screens on a project page, add a `Screens` row with a `.p-gallery` of `<figure>`s
(960×600 images; see the ATCCoin page).

For a mobile app, use the Rádio Carnaval tile and page as the template instead: they show the
app's logo next to a phone frame (`.app-art` on the tile, `.p-app` on the page, `.phone` in `style.css`) and take a
portrait screenshot (about 480 px wide).

## Publish on GitHub Pages

For the site to live at **https://ultraft143.github.io**:

1. Create a public repository named exactly `Ultraft143.github.io`.
2. Push this folder to its `main` branch.
3. In the repository, go to **Settings → Pages**. Under **Source**, choose *Deploy from a branch*,
   then select `main` and `/ (root)`.

The site goes live a minute or two after each push. The `.nojekyll` file tells GitHub Pages to
serve the files as they are.
