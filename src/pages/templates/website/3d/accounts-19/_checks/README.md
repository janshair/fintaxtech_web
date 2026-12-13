# accounts-19 (Kettle & Ledger) developer notes

## Posters

The static fallbacks (`storm.webp`, `tidy.webp`, `open.webp`, `layers.webp`)
are rendered from the live scene code, so they always match the 3D binder.
After changing `_runtime/scene.ts`, re-render them:

```bash
node src/pages/templates/website/3d/accounts-19/_checks/posters.mjs
```

The spine label on `tidy.webp` is left blank. The page prints the business
name over it in HTML (`.poster-label`), so a personalised preview link never
shows the wrong name when WebGL is off. The script logs where the label sits;
if the camera or binder changes, copy those numbers into `.poster-label`
in `styles.css`. `preview.webp` (the gallery card) is a
screenshot of the hero at 1200×900.

## How the page fits together

- `_runtime/page.ts` owns the hero scroll, the services list, the four-step
  "Sort it" flow, the call card, the loader and the paper-sheet scene wipes.
  It works without WebGL.
- `_runtime/controller.ts` runs one fixed canvas. The binder follows whichever
  `[data-anchor]` box is most in view, so HTML layout decides where the 3D goes.
  It pauses when idle, off screen or in a hidden tab, and falls back to the
  posters (and, in the flow and by the call card, a flat binder drawn by
  `flat.ts`) for reduced motion, no WebGL2, a lost context or under 24 fps.
- `_runtime/scene.ts` builds everything in code: instanced paper sheets bent
  in a shader (receipts, statements, invoices, payslips, letters printed on
  one canvas atlas), a marbled lever arch binder with a cloth spine and label,
  a steel ring mechanism (matcap, no environment map), coloured dividers, the
  shoebox and the tablet. No downloaded models, textures or HDRIs.
- `_runtime/specs.ts` lists the divider tabs, shared by the scene and posters.
- Content lives in `src/content/accounts-demo.ts`; ink and tomato come from
  `THEME`, the five tab colours are fixed.
