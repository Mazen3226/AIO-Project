// SignSpeaker — cinematic real-time presentation.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildGlove, FINGERS } from './glove.js';
import { esp32, lcd1602, lcdTexture, laptop, M } from './parts.js';
import HAND_URL from './hand-model.js';
import { Particles, shapes, composite, Backdrop, makeBackground, PAL } from './fx.js';
import { CHAPTERS, DEFAULT_GLOVE } from './chapters.js';
import { Spring, V3Spring, clamp } from './util.js';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---------------- renderer ----------------
const canvas = $('#gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
// Quality: ?quality=low forces 1x resolution; otherwise start sharp and step down if frames run slow.
const QUALITY = new URLSearchParams(location.search).get('quality');
let PR = QUALITY === 'low' ? 1 : Math.min(devicePixelRatio || 1, 1.5);
renderer.setPixelRatio(PR);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 16 / 9, .01, 30);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .42;

const hemi = new THREE.HemisphereLight(0x9fb4ff, 0x1a0508, .22);
const key = new THREE.DirectionalLight(0xfff2e8, 2); key.position.set(-.6, .8, 1.2);
const rimR = new THREE.DirectionalLight(0xff2a40, 4); rimR.position.set(1.3, .45, -.9);
const rimB = new THREE.DirectionalLight(0x3a6bff, 3.4); rimB.position.set(-1.3, .3, -.8);
const fill = new THREE.DirectionalLight(0xbfd0ff, .5); fill.position.set(.4, -.6, .8);
scene.add(hemi, key, rimR, rimB, fill);
const bg = makeBackground(); scene.add(bg);

const rt = new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .42, .55, .9);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------------- stage scaling ----------------
let W = 1, H = 1, S = 1;
function resize() {
  W = innerWidth; H = innerHeight;
  renderer.setSize(W, H, false); composer.setSize(W, H);
  camera.aspect = W / H; camera.updateProjectionMatrix();
  S = Math.min(W / 1920, H / 1080);
  document.documentElement.style.setProperty('--s', S);
  bg.material.uniforms.uAspect.value = W / H;
}
addEventListener('resize', resize); resize();

// ---------------- boot ----------------
await Promise.all([document.fonts.load('900 100px Archivo', 'SIGNSPEAKER'), document.fonts.load('400 20px Archivo', 'a')]).catch(() => {});
const glove = await buildGlove(HAND_URL);
scene.add(glove.root);
glove.pose(DEFAULT_GLOVE.curl);
const samples = glove.sample(9000);

// root-local reference points (glove root at identity right now)
glove.root.updateMatrixWorld(true);
const local = {};
for (const k of ['flex', 'flexMid', 'flexRing', 'flexPinky', 'flexThumb']) local[k] = glove.anchors[k].getWorldPosition(new THREE.Vector3());
local.board = glove.elec.getWorldPosition(new THREE.Vector3());

// ---------------- props ----------------
class Prop {
  constructor(obj, { away = [0, -.42, 0], fade = null, k = 5 } = {}) {
    this.obj = obj; this.away = new THREE.Vector3(...away); this.fade = fade;
    this.pos = new V3Spring(new THREE.Vector3(), k); this.rot = new V3Spring(new THREE.Vector3(), k);
    this.scale = new Spring(1, k); this.on = new Spring(0, 4.2); obj.visible = false; scene.add(obj);
  }
  set(s) {
    if (!s) { this.on.t = 0; return; }
    const p = new THREE.Vector3(...s.pos), r = new THREE.Vector3(...(s.rot || [0, 0, 0]));
    if (this.on.v < .02) { this.pos.snap(p); this.rot.snap(r); this.scale.snap(s.scale ?? 1); }
    else { this.pos.set(p); this.rot.set(r); this.scale.t = s.scale ?? 1; }
    this.on.t = 1;
  }
  update(dt) {
    const on = clamp(this.on.step(dt), 0, 1.2), p = this.pos.step(dt), r = this.rot.step(dt), sc = this.scale.step(dt), k = 1 - Math.min(on, 1);
    this.obj.position.copy(p).addScaledVector(this.away, k * k);
    this.obj.rotation.set(r.x - k * .35, r.y + k * .6, r.z);
    this.obj.scale.setScalar(sc * (.8 + .2 * Math.min(on, 1)));
    this.obj.visible = on > .01;
    this.fade?.(Math.min(on, 1));
    return on;
  }
}

// receiver: ESP32 + 16×2 I2C LCD on a small stand
const lcdTex = lcdTexture(); lcdTex.userData.draw('Detected:', 'HELLO');
const receiver = new THREE.Group();
{
  const s = new THREE.Group(); s.scale.setScalar(.001); receiver.add(s);
  const stand = new THREE.Mesh(new RoundedBoxGeometry(96, 5, 66, 3, 2), new THREE.MeshPhysicalMaterial({ color: 0x07080c, roughness: .25, clearcoat: 1, clearcoatRoughness: .2 }));
  stand.position.y = -2.5; s.add(stand);
  const e = esp32(); e.position.set(-6, 7.2, 18); s.add(e);
  const l = lcd1602(lcdTex); l.rotation.x = Math.PI / 2 - .22; l.position.set(0, 28, -16); s.add(l);
  for (const x of [-30, 30]) { const post = new THREE.Mesh(new THREE.BoxGeometry(4, 22, 4), M.black); post.position.set(x, 11, -20); s.add(post); }
  const a = new THREE.Object3D(); a.position.set(0, 9, 2.2); l.add(a); receiver.userData.lcd = a;
}
// laptop with the dashboard demo on screen
const video = Object.assign(document.createElement('video'), { src: 'assets/demo_sentence.mp4', muted: true, loop: true, playsInline: true, preload: 'auto' });
video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
const vtex = new THREE.VideoTexture(video); vtex.colorSpace = THREE.SRGBColorSpace;
const still = new THREE.TextureLoader().load('assets/dash_sentence.png'); still.colorSpace = THREE.SRGBColorSpace;
const lap = laptop(still);
video.addEventListener('playing', () => { lap.userData.screen.map = vtex; lap.userData.screen.needsUpdate = true; }, { once: true });
// software layers
const plates = new THREE.Group(); const plateMats = [], plateLines = [];
for (let i = 0; i < 4; i++) {
  const m = new THREE.MeshPhysicalMaterial({ color: i % 2 ? 0x9ec2ff : 0xff8a98, transparent: true, opacity: .1, roughness: .18, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide });
  const p = new THREE.Mesh(new RoundedBoxGeometry(.3, .006, .19, 2, .003), m);
  p.position.y = -.12 + i * .08; plates.add(p); plateMats.push(m);
  const ln = new THREE.LineBasicMaterial({ color: i % 2 ? 0x6f9dff : 0xff5468, transparent: true, opacity: .9 });
  p.add(new THREE.LineSegments(new THREE.EdgesGeometry(p.geometry, 20), ln)); plateLines.push(ln);
  const a = new THREE.Object3D(); a.position.set(.15, 0, .0); p.add(a); plates.userData['plate' + i] = a;
}
// accuracy bars (leave-one-out accuracy, full 0–100% scale)
const bars = new THREE.Group(); const barMeshes = [];
{
  const base = new THREE.Mesh(new RoundedBoxGeometry(.34, .006, .11, 2, .002), new THREE.MeshPhysicalMaterial({ color: 0x0a0d16, roughness: .3, clearcoat: 1 }));
  base.position.y = -.003; bars.add(base);
  const vals = [[.889, 0x3d7bff], [.897, 0x3d7bff], [.923, 0xff2a40]];
  vals.forEach(([v, c], i) => {
    const g = new THREE.BoxGeometry(.048, 1, .048); g.translate(0, .5, 0);
    const b = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: c, roughness: .28, metalness: .1, clearcoat: 1, emissive: c, emissiveIntensity: .12 }));
    b.position.x = -.105 + i * .105; b.userData.h = v * .25; b.scale.y = .001; bars.add(b); barMeshes.push(b);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(.05, .0025, .05), new THREE.MeshStandardMaterial({ color: 0, emissive: c, emissiveIntensity: 3 }));
    cap.position.y = 1; b.add(cap);
    const a = new THREE.Object3D(); a.position.set(b.position.x, 0, 0); bars.add(a); bars.userData['bar' + i] = a; a.userData.bar = b;
    // 100% reference tick
    const tick = new THREE.Mesh(new THREE.BoxGeometry(.06, .0008, .0008), new THREE.MeshBasicMaterial({ color: 0x8d99b8, transparent: true, opacity: .5 }));
    tick.position.set(b.position.x, .25, .026); bars.add(tick);
  });
}
const barGrow = new Spring(0, 6);
// k-NN illustration: a new point and its 3 nearest neighbours
const CL = { center: [.185, -.012, 0], groups: [{ c: [-.1, .04, 0], r: .022, col: PAL.red }, { c: [.075, .055, -.04], r: .025, col: PAL.blue }, { c: [.01, -.065, .05], r: .021, col: PAL.blueL }] };
const knn = new THREE.Group(); const knnMats = [];
{
  const q = new THREE.Vector3(-.045, .005, .035), nb = [[-.074, .03, .018], [-.078, .052, .026], [-.07, .014, .004]].map(a => new THREE.Vector3(...a));
  const qm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }); knnMats.push(qm);
  const qs = new THREE.Mesh(new THREE.SphereGeometry(.0045, 20, 14), qm); qs.position.copy(q); knn.add(qs);
  const nm = new THREE.MeshBasicMaterial({ color: 0xff8a98, transparent: true }); knnMats.push(nm);
  const lm = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .8 }); knnMats.push(lm);
  for (const p of nb) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(.0028, 16, 10), nm); s.position.copy(p); knn.add(s);
    knn.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([q, p]), lm));
  }
  const mk = (p) => { const o = new THREE.Object3D(); o.position.copy(p); knn.add(o); return o; };
  knn.userData = { query: mk(q), clHello: mk(new THREE.Vector3(...CL.groups[0].c).add(new THREE.Vector3(0, .03, 0))), clIam: mk(new THREE.Vector3(...CL.groups[1].c).add(new THREE.Vector3(0, .034, 0))), clReem: mk(new THREE.Vector3(...CL.groups[2].c).add(new THREE.Vector3(.02, -.02, 0))) };
}

const props = {
  receiver: new Prop(receiver),
  laptop: new Prop(lap),
  plates: new Prop(plates, { away: [0, -.25, 0], fade: o => { plateMats.forEach(m => m.opacity = .1 * o); plateLines.forEach(m => m.opacity = .9 * o); } }),
  bars: new Prop(bars, { away: [0, -.3, 0] }),
  knn: new Prop(knn, { away: [0, 0, 0], fade: o => knnMats.forEach((m, i) => m.opacity = (i === 2 ? .8 : 1) * o) }),
};

// ---------------- particles & backdrop ----------------
const particles = new Particles(9000);
scene.add(particles.points);
const backdrop = new Backdrop(scene);

// helpers handed to the chapter definitions
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
function poseMatrix(pos, rot, scale = 1) { return new THREE.Matrix4().compose(new THREE.Vector3(...pos), _q.clone().setFromEuler(_e.set(...rot)), new THREE.Vector3(scale, scale, scale)); }
const cache = new Map();
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const worldAnchors = {};
const X = {
  gloveShape: (o) => shapes.glove(samples, () => glove.root.matrixWorld, o),
  boardAt: (pos, rot, scale = 1) => local.board.clone().applyMatrix4(poseMatrix(pos, rot, scale)),
  wireStream: () => once('wires', () => {
    const cs = [...glove.curves.flex.map(c => ({ curve: c, col: PAL.redL, w: 1, speed: .32 })), ...glove.curves.i2c.map(c => ({ curve: c, col: PAL.blueL, w: .7, speed: .26 })), ...glove.curves.power.map(c => ({ curve: c, col: PAL.white, w: .6, speed: .2 }))];
    return shapes.stream(cs, { matrix: () => glove.elec.matrixWorld, radius: 1.1, size: .42 });
  }),
  archStream: () => once('arch', () => {
    const ch = CHAPTERS.find(c => c.id === 'architecture');
    const g = X.boardAt(ch.glove.pos, ch.glove.rot, ch.glove.scale).add(new THREE.Vector3(0, .01, .02));
    const r = new THREE.Vector3(...ch.props.receiver.pos).add(new THREE.Vector3(0, .045, .0));
    const l = new THREE.Vector3(...ch.props.laptop.pos).add(new THREE.Vector3(-.03, .1, .02));
    const arc = (a, b, h) => new THREE.QuadraticBezierCurve3(a, a.clone().lerp(b, .5).add(new THREE.Vector3(0, h, .04)), b);
    const now = arc(g, r, .09), usb = arc(r, l, -.02), mq = arc(g, l, .27);
    worldAnchors.arcNow = now.getPoint(.5); worldAnchors.arcUsb = usb.getPoint(.5); worldAnchors.arcMqtt = mq.getPoint(.5);
    return shapes.stream([{ curve: now, col: PAL.redL, w: 1, speed: .3 }, { curve: usb, col: PAL.blueL, w: .8, speed: .26 }, { curve: mq, col: PAL.blue, w: 1.1, speed: .2 }], { radius: .006, size: .8 });
  }),
  clusterShape: null,
  processShape: (k) => once('proc' + k, () => {
    const ch = CHAPTERS.find(c => c.id === 'process'); const M4 = poseMatrix(ch.glove.pos, ch.glove.rot);
    const T = new THREE.Vector3(.245, .012, 0);
    const dust = shapes.dust({ alpha: .35 });
    if (k === 0) return composite([[dust, 1]], .4);
    if (k === 1) {
      const cs = ['flexThumb', 'flex', 'flexMid', 'flexRing', 'flexPinky'].map((n, i) => {
        const a = local[n].clone().applyMatrix4(M4), b = T.clone().add(new THREE.Vector3(-.08 + i * .04, (i - 2) * .008, 0));
        return { curve: new THREE.CubicBezierCurve3(a, a.clone().add(new THREE.Vector3(.03, .05, .06)), b.clone().add(new THREE.Vector3(-.09, .04, .03)), b), col: i % 2 ? PAL.blueL : PAL.redL, w: 1, speed: .55 };
      });
      return composite([[shapes.stream(cs, { radius: .01, size: .8 }), .7], [dust, .3]], .2);
    }
    if (k === 2) return composite([[shapes.text('HELLO', { center: [T.x, T.y, T.z], height: .07 }), .72], [dust, .28]], .1);
    return composite([[shapes.wave({ center: [T.x, T.y - .01, T.z], width: .26, height: .055, strands: 5, speed: 1.8, cols: [PAL.redL, PAL.blueL] }), .65], [dust, .35]], .3);
  }),
};
X.clusterShape = shapes.clusters({ center: CL.center, groups: CL.groups, spin: .12 });

const anchors = { ...glove.anchors, lcd: receiver.userData.lcd, ...plates.userData, ...bars.userData, ...knn.userData };
function anchorPos(a, out) {
  if (Array.isArray(a)) return out.fromArray(a);
  if (worldAnchors[a]) return out.copy(worldAnchors[a]);
  const o = anchors[a]; if (!o) return null;
  o.getWorldPosition(out);
  if (o.userData.bar) out.y += o.userData.bar.scale.y * o.parent.scale.y + .012;
  return out;
}

// ---------------- state ----------------
const camPos = [new V3Spring(new THREE.Vector3(0, .05, 1.1), 3.2), new V3Spring(new THREE.Vector3(0, .05, 1.1), 5)];
const camTgt = [new V3Spring(new THREE.Vector3(), 3.2), new V3Spring(new THREE.Vector3(), 5)];
const camFov = new Spring(30, 4);
const G = {
  pos: [new V3Spring(new THREE.Vector3(), 3.4), new V3Spring(new THREE.Vector3(), 5.5)],
  rot: [new V3Spring(new THREE.Vector3(), 3.4), new V3Spring(new THREE.Vector3(), 5.5)],
  scale: new Spring(1, 4.5), alpha: new Spring(0, 5), explode: new Spring(0, 4), planned: new Spring(0, 4), wires: new Spring(1, 5),
  blueprint: new Spring(0, 4), glow: new Spring(0, 4), led: new Spring(0, 4), spin: new Spring(0, 2),
  curl: Object.fromEntries(FINGERS.map(f => [f, new Spring(.1, 9)])),
};
const L = { key: new Spring(2, 3), red: new Spring(4, 3), blue: new Spring(3.4, 3) };
const BGc = { top: new THREE.Color(), bot: new THREE.Color(), g1: new THREE.Color(), g2: new THREE.Color(), p1: new THREE.Vector3(), p2: new THREE.Vector3() };
const BGt = { top: new THREE.Color(), bot: new THREE.Color(), g1: new THREE.Color(), g2: new THREE.Color(), p1: new THREE.Vector3(), p2: new THREE.Vector3() };
const extra = { rotZ: 0, curl: null };

const step2 = (pair, dt) => { pair[1].set(pair[0].step(dt)); return pair[1].step(dt); };
const set2 = (pair, v) => pair[0].set(v);

// ---------------- HTML: sections, tags, HUD ----------------
const sections = CHAPTERS.map(c => $('#c-' + c.id));
const tagLayer = $('#tags'), svg = $('#leaders');
const tagSets = CHAPTERS.map((c, i) => {
  const set = { els: [], on: false, el: document.createElement('div'), g: document.createElementNS('http://www.w3.org/2000/svg', 'g') };
  set.el.className = 'tagset'; set.g.setAttribute('class', 'leadset'); tagLayer.appendChild(set.el); svg.appendChild(set.g);
  (c.tags || []).forEach(t => {
    const el = document.createElement('div');
    el.className = `tag side-${t.side || 'r'}${t.planned ? ' planned' : ''}${t.mini ? ' mini' : ''}${t.big ? ' big' : ''}${t.hot ? ' hot' : ''}${t.plain ? ' plain' : ''}`;
    el.innerHTML = `<div class="in2"><b>${t.t}</b>${t.s ? `<span>${t.s}</span>` : ''}</div>`;
    set.el.appendChild(el);
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); dot.setAttribute('r', 3.5);
    if (t.planned) { path.classList.add('planned'); dot.classList.add('planned'); }
    if (t.big || t.mini) { path.style.display = 'none'; dot.style.display = 'none'; }
    set.g.append(path, dot);
    set.els.push({ t, el, path, dot });
  });
  return set;
});
const hudName = $('#hud-name'), hudNum = $('#hud-num'), prog = $('#progress');
CHAPTERS.forEach((c, i) => { const b = document.createElement('button'); b.title = c.name; b.setAttribute('aria-label', `${i + 1}. ${c.name}`); b.onclick = e => { e.stopPropagation(); go(i); }; prog.appendChild(b); });

// credits placeholders from the config block in index.html
const CFG = window.SIGNSPEAKER_CONFIG || {};
$$('[data-config]').forEach(el => { const v = CFG[el.dataset.config]; if (v) el.textContent = v; });

// ---------------- navigation ----------------
let cur = -1, enterAt = 0, procPhase = -1;
const clock = new THREE.Clock(); let T = 0;
function go(i, snap = false) {
  i = clamp(i, 0, CHAPTERS.length - 1);
  if (i === cur) return;
  const prev = cur; cur = i; enterAt = T; procPhase = -1;
  const c = CHAPTERS[i], gl = { ...DEFAULT_GLOVE, ...c.glove, curl: { ...DEFAULT_GLOVE.curl, ...(c.glove?.curl || {}) } };
  // camera
  const cam = typeof c.cam === 'function' ? c.cam(X) : c.cam;
  const cp = new THREE.Vector3(...(Array.isArray(cam.pos) ? cam.pos : cam.pos.toArray())), ct = new THREE.Vector3(...(Array.isArray(cam.target) ? cam.target : cam.target.toArray()));
  set2(camPos, cp); set2(camTgt, ct); camFov.t = cam.fov || 30;
  // glove
  set2(G.pos, new THREE.Vector3(...gl.pos)); set2(G.rot, new THREE.Vector3(...gl.rot));
  for (const k of ['scale', 'alpha', 'explode', 'planned', 'wires', 'blueprint', 'glow', 'led', 'spin']) G[k].t = gl[k];
  for (const f of FINGERS) G.curl[f].t = gl.curl[f];
  if (snap) {   // first frame: start a little further out and let everything settle in
    camPos.forEach(s => s.snap(cp.clone().add(new THREE.Vector3(0, .02, .35)))); camTgt.forEach(s => s.snap(ct)); camFov.snap(cam.fov || 30);
    G.pos.forEach(s => s.snap(new THREE.Vector3(...gl.pos))); G.rot.forEach(s => s.snap(new THREE.Vector3(gl.rot[0], gl.rot[1] - .9, gl.rot[2])));
    for (const k of ['scale', 'explode', 'planned', 'wires', 'blueprint', 'glow', 'led', 'spin']) G[k].snap(gl[k]);
    G.alpha.snap(0); G.alpha.t = gl.alpha;
    set2(camPos, cp); set2(G.rot, new THREE.Vector3(...gl.rot));
  }
  // props
  for (const k in props) props[k].set(c.props?.[k]);
  if (c.props?.bars) { barGrow.snap(0); barGrow.t = 1; } else barGrow.t = 0;
  if (c.props?.laptop) video.play().catch(() => {}); else if (!snap) setTimeout(() => { if (!CHAPTERS[cur].props?.laptop) video.pause(); }, 1500);
  // lights + background
  L.key.t = c.light.key; L.red.t = c.light.red; L.blue.t = c.light.blue;
  BGt.top.set(c.bg.top); BGt.bot.set(c.bg.bot); BGt.g1.set(c.bg.g1[0]).multiplyScalar(c.bg.g1[1]); BGt.g2.set(c.bg.g2[0]).multiplyScalar(c.bg.g2[1]); BGt.p1.fromArray(c.bg.p1); BGt.p2.fromArray(c.bg.p2);
  if (snap) { for (const k of ['top', 'bot', 'g1', 'g2', 'p1', 'p2']) BGc[k].copy(BGt[k]); }
  // particles + backdrop
  particles.set(c.particles(X), T, snap ? 1.6 : .95);
  particles.opacity.t = 1;
  backdrop.show(c.backdrop);
  // html
  sections.forEach((s, k) => { s.classList.toggle('on', k === i); s.classList.toggle('out', k === prev); });
  if (prev >= 0) setTimeout(() => sections[prev].classList.remove('out'), 600);
  tagSets.forEach((s, k) => { s.on = false; s.el.classList.remove('on'); s.g.classList.remove('on'); });
  const ts = tagSets[i]; setTimeout(() => { if (cur === i) { ts.on = true; ts.el.classList.add('on'); ts.g.classList.add('on'); } }, snap ? 1400 : 900);
  hudNum.textContent = `${String(i + 1).padStart(2, '0')} / ${CHAPTERS.length}`;
  hudName.textContent = c.name;
  [...prog.children].forEach((b, k) => { b.classList.toggle('done', k < i); b.classList.toggle('cur', k === i); });
  document.body.dataset.ch = c.id;
  sections.forEach((s, k) => s.querySelectorAll('video').forEach(vd => { if (k === i) vd.play().catch(() => {}); else vd.pause(); }));
  history.replaceState(null, '', '#' + c.id);
}
const next = () => go(cur + 1), prev = () => go(cur - 1);
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); next(); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
  else if (k === 'Home') go(0); else if (k === 'End') go(CHAPTERS.length - 1);
  else if (k === 'f' || k === 'F') toggleFull();
  else if (k === 'h' || k === 'H') document.body.classList.toggle('nohud');
});
function toggleFull() { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); else document.exitFullscreen?.(); }
$('#fs').onclick = e => { e.stopPropagation(); toggleFull(); };
canvas.addEventListener('click', () => next());
canvas.addEventListener('contextmenu', e => { e.preventDefault(); prev(); });
let wheelLock = 0, wheelAcc = 0;
addEventListener('wheel', e => { const now = performance.now(); if (now < wheelLock) return; wheelAcc += e.deltaY; if (Math.abs(wheelAcc) > 60) { wheelAcc > 0 ? next() : prev(); wheelAcc = 0; wheelLock = now + 900; } }, { passive: true });
let tx0 = null, ty0 = null;
addEventListener('touchstart', e => { tx0 = e.touches[0].clientX; ty0 = e.touches[0].clientY; }, { passive: true });
addEventListener('touchend', e => { if (tx0 == null) return; const dx = e.changedTouches[0].clientX - tx0, dy = e.changedTouches[0].clientY - ty0; if (Math.max(Math.abs(dx), Math.abs(dy)) > 50) (Math.abs(dx) > Math.abs(dy) ? dx : dy) < 0 ? next() : prev(); tx0 = null; }, { passive: true });
addEventListener('hashchange', () => { const k = CHAPTERS.findIndex(c => '#' + c.id === location.hash); if (k >= 0) go(k); });
const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
addEventListener('pointermove', e => { mouse.x = e.clientX / W * 2 - 1; mouse.y = e.clientY / H * 2 - 1; });

// ---------------- loop ----------------
const v = new THREE.Vector3(), v2 = new THREE.Vector3();
const gloveState = { curl: {} };
let perfN = 0, perfSum = 0;
function adapt(raw) {
  // step the render resolution down when the average frame is slower than ~42 fps
  if (document.hidden || raw > .25 || PR <= 1) return;
  perfSum += raw; perfN++;
  if (perfN === 90) {
    if (perfSum / perfN > 1 / 42) { PR = Math.max(1, PR - .25); renderer.setPixelRatio(PR); composer.setPixelRatio(PR); resize(); }
    perfN = 0; perfSum = 0;
  }
}
function frame() {
  const raw = clock.getDelta(); adapt(raw);
  update(Math.min(raw, 1 / 30) * (REDUCED ? 1.8 : 1));
  composer.render();
  placeTags();
  requestAnimationFrame(frame);
}
function update(dt) {
  T += dt;
  const c = CHAPTERS[cur], lt = T - enterAt;

  // chapter-specific motion: the "process" chapter loops through the pipeline
  extra.rotZ = 0; extra.curl = null;
  if (c.id === 'process') {
    const p = lt % 10, ph = p < 3 ? 0 : p < 5 ? 1 : p < 7.4 ? 2 : 3;
    if (ph !== procPhase) { procPhase = ph; particles.set(X.processShape(ph), T, .5); }
    if (p < 3) { const w = Math.sin(p / 3 * Math.PI); extra.rotZ = Math.sin(p * 7) * .2 * w; extra.curl = { thumb: .15 + .35 * w, index: .1 + .5 * w, middle: .1 + .55 * w, ring: .15 + .5 * w, pinky: .2 + .45 * w }; }
    G.glow.t = p > 1.4 && p < 5 ? 1 : .15;
    const stepAt = [0, 1.6, 3, 5, 6.2, 7.4];
    $$('#c-process .step').forEach((el, k) => el.classList.toggle('act', p >= stepAt[k] && (k === 5 || p < stepAt[k + 1])));
  }
  if (extra.curl) for (const f of FINGERS) G.curl[f].t = extra.curl[f]; else if (c.id === 'process') for (const f of FINGERS) G.curl[f].t = DEFAULT_GLOVE.curl[f];

  // glove
  const gp = step2(G.pos, dt), gr = step2(G.rot, dt), spin = G.spin.step(dt);
  glove.root.position.copy(gp);
  glove.root.rotation.set(gr.x + (REDUCED ? 0 : Math.sin(T * .31) * spin * .12), gr.y + (REDUCED ? 0 : Math.sin(T * .23) * spin), gr.z + extra.rotZ + (REDUCED ? 0 : Math.sin(T * .37) * .015));
  glove.root.scale.setScalar(G.scale.step(dt));
  for (const f of FINGERS) gloveState.curl[f] = G.curl[f].step(dt);
  for (const k of ['alpha', 'explode', 'planned', 'wires', 'blueprint', 'glow', 'led']) gloveState[k] = clamp(G[k].step(dt), 0, 1.05);
  gloveState.alpha = clamp(gloveState.alpha, 0, 1);
  glove.update(gloveState, T);
  glove.root.updateMatrixWorld(true);

  // props
  for (const k in props) props[k].update(dt);
  knn.rotation.y = T * .12;   // same spin as the particle clusters
  const grow = barGrow.step(dt);
  barMeshes.forEach((b, i) => { const g = clamp((grow - i * .08) / .84, 0, 1); b.scale.y = Math.max(.001, b.userData.h * g); });

  // camera
  const cp = step2(camPos, dt), ct = step2(camTgt, dt);
  mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 2); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 2);
  const drift = REDUCED ? 0 : 1;
  camera.position.set(cp.x + (Math.sin(T * .21) * .006 + mouse.sx * .012) * drift, cp.y + (Math.sin(T * .17) * .004 - mouse.sy * .008) * drift, cp.z);
  camera.lookAt(ct);
  const fov = camFov.step(dt), aspect = W / H;
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov) / 2) * Math.max(1, (16 / 9) / aspect)));
  camera.updateProjectionMatrix();

  // lights + background
  key.intensity = L.key.step(dt); rimR.intensity = L.red.step(dt); rimB.intensity = L.blue.step(dt);
  const kb = 1 - Math.exp(-dt * 2.4), U = bg.material.uniforms;
  for (const k of ['top', 'bot', 'g1', 'g2']) BGc[k].lerp(BGt[k], kb);
  BGc.p1.lerp(BGt.p1, kb); BGc.p2.lerp(BGt.p2, kb);
  U.uTop.value.copy(BGc.top); U.uBot.value.copy(BGc.bot); U.uG1.value.copy(BGc.g1); U.uG2.value.copy(BGc.g2); U.uP1.value.copy(BGc.p1); U.uP2.value.copy(BGc.p2); U.uTime.value = T;

  // particles + backdrop
  particles.mat.uniforms.uScale.value = H * PR / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
  particles.update(dt, T, X);
  backdrop.update(dt);
}

function placeTags() {
  for (const set of tagSets) {
    if (!set.on && !set.el.classList.contains('on')) continue;
    for (const it of set.els) {
      const p = anchorPos(it.t.a, v); if (!p) continue;
      p.project(camera);
      const ax = (p.x * .5 + .5) * W, ay = (-p.y * .5 + .5) * H, vis = p.z < 1;
      const ex = ax + it.t.dx * S, ey = ay + it.t.dy * S;
      it.el.style.transform = `translate(${ex}px, ${ey}px)`;
      it.el.style.visibility = vis ? '' : 'hidden';
      const side = it.t.side || 'r';
      const kx = side === 'l' ? ex + 8 * S : side === 'r' ? ex - 8 * S : ex;
      it.path.setAttribute('d', `M${ax.toFixed(1)},${ay.toFixed(1)} L${kx.toFixed(1)},${ey.toFixed(1)}`);
      it.dot.setAttribute('cx', ax.toFixed(1)); it.dot.setAttribute('cy', ay.toFixed(1));
    }
  }
}

// start
const startIdx = Math.max(0, CHAPTERS.findIndex(c => '#' + c.id === location.hash));
// Test hooks for still captures: ?from=<id>&ff=<seconds> runs the animation ahead before the first frame.
const QS = new URLSearchParams(location.search), FF = parseFloat(QS.get('ff') || '0'), FROM = CHAPTERS.findIndex(c => c.id === QS.get('from'));
if (FROM >= 0) { go(FROM, true); for (let k = 0; k < 150; k++) update(1 / 30); }
go(startIdx, FROM < 0);
if (FF > 0) { document.documentElement.classList.add('still'); for (let k = 0; k < FF * 30; k++) update(1 / 30); }
document.body.classList.add('ready');
requestAnimationFrame(frame);
window.__ss = { go, CHAPTERS, glove, camera, particles, props, scene, renderer };
