// Falling rain, splashes and drips, all computed on the GPU from the clock.
// Every drop knows the height of whatever is under it, so none can pass
// through the roof.
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  ShaderMaterial,
  Vector3,
} from 'three';
import { cut, weather } from './surface';

export const roofShape = {
  uFlat: { value: 0 },
  uWind: { value: 0 },
  uCentre: { value: new Vector3() },
};

const LANDING = `
uniform float uTime, uRain, uFlat, uWind, uCut;
float hh(float n){ return fract(sin(n * 78.233) * 43758.5453); }
// Top surface of the model at a point on plan.
float ground(vec2 p){
  float y = -1.;
  if (abs(p.x) < 1.13 && p.y > -.8 && p.y < .98) y = 0.;
  if (uFlat > .5) {
    if (abs(p.x) < 1.03 && p.y > -.7 && p.y < .66) y = .985 - (p.y + .7) * .03;
    if (abs(p.x) < 1.05 && p.y >= .66 && p.y < .78) y = .84;
    if (abs(p.x) < 1.03 && p.y < -.6) y = 1.5;
  } else {
    if (abs(p.x) < 1.0 && p.y > -.61 && p.y < .65) { y = .765 + (.62 - p.y) * .7813; if (uCut > .5 && p.x > -.48 && p.x < -.01 && p.y > -.29 && p.y < .23) y += .05; }
    if (abs(p.x) < 1.0 && p.y > -.8 && p.y <= -.61) y = 1.7 + (p.y + .61) * .78;
    if (abs(p.x) < 1.05 && p.y >= .65 && p.y < .765) y = .655;
    if (abs(p.x - .6) < .21 && abs(p.y + .17) < .21) y = 1.95;
  }
  return y;
}`;

function quads(count: number) {
  const g = new InstancedBufferGeometry();
  g.setAttribute(
    'position',
    new Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3),
  );
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) seed[i] = i + 1;
  g.setAttribute('aSeed', new InstancedBufferAttribute(seed, 1));
  g.instanceCount = count;
  return g;
}

export function createRain(count: number) {
  const g = quads(count);
  const uniforms = { ...weather, ...roofShape, uCut: cut.on };
  const common = {
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms,
  };
  const landing = `
    float period = .85 + .7 * hh(aSeed), clock = uTime / period + hh(aSeed + 9.1);
    float cycle = floor(clock), t = fract(clock) * period, k = aSeed + cycle * 17.31;
    vec2 at = vec2((hh(k) - .5) * 4.2, (hh(k + 3.7) - .5) * 2.9 + .1);
    float floor_ = ground(at), speed = 5.2, drop = (3. - floor_) / speed;
    float shown = step(hh(aSeed + 4.4), uRain);`;
  const streaks = new Mesh(
    g,
    new ShaderMaterial({
      ...common,
      vertexShader: `attribute float aSeed; varying vec2 vQ; varying float vA; ${LANDING}
        void main(){ ${landing}
          float len = .1 + .09 * hh(aSeed + 2.2);
          float tail = floor_ + max(0., (drop - t)) * speed;
          vec3 dir = normalize(vec3(uWind * .35, 1., 0.));
          vec3 base = vec3(at.x, floor_, at.y) + dir * (tail - floor_);
          vec3 eye = normalize(cameraPosition - base);
          vec3 side = normalize(cross(dir, eye));
          vec3 p = base + dir * position.y * len + side * position.x * (.003 + .003 * hh(aSeed + 1.));
          vQ = position.xy; vA = shown * step(t, drop) * step(-.5, floor_ + step(1.2, tail) * 2.);
          vA *= smoothstep(3., 2.3, tail) * smoothstep(2.1, 1.5, abs(at.x));
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
          if (vA < .01) gl_Position = vec4(2., 2., 2., 1.);
        }`,
      fragmentShader: `varying vec2 vQ; varying float vA;
        void main(){
          float x = abs(vQ.x) * 2.;
          float a = (1. - x * x) * smoothstep(0., .12, vQ.y) * pow(1. - vQ.y, .8);
          // Bright core, darker rim: a drop bends the sky, so it reads as water.
          vec3 c = mix(vec3(.93, .97, .98), vec3(.34, .42, .46), smoothstep(.45, 1., x));
          gl_FragColor = vec4(c, a * vA * .74);
        }`,
    }),
  );
  const splashes = new Mesh(
    g,
    new ShaderMaterial({
      ...common,
      vertexShader: `attribute float aSeed; varying vec2 vQ; varying float vA; varying float vS; ${LANDING}
        void main(){ ${landing}
          float age = (t - drop) / .2; vS = aSeed;
          vec3 base = vec3(at.x, floor_ + .003, at.y);
          vec3 eye = normalize(cameraPosition - base), side = normalize(cross(vec3(0., 1., 0.), eye));
          float size = .03 + .018 * hh(aSeed + 5.);
          vec3 p = base + side * position.x * size * (.5 + age) + vec3(0., 1., 0.) * position.y * size * .75;
          vQ = vec2(position.x * 2., position.y); vA = age;
          gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
          if (age < 0. || age > 1. || floor_ < -.5 || shown < .5) gl_Position = vec4(2., 2., 2., 1.);
        }`,
      fragmentShader: `varying vec2 vQ; varying float vA; varying float vS;
        void main(){
          float a = 0.;
          for (int i = 0; i < 5; i++) {
            float f = float(i) / 4. * 2. - 1., r = fract(sin(vS * 3.1 + f * 91.7) * 4375.5);
            float up = (.5 + .5 * r) * 3.4 * vA * (1. - vA);
            vec2 d = vQ - vec2(f * (.25 + .7 * vA) , up * (1. - .45 * abs(f)));
            a += smoothstep(.13, .03, length(d * vec2(1., .9)));
          }
          a += smoothstep(.12, .0, abs(vQ.y - .04)) * (1. - abs(vQ.x)) * (1. - vA) * .7;
          gl_FragColor = vec4(vec3(.9, .95, .97), min(1., a) * (1. - vA * vA) * .75);
        }`,
    }),
  );
  for (const m of [streaks, splashes]) {
    m.frustumCulled = false;
    m.renderOrder = 5;
  }
  return { streaks, splashes, geometry: g as BufferGeometry };
}

// Drops that fall from one fixed point to another: eaves into gutter, a leak
// into the bucket, spray at the foot of the downpipe.
export type Drip = {
  from: [number, number, number];
  to: number;
  every: number;
  size?: number;
  throw?: [number, number];
};
export function createDrips(list: Drip[]) {
  const g = quads(list.length);
  const a = new Float32Array(list.length * 4),
    b = new Float32Array(list.length * 4);
  list.forEach((d, i) => {
    a.set([...d.from, d.to], i * 4);
    b.set([d.every, d.size ?? 0.007, ...(d.throw ?? [0, 0])], i * 4);
  });
  g.setAttribute('aA', new InstancedBufferAttribute(a, 4));
  g.setAttribute('aB', new InstancedBufferAttribute(b, 4));
  const amount = { value: 0 },
    shift = { value: new Vector3() };
  const mesh = new Mesh(
    g,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: { ...weather, uOn: amount, uShift: shift },
      vertexShader: `attribute float aSeed; attribute vec4 aA; attribute vec4 aB;
        uniform float uTime, uOn; uniform vec3 uShift; varying vec2 vQ;
        float hh(float n){ return fract(sin(n * 78.233) * 43758.5453); }
        void main(){
          float c = uTime / aB.x + hh(aSeed), t = fract(c) * aB.x, k = aSeed + floor(c) * 3.1;
          float hang = aB.z == 0. && aB.w == 0. ? min(.35, aB.x * .4) : 0., f = max(0., t - hang);
          float swell = hang > 0. ? smoothstep(0., hang, t) : 1.;
          vec3 v = vec3(aB.z * (hh(k) - .5) * 2., aB.w * (.4 + .6 * hh(k + 1.)), aB.w * hh(k + 2.) * .5);
          vec3 p = aA.xyz + uShift + v * f; p.y -= 4.9 * f * f;
          float speed = abs(v.y - 9.8 * f), size = aB.y * swell, len = size * (1.3 + min(2.6, speed * 1.2));
          vec3 eye = normalize(cameraPosition - p), side = normalize(cross(vec3(0., 1., 0.), eye));
          vec3 q = p + side * position.x * size + vec3(0., 1., 0.) * (position.y - .5) * len;
          vQ = vec2(position.x * 2., position.y * 2. - 1.);
          gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.);
          if (p.y < aA.w + uShift.y || uOn < .5) gl_Position = vec4(2., 2., 2., 1.);
        }`,
      fragmentShader: `varying vec2 vQ;
        void main(){
          float r = dot(vQ, vQ); if (r > 1.) discard;
          vec3 c = mix(vec3(.96, .99, 1.), vec3(.3, .38, .42), smoothstep(.15, 1., r + vQ.x * .25));
          gl_FragColor = vec4(c, .9 * (1. - r * r * .5));
        }`,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 6;
  return { mesh, on: amount, shift };
}
