# joinery-20 (Scribe & Shaving) developer notes

## Posters and stills

The static fallbacks (`hero.webp`, `tenon.webp`, `dovetail.webp`,
`piece-*.webp`, `layers-*.webp`) are rendered from the live scene code, so they
always match the 3D furniture. After changing anything in `_runtime/`,
re-render them:

```bash
NODE_PATH=$PWD/node_modules node src/pages/templates/website/3d/joinery-20/_checks/stills.mjs --posters
```

They are transparent WebP, so they sit on any section colour. For still
frames to look at (PNG on linen), pass an output folder and a shots file:

```bash
NODE_PATH=$PWD/node_modules node src/pages/templates/website/3d/joinery-20/_checks/stills.mjs tmp/joinery-stills src/pages/templates/website/3d/joinery-20/_checks/pieces-shots.json
```

`preview.webp` (the gallery card) is a screenshot of the hero of the built
page at 1440×1080, scaled to 1200×900.

## How the page fits together

- `_runtime/page.ts` owns the hero scroll, the "Our work" rack, the
  five-step MAKE IT flow, the job ticket, the loader and the plank scene
  wipes. It works without WebGL; the flow then shows a line elevation from
  `flat.ts` in place of the 3D piece.
- `_runtime/controller.ts` runs one fixed canvas. The piece follows whichever
  `[data-anchor]` box is most in view, so HTML layout decides where the 3D
  goes. It pauses when idle, off screen or in a hidden tab, and falls back to
  the posters for reduced motion, no WebGL2, a lost context or under 24 fps.
  Only the current piece is ever built.
- `_runtime/pieces.ts` builds the five pieces in centimetres from the chosen
  size and options. Boards are rebuilt, never scaled, so dovetails, tenons and
  housings stay the right size at every width and height.
- `_runtime/boards.ts` makes the boards (bevelled edges, joints cut into the
  geometry); `_runtime/wood.ts` the wood material (veneer photographs on long
  grain, growth rings drawn on end grain, paint over the grain); `_runtime/dust.ts`
  the sawdust puff when a joint closes.
- Content lives in `src/content/joinery-demo.ts`; charcoal and workshop red
  come from `THEME`.

## Credits

- Wood textures: Oak Veneer 01, Walnut Veneer, Ash Veneer and Cherry Veneer
  by Jenelle van Heerden, Poly Haven, CC0. Re-encoded as WebP at 1024 px
  (desktop) and 512 px (phones).
- Lighting: Brown Photostudio 02 HDRI by Sergej Majboroda, Poly Haven, CC0,
  tone mapped and shrunk to 512×256.
- Fonts (SIL Open Font License 1.1, licences beside the files in `fonts/`):
  Besley (The Besley Project Authors), Libre Franklin (The Libre Franklin
  Project Authors) and Nanum Pen Script (NAVER Corporation).
- three.js (MIT), licence in `three-LICENSE.txt`.
