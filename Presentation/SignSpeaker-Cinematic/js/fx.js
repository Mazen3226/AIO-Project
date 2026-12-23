// Atmosphere: the morphing particle field, giant backdrop words and the background gradient.
import * as THREE from 'three';
import { rng, gauss, clamp, Spring } from './util.js';

const C = hex => new THREE.Color(hex);
export const PAL = {
  red: C('#ff2a40'), red2: C('#c8102e'), redL: C('#ff6b7d'), redXL: C('#ffb0ba'),
  blue: C('#3d7bff'), blue2: C('#0b4f9c'), blueL: C('#9ec2ff'), white: C('#f4f6ff'),
};

// ---------------- particles ----------------
const VS = `
attribute vec3 color; attribute float size; attribute float alpha;
uniform float uScale, uOpacity;
varying vec3 vC; varying float vA;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(size * uScale / max(-mv.z, 0.05), 1.0, 64.0);
  vC = color; vA = alpha * uOpacity;
}`;
const FS = `
varying vec3 vC; varying float vA;
void main(){
  vec2 p = gl_PointCoord - 0.5; float d = length(p);
  float a = smoothstep(0.5, 0.0, d); a *= a;
  float core = smoothstep(0.18, 0.0, d);
  gl_FragColor = vec4(vC * (a + core * 0.6), vA * a);
}`;

export class Particles {
  constructor(N = 9000) {
    this.N = N;
    const r = rng(11);
    this.R = new Float32Array(N * 4).map(() => r());
    const gr = rng(23); this.G = new Float32Array(N * 3).map(() => gauss(gr));
    this.pos = new Float32Array(N * 3); this.vel = new Float32Array(N * 3);
    this.A = { p: new Float32Array(N * 3), c: new Float32Array(N * 3), s: new Float32Array(N), a: new Float32Array(N), d: new Uint8Array(N) };
    this.B = { p: new Float32Array(N * 3), c: new Float32Array(N * 3), s: new Float32Array(N), a: new Float32Array(N), d: new Uint8Array(N) };
    this.col = new Float32Array(N * 3); this.siz = new Float32Array(N); this.alp = new Float32Array(N);
    this.switchAt = new Float32Array(N);
    for (let i = 0; i < N; i++) { this.pos[i * 3] = (this.R[i * 4] - .5) * 3; this.pos[i * 3 + 1] = (this.R[i * 4 + 1] - .5) * 2; this.pos[i * 3 + 2] = -1 - this.R[i * 4 + 2]; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('size', new THREE.BufferAttribute(this.siz, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('alpha', new THREE.BufferAttribute(this.alp, 1).setUsage(THREE.DynamicDrawUsage));
    this.mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { uScale: { value: 800 }, uOpacity: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    this.points = new THREE.Points(g, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    this.prev = null; this.cur = null; this.opacity = new Spring(0, 8); this.turb = 1;
  }
  set(shape, now, spread = .9) {
    if (shape === this.cur) return;
    this.prev = this.cur; this.cur = shape;
    const N = this.N;
    let lo = 1e9, hi = -1e9; for (let i = 0; i < N; i++) { const x = this.pos[i * 3]; if (x < lo) lo = x; if (x > hi) hi = x; }
    const w = Math.max(hi - lo, 1e-3);
    for (let i = 0; i < N; i++) this.switchAt[i] = now + ((this.pos[i * 3] - lo) / w * .65 + this.R[i * 4 + 3] * .35) * spread;
  }
  update(dt, t, ctx) {
    const N = this.N, P = this.pos, Vv = this.vel, R = this.R;
    if (this.prev) this.prev.fill(this.A, t, ctx, this);
    if (this.cur) this.cur.fill(this.B, t, ctx, this);
    const turb = (this.cur && this.cur.turb) ?? .6;
    let pending = false;
    for (let i = 0; i < N; i++) {
      const useB = !this.prev || t >= this.switchAt[i]; if (!useB) pending = true;
      const S = useB ? this.B : this.A, i3 = i * 3;
      // particles riding a looping path snap to it once they have arrived, so they never fly back across
      if (S.d[i] && useB && t - this.switchAt[i] > 1.3) {
        for (let a = 0; a < 3; a++) { P[i3 + a] = S.p[i3 + a]; Vv[i3 + a] = 0; this.col[i3 + a] = S.c[i3 + a]; }
        this.siz[i] = S.s[i]; this.alp[i] = S.a[i];
        continue;
      }
      const k = 7 + R[i * 4 + 1] * 9, c = 2 * Math.sqrt(k) * .82;
      for (let a = 0; a < 3; a++) {
        const sw = Math.sin(t * (.6 + R[i * 4 + a] * .9) + R[i * 4 + 3] * 40 + a * 2.1) * turb * .02;
        Vv[i3 + a] += (k * (S.p[i3 + a] - P[i3 + a]) - c * Vv[i3 + a] + sw) * dt;
        P[i3 + a] += Vv[i3 + a] * dt;
        this.col[i3 + a] += (S.c[i3 + a] - this.col[i3 + a]) * Math.min(1, dt * 4);
      }
      this.siz[i] += (S.s[i] - this.siz[i]) * Math.min(1, dt * 4);
      this.alp[i] += (S.a[i] - this.alp[i]) * Math.min(1, dt * 3.5);
    }
    if (!pending) this.prev = null;
    const g = this.points.geometry;
    for (const n of ['position', 'color', 'size', 'alpha']) g.attributes[n].needsUpdate = true;
    this.mat.uniforms.uOpacity.value = this.opacity.step(dt);
    this.points.visible = this.mat.uniforms.uOpacity.value > .003;
  }
}

// ---- shapes: each writes target position/colour/size/alpha for a range of particles
let DIRECT = 0;
function put(S, i, x, y, z, col, size, alpha) {
  S.d[i] = DIRECT;
  S.p[i * 3] = x; S.p[i * 3 + 1] = y; S.p[i * 3 + 2] = z;
  S.c[i * 3] = col.r; S.c[i * 3 + 1] = col.g; S.c[i * 3 + 2] = col.b;
  S.s[i] = size; S.a[i] = alpha;
}
const tmpC = new THREE.Color();

export function composite(parts, turb = .6) {
  // parts: [[shape, fraction], ...]
  return {
    turb,
    fill(S, t, ctx, ps) {
      let i0 = 0; const N = ps.N;
      parts.forEach(([sh, f], k) => { const i1 = k === parts.length - 1 ? N : Math.min(N, i0 + Math.round(f * N)); DIRECT = sh.direct ? 1 : 0; sh.range(S, i0, i1, t, ctx, ps); i0 = i1; });
      DIRECT = 0;
    },
  };
}
const single = (sh, turb) => composite([[sh, 1]], turb);

export const shapes = {
  dust({ box = [2.6, 1.5, 2.2], center = [0, 0, -.5], alpha = .55 } = {}) {
    return {
      range(S, i0, i1, t, ctx, ps) {
        const R = ps.R;
        for (let i = i0; i < i1; i++) {
          const a = R[i * 4], b = R[i * 4 + 1], c = R[i * 4 + 2], d = R[i * 4 + 3];
          const x = center[0] + (a - .5) * box[0] + Math.sin(t * .05 + d * 20) * .04;
          const y = center[1] + (b - .5) * box[1] + Math.sin(t * .07 + a * 30) * .03;
          const z = center[2] + (c - .5) * box[2];
          tmpC.copy(d < .3 ? PAL.red : d < .38 ? PAL.redL : d < .9 ? PAL.blue : PAL.blueL);
          put(S, i, x, y, z, tmpC, .0035 + a * .006, alpha * (.15 + .85 * b * b));
        }
      },
    };
  },
  glove(samples, matrix, { alpha = 1, size = .0021 } = {}) {
    const v = new THREE.Vector3();
    return {
      range(S, i0, i1, t, ctx, ps) {
        const M = matrix(), n = samples.kind.length;
        for (let i = i0; i < i1; i++) {
          const j = (i * 7919) % n, k = samples.kind[j];
          v.fromArray(samples.pos, j * 3).applyMatrix4(M);
          const d = ps.R[i * 4 + 3];
          tmpC.copy(k === 1 ? PAL.redL : k === 2 ? (d < .5 ? PAL.white : PAL.red) : (d < .72 ? PAL.blue : d < .9 ? PAL.blueL : PAL.red));
          put(S, i, v.x, v.y, v.z, tmpC, size * (k === 1 ? 1.3 : 1) * (.7 + ps.R[i * 4] * .6), alpha * (k === 0 ? .55 : 1));
        }
      },
    };
  },
  wave({ center = [0, 0, 0], width = .5, height = .07, strands = 5, broken = 0, speed = 1.4, alpha = 1, cols = [PAL.red, PAL.blue] } = {}) {
    return {
      range(S, i0, i1, t, ctx, ps) {
        const R = ps.R;
        for (let i = i0; i < i1; i++) {
          const u = R[i * 4], s = Math.floor(R[i * 4 + 1] * strands), j = R[i * 4 + 2];
          const env = Math.pow(Math.sin(Math.PI * u), 1.4);
          let amp = env * height * (1 - s / strands * .55);
          let y = Math.sin(u * 26 + t * speed * 3 + s * .7) * Math.sin(u * 7 - t * speed + s) * amp;
          let x = (u - .5) * width, z = (s - strands / 2) * .006;
          let a = alpha;
          if (broken > 0) {
            const gap = (Math.sin(u * 23.7) + Math.sin(u * 61.1)) > .45;
            y *= 1 - broken * .92;
            if (gap) { y -= broken * (.03 + j * .18); x += (j - .5) * .03 * broken; z += (R[i * 4 + 3] - .5) * .12 * broken; a *= 1 - broken * .55; }
          }
          y += (j - .5) * .0035; z += (R[i * 4 + 3] - .5) * .004;
          tmpC.copy(cols[0]).lerp(cols[1], u);
          put(S, i, center[0] + x, center[1] + y, center[2] + z, tmpC, .0026 + j * .0022, a * (.35 + .65 * env));
        }
      },
    };
  },
  clusters({ center = [0, 0, 0], groups, spin = .12, alpha = 1 }) {
    // groups: [{ c:[x,y,z], r, col }]; the remaining 22% is a faint field
    const v = new THREE.Vector3(), q = new THREE.Quaternion(), ax = new THREE.Vector3(0, 1, 0);
    return {
      range(S, i0, i1, t, ctx, ps) {
        const R = ps.R; q.setFromAxisAngle(ax, t * spin);
        const n = i1 - i0;
        for (let i = i0; i < i1; i++) {
          const f = (i - i0) / n, G = ps.G;
          if (f < .78) {
            const g = groups[Math.floor(f / .78 * groups.length)];
            v.set(G[i * 3] * g.r, G[i * 3 + 1] * g.r, G[i * 3 + 2] * g.r).add(new THREE.Vector3().fromArray(g.c));
            tmpC.copy(g.col);
            v.applyQuaternion(q);
            put(S, i, center[0] + v.x, center[1] + v.y, center[2] + v.z, tmpC, .0032 + R[i * 4] * .003, alpha * .85);
          } else {
            v.set((R[i * 4] - .5) * .9, (R[i * 4 + 1] - .5) * .55, (R[i * 4 + 2] - .5) * .7).applyQuaternion(q);
            tmpC.copy(R[i * 4 + 3] < .5 ? PAL.blue : PAL.red2);
            put(S, i, center[0] + v.x, center[1] + v.y, center[2] + v.z, tmpC, .003, alpha * .3);
          }
        }
      },
      rotate(p) { return p.clone().applyQuaternion(q).add(new THREE.Vector3().fromArray(center)); },
    };
  },
  text(word, { center = [0, 0, 0], height = .12, alpha = 1, cols = [PAL.redL, PAL.blueL] } = {}) {
    const pts = sampleText(word);
    return {
      range(S, i0, i1, t, ctx, ps) {
        const R = ps.R, n = pts.length / 2;
        for (let i = i0; i < i1; i++) {
          const j = (i * 104729) % n, x = pts[j * 2], y = pts[j * 2 + 1];
          const tw = .5 + .5 * Math.sin(t * 2 + R[i * 4] * 30);
          tmpC.copy(cols[0]).lerp(cols[1], clamp(x * .5 + .5));
          put(S, i, center[0] + x * height * pts.aspect * .5, center[1] + y * height * .5, center[2] + (R[i * 4 + 2] - .5) * .012, tmpC, .0026 + R[i * 4 + 1] * .0018, alpha * (.55 + .45 * tw));
        }
      },
    };
  },
  stream(curves, { speed = .22, radius = .006, alpha = 1, lead = 0, matrix = null, size = 1 } = {}) {
    const v = new THREE.Vector3();
    // curves: [{ curve, col, w (weight), speed }]
    const tables = curves.map(c => { const n = 160, a = new Float32Array((n + 1) * 3); for (let k = 0; k <= n; k++) c.curve.getPointAt(k / n).toArray(a, k * 3); return { a, n, ...c }; });
    const total = curves.reduce((s, c) => s + (c.w ?? 1), 0);
    return {
      direct: true,
      range(S, i0, i1, t, ctx, ps) {
        const R = ps.R, n = i1 - i0;
        for (let i = i0; i < i1; i++) {
          let f = (i - i0) / n * total, ci = 0; while (ci < tables.length - 1 && f > (tables[ci].w ?? 1)) { f -= tables[ci].w ?? 1; ci++; }
          const T = tables[ci];
          let u = (R[i * 4] + t * (T.speed ?? speed) * (.75 + R[i * 4 + 1] * .5)) % 1;
          if (lead) u = Math.min(u, 1);
          const kf = u * T.n, k = Math.floor(kf), fr = kf - k, a = T.a;
          const x = a[k * 3] + (a[k * 3 + 3] - a[k * 3]) * fr, y = a[k * 3 + 1] + (a[k * 3 + 4] - a[k * 3 + 1]) * fr, z = a[k * 3 + 2] + (a[k * 3 + 5] - a[k * 3 + 2]) * fr;
          const j = radius * (T.radius ?? 1);
          tmpC.copy(T.col);
          const edge = Math.min(1, Math.sin(Math.PI * u) * 3);
          v.set(x + (R[i * 4 + 2] - .5) * j, y + (R[i * 4 + 3] - .5) * j, z + (R[i * 4 + 1] - .5) * j);
          if (matrix) v.applyMatrix4(matrix());
          put(S, i, v.x, v.y, v.z, tmpC, (.003 + R[i * 4 + 2] * .003) * (T.size ?? size), alpha * edge);
        }
      },
    };
  },
  ring({ center = [0, 0, 0], radius = .3, tilt = .35, spin = .08, thick = .03, alpha = .9 } = {}) {
    const v = new THREE.Vector3(), e = new THREE.Euler(tilt, 0, .18);
    return {
      range(S, i0, i1, t, ctx, ps) {
        const R = ps.R;
        for (let i = i0; i < i1; i++) {
          const a = R[i * 4] * Math.PI * 2 + t * spin * (1 + R[i * 4 + 1] * .3), r = radius + ps.G[i * 3] * thick;
          v.set(Math.cos(a) * r, (R[i * 4 + 2] - .5) * thick * .8, Math.sin(a) * r).applyEuler(e);
          tmpC.copy(R[i * 4 + 3] < .5 ? PAL.red : PAL.blue).lerp(PAL.white, R[i * 4 + 1] < .1 ? .6 : 0);
          put(S, i, center[0] + v.x, center[1] + v.y, center[2] + v.z, tmpC, .0028 + R[i * 4 + 2] * .004, alpha * (.3 + .7 * R[i * 4 + 1]));
        }
      },
    };
  },
  column({ center = [0, 0, 0], size = [.36, .5, .24], speed = .045, alpha = .8 } = {}) {
    return {
      direct: true,
      range(S, i0, i1, t, ctx, ps) {
        const R = ps.R;
        for (let i = i0; i < i1; i++) {
          const h = (R[i * 4 + 1] + t * speed * (.6 + R[i * 4 + 3])) % 1;
          const sw = Math.sin(h * 8 + R[i * 4] * 6) * .012;
          tmpC.copy(PAL.red).lerp(PAL.blue, h);
          put(S, i, center[0] + (R[i * 4] - .5) * size[0] + sw, center[1] + (h - .5) * size[1], center[2] + (R[i * 4 + 2] - .5) * size[2], tmpC, .0024 + R[i * 4 + 2] * .0024, alpha * Math.sin(Math.PI * h));
        }
      },
    };
  },
  path({ points, alpha = .9, spread = .012 } = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const n = 300, a = new Float32Array((n + 1) * 3); for (let k = 0; k <= n; k++) curve.getPointAt(k / n).toArray(a, k * 3);
    return {
      direct: true,
      range(S, i0, i1, t, ctx, ps) {
        const R = ps.R;
        for (let i = i0; i < i1; i++) {
          const u = (R[i * 4] + t * .02) % 1, k = Math.floor(u * n);
          tmpC.copy(PAL.red).lerp(PAL.blue, u);
          put(S, i, a[k * 3] + ps.G[i * 3] * spread, a[k * 3 + 1] + (R[i * 4 + 2] - .5) * spread, a[k * 3 + 2] + (R[i * 4 + 3] - .5) * spread, tmpC, .0028 + R[i * 4 + 1] * .003, alpha);
        }
      },
    };
  },
};
shapes.single = single;

function sampleText(word) {
  const c = document.createElement('canvas'); c.width = 1400; c.height = 360;
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = '900 300px Archivo, "Arial Black", sans-serif';
  if ('fontStretch' in g) g.fontStretch = 'condensed';
  g.fillText(word, 700, 190);
  const d = g.getImageData(0, 0, c.width, c.height).data, pts = [];
  let minX = 1e9, maxX = -1e9;
  for (let y = 0; y < c.height; y += 3) for (let x = 0; x < c.width; x += 3) if (d[(y * c.width + x) * 4 + 3] > 128) { pts.push(x, y); minX = Math.min(minX, x); maxX = Math.max(maxX, x); }
  const out = new Float32Array(pts.length), w = maxX - minX, cx = (minX + maxX) / 2, h = 220;
  for (let i = 0; i < pts.length; i += 2) { out[i] = (pts[i] - cx) / (w / 2); out[i + 1] = -(pts[i + 1] - 190) / (h / 2); }
  out.aspect = w / h;
  return out;
}

// ---------------- backdrop words ----------------
export class Backdrop {
  constructor(scene) { this.scene = scene; this.items = new Map(); }
  make(text, { cols = ['#ff5468', '#6e0f1f'], width = 1.2, outline = false } = {}) {
    const key = text + cols.join() + outline;
    if (this.items.has(key)) return this.items.get(key);
    const c = document.createElement('canvas'); c.width = 2048; c.height = 560;
    const g = c.getContext('2d');
    let fs = 470; g.font = `900 ${fs}px Archivo, "Arial Black", sans-serif`;
    if ('fontStretch' in g) g.fontStretch = 'extra-condensed';
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const m = g.measureText(text); const sx = Math.min(1, 1960 / m.width);
    const gr = g.createLinearGradient(0, 40, 0, 520); gr.addColorStop(0, cols[0]); gr.addColorStop(1, cols[1]);
    g.save(); g.translate(1024, 0); g.scale(sx, 1);
    if (outline) { g.strokeStyle = gr; g.lineWidth = 3 / sx; g.strokeText(text, 0, 455); }
    else { g.fillStyle = gr; g.fillText(text, 0, 455); }
    g.restore();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 560 / 2048), mat);
    mesh.renderOrder = -2; mesh.visible = false;
    this.scene.add(mesh);
    const it = { mesh, mat, op: new Spring(0, 7), drift: new Spring(0, 5) };
    this.items.set(key, it); return it;
  }
  show(spec) {
    for (const it of this.items.values()) { it.op.t = 0; it.drift.t = -1; }
    if (!spec) return;
    const it = this.make(spec.text, spec);
    it.mesh.position.fromArray(spec.pos); it.mesh.rotation.set(0, spec.rotY ?? 0, 0);
    it.base = new THREE.Vector3().fromArray(spec.pos);
    it.op.t = spec.opacity ?? 1; if (it.op.v < .02) it.drift.snap(1); it.drift.t = 0;
  }
  update(dt) {
    for (const it of this.items.values()) {
      const o = it.op.step(dt), d = it.drift.step(dt);
      it.mat.opacity = Math.max(0, o); it.mesh.visible = o > .004;
      if (it.base) it.mesh.position.set(it.base.x + d * .12, it.base.y, it.base.z);
    }
  }
}

// ---------------- background ----------------
export function makeBackground() {
  const mat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { uTop: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uG1: { value: new THREE.Color() }, uG2: { value: new THREE.Color() }, uP1: { value: new THREE.Vector3() }, uP2: { value: new THREE.Vector3() }, uAspect: { value: 1.78 }, uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy * 2.0, 0.9999, 1.0); }',
    fragmentShader: `
      varying vec2 vUv; uniform vec3 uTop, uBot, uG1, uG2, uP1, uP2; uniform float uAspect, uTime;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){
        vec2 p = vUv; vec3 c = mix(uBot, uTop, smoothstep(0.0, 1.0, p.y));
        vec2 q1 = (p - uP1.xy) * vec2(uAspect, 1.0); c += uG1 * exp(-dot(q1, q1) / (uP1.z * uP1.z));
        vec2 q2 = (p - uP2.xy) * vec2(uAspect, 1.0); c += uG2 * exp(-dot(q2, q2) / (uP2.z * uP2.z));
        vec2 v = (p - 0.5) * vec2(uAspect * 0.62, 1.0); c *= 1.0 - smoothstep(0.35, 1.05, length(v)) * 0.75;
        c += (h(p * 913.0 + fract(uTime) * 37.0) - 0.5) * 0.006;
        gl_FragColor = vec4(max(c, 0.0), 1.0);
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  m.frustumCulled = false; m.renderOrder = -10;
  return m;
}
