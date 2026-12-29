# Ansh Varma, portfolio

A static one-page site: plain HTML, CSS and JavaScript with no build step. Open `index.html` to run it.

The whole site is a small 3D game. A floating island has eight buildings, one for each part of the portfolio, and each building's content opens in a panel without leaving the world. Visitors can look around, or fly a plane and deliver a parcel to every building.

- `index.html` holds all the text. Without WebGL it is an ordinary scrolling page.
- `world.js` models the island, sky, ocean, plants and buildings in code, so there are no model or texture files to load. It lowers its own quality if frames are slow. Add `?graphics=high` to the address to keep everything on. Add `?stats` to see the graphics card, frames a second and draw calls.
- `effects.js` holds the soft shadows, the baked noise for normal and roughness maps, the ocean's mirror, volumetric clouds, ambient occlusion, volumetric light and motion blur.

To keep it fast, buildings, plants and rocks are drawn in batches, and anything off screen or hidden behind something else is skipped (see `cells` in `world.js`). WebGL runs on the graphics card whenever the browser's hardware acceleration is on. If it is off, visitors get a simpler picture and a note about the setting. Chrome on Windows picks the graphics card itself and ignores the page's request for the fast one, so visitors on a slow built-in chip see one note about the Windows setting.

- `island.js` runs the camera, the panels and the game.

There is more to find: a collectible card for every delivery and three hidden ones, a plane you can paint, and extra commands in the Meechan OS shell that control the island. Cards, the painted plane, the bookshelf and the best time are kept in the visitor's own browser.

On a keyboard, WASD or the arrow keys fly the plane. When looking around, A and D turn the island, W opens the building in front and S closes it.

Visitors with reduced motion get a still island and no motion blur. Links such as `/#payments` open that building directly.

## Deploy

Any static host works. On Vercel or Netlify, import this repo with no build command and the repo root as the output folder.

The previous React version of this site is kept on the `old-react-site` branch.

## Credits

3D rendering: [three.js](https://threejs.org), MIT License. `three.min.js` is a bundle of only the parts this site uses.

Fonts: [Schibsted Grotesk](https://fonts.google.com/specimen/Schibsted+Grotesk) and [VT323](https://fonts.google.com/specimen/VT323), both under the SIL Open Font License.
