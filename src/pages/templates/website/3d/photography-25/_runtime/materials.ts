// Surfaces: satin nickel, black anodised metal, leatherette, ribbed rubber,
// oiled blade steel and coated glass. The leatherette and rubber relief are CC0
// scans from ambientCG (Leather037, Rubber004); the studio is Poly Haven's
// monochrome_studio_02, also CC0. _checks/textures.mjs cuts them down.
import {
  AddEquation,
  Color,
  CustomBlending,
  DoubleSide,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type MeshStandardMaterialParameters,
  OneFactor,
  OneMinusSrcAlphaFactor,
  type Texture,
  Vector2,
} from 'three';
import { grain } from './light';

export type Materials = ReturnType<typeof createMaterials>;
export type Glass = MeshPhysicalMaterial & { body: { value: number } };

export function createMaterials(
  tex: { leather: Texture; rubber: Texture },
  studio: Texture | null = null,
) {
  // Packed relief: x and y in red and green, roughness in blue.
  const packed = (m: MeshStandardMaterial, low: number, high: number) => {
    m.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `float roughnessFactor = roughness * mix(${low.toFixed(2)}, ${high.toFixed(2)}, texture2D(normalMap, vNormalMapUv).b);`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `vec3 mapN = vec3(texture2D(normalMap, vNormalMapUv).xy * 2. - 1., 0.);
          mapN.xy *= normalScale;
          mapN.z = sqrt(max(.05, 1. - dot(mapN.xy, mapN.xy)));
          normal = normalize(tbn * mapN);`,
        );
    };
    m.customProgramCacheKey = () => `packed${low}${high}`;
    return m;
  };
  const fine = grain(256);
  fine.repeat.set(3, 3);
  fine.anisotropy = 8;
  const metal = (color: string, roughness: number, extra: MeshStandardMaterialParameters = {}) =>
    new MeshStandardMaterial({
      color,
      metalness: 1,
      roughness,
      normalMap: fine,
      normalScale: new Vector2(0.045, 0.045),
      ...extra,
    });
  const nickel = metal('#dcd5ca', 0.34);
  const bright = metal('#e6dfd4', 0.2, { normalScale: new Vector2(0.015, 0.015) });
  const black = metal('#4a4644', 0.4, { metalness: 0.85 });
  const dull = metal('#0d0c0c', 0.72, { metalness: 0.2, envMapIntensity: 0.45 });
  const steel = metal('#4c4c50', 0.42, {
    metalness: 0.95,
    envMapIntensity: 0.34,
    normalScale: new Vector2(0.02, 0.02),
  });
  const brass = metal('#c9a263', 0.32);
  const leather = packed(
    new MeshStandardMaterial({
      color: '#1d1917',
      metalness: 0,
      roughness: 0.8,
      normalMap: tex.leather,
      normalScale: new Vector2(1.7, 1.7),
    }),
    0.5,
    1.05,
  );
  const rubber = packed(
    new MeshStandardMaterial({
      color: '#211f1e',
      metalness: 0,
      roughness: 0.92,
      normalMap: tex.rubber,
      normalScale: new Vector2(0.6, 0.6),
    }),
    0.7,
    1.05,
  );
  const enamel = new MeshPhysicalMaterial({
    color: '#0c0a09',
    roughness: 0.32,
    clearcoat: 0.6,
    clearcoatRoughness: 0.12,
  });
  const red = new MeshPhysicalMaterial({
    color: '#b3170f',
    roughness: 0.35,
    clearcoat: 0.8,
    clearcoatRoughness: 0.1,
  });

  // Coated optical glass. The body is black to diffuse light; what you see is
  // the coloured reflection off each coating plus the studio bent through it.
  // Alpha follows the light, so reflections stay bright over whatever is behind.
  const glasses: Glass[] = [];
  function glass(tint: string, strength = 1, swing = 0) {
    const m = new MeshPhysicalMaterial({
      color: '#000000',
      metalness: 0,
      roughness: 0.02,
      ior: 1.95,
      specularColor: new Color(tint),
      specularIntensity: strength,
      iridescence: 0.35,
      iridescenceIOR: 1.6,
      iridescenceThicknessRange: [240, 240],
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      envMapIntensity: 1.15,
    }) as Glass;
    m.body = { value: 0 };
    if (studio) {
      m.envMap = studio;
      m.envMapRotation.set(0, swing, 0);
    }
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uBody = m.body;
      shader.uniforms.uTint = { value: new Color(tint) };
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'uniform float uBody;\nuniform vec3 uTint;\nvoid main() {')
        .replace(
          '#include <opaque_fragment>',
          `#include <opaque_fragment>
          vec3 gV = normalize(vViewPosition);
          float gF = pow(1. - abs(dot(gV, normal)), 3.);
          vec3 gBent = vec3(0.);
          #ifdef ENVMAP_TYPE_CUBE_UV
            vec3 gR = refract(-gV, normal, .6);
            gR = inverseTransformDirection(gR, viewMatrix);
            gBent = textureCubeUV(envMap, envMapRotation * gR, .12).rgb;
          #endif
          float gA = uBody * mix(.3, .88, gF);
          vec3 gTint = mix(vec3(.96), uTint + .12, .5) * mix(1., .6, gF);
          // Single coatings swallow the dim walls of the studio and only send
          // back the lights, so the glass stays dark between reflections.
          float gL = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
          vec3 gS = outgoingLight * mix(.22, 1., smoothstep(.05, .3, gL)) * mix(1., .5, smoothstep(.45, 1.4, gL));
          // Ten coated surfaces add up, so each one is held below white.
          gS *= (1. + .03 * gL) / (1. + 3.4 * gL);
          vec3 gC = gS + min(gBent, vec3(.95)) * gTint * gA;
          gl_FragColor = vec4(gC, // Blending happens after encoding, so alpha follows the encoded light.
          clamp(max(gA, pow(max(gC.r, max(gC.g, gC.b)), .4545) * .92), 0., 1.));`,
        );
    };
    glasses.push(m);
    return m;
  }
  const all = [nickel, bright, black, dull, steel, brass, leather, rubber, enamel, red];
  function dispose() {
    [...all, ...glasses].forEach((m) => m.dispose());
    fine.dispose();
    tex.leather.dispose();
    tex.rubber.dispose();
  }
  return {
    nickel,
    bright,
    black,
    dull,
    steel,
    brass,
    leather,
    rubber,
    enamel,
    red,
    glass,
    glasses,
    fine,
    dispose,
  };
}
