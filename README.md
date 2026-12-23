# bitnomaly.com

The website of Bitnomaly Gaming Studio. Plain HTML, CSS and a little JavaScript. No framework, no cookies, nothing from other servers.

| File | What it is |
|---|---|
| `index.html` | The start page: the studio |
| `games/index.html` | All games of the studio, one card per game |
| `games/alley-purrsuit/index.html` | One page per game, with pictures from the game |
| `site.css` | Colours, buttons and all pages. A game's page has its own colours (`.alley`) |
| `site.js` | The picture viewer on a game's page |
| `cat.js` | The studio's cat in 3D, built from the pixels of `img/cat-logo.png` |
| `img/` | Pictures in several sizes, as AVIF and WebP |
| `fonts/` | Lilita One and Montserrat, both under the SIL Open Font License (texts included) |
| `robots.txt`, `sitemap.xml`, the long `.txt` name | For search engines |
| `CNAME` | The address of the page |

**To look at it on your PC:** run `python -m http.server 8123` in this folder and open http://localhost:8123.
