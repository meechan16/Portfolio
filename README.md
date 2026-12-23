# Ansh Varma, portfolio

A static one-page site: plain HTML, CSS and JavaScript with no build step. Open `index.html` to run it.

The top of the page is a 3D floating island that doubles as navigation, where each building opens a part of the portfolio. It also has a flying game: steer a plane, deliver six parcels, collect coins and avoid storms. The models are built in code in `island.js`, so there are no model files to load. The building names under the island are ordinary links, and visitors with reduced motion get a still version.

## Deploy

Any static host works. On Vercel or Netlify, import this repo with no build command and the repo root as the output folder.

The previous React version of this site is kept on the `old-react-site` branch.

## Credits

3D rendering: [three.js](https://threejs.org), MIT License. `three.min.js` is a bundle of only the parts `island.js` uses.

Fonts: [Schibsted Grotesk](https://fonts.google.com/specimen/Schibsted+Grotesk) and [VT323](https://fonts.google.com/specimen/VT323), both under the SIL Open Font License.
