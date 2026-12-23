// The coat. Layered shells (one mesh drawn many times, each a little further
// out) with every hair looked up in a tileable 3D noise volume made in code.
// Looking hairs up by their root on the skin means no UVs, seams or stretching.
import {
  Color,
  Data3DTexture,
  GLSL3,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix3,
  RepeatWrapping,
  RGBAFormat,
  RGFormat,
  ShaderMaterial,
  UnsignedByteType,
  Vector2,
  Vector3,
  CustomBlending,
  DoubleSide,
  OneFactor,
  OneMinusSrcAlphaFactor,
} from 'three';

import { CLUMP_CELLS, CLUMP_SIZE, STRAND_CELLS, STRAND_SIZE } from './volumes';

export type Volumes = { strands: Uint8Array<ArrayBuffer>; clumps: Uint8Array<ArrayBuffer> };
export type CoatType = 'smooth' | 'double' | 'curly' | 'wiry';
export type ColourId = 'oat' | 'ginger' | 'cocoa' | 'soot' | 'pewter' | 'patches';

// Pairs are [scruffy, groomed].
type Coat = {
  length: [number, number];
  clump: [number, number]; // how far tips gather into tufts
  lean: [number, number]; // how flat the hair lies
  neat: [number, number]; // how level the tips are
  bump: [number, number]; // tufts and curls standing up as little mounds
  ragged: [number, number];
  tuft: number; // tufts per unit
  strand: number; // hairs per unit
  curl: number;
  gloss: number;
  loose: number; // share of guard hairs shown
};
export const COATS: Record<CoatType, Coat> = {
  smooth: {
    length: [0.15, 0.06],
    clump: [0.55, 0.1],
    lean: [0.9, 1.1],
    neat: [0.2, 0.9],
    bump: [0.35, 0.04],
    ragged: [0.7, 0.05],
    tuft: 9,
    strand: 58,
    curl: 0,
    gloss: 0.5,
    loose: 0.75,
  },
  double: {
    length: [0.36, 0.2],
    clump: [0.72, 0.34],
    lean: [0.72, 0.42],
    neat: [0.05, 0.55],
    bump: [0.45, 0.16],
    ragged: [0.85, 0.16],
    tuft: 6.2,
    strand: 50,
    curl: 0,
    gloss: 0.25,
    loose: 1,
  },
  curly: {
    length: [0.34, 0.17],
    clump: [0.72, 0.5],
    lean: [0.42, 0.08],
    neat: [0.1, 0.65],
    bump: [0.62, 0.72],
    ragged: [0.7, 0.12],
    tuft: 7.6,
    strand: 46,
    curl: 3.4,
    gloss: 0.18,
    loose: 0.4,
  },
  wiry: {
    length: [0.36, 0.13],
    clump: [0.6, 0.42],
    lean: [0.55, 0.62],
    neat: [0, 0.2],
    bump: [0.4, 0.2],
    ragged: [1, 0.45],
    tuft: 8.5,
    strand: 36,
    curl: 0.5,
    gloss: 0.3,
    loose: 1,
  },
};
// Main and second colour. Only "patches" keeps them far apart.
export const COLOURS: Record<
  ColourId,
  { label: string; main: string; second: string; skin: string }
> = {
  oat: { label: 'Oat', main: '#e2cfb0', second: '#b98e62', skin: '#9c7a5a' },
  ginger: { label: 'Ginger biscuit', main: '#bd8d60', second: '#925a35', skin: '#7a4a2c' },
  cocoa: { label: 'Cocoa', main: '#72543f', second: '#4d3527', skin: '#3f2417' },
  soot: { label: 'Soot', main: '#524c4d', second: '#38343a', skin: '#1c1a1a' },
  pewter: { label: 'Pewter', main: '#a3a2a1', second: '#6f7075', skin: '#5b5a5d' },
  patches: { label: 'Patches', main: '#eee4d3', second: '#9c6440', skin: '#b08f76' },
};

function volume(
  data: Uint8Array<ArrayBuffer>,
  size: number,
  format: typeof RGFormat | typeof RGBAFormat,
) {
  const t = new Data3DTexture(data, size, size, size);
  t.format = format;
  t.type = UnsignedByteType;
  t.wrapS = t.wrapT = t.wrapR = RepeatWrapping;
  t.magFilter = t.minFilter = LinearFilter;
  // Hairs thin out with distance; tufts are big enough not to need it.
  if (format === RGFormat) {
    t.minFilter = LinearMipmapLinearFilter;
    t.generateMipmaps = true;
  }
  t.needsUpdate = true;
  return t;
}

// Shared by the coat and the bubbles, so both move with the dog.
export const MOVE_GLSL = /* glsl */ `
  uniform mat3 uHead; uniform vec3 uHeadAt; uniform vec3 uEarAt; uniform vec2 uEar;
  uniform vec3 uTailAt; uniform float uTail; uniform float uBreath; uniform float uShake; uniform float uClock; uniform float uBodyY;
  vec3 spin(vec3 p, vec3 axis, float a){ float c = cos(a), s = sin(a); return p*c + cross(axis,p)*s + axis*dot(axis,p)*(1.-c); }
  // Ears, tail, head, breath, then the big shake. w = 1 moves points, 0 turns directions.
  vec3 move(vec3 p, vec3 rest, vec3 bone, float w){
    float side = sign(rest.x);
    vec3 ear = vec3(uEarAt.x*side, uEarAt.yz) * w;
    float ea = side > 0. ? uEar.x : uEar.y;
    p = ear + spin(p - ear, vec3(0.,0.,1.), side*ea*bone.y);
    p = uTailAt*w + spin(p - uTailAt*w, normalize(vec3(0.,.45,.9)), uTail*bone.z);
    vec3 h = uHeadAt*w + uHead*(p - uHeadAt*w);
    p = mix(p, h, bone.x);
    float belly = (1.-bone.x)*(1.-bone.z)*smoothstep(uBodyY-.5, uBodyY, rest.y);
    p.xy += w * vec2(rest.x, rest.y-uBodyY) * uBreath * belly;
    float loose = smoothstep(.15, uBodyY+.1, rest.y) * (1. + bone.y*.9 + bone.z*.6);
    float a = uShake * sin(uClock*36. - rest.z*2.4 - bone.y*1.1) * loose;
    vec3 c = vec3(0., uBodyY, 0.)*w;
    return c + spin(p - c, vec3(0.,0.,1.), a);
  }
`;
export function moveUniforms() {
  return {
    uHead: { value: new Matrix3() },
    uHeadAt: { value: new Vector3() },
    uEarAt: { value: new Vector3() },
    uEar: { value: new Vector2() },
    uTailAt: { value: new Vector3() },
    uTail: { value: 0 },
    uBreath: { value: 0 },
    uShake: { value: 0 },
    uClock: { value: 0 },
    uBodyY: { value: 1 },
  };
}
export type MoveUniforms = ReturnType<typeof moveUniforms>;

// How long and which way the coat grows at one point: shells and loose hairs
// both use this, so the trim, the bath and the dryer shape them together.
const GROW_GLSL = /* glsl */ `
  uniform float uTrim, uWet, uFluff, uWind, uCover, uFoam, uTidy, uFeet; uniform vec3 uFaceAt, uRearAt; uniform vec2 uLength, uLean, uRagged, uSpan;
  float cutAt(vec3 root, float uneven){
    float along = (root.z - uSpan.x) / (uSpan.y - uSpan.x);
    float cut = 1. - smoothstep(uTrim - .02, uTrim + .02, along + (uneven-.5)*.03);
    if (uTidy > 0.) {
      // A tidy-up only touches the face, the feet and the bottom.
      float zone = max(1. - smoothstep(.42, .6, distance(root, uFaceAt)), 1. - smoothstep(.26, .4, root.y));
      zone = max(zone, 1. - smoothstep(.3, .46, distance(root, uRearAt)));
      cut *= mix(1., zone, uTidy);
    }
    // Feather held back out of the way while the nails are done.
    return max(cut, uFeet * (1. - smoothstep(.45, .95, root.y)));
  }
  float lengthAt(vec4 info, float cover, float cut){
    vec2 ragged = 1. + (info.w - .5) * 1.7 * uRagged * vec2(1.-.45*uFluff, 1.);
    float len = info.x * mix(uLength.x*ragged.x, uLength.y*ragged.y, cut);
    len *= mix(1., .62, uWet) * (1. + .16*uFluff*(1.-cut*.75)) * (1. + .08*uFoam);
    return max(len * mix(1., .08, cover*uCover), .004);
  }
  vec3 lieAt(vec3 root, vec3 flow, float cut){
    vec3 lie = flow*(mix(uLean.x, uLean.y, cut) * (1. - .38*uFluff*(1.-cut)) + uWet*.55) + vec3(0.,-.35*uWet,0.);
    float gust = sin(uClock*17. + root.y*7. + root.z*5.) * .5 + sin(uClock*29. + root.x*11.)*.3;
    lie *= 1. - .7*uFoam;
    return lie + (flow*.5 + vec3(.2,.5,-.4)) * uWind * (gust+.45);
  }
`;
const LIGHT_GLSL = /* glsl */ `
  uniform vec3 uSH[9]; uniform vec3 uKey, uFocus; uniform float uGloss, uWarm, uFocusAmount;
  vec3 light(vec3 n){
    return max(vec3(0.), uSH[0]*.886227 + 2.*.511664*(uSH[1]*n.y + uSH[2]*n.z + uSH[3]*n.x)
      + 2.*.429043*(uSH[4]*n.x*n.y + uSH[5]*n.y*n.z + uSH[7]*n.x*n.z)
      + uSH[6]*(.743125*n.z*n.z - .247708) + uSH[8]*.429043*(n.x*n.x - n.y*n.y));
  }
  // N: tuft normal, S: skin normal, B: open sky, T: hair, h: how far up the hair.
  vec3 lit(vec3 base, float deep, vec3 N, vec3 S, vec3 B, vec3 T, vec3 V, float ao, float h, float hair, float wet, vec3 root){
    vec3 sky = normalize(mix(N, B, .4));
    float wrap = clamp((dot(N,uKey) + .34)/1.34, 0., 1.); wrap *= wrap;
    float open = smoothstep(.15,.85, ao + .25*dot(B,uKey));
    vec3 l = light(sky)*mix(.18,1.,ao)*.62 + vec3(1.,.975,.935)*wrap*open*1.32;
    l += vec3(1.,.72,.42)*uWarm*.3*clamp(N.x*.4+N.y*.5+.4,0.,1.);
    vec3 col = base*l*deep;
    vec3 hv = normalize(uKey + V);
    float sheen = pow(sqrt(max(0.,1.-pow(dot(T,hv),2.))), mix(34.,90.,wet));
    col += (base*.6+.4)*sheen*(uGloss*.26 + wet*.6)*h*open*(.4+hair);
    float rim = pow(1.-clamp(dot(S,V),0.,1.), 2.6);
    col += (base*.85+.08)*rim*h*.4*light(-V*.3+vec3(0.,.8,0.))*mix(.3,1.,ao);
    if (uFocusAmount > 0.) col *= mix(1., mix(.55, 1.12, exp(-3.2*max(0., distance(vec3(abs(root.x),root.yz),uFocus)-.25))), uFocusAmount);
    return col;
  }
`;

export function createFur(move: MoveUniforms, sh: Vector3[], steps: number, noise: Volumes) {
  const strands = volume(noise.strands, STRAND_SIZE, RGFormat),
    clumps = volume(noise.clumps, CLUMP_SIZE, RGBAFormat);
  const pair = () => ({ value: new Vector2() });
  const uniforms = {
    ...move,
    uStrands: { value: strands },
    uClumps: { value: clumps },
    uSH: { value: sh },
    uShells: { value: 16 },
    uLength: pair(),
    uClump: pair(),
    uLean: pair(),
    uNeat: pair(),
    uBump: pair(),
    uRagged: pair(),
    uTuft: { value: 6 },
    uStrand: { value: 40 },
    uCurl: { value: 0 },
    uGloss: { value: 0.2 },
    uMain: { value: new Color() },
    uSecond: { value: new Color() },
    uSkin: { value: new Color() },
    uTrim: { value: -0.2 },
    uSpan: { value: new Vector2(-1, 1) },
    uWet: { value: 0 },
    uFoam: { value: 0 },
    uFluff: { value: 0 },
    uWind: { value: 0 },
    uWarm: { value: 0 },
    uCover: { value: 0 },
    uTidy: { value: 0 },
    uFeet: { value: 0 },
    uFaceAt: { value: new Vector3() },
    uRearAt: { value: new Vector3() },
    uKey: { value: new Vector3(-0.55, 0.75, 0.62).normalize() },
    uFocus: { value: new Vector3() },
    uFocusAmount: { value: 0 },
  };
  const material = new ShaderMaterial({
    glslVersion: GLSL3,
    uniforms,
    transparent: true,
    depthWrite: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    defines: { STEPS: steps },
    vertexShader: /* glsl */ `
      in vec3 aFlow; in vec3 aBent; in vec3 aBone; in vec4 aInfo; in float aCover;
      uniform float uShells;
      out vec3 vRoot, vN, vFlow, vNw, vBent, vEye, vEyeW; out vec4 vInfo; out float vH, vLen, vCut;
      ${MOVE_GLSL} ${GROW_GLSL}
      void main(){
        // Shells sit closer together towards the tips, where gaps would show.
        vH = pow(float(gl_InstanceID) / uShells, .85);
        vCut = cutAt(position, aInfo.w);
        vLen = lengthAt(aInfo, aCover, vCut);
        vec3 lie = lieAt(position, aFlow, vCut);
        vec3 p = position + normal*vH*vLen + lie*vH*vH*vLen;
        p.y = max(p.y, .012);
        p = move(p, position, aBone, 1.);
        vec4 world = modelMatrix * vec4(p,1.);
        mat3 turn = mat3(modelMatrix);
        vNw = normalize(turn * move(normal, position, aBone, 0.));
        vBent = normalize(turn * move(aBent, position, aBone, 0.));
        vEyeW = world.xyz - cameraPosition;
        vec3 e = normalize(vEyeW) * turn;
        vEye = mix(e, e * uHead, aBone.x);
        vRoot = position; vN = normal; vFlow = lie; vInfo = aInfo;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: /* glsl */ `
      precision highp float; precision highp sampler3D;
      in vec3 vRoot, vN, vFlow, vNw, vBent, vEye, vEyeW; in vec4 vInfo; in float vH, vLen, vCut;
      uniform sampler3D uStrands, uClumps;
      uniform float uShells, uTuft, uStrand, uCurl, uWet, uFoam, uFluff;
      uniform vec2 uClump, uNeat, uBump, uRagged; uniform vec3 uMain, uSecond, uSkin;
      uniform mat4 modelMatrix;
      ${LIGHT_GLSL}
      float foamHere; float froth = 0.;
      // How tall the hair rooted near q stands; also which tuft and hair it is.
      float hairAt(vec3 q, float h, vec3 n, out vec3 away, out float tuftId, out float hairId, out float swirl){
        vec4 c = texture(uClumps, q*uTuft/${CLUMP_CELLS.toFixed(1)});
        vec3 toC = (c.xyz*255. - 127.5)/100.;
        toC -= n*dot(toC,n)*.6;
        away = -toC; tuftId = c.a;
        float d = length(toC);
        float gather = clamp(mix(uClump.x,uClump.y,vCut) + uWet*.45 - uFluff*(1.-vCut)*.5, 0., .9)*(1.-foamHere);
        float k = gather*h;
        vec3 off = -toC / uTuft;
        float turn = uCurl*(h*1.4+.2)*(c.a>.5?1.:-1.);
        vec3 r = off/(1.-k);
        r = r*cos(turn) + cross(n,r)*sin(turn) + n*dot(n,r)*(1.-cos(turn));
        vec2 s = texture(uStrands, (q - off + r)*uStrand*mix(.8,1.,vCut)/${STRAND_CELLS.toFixed(1)}).rg;
        hairId = s.g;
        float neat = mix(uNeat.x,uNeat.y,vCut);
        float H = mix(s.r*1.12, smoothstep(.02,.55,s.r), neat);
        float bump = mix(uBump.x,uBump.y,vCut) + uWet*.25 + foamHere*.5;
        H *= mix(1., clamp(1.18 - d*d*1.5, .12, 1.), min(bump,1.05));
        H *= 1. + (c.a-.55)*.9*mix(uRagged.x,uRagged.y,vCut);
        if (foamHere > 0.) {
          froth = max(texture(uStrands, q*.62).r, texture(uStrands, q*1.15 + .37).r*.82);
          H = mix(H, .34 + .3*(1.-d*d*1.1) + .42*froth, foamHere);
        }
        vec3 t = normalize(cross(n, vec3(.31,.2,.93)));
        float ang = atan(dot(off, cross(n,t)), dot(off,t));
        swirl = sin(d*15. + ang*(c.a>.5?1.:-1.) + c.a*20. + h*3.);
        return H;
      }
      void main(){
        vec3 n = normalize(vN), e = normalize(vEye);
        float suds = texture(uClumps, vRoot*.42).a*.35 + vInfo.w*.65;
        foamHere = smoothstep(.0,.1, uFoam*(.42 + .4*n.y + .12*smoothstep(.4,1.8,vRoot.y)) - suds*.62 - .04) * smoothstep(.35,.8,vInfo.x);
        float into = max(.12, -dot(e,n));
        vec3 side = e + n*into;
        // March the gap behind this shell, so edges read as hair, not layers.
        float reach = min(vLen/uShells/into, 3.4/uStrand);
        float H = 0., h = vH, id = 0., hair = 0., swirl = 0.; vec3 away = vec3(0.);
        if (vH > 0.) {
          float best = -1.; vec3 first = vec3(0.);
          for (int i = 0; i < STEPS; i++){
            float t = float(i)/float(STEPS);
            float hi = max(0., vH - into*reach*t/vLen);
            vec3 a; float ti, si, w;
            float Hi = hairAt(vRoot + side*reach*t + vFlow*(vH*vH - hi*hi)*vLen, hi, n, a, ti, si, w);
            if (i == 0) first = a;
            if (Hi - hi > best){ best = Hi - hi; H = Hi; h = hi; away = a; id = ti; hair = si; swirl = w; }
            if (best > .1) break;
          }
          away = mix(away, first, step(.5, foamHere));
        } else H = hairAt(vRoot, 0., n, away, id, hair, swirl);
        float alpha = vH == 0. ? 1. : smoothstep(-.12*foamHere, mix(.1 + h*.05, .0, foamHere), H - h);
        if (alpha < .06) discard;
        h = mix(h, .7, foamHere);

        float curly = smoothstep(1.,3.,uCurl);
        float bump = mix(uBump.x,uBump.y,vCut);
        vec3 N = normalize(normalize(vNw) + mat3(modelMatrix)*away*(.35 + bump*.9 + foamHere*.5)*mix(.5,1.,h));
        vec3 V = -normalize(vEyeW);
        vec3 base = mix(uMain, uSecond, vInfo.z);
        // Every tuft and every hair is a slightly different shade.
        base *= mix(.82, 1.14, id) * mix(.8, 1.13, hair);
        base = mix(base, base*base*.8 + base*.3, .3*(1.-h));
        float deep = mix(mix(.34,.62,uNeat.y*vCut), 1.08, pow(smoothstep(0.,.85,h/max(H,.35)), .8));
        deep *= mix(1., mix(.78,1.12, swirl*.5+.5), curly*(.45+.55*h));
        float gather = mix(uClump.x,uClump.y,vCut)*(1.-.6*uFluff*(1.-vCut)) + uWet*.3;
        deep *= mix(1., smoothstep(1.05,.2,length(away)), clamp(gather*.72,0.,.75));
        base = mix(base, base*base*.55 + base*.12, uWet*(1.-foamHere));
        if (foamHere > 0.) {
          base = mix(base, vec3(.78,.81,.785)*mix(.8,1.06,smoothstep(.15,.8,froth)), foamHere);
          deep = mix(deep, mix(.84,1., smoothstep(1.,.2,length(away))), foamHere);
        }
        base = mix(mix(uSkin,base,.45), base, smoothstep(.02,.2, h + foamHere + smoothstep(.45,.1,vInfo.x)));
        deep = mix(max(deep,.8), deep, smoothstep(.1,.5,vInfo.x));
        vec3 S = normalize(vNw), T = normalize(S + mat3(modelMatrix)*vFlow*h*1.4);
        vec3 col = lit(base, deep, N, S, vBent, T, V, vInfo.y, h, hair, uWet*(1.-foamHere), vRoot);
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb*alpha, alpha);
      }`.replace(/out vec4 outColour;/, ''),
  });
  // three.js names the GLSL3 output itself only for GLSL1-style shaders.
  material.fragmentShader = material.fragmentShader.replace(
    'precision highp float; precision highp sampler3D;',
    'precision highp sampler3D;\nlayout(location = 0) out highp vec4 furColour;\n#define gl_FragColor furColour',
  );
  // Loose guard hairs: real tapered blades that break up the outline.
  const hairs = new ShaderMaterial({
    uniforms: { ...uniforms, uHairs: { value: 1 } },
    side: DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec3 iRoot, iNormal, iFlow, iBent, iBone; attribute vec4 iInfo, iSeed; attribute float iCover; attribute vec3 iOff;
      uniform float uHairs, uCurl; uniform vec3 uMain, uSecond;
      varying vec3 vNw, vBent, vT, vEyeW, vBase, vRoot; varying float vH, vAo, vHair, vFoam;
      ${MOVE_GLSL} ${GROW_GLSL}
      void main(){
        float t = position.y;
        float cut = cutAt(iRoot, iInfo.w);
        float len = lengthAt(iInfo, iCover, cut) * mix(mix(.62,.98,iSeed.x), mix(.68,1.04,iSeed.x), cut);
        // Long loose hair hangs; short hair stands.
        vec3 lie = lieAt(iRoot, iFlow, cut) + (iSeed.yzw - .5) * mix(.6, .3, cut);
        lie += (iFlow*.35 + vec3(0.,-.55,0.)) * smoothstep(.12,.4,len) * (1.-.4*uWind);
        vec3 p = iRoot + iNormal*t*len + lie*t*t*len;
        vec3 along = normalize(iNormal + lie*2.*t);
        // Hairs in one lock start apart and finish together.
        p += iOff*(1.-t*.9);
        // Curls and waves.
        float w = t*(6. + uCurl*2.4) + iSeed.y*20.;
        vec3 a = normalize(cross(along, vec3(.3,.2,.9))), b = cross(along, a);
        p += (a*sin(w) + b*cos(w)) * t * (.022 + .012*uCurl) * smoothstep(.03,.2,len);
        p.y = max(p.y, .012);
        p = move(p, iRoot, iBone, 1.);
        vec4 world = modelMatrix*vec4(p,1.);
        mat3 turn = mat3(modelMatrix);
        vEyeW = world.xyz - cameraPosition;
        vT = normalize(turn*move(along, iRoot, iBone, 0.));
        vNw = normalize(turn*move(iNormal, iRoot, iBone, 0.));
        vBent = normalize(turn*move(iBent, iRoot, iBone, 0.));
        vFoam = uFoam*smoothstep(-.6,.05,iNormal.y);
        float wide = .0062 * (1.-.9*vFoam) * (1.-t*t*.92) * mix(.75,1.25,iSeed.z) * step(iSeed.w, uHairs) * smoothstep(.025,.07,len);
        world.xyz += normalize(cross(vT, vEyeW)) * position.x * wide;
        vH = t; vAo = iInfo.y; vHair = iSeed.x; vRoot = iRoot;
        vBase = mix(uMain, uSecond, iInfo.z) * mix(.86,1.12,iSeed.y)*mix(.92,1.08,iSeed.x);
        gl_Position = projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vNw, vBent, vT, vEyeW, vBase, vRoot; varying float vH, vAo, vHair, vFoam; uniform float uWet;
      ${LIGHT_GLSL}
      void main(){
        vec3 S = normalize(vNw), V = -normalize(vEyeW);
        vec3 base = mix(vBase, vBase*vBase*.55 + vBase*.12, uWet*(1.-vFoam));
        base = mix(base, vec3(.76,.79,.765), vFoam*.9);
        vec3 col = lit(base, mix(.6, 1.02, smoothstep(0.,.8,vH)), S, S, vBent, normalize(vT), V, vAo, vH, vHair, uWet*(1.-vFoam), vRoot);
        gl_FragColor = vec4(col, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  for (const k in uniforms) hairs.uniforms[k] = uniforms[k as keyof typeof uniforms];

  let coat = COATS.double,
    tangle = 1,
    paint = [new Color(), new Color(), new Color()];
  return {
    material,
    hairs,
    uniforms,
    // `knots`: 0 tidy, 1 a bit tangled, 2 very knotted.
    setCoat(type: CoatType, knots = 1) {
      coat = COATS[type];
      tangle = knots;
      // Bad knots pull the hair into fewer, bigger lumps.
      uniforms.uTuft.value = coat.tuft * (knots > 1 ? (coat.curl > 1 ? 0.86 : 0.6) : 1);
      uniforms.uStrand.value = coat.strand;
      uniforms.uCurl.value = coat.curl;
      uniforms.uGloss.value = coat.gloss;
      hairs.uniforms.uHairs.value = coat.loose;
    },
    // Run every frame: brushing takes the tangles out, de-shedding thins the
    // coat, and `grown` shrinks it for a moment while one coat becomes another.
    brush(brushed: number, shed: number, grown: number) {
      const k = tangle * (1 - Math.max(brushed, shed)),
        bad = Math.max(0, k - 1),
        kind = 1 - Math.min(1, k); // how far to tidy
      const put = (
        u: { value: Vector2 },
        [rough, neat]: [number, number],
        worst: number,
        scale = 1,
      ) =>
        u.value.set(
          (rough + (neat - rough) * 0.5 * kind + (worst - rough) * bad) * scale,
          neat * scale,
        );
      put(uniforms.uLength, coat.length, coat.length[0] * 0.92, grown);
      uniforms.uLength.value.x *= 1 - 0.2 * shed;
      put(uniforms.uClump, coat.clump, 0.9);
      put(uniforms.uLean, coat.lean, coat.lean[0]);
      put(uniforms.uNeat, coat.neat, 0);
      put(uniforms.uBump, coat.bump, 1.15);
      put(uniforms.uRagged, coat.ragged, 1);
    },
    get length() {
      return coat.length;
    },
    setColour(id: ColourId) {
      const c = COLOURS[id];
      paint = [new Color(c.main), new Color(c.second), new Color(c.skin)];
    },
    // One colour washes into the next.
    dye(amount: number) {
      [uniforms.uMain, uniforms.uSecond, uniforms.uSkin].forEach((u, i) =>
        u.value.lerp(paint[i], amount),
      );
    },
    dispose() {
      strands.dispose();
      clumps.dispose();
      material.dispose();
      hairs.dispose();
    },
  };
}
