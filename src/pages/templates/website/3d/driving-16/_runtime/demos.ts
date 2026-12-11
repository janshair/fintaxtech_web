// The car's demos on the road island. Each demo is a list of steps: a "hop"
// (the toy car is lifted to where the demo starts), drives along a route and
// waits. Cues along the way switch the indicators, glint the mirrors, put the
// car in reverse and move the caption on.
//
// UK rules throughout: keep left, roundabouts clockwise, give way to the right,
// signal right on the approach for an exit past twelve o'clock and signal left
// after passing the exit before yours.
import type { DemoId } from '../../../../../../content/driving-demo';
import {
  LANE,
  LAYBY,
  RB_LANE,
  Route,
  Turtle,
  hillY,
  loopCentre,
  offset,
  rbPoint,
  smooth,
  type P2,
} from './world';

export type Sig = '' | 'L' | 'R' | 'H';
export type Cue = {
  at: number; // distance along a drive, or seconds into a wait
  sig?: Sig;
  glint?: 0 | 1 | 2; // left mirror, right mirror, both
  say?: number; // index into the demo's captions
  rev?: boolean; // reverse gear (white lights)
  hand?: boolean; // handbrake on (foot off the brake)
};
export type Pose = { x: number; z: number; h: number };
export type Step =
  | { kind: 'hop'; to: Pose }
  | {
      kind: 'drive';
      route: Route;
      reverse?: boolean; // car faces backwards along the route
      v: number;
      v0?: number;
      v1?: number;
      acc?: number;
      dec?: number;
      cues?: Cue[];
    }
  | { kind: 'wait'; t: number; cues?: Cue[] };
// Where the camera looks: a point on the island, how much to fit around it,
// and which way the island turns to face us.
export type View = { x: number; z: number; r: number; yaw: number; elev?: number };
export type Demo = { id: DemoId | 'lap'; steps: Step[]; view: View };

const A = Math.asin(LANE / RB_LANE);
const arc = (t0: number, t1: number, step = 0.05) => {
  const out: P2[] = [];
  for (let t = t0; t <= t1 + 1e-6; t += step) out.push(rbPoint(t));
  return out;
};
const startOf = (r: Route, reverse = false): Pose => {
  const p = r.at(0.05);
  return { x: r.pts[0].x, z: r.pts[0].z, h: p.h + (reverse ? Math.PI : 0) };
};
const near = (r: Route, x: number, z: number) => r.near(x, z);
// A sub-route from d0 to d1 along r.
const part = (r: Route, d0: number, d1: number) => {
  const pts: P2[] = [];
  for (let d = d0; d < d1; d += 0.12) pts.push(r.at(d));
  pts.push(r.at(d1));
  return new Route(pts);
};

// The hero lap: out of the roundabout west, round the loop and over the hill,
// back in from the north and right round (third exit) to the west again.
export function lapRoute() {
  const lane = offset(loopCentre(), LANE);
  const r = new Route(lane);
  const trimmed: P2[] = [];
  for (let d = 0.7; d <= r.length - 0.7; d += 0.2) trimmed.push(r.at(d));
  const ring = arc(A, (3 * Math.PI) / 2 - A);
  const pts = smooth([...trimmed, ...ring], 3, true);
  return new Route([...pts, pts[0]]);
}
const LAP = lapRoute();
function xz(p: P2): [number, number] {
  return [p.x, p.z];
}
// Start the lap on the west arm, just out of the roundabout.
const LAP_START = near(LAP, -4.6, LANE);
const lapFrom = (d0: number) => {
  // The same lap, re-based so it begins at d0.
  const pts: P2[] = [];
  for (let d = d0; d < LAP.length; d += 0.12) pts.push(LAP.at(d));
  for (let d = 0; d <= d0; d += 0.12) pts.push(LAP.at(d));
  return new Route(pts);
};
const LAP_W = lapFrom(LAP_START);
const lapWCues = (say: boolean): Cue[] => {
  const c: Cue[] = [
    { at: near(LAP_W, LANE, -5.4), sig: 'R', say: say ? 1 : undefined },
    { at: near(LAP_W, ...xz(rbPoint(Math.PI + 0.3))), sig: 'L', say: say ? 2 : undefined },
  ];
  return c.sort((a, b) => a.at - b.at);
};

const WHOLE: View = { x: 0, z: 0, r: 12.6, yaw: -0.5 };

export const demos: Record<DemoId | 'lap', () => Demo> = {
  lap: () => ({
    id: 'lap',
    view: WHOLE,
    steps: [
      {
        kind: 'drive',
        route: LAP_W,
        v: 1.7,
        v0: 1.7,
        v1: 1.7,
        cues: [...lapWCues(false), { at: 0.2, sig: '' }],
      },
    ],
  }),

  // First lessons: mirrors, signal, away from the kerb, stop at the give way.
  moveoff: () => {
    const r = new Route(
      new Turtle(8.1, LAYBY.park, Math.PI).turn(2.5, -40).turn(2.5, 40).to(4.7).pts,
    );
    return {
      id: 'moveoff',
      view: { x: 6.6, z: 1.2, r: 4.6, yaw: 0.15 },
      steps: [
        { kind: 'hop', to: startOf(r) },
        {
          kind: 'wait',
          t: 1.1,
          cues: [
            { at: 0, say: 0, sig: '', hand: true },
            { at: 0.2, glint: 2 },
          ],
        },
        {
          kind: 'wait',
          t: 1.2,
          cues: [
            { at: 0, say: 1, sig: 'R' },
            { at: 0.3, glint: 1 },
            { at: 0.9, hand: false },
          ],
        },
        {
          kind: 'drive',
          route: r,
          v: 0.9,
          cues: [
            { at: 0, say: 2 },
            { at: r.length * 0.62, sig: '' },
          ],
        },
        { kind: 'wait', t: 1.0, cues: [{ at: 0, say: 3 }] },
      ],
    };
  },

  // From the south, turning right: third exit, east.
  roundabout: () => {
    const approach = new Route(new Turtle(-LANE, 10.6, -Math.PI / 2).fwd(10.6 - 4.65).pts);
    const ring = arc(Math.PI + A, 2 * Math.PI + Math.PI / 2 - A);
    const through = new Route(
      smooth(
        [
          ...new Turtle(-LANE, 4.65, -Math.PI / 2).fwd(4.65 - 2.9).pts,
          ...ring,
          ...new Turtle(2.9, -LANE, 0).to(9.2).pts,
        ],
        3,
      ),
    );
    return {
      id: 'roundabout',
      view: { x: 1.2, z: 2.4, r: 6.6, yaw: 0.25 },
      steps: [
        { kind: 'hop', to: startOf(approach) },
        {
          kind: 'drive',
          route: approach,
          v: 1.5,
          cues: [
            { at: 0, say: 0, glint: 2 },
            { at: 0.6, sig: 'R' },
            { at: approach.length - 1.2, say: 1 },
          ],
        },
        { kind: 'wait', t: 1.1, cues: [{ at: 0.15, glint: 1 }] },
        {
          kind: 'drive',
          route: through,
          v: 1.3,
          cues: [
            { at: near(through, ...xz(rbPoint(Math.PI + 0.5))), say: 2 },
            { at: near(through, ...xz(rbPoint(0.12))), sig: 'L', say: 3, glint: 0 },
            { at: near(through, 4.6, -LANE), sig: '', say: 4 },
          ],
        },
      ],
    };
  },

  // Motorway: a quicker lap, still signalling for every exit.
  speed: () => ({
    id: 'speed',
    view: WHOLE,
    steps: [
      { kind: 'hop', to: startOf(LAP_W) },
      {
        kind: 'drive',
        route: LAP_W,
        v: 3.1,
        acc: 1.6,
        dec: 2.2,
        cues: [
          { at: 0, say: 0, glint: 2 },
          ...lapWCues(true),
          { at: LAP_W.length - 3, say: 3, sig: '' },
        ],
      },
    ],
  }),

  // A bit of everything: one full lap with every signal.
  mix: () => ({
    id: 'mix',
    view: WHOLE,
    steps: [
      { kind: 'hop', to: startOf(LAP_W) },
      {
        kind: 'drive',
        route: LAP_W,
        v: 1.9,
        cues: [
          { at: 0, say: 0, glint: 2 },
          ...lapWCues(true),
          { at: LAP_W.length - 2.4, say: 3, sig: '' },
        ],
      },
    ],
  }),

  // Nervous drivers: slow, then pull over into the layby.
  pullover: () => {
    const r = new Route(new Turtle(10.9, LANE, Math.PI).turn(2.4, 41).turn(2.4, -41).to(7.7).pts);
    return {
      id: 'pullover',
      view: { x: 8.6, z: 1.1, r: 4.4, yaw: 0.1 },
      steps: [
        { kind: 'hop', to: startOf(r) },
        {
          kind: 'drive',
          route: r,
          v: 0.75,
          cues: [
            { at: 0, say: 0 },
            { at: 0.3, sig: 'L', glint: 0, say: 1 },
            { at: 1.3, say: 2 },
          ],
        },
        { kind: 'wait', t: 1.8, cues: [{ at: 0, sig: '', hand: true, say: 3 }] },
      ],
    };
  },

  // Parallel park between the cones: stop alongside, reverse in on a small S.
  parallel: () => {
    const along = new Route(new Turtle(10.9, LANE, Math.PI).to(4.85).pts);
    // Built driving out of the space, then run backwards.
    const out = new Route(
      new Turtle(8.0, LAYBY.park, Math.PI).turn(2.4, -41).turn(2.4, 41).to(4.85).pts,
    );
    const back = out.reversed();
    return {
      id: 'parallel',
      view: { x: 7.4, z: 1.2, r: 4.0, yaw: 0.1 },
      steps: [
        { kind: 'hop', to: startOf(along) },
        {
          kind: 'drive',
          route: along,
          v: 1.3,
          cues: [
            { at: 0, say: 0 },
            { at: 0.4, sig: 'L' },
          ],
        },
        {
          kind: 'wait',
          t: 1.3,
          cues: [
            { at: 0, say: 1, rev: true },
            { at: 0.2, glint: 2 },
            { at: 0.8, glint: 0 },
          ],
        },
        {
          kind: 'drive',
          route: back,
          reverse: true,
          v: 0.5,
          acc: 0.6,
          dec: 0.7,
          cues: [
            { at: 0.2, say: 2 },
            { at: back.length * 0.55, glint: 0 },
            { at: back.length - 0.6, say: 3 },
          ],
        },
        { kind: 'wait', t: 1.4, cues: [{ at: 0, rev: false, sig: '', hand: true }] },
      ],
    };
  },

  // Bay parking: into the car park, past the bay, reverse in.
  bay: () => {
    const into = new Route(new Turtle(LANE, 4.2, Math.PI / 2).fwd(0.4).turn(1.4, 90).to(7.6).pts);
    const back = new Route(new Turtle(7.6, 6.0, Math.PI).fwd(0.2).turn(1.5, -90).fwd(0.55).pts);
    return {
      id: 'bay',
      view: { x: 4.6, z: 5.4, r: 4.6, yaw: -0.2 },
      steps: [
        { kind: 'hop', to: startOf(into) },
        {
          kind: 'drive',
          route: into,
          v: 1.1,
          cues: [
            { at: 0, sig: 'L', say: 0 },
            { at: near(into, 2.6, 6.0), sig: '' },
            { at: into.length - 1.4, say: 1 },
          ],
        },
        {
          kind: 'wait',
          t: 1.2,
          cues: [
            { at: 0, rev: true, say: 2 },
            { at: 0.2, glint: 2 },
          ],
        },
        {
          kind: 'drive',
          route: back,
          reverse: true,
          v: 0.5,
          acc: 0.6,
          dec: 0.7,
          cues: [
            { at: 0.3, glint: 1 },
            { at: back.length * 0.6, glint: 0, say: 3 },
          ],
        },
        { kind: 'wait', t: 1.3, cues: [{ at: 0, rev: false, hand: true }] },
      ],
    };
  },

  // Hill start: stopped on the steepest bit of the loop, then up and over.
  hill: () => {
    let best = 0,
      slope = -Infinity;
    for (let d = 0; d < LAP.length; d += 0.1) {
      const a = LAP.at(d),
        b = LAP.at(d + 0.3);
      const s = hillY(b.x, b.z) - hillY(a.x, a.z);
      if (s > slope) {
        slope = s;
        best = d;
      }
    }
    const r = part(LAP, best - 0.4, best + 5.2);
    return {
      id: 'hill',
      view: { x: -4.2, z: -7.6, r: 4.6, yaw: Math.PI - 0.2, elev: 16 },
      steps: [
        { kind: 'hop', to: startOf(r) },
        { kind: 'wait', t: 1.1, cues: [{ at: 0, say: 0, hand: true, sig: '' }] },
        {
          kind: 'wait',
          t: 1.2,
          cues: [
            { at: 0, say: 1, glint: 1 },
            { at: 0.3, sig: 'R' },
          ],
        },
        {
          kind: 'drive',
          route: r,
          v: 1.1,
          acc: 0.55,
          cues: [
            { at: 0, say: 2, hand: false },
            { at: 0.9, sig: '' },
            { at: r.length * 0.55, say: 3 },
          ],
        },
      ],
    };
  },

  // Emergency stop: a steady drive, then hard on the brakes, straight.
  stop: () => {
    const v = 2.5,
      dec = 8.5;
    const brake = (v * v) / (2 * dec);
    const run = new Route(new Turtle(10.9, LANE, Math.PI).to(6.6).pts);
    const end = run.at(run.length);
    const halt = new Route(new Turtle(end.x, LANE, Math.PI).fwd(brake).pts);
    return {
      id: 'stop',
      view: { x: 7.6, z: 0.6, r: 4.2, yaw: 0.05 },
      steps: [
        { kind: 'hop', to: startOf(run) },
        { kind: 'drive', route: run, v, v1: v, acc: 1.4, cues: [{ at: 0, say: 0 }] },
        { kind: 'drive', route: halt, v, v0: v, v1: 0, dec, cues: [{ at: 0, say: 1 }] },
        {
          kind: 'wait',
          t: 1.6,
          cues: [
            { at: 0.5, say: 2, glint: 2 },
            { at: 1.0, glint: 1 },
          ],
        },
      ],
    };
  },

  // Junction: out of the car park road, give way, then left onto the south arm.
  junction: () => {
    const toLine = new Route(new Turtle(6.6, 7.0, Math.PI).to(2.75).pts);
    const creep = new Route(new Turtle(2.75, 7.0, Math.PI).to(2.5).pts);
    const turn = new Route(new Turtle(2.5, 7.0, Math.PI).fwd(0.3).turn(1.6, 90).fwd(2.1).pts);
    return {
      id: 'junction',
      view: { x: 2.4, z: 8.0, r: 4.4, yaw: -0.3 },
      steps: [
        { kind: 'hop', to: startOf(toLine) },
        {
          kind: 'drive',
          route: toLine,
          v: 1.1,
          cues: [
            { at: 0, say: 0, glint: 0 },
            { at: 0.3, sig: 'L' },
          ],
        },
        { kind: 'wait', t: 0.5, cues: [{ at: 0, say: 1 }] },
        { kind: 'drive', route: creep, v: 0.25, acc: 0.5, dec: 0.5 },
        {
          kind: 'wait',
          t: 1.5,
          cues: [
            { at: 0.1, glint: 1 },
            { at: 0.6, glint: 0 },
            { at: 1.1, glint: 1 },
          ],
        },
        {
          kind: 'drive',
          route: turn,
          v: 1.1,
          cues: [
            { at: 0, say: 2 },
            { at: near(turn, LANE, 9.2), sig: '', say: 3 },
          ],
        },
      ],
    };
  },
};

// Where the car waits when the page has nothing for it to do: parked in the layby.
export const restPose: Pose = { x: 8.0, z: LAYBY.park, h: Math.PI };
export { LAP };
