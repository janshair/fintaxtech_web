// Proves the iris: at every opening the blades cover everything outside the
// hole, and overlapping blades always stack in the same order.
import { BLADES, bladeOuter, irisShape } from '../_runtime/aperture';
const s = irisShape(3.3);
let worst = 1e9,
  gaps = 0,
  flips = 0,
  tested = 0;
for (let step = 0; step <= 40; step++) {
  const hole = s.smallest + ((s.inner - s.smallest) * step) / 40,
    turn = s.angle(hole);
  for (let ri = 0; ri <= 40; ri++)
    for (let ai = 0; ai < 80; ai++) {
      const r = (s.inner * ri) / 40,
        a = (ai / 80) * ((Math.PI * 2) / BLADES);
      const x = Math.cos(a) * r,
        y = Math.sin(a) * r;
      const heights: (number | undefined)[] = [];
      let insideHole = true;
      for (let i = 0; i < BLADES; i++) {
        const p = (i / BLADES) * Math.PI * 2;
        const dx = x - Math.cos(p) * s.pin,
          dy = y - Math.sin(p) * s.pin,
          t = -(p + turn);
        const lx = dx * Math.cos(t) - dy * Math.sin(t) + s.pin,
          ly = dx * Math.sin(t) + dy * Math.cos(t);
        const lr = Math.hypot(lx, ly);
        let la = Math.atan2(ly, lx);
        if (la < -s.tail) la += Math.PI * 2;
        if (lr > s.inner + 1e-6) insideHole = false;
        heights.push(
          lr >= s.inner && la <= s.span && lr <= bladeOuter(s, la) ? la * s.rise : undefined,
        );
      }
      const covered = heights.some((h) => h !== undefined);
      tested++;
      if (!insideHole && !covered) gaps++;
      // Neighbours (i, i + 1): i must always be the higher one where they cross.
      for (let i = 0; i < BLADES; i++) {
        const h = heights[i],
          k = heights[(i + 1) % BLADES];
        if (h === undefined || k === undefined) continue;
        worst = Math.min(worst, h - k);
        if (h <= k) flips++;
      }
    }
}
console.log({ tested, gaps, flips, closestStack: +worst.toFixed(4) });
