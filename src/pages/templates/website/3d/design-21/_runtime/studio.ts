// The studio engine: holds the visitor's brand, paints the six face canvases
// and runs the clip on the video face. The 3D block, the flat fallback, the
// timelines and the brief all listen to it; none of them paint on their own.
import { defaultBrand, makeMark, type Brand, type Mark, type Ratio } from './brand';
import { faceOrder, faceVideoFrame, paintFace, type FaceId } from './paint';
import { drawFrame, planEdit, stillTime, type Edit } from './reel';
import { loadType } from './fonts';

const ratioValue = (r: Ratio) => (r === '9:16' ? 9 / 16 : r === '1:1' ? 1 : 16 / 9);
const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

type Listener = {
  paint?: (faces: FaceId[]) => void;
  frame?: (time: number) => void;
  brand?: (brand: Brand, changed: FaceId[]) => void;
};

export function createStudio(base: string, { phone }: { phone: boolean }) {
  const size = phone ? 512 : 1024;
  // The video face repaints every frame, so it gets a smaller canvas.
  const vsize = phone ? 384 : 640;
  const faces = {} as Record<FaceId, HTMLCanvasElement>;
  for (const f of faceOrder) {
    const c = document.createElement('canvas');
    c.width = c.height = f === 'video' ? vsize : size;
    faces[f] = c;
  }
  let brand = defaultBrand();
  let mark: Mark = makeMark(brand);
  let edit: Edit = planEdit(brand);
  let ratio = ratioValue(brand.video.ratio);
  const listeners: Listener[] = [];

  // Redraw animation: changed faces build in over ~700 ms.
  let anim: { faces: FaceId[]; start: number } | undefined;
  let animFrame = 0;
  function paint(list: FaceId[], t = 1) {
    for (const f of list)
      if (f !== 'video') paintFace(f, faces[f].getContext('2d')!, size, brand, mark, t);
    if (list.includes('video') && !playing) drawVideo(time);
    listeners.forEach((l) => l.paint?.(list));
  }
  function animate(list: FaceId[], instant: boolean) {
    cancelAnimationFrame(animFrame);
    if (instant) {
      anim = undefined;
      return paint(list, 1);
    }
    anim = { faces: list, start: performance.now() };
    const step = (now: number) => {
      if (!anim) return;
      const t = Math.min(1, (now - anim.start) / 700);
      paint(anim.faces, ease(t));
      if (t < 1) animFrame = requestAnimationFrame(step);
      else anim = undefined;
    };
    animFrame = requestAnimationFrame(step);
  }
  // Any click or key finishes a redraw at once.
  function finish() {
    if (!anim) return;
    const list = anim.faces;
    anim = undefined;
    cancelAnimationFrame(animFrame);
    paint(list, 1);
  }

  // ------------------------------------------------------------- video
  let time = 0,
    playing = false,
    lastNow = 0,
    raf = 0,
    // Who wants the clip running: the page (visible, not paused, not reduced motion).
    wanted = false;
  let morph: { from: number; to: number; start: number } | undefined;
  const fps = phone ? 24 : 30;
  function drawVideo(t: number) {
    const ctx = faces.video.getContext('2d')!;
    const rect = faceVideoFrame(ctx, vsize, brand, ratio);
    drawFrame(ctx, rect, brand, mark, edit, t);
  }
  function loop(now: number) {
    raf = 0;
    if (!playing) return;
    if (!lastNow) lastNow = now;
    const dt = now - lastNow;
    if (dt >= 1000 / fps - 2) {
      lastNow = now;
      time = (time + Math.min(dt, 100) / 1000) % edit.duration;
      if (morph) {
        const k = ease((now - morph.start) / 450);
        ratio = morph.from + (morph.to - morph.from) * k;
        if (k >= 1) morph = undefined;
      }
      drawVideo(time);
      listeners.forEach((l) => l.frame?.(time));
    }
    raf = requestAnimationFrame(loop);
  }
  function updatePlayback() {
    const should = wanted && !document.hidden;
    if (should === playing) return;
    playing = should;
    lastNow = 0;
    if (playing && !raf) raf = requestAnimationFrame(loop);
  }
  document.addEventListener('visibilitychange', updatePlayback);

  // ------------------------------------------------------------- changes
  function set(
    next: Partial<Omit<Brand, 'video'>> & { video?: Partial<Brand['video']> },
    options: { instant?: boolean } = {},
  ) {
    const prev = brand;
    brand = { ...brand, ...next, video: { ...brand.video, ...(next.video ?? {}) } };
    const changed = new Set<FaceId>();
    const all = () => faceOrder.forEach((f) => changed.add(f));
    if (brand.name !== prev.name || brand.type !== prev.type || brand.palette !== prev.palette)
      all();
    if (brand.biz !== prev.biz)
      ['type', 'sign', 'pack', 'video'].forEach((f) => changed.add(f as FaceId));
    if (brand.serious !== prev.serious || brand.calm !== prev.calm || brand.modern !== prev.modern)
      ['logo', 'sign', 'pack', 'video'].forEach((f) => changed.add(f as FaceId));
    if (JSON.stringify(brand.video) !== JSON.stringify(prev.video)) changed.add('video');
    if (!changed.size) return [];
    mark = makeMark(brand);
    if (changed.has('video')) {
      const oldEdit = edit;
      edit = planEdit(brand);
      // Keep the playhead in the same place in the loop when the edit changes.
      time = (time / oldEdit.duration) * edit.duration;
      const target = ratioValue(brand.video.ratio);
      if (target !== ratio) {
        if (options.instant || !playing) ratio = target;
        else morph = { from: ratio, to: target, start: performance.now() };
      }
    }
    const list = faceOrder.filter((f) => changed.has(f));
    listeners.forEach((l) => l.brand?.(brand, list));
    animate(list, !!options.instant);
    if (brand.type !== prev.type) void loadType(base, brand.type).then(() => paint(faceOrder));
    return list;
  }

  return {
    faces,
    size,
    vsize,
    get brand() {
      return brand;
    },
    get mark() {
      return mark;
    },
    get edit() {
      return edit;
    },
    get time() {
      return time;
    },
    get playing() {
      return playing;
    },
    set,
    finish,
    on(listener: Listener) {
      listeners.push(listener);
    },
    paintAll() {
      paint(faceOrder);
    },
    // The first paint, one face per frame, so loading never blocks the page.
    async paintSoon() {
      for (const f of faceOrder) {
        await new Promise((r) => requestAnimationFrame(r));
        paint([f]);
      }
    },
    want(on: boolean) {
      wanted = on;
      updatePlayback();
    },
    // A frame for stills (reduced motion, brief card): the hook, or the logo.
    still() {
      time = stillTime(edit);
      drawVideo(time);
      listeners.forEach((l) => l.frame?.(time));
    },
    seek(t: number) {
      time = t;
      drawVideo(time);
      listeners.forEach((l) => l.frame?.(time));
    },
    frameAt(ctx: CanvasRenderingContext2D, w: number, h: number, t = stillTime(edit)) {
      drawFrame(ctx, { x: 0, y: 0, w, h, r: 0 }, brand, mark, edit, t);
    },
  };
}
export type Studio = ReturnType<typeof createStudio>;
