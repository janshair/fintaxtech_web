# consulting-17 (Hartley & Lane) developer notes

## Posters

The static fallbacks (`pile.webp`, `stack.webp`, `layers.webp`) are rendered
from the live scene code, so they always match the 3D blocks. After changing
`_runtime/scene.ts`, re-render them:

```bash
node src/pages/templates/website/3d/consulting-17/_checks/posters.mjs
```

The posters show no business name, so a personalised preview link never shows
the wrong name when WebGL is unavailable.

## How the page fits together

- `_runtime/page.ts` owns the area list, the four-step "Sort it out" flow, the
  call card, the loader and the coloured-slab scene wipes. It works without
  WebGL.
- `_runtime/controller.ts` runs one fixed canvas. The blocks follow whichever
  `[data-anchor]` box is most in view, so HTML layout decides where the 3D goes.
  It pauses when idle, off screen or in a hidden tab, and falls back to the
  posters for reduced motion, no WebGL2, a lost context or under 24 fps.
- `_runtime/scene.ts` builds every block in code (no downloaded models,
  textures or HDRIs). The wood grain is drawn on a canvas; reflections come from
  three.js's built-in `RoomEnvironment` (desktop only).
- Content lives in `src/content/consulting-demo.ts`; the five block colours are
  fixed, the ink and madder theme colours come from `THEME`.
