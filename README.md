# Ansh Varma, portfolio

A static one-page site: plain HTML, CSS and JavaScript with no build step. Open `index.html` to run it.

The whole site is a small 3D game. A floating island has eight buildings, one for each part of the portfolio, and each building's content opens in a panel without leaving the world. Visitors can look around, or fly a plane and deliver a parcel to every building.

- `index.html` holds all the text. Without WebGL it is an ordinary scrolling page.
- `world.js` models the island, sky, water, plants and buildings in code, so there are no model files to load. It lowers its own quality if frames are slow.
- `island.js` runs the camera, the panels and the game.

There is more to find: a collectible card for every delivery and three hidden ones, a plane you can paint, and extra commands in the Meechan OS shell that control the island. Cards, the painted plane, the bookshelf and the best time are kept in the visitor's own browser.

Visitors with reduced motion get a still island. Links such as `/#payments` open that building directly.

## Deploy

Any static host works. On Vercel or Netlify, import this repo with no build command and the repo root as the output folder.

The previous React version of this site is kept on the `old-react-site` branch.

## Credits

3D rendering: [three.js](https://threejs.org), MIT License. `three.min.js` is a bundle of only the parts this site uses.

Fonts: [Schibsted Grotesk](https://fonts.google.com/specimen/Schibsted+Grotesk) and [VT323](https://fonts.google.com/specimen/VT323), both under the SIL Open Font License.
