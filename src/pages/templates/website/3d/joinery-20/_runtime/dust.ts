// A puff of sawdust where a joint closes: a small pool of soft points that
// fly out, fall and fade. Positions are in the piece's centimetres.
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  NormalBlending,
  Points,
  ShaderMaterial,
} from 'three';
import type { V3 } from './boards';

const N = 240;
const LIFE = 0.8; // seconds

export class Dust {
  points: Points;
  private pos = new Float32Array(N * 3);
  private vel = new Float32Array(N * 3);
  private life = new Float32Array(N).fill(-1);
  private next = 0;
  private alive = 0;
  private material: ShaderMaterial;

  constructor() {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(this.pos, 3));
    g.setAttribute('aLife', new BufferAttribute(this.life, 1));
    const seed = new Float32Array(N);
    for (let i = 0; i < N; i++) seed[i] = Math.random();
    g.setAttribute('aSeed', new BufferAttribute(seed, 1));
    this.material = new ShaderMaterial({
      uniforms: { uPx: { value: 4 }, uColor: { value: new Color('#e9d6b6') } },
      vertexShader: /* glsl */ `
        attribute float aLife;
        attribute float aSeed;
        uniform float uPx;
        varying float vA;
        void main() {
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
          float alive = step(0., aLife);
          gl_PointSize = alive * uPx * (.45 + aSeed * .9) * (1. - .35 * aLife);
          vA = alive * (1. - aLife) * (1. - aLife) * .85;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying float vA;
        void main() {
          float r = length(gl_PointCoord - .5);
          if (r > .5) discard;
          gl_FragColor = vec4(uColor, vA * smoothstep(.5, .15, r));
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
    });
    this.points = new Points(g, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 2;
  }

  setColour(c: Color) {
    this.material.uniforms.uColor.value.copy(c);
  }

  burst(at: V3, n = 12) {
    for (let k = 0; k < n; k++) {
      const i = this.next++ % N;
      const a = Math.random() * Math.PI * 2;
      const up = 0.3 + Math.random() * 0.9;
      const speed = 16 + Math.random() * 38;
      this.pos[i * 3] = at[0] + (Math.random() - 0.5) * 3;
      this.pos[i * 3 + 1] = at[1] + (Math.random() - 0.5) * 2;
      this.pos[i * 3 + 2] = at[2] + (Math.random() - 0.5) * 3;
      this.vel[i * 3] = Math.cos(a) * speed;
      this.vel[i * 3 + 1] = up * speed * 0.8;
      this.vel[i * 3 + 2] = Math.sin(a) * speed;
      this.life[i] = 0;
    }
    this.alive = N;
  }

  // Moves the dust on; px is screen pixels per centimetre. True while any
  // dust is still in the air.
  step(dt: number, px: number) {
    if (!this.alive) return false;
    this.material.uniforms.uPx.value = px;
    let alive = 0;
    const drag = Math.exp(-3.2 * dt);
    for (let i = 0; i < N; i++) {
      if (this.life[i] < 0) continue;
      this.life[i] += dt / LIFE;
      if (this.life[i] >= 1) {
        this.life[i] = -1;
        continue;
      }
      alive++;
      this.vel[i * 3 + 1] -= 90 * dt;
      for (let k = 0; k < 3; k++) {
        this.vel[i * 3 + k] *= drag;
        this.pos[i * 3 + k] += this.vel[i * 3 + k] * dt;
      }
      if (this.pos[i * 3 + 1] < 0.2) {
        this.pos[i * 3 + 1] = 0.2;
        this.vel[i * 3 + 1] = 0;
      }
    }
    this.alive = alive;
    const g = this.points.geometry;
    g.attributes.position.needsUpdate = true;
    g.attributes.aLife.needsUpdate = true;
    return true;
  }

  dispose() {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}
