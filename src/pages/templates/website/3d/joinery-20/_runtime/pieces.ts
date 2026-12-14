// The five pieces, built from parts the way they are made in the workshop.
// Sizes are centimetres; y is up from the floor, z runs from the wall (−)
// to the room (+), x across the front.
import { CylinderGeometry, LatheGeometry, SphereGeometry, Vector2, type BufferGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { board, dovetails, plank, type Axis, type Piece, type Prism, type V3 } from './boards';

export type PieceId = 'alcove' | 'wardrobe' | 'table' | 'seat' | 'bookcase';
export type Layer =
  | 'top'
  | 'sides'
  | 'shelves'
  | 'back'
  | 'doors'
  | 'drawers'
  | 'front'
  | 'legs'
  | 'rails'
  | 'lid'
  | 'base';
export type Handle = 'none' | 'knob' | 'bar' | 'cutout';
export type Options = {
  width: number;
  height: number;
  handle: Handle;
  edge: 'square' | 'chamfer' | 'round'; // table top
  shelves: number; // alcove and bookcase
  drawers: number; // wardrobe: rows of drawers under the doors
  cushion: boolean; // window seat
};
export type Mesh = { geo: BufferGeometry; at: V3; mat?: 'wood' | 'keep' | 'brass' | 'iron' | 'cloth' };
export type Part = {
  id: string;
  layer: Layer;
  at: V3; // where the part's origin sits when assembled
  meshes: Mesh[];
  explode: V3; // offset at full explode
  order: number; // assembly order
  joints?: V3[]; // where it lands, in piece space, for the sawdust puff
  hinge?: { axis: Axis; angle: number }; // doors and lids
  pull?: V3; // drawers: how far they slide out when the piece is opened
};
export type Built = {
  parts: Part[];
  bounds: [V3, V3]; // assembled
  sketch: number[]; // pencil lines (x,y,z pairs) for the space around it
  layers: Layer[]; // label order for the exploded view
  // The maker's mark: which part it is burnt into, where (part space) and
  // which way that face looks (rotation about y).
  mark: { part: string; at: V3; turn: number };
  // The hero's joint close-up: where to look, how much to frame, and which
  // parts pull apart (and how far) to show the joint.
  closeup?: { focus: V3; half: V3; moves: { id: string; by: V3 }[] };
};

const EASE = 0.22;

// Frame-and-panel door, hinged on its left (side -1) or right (side 1) edge.
// Built with its hinge edge at x = 0, front face at z = 0. Tall doors get a
// middle rail and two panels. Also used, without handles, for panelled fronts.
type Frame = { stile?: number; rail?: number; bottom?: number; mid?: boolean; handleY?: number };
function door(key: string, w: number, h: number, side: -1 | 1, handle: Handle, f: Frame = {}): Mesh[] {
  const t = 2,
    stile = f.stile ?? Math.min(6.5, w * 0.18),
    rail = f.rail ?? 7,
    bottom = f.bottom ?? 9,
    panelT = 1.2;
  const dir = -side; // the door extends away from the hinge
  const cx = (x: number) => dir * x;
  const out: Mesh[] = [];
  const add = (k: string, size: V3, grain: Axis, at: V3) =>
    out.push({ geo: plank(key + k, size, grain), at });
  const inner = w - 2 * stile + 0.02;
  add('-s1', [stile, h, t], 1, [cx(stile / 2), h / 2, -t / 2]);
  add('-s2', [stile, h, t], 1, [cx(w - stile / 2), h / 2, -t / 2]);
  add('-r1', [inner, rail, t], 0, [cx(w / 2), h - rail / 2, -t / 2]);
  add('-r2', [inner, bottom, t], 0, [cx(w / 2), bottom / 2, -t / 2]);
  const spans: [number, number][] = [];
  if (f.mid ?? h > 120) {
    const my = bottom + (h - rail - bottom) * 0.42;
    add('-r3', [inner, rail, t], 0, [cx(w / 2), my, -t / 2]);
    spans.push([bottom, my - rail / 2], [my + rail / 2, h - rail]);
  } else spans.push([bottom, h - rail]);
  // The panels float in grooves, set back from the frame.
  spans.forEach(([y0, y1], i) =>
    add('-p' + i, [w - 2 * stile + 1.2, y1 - y0 + 1.2, panelT], 1, [cx(w / 2), (y0 + y1) / 2, -0.7 - panelT / 2]),
  );
  const hx = cx(w - stile / 2),
    hy = f.handleY ?? h * 0.62;
  if (handle === 'knob') out.push({ geo: knob(), at: [hx, hy, 0], mat: 'brass' });
  if (handle === 'bar') out.push({ geo: bar(14), at: [hx, hy - 7, 0], mat: 'brass' });
  if (handle === 'cutout')
    out.push({
      geo: board(key + '-cut', 1, [1.2, 4.5, 0.03], [{ size: [2.4, 9, 0.05], kind: 2, ease: 0 }]),
      at: [hx, hy, 0.03],
    });
  return out;
}

// Handles: a turned knob and a bar pull, both in aged brass.
function knob() {
  const pts = [
    [0, 0],
    [0.55, 0],
    [0.45, 0.6],
    [0.55, 1.1],
    [1.5, 1.6],
    [1.6, 2.1],
    [1.3, 2.6],
    [0, 2.75],
  ].map(([x, y]) => new Vector2(x, y));
  return new LatheGeometry(pts, 24).rotateX(Math.PI / 2);
}
function bar(length: number) {
  const r = 0.5;
  const rod = new CylinderGeometry(r, r, length, 16).translate(0, length / 2, 2.6);
  const post = (y: number) => new CylinderGeometry(0.45, 0.55, 2.6, 12).rotateX(Math.PI / 2).translate(0, y, 1.3);
  const caps = [new SphereGeometry(r, 12, 8).translate(0, 0, 2.6), new SphereGeometry(r, 12, 8).translate(0, length, 2.6)];
  return mergeGeometries(
    [rod, post(1.2), post(length - 1.2), ...caps].map((g) => {
      g.deleteAttribute('uv');
      return g.index ? g.toNonIndexed() : g;
    }),
  )!;
}
// A bar pull lying along x, centred on 0.
const barAcross = (length: number) => bar(length).rotateZ(-Math.PI / 2).translate(-length / 2, 0, 0);

// A drawer: through dovetails at the front corners (pins on the front, tails
// on the sides), a back housed between the sides and a bottom in a groove.
// Front face at z = 0, centred on x, from y = 0 up.
function drawer(key: string, w: number, h: number, L: number, handle: Handle): Mesh[] {
  const ft = 2,
    st = 1.2,
    bt = 0.8,
    lip = 0.6;
  const sideH = h - 2 * lip;
  const out: Mesh[] = [];
  const front = dovetails(sideH, ft, -ft / 2);
  const prisms: Prism[] = [];
  for (const outline of front.pins) {
    prisms.push({ outline, plane: [1, 2], from: -w / 2, to: -w / 2 + st, joint: true });
    prisms.push({ outline, plane: [1, 2], from: w / 2 - st, to: w / 2, joint: true });
  }
  const corner = (sx: number, sy: number): Piece => ({
    size: [st, lip, ft],
    at: [sx * (w / 2 - st / 2), sy * (h / 2 - lip / 2), 0],
    ease: 0.1,
  });
  out.push({
    geo: board(
      key + '-f',
      0,
      [w / 2, h / 2, ft / 2],
      [{ size: [w - 2 * st, h, ft] }, corner(-1, -1), corner(1, -1), corner(-1, 1), corner(1, 1)],
      prisms,
    ),
    at: [0, h / 2, -ft / 2],
  });
  const sides = dovetails(sideH, ft, L / 2 - ft);
  for (const s of [-1, 1]) {
    const tails: Prism[] = sides.tails.map((outline) => ({
      outline,
      plane: [1, 2],
      from: -st / 2,
      to: st / 2,
      joint: true,
    }));
    out.push({
      geo: board(key + '-s' + s, 2, [st / 2, sideH / 2, L / 2], [{ size: [st, sideH, L - ft], at: [0, 0, -ft / 2], ease: 0.15 }], tails),
      at: [s * (w / 2 - st / 2), h / 2, -L / 2],
    });
  }
  out.push({
    geo: plank(key + '-b', [w - 2 * st + 0.8, sideH - 2.4, st], 0, 0.15),
    at: [0, lip + 1.6 + (sideH - 2.4) / 2, -L + 1 + st / 2],
  });
  out.push({
    geo: plank(key + '-u', [w - 2 * st + 0.8, bt, L - ft - 1.2], 0, 0.1),
    at: [0, lip + 1.2, -ft - (L - ft - 1.2) / 2],
  });
  if (handle === 'knob') out.push({ geo: knob(), at: [0, h / 2, 0], mat: 'brass' });
  if (handle === 'bar') out.push({ geo: barAcross(12), at: [0, h / 2, 0], mat: 'brass' });
  if (handle === 'cutout')
    out.push({
      geo: board(key + '-cut', 0, [4.5, 1.2, 0.03], [{ size: [9, 2.4, 0.05], kind: 2, ease: 0 }]),
      at: [0, h - 1.8, 0.03],
    });
  return out;
}

// A carcass side: a vertical board with housings on its inner face for each
// shelf and a rebate for the back, and (if `tails`) dovetails on top. `inner`
// is +1 if the inner face looks along +x. A housing starts `back` cm from the
// back edge and runs `depth` cm forwards.
type Housing = { y: number; t: number; depth: number; back: number };
function side(
  key: string,
  t: number,
  h: number,
  d: number,
  topT: number,
  inner: 1 | -1,
  housings: Housing[],
  backT: number,
  tails = true,
) {
  const half: V3 = [t / 2, h / 2, d / 2];
  const body = tails ? h - topT : h;
  const y0 = tails ? -topT / 2 : 0;
  const pieces: Piece[] = [{ size: [t, body, d], at: [0, y0, 0] }];
  const fx = (inner * t) / 2 + inner * 0.02;
  for (const hs of housings)
    pieces.push({
      size: [0.04, hs.t - 0.08, hs.depth - 0.1],
      at: [fx, hs.y - h / 2, -d / 2 + hs.back + hs.depth / 2],
      kind: 2,
      ease: 0,
      joint: true,
    });
  // Rebate for the back.
  pieces.push({
    size: [0.04, body - 0.4, backT - 0.06],
    at: [fx, y0, -d / 2 + backT / 2 + 0.3],
    kind: 2,
    ease: 0,
    joint: true,
  });
  if (!tails) return board(key, 1, half, pieces, [], d / 2);
  const prisms: Prism[] = dovetails(d, topT, h / 2 - topT).tails.map((outline) => ({
    outline,
    plane: [2, 1],
    from: -t / 2,
    to: t / 2,
    joint: true,
  }));
  return board(key, 1, half, pieces, prisms, d / 2);
}

// A top with pins at both ends, to meet the sides' tails.
function pinnedTop(key: string, w: number, t: number, d: number, sideT: number) {
  const half: V3 = [w / 2, t / 2, d / 2];
  const { pins } = dovetails(d, t, -t / 2);
  const prisms: Prism[] = [];
  for (const outline of pins) {
    prisms.push({ outline, plane: [2, 1], from: -w / 2, to: -w / 2 + sideT, joint: true });
    prisms.push({ outline, plane: [2, 1], from: w / 2 - sideT, to: w / 2, joint: true });
  }
  return board(key, 0, half, [{ size: [w - 2 * sideT, t, d] }], prisms, d / 2);
}

// A shelf housed into the sides at both ends.
function housedShelf(key: string, w: number, t: number, d: number, depthIn = 0.8) {
  return plank(key, [w + 2 * depthIn, t, d], 0);
}

// A steel rod along z (shelf bearers) or brass along x (hanging rail).
function rod(length: number, r = 0.6, along: Axis = 2) {
  const g = new CylinderGeometry(r, r, length, 14);
  if (along === 2) g.rotateX(Math.PI / 2).translate(0, 0, length / 2);
  else g.rotateZ(Math.PI / 2);
  g.deleteAttribute('uv');
  return g.toNonIndexed();
}

// Where a part's two ends land, for the sawdust puff.
const ends = (a: V3, b: V3): V3[] => [a, b];

// A low cupboard: dovetailed carcass, housed bottom and shelf, back in
// rebates, a kick board and a pair of frame-and-panel doors.
function cupboard(key: string, W: number, H: number, D: number, handle: Handle, zBack: number, order0: number): Part[] {
  const t = 2,
    topT = 2.2,
    kick = 8,
    shelfT = 1.8,
    backT = 1.2;
  const zc = zBack + D / 2;
  const inW = W - 2 * t;
  const bottomY = kick + shelfT / 2;
  const midY = kick + shelfT + (H - topT - kick - shelfT) / 2;
  const full = D - backT - 0.6,
    short = D - backT - 4.4;
  const housings: Housing[] = [
    { y: bottomY, t: shelfT, depth: full, back: backT + 0.6 },
    { y: midY, t: shelfT, depth: short, back: backT + 0.3 },
  ];
  const parts: Part[] = [];
  const sideX = W / 2 - t / 2;
  for (const s of [-1, 1] as const)
    parts.push({
      id: `${key}-side${s}`,
      layer: 'sides',
      at: [s * sideX, H / 2, zc],
      meshes: [{ geo: side(`${key}s${s}`, t, H, D, topT, s === -1 ? 1 : -1, housings, backT), at: [0, 0, 0] }],
      explode: [s * 30, 0, 0],
      order: order0 + 1,
    });
  parts.push({
    id: key + '-bottom',
    layer: 'shelves',
    at: [0, bottomY, zBack + backT + 0.6 + full / 2],
    meshes: [{ geo: housedShelf(key + 'b', inW, shelfT, full), at: [0, 0, 0] }],
    explode: [0, 0, 10],
    order: order0,
    joints: ends([-W / 2 + t, bottomY, zc], [W / 2 - t, bottomY, zc]),
  });
  parts.push({
    id: key + '-shelf',
    layer: 'shelves',
    at: [0, midY, zBack + backT + 0.3 + short / 2],
    meshes: [{ geo: housedShelf(key + 'm', inW, shelfT, short), at: [0, 0, 0] }],
    explode: [0, 4, 16],
    order: order0 + 2,
    joints: ends([-W / 2 + t, midY, zc], [W / 2 - t, midY, zc]),
  });
  parts.push({
    id: key + '-top',
    layer: 'top',
    at: [0, H - topT / 2, zc],
    meshes: [{ geo: pinnedTop(key + 't', W, topT, D, t), at: [0, 0, 0] }],
    explode: [0, 36, 0],
    order: order0 + 3,
    joints: ends([-W / 2 + t / 2, H, zc], [W / 2 - t / 2, H, zc]),
  });
  parts.push({
    id: key + '-back',
    layer: 'back',
    at: [0, (H - topT) / 2, zBack + backT / 2 + 0.3],
    meshes: [{ geo: plank(key + 'bk', [inW + 1.2, H - topT - 0.4, backT], 1, 0.1, 11), at: [0, 0, 0] }],
    explode: [0, 4, -36],
    order: order0 + 2,
  });
  parts.push({
    id: key + '-kick',
    layer: 'base',
    at: [0, kick / 2, zc + D / 2 - 4],
    meshes: [{ geo: plank(key + 'k', [inW, kick - 0.2, 1.8], 0), at: [0, 0, 0] }],
    explode: [0, 0, 40],
    order: order0 + 4,
  });
  // Doors, inset between the sides, meeting in the middle.
  const dh = H - topT - (kick + shelfT) - 0.6;
  const dw = inW / 2 - 0.25;
  const dy = kick + shelfT + 0.3;
  const zf = zc + D / 2;
  for (const s of [-1, 1] as const)
    parts.push({
      id: `${key}-door${s}`,
      layer: 'doors',
      at: [s * (inW / 2 - 0.15), dy, zf],
      meshes: door(`${key}d${s}`, dw, dh, s, handle),
      explode: [s * 42, 0, 46],
      order: order0 + 5,
      hinge: { axis: 1, angle: s },
    });
  return parts;
}

// 1. Alcove shelves: a low cupboard and chunky floating shelves above it,
// each scribed to the walls on hidden steel bearers.
function alcove(o: Options): Built {
  const W = o.width,
    H = o.height,
    D = 42,
    HC = 84,
    zBack = -21;
  const parts = cupboard('al', W, HC, D, o.handle, zBack, 0);
  const n = o.shelves;
  const gap = (H - HC) / n;
  const sd = 26,
    st = 4.4;
  for (let i = 1; i <= n; i++) {
    const y = HC + gap * i - st / 2;
    const key = 'al-fs' + i;
    parts.push({
      id: key,
      layer: 'shelves',
      at: [0, y, zBack + sd / 2],
      meshes: [
        { geo: plank(key, [W - 0.4, st, sd], 0, 0.3), at: [0, 0, 0], mat: 'keep' },
        // Steel bearers, hidden in the shelf when it is home.
        ...[-1, 1].map((s) => ({ geo: rod(sd - 6), at: [s * (W / 2 - 14), 0, -sd / 2 - 0.2], mat: 'iron' }) as Mesh),
      ],
      explode: [0, 22 + i * 10, -4],
      order: 6 + i,
      joints: ends([-W / 2, y, zBack + 4], [W / 2, y, zBack + 4]),
    });
  }
  // The top of the cupboard stays timber when the rest is painted.
  for (const p of parts) if (p.layer === 'top') p.meshes.forEach((m) => (m.mat = 'keep'));
  return {
    parts,
    bounds: [
      [-W / 2 - 2, 0, zBack],
      [W / 2 + 2, H + 2, zBack + D],
    ],
    sketch: alcoveSketch(W, 250, zBack, 34),
    layers: ['top', 'sides', 'shelves', 'back', 'doors', 'base'],
    mark: { part: 'al-kick', at: [W / 2 - 2 - 9, 0, 0.92], turn: 0 },
  };
}

// Pencil lines: the alcove (or recess) the unit is made for.
function alcoveSketch(W: number, top: number, zBack: number, breast: number) {
  const x0 = -W / 2 - 0.4,
    x1 = W / 2 + 0.4,
    zf = zBack + breast;
  const l: number[] = [];
  const seg = (a: V3, b: V3) => l.push(...a, ...b);
  seg([x0, 0, zBack], [x0, top, zBack]);
  seg([x1, 0, zBack], [x1, top, zBack]);
  seg([x0, top, zBack], [x1, top, zBack]);
  seg([x0, 0, zBack], [x0, 0, zf]);
  seg([x1, 0, zBack], [x1, 0, zf]);
  seg([x0, 0, zf], [x0, top, zf]);
  seg([x1, 0, zf], [x1, top, zf]);
  seg([x0, top, zBack], [x0, top, zf]);
  seg([x1, top, zBack], [x1, top, zf]);
  // The wall faces running off either side.
  seg([x0, 0, zf], [x0 - 22, 0, zf]);
  seg([x1, 0, zf], [x1 + 22, 0, zf]);
  seg([x0, top, zf], [x0 - 22, top, zf]);
  seg([x1, top, zf], [x1 + 22, top, zf]);
  return l;
}

// 2. Fitted wardrobe: a full-height carcass scribed to the ceiling, a hat
// shelf with the hanging rail under it, two tall doors and (optionally) rows
// of dovetailed drawers below them.
function wardrobe(o: Options): Built {
  const W = o.width,
    H = o.height,
    D = 60,
    zBack = -30;
  const t = 2,
    topT = 2.2,
    kick = 8,
    shelfT = 1.8,
    backT = 1.2;
  const zc = zBack + D / 2,
    zf = zBack + D,
    inW = W - 2 * t;
  const rows = o.drawers,
    rowH = 21;
  const full = D - backT - 0.6,
    short = D - backT - 4.4;
  const bottomY = kick + shelfT / 2;
  const divY = kick + shelfT + rows * rowH + shelfT / 2;
  const hatY = H - topT - 34;
  const housings: Housing[] = [{ y: bottomY, t: shelfT, depth: full, back: backT + 0.6 }];
  if (rows) housings.push({ y: divY, t: shelfT, depth: full, back: backT + 0.6 });
  housings.push({ y: hatY, t: shelfT, depth: short, back: backT + 0.3 });
  const parts: Part[] = [];
  for (const s of [-1, 1] as const)
    parts.push({
      id: 'wd-side' + s,
      layer: 'sides',
      at: [s * (W / 2 - t / 2), H / 2, zc],
      meshes: [{ geo: side('wd-s' + s, t, H, D, topT, s === -1 ? 1 : -1, housings, backT), at: [0, 0, 0] }],
      explode: [s * 46, 0, 0],
      order: 1,
    });
  const shelfZ = (back: number, depth: number) => zBack + back + depth / 2;
  parts.push({
    id: 'wd-bottom',
    layer: 'shelves',
    at: [0, bottomY, shelfZ(backT + 0.6, full)],
    meshes: [{ geo: housedShelf('wd-b', inW, shelfT, full), at: [0, 0, 0] }],
    explode: [0, 0, 14],
    order: 0,
    joints: ends([-inW / 2, bottomY, zc], [inW / 2, bottomY, zc]),
  });
  if (rows)
    parts.push({
      id: 'wd-divider',
      layer: 'shelves',
      at: [0, divY, shelfZ(backT + 0.6, full)],
      meshes: [{ geo: housedShelf('wd-v', inW, shelfT, full), at: [0, 0, 0] }],
      explode: [0, 0, 24],
      order: 2,
      joints: ends([-inW / 2, divY, zc], [inW / 2, divY, zc]),
    });
  const hz = shelfZ(backT + 0.3, short);
  parts.push({
    id: 'wd-hat',
    layer: 'shelves',
    at: [0, hatY, hz],
    meshes: [
      { geo: housedShelf('wd-h', inW, shelfT, short), at: [0, 0, 0] },
      // The hanging rail, screwed up under the shelf.
      { geo: rod(inW - 0.6, 1.1, 0), at: [0, -9, zc - hz], mat: 'brass' },
    ],
    explode: [0, 12, 30],
    order: 2,
    joints: ends([-inW / 2, hatY, zc], [inW / 2, hatY, zc]),
  });
  parts.push({
    id: 'wd-top',
    layer: 'top',
    at: [0, H - topT / 2, zc],
    meshes: [{ geo: pinnedTop('wd-t', W, topT, D, t), at: [0, 0, 0], mat: 'keep' }],
    explode: [0, 50, 0],
    order: 3,
    joints: ends([-W / 2 + t / 2, H, zc], [W / 2 - t / 2, H, zc]),
  });
  parts.push({
    id: 'wd-back',
    layer: 'back',
    at: [0, (H - topT) / 2, zBack + backT / 2 + 0.3],
    meshes: [{ geo: plank('wd-bk', [inW + 1.2, H - topT - 0.4, backT], 1, 0.1, 11), at: [0, 0, 0] }],
    explode: [0, 6, -46],
    order: 2,
  });
  parts.push({
    id: 'wd-kick',
    layer: 'base',
    at: [0, kick / 2, zf - 4],
    meshes: [{ geo: plank('wd-k', [inW, kick - 0.2, 1.8], 0), at: [0, 0, 0] }],
    explode: [0, 0, 56],
    order: 4,
  });
  const y0 = (rows ? divY + shelfT / 2 : kick + shelfT) + 0.3;
  const dh = H - topT - 0.3 - y0;
  const handleY = Math.min(dh * 0.7, Math.max(dh * 0.3, 105 - y0));
  // Over 150 cm wide, two pairs of doors close onto a fixed centre post, so
  // no door is wider than a joiner would hang.
  const post = 4;
  const bays = W > 150 ? 2 : 1;
  const ow = bays === 2 ? inW / 2 - post / 2 : inW;
  const dw = ow / 2 - 0.25;
  if (bays === 2)
    parts.push({
      id: 'wd-post',
      layer: 'doors',
      at: [0, y0 + dh / 2, zf - 1],
      meshes: [{ geo: plank('wd-p', [post, dh, 2], 1), at: [0, 0, 0] }],
      explode: [0, 0, 44],
      order: 5,
    });
  for (let b = 0; b < bays; b++) {
    const left = bays === 2 ? (b === 0 ? -inW / 2 : post / 2) : -inW / 2;
    for (const s of [-1, 1] as const)
      parts.push({
        id: 'wd-door' + s + (b ? 'b' : ''),
        layer: 'doors',
        at: [s === -1 ? left + 0.15 : left + ow - 0.15, y0, zf],
        meshes: door(`wd-d${s}${b}`, dw, dh, s, o.handle, { handleY }),
        explode: [(left + ow / 2 + (s * ow) / 4) * 0.6 + s * 30, 0, 64],
        order: 5,
        hinge: { axis: 1, angle: s },
      });
  }
  for (let r = 0; r < rows; r++)
    for (const s of [-1, 1] as const) {
      const y = kick + shelfT + r * rowH + 0.3;
      const L = D - backT - 6;
      parts.push({
        id: `wd-drawer${r}${s}`,
        layer: 'drawers',
        at: [(s * inW) / 4, y, zf],
        meshes: drawer(`wd-dr${r}${s}`, inW / 2 - 0.6, rowH - 0.6, L, o.handle),
        explode: [s * 8, 0, 76 + r * 10],
        order: 6,
        pull: [0, 0, L * 0.55],
        joints: ends([(s * inW) / 4 - inW / 4, y + rowH / 2, zf], [(s * inW) / 4 + inW / 4, y + rowH / 2, zf]),
      });
    }
  return {
    parts,
    bounds: [
      [-W / 2 - 2, 0, zBack],
      [W / 2 + 2, H + 2, zf],
    ],
    sketch: alcoveSketch(W, H + 0.6, zBack, D + 10),
    layers: rows
      ? ['top', 'sides', 'shelves', 'back', 'doors', 'drawers', 'base']
      : ['top', 'sides', 'shelves', 'back', 'doors', 'base'],
    mark: { part: 'wd-kick', at: [inW / 2 - 9, 0, 0.92], turn: 0 },
  };
}

// 3. Dining table: a glued-up top on four legs, the rails tenoned into the legs.
function table(o: Options): Built {
  const L = o.width,
    Dp = o.height, // the second slider is the table's width
    H = 75,
    topT = 3.2,
    leg = 7,
    railH = 10,
    railT = 2.4,
    inset = 4,
    tenon = 4;
  const parts: Part[] = [];
  const ease = o.edge === 'round' ? 1.2 : o.edge === 'chamfer' ? 0.7 : EASE;
  parts.push({
    id: 'tb-top',
    layer: 'top',
    at: [0, H - topT / 2, 0],
    meshes: [{ geo: plank('tb-top', [L, topT, Dp], 0, ease, Dp / Math.round(Dp / 15)), at: [0, 0, 0], mat: 'keep' }],
    explode: [0, 34, 0],
    order: 5,
    joints: ends(
      [-L / 2 + inset + leg / 2, H - topT, -Dp / 2 + inset + leg / 2],
      [L / 2 - inset - leg / 2, H - topT, Dp / 2 - inset - leg / 2],
    ),
  });
  const lh = H - topT;
  const lx = L / 2 - inset - leg / 2,
    lz = Dp / 2 - inset - leg / 2;
  const railY = lh - railH / 2 - 0.5;
  const railRecess = 1; // rails sit back from the legs' outer faces
  // Legs, each with two mortises on its inner faces.
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    const key = `tb-leg${sx}${sz}`;
    const half: V3 = [leg / 2, lh / 2, leg / 2];
    const mortY = railY - lh / 2;
    const off = leg / 2 - railRecess - railT / 2; // rail centre line from leg centre
    const pieces: Piece[] = [
      { size: [leg, lh, leg], ease: 0.45 },
      { size: [0.04, railH - 2.2, 1.3], at: [-sx * (leg / 2 + 0.02), mortY, sz * off], kind: 2, ease: 0, joint: true },
      { size: [1.3, railH - 2.2, 0.04], at: [sx * off, mortY, -sz * (leg / 2 + 0.02)], kind: 2, ease: 0, joint: true },
    ];
    parts.push({
      id: key,
      layer: 'legs',
      at: [sx * lx, lh / 2, sz * lz],
      meshes: [{ geo: board(key, 1, half, pieces), at: [0, 0, 0] }],
      explode: [sx * 16, 0, sz * 14],
      order: 0,
    });
  }
  // Rails with a tenon at each end.
  const longLen = 2 * lx - leg,
    shortLen = 2 * lz - leg;
  const rail = (key: string, len: number, grain: Axis) => {
    const size: V3 = grain === 0 ? [len, railH, railT] : [railT, railH, len];
    const tsize: V3 = grain === 0 ? [tenon, railH - 2.2, 1.2] : [1.2, railH - 2.2, tenon];
    const half: V3 = [size[0] / 2, size[1] / 2, size[2] / 2];
    const tenons = [-1, 1].map((s) => {
      const at: V3 = [0, 0, 0];
      at[grain] = s * (len / 2 + tenon / 2 - 0.02);
      return { size: tsize, at, joint: true, ease: 0.1 } as Piece;
    });
    return board(key, grain, half, [{ size, ease: 0.25 }, ...tenons]);
  };
  for (const sz of [-1, 1] as const)
    parts.push({
      id: 'tb-rail-l' + sz,
      layer: 'rails',
      at: [0, railY, sz * (lz + leg / 2 - railRecess - railT / 2)],
      meshes: [{ geo: rail('tb-rl' + sz, longLen, 0), at: [0, 0, 0] }],
      explode: [0, 0, sz * 24],
      order: 1 + (sz + 1) / 2,
      joints: ends([-lx, railY, sz * lz], [lx, railY, sz * lz]),
    });
  for (const sx of [-1, 1] as const)
    parts.push({
      id: 'tb-rail-s' + sx,
      layer: 'rails',
      at: [sx * (lx + leg / 2 - railRecess - railT / 2), railY, 0],
      meshes: [{ geo: rail('tb-rs' + sx, shortLen, 2), at: [0, 0, 0] }],
      explode: [sx * 26, 0, 0],
      order: 3 + (sx + 1) / 2,
      joints: ends([sx * lx, railY, -lz], [sx * lx, railY, lz]),
    });
  return {
    parts,
    bounds: [
      [-L / 2, 0, -Dp / 2],
      [L / 2, H, Dp / 2],
    ],
    sketch: [],
    layers: ['top', 'rails', 'legs'],
    mark: { part: 'tb-rail-l1', at: [longLen / 2 - 12, 0, railT / 2 + 0.02], turn: 0 },
    // The front right leg (and the end frame it belongs to) pulls off the
    // long rail's tenon, then slides home.
    closeup: {
      focus: [lx - 4, railY, lz],
      half: [20, 14, 13],
      moves: [
        { id: 'tb-leg11', by: [15, 0, 0] },
        { id: 'tb-leg1-1', by: [15, 0, 0] },
        { id: 'tb-rail-s1', by: [15, 0, 0] },
        { id: 'tb-top', by: [0, 90, 0] },
      ],
    },
  };
}

// 4. Window seat: a box under the window with a panelled front, the bottom
// housed into the ends, and a lid hinged off a fixed strip at the back.
function seat(o: Options): Built {
  const W = o.width,
    H = o.height,
    D = 45,
    zBack = -22.5;
  const t = 2,
    lidT = 2.6,
    strip = 9,
    backT = 1.2,
    kick = 8,
    shelfT = 1.8;
  const zc = zBack + D / 2,
    zf = zBack + D,
    inW = W - 2 * t;
  const bodyH = H - lidT;
  const bottomY = kick + shelfT / 2;
  const depth = D - backT - 2.6;
  const housings: Housing[] = [{ y: bottomY, t: shelfT, depth, back: backT + 0.6 }];
  const parts: Part[] = [];
  for (const s of [-1, 1] as const)
    parts.push({
      id: 'ws-end' + s,
      layer: 'sides',
      at: [s * (W / 2 - t / 2), bodyH / 2, zc],
      meshes: [{ geo: side('ws-e' + s, t, bodyH, D, 0, s === -1 ? 1 : -1, housings, backT, false), at: [0, 0, 0] }],
      explode: [s * 30, 0, 0],
      order: 1,
    });
  parts.push({
    id: 'ws-bottom',
    layer: 'base',
    at: [0, bottomY, zBack + backT + 0.6 + depth / 2],
    meshes: [{ geo: housedShelf('ws-b', inW, shelfT, depth), at: [0, 0, 0] }],
    explode: [0, -2, 26],
    order: 0,
    joints: ends([-inW / 2, bottomY, zc], [inW / 2, bottomY, zc]),
  });
  parts.push({
    id: 'ws-back',
    layer: 'back',
    at: [0, bodyH / 2, zBack + backT / 2 + 0.3],
    meshes: [{ geo: plank('ws-bk', [inW + 1.2, bodyH - 0.4, backT], 1, 0.1, 11), at: [0, 0, 0] }],
    explode: [0, 4, -30],
    order: 2,
  });
  // The front: a run of frame-and-panel sections between the ends.
  const n = Math.max(2, Math.round(inW / 42));
  const pw = inW / n;
  const front: Mesh[] = [];
  for (let i = 0; i < n; i++)
    for (const m of door('ws-f' + i, pw, bodyH, -1, 'none', { stile: 4.5, rail: 6, bottom: 10, mid: false }))
      front.push({ ...m, at: [m.at[0] + i * pw, m.at[1], m.at[2]] });
  parts.push({
    id: 'ws-front',
    layer: 'front',
    at: [-inW / 2, 0, zf],
    meshes: front,
    explode: [0, 0, 36],
    order: 3,
    joints: ends([-inW / 2, bodyH / 2, zf], [inW / 2, bodyH / 2, zf]),
  });
  // The fixed strip the lid hinges from, and the lid. Both stay timber
  // when the box is painted.
  parts.push({
    id: 'ws-strip',
    layer: 'lid',
    at: [0, H - lidT / 2, zBack + strip / 2],
    meshes: [{ geo: plank('ws-st', [W + 2, lidT, strip], 0, 0.4), at: [0, 0, 0], mat: 'keep' }],
    explode: [0, 28, -6],
    order: 4,
    joints: ends([-W / 2 + 1, H - lidT, zBack + 4], [W / 2 - 1, H - lidT, zBack + 4]),
  });
  const lidD = D - strip - 0.15 + 2.5;
  const lid: Mesh[] = [
    { geo: plank('ws-lid', [W + 2, lidT, lidD], 0, 1, lidD / Math.round(lidD / 13)), at: [0, lidT / 2, lidD / 2], mat: 'keep' },
  ];
  if (o.handle === 'knob') lid.push({ geo: knob().scale(0.8, 0.8, 0.8), at: [0, lidT / 2, lidD], mat: 'brass' });
  if (o.handle === 'bar') lid.push({ geo: barAcross(14), at: [0, lidT / 2, lidD], mat: 'brass' });
  if (o.handle === 'cutout')
    lid.push({
      geo: board('ws-cut', 0, [5, 0.03, 1.2], [{ size: [10, 0.05, 2.4], kind: 2, ease: 0 }]),
      at: [0, lidT + 0.03, lidD - 3.2],
    });
  if (o.cushion) {
    const g = new RoundedBoxGeometry(W - 4, 6.5, lidD - 4.5, 4, 2.8);
    lid.push({ geo: g, at: [0, lidT + 3.25, lidD / 2 - 1], mat: 'cloth' });
  }
  parts.push({
    id: 'ws-lid',
    layer: 'lid',
    at: [0, H - lidT, zBack + strip + 0.15],
    meshes: lid,
    explode: [0, 44, 8],
    order: 5,
    hinge: { axis: 0, angle: -0.72 },
    joints: ends([-W / 2, H, zc], [W / 2, H, zc]),
  });
  return {
    parts,
    bounds: [
      [-W / 2 - 1, 0, zBack],
      [W / 2 + 1, H + (o.cushion ? 6.5 : 0), zf + 2.5],
    ],
    sketch: windowSketch(W, H, zBack, D),
    layers: ['lid', 'sides', 'front', 'base', 'back'],
    mark: { part: 'ws-front', at: [inW - 11, 5, 0.02], turn: 0 },
  };
}

// Pencil lines: the window bay the seat is built into.
function windowSketch(W: number, H: number, zBack: number, D: number) {
  const x0 = -W / 2 - 0.4,
    x1 = W / 2 + 0.4,
    zf = zBack + D + 12,
    top = H + 150,
    sill = H + 12,
    head = H + 132;
  const l: number[] = [];
  const seg = (a: V3, b: V3) => l.push(...a, ...b);
  // Reveals either side, and the head over them.
  for (const x of [x0, x1]) {
    seg([x, 0, zBack], [x, top, zBack]);
    seg([x, 0, zf], [x, top, zf]);
    seg([x, 0, zBack], [x, 0, zf]);
    seg([x, top, zBack], [x, top, zf]);
  }
  seg([x0, top, zBack], [x1, top, zBack]);
  // The window: frame, sill and glazing bars.
  const wx0 = x0 + 6,
    wx1 = x1 - 6;
  seg([wx0, sill, zBack], [wx1, sill, zBack]);
  seg([wx0, head, zBack], [wx1, head, zBack]);
  seg([wx0, sill, zBack], [wx0, head, zBack]);
  seg([wx1, sill, zBack], [wx1, head, zBack]);
  seg([0, sill, zBack], [0, head, zBack]);
  seg([wx0, (sill + head) / 2, zBack], [wx1, (sill + head) / 2, zBack]);
  seg([x0, sill - 2, zBack + 5], [x1, sill - 2, zBack + 5]);
  return l;
}

// 5. Bookcase: dovetailed top, housed shelves, back in rebates, a plinth.
function bookcase(o: Options): Built {
  const W = o.width,
    H = o.height,
    D = 30,
    zBack = -15;
  const t = 2,
    topT = 2.2,
    kick = 7,
    shelfT = 2,
    backT = 1;
  const zc = zBack + D / 2,
    zf = zBack + D,
    inW = W - 2 * t;
  const S = H - topT - kick - shelfT; // clear height above the bottom shelf
  const n = Math.max(1, Math.min(o.shelves, Math.floor(S / 24) - 1));
  const g = (S - n * shelfT) / (n + 1);
  const ys = [kick + shelfT / 2];
  for (let i = 1; i <= n; i++) ys.push(kick + shelfT + i * g + (i - 1) * shelfT + shelfT / 2);
  const full = D - backT - 0.6;
  const housings: Housing[] = ys.map((y) => ({ y, t: shelfT, depth: full, back: backT + 0.6 }));
  const parts: Part[] = [];
  for (const s of [-1, 1] as const)
    parts.push({
      id: 'bk-side' + s,
      layer: 'sides',
      at: [s * (W / 2 - t / 2), H / 2, zc],
      meshes: [{ geo: side('bk-s' + s, t, H, D, topT, s === -1 ? 1 : -1, housings, backT), at: [0, 0, 0] }],
      explode: [s * 30, 0, 0],
      order: 1,
    });
  ys.forEach((y, i) =>
    parts.push({
      id: 'bk-shelf' + i,
      layer: 'shelves',
      at: [0, y, zBack + backT + 0.6 + full / 2],
      meshes: [{ geo: housedShelf('bk-sh' + i, inW, shelfT, full), at: [0, 0, 0] }],
      explode: [0, 0, 22],
      order: i ? 2 : 0,
      joints: ends([-inW / 2, y, zc], [inW / 2, y, zc]),
    }),
  );
  parts.push({
    id: 'bk-top',
    layer: 'top',
    at: [0, H - topT / 2, zc],
    meshes: [{ geo: pinnedTop('bk-t', W, topT, D, t), at: [0, 0, 0], mat: 'keep' }],
    explode: [0, 34, 0],
    order: 3,
    joints: ends([-W / 2 + t / 2, H, zc], [W / 2 - t / 2, H, zc]),
  });
  parts.push({
    id: 'bk-back',
    layer: 'back',
    at: [0, (H - topT) / 2, zBack + backT / 2 + 0.3],
    meshes: [{ geo: plank('bk-bk', [inW + 1.2, H - topT - 0.4, backT], 1, 0.1, 11), at: [0, 0, 0] }],
    explode: [0, 4, -30],
    order: 2,
  });
  parts.push({
    id: 'bk-kick',
    layer: 'base',
    at: [0, kick / 2, zf - 2],
    meshes: [{ geo: plank('bk-k', [inW, kick - 0.2, 1.8], 0), at: [0, 0, 0] }],
    explode: [0, 0, 36],
    order: 4,
  });
  const l: number[] = [];
  const seg = (a: V3, b: V3) => l.push(...a, ...b);
  // The skirting it stands against.
  seg([-W / 2 - 46, 0, zBack], [W / 2 + 46, 0, zBack]);
  seg([-W / 2 - 46, 15, zBack], [-W / 2 - 0.4, 15, zBack]);
  seg([W / 2 + 0.4, 15, zBack], [W / 2 + 46, 15, zBack]);
  return {
    parts,
    bounds: [
      [-W / 2 - 1, 0, zBack],
      [W / 2 + 1, H, zf],
    ],
    sketch: l,
    layers: ['top', 'sides', 'shelves', 'back', 'base'],
    mark: { part: 'bk-kick', at: [inW / 2 - 9, 0, 0.92], turn: 0 },
  };
}

const base = { handle: 'knob', edge: 'square', shelves: 3, drawers: 0, cushion: true } as const;
export const PIECES: Record<
  PieceId,
  {
    build: (o: Options) => Built;
    // The largest options: the camera frames this, so nothing jumps.
    max: Options;
  }
> = {
  alcove: { build: alcove, max: { ...base, width: 120, height: 240, shelves: 4 } },
  wardrobe: { build: wardrobe, max: { ...base, width: 200, height: 260, drawers: 2 } },
  table: { build: table, max: { ...base, width: 240, height: 100, handle: 'none' } },
  seat: { build: seat, max: { ...base, width: 200, height: 55 } },
  bookcase: { build: bookcase, max: { ...base, width: 150, height: 220, handle: 'none', shelves: 5 } },
};
