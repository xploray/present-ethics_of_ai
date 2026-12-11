# neutralinojs-minimal

The default template for a Neutralinojs app. It's possible to use your favorite frontend framework by using [these steps](https://neutralino.js.org/docs/getting-started/using-frontend-libraries).

## Contributors

[![Contributors](https://contrib.rocks/image?repo=neutralinojs/neutralinojs-minimal)](https://github.com/neutralinojs/neutralinojs-minimal/graphs/contributors)

## License

[MIT](LICENSE)

## Icon credits

- `trayIcon.png` - Made by [Freepik](https://www.freepik.com) and downloaded from [Flaticon](https://www.flaticon.com)

## Ethics of AI presentation

The app shows a reveal.js deck (`resources/index.html`) with Chart.js charts and GSAP animations.

```
npm install   # installs reveal.js, chart.js, gsap and copies them into resources/vendor (postinstall)
neu run       # or: npm start
```

- One simple path of 19 slides (about 16 min + 2 min questions), written for first-year B.Tech presenters with Indian examples. **Right arrow / Space** = next slide. Speaker notes say what to say on each slide and how to split it between 3 speakers.
- **S** opens the speaker view with notes and timer (works when the deck is opened in a browser); **T** toggles the notes on screen (use this inside the Neutralino window). **F** = fullscreen.
- `npm run check -- http://127.0.0.1:8765/ 1280 800 /tmp/shots final` renders every slide in headless Chrome (serve `resources/` first, e.g. `python3 -m http.server 8765 --directory resources`) and reports overflow and console errors.

### Layout system (v2)

Every slide uses the same frame (1280 x 720, 80 px side margins): kicker + one-line title at a fixed position, a vertically centred body zone, and a footer with the "deep dive" hint and the source line (14 px) in the same spot. Type scale: 14 / 18 / 22 / 28 / 52 (numbers 60 / 88 / 120). Columns use a 12-column grid with a 32 px gutter; card rows use equal-width, equal-height columns. The styles live in `resources/css/deck.css`.

- `npm run check -- <url> 1280 800 <outDir> all` also measures alignment (title/kicker/source positions, equal card heights, side margins) and prints a summary.
- `node tools/check-anim.mjs <url>` checks counters, charts, auto-animate morphs and fragments.
