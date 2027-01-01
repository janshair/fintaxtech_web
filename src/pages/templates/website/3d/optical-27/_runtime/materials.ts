// What the glasses are made of. Acetate is a clear coloured plastic with darker
// patches sunk at different depths, so each pixel looks a few steps into the
// material and works out how much light makes it back. The lenses show the sharp
// letters, slightly larger, with a faint coloured sheen from their coating.
import {
  Color,
  CustomBlending,
  DoubleSide,
  FrontSide,
  Matrix4,
  MeshPhysicalMaterial,
  NoBlending,
  OneFactor,
  OneMinusSrcColorFactor,
  ShaderMaterial,
  SrcColorFactor,
  Vector2,
  Vector3,
  Vector4,
  ZeroFactor,
  type IUniform,
  type Texture,
} from 'three';

export type Acetate = 'tortoise' | 'honey' | 'black' | 'crystal' | 'green' | 'damson';
export type Metal = 'gold' | 'silver' | 'gunmetal' | 'rose';

// Colours are written as what you would see through 4 mm of the material.
type Recipe = {
  base: string; // the clear part
  dark: string; // the patches
  cover: number; // share taken up by patches, 0 to 1
  size: number; // bigger numbers, smaller patches
  clear: number; // how much of what is behind it shows
  body: number; // how much light it scatters itself
};
export const ACETATES: Record<Acetate, Recipe> = {
  tortoise: { base: '#dd9140', dark: '#2b0e05', cover: 0.5, size: 1.45, clear: 0.84, body: 0.5 },
  honey: { base: '#f2c67c', dark: '#93480f', cover: 0.4, size: 1.5, clear: 0.88, body: 0.5 },
  black: { base: '#120e0d', dark: '#0c0a0a', cover: 0, size: 1, clear: 0.2, body: 0.4 },
  crystal: { base: '#f6f3ec', dark: '#f6f3ec', cover: 0, size: 1, clear: 0.98, body: 0.05 },
  green: { base: '#5a9a74', dark: '#0b3d2a', cover: 0.5, size: 1.15, clear: 0.74, body: 0.4 },
  damson: { base: '#a8516e', dark: '#3a0d2a', cover: 0.52, size: 1.15, clear: 0.72, body: 0.35 },
};
export const METALS: Record<Metal, { colour: string; rough: number }> = {
  gold: { colour: '#f0cb85', rough: 0.13 },
  silver: { colour: '#eceef0', rough: 0.13 },
  gunmetal: { colour: '#767a82', rough: 0.2 },
  rose: { colour: '#efb9a1', rough: 0.13 },
};
// Share of light each tint lets through.

export const shared = {
  uSharp: { value: null } as IUniform<Texture | null>,
  uSoft: { value: null } as IUniform<Texture | null>,
  uNear: { value: null } as IUniform<Texture | null>, // almost in focus
  uStudio: { value: null } as IUniform<Texture | null>,
  uPattern: { value: null } as IUniform<Texture | null>,
  uBox: { value: new Vector4(0, 0, 1, 1) }, // letters: centre and size, in canvas pixels
  uInk: { value: new Color('#2c1a12') },
  uInkOn: { value: 1 },
  uClear: { value: 1 }, // 1 when the lenses bring the letters right into focus
  uFocus: { value: 0 }, // 1 brings the letters behind the glasses into focus too
  uGround: { value: new Color('#f5efe3') },
  uSlab: { value: new Matrix4() }, // world to display block
  uSlabHalf: { value: new Vector2(0, 0) },
  uSlabColour: { value: new Color('#0c5a40') },
  uCentres: { value: new Vector4() }, // both lens centres on screen
  uPixels: { value: 60 }, // canvas pixels per centimetre
  // A change of colour or material sweeps in from the temple tips to the bridge:
  // how far it has got, how soft its edge is, and which side acetate is on (0: both).
  uWipe: { value: new Vector3(-9, 0.7, 0) },
  uTurn: { value: 0 }, // turn of the studio round the model
};

// Distance from the bridge, out along the front and on down the temple.
const SWEEP = /* glsl */ `
float grain_(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
float swept_(float q, vec3 wipe){ return smoothstep(wipe.x - wipe.y, wipe.x + wipe.y, q); }
`;
const BACKDROP = /* glsl */ `
uniform sampler2D uSharp, uSoft; uniform vec4 uBox; uniform vec3 uInk, uGround, uSlabColour;
uniform float uInkOn, uFocus, uPixels; uniform mat4 uSlab; uniform vec2 uSlabHalf;
float letter(sampler2D t, vec2 at){ vec2 q = (at - uBox.xy) / uBox.zw + .5;
  vec2 in_ = step(vec2(.004), q) * step(q, vec2(.996)); return texture(t, q).r * in_.x * in_.y; }
float inkSoft(vec2 at){ return mix(letter(uSoft, at), letter(uSharp, at), uFocus) * uInkOn; }
`;
const STUDIO = /* glsl */ `
uniform sampler2D uStudio; uniform float uTurn;
vec3 studio(vec3 d, float blur){ float a = atan(d.z, d.x) + uTurn;
  vec2 q = vec2(a * .15915494 + .5, asin(clamp(d.y, -1., 1.)) * .31830989 + .5);
  vec2 e = vec2(.0019, .0039) * blur;
  vec3 sum = textureLod(uStudio, q, 0.).rgb * 2.;
  for (int i = 0; i < 4; i++) { float a_ = float(i) * 1.5708 + .4; vec2 o = vec2(cos(a_), sin(a_));
    sum += textureLod(uStudio, q + e * o, 0.).rgb + textureLod(uStudio, q + e * .5 * o.yx, 0.).rgb; }
  return sum / 10.; }
`;

const depthOf = (hex: string) => {
  // Absorption per centimetre from the colour seen through 0.4 cm.
  const c = new Color(hex);
  return new Vector3(
    ...[c.r, c.g, c.b].map((v) => -Math.log(Math.max(0.004, Math.min(0.985, v))) / 0.4),
  );
};
export type AcetateUniforms = {
  uBase: IUniform<Vector3[]>;
  uDark: IUniform<Vector3[]>;
  uMix: IUniform<Vector4[]>;
  uLit: IUniform<number>;
};
export function setAcetate(u: AcetateUniforms, slot: 0 | 1, name: Acetate) {
  const r = ACETATES[name];
  u.uBase.value[slot].copy(depthOf(r.base));
  u.uDark.value[slot].copy(depthOf(r.dark));
  u.uMix.value[slot].set(r.cover, r.size, r.clear, r.body);
}
export const acetateUniforms = (): AcetateUniforms => ({
  uBase: { value: [new Vector3(), new Vector3()] },
  uDark: { value: [new Vector3(), new Vector3()] },
  uMix: { value: [new Vector4(), new Vector4()] },
  uLit: { value: 0 },
});

export function acetate(
  uniforms: AcetateUniforms,
  kind: 'front' | 'temple',
  seed: number,
  steps: number,
  partOf: 'acetate' | 'metal' = 'acetate', // metal temples end in an acetate sleeve
) {
  const m = new MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.32,
    clearcoat: 1,
    clearcoatRoughness: 0.035,
    ior: 1.49,
    specularIntensity: 0.35,
    envMapIntensity: 1.7,
  });
  m.defines = {
    ...m.defines,
    STEPS: steps,
    SIDE: partOf === 'acetate' ? '1.' : '-1.',
    [kind === 'front' ? 'IS_FRONT' : 'IS_TEMPLE']: 1,
  };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, uniforms, { uSeed: { value: seed } });
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vAt, vRay, vWorldAt, vWorldRay, vCore, vOut;
        #ifdef IS_TEMPLE
          attribute vec3 core;
        #endif`,
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vAt = position; vOut = normal;
        vRay = position - (inverse(modelViewMatrix) * vec4(0., 0., 0., 1.)).xyz;
        vWorldAt = (modelMatrix * vec4(position, 1.)).xyz; vWorldRay = vWorldAt - cameraPosition;
        #ifdef IS_TEMPLE
          vCore = core;
        #endif`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        precision highp sampler3D;
        varying vec3 vAt, vRay, vWorldAt, vWorldRay, vCore, vOut;
        ${SWEEP}
        uniform sampler3D uPattern; uniform vec3 uBase[2], uDark[2], uWipe; uniform vec4 uMix[2]; uniform float uSeed, uLit;
        ${BACKDROP}
        ${STUDIO}
        // How much of a dark patch there is at a point inside the sheet.
        float patch_(vec3 p, float cover, float size){
          vec3 q = (p + uSeed * vec3(3.7, 1.9, 5.3)) * size * vec3(.82, 1.12, 1.05);
          vec2 w = texture(uPattern, q * .085 + .31).rg - .5;
          q += vec3(w.x, w.y * .8, -w.x) * 1.5;
          float big = texture(uPattern, q * .15).r, mid = texture(uPattern, q * .19 + .47).g;
          float fine = texture(uPattern, q * .47 + .13).g;
          float v = big * .58 + mid * .42;
          float a = smoothstep(-.03, .19, v - (1. - cover) * .96 + .03 + (fine - .5) * .22); a = a * a * (1.6 - .6 * a);
          a += (mid - .5) * .07 * (1. - a) + fine * .02;
          float speck = smoothstep(.66, .78, fine + (big - .5) * .35) * .55;
          return clamp(max(a, speck), 0., 1.); }
        vec3 seen; vec3 wireLight; float wireOn = 0.;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        #ifdef IS_TEMPLE
          float way_ = 7. + vCore.x * .5;
        #else
          float way_ = abs(vAt.x);
        #endif
        float edge_ = swept_(way_, uWipe);
        // Changing to or from metal: one dissolves into the other along the same edge.
        if (uWipe.z != 0. && (uWipe.z * SIDE > 0. ? 1. - edge_ : edge_) <= grain_(gl_FragCoord.xy)) discard;
        vec3 base_ = mix(uBase[0], uBase[1], edge_), dark_ = mix(uDark[0], uDark[1], edge_);
        vec4 mix_ = mix(uMix[0], uMix[1], edge_);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          vec3 n_ = normalize(vOut);
          vec3 ray = normalize(vRay);
          vec3 in_ = refract(ray, n_, .671);
          #ifdef IS_FRONT
            float half_ = abs(vAt.z + 0.0115 * vAt.x * vAt.x);
            float far = min(2. * half_ / max(.08, abs(in_.z)), .44 / max(.05, length(in_.xy)));
          #else
            float far = min((abs(vCore.z) * 2.) / max(.08, abs(in_.x)), .46 / max(.05, length(in_.yz)));
          #endif
          far = clamp(far, .05, .62);
          float stepBy = far / float(STEPS);
          float nudge = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
          nudge = .25 + .5 * nudge;
          vec3 thick = vec3(0.);
          #ifdef IS_TEMPLE
            // The metal wire down the middle of every acetate temple.
            float toWire = clamp(-vCore.z / (abs(in_.x) < .04 ? .04 : in_.x) * 1., 0., .4);
            float high = vCore.y + in_.y * toWire, along = vCore.x - in_.z * toWire;
            float slim = .062 * smoothstep(.55, .95, along) * (1. - smoothstep(12.2, 12.7, along));
            wireOn = slim > .002 ? 1. - smoothstep(slim * .9, slim * 1.06, abs(high)) : 0.;
            float round_ = clamp(high / max(.001, slim), -1., 1.);
            wireLight = vec3(.62, .6, .57) * (.3 + .9 * pow(max(0., 1. - abs(round_ - .25)), 2.));
          #endif
          #ifdef IS_TEMPLE
            stepBy = mix(far, min(far, toWire), wireOn) / float(STEPS);
          #endif
          for (int i = 0; i < STEPS; i++) {
            float t = (float(i) + nudge) * stepBy;
            #ifdef IS_TEMPLE
              #endif
            float k = mix_.x > .01 ? patch_(vAt + in_ * t, mix_.x, mix_.y) : 0.;
            thick += mix(base_, dark_, k) * stepBy;
          }
          vec3 through = exp(-thick);
          // What is behind it: the page, the soft letters or the block.
          vec3 behind;
          {
            vec3 bent = normalize(vWorldRay) - inverseTransformDirection(normal, viewMatrix) * .22;
            vec3 o = (uSlab * vec4(vWorldAt, 1.)).xyz, d = mat3(uSlab) * bent;
            float t = d.y < -.001 ? -o.y / d.y : -1.; vec2 hit = o.xz + d.xz * t;
            vec2 rim = smoothstep(uSlabHalf + 2.6, uSlabHalf - 1.2, abs(hit));
            vec2 at = gl_FragCoord.xy - normal.xy * uPixels * .34;
            behind = mix(uGround, uInk, inkSoft(at));
            if (t > 0.) behind = mix(behind, uSlabColour * 1.15, rim.x * rim.y * step(.5, uSlabHalf.x));
          }
          float facing_ = saturate(dot(normal, normalize(vViewPosition)));
          // Clear acetate darkens and bends hard at its edges.
          float glass = smoothstep(.9, .97, mix_.z);
          behind *= mix(.38, 1., max(glass, smoothstep(.05, .75, facing_)));
          // Glass-clear acetate bends the whole room into its rolled edges.
          vec3 wn = inverseTransformDirection(normal, viewMatrix), wr = normalize(vWorldRay);
          vec3 room = studio(refract(wr, normalize(wn + (wn - wr * dot(wn, wr)) * .9), .6), 3.);
          room = min(room * .8 + .1, vec3(1.25)) * vec3(1., .985, .955);
          float rolled = smoothstep(.99, .55, facing_);
          behind = mix(behind, room, glass * (.04 + .82 * rolled));
          behind *= 1. - glass * .5 * smoothstep(.5, .12, facing_);
          seen = behind * through * mix_.z;
          #ifdef IS_TEMPLE
            seen = mix(seen, wireLight * through, wireOn * step(.3, mix_.z));
          #endif
          diffuseColor.rgb = through * mix_.w * .55;
        }`,
      )
      .replace(
        '#include <opaque_fragment>',
        `outgoingLight += seen;
        outgoingLight = mix(outgoingLight, outgoingLight * 1.12 + .025, max(0., uLit));
        outgoingLight = mix(outgoingLight, uGround, .42 * max(0., -uLit));
        #include <opaque_fragment>`,
      );
    m.userData.shader = s;
  };
  m.customProgramCacheKey = () => kind + steps + partOf;
  return m;
}

export function metal(name: Metal, kind: 'front' | 'temple' = 'front') {
  const m = new MeshPhysicalMaterial({
    color: METALS[name].colour,
    metalness: 1,
    roughness: METALS[name].rough,
    envMapIntensity: 1.9,
  });
  // Polished metal lives on contrast: bright lights against a dark room.
  m.onBeforeCompile = (s) => {
    s.uniforms.uWipe = shared.uWipe;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vWay;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvWay = ${kind === 'front' ? 'abs(position.x)' : '7. - position.z * .5'};`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying float vWay; uniform vec3 uWipe;\n${SWEEP}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (uWipe.z != 0. && (uWipe.z > 0. ? swept_(vWay, uWipe) : 1. - swept_(vWay, uWipe)) < grain_(gl_FragCoord.xy)) discard;`,
      );
    s.fragmentShader = s.fragmentShader.replace(
      '#include <lights_fragment_maps>',
      `#include <lights_fragment_maps>
       { float l = max(.0001, dot(radiance, vec3(.33))); radiance *= min(3.4, pow(l / .62, .7)); radiance += .15; }`,
    );
  };
  m.customProgramCacheKey = () => 'metal-' + kind;
  return m;
}

// Soft, clear nose pads: mostly what is behind them, with bright rolled edges.
export function clearPad() {
  const uStrong = { value: 0 }; // 1 draws them more firmly, when they are shown on their own
  const m = new MeshPhysicalMaterial({
    color: '#fffdf8',
    roughness: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    envMapIntensity: 1.1,
  });
  m.userData.uStrong = uStrong;
  m.onBeforeCompile = (s) => {
    s.uniforms.uStrong = uStrong;
    s.fragmentShader = s.fragmentShader.replace(
      '#include <common>',
      '#include <common>\nuniform float uStrong;',
    );
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float skim = 1. - saturate(dot(normal, normalize(vViewPosition)));
       float glint = smoothstep(.9, 2.2, outgoingLight.g) * (1. - skim);
       vec3 gleam = max(vec3(0.), outgoingLight - .8) * .5;
       outgoingLight = mix(vec3(.84, .78, .7), vec3(.42, .34, .27), smoothstep(.12, .7, skim)) + gleam + glint * .3;
       outgoingLight = mix(outgoingLight, outgoingLight * vec3(.74, .68, .6), uStrong);
       diffuseColor.a = min(1., .4 + .5 * smoothstep(.12, .7, skim) + .5 * glint + .35 * uStrong);
       #include <opaque_fragment>`,
    );
  };
  return m;
}

// The display block: honed, with soft dark patches where the glasses touch it.
export const contacts = { uTouch: { value: [0, 1, 2, 3].map(() => new Vector4()) } };
export function block(colour: string) {
  const m = new MeshPhysicalMaterial({
    color: colour,
    roughness: 0.58,
    specularIntensity: 0.4,
    envMapIntensity: 0.6,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, contacts);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform vec4 uTouch[4];')
      .replace(
        '#include <opaque_fragment>',
        `float top_ = smoothstep(-.1, 0., vAt.y), shade_ = 1.;
        for (int i = 0; i < 4; i++) {
          vec2 d = (vAt.xz - uTouch[i].xy) / vec2(uTouch[i].z, .42);
          shade_ *= 1. - uTouch[i].w * exp(-dot(d, d));
        }
        outgoingLight *= mix(1., shade_, top_);
        // The light falls away across the top, as it would from a window.
        outgoingLight *= mix(1., 1.1 - .018 * length(vAt.xz - vec2(-6., 5.)), top_);
        #include <opaque_fragment>`,
      );
  };
  return m;
}
// The block's own soft shadow on the surface below.
export const groundShadow = (w: number, d: number) =>
  new ShaderMaterial({
    uniforms: { uSize: { value: new Vector2(w / 2, d / 2) }, uShow: { value: 1 } },
    vertexShader:
      'varying vec2 vAt; void main(){ vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec2 vAt; uniform vec2 uSize; uniform float uShow;
      void main(){ vec2 q = abs(vAt) - uSize + 2.; float d = length(max(q, 0.)) - 2.;
        float a = .34 * exp(-max(0., d + .7) * 1.15) + .1 * exp(-max(0., d) * .5);
        a *= smoothstep(4.2, 2.2, d);
        gl_FragColor = vec4(.2, .12, .07, a * uShow); }`,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });

const SCREEN_VERTEX = /* glsl */ `void main(){ gl_Position = vec4(position.xy, 0., 1.); }`;
export const lettersMaterial = () =>
  new ShaderMaterial({
    uniforms: shared,
    vertexShader: SCREEN_VERTEX,
    fragmentShader: `${BACKDROP}
      void main(){ float a = inkSoft(gl_FragCoord.xy); gl_FragColor = vec4(uInk, 1.); 
      #include <colorspace_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * a, a); }`,
    depthTest: false,
    depthWrite: false,
    blending: NoBlending,
    toneMapped: false,
  });

const LENS_VERTEX = /* glsl */ `
attribute float reach; varying float vReach; varying vec3 vN, vRay, vAt; varying float vSide;
void main(){ vReach = reach; vSide = position.x; vAt = position;
  vec4 w = modelMatrix * vec4(position, 1.); vRay = w.xyz - cameraPosition; vN = mat3(modelMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * w; }`;

export type LensUniforms = {
  uTint: IUniform<Color>;
  uAnti: IUniform<number>;
  uSheen: IUniform<number>;
  uPower: IUniform<number>;
};
export const lensUniforms = (): LensUniforms => ({
  uTint: { value: new Color('#ffffff') },
  uAnti: { value: 1 }, // the anti-reflective coating
  uSheen: { value: 1 },
  uPower: { value: 1.16 }, // how much larger things look
});
// First pass: paints the letters in focus wherever a lens is in the way.
export const lensView = (u: LensUniforms) =>
  new ShaderMaterial({
    uniforms: { ...shared, ...u },
    vertexShader: LENS_VERTEX,
    fragmentShader: `${BACKDROP}
      uniform vec4 uCentres; uniform float uPower, uClear; uniform sampler2D uNear; varying float vReach, vSide; varying vec3 vN, vRay, vAt;
      void main(){ vec2 c = vSide > 0. ? uCentres.xy : uCentres.zw; vec2 off = gl_FragCoord.xy - c;
        float bend = mix(1. / uPower, 1. / uPower + .1, smoothstep(.7, 1., vReach));
        // A hair of colour fringing, only right at the edge.
        float fringe = .007 * smoothstep(.55, 1., vReach);
        vec3 ink = vec3(letter(uSharp, c + off * (bend - fringe)), letter(uSharp, c + off * bend), letter(uSharp, c + off * (bend + fringe)));
        ink = mix(vec3(letter(uNear, c + off * bend)), ink, uClear) * uInkOn;
        gl_FragColor = vec4(mix(uGround, uInk, ink), 1.);
        #include <colorspace_fragment>
      }`,
    side: DoubleSide,
    depthWrite: false,
    depthTest: false,
    blending: NoBlending,
    toneMapped: false,
  });
// Second pass: the tint, multiplied over everything seen through the lens.
export const lensTint = (u: LensUniforms) =>
  new ShaderMaterial({
    uniforms: { ...shared, ...u },
    vertexShader: LENS_VERTEX,
    fragmentShader: `uniform vec3 uTint; varying float vReach, vSide; varying vec3 vN, vRay, vAt;
      void main(){ float c = abs(dot(normalize(vN), normalize(vRay)));
        vec3 t = pow(uTint, vec3(mix(1.7, 1., smoothstep(0., .8, c))));
        t *= 1. - .1 * smoothstep(.9, 1., vReach);
        gl_FragColor = vec4(t, 1.);
        #include <colorspace_fragment>
      }`,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: ZeroFactor,
    blendDst: SrcColorFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
    toneMapped: false,
  });
// Third pass: reflections from both faces. The coating turns what is left of
// them green, then violet as the lens turns away.
export const lensShine = (u: LensUniforms) =>
  new ShaderMaterial({
    uniforms: { ...shared, ...u },
    vertexShader: LENS_VERTEX,
    fragmentShader: `${STUDIO}
      uniform float uAnti, uSheen; uniform vec3 uTint; varying float vReach, vSide; varying vec3 vN, vRay, vAt;
      void main(){ vec3 v = normalize(vRay), n = normalize(vN); if (dot(n, v) > 0.) n = -n;
        float c = -dot(n, v), f = pow(1. - c, 5.);
        vec3 back = normalize(n + .06 * (n - normalize(vec3(n.x * .2, n.y * .2, n.z))));
        vec3 one = studio(reflect(v, n), 5.), two = studio(reflect(v, back), 6.);
        vec3 film = mix(vec3(.62, .22, .95), vec3(.2, .95, .5), smoothstep(.55, .97, c));
        film = mix(film, vec3(.25, .5, 1.), smoothstep(.82, .55, c) * .6);
        vec3 ghost = max(vec3(0.), one - .9), ghost2 = max(vec3(0.), two - .9);
        vec3 coated = (ghost * film * .013 + ghost2 * film.brg * .01 + one * film * .0012) * uSheen, bare = (one * .05 + two * .03 * uTint);
        vec3 shine = mix(bare, coated, uAnti) + one * f * mix(.9, .6, uAnti);
        // The sheen gathers towards the edge of the lens.
        float arc = pow(.5 + .5 * sin(atan(vAt.y, abs(vAt.x) - 3.5) * 2. + 1.2), 3.);
        shine += film * uAnti * uSheen * .045 * smoothstep(.86, 1., vReach) * arc;
        shine = min(shine, vec3(.85));
        gl_FragColor = vec4(shine, 1.);
        #include <colorspace_fragment>
      }`,
    side: FrontSide,
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcColorFactor,
    blendSrcAlpha: ZeroFactor,
    blendDstAlpha: OneFactor,
    toneMapped: false,
  });
// A coating on its own, for the view where the glasses come apart.
export const film = (colour: string, fill: number, sheen: number) =>
  new ShaderMaterial({
    uniforms: {
      ...shared,
      uColour: { value: new Color(colour) },
      uFill: { value: fill },
      uSheen: { value: sheen },
      uShow: { value: 0 },
      uDim: { value: 0 },
    },
    vertexShader: LENS_VERTEX,
    fragmentShader: `${STUDIO}
      uniform vec3 uColour; uniform float uFill, uSheen, uShow, uDim; varying float vReach, vSide; varying vec3 vN, vRay, vAt;
      void main(){ vec3 v = normalize(vRay), n = normalize(vN); if (dot(n, v) > 0.) n = -n;
        float c = -dot(n, v); vec3 r = studio(reflect(v, n), 1.5);
        float turn = vAt.y * .22 + c * 1.6 + vAt.x * .1;
        vec3 rainbow = mix(vec3(.3, .85, .6), vec3(.62, .38, .95), .5 + .5 * sin(turn * 4.));
        vec3 body = mix(uColour, rainbow, uSheen);
        float line = smoothstep(.945, .975, vReach);
        float a = mix(uFill, .92, line);
        vec3 light = body * mix(1., .72, line) + r * .03 * mix(vec3(1.), rainbow, uSheen);
        gl_FragColor = vec4(light, a * uShow * (1. - .35 * uDim));
        #include <colorspace_fragment>
      }`,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
