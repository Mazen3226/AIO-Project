// SignSpeaker presentation: scene drawing. Every scene draws on a 1920 x 1080 canvas.
// t = position in the story (it waits at every stop), C = clocks that keep running while the story waits.
const W = 1920, H = 1080, FPS = 30, cv = document.getElementById('c'), g = cv.getContext('2d', { alpha: false });
const INK = '#0d1626', MUTE = '#52606f', RED = '#c8283c', BLUE = '#1f4fd1', LINE = '#9fb2c4', PALE = '#cddfee', SAGE = '#d6e5de', SAND = '#ebe2d8';
const SER = '"Bodoni Moda"', SAN = '"Instrument Sans"';
// ---------------------------------------------------------------- time helpers
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sg = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const io = x => x * x * x * (x * (6 * x - 15) + 10), out = x => 1 - (1 - x) ** 4, outx = x => 1 - (1 - x) ** 3;
const IO = (t, a, b) => io(sg(t, a, b)), OUT = (t, a, b) => out(sg(t, a, b)), BOX = (t, a, b, c, d) => Math.min(sg(t, a, b), 1 - sg(t, c, d));
// ---------------------------------------------------------------- media
const IM = {}, SEQ = {}, VID = {}, im = u => IM[u] || null; let lack = 0, now = 0;
class Seq {   // rendered 3D shot: frames are decoded shortly before they are needed
  constructor(m, buf, cap) { Object.assign(this, m); this.buf = buf; this.n = m.box.length; this.cap = cap; this.map = new Map(); this.busy = new Set(); this.last = {}; this.dir = {}; }
  async dec(f) { if (this.map.has(f) || this.busy.has(f)) return; this.busy.add(f); try { const b = await createImageBitmap(new Blob([this.buf.subarray(this.off[f], this.off[f + 1])], { type: 'image/webp' })); this.map.set(f, b); while (this.map.size > this.cap) { const k = this.map.keys().next().value; this.map.get(k).close(); this.map.delete(k); } } finally { this.busy.delete(f); } }
  ahead(f, d = 1, n = 9, loop = false) { for (let i = 0; i < n && this.busy.size < 6; i++) { let k = f + i * d; if (loop) k = ((k % this.n) + this.n) % this.n; if (k >= 0 && k < this.n) this.dec(k); } }
  get(f, ch = 0, loop = false) {
    f = Math.round(f); f = loop ? ((f % this.n) + this.n) % this.n : cl(f, 0, this.n - 1); const l = this.last[ch]; if (l !== undefined && f !== l) this.dir[ch] = Math.sign(f - l) * (loop && Math.abs(f - l) > this.n / 2 ? -1 : 1); this.last[ch] = f; this.ahead(f, this.dir[ch] || 1, 9, loop);
    let k = f; if (!this.map.has(f)) { let best = 1e9; k = -1; for (const q of this.map.keys()) { const d = Math.abs(q - f); if (d < best) { best = d; k = q; } } if (best > 3) lack++; if (k < 0 || best > 40) return null; }
    const b = this.map.get(k); this.map.delete(k); this.map.set(k, b); return { b, box: this.box[k], w: this.w, h: this.h };
  }
}
const seq = (n, f, ch, loop) => SEQ[n]?.get(f, ch, loop) || null, count = n => SEQ[n].n;
function vid(n) { const v = VID[n]; if (!v) return null; v.used = now; if (v.paused && !v.ended && !v.wait) { v.wait = true; v.play().catch(() => {}).finally(() => { v.wait = false; }); } if (v.readyState < 2) { lack++; return null; } return v; }
const ICON = ['flex', 'mpu', 'esp', 'batt', 'lcd', 'spk', 'esp2', 'batt2'], ico = n => im('icon_' + n);
// position in a shot while the story waits: runs once, slows down, then breathes between two frames
function play(x, fb, fa) { const D = 30, a = (fb - D) / FPS; if (x <= a) return Math.max(0, x * FPS); const w = x - a; if (w < 2) return fb - D + 30 * w - 7.5 * w * w; const P = Math.max(3, (fb - fa) / FPS * 1.5); return fb - (fb - fa) * (.5 - .5 * Math.cos(Math.PI * (w - 2) / P)); }
// repeating shot: the end melts into the beginning
function loopShot(n, x, P, cx, cy, s) { const c = x < 0 ? 0 : x % P, X = .45; if (x >= P && c < X) { const k = c / X; al(Math.min(1, 2 * (1 - k)), () => full(seq(n, (c + P) * FPS, 'tail'), cx, cy, s)); al(Math.min(1, 2 * k), () => full(seq(n, c * FPS), cx, cy, s)); } else full(seq(n, c * FPS), cx, cy, s); if (c > P - .7) SEQ[n]?.ahead(0, 1, 12); return c; }
// ---------------------------------------------------------------- drawing helpers
function al(a, fn) { if (a <= .002) return; g.save(); g.globalAlpha *= a; fn(); g.restore(); }
function at(x, y, s, fn) { g.save(); g.translate(x, y); g.scale(s, s); fn(); g.restore(); }
function cover(i, x, y, w, h, fx = .5, fy = .5, z = 1) { if (!i) return; const s = Math.max(w / i.width, h / i.height) * z, sw = w / s, sh = h / s; g.drawImage(i, (i.width - sw) * fx, (i.height - sh) * fy, sw, sh, x, y, w, h); }
function full(i, cx = W / 2, cy = H / 2, s = 1) { if (i) g.drawImage(i.b, cx - i.w * s / 2 + i.box[0] * s, cy - i.h * s / 2 + i.box[1] * s, i.box[2] * s, i.box[3] * s); }
function disc(x, y, r, fn) { g.save(); g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.clip(); fn(); g.restore(); }
// full-screen picture closing into (or opening from) a circle: never shows the picture's own edges
function iris(r, x1, y1, fn) { const k = io(sg(r, 540, 240)), x = mix(W / 2, x1, k), y = mix(H / 2, y1, k), z = Math.min(1, r / 540) * (r < 540 ? 1.01 : 1); disc(x, y, r, () => { g.translate(x, y); g.scale(z, z); g.translate(-W / 2, -H / 2); fn(); }); }
function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function card(x, y, w, h, r, fn, sh = 1) { g.save(); g.shadowColor = `rgba(24,44,70,${.20 * sh})`; g.shadowBlur = 60; g.shadowOffsetY = 26; g.fillStyle = '#fff'; rr(x, y, w, h, r); g.fill(); g.restore(); g.save(); rr(x, y, w, h, r); g.clip(); fn(); g.restore(); }
function tx(s, x, y, o = {}) { const { size = 26, font = SAN, w = 400, c = INK, a = 'left', ls = 0, op = font === SER ? Math.min(size, size > 150 ? 34 : 24) : size } = o, z = size / op; g.save(); g.translate(x, y); g.scale(z, z); g.font = `${w} ${op}px ${font}`; g.letterSpacing = ls / z + 'px'; g.textAlign = a; g.textBaseline = 'alphabetic'; g.fillStyle = c; if (o.fit) { const m = g.measureText(s).width * z, q = o.fit / m; g.scale(q, q); } g.fillText(s, a === 'center' ? ls / z / 2 : 0, 0); g.restore(); }
function crop(i, x, y, r, cx, cy, sz) { if (i) g.drawImage(i, cl(cx * i.width - sz / 2, 0, i.width - sz), cl(cy * i.height - sz / 2, 0, i.height - sz), sz, sz, x - r, y - r, 2 * r, 2 * r); }
// lines rise 14 px and settle; each line a little after the one before
function lines(L, x, y, lh, t, t0, o = {}, t1 = 1e9, st = .12, d = .8) { L.forEach((s, i) => { const k = OUT(t, t0 + i * st, t0 + i * st + d), q = 1 - IO(t, t1, t1 + .5); al(k * q, () => tx(s, x, y + i * lh + (1 - k) * 16 - (1 - q) * 10, o)); }); }
const TI = { size: 76, font: SER, w: 500, ls: -.6 }, H3 = { size: 38, font: SER, w: 600 }, BD = { size: 27, c: MUTE, w: 450 };
let grain, grainP;
function mkGrain() { grain = new OffscreenCanvas(512, 512); const q = grain.getContext('2d'), d = q.createImageData(512, 512); let s = 7; for (let i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 256; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } q.putImageData(d, 0, 0); grainP = g.createPattern(grain, 'repeat'); }
function studio(dy = 0) { const l = g.createLinearGradient(0, dy, 0, H + dy); l.addColorStop(0, '#d3e1ee'); l.addColorStop(.55, '#e6eef6'); l.addColorStop(1, '#f7f9fc'); g.fillStyle = l; g.fillRect(0, 0, W, H); const r = g.createRadialGradient(W / 2, 470, 60, W / 2, 470, 1050); r.addColorStop(0, 'rgba(255,255,255,.62)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, W, H); }
function shadow(x, y, w, h, a = .22) { g.save(); g.translate(x, y); g.scale(1, h / w); const r = g.createRadialGradient(0, 0, 0, 0, 0, w); r.addColorStop(0, `rgba(20,38,62,${a})`); r.addColorStop(1, 'rgba(20,38,62,0)'); g.fillStyle = r; g.fillRect(-w, -w, 2 * w, 2 * w); g.restore(); }
function head(ch, a, c = INK) { al(a, () => { tx('SignSpeaker', W / 2, 62, { size: 30, font: SER, w: 600, a: 'center', c }); tx(ch, 72, 60, { size: 21, w: 500, c }); tx('STA × AIO', W - 72, 60, { size: 21, w: 500, a: 'right', c }); }); }
function ghost(word, y, size, a, c = INK) { al(a, () => tx(word, W / 2, y, { size, font: SER, w: 500, a: 'center', c, ls: -2, fit: 1800 })); }
// line icons, 48 px box
const P = { apart: 'M13 12a5 5 0 1 1 0 10 5 5 0 0 1 0-10M4 38c0-6 4-10 9-10s9 4 9 10M35 12a5 5 0 1 1 0 10 5 5 0 0 1 0-10M26 38c0-6 4-10 9-10s9 4 9 10M24 6v3M24 14v3M24 22v3', mid: 'M24 8a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11M14 38c0-7 4-12 10-12s10 5 10 12M8 17a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7M3 35c0-4 2-7 5-7M40 17a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7M45 35c0-4-2-7-5-7', cam: 'M7 15h7l3-5h14l3 5h7a2 2 0 0 1 2 2v19a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V17a2 2 0 0 1 2-2zM24 18.5a7.5 7.5 0 1 1 0 15 7.5 7.5 0 0 1 0-15', book: 'M24 13c-4-3-9-4-17-4v26c8 0 13 1 17 4 4-3 9-4 17-4V9c-8 0-13 1-17 4zM24 13v26', talk: 'M6 9h24v16H18l-6 6v-6H6zM34 17h8v16h-5v6l-6-6H20v-3', place: 'M8 40V12l16-6 16 6v28zM20 40v-9h8v9M15 18h4M29 18h4M15 25h4M29 25h4', lap: 'M10 10h28v21H10zM5 37h38M17 21h3l2-5 3 10 2.500-7 1.500 2h2.500' };
function icon(n, x, y, r, a, bg = '#fff', c = INK) { al(a, () => { g.fillStyle = bg; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = 1.5; g.strokeStyle = LINE; g.stroke(); const s = r * 1.08 / 48; g.translate(x - 24 * s, y - 24 * s); g.scale(s, s); g.strokeStyle = c; g.lineWidth = 2.1 / 1; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(P[n])); }); }
// a component point: slides out from behind the product
function point(p, t, t0, ox, oy, t1 = 1e9) {
  const k = OUT(t, t0, t0 + .95), q = IO(t, t1, t1 + .6); if (k <= 0 || q >= 1) return; const x = mix(ox, p.x, k), y = mix(oy, p.y, k) - q * 160, r = 100 * mix(.45, 1, k);
  al(Math.min(1, k * 1.6) * (1 - q), () => { g.fillStyle = 'rgba(255,255,255,.72)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = 1.6; g.strokeStyle = LINE; g.stroke(); const i = ico(p.i), z = r * 2.12 * (p.z || 1); if (i) g.drawImage(i, x - z / 2, y - z / 2, z, z); });
  const e = OUT(t, t0 + .35, t0 + 1.1); al(e * (1 - q), () => { const yy = y + 100 + 50 + (1 - e) * 12; tx(p.h, x, yy, { ...H3, size: 40, a: 'center' }); p.b.forEach((s, j) => tx(s, x, yy + 42 + j * 35, { ...BD, size: 27, a: 'center' })); });
}
function item(ic, x, y, h, b, t, t0, right, t1 = 1e9, bg) { const k = OUT(t, t0, t0 + .8), q = 1 - IO(t, t1, t1 + .5), dx = (1 - k) * 34 * (right ? 1 : -1); icon(ic, x + dx, y, 62, k * q, bg); const e = OUT(t, t0 + .14, t0 + .95); al(e * q, () => { const X = x + (right ? -92 : 92), a = right ? 'right' : 'left', n = b.length; const y0 = y - (n * 34 + 40) / 2 + 28 + (1 - e) * 12; tx(h, X, y0, { ...H3, a }); b.forEach((s, j) => tx(s, X, y0 + 40 + j * 34, { ...BD, a })); }); }
function tag(t, a) { al(a, () => tx('Illustrative footage', W - 60, H - 46, { size: 20, w: 500, c: 'rgba(255,255,255,.72)', a: 'right' })); }
function veil(a = 1) { const l = g.createLinearGradient(0, H * .42, 0, H); l.addColorStop(0, 'rgba(8,14,24,0)'); l.addColorStop(1, `rgba(8,14,24,${.74 * a})`); g.fillStyle = l; g.fillRect(0, 0, W, H); }
function cap(L, t, a, b) { L.forEach((s, i) => { const k = OUT(t, a + i * .18, a + i * .18 + 1.1), q = 1 - IO(t, b, b + .6); al(k * q, () => { g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 26; tx(s, W / 2, H - 150 - (L.length - 1 - i) * 78 + (1 - k) * 14, { size: 62, font: SER, w: 500, a: 'center', c: '#fff' }); g.restore(); }); }); }

// ================================================================ the fifteen slides
// Slide k (0 = first) owns the story time from k * 40 s; u is the time inside a slide.
const NS = 15, S = k => k * 40, B0 = 14.8, D0 = 25.6;   // B0, D0: second and third part of the overview
const NAMES = ['Introduction', 'The problem', 'Project overview', 'Objectives', 'Hardware components', 'Circuit design', 'CAD design in SolidWorks', 'System architecture', 'Software', 'Recognition and training', 'Real testing', 'Features', 'Vision Box', 'LCD display', 'Closing'];
const C1 = 8.8, C2 = 13.8, C3 = 22.2, K1 = 9;   // steps inside the CAD slide; K1: second part of the recognition slide
// clocks that keep running while the story waits: [from, to) in story time
const LIVE = { hall1: [-1, 22], dots: [20.3, S(1) + .9], gap: [S(1) - .5, S(2) + .9], glove: [S(2) - .4, S(2) + B0 + .9], box: [S(2) + B0 - .5, S(2) + D0 + .8], desk: [S(2) + D0 - .6, S(3) + .8], cad: [S(6) - .5, S(6) + C1 + .6], cadb: [S(6) + C2 - .5, S(6) + C3 + .6], how: [S(7) - .5, S(8) + .9], soft: [S(8) - .5, S(9) + .9], cal: [S(9) - .5, S(9) + K1 + .6], knn: [S(9) + K1 - .5, S(10) + .9], wire: [S(5) - .5, S(6) + .9], bh: [S(12) - .6, S(13) - .35], lcd: [S(13) - .35, S(14) + .9], end0: [S(14) - .5, S(14) + 4.4], end1: [S(14) + 4.4, S(14) + 40] };
const C = {}; let gd = 0; const W_ = n => (C[n] ?? LIVE[n][0]) - LIVE[n][0];   // seconds since a clock started
const spin = { n: null, a: 0, v: 0, on: 0, drag: false, idle: 0, back: null, auto: null };
const turnOf = { glove: f => 15 * Math.sin(2 * Math.PI * (f - 112) / 330), box: f => 17 * Math.sin(2 * Math.PI * (f - 130) / 300) };
const gloveF = () => Math.max(0, play(W_('glove') - 1.9, 359, 195) + gd), boxF = () => play(W_('box') - .5, 329, 205);
function product(n, i, cx, cy, s, shot, X, Y, Z) { const k = spin.n === n ? spin.on : 0; if (k < 1) al(Math.min(1, 2 * (1 - k)), () => full(i, cx, cy, s)); if (k > 0) al(Math.min(1, 2 * k), () => full(seq(shot, spin.a / 1.5, 0, true), X, Y, Z)); }
const off = {}; function carry(key, waitingF, go, f1, fb, fa) { if (go === null) { off[key] = waitingF - f1; return waitingF; } return play(f1 / FPS + go, fb, fa) + (off[key] || 0) * (1 - io(sg(go, 0, 1.3))); }
// a page scrolls in from below and leaves upwards
function page(k, t, fn, stay) { if (t < S(k) - .5 || t > S(k + 1) + .9) return; const dn = k ? 1 - IO(t, S(k) - .35, S(k) + .75) : 0, ex = k < NS - 1 && !stay ? IO(t, S(k + 1) - .35, S(k + 1) + .75) : 0; g.save(); g.translate(0, (dn - ex) * H); fn(t - S(k), dn, ex); g.restore(); }
function haze(x, y, rx, ry, a) { al(a, () => { g.translate(x, y); g.scale(1, ry / rx); const l = g.createRadialGradient(0, 0, 0, 0, 0, rx); l.addColorStop(0, 'rgba(242,245,249,.92)'); l.addColorStop(.5, 'rgba(242,245,249,.66)'); l.addColorStop(1, 'rgba(242,245,249,0)'); g.fillStyle = l; g.fillRect(-rx, -rx, 2 * rx, 2 * rx); }); }
const band = a => al(a, () => { const l = g.createLinearGradient(0, 0, 0, 190); l.addColorStop(0, 'rgba(240,244,248,.86)'); l.addColorStop(.45, 'rgba(240,244,248,.62)'); l.addColorStop(1, 'rgba(240,244,248,0)'); g.fillStyle = l; g.fillRect(0, 0, W, 190); });
function say(L, u, a, b, y = 236, size = 70) { L.forEach((s, i) => { const k = OUT(u, a + i * .2, a + i * .2 + 1.2), q = 1 - IO(u, b, b + .55); al(k * q, () => tx(s, W / 2, y + i * size * 1.2 + (1 - k) * 18 - (1 - q) * 12, { size, font: SER, w: 550, a: 'center' })); }); }
Object.assign(P, {
  pen: 'M9 39l2.500-10L32 8.500l7.500 7.500L19 36.500zM27.500 13l7.500 7.500', wait: 'M24 7a17 17 0 1 1 0 34 17 17 0 0 1 0-34M24 14v10l7 5', hand: 'M15 26V13a3 3 0 0 1 6 0v9V9a3 3 0 0 1 6 0v13V11a3 3 0 0 1 6 0v13-7a3 3 0 0 1 6 0v12c0 8-5 13-12 13-6 0-9-3-12-8l-6-9a3 3 0 0 1 5-3z', text: 'M8 10h32v22H22l-8 7v-7H8zM15 18h18M15 24h12', sound: 'M8 19v10h7l10 8V11l-10 8zM31 18c3 3.500 3 8.500 0 12M36 13c6 6 6 16 0 22', list: 'M8 13h12M24 13h16M8 24h20M32 24h8M8 35h9M21 35h12', batt: 'M7 16h30v16H7zM41 21v6M13 21v6M19 21v6M25 21v6'
});
// ---- component points (slide 3)
const GP = [{ i: 'flex', h: 'Five flex sensors', b: ['One along each finger,', 'reading how far it bends'], x: 292, y: 258, z: 1.1 }, { i: 'mpu', h: 'MPU6050 gyroscope', b: ['Follows how the hand', 'moves and turns'], x: 372, y: 688 }, { i: 'esp', h: 'ESP32', b: ['Reads the sensors and', 'sends the data wirelessly'], x: 1628, y: 258 }, { i: 'batt', h: 'Battery', b: ['Powers the glove', 'on its own'], x: 1548, y: 688 }];
const BP = [{ i: 'lcd', h: 'LCD display', b: ['Shows the recognised', 'word as text'], x: 292, y: 258, z: 1.12 }, { i: 'spk', h: 'Speaker', b: ['Says the word', 'out loud'], x: 372, y: 688 }, { i: 'esp2', h: 'ESP32', b: ['Its own controller, linked', 'to the glove wirelessly'], x: 1628, y: 258 }, { i: 'batt2', h: 'Battery', b: ['Its own power,', 'separate from the glove'], x: 1548, y: 688, z: 1.02 }];

// 1 ---- introduction: a school hall, no glove, no people
const hallF = () => play(W_('hall1') - 1, 179, 0);
function s1(t) {
  page(0, t, u => {
    const sh = IO(u, 20, 21.7);
    if (sh > 0) { const wr = OUT(u, 20.9, 22.1); ghost('SIGNSPEAKER', 566, 286, wr); al(IO(u, 20.8, 22), () => full(seq('dots', W_('dots') * FPS * .8, 0, true), W / 2, H / 2 + (1 - OUT(u, 20.8, 22.6)) * 260)); lines(['AI-integrated smart sign language glove'], W / 2, 688, 0, u, 21.7, { size: 44, font: SER, w: 550, a: 'center' }); lines(['Turns trained signs into text and voice'], W / 2, 742, 0, u, 21.95, { ...BD, size: 30, a: 'center' }); }
    if (sh < 1) { const r = mix(1110, 0, sh), pic = () => { full(seq('hall1', hallF()), W / 2, 562, 1.04); haze(W / 2, 250, 1250, 430, 1 - .6 * sh); }; if (sh > 0) disc(W / 2, 560, r, pic); else pic(); }
    al(1 - sg(sh, 0, .2), () => { say(['In our school,', 'some conversations make no sound.'], u, .9, 5); say(['STA has a department for deaf', 'and hard-of-hearing students.'], u, 5.5, 10); say(['We see them every day,', 'yet few of us know how to sign.'], u, 10.5, 15); say(['So we asked ourselves:', 'what could we build to help?'], u, 15.5, 20); });
    al(1 - sg(u, 0, 1), () => { g.fillStyle = '#eef3f8'; g.fillRect(0, 0, W, H); });
  });
}
// 2 ---- the problem: two spheres drift apart, the points slide out of the gap
const PR = [['mid', 'No shared language', ['Most hearing people', 'don’t sign'], 400], ['wait', 'No interpreter on hand', ['For everyday moments', 'there is no one in between'], 960], ['pen', 'Writing or typing', ['Slows every', 'conversation down'], 1520]];
function s2(t) {
  page(1, t, u => {
    const f = play(W_('gap') - .5 - .9, 170, 100), ap = IO(u, .9, 3.2); ghost('UNHEARD', 650, 330, OUT(u, .1, 1.2) * mix(1, .06, IO(u, 1.1, 2.4)));
    const sc = mix(1, .62, ap), cy = mix(H / 2, 314, ap);
    al(OUT(u, 3.0, 4), () => { g.strokeStyle = '#8ea4b9'; g.lineWidth = 2.4; g.lineCap = 'round'; g.setLineDash([1, 11]); g.beginPath(); g.moveTo(800, 362); g.lineTo(906, 362); g.moveTo(1120, 362); g.lineTo(1014, 362); g.stroke(); g.setLineDash([]); g.strokeStyle = RED; g.lineWidth = 3; g.beginPath(); g.moveTo(950, 352); g.lineTo(970, 372); g.moveTo(970, 352); g.lineTo(950, 372); g.stroke(); });
    full(seq('gap', f), W / 2, cy, sc);
    lines(['Signs go unheard'], W / 2, 178, 0, u, 2.3, { ...TI, a: 'center' }); lines(['Someone who signs'], 652, 532, 0, u, 2.9, { ...BD, size: 25, a: 'center' }); lines(['Someone who doesn’t'], 1268, 532, 0, u, 2.9, { ...BD, size: 25, a: 'center' });
    [1, 0, 2].forEach((n, i) => { const [ic, h, b, X] = PR[n], a = 3.4 + i * .5, k = OUT(u, a, a + .95), e = OUT(u, a + .35, a + 1.1), x = mix(960, X, k), y = mix(350, 690, k); icon(ic, x, y, 78 * mix(.45, 1, k), Math.min(1, k * 1.6), 'rgba(255,255,255,.86)'); al(e, () => { tx(h, X, 832 + (1 - e) * 12, { ...H3, size: 40, a: 'center' }); b.forEach((s, j) => tx(s, X, 876 + j * 36 + (1 - e) * 12, { ...BD, a: 'center' })); }); });
  });
}
// 3 ---- overview: the glove comes together, then the Vision Box, then both in the hall
function s3(t) {
  if (t < S(2) - .5 || t > S(3) + .75) return; const u = t - S(2);
  page(2, t, () => {
    const up = IO(u, B0 - .35, B0 + .75); if (up < 1) {
      g.save(); g.translate(0, -up * H); const wr = OUT(u, -.2, 1), gh = IO(u, 3.1, 4.4); ghost('SMART GLOVE', 640 + gh * 26 + IO(u, 5, 6.6) * 60, 286, wr * mix(1, .1, gh));
      const k = IO(u, 5, 6.3), leaf = 1 - out(sg(u, .5, 1.9)); shadow(W / 2, mix(1010, 900, k), 330, 26, .2 * IO(u, 3.8, 5.2)); product('glove', seq('g1', gloveF()), W / 2, mix(H / 2, 478, k) + leaf * 760, mix(1, .8, k), 'spin_g', 954, 484, .893);
      if (u > 5.2) { [0, 2, 1, 3].forEach((n, i) => point(GP[n], u, 5.8 + i * .42, W / 2, 470)); lines(['Smart Glove'], W / 2, 1010, 0, u, 5.5, { ...TI, size: 62, a: 'center' }); } g.restore();
    }
    if (up > 0 && u < D0 + .8) {
      const v = u - B0; g.save(); g.translate(0, (1 - up) * H); const gh = IO(v, 2.4, 3.8), k = IO(v, 4.4, 5.6); ghost('VISION BOX', 640 + gh * 40, 330, mix(1, .1, gh)); shadow(W / 2, mix(960, 850, k), 360, 26, .22 * IO(v, .8, 1.8)); product('box', seq('b1', boxF()), W / 2, mix(H / 2, 468, k), mix(1, .78, k), 'spin_b', 960, 472, .835);
      [0, 2, 1, 3].forEach((n, i) => point(BP[n], v, 5.2 + i * .42, W / 2, 470)); lines(['Vision Box'], W / 2, 1010, 0, v, 4.9, { ...TI, size: 62, a: 'center' }); g.restore();
    }
  }, true);
  if (u > D0 - .6) {   // a circle opens onto the hall, and later closes into the circle of the next slide
    const a = IO(u, D0 - .55, D0 + .75), x = IO(t, S(3) - .55, S(3) + .75), pic = () => { full(seq('desk2', play(W_('desk'), 165, 100))); band(1 - x); haze(1500, 230, 860, 380, IO(u, D0 + .4, D0 + 1.4) * (1 - x)); al(IO(x, .45, 1), () => { g.fillStyle = SAGE; g.fillRect(0, 0, W, H); }); };
    if (x > 0) { const r = mix(1110, 380, x), X = mix(W / 2, 1420, x), Y = mix(H / 2, 560, x); disc(X, Y, r, pic); } else disc(W / 2, 470, a * 1140, pic);
    al(1 - sg(x, 0, .4), () => { lines(['Two devices,', 'working as one'], W - 110, 186, 88, u, D0 + 1, { ...TI, size: 82, a: 'right' }); lines(['Each has its own ESP32', 'and its own battery.'], W - 110, 326, 42, u, D0 + 1.6, { ...BD, size: 31, c: '#2b3848', w: 500, a: 'right' }); });
  }
}
// 4 ---- objectives: points on the left, the glove in a quiet circle
const OB = [['hand', 'Recognise trained signs', ['From finger bending and hand motion']], ['text', 'Show clear text', ['For every recognised word']], ['sound', 'Say it out loud', ['Through the speaker']], ['list', 'Build full sentences', ['From consecutive signs']], ['batt', 'Stay wearable', ['Wireless and battery powered']]];
function s4(t) {
  if (t < S(3) - .1 || t > S(4) + .9) return; const u = t - S(3), ex = IO(t, S(4) - .35, S(4) + .75); g.save(); g.translate(0, -ex * H);
  if (u >= .75) { g.fillStyle = SAGE; g.beginPath(); g.arc(1420, 560, 380, 0, 7); g.fill(); } const k = OUT(u, .85, 2); al(k, () => { shadow(1420, 906, 230, 17, .18); full(seq('spin_g', -10 + 10 * Math.sin(now * .55), 'o', true), 1414, 548 + (1 - k) * 70, .88); });
  lines(['What we set out to do'], 130, 178, 0, u, .6, TI); OB.forEach(([ic, h, b], i) => { const r = i % 2; item(ic, r ? 900 : 196, 300 + i * 158, h, b, u, 1 + i * .32, !!r, 1e9, '#fff'); }); g.restore();
}
// 5 ---- hardware: who carries what
const HW = [['Smart Glove', 500, 'spin_g', .47, [['flex', 'Flex sensors', 'Five, one per finger', 1.1], ['mpu', 'MPU6050', 'Gyroscope'], ['esp', 'ESP32', 'Reads and sends'], ['batt', 'Battery', '3.7 V Li-Po']]], ['Vision Box', 1420, 'spin_b', .41, [['lcd', 'LCD display', '16 × 2 characters', 1.12], ['spk', 'Speaker', 'Says the word'], ['esp2', 'ESP32', 'Receives the word'], ['batt2', 'Battery', '3.7 V Li-Po']]]];
function s5(t) {
  page(4, t, u => {
    lines(['Two devices, two sets of parts'], W / 2, 178, 0, u, .4, { ...TI, a: 'center' }); al(OUT(u, .7, 1.7), () => { g.strokeStyle = '#b9c8d6'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(960, 270); g.lineTo(960, 270 + 720 * OUT(u, .7, 1.9)); g.stroke(); });
    HW.forEach(([name, X, sh, z, L], d) => { const k = OUT(u, .5 + d * .2, 1.7 + d * .2); al(k, () => { shadow(X, d ? 624 : 640, 150, 11, .2); full(seq(sh, (d ? 8 : -8) + 9 * Math.sin(now * .5 + d), 'h', true), X, 440 + (1 - k) * 60, z); }); lines([name], X, 712, 0, u, 1 + d * .2, { ...TI, size: 52, a: 'center' });
      L.forEach(([ic, h, b, q = 1], i) => { const a = 1.5 + d * .35 + i * .16, e = OUT(u, a, a + .9), x = mix(X, X + (i - 1.5) * 216, e), y = 824; al(e, () => { g.fillStyle = 'rgba(255,255,255,.78)'; g.beginPath(); g.arc(x, y, 62, 0, 7); g.fill(); g.lineWidth = 1.5; g.strokeStyle = LINE; g.stroke(); const m = im('icon_' + ic), w = 62 * 2.1 * q; if (m) g.drawImage(m, x - w / 2, y - w / 2, w, w); }); const v = OUT(u, a + .35, a + 1.1); al(v, () => { tx(h, X + (i - 1.5) * 216, 930, { ...H3, size: 29, a: 'center' }); tx(b, X + (i - 1.5) * 216, 966, { ...BD, size: 21, a: 'center' }); }); }); });
  });
}
// 6 ---- circuit: verified against the firmware pin numbers
const ND = { flex: [300, 470, 'flex', 'Five flex sensors', 1.1], mpu: [300, 800, 'mpu', 'MPU6050'], esp: [800, 470, 'esp', 'ESP32'], batt: [800, 800, 'batt', 'Battery'], esp2: [1330, 470, 'esp2', 'ESP32'], batt2: [1330, 800, 'batt2', 'Battery'], lcd: [1690, 470, 'lcd', 'LCD display', 1.12], spk: [1690, 800, 'spk', 'Speaker'] };
const WR = [['flex', 'esp', 'GPIO 32 to 36', 'five analog inputs'], ['mpu', 'esp', 'I²C', 'SDA 21, SCL 22'], ['batt', 'esp', '3.7 V', ''], ['esp', 'esp2', 'ESP-NOW', 'wireless'], ['batt2', 'esp2', '3.7 V', ''], ['esp2', 'lcd', 'I²C', 'SDA 21, SCL 22'], ['esp2', 'spk', '', '']];
function s6(t) {
  page(5, t, u => {
    lines(['Wired for signal'], W / 2, 178, 0, u, .4, { ...TI, a: 'center' }); const r = 88, bx = (x, w, c, n, a) => { const k = OUT(u, a, a + 1); al(k, () => { g.fillStyle = c; rr(x, 262 + (1 - k) * 40, w, 738, 34); g.fill(); tx(n, x + 40, 322 + (1 - k) * 40, { ...H3, size: 34 }); }); }; bx(110, 880, 'rgba(205,223,238,.62)', 'Smart Glove', .5); bx(1140, 670, 'rgba(235,226,216,.72)', 'Vision Box', .7);
    WR.forEach(([a, b, h, s], i) => { const A = ND[a], B = ND[b], t0 = 1.9 + i * .22, k = IO(u, t0, t0 + .8); if (k <= 0) return; const air = h === 'ESP-NOW', vert = A[0] === B[0], diag = !vert && A[1] !== B[1]; const p = vert ? [[A[0], A[1] - r], [B[0], B[1] + r + 58]] : diag ? (A[0] < B[0] && A[1] > B[1] ? [[A[0] + r, A[1]], [A[0] + 262, A[1]], [A[0] + 262, B[1] + 36], [B[0] - r + 8, B[1] + 36]] : [[A[0] + r - 8, A[1] + 36], [A[0] + 180, A[1] + 36], [A[0] + 180, B[1]], [B[0] - r, B[1]]]) : [[A[0] + r, A[1]], [B[0] - r, B[1]]];
      const L = p.slice(1).map((q, j) => Math.hypot(q[0] - p[j][0], q[1] - p[j][1])), T = L.reduce((x, y) => x + y, 0), pos = d => { let j = 0; while (j < L.length - 1 && d > L[j]) d -= L[j++]; const m = L[j] ? cl(d / L[j]) : 0; return [mix(p[j][0], p[j + 1][0], m), mix(p[j][1], p[j + 1][1], m), j]; };
      g.save(); g.strokeStyle = air ? RED : '#6f879e'; g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round'; if (air) g.setLineDash([2, 11]); g.beginPath(); g.moveTo(...p[0]); const e = pos(T * k); for (let j = 0; j < e[2]; j++) g.lineTo(...p[j + 1]); g.lineTo(e[0], e[1]); g.stroke(); g.restore();
      if (k >= 1 && a[0] !== 'b') { const c = ((W_('wire') * .42 + i * .27) % 1.5); if (c < 1) { const q = pos(T * io(c)); al(Math.min(1, 6 * c, 6 * (1 - c)), () => { g.fillStyle = RED; g.beginPath(); g.arc(q[0], q[1], 6.5, 0, 7); g.fill(); }); } }
      al(OUT(u, t0 + .5, t0 + 1.2), () => { const x = vert ? A[0] + 20 : diag ? A[0] + 246 : (A[0] + B[0]) / 2, y = vert ? (A[1] + B[1]) / 2 + 34 : diag ? (A[1] + B[1]) / 2 + 24 : A[1] - (s ? 48 : 22), al_ = vert ? 'left' : diag ? 'right' : 'center'; if (h) tx(h, x, y, { size: 25, w: 600, a: al_, c: air ? RED : INK }); if (s) tx(s, x, y + 30, { ...BD, size: 21, a: al_ }); }); });
    Object.values(ND).forEach(([x, y, ic, n, q = 1], i) => { const a = .9 + i * .12, k = OUT(u, a, a + .9); al(k, () => { const R = r * mix(.6, 1, k); g.fillStyle = '#fbfcfe'; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); g.lineWidth = 1.6; g.strokeStyle = LINE; g.stroke(); const m = im('icon_' + ic), w = R * 2.1 * q; if (m) g.drawImage(m, x - w / 2, y - w / 2, w, w); tx(n, x, y + r + 42, { ...H3, size: 30, a: 'center' }); }); });
  });
}
// 7 ---- CAD design in SolidWorks
function grid(a) { al(a, () => { g.strokeStyle = 'rgba(70,104,140,.13)'; g.lineWidth = 1; g.beginPath(); for (let x = 0; x <= W; x += 60) { g.moveTo(x + .5, 0); g.lineTo(x + .5, H); } for (let y = 0; y <= H; y += 60) { g.moveTo(0, y + .5); g.lineTo(W, y + .5); } g.stroke(); }); }
let AN = {};
function anchor(sc, f, n, [ox, oy, s]) { const A = AN[sc]; if (!A) return null; const a = A[cl(Math.round(f), 0, count(sc) - 1)]?.[n]; return a ? [ox + (a[0] - .5) * W * s, oy + (a[1] - .5) * H * s] : null; }
function call(sc, f, n, label, lx, ly, side, u, t0, view) { const p = anchor(sc, f, n, view); if (!p) return; const [x, y] = p, k = IO(u, t0, t0 + .7), e = OUT(u, t0 + .35, t0 + 1.1), ex = side === 'l' ? lx + 14 : lx - 14; if (k <= 0) return; g.strokeStyle = INK; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x, y); const mx = side === 'l' ? ex + 46 : ex - 46, L1 = Math.hypot(mx - x, ly - y), L2 = Math.abs(ex - mx), d = (L1 + L2) * k, k1 = cl(d / L1); g.lineTo(mix(x, mx, k1), mix(y, ly, k1)); if (d > L1) g.lineTo(mix(mx, ex, (d - L1) / L2), ly); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.stroke(); al(e, () => tx(label, lx, ly + 10, { size: 31, w: 550, a: side === 'l' ? 'right' : 'left' })); }
function cards(L, T, u, draw) { L.forEach(([x, w, l], i) => { const k = OUT(u, T + .1 + i * .16, T + 1.2 + i * .16); al(k, () => { const y = 300 + (1 - k) * 60, h = 470; card(x, y, w, h, 18, () => draw(i, x, y, w, h)); tx(l, x + w / 2, y + h + 62, { ...H3, a: 'center' }); }); }); }
const panel = (a, b, fn) => { if (a <= 0 || b >= 1) return; g.save(); g.translate((1 - a) * W - b * W, 0); fn(); g.restore(); };
function s7(t) {
  page(6, t, u => {
    grid(1); const a = IO(u, C1 - .45, C1 + .55), b = IO(u, C2 - .45, C2 + .55), c = IO(u, C3 - .45, C3 + .55);
    panel(1, a, () => { const f = play(W_('cad') - .5, 269, 110), v = [W / 2 + 20, 548, 1]; full(seq('cad_g', f), ...v); const s = 2.9; call('cad_g', f, 'flex', 'Flex sensors ×5', 560, 250, 'l', u, s, v); call('cad_g', f, 'pcb', 'PCB board', 470, 470, 'l', u, s + .25, v); call('cad_g', f, 'mpu', 'MPU6050', 380, 650, 'l', u, s + .5, v); call('cad_g', f, 'batt', 'Li-Po battery 3.7 V', 420, 990, 'l', u, s + .75, v); call('cad_g', f, 'esp', 'ESP32', 980, 990, 'r', u, s + 1, v); lines(['Smart Glove'], W - 110, 200, 0, u, .8, { ...TI, a: 'right' }); lines(['Sensors, board and power', 'in layers on the back of the hand'], W - 110, 250, 38, u, 1.1, { ...BD, a: 'right' }); });
    panel(a, b, () => { lines(['Smart Glove, from every side'], W / 2, 190, 0, u, C1 + .1, { ...TI, a: 'center' }); cards([[195, 470, 'Back of the hand'], [725, 470, 'Side'], [1255, 470, 'Palm']], C1, u, (i, x, y, w, h) => { const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, '#e9f0f7'); l.addColorStop(1, '#fbfcfe'); g.fillStyle = l; g.fillRect(x, y, w, h); full(seq('spin_g', [0, 60, 120][i] + 9 * Math.sin(now * .7 + i * .5), 'v' + i, true), x + w / 2 + [2, 0, -6][i], y + h / 2 + 2, .49); }); });
    panel(b, c, () => { const f = play(W_('cadb') - .2, 269, 110), v = [W / 2 - 10, 560, 1]; full(seq('cad_b', f), ...v); const s = C2 + 2.6; call('cad_b', f, 'lid', 'Front cover', 330, 900, 'l', u, s, v); call('cad_b', f, 'lcd', 'LCD display', 560, 236, 'l', u, s + .25, v); call('cad_b', f, 'speaker', 'Speaker', 1130, 990, 'r', u, s + .5, v); call('cad_b', f, 'esp', 'ESP32', 1490, 910, 'r', u, s + .75, v); call('cad_b', f, 'batt', 'Li-Po battery 3.7 V', 800, 150, 'l', u, s + 1, v); call('cad_b', f, 'base', 'Enclosure', 1620, 760, 'r', u, s + 1.25, v); lines(['Vision Box'], 110, 470, 0, u, C2 + .3, TI); lines(['Display and speaker, with their', 'own controller and battery'], 112, 522, 38, u, C2 + .6, BD); });
    panel(c, 0, () => { const cr = [[245, 28, 1110, 1089], [196, 12, 1200, 1177], [50, 0, 1500, 977]]; lines(['Vision Box, our SolidWorks model'], W / 2, 190, 0, u, C3 + .1, { ...TI, a: 'center' }); cards([[92, 479, 'Front'], [599, 479, 'Isometric'], [1106, 722, 'Cover and components']], C3, u, (i, x, y, w, h) => { const q = im('cad_' + (i + 1)); if (q) g.drawImage(q, ...cr[i], x, y, w, h); }); });
  });
}
// 8 ---- architecture: the demonstration repeats on its own clock
const ST = [['Sign', 'Fingers bend and the hand moves'], ['Sense', 'The glove reads it 25 times a second'], ['Recognise', 'A laptop compares it with recorded signs'], ['Show and speak', 'The box displays and says the word']];
function s8(t) {
  page(7, t, u => {
    ghost('HOW IT WORKS', 560, 236, .07); shadow(462, 806, 200, 15, .2); shadow(1428, 716, 200, 15, .2); const c = loopShot('sign', W_('how') - .5, 6.2, W / 2, 450, .84);
    const la = OUT(u, .9, 1.9), q = (a, b, d, k) => { const v = 1 - k; return [v * v * a[0] + 2 * v * k * b[0] + k * k * d[0], v * v * a[1] + 2 * v * k * b[1] + k * k * d[1]]; }, A = [[668, 520], [770, 376], [878, 376]], B = [[1042, 376], [1140, 376], [1226, 470]], N = [[676, 640], [950, 730], [1222, 640]];
    al(la, () => { g.lineWidth = 2; g.strokeStyle = '#8ea4b9'; g.setLineDash([2, 9]); g.lineCap = 'round'; for (const s of [A, B, N]) { g.beginPath(); g.moveTo(...s[0]); g.quadraticCurveTo(...s[1], ...s[2]); g.stroke(); } g.setLineDash([]); }); icon('lap', 960, 376, 74, la);
    lines(['Laptop'], 960, 500, 0, u, 1.6, { ...H3, size: 30, a: 'center' }); lines(['Wi-Fi, MQTT'], 742, 344, 0, u, 1.8, { ...BD, size: 23, a: 'center' }); lines(['USB or Wi-Fi'], 1172, 344, 0, u, 1.9, { ...BD, size: 23, a: 'center' }); lines(['ESP-NOW'], 950, 724, 0, u, 2, { ...BD, size: 23, a: 'center' });
    const a = IO(c, 2.0, 2.9), b = IO(c, 3.55, 4.4); for (const [s, k] of [[A, a], [N, a], [B, b]]) if (k > 0 && k < 1) { const [x, y] = q(...s, k); g.fillStyle = RED; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
    { const k = OUT(c, 4.45, 5.1), z = 1 - IO(c, 5.75, 6.12); al(k * z, () => { tx('Hi', 1428, 206 + (1 - k) * 18, { size: 96, font: SER, w: 500, a: 'center' }); for (let i = 0; i < 3; i++) { const e = OUT(c, 4.55 + i * .13, 5.15 + i * .13); al(e * (1 - i * .24), () => { g.strokeStyle = RED; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.arc(1506, 176, 22 + i * 17, -.62, .62); g.stroke(); }); } }); }
    const x0 = 250, dx = 473, T = [1.1, 2.0, 2.95, 4.4], fd = 1 - IO(c, 5.75, 6.12), p = c < 1.1 ? 0 : fd * T.reduce((s, a, i) => s + (i ? io(sg(c, T[i - 1] + .25, a)) : 0), 0) / 3; al(OUT(u, .6, 1.4), () => { g.strokeStyle = '#b9c8d6'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, 884); g.lineTo(x0 + dx * 3, 884); g.stroke(); g.strokeStyle = RED; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, 884); g.lineTo(x0 + dx * 3 * p, 884); g.stroke(); });
    ST.forEach(([h, b], i) => { const x = x0 + dx * i, on = fd * sg(c, T[i] - .1, T[i] + .25), k = OUT(u, .7 + i * .12, 1.5 + i * .12); al(k, () => { g.fillStyle = '#eef3f8'; g.beginPath(); g.arc(x, 884, 11, 0, 7); g.fill(); g.lineWidth = 2; g.strokeStyle = '#8ea4b9'; g.stroke(); al(on, () => { g.fillStyle = RED; g.beginPath(); g.arc(x, 884, 11, 0, 7); g.fill(); }); al(mix(.62, 1, on), () => tx(h, x, 950, { ...H3, a: 'center' })); al(mix(.75, 1, on), () => { let L = [''], n = 0; for (const s of b.split(' ')) { if ((L[n] + ' ' + s).length > 23) L[++n] = s; else L[n] = (L[n] + ' ' + s).trim(); } L.forEach((s, j) => tx(s, x, 988 + j * 32, { ...BD, size: 24, a: 'center' })); }); }); });
  });
}
// 9 ---- software: four layers
const LY = [['l3', 'Dashboard and speech', 'Live view in the browser, with text to speech'], ['l2', 'Node-RED and k-NN', 'Reads the stream and recognises the sign'], ['l1', 'Messaging', 'MQTT over Wi-Fi, or USB serial'], ['l0', 'Firmware', 'Arduino C++ on both ESP32 boards']];
function s9(t) {
  page(8, t, u => {
    const f = play(W_('soft') - .5, 170, 110), v = [975, 610, .7], X = 1190; shadow(778, 1004, 260, 15, .16 * OUT(u, .2, 1.4)); full(seq('stack', f), ...v); lines(['Four layers', 'of software'], 130, 210, 84, u, .5, TI);
    LY.forEach(([n, h, b], i) => { const p = anchor('stack', f, n, v); if (!p) return; const a = 2.7 + i * .28, k = IO(u, a, a + .6), e = OUT(u, a + .3, a + 1.1); if (k <= 0) return; g.strokeStyle = INK; g.lineWidth = 1.7; g.beginPath(); g.moveTo(...p); g.lineTo(mix(p[0], X - 22, k), p[1]); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(...p, 6, 0, 7); g.fill(); g.stroke(); al(e, () => { tx(h, X, p[1] - 2, H3); tx(b, X, p[1] + 38, BD); }); });
  });
}
// 10 --- calibration, then recognition
const RC = [['Record', 'Three or more samples of each sign'], ['Compare', 'A new sign meets its 3 nearest samples'], ['Decide', 'Accepted from 60% confidence, else “Unknown”']];
function s10(t) {
  page(9, t, u => {
    const a = IO(u, K1 - .45, K1 + .55);
    panel(1, a, () => { const cx = 1400, cy = 560, k = OUT(u, .1, 1.3); g.fillStyle = SAGE; g.beginPath(); g.arc(cx, cy, 400 * k, 0, 7); g.fill(); shadow(cx, 1000, 260, 20, .16); const c0 = loopShot('fist', W_('cal') - .5, 7.5, cx, cy - 8, .88); lines(['It learns', 'your hand first'], 130, 250, 84, u, .4, TI); lines(['Every hand is different, so each finger', 'gets its own range before the first sign.'], 130, 396, 40, u, .9, { ...BD, size: 29 }); const c = io(sg(c0 * FPS, 78, 112)) - io(sg(c0 * FPS, 196, 232)); [['Open hand', 'Records each finger straight', 1 - c, 560], ['Closed hand', 'Records each finger fully bent', c, 760]].forEach(([h, b, on, y], i) => steps(i, h, b, on, y, u, 1.3 + i * .25)); });
    panel(a, 0, () => { const f = (W_('knn') * FPS * .8) % 240, v = [1290, 560, .84], A = n => anchor('knn', f, n, v), on = sg(f, 108, 124) * (1 - sg(f, 212, 226)), q = A('q'), s = K1;
      if (q) al(on, () => { g.strokeStyle = RED; g.lineWidth = 2.6; for (const n of ['n0', 'n1', 'n2']) { const p = A(n); g.beginPath(); g.moveTo(...q); g.lineTo(...p); g.stroke(); } }); full(seq('knn', f, 0, true), ...v); const e = OUT(u, s + .8, s + 1.8); al(e, () => [['ga', 'Hello'], ['gb', 'I am'], ['gc', 'Reem']].forEach(([n, l]) => { const p = A(n); if (p) tx(l, p[0], p[1] - (n === 'ga' ? 52 : 22), { ...H3, a: 'center' }); }));
      if (q) { al(e * sg(f, 12, 30) * (1 - sg(f, 100, 114)), () => tx('New sign', q[0] + 34, q[1] + 9, { size: 25, w: 600 })); al(e * on, () => tx('Hello', q[0] + 36, q[1] + 42, { size: 30, w: 650, c: RED })); }
      lines(['Then it learns', 'each sign'], 130, 250, 84, u, s + .3, TI); const w = f < 20 ? 0 : f < 108 ? 1 : 2; RC.forEach(([h, b], i) => steps(i, h, b, i === w ? 1 : 0, 480 + i * 176, u, s + .9 + i * .22)); });
  });
}
const lit = {}; function steps(i, h, b, on, y, u, t0) { const e = OUT(u, t0, t0 + .8), id = h; lit[id] = mix(lit[id] ?? on, on, .14); const v = lit[id]; al(e, () => { g.lineWidth = 2; g.strokeStyle = '#a9bccd'; g.beginPath(); g.arc(178, y, 44, 0, 7); g.stroke(); g.strokeStyle = RED; g.lineWidth = 5; g.lineCap = 'round'; if (v > .01) { g.beginPath(); g.arc(178, y, 44, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * v); g.stroke(); } tx(String(i + 1), 178, y + 14, { size: 40, font: SER, w: 600, a: 'center' }); al(mix(.62, 1, v), () => { tx(h, 256, y - 2, H3); tx(b, 256, y + 38, BD); }); }); }
// 11 --- the real test, with its own sound
let replay = null;
function again(v, x, y) { if (!v || !v.ended) return; replay = { x, y }; g.fillStyle = 'rgba(13,22,38,.62)'; g.beginPath(); g.arc(x, y, 46, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(x, y, 18, -.5, 4.6); g.stroke(); g.beginPath(); g.moveTo(x + 6, y - 24); g.lineTo(x - 3, y - 18); g.lineTo(x + 5, y - 10); g.stroke(); }
function s11(t) {
  page(10, t, (u, dn, ex) => {
    const h = 930, w = h * 480 / 688, x = 1060, y = 108, v = vid('proto'); if (v) v.volume = cl((1 - dn) * (1 - ex)); card(x, y, w, h, 22, () => cover(v, x, y, w, h)); if (!ex) again(v, x + w / 2, y + h / 2);
    lines(['The real', 'prototype'], 150, 440, 112, u, .7, { ...TI, size: 112 }); lines(['Signing with the glove, with the', 'live signal on the laptop.'], 154, 624, 42, u, 1.3, { ...BD, size: 31 });
  });
}
// 12 --- features
const FT = [['Word Mode', ['Speaks each word as soon', 'as it is recognised'], 'text', 360], ['Sentence Mode', ['Joins the words, then speaks the', 'sentence after a 2.8 second pause'], 'list', 580], ['One dashboard', ['Live charts, calibration and training,', 'in English and Arabic'], 'lap', 800]];
function s12(t) {
  page(11, t, u => {
    lines(['Two ways to talk'], 130, 210, 0, u, .5, TI); FT.forEach(([h, b, ic, y], i) => item(ic, 196, y, h, b, u, 1 + i * .4, false, 1e9, '#fff'));
    const a = OUT(u, .8, 1.9), b = OUT(u, 1.3, 2.4), D = im('dash'); al(a, () => card(850, 170 + (1 - a) * 60, 960, 519, 18, () => { g.fillStyle = '#0c0c0d'; g.fillRect(850, 170, 960, 580); if (D) g.drawImage(D, 20, 110, 725, 392, 850, 170 + (1 - a) * 60, 960, 519); })); al(b, () => card(1080, 596 + (1 - b) * 60, 760, 334, 18, () => { if (D) g.drawImage(D, 778, 183, 450, 198, 1080, 596 + (1 - b) * 60, 760, 334); }, 1.6)); lines(['Our dashboard, demo with simulated input'], 1840, 990, 0, u, 2.2, { ...BD, size: 23, a: 'right' });
  }, true);
}
// 13, 14  the Vision Box in the hall, then the camera moves in on its display
function s13(t) {
  if (t < S(12) - .6 || t > S(14) + .9) return; const u = t - S(12), v = t - S(13), o = IO(u, -.55, .75), ex = IO(t, S(14) - .35, S(14) + .75), nx = IO(v, -.35, .5);
  const f = carry('bh', play(W_('bh'), 170, 128), v >= -.35 ? W_('lcd') : null, 170, 358, 288);
  g.save(); g.translate(0, -ex * H); const pic = () => { full(seq('boxhall', f)); band(1); haze(380, 300, 900, 430, IO(u, .2, 1.2) * (1 - nx)); haze(300, 560, 640, 560, IO(v, .9, 2.2)); }; if (o < 1) disc(W / 2, 540, o * 1140, pic); else pic();
  lines(['The word arrives'], 130, 240, 0, u, .8, { ...TI, size: 88 }, 39.6); lines(['The Vision Box shows each recognised', 'word and says it out loud.'], 134, 304, 42, u, 1.3, { ...BD, size: 31, c: '#2b3848', w: 500 }, 39.6);
  lines(['Clear text,', 'at a glance'], 110, 440, 84, v, 2.2, { ...TI, size: 78 }); lines(['A 16 × 2 LCD shows each', 'word as it is recognised.'], 113, 586, 40, v, 2.7, { ...BD, size: 29, c: '#2b3848', w: 500 }); g.restore();
}
// 15 --- closing: the two spheres of the opening meet
function s15(t) {
  if (t < S(14) - .5) return; const u = t - S(14), dn = 1 - IO(u, -.35, .75), sh = IO(u, 12, 13.5), f = carry('end', play(W_('end0') - .5, 26, 0) * .999, u >= 4.4 ? W_('end1') : null, 26, 230, 186);
  const pic = () => { full(seq('hall2', f), W / 2, 562, 1.04); haze(W / 2, 250, 1250, 430, 1 - sh); }; g.save(); g.translate(0, dn * H);
  if (sh > 0) { const r = mix(1110, 230, sh), y = mix(H / 2, 330, sh), e = io(sg(sh, .7, 1)), q = mix(y, 680, e), z = Math.max(mix(1, .52, e), (Math.min(r, H - y) + 4) / (1123 - q)); disc(W / 2, y, r, () => { g.translate(W / 2, y); g.scale(z, z); g.translate(-W / 2, -q); full(seq('hall2', f), W / 2, 562, 1.04); }); } else pic(); g.restore();
  g.save(); g.translate(0, dn * H); say(['Some conversations make no sound.'], u, 1, 4.4, 270, 74); say(['They can still be understood.'], u, 7.2, 12, 270, 74); g.restore();
  const T = 13.1; lines(['SignSpeaker'], W / 2, 736, 0, u, T, { size: 178, font: SER, w: 500, a: 'center', ls: -3 }, 1e9, .1, 1.3); lines(['Bringing people closer, one sign at a time'], W / 2, 834, 0, u, T + .7, { size: 42, font: SER, w: 500, a: 'center', c: '#2b3848' }, 1e9, .1, 1.2); lines(['Thank you'], W / 2, 936, 0, u, T + 1.5, { size: 30, w: 550, a: 'center' }, 1e9, .1, 1.2); lines(['STA × AIO'], W / 2, 980, 0, u, T + 1.7, { size: 24, w: 500, a: 'center', c: MUTE, ls: 1 }, 1e9, .1, 1.2);
}
function draw(t) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; studio(); replay = null;
  s2(t); s4(t); s3(t); s1(t); s5(t); s6(t); s7(t); s8(t); s9(t); s10(t); s11(t); s12(t); s13(t); s15(t);
  for (let k = 0; k < NS - 1; k++) head(`${k + 1}\u2002${NAMES[k]}`, BOX(t, k ? S(k) + .4 : 21.8, k ? S(k) + .9 : 22.6, S(k + 1) - .3, S(k + 1) + .2));
  g.save(); g.globalAlpha = .022; g.globalCompositeOperation = 'overlay'; g.fillStyle = grainP; g.fillRect(0, 0, W, H); g.restore();
}
// where the story waits: [slide, seconds inside the slide, moment the next part starts, extras]
const next_ = k => S(k + 1) - .35, STOPS = [
  [0, 2.7, 5], [0, 7.3, 10], [0, 12.3, 15], [0, 17.3, 20], [0, 24.2, null],
  [1, 5.8, null], [2, 2.9, 2.9, { title: 1 }], [2, 8.9, B0 - .35, { spin: 'glove' }], [2, B0 + 8, D0 - .6, { spin: 'box' }], [2, D0 + 3, 39.4],
  [3, 3.6, null], [4, 4, null], [5, 5, null], [6, 5.2, C1 - .45], [6, C1 + 2, C2 - .45], [6, C2 + 5.2, C3 - .45], [6, C3 + 2, null],
  [7, 3, null], [8, 5, null], [9, 2.8, K1 - .45], [9, K1 + 2.6, null], [10, 2.6, null, { clip: 'proto' }], [11, 3.4, 39.4], [12, 2.6, 39.65], [13, 4.2, null],
  [14, 2.8, 4.4], [14, 9.4, 12], [14, 17.2, null]
].map(([s, h, o, x]) => ({ s, hold: S(s) + h, out: o === null ? next_(s) : S(s) + o, ...x }));
// first frames of what comes next, decoded while the presenter is still talking
const WARM = { 3: [['dots', 0]], 4: [['gap', 0]], 5: [['g1', 0]], 7: [['b1', 0]], 8: [['desk2', 0]], 9: [['spin_g', 226], ['spin_g', 234]], 10: [['spin_g', 228], ['spin_b', 235], ['spin_b', 0]], 12: [['cad_g', 0]], 13: [['spin_g', 234], ['spin_g', 0], ['spin_g', 34], ['spin_g', 74]], 14: [['cad_b', 0]], 16: [['sign', 0]], 17: [['stack', 0]], 18: [['fist', 0]], 19: [['knn', 0]], 22: [['boxhall', 0]], 24: [['hall2', 0]] };
