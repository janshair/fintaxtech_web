// The things that go wrong with a roof, and how each one is put right: leaves
// in the gutter, a split in the lead, moss. Also the leaves the wind carries
// and the chalk cross that marks a visitor's own problem.
import {
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Vector3,
  Euler,
  type Material,
} from 'three';
import { leadSheet, rand } from './parts';
import { weather } from './surface';

export type Fault = 'slip' | 'gutter' | 'flashing' | 'moss';
export const FAULTS: Fault[] = ['slip', 'gutter', 'flashing', 'moss'];
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);

// ---- Leaves ----------------------------------------------------------------
function leafGeometry() {
  const s = new Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(0.2, -0.38, 0.34, -0.1, 0.24, 0.14);
  s.bezierCurveTo(0.18, 0.32, 0.06, 0.4, 0, 0.5);
  s.bezierCurveTo(-0.05, 0.38, -0.2, 0.3, -0.25, 0.1);
  s.bezierCurveTo(-0.33, -0.14, -0.17, -0.4, 0, -0.5);
  const g = new ShapeGeometry(s, 5);
  const p = g.attributes.position;
  // Folded a little along the midrib and curled at the tip.
  for (let i = 0; i < p.count; i++)
    p.setZ(i, Math.abs(p.getX(i)) * 0.45 + p.getY(i) * p.getY(i) * 0.5);
  g.computeVertexNormals();
  return g;
}
const leafTint = (r: () => number) => {
  const c = ['#6d4524', '#8a5a29', '#503620', '#94702f', '#5e5a2a', '#7b3d1f'];
  return new Color(c[Math.floor(r() * c.length)]).multiplyScalar(0.28 + r() * 0.34);
};
const leafMaterial = () =>
  new MeshStandardMaterial({ color: '#ffffff', roughness: 0.5, side: DoubleSide });

// A wet heap round the outlet, thinning out along the run.
export function createLeaves(count: number, gx: number, gz: number) {
  const mesh = new InstancedMesh(leafGeometry(), leafMaterial(), count);
  const r = rand(404);
  const list = Array.from({ length: count }, (_, i) => {
    const near = i < count * 0.72;
    const x = near ? gx + (r() + r() + r() - 1.5) * 0.24 : gx + 0.1 + r() * 0.95;
    const heap = near ? Math.exp(-(((x - gx) / 0.17) ** 2)) : 0.15;
    const across = r() * 2 - 1;
    return {
      p: new Vector3(
        Math.max(-1.02, x),
        -0.03 + heap * 0.052 * r() + across * across * 0.018,
        gz + across * 0.04,
      ),
      q: new Quaternion().setFromEuler(
        new Euler(-Math.PI / 2 + (r() - 0.5) * 1.1, (r() - 0.5) * 1.1, r() * 6.28),
      ),
      s: 0.05 + r() * 0.035,
      wait: r(),
      out: new Vector3((r() - 0.5) * 0.4, 0.42 + r() * 0.3, 0.16 + r() * 0.3),
      turn: new Quaternion().setFromEuler(new Euler(r() * 3, r() * 3, r() * 3)),
    };
  });
  list.forEach((_, i) => mesh.setColorAt(i, leafTint(r)));
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const m = new Matrix4(),
    p = new Vector3(),
    q = new Quaternion(),
    s = new Vector3();
  return {
    mesh,
    // 1 = blocked, 0 = clear. In between, handfuls lift out over the lip.
    set(amount: number, top: number) {
      mesh.visible = amount > 0.001;
      list.forEach((l, i) => {
        const e = clamp01((1 - amount) * 1.7 - l.wait * 0.7);
        const k = smooth(e);
        p.copy(l.p).addScaledVector(l.out, k);
        p.y += top;
        q.copy(l.q).slerp(l.turn, k);
        s.setScalar(l.s * (1 - smooth(clamp01((e - 0.62) / 0.38))) + 1e-5);
        mesh.setMatrixAt(i, m.compose(p, q, s));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

// A few leaves tumbling past when it blows.
export function createGust(count: number) {
  const mesh = new InstancedMesh(leafGeometry(), leafMaterial(), count);
  const r = rand(77);
  const seeds = Array.from({ length: count }, () => [r(), r(), r(), r()]);
  seeds.forEach((_, i) => mesh.setColorAt(i, leafTint(r).multiplyScalar(2)));
  mesh.frustumCulled = false;
  const m = new Matrix4(),
    p = new Vector3(),
    q = new Quaternion(),
    e = new Euler(),
    s = new Vector3();
  return {
    mesh,
    set(time: number, amount: number) {
      mesh.visible = amount > 0.02;
      if (!mesh.visible) return;
      seeds.forEach(([a, b, c, d], i) => {
        const t = (time * (0.32 + a * 0.24) + b) % 1;
        // Up the slope and over the ridge, so none crosses the roof itself.
        p.set(-2.2 + t * 4.4, 0, 0.95 - c * 1.9);
        const over = Math.abs(p.x) < 1.15 ? smooth(clamp01((1.3 - Math.abs(p.x)) / 0.3)) : 0;
        const roof = p.z > 0.75 ? 0.9 : 1.98;
        p.y =
          0.35 +
          d * 1.4 +
          (roof + d * 0.5 - (0.35 + d * 1.4)) * over +
          Math.sin(time * 3 + a * 9) * 0.07;
        q.setFromEuler(e.set(time * (2 + a * 3), time * (1 + b * 3) + c * 6, d * 6));
        s.setScalar(0.055 * amount * smooth(Math.min(1, t * 6, (1 - t) * 6)));
        mesh.setMatrixAt(i, m.compose(p, q, s));
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

// ---- Overflow --------------------------------------------------------------
// The strands of water that come over the front lip of a blocked gutter.
export function createOverflow(gx: number, z: number) {
  const g = new PlaneGeometry(0.78, 1, 40, 1);
  const uniforms = { ...weather, uOn: { value: 0 } };
  const mesh = new Mesh(
    g,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms,
      vertexShader: `varying vec2 vQ; void main(){ vQ = uv; vec3 p = position;
        p.z += .03 * sqrt(max(0., 1. - uv.y)) + .006 * sin(uv.x * 31.);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
      fragmentShader: `uniform float uTime, uRain, uOn; varying vec2 vQ;
        float h(float n){ return fract(sin(n * 91.7) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); float a = i.x + i.y * 57.;
          return mix(mix(h(a), h(a + 1.), f.x), mix(h(a + 57.), h(a + 58.), f.x), f.y); }
        void main(){
          float fall = 1. - vQ.y, x = vQ.x + (n(vec2(vQ.x * 9., fall * 3. - uTime * 2.)) - .5) * .03 * fall;
          float id = floor(x * 26.), f = fract(x * 26.) - .5, on = step(.36, h(id + 3.));
          float w = mix(.36, .13, smoothstep(0., .5, fall)) * (.5 + .7 * h(id));
          float strand = on * smoothstep(w, w * .25, abs(f + (h(id + 9.) - .5) * .4));
          // Strands thin, then break into beads on the way down.
          float beads = n(vec2(id * 3., sqrt(fall) * 19. - uTime * (7. + 2. * h(id))));
          strand *= mix(1., smoothstep(.32, .6, beads), smoothstep(.12, .5, fall));
          float edge = smoothstep(0., .1, vQ.x) * smoothstep(1., .75, vQ.x);
          vec3 c = mix(vec3(.36, .44, .47), vec3(.93, .97, .98), smoothstep(.15, 0., abs(f - .06)) * .8 + .2 * beads);
          gl_FragColor = vec4(c, strand * edge * .72 * uOn * smoothstep(.3, .8, uRain));
        }`,
    }),
  );
  mesh.position.set(gx + 0.22, 0, z);
  mesh.renderOrder = 4;
  return { mesh, on: uniforms.uOn };
}

// ---- Moss ------------------------------------------------------------------
export type MossSpot = { p: Vector3; n: Vector3; key: number };
function clump(seed: number) {
  // Merge the seams of the icosahedron so the noise never opens a crack.
  const g = new IcosahedronGeometry(1, 2);
  const p = g.attributes.position;
  const r = rand(seed),
    a = Array.from({ length: 9 }, () => r() * 6.28);
  for (let i = 0; i < p.count; i++) {
    const v = new Vector3(p.getX(i), p.getY(i), p.getZ(i));
    const bump =
      1 +
      0.2 * Math.sin(v.x * 3.1 + a[0]) * Math.sin(v.z * 3.7 + a[1]) +
      0.13 * Math.sin(v.x * 8 + a[2]) * Math.sin(v.y * 7 + a[3]) * Math.sin(v.z * 9 + a[4]) +
      0.07 * Math.sin(v.x * 19 + a[5]) * Math.sin(v.z * 21 + a[6]) * Math.sin(v.y * 17 + a[7]);
    v.multiplyScalar(bump);
    p.setXYZ(i, v.x, Math.max(-0.12, v.y * 0.62), v.z);
  }
  g.computeVertexNormals();
  return g;
}
// Tiny leaves catching the light: speckle in the shader, not in geometry.
function mossMaterial() {
  const m = new MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, weather);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vM;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvM = position * length(instanceMatrix[0].xyz) * 420. + instanceMatrix[3].xyz * 90.;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWet; varying vec3 vM;
        float mh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
        float mn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(mix(mh(i), mh(i+vec3(1,0,0)), f.x), mix(mh(i+vec3(0,1,0)), mh(i+vec3(1,1,0)), f.x), f.y),
            mix(mix(mh(i+vec3(0,0,1)), mh(i+vec3(1,0,1)), f.x), mix(mh(i+vec3(0,1,1)), mh(i+vec3(1,1,1)), f.x), f.y), f.z); }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float tuft = mn(vM) * .6 + mn(vM * 2.3) * .4;
        diffuseColor.rgb *= mix(.22, 1.35, tuft * tuft * 1.5) * (1. - .22 * uWet);
        diffuseColor.rgb += vec3(.03, .03, .006) * smoothstep(.62, .8, tuft);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `normal = normalize(normal + .9 * (vec3(mn(vM * 1.2 + 5.), mn(vM * 1.2 + 17.), mn(vM * 1.2 + 31.)) - .5));`,
      );
  };
  return m;
}
export function createMoss(spots: MossSpot[], seed: number) {
  const r = rand(seed);
  const material = mossMaterial();
  const group = new Group();
  const kinds = [1, 2, 3].map((k) => clump(k * 37 + seed));
  const list = spots.map((s) => ({
    ...s,
    q: new Quaternion()
      .setFromUnitVectors(new Vector3(0, 1, 0), s.n)
      .multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), r() * 6.28)),
    s: new Vector3().setScalar(0.008 + 0.024 * Math.pow(r(), 2.4)),
    k: Math.floor(r() * 3),
    wait: r() * 0.12,
  }));
  list.forEach((l) => {
    l.s.x *= 1 + r() * 0.7;
    l.s.y *= 0.5 + r() * 0.3;
  });
  const meshes = kinds.map((g, k) => {
    const mine = list.filter((l) => l.k === k);
    const mesh = new InstancedMesh(g, material, mine.length);
    mine.forEach((_, i) =>
      mesh.setColorAt(
        i,
        new Color(['#414a20', '#4d5324', '#363f1d', '#5a5a2a'][Math.floor(r() * 4)]).multiplyScalar(
          0.7 + r() * 0.35,
        ),
      ),
    );
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    group.add(mesh);
    return { mesh, mine };
  });
  const m = new Matrix4(),
    p = new Vector3(),
    s = new Vector3();
  return {
    group,
    // 1 = mossy, 0 = clean. A stiff brush works from the top course down.
    set(amount: number) {
      group.visible = amount > 0.001;
      for (const { mesh, mine } of meshes) {
        mine.forEach((l, i) => {
          const e = smooth(clamp01(((1 - amount) * 1.45 - l.key - l.wait) / 0.3));
          p.copy(l.p).addScaledVector(l.n, 0.05 * e);
          p.y -= 0.16 * e;
          p.z += 0.2 * e;
          s.copy(l.s).multiplyScalar(1 - e + 1e-5);
          mesh.setMatrixAt(i, m.compose(p, l.q, s));
        });
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

// ---- Lead ------------------------------------------------------------------
type Path = [number, number][];
// The front apron: an old sheet split from the bend to its edge, and a new one
// that starts folded up the brickwork and is dressed down over the tiles.
export function createApron(options: {
  x0: number;
  x1: number;
  bend: [number, number]; // z, y where it turns out from the wall
  pitch: number;
  reach: number;
  material: Material;
  follow: (x: number) => number;
}) {
  const { x0, x1, bend, pitch, reach, material, follow } = options;
  const path = (fold: number): Path => {
    const a = -pitch + (pitch + Math.PI / 2 - 0.06) * fold;
    const at = (d: number): [number, number] => [
      bend[0] + 0.0015 + d * Math.cos(a),
      bend[1] + d * Math.sin(a) + 0.004,
    ];
    return [[bend[0], bend[1] + 0.073], bend, at(0.008), at(0.06), at(0.13), at(reach)];
  };
  const old = new Group();
  const split = x0 + (x1 - x0) * 0.44;
  const jag = (v: number) =>
    (Math.sin(v * 23) * 0.35 + Math.sin(v * 61 + 1) * 0.35 + Math.sin(v * 127) * 0.2) * 0.02 * v;
  for (const side of [-1, 1]) {
    const g = leadSheet(
      side < 0 ? x0 : split,
      side < 0 ? split : x1,
      path(0),
      3 + side,
      0.003,
      follow,
    );
    const p = g.attributes.position,
      uv = g.attributes.uv;
    const long = uv.getY(p.count - 1);
    for (let i = 0; i < p.count; i++) {
      const v = clamp01((uv.getY(i) / long - 0.3) / 0.7);
      const d = Math.abs(p.getX(i) - split);
      const near = Math.max(0, 1 - d / 0.03);
      // The torn edges wander apart and curl up off the slates.
      p.setX(i, p.getX(i) + jag(v * 2) * near + side * near * near * (0.004 + 0.022 * v));
      const curl = Math.exp(-d / 0.026) * (0.008 + 0.028 * v) * (v > 0 ? 1 : 0);
      p.setY(i, p.getY(i) + curl);
      p.setZ(i, p.getZ(i) + curl * 0.7);
    }
    g.computeVertexNormals();
    const m = new Mesh(g, material);
    m.castShadow = m.receiveShadow = true;
    old.add(m);
  }
  const frames = [0, 0.33, 0.66, 1].map((f) => leadSheet(x0, x1, path(f), 3, 0.0022, follow));
  const fresh = new Mesh(frames[0].clone(), material);
  fresh.castShadow = fresh.receiveShadow = true;
  const group = new Group();
  group.add(old, fresh);
  let shown = -1;
  return {
    group,
    frames: frames as BufferGeometry[],
    // 1 = split, 0 = mended.
    set(amount: number) {
      if (amount === shown) return;
      shown = amount;
      const e = 1 - amount;
      const off = smooth(clamp01(e / 0.3));
      old.visible = off < 1;
      old.position.set(0, 0.16 * off, 0.22 * off);
      old.scale.setScalar(1);
      old.rotation.x = 0;
      fresh.visible = e > 0.22;
      const t = clamp01((e - 0.22) / 0.78);
      // Folds down fast, then a last tap with the dresser.
      const fold =
        t >= 1
          ? 0
          : Math.max(0, 1 - Math.pow(t / 0.8, 2.2)) +
            (t > 0.8 ? 0.05 * Math.sin(((t - 0.8) / 0.2) * Math.PI) : 0);
      const f = Math.min(2.999, fold * 3),
        i = Math.floor(f);
      const a = frames[i].attributes.position.array,
        b = frames[i + 1].attributes.position.array,
        to = fresh.geometry.attributes.position;
      for (let k = 0; k < to.array.length; k++) to.array[k] = a[k] + (b[k] - a[k]) * (f - i);
      to.needsUpdate = true;
      fresh.geometry.computeVertexNormals();
    },
  };
}

// ---- The chalk cross -------------------------------------------------------
export function createCross() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const c = canvas.getContext('2d')!;
  const r = rand(12);
  c.fillStyle = '#fbfaf2';
  // Two strokes with the side of the stick: thousands of grains, thin in places.
  for (const [x0, y0, x1, y1] of [
    [38, 46, 214, 208],
    [216, 38, 44, 216],
  ])
    for (let i = 0; i < 5200; i++) {
      const t = r(),
        w = (r() + r() - 1) * 15,
        l = Math.hypot(x1 - x0, y1 - y0);
      const x = x0 + (x1 - x0) * t + (-(y1 - y0) / l) * w + Math.sin(t * 5) * 4;
      const y = y0 + (y1 - y0) * t + ((x1 - x0) / l) * w;
      c.globalAlpha = 0.35 + 0.65 * r();
      const s = 1 + r() * 3.2;
      c.fillRect(x, y, s, s * (0.6 + r()));
    }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  const mesh = new Mesh(
    new PlaneGeometry(0.27, 0.27),
    new MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      toneMapped: false,
      polygonOffset: true,
      polygonOffsetFactor: -6,
      polygonOffsetUnits: -6,
    }),
  );
  mesh.visible = false;
  mesh.renderOrder = 4;
  return mesh;
}
