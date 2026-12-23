# Ansh Varma, portfolio

A static one-page site: plain HTML, CSS and JavaScript with no build step. Open `index.html` to run it.

The top of the page is a small 3D game that doubles as navigation: you ride a payment along wires between stops, and each stop opens a part of the portfolio. A snapped wire sends you back to the last stop to retry. The stop names under the game are ordinary links, so nobody has to play. The Meechan OS section is a browser recreation of that project's shell.

## Deploy

Any static host works. On Vercel or Netlify, import this repo with no build command and the repo root as the output folder.

The previous React version of this site is kept on the `old-react-site` branch.

## Credits

3D rendering: [three.js](https://threejs.org), MIT License. `three.min.js` is a bundle of only the parts `game.js` uses.

Fonts: [Schibsted Grotesk](https://fonts.google.com/specimen/Schibsted+Grotesk) and [VT323](https://fonts.google.com/specimen/VT323), both under the SIL Open Font License.
