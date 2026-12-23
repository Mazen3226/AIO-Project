// The SignSpeaker glove: a rigged hand (MIT, WebXR input profiles) dressed as a knit glove,
// with flex sensors skinned to the finger bones and the real electronics on the back of the hand.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { esp32, mpu6050, lipo, boost, perfboard, header, dfplayer, speaker, ghost, addEdges, textures } from './parts.js';
import { clamp, rng } from './util.js';

const CHAINS = {
  thumb: ['thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip'],
  index: ['index-finger-metacarpal', 'index-finger-phalanx-proximal', 'index-finger-phalanx-intermediate', 'index-finger-phalanx-distal', 'index-finger-tip'],
  middle: ['middle-finger-metacarpal', 'middle-finger-phalanx-proximal', 'middle-finger-phalanx-intermediate', 'middle-finger-phalanx-distal', 'middle-finger-tip'],
  ring: ['ring-finger-metacarpal', 'ring-finger-phalanx-proximal', 'ring-finger-phalanx-intermediate', 'ring-finger-phalanx-distal', 'ring-finger-tip'],
  pinky: ['pinky-finger-metacarpal', 'pinky-finger-phalanx-proximal', 'pinky-finger-phalanx-intermediate', 'pinky-finger-phalanx-distal', 'pinky-finger-tip'],
};
export const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'];
const WIRE_COLORS = { thumb: 0x2fbf5b, index: 0xf2c230, middle: 0xf28a2b, ring: 0xe2343f, pinky: 0x2f7bf2 };

const V = () => new THREE.Vector3();

export async function buildGlove(url) {
  // An embedded data URL is decoded here and parsed directly: no network request, so it also works offline
  // and under strict content-security policies.
  let gltf;
  if (url.startsWith('data:')) {
    const bin = atob(url.slice(url.indexOf(',') + 1)), buf = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
    gltf = await new GLTFLoader().parseAsync(buf.buffer, '');
  } else gltf = await new GLTFLoader().loadAsync(url);
  const arm = gltf.scene;
  let hand = null;
  arm.traverse(o => { if (o.isSkinnedMesh) hand = o; });
  hand.frustumCulled = false;
  const skel = hand.skeleton;
  const bone = n => skel.getBoneByName(n);
  arm.updateMatrixWorld(true);

  // rest pose (armature space; every joint is a direct child of the armature)
  const P = n => bone(n).position.clone();
  const rest = new Map();
  skel.bones.forEach(b => rest.set(b, { p: b.position.clone(), q: b.quaternion.clone() }));

  // anatomical frame
  const dorsal = V().crossVectors(V().subVectors(P('middle-finger-metacarpal'), P('middle-finger-phalanx-proximal')), V().subVectors(P('pinky-finger-metacarpal'), P('index-finger-metacarpal'))).normalize();
  const toWrist = V().subVectors(P('middle-finger-metacarpal'), P('middle-finger-phalanx-proximal'));
  toWrist.addScaledVector(dorsal, -toWrist.dot(dorsal)).normalize();
  const across = V().crossVectors(dorsal, toWrist).normalize();

  // ----- orient: fingers up (+Y), back of the hand to the camera (+Z), thumb on the left
  const center = new THREE.Vector3(0.03, -0.03, 0.017);
  const R = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0), new THREE.Vector3(1, 0, 0));
  const inner = new THREE.Group();
  inner.quaternion.setFromRotationMatrix(R);
  inner.position.copy(center).applyMatrix4(R).multiplyScalar(-1);
  inner.add(arm);
  const root = new THREE.Group(); root.name = 'glove';
  root.add(inner);

  // ----- glove material: dark knit with sheen
  const knit = textures.knit();
  const gloveMat = new THREE.MeshPhysicalMaterial({ color: 0x0c0e13, roughness: .86, sheen: 1, sheenRoughness: .42, sheenColor: new THREE.Color(0x56658a), normalMap: knit, normalScale: new THREE.Vector2(.55, .55) });
  hand.material = gloveMat;
  const wire = new THREE.SkinnedMesh(hand.geometry, new THREE.MeshBasicMaterial({ color: 0x5b97ff, wireframe: true, transparent: true, opacity: 0, depthWrite: false }));
  wire.frustumCulled = false; hand.parent.add(wire); wire.bind(skel, hand.bindMatrix);

  // ----- dorsal surface finder over the rest-pose vertices
  const pos = hand.geometry.attributes.position;
  const verts = []; for (let i = 0; i < pos.count; i++) verts.push(V().fromBufferAttribute(pos, i));
  function surface(p, d, axis, halfLen = .0045, halfW = .0068) {
    let best = -1, w = V(), lat = V();
    for (const v of verts) {
      w.subVectors(v, p); const along = w.dot(axis);
      if (Math.abs(along) > halfLen) continue;
      lat.copy(w).addScaledVector(axis, -along);
      const h = lat.dot(d); const side = lat.addScaledVector(d, -h).length();
      if (side < halfW && h > best) best = h;
    }
    return best > 0 ? best : .008;
  }

  // ----- flex sensors (skinned ribbons that bend with each finger)
  const stripTex = textures.flex(false), stripEm = textures.flex(true);
  const stripMat = new THREE.MeshPhysicalMaterial({ map: stripTex, emissiveMap: stripEm, emissive: 0xff2a44, emissiveIntensity: 0, roughness: .48, metalness: .35, clearcoat: .35, clearcoatRoughness: .4, side: THREE.DoubleSide });
  const strips = [], stripInfo = {};
  for (const f of FINGERS) {
    const names = CHAINS[f], j = names.map(P);
    const thumb = f === 'thumb';
    const guess = thumb ? V().copy(dorsal).multiplyScalar(.62).addScaledVector(across, -.78).normalize() : dorsal.clone();
    const start = V().lerpVectors(j[1], j[0], thumb ? .12 : .2);
    const tipDir = V().subVectors(j[j.length - 1], j[j.length - 2]).normalize();
    const end = V().copy(j[j.length - 1]).addScaledVector(tipDir, thumb ? -.005 : -.0065);
    const poly = [start, ...j.slice(1, -1), end];
    // arc-length sampling
    const lens = [0]; for (let i = 1; i < poly.length; i++) lens.push(lens[i - 1] + poly[i].distanceTo(poly[i - 1]));
    const L = lens[lens.length - 1], S = 40, pts = [], axes = [], segs = [];
    for (let s = 0; s <= S; s++) {
      const d = s / S * L; let k = 1; while (k < poly.length - 1 && lens[k] < d) k++;
      const t = (d - lens[k - 1]) / (lens[k] - lens[k - 1]);
      pts.push(V().lerpVectors(poly[k - 1], poly[k], t));
      axes.push(V().subVectors(poly[k], poly[k - 1]).normalize());
      segs.push({ k, t, d });
    }
    const hs = pts.map((p, i) => { const d = guess.clone().addScaledVector(axes[i], -guess.dot(axes[i])).normalize(); return { d, h: surface(p, d, axes[i]) }; });
    for (let i = 0; i < hs.length; i++) { let a = 0, n = 0; for (let k = -3; k <= 3; k++) { const q = hs[i + k]; if (q) { a += q.h; n++; } } hs[i].hs = a / n; }
    const position = [], normal = [], uv = [], si = [], sw = [], index = [];
    const boneIdx = names.map(n => skel.bones.indexOf(bone(n)));
    const centerLine = [];
    for (let s = 0; s <= S; s++) {
      const { d, hs: h } = hs[s];
      const c = V().copy(pts[s]).addScaledVector(d, h + .0013);
      centerLine.push(c.clone());
      const w = V().crossVectors(axes[s], d).normalize().multiplyScalar(.0032);
      for (const sg of [-1, 1]) { position.push(c.x + w.x * sg, c.y + w.y * sg, c.z + w.z * sg); normal.push(d.x, d.y, d.z); uv.push(sg < 0 ? 0 : 1, 1 - s / S); }
      // bone weights: segment k-1 -> bone index k-1 (start segment belongs to metacarpal), blended near joints
      const { k, d: dist } = segs[s];
      const jointAt = lens[k - 1], nextJoint = lens[k];
      let a = k - 1, b = k - 1, wb = 0;
      const blend = .004;
      if (dist - jointAt < blend && k - 2 >= 0) { b = k - 2; wb = .5 - (dist - jointAt) / blend * .5; }
      else if (nextJoint - dist < blend && k < names.length - 1) { b = k; wb = .5 - (nextJoint - dist) / blend * .5; }
      for (let v2 = 0; v2 < 2; v2++) { si.push(boneIdx[a], boneIdx[b], 0, 0); sw.push(1 - wb, wb, 0, 0); }
      if (s < S) { const o = s * 2; index.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    g.setIndex(index);
    const m = new THREE.SkinnedMesh(g, stripMat);
    m.frustumCulled = false; hand.parent.add(m); m.bind(skel, hand.bindMatrix);
    strips.push(m);
    stripInfo[f] = { base: centerLine[0].clone(), mid: centerLine[Math.round(S * .55)].clone(), line: centerLine, dir: hs[0].d.clone() };
  }

  // ----- electronics on the back of the hand (board space in mm: x toward the pinky, y up, z toward the wrist)
  // Layout follows the prototype photo: stripboard on the back of the hand, ESP32 across the wrist end,
  // Li-Po pouch below it toward the knuckles, narrow power module on the pinky edge.
  const BW = 68, BD = 66;
  const elec = new THREE.Group(); elec.name = 'electronics';
  const kn = P('middle-finger-phalanx-proximal');
  const boardC = kn.clone().addScaledVector(toWrist, .008 + BD / 2000).addScaledVector(across, .005);
  let top = -1;
  for (const v of verts) {
    const w = V().subVectors(v, boardC);
    if (Math.abs(w.dot(toWrist)) < BD / 2000 && Math.abs(w.dot(across)) < BW / 2000) top = Math.max(top, w.dot(dorsal));
  }
  boardC.addScaledVector(dorsal, top + .0025);
  elec.position.copy(boardC);
  elec.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, dorsal, toWrist));
  elec.scale.setScalar(.001);
  hand.parent.add(elec);

  const parts = { board: perfboard(BW, BD), lipo: lipo(), esp: esp32(), mpu: mpu6050(), boost: boost(), header: header(5) };
  const lay = {
    board: { p: [0, 0, 0], r: 0, ex: [0, 0, 0] },
    header: { p: [-21, 1.6, -29.5], r: 0, ex: [0, 14, 0] },
    mpu: { p: [-22.5, 4.1, -10.5], r: 0, ex: [0, 75, -96] },
    lipo: { p: [12.5, 1.6, -15.5], r: -Math.PI / 2, ex: [0, 44, -17] },
    boost: { p: [28.5, 4.1, 16], r: 0, ex: [0, 28, 68] },
    esp: { p: [-3.5, 4.1, 17.5], r: 0, ex: [0, 105, -8] },
  };
  for (const k in parts) { const o = parts[k], l = lay[k]; o.position.fromArray(l.p); o.rotation.y = l.r; o.userData.base = o.position.clone(); o.userData.ex = new THREE.Vector3().fromArray(l.ex); elec.add(o); }

  // planned parts (not built yet): outlines only, floating beside the board
  const planned = new THREE.Group();
  const df = ghost(dfplayer(), 0xff6b7d), spk = ghost(speaker(), 0xff6b7d);
  df.position.set(-14, 0, 0); spk.position.set(16, 0, 0); spk.scale.setScalar(.85);
  planned.add(df, spk); planned.position.set(0, 64, -4); planned.visible = false;
  elec.add(planned);

  // wires (board space). ESP32 DevKit 30-pin: finger-side row = EN column (36/VP, 34, 35, 32, 33 ...),
  // wrist-side row = D23 column (22 = SCL, 21 = SDA, 3V3 at the USB end).
  const inv = new THREE.Matrix4().compose(elec.position, elec.quaternion, elec.scale).invert();
  const toBoard = p => p.clone().applyMatrix4(inv);
  const wires = new THREE.Group(); wires.name = 'wires'; elec.add(wires);
  const curves = { flex: [], i2c: [], power: [] };
  const espX = lay.esp.p[0], espZ = lay.esp.p[2];
  const pinAt = (i, row) => new THREE.Vector3(espX - 17.8 + i * 2.54, 4.4, espZ + row * 12.7);
  const tube = (pts, color, r = .55) => {
    const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    const m = new THREE.Mesh(new THREE.TubeGeometry(c, 80, r, 6, false), new THREE.MeshStandardMaterial({ color, roughness: .42 }));
    wires.add(m); return c;
  };
  const flexPin = { thumb: 9, index: 8, middle: 11, ring: 10, pinky: 13 };   // GPIO 32, 33, 34, 35, 36
  FINGERS.forEach((f, i) => {
    const s = toBoard(stripInfo[f].base), e = pinAt(flexPin[f], -1);
    const h = 9 + i * 1.6;
    curves.flex.push(tube([s, new THREE.Vector3(s.x, s.y + 4, s.z + 2), new THREE.Vector3(s.x * .7 + e.x * .3, h + 3, -36 + i * 1.5), new THREE.Vector3(s.x * .3 + e.x * .7, h + 4, -14), new THREE.Vector3(e.x, h, e.z - 6), e], WIRE_COLORS[f]));
  });
  const mpuPin = k => new THREE.Vector3(lay.mpu.p[0] - 8.9 + k * 2.54, 4.4, lay.mpu.p[2] + 6.6);
  [[0xd8262f, 0, 0], [0x18191c, 1, 1], [0xf4f4f4, 2, 13], [0x2f7bf2, 3, 10]].forEach(([c, k, pin], n) => {   // VCC->3V3, GND, SCL->22, SDA->21
    const s = mpuPin(k), e = pinAt(pin, 1);
    curves.i2c.push(tube([s, new THREE.Vector3(s.x, 12 + n, s.z + 3), new THREE.Vector3(s.x * .5 + e.x * .5, 20 + n * 1.5, 18), new THREE.Vector3(e.x, 14 + n, e.z + 7), e], c, .5));
  });
  const lip = new THREE.Vector3(lay.lipo.p[0] - 25.5, 4, lay.lipo.p[2]);
  const bIn = new THREE.Vector3(lay.boost.p[0] - 1.27, 4.4, lay.boost.p[2] + 11.3), bOut = new THREE.Vector3(lay.boost.p[0] + 3.81, 4.4, lay.boost.p[2] + 11.3);
  curves.power.push(tube([lip.clone().add(new THREE.Vector3(0, 0, -2)), new THREE.Vector3(lip.x - 6, 11, lip.z), new THREE.Vector3(6, 16, -2), new THREE.Vector3(bIn.x - 2, 12, bIn.z + 5), bIn], 0xd8262f, .6));
  curves.power.push(tube([lip.clone().add(new THREE.Vector3(0, 0, 2)), new THREE.Vector3(lip.x - 4, 9, lip.z + 4), new THREE.Vector3(8, 13, 2), new THREE.Vector3(bIn.x - 4.5, 10, bIn.z + 6), new THREE.Vector3(bIn.x - 2.54, 4.4, bIn.z)], 0x18191c, .6));
  curves.power.push(tube([bOut, new THREE.Vector3(bOut.x + 2, 12, bOut.z + 4), new THREE.Vector3(10, 18, 36), new THREE.Vector3(pinAt(0, -1).x - 6, 14, 6), pinAt(0, -1)], 0xd8262f, .6));

  // own copies of every material so the glove fades independently
  const mats = new Set();
  const own = o => { if (!o.isMesh || o.userData.ghost) return; if (Array.isArray(o.material)) o.material = o.material.map(m => { const c = m.clone(); mats.add(c); return c; }); else { o.material = o.material.clone(); mats.add(o.material); } };
  for (const k in parts) parts[k].traverse(own);
  wires.traverse(own);
  mats.add(gloveMat); mats.add(stripMat);
  const wireMats = []; wires.traverse(o => { if (o.isMesh) wireMats.push(o.material); });
  hand.userData.ghost = true;

  // blueprint outlines
  const bpLine = new THREE.LineBasicMaterial({ color: 0x5b97ff, transparent: true, opacity: 0, depthWrite: false });
  for (const k in parts) addEdges(parts[k], bpLine, 30);

  // emissive LEDs on the glove board
  const leds = []; parts.esp.traverse(o => { if (o.isMesh && o.material.emissiveIntensity > 2) leds.push(o.material); });

  // ----- anchors for labels (local objects that follow the glove)
  const anchor = (parent, p) => { const o = new THREE.Object3D(); o.position.copy(p); parent.add(o); return o; };
  const anchors = {
    esp: anchor(parts.esp, new THREE.Vector3(9, 6, 0)),
    mpu: anchor(parts.mpu, new THREE.Vector3(1, 3, -1)),
    lipo: anchor(parts.lipo, new THREE.Vector3(0, 7.5, -4)),
    boost: anchor(parts.boost, new THREE.Vector3(0, 4, -3)),
    board: anchor(parts.board, new THREE.Vector3(-26, 1.8, 24)),
    header: anchor(parts.header, new THREE.Vector3(0, 8.5, 0)),
    planned: anchor(planned, new THREE.Vector3(0, 6, 0)),
    flex: anchor(hand.parent, stripInfo.index.mid),
    flexMid: anchor(hand.parent, stripInfo.middle.mid),
    flexRing: anchor(hand.parent, stripInfo.ring.mid),
    flexPinky: anchor(hand.parent, stripInfo.pinky.mid),
    flexThumb: anchor(hand.parent, stripInfo.thumb.mid),
    wrist: anchor(hand.parent, P('wrist')),
    flexPins: anchor(wires, pinAt(10, -1).add(new THREE.Vector3(0, 1, 0))),
    i2cPins: anchor(wires, pinAt(12, 1).add(new THREE.Vector3(0, 1, 0))),
    power: anchor(wires, bOut.clone().add(new THREE.Vector3(0, 4, 0))),
  };


  // ----- finger posing by forward kinematics (joints are independent in this rig)
  const fingerAxis = {};
  for (const f of FINGERS) {
    const n = CHAINS[f], dir = V().subVectors(P(n[n.length - 1]), P(n[1])).normalize();
    const d = f === 'thumb' ? stripInfo.thumb.dir : dorsal;
    fingerAxis[f] = V().crossVectors(d, dir).normalize();
  }
  const q = new THREE.Quaternion(), tmp = V();
  function pose(curl) {
    for (const f of FINGERS) {
      const c = clamp(curl[f] ?? 0, -0.2, 1), ch = CHAINS[f].map(bone);
      const ang = f === 'thumb' ? [c * .45, c * .9, 0] : [c * 1.2, c * 1.55, c * .95];
      let cum = 0;
      for (let i = 1; i < ch.length; i++) {
        const r = rest.get(ch[i]);
        if (i > 1) { tmp.subVectors(r.p, rest.get(ch[i - 1]).p).applyQuaternion(q); ch[i].position.copy(ch[i - 1].position).add(tmp); }
        else ch[i].position.copy(r.p);
        cum += ang[i - 1] || 0;
        q.setFromAxisAngle(fingerAxis[f], cum);
        ch[i].quaternion.copy(q).multiply(r.q);
      }
    }
  }

  // ----- surface sampling for the particle version of the glove (pivot space)
  function sample(n, seed = 7) {
    root.updateMatrixWorld(true);
    const r = rng(seed), out = new Float32Array(n * 3), kind = new Uint8Array(n);
    const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const idx = hand.geometry.index.array, tri = idx.length / 3;
    const a = V(), b = V(), c = V(), cdf = new Float32Array(tri); let acc = 0;
    const vp = []; for (let i = 0; i < pos.count; i++) vp.push(hand.getVertexPosition(i, V()).applyMatrix4(hand.matrixWorld).applyMatrix4(toRoot));
    for (let t = 0; t < tri; t++) { a.copy(vp[idx[t * 3]]); b.copy(vp[idx[t * 3 + 1]]); c.copy(vp[idx[t * 3 + 2]]); acc += V().crossVectors(b.sub(a), c.sub(a)).length() * .5; cdf[t] = acc; }
    const boxes = [[parts.board, [BW, 1.6, BD], [0, .8, 0]], [parts.lipo, [34, 7, 50], [0, 3.5, 0]], [parts.esp, [51, 3, 28], [0, 2, 0]]];
    for (let i = 0; i < n; i++) {
      const u = r();
      if (u < .8) {
        const x = r() * acc; let lo = 0, hi = tri - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cdf[m] < x) lo = m + 1; else hi = m; }
        let s1 = r(), s2 = r(); if (s1 + s2 > 1) { s1 = 1 - s1; s2 = 1 - s2; }
        a.copy(vp[idx[lo * 3]]); b.copy(vp[idx[lo * 3 + 1]]).sub(a); c.copy(vp[idx[lo * 3 + 2]]).sub(a);
        a.addScaledVector(b, s1).addScaledVector(c, s2); a.toArray(out, i * 3); kind[i] = 0;
      } else if (u < .9) {
        const f = stripInfo[FINGERS[Math.floor(r() * 5)]], k = r() * (f.line.length - 1), i0 = Math.floor(k);
        a.lerpVectors(f.line[i0], f.line[Math.min(i0 + 1, f.line.length - 1)], k - i0).applyMatrix4(hand.parent.matrixWorld).applyMatrix4(toRoot);
        a.toArray(out, i * 3); kind[i] = 1;
      } else {
        const [o, s, off] = boxes[Math.floor(r() * boxes.length)];
        a.set((r() - .5) * s[0] + off[0], (r() - .5) * s[1] + off[1], (r() - .5) * s[2] + off[2]).applyMatrix4(o.matrixWorld).applyMatrix4(toRoot);
        a.toArray(out, i * 3); kind[i] = 2;
      }
    }
    return { pos: out, kind };
  }

  // ----- per-frame state
  let alpha = -1;
  function setAlpha(a) {
    if (Math.abs(a - alpha) < 1e-3) return;
    alpha = a; const tr = a < .999;
    for (const m of mats) { if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = a; m.depthWrite = a > .35; }
  }
  function update(st, t) {
    setAlpha(st.alpha);
    const ex = st.explode;
    for (const k in parts) { const o = parts[k]; o.position.copy(o.userData.base).addScaledVector(o.userData.ex, ex); }
    planned.visible = st.planned > .01;
    planned.position.set(62 * (1 - ex), 22 + ex * 126, 10 - ex * 4);   // beside the board, or high above it when exploded
    df.userData.ghostMats.forEach((m, i) => m.opacity = (i ? .85 : .07) * st.planned);
    spk.userData.ghostMats.forEach((m, i) => m.opacity = (i ? .85 : .07) * st.planned);
    wires.visible = st.wires > .01;
    for (const m of wireMats) { const tr = st.wires * st.alpha < .999; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = st.wires * st.alpha; }
    bpLine.opacity = st.blueprint * .9;
    wire.material.opacity = st.blueprint * .5;
    wire.visible = st.blueprint > .004;
    root.visible = st.alpha > .004 || st.blueprint > .004;
    stripMat.emissiveIntensity = st.glow * (1.6 + .8 * Math.sin(t * 6));
    for (const m of leds) m.emissiveIntensity = 3 + st.led * 9 * (.6 + .4 * Math.sin(t * 14));
    pose(st.curl);
  }

  return { root, hand, elec, parts, planned, wires, curves, anchors, stripInfo, sample, update, pose, dorsal, bone };
}
