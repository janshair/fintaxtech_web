// Porcelain enamel, creamy dentine and the other surfaces. The tooth is lit as
// if light travels a little way through it: thin edges glow, the biting edges
// turn cooler, and the neck shows the warmer dentine underneath.
import {
  Color,
  DoubleSide,
  MeshPhysicalMaterial,
  Vector2,
  Vector3,
  Vector4,
  type IUniform,
} from 'three';

export type Shared = {
  uSun: IUniform<Vector3>; // direction to the key light, in view space
  uSwirl: IUniform<Vector4>; // polishing light: angle, height, width, strength
  uScan: IUniform<Vector2>; // check-up line: height, strength
  uGlow: IUniform<Color>;
  uSpots: IUniform<Vector4[]>; // points noted at a check-up: place and strength
};
export const shared: Shared = {
  uSun: { value: new Vector3(0, 1, 0) },
  uSwirl: { value: new Vector4(0, 0, 0.3, 0) },
  uScan: { value: new Vector2(0, 0) },
  uGlow: { value: new Color('#dfe8ff') },
  uSpots: { value: Array.from({ length: 4 }, () => new Vector4()) },
};

type Surface = {
  colour: string; // the surface itself
  deep?: string; // where it is thin, or shaded
  tip?: string; // the biting edges (enamel only)
  rough: number;
  coat?: number;
  coatRough?: number;
  through: number; // how much light passes through
  glow: string; // the colour it picks up on the way
  relief?: number; // fine surface grain
  pores?: boolean; // the spongy cut face of bone
  reflect?: number;
};

export function surface(s: Surface) {
  const own = {
    uDeep: { value: new Color(s.deep ?? s.colour) },
    uTip: { value: new Color(s.tip ?? s.colour) },
    uThrough: { value: s.through },
    uThroughColour: { value: new Color(s.glow) },
    uRelief: { value: s.relief ?? 0 },
    uShade: { value: 0 }, // whitening: 1 is a few shades warmer, 0 as usual
    uCut: { value: new Vector2(9, 1) }, // wipe height and which side stays
    uHole: { value: new Vector4(0, 0, 0, 0) }, // centre, and 1 = cut out / -1 = keep only inside
    uHoleSize: { value: new Vector3(1, 1, 1) },
    uSink: { value: new Vector3() }, // how far a rebuilt patch still has to rise
    uLit: { value: 0 }, // highlighted in the layers view
  };
  const m = new MeshPhysicalMaterial({
    color: s.colour,
    roughness: s.rough,
    clearcoat: s.coat ?? 0,
    clearcoatRoughness: s.coatRough ?? 0.1,
    envMapIntensity: s.reflect ?? 1,
    side: DoubleSide,
    sheen: s.tip ? 0.35 : 0,
    sheenRoughness: 0.45,
    sheenColor: new Color('#e9efff'),
  });
  m.userData.own = own;
  m.defines = {
    ...m.defines,
    ...(s.tip ? { IS_ENAMEL: 1 } : {}),
    ...(s.pores ? { HAS_PORES: 1 } : {}),
  };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shared, own);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute vec2 bake; varying vec2 vBake; varying vec3 vAt; varying vec3 vOut; uniform vec3 uSink;`,
      )
      .replace(
        '#include <begin_vertex>',
        `vec3 transformed = position - uSink; vBake = bake; vAt = transformed; vOut = normal;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vBake; varying vec3 vAt; varying vec3 vOut;
        uniform vec3 uDeep, uTip, uThroughColour, uSun, uGlow, uHoleSize; uniform vec4 uHole, uSwirl; uniform vec2 uCut, uScan;
        uniform float uThrough, uRelief, uShade, uLit; uniform vec4 uSpots[4];
        vec3 hash3(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
        float noise3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          #define H(a) hash3(i + a).x
          return mix(mix(mix(H(vec3(0,0,0)),H(vec3(1,0,0)),f.x),mix(H(vec3(0,1,0)),H(vec3(1,1,0)),f.x),f.y),
                     mix(mix(H(vec3(0,0,1)),H(vec3(1,0,1)),f.x),mix(H(vec3(0,1,1)),H(vec3(1,1,1)),f.x),f.y),f.z); }
        // Small rounded hollows, scattered evenly, with plain areas between them.
        float pore(vec2 p){ vec2 i = floor(p), f = fract(p); float d = 2.;
          for (int y=-1;y<=1;y++) for (int x=-1;x<=1;x++){ vec2 g = vec2(x,y); vec3 h = hash3(vec3(i+g,7.)); vec2 r = g + .25 + .5*h.xy - f; d = min(d, length(r) - .12 - .26 * h.z * h.z); }
          return smoothstep(-.06, .07, d); }
        float edgeLight = 0.;`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        { float over = (vAt.y - uCut.x) * uCut.y; if (over > 0.) discard; edgeLight = exp(over * 22.) * step(abs(uCut.x), 8.); }
        if (uHole.w != 0.) { float in_ = length((vAt - uHole.xyz) / uHoleSize) - 1.; if (in_ * uHole.w < 0.) discard; }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float open = vBake.x, depth = vBake.y;
        float lighten = smoothstep(.1, .95, open);
        #ifdef IS_ENAMEL
          float h = smoothstep(.0, 1.25, vAt.y);
          diffuseColor.rgb = mix(uDeep, diffuseColor.rgb, smoothstep(.0, .55, h));
          diffuseColor.rgb = mix(diffuseColor.rgb, uTip, smoothstep(.95, 1.5, vAt.y) * .75);
          // Grooves hold a touch of warmth, never grey.
          diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(.93,.84,.72), vec3(1.), .25), diffuseColor.rgb, lighten);
          diffuseColor.rgb *= 1. + .018 * sin(vAt.y * 46. + noise3(vAt * 5.) * 4.) * (1. - h) ;
          diffuseColor.rgb *= mix(vec3(1.), vec3(.985, .915, .77), uShade);
        #else
          diffuseColor.rgb = mix(uDeep, diffuseColor.rgb, lighten);
        #endif
        #ifdef HAS_PORES
          float inner = smoothstep(.5, .9, vOut.z) ;
          float rimB = smoothstep(.07, .16, min(min(1.54 - abs(vAt.x), vAt.y + 2.14), -.34 + .12 * smoothstep(.6, 1.2, abs(vAt.x)) - vAt.y));
          float holes = min(pore(vAt.xy * 6.5), mix(.45, 1., pore(vAt.xy * 14. + 4.)));
          float sponge = inner * rimB;
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(uDeep * .94, diffuseColor.rgb, holes), sponge * .6);
        #endif`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        #ifdef HAS_PORES
          vec3 bumpBy = vec3(dFdx(holes), dFdy(holes), 0.) * sponge;
          normal = normalize(normal - bumpBy * vec3(1.,1.,0.) * .55);
        #endif
        // A thinned mesh can turn a sliver of surface away at its outline: turn it back.
        { vec3 toEye = normalize(vViewPosition); float away = dot(normal, toEye); if (away < .16) normal = normalize(normal + toEye * (.16 - away)); }
        if (uRelief > 0.) { vec3 q = vAt * 26.; float n0 = noise3(q);
          vec3 g = vec3(noise3(q + vec3(.1,0,0)), noise3(q + vec3(0,.1,0)), noise3(q + vec3(0,0,.1))) - n0;
          normal = normalize(normal - mat3(viewMatrix) * g * 10. * uRelief); }`,
      )
      .replace(
        '#include <clearcoat_normal_fragment_begin>',
        `#ifdef USE_CLEARCOAT
          vec3 clearcoatNormal = normal;
        #endif`,
      )
      .replace(
        '#include <aomap_fragment>',
        `{
          #ifdef IS_ENAMEL
            float ao = mix(.55, 1., smoothstep(.05, .8, open));
          #else
            float ao = mix(.3, 1., smoothstep(.05, .9, open));
          #endif
          reflectedLight.indirectDiffuse *= ao;
          float gloss = mix(.25, 1., smoothstep(.15, .85, open));
          reflectedLight.indirectSpecular *= gloss;
          #ifdef USE_CLEARCOAT
            clearcoatSpecularIndirect *= gloss;
          #endif
        }`,
      )
      .replace(
        '#include <opaque_fragment>',
        `{
          vec3 eye = normalize(vViewPosition);
          float facing = saturate(dot(normal, eye));
          float back = pow(saturate(dot(eye, -normalize(uSun + normal * .45))), 2.5);
          float wrap = saturate((dot(normal, uSun) + .55) / 1.55);
          float thin = 1. - .6 * vBake.y;
          // Light that has travelled through, strongest at thin edges and just past the shadow line.
          outgoingLight += uThroughColour * uThrough * (back * 1.3 * thin + (wrap - saturate(dot(normal, uSun))) * .5 * open + pow(1. - facing, 3.) * .32 * open);
          #ifdef IS_ENAMEL
          float turn = atan(vAt.z, vAt.x);
          float ribbon = abs(mod(turn - uSwirl.x + (vAt.y - uSwirl.y) * 1.6 + 3.14159, 6.28318) - 3.14159);
          outgoingLight += uGlow * uSwirl.w * smoothstep(uSwirl.z, 0., ribbon) * (.35 + .65 * (1. - facing));
          outgoingLight += uGlow * uScan.y * (exp(-abs(vAt.y - uScan.x) * 38.) * .9 + exp(-max(0., vAt.y - uScan.x) * 5.) * step(uScan.x, vAt.y) * .12);
          // A point that was checked: a soft ultramarine dot that settles away.
          for (int i = 0; i < 4; i++) { float s = uSpots[i].w; if (s > 0.) { float d = distance(vAt, uSpots[i].xyz);
            float spot = 1. - smoothstep(.026, .04, d); float halo = exp(-max(0., d - .03) * 16.) * .34;
            outgoingLight = mix(outgoingLight, vec3(.145,.212,.66), max(spot, halo) * s); } }
          #endif
          outgoingLight += uGlow * edgeLight * .9;
          outgoingLight = mix(outgoingLight, outgoingLight * 1.06 + .03, max(0., uLit));
          outgoingLight = mix(outgoingLight, outgoingLight * vec3(.56,.60,.80), max(0., -uLit) * .8);
        }
        #include <opaque_fragment>`,
      );
  };
  // One program per kind of surface, whatever its colours.
  m.customProgramCacheKey = () => JSON.stringify(m.defines);
  return m;
}
export const own = (m: MeshPhysicalMaterial) =>
  m.userData.own as Record<string, IUniform> & {
    uCut: IUniform<Vector2>;
    uHole: IUniform<Vector4>;
    uHoleSize: IUniform<Vector3>;
    uSink: IUniform<Vector3>;
  };
