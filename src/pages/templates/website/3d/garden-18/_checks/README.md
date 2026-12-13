# garden-18 (Bramble & Edge) developer notes

## Posters

The static fallbacks (`overgrown.webp`, `tidy.webp`, `layers.webp`) are
rendered from the live scene code, so they always match the 3D garden. After
changing `_runtime/scene.ts`, re-render them:

```bash
node src/pages/templates/website/3d/garden-18/_checks/posters.mjs
```

The gate sign on the posters shows a sprig instead of a business name, so a
personalised preview link never shows the wrong name when WebGL is off.
`preview.webp` (the gallery card) is a screenshot of the hero at 1200×900.

## How the page fits together

- `_runtime/page.ts` owns the before/after handle, the services list, the
  four-step "Your garden" planner, the visit card, the loader and the
  mower-stripe scene wipes. It works without WebGL.
- `_runtime/controller.ts` runs one fixed canvas. The garden follows whichever
  `[data-anchor]` box is most in view, so HTML layout decides where the 3D goes.
  It pauses when idle, off screen or in a hidden tab, and falls back to the
  posters (and, in the planner, a flat plan drawn by `plan.ts`) for reduced
  motion, no WebGL2, a lost context or under 24 fps.
- `_runtime/scene.ts` builds the whole garden in code: instanced grass blades
  with a mowing shader, hedge, fence, weeds, patio slabs, deck boards, turf
  rolls, stepping stones, raised beds and planting. Bricks, soil and stripes
  are drawn on canvases. No downloaded models, textures or HDRIs.
- `_runtime/layout.ts` holds the garden's layout, shared by the 3D scene and
  the flat plan on the back of the visit card.
- Content lives in `src/content/garden-demo.ts`; hedge green and clay come from
  `THEME`, foxglove, moss and soil are fixed.
