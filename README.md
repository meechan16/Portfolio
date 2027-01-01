# Ansh Varma, portfolio

A static one-page site: plain HTML, CSS and JavaScript with no build step or libraries. Open `index.html` to run it.

- `index.html` holds the text. Without JavaScript it is an ordinary scrolling page.
- `style.css` holds the look, including a dark version that follows the visitor's system setting.
- `site.js` runs the interactive parts and draws the pictures in code.

The sections:

- **The Workbench** is a board of projects to drag and zoom. Positions are the `--x`, `--y`, `--w` and `--r` values on each `<article>`. The picture for each one comes from `ART` in `site.js`.
- **The Career Reel** shows jobs as film negatives. Rubbing one reveals its picture (`SCENES`). The job text is always visible.
- **The Stack Shelf** is built from the `BOOKS` list in `site.js`.
- **The Trophy Room** is a three-walled room in CSS 3D.
- **Charge Me Twice** is a joke about idempotency keys.

Links such as `/#payments` open that project directly. Visitors with reduced motion get no animation. To change the portrait, replace `ansh.webp` (552 by 720).

## Deploy

Any static host works. On Vercel or Netlify, import this repo with no build command and the repo root as the output folder.

Earlier versions: the React site is on the `old-react-site` branch, and the 3D island game is in the history of `main` up to commit `e305dd6`.

## Credits

The layout idea is inspired by [stympaul.com](https://www.stympaul.com). The code, text and drawings here are original.

Fonts, all under the SIL Open Font License: [Instrument Serif](https://fonts.google.com/specimen/Instrument+Serif), [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans), [Reenie Beanie](https://fonts.google.com/specimen/Reenie+Beanie) and [VT323](https://fonts.google.com/specimen/VT323).
