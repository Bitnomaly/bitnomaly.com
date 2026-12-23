# bitnomaly.com

The website of Bitnomaly Gaming Studio. Plain HTML, CSS and a little JavaScript. No framework, no build step, no cookies, nothing from other servers.

| File | What it is |
|---|---|
| `index.html` | All texts. Places for the cast, game pictures, a wishlist button and a contact address are prepared as comments |
| `style.css` | Colours and sizes at the top, then one part per section |
| `night.js` | The long shot at the top: depth, flickering lamps, moving water, and the blackout while scrolling |
| `img/` | Renders of our own 3D square, each in several sizes as AVIF and WebP. `square-map.webp` tells `night.js` what is near, what is a lamp and what is water |
| `robots.txt`, `sitemap.xml`, the long `.txt` name | For search engines. The long one belongs to IndexNow |
| `CNAME` | The address of the page |
| `fonts/` | Lilita One and Montserrat, both under the SIL Open Font License (texts included) |

**To look at it on your PC:** run `python -m http.server 8123` in this folder and open http://localhost:8123. Opening the file directly shows it without the moving picture.
