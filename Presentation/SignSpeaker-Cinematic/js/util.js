// Small shared helpers: springs, easing and canvas textures.
import * as THREE from 'three';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const ease = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

// Critically damped spring: starts gently and settles without overshoot.
export class Spring {
  constructor(v = 0, k = 10) { this.v = v; this.t = v; this.vel = 0; this.k = k; }
  step(dt) {
    const c = 2 * Math.sqrt(this.k);
    this.vel += (this.k * (this.t - this.v) - c * this.vel) * dt;
    this.v += this.vel * dt;
    return this.v;
  }
  snap(v) { this.v = this.t = v; this.vel = 0; }
}

export class V3Spring {
  constructor(v, k = 10) { this.s = [new Spring(v.x, k), new Spring(v.y, k), new Spring(v.z, k)]; this.out = v.clone(); }
  set(v) { this.s[0].t = v.x; this.s[1].t = v.y; this.s[2].t = v.z; }
  snap(v) { this.s[0].snap(v.x); this.s[1].snap(v.y); this.s[2].snap(v.z); this.out.copy(v); }
  step(dt) { this.out.set(this.s[0].step(dt), this.s[1].step(dt), this.s[2].step(dt)); return this.out; }
}

export function canvasTex(w, h, draw, { srgb = true, repeat = null, aniso = 8 } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = aniso;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  t.userData.canvas = c;
  return t;
}

// Deterministic random numbers, so every rebuild looks the same.
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function gauss(r) { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
