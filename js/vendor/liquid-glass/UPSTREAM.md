# Liquid Glass web component

These files are copied unmodified from
[`@shayxo.dev/liquidglass@1.0.0`](https://www.npmjs.com/package/@shayxo.dev/liquidglass)
([source](https://github.com/shayann07/liquidglass)), licensed under Apache-2.0.
See `LICENSE` and `NOTICE` in this directory.

SkyLite vendors the HTML engine used for live-DOM refraction:

- `element.mjs`
- `engine.mjs`
- `material.mjs`
- `optics.mjs`
- `canvaskit.mjs`
- `vendor/skia/interaction.mjs`

The optional 7 MB CanvasKit shader engine (`canvas-engine.mjs` and its Skia
renderer files) is intentionally not included because SkyLite only uses the
HTML engine and does not set `engine="canvas"`.
