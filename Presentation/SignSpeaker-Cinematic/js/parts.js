// Procedural models of the real SignSpeaker electronics.
// Board-level parts are built in millimetres (y = up, bottom at y = 0) and scaled by the caller.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng } from './util.js';

const box = (w, h, d, r = 0) => r > 0 ? new RoundedBoxGeometry(w, h, d, 3, r) : new THREE.BoxGeometry(w, h, d);
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); return o; };

// ---------- textures ----------
function noise(g, w, h, a, seed = 3) {
  const r = rng(seed), img = g.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * a; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  g.putImageData(img, 0, 0);
}

const T = {};
T.perf = (w, d) => canvasTex(Math.round(w * 10), Math.round(d * 10), (g, W, H) => {
  // stripboard: tan phenolic, copper strips running across, 2.54 mm hole grid
  g.fillStyle = '#b98a55'; g.fillRect(0, 0, W, H); noise(g, W, H, 16, 5);
  const p = 25.4, oy = (H % p) / 2 + p / 2, ox = (W % p) / 2 + p / 2;
  for (let y = oy; y < H; y += p) {
    const gr = g.createLinearGradient(0, y - 10, 0, y + 10); gr.addColorStop(0, '#c9773a'); gr.addColorStop(.5, '#e59a5a'); gr.addColorStop(1, '#b8652c');
    g.fillStyle = gr; g.fillRect(10, y - 10, W - 20, 20);
    for (let x = ox; x < W; x += p) { g.fillStyle = '#20140b'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  }
  g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, 0, W, 6);
});
T.can = () => canvasTex(352, 316, (g, W, H) => {
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#d9dce2'); gr.addColorStop(1, '#a9adb5');
  g.fillStyle = gr; g.fillRect(0, 0, W, H); noise(g, W, H, 14, 9);
  g.strokeStyle = 'rgba(60,64,72,.55)'; g.lineWidth = 3; g.strokeRect(14, 14, W - 28, H - 28);
  g.fillStyle = 'rgba(52,56,64,.82)'; g.font = '700 34px Archivo, Arial, sans-serif'; g.textAlign = 'center';
  g.fillText('ESP32-WROOM-32', W / 2, H / 2 - 6);
  g.font = '500 20px Archivo, Arial, sans-serif'; g.fillText('Wi-Fi  ·  Bluetooth', W / 2, H / 2 + 34);
});
T.antenna = () => canvasTex(120, 360, (g, W, H) => {
  g.fillStyle = '#172033'; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#c99a45'; g.lineWidth = 9; g.beginPath();
  let y = 30; g.moveTo(20, y);
  for (let i = 0; i < 6; i++) { g.lineTo(100, y); y += 26; g.lineTo(100, y); g.lineTo(20, y); y += 26; g.lineTo(20, y); }
  g.stroke();
});
T.devkit = () => canvasTex(510, 280, (g, W, H) => {
  g.fillStyle = '#16181d'; g.fillRect(0, 0, W, H); noise(g, W, H, 8, 2);
  g.fillStyle = '#c99a45';
  for (let i = 0; i < 15; i++) for (const y of [14, H - 14]) { g.beginPath(); g.arc(78 + i * 25.4, y, 8, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(235,238,245,.55)'; g.lineWidth = 2; g.strokeRect(6, 30, 132, 220);
  g.fillStyle = 'rgba(235,238,245,.7)'; g.font = '600 20px Archivo, Arial, sans-serif';
  g.save(); g.translate(158, H / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText('ESP32 DEVKIT', 0, 0); g.restore();
});
T.gy521 = () => canvasTex(210, 160, (g, W, H) => {
  g.fillStyle = '#1d4fae'; g.fillRect(0, 0, W, H); noise(g, W, H, 10, 4);
  g.fillStyle = '#f2f5fb'; g.font = '700 20px Archivo, Arial, sans-serif'; g.fillText('GY-521', 112, 44);
  g.font = '600 11px Archivo, Arial, sans-serif';
  ['VCC', 'GND', 'SCL', 'SDA', 'XDA', 'XCL', 'AD0', 'INT'].forEach((s, i) => { g.save(); g.translate(16 + i * 25.4, 128); g.rotate(-Math.PI / 2); g.fillText(s, 0, 4); g.restore(); });
  g.fillStyle = '#c99a45';
  for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(16 + i * 25.4, 146, 7, 0, 7); g.fill(); g.fillStyle = '#10141c'; g.beginPath(); g.arc(16 + i * 25.4, 146, 3, 0, 7); g.fill(); g.fillStyle = '#c99a45'; }
  for (const [x, y] of [[188, 22], [188, 138]]) { g.fillStyle = '#c99a45'; g.beginPath(); g.arc(x, y, 14, 0, 7); g.fill(); g.fillStyle = '#05070c'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); }
});
T.lipo = () => canvasTex(460, 300, (g, W, H) => {
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#c4c7cd'); gr.addColorStop(.5, '#e6e8ec'); gr.addColorStop(1, '#b9bcc3');
  g.fillStyle = gr; g.fillRect(0, 0, W, H); noise(g, W, H, 10, 7);
  g.fillStyle = 'rgba(40,44,52,.85)'; g.textAlign = 'center';
  g.font = '800 64px Archivo, Arial, sans-serif'; g.fillText('Li-Po', W / 2, 132);
  g.font = '600 40px Archivo, Arial, sans-serif'; g.fillText('3.7V  1300mAh', W / 2, 196);
  g.strokeStyle = 'rgba(40,44,52,.45)'; g.lineWidth = 2; g.strokeRect(40, 66, W - 80, 168);
});
T.boost = () => canvasTex(220, 170, (g, W, H) => {
  g.fillStyle = '#1d4fae'; g.fillRect(0, 0, W, H); noise(g, W, H, 10, 8);
  g.fillStyle = '#f2f5fb'; g.font = '700 18px Archivo, Arial, sans-serif'; g.fillText('5V BOOST', 112, 30);
  g.font = '600 12px Archivo, Arial, sans-serif'; g.fillText('IN+   IN-', 10, 160); g.fillText('OUT+  OUT-', 132, 160);
  g.fillStyle = '#c99a45'; for (const x of [18, 54, 150, 190]) g.fillRect(x - 9, 128, 18, 14);
});
T.knit = () => {
  // fabric normal map generated from a knitted height field
  const S = 256, h = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const u = x / S * 16, v = y / S * 24, row = Math.floor(v), fv = v - row, side = (u % 1) < 0.5 ? 1 : -1;
    const fu = ((u % 0.5) * 2) - 0.5, ridge = Math.exp(-Math.pow((fu - side * (fv - 0.5) * 0.45) * 3.2, 2));
    h[y * S + x] = ridge * (0.75 + 0.25 * Math.sin(fv * Math.PI));
  }
  return canvasTex(S, S, (g) => {
    const img = g.createImageData(S, S);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const i = y * S + x, l = h[y * S + (x + S - 1) % S], r = h[y * S + (x + 1) % S], u = h[((y + S - 1) % S) * S + x], d = h[((y + 1) % S) * S + x];
      let nx = (l - r) * 2.2, ny = (u - d) * 2.2, nz = 1; const n = Math.hypot(nx, ny, nz); nx /= n; ny /= n; nz /= n;
      img.data[i * 4] = (nx * .5 + .5) * 255; img.data[i * 4 + 1] = (ny * .5 + .5) * 255; img.data[i * 4 + 2] = (nz * .5 + .5) * 255; img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, { srgb: false, repeat: [7, 7] });
};
T.flex = (emissive) => canvasTex(64, 1024, (g, W, H) => {
  g.fillStyle = emissive ? '#000' : '#15110e'; g.fillRect(0, 0, W, H);
  if (!emissive) noise(g, W, H, 10, 6);
  g.fillStyle = emissive ? '#fff' : '#8f8c86';
  g.fillRect(0, 0, W, 70);                                  // crimp tab at the base
  for (let y = 96; y < H - 30; y += 26) g.fillRect(8, y, W - 16, 15);   // printed resistive segments
  g.fillStyle = emissive ? '#888' : '#8d8a84'; g.fillRect(5, 90, 3, H - 120); g.fillRect(W - 8, 90, 3, H - 120);
});
T.keys = () => canvasTex(1200, 820, (g, W, H) => {
  g.fillStyle = '#1b1e24'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#0c0e12';
  const rows = [14, 14, 13, 12, 11], kw = 74;
  rows.forEach((n, r) => { const ww = (W - 80) / n; for (let i = 0; i < n; i++) g.fillRect(40 + i * ww + 4, 40 + r * 80, ww - 8, 68); });
  g.fillRect(320, 450, 560, 68);
  g.fillStyle = '#23272f'; g.fillRect(380, 560, 440, 230);
  void kw;
});

// 5×7 glyphs in the style of the HD44780 character set (only the characters this page shows).
const FONT5x7 = Object.fromEntries(Object.entries({
  ' ': '00000 00000 00000 00000 00000 00000 00000',
  H: '10001 10001 10001 11111 10001 10001 10001',
  E: '11111 10000 10000 11110 10000 10000 11111',
  L: '10000 10000 10000 10000 10000 10000 11111',
  O: '01110 10001 10001 10001 10001 10001 01110',
  D: '11100 10010 10001 10001 10001 10010 11100',
  e: '00000 00000 01110 10001 11111 10000 01110',
  t: '01000 01000 11100 01000 01000 01001 00110',
  c: '00000 00000 01110 10000 10000 10001 01110',
  d: '00001 00001 01101 10011 10001 10001 01111',
  ':': '00000 01100 01100 00000 01100 01100 00000',
}).map(([k, v]) => [k, v.split(' ')]));

// 16×2 character LCD: text drawn as a real 5×8 dot matrix.
export function lcdTexture() {
  const tex = canvasTex(1290, 290, () => {});
  tex.userData.draw = (l1 = '', l2 = '') => {
    const c = tex.userData.canvas, g = c.getContext('2d'), W = c.width, H = c.height;
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#2f63ff'); bg.addColorStop(1, '#1f4fe6');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    const lines = [l1, l2];
    const cw = 74, ch = 118, dot = 13.2, ox = 52, oy = 22;
    for (let r = 0; r < 2; r++) for (let i = 0; i < 16; i++) for (let dy = 0; dy < 8; dy++) for (let dx = 0; dx < 5; dx++) {
      const gl = FONT5x7[lines[r][i] || ' '], on = gl && dy < 7 && gl[dy][dx] === '1';
      g.fillStyle = on ? '#eef3ff' : 'rgba(20,40,170,.35)';
      g.fillRect(ox + i * cw + dx * dot, oy + r * (ch + 12) + dy * dot * 1.06, dot - 2.2, dot * 1.06 - 2.2);
    }
    tex.needsUpdate = true;
  };
  return tex;
}

// ---------- materials ----------
export const M = {
  pcbBlack: new THREE.MeshPhysicalMaterial({ color: 0x16181d, roughness: .5, clearcoat: .5, clearcoatRoughness: .35 }),
  pcbBlue: new THREE.MeshPhysicalMaterial({ color: 0x1d4fae, roughness: .45, clearcoat: .45, clearcoatRoughness: .3 }),
  pcbGreen: new THREE.MeshPhysicalMaterial({ color: 0x1f6d3c, roughness: .45, clearcoat: .4 }),
  pcbModule: new THREE.MeshStandardMaterial({ color: 0x172033, roughness: .5 }),
  can: new THREE.MeshStandardMaterial({ color: 0xc8cbd1, metalness: 1, roughness: .32 }),
  metal: new THREE.MeshStandardMaterial({ color: 0xd2d4d8, metalness: 1, roughness: .28 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xd8b25a, metalness: 1, roughness: .3 }),
  black: new THREE.MeshStandardMaterial({ color: 0x0d0e11, roughness: .55 }),
  chip: new THREE.MeshStandardMaterial({ color: 0x101114, roughness: .35 }),
  cap: new THREE.MeshStandardMaterial({ color: 0xb08a5c, roughness: .5 }),
  kapton: new THREE.MeshPhysicalMaterial({ color: 0xd99a2b, roughness: .35, transmission: 0, clearcoat: .6 }),
  foil: new THREE.MeshStandardMaterial({ color: 0xc9ccd2, metalness: .9, roughness: .38 }),
  trimpot: new THREE.MeshStandardMaterial({ color: 0x2457d6, roughness: .4 }),
  alu: new THREE.MeshStandardMaterial({ color: 0x3a3f49, metalness: .85, roughness: .38 }),
  ledRed: new THREE.MeshStandardMaterial({ color: 0x330006, emissive: 0xff2a3c, emissiveIntensity: 6 }),
  ledBlue: new THREE.MeshStandardMaterial({ color: 0x000820, emissive: 0x3d7bff, emissiveIntensity: 5 }),
};

function faces(side, top) { return [side, side, top, side, side, side]; }

// ---------- parts ----------
export function esp32() {
  const g = new THREE.Group(); g.name = 'esp32';
  const top = new THREE.MeshPhysicalMaterial({ map: T.devkit(), roughness: .5, clearcoat: .5, clearcoatRoughness: .35 });
  const pcb = mesh(box(51, 1.6, 28), faces(M.pcbBlack, top)); pcb.position.y = .8; g.add(pcb);
  const mod = mesh(box(25.5, .8, 18), M.pcbModule); mod.position.set(12.4, 2.0, 0); g.add(mod);
  const ant = mesh(new THREE.PlaneGeometry(6, 18), new THREE.MeshStandardMaterial({ map: T.antenna(), roughness: .5 }));
  ant.rotation.x = -Math.PI / 2; ant.position.set(22.1, 2.42, 0); g.add(ant);
  const canTop = new THREE.MeshStandardMaterial({ map: T.can(), metalness: 1, roughness: .34 });
  const can = mesh(box(17.6, 2.6, 15.8), faces(M.can, canTop)); can.position.set(9.4, 3.7, 0); g.add(can);
  const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(.64, 9, .64), M.gold, 30);
  const mx = new THREE.Matrix4(); let k = 0;
  for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { mx.makeTranslation(-17.8 + i * 2.54, -2.6, s * 12.7); pins.setMatrixAt(k++, mx); }
  g.add(pins);
  for (const s of [-1, 1]) { const hd = mesh(box(38.6, 2.5, 2.5), M.black); hd.position.set(0, -1.25, s * 12.7); g.add(hd); }
  const usb = mesh(box(5.6, 2.6, 7.6, .4), M.metal); usb.position.set(-23.4, 2.9, 0); g.add(usb);
  for (const s of [-1, 1]) {
    const b = mesh(box(3.6, 1.3, 6), M.metal); b.position.set(-19, 2.25, s * 8.6); g.add(b);
    const c = mesh(box(1.8, 1, 3.2), M.black); c.position.set(-19, 3.2, s * 8.6); g.add(c);
  }
  const cp = mesh(box(5, 1, 5), M.chip); cp.position.set(-8, 2.1, 0); g.add(cp);
  const reg = mesh(box(6.5, 1.6, 3.6), M.chip); reg.position.set(-13.5, 2.4, -7.4); g.add(reg);
  for (const [x, z] of [[-3, 6], [-3, -6], [-1, 8.5], [3, -8]]) { const c = mesh(box(1.6, .9, .8), M.cap); c.position.set(x, 2.05, z); g.add(c); }
  const l1 = mesh(box(1.6, .7, .8), M.ledRed); l1.position.set(-15.5, 1.95, 4.4); g.add(l1);
  const l2 = mesh(box(1.6, .7, .8), M.ledBlue); l2.position.set(-15.5, 1.95, -4.4); g.add(l2);
  g.userData.size = [51, 28];
  return g;
}

export function mpu6050() {
  const g = new THREE.Group(); g.name = 'mpu6050';
  const top = new THREE.MeshPhysicalMaterial({ map: T.gy521(), roughness: .45, clearcoat: .45 });
  const pcb = mesh(box(21, 1.6, 16), faces(M.pcbBlue, top)); pcb.position.y = .8; g.add(pcb);
  const chip = mesh(box(4, .9, 4), M.chip); chip.position.set(1.5, 2.05, -1); g.add(chip);
  for (const [x, z] of [[-4, -3], [-4, 1], [6, 1], [6, -4], [-1, 4]]) { const c = mesh(box(1.6, .9, .8), M.cap); c.position.set(x, 2.05, z); g.add(c); }
  const reg = mesh(box(3, 1.1, 1.6), M.chip); reg.position.set(-6.5, 2.15, -4.5); g.add(reg);
  const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(.64, 8, .64), M.gold, 8);
  const mx = new THREE.Matrix4();
  for (let i = 0; i < 8; i++) { mx.makeTranslation(-8.9 + i * 2.54, -2.5, 6.6); pins.setMatrixAt(i, mx); }
  g.add(pins);
  const hd = mesh(box(20.4, 2.5, 2.5), M.black); hd.position.set(0, -1.25, 6.6); g.add(hd);
  g.userData.size = [21, 16];
  return g;
}

export function lipo() {
  const g = new THREE.Group(); g.name = 'lipo';
  const body = mesh(box(34, 7, 50, 2.6), M.foil); body.position.y = 3.5; g.add(body);
  const lab = mesh(new THREE.PlaneGeometry(42, 28), new THREE.MeshStandardMaterial({ map: T.lipo(), metalness: .5, roughness: .45 }));
  lab.rotation.set(-Math.PI / 2, 0, Math.PI / 2); lab.position.set(0, 7.03, -2); g.add(lab);
  const kap = mesh(box(34.4, 7.4, 5.5, 1.2), M.kapton); kap.position.set(0, 3.5, 22.6); g.add(kap);
  g.userData.size = [34, 50];
  return g;
}

export function boost() {
  // narrow DC-DC module with a green power LED, as on the real board
  const g = new THREE.Group(); g.name = 'boost';
  const pcb = mesh(box(9.5, 1.2, 25, .3), M.pcbBlue); pcb.position.y = .6; g.add(pcb);
  const ind = mesh(box(4.2, 2.2, 4.2, .6), new THREE.MeshStandardMaterial({ color: 0x2b2c30, roughness: .6 })); ind.position.set(0, 2.3, -3); g.add(ind);
  const ic = mesh(box(2.6, .9, 1.6), M.chip); ic.position.set(0, 1.65, 3.5); g.add(ic);
  for (const z of [-8.5, 7.4]) { const c = mesh(box(3.2, 1.4, 1.6), M.cap); c.position.set(0, 1.9, z); g.add(c); }
  const led = mesh(box(1.6, .7, .8), new THREE.MeshStandardMaterial({ color: 0x002a0a, emissive: 0x39ff6a, emissiveIntensity: 5 })); led.position.set(2.4, 1.55, 10.4); g.add(led);
  const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(.64, 7, .64), M.gold, 4);
  const mx = new THREE.Matrix4();
  for (let i = 0; i < 4; i++) { mx.makeTranslation(-3.81 + i * 2.54, -2.2, 11.3); pins.setMatrixAt(i, mx); }
  g.add(pins);
  g.userData.size = [9.5, 25];
  return g;
}

export function header(n = 5, color = 0xf1f1ee) {
  const g = new THREE.Group(); g.name = 'header';
  const body = mesh(box(n * 2.54, 8.5, 2.6, .25), new THREE.MeshStandardMaterial({ color, roughness: .55 })); body.position.y = 4.25; g.add(body);
  for (let i = 0; i < n; i++) { const h = mesh(new THREE.BoxGeometry(1, .2, 1), M.black); h.position.set(-(n - 1) * 1.27 + i * 2.54, 8.52, 0); g.add(h); }
  return g;
}

export function perfboard(w = 58, d = 80) {
  const g = new THREE.Group(); g.name = 'perfboard';
  const top = new THREE.MeshStandardMaterial({ map: T.perf(w, d), roughness: .78 });
  const side = new THREE.MeshStandardMaterial({ color: 0x7a4a24, roughness: .8 });
  const b = mesh(box(w, 1.6, d), faces(side, top)); b.position.y = .8; g.add(b);
  g.userData.size = [w, d];
  return g;
}

export function lcd1602(tex) {
  const g = new THREE.Group(); g.name = 'lcd1602';
  const pcb = mesh(box(80, 1.6, 36, .5), M.pcbGreen); pcb.position.y = .8; g.add(pcb);
  const bez = mesh(box(71.2, 7, 24.2, .8), M.black); bez.position.set(0, 1.6 + 3.5, 2.2); g.add(bez);
  const scr = mesh(new THREE.PlaneGeometry(64.5, 14.5), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1.15, roughness: .25 }));
  scr.rotation.x = -Math.PI / 2; scr.position.set(0, 8.62, 2.2); g.add(scr);
  const pins = new THREE.InstancedMesh(new THREE.BoxGeometry(.64, 6, .64), M.gold, 16);
  const mx = new THREE.Matrix4();
  for (let i = 0; i < 16; i++) { mx.makeTranslation(-27 + i * 2.54, -1.5, -15.2); pins.setMatrixAt(i, mx); }
  g.add(pins);
  const back = mesh(box(42, 1.6, 19), M.pcbBlack); back.position.set(-8, -3.4, -6); g.add(back);
  const pot = mesh(box(6.5, 4.5, 6.5, .8), M.trimpot); pot.position.set(4, -6.4, -6); g.add(pot);
  for (const [x, z] of [[-37.5, -15.5], [37.5, -15.5], [-37.5, 15.5], [37.5, 15.5]]) {
    const h = mesh(new THREE.CylinderGeometry(1.7, 1.7, 1.7, 16), M.gold); h.position.set(x, .8, z); g.add(h);
  }
  g.userData.size = [80, 36];
  return g;
}

export function dfplayer() {
  const g = new THREE.Group(); g.name = 'dfplayer';
  const pcb = mesh(box(21, 1.6, 21), M.pcbBlack); pcb.position.y = .8; g.add(pcb);
  const sd = mesh(box(14.5, 1.8, 15), M.metal); sd.position.set(0, 2.5, -2); g.add(sd);
  const chip = mesh(box(5, 1, 5), M.chip); chip.position.set(5, 2.1, 7); g.add(chip);
  return g;
}

export function speaker() {
  const g = new THREE.Group(); g.name = 'speaker';
  const pts = [[0, 2], [6, 2.4], [14, 4.6], [19, 6.8], [20, 7.2], [20, 8]].map(p => new THREE.Vector2(p[0], p[1]));
  const cone = mesh(new THREE.LatheGeometry(pts, 40), new THREE.MeshStandardMaterial({ color: 0x1a1b1f, roughness: .7, side: THREE.DoubleSide })); g.add(cone);
  const mag = mesh(new THREE.CylinderGeometry(9, 9, 6, 32), M.metal); mag.position.y = -1; g.add(mag);
  const dome = mesh(new THREE.SphereGeometry(5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.black); dome.position.y = 2.2; dome.scale.y = .5; g.add(dome);
  return g;
}

// Laptop in metres; screen shows a texture (dashboard screenshot or video).
export function laptop(screenTex) {
  const g = new THREE.Group(); g.name = 'laptop';
  const base = mesh(box(.30, .011, .205, .004), M.alu); base.position.y = .0055; g.add(base);
  const deck = mesh(new THREE.PlaneGeometry(.29, .195), new THREE.MeshStandardMaterial({ map: T.keys(), roughness: .6, metalness: .2 }));
  deck.rotation.x = -Math.PI / 2; deck.position.set(0, .0111, .003); g.add(deck);
  const hinge = new THREE.Group(); hinge.position.set(0, .011, -.1025); g.add(hinge);
  const lid = mesh(box(.30, .006, .205, .003), M.alu); lid.position.set(0, .003, .1025); hinge.add(lid);
  const bezel = mesh(new THREE.PlaneGeometry(.296, .2), new THREE.MeshStandardMaterial({ color: 0x07080b, roughness: .3 }));
  bezel.rotation.x = Math.PI / 2; bezel.position.set(0, -.0002, .1025); hinge.add(bezel);
  const scrMat = new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false, color: 0xdddddd });
  const scr = mesh(new THREE.PlaneGeometry(.282, .1805), scrMat);
  scr.rotation.x = Math.PI / 2; scr.position.set(0, -.0004, .1035); hinge.add(scr);
  hinge.rotation.x = -1.86;
  g.userData.screen = scrMat;
  return g;
}

// Outline every mesh of a group with a shared line material (blueprint / planned look).
export function addEdges(root, lineMat, angle = 28) {
  const out = [];
  root.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.noEdges) return;
    const e = new THREE.LineSegments(new THREE.EdgesGeometry(o.geometry, angle), lineMat);
    e.userData.isEdge = true; o.add(e); out.push(e);
  });
  return out;
}

export function ghost(root, color) {
  const fill = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .07, depthWrite: false });
  const line = new THREE.LineBasicMaterial({ color, transparent: true, opacity: .85 });
  root.traverse(o => { if (o.isMesh) o.material = fill; });
  addEdges(root, line, 20);
  root.userData.ghostMats = [fill, line];
  return root;
}

export const textures = T;
