// Canvas fonts. The page's own fonts load through CSS; the four type styles
// for the block load only when someone picks them (Friendly rounded is the
// default, so it loads first). Canvas needs FontFace objects to draw with them.
import { BODY, typeStyles, type TypeId } from './brand';
import { MONO } from './paint';

const loaded = new Map<string, Promise<void>>();
function load(family: string, url: string) {
  let p = loaded.get(family);
  if (!p) {
    const face = new FontFace(family, `url(${url})`, { display: 'swap' });
    p = face
      .load()
      .then((f) => void document.fonts.add(f))
      .catch(() => undefined);
    loaded.set(family, p);
  }
  return p;
}
export function loadBase(base: string) {
  return Promise.all([
    load(BODY, base + 'fonts/geist-500.woff2'),
    load(MONO, base + 'fonts/geist-mono-500.woff2'),
  ]);
}
export function loadType(base: string, id: TypeId) {
  const s = typeStyles[id];
  return load(s.family, base + 'fonts/' + s.file);
}
