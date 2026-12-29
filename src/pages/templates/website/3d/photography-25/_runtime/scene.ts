// One camera on a plinth. The camera turns, the studio stays still, so the
// strip lights slide across the metal and glass the way they do on a turntable.
import {
  CanvasTexture,
  DirectionalLight,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  NoColorSpace,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  ShaderMaterial,
  SpotLight,
  Texture,
  Vector3,
  Vector4,
  WebGLRenderer,
} from 'three';
import { createBody, MOUNT } from './body';
import { createLens, unitIds, type LensId, type UnitId } from './lens';
import { loadStudio, loadTexture } from './light';
import { grade, saturation, type LookId } from './looks';
import { createMaterials } from './materials';
import { circle, setDetail, sweep } from './shape';

const smooth = (t: number) => ((t = Math.min(1, Math.max(0, t))), t * t * (3 - 2 * t));
export const NAME_FONT = "700 {}px 'Imbue', Georgia, serif";

export async function createCameraScene(
  canvas: HTMLCanvasElement,
  {
    base,
    mobile,
    plinth: plinthColour = '#2a211d',
  }: { base: string; mobile: boolean; plinth?: string },
) {
  setDetail(mobile ? 0.6 : 1);
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const camera = new PerspectiveCamera(17, 1, 10, 200);

  const studio = await loadStudio(base + 'tex/light.webp');
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(studio).texture;
  scene.environmentIntensity = 0.8;
  studio.dispose();
  pmrem.dispose();

  // Softbox above left, with a cooler, weaker kicker behind to draw the edges.
  const key = new SpotLight('#fff1df', 5200, 0, 0.42, 1, 2);
  key.position.set(-16, 25, 26);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(mobile ? 1024 : 2048);
  key.shadow.camera.near = 20;
  key.shadow.camera.far = 70;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 6;
  const kick = new DirectionalLight('#dbe6f2', 1.3);
  kick.position.set(18, 9, -16);
  const rim = new DirectionalLight('#ffe3c8', 1.5);
  rim.position.set(-22, 12, -12);
  // Safelight glow that picks out one part of the exploded lens.
  const glow = new PointLight('#ff3a26', 0, 9, 1.2);
  scene.add(key, key.target, kick, rim, glow);

  const anisotropy = Math.min(mobile ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
  const [leather, rubber] = await Promise.all([
    loadTexture(base + 'tex/leather-n.webp', false, [1, 1], anisotropy),
    loadTexture(base + 'tex/rubber-n.webp', false, [1, 1], anisotropy),
  ]);
  const m = createMaterials({ leather, rubber }, scene.environment);

  const turn = new Group(); // the camera, on its turntable
  scene.add(turn);
  const body = createBody(m);
  turn.add(body.root);
  const nose = new Group();
  nose.position.set(MOUNT.x, MOUNT.y, MOUNT.z);
  turn.add(nose);
  let lens = createLens('portrait', m);
  nose.add(lens.root);

  // Plinth: one turned disc, plus a soft contact shadow.
  const plinth = new Group();
  scene.add(plinth);
  const stone = new MeshStandardMaterial({
    color: plinthColour,
    roughness: 0.62,
    normalMap: m.fine,
  });
  stone.normalScale.set(0.12, 0.12);
  const disc = new Mesh(
    sweep(
      circle(160),
      [
        [8.8, -5.75],
        [8.8, -4.57, 0.1],
        [6, -4.57],
      ],
      { axis: 'y', cap: 'end', steps: 6 },
    ),
    stone,
  );
  disc.receiveShadow = true;
  plinth.add(disc);
  const soft = document.createElement('canvas');
  soft.width = 256;
  soft.height = 128;
  const sc = soft.getContext('2d')!;
  sc.filter = 'blur(12px)';
  sc.fillStyle = 'rgba(0,0,0,.95)';
  sc.beginPath();
  sc.roundRect(34, 38, 188, 52, 24);
  sc.roundRect(36, 60, 46, 46, 18);
  sc.fill();
  const contact = new Mesh(
    new PlaneGeometry(18.6, 9.3),
    new MeshBasicMaterial({ map: new CanvasTexture(soft), transparent: true, depthWrite: false }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.set(0, -4.558, 0.35);
  turn.add(contact);

  // Rear screen: the sample photo, graded by the same curves as the page.
  const uniforms = {
    uPhoto: { value: null as Texture | null },
    uCrop: { value: new Vector4(1, 1, 0, 0) },
    uSat: { value: saturation(1) },
    uCurve: { value: [0, 1, 2, 3, 4].map((i) => new Vector3(i / 4, i / 4, i / 4)) },
    uOn: { value: 0 },
    uGold: { value: 0 },
    uFocus: { value: 0 },
  };
  const screen = new Mesh(
    new PlaneGeometry(body.screen.w, body.screen.h),
    new ShaderMaterial({
      uniforms,
      vertexShader:
        'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform sampler2D uPhoto;uniform vec4 uCrop;uniform float uSat[9];uniform vec3 uCurve[5];uniform float uOn;uniform float uGold;uniform float uFocus;varying vec2 vUv;
        void main(){vec3 c=texture2D(uPhoto,vUv*uCrop.xy+uCrop.zw).rgb;
        c=clamp(vec3(dot(c,vec3(uSat[0],uSat[1],uSat[2])),dot(c,vec3(uSat[3],uSat[4],uSat[5])),dot(c,vec3(uSat[6],uSat[7],uSat[8]))),0.,1.);
        vec3 o=vec3(0.);for(int i=0;i<4;i++){vec3 t=clamp(c*4.-float(i),0.,1.);if(i==0)o=uCurve[0];o+=(uCurve[i+1]-uCurve[i])*t;}
        // Golden hour: low sun coming in from the top right.
        float sun=max(0.,1.-length((vUv-vec2(.92,.9))*vec2(1.5,1.))*1.05);
        o=mix(o,1.-(1.-o)*(1.-vec3(1.,.62,.26)*sun*sun*.85),uGold);
        // Focus marks, the four corners round the middle of the picture.
        vec2 f=abs(vUv-.5)*vec2(1.5,1.);vec2 e=vec2(.24,.2);
        float box=step(f.x,e.x)*step(f.y,e.y)*(1.-step(f.x,e.x-.012)*step(f.y,e.y-.012))*step(e.x-.07,f.x)*step(e.y-.07,f.y);
        o=mix(o,vec3(1.,.93,.82),box*uFocus);
        gl_FragColor=vec4(o*uOn+vec3(.012,.011,.01)*(1.-uOn),1.);}`,
      toneMapped: false,
    }),
  );
  screen.position.set(body.screen.x, body.screen.y, body.screen.z);
  body.back.add(screen);
  function look(id: LookId, gold = false) {
    const l = grade(id, gold);
    uniforms.uGold.value = gold ? 1 : 0;
    uniforms.uSat.value = saturation(l.saturation);
    uniforms.uCurve.value.forEach((v, i) => v.set(l.r[i], l.g[i], l.b[i]));
  }
  look('clean');
  // `at` is the height to crop round: 0 is the top of the photo, 1 the bottom.
  function photo(image: HTMLImageElement | null, at = 0.5) {
    uniforms.uPhoto.value?.dispose();
    uniforms.uOn.value = image ? 1 : 0;
    if (!image) return;
    const t = new Texture(image);
    t.colorSpace = NoColorSpace;
    t.generateMipmaps = true;
    t.minFilter = LinearMipmapLinearFilter;
    t.magFilter = LinearFilter;
    t.needsUpdate = true;
    uniforms.uPhoto.value = t;
    const want = body.screen.w / body.screen.h,
      is = image.naturalWidth / image.naturalHeight;
    const x = is > want ? want / is : 1,
      y = is > want ? 1 : is / want;
    uniforms.uCrop.value.set(x, y, (1 - x) / 2, (1 - y) * (1 - at));
  }

  const state = { open: 1, zoom: 0, explode: 0, press: 0, away: 0, body: true, plinth: true };
  const view = { yaw: -0.5, pitch: 0.16, distance: 62, target: new Vector3(0, 0, 1) };

  // Lens change: twist off, slide out of frame, next one slides in and locks.
  // Only one lens is ever in memory.
  function setLens(id: LensId) {
    if (id === lens.id) return;
    nose.remove(lens.root);
    lens.dispose();
    lens = createLens(id, m);
    nose.add(lens.root);
  }
  // How far a lens must travel sideways to be clear of the canvas, so the
  // change from one to the other is never seen.
  function reach(to: 1 | -1) {
    const unit = (2 * Math.tan(((camera.fov / 2) * Math.PI) / 180) * view.distance) / rect.height;
    const middle = rect.left + rect.width / 2;
    return (to > 0 ? w - middle : middle) * unit + lens.length + 5;
  }
  // t 0 to 0.5 takes the old lens off; 0.5 to 1 brings the new one on.
  function swapTo(id: LensId, t: number, to: 1 | -1 = 1) {
    if (t >= 0.5) setLens(id);
    const off = t < 0.5 ? t * 2 : (1 - t) * 2;
    const twist = smooth(off / 0.28),
      out = smooth((off - 0.2) / 0.36),
      side = Math.pow(Math.max(0, (off - 0.42) / 0.58), 1.7);
    lens.root.rotation.z = -1.05 * twist;
    lens.root.position.set(0, side * 1.2, out * 4.6);
    // Leave sideways across the screen, whatever way the camera is turned.
    const go = side * reach(to) * to;
    const a = turn.rotation.y;
    lens.root.position.x += Math.cos(a) * go;
    lens.root.position.z += Math.sin(a) * go;
    lens.root.rotation.y = side * 0.5 * to;
    if (t >= 1) {
      lens.root.position.set(0, 0, 0);
      lens.root.rotation.set(0, 0, 0);
    }
  }

  let rect = { left: 0, top: 0, width: 1, height: 1 },
    w = 1,
    h = 1;
  function frameTo(r: typeof rect, width: number, height: number) {
    rect = r;
    w = width;
    h = height;
  }
  function size(width: number, height: number, ratio: number) {
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
  }
  function place() {
    turn.rotation.y = view.yaw;
    const cy = Math.sin(view.pitch) * view.distance,
      cz = Math.cos(view.pitch) * view.distance;
    camera.position.set(view.target.x, view.target.y + cy, view.target.z + cz);
    camera.lookAt(view.target);
    // The box on the page is the frame; the canvas can be larger.
    camera.aspect = rect.width / rect.height;
    camera.setViewOffset(rect.width, rect.height, -rect.left, -rect.top, w, h);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function render() {
    lens.open(state.open);
    lens.zoom(state.zoom);
    lens.explode(state.explode);
    body.press(state.press);
    body.root.visible = contact.visible = state.body && state.away < 1;
    plinth.visible = state.plinth && state.away < 1;
    // `away` backs the camera out of the picture and leaves the lens behind.
    const back = state.away * -44;
    body.root.position.z = back;
    contact.position.z = 0.35 + back;
    plinth.position.set(Math.sin(view.yaw) * back, 0, Math.cos(view.yaw) * back);
    place();
    renderer.render(scene, camera);
  }
  const p = new Vector3();
  // Where a lens part sits on the page, for its label and leader line.
  function point(unit: UnitId, out = 3.4, side = 1) {
    const [a, b] = lens.extents[unit];
    lens.root.updateWorldMatrix(true, true);
    p.set(0, out * side, (a + b) / 2 + lens.units[unit].userData.apart);
    if (unit === 'front' && lens.id === 'zoom') p.z += state.zoom * 3.3;
    lens.root.localToWorld(p).project(camera);
    return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h };
  }
  // Middle of a part, measured along the lens from its mount.
  const middle = (unit: UnitId) =>
    (lens.extents[unit][0] + lens.extents[unit][1]) / 2 + lens.units[unit].userData.apart;
  // The part being talked about: it lifts out of line and catches the safelight.
  let lit: UnitId | null = null;
  function light(unit: UnitId | null, share: number) {
    lit = unit;
    for (const u of unitIds) {
      const g = lens.units[u],
        on = u === unit ? 1 : 0;
      g.scale.setScalar(g.scale.x + (1 + on * 0.07 * share - g.scale.x) * 0.16);
    }
    glow.intensity += ((lit ? 190 * share : 0) - glow.intensity) * 0.16;
    if (!lit) return;
    const [a, b] = lens.extents[lit];
    p.set(0, 5.2, (a + b) / 2 + lens.units[lit].userData.apart + 1.6);
    lens.root.updateWorldMatrix(true, true);
    glow.position.copy(lens.root.localToWorld(p));
  }
  const pulse = (t: number) => (uniforms.uFocus.value = t);
  // The front of the lens on the page, for dragging the aperture.
  function lensCircle() {
    lens.root.updateWorldMatrix(true, true);
    const at = (x: number) => {
      p.set(x, 0, lens.length);
      lens.root.localToWorld(p).project(camera);
      return { x: ((p.x + 1) / 2) * w, y: ((1 - p.y) / 2) * h };
    };
    const c = at(0),
      e = at(3.6);
    return { ...c, r: Math.hypot(e.x - c.x, e.y - c.y) };
  }
  // The rear screen on the page, for laying a photo over the still.
  function screenBox() {
    body.back.updateWorldMatrix(true, true);
    const { x, y, z, w: sw, h: sh } = body.screen;
    const at = (sx: number, sy: number) => {
      p.set(x + (sx * sw) / 2, y + (sy * sh) / 2, z);
      body.back.localToWorld(p).project(camera);
      return [((p.x + 1) / 2) * w, ((1 - p.y) / 2) * h];
    };
    return [at(-1, 1), at(1, -1)];
  }
  // The name plate's place on a still: an SVG matrix from hundredths of a unit.
  function plateMatrix() {
    body.plate.updateWorldMatrix(true, true);
    const at = (x: number, y: number) => {
      p.set(x, y, 0.02);
      body.plate.localToWorld(p).project(camera);
      return [((p.x + 1) / 2) * w, ((1 - p.y) / 2) * h];
    };
    const o = at(0, 0),
      x = at(1, 0),
      y = at(0, -1);
    return [x[0] - o[0], x[1] - o[1], y[0] - o[0], y[1] - o[1]]
      .map((v) => +(v / 100).toFixed(4))
      .concat(o.map((v) => +v.toFixed(1)));
  }
  // Compile everything before the first frame, so nothing stutters into view.
  async function prepare() {
    place();
    await renderer.compileAsync(scene, camera);
  }
  function dispose() {
    lens.dispose();
    body.dispose();
    m.dispose();
    scene.environment?.dispose();
    disc.geometry.dispose();
    stone.dispose();
    contact.geometry.dispose();
    contact.material.map?.dispose();
    contact.material.dispose();
    uniforms.uPhoto.value?.dispose();
    screen.geometry.dispose();
    screen.material.dispose();
    renderer.dispose();
  }
  return {
    renderer,
    view,
    state,
    setLens,
    swapTo,
    look,
    photo,
    size,
    frameTo,
    render,
    point,
    middle,
    light,
    pulse,
    lensCircle,
    screenBox,
    plateMatrix,
    prepare,
    dispose,
    name: (value: string) => body.name(value, NAME_FONT),
    lens: () => lens,
    units: unitIds,
  };
}
export type CameraScene = Awaited<ReturnType<typeof createCameraScene>>;
