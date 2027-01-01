// The molar, described as signed-distance shapes (negative inside).
// Modelled on the general form of a lower first molar: five cusps, a buccal
// groove, a pinched neck and two flattened roots. Units: the crown is about 2 wide.
// x runs front to back along the jaw, y is up, +z faces the viewer.
const { abs, max, min, sqrt, exp, sin, cos, atan2, pow, hypot, PI } = Math;
const clamp = (v, a = 0, b = 1) => max(a, min(b, v));
const step = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => a + (b - a) * t;
const bell = (v, w) => exp(-(v * v) / (w * w));
export const smin = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
export const smax = (a, b, k) => -smin(-a, -b, k);

// Smooth curve through [y, value] keys.
const curve = (keys) => (y) => {
  if (y <= keys[0][0]) return keys[0][1];
  const n = keys.length - 1;
  if (y >= keys[n][0]) return keys[n][1];
  let i = 0;
  while (y > keys[i + 1][0]) i++;
  const [x1, p1] = keys[i],
    [x2, p2] = keys[i + 1];
  const [x0, p0] = keys[i - 1] ?? [2 * x1 - x2, p1],
    [x3, p3] = keys[i + 2] ?? [2 * x2 - x1, p2];
  const t = (y - x1) / (x2 - x1),
    d = x2 - x1;
  const m1 = ((p2 - p0) / (x2 - x0)) * d,
    m2 = ((p3 - p1) / (x3 - x1)) * d;
  const t2 = t * t,
    t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * p1 + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * p2 + (t3 - t2) * m2
  );
};

// ---- Crown ---------------------------------------------------------------------------
const halfX = curve([
  [-0.3, 0.72],
  [-0.05, 0.79],
  [0.12, 0.87],
  [0.35, 0.99],
  [0.62, 1.07],
  [0.88, 1.05],
  [1.12, 0.97],
  [1.45, 0.82],
]);
const halfZ = curve([
  [-0.3, 0.63],
  [-0.05, 0.71],
  [0.12, 0.81],
  [0.35, 0.92],
  [0.62, 0.95],
  [0.88, 0.89],
  [1.12, 0.79],
  [1.45, 0.64],
]);

// [x, z, height, steepness]
const cusps = [
  [-0.5, 0.43, 1.45, 0.66],
  [0.12, 0.47, 1.42, 0.68],
  [0.62, 0.2, 1.32, 0.68],
  [-0.43, -0.45, 1.5, 0.72],
  [0.34, -0.45, 1.46, 0.72],
];
export function table(x, z, soft = false) {
  // A slight wander keeps the grooves from looking ruled.
  const wx = x + 0.035 * sin(z * 7 + 1.3) + 0.018 * sin(z * 15 + x * 5),
    wz = z + 0.035 * sin(x * 6.3 + 0.4) + 0.018 * sin(x * 14 - z * 4);
  let top = -9,
    next = -9;
  for (const [cx, cz, h, s] of cusps) {
    const dx = wx - cx,
      dz = wz - cz,
      d = sqrt(dx * dx + dz * dz + 0.012);
    // Ridges run down each cusp, with shallow grooves between them.
    const a = atan2(dz, dx) - atan2(-cz, -cx);
    const v =
      h -
      s * pow(d, 1.12) +
      (soft ? 0 : 0.05) * cos(a * 3) * step(0.08, 0.35, d) * (1 - step(0.5, 0.8, d));
    if (v > top) {
      next = top;
      top = v;
    } else if (v > next) next = v;
  }
  let h = -smin(-top, -next, soft ? 0.42 : 0.07);
  if (!soft) h -= 0.06 * bell(top - next, 0.07); // the main fissures
  // Raised rims front and back stop the grooves running off the edge.
  const rim = (c, height) => height - 3.4 * (x - c) ** 2 - 0.25 * z * z;
  h = smax(h, rim(-0.8, 1.2), 0.08);
  h = smax(h, rim(0.84, 1.13), 0.08);
  return h;
}
function crownRaw(x, y, z, soft = false) {
  let a = halfX(y),
    b = halfZ(y);
  const high = step(0.3, 1.05, y);
  if (z > 0) b *= 1 - high * (0.085 * bell(x + 0.19, 0.11) + 0.065 * bell(x - 0.43, 0.1));
  else b *= 1 - high * 0.085 * bell(x + 0.05, 0.12);
  b *= 1 - 0.07 * x;
  // The face leans in towards the tongue, as lower molars do.
  const cz = z + 0.07 * step(0.3, 1.4, y) * 1;
  const u = abs(x) / a,
    v = abs(cz) / b,
    n = mix(2.25, 2.7, step(0, 0.7, y));
  const side = (pow(pow(u, n) + pow(v, n), 1 / n) - 1) * min(a, b);
  const above = (y - table(x, z, soft)) * 0.82;
  return smax(smax(side, above, 0.2), -0.28 - y, 0.1);
}
const E = 1e-3;
const level = (f) => (x, y, z) => {
  const d = f(x, y, z);
  const gx = f(x + E, y, z) - d,
    gy = f(x, y + E, z) - d,
    gz = f(x, y, z + E) - d;
  return (d * E) / max(E * 0.35, hypot(gx, gy, gz));
};
const crown = level(crownRaw);

// ---- Roots ---------------------------------------------------------------------------
function root(x, y, z, s) {
  const length = s < 0 ? 1.86 : 1.74,
    from = 0.25;
  const t = (from - y) / (length + from);
  const tt = clamp(t);
  const cx = s * (0.42 + 0.17 * sin(PI * min(1, tt * 1.15))) + 0.2 * tt * tt * tt + 0.05 * tt;
  // The last part closes as half an ellipsoid, so the tip is properly round.
  const tip = max(0, (t - 0.74) / 0.26);
  const rz = mix(0.64, 0.24, pow(tt, 1.25));
  const rx = mix(0.4, 0.18, pow(tt, 0.9)) * (1 - 0.2 * bell(z, rz * 0.45) * (1 - tt));
  const dx = (x - cx) / rx,
    dz = z / rz;
  return max((sqrt(dx * dx + dz * dz + tip * tip) - 1) * min(rx, rz), y - 0.4);
}
function trunk(x, y, z) {
  const t = clamp((0.2 - y) / 0.9);
  const a = mix(0.83, 0.76, t),
    b = mix(0.74, 0.62, t) * (1 - 0.16 * t * bell(x, 0.24));
  const d = (hypot(x / a, z / b) - 1) * min(a, b);
  return smax(d, max(y - 0.35, -0.42 - y + 0.25 * x * x), 0.18);
}
const roots = (x, y, z) =>
  smin(smin(root(x, y, z, -1), root(x, y, z, 1), 0.16), trunk(x, y, z), 0.14);

// Where enamel stops: lower on the faces, higher between teeth.
export const neck = (x, z) => 0.05 - (0.1 * (z * z - x * x)) / (x * x + z * z + 0.05);

// ---- The parts -----------------------------------------------------------------------
const thickness = (x, y, z) => 0.07 + 0.165 * step(-0.02, 0.95, y - neck(x, z));
// Dentine follows the crown, with soft dips where the enamel has grooves.
const softCrown = level((x, y, z) => crownRaw(x, y, z, true));
const core = (x, y, z) => softCrown(x, y, z) + thickness(x, y, z);
const rootBody = level((x, y, z) => smin(roots(x, y, z), crownRaw(x, y, z) + 0.045, 0.06));
export const whole = (x, y, z) => min(crown(x, y, z), rootBody(x, y, z));

const capsule = (x, y, z, a, b, ra, rb) => {
  const bx = b[0] - a[0],
    by = b[1] - a[1],
    bz = b[2] - a[2];
  const t = clamp(
    ((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz),
  );
  return hypot(x - a[0] - bx * t, y - a[1] - by * t, z - a[2] - bz * t) - mix(ra, rb, t);
};
export function pulp(x, y, z) {
  // A soft chamber with a horn under each cusp and a canal down each root.
  const q = [abs(x) / 0.5, abs(y - 0.12) / 0.27, abs(z) / 0.36];
  let d = (pow(q[0] ** 3 + q[1] ** 3 + q[2] ** 3, 1 / 3) - 1) * 0.27;
  for (const [cx, cz, h] of cusps)
    d = smin(
      d,
      capsule(x, y, z, [cx * 0.62, 0.2, cz * 0.6], [cx * 0.8, h - 0.9, cz * 0.8], 0.17, 0.085),
      0.2,
    );
  const canal = (s, z0, r) => {
    const path = (t) => {
      const yy = 0.05 - t * 1.5,
        tt = (0.25 - yy) / 2.05;
      return [
        s * (0.42 + 0.17 * sin(PI * min(1, tt * 1.15))) + 0.2 * tt ** 3 + 0.05 * tt,
        yy,
        z0 * (1 - 0.72 * t),
      ];
    };
    let m = 9;
    for (let i = 0; i < 8; i++)
      m = min(
        m,
        capsule(
          x,
          y,
          z,
          path(i / 8),
          path((i + 1) / 8),
          mix(r, r * 0.42, i / 8),
          mix(r, r * 0.42, (i + 1) / 8),
        ),
      );
    return m;
  };
  d = smin(d, canal(-1, 0.25, 0.125), 0.16);
  d = smin(d, canal(-1, -0.25, 0.125), 0.16);
  d = smin(d, canal(1, 0, 0.15), 0.16);
  return d;
}

// ---- Gum and bone: a neat slice with a window cut in the front ---------------------------
export const SLICE = { x: 1.56, z: 0.98, bottom: -2.14, window: 0.24 };
const gumTop = (x, z) => {
  // Hugs the neck in a scallop: high between teeth, lower on the faces.
  const ax = abs(x);
  const papilla = 0.27 * bell(ax - 1.1, 0.46) * bell(z, 0.7);
  const fall = 0.3 * pow(abs(z) / 1.0, 4);
  return 0.2 + papilla - fall - 0.05 * bell(x, 0.55) * step(0.2, 0.7, abs(z));
};
const boneTop = (x, z) =>
  -0.34 + 0.12 * bell(abs(x) - 1.1, 0.4) * bell(z, 0.7) - 0.26 * pow(abs(z) / 1.06, 2.4);
// Cut flat at both ends like a slice, with `body` rounded over front and back.
const sliced = (x, body, k) => smax(body, abs(x) - SLICE.x, k);
// Front edge of the gum bulges and rolls under, so it reads as soft tissue.
function gumBody(x, y, z) {
  let d = smax(abs(z) - SLICE.z, (y - gumTop(x, z)) * 0.86, 0.42);
  const under = -0.46 - 0.07 * bell(x, 0.8) + 0.05 * step(0.9, 1.6, abs(x)) - y;
  return sliced(x, smax(d, under, 0.3), 0.07);
}
export const gum = (socket) => (x, y, z) => {
  let d = gumBody(x, y, z);
  d = smax(d, min((boneTop(x, z) - y) * 0.9, SLICE.window - z + 0.01), 0.03); // room for the bone
  return smax(d, -(socket(x, y, z) + 0.01), 0.07);
};
export const bone = (socket) => (x, y, z) => {
  let d = sliced(x, smax(abs(z) - SLICE.z + 0.03, (y - boneTop(x, z)) * 0.9, 0.14), 0.05);
  d = smax(d, SLICE.bottom - y, 0.08);
  d = smax(d, z - SLICE.window, 0.05);
  return smax(d, -(socket(x, y, z) - 0.035), 0.05);
};

// ---- Implant socket (the post itself is turned in the page's own code) --------------------
export const POST = { top: -0.3, bottom: -1.76, r: 0.33 };
const post = (x, y, z) => {
  const t = clamp((POST.top - y) / (POST.top - POST.bottom));
  const r = POST.r * mix(1, 0.72, t * t);
  return smax(hypot(x, z) - r - 0.035, POST.bottom - 0.05 - y, 0.1);
};
const collar = (x, y, z) => min(hypot(x, z) - mix(0.4, 0.74, step(-0.45, 0.1, y)), 9);

// Small areas that are missing and then rebuilt.
export const CAVITY = { at: [-0.34, 1.3, -0.22], r: [0.15, 0.16, 0.13] };
export const CHIP = { at: [-0.64, 1.74, 0.64], r: [0.62, 0.58, 0.6] };

// The bare surface left behind in one of those areas: a shallow dish just
// under the enamel.
const scoop = ({ at, r }) => {
  const m = min(...r);
  return (x, y, z) => {
    const hole = (hypot((x - at[0]) / r[0], (y - at[1]) / r[1], (z - at[2]) / r[2]) - 1) * m;
    return smax(smax(crown(x, y, z) + 0.008, 0.006 - hole, 0.004), hole - 0.11, 0.01);
  };
};

const cut = (x, z) => neck(x, z) - 0.0;
export const parts = {
  enamel: {
    step: 0.026,
    keep: 0.3,
    bounds: [
      [-1.2, -0.25, -1.1],
      [1.2, 1.7, 1.1],
    ],
    f: (x, y, z) => smax(smax(crown(x, y, z), 0.012 - core(x, y, z), 0.02), cut(x, z) - y, 0.035),
  },
  dentine: {
    step: 0.036,
    keep: 0.3,
    bounds: [
      [-1.1, -0.35, -1],
      [1.1, 1.5, 1],
    ],
    f: (x, y, z) =>
      smax(smax(core(x, y, z), cut(x, z) - 0.02 - y, 0.03), -(pulp(x, y, z) - 0.015), 0.03),
  },
  root: {
    step: 0.034,
    keep: 0.26,
    bounds: [
      [-1.1, -2, -1],
      [1.2, 0.35, 1],
    ],
    f: (x, y, z) =>
      smax(smax(rootBody(x, y, z), y - cut(x, z) + 0.02, 0.03), -(pulp(x, y, z) - 0.015), 0.03),
  },
  pulp: {
    step: 0.03,
    keep: 0.35,
    bounds: [
      [-0.9, -1.95, -0.7],
      [1.0, 0.85, 0.7],
    ],
    f: pulp,
  },
  gum: {
    step: 0.04,
    keep: 0.3,
    bounds: [
      [-1.75, -0.8, -1.2],
      [1.75, 0.5, 1.2],
    ],
    f: gum(whole),
  },
  bone: {
    step: 0.026,
    keep: 0.13,
    bounds: [
      [-1.75, -2.25, -1.15],
      [1.7, 0.1, 0.4],
    ],
    f: bone(whole),
  },
  gumHealed: {
    step: 0.04,
    keep: 0.25,
    bounds: [
      [-1.75, -0.8, -1.2],
      [1.75, 0.5, 1.2],
    ],
    f: gum(collar),
  },
  boneHealed: {
    step: 0.03,
    keep: 0.12,
    bounds: [
      [-1.75, -2.25, -1.15],
      [1.7, 0.1, 0.4],
    ],
    f: bone(post),
  },
  aligner: {
    step: 0.036,
    keep: 0.3,
    bounds: [
      [-1.3, 0, -1.2],
      [1.3, 1.8, 1.2],
    ],
    f: (x, y, z) => smax(crown(x, y, z) - 0.05, 0.16 + neck(x, z) - y, 0.03),
  },
  cavity: {
    step: 0.022,
    keep: 0.5,
    bounds: [
      [-0.65, 0.95, -0.55],
      [0, 1.6, 0.1],
    ],
    f: scoop(CAVITY),
  },
  chip: {
    step: 0.03,
    keep: 0.5,
    bounds: [
      [-1.1, 0.8, -0.15],
      [0.1, 1.6, 1],
    ],
    f: scoop(CHIP),
  },
};
