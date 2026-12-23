// SignSpeaker presentation: Unified Red + Blue + White 3D Architectural Web Experience.
// Strict Palette: Crisp White (#F8FAFD), Royal Blue (#0D2454 / #1B5FD9), Vibrant Red (#D91E36).
const W = 1920, H = 1080, FPS = 30, cv = document.getElementById('c'), g = cv.getContext('2d', { alpha: false });

// ---- Strict Red + Blue + White Cohesive Brand Palette ----
const BG = '#F8FAFD';       // Crisp Studio White canvas
const DARK = '#0D2454';     // Deep Royal Blue architectural showcase panel (replaces black!)
const DARK2 = '#16449E';    // Luminous Royal Blue panel gradient highlight
const INK = '#0D1F42';      // Deep Royal Navy typography (high-contrast on white)
const MUTE = '#526585';     // Clean Cool Blue-Gray secondary text
const RED = '#D91E36';      // Vibrant STA Red
const BLUE = '#1B5FD9';     // Electric AIO Blue
const SKY = '#6BA4FF';      // Light Highlight Blue on Royal Blue panels
const LINE = '#D8E3F2';     // Crisp Blueprint Blue hairline
const SAN = '"Instrument Sans"';

// Helper for cohesive Royal Blue 3D architectural panel fill (used on Slides 1, 4, 5, 11, 14)
function fillBluePanel(x, y, w, h, rad = [26, 0, 0, 26]) {
  const gr = g.createLinearGradient(x, y, x + w, y + h);
  gr.addColorStop(0, DARK);
  gr.addColorStop(.55, '#113375');
  gr.addColorStop(1, DARK2);
  g.fillStyle = gr;
  rr(x, y, w, h, rad); g.fill();
  // Subtle red/blue studio rim highlight
  const rg = g.createRadialGradient(x + 60, y + h * .48, 30, x + 60, y + h * .48, 460);
  rg.addColorStop(0, 'rgba(217,30,54,.18)');
  rg.addColorStop(.55, 'rgba(107,164,255,.10)');
  rg.addColorStop(1, 'rgba(13,36,84,0)');
  g.fillStyle = rg;
  rr(x, y, w, h, rad); g.fill();
}

// ---------------------------------------------------------------- time helpers
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sg = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const io = x => x * x * x * (x * (6 * x - 15) + 10), out = x => 1 - (1 - x) ** 4;
const IO = (t, a, b) => io(sg(t, a, b)), OUT = (t, a, b) => out(sg(t, a, b)), BOX = (t, a, b, c, d) => Math.min(sg(t, a, b), 1 - sg(t, c, d));

// ---------------------------------------------------------------- media
const IM = {}, SEQ = {}, VID = {}, AUD = {}, im = u => IM[u] || null;
let lack = 0, now = 0;

class Seq {
  constructor(m, buf, cap) { Object.assign(this, m); this.buf = buf; this.n = m.box.length; this.cap = cap; this.map = new Map(); this.busy = new Set(); this.last = {}; this.dir = {}; }
  async dec(f) { if (this.map.has(f) || this.busy.has(f)) return; this.busy.add(f); try { const b = await createImageBitmap(new Blob([this.buf.subarray(this.off[f], this.off[f + 1])], { type: 'image/webp' })); this.map.set(f, b); while (this.map.size > this.cap) { const k = this.map.keys().next().value; this.map.get(k).close(); this.map.delete(k); } } finally { this.busy.delete(f); } }
  ahead(f, d = 1, n = 9, loop = false) { for (let i = 0; i < n && this.busy.size < 6; i++) { let k = f + i * d; if (loop) k = ((k % this.n) + this.n) % this.n; if (k >= 0 && k < this.n) this.dec(k); } }
  get(f, ch = 0, loop = false) {
    f = Math.round(f); f = loop ? ((f % this.n) + this.n) % this.n : cl(f, 0, this.n - 1); const l = this.last[ch]; if (l !== undefined && f !== l) this.dir[ch] = Math.sign(f - l) * (loop && Math.abs(f - l) > this.n / 2 ? -1 : 1); this.last[ch] = f; this.ahead(f, this.dir[ch] || 1, 9, loop);
    let k = f; if (!this.map.has(f)) { let best = 1e9; k = -1; for (const q of this.map.keys()) { const d = Math.abs(q - f); if (d < best) { best = d; k = q; } } if (best > 3) lack++; if (k < 0 || best > 40) return null; }
    const b = this.map.get(k); this.map.delete(k); this.map.set(k, b); return { b, box: this.box[k], w: this.w, h: this.h };
  }
}
const seq = (n, f, ch, loop) => SEQ[n]?.get(f, ch, loop) || null, count = n => SEQ[n]?.n || 1;
function vid(n) { const v = VID[n]; if (!v) return null; v.used = now; if (v.paused && !v.ended && !v.wait) { v.wait = true; v.play().catch(() => {}).finally(() => { v.wait = false; }); } if (v.readyState < 2) { lack++; return null; } return v; }
const ICON = ['flex', 'mpu', 'esp', 'batt', 'lcd', 'spk', 'esp2', 'batt2'];

function play(x, fb, fa) { const D = 30, a = (fb - D) / FPS; if (x <= a) return Math.max(0, x * FPS); const w = x - a; if (w < 2) return fb - D + 30 * w - 7.5 * w * w; const P = Math.max(3, (fb - fa) / FPS * 1.5); return fb - (fb - fa) * (.5 - .5 * Math.cos(Math.PI * (w - 2) / P)); }
function loopShot(n, x, P, cx, cy, s) { const c = x < 0 ? 0 : x % P, X = .45; if (x >= P && c < X) { const k = c / X; al(Math.min(1, 2 * (1 - k)), () => full(seq(n, (c + P) * FPS, 'tail'), cx, cy, s)); al(Math.min(1, 2 * k), () => full(seq(n, c * FPS), cx, cy, s)); } else full(seq(n, c * FPS), cx, cy, s); if (c > P - .7) SEQ[n]?.ahead(0, 1, 12); return c; }

// ---------------------------------------------------------------- drawing helpers
function al(a, fn) { if (a <= .002) return; g.save(); g.globalAlpha *= a; fn(); g.restore(); }
function cover(i, x, y, w, h, fx = .5, fy = .5, z = 1) { if (!i) return; const s = Math.max(w / i.width, h / i.height) * z, sw = w / s, sh = h / s; g.drawImage(i, (i.width - sw) * fx, (i.height - sh) * fy, sw, sh, x, y, w, h); }
function full(i, cx = W / 2, cy = H / 2, s = 1) { if (i) g.drawImage(i.b, cx - i.w * s / 2 + i.box[0] * s, cy - i.h * s / 2 + i.box[1] * s, i.box[2] * s, i.box[3] * s); }
function disc(x, y, r, fn) { g.save(); g.beginPath(); g.arc(x, y, Math.max(0, r), 0, 7); g.clip(); fn(); g.restore(); }
function rr(x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function card(x, y, w, h, r, fn, sh = 1) {
  g.save(); g.shadowColor = `rgba(20,24,29,${.16 * sh})`; g.shadowBlur = 48; g.shadowOffsetY = 20;
  g.fillStyle = '#FFFFFF'; rr(x, y, w, h, r); g.fill(); g.restore();
  g.save(); rr(x, y, w, h, r); g.clip(); fn(); g.restore();
}
function tx(s, x, y, o = {}) {
  const { size = 26, font = SAN, w = 500, c = INK, a = 'left', ls = 0 } = o;
  g.save(); g.translate(x, y); g.font = `${w} ${size}px ${font}`; g.letterSpacing = ls + 'px';
  g.textAlign = a; g.textBaseline = 'alphabetic'; g.fillStyle = c;
  if (o.fit) { const m = g.measureText(s).width, q = o.fit / m; g.scale(q, q); }
  g.fillText(s, a === 'center' ? ls / 2 : 0, 0); g.restore();
}
function lines(L, x, y, lh, t, t0, o = {}, t1 = 1e9, st = .12, d = .75) { L.forEach((s, i) => { const k = OUT(t, t0 + i * st, t0 + i * st + d), q = 1 - IO(t, t1, t1 + .5); al(k * q, () => tx(s, x, y + i * lh + (1 - k) * 14 - (1 - q) * 10, o)); }); }

// Bold modern futuristic typography matching reference video
const TI = { size: 68, font: SAN, w: 700, ls: -1.8, c: INK };
const H3 = { size: 30, font: SAN, w: 700, ls: -.4, c: INK };
const BD = { size: 24, font: SAN, w: 400, c: MUTE };

let grain, grainP;
function mkGrain() { grain = new OffscreenCanvas(512, 512); const q = grain.getContext('2d'), d = q.createImageData(512, 512); let s = 7; for (let i = 0; i < d.data.length; i += 4) { s = (s * 16807) % 2147483647; const v = s % 256; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } q.putImageData(d, 0, 0); grainP = g.createPattern(grain, 'repeat'); }

// ---- Pure Crisp White Studio Background (exact match to reference video!) ----
function studio() {
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  const r = g.createRadialGradient(W * .35, H * .4, 60, W * .35, H * .4, 960);
  r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(1, 'rgba(235,240,248,.35)');
  g.fillStyle = r; g.fillRect(0, 0, W, H);
}

function shadow(x, y, w, h, a = .22) {
  g.save(); g.translate(x, y); g.scale(1, h / w);
  const r = g.createRadialGradient(0, 0, 0, 0, 0, w);
  r.addColorStop(0, `rgba(15,20,28,${a})`); r.addColorStop(1, 'rgba(15,20,28,0)');
  g.fillStyle = r; g.fillRect(-w, -w, 2 * w, 2 * w); g.restore();
}

function head(ch, a) {
  al(a, () => {
    tx(ch.toUpperCase(), 72, 54, { size: 15, w: 700, c: MUTE, ls: 2.6 });
    tx('SIGNSPEAKER', W / 2, 56, { size: 20, w: 700, a: 'center', c: INK, ls: 3 });
    tx('STA', W - 140, 54, { size: 16, w: 700, a: 'right', c: RED, ls: 2 });
    tx('×',   W - 118, 54, { size: 15, w: 500, a: 'center', c: MUTE });
    tx('AIO', W - 72,  54, { size: 16, w: 700, a: 'right', c: BLUE, ls: 2 });
  });
}

// ---- Minimalist outlined tag chips (exact match to bottom-left of reference video!) ----
function techTag(label, x, y, a = 1) {
  al(a, () => {
    g.save(); g.font = `600 13px ${SAN}`; g.letterSpacing = '1.8px';
    const w = g.measureText(label).width + 26;
    g.fillStyle = '#FFFFFF'; rr(x, y, w, 34, 6); g.fill();
    g.strokeStyle = '#DCE2EA'; g.lineWidth = 1.2; g.stroke();
    tx(label, x + 13, y + 22, { size: 13, w: 600, c: MUTE, ls: 1.8 });
    g.restore();
  });
}

// ---- Realistic 3D Metallic Levitation Pedestal Ring (exact match to reference video!) ----
function drawPedestal3D(cx, cy, rx = 185, ry = 36, a = 1) {
  al(a, () => {
    g.save();
    shadow(cx, cy + 36, rx * 1.18, ry * 1.1, .28);

    // Outer metallic cylinder side wall
    const wall = g.createLinearGradient(cx - rx, cy, cx + rx, cy);
    wall.addColorStop(0, '#B8C1CC'); wall.addColorStop(.28, '#F2F5F8'); wall.addColorStop(.55, '#DCE2EA'); wall.addColorStop(.82, '#8F9AA8'); wall.addColorStop(1, '#C5CDD8');
    g.fillStyle = wall;
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI, false);
    g.lineTo(cx - rx, cy + 28);
    g.ellipse(cx, cy + 28, rx, ry, 0, Math.PI, 0, true);
    g.closePath(); g.fill();

    // Top glossy bevel ring
    const topG = g.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
    topG.addColorStop(0, '#FFFFFF'); topG.addColorStop(.5, '#E4E9F0'); topG.addColorStop(1, '#BCC5D1');
    g.fillStyle = topG;
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();

    // Recessed inner glowing well (Blue + Red subtle energy glow reflecting upward!)
    const irx = rx * .84, iry = ry * .76;
    const well = g.createRadialGradient(cx, cy + 6, 10, cx, cy, irx);
    well.addColorStop(0, 'rgba(217,30,54,.68)');
    well.addColorStop(.55, 'rgba(27,95,217,.45)');
    well.addColorStop(1, '#262C36');
    g.fillStyle = well;
    g.beginPath(); g.ellipse(cx, cy + 2, irx, iry, 0, 0, Math.PI * 2); g.fill();

    // Crisp rim highlight
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.5;
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.stroke();

    // Upward soft energy light cone from pedestal onto floating 3D glove
    const cone = g.createLinearGradient(cx, cy, cx, cy - 170);
    cone.addColorStop(0, 'rgba(27,95,217,.22)');
    cone.addColorStop(.45, 'rgba(217,30,54,.10)');
    cone.addColorStop(1, 'rgba(27,95,217,0)');
    g.fillStyle = cone;
    g.beginPath();
    g.moveTo(cx - irx * .9, cy); g.lineTo(cx + irx * .9, cy);
    g.lineTo(cx + irx * 1.15, cy - 170); g.lineTo(cx - irx * 1.15, cy - 170);
    g.closePath(); g.fill();

    g.restore();
  });
}

// ---- Subtle Rotating 3D Geometric Wireframe Cage around 3D Hero (inspired by ref_01.jpg!) ----
function drawWireframe3D(cx, cy, radius, angle, a = 1) {
  al(a, () => {
    const pts = [];
    const lat = [-.62, 0, .62];
    for (let j = 0; j < lat.length; j++) {
      const y3 = lat[j], rRing = Math.sqrt(1 - y3 * y3), segs = j === 1 ? 8 : 6;
      for (let k = 0; k < segs; k++) {
        const th = angle + (k / segs) * Math.PI * 2 + j * .45;
        const x3 = Math.cos(th) * rRing, z3 = Math.sin(th) * rRing;
        const persp = 1 / (1 - z3 * .22);
        pts.push([cx + x3 * radius * persp, cy + y3 * radius * .92 * persp, z3]);
      }
    }
    g.save();
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const d = Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]);
        if (d < radius * .86) {
          const depthA = mix(.08, .28, (pts[i][2] + pts[j][2] + 2) / 4);
          g.strokeStyle = pts[i][0] > W / 2 ? `rgba(255,255,255,${depthA})` : `rgba(24,28,32,${depthA * .9})`;
          g.lineWidth = 1;
          g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[j][0], pts[j][1]); g.stroke();
        }
      }
    }
    // Tiny sharp tech nodes (not big spheres!)
    for (let i = 0; i < pts.length; i++) {
      const [px, py, pz] = pts[i];
      if (pz > -.2) {
        g.fillStyle = i % 3 === 0 ? RED : i % 3 === 1 ? BLUE : (px > W / 2 ? '#FFFFFF' : DARK);
        g.beginPath(); g.arc(px, py, pz > .4 ? 3.5 : 2.2, 0, 7); g.fill();
      }
    }
    g.restore();
  });
}

// ---- Colorful 3D Glossy Squircle Icons (Black / Red / Blue) ----
const P = {
  mid:   'M24 8a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11M14 38c0-7 4-12 10-12s10 5 10 12M8 17a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7M3 35c0-4 2-7 5-7M40 17a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7M45 35c0-4-2-7-5-7',
  wait:  'M24 7a17 17 0 1 1 0 34 17 17 0 0 1 0-34M24 14v10l7 5',
  pen:   'M9 39l2.5-10L32 8.5l7.5 7.5L19 36.5zM27.5 13l7.5 7.5',
  hand:  'M15 26V13a3 3 0 0 1 6 0v9V9a3 3 0 0 1 6 0v13V11a3 3 0 0 1 6 0v13-7a3 3 0 0 1 6 0v12c0 8-5 13-12 13-6 0-9-3-12-8l-6-9a3 3 0 0 1 5-3z',
  text:  'M8 10h32v22H22l-8 7v-7H8zM15 18h18M15 24h12',
  sound: 'M8 19v10h7l10 8V11l-10 8zM31 18c3 3.5 3 8.5 0 12M36 13c6 6 6 16 0 22',
  list:  'M8 13h12M24 13h16M8 24h20M32 24h8M8 35h9M21 35h12',
  wear:  'M24 7c5 0 9 3 11 7l4 9-5 3-3-6v19H17V20l-3 6-5-3 4-9c2-4 6-7 11-7z'
};
const TILE_THEMES = {
  red:   ['#F23B54', '#D91E36', '#8E0E1F', 'rgba(217,30,54,.28)'],
  blue:  ['#4C8BF5', '#1B5FD9', '#0E398C', 'rgba(27,95,217,.28)'],
  black: ['#2A56B0', '#0F2B63', '#08183A', 'rgba(15,43,99,.28)']
};
function icon3d(n, cx, cy, sz, a, theme = 'black') {
  const [cTop, cMid, cBot, glow] = TILE_THEMES[theme] || TILE_THEMES.black;
  const x = cx - sz / 2, y = cy - sz / 2, rad = sz * .26;
  al(a, () => {
    g.save(); g.shadowColor = glow; g.shadowBlur = 28; g.shadowOffsetY = 14;
    g.fillStyle = cBot; rr(x, y + 6, sz, sz, rad); g.fill(); g.restore();
    const gr = g.createLinearGradient(x, y, x + sz, y + sz);
    gr.addColorStop(0, cTop); gr.addColorStop(.58, cMid); gr.addColorStop(1, cBot);
    g.fillStyle = gr; rr(x, y, sz, sz, rad); g.fill();
    const sh = g.createLinearGradient(x, y, x, y + sz * .5);
    sh.addColorStop(0, 'rgba(255,255,255,.36)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sh; rr(x + 2, y + 2, sz - 4, sz * .48, rad - 2); g.fill();
    const s = sz * .56 / 48;
    g.save(); g.translate(cx - 24 * s, cy - 24 * s); g.scale(s, s);
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 2.6; g.lineCap = g.lineJoin = 'round';
    g.stroke(new Path2D(P[n] || P.mid)); g.restore();
  });
}

// ---- Realistic 3D Laptop Renderer ----
function drawLaptop3D(cx, cy, scale = 1, a = 1, showDash = true, speakPulse = 0) {
  al(a, () => {
    g.save(); g.translate(cx, cy); g.scale(scale, scale);
    shadow(0, 128, 225, 24, .22);
    const lidW = 310, lidH = 196, lidX = -lidW / 2, lidY = -126;
    const metal = g.createLinearGradient(lidX, lidY, lidX + lidW, lidY + lidH);
    metal.addColorStop(0, '#96A0AC'); metal.addColorStop(.45, '#E4E8EE'); metal.addColorStop(1, '#6C7684');
    g.fillStyle = metal; rr(lidX - 5, lidY - 5, lidW + 10, lidH + 10, 16); g.fill();
    g.fillStyle = '#0D1014'; rr(lidX, lidY, lidW, lidH, 12); g.fill();
    g.fillStyle = '#333B46'; g.beginPath(); g.arc(0, lidY + 8, 2.5, 0, 7); g.fill();
    const sx = lidX + 10, sy = lidY + 15, sw = lidW - 20, sh = lidH - 25;
    g.save(); rr(sx, sy, sw, sh, 6); g.clip();
    g.fillStyle = '#0B0E12'; g.fillRect(sx, sy, sw, sh);
    const D = im('dash');
    if (showDash && D) cover(D, sx, sy, sw, sh, .5, .35, 1.02);
    const gl = g.createLinearGradient(sx, sy, sx + sw * .6, sy + sh);
    gl.addColorStop(0, 'rgba(255,255,255,.14)'); gl.addColorStop(.5, 'rgba(255,255,255,0)');
    g.fillStyle = gl; g.fillRect(sx, sy, sw, sh);
    g.restore();
    if (speakPulse > .02) {
      g.save(); g.shadowColor = 'rgba(217,30,54,.55)'; g.shadowBlur = 22 * speakPulse;
      g.strokeStyle = `rgba(217,30,54,${.88 * speakPulse})`; g.lineWidth = 2.5;
      rr(sx, sy, sw, sh, 6); g.stroke(); g.restore();
    }
    g.fillStyle = '#1E232A'; rr(-108, lidY + lidH + 2, 216, 8, 3); g.fill();
    const by = lidY + lidH + 8, bwTop = 316, bwBot = 386, bh = 56;
    const deck = g.createLinearGradient(0, by, 0, by + bh);
    deck.addColorStop(0, '#CDD4DC'); deck.addColorStop(.55, '#EEF1F5'); deck.addColorStop(1, '#9FA8B4');
    g.fillStyle = deck;
    g.beginPath(); g.moveTo(-bwTop / 2, by); g.lineTo(bwTop / 2, by); g.lineTo(bwBot / 2, by + bh); g.lineTo(-bwBot / 2, by + bh); g.closePath(); g.fill();
    g.fillStyle = '#1A1F26';
    g.beginPath(); g.moveTo(-136, by + 6); g.lineTo(136, by + 6); g.lineTo(154, by + 34); g.lineTo(-154, by + 34); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(76,139,245,.28)'; g.lineWidth = 1.2;
    for (let r = 0; r < 3; r++) { const yy = by + 13 + r * 7; g.beginPath(); g.moveTo(-136 - r * 5, yy); g.lineTo(136 + r * 5, yy); g.stroke(); }
    g.fillStyle = '#BAC2CC';
    g.beginPath(); g.moveTo(-42, by + 39); g.lineTo(42, by + 39); g.lineTo(47, by + 51); g.lineTo(-47, by + 51); g.closePath(); g.fill();
    const lip = g.createLinearGradient(-bwBot / 2, 0, bwBot / 2, 0);
    lip.addColorStop(0, '#6E7782'); lip.addColorStop(.5, '#B8C0CA'); lip.addColorStop(1, '#6E7782');
    g.fillStyle = lip; rr(-bwBot / 2, by + bh - 1, bwBot, 10, [0, 0, 8, 8]); g.fill();
    g.fillStyle = '#4B535E'; rr(-28, by + bh, 56, 4, 2); g.fill();
    g.restore();
  });
}

// ================================================================ 14 SLIDES
const NS = 14, S = k => k * 40;
const NAMES = [
  'Introducing SignSpeaker', // 0 — Exact reference-video split White/Black + Red/Blue 3D Hero!
  'The problem',             // 1
  'Project overview',        // 2
  'Objectives',              // 3
  'Hardware components',     // 4  (ONLY place with hardware component details)
  'Circuit design',          // 5
  'CAD design in SolidWorks',// 6
  'System architecture',     // 7  (3D Laptop + Real Audio)
  'Software',                // 8
  'Training & recognition',  // 9  (Single 3D slide — ZERO spheres!)
  'Real testing',            // 10
  'Vision Box',              // 11
  'LCD display',             // 12
  'Closing'                  // 13 (Split White/Black Finale — ZERO spheres!)
];
const RIGHT_DARK = [true, false, false, false, false, false, false, false, false, false, false, false, false, true];
const C1 = 9.2, H1 = 12.0;

const LIVE = {
  intro: [-1, S(1) + .9],
  prob:  [S(1) - .5, S(2) + .9],
  desk:  [S(2) - .6, S(3) + .8],
  wire:  [S(5) - .5, S(6) + .9],
  cad:   [S(6) - .5, S(6) + C1 + .6],
  cadb:  [S(6) + C1 - .5, S(7) + .9],
  how:   [S(7) - .5, S(8) + .9],
  soft:  [S(8) - .5, S(9) + .9],
  train: [S(9) - .5, S(10) + .9],
  bh:    [S(11) - .6, S(12) - .35],
  lcd:   [S(12) - .35, S(13) + .9]
};
const C = {}; const W_ = n => (C[n] ?? LIVE[n][0]) - LIVE[n][0];
const spin = { n: null, a: 0, v: 0, on: 0, drag: false, idle: 0, back: null, auto: null };
const off = {}; function carry(key, waitingF, go, f1, fb, fa) { if (go === null) { off[key] = waitingF - f1; return waitingF; } return play(f1 / FPS + go, fb, fa) + (off[key] || 0) * (1 - io(sg(go, 0, 1.3))); }

function page(k, t, fn, stay) {
  if (t < S(k) - .5 || t > S(k + 1) + .9) return;
  const dn = k ? 1 - IO(t, S(k) - .35, S(k) + .75) : 0;
  const ex = k < NS - 1 && !stay ? IO(t, S(k + 1) - .35, S(k + 1) + .75) : 0;
  g.save(); g.translate(0, (dn - ex) * H);
  studio();
  fn(t - S(k), dn, ex);
  g.restore();
}

function haze(x, y, rx, ry, a) {
  al(a, () => {
    g.translate(x, y); g.scale(1, ry / rx);
    const l = g.createRadialGradient(0, 0, 0, 0, 0, rx);
    l.addColorStop(0, 'rgba(248,249,251,.94)'); l.addColorStop(.55, 'rgba(248,249,251,.66)'); l.addColorStop(1, 'rgba(248,249,251,0)');
    g.fillStyle = l; g.fillRect(-rx, -rx, 2 * rx, 2 * rx);
  });
}
const band = a => al(a, () => {
  const l = g.createLinearGradient(0, 0, 0, 170);
  l.addColorStop(0, 'rgba(248,249,251,.92)'); l.addColorStop(.5, 'rgba(248,249,251,.60)'); l.addColorStop(1, 'rgba(248,249,251,0)');
  g.fillStyle = l; g.fillRect(0, 0, W, 170);
});

// ================================================================ SLIDE 1: INTRODUCING SIGNSPEAKER
// EXACT REFERENCE VIDEO LAYOUT: Crisp White Left + Matte Black Right Panel + 3D Glove Floating on Seam over 3D Pedestal + Red/Blue/Black!
function s1(t) {
  page(0, t, u => {
    const pIn = OUT(u, .05, 1.1);

    // RIGHT HALF: Cohesive Deep Royal Blue Architectural Panel (Red + Blue + White!)
    al(pIn, () => {
      const rx = mix(W, 960, pIn);
      fillBluePanel(rx, 92, W - rx + 28, H - 184, [26, 0, 0, 26]);

      // Subtle vertical watermark along right edge
      g.save(); g.translate(W - 58, 932); g.rotate(-Math.PI / 2);
      tx('SIGNSPEAKER', 0, 0, { size: 26, w: 700, c: 'rgba(255,255,255,.10)', ls: 7 });
      g.restore();
    });

    // LEFT HALF (White Background): Clean Eyebrow + Bold Navy/Red/Blue Stacked Headline
    lines(['LIVE CONCEPT  ·  STA × AIO'], 116, 388, 0, u, .18, { size: 14, w: 700, c: BLUE, ls: 3.4 });

    // Stacked futuristic headline in Navy + Red + Blue
    const h1 = OUT(u, .28, 1.0), h2 = OUT(u, .42, 1.15), h3 = OUT(u, .56, 1.25);
    al(h1, () => tx('SIGN', 110, 508 + (1 - h1) * 18, { size: 108, w: 700, c: INK, ls: -2.5 }));
    al(h2, () => {
      tx('SPEA', 110, 606 + (1 - h2) * 18, { size: 108, w: 700, c: INK, ls: -2.5 });
      tx('KER', 398, 606 + (1 - h2) * 18, { size: 108, w: 700, c: RED, ls: -2.5 });
    });
    al(h3, () => tx('GLOVE', 268, 704 + (1 - h3) * 18, { size: 108, w: 700, c: BLUE, ls: -2.5 }));

    // RIGHT HERO (Positioned cleanly inside the Royal Blue panel!)
    const gIn = OUT(u, .32, 1.45), gx = 1320;
    drawWireframe3D(gx, 468, 295, W_('intro') * .20, gIn * .62);
    drawPedestal3D(gx, 818, 195, 36, gIn);
    al(gIn, () => {
      full(seq('spin_g', W_('intro') * 16, 'intro', true), gx, 488 + (1 - gIn) * 42 + Math.sin(now * 1.1) * 6, .78);
    });
  });
}

// ================================================================ SLIDE 2: THE PROBLEM (WHITE BG + BLACK/RED/BLUE + 3D ICONS)
const PR = [
  ['mid',  'No shared language',     ['Most hearing people', 'don’t sign'],                  390, 'black'],
  ['wait', 'No interpreter on hand', ['For everyday moments', 'there is no one in between'], 960, 'red'],
  ['pen',  'Writing or typing',      ['Slows every', 'conversation down'],                  1530, 'blue']
];
function s2(t) {
  page(1, t, u => {
    lines(['THE CHALLENGE'], W / 2, 134, 0, u, .15, { size: 14, w: 700, c: RED, a: 'center', ls: 3.4 });
    lines(['SIGNS GO UNHEARD'], W / 2, 206, 0, u, .3, { ...TI, a: 'center' });

    const vIn = OUT(u, .4, 1.45);
    al(vIn, () => {
      shadow(630, 504, 130, 12, .18);
      full(seq('fist', (W_('prob') * 24) % 210, 'p', true), 630, 378, .34);
      tx('Someone who signs', 630, 546, { size: 22, w: 700, c: BLUE, a: 'center' });

      icon3d('sound', 1290, 378, 126, 1, 'red');
      g.strokeStyle = '#FFFFFF'; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(1256, 344); g.lineTo(1324, 412); g.stroke();
      tx('Someone who doesn’t', 1290, 546, { size: 22, w: 700, c: RED, a: 'center' });

      g.strokeStyle = LINE; g.lineWidth = 2.5; g.setLineDash([4, 11]);
      g.beginPath(); g.moveTo(786, 378); g.lineTo(924, 378); g.moveTo(996, 378); g.lineTo(1140, 378); g.stroke();
      g.setLineDash([]);
      g.strokeStyle = RED; g.lineWidth = 3.5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(950, 368); g.lineTo(970, 388); g.moveTo(970, 368); g.lineTo(950, 388); g.stroke();
    });

    al(OUT(u, 1.0, 1.6), () => { g.strokeStyle = LINE; g.lineWidth = 1; g.beginPath(); g.moveTo(220, 608); g.lineTo(1700, 608); g.stroke(); });

    [1, 0, 2].forEach((n, i) => {
      const [ic, h, b, X, theme] = PR[n], a = 1.2 + i * .3, k = OUT(u, a, a + .85), e = OUT(u, a + .2, a + .95);
      icon3d(ic, X, mix(670, 712, k), 98 * mix(.6, 1, k), Math.min(1, k * 1.5), theme);
      al(e, () => {
        tx(h, X, 826 + (1 - e) * 12, { ...H3, size: 30, a: 'center' });
        b.forEach((s, j) => tx(s, X, 868 + j * 34 + (1 - e) * 12, { ...BD, size: 22, a: 'center' }));
      });
    });
  });
}

// ================================================================ SLIDE 3: PROJECT OVERVIEW (UNIFIED SMOOTH TRANSITION, ZERO COMPONENT DETAILS)
function s3(t) {
  page(2, t, u => {
    full(seq('desk2', play(W_('desk'), 165, 100)));
    band(1);
    haze(1480, 260, 940, 430, IO(u, .15, 1.0));
    lines(['PROJECT OVERVIEW'], W - 110, 146, 0, u, .35, { size: 14, w: 700, c: BLUE, a: 'right', ls: 3.4 });
    lines(['TWO DEVICES,', 'WORKING AS ONE'], W - 110, 224, 78, u, .55, { ...TI, size: 68, a: 'right' });
    lines(['A wearable smart glove paired wirelessly', 'with a dedicated companion display —', 'translating sign language in real time.'], W - 110, 358, 40, u, 1.0, { ...BD, size: 26, c: INK, w: 500, a: 'right' });
  });
}

// ================================================================ SLIDE 4: OBJECTIVES (REORDERED + BLACK/RED/BLUE 3D ICONS, ZERO COMPONENT DETAILS)
const OB = [
  ['wear',  'Stay wearable & wireless', 'Lightweight everyday comfort with zero cables', 'black'],
  ['hand',  'Recognise trained signs',  'Captures natural hand gestures accurately',     'red'],
  ['list',  'Build full sentences',     'Combines consecutive signs seamlessly',         'blue'],
  ['text',  'Show clear text',          'Instant visual display for every word',         'black'],
  ['sound', 'Speak out loud',           'Natural spoken voice in real time',             'red']
];
function s4(t) {
  page(3, t, u => {
    // Cohesive Deep Royal Blue architectural showcase panel behind 3D Glove on right (echoing Slide 1!)
    const pIn = OUT(u, .3, 1.2);
    al(pIn, () => {
      fillBluePanel(1260 + (1 - pIn) * 200, 110, 690, 860, [26, 0, 0, 26]);
    });

    lines(['OBJECTIVES'], 124, 140, 0, u, .2, { size: 14, w: 700, c: RED, ls: 3.4 });
    lines(['WHAT WE SET OUT TO DO'], 124, 210, 0, u, .35, { ...TI, size: 58 });

    OB.forEach(([ic, h, b, theme], i) => {
      const t0 = .6 + i * .18, e = OUT(u, t0, t0 + .8), y = 310 + i * 142;
      al(e, () => {
        const yy = y + (1 - e) * 16;
        if (i > 0) { g.strokeStyle = LINE; g.lineWidth = 1; g.beginPath(); g.moveTo(124, yy - 70); g.lineTo(1160, yy - 70); g.stroke(); }
        tx(`0${i + 1}`, 124, yy + 9, { size: 20, w: 700, c: theme === 'red' ? RED : theme === 'blue' ? BLUE : INK });
        icon3d(ic, 214, yy, 70, 1, theme);
        tx(h, 282, yy - 4, { ...H3, size: 29 });
        tx(b, 282, yy + 30, { ...BD, size: 22 });
      });
    });

    const k = OUT(u, .55, 1.6);
    al(k, () => {
      drawPedestal3D(1560, 862, 165, 30, k);
      full(seq('spin_g', -10 + 14 * Math.sin(now * .55), 'o', true), 1560, 520 + (1 - k) * 45, .80);
    });
  });
}

// ================================================================ SLIDE 5: HARDWARE COMPONENTS (REFERENCE-STYLE HORIZONTAL ROTATION + EXPLODED 3D LAYERS!)
const HW_GLOVE = [
  ['batt', '3.7V LI-PO BATTERY',    'Powers the glove wirelessly for portable all-day use',  'r', INK,  1.02],
  ['esp',  'ESP32 MICROCONTROLLER', 'Reads all sensors & streams motion data wirelessly',  'l', BLUE, 1.02],
  ['mpu',  'MPU6050 GYROSCOPE',     'Tracks 3D hand tilt, rotation & orientation',         'r', RED,  1.02],
  ['flex', 'FIVE FLEX SENSORS',     'Measures exact bend angle of every finger',           'l', BLUE, 1.12]
];
const HW_BOX = [
  ['batt2', '3.7V LI-PO BATTERY',   'Supplies standalone portable power to the receiver',  'r', INK,  1.02],
  ['esp2',  'ESP32 RECEIVER',       'Receives recognised words via ESP-NOW & Wi-Fi',       'l', BLUE, 1.02],
  ['spk',   'AUDIO SPEAKER',        'Provides audio alerts & status feedback on arrival',  'r', RED,  1.02],
  ['lcd',   '16 × 2 LCD DISPLAY',   'Displays translated words & full sentences clearly',  'l', BLUE, 1.12]
];

// Draws a crisp 3D perspective exploded hardware layer slab + floating component icon
function drawLayerSlab3D(cx, cy, accent, iconKey, iconScale, a = 1) {
  al(a, () => {
    g.save();
    // Soft shadow cast downward onto the layer beneath
    shadow(cx, cy + 36, 128, 18, .15);

    // 3D Isometric extruded platform slab (top diamond-rounded perspective ellipse)
    const rx = 128, ry = 30, thick = 9;
    // Bottom metallic extruded rim
    const rim = g.createLinearGradient(cx - rx, cy, cx + rx, cy);
    rim.addColorStop(0, '#C5CED9'); rim.addColorStop(.5, '#E8EDF4'); rim.addColorStop(1, '#B3BECB');
    g.fillStyle = rim;
    g.beginPath();
    g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI, false);
    g.lineTo(cx - rx, cy + thick);
    g.ellipse(cx, cy + thick, rx, ry, 0, Math.PI, 0, true);
    g.closePath(); g.fill();

    // Top frosted architectural glass plate
    const top = g.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
    top.addColorStop(0, '#FFFFFF'); top.addColorStop(.55, '#F5F7FB'); top.addColorStop(1, '#E6ECF4');
    g.fillStyle = top;
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.fill();

    // Crisp colored accent ring on plate rim
    g.strokeStyle = accent === RED ? 'rgba(217,30,54,.55)' : accent === BLUE ? 'rgba(27,95,217,.55)' : 'rgba(24,28,32,.35)';
    g.lineWidth = 1.8;
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.stroke();

    // Inner subtle spotlight under component
    const spot = g.createRadialGradient(cx, cy, 4, cx, cy, 62);
    spot.addColorStop(0, accent === RED ? 'rgba(217,30,54,.12)' : accent === BLUE ? 'rgba(27,95,217,.12)' : 'rgba(24,28,32,.08)');
    spot.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = spot;
    g.beginPath(); g.ellipse(cx, cy, 74, 18, 0, 0, Math.PI * 2); g.fill();

    // Component 3D photo icon floating cleanly on the slab
    const m = im('icon_' + iconKey);
    if (m) {
      const sz = 122 * iconScale;
      g.shadowColor = 'rgba(15,20,28,.20)'; g.shadowBlur = 16; g.shadowOffsetY = 8;
      g.drawImage(m, cx - sz / 2, cy - sz * .58, sz, sz);
    }
    g.restore();
  });
}

// Draws a crisp engineering callout arrow pointing at the exploded layer + title & role
function drawLayerCallout(cx, cy, side, accent, title, desc, k) {
  if (k <= .005) return;
  const dir = side === 'r' ? 1 : -1;
  const xTip = cx + dir * 136;      // Arrowhead pointing right at the 3D slab edge
  const xMid = cx + dir * 244;      // End of horizontal shaft
  const xTxt = cx + dir * 268;      // Start of label block
  const lineK = cl(k * 1.45);
  const txtK = cl((k - .25) / .75);

  al(cl(k * 2), () => {
    g.save();
    // Leader line growing outward from tip
    const curX = mix(xTip, xMid, lineK);
    g.strokeStyle = accent; g.lineWidth = 2.2; g.lineCap = 'round';
    g.beginPath(); g.moveTo(xTip + dir * 8, cy); g.lineTo(curX, cy); g.stroke();

    // Crisp triangular arrowhead pointing at the component slab
    g.fillStyle = accent;
    g.beginPath();
    g.moveTo(xTip, cy);
    g.lineTo(xTip + dir * 12, cy - 6);
    g.lineTo(xTip + dir * 12, cy + 6);
    g.closePath(); g.fill();

    // Small anchor dot at label end
    if (lineK > .85) {
      g.beginPath(); g.arc(xMid, cy, 3.8, 0, 7); g.fill();
    }

    // Component Name + What it does
    al(txtK, () => {
      const a = side === 'r' ? 'left' : 'right';
      const yOff = (1 - txtK) * 10;
      tx(title, xTxt, cy - 4 + yOff, { size: 22, w: 700, c: accent === INK ? INK : accent, a, ls: .8 });
      tx(desc,  xTxt, cy + 24 + yOff, { size: 18, w: 500, c: MUTE, a });
    });
    g.restore();
  });
}

// Renders one full device sequence: Upright Hero -> Smooth 90° Horizontal Rotation -> Exploded Stacked Layers + Arrows
function drawHardwareDevice(u, cfg) {
  const { num, name, sub, seqName, baseScale, horizScale, accent, layers, isBox } = cfg;

  // Phase 1: Upright Hero intro (0..2.1s), Phase 2: Rotate 90° Horizontal & drop to bottom-center (2.1..3.5s)
  const rotK = IO(u, 2.1, 3.5);
  const heroIn = OUT(u, .15, 1.15);
  const introOut = 1 - IO(u, 1.9, 2.75);

  // Cohesive Deep Royal Blue studio backdrop panel during upright hero phase
  al(heroIn * introOut, () => {
    fillBluePanel(1120 + (1 - heroIn) * 160, 130, 820, 820, [26, 0, 0, 26]);
  });

  // Left editorial intro headline (exact reference-video rhythm!)
  al(introOut, () => {
    const lift = -(1 - introOut) * 40;
    g.save(); g.translate(0, lift);
    lines([`${num} / 02  ·  HARDWARE ARCHITECTURE`], 124, 300, 0, u, .2, { size: 14, w: 700, c: accent, ls: 3.4 });
    lines([name.toUpperCase()], 120, 396, 0, u, .35, { size: 84, w: 700, c: INK, ls: -2.2 });
    lines(['COMPONENTS'], 120, 474, 0, u, .48, { size: 84, w: 700, c: accent, ls: -2.2 });
    lines(sub, 124, 540, 36, u, .65, { size: 22, w: 400, c: MUTE });
    al(OUT(u, .85, 1.4), () => {
      g.fillStyle = accent; rr(124, 646, 210, 44, 8); g.fill();
      tx('4 CORE LAYERS', 229, 674, { size: 14, w: 700, c: '#FFFFFF', a: 'center', ls: 2 });
    });
    g.restore();
  });

  // Compact header label once rotated horizontally & exploded
  const expHead = OUT(u, 3.2, 4.0);
  al(expHead, () => {
    tx(`${num} / 02  ·  EXPLODED VIEW`, 124, 138, { size: 14, w: 700, c: accent, ls: 3.2 });
    tx(`${name.toUpperCase()} LAYERS`, 124, 184, { size: 40, w: 700, c: INK, ls: -1 });
    // Subtle vertical technical alignment spine through all 4 exploded layers
    const spineK = IO(u, 3.45, 4.8);
    g.save();
    g.strokeStyle = accent === RED ? 'rgba(217,30,54,.24)' : 'rgba(27,95,217,.24)';
    g.lineWidth = 1.6; g.setLineDash([5, 7]);
    g.beginPath(); g.moveTo(W / 2, 850); g.lineTo(W / 2, mix(850, 210, spineK)); g.stroke();
    g.restore();
  });

  // 3D Device: starts upright on right (1440, 540), rotates smoothly -90° horizontal ("بالعرض") to bottom-center (960, 895)!
  const dx = mix(1440, W / 2, rotK);
  const dy = mix(540 + (1 - heroIn) * 45, isBox ? 905 : 898, rotK);
  const sc = mix(baseScale, horizScale, rotK);
  const ang = mix(0, -Math.PI / 2, rotK);

  al(heroIn, () => {
    // Dynamic studio shadow underneath device
    shadow(dx, mix(830, 982, rotK), mix(180, 265, rotK), mix(18, 22, rotK), .22);
    g.save();
    g.translate(dx, dy);
    g.rotate(ang);
    const frame = (isBox ? 10 : -10) + 7 * Math.sin(now * .55 + (isBox ? 1 : 0)) * (1 - rotK * .65);
    full(seq(seqName, frame, 'hw' + num, true), 0, 0, sc);
    g.restore();
  });

  // Exploded 4 Component Layers detaching upward out of the horizontal device (bottom to top)!
  const layerYs = [700, 558, 416, 274];
  layers.forEach(([ic, title, desc, side, col, q], idx) => {
    const t0 = 3.55 + idx * .28;
    const e = OUT(u, t0, t0 + .95);
    if (e <= .005) return;
    const targetY = layerYs[idx];
    const curY = mix(865, targetY, e);
    drawLayerSlab3D(W / 2, curY, col, ic, q, e);
    drawLayerCallout(W / 2, targetY, side, col, title, desc, OUT(u, t0 + .35, t0 + 1.15));
  });
}

function s5(t) {
  page(4, t, u => {
    const a = IO(u, H1 - .45, H1 + .55);
    panel(1, a, () => {
      drawHardwareDevice(u, {
        num: '01', name: 'Smart Glove',
        sub: ['Wearable sensor assembly that rotates into', 'exploded layers showing every core component.'],
        seqName: 'spin_g', baseScale: .76, horizScale: .56, accent: BLUE, layers: HW_GLOVE, isBox: false
      });
    });
    panel(a, 0, () => {
      drawHardwareDevice(u - H1, {
        num: '02', name: 'Vision Box',
        sub: ['Compact wireless receiver unit that rotates into', 'exploded layers showing every internal component.'],
        seqName: 'spin_b', baseScale: .64, horizScale: .46, accent: RED, layers: HW_BOX, isBox: true
      });
    });
  });
}

// ================================================================ SLIDE 6: CIRCUIT DESIGN
const ND = { flex: [300, 470, 'flex', 'Five flex sensors', 1.1], mpu: [300, 800, 'mpu', 'MPU6050'], esp: [800, 470, 'esp', 'ESP32'], batt: [800, 800, 'batt', 'Battery'], esp2: [1330, 470, 'esp2', 'ESP32'], batt2: [1330, 800, 'batt2', 'Battery'], lcd: [1690, 470, 'lcd', 'LCD display', 1.12], spk: [1690, 800, 'spk', 'Speaker'] };
const WR = [['flex', 'esp', 'GPIO 32 to 36', 'five analog inputs'], ['mpu', 'esp', 'I²C', 'SDA 21, SCL 22'], ['batt', 'esp', '3.7 V', ''], ['esp', 'esp2', 'ESP-NOW', 'wireless'], ['batt2', 'esp2', '3.7 V', ''], ['esp2', 'lcd', 'I²C', 'SDA 21, SCL 22'], ['esp2', 'spk', '', '']];
function s6(t) {
  page(5, t, u => {
    lines(['WIRED FOR SIGNAL'], W / 2, 184, 0, u, .35, { ...TI, size: 60, a: 'center' });
    const r = 82, bx = (x, w, c, border, n, a) => { const k = OUT(u, a, a + 1); al(k, () => { g.fillStyle = c; rr(x, 260 + (1 - k) * 40, w, 740, 24); g.fill(); g.strokeStyle = border; g.lineWidth = 1.5; g.stroke(); tx(n.toUpperCase(), x + 36, 316 + (1 - k) * 40, { size: 22, w: 700, c: INK, ls: 2 }); }); };
    bx(110, 880, 'rgba(27,95,217,.05)', 'rgba(27,95,217,.20)', 'Smart Glove', .5);
    bx(1140, 670, 'rgba(217,30,54,.05)', 'rgba(217,30,54,.20)', 'Vision Box', .7);
    WR.forEach(([a, b, h, s], i) => {
      const A = ND[a], B = ND[b], t0 = 1.6 + i * .18, k = IO(u, t0, t0 + .75); if (k <= 0) return;
      const air = h === 'ESP-NOW', vert = A[0] === B[0], diag = !vert && A[1] !== B[1];
      const p = vert ? [[A[0], A[1] - r], [B[0], B[1] + r + 58]] : diag ? (A[0] < B[0] && A[1] > B[1] ? [[A[0] + r, A[1]], [A[0] + 262, A[1]], [A[0] + 262, B[1] + 36], [B[0] - r + 8, B[1] + 36]] : [[A[0] + r - 8, A[1] + 36], [A[0] + 180, A[1] + 36], [A[0] + 180, B[1]], [B[0] - r, B[1]]]) : [[A[0] + r, A[1]], [B[0] - r, B[1]]];
      const L = p.slice(1).map((q, j) => Math.hypot(q[0] - p[j][0], q[1] - p[j][1])), T = L.reduce((x, y) => x + y, 0), pos = d => { let j = 0; while (j < L.length - 1 && d > L[j]) d -= L[j++]; const m = L[j] ? cl(d / L[j]) : 0; return [mix(p[j][0], p[j + 1][0], m), mix(p[j][1], p[j + 1][1], m), j]; };
      g.save(); g.strokeStyle = air ? RED : INK; g.lineWidth = 2.4; g.lineCap = g.lineJoin = 'round'; if (air) g.setLineDash([4, 10]); g.beginPath(); g.moveTo(...p[0]); const e = pos(T * k); for (let j = 0; j < e[2]; j++) g.lineTo(...p[j + 1]); g.lineTo(e[0], e[1]); g.stroke(); g.restore();
      if (k >= 1 && a[0] !== 'b') { const c = ((W_('wire') * .42 + i * .27) % 1.5); if (c < 1) { const q = pos(T * io(c)); al(Math.min(1, 6 * c, 6 * (1 - c)), () => { g.fillStyle = RED; g.beginPath(); g.arc(q[0], q[1], 6.5, 0, 7); g.fill(); }); } }
      al(OUT(u, t0 + .45, t0 + 1.1), () => { const x = vert ? A[0] + 20 : diag ? A[0] + 246 : (A[0] + B[0]) / 2, y = vert ? (A[1] + B[1]) / 2 + 34 : diag ? (A[1] + B[1]) / 2 + 24 : A[1] - (s ? 48 : 22), al_ = vert ? 'left' : diag ? 'right' : 'center'; if (h) tx(h, x, y, { size: 22, w: 700, a: al_, c: air ? RED : INK }); if (s) tx(s, x, y + 28, { ...BD, size: 19, a: al_ }); });
    });
    Object.values(ND).forEach(([x, y, ic, n, q = 1], i) => {
      const a = .75 + i * .1, k = OUT(u, a, a + .8);
      al(k, () => {
        const S2 = r * 1.9 * mix(.65, 1, k);
        g.fillStyle = '#FFFFFF'; rr(x - S2 / 2, y - S2 / 2, S2, S2, 24); g.fill();
        g.lineWidth = 1.5; g.strokeStyle = LINE; g.stroke();
        const m = im('icon_' + ic), w = S2 * .95 * q; if (m) g.drawImage(m, x - w / 2, y - w / 2, w, w);
        tx(n, x, y + r + 40, { ...H3, size: 24, a: 'center' });
      });
    });
  });
}

// ================================================================ SLIDE 7: CAD DESIGN IN SOLIDWORKS (3D GLOVE -> 3D BOX, NO FRONT/SIDE/PALM)
function grid(a) { al(a, () => { g.strokeStyle = 'rgba(27,95,217,.065)'; g.lineWidth = 1; g.beginPath(); for (let x = 0; x <= W; x += 60) { g.moveTo(x + .5, 0); g.lineTo(x + .5, H); } for (let y = 0; y <= H; y += 60) { g.moveTo(0, y + .5); g.lineTo(W, y + .5); } g.stroke(); }); }
let AN = {};
function anchor(sc, f, n, [ox, oy, s]) { const A = AN[sc]; if (!A) return null; const a = A[cl(Math.round(f), 0, count(sc) - 1)]?.[n]; return a ? [ox + (a[0] - .5) * W * s, oy + (a[1] - .5) * H * s] : null; }
function call(sc, f, n, label, lx, ly, side, u, t0, view) { const p = anchor(sc, f, n, view); if (!p) return; const [x, y] = p, k = IO(u, t0, t0 + .7), e = OUT(u, t0 + .35, t0 + 1.1), ex = side === 'l' ? lx + 14 : lx - 14; if (k <= 0) return; g.strokeStyle = INK; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, y); const mx = side === 'l' ? ex + 46 : ex - 46, L1 = Math.hypot(mx - x, ly - y), L2 = Math.abs(ex - mx), d = (L1 + L2) * k, k1 = cl(d / L1); g.lineTo(mix(x, mx, k1), mix(y, ly, k1)); if (d > L1) g.lineTo(mix(mx, ex, (d - L1) / L2), ly); g.stroke(); g.fillStyle = RED; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); al(e, () => tx(label, lx, ly + 10, { size: 26, w: 700, c: INK, a: side === 'l' ? 'right' : 'left' })); }
const panel = (a, b, fn) => { if (a <= 0 || b >= 1) return; g.save(); g.translate((1 - a) * W - b * W, 0); fn(); g.restore(); };

function s7(t) {
  page(6, t, u => {
    grid(1);
    const a = IO(u, C1 - .45, C1 + .55);
    panel(1, a, () => {
      const f = play(W_('cad') - .5, 269, 110), v = [W / 2 + 20, 548, 1];
      full(seq('cad_g', f), ...v);
      const s = 2.5;
      call('cad_g', f, 'flex', 'Finger channels',  520, 260, 'l', u, s, v);
      call('cad_g', f, 'pcb',  'Back-hand mount',  450, 490, 'l', u, s + .3, v);
      call('cad_g', f, 'batt', 'Protective shell', 440, 960, 'l', u, s + .6, v);
      lines(['SOLIDWORKS 3D CAD'], W - 110, 152, 0, u, .4, { size: 15, w: 700, c: RED, a: 'right', ls: 3.4 });
      lines(['SMART GLOVE'], W - 110, 224, 0, u, .65, { ...TI, a: 'right' });
      lines(['Ergonomic layered enclosure designed', 'in SolidWorks for natural hand motion'], W - 110, 276, 36, u, .95, { ...BD, a: 'right' });
    });
    panel(a, 0, () => {
      const f = play(W_('cadb') - .2, 269, 110), v = [W / 2 + 40, 560, 1];
      full(seq('cad_b', f), ...v);
      const s = C1 + 2.3;
      call('cad_b', f, 'lid',  'Front bezel',    410, 880, 'l', u, s, v);
      call('cad_b', f, 'lcd',  'Display window', 820, 172, 'l', u, s + .3, v);
      call('cad_b', f, 'base', 'Main enclosure', 1640, 760, 'r', u, s + .6, v);
      lines(['SOLIDWORKS 3D CAD'], 110, 396, 0, u, C1 + .2, { size: 15, w: 700, c: BLUE, ls: 3.4 });
      lines(['VISION BOX'], 110, 468, 0, u, C1 + .35, TI);
      lines(['Compact 3D-printed housing engineered', 'in SolidWorks for clear desk visibility'], 112, 520, 36, u, C1 + .65, BD);
    });
  });
}

// ================================================================ SLIDE 8: SYSTEM ARCHITECTURE (3D LAPTOP + REAL AUDIO FROM LAPTOP!)
const ST = [
  ['Sign', 'Fingers bend and the hand moves'],
  ['Sense', 'Glove streams motion 25× per second'],
  ['Recognise & Speak', 'Laptop classifies sign & speaks out loud'],
  ['Display on Box', 'Vision Box shows the live text on LCD']
];
let lastArchCycle = -1;
function s8(t) {
  page(7, t, u => {
    shadow(462, 806, 200, 16, .20);
    shadow(1428, 716, 200, 16, .20);
    const c = loopShot('sign', W_('how') - .5, 6.2, W / 2, 460, .84);

    const archActive = t >= S(7) - .1 && t < S(8) - .35;
    const cycleIdx = Math.floor(Math.max(0, W_('how') - .5) / 6.2);
    if (archActive && c >= 3.45 && c < 4.2 && lastArchCycle !== cycleIdx) {
      lastArchCycle = cycleIdx;
      if (AUD.hi) { try { AUD.hi.currentTime = 0; AUD.hi.play().catch(() => {}); } catch (e) {} }
    }
    if (!archActive) lastArchCycle = -1;

    const la = OUT(u, .7, 1.7);
    const q = (a, b, d, k) => { const v = 1 - k; return [v * v * a[0] + 2 * v * k * b[0] + k * k * d[0], v * v * a[1] + 2 * v * k * b[1] + k * k * d[1]]; };
    const A = [[648, 520], [740, 396], [826, 404]];
    const B = [[1094, 404], [1180, 396], [1252, 480]];
    const N = [[664, 650], [960, 742], [1238, 650]];

    al(la, () => {
      for (const [s, col] of [[A, BLUE], [B, BLUE], [N, RED]]) {
        g.save(); g.lineWidth = 2.8; g.strokeStyle = col; g.setLineDash([4, 10]); g.lineCap = 'round';
        g.beginPath(); g.moveTo(...s[0]); g.quadraticCurveTo(...s[1], ...s[2]); g.stroke();
        g.restore();
      }
      g.setLineDash([]);
    });

    const a = IO(c, 1.85, 2.8), b = IO(c, 3.65, 4.55);
    for (const [s, k, col] of [[A, a, BLUE], [N, a, RED], [B, b, BLUE]]) {
      if (k > 0 && k < 1) {
        for (let tr = 0; tr < 4; tr++) {
          const kt = cl(k - tr * .035, 0, 1), [px, py] = q(...s, kt);
          al(1 - tr * .24, () => { g.fillStyle = col; g.beginPath(); g.arc(px, py, 9 - tr * 1.8, 0, 7); g.fill(); });
        }
      }
    }

    const speakK = OUT(c, 3.45, 4.1) * (1 - IO(c, 5.4, 5.95));
    drawLaptop3D(960, 412, .86, la, true, speakK);

    al(speakK, () => {
      const py = 192 + (1 - OUT(c, 3.45, 4.1)) * 16;
      g.save(); g.shadowColor = 'rgba(217,30,54,.32)'; g.shadowBlur = 24;
      g.fillStyle = RED; rr(888, py - 52, 144, 66, 33); g.fill(); g.restore();
      tx('“Hi”', 960, py - 4, { size: 42, w: 700, c: '#FFFFFF', a: 'center' });
      tx('🔊 Laptop Audio', 960, py + 42, { size: 17, w: 700, c: INK, a: 'center' });
      for (let i = 0; i < 3; i++) {
        const e = OUT(c, 3.55 + i * .14, 4.2 + i * .14);
        al(e * (1 - i * .25), () => {
          g.strokeStyle = i % 2 ? BLUE : RED; g.lineWidth = 4; g.lineCap = 'round';
          g.beginPath(); g.arc(1054, py - 18, 20 + i * 18, -.65, .65); g.stroke();
          g.beginPath(); g.arc(866, py - 18, 20 + i * 18, Math.PI - .65, Math.PI + .65); g.stroke();
        });
      }
    });

    lines(['Laptop (AI + Speech)'], 960, 566, 0, u, 1.2, { ...H3, size: 26, a: 'center' });
    lines(['Wi-Fi / MQTT'], 724, 362, 0, u, 1.4, { size: 19, w: 700, c: BLUE, a: 'center' });
    lines(['Wi-Fi / USB'], 1192, 362, 0, u, 1.5, { size: 19, w: 700, c: BLUE, a: 'center' });
    lines(['ESP-NOW Direct'], 960, 748, 0, u, 1.6, { size: 19, w: 700, c: RED, a: 'center' });

    const x0 = 250, dx = 473, T = [1.0, 1.85, 3.3, 4.5], fd = 1 - IO(c, 5.75, 6.12);
    const p = c < 1.0 ? 0 : fd * T.reduce((s, a, i) => s + (i ? io(sg(c, T[i - 1] + .2, a)) : 0), 0) / 3;
    al(OUT(u, .6, 1.4), () => {
      g.strokeStyle = LINE; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, 884); g.lineTo(x0 + dx * 3, 884); g.stroke();
      g.strokeStyle = RED; g.lineWidth = 3.5; g.beginPath(); g.moveTo(x0, 884); g.lineTo(x0 + dx * 3 * p, 884); g.stroke();
    });
    ST.forEach(([h, b], i) => {
      const x = x0 + dx * i, on = fd * sg(c, T[i] - .1, T[i] + .25), k = OUT(u, .7 + i * .12, 1.5 + i * .12);
      al(k, () => {
        g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(x, 884, 11, 0, 7); g.fill();
        g.lineWidth = 2.5; g.strokeStyle = BLUE; g.stroke();
        al(on, () => { g.fillStyle = RED; g.beginPath(); g.arc(x, 884, 11, 0, 7); g.fill(); });
        al(mix(.58, 1, on), () => tx(h, x, 948, { ...H3, size: 28, a: 'center' }));
        al(mix(.68, 1, on), () => { let L = [''], n = 0; for (const s of b.split(' ')) { if ((L[n] + ' ' + s).length > 24) L[++n] = s; else L[n] = (L[n] + ' ' + s).trim(); } L.forEach((s, j) => tx(s, x, 986 + j * 30, { ...BD, size: 21, a: 'center' })); });
      });
    });
  });
}

// ================================================================ SLIDE 9: SOFTWARE
const LY = [
  ['l3', 'Dashboard & speech', 'Live browser cockpit with voice synthesis'],
  ['l2', 'Node-RED & k-NN AI', 'Segments gestures and classifies signs'],
  ['l1', 'Wireless messaging', 'Real-time MQTT & UDP over Wi-Fi'],
  ['l0', 'Embedded firmware',  'Low-latency C++ on both devices']
];
function s9(t) {
  page(8, t, u => {
    const f = play(W_('soft') - .5, 170, 110), v = [975, 610, .7], X = 1190;
    shadow(778, 1004, 260, 15, .18);
    full(seq('stack', f), ...v);
    lines(['SOFTWARE STACK'], 130, 146, 0, u, .2, { size: 14, w: 700, c: BLUE, ls: 3.4 });
    lines(['FOUR LAYERS', 'OF SOFTWARE'], 130, 224, 78, u, .4, TI);
    LY.forEach(([n, h, b], i) => {
      const p = anchor('stack', f, n, v); if (!p) return;
      const a = 2.3 + i * .26, k = IO(u, a, a + .6), e = OUT(u, a + .3, a + 1.1); if (k <= 0) return;
      g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(...p); g.lineTo(mix(p[0], X - 22, k), p[1]); g.stroke();
      g.fillStyle = RED; g.beginPath(); g.arc(...p, 6, 0, 7); g.fill();
      al(e, () => { tx(h, X, p[1] - 2, H3); tx(b, X, p[1] + 34, BD); });
    });
  });
}

// ================================================================ SLIDE 10: TRAINING & RECOGNITION (SINGLE 3D OPEN-CANVAS PIPELINE — ZERO SPHERES!)
const TR_STEPS = [
  ['Calibrate hand',   'Captures open-hand & fist range'],
  ['Record samples',   'Glove streams each sign to Laptop'],
  ['Train k-NN AI',    'Builds classifier & checks accuracy'],
  ['Recognise live',   'Laptop speaks & Box displays text']
];
function s10(t) {
  page(9, t, u => {
    const wt = W_('train'), cyc = (wt % 10) / 10;
    const active = cyc < .25 ? 0 : cyc < .52 ? 1 : cyc < .78 ? 2 : 3;

    lines(['TRAINING PIPELINE'], W / 2, 134, 0, u, .15, { size: 14, w: 700, c: RED, a: 'center', ls: 3.4 });
    lines(['FROM GLOVE TO AI'], W / 2, 206, 0, u, .3, { ...TI, a: 'center' });
    lines(['Four live steps connecting the glove, laptop, and display'], W / 2, 248, 0, u, .55, { ...BD, a: 'center' });

    const stageIn = OUT(u, .4, 1.4);
    al(stageIn, () => {
      const yBase = 516 + (1 - stageIn) * 35;

      // 1. 3D Glove on subtle 3D pedestal
      drawPedestal3D(350, yBase + 180, 128, 22, 1);
      full(seq('fist', (wt * 22) % 210, 'tr_g', true), 350, yBase - 16, .48);
      tx('Smart Glove', 350, yBase + 260, { ...H3, size: 26, a: 'center' });

      // 2. Realistic 3D Laptop
      drawLaptop3D(960, yBase - 8, 1.0, 1, true, active === 2 ? 1 : 0);
      tx('Laptop · k-NN Training', 960, yBase + 260, { ...H3, size: 26, a: 'center' });

      // 3. 3D Vision Box on subtle 3D pedestal
      drawPedestal3D(1570, yBase + 180, 128, 22, 1);
      full(seq('spin_b', (wt * 15) % 240, 'tr_b', true), 1570, yBase - 16, .44);
      tx('Vision Box LCD', 1570, yBase + 260, { ...H3, size: 26, a: 'center' });

      // Animated dotted wireless arcs
      const q = (a, b, d, k) => { const v = 1 - k; return [v * v * a[0] + 2 * v * k * b[0] + k * k * d[0], v * v * a[1] + 2 * v * k * b[1] + k * k * d[1]]; };
      const A1 = [[510, yBase - 20], [630, yBase - 115], [755, yBase - 30]];
      const A2 = [[1165, yBase - 30], [1290, yBase - 115], [1405, yBase - 20]];
      const p1 = (wt * .75) % 1, p2 = ((wt * .75) + .5) % 1;

      for (const [arc, col, lbl, lx, k] of [[A1, BLUE, 'Gesture Stream', 632, p1], [A2, RED, 'Status & Words', 1288, p2]]) {
        g.save(); g.strokeStyle = col; g.lineWidth = 2.8; g.setLineDash([4, 10]); g.lineCap = 'round';
        g.beginPath(); g.moveTo(...arc[0]); g.quadraticCurveTo(...arc[1], ...arc[2]); g.stroke();
        g.restore(); g.setLineDash([]);
        tx(lbl, lx, yBase - 96, { size: 19, w: 700, c: col, a: 'center' });
        const [px, py] = q(...arc, k);
        g.fillStyle = col; g.beginPath(); g.arc(px, py, 7.5, 0, 7); g.fill();
      }
    });

    const x0 = 250, dx = 473, prog = cl((cyc * 4) / 3, 0, 1);
    al(OUT(u, .7, 1.5), () => {
      g.strokeStyle = LINE; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, 868); g.lineTo(x0 + dx * 3, 868); g.stroke();
      g.strokeStyle = RED; g.lineWidth = 3.5; g.beginPath(); g.moveTo(x0, 868); g.lineTo(x0 + dx * 3 * prog, 868); g.stroke();
    });
    TR_STEPS.forEach(([h, b], i) => {
      const x = x0 + dx * i, on = i <= active ? 1 : 0, cur = i === active ? 1 : 0, k = OUT(u, .8 + i * .12, 1.5 + i * .12);
      al(k, () => {
        g.fillStyle = cur ? RED : '#FFFFFF'; g.beginPath(); g.arc(x, 868, cur ? 13 : 10, 0, 7); g.fill();
        g.lineWidth = 2.5; g.strokeStyle = on ? RED : BLUE; g.stroke();
        al(cur ? 1 : .62, () => {
          tx(`${i + 1}. ${h}`, x, 932, { ...H3, size: 26, a: 'center', c: cur ? INK : MUTE });
          tx(b, x, 968, { ...BD, size: 21, a: 'center' });
        });
      });
    });
  });
}

// ================================================================ SLIDE 11: REAL TESTING
let replay = null;
function again(v, x, y) { if (!v || !v.ended) return; replay = { x, y }; g.fillStyle = 'rgba(24,28,32,.75)'; g.beginPath(); g.arc(x, y, 46, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(x, y, 18, -.5, 4.6); g.stroke(); g.beginPath(); g.moveTo(x + 6, y - 24); g.lineTo(x - 3, y - 18); g.lineTo(x + 5, y - 10); g.stroke(); }
function s11(t) {
  page(10, t, (u, dn, ex) => {
    const pIn = OUT(u, .2, 1.1);
    al(pIn, () => {
      fillBluePanel(1010 + (1 - pIn) * 180, 92, 940, 896, [26, 0, 0, 26]);
    });
    const h = 860, w = h * 480 / 688, x = 1120, y = 110, v = vid('proto');
    if (v) v.volume = cl((1 - dn) * (1 - ex));
    card(x, y, w, h, 22, () => cover(v, x, y, w, h), 1.1);
    if (!ex) again(v, x + w / 2, y + h / 2);
    lines(['LIVE PROTOTYPE'], 140, 330, 0, u, .25, { size: 14, w: 700, c: BLUE, ls: 3.4 });
    lines(['THE REAL'], 136, 428, 0, u, .45, { ...TI, size: 88, c: INK });
    lines(['PROTOTYPE'], 136, 514, 0, u, .6, { ...TI, size: 88, c: RED });
    lines(['Signing with the glove, with live', 'recognition and speech on the laptop.'], 140, 594, 40, u, 1.0, { ...BD, size: 26 });
  });
}

// ================================================================ SLIDES 12 & 13: VISION BOX & LCD DISPLAY (UNIFIED SMOOTH PAGE TRANSITION)
function s12_13(t) {
  if (t < S(11) - .5 || t > S(13) + .9) return;
  const u = t - S(11), v = t - S(12);
  const dn = 1 - IO(t, S(11) - .35, S(11) + .75);
  const ex = IO(t, S(13) - .35, S(13) + .75);
  const nx = IO(v, -.35, .5);
  const f = carry('bh', play(W_('bh'), 170, 128), v >= -.35 ? W_('lcd') : null, 170, 358, 288);
  g.save(); g.translate(0, (dn - ex) * H);
  studio();
  full(seq('boxhall', f));
  band(1);
  haze(380, 300, 900, 430, IO(u, .2, 1.2) * (1 - nx));
  haze(300, 560, 640, 560, IO(v, .9, 2.2));
  lines(['VISION BOX'], 130, 168, 0, u, .45, { size: 14, w: 700, c: RED, ls: 3.4 }, 39.6);
  lines(['THE WORD ARRIVES'], 130, 244, 0, u, .65, { ...TI, size: 70 }, 39.6);
  lines(['The Vision Box displays every recognised', 'word clearly while the laptop speaks it.'], 134, 308, 40, u, 1.1, { ...BD, size: 26, c: INK, w: 500 }, 39.6);
  lines(['LCD DISPLAY'], 110, 366, 0, v, 1.9, { size: 14, w: 700, c: BLUE, ls: 3.4 });
  lines(['CLEAR TEXT,', 'AT A GLANCE'], 110, 444, 80, v, 2.1, { ...TI, size: 68 });
  lines(['A high-contrast 16 × 2 display shows', 'each word and sentence as it arrives.'], 113, 590, 38, v, 2.55, { ...BD, size: 26, c: INK, w: 500 });
  g.restore();
}

// ================================================================ SLIDE 14: CLOSING (COHESIVE WHITE / ROYAL BLUE FINALE MATCHING SLIDE 1!)
function s14(t) {
  page(13, t, u => {
    const pIn = OUT(u, .1, 1.1);
    al(pIn, () => {
      const rx = mix(W, 1280, pIn);
      fillBluePanel(rx, 92, W - rx + 28, H - 184, [26, 0, 0, 26]);
      tx('THANK YOU', rx + 84, 520, { size: 64, w: 700, c: '#FFFFFF', ls: -1 });
      tx('STA', rx + 84, 594, { size: 28, w: 700, c: RED, ls: 4 });
      tx('×',   rx + 162, 594, { size: 26, w: 400, c: 'rgba(255,255,255,.55)' });
      tx('AIO', rx + 190, 594, { size: 28, w: 700, c: SKY, ls: 4 });
      tx('2026 · SMART SIGN LANGUAGE GLOVE', rx + 84, 650, { size: 15, w: 600, c: 'rgba(255,255,255,.55)', ls: 2.5 });
    });

    lines(['CLOSING'], 124, 270, 0, u, .2, { size: 14, w: 700, c: BLUE, ls: 3.4 });
    lines(['Some conversations make no sound.'], 124, 360, 0, u, .4, { size: 42, w: 600, c: INK, ls: -.8 });
    lines(['They can still be understood.'], 124, 424, 0, u, .75, { size: 42, w: 700, c: RED, ls: -.8 });
    al(OUT(u, 1.0, 1.6), () => { g.fillStyle = BLUE; g.fillRect(124, 476, 84, 4); });
    lines(['SIGNSPEAKER'], 120, 624, 0, u, 1.15, { size: 112, w: 700, c: INK, ls: -3 });
    lines(['Bringing people closer, one sign at a time.'], 124, 696, 0, u, 1.55, { size: 28, w: 500, c: BLUE });
  }, true);
}

// ================================================================ MASTER DRAW
function draw(t) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; studio(); replay = null;
  s2(t); s4(t); s3(t); s1(t); s5(t); s6(t); s7(t); s8(t); s9(t); s10(t); s11(t); s12_13(t); s14(t);
  for (let k = 0; k < NS - 1; k++) {
    head(`${k + 1}  ${NAMES[k]}`, BOX(t, S(k) + .4, S(k) + .9, S(k + 1) - .3, S(k + 1) + .2), RIGHT_DARK[k]);
  }
  g.save(); g.globalAlpha = .016; g.globalCompositeOperation = 'overlay'; g.fillStyle = grainP; g.fillRect(0, 0, W, H); g.restore();
}

// ================================================================ STOPS & PRE-WARMING
const next_ = k => S(k + 1) - .35;
const STOPS = [
  [0, 2.4, null],
  [1, 3.0, null],
  [2, 2.8, 39.4],
  [3, 2.8, null],
  [4, 6.2, H1 - .45],
  [4, H1 + 6.2, null],
  [5, 4.4, null],
  [6, 4.4, C1 - .45],
  [6, C1 + 4.2, null],
  [7, 3.0, null],
  [8, 4.4, null],
  [9, 2.8, null],
  [10, 2.6, null, { clip: 'proto' }],
  [11, 2.6, 39.65],
  [12, 4.0, null],
  [13, 2.8, null]
].map(([s, h, o, x]) => ({ s, hold: S(s) + h, out: o === null ? next_(s) : S(s) + o, ...x }));

const WARM = {
  0:  [['fist', 0]],
  1:  [['desk2', 0]],
  2:  [['spin_g', 226], ['spin_g', 234]],
  3:  [['spin_g', 228], ['spin_b', 235], ['spin_b', 0]],
  4:  [['spin_b', 10]],
  6:  [['cad_g', 0]],
  7:  [['cad_b', 0]],
  8:  [['sign', 0]],
  9:  [['stack', 0]],
  10: [['fist', 0], ['spin_b', 0]],
  12: [['boxhall', 0]]
};
