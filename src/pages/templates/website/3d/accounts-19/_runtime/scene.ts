// The Kettle & Ledger paperwork, built entirely in code: a loose storm of
// receipts, bank statements, invoices, payslips and tax letters, and one grey
// marbled lever arch binder with a cloth spine, a label window, a ring
// mechanism and coloured dividers. Papers are one instanced mesh of bent
// planes; their printed marks are bars and boxes drawn to a canvas (no names,
// numbers or logos). No downloaded models, textures or HDRIs.
//
// Binder space, in centimetres: the back cover lies on y = 0 with the spine
// hinged along x = 0 and the papers to the right (+x). The world group is
// measured in CSS pixels at the focal plane, so the controller can place the
// binder over any HTML box.
import {
  BoxGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  DirectionalLight,
  DoubleSide,
  Euler,
  Group,
  HemisphereLight,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshDepthMaterial,
  MeshLambertMaterial,
  MeshMatcapMaterial,
  NeutralToneMapping,
  NoColorSpace,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  RGBADepthPacking,
  Scene,
  ShadowMaterial,
  SRGBColorSpace,
  TorusGeometry,
  Vector3,
  Vector4,
  WebGLRenderer,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type Source = 'storm' | 'box' | 'stack' | 'tablet' | 'single';
export type Show = 'storm' | 'open' | 'tabs' | 'closed' | 'layers' | 'flow';
export type DividerSpec = { id: string; label: string; colour: string; tab: number };
export type Placement = {
  x: number;
  y: number;
  scale: number;
  spin: number;
  tilt: number;
  visible: number;
};
export type Bounds = { x0: number; x1: number; y0: number; y1: number; z0: number; z1: number };
// What the controller asks for. Numbers ease; the rest applies at once.
export type Goal = {
  sort: number; // 0 papers at their source, 1 filed
  explode: number; // "Inside the binder": 0 together, 1 fanned apart
  close: boolean;
  source: Source;
  show: number; // how many papers are on the desk
  dividers: string[]; // divider ids, top of the stack first
  pull: string; // divider pulled out and glowing ('*' lifts them all)
  active: number; // highlighted section in the layers moment, or -1
  spine: string; // cloth colour
};

const INK = '#1e2230';
const W = 25.5, // cover width (x)
  D = 31.5, // cover depth (z)
  T = 0.32, // board thickness
  S = 7.6, // spine width: the closed binder's height
  PX = 1.4, // left edge of the paper
  SHEET: [number, number] = [21, 29.7],
  FRONT = -S - W / 2; // centre of the open front cover, where sources sit

// Each kind of paper belongs to one section: receipts to Receipts, bank
// statements to Bank, invoices to Sales, payslips to Wages, letters to Tax.
const KINDS: { tab: number; size: [number, number] }[] = [
  { tab: 0, size: [8, 19] },
  { tab: 1, size: [21, 29.7] },
  { tab: 2, size: [21, 29.7] },
  { tab: 3, size: [21, 10.5] },
  { tab: 4, size: [21, 29.7] },
];

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);
const smooth = (t: number) => {
  t = clamp01(t);
  return t * t * (3 - 2 * t);
};
// Ease out with a small settle past the end and back: papers flatten with it.
const settle = (t: number) => {
  t = clamp01(t);
  return 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}
const breathe = () => new Promise((r) => requestAnimationFrame(() => r(undefined)));

// ------------------------------------------------------------ canvas art
type Kind = 'receipt' | 'statement' | 'invoice' | 'payslip' | 'letter';
const KIND_NAMES: Kind[] = ['receipt', 'statement', 'invoice', 'payslip', 'letter'];
// One atlas for all five kinds. R is printed ink, G is where the section
// colour goes (a highlighter line, reconciling ticks, a stamp, a band), B is
// paper fibre and A is the paper's outline (torn ends on the receipt).
function paperAtlas(res: number) {
  const AW = 2048 * res,
    AH = 1024 * res;
  const make = () => {
    const c = document.createElement('canvas');
    c.width = AW;
    c.height = AH;
    const g = c.getContext('2d')!;
    g.scale(res, res);
    return { c, g };
  };
  const ink = make(),
    mask = make(),
    shape = make();
  const I = ink.g,
    M = mask.g,
    A = shape.g;
  const rand = seeded(7);
  const r = (a: number, b: number) => a + rand() * (b - a);
  type Cell = { x: number; y: number; w: number; h: number };
  const cells: Record<Kind, Cell> = {
    receipt: { x: 0, y: 0, w: 300, h: 712 },
    statement: { x: 312, y: 0, w: 560, h: 792 },
    invoice: { x: 884, y: 0, w: 560, h: 792 },
    letter: { x: 1456, y: 0, w: 560, h: 792 },
    payslip: { x: 312, y: 804, w: 560, h: 280 },
  };
  const bar = (c: Cell, x: number, y: number, w: number, h: number, v = 150) => {
    I.fillStyle = `rgb(${v},${v},${v})`;
    I.beginPath();
    I.roundRect(c.x + x, c.y + y, w, h, Math.min(h / 2, 3));
    I.fill();
  };
  const line = (c: Cell, x: number, y: number, w: number, v = 70, h = 2) => {
    I.fillStyle = `rgb(${v},${v},${v})`;
    I.fillRect(c.x + x, c.y + y, w, h);
  };
  const mark = (draw: (m: CanvasRenderingContext2D) => void) => {
    M.save();
    M.fillStyle = M.strokeStyle = '#fff';
    draw(M);
    M.restore();
  };

  A.fillStyle = '#fff';
  for (const [k, c] of Object.entries(cells))
    if (k !== 'receipt') A.fillRect(c.x + 2, c.y + 2, c.w - 4, c.h - 4);
  {
    // Torn zigzag ends.
    const c = cells.receipt;
    A.beginPath();
    A.moveTo(c.x + 2, c.y + 14);
    for (let x = 0; x <= c.w - 4; x += 15) A.lineTo(c.x + 2 + x, c.y + ((x / 15) % 2 ? 2 : 14));
    A.lineTo(c.x + c.w - 2, c.y + c.h - 14);
    for (let x = c.w - 4; x >= 0; x -= 15)
      A.lineTo(c.x + 2 + x, c.y + c.h - ((x / 15) % 2 ? 2 : 14));
    A.closePath();
    A.fill();
  }
  {
    // Receipt: centred header, item rows, dashed rules, a highlighted total.
    const c = cells.receipt;
    bar(c, 110, 40, 80, 26, 190);
    bar(c, 70, 80, 160, 8, 120);
    bar(c, 95, 96, 110, 8, 120);
    for (let x = 24; x < c.w - 24; x += 14) line(c, x, 126, 7, 120);
    let y = 150;
    for (let i = 0; i < 11; i++, y += 26) {
      bar(c, 24, y, r(80, 170), 9, 150);
      bar(c, c.w - 24 - r(36, 56), y, 46, 9, 160);
    }
    for (let x = 24; x < c.w - 24; x += 14) line(c, x, y + 4, 7, 120);
    bar(c, 24, y + 24, 90, 14, 215);
    bar(c, c.w - 94, y + 24, 70, 14, 215);
    const ty = y;
    mark((m) => {
      m.globalAlpha = 0.85;
      m.beginPath();
      m.roundRect(c.x + 16, c.y + ty + 16, c.w - 32, 30, 8);
      m.fill();
    });
    for (let x = 0; x < 180; x += 6) if (rand() > 0.35) line(c, 60 + x, y + 70, 3, 200, 44);
  }
  {
    // Bank statement: header, address block, rows with reconciling ticks.
    const c = cells.statement;
    I.fillStyle = 'rgb(200,200,200)';
    I.beginPath();
    I.arc(c.x + 62, c.y + 62, 24, 0, Math.PI * 2);
    I.fill();
    bar(c, 100, 50, 130, 14, 190);
    bar(c, 100, 72, 90, 8, 120);
    bar(c, 360, 50, 150, 10, 140);
    bar(c, 360, 68, 120, 8, 120);
    for (let i = 0; i < 4; i++) bar(c, 40, 120 + i * 16, r(110, 170), 8, 110);
    line(c, 40, 210, c.w - 80, 160, 3);
    let y = 228;
    for (let i = 0; i < 19; i++, y += 27) {
      bar(c, 40, y, 44, 8, 130);
      bar(c, 100, y, r(120, 230), 8, 150);
      bar(c, 400, y, 50, 8, 150);
      bar(c, 466, y, 50, 8, 130);
      line(c, 40, y + 17, c.w - 80, 40, 1);
      const ty = y;
      if (i % 3 !== 1)
        mark((m) => {
          m.lineWidth = 4;
          m.lineCap = m.lineJoin = 'round';
          m.beginPath();
          m.moveTo(c.x + 528, c.y + ty + 3);
          m.lineTo(c.x + 534, c.y + ty + 10);
          m.lineTo(c.x + 546, c.y + ty - 4);
          m.stroke();
        });
    }
  }
  {
    // Invoice: bold title block, two address blocks, items, total, a stamp ring.
    const c = cells.invoice;
    bar(c, 40, 50, 120, 40, 230);
    bar(c, 360, 54, 160, 22, 220);
    for (let i = 0; i < 4; i++) bar(c, 40, 120 + i * 16, r(100, 150), 8, 120);
    for (let i = 0; i < 4; i++) bar(c, 330, 120 + i * 16, r(100, 160), 8, 120);
    bar(c, 40, 220, c.w - 80, 22, 60);
    let y = 260;
    for (let i = 0; i < 9; i++, y += 30) {
      bar(c, 50, y, r(180, 260), 9, 150);
      bar(c, 360, y, 30, 9, 140);
      bar(c, 450, y, 60, 9, 150);
      line(c, 40, y + 20, c.w - 80, 40, 1);
    }
    line(c, 330, y + 6, 190, 180, 3);
    bar(c, 340, y + 22, 70, 14, 200);
    bar(c, 440, y + 22, 80, 14, 220);
    const ty = y;
    mark((m) => {
      m.globalAlpha = 0.9;
      m.lineWidth = 7;
      m.beginPath();
      m.arc(c.x + 140, c.y + ty + 70, 52, 0, Math.PI * 2);
      m.stroke();
      m.lineWidth = 3;
      m.beginPath();
      m.arc(c.x + 140, c.y + ty + 70, 40, 0, Math.PI * 2);
      m.stroke();
    });
    for (let i = 0; i < 3; i++) bar(c, 40, c.h - 90 + i * 16, r(160, 300), 7, 100);
  }
  {
    // Payslip: coloured band, two columns, a perforated tear-off stub.
    const c = cells.payslip;
    mark((m) => m.fillRect(c.x + 2, c.y + 2, c.w - 4, 30));
    bar(c, 30, 46, 120, 12, 180);
    bar(c, 330, 46, 90, 10, 140);
    for (let col = 0; col < 2; col++)
      for (let i = 0; i < 6; i++) {
        bar(c, 30 + col * 200, 80 + i * 22, r(70, 110), 8, 140);
        bar(c, 150 + col * 200, 80 + i * 22, 34, 8, 150);
      }
    for (let y = 30; y < c.h - 10; y += 14) line(c, 446, y, 2, 140, 7);
    for (let i = 0; i < 6; i++) bar(c, 462, 60 + i * 26, r(50, 76), 8, 140);
    bar(c, 30, c.h - 40, 130, 14, 210);
    bar(c, 220, c.h - 40, 80, 14, 210);
  }
  {
    // Tax letter: address block, paragraphs, a grid of empty form boxes.
    const c = cells.letter;
    I.strokeStyle = 'rgb(120,120,120)';
    I.lineWidth = 2;
    bar(c, 440, 40, 80, 80, 60);
    mark((m) => {
      m.globalAlpha = 0.95;
      m.fillRect(c.x + 2, c.y + 2, 18, c.h - 4);
    });
    for (let i = 0; i < 4; i++) bar(c, 50, 60 + i * 16, r(110, 160), 8, 140);
    bar(c, 50, 160, 220, 14, 210);
    let y = 200;
    for (let p = 0; p < 3; p++) {
      for (let i = 0; i < 4; i++, y += 16)
        bar(c, 50, y, i === 3 ? r(120, 260) : c.w - 100, 7, 115);
      y += 14;
    }
    for (let row = 0; row < 5; row++) {
      bar(c, 50, y + 6, 140, 8, 150);
      for (let b = 0; b < 9; b++) I.strokeRect(c.x + 230 + b * 30, c.y + y, 26, 26);
      y += 40;
    }
    bar(c, 50, y + 20, 200, 8, 130);
    line(c, 50, y + 70, 200, 160, 2);
  }
  const out = document.createElement('canvas');
  out.width = AW;
  out.height = AH;
  const O = out.getContext('2d')!;
  const id = O.createImageData(AW, AH);
  const i1 = I.getImageData(0, 0, AW, AH).data,
    m1 = M.getImageData(0, 0, AW, AH).data,
    a1 = A.getImageData(0, 0, AW, AH).data;
  const d = id.data;
  const fibre = seeded(3);
  for (let p = 0; p < d.length; p += 4) {
    d[p] = i1[p];
    d[p + 1] = m1[p];
    d[p + 2] = 228 + fibre() * 27;
    d[p + 3] = a1[p + 3];
  }
  O.putImageData(id, 0, 0);
  const tex = new CanvasTexture(out);
  tex.colorSpace = NoColorSpace;
  tex.anisotropy = 4;
  const uv = KIND_NAMES.map((k) => {
    const c = cells[k];
    return new Vector4(c.x / 2048, 1 - (c.y + c.h) / 1024, c.w / 2048, c.h / 1024);
  });
  return { tex, uv };
}

function texture(canvas: HTMLCanvasElement, repeat?: [number, number]) {
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(...repeat);
  }
  return t;
}
function canvas2d(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return { c, g: c.getContext('2d')! };
}
// Bookcloth for the spine: a fine weave, tinted by the material colour.
function clothTexture() {
  const { c, g } = canvas2d(256, 256);
  const rand = seeded(11);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 2) {
    g.fillStyle = `rgba(0,0,0,${0.04 + rand() * 0.05})`;
    g.fillRect(0, i, 256, 1);
    g.fillStyle = `rgba(0,0,0,${0.03 + rand() * 0.05})`;
    g.fillRect(i, 0, 1, 256);
  }
  return texture(c, [3, 6]);
}
// Grey cloud marble, like an old office lever arch file.
function marbleTexture(size: number) {
  const { c, g } = canvas2d(size, size);
  const img = g.createImageData(size, size);
  const P = 8;
  const hash = (x: number, y: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const noise = (x: number, y: number) => {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      xf = x - xi,
      yf = y - yi;
    const u = xf * xf * (3 - 2 * xf),
      v = yf * yf * (3 - 2 * yf);
    const a = hash(xi % P, yi % P),
      b = hash((xi + 1) % P, yi % P),
      cc = hash(xi % P, (yi + 1) % P),
      dd = hash((xi + 1) % P, (yi + 1) % P);
    return a + (b - a) * u + (cc - a) * v + (a - b - cc + dd) * u * v;
  };
  const fbm = (x: number, y: number) => {
    let f = 0,
      amp = 0.5;
    for (let o = 0; o < 4; o++) {
      f += amp * noise(x, y);
      x = (x * 2) % P;
      y = (y * 2) % P;
      amp *= 0.5;
    }
    return f;
  };
  const base = [112, 118, 130],
    vein = [196, 199, 206],
    dark = [62, 66, 78];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const u = (x / size) * P,
        v = (y / size) * P;
      const w = fbm(u + 1.7 * fbm(u, v), v + 1.7 * fbm(u + 3.1, v + 1.3));
      const vv = Math.abs(Math.sin(w * 18));
      const t = Math.pow(1 - vv, 6);
      const k = Math.pow(vv, 0.5) * 0.25;
      const i = (y * size + x) * 4;
      for (let ch = 0; ch < 3; ch++)
        img.data[i + ch] =
          base[ch] * (1 - t - k) + vein[ch] * t + dark[ch] * k + (hash(x, y) - 0.5) * 8;
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  return texture(c, [1.4, 1.6]);
}
// Inside lining: cream with feint ledger rules and a red margin.
function liningTexture() {
  const { c, g } = canvas2d(512, 640);
  g.fillStyle = '#efe9da';
  g.fillRect(0, 0, 512, 640);
  g.fillStyle = 'rgba(106,144,227,0.2)';
  for (let y = 30; y < 640; y += 22) g.fillRect(0, y, 512, 2);
  g.fillStyle = 'rgba(234,100,64,0.32)';
  g.fillRect(70, 0, 2, 640);
  g.fillRect(76, 0, 2, 640);
  return texture(c);
}
function kraftTexture() {
  const { c, g } = canvas2d(256, 256);
  const rand = seeded(5);
  g.fillStyle = '#c9a77b';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    g.fillStyle = rand() > 0.5 ? 'rgba(90,60,30,0.10)' : 'rgba(255,240,210,0.12)';
    g.fillRect(rand() * 256, rand() * 256, 1 + rand() * 6, 1);
  }
  return texture(c, [2, 2]);
}
// A tablet screen: an app-like list of rows with a coloured tick on each.
function screenTexture(colours: string[]) {
  const { c, g } = canvas2d(360, 500);
  g.fillStyle = '#fbfaf5';
  g.fillRect(0, 0, 360, 500);
  g.fillStyle = '#1e2230';
  g.fillRect(0, 0, 360, 54);
  g.fillStyle = '#f6f4ee';
  g.fillRect(24, 22, 110, 12);
  for (let i = 0; i < 10; i++) {
    const y = 78 + i * 40;
    g.fillStyle = colours[i % colours.length];
    g.beginPath();
    g.arc(36, y + 10, 9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(30,34,48,0.55)';
    g.fillRect(58, y + 4, 120 + ((i * 37) % 80), 8);
    g.fillStyle = 'rgba(30,34,48,0.3)';
    g.fillRect(58, y + 18, 70 + ((i * 23) % 50), 6);
    g.fillStyle = 'rgba(30,34,48,0.6)';
    g.fillRect(286, y + 6, 50, 9);
  }
  return texture(c);
}
// Brushed steel, faked with a matcap so no environment map is needed.
function steelMatcap() {
  const { c, g } = canvas2d(128, 128);
  const grad = g.createRadialGradient(46, 40, 4, 64, 64, 66);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.25, '#dfe2e7');
  grad.addColorStop(0.6, '#9aa0aa');
  grad.addColorStop(0.9, '#5a606b');
  grad.addColorStop(1, '#3c414a');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return texture(c);
}

// ------------------------------------------------- paper (bent in a shader)
const BEND = /* glsl */ `
attribute vec4 aBend;
attribute float aTex;
uniform vec4 uCells[5];
float bendY(vec2 p) {
  float y = aBend.x * 4.0 * p.y * p.y + aBend.y * 4.0 * p.x * p.x;
  y += aBend.z * sin(p.y * 6.2832 + p.x * 3.0);
  float e = max(0.0, p.y - 0.05) / 0.45;
  return y + aBend.w * e * e;
}
vec3 bendNormal(vec2 p) {
  float wave = cos(p.y * 6.2832 + p.x * 3.0);
  float dx = aBend.y * 8.0 * p.x + aBend.z * wave * 3.0;
  float e = max(0.0, p.y - 0.05) / 0.45;
  float dz = aBend.x * 8.0 * p.y + aBend.z * wave * 6.2832 + aBend.w * 2.0 * e / 0.45;
  return normalize(vec3(-dx, 1.0, -dz));
}
`;
function bendMaterial<M extends Material>(material: M, cells: Vector4[], paper: boolean) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCells = { value: cells };
    shader.uniforms.uInk = { value: new Color(INK) };
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\n' +
          BEND +
          (paper
            ? 'attribute vec3 aPaper;\nattribute vec4 aTint;\nvarying vec3 vPaper;\nvarying vec4 vTint;\n'
            : ''),
      )
      .replace(
        '#include <beginnormal_vertex>',
        'vec3 objectNormal = bendNormal(position.xz);\n#ifdef USE_TANGENT\nvec3 objectTangent = vec3( tangent.xyz );\n#endif',
      )
      .replace(
        '#include <begin_vertex>',
        'vec3 transformed = position;\ntransformed.y += bendY(position.xz);',
      )
      .replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\n#ifdef USE_MAP\nvec4 cell = uCells[int(aTex + 0.5)];\nvMapUv = cell.xy + uv * cell.zw;\n#endif' +
          (paper ? '\nvPaper = aPaper;\nvTint = aTint;' : ''),
      );
    if (paper)
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform vec3 uInk;\nvarying vec3 vPaper;\nvarying vec4 vTint;',
        )
        .replace(
          '#include <map_fragment>',
          /* glsl */ `
          vec4 tx = texture2D(map, vMapUv);
          // The back of each sheet shows a faint mirror of its print.
          float inkAmt = min(1.0, tx.r * 1.25) * (gl_FrontFacing ? 0.86 : 0.12);
          float tintAmt = tx.g * (gl_FrontFacing ? 0.92 : 0.18);
          vec3 col = mix(vPaper, uInk, inkAmt);
          col = mix(col, vTint.rgb, tintAmt);
          col *= mix(0.93, 1.0, tx.b);
          if (!gl_FrontFacing) col *= 0.94;
          diffuseColor.rgb = col;
          diffuseColor.a = tx.a;
          `,
        )
        // A soft glow on papers in the highlighted section.
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vTint.rgb * vTint.a * 0.22 + diffuseColor.rgb * (gl_FrontFacing ? 0.2 : 0.12);',
        );
  };
  return material;
}

type Paper = {
  kind: number;
  tab: number;
  size: [number, number];
  a0: number;
  r: number;
  h: number;
  w: number;
  bob: number;
  rot: Vector3;
  rotRate: Vector3;
  curl: Vector4;
  delay: number;
  jx: number;
  jz: number;
  yaw: number;
  fileX: number;
  fileZ: number;
  fileY: number;
  goalY: number;
  home: string; // divider id it sits behind, or ''
  vis: number;
  glow: number;
};
type Divider = {
  spec: DividerSpec;
  group: Group;
  body: Mesh;
  tab: Group;
  tabMat: MeshLambertMaterial;
  present: number;
  y: number;
  goalY: number;
  tabZ: number;
  goalZ: number;
  pull: number;
  glow: number;
  level: number;
  tabD: number;
};

export class Paperwork {
  renderer: WebGLRenderer;
  scene = new Scene();
  camera = new PerspectiveCamera(22, 1, 1, 10);
  world = new Group(); // placed over an HTML box
  holder = new Group(); // bobs gently, squashes on the clap
  inner = new Group(); // keeps whatever is shown centred
  spine = new Group();
  front = new Group();
  goal: Goal = {
    sort: 0,
    explode: 0,
    close: false,
    source: 'storm',
    show: 0,
    dividers: [],
    pull: '',
    active: -1,
    spine: INK,
  };
  look = { sort: 0, explode: 0, close: 0, closeV: 0, clap: 9, src: {} as Record<Source, number> };
  pose: Placement = { x: 0, y: 0, scale: 10, spin: 0, tilt: 0.55, visible: 0 };
  private papers: Paper[] = [];
  private dividers = new Map<string, Divider>();
  private mesh!: InstancedMesh;
  private aBend!: InstancedBufferAttribute;
  private aTint!: InstancedBufferAttribute;
  private clothMat: MeshLambertMaterial;
  private spineColour = new Color(INK);
  private label: { canvas: HTMLCanvasElement; tex: CanvasTexture };
  private labelMesh!: Mesh;
  private sources = {} as Record<'box' | 'tablet', Group>;
  private hemi = new HemisphereLight('#fffaf0', '#cfc8b8', 1.15);
  private sun = new DirectionalLight('#fff4e2', 2.3);
  // A soft fill from the viewer's side, so faces turned from the sun (the
  // spine label) still read.
  private fill = new DirectionalLight('#f4f2ff', 0.9);
  private ground: Mesh;
  private width = 1;
  private height = 1;
  private clock = 0;
  private shadowScale = 0;
  private mobile: boolean;
  private font: string;
  private text: { name: string; sub: string } = { name: '', sub: '' };
  private tabColours = ['#ea6440', '#6a90e3', '#f2a541', '#3baa87', '#e07aa8'];
  private m = new Matrix4();
  private q = new Quaternion();
  private q2 = new Quaternion();
  private e = new Euler();
  private v = new Vector3();
  private sc = new Vector3();

  constructor(
    public el: HTMLCanvasElement,
    options: {
      mobile: boolean;
      font?: string;
      labelFont?: string;
      name?: string;
      sections: DividerSpec[];
      helps: DividerSpec[];
    },
  ) {
    this.mobile = options.mobile;
    this.font = options.font || 'Georgia, serif';
    this.tabColours = options.sections.map((s) => s.colour);
    const r = (this.renderer = new WebGLRenderer({
      canvas: el,
      antialias: !this.mobile,
      alpha: true,
      powerPreference: 'high-performance',
    }));
    r.toneMapping = NeutralToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    r.setClearColor(0x000000, 0);

    this.fill.position.set(-0.3, 0.4, 1);
    this.scene.add(this.hemi, this.sun, this.sun.target, this.fill, this.world);
    this.sun.castShadow = true;
    const map = this.mobile ? 1024 : 2048;
    this.sun.shadow.mapSize.set(map, map);
    this.sun.shadow.bias = -0.0005;
    this.world.add(this.holder);
    this.holder.add(this.inner);

    this.ground = new Mesh(
      new PlaneGeometry(260, 260).rotateX(-Math.PI / 2),
      new ShadowMaterial({ color: '#2a2418', opacity: 0.15 }),
    );
    this.ground.position.y = -T - 0.02;
    this.ground.receiveShadow = true;
    this.holder.add(this.ground);

    // Boards, spine and the ring mechanism.
    const marble = new MeshLambertMaterial({ map: marbleTexture(this.mobile ? 256 : 384) });
    this.clothMat = new MeshLambertMaterial({ color: INK, map: clothTexture() });
    const lining = new MeshLambertMaterial({ map: liningTexture() });
    const steel = new MeshMatcapMaterial({ matcap: steelMatcap() });
    const board = (w: number, d: number, mat: Material) => {
      const m = new Mesh(new RoundedBoxGeometry(w, T, d, 2, 0.12), mat);
      m.castShadow = m.receiveShadow = true;
      return m;
    };
    const back = board(W, D, marble);
    back.position.set(W / 2, -T / 2, 0);
    const backLining = new Mesh(new PlaneGeometry(W - 1, D - 1).rotateX(-Math.PI / 2), lining);
    backLining.position.set(W / 2, 0.005, 0);
    backLining.receiveShadow = true;
    const shoe = new BoxGeometry(2.2, T + 0.12, 0.5);
    const s1 = new Mesh(shoe, steel);
    s1.position.set(W - 1.3, -T / 2, D / 2 - 0.1);
    this.inner.add(back, backLining, s1);

    const mech = new Group();
    const plate = new Mesh(new RoundedBoxGeometry(3.4, 0.3, 15, 2, 0.1), steel);
    plate.position.y = 0.15;
    plate.castShadow = true;
    const arch = new TorusGeometry(1.45, 0.22, 10, 36, Math.PI);
    for (const z of [-4, 4]) {
      const a = new Mesh(arch, steel);
      a.scale.set(1, 2.9, 1);
      a.position.set(0, 0.25, z);
      a.castShadow = true;
      mech.add(a);
    }
    const lever = new Mesh(new RoundedBoxGeometry(0.9, 0.28, 8.5, 2, 0.12), steel);
    lever.position.set(-0.2, 0.55, 9.2);
    lever.rotation.x = 0.06;
    lever.castShadow = true;
    mech.add(plate, lever);
    mech.position.x = PX + 2.2;
    this.inner.add(mech);

    this.inner.add(this.spine);
    const spineBoard = board(S, D, this.clothMat);
    spineBoard.position.set(S / 2, T / 2, 0);
    this.spine.add(spineBoard);
    const { c: labelCanvas } = canvas2d(1024, 340);
    this.label = { canvas: labelCanvas, tex: texture(labelCanvas) };
    this.label.tex.anisotropy = 8;
    const labelMesh = (this.labelMesh = new Mesh(
      new PlaneGeometry(D * 0.6, S * 0.62),
      new MeshLambertMaterial({ map: this.label.tex }),
    ));
    labelMesh.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    labelMesh.position.set(S / 2, T + 0.07, -D * 0.12);
    const frame = new Mesh(new RoundedBoxGeometry(S * 0.7, 0.1, D * 0.63, 2, 0.04), steel);
    frame.position.set(S / 2, T + 0.01, -D * 0.12);
    const hole = new Mesh(new TorusGeometry(1.25, 0.2, 10, 32), steel);
    hole.rotation.x = Math.PI / 2;
    hole.position.set(S / 2, T + 0.05, D * 0.33);
    const holeIn = new Mesh(
      new CircleGeometry(1.2, 32).rotateX(-Math.PI / 2),
      new MeshLambertMaterial({ color: '#1c1a16' }),
    );
    holeIn.position.set(S / 2, T + 0.02, D * 0.33);
    this.spine.add(frame, labelMesh, hole, holeIn);

    this.front.position.x = S;
    this.spine.add(this.front);
    const frontBoard = board(W, D, marble);
    frontBoard.position.set(W / 2, T / 2, 0);
    const frontLining = new Mesh(new PlaneGeometry(W - 1, D - 1).rotateX(Math.PI / 2), lining);
    frontLining.position.set(W / 2, -0.005, 0);
    frontLining.receiveShadow = true;
    const s2 = new Mesh(shoe, steel);
    s2.position.set(W - 1.3, T / 2, D / 2 - 0.1);
    this.front.add(frontBoard, frontLining, s2);

    this.buildSources();
    for (const spec of [...options.sections, ...options.helps]) this.buildDivider(spec);
    this.buildPapers(this.mobile ? 16 : 26);
    this.drawLabel(options.name ?? '', '');
  }

  // ------------------------------------------------------------- building
  private buildSources() {
    // The shoebox: an open cardboard box with its flaps folded out.
    const kraft = new MeshLambertMaterial({ map: kraftTexture() });
    const box = new Group();
    const bw = 19,
      bh = 9,
      bd = 27,
      t = 0.45;
    const wall = (w: number, h: number, d: number, x: number, y: number, z: number) => {
      const m = new Mesh(new BoxGeometry(w, h, d), kraft);
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      box.add(m);
      return m;
    };
    wall(bw, t, bd, 0, t / 2, 0);
    wall(t, bh, bd, -bw / 2, bh / 2, 0);
    wall(t, bh, bd, bw / 2, bh / 2, 0);
    wall(bw, bh, t, 0, bh / 2, -bd / 2);
    wall(bw, bh, t, 0, bh / 2, bd / 2);
    for (const side of [-1, 1]) {
      const flap = new Mesh(new BoxGeometry(t * 0.7, 6, bd * 0.96), kraft);
      flap.geometry.translate(0, 3, 0);
      flap.position.set((side * bw) / 2, bh, 0);
      flap.rotation.z = -side * 2.2;
      flap.castShadow = true;
      box.add(flap);
    }
    box.position.set(FRONT, 0, 0);
    // The tablet: a dark slab with a list on its screen.
    const tablet = new Group();
    const slab = new Mesh(
      new RoundedBoxGeometry(19, 0.9, 27, 3, 0.45),
      new MeshLambertMaterial({ color: '#2a2d36' }),
    );
    slab.position.y = 0.45;
    slab.castShadow = slab.receiveShadow = true;
    const screen = new Mesh(
      new PlaneGeometry(17.2, 24.6).rotateX(-Math.PI / 2),
      new MeshLambertMaterial({
        map: screenTexture(this.tabColours),
        emissive: '#ffffff',
        emissiveIntensity: 0.12,
      }),
    );
    screen.position.y = 0.92;
    tablet.add(slab, screen);
    tablet.position.set(FRONT, 0, 0);
    this.sources = { box, tablet };
    // Sources sit on the open front cover, inside the binder's group.
    this.inner.add(box, tablet);
  }

  private buildDivider(spec: DividerSpec) {
    const help = spec.id.startsWith('h-');
    const tabD = help ? 3.7 : 5.2,
      tabW = 1.9;
    const colour = new Color(spec.colour);
    const card = new Color('#f6f1e4').lerp(colour, 0.26);
    const group = new Group();
    const body = new Mesh(
      new RoundedBoxGeometry(SHEET[0] + 0.4, 0.06, SHEET[1], 1, 0.03),
      new MeshLambertMaterial({ color: card }),
    );
    body.position.set((SHEET[0] + 0.4) / 2, 0.03, 0);
    body.castShadow = body.receiveShadow = true;
    const tab = new Group();
    const tabMat = new MeshLambertMaterial({ color: colour, emissive: colour, emissiveIntensity: 0 });
    const tabBody = new Mesh(new RoundedBoxGeometry(tabW + 0.6, 0.07, tabD, 2, 0.03), tabMat);
    tabBody.position.set((tabW + 0.6) / 2 - 0.6, 0.035, 0);
    tabBody.castShadow = true;
    const { c, g } = canvas2d(512, 128);
    g.fillStyle = spec.colour;
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = INK;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    let size = help ? 64 : 76;
    do g.font = `700 ${size}px ${this.font.includes('Atkinson') ? this.font : 'Arial, sans-serif'}`;
    while (g.measureText(spec.label).width > 470 && (size -= 4) > 30);
    g.fillText(spec.label, 256, 70);
    const labelTex = texture(c);
    const text = new Mesh(
      new PlaneGeometry(tabD - 0.25, tabW - 0.1),
      new MeshLambertMaterial({ map: labelTex, emissive: '#ffffff', emissiveIntensity: 0 }),
    );
    text.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    text.position.set(tabW / 2 - 0.05, 0.075, 0);
    tab.add(tabBody, text);
    tab.position.x = SHEET[0] + 0.4;
    group.add(body, tab);
    group.position.x = PX - 0.2;
    group.visible = false;
    this.inner.add(group);
    this.dividers.set(spec.id, {
      spec,
      group,
      body,
      tab,
      tabMat,
      present: 0,
      y: 0.4,
      goalY: 0.4,
      tabZ: 0,
      goalZ: 0,
      pull: 0,
      glow: 0,
      level: 0,
      tabD,
    });
  }
  // The label font may be a web font: call again once it has loaded.
  setLabelFont(font: string) {
    for (const d of this.dividers.values()) {
      const mesh = d.tab.children[1] as Mesh;
      const map = (mesh.material as MeshLambertMaterial).map!;
      const c = map.image as HTMLCanvasElement;
      const g = c.getContext('2d')!;
      g.fillStyle = d.spec.colour;
      g.fillRect(0, 0, 512, 128);
      g.fillStyle = INK;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      let size = d.spec.id.startsWith('h-') ? 64 : 76;
      do g.font = `700 ${size}px ${font}`;
      while (g.measureText(d.spec.label).width > 470 && (size -= 4) > 30);
      g.fillText(d.spec.label, 256, 70);
      map.needsUpdate = true;
    }
  }

  private buildPapers(count: number) {
    const rand = seeded(19);
    // Index 0 is always a receipt: "honestly, nothing yet" shows just that one.
    const mix = [0, 1, 2, 0, 4, 3, 0, 1, 2, 0, 4, 0, 3, 1, 2, 0, 4, 1, 0, 2, 3, 0, 1, 4, 2, 0];
    for (let i = 0; i < count; i++) {
      const kind = mix[i % mix.length];
      const k = KINDS[kind];
      const big = kind !== 0;
      const sameBefore = this.papers.filter((p) => p.kind === kind).length;
      this.papers.push({
        kind,
        tab: k.tab,
        size: k.size,
        a0: rand() * Math.PI * 2,
        r: 17 + rand() * 18,
        h: 9 + rand() * 22,
        w: 0.1 + rand() * 0.12,
        bob: rand() * 6.28,
        rot: new Vector3(rand() * 6.28, rand() * 6.28, rand() * 6.28),
        rotRate: new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).multiplyScalar(0.7),
        curl: big
          ? new Vector4((rand() - 0.5) * 2.2, (rand() - 0.3) * 1.2, rand() * 0.35, 0)
          : new Vector4(0.6, 0.25, 0.2, 3.5 + rand() * 2.5),
        delay: k.tab * 0.18 + (i % 5) * 0.012 + rand() * 0.05,
        jx: (rand() - 0.5) * 0.9,
        jz: (rand() - 0.5) * 0.9,
        yaw: (rand() - 0.5) * 0.08,
        fileX:
          PX +
          (big ? k.size[0] / 2 : 4.5 + (sameBefore % 3) * 6.5) +
          rand() * 0.2,
        fileZ: kind === 3 ? -8 + (sameBefore % 2) * 15.5 : big ? 0 : -5 + (sameBefore % 2) * 9,
        fileY: 0.4,
        goalY: 0.4,
        home: '',
        vis: 0,
        glow: 0,
      });
    }
    const last = Math.max(...this.papers.map((p) => p.delay));
    for (const p of this.papers) p.delay = (p.delay / last) * 0.6;

    const { tex, uv } = paperAtlas(this.mobile ? 0.5 : 1);
    const geo = new PlaneGeometry(1, 1, 8, 14).rotateX(-Math.PI / 2);
    this.aBend = new InstancedBufferAttribute(new Float32Array(count * 4), 4);
    const aTex = new InstancedBufferAttribute(new Float32Array(count), 1);
    const aPaper = new InstancedBufferAttribute(new Float32Array(count * 3), 3);
    this.aTint = new InstancedBufferAttribute(new Float32Array(count * 4), 4);
    const tones = ['#fbfaf5', '#f7f3e8', '#f4f6f6', '#fffdf6'];
    this.papers.forEach((p, i) => {
      aTex.setX(i, p.kind);
      const tone = new Color(p.kind === 0 ? '#f3f1ec' : tones[i % tones.length]);
      aPaper.setXYZ(i, tone.r, tone.g, tone.b);
      const t = new Color(this.tabColours[p.tab]);
      this.aTint.setXYZW(i, t.r, t.g, t.b, 0);
    });
    geo.setAttribute('aBend', this.aBend);
    geo.setAttribute('aTex', aTex);
    geo.setAttribute('aPaper', aPaper);
    geo.setAttribute('aTint', this.aTint);
    const mat = bendMaterial(
      new MeshLambertMaterial({ map: tex, side: DoubleSide, alphaTest: 0.5 }),
      uv,
      true,
    );
    this.mesh = new InstancedMesh(geo, mat, count);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.mesh.customDepthMaterial = bendMaterial(
      new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map: tex, alphaTest: 0.5 }),
      uv,
      false,
    );
    this.inner.add(this.mesh);
  }

  drawLabel(name: string, sub: string) {
    this.text = { name, sub };
    const g = this.label.canvas.getContext('2d')!;
    g.fillStyle = '#fbf7ea';
    g.fillRect(0, 0, 1024, 340);
    g.strokeStyle = 'rgba(30,34,48,0.55)';
    g.lineWidth = 3;
    g.strokeRect(22, 22, 980, 296);
    g.fillStyle = 'rgba(106,144,227,0.2)';
    for (let y = 70; y < 320; y += 56) g.fillRect(40, y, 944, 2);
    g.fillStyle = INK;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (!name) {
      // No name (the static posters): a drawn paperclip instead.
      g.strokeStyle = INK;
      g.lineWidth = 9;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(440, 196);
      g.lineTo(440, 120);
      g.arc(480, 120, 40, Math.PI, 0);
      g.lineTo(520, 220);
      g.arc(490, 220, 30, 0, Math.PI);
      g.lineTo(460, 140);
      g.stroke();
    } else {
      let size = sub ? 108 : 120;
      do g.font = `400 ${size}px ${this.font}`;
      while (g.measureText(name).width > 900 && (size -= 4) > 36);
      g.fillText(name, 512, sub ? 150 : 176);
      if (sub) {
        g.font = `700 46px "Courier Prime", "Courier New", monospace`;
        g.fillStyle = 'rgba(30,34,48,0.78)';
        g.fillText(sub, 512, 258);
      }
    }
    this.label.tex.needsUpdate = true;
  }
  setLabel(name: string, sub = this.text.sub) {
    if (name !== this.text.name || sub !== this.text.sub) this.drawLabel(name, sub);
  }

  // ------------------------------------------------------------- per frame
  // Stack the dividers in order (top first) with each paper behind the first
  // divider of its section; papers with no divider lie underneath.
  private layout() {
    const visible = this.goal.dividers
      .map((id) => this.dividers.get(id))
      .filter((d): d is Divider => !!d);
    for (const d of this.dividers.values()) d.level = -1;
    const homeOf = (p: Paper) => visible.find((d) => d.spec.tab === p.tab);
    let y = 0.42;
    const shown = this.papers.slice(0, this.goal.show);
    for (const p of shown)
      if (!homeOf(p)) {
        p.goalY = y;
        p.home = '';
        y += 0.075;
      }
    const n = visible.length;
    // Tabs share the right-hand edge, spread evenly from the top.
    const span = D - 4;
    for (let i = n - 1; i >= 0; i--) {
      const d = visible[i];
      d.goalY = y;
      d.level = n - 1 - i;
      const step = Math.min(d.tabD + 0.5, span / Math.max(1, n));
      d.goalZ = -span / 2 + step * i + d.tabD / 2 + 0.6;
      y += 0.1;
      for (const p of shown)
        if (homeOf(p) === d) {
          p.goalY = y;
          p.home = d.spec.id;
          y += 0.075;
        }
      y += 0.04;
    }
    for (const p of this.papers.slice(this.goal.show)) p.home = '';
  }

  // Fan for the layers moment: each section lifts and tilts by its level.
  private fan(level: number) {
    const k = this.look.explode;
    return { lift: level * 3.1 * k, tilt: level * 0.045 * k };
  }

  update(dt: number, goal: Placement, rate = 8) {
    this.clock += dt;
    const look = this.look,
      g = this.goal;
    let moving = false;
    const k = 1 - Math.exp(-dt * rate);
    const pose = this.pose;
    for (const key of Object.keys(pose) as (keyof Placement)[]) {
      const d = goal[key] - pose[key];
      if (Math.abs(d) > (key === 'scale' ? 0.002 : key === 'x' || key === 'y' ? 0.3 : 0.0005))
        moving = true;
      pose[key] += d * (key === 'visible' ? Math.min(1, k * 0.7) : k);
    }
    // Sorting runs at a steady pace (about 1.3 s end to end), out again faster.
    const ds = g.sort - look.sort;
    if (Math.abs(ds) > 0.0005) {
      moving = true;
      look.sort += Math.sign(ds) * Math.min(Math.abs(ds), dt * (ds > 0 ? 0.78 : 1.6));
    }
    const de = g.explode - look.explode;
    if (Math.abs(de) > 0.001) moving = true;
    look.explode += de * (1 - Math.exp(-dt * 10));
    // Closing falls shut and claps; opening eases.
    if (g.close) {
      if (look.close < 1) {
        moving = true;
        look.closeV = Math.max(look.closeV, 0.6) + dt * 6;
        look.close += look.closeV * dt;
        if (look.close >= 1) {
          look.close = 1;
          look.closeV = 0;
          look.clap = 0;
        }
      }
    } else {
      look.closeV = 0;
      if (look.close > 0.0005) {
        moving = true;
        look.close += (0 - look.close) * (1 - Math.exp(-dt * 6));
      } else look.close = 0;
    }
    if (look.clap < 1) {
      moving = true;
      look.clap += dt;
    }
    for (const s of ['storm', 'box', 'stack', 'tablet', 'single'] as Source[]) {
      const target = g.source === s ? 1 : 0;
      const cur = look.src[s] ?? 0;
      if (Math.abs(target - cur) > 0.002) moving = true;
      look.src[s] = cur + (target - cur) * (1 - Math.exp(-dt * 8));
    }
    // Spine cloth colour.
    const want = new Color(g.spine);
    if (Math.abs(want.r - this.spineColour.r) + Math.abs(want.g - this.spineColour.g) > 0.004) {
      moving = true;
      this.spineColour.lerp(want, 1 - Math.exp(-dt * 6));
      this.clothMat.color.copy(this.spineColour);
    }

    // Binder: hinge chain, centring and the clap.
    const c = smooth(look.close);
    const clap = look.clap < 1 ? look.clap : 1;
    const bounce = look.clap < 1 ? Math.sin(clap * 18) * Math.exp(-clap * 7) : 0;
    this.spine.rotation.z = Math.PI - c * (Math.PI / 2);
    this.front.rotation.z = -c * (Math.PI / 2) + bounce * 0.07;
    this.inner.position.x = lerp(S / 2, -W / 2, c);
    const squash = look.clap < 1 ? 0.035 * Math.exp(-clap * 10) * Math.cos(clap * 22) : 0;
    this.holder.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5);
    this.holder.position.y = Math.sin(this.clock * 0.9) * 0.18 * (1 - c);
    this.sources.box.scale.setScalar(Math.max(0.001, easeOut(look.src.box ?? 0)));
    this.sources.box.visible = (look.src.box ?? 0) > 0.01 && c < 0.2;
    this.sources.tablet.scale.setScalar(Math.max(0.001, easeOut(look.src.tablet ?? 0)));
    this.sources.tablet.visible = (look.src.tablet ?? 0) > 0.01 && c < 0.2;

    this.layout();
    if (this.updateDividers(dt)) moving = true;
    if (this.updatePapers(dt)) moving = true;

    this.world.position.set(pose.x, pose.y, 0);
    this.world.scale.setScalar(Math.max(0.01, pose.scale));
    this.world.rotation.set(pose.tilt, pose.spin, 0);
    this.world.visible = pose.visible > 0.02;
    this.renderer.domElement.style.opacity = String(Math.min(1, pose.visible));
    // Keep the shadow camera wrapped round the binder at this size.
    if (Math.abs(pose.scale - this.shadowScale) / Math.max(0.01, this.shadowScale) > 0.03) {
      this.shadowScale = pose.scale;
      const cam = this.sun.shadow.camera;
      const r = 62 * this.shadowScale;
      Object.assign(cam, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 260 * this.shadowScale });
      cam.updateProjectionMatrix();
      this.sun.shadow.radius = 5;
    }
    const dir = new Vector3(-0.3, 0.92, 0.26).normalize().multiplyScalar(120 * pose.scale);
    this.sun.position.copy(this.world.position).add(dir);
    this.sun.target.position.copy(this.world.position);
    return moving;
  }

  private updateDividers(dt: number) {
    let moving = false;
    const g = this.goal;
    const k = 1 - Math.exp(-dt * 7);
    for (const d of this.dividers.values()) {
      const target = d.level >= 0 ? 1 : 0;
      const pullGoal = g.pull === d.spec.id ? 1 : g.pull === '*' ? 0.4 : 0;
      const glowGoal =
        g.pull === d.spec.id || (g.active >= 0 && d.level === 4 - g.active && d.level >= 0)
          ? 1
          : g.pull === '*'
            ? 0.45
            : 0;
      for (const [key, want, kk] of [
        ['present', target, 1 - Math.exp(-dt * 6)],
        ['y', d.goalY, k],
        ['tabZ', d.goalZ, k],
        ['pull', pullGoal, 1 - Math.exp(-dt * 9)],
        ['glow', glowGoal, 1 - Math.exp(-dt * 8)],
      ] as const) {
        const delta = want - d[key];
        if (Math.abs(delta) > 0.001) moving = true;
        d[key] += delta * kk;
      }
      const p = d.present;
      d.group.visible = p > 0.01;
      if (!d.group.visible) continue;
      // Slots in from above and the right, landing with a small settle.
      const s = settle(p);
      const { lift, tilt } = this.fan(Math.max(0, d.level));
      const drop = (1 - s) * 16;
      d.group.position.set(PX - 0.2 + (1 - s) * 7, d.y + drop + lift, 0);
      d.group.rotation.set(0, (1 - s) * 0.4, tilt + (1 - s) * 0.5);
      d.tab.position.set(SHEET[0] + 0.4 + d.pull * 2.6, d.pull * 0.35, d.tabZ);
      d.tabMat.emissiveIntensity = d.glow * 0.55;
      ((d.tab.children[1] as Mesh).material as MeshLambertMaterial).emissiveIntensity =
        d.glow * 0.18;
    }
    return moving;
  }

  private updatePapers(dt: number) {
    let moving = false;
    const g = this.goal,
      look = this.look,
      t = this.clock;
    const ky = 1 - Math.exp(-dt * 6);
    const src = g.source;
    this.papers.forEach((p, i) => {
      const visGoal = i < g.show ? 1 : 0;
      if (Math.abs(visGoal - p.vis) > 0.002) moving = true;
      p.vis += (visGoal - p.vis) * (1 - Math.exp(-dt * 7));
      if (Math.abs(p.goalY - p.fileY) > 0.001) moving = true;
      p.fileY += (p.goalY - p.fileY) * ky;
      const home = p.home ? this.dividers.get(p.home) : undefined;
      const glowGoal = home ? home.glow : 0;
      p.glow += (glowGoal - p.glow) * (1 - Math.exp(-dt * 8));

      const local = clamp01((look.sort - p.delay) / 0.4);
      const kk = easeOut(local);
      // Where it starts.
      let sx = 0,
        sy = 0,
        sz = 0,
        from = 1;
      const bend = new Vector4();
      if (src === 'storm') {
        const a = p.a0 + t * p.w;
        sx = -S / 2 + Math.cos(a) * p.r;
        sz = Math.sin(a) * p.r * 0.62;
        sy = p.h + Math.sin(t * 0.8 + p.bob) * 1.6 + Math.cos(a) * 2.5;
        this.e.set(p.rot.x + t * p.rotRate.x, p.rot.y + t * p.rotRate.y + a, p.rot.z + t * p.rotRate.z);
        from = 0.74;
        const flutter = Math.sin(t * 1.7 + p.bob) * 0.35;
        bend.set(p.curl.x + flutter, p.curl.y, p.curl.z, p.curl.w);
      } else if (src === 'box') {
        // Stood up on end in the shoebox, leaning every which way.
        sx = FRONT + ((i * 7) % 5 - 2) * 2.2;
        sz = -11 + (i % 12) * 2.0;
        sy = 5.2 + ((i * 3) % 4) * 0.5;
        this.e.set(-Math.PI / 2 + 0.3 * Math.sin(i * 2.1), 0.2 * Math.cos(i * 1.3), 0.12 * Math.cos(i * 1.7));
        from = 0.56;
        bend.set(p.curl.x * 0.4, p.curl.y * 0.5, 0, p.curl.w * 0.6);
      } else if (src === 'stack') {
        sx = FRONT + p.jx * 0.5;
        sz = p.jz * 0.5;
        sy = 0.3 + i * 0.09;
        this.e.set(0, p.yaw * 0.6, 0);
        from = 1;
      } else if (src === 'tablet') {
        sx = FRONT;
        sz = 0;
        sy = 1.1;
        this.e.set(0, 0, 0);
        from = 0.05;
      } else {
        // One sad receipt, curling on the cover.
        sx = FRONT + 2;
        sz = 2;
        sy = 0.4;
        this.e.set(0, 0.6, 0);
        bend.set(0.5, 0.2, 0.05, 3.2);
      }
      this.q.setFromEuler(this.e);
      // Filed: flat, slightly askew until the stack squares up.
      const square = smooth((look.sort - 0.85) / 0.15);
      const sq = 1 - square;
      const home2 = home ? Math.max(0, home.level) : 0;
      const { lift, tilt } = this.fan(home2);
      this.e.set(0, p.yaw * sq, tilt);
      this.q2.setFromEuler(this.e);
      this.q.slerp(this.q2, smooth(Math.min(1, local * 1.25)));
      const fx = p.fileX + p.jx * sq,
        fz = p.fileZ + p.jz * sq;
      // Tilting about the left edge lifts the right-hand side.
      const fy = p.fileY + lift + (fx - PX) * Math.sin(tilt);
      const arc = src === 'storm' ? 6 : 9;
      this.v.set(
        lerp(sx, fx, kk),
        lerp(sy, fy, kk) + Math.sin(kk * Math.PI) * arc * (1 - kk * 0.6),
        lerp(sz, fz, kk),
      );
      const grow = lerp(from, 1, kk) * p.vis;
      this.sc.set(p.size[0] * grow, 1, p.size[1] * grow);
      this.m.compose(this.v, this.q, this.sc.x > 0.001 ? this.sc : this.sc.set(0.001, 1, 0.001));
      this.mesh.setMatrixAt(i, this.m);
      const flat = 1 - settle(local);
      this.aBend.setXYZW(i, bend.x * flat, bend.y * flat, bend.z * flat, bend.w * flat);
      this.aTint.setW(i, p.glow);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.aBend.needsUpdate = true;
    this.aTint.needsUpdate = true;
    return moving;
  }

  resize(w: number, h: number, dpr: number) {
    this.width = w;
    this.height = h;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    const cam = this.camera;
    cam.aspect = w / h;
    // One world unit is one CSS pixel at z = 0.
    cam.position.set(0, 0, h / 2 / Math.tan((cam.fov * Math.PI) / 360));
    cam.near = cam.position.z * 0.25;
    cam.far = cam.position.z * 2.2;
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
  }

  // Bounds of what is shown, in binder centimetres.
  bounds(show: Show): Bounds {
    const half = (S + 2 * W) / 2;
    if (show === 'storm') return { x0: -36, x1: 36, y0: -1, y1: 30, z0: -26, z1: 26 };
    if (show === 'closed') return { x0: -W / 2, x1: W / 2, y0: -0.5, y1: S + 0.5, z0: -D / 2, z1: D / 2 };
    // The paper side only: the model sits at the left of the page, so the
    // front cover runs off the edge of the screen.
    if (show === 'tabs') return { x0: -S / 2 - 3, x1: half + 3, y0: -0.5, y1: 4, z0: -D / 2, z1: D / 2 };
    if (show === 'layers') return { x0: -half, x1: half + 1, y0: -0.5, y1: 17, z0: -D / 2, z1: D / 2 };
    if (show === 'flow') return { x0: -half, x1: half + 1, y0: -0.5, y1: 12, z0: -D / 2, z1: D / 2 };
    return { x0: -half, x1: half + 2.5, y0: -0.5, y1: 5, z0: -D / 2, z1: D / 2 };
  }
  // Screen placement that fits bounds inside a w×h box, centred on 0,0.
  fit(b: Bounds, w: number, h: number, tilt: number, spin: number, share: number) {
    const cs = Math.cos(spin),
      sn = Math.sin(spin),
      ct = Math.cos(tilt),
      st = Math.sin(tilt);
    // Perspective makes the near corners bigger, so refine the scale a few
    // times with the real camera distance (in CSS px).
    const Dz = this.camera.position.z || 1e6;
    let scale = 1,
      x0 = 0,
      x1 = 0,
      y0 = 0,
      y1 = 0;
    for (let pass = 0; pass < 4; pass++) {
      x0 = y0 = Infinity;
      x1 = y1 = -Infinity;
      for (const x of [b.x0, b.x1])
        for (const z of [b.z0, b.z1])
          for (const y of [b.y0, b.y1]) {
            const rx = x * cs + z * sn;
            const rz = -x * sn + z * cs;
            const sy = y * ct - rz * st;
            const depth = (y * st + rz * ct) * scale;
            const near = pass ? Dz / Math.max(Dz * 0.2, Dz - depth) : 1;
            x0 = Math.min(x0, rx * near);
            x1 = Math.max(x1, rx * near);
            y0 = Math.min(y0, sy * near);
            y1 = Math.max(y1, sy * near);
          }
      scale = Math.min(h / (y1 - y0), w / (x1 - x0)) * share;
    }
    return { scale, x: (-scale * (x0 + x1)) / 2, y: (-scale * (y0 + y1)) / 2 };
  }

  // Screen points (CSS px) at the tip of each section's tab, top to bottom,
  // for the labels' leader lines.
  layerPoints() {
    this.world.updateMatrixWorld();
    const out: { x: number; y: number }[] = [];
    const v = new Vector3();
    for (const id of this.goal.dividers) {
      const d = this.dividers.get(id)!;
      v.set(2.2, 0.1, 0).applyMatrix4(d.tab.matrixWorld).project(this.camera);
      out.push({ x: ((v.x + 1) / 2) * this.width, y: ((1 - v.y) / 2) * this.height });
    }
    return out;
  }

  // Screen corners (CSS px) of the spine label: the posters print the name
  // over this spot in HTML, so a renamed preview never shows a stale name.
  labelCorners() {
    this.world.updateMatrixWorld();
    const p = (this.labelMesh.geometry as PlaneGeometry).parameters;
    return [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([x, y]) => {
      const v = new Vector3((x * p.width) / 2, (y * p.height) / 2, 0)
        .applyMatrix4(this.labelMesh.matrixWorld)
        .project(this.camera);
      return { x: ((v.x + 1) / 2) * this.width, y: ((1 - v.y) / 2) * this.height };
    });
  }

  // True while something wants frames by itself (the storm swirling).
  restless() {
    return this.goal.source === 'storm' && this.look.sort < 0.995 && this.goal.show > 0;
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
  async prepare() {
    await this.renderer.compileAsync(this.scene, this.camera);
    await breathe();
    this.render();
  }
  dispose() {
    this.scene.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose();
      const mat = m.material as Material | Material[] | undefined;
      const all = Array.isArray(mat) ? mat : mat ? [mat] : [];
      for (const x of all) {
        for (const value of Object.values(x)) if (value instanceof CanvasTexture) value.dispose();
        x.dispose();
      }
    });
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
