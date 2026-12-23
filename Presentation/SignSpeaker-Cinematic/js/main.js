// SignSpeaker presentation: loading, stops, controls.
// The story runs to the next stop, stays alive there, and waits for the presenter.
const $ = id => document.getElementById(id);
let t = 0, i = 0, started = false, waiting = false, held = 0, rush = 0, paused = false, black = 0, blackTo = 0, fade = null, last = 0;
const alive = {};

function clocks(d) {
  for (const k in LIVE) { const on = t >= LIVE[k][0] && t < LIVE[k][1]; if (!on) { alive[k] = false; continue; } if (!alive[k]) { alive[k] = true; C[k] = t; } else if (!(k === 'glove' && waiting && STOPS[i].title) && !(spin.n === k && spin.on > 0 && waiting)) C[k] += d; }
}
function step(d) {
  const st = STOPS[i];
  if (!waiting) { const r = rush || 1; let n = t + d * r; if (n >= st.hold) { n = st.hold; waiting = true; held = 0; rush = 0; warm(); } t = n; clocks(d * r); } else { held += d; if (held < 4) warm(); clocks(d); }
  // sensors sway in front of the title until the glove is called
  if (waiting && st.title) gd = -36 * (.5 - .5 * Math.cos(Math.PI * held / 3.2)); else gd *= Math.exp(-d * 3);
  turn(d);
}
function warm() { for (const [n, f] of WARM[i] || []) SEQ[n]?.ahead(f, 1, 12); }
function next() {
  if (!started) return start(); if (blackTo) { blackTo = 0; return; } if (paused) return pause(false); fade = null;
  if (!waiting) { rush = Math.max(4, (STOPS[i].hold - t) / .3); return; }
  if (i >= STOPS.length - 1) return; settle(); t = STOPS[i].out; i++; waiting = false; bar();
}
function prev() { if (!started) return; if (blackTo) { blackTo = 0; return; } if (i > 0) go(i - 1); }
// jump: the old picture dissolves into the new one
function go(k, play = false) {
  k = cl(k, 0, STOPS.length - 1); if (!started) return; const s = new OffscreenCanvas(W, H); s.getContext('2d').drawImage(cv, 0, 0); fade = { s, a: 0, t0: now, go: false };
  for (const v of Object.values(VID)) { v.pause(); if (v.currentTime) v.currentTime = 0; } spin.n = null; spin.on = 0; spin.v = 0; spin.drag = false; spin.auto = spin.back = null; gd = 0; rush = 0; paused = false; i = k; const st = STOPS[k];
  if (play) { t = k ? STOPS[k - 1].out : 0; waiting = false; } else { t = st.hold; waiting = true; held = 0; warm(); } for (const n in LIVE) { alive[n] = false; delete C[n]; } clocks(0); bar();
}
function pause(p) { paused = p; for (const v of Object.values(VID)) if (p) v.pause(); }

// ------------------------------------------------------------ turning the product
const curTurn = n => turnOf[n](n === 'glove' ? gloveF() : boxF()), target = () => (waiting && STOPS[i].spin) || null;
function grab() { const n = target(); if (!n) return false; if (spin.n !== n || spin.on === 0) { spin.n = n; spin.a = curTurn(n); spin.on = .001; } spin.drag = true; spin.auto = spin.back = null; spin.v = 0; return true; }
function fullTurn() { if (!grab()) return; spin.drag = false; spin.auto = { a: spin.a, k: 0 }; }
function settle() { spin.drag = false; spin.auto = null; spin.v = 0; }
function turn(d) {
  if (!spin.n) return; if (!alive[spin.n]) { spin.n = null; spin.on = 0; return; }
  if (spin.auto) { spin.auto.k += d / 8; const k = Math.min(1, spin.auto.k); spin.a = spin.auto.a + 360 * (k * k * (3 - 2 * k)); if (k >= 1) { spin.auto = null; spin.idle = 2.5; } }
  else if (spin.drag) spin.idle = 0; else { spin.a += spin.v * d; spin.v *= Math.exp(-d * 3.2); if (waiting) spin.idle += d; }
  if (spin.idle > 3 && !spin.back && waiting) { const c = curTurn(spin.n); spin.back = { a: spin.a, b: c + 360 * Math.round((spin.a - c) / 360), k: 0 }; }
  if (spin.back) { spin.back.k += d / 1.3; const k = Math.min(1, spin.back.k); spin.a = mix(spin.back.a, spin.back.b, k * k * (3 - 2 * k)); if (k >= 1) { spin.on -= d / .35; if (spin.on <= 0) { spin.n = null; spin.on = 0; spin.back = null; spin.idle = 0; } } } else spin.on = Math.min(1, spin.on + d / .25);
}

// ------------------------------------------------------------ frame
function loop(ms) {
  requestAnimationFrame(loop); now = ms / 1000; const d = Math.min(.1, now - last); last = now; if (!started) return; if (!paused && !fade?.hold) step(d);
  lack = 0; if (paused) for (const v of Object.values(VID)) v.wait = true; draw(t); if (paused) for (const v of Object.values(VID)) v.wait = false;
  if (fade) { if (!fade.go && (lack === 0 || now - fade.t0 > 1.5)) { fade.go = true; fade.t0 = now; } const k = fade.go ? sg(now, fade.t0, fade.t0 + .55) : 0; if (k >= 1) fade = null; else { g.setTransform(1, 0, 0, 1, 0, 0); al(1 - k * k * (3 - 2 * k), () => g.drawImage(fade.s, 0, 0)); } }
  black += cl(blackTo - black, -d / .4, d / .4); if (black > 0) { g.setTransform(1, 0, 0, 1, 0, 0); al(black, () => { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }); }
  for (const v of Object.values(VID)) if (!v.paused && now - v.used > .4) { v.pause(); v.currentTime = 0; } else if (v.ended && now - v.used > .4) v.currentTime = 0;
}
function bar() { [...$('bar').children].forEach((b, k) => b.className = k === STOPS[i].s ? 'on' : k < STOPS[i].s ? 'done' : ''); }

// ------------------------------------------------------------ controls
function full_() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => {}); }
function start() { if (started || !$('start').classList.contains('ready')) return; started = true; $('start').classList.add('gone'); bar(); if (new URLSearchParams(location.search).has('full')) document.documentElement.requestFullscreen?.().catch(() => {}); const q = new URLSearchParams(location.search).get('slide'); if (q) { const k = STOPS.findIndex(s => s.s === q - 1); if (k > 0) { go(k, true); fade = null; } } }
function again_() { const c = STOPS[i].clip && VID[STOPS[i].clip]; if (c) { c.currentTime = 0; c.play().catch(() => {}); } else fullTurn(); }
addEventListener('keydown', e => {
  if (e.ctrlKey || e.altKey || e.metaKey) return; const k = e.key;
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { e.preventDefault(); if (!e.repeat) next(); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); if (!e.repeat) prev(); }
  else if (k === 'Home') go(0, true); else if (k === 'End') go(STOPS.length - 1); else if (k === 'f' || k === 'F' || k === 'F5') { e.preventDefault(); full_(); }
  else if (k === 'r' || k === 'R') again_(); else if (k === 'p' || k === 'P') { if (started) pause(!paused); } else if (k === 'b' || k === 'B' || k === '.') blackTo = blackTo ? 0 : 1;
});
const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }, onProduct = ([x, y]) => target() && x > 620 && x < 1300 && y > 90 && y < 930;
let down = null;
cv.addEventListener('pointerdown', e => { if (e.button) return; const p = pt(e); down = { p, x: p[0], moved: false, on: onProduct(p), tm: performance.now() }; cv.setPointerCapture(e.pointerId); });
cv.addEventListener('pointermove', e => { const p = pt(e); if (down) { const dx = p[0] - down.x; if (!down.moved && Math.hypot(p[0] - down.p[0], p[1] - down.p[1]) > 8) { down.moved = true; if (down.on && !grab()) down.on = false; } if (down.moved && down.on && spin.drag) { const n = performance.now(), dt = Math.max(.004, (n - down.tm) / 1000); spin.a += dx * .38; spin.v = mix(spin.v, cl(dx * .38 / dt, -420, 420), .35); down.tm = n; } down.x = p[0]; } cv.style.cursor = onProduct(p) ? (down?.on ? 'grabbing' : 'grab') : 'default'; });
const up = e => { if (!down) return; const d = down; down = null; if (d.moved) { if (performance.now() - d.tm > 90) spin.v = 0; spin.drag = false; return; } if (replay && Math.hypot(d.p[0] - replay.x, d.p[1] - replay.y) < 60) return again_(); next(); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { down = null; spin.drag = false; });
addEventListener('contextmenu', e => { e.preventDefault(); prev(); });
let wl = 0; addEventListener('wheel', e => { const n = performance.now(); if (n < wl || Math.abs(e.deltaY) < 8) return; wl = n + 700; e.deltaY > 0 ? next() : prev(); }, { passive: true });
let ht; addEventListener('pointermove', () => { document.body.classList.add('hud'); $('tip').textContent = target() ? 'Drag to turn it, or press R for a full turn' : ''; clearTimeout(ht); ht = setTimeout(() => document.body.classList.remove('hud'), 2200); });
$('start').addEventListener('click', start); $('fs').addEventListener('click', full_);
NAMES.forEach((n, k) => { const b = document.createElement('button'); b.title = n; b.setAttribute('aria-label', n); b.onclick = () => { b.blur(); start(); go(STOPS.findIndex(s => s.s === k), true); }; $('bar').append(b); });
function fit() { const k = Math.min(innerWidth / W, innerHeight / H); cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px'; } addEventListener('resize', fit); fit();

// ------------------------------------------------------------ loading: everything is in memory before the first click
const SHOTS = { hall1: 26, dots: 40, gap: 50, g1: 50, b1: 50, desk2: 26, spin_g: 70, spin_b: 50, cad_g: 50, cad_b: 50, sign: 50, stack: 50, fist: 50, knn: 50, boxhall: 26, hall2: 26 }, CLIPS = { proto: 0 };
async function boot() {
  const get = async u => { const r = await fetch(u); if (!r.ok) throw Error('missing file: ' + u); return r; }; let done = 0; const jobs = [], tick = () => { done++; $('load').style.transform = `scaleX(${done / jobs.length})`; };
  for (const [n, u, w] of [['Bodoni Moda', 'BodoniModa', '400 900'], ['Instrument Sans', 'InstrumentSans', '400 700']]) jobs.push(async () => { const f = new FontFace(n, await (await get(`fonts/${u}.ttf`)).arrayBuffer(), { weight: w }); await f.load(); document.fonts.add(f); });
  for (const n of [...ICON.map(x => 'icon_' + x), 'cad_1', 'cad_2', 'cad_3', 'dash']) jobs.push(async () => { IM[n] = await createImageBitmap(await (await get(`img/${n}.webp`)).blob()); });
  for (const n in CLIPS) jobs.push(async () => { const v = document.createElement('video'); v.src = URL.createObjectURL(await (await get(`media/${n}.mp4`)).blob()); v.muted = v.loop = !!CLIPS[n]; v.playsInline = true; v.preload = 'auto'; await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(Error('cannot play ' + n)); }); v.width = v.videoWidth; v.height = v.videoHeight; v.used = 0; VID[n] = v; });
  for (const n in SHOTS) jobs.push(async () => { const m = await (await get(`seq/${n}.json`)).json(); SEQ[n] = new Seq(m, new Uint8Array(await (await get(`seq/${n}.bin`)).arrayBuffer()), SHOTS[n]); });
  jobs.push(async () => { AN = await (await get('seq/anchors.json')).json(); });
  const q = jobs.slice(); await Promise.all([0, 1, 2, 3].map(async () => { while (q.length) { await q.shift()(); tick(); } })); mkGrain(); studio();
  $('start').classList.add('ready'); $('msg').textContent = 'Press any key or click to begin'; if (new URLSearchParams(location.search).has('auto')) start();
}
requestAnimationFrame(loop); boot().catch(e => { $('msg').textContent = 'Could not load: ' + e.message + '. Please start it with "Start Presentation.cmd".'; console.error(e); });
window.deck = { STOPS, next, prev, go, get state() { return { t: +t.toFixed(2), i, waiting, spin: { ...spin }, lack, clocks: { ...C } }; } };
