// Proves that nothing passes through anything else, from the real geometry:
//   node …/_checks/clips.mjs
// 1. Every lens stays inside its rim, in every shape and halfway between any two.
// 2. The temples never touch the front, or each other, at any point of the fold.
import { open } from './open.mjs';
const { page, close } = await open(400, 300, 1);
const report = await page.evaluate(() => {
  const g = window.glasses;
  const shapes = ['round', 'oval', 'rectangle', 'square', 'cat-eye', 'pilot'];
  const V = g.parts.front.position.constructor;
  const CELL = 0.04;
  // Depth of a mesh over a grid of x and y, measured in the front's own space.
  const sheet = (meshes, pick) => {
    const inverse = g.parts.front.matrixWorld.clone().invert();
    const grid = new Map();
    const v = [new V(), new V(), new V()];
    for (const mesh of meshes) {
      if (!mesh.visible || !mesh.geometry) continue;
      const m = inverse.clone().multiply(mesh.matrixWorld);
      const p = mesh.geometry.attributes.position,
        ix = mesh.geometry.index;
      const count = ix ? ix.count : p.count;
      for (let i = 0; i < count; i += 3) {
        for (let k = 0; k < 3; k++)
          v[k].fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(m);
        const [a, b, c] = v;
        const x0 = Math.ceil(Math.min(a.x, b.x, c.x) / CELL),
          x1 = Math.floor(Math.max(a.x, b.x, c.x) / CELL),
          y0 = Math.ceil(Math.min(a.y, b.y, c.y) / CELL),
          y1 = Math.floor(Math.max(a.y, b.y, c.y) / CELL);
        const d = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y);
        if (Math.abs(d) < 1e-9) continue;
        for (let x = x0; x <= x1; x++)
          for (let y = y0; y <= y1; y++) {
            const X = x * CELL,
              Y = y * CELL;
            const s = ((b.y - c.y) * (X - c.x) + (c.x - b.x) * (Y - c.y)) / d,
              t = ((c.y - a.y) * (X - c.x) + (a.x - c.x) * (Y - c.y)) / d;
            if (s < 0 || t < 0 || s + t > 1) continue;
            const z = s * a.z + t * b.z + (1 - s - t) * c.z,
              key = x + ',' + y;
            grid.set(key, grid.has(key) ? pick(grid.get(key), z) : z);
          }
      }
    }
    return grid;
  };
  const gap = (front, behind) => {
    let least = Infinity;
    for (const [key, z] of behind) if (front.has(key)) least = Math.min(least, front.get(key) - z);
    return least;
  };
  const all = (o) => {
    const out = [];
    o.traverseVisible((c) => c.geometry && out.push(c));
    return out;
  };
  const folds = { front: Infinity, pads: Infinity, temples: Infinity };
  for (const shape of shapes)
    for (const finish of ['black', 'gold'])
      for (let f = 0; f <= 24; f++) {
        const fold = g.foldBoth(f / 24);
        window.still({}, { from: shape, to: shape, finish, next: finish, fold, slab: 0 });
        const near = sheet([finish === 'black' ? g.parts.frontMesh : g.parts.metalMesh], Math.min);
        const pads = sheet(all(g.parts.pads), Math.min);
        const arms = g.parts.arms.map((arm) =>
          arm.parts.filter((p) => p.visible && p.parent.visible),
        );
        for (const arm of arms) {
          const far = sheet(arm, Math.max);
          folds.front = Math.min(folds.front, gap(near, far));
          folds.pads = Math.min(folds.pads, gap(pads, far));
        }
        // The right temple is always the one further back.
        const [right, left] = arms;
        folds.temples = Math.min(folds.temples, gap(sheet(left, Math.min), sheet(right, Math.max)));
      }
  // Everything outside the rims, found by filling in from a corner of the grid.
  const outside = (rim) => {
    const X = 200,
      Y = 90,
      seen = new Set(),
      todo = [[-X, -Y]];
    while (todo.length) {
      const [x, y] = todo.pop(),
        key = x + ',' + y;
      if (Math.abs(x) > X || Math.abs(y) > Y || seen.has(key) || rim.has(key)) continue;
      seen.add(key);
      todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    return seen;
  };
  let escaped = 0,
    leaks = 0,
    torn = 0;
  for (const from of shapes)
    for (const to of shapes)
      for (const finish of ['black', 'gold'])
        for (const morph of [0, 0.3, 0.5, 0.7]) {
          window.still({}, { from, to, morph, finish, next: finish, slab: 0 });
          const rim = finish === 'black' ? g.parts.frontMesh : g.parts.metalMesh;
          const out = outside(sheet([rim], Math.min));
          // The middle of each lens must be sealed off from the outside.
          for (const x of [-87, 87]) if (out.has(x + ',0')) leaks++;
          for (const key of sheet([g.parts.lens], Math.min).keys()) if (out.has(key)) escaped++;
          for (const m of [rim, g.parts.lens])
            for (const v of m.geometry.attributes.position.array) if (!Number.isFinite(v)) torn++;
        }
  return { folds, escaped, leaks, torn };
});
await close();
console.log(report);
const { folds, escaped, leaks, torn } = report;
if (Math.min(folds.front, folds.pads, folds.temples) <= 0 || escaped || leaks || torn)
  process.exitCode = 1;
