// Pale birch, matte ceramic and ribbed elastic. The wood is solid: its rings run right
// through the block, so they curve round every carved surface the way real ones do.
import { Color, FrontSide, MeshPhysicalMaterial, Vector3, type IUniform } from 'three';

const NOISE = /* glsl */ `
float hash_(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float noise_(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash_(i), hash_(i + vec3(1,0,0)), f.x), mix(hash_(i + vec3(0,1,0)), hash_(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash_(i + vec3(0,0,1)), hash_(i + vec3(1,0,1)), f.x), mix(hash_(i + vec3(0,1,1)), hash_(i + vec3(1,1,1)), f.x), f.y), f.z); }
`;
export type Own = { uLit: IUniform<number>; uDim: IUniform<number>; uGlow: IUniform<Color> };
const owned = (glow: string): Own => ({
  uLit: { value: 0 },
  uDim: { value: 0 },
  uGlow: { value: new Color(glow) },
});
// Picked parts get a touch brighter; the others step back towards the page colour.
const LIGHT = /* glsl */ `
  outgoingLight = mix(outgoingLight, outgoingLight * 1.1 + uGlow * .1, uLit);
  outgoingLight = mix(outgoingLight, vec3(dot(outgoingLight, vec3(.3,.55,.15))) * .55 + vec3(.40,.385,.37), uDim * .62);
  #include <opaque_fragment>`;

export function wood(seed: [number, number, number], lean: [number, number]) {
  const own = owned('#fff1dc');
  const m = new MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.56,
    clearcoat: 0.22,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.9,
  });
  m.userData.own = own;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own, {
      uSeed: { value: new Vector3(...seed) },
      uLean: { value: new Vector3(lean[0], 1, lean[1]).normalize() },
      uPale: { value: new Color('#f3e3c8') },
      uDark: { value: new Color('#d3ab78') },
      uDeep: { value: new Color('#a87547') },
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 bake; varying vec2 vBake; varying vec3 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake = bake; vAt = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vBake; varying vec3 vAt; uniform vec3 uSeed, uLean, uPale, uDark, uDeep, uGlow; uniform float uLit, uDim;
        ${NOISE}
        float grain_;`,
      )
      .replace(
        '#include <color_fragment>',
        `{
          vec3 p = vAt + uSeed;
          vec3 wob = vec3(noise_(p * vec3(.33,.1,.33)), 0., noise_(p * vec3(.33,.1,.33) + 9.)) - .5;
          p += wob * 2.1 + (noise_(p * vec3(1.1,.3,1.1)) - .5) * .22;
          vec3 across = p - uLean * dot(p, uLean);
          float r = length(across - vec3(6.5, 0., -5.)) * 1.55;
          float year = floor(r), f = r - year;
          float wide = fwidth(r);
          // Each year: a slow pale build-up, then a thin darker line.
          float late = smoothstep(.35, .93, f) * (1. - smoothstep(.93, 1., f));
          late = mix(late, .3, smoothstep(.35, 1., wide));
          late *= .5 + .7 * hash_(vec3(year, 3., 7.));
          float fine = fwidth(vAt.x * 20.) + fwidth(vAt.z * 20.);
          float fibre = mix(noise_(vAt * vec3(26., 1.5, 26.)), .5, smoothstep(.7, 2., fine));
          float broad = noise_(vAt * vec3(5., .35, 5.) + 20.);
          // The short dark flecks birch is known for.
          float fleck = smoothstep(.83, .9, noise_(vAt * vec3(9., 1.7, 9.) + 40.)) * (1. - smoothstep(.5, 1.3, fine * .5));
          grain_ = fibre;
          vec3 c = mix(uPale, uDark, late * .62 + (fibre - .5) * .2 + (broad - .5) * .26);
          c = mix(c, uDeep, fleck * .32);
          // Worn edges are paler; hollows keep a little more oil.
          float bend = vBake.y - .5;
          c = mix(c, uPale * 1.04, clamp(bend * 1.2, 0., .5));
          c = mix(c, uDeep, clamp(-bend * 1.1, 0., .42));
          c *= mix(vec3(.5, .33, .25), vec3(1.), smoothstep(.1, .95, vBake.x));
          diffuseColor.rgb = c;
        }`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness + (grain_ - .5) * .16;')
      .replace(
        '#include <aomap_fragment>',
        `{ float ao = mix(.35, 1., smoothstep(.05, .9, vBake.x));
          reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao; }`,
      )
      .replace('#include <opaque_fragment>', LIGHT);
  };
  m.customProgramCacheKey = () => 'wood';
  return m;
}

export function ceramic(colour: string, deep: string, rough = 0.42, coat = 0.35) {
  const own = owned(colour);
  const m = new MeshPhysicalMaterial({
    color: colour,
    roughness: rough,
    clearcoat: coat,
    clearcoatRoughness: 0.3,
    envMapIntensity: 0.95,
  });
  m.userData.own = own;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own, { uDeep: { value: new Color(deep) } });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 bake; varying vec2 vBake; varying vec3 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake = bake; vAt = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec2 vBake; varying vec3 vAt; uniform vec3 uDeep, uGlow; uniform float uLit, uDim;\n${NOISE}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        diffuseColor.rgb = mix(uDeep, diffuseColor.rgb, smoothstep(.1, .85, vBake.x));
        diffuseColor.rgb *= 1. + (noise_(vAt * 1.3) - .5) * .05;`,
      )
      .replace(
        '#include <aomap_fragment>',
        `{ float ao = mix(.4, 1., smoothstep(.05, .9, vBake.x));
          reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao; }`,
      )
      .replace('#include <opaque_fragment>', LIGHT);
  };
  m.customProgramCacheKey = () => 'ceramic';
  return m;
}

// Muscle bands: fine ribs run their whole length and fade to pale tendon at the ends.
export function elastic(colour: string, tendon: string, ends: [number, number]) {
  const own = owned(colour);
  const m = new MeshPhysicalMaterial({
    color: colour,
    roughness: 0.5,
    sheen: 0.35,
    sheenRoughness: 0.5,
    sheenColor: new Color(tendon),
    clearcoat: 0.18,
    clearcoatRoughness: 0.45,
    envMapIntensity: 0.9,
    shadowSide: FrontSide, // thin bands leak light at their edges otherwise
  });
  m.userData.own = own;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, own, {
      uTendon: { value: new Color(tendon) },
      uEnds: { value: ends },
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 way; varying vec4 vWay;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWay = way;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec4 vWay; uniform vec3 uTendon, uGlow; uniform vec2 uEnds; uniform float uLit, uDim;
        ${NOISE}
        float ribs_(float v, float u){ v += (noise_(vec3(u * 5., v * .8, 1.)) - .5) * .12;
          return noise_(vec3(v * 7., u * 1.2, 4.)) * .62 + noise_(vec3(v * 17., u * 2.2, 8.)) * .38; }
        float rib_;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        {
          float u = vWay.x, v = vWay.y;
          rib_ = ribs_(v, u);
          float ragged = (noise_(vec3(v * 4.5, 2., 6.)) - .5) * .13;
          float t = uEnds.y > 0. ? smoothstep(1. - uEnds.y * 1.05, 1. - uEnds.y * .45, u + ragged) : 0.;
          if (uEnds.x > 0.) t = max(t, 1. - smoothstep(uEnds.x * .45, uEnds.x * 1.05, u + ragged));
          diffuseColor.rgb = mix(diffuseColor.rgb, uTendon, t);
          diffuseColor.rgb *= mix(.8, 1.07, smoothstep(.25, .7, rib_));
          diffuseColor.rgb *= mix(vec3(.74, .62, .64), vec3(1.), vWay.z);
        }`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        {
          float close = 1. - smoothstep(.35, 1.1, fwidth(vWay.y) * 9.);
          vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
          vec2 sx = dFdx(vWay.xy), sy = dFdy(vWay.xy);
          float k = .055 * close;
          float hx = (ribs_(vWay.y + sx.y, vWay.x + sx.x) - rib_) * k, hy = (ribs_(vWay.y + sy.y, vWay.x + sy.x) - rib_) * k;
          vec3 a = cross(dy, normal), b = cross(normal, dx);
          float det = dot(dx, a);
          vec3 g = sign(det) * (hx * a + hy * b);
          normal = normalize(abs(det) * normal - g);
        }`,
      )
      .replace(
        '#include <aomap_fragment>',
        `{ float ao = mix(.6, 1., vWay.z); reflectedLight.indirectDiffuse *= ao; reflectedLight.indirectSpecular *= ao; }`,
      )
      .replace('#include <opaque_fragment>', LIGHT);
  };
  m.customProgramCacheKey = () => 'elastic';
  return m;
}
