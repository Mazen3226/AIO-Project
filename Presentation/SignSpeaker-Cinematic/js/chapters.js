// Scene direction for the 15 chapters, in story order.
// Positions are in metres (the glove is about 0.21 m tall); rotations in radians.
import * as THREE from 'three';
import { shapes, composite, PAL } from './fx.js';

const BG = {
  base: { top: '#080d1f', bot: '#020309', g1: ['#c8102e', .2], p1: [.74, .6, .3], g2: ['#0b4f9c', .26], p2: [.2, .3, .36] },
  red: { top: '#12060c', bot: '#030205', g1: ['#c8102e', .3], p1: [.62, .52, .32], g2: ['#4a0a16', .35], p2: [.2, .25, .36] },
  blue: { top: '#081433', bot: '#020309', g1: ['#0b4f9c', .36], p1: [.68, .56, .36], g2: ['#c8102e', .12], p2: [.15, .22, .28] },
  navy: { top: '#0a1534', bot: '#020309', g1: ['#3d7bff', .14], p1: [.66, .42, .32], g2: ['#c8102e', .16], p2: [.86, .86, .28] },
  print: { top: '#08112a', bot: '#03060f', g1: ['#3d7bff', .22], p1: [.3, .55, .32], g2: ['#0b4f9c', .22], p2: [.8, .3, .36] },
};
// Euler angles for a pose given by where the glove's own axes should point (fingers = +Y, back of hand = +Z).
function basisRot(x, y, z, tilt = [0, 0, 0]) {
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...x), new THREE.Vector3(...y), new THREE.Vector3(...z)));
  const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(...tilt)).multiply(q));
  return [e.x, e.y, e.z];
}
const EXPLODED = basisRot([0, 0, -1], [-1, 0, 0], [0, 1, 0], [.05, 0, 0]);   // fingers to the left, back of hand up
const RELAX = { thumb: .12, index: .06, middle: .1, ring: .15, pinky: .2 };

export const CHAPTERS = [
  {
    id: 'intro', name: 'Introduction',
    cam: { pos: [0, .012, .6], target: [.005, .002, 0], fov: 30 },
    glove: { pos: [.085, -.004, 0], rot: [.06, -.38, .05], spin: .22, curl: RELAX },
    backdrop: { text: 'SIGNSPEAKER', pos: [0, .045, -.46], width: 1.02, cols: ['#ff5468', '#5a0c1a'] },
    particles: X => composite([[shapes.dust({ alpha: .5 }), 1]], .5),
    bg: BG.base, light: { key: 2.1, red: 4.2, blue: 3.4 },
  },
  {
    id: 'problem', name: 'Problem statement',
    cam: { pos: [.02, .02, .64], target: [.0, 0, 0], fov: 30 },
    glove: { pos: [.04, -.004, 0], rot: [.05, .42, .03], alpha: 0, curl: { thumb: .3, index: .25, middle: .32, ring: .38, pinky: .4 } },
    backdrop: { text: 'UNHEARD', pos: [.2, .05, -.52], width: .78, cols: ['#c8102e', '#2a0610'], opacity: .75 },
    particles: X => composite([[X.gloveShape({ alpha: .9 }), .64], [shapes.wave({ center: [.205, -.005, .02], width: .16, height: .045, strands: 4, broken: 1, cols: [PAL.redL, PAL.red2] }), .26], [shapes.dust({ alpha: .35 }), .1]], .4),
    bg: BG.red, light: { key: 1.2, red: 5, blue: 1.2 },
  },
  {
    id: 'overview', name: 'Project overview',
    cam: { pos: [-.03, .035, .66], target: [0, .004, 0], fov: 30 },
    glove: { pos: [.03, 0, 0], rot: [.1, -.52, .02], curl: RELAX, glow: .7 },
    particles: X => composite([[shapes.wave({ center: [.2, 0, .02], width: .17, height: .05, strands: 5, cols: [PAL.redL, PAL.blueL] }), .5], [shapes.dust({ alpha: .45 }), .5]], .5),
    tags: [
      { a: 'flexMid', t: 'Sense', s: 'Flex sensors + motion sensor', dx: 110, dy: -120, side: 'r' },
      { a: 'esp', t: 'Recognize', s: 'Trained k-NN model', dx: 150, dy: 150, side: 'r' },
      { a: [.2, .06, .02], t: 'Speak', s: 'Text on screen + voice', dx: 30, dy: -90, side: 'r' },
    ],
    bg: BG.base, light: { key: 2, red: 4, blue: 3.4 },
  },
  {
    id: 'objectives', name: 'Project objectives',
    cam: { pos: [.06, -.03, .5], target: [.02, .012, 0], fov: 32 },
    glove: { pos: [.115, -.004, 0], rot: [-.16, .95, .12], spin: .12, curl: { thumb: .2, index: .15, middle: .2, ring: .25, pinky: .3 }, glow: .25 },
    particles: X => composite([[shapes.ring({ center: [.115, 0, 0], radius: .19, tilt: .5, thick: .016, alpha: .75 }), .5], [shapes.dust({ alpha: .35 }), .5]], .4),
    bg: BG.navy, light: { key: 2.2, red: 4.5, blue: 3 },
  },
  {
    id: 'components', name: 'Hardware components',
    cam: { pos: [-.185, .235, .44], target: [.035, .034, 0], fov: 30 },
    glove: { pos: [.03, -.075, 0], rot: EXPLODED, explode: 1, planned: 1, wires: 0, curl: RELAX },
    particles: X => composite([[shapes.dust({ alpha: .35 }), 1]], .3),
    tags: [
      { a: 'esp', t: 'ESP32 DevKit', s: 'Wi-Fi + ESP-NOW microcontroller', dx: 170, dy: -30, side: 'r' },
      { a: 'boost', t: '5 V boost', s: 'Steps the cell up to 5 V', dx: 120, dy: 50, side: 'r' },
      { a: 'lipo', t: 'Li-Po 3.7 V · 1300 mAh', s: 'Rechargeable cell', dx: -150, dy: 90, side: 'l' },
      { a: 'mpu', t: 'MPU6050', s: '3-axis gyro + accelerometer', dx: -120, dy: -70, side: 'l' },
      { a: 'board', t: 'Stripboard', s: 'Hand-wired base for the modules', dx: 250, dy: -30, side: 'r' },
      { a: 'flexMid', t: '5 flex sensors', s: 'One per finger', dx: -300, dy: -40, side: 'l' },
      { a: 'planned', t: 'DFPlayer Mini + speaker', s: 'Planned · on-glove voice', dx: 170, dy: -20, side: 'r', planned: true },
    ],
    bg: BG.blue, light: { key: 2.4, red: 3.6, blue: 4 },
  },
  {
    id: 'circuit', name: 'Hardware design & circuit',
    cam: X => { const b = X.boardAt([.05, 0, 0], [0, 0, 0]); return { pos: [b.x - .012, b.y + .05, b.z + .46], target: [b.x - .032, b.y + .04, b.z], fov: 30 }; },
    glove: { pos: [.05, 0, 0], rot: [0, 0, 0], wires: 1, glow: .55, led: 1, curl: { thumb: .05, index: 0, middle: 0, ring: 0, pinky: 0 } },
    particles: X => composite([[X.wireStream(), .5], [shapes.dust({ alpha: .3 }), .5]], .15),
    tags: [
      { a: 'flexPins', t: 'Flex → GPIO 32–36', s: 'ADC1 pins, so Wi-Fi stays usable', dx: 340, dy: -310, side: 'r' },
      { a: 'i2cPins', t: 'MPU6050 → SDA 21 · SCL 22', s: 'I²C at 3.3 V', dx: 260, dy: -170, side: 'r' },
      { a: 'power', t: 'Li-Po → 5 V boost → ESP32', s: 'Runs from the battery', dx: 230, dy: 20, side: 'r' },
    ],
    bg: BG.navy, light: { key: 2.3, red: 3.4, blue: 3.6 },
  },
  {
    id: 'fabrication', name: 'Glove fabrication',
    cam: { pos: [0, .01, .6], target: [.02, 0, 0], fov: 30 },
    glove: { pos: [-.026, -.005, 0], rot: [.04, -.45, .03], scale: .82, alpha: 0, blueprint: 1, spin: .18, curl: RELAX },
    particles: X => composite([[shapes.dust({ alpha: .4 }), 1]], .3),
    bg: BG.print, light: { key: 2, red: 2, blue: 3.4 },
  },
  {
    id: 'architecture', name: 'System architecture',
    cam: { pos: [0, .15, .96], target: [0, -.01, 0], fov: 30 },
    glove: { pos: [-.28, -.035, 0], rot: [.12, .55, .02], scale: .85, wires: 1, curl: RELAX, glow: .4, led: 1 },
    props: { receiver: { pos: [-.01, -.075, .03], rot: [0, -.1, 0], scale: 1.6 }, laptop: { pos: [.27, -.1, -.03], rot: [0, -.42, 0], scale: .92 } },
    particles: X => composite([[X.archStream(), .62], [shapes.dust({ alpha: .3 }), .38]], .2),
    tags: [
      { a: 'arcNow', t: 'ESP-NOW', s: 'Glove → receiver', dx: -20, dy: 80, side: 'r' },
      { a: 'arcUsb', t: 'USB serial · 115200', s: 'Receiver → laptop', dx: 10, dy: 100, side: 'r' },
      { a: 'arcMqtt', t: 'Wi-Fi MQTT · port 1883', s: 'Glove → laptop, direct', dx: 40, dy: -60, side: 'r' },
      { a: 'lcd', t: 'Receiver', s: 'ESP32 + 16×2 I²C LCD', dx: -80, dy: 150, side: 'l' },
    ],
    bg: BG.blue, light: { key: 2.2, red: 3.6, blue: 4 },
  },
  {
    id: 'software', name: 'Software & technologies',
    cam: { pos: [-.06, .17, .95], target: [.07, 0, 0], fov: 30 },
    glove: { pos: [-.5, -.05, -.3], rot: [0, .6, 0], alpha: 0, curl: RELAX },
    props: { plates: { pos: [.0, -.005, 0], rot: [.42, -.55, 0], scale: .8 } },
    particles: X => composite([[shapes.column({ center: [0, 0, 0], size: [.24, .3, .16] }), .5], [shapes.dust({ alpha: .3 }), .5]], .2),
    tags: [
      { a: 'plate0', t: 'Firmware', s: 'Arduino C++ · ESP-NOW · PubSubClient · MPU6050 library', dx: 170, dy: 0, side: 'r', plain: true },
      { a: 'plate1', t: 'Messaging', s: 'USB serial 115200 · MQTT broker on 1883 with password auth', dx: 170, dy: 0, side: 'r', plain: true },
      { a: 'plate2', t: 'Node-RED + k-NN', s: '34-node flow · JavaScript · k = 3', dx: 170, dy: 0, side: 'r', plain: true },
      { a: 'plate3', t: 'Dashboard + speech', s: 'WebSocket · English / Arabic · Web Speech / Windows voices', dx: 170, dy: 0, side: 'r', plain: true },
    ],
    bg: BG.navy, light: { key: 2, red: 3, blue: 3.6 },
  },
  {
    id: 'recognition', name: 'Gesture recognition & training',
    cam: { pos: [.02, .05, .68], target: [.085, .004, 0], fov: 30 },
    glove: { pos: [-.5, -.05, -.3], rot: [0, .6, 0], alpha: 0, curl: RELAX },
    props: { knn: { pos: [.185, -.012, 0], rot: [0, 0, 0], scale: 1 } },
    particles: X => composite([[X.clusterShape, .85], [shapes.dust({ alpha: .3 }), .15]], .12),
    tags: [
      { a: 'clHello', t: 'Hello', s: '', dx: -70, dy: -70, side: 'l', mini: true },
      { a: 'clIam', t: 'I am', s: '', dx: 70, dy: -70, side: 'r', mini: true },
      { a: 'clReem', t: 'Reem', s: '', dx: 90, dy: 60, side: 'r', mini: true },
      { a: 'query', t: 'New sign → “Hello”', s: '3 nearest neighbours vote', dx: -30, dy: 200, side: 'l', hot: true },
    ],
    bg: BG.base, light: { key: 2, red: 3.6, blue: 3.4 },
  },
  {
    id: 'process', name: 'System working process',
    cam: { pos: [.04, .01, .74], target: [.07, 0, 0], fov: 30 },
    glove: { pos: [-.015, -.01, 0], rot: [.04, -.28, .02], curl: RELAX, glow: .2 },
    particles: X => X.processShape(0),
    bg: BG.base, light: { key: 2.1, red: 4.2, blue: 3.4 },
  },
  {
    id: 'features', name: 'Features & operating modes',
    cam: { pos: [.0, .07, .7], target: [.105, .02, 0], fov: 30 },
    glove: { pos: [-.5, -.05, -.3], rot: [0, .6, 0], alpha: 0, curl: RELAX },
    props: { laptop: { pos: [.185, -.085, 0], rot: [.05, -.32, 0], scale: 1.12 } },
    particles: X => composite([[shapes.dust({ alpha: .35 }), 1]], .3),
    bg: BG.navy, light: { key: 2, red: 3.4, blue: 3.4 },
  },
  {
    id: 'results', name: 'Testing & results',
    cam: { pos: [.0, .09, .74], target: [.1, .03, 0], fov: 30 },
    glove: { pos: [-.5, -.05, -.3], rot: [0, .6, 0], alpha: 0, curl: RELAX },
    props: { bars: { pos: [.14, -.1, 0], rot: [0, -.38, 0], scale: .78 } },
    particles: X => composite([[shapes.dust({ alpha: .35 }), 1]], .3),
    tags: [
      { a: 'bar0', t: '88.9%', s: 'Sep 23 · gyro model<br>3 words · 45 samples', dx: 0, dy: -18, side: 'c', big: true },
      { a: 'bar1', t: '89.7%', s: 'Sep 24 · gyro model<br>3 words · 58 samples', dx: 0, dy: -18, side: 'c', big: true },
      { a: 'bar2', t: '92.3%', s: 'Oct 7 · flex model<br>2 words · 13 samples', dx: 0, dy: -18, side: 'c', big: true },
    ],
    bg: BG.navy, light: { key: 2.2, red: 3.8, blue: 3.4 },
  },
  {
    id: 'roadmap', name: 'Challenges & future',
    cam: { pos: [0, .04, .74], target: [.0, .02, 0], fov: 30 },
    glove: { pos: [-.01, -.012, -.06], rot: [.1, -.3, .03], scale: 1, planned: 1, spin: .2, curl: RELAX },
    tags: [{ a: 'planned', t: 'DFPlayer Mini + speaker', s: 'Planned · on-glove voice', dx: -120, dy: 150, side: 'l', planned: true }],
    particles: X => composite([[shapes.dust({ alpha: .4 }), 1]], .35),
    bg: BG.red, light: { key: 1.8, red: 4.6, blue: 2.6 },
  },
  {
    id: 'closing', name: 'Conclusion & Q&A',
    cam: { pos: [0, .015, .66], target: [0, .005, 0], fov: 30 },
    glove: { pos: [0, .05, 0], rot: [.05, -.22, .03], scale: .82, spin: .3, curl: RELAX, glow: .3 },
    backdrop: { text: 'THANK YOU', pos: [0, .075, -.48], width: .98, cols: ['#ff5468', '#0b4f9c'] },
    particles: X => composite([[shapes.ring({ center: [0, .05, 0], radius: .175, tilt: .3, thick: .012, alpha: .75 }), .55], [shapes.dust({ alpha: .4 }), .45]], .4),
    bg: BG.base, light: { key: 2.1, red: 4.4, blue: 3.8 },
  },
];

export const DEFAULT_GLOVE = { pos: [0, 0, 0], rot: [0, 0, 0], scale: 1, alpha: 1, explode: 0, planned: 0, wires: 1, blueprint: 0, glow: 0, led: 0, spin: 0, curl: RELAX };
export { THREE };
