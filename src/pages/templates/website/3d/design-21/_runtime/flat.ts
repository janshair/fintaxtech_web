// The flat fallback: a 2×3 grid of the six faces in each block slot. It is
// what people see without WebGL or with reduced motion, and it still redraws
// live, because it copies the same canvases the 3D block uses.
import { faceOrder, type FaceId } from './paint';
import type { Studio } from './studio';

const names: Record<FaceId, string> = {
  logo: 'Logo',
  video: 'Video',
  palette: 'Colour',
  type: 'Type',
  sign: 'Sign',
  pack: 'Packaging',
};

export function createFlat(studio: Studio, active: () => boolean, onSeen: () => void) {
  const grids = [...document.querySelectorAll<HTMLElement>('[data-flat]')].map((root) => {
    const cells = {} as Record<FaceId, HTMLCanvasElement>;
    root.innerHTML = '';
    for (const face of faceOrder) {
      const fig = document.createElement('figure');
      fig.className = 'flat-face';
      fig.dataset.face = face;
      const c = document.createElement('canvas');
      c.width = c.height = 360;
      const cap = document.createElement('figcaption');
      cap.textContent = names[face];
      fig.append(c, cap);
      root.append(fig);
      cells[face] = c;
    }
    let seen = false;
    new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (seen && active()) copy(faceOrder);
      onSeen();
    }).observe(root);
    function copy(list: FaceId[]) {
      if (!seen || !active()) return;
      for (const face of list) {
        const ctx = cells[face].getContext('2d')!;
        ctx.drawImage(studio.faces[face], 0, 0, 360, 360);
      }
    }
    return { root, copy, seen: () => seen };
  });
  studio.on({
    paint: (list) => grids.forEach((g) => g.copy(list)),
    frame: () => grids.forEach((g) => g.copy(['video'])),
  });
  return {
    refresh: () => grids.forEach((g) => g.copy(faceOrder)),
    // Is any flat video face on screen right now? (Then the clip should run.)
    videoSeen: () => active() && grids.some((g) => g.seen()),
    // The face in focus in one slot's grid (services or shape): highlight it.
    focus(face: FaceId, where: string) {
      grids
        .filter((g) => g.root.dataset.flat === where)
        .forEach((g) =>
          g.root
            .querySelectorAll<HTMLElement>('.flat-face')
            .forEach((el) => el.classList.toggle('is-on', el.dataset.face === face)),
        );
    },
  };
}
