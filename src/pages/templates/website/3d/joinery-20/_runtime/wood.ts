// Wood for Scribe & Shaving. Long-grain faces use real veneer photographs;
// cut ends get growth rings drawn in the shader, so every board shows proper
// end grain however it is resized. Paint sits over the grain, which still
// shows through as a faint texture.
//
// Textures (CC0, Poly Haven, by Jenelle van Heerden): Oak Veneer 01, Walnut
// Veneer, Ash Veneer, Cherry Veneer. Lighting reflections: Brown Photostudio 02
// HDRI (CC0, Poly Haven, by Sergej Majboroda), tone mapped and shrunk to
// 512×256. All re-encoded as WebP; see _checks/README.md.
import {
  Color,
  MeshPhysicalMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Texture,
  TextureLoader,
  type WebGLProgramParametersWithUniforms,
} from 'three';

export type Species = 'oak' | 'walnut' | 'ash' | 'cherry';
export type Finish = 'oiled' | 'waxed' | 'lacquered' | 'painted';

// size: centimetres covered by one texture tile. tint lifts each photo
// towards how the timber looks once finished. rings: growth rings per cm on
// end grain. rays: oak's medullary rays.
export const SPECIES: Record<
  Species,
  { size: number; tint: string; rings: number; rays: number; end: string }
> = {
  oak: { size: 183, tint: '#fff8f0', rings: 3.2, rays: 1, end: '#a8814f' },
  walnut: { size: 180, tint: '#d9c4b2', rings: 2.4, rays: 0, end: '#4f3626' },
  ash: { size: 100, tint: '#fff8ec', rings: 2.2, rays: 0, end: '#bba17c' },
  cherry: { size: 100, tint: '#f3c9a7', rings: 3.0, rays: 0, end: '#9c5f3d' },
};

// Roughness and clear coat for each finish.
const FINISH: Record<Finish, { rough: number; coat: number; sheen: number }> = {
  oiled: { rough: 0.46, coat: 0, sheen: 0.1 },
  waxed: { rough: 0.38, coat: 0, sheen: 0.16 },
  lacquered: { rough: 0.5, coat: 0.55, sheen: 0 },
  painted: { rough: 0.5, coat: 0, sheen: 0.08 },
};

const loader = new TextureLoader();
const cache = new Map<string, Promise<Texture>>();

export function woodTexture(base: string, species: Species, small: boolean) {
  const key = species + small;
  if (!cache.has(key))
    cache.set(
      key,
      loader.loadAsync(`${base}wood/${species}-${small ? 512 : 1024}.webp`).then((t) => {
        t.colorSpace = SRGBColorSpace;
        t.wrapS = t.wrapT = RepeatWrapping;
        t.anisotropy = 4;
        const s = 1 / SPECIES[species].size;
        t.repeat.set(s, s);
        return t;
      }),
    );
  return cache.get(key)!;
}

// The average colour of a texture, linear, for end grain and cross-fades.
export function averageColour(texture: Texture) {
  const img = texture.image as CanvasImageSource;
  const c = document.createElement('canvas');
  c.width = c.height = 8;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, 8, 8);
  const d = g.getImageData(0, 0, 8, 8).data;
  let r = 0,
    gg = 0,
    b = 0;
  for (let i = 0; i < d.length; i += 4) {
    r += d[i];
    gg += d[i + 1];
    b += d[i + 2];
  }
  const n = d.length / 4;
  return new Color().setRGB(r / n / 255, gg / n / 255, b / n / 255, SRGBColorSpace);
}

type U<T> = { value: T };
// Uniforms every wood surface shares: the current timber (A), the timber it
// is fading to (B), paint and finish.
export type WoodUniforms = {
  mapB: U<Texture | null>;
  fade: U<number>;
  tintA: U<Color>;
  tintB: U<Color>;
  endA: U<Color>;
  endB: U<Color>;
  ringsA: U<number>;
  ringsB: U<number>;
  raysA: U<number>;
  raysB: U<number>;
  repeatB: U<number>;
  repeatA: U<number>;
  paint: U<Color>;
  paintMix: U<number>;
  rough: U<number>;
  accent: U<Color>;
  joints: U<number>;
};

const VERT_HEAD = /* glsl */ `
attribute vec4 aWood;
varying vec4 vWood;
varying vec2 vRaw;
`;
const FRAG_HEAD = /* glsl */ `
uniform sampler2D mapB;
uniform float fade, ringsA, ringsB, raysA, raysB, repeatA, repeatB, paintMix, paintable, rough, joints, glow;
uniform vec3 tintA, tintB, endA, endB, paint, accent;
varying vec4 vWood;
varying vec2 vRaw;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1.)), u.x), u.y);
}
// Growth rings on a cut end. p is in cm across the end; the pith sits well
// outside the board, as in a plain-sawn board.
vec3 endGrain(vec2 p, float seed, vec3 base, float rings, float rays){
  vec2 c = vec2((seed - .5) * 30., -14. - seed * 26.);
  vec2 d = p - c;
  float r = length(d);
  float wob = vnoise(p * .35 + seed * 9.) * 1.2 + vnoise(p * 1.7) * .25;
  float ring = fract((r + wob) * rings);
  float late = smoothstep(.62, .9, ring) * (1. - smoothstep(.93, 1., ring));
  float pores = step(.86, hash(floor(p * 22.))) * .08;
  vec3 col = base * (1.02 - late * .3 - pores);
  // Oak's medullary rays: thin pale streaks running out from the pith.
  float ang = atan(d.y, d.x) * 90.;
  float ray = smoothstep(.93, 1., vnoise(vec2(ang, r * .15))) * rays;
  return mix(col, base * 1.22, ray * .5);
}
`;

export function createWoodUniforms(accent: string): WoodUniforms {
  return {
    mapB: { value: null },
    fade: { value: 0 },
    tintA: { value: new Color(SPECIES.oak.tint) },
    tintB: { value: new Color(SPECIES.oak.tint) },
    endA: { value: new Color(SPECIES.oak.end) },
    endB: { value: new Color(SPECIES.oak.end) },
    ringsA: { value: SPECIES.oak.rings },
    ringsB: { value: SPECIES.oak.rings },
    raysA: { value: 1 },
    raysB: { value: 1 },
    repeatA: { value: 1 / SPECIES.oak.size },
    repeatB: { value: 1 / SPECIES.oak.size },
    paint: { value: new Color('#3f5446') },
    paintMix: { value: 0 },
    rough: { value: FINISH.oiled.rough },
    accent: { value: new Color(accent) },
    joints: { value: 0 },
  };
}

// One wood material. paintable: whether paint covers it (the alcove unit's
// oak shelves stay oak when the cupboard is painted). glow: highlight for the
// part being talked about in the exploded view.
export function woodMaterial(
  shared: WoodUniforms,
  map: Texture,
  opts: { paintable?: boolean } = {},
) {
  const own = { paintable: { value: opts.paintable === false ? 0 : 1 }, glow: { value: 0 } };
  const m = new MeshPhysicalMaterial({
    map,
    bumpMap: map,
    bumpScale: 0.55,
    roughness: FINISH.oiled.rough,
    metalness: 0,
    envMapIntensity: 1,
    clearcoat: 0,
    clearcoatRoughness: 0.28,
    sheen: FINISH.oiled.sheen,
    sheenRoughness: 0.6,
    sheenColor: new Color('#fff3df'),
  });
  m.userData.own = own;
  m.customProgramCacheKey = () => 'wood-1';
  m.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, shared, own);
    shader.vertexShader = VERT_HEAD + shader.vertexShader.replace(
      '#include <uv_vertex>',
      '#include <uv_vertex>\n vWood = aWood; vRaw = uv;',
    );
    shader.fragmentShader = FRAG_HEAD + shader.fragmentShader
      .replace(
        '#include <map_fragment>',
        /* glsl */ `
        // Glued-up panels: each board gets its own figure and tone, with a
        // hairline where two boards meet.
        float seed = vWood.y;
        vec2 shift = vec2(0.);
        float glueLine = 0.;
        if (vWood.w > 0.) {
          float k = floor(vRaw.y / vWood.w);
          seed = fract(seed + hash(vec2(k, 3.7)) * .61);
          shift = vec2(hash(vec2(k, 1.3)) * 97., hash(vec2(k, 5.1)) * 41.);
          float f = fract(vRaw.y / vWood.w) * vWood.w;
          glueLine = (1. - smoothstep(.0, .06, f)) * step(vWood.x, .5);
        }
        vec2 uvA = (vRaw + shift) * repeatA;
        vec2 uvB = (vRaw + shift) * repeatB;
        vec3 texA = texture2D(map, uvA).rgb;
        vec3 texB = texture2D(mapB, uvB).rgb;
        float lum = dot(texA, vec3(.3, .59, .11));
        float vary = .9 + seed * .18;
        vec3 wood = mix(texA * tintA, texB * tintB, fade) * vary;
        // Photographed veneer runs a little hot; settle it towards timber.
        wood = mix(vec3(dot(wood, vec3(.3, .59, .11))), wood, .84);
        float isEnd = step(.5, vWood.x) * (1. - step(1.5, vWood.x));
        if (isEnd > .5) {
          vec3 eA = endGrain(vRaw, seed, endA, ringsA, raysA);
          vec3 eB = endGrain(vRaw, seed, endB, ringsB, raysB);
          wood = mix(eA, eB, fade) * vary;
        }
        // Paint keeps a little of the grain beneath it.
        wood *= 1. - glueLine * .35;
        float pm = paintMix * paintable;
        vec3 painted = paint * (.94 + (lum - .45) * .22 + isEnd * -.03);
        wood = mix(wood, painted, pm);
        // A housing, mortise or groove: a shadowy recess.
        if (vWood.x > 1.5) wood = mix(endA, endB, fade) * .32 * (1. - pm) + paint * .3 * pm;
        // Joint highlight.
        float jh = joints * vWood.z;
        wood = mix(wood, accent, jh * .38) + accent * glow * .16;
        diffuseColor.rgb *= wood;
      `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `
        float roughnessFactor = rough + (lum - .45) * .12 * (1. - paintMix * paintable)
          + step(.5, vWood.x) * .14 * (1. - paintMix * paintable);
        roughnessFactor = clamp(roughnessFactor, .08, 1.);
      `,
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance += accent * (glow * .07 + joints * vWood.z * .06);',
      );
  };
  return m;
}

export function applyFinish(
  materials: MeshPhysicalMaterial[],
  shared: WoodUniforms,
  finish: Finish,
) {
  const f = FINISH[finish];
  shared.rough.value = f.rough;
  for (const m of materials) {
    if (m.clearcoat !== f.coat) m.clearcoat = f.coat;
    m.sheen = f.sheen;
  }
}
