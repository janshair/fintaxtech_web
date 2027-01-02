// Pulls one band tight over the real bones at every angle, so it can never cut through.
import { ALONG, along, slim } from '../_runtime/bands.ts';
const { hypot, max, min, cos, sin } = Math;
const turn = ([x, y, z], [a, b, c], back) => {
  const X = (p, t) => [p[0], p[1] * cos(t) - p[2] * sin(t), p[1] * sin(t) + p[2] * cos(t)];
  const Y = (p, t) => [p[0] * cos(t) + p[2] * sin(t), p[1], -p[0] * sin(t) + p[2] * cos(t)];
  const Z = (p, t) => [p[0] * cos(t) - p[1] * sin(t), p[0] * sin(t) + p[1] * cos(t), p[2]];
  // Same order as three.js "XYZ".
  return back ? Z(Y(X([x, y, z], -a), -b), -c) : X(Y(Z([x, y, z], c), b), a);
};
export const place = (p, f) => turn(p, f.turn).map((v, i) => v + f.at[i]);
export const unplace = (p, f) => turn(p.map((v, i) => v - f.at[i]), f.turn, true);
// Distance to the nearest solid, with every piece where it is at this angle.
export const world = (joint, angle) => {
  const fr = joint.frames(angle);
  const list = Object.entries(joint.solids),
    loose = joint.between?.(angle) ?? [];
  return (x, y, z) => {
    let d = 1e9;
    for (const f of loose) d = min(d, f(x, y, z));
    for (const [k, fs] of list) {
      const q = unplace([x, y, z], fr[k]);
      for (const f of fs) d = min(d, f(q[0], q[1], q[2]));
    }
    return d;
  };
};
const grad = (w, [x, y, z], e = 0.03) => {
  const g = [
    w(x + e, y, z) - w(x - e, y, z),
    w(x, y + e, z) - w(x, y - e, z),
    w(x, y, z + e) - w(x, y, z - e),
  ];
  const l = hypot(...g) || 1;
  return g.map((v) => v / l);
};
const sub = (a, b) => a.map((v, i) => v - b[i]),
  add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k),
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  unit = (a) => {
    const l = hypot(...a) || 1;
    return a.map((v) => v / l);
  },
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const length = (p) => p.slice(1).reduce((s, q, i) => s + hypot(...sub(q, p[i])), 0);
const GAP = 0.05;

// Distance to a band that has already been laid, treated as a row of oval slices.
const laid = (spec, pose) => {
  const thin = slim(pose.stretch);
  const rows = pose.points.map((p, i) => {
    const t = unit(sub(pose.points[min(ALONG - 1, i + 1)], pose.points[max(0, i - 1)])),
      u = i / (ALONG - 1);
    return { p, up: pose.up[i], side: cross(t, pose.up[i]), a: along(spec.wide, u) * thin * 0.5, b: along(spec.thick, u) * thin * 0.5 };
  });
  return (x, y, z) => {
    let best = 1e9,
      r;
    for (const q of rows) {
      const d = (q.p[0] - x) ** 2 + (q.p[1] - y) ** 2 + (q.p[2] - z) ** 2;
      if (d < best) ((best = d), (r = q));
    }
    if (best > 9) return 2;
    const v = [x - r.p[0], y - r.p[1], z - r.p[2]];
    const k = hypot(dot(v, r.side) / r.a, dot(v, r.up) / r.b);
    return k < 1e-6 ? -r.b : hypot(dot(v, r.side), dot(v, r.up)) * (1 - 1 / k);
  };
};
export function pull(joint, spec, angles, specs) {
  const s = joint.strings[spec.id];
  const under = (s.over ?? []).map((id) => {
    const other = specs.find((b) => b.id === id);
    return { spec: other, poses: pull(joint, other, angles, specs).poses };
  });
  const out = [];
  let points, rest, ups;
  for (const angle of angles) {
    const fr = joint.frames(angle),
      bones = world(joint, angle),
      below = under.map((o) => laid(o.spec, o.poses[out.length]));
    const w = below.length ? (x, y, z) => min(bones(x, y, z), ...below.map((f) => f(x, y, z))) : bones;
    const at = ([k, ...p]) => place(p.slice(0, 3), fr[k]);
    // An end that is fixed on sits just under the surface, so it looks grown in.
    const deep = spec.wide[0] > 2.5 ? 0.05 : 0.1;
    const root = (p, cut) => {
      if (cut) return p;
      if (s.face && !s.free && !s.under) {
        // Found from the outside in, so it always lands on the right side of a thin bone.
        const f = unit(s.face);
        let q = add(p, f, 1.6);
        for (let n = 0; n < 160 && w(...q) > -deep; n++) q = add(q, f, -0.02);
        if (w(...q) <= -deep + 0.03) return q;
      }
      for (let n = 0; n < 12; n++) p = add(p, grad(w, p), -(w(...p) + deep) * 0.8);
      return p;
    };
    const a = root(at(s.from), spec.cut[0]),
      b = root(at(s.to), spec.cut[1]);
    const via = (s.via ?? []).map((v) => ({ p: at(v), u: v[4] }));
    if (!points) {
      const stops = [{ p: a, u: 0 }, ...via, { p: b, u: 1 }];
      points = Array.from({ length: ALONG }, (_, i) => {
        const u = i / (ALONG - 1);
        let k = 0;
        while (k < stops.length - 2 && u > stops[k + 1].u) k++;
        const t = (u - stops[k].u) / (stops[k + 1].u - stops[k].u);
        const q = stops[k].p.map((v, j) => v + (stops[k + 1].p[j] - v) * t);
        // Start slack on the outside, then pull tight.
        return s.face ? add(q, unit(s.face), (s.slack ?? 1.5) * sin(Math.PI * u)) : q;
      });
    }
    points[0] = a;
    points[ALONG - 1] = b;
    const stretch = () => length(points) / rest;
    // Muscles that lie side by side keep to their own lane. Every bend here is about
    // the x axis, so a lane is simply a stretch of x.
    const lane = (p, u, thin) => {
      if (s.lane !== undefined) return [s.lane, p[1], p[2]];
      if (!s.beside) return p;
      const [id, side] = s.beside;
      if (!side) return [0.3 * p[0], p[1], p[2]];
      const other = specs.find((b) => b.id === id);
      const least = (along(other.wide, u) * 1.02 + along(spec.wide, u) * thin) / 2 + 0.06;
      return [side * max(least, side * p[0]), p[1], p[2]];
    };
    const rounds = out.length ? 420 : 1100;
    for (let n = 0; n < rounds; n++) {
      const thin = rest ? slim(stretch()) : 1;
      for (let i = 1; i < ALONG - 1; i++) {
        const u = i / (ALONG - 1);
        let p = points[i].map((v, j) => v + 0.48 * ((points[i - 1][j] + points[i + 1][j]) / 2 - v));
        for (const v of via) {
          // Held loosely where it passes over the muscle beneath it.
          const near = Math.exp(-(((u - v.u) * 3.4) ** 2)) * 0.02 * (s.hold ?? 1);
          if (near > 0.004) p = add(p, sub(v.p, p), near);
        }
        points[i] = p;
        const fixed = min(spec.cut[0] ? 1 : i / 2.5, spec.cut[1] ? 1 : (ALONG - 1 - i) / 2.5, 1);
        const need = (along(spec.thick, u) * thin * 0.5 + GAP) * fixed;
        points[i] = lane(points[i], u, thin);
        // Rounded corners understate the distance, so push again until it is really clear.
        for (let k = 0; k < 4 && !s.free; k++) {
          const d = w(...points[i]);
          if (d >= need - 0.004) break;
          if (d < -0.12 && s.face && !s.under) points[i] = add(points[i], unit(s.face), 0.2);
          else points[i] = add(points[i], grad(w, points[i]), min(0.4, need - d));
        }
      }
    }
    rest ??= length(points);
    const thin = slim(stretch());
    // Which way is up, off the bone, at each point; smoothed so the band never twists sharply.
    let up = points.map((p, i) => {
      const t = unit(sub(points[min(ALONG - 1, i + 1)], points[max(0, i - 1)]));
      const g = grad(w, p, 0.12);
      // A band with a known front leans towards it, so its ends never flip over.
      const q = s.face ? add(g, s.face, 1.1) : g;
      return unit(add(q, t, -dot(q, t)));
    });
    // Where the band hangs clear of the bone it keeps facing the way it did before.
    const clear = points.map((p, i) => {
      const d = w(...p) - along(spec.thick, i / (ALONG - 1)) * thin * 0.5;
      return min(1, max(0, (d - 0.25) / 0.9));
    });
    ups ??= s.face && points.map(() => s.face);
    if (ups) up = up.map((g, i) => unit(g.map((v, j) => v * (1 - clear[i] * 0.97) + ups[i][j] * clear[i])));
    for (let n = 0; n < 14; n++)
      up = up.map((g, i) => unit(add(add(g, up[max(0, i - 1)]), up[min(ALONG - 1, i + 1)])));
    const sides = points.map((p, i) => {
      const t = unit(sub(points[min(ALONG - 1, i + 1)], points[max(0, i - 1)]));
      up[i] = unit(add(up[i], t, -dot(up[i], t)));
      const side = cross(t, up[i]);
      const u = i / (ALONG - 1),
        half = along(spec.wide, u) * thin * 0.5,
        near = min(spec.cut[0] ? 1 : i / 2.5, spec.cut[1] ? 1 : (ALONG - 1 - i) / 2.5, 1),
        need = (along(spec.thick, u) * thin * 0.3 + GAP) * near - (half > 1.2 ? 0.05 : 0.13) * (1 - near);
      // Let each edge settle down towards the bone, but never into it.
      return [-1, 1].map((k) => {
        const e = add(p, side, k * half * 0.92);
        let q = 1.1;
        const low = -half * (near < 1 && half < 1.2 ? 1.3 : 0.32);
        while (q > low && w(...add(e, up[i], q - 0.03)) > need) q -= 0.03;
        return s.free ? 0 : q * (1 - clear[i] * near);
      });
    });
    ups = up;
    for (let n = 0; n < 3; n++)
      for (const k of [0, 1]) {
        const v = sides.map((q) => q[k]);
        v.forEach((q, i) => {
          const m = (v[max(0, i - 1)] + 2 * q + v[min(ALONG - 1, i + 1)]) / 4;
          sides[i][k] = max(q - 0.02, m);
        });
      }
    // Last, lift any slice whose underside still touches something.
    const raised = points.map((p) => [...p]);
    for (let n = 0; n < (s.free ? 0 : 5); n++) {
      const lift = points.map((_, i) => {
        const u = i / (ALONG - 1);
        if ((!spec.cut[0] && u < 0.11) || (!spec.cut[1] && u > 0.89) || i === 0 || i === ALONG - 1) return 0;
        const t = unit(sub(raised[min(ALONG - 1, i + 1)], raised[max(0, i - 1)])),
          side = cross(t, up[i]);
        const half = along(spec.wide, u) * thin * 0.5,
          tall = along(spec.thick, u) * thin * 0.5;
        const [l, r] = sides[i];
        let most = 0;
        for (let k = -4; k <= (s.under ? 13 : 4); k++) {
          const x = k > 4 ? (k - 9) / 4 : k / 4,
            y = (k > 4 ? 1 : -1) * Math.pow(1 - x * x, 0.45);
          const h = y * tall + ((l + r) / 2) * x * x + ((r - l) / 2) * x;
          const q = add(add(raised[i], side, x * half), up[i], h),
            d = w(...q);
          // If what it touches is above it, duck instead.
          if (0.02 - d > Math.abs(most)) most = (0.02 - d) * (s.under && dot(grad(w, q), up[i]) < 0 ? -1 : 1);
        }
        return max(-0.25, min(0.25, most));
      });
      lift.forEach((v, i) => {
        const q = v < 0 ? v : max(v, lift[max(0, i - 1)] * 0.55, lift[min(ALONG - 1, i + 1)] * 0.55);
        if (q && i && i < ALONG - 1) raised[i] = add(raised[i], up[i], q);
      });
    }
    out.push({ points: raised.map((p) => [...p]), up, sides, stretch: stretch() });
  }
  return { rest, poses: out };
}
