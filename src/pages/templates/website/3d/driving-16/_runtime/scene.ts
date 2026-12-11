// Steady On: the 3D stage. Two little worlds share one renderer:
//  - the road island, where the learner car runs its demos;
//  - the cabin, the same car on its own with the shell lifted off, so the
//    mirrors, wheel, pedals, gear stick, indicators and seat can come apart.
// Reflections come from three.js's own RoomEnvironment (a procedural room),
// so no HDRI or model is downloaded. The page passes the screen box to draw
// into; the canvas covers the viewport and only that box is drawn.
import {
  CanvasTexture,
  CircleGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { DemoId, Gearbox } from '../../../../../../content/driving-demo';
import { buildCar, buildWorld, hillY, Y_ROAD, type Car, type Keep } from './world';
import {
  demos,
  restPose,
  type Cue,
  type Demo,
  type Pose,
  type Sig,
  type Step,
  type View,
} from './demos';

export type Rect = { x: number; y: number; w: number; h: number };
export type Frame = 'island' | 'cabin';
type Play = {
  onSay?: (id: string, index: number) => void;
  onStart?: (id: string) => void;
  onDone?: () => void;
};

const damp = (a: number, b: number, k: number, dt: number) => a + (b - a) * (1 - Math.exp(-k * dt));
const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// Trapezoid speed profile: accelerate from v0, cruise at v, slow to v1.
function profile(L: number, v: number, v0: number, v1: number, acc: number, dec: number) {
  let vm = v;
  const need = (m: number) => (m * m - v0 * v0) / (2 * acc) + (m * m - v1 * v1) / (2 * dec);
  if (need(v) > L)
    vm = Math.sqrt(
      (L + (v0 * v0) / (2 * acc) + (v1 * v1) / (2 * dec)) / (1 / (2 * acc) + 1 / (2 * dec)),
    );
  vm = Math.max(vm, v0, v1, 0.05);
  const d1 = Math.max(0, (vm * vm - v0 * v0) / (2 * acc)),
    d3 = Math.max(0, (vm * vm - v1 * v1) / (2 * dec));
  const d2 = Math.max(0, L - d1 - d3);
  const t1 = (vm - v0) / acc,
    t2 = d2 / vm,
    t3 = (vm - v1) / dec;
  return {
    T: t1 + t2 + t3,
    at(t: number) {
      if (t < t1) return { s: v0 * t + 0.5 * acc * t * t, v: v0 + acc * t, a: acc };
      if (t < t1 + t2) return { s: d1 + vm * (t - t1), v: vm, a: 0 };
      const u = Math.min(t - t1 - t2, t3);
      return {
        s: Math.min(L, d1 + d2 + vm * u - 0.5 * dec * u * u),
        v: vm - dec * u,
        a: t - t1 - t2 > t3 ? 0 : -dec,
      };
    },
  };
}

function shadowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 6, 64, 64, 64);
  r.addColorStop(0, 'rgba(36,40,44,0.3)');
  r.addColorStop(0.75, 'rgba(36,40,44,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export async function createDrivingScene(
  canvas: HTMLCanvasElement,
  opts: { mobile: boolean; accent: string; name: string; font: string; preserve?: boolean },
) {
  const { mobile } = opts;
  const renderer = new WebGLRenderer({
    canvas,
    antialias: !mobile || devicePixelRatio < 2,
    alpha: true,
    powerPreference: mobile ? 'low-power' : 'default',
    preserveDrawingBuffer: Boolean(opts.preserve),
  });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = NeutralToneMapping;
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  renderer.shadowMap.enabled = !mobile;
  renderer.shadowMap.type = PCFShadowMap;

  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const envTarget = pmrem.fromScene(room, 0.04);
  room.dispose();
  pmrem.dispose();

  // ---- the island ----
  const islandScene = new Scene();
  islandScene.environment = envTarget.texture;
  islandScene.environmentIntensity = 0.55;
  const sun = new DirectionalLight('#fff3df', 2.4);
  sun.position.set(-9, 18, 8);
  sun.castShadow = !mobile;
  sun.shadow.mapSize.set(1536, 1536);
  Object.assign(sun.shadow.camera, {
    left: -14,
    right: 14,
    top: 14,
    bottom: -14,
    near: 1,
    far: 50,
  });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  islandScene.add(sun, sun.target, new HemisphereLight('#fff8ee', '#b9c7b0', 0.7));
  const world = buildWorld({ ...opts, interior: false });
  islandScene.add(world.root);
  const floorTex = shadowTexture();
  const floor = new Mesh(
    new CircleGeometry(15, 48),
    new MeshBasicMaterial({
      map: floorTex,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -4.2;
  islandScene.add(floor);
  const car = world.car;

  // ---- the cabin ----
  const cabinScene = new Scene();
  cabinScene.environment = envTarget.texture;
  cabinScene.environmentIntensity = 0.75;
  const key = new DirectionalLight('#fff6e8', 2.2);
  key.position.set(4, 7, 5);
  cabinScene.add(key, new HemisphereLight('#ffffff', '#c4ccbd', 0.8));
  const cabinMats: ReturnType<Keep>[] = [];
  const cabinCar = buildCar({ ...opts, interior: true }, (m) => (cabinMats.push(m), m));
  const cabinRig = new Group();
  cabinRig.add(cabinCar.group);
  cabinScene.add(cabinRig);
  cabinCar.group.scale.setScalar(1);
  const cabinFloor = new Mesh(
    new CircleGeometry(2.2, 40),
    new MeshBasicMaterial({
      map: floorTex,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  cabinFloor.rotation.x = -Math.PI / 2;
  cabinFloor.position.y = -0.35;
  cabinScene.add(cabinFloor);
  // Centre the car on its own middle.
  cabinCar.group.position.set(0, -0.25, 0);

  const camera = new PerspectiveCamera(26, 1, 0.5, 400);
  const cabinCamera = new PerspectiveCamera(28, 1, 0.1, 100);

  // ---- state ----
  let frame: Frame = 'island';
  let shown: Frame = 'island';
  let swap = 0; // 0..1..0 while switching worlds
  let clock = 0;
  const view: View & { zoom: number } = { x: 0, z: 0, r: 12.6, yaw: -0.5, zoom: 1 };
  const cam = { x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, d: 40, ready: false };
  let yaw = view.yaw;
  let spin = 0; // drag and idle turning, on top of the view's yaw
  let idleTurn = false;
  let float = true;
  const cabin = {
    explode: 0,
    lift: 0,
    focus: '',
    liveExplode: 0,
    liveLift: 0,
    flip: 0,
    flipTo: '' as Gearbox | '',
  };
  let gearbox: Gearbox = 'manual';

  // Car state on the island
  const pose = { x: restPose.x, z: restPose.z, h: restPose.h, y: Y_ROAD };
  let speed = 0,
    accel = 0,
    pitch = 0,
    pitchV = 0,
    steerNow = 0;
  let sig: Sig = '';
  let reverseOn = false,
    handbrake = true,
    braking = false;
  const glint = [0, 0];
  let hop: { from: Pose; to: Pose; t: number } | undefined;

  // Demo player
  let queue: Demo[] = [];
  let demo: Demo | undefined;
  let stepIndex = 0,
    stepTime = 0,
    stepS = 0,
    cueIndex = 0;
  let loopLap = false;
  let prof: ReturnType<typeof profile> | undefined;
  let play: Play = {};

  function placeCar(c: Car, p: Pose, y: number, slopeYaw = p.h) {
    // Pitch on the hill: compare the ground under the front and back axles.
    const fx = Math.cos(slopeYaw) * 0.62,
      fz = Math.sin(slopeYaw) * 0.62;
    const slope = (hillY(p.x + fx, p.z + fz) - hillY(p.x - fx, p.z - fz)) / 1.24;
    c.group.position.set(p.x, y, p.z);
    c.group.rotation.set(0, -p.h, Math.atan(slope));
  }

  function applyCue(c: Cue) {
    if (c.sig !== undefined) sig = c.sig;
    if (c.glint !== undefined) {
      if (c.glint !== 1) glint[0] = 1;
      if (c.glint !== 0) glint[1] = 1;
    }
    if (c.rev !== undefined) reverseOn = c.rev;
    if (c.hand !== undefined) handbrake = c.hand;
    if (c.say !== undefined && demo) play.onSay?.(demo.id, c.say);
  }

  function startStep() {
    stepTime = 0;
    stepS = 0;
    cueIndex = 0;
    const s = demo?.steps[stepIndex];
    if (!s) return;
    if (s.kind === 'hop') {
      hop = { from: { x: pose.x, z: pose.z, h: pose.h }, to: s.to, t: 0 };
      sig = '';
      reverseOn = false;
    } else if (s.kind === 'drive') {
      prof = profile(s.route.length, s.v, s.v0 ?? 0, s.v1 ?? 0, s.acc ?? 1.4, s.dec ?? 1.6);
      handbrake = false;
      reverseOn = Boolean(s.reverse);
    }
  }
  function nextDemo() {
    demo = queue.shift();
    stepIndex = 0;
    if (!demo) {
      speed = 0;
      accel = 0;
      play.onDone?.();
      return;
    }
    setView(demo.view);
    play.onStart?.(demo.id);
    startStep();
  }

  function setView(v: View) {
    view.x = v.x;
    view.z = v.z;
    view.r = v.r;
    view.yaw = v.yaw;
    view.elev = v.elev;
  }

  function runPlayer(dt: number) {
    if (!demo) return false;
    const s: Step | undefined = demo.steps[stepIndex];
    if (!s) {
      if (loopLap && demo.id === 'lap') {
        stepIndex = 0;
        startStep();
        return true;
      }
      nextDemo();
      return true;
    }
    stepTime += dt;
    if (s.kind === 'hop') {
      const h = hop!;
      h.t = Math.min(1, h.t + dt / 0.75);
      const t = inOut(h.t);
      pose.x = h.from.x + (h.to.x - h.from.x) * t;
      pose.z = h.from.z + (h.to.z - h.from.z) * t;
      pose.h = h.from.h + wrap(h.to.h - h.from.h) * t;
      pose.y = Y_ROAD + hillY(pose.x, pose.z) + Math.sin(Math.PI * h.t) * 1.4;
      speed = 0;
      accel = 0;
      steerNow = damp(steerNow, 0, 8, dt);
      if (h.t >= 1) {
        pitchV -= 1.2; // a little bounce as it lands
        hop = undefined;
        stepIndex++;
        startStep();
      }
      return true;
    }
    if (s.kind === 'wait') {
      const cues = s.cues ?? [];
      while (cueIndex < cues.length && cues[cueIndex].at <= stepTime) applyCue(cues[cueIndex++]);
      speed = 0;
      accel = 0;
      if (stepTime >= s.t) {
        stepIndex++;
        startStep();
      }
      return true;
    }
    // drive
    const p = prof!;
    const now = p.at(Math.min(stepTime, p.T));
    const ds = now.s - stepS;
    stepS = now.s;
    speed = now.v;
    accel = now.a;
    const cues = s.cues ?? [];
    while (cueIndex < cues.length && cues[cueIndex].at <= stepS + 1e-6) applyCue(cues[cueIndex++]);
    const r = s.route;
    const here = r.at(stepS);
    // Heading from a short look ahead and behind, so bends read smoothly.
    const a = r.at(Math.max(0, stepS - 0.18)),
      b = r.at(Math.min(r.length, stepS + 0.18));
    const motion =
      Math.hypot(b.x - a.x, b.z - a.z) > 1e-4 ? Math.atan2(b.z - a.z, b.x - a.x) : here.h;
    const facing = motion + (s.reverse ? Math.PI : 0);
    const before = pose.h;
    pose.x = here.x;
    pose.z = here.z;
    pose.h = before + wrap(facing - before);
    pose.y = Y_ROAD + hillY(pose.x, pose.z);
    const signed = s.reverse ? -ds : ds;
    for (const w of car.wheels) w.rotation.z -= signed / 0.22;
    if (Math.abs(ds) > 1e-5) {
      const k = wrap(pose.h - before) / signed;
      steerNow = damp(steerNow, MathUtils.clamp(-k * 1.26, -0.55, 0.55), 10, dt);
    }
    if (stepTime >= p.T) {
      stepIndex++;
      startStep();
    }
    return true;
  }

  function updateCar(dt: number) {
    // Body pitch: a damped spring towards the acceleration (nose dips on braking).
    const target = MathUtils.clamp(accel * (reverseOn ? -0.011 : 0.011), -0.09, 0.05);
    pitchV += (target - pitch) * 160 * dt - pitchV * 11 * dt;
    pitch += pitchV * dt;
    car.body.rotation.z = pitch;
    // A faint engine idle shimmy while stopped.
    car.body.position.y = speed < 0.01 && !hop ? Math.sin(clock * 40) * 0.0035 : 0;
    placeCar(car, pose, pose.y);
    for (const s of car.steer) s.rotation.y = steerNow;
    // Indicators: about 90 flashes a minute.
    const on = Math.sin(clock * Math.PI * 3) > 0;
    car.indL.emissiveIntensity = (sig === 'L' || sig === 'H') && on ? 2.6 : 0.03;
    car.indR.emissiveIntensity = (sig === 'R' || sig === 'H') && on ? 2.6 : 0.03;
    braking = accel < -0.15 || (speed < 0.01 && Boolean(demo) && !handbrake && !hop);
    car.tail.emissiveIntensity = braking ? 2.4 : 0.35;
    car.reverse.emissiveIntensity = reverseOn ? 2.2 : 0;
    for (let i = 0; i < 2; i++) {
      glint[i] = Math.max(0, glint[i] - dt / 0.7);
      car.mirrorGlass[i].emissiveIntensity = Math.sin(Math.PI * glint[i]) * 1.6;
    }
    for (const m of world.beacons)
      m.emissiveIntensity = 0.35 + (Math.sin(clock * 3.2) > 0 ? 0.7 : 0);
  }

  // ---- camera ----
  const tmp = new Vector3();
  function islandCamera(aspect: number, dt: number, instant: boolean) {
    const vfov = MathUtils.degToRad(camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
    const elev = MathUtils.degToRad(view.elev ?? (view.r > 10 ? 33 : 38));
    const r = view.r;
    const fitW = r / Math.tan(hfov / 2);
    const fitH = (r * Math.sin(elev) + (view.r > 10 ? 2.4 : 1.2)) / Math.tan(vfov / 2);
    const d = (Math.max(fitW, fitH) + r * Math.cos(elev) * 0.35) * view.zoom;
    tmp.set(view.x, view.r > 10 ? -0.6 : 0.2, view.z);
    world.root.localToWorld(tmp);
    const goal = {
      tx: tmp.x,
      ty: tmp.y,
      tz: tmp.z,
      x: tmp.x,
      y: tmp.y + Math.sin(elev) * d,
      z: tmp.z + Math.cos(elev) * d + (view.elev === 90 ? 0.001 : 0),
    };
    const k = instant || !cam.ready ? 1000 : 3.2;
    cam.ready = true;
    cam.tx = damp(cam.tx, goal.tx, k, dt);
    cam.ty = damp(cam.ty, goal.ty, k, dt);
    cam.tz = damp(cam.tz, goal.tz, k, dt);
    cam.x = damp(cam.x, goal.x, k, dt);
    cam.y = damp(cam.y, goal.y, k, dt);
    cam.z = damp(cam.z, goal.z, k, dt);
    camera.aspect = aspect;
    camera.position.set(cam.x, cam.y, cam.z);
    camera.lookAt(cam.tx, cam.ty, cam.tz);
    camera.updateProjectionMatrix();
    return Math.abs(goal.z - cam.z) + Math.abs(goal.y - cam.y) + Math.abs(goal.x - cam.x) > 0.01;
  }
  function cabinCameraUpdate(aspect: number) {
    const e = cabin.liveExplode,
      l = cabin.liveLift;
    const controls = cabin.focus === 'controls';
    const vfov = MathUtils.degToRad(cabinCamera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
    // Half-sizes of what must fit: the car, the lifted shell and the parts.
    const w = controls ? 0.78 : 1.3 + e * 0.55,
      h = controls ? 0.5 : 0.66 + l * 1.0 + e * 0.2;
    const d = Math.max(w / Math.tan(hfov / 2), h / Math.tan(vfov / 2)) * (controls ? 1.12 : 1.16);
    const look = controls
      ? new Vector3(0.28, 0.22, 0.1)
      : new Vector3(0, -0.05 + l * 0.72 + e * 0.08, 0);
    const az = controls ? -0.3 : 0.78;
    const el = controls ? 0.92 : 0.36;
    cabinCamera.aspect = aspect;
    cabinCamera.position.set(
      look.x + Math.sin(az) * Math.cos(el) * d,
      look.y + Math.sin(el) * d,
      look.z + Math.cos(az) * Math.cos(el) * d,
    );
    cabinCamera.lookAt(look);
    cabinCamera.updateProjectionMatrix();
  }

  function updateCabin(dt: number) {
    let moving = false;
    const step = (a: number, b: number, k = 6) => {
      const v = damp(a, b, k, dt);
      if (Math.abs(v - b) > 0.001) moving = true;
      return v;
    };
    cabin.liveExplode = step(cabin.liveExplode, cabin.explode);
    cabin.liveLift = step(cabin.liveLift, cabin.lift);
    const e = ease(cabin.liveExplode);
    const inside = cabinCar.interior!;
    cabinCar.shell.position.y = cabin.liveLift * 1.55;
    // Hidden while the shell is down: the wheel would poke through the glass.
    inside.group.visible = cabin.liveLift > 0.04;
    cabinCar.shell.rotation.z = cabin.liveLift * 0.05;
    for (const p of inside.parts) {
      p.obj.position.set(
        p.home[0] + (p.out[0] - p.home[0]) * e,
        p.home[1] + (p.out[1] - p.home[1]) * e + cabin.liveLift * 0.02,
        p.home[2] + (p.out[2] - p.home[2]) * e,
      );
      const lit = cabin.focus === p.id;
      p.obj.scale.setScalar(step(p.obj.scale.x, lit ? 1.18 : 1, 10));
    }
    // Manual/automatic: the car turns a full circle and swaps at the halfway point.
    if (cabin.flipTo) {
      moving = true;
      cabin.flip = Math.min(1, cabin.flip + dt / 0.8);
      cabinRig.rotation.y = inOut(cabin.flip) * Math.PI * 2;
      if (cabin.flip >= 0.5 && gearbox !== cabin.flipTo) {
        gearbox = cabin.flipTo;
        inside.setGearbox(gearbox);
      }
      if (cabin.flip >= 1) {
        cabin.flipTo = '';
        cabin.flip = 0;
        cabinRig.rotation.y = 0;
      }
    }
    cabinCar.indL.emissiveIntensity = 0.03;
    cabinCar.indR.emissiveIntensity = 0.03;
    return moving;
  }

  // ---- frame loop ----
  const size = { w: 1, h: 1, dpr: 1 };
  function update(dt: number) {
    clock += dt;
    let moving = false;
    // Switching worlds: shrink away, swap, grow back.
    if (frame !== shown || swap > 0) {
      moving = true;
      if (frame !== shown) {
        swap = Math.min(1, swap + dt / 0.22);
        if (swap >= 1) {
          shown = frame;
          cam.ready = false;
        }
      } else swap = Math.max(0, swap - dt / 0.3);
    }
    if (runPlayer(dt)) moving = true;
    if (Math.abs(glint[0]) + Math.abs(glint[1]) > 0 || sig) moving = true;
    updateCar(dt);
    if (idleTurn) spin += dt * 0.12;
    const yawGoal = view.yaw + spin;
    const y2 = damp(yaw, yawGoal, 2.6, dt);
    if (Math.abs(y2 - yawGoal) > 0.0005) moving = true;
    yaw = y2;
    world.root.rotation.y = yaw;
    world.root.position.y = float ? Math.sin(clock * 0.9) * 0.22 : 0;
    floor.scale.setScalar(1 - world.root.position.y * 0.05);
    if (updateCabin(dt)) moving = true;
    return moving;
  }

  function draw(rect: Rect, dt = 1 / 60, instant = false) {
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.w, size.h);
    renderer.clear();
    if (rect.w < 2 || rect.h < 2) return false;
    const s = 1 - inOut(swap) * 0.5;
    const w = rect.w * s,
      h = rect.h * s;
    const x = rect.x + (rect.w - w) / 2,
      y = size.h - (rect.y + (rect.h - h) / 2) - h;
    renderer.setViewport(x, y, w, h);
    renderer.setScissor(
      Math.max(0, x),
      Math.max(0, y),
      Math.min(size.w, x + w) - Math.max(0, x),
      Math.min(size.h, y + h) - Math.max(0, y),
    );
    renderer.setScissorTest(true);
    let moving = false;
    if (shown === 'island') {
      moving = islandCamera(w / h, dt, instant);
      renderer.render(islandScene, camera);
    } else {
      cabinCameraUpdate(w / h);
      renderer.render(cabinScene, cabinCamera);
    }
    renderer.setScissorTest(false);
    return moving;
  }

  // ---- page API ----
  const api = {
    get frame() {
      return frame;
    },
    get demo() {
      return demo?.id ?? '';
    },
    get busy() {
      return Boolean(demo) || Boolean(hop);
    },
    setFrame(f: Frame, instant = false) {
      frame = f;
      if (instant) {
        shown = f;
        swap = 0;
      }
    },
    // The hero: the whole island, turning slowly, the car looping a lap.
    hero(zoom = 1) {
      view.zoom = 1 - zoom * 0.3;
    },
    setIdleTurn(on: boolean) {
      idleTurn = on;
    },
    setFloat(on: boolean) {
      float = on;
    },
    spinBy(dx: number) {
      spin += dx;
    },
    settleSpin() {
      // Out of the hero, unwind to the nearest whole turn so demos face us.
      spin = Math.round(spin / (Math.PI * 2)) * Math.PI * 2;
    },
    play(ids: (DemoId | 'lap')[], options: Play & { loop?: boolean } = {}) {
      play = options;
      loopLap = Boolean(options.loop);
      queue = ids.map((id) => demos[id]());
      demo = undefined;
      hop = undefined;
      nextDemo();
    },
    // Add demos after the ones already playing.
    enqueue(ids: (DemoId | 'lap')[]) {
      queue.push(...ids.map((id) => demos[id]()));
      if (!demo) nextDemo();
    },
    // Stop wherever the car is and idle there.
    halt() {
      queue = [];
      demo = undefined;
      hop = undefined;
      speed = 0;
      accel = 0;
      sig = '';
      reverseOn = false;
      handbrake = true;
    },
    showWhole() {
      setView({ x: 0, z: 0, r: 12.6, yaw: -0.5 });
    },
    lookAt(v: View) {
      setView(v);
    },
    placeAt(p: Pose) {
      Object.assign(pose, p, { y: Y_ROAD + hillY(p.x, p.z) });
    },
    setSignal(s: Sig) {
      sig = s;
    },
    setCabin(explode: number, lift: number, focus = '') {
      cabin.explode = explode;
      cabin.lift = lift;
      cabin.focus = focus;
    },
    setGearbox(kind: Gearbox, animate = true) {
      if (!animate) {
        gearbox = kind;
        cabin.flipTo = '';
        cabinRig.rotation.y = 0;
        cabinCar.interior!.setGearbox(kind);
        return;
      }
      if (kind === gearbox && !cabin.flipTo) return;
      cabin.flipTo = kind;
      cabin.flip = 0;
    },
    // Screen positions of the cabin parts (for the labels), in page pixels.
    partPoints(rect: Rect) {
      if (shown !== 'cabin') return [];
      return cabinCar.interior!.parts.map((p) => {
        p.obj.getWorldPosition(tmp);
        tmp.project(cabinCamera);
        return {
          id: p.id,
          x: rect.x + ((tmp.x + 1) / 2) * rect.w,
          y: rect.y + ((1 - tmp.y) / 2) * rect.h,
        };
      });
    },
    setName(name: string) {
      car.setName(name);
      cabinCar.setName(name);
    },
    setAccent(colour: string) {
      car.setAccent(colour);
      cabinCar.setAccent(colour);
    },
    update,
    draw,
    resize(w: number, h: number, dpr: number) {
      size.w = w;
      size.h = h;
      size.dpr = dpr;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
    },
    async prepare() {
      const r = { x: 0, y: 0, w: 4, h: 4 };
      if ('compileAsync' in renderer) {
        await renderer.compileAsync(islandScene, camera);
        await renderer.compileAsync(cabinScene, cabinCamera);
      }
      draw(r, 0, true);
    },
    // A still for the poster script: draw now at a fixed size.
    snapshot(width: number, height: number) {
      api.resize(width, height, 1);
      update(0);
      draw({ x: 0, y: 0, w: width, h: height }, 0, true);
      return canvas.toDataURL('image/png');
    },
    // Run the demo clock forward without drawing (posters and tests).
    advance(seconds: number) {
      for (let t = 0; t < seconds; t += 1 / 60) update(1 / 60);
    },
    dispose() {
      for (const s of [islandScene, cabinScene])
        s.traverse((o) => {
          const m = o as Mesh;
          if (m.isMesh) {
            m.geometry.dispose();
            for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
              const tex = (mat as MeshBasicMaterial).map;
              tex?.dispose();
              mat.dispose();
            }
          }
        });
      envTarget.dispose();
      renderer.dispose();
    },
  };
  api.setFrame('island', true);
  return api;
}

export type DrivingScene = Awaited<ReturnType<typeof createDrivingScene>>;
