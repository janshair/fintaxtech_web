// The soft discs of the back. Each is redrawn between its two bones as they tip, so it
// really does squeeze on one side and open on the other.
import { BufferAttribute, BufferGeometry, Euler, Vector3 } from 'three';
import type { Frame } from './bands';
const ROUND = 64,
  ROWS = 10,
  HALF = 1.31;
// The same outline as the flat faces of the bones in _checks/joints/spine.mjs.
const edge = Array.from({ length: ROUND + 1 }, (_, i) => {
  const a = (i / ROUND) * Math.PI * 2;
  let x = Math.sin(a) * 2.3,
    z = Math.cos(a) * 1.68;
  if (z < 0) {
    const hollow = -3.1 + 1.75 * Math.sqrt(Math.max(0, 1 - (x / 2.3) ** 2)) + 0.1;
    const k = 7;
    z = Math.log(Math.exp(k * z) + Math.exp(k * hollow)) / k;
  }
  return [x, z];
});
export function createDisc() {
  const wide = ROUND + 1,
    rows = ROWS + 3; // one extra ring and a middle at each end
  const position = new Float32Array(rows * wide * 3),
    bake = new Uint8Array(rows * wide * 2);
  const index: number[] = [];
  for (let r = 0; r < rows - 1; r++)
    for (let c = 0; c < ROUND; c++) {
      const a = r * wide + c,
        b = a + wide;
      index.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(position, 3));
  g.setAttribute('bake', new BufferAttribute(bake, 2, true));
  g.setIndex(index);
  const p = new Vector3(),
    q = new Vector3(),
    ea = new Euler(),
    eb = new Euler();
  function set(a: Frame, b: Frame) {
    ea.set(...a.turn);
    eb.set(...b.turn);
    for (let r = 0; r < rows; r++) {
      const end = r === 0 || r === rows - 1;
      const t = Math.min(1, Math.max(0, (r - 1) / ROWS));
      for (let c = 0; c < wide; c++) {
        const [x, z] = edge[c];
        p.set(x, HALF, z).applyEuler(ea);
        q.set(x, -HALF, z).applyEuler(eb);
        p.x += a.at[0];
        p.y += a.at[1];
        p.z += a.at[2];
        q.x += b.at[0];
        q.y += b.at[1];
        q.z += b.at[2];
        // The closer the bones come, the further the disc bulges out.
        const tall = p.distanceTo(q);
        const bulge = Math.sin(Math.PI * t) ** 0.7 * (0.13 + 0.16 * Math.max(0, 1.2 - tall));
        const l = Math.hypot(x, z) || 1;
        p.lerp(q, t);
        p.x += (x / l) * bulge;
        p.z += (z / l) * bulge;
        const i = r * wide + c;
        if (end) {
          const m = r ? b : a,
            e = r ? eb : ea;
          p.set(0, r ? -HALF : HALF, 0).applyEuler(e);
          p.x += m.at[0];
          p.y += m.at[1];
          p.z += m.at[2];
        }
        position[i * 3] = p.x;
        position[i * 3 + 1] = p.y;
        position[i * 3 + 2] = p.z;
        bake[i * 2] = 120 + 110 * Math.sin(Math.PI * t) ** 0.6;
        bake[i * 2 + 1] = 128;
      }
    }
    g.attributes.position.needsUpdate = true;
    g.attributes.bake.needsUpdate = true;
    g.computeVertexNormals();
    // Close the seam.
    const n = g.attributes.normal as BufferAttribute;
    for (let r = 0; r < rows; r++) {
      const i = r * wide,
        j = i + ROUND;
      p.set(n.getX(i) + n.getX(j), n.getY(i) + n.getY(j), n.getZ(i) + n.getZ(j)).normalize();
      n.setXYZ(i, p.x, p.y, p.z);
      n.setXYZ(j, p.x, p.y, p.z);
    }
  }
  return { geometry: g, set };
}
