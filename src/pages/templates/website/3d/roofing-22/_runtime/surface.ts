// One physically based material for every solid on the roof. It reads the packed
// texture pairs (colour, then normal xy + roughness), gives each tile its own
// photographed face from a sheet, and adds rain: wet darkening, running
// rivulets, beads and, on the flat roof, ripple rings.
import {
  Color,
  DataTexture,
  DoubleSide,
  EquirectangularReflectionMapping,
  HalfFloatType,
  DataUtils,
  LinearFilter,
  LinearSRGBColorSpace,
  MeshStandardMaterial,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
  Texture,
  Vector2,
  Vector3,
} from 'three';

export type SurfaceName = 'slate' | 'clay' | 'brick' | 'lead' | 'wood' | 'membrane';
export type Pair = { map: Texture; detail: Texture };

async function image(url: string) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}
export async function loadPair(base: string, name: SurfaceName, anisotropy: number): Promise<Pair> {
  const [a, b] = await Promise.all([image(`${base}${name}.webp`), image(`${base}${name}-n.webp`)]);
  const make = (img: HTMLImageElement, colour: boolean) => {
    const t = new Texture(img);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.colorSpace = colour ? SRGBColorSpace : LinearSRGBColorSpace;
    t.anisotropy = anisotropy;
    t.needsUpdate = true;
    return t;
  };
  return { map: make(a, true), detail: make(b, false) };
}
// The sky is stored as a small LDR image: value = 16 * (byte / 255) ^ 2.2.
export async function loadSky(base: string) {
  const img = await image(`${base}sky.webp`);
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.translate(0, img.height);
  context.scale(1, -1);
  context.drawImage(img, 0, 0);
  const { data } = context.getImageData(0, 0, img.width, img.height);
  const half = new Uint16Array(data.length);
  // The scan's lower half is a bright mirror of the sky. Real ground is dark, and
  // that contrast is what gives wet slate its shape.
  for (let i = 0; i < data.length; i++) {
    const v = Math.floor(i / 4 / img.width) / img.height;
    const ground = 0.2 + 0.8 * Math.min(1, Math.max(0, (v - 0.44) / 0.1));
    const value = 16 * Math.pow(data[i] / 255, 2.2);
    half[i] = DataUtils.toHalfFloat(i % 4 === 3 ? 1 : Math.pow(value, 1.3) * ground);
  }
  const t = new DataTexture(half, img.width, img.height, RGBAFormat, HalfFloatType);
  t.mapping = EquirectangularReflectionMapping;
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

// Shared by every material, so weather changes everywhere at once.
export const weather = {
  uTime: { value: 0 },
  uWet: { value: 0 },
  uRain: { value: 0 },
};

// The hole for the roof window: metres along the eaves and up the slope.
export const cut = { x0: -0.462, x1: -0.026, s0: 0.52, s1: 1.13, on: { value: 0 } };

type Options = {
  colour?: string;
  roughness?: number;
  metalness?: number;
  relief?: number;
  scale?: number; // metres covered by one repeat of the texture
  sheet?: boolean; // pick a cell from a 3 x 4 sheet per instance
  wet?: number; // how much rain reaches this surface
  flow?: 'slope' | 'flat' | 'none';
  channel?: number; // spacing of the streams across the roof, metres
  double?: boolean;
  wall?: [z: number, top: number]; // a brick wall this wet surface should mirror
  cut?: boolean; // opens up for the roof window
  shade?: number; // darkens parts that sit inside the roof
};
export function surface(pair: Pair | undefined, o: Options = {}) {
  const material = new MeshStandardMaterial({
    color: new Color(o.colour ?? '#ffffff'),
    roughness: o.roughness ?? 1,
    metalness: o.metalness ?? 0,
    map: pair?.map ?? null,
    normalMap: pair?.detail ?? null,
    normalScale: new Vector2(o.relief ?? 1, o.relief ?? 1),
    ...(o.double && { side: DoubleSide }),
  });
  material.envMapIntensity = o.shade ?? 1;
  const flow = o.flow ?? 'none';
  const defines = [
    o.sheet && 'SHEET',
    pair && 'PAIR',
    flow === 'slope' && 'FLOW_SLOPE',
    flow === 'flat' && 'FLOW_FLAT',
    o.wall && 'WALL',
    o.cut && 'CUT',
  ].filter(Boolean) as string[];
  const head = defines.map((d) => `#define ${d}\n`).join('');
  material.customProgramCacheKey = () => head;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, weather, {
      uAmount: { value: o.wet ?? 0 },
      uRepeat: { value: 1 / (o.scale ?? 1) },
      uChannel: { value: o.channel ?? 0.06 },
      uDown: { value: DOWN },
      uCut: cut.on,
      uWall: { value: new Vector2(...(o.wall ?? [0, 0])) },
    });
    shader.vertexShader =
      head +
      shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          #ifdef SHEET
          attribute vec2 aCell;
          #endif
          varying vec2 vCell; varying vec3 vP; varying vec3 vUp;`,
        )
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          vec4 pw = vec4(transformed, 1.); vec3 nw = objectNormal;
          #ifdef USE_INSTANCING
          pw = instanceMatrix * pw; nw = mat3(instanceMatrix) * nw;
          #endif
          vP = (modelMatrix * pw).xyz; vUp = normalize(mat3(modelMatrix) * nw);
          vCell = vec2(0.);
          #ifdef SHEET
          vCell = aCell;
          #endif`,
        );
    shader.fragmentShader =
      head +
      shader.fragmentShader
        .replace('#include <common>', '#include <common>\n' + WATER)
        .replace(
          '#include <map_fragment>',
          `#ifdef CUT
            float along = dot(vP - vec3(0., .72, .62), -uDown);
            if (uCut > .5 && vP.x > ${cut.x0.toFixed(3)} && vP.x < ${cut.x1.toFixed(3)} && along > ${cut.s0.toFixed(3)} && along < ${cut.s1.toFixed(3)}) discard;
          #endif
          vec3 pair = vec3(.5, .5, 1.);
          float wet = uWet * uAmount * smoothstep(-.15, .3, vUp.y);
          #ifdef PAIR
            vec2 auv = vMapUv * uRepeat;
            #ifdef SHEET
              vec2 q = vMapUv; q.y = abs(mod(q.y + 1., 2.) - 1.);
              auv = (vCell + .02 + clamp(q, 0., 1.) * .96) / vec2(3., 4.);
            #endif
            diffuseColor.rgb *= texture2D(map, auv).rgb;
            pair = texture2D(normalMap, auv).xyz;
          #endif
          #ifdef SHEET
            // Contact shadow where the next course sits on this one.
            diffuseColor.rgb *= 1. - .62 * smoothstep(.8, 1.03, vMapUv.y);
          #endif
          vec2 stream = vec2(0.); float streamOn = 0.;
          #ifdef FLOW_SLOPE
            stream = rivulets(vP, streamOn);
          #endif
          #ifdef FLOW_FLAT
            stream = rings(vP.xz, streamOn);
          #endif
          float lum = dot(diffuseColor.rgb, vec3(.2126, .7152, .0722));
          vec3 soaked = mix(vec3(lum), diffuseColor.rgb, 1.35) * .52;
          diffuseColor.rgb = mix(diffuseColor.rgb, max(soaked, 0.), wet);`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `float roughnessFactor = clamp(roughness * pair.z, .05, 1.);
          roughnessFactor = mix(roughnessFactor, clamp(roughnessFactor * .5, .16, .42), wet);
          #ifdef FLOW_FLAT
            roughnessFactor = mix(roughnessFactor + wet * .16, .06, wet * streamOn);
          #else
            roughnessFactor = mix(roughnessFactor, .05, wet * streamOn);
          #endif`,
        )
        .replace(
          '#include <lights_fragment_maps>',
          `#include <lights_fragment_maps>
          #ifdef WALL
            // Wet, level surfaces mirror the brickwork behind them.
            vec3 bounce = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix);
            float reach = (uWall.x - vP.z) / min(-.001, bounce.z);
            float hit = step(uWall.x, vP.z) * step(bounce.z, 0.) * smoothstep(uWall.y + .05, uWall.y - .05, vP.y + bounce.y * reach) * step(abs(vP.x + bounce.x * reach), 1.);
            radiance = mix(radiance, vec3(.075, .036, .028), hit * (.55 + .45 * wet));
          #endif`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#ifdef PAIR
            vec3 fine = vec3((pair.xy * 2. - 1.) * normalScale * (1. - .45 * wet), 0.);
            fine.z = sqrt(max(.05, 1. - dot(fine.xy, fine.xy)));
            normal = normalize(tbn * fine);
          #endif
          #ifdef FLOW_SLOPE
            normal = normalize(normal - wet * (viewMatrix * vec4(1., 0., 0., 0.)).xyz * stream.x
              - wet * (viewMatrix * vec4(uDown, 0.)).xyz * stream.y);
          #endif
          #ifdef FLOW_FLAT
            normal = normalize(normal - wet * (viewMatrix * vec4(1., 0., 0., 0.)).xyz * stream.x
              - wet * (viewMatrix * vec4(0., 0., 1., 0.)).xyz * stream.y);
          #endif`,
        );
  };
  return material;
}
export const DOWN = new Vector3(0, -0.6157, 0.788);

const WATER = `
uniform float uTime, uWet, uRain, uAmount, uRepeat, uChannel, uCut; uniform vec3 uDown; uniform vec2 uWall;
varying vec2 vCell; varying vec3 vP; varying vec3 vUp;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(float x, float s){ float i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(h1(i + s), h1(i + 1. + s), f); }
// Height of the water at (across, down): narrow meandering streams with
// moving swells, plus standing beads between them.
float waterHeight(vec2 p, out float on){
  float c = floor(p.x / uChannel), h = 0.; on = 0.;
  for (int k = -1; k <= 1; k++) {
    float id = c + float(k), r = h1(id * 3.7), lane = floor(p.y / .39 + r * 7.), live = step(.42, h2(vec2(id, lane))) * smoothstep(0., .12, fract(p.y / .39 + r * 7.)) * smoothstep(1., .7, fract(p.y / .39 + r * 7.));
    float mid = (id + .33 + .5 * (r - .5) * step(uChannel, .15) + .3 * (vn(p.y * 14., id * 17.) - .5) * step(uChannel, .15) + .05 * (vn(p.y * 40., id * 7.) - .5)) * uChannel;
    float swell = smoothstep(.36, .74, vn(p.y * 11. - uTime * (4.5 + 3. * r), id * 31.));
    float half_ = mix(.0016, .0055, swell);
    float d = (p.x - mid) / half_;
    float s = exp(-d * d) * mix(.12, 1., swell) * live;
    h += s * .0022; on = max(on, s);
  }
  on *= smoothstep(.0, .4, uRain);
  h *= smoothstep(.0, .4, uRain);
  vec2 g = p / .013, i = floor(g), f = fract(g) - .5;
  float r = h2(i);
  vec2 off = (vec2(h2(i + 7.3), h2(i + 3.1)) - .5) * .7;
  float size = .07 + .17 * r * r, bead = max(0., 1. - dot(f - off, f - off) / (size * size)) * step(.62, r);
  h += bead * .00042 * smoothstep(0., .5, uWet); on = max(on, bead * .7);
  return h;
}
vec2 rivulets(vec3 w, out float on){
  vec2 p = vec2(w.x, dot(w, uDown)); float e = .0012, a, b;
  float h = waterHeight(p, on);
  return vec2(waterHeight(p + vec2(e, 0.), a) - h, waterHeight(p + vec2(0., e), b) - h) / e * .85;
}
vec2 rings(vec2 p, out float on){
  vec2 n = vec2(0.);
  for (int k = 0; k < 3; k++) {
    float size = .085 + .03 * float(k); vec2 g = p / size + float(k) * 3.7, i = floor(g);
    float seed = h2(i + float(k) * 19.), t = uTime * (1.1 + seed * .5) + seed * 9., cycle = floor(t), age = fract(t);
    vec2 at = vec2(h2(i + cycle * 1.3), h2(i + 5. + cycle * 2.1)) * .5 + .25;
    vec2 d = (fract(g) - at) * size; float r = length(d);
    float x = (r - age * size * .32) / .0042;
    n += normalize(d + 1e-5) * sin(x * 2.4) * exp(-x * x * .5) * (1. - age) * .5;
  }
  float puddle = smoothstep(.42, .58, vn(p.x * 2.3 + 4., 3.) * .5 + vn(p.y * 2.9, 11.) * .5);
  on = puddle;
  n += vec2(vn(p.x * 40. + uTime * 1.5, 2.) - .5, vn(p.y * 40. - uTime, 5.) - .5) * .05;
  return n * uRain * mix(.35, 1., puddle);
}
`;
