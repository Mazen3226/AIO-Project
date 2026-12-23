// Serial Manager
// Opens the receiver ESP32's USB serial port (or the built-in SIMULATOR), turns
// incoming lines into messages and writes LCD/heartbeat commands back to the board.
//
// In  topic: tick | connect {path} | disconnect | write <line> | simAuto <bool> | simGesture <label> | status
//     signspeaker/glove/data|status and signspeaker/receiver/status|info (from the MQTT inputs)
//     msg.status (MQTT link state)
// Sources: a COM port, SIMULATOR, or MQTT (the glove over Wi-Fi via the Mosquitto broker).
// The receiver (LCD) gets the same H / W / L commands over MQTT whenever it is online there,
// in addition to its USB port when that is the connected source.
// Out 1: {topic:'sample', payload:{t, dev, gx, gy, gz, flex}} | {topic:'device', payload:text}
//        flex = [thumb, index, middle, ring, pinky] raw ADC 0-4095, or null (gyro-only glove)
// Out 2: {topic:'serial', payload:status}  -> dashboard
// Out 3: {topic:'signspeaker/receiver/cmd', payload:line}  -> MQTT out (receiver commands)

const { SerialPort, ReadlineParser } = SerialPortLib;
const BAUD = 115200;
const SIM = 'SIMULATOR';
const MQTT = 'MQTT';
// Sender printouts: "X: -0.10 | Y: 0.02 | Z: 0.05 | SENT" (original),
// "GYRO X: -0.10  Y: 0.02  Z: 0.05" or "GYRO X: ...  Z: 0.05  FLEX: 2888 3760 2874 2877 3088"
const SENDER_LINE = /X:\s*(-?\d+(?:\.\d+)?)\s*\|?\s*Y:\s*(-?\d+(?:\.\d+)?)\s*\|?\s*Z:\s*(-?\d+(?:\.\d+)?)(?:.*?FLEX:\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+))?/;
const CONF_FILE = path.join(env.get('GLOVE_DIR'), 'data', 'serial.json');

let st = context.get('st');
if (!st) {
    st = {
        port: null, path: null, want: null, sim: null,
        ports: [], count: 0, rate: 0, rateAt: Date.now(), lastData: 0,
        lastList: 0, lastRetry: 0, lcd: ['SignSpeaker', 'Waiting...'], lcdAt: 0,
        simAuto: true,
        mqtt: { link: 'connecting', glove: 'unknown' }
    };
    try { st.want = JSON.parse(fs.readFileSync(CONF_FILE, 'utf8')).path || null; } catch (e) { }
    context.set('st', st);
}
// Added after the first MQTT release; context survives redeploys, so fill it in.
if (!st.mqtt.receiver) st.mqtt.receiver = 'unknown';

const RX_CMD = 'signspeaker/receiver/cmd';
const UDP_CMD_PORT = 4210;

// Broadcast LCD & heartbeat commands over LAN UDP so the wireless Receiver LCD
// receives laptop words immediately even if the laptop's IP changed or MQTT is offline.
let udpSock = context.get('udpSock');
if (!udpSock && typeof dgram !== 'undefined') {
    try {
        udpSock = dgram.createSocket('udp4');
        udpSock.on('error', () => { });
        udpSock.bind(0, () => {
            try { udpSock.setBroadcast(true); } catch (e) { }
        });
        context.set('udpSock', udpSock);
    } catch (e) {
        udpSock = null;
    }
}

function receiverOnline() {
    if (st.mqtt.link !== 'connected') return false;
    if (st.mqtt.receiver === 'online') return true;
    if (st.mqtt.lastRx && (Date.now() - st.mqtt.lastRx < 15000)) return true;
    return false;
}

function saveWanted() {
    try { fs.writeFileSync(CONF_FILE, JSON.stringify({ path: st.want })); } catch (e) { }
}

function sendStatus() {
    node.send([null, {
        topic: 'serial',
        payload: {
            connected: !!(st.port || st.sim || st.path === MQTT),
            mqtt: st.mqtt,
            path: st.path,
            want: st.want,
            ports: st.ports,
            rate: st.rate,
            lastDataAge: st.lastData ? Date.now() - st.lastData : null,
            lcd: st.lcd,
            error: st.path ? null : st.error || null,
            simAuto: st.simAuto
        }
    }]);
    node.status(st.path
        ? { fill: 'green', shape: 'dot', text: st.path + ' ' + st.rate + ' Hz' }
        : { fill: 'grey', shape: 'ring', text: 'disconnected' });
}

function handleLine(line) {
    line = String(line).trim();
    if (line.startsWith('D,')) {
        const p = line.split(',');
        if (p.length < 5) return;
        const gx = parseFloat(p[2]), gy = parseFloat(p[3]), gz = parseFloat(p[4]);
        if ([gx, gy, gz].some(isNaN)) return;
        st.count++;
        st.lastData = Date.now();
        // D,<ms>,gx,gy,gz[,thumb,index,middle,ring,pinky]
        const flex = p.length >= 10 ? p.slice(5, 10).map(v => parseInt(v, 10)) : null;
        node.send([{ topic: 'sample', payload: { t: Date.now(), dev: parseInt(p[1], 10), gx, gy, gz, flex: flex && !flex.some(isNaN) ? flex : null } }, null]);
    } else if (line.startsWith('I,')) {
        node.send([{ topic: 'device', payload: line.substring(2) }, null]);
    } else if (/Brownout detector was triggered/i.test(line)) {
        if (Date.now() - (st.lastBrownout || 0) > 10000) {
            st.lastBrownout = Date.now();
            node.send([null, { topic: 'toast', payload: { text: 'ESP32 on ' + st.path + ' keeps rebooting (brownout: power supply voltage dips when Wi-Fi starts). Try another USB cable/port, no hub.', level: 'error' } }]);
        }
    } else {
        // Glove sender plugged in directly: "X: -0.10 | Y: 0.02 | Z: 0.05 | SENT"
        const m = SENDER_LINE.exec(line);
        if (!m) return;
        st.count++;
        st.lastData = Date.now();
        const flex = m[4] !== undefined ? [+m[4], +m[5], +m[6], +m[7], +m[8]] : null;
        node.send([{ topic: 'sample', payload: { t: Date.now(), dev: NaN, gx: +m[1], gy: +m[2], gz: +m[3], flex } }, null]);
    }
}

// Mirror of what the LCD shows, so the dashboard can display a virtual LCD.
function trackLcd(line) {
    if (line.startsWith('W,')) {
        const w = line.substring(2);
        if (w === 'Unknown') {
            st.lcd = ['Unknown', 'Gesture'];
        } else if (w.includes('|')) {
            const parts = w.split('|');
            st.lcd = [parts[0] || '', parts[1] || ''];
        } else if (w.length > 16) {
            let splitIdx = 16;
            const spaceIdx = w.lastIndexOf(' ', 16);
            if (spaceIdx > 0) splitIdx = spaceIdx;
            st.lcd = [w.substring(0, splitIdx).trim(), w.substring(splitIdx + 1).trim().substring(0, 16)];
        } else {
            st.lcd = ['Detected:', w];
        }
        st.lcdAt = Date.now();
    } else if (line.startsWith('L,')) {
        const rest = line.substring(2).split('|');
        st.statusLcd = [rest[0] || '', rest[1] || ''];
        if (Date.now() - st.lcdAt > 2000) st.lcd = st.statusLcd;
    }
}

function getBroadcastAddrs() {
    const addrs = new Set(['255.255.255.255']);
    if (typeof os === 'undefined') return Array.from(addrs);
    try {
        const ifaces = os.networkInterfaces();
        for (const list of Object.values(ifaces)) {
            for (const info of (list || [])) {
                if (info.family !== 'IPv4' || info.internal || !info.address || !info.netmask) continue;
                const ip = info.address.split('.').map(Number);
                const mask = info.netmask.split('.').map(Number);
                if (ip.length === 4 && mask.length === 4) {
                    const bcast = ip.map((v, i) => (v | (~mask[i] & 255))).join('.');
                    addrs.add(bcast);
                }
            }
        }
    } catch (e) { }
    return Array.from(addrs);
}

function write(line) {
    line = String(line).replace(/[\r\n]/g, ' ');
    if (line !== 'H') {
        trackLcd(line);
        sendStatus();
    }
    if (st.port && st.port.isOpen) st.port.write(line + '\n');
    if (st.mqtt.link === 'connected') node.send([null, null, { topic: RX_CMD, payload: line }]);
    if (udpSock) {
        const buf = Buffer.from(line, 'utf8');
        for (const addr of getBroadcastAddrs()) {
            try { udpSock.send(buf, 0, buf.length, UDP_CMD_PORT, addr); } catch (e) { }
        }
    }
}

// ---------- simulator: synthetic glove data for testing without hardware ----------

const PATTERNS = {
    // pose = finger bend 0 (straight) .. 1 (bent): thumb, index, middle, ring, pinky
    'Hello':   { d: 900, pose: [0, 0, 0, 0, 0], f: u => [0.95 * Math.sin(4 * Math.PI * u), 0.55 * Math.sin(2 * Math.PI * u + 1), 0.75 * Math.sin(4 * Math.PI * u + 0.5)] },
    'I am':    { d: 700, pose: [0.8, 0, 1, 1, 1], f: u => [0.10 * Math.sin(2 * Math.PI * u), -0.95 * Math.sin(Math.PI * u), 0.15 * Math.sin(2 * Math.PI * u)] },
    'Mazen':   { d: 650, pose: [0, 0, 1, 1, 0], f: u => [0.65 * Math.sin(2 * Math.PI * u), 0.45 * Math.sin(3 * Math.PI * u), -0.55 * Math.sin(2 * Math.PI * u)] },
    'Mohamed': { d: 750, pose: [0, 1, 1, 1, 0], f: u => [-0.60 * Math.sin(2 * Math.PI * u), 0.65 * Math.sin(2 * Math.PI * u), 0.35 * Math.sin(Math.PI * u)] },
    'Reem':    { d: 500, pose: [0.2, 0, 0, 1, 1], f: u => [0.28 * Math.sin(2 * Math.PI * u), 0.12 * Math.sin(2 * Math.PI * u), 0.10 * Math.sin(Math.PI * u)] },
    'Thanks':  { d: 800, pose: [0.9, 0.9, 0.9, 0.9, 0.9], f: u => [0.45 * Math.sin(Math.PI * u), 0.20 * Math.sin(2 * Math.PI * u), 1.05 * Math.sin(2 * Math.PI * u)] }
};

// Simulated flex sensor: raw ~2900 straight, ~1500 fully bent (differs per finger).
const SIM_STRAIGHT = [2890, 3760, 2875, 2876, 3088];
const SIM_BENT = [1500, 2300, 1450, 1500, 1700];
const SIM_HOLD_POSES = { open: [0, 0, 0, 0, 0], fist: [1, 1, 1, 1, 1] };

function startSim() {
    st.sim = { gesture: null, nextAuto: Date.now() + 2500, t0: Date.now(), bend: [0.05, 0.05, 0.05, 0.05, 0.05], hold: null, holdUntil: 0 };
    st.path = SIM;
    st.lcd = st.statusLcd || st.lcd;
    const timer = setInterval(() => {
        const sim = st.sim;
        if (!sim) { clearInterval(timer); return; }
        const now = Date.now();
        if (st.simAuto && !sim.gesture && now >= sim.nextAuto) {
            const names = Object.keys(PATTERNS);
            simGesture(names[Math.floor(Math.random() * names.length)]);
            sim.nextAuto = now + 3000 + Math.random() * 1500;
        }
        const n = () => (Math.random() - 0.5) * 0.06;
        let v = [n(), n(), n()];
        if (sim.gesture) {
            const g = sim.gesture;
            const u = (now - g.start) / g.d;
            if (u >= 1) sim.gesture = null;
            else v = g.f(u).map((a, i) => a * g.scale[i] + n());
        }
        // Fingers ease toward the gesture's pose, a held pose, or gently relax back to open hand.
        if (sim.hold && now > sim.holdUntil) sim.hold = null;
        const target = sim.gesture ? sim.gesture.pose : sim.hold || [0.05, 0.05, 0.05, 0.05, 0.05];
        const alpha = (sim.gesture || sim.hold) ? 0.25 : 0.015;
        sim.bend = sim.bend.map((b, i) => b + alpha * (target[i] - b));
        const raw = sim.bend.map((b, i) => Math.round(SIM_STRAIGHT[i] + b * (SIM_BENT[i] - SIM_STRAIGHT[i]) + (Math.random() - 0.5) * 8));
        handleLine('D,' + (now - sim.t0) + ',' + v.map(x => x.toFixed(3)).join(',') + ',' + raw.join(','));
    }, 40);
    context.set('simTimer', timer);
    node.send([{ topic: 'device', payload: 'Simulator started (synthetic gyro data)' }, null]);
}

function simGesture(label) {
    if (!st.sim) return;
    const p = PATTERNS[label];
    if (!p) return;
    const r = () => 0.85 + Math.random() * 0.3;
    const pose = p.pose.map(b => Math.min(1, Math.max(0, b + (Math.random() - 0.5) * 0.15)));
    const d = p.d * r();
    st.sim.gesture = { f: p.f, pose, d, start: Date.now(), scale: [r(), r(), r()] };
    // Like a real sign, keep the hand shape for a moment after the movement.
    st.sim.hold = pose;
    st.sim.holdUntil = Date.now() + d + 1200;
}

// ---------- connect / disconnect ----------

function mqttPortName() {
    const link = st.mqtt.link === 'connected' ? '' : ' - broker ' + st.mqtt.link;
    return 'Wi-Fi glove (MQTT) - glove ' + st.mqtt.glove + ', LCD ' + st.mqtt.receiver + link;
}

function closeAll() {
    if (st.sim) { st.sim = null; clearInterval(context.get('simTimer')); }
    if (st.port) { const p = st.port; st.port = null; try { p.close(); } catch (e) { } }
    st.path = null;
}

function open(p) {
    closeAll();
    if (p === SIM) { startSim(); sendStatus(); return; }
    if (p === MQTT) { st.path = MQTT; st.error = null; sendStatus(); return; }
    const port = new SerialPort({ path: p, baudRate: BAUD, autoOpen: false });
    port.on('error', e => node.warn('Serial ' + p + ': ' + e.message));
    port.on('close', () => {
        if (st.port === port) { st.port = null; st.path = null; sendStatus(); }
    });
    port.pipe(new ReadlineParser({ delimiter: '\n' })).on('data', handleLine);
    port.open(err => {
        if (err) {
            const busy = /access denied|busy/i.test(err.message);
            st.error = busy
                ? p + ' is in use by another program (close the Arduino IDE Serial Monitor/Plotter or any other serial app)'
                : 'Cannot open ' + p + ': ' + err.message;
            // Only notify the dashboard when the reason changes, not on every retry.
            if (st.error !== st.lastToast) {
                st.lastToast = st.error;
                node.warn(st.error);
                node.send([null, { topic: 'toast', payload: { text: st.error, level: 'error' } }]);
            }
            sendStatus();
            return;
        }
        st.error = null;
        st.lastToast = null;
        // Release DTR/RTS so the ESP32 auto-reset circuit doesn't hold the board in reset.
        port.set({ dtr: false, rts: false }, () => { });
        st.port = port;
        st.path = p;
        sendStatus();
    });
}

function refreshPorts() {
    st.lastList = Date.now();
    SerialPort.list().then(list => {
        st.ports = list.map(p => ({ path: p.path, name: p.friendlyName || p.manufacturer || p.path }))
            .concat([{ path: MQTT, name: mqttPortName() }, { path: SIM, name: 'Simulator (no hardware)' }]);
    }).catch(e => node.warn('Port list failed: ' + e.message));
}

// ---------- message handling ----------

// MQTT link state, from the status node watching the MQTT input.
if (msg.status && !msg.topic) {
    const s = msg.status;
    st.mqtt.link = s.fill === 'green' ? 'connected' : (s.text || 'disconnected').replace(/^node-red:common\.status\./, '');
    refreshPorts();
    sendStatus();
    return null;
}

// Glove over Wi-Fi.
if (typeof msg.topic === 'string' && msg.topic.startsWith('signspeaker/glove/')) {
    const text = String(msg.payload);
    if (msg.topic.endsWith('/status')) {
        const was = st.mqtt.glove;
        st.mqtt.glove = text.trim();
        if (was !== st.mqtt.glove) {
            node.send([null, { topic: 'toast', payload: { text: 'Wi-Fi glove is ' + st.mqtt.glove + ' (MQTT)', level: st.mqtt.glove === 'online' ? 'ok' : 'info' } }]);
            refreshPorts();
        }
        sendStatus();
    } else if (msg.topic.endsWith('/data') && st.path === MQTT) {
        handleLine(text);
    }
    return null;
}

// Receiver (LCD) over Wi-Fi.
if (typeof msg.topic === 'string' && msg.topic.startsWith('signspeaker/receiver/')) {
    const text = String(msg.payload).trim();
    st.mqtt.lastRx = Date.now();
    if (msg.topic.endsWith('/status')) {
        const was = st.mqtt.receiver;
        st.mqtt.receiver = text || 'unknown';  // empty = retained status cleared
        if (was !== st.mqtt.receiver) {
            node.send([null, { topic: 'toast', payload: { text: 'Receiver LCD is ' + st.mqtt.receiver + ' (MQTT)', level: st.mqtt.receiver === 'online' ? 'ok' : 'info' } }]);
            // Put the current status screen on the LCD straight away, not on the next change.
            if (receiverOnline() && st.statusLcd) {
                node.send([null, null, { topic: RX_CMD, payload: 'L,' + st.statusLcd[0] + '|' + st.statusLcd[1] }]);
            }
        }
        sendStatus();
    } else if (msg.topic.endsWith('/info')) {
        if (st.mqtt.receiver !== 'online') {
            st.mqtt.receiver = 'online';
            sendStatus();
        }
        node.send([{ topic: 'device', payload: 'Receiver: ' + text }, null]);
    } else {
        if (st.mqtt.receiver !== 'online') {
            st.mqtt.receiver = 'online';
            sendStatus();
        }
    }
    return null;
}

switch (msg.topic) {
    case 'tick': {
        const now = Date.now();
        const dt = (now - st.rateAt) / 1000;
        st.rate = Math.round(st.count / dt);
        st.count = 0;
        st.rateAt = now;
        // Heartbeat = "the laptop is handling recognition", so the receiver stops its own
        // standalone rules (Hello/Reem/Thanks). Broadcast over USB, MQTT, and LAN UDP.
        write('H');
        if (now - st.lcdAt > 4500 && st.statusLcd) st.lcd = st.statusLcd;
        if (st.mqtt.receiver === 'online' && st.mqtt.lastRx && (now - st.mqtt.lastRx > 20000)) {
            st.mqtt.receiver = 'unknown';
        }
        if (now - st.lastList > 3000) refreshPorts();
        // Auto-(re)connect to the chosen port when it appears.
        if (st.want && !st.path && now - st.lastRetry > 3000) {
            st.lastRetry = now;
            if (st.want === SIM || st.want === MQTT || st.ports.some(p => p.path === st.want)) open(st.want);
        }
        sendStatus();
        break;
    }
    case 'connect':
        st.want = msg.payload && msg.payload.path;
        saveWanted();
        if (st.want) open(st.want);
        break;
    case 'disconnect':
        st.want = null;
        saveWanted();
        closeAll();
        sendStatus();
        break;
    case 'write':
        write(msg.payload);
        break;
    case 'simAuto':
        st.simAuto = !!msg.payload;
        sendStatus();
        break;
    case 'simGesture':
        simGesture(msg.payload);
        break;
    case 'simPose':
        // Hold an open hand or a fist for 4 s (for trying the calibration buttons).
        if (st.sim && SIM_HOLD_POSES[msg.payload]) { st.sim.hold = SIM_HOLD_POSES[msg.payload]; st.sim.holdUntil = Date.now() + 4000; }
        break;
    case 'status':
        refreshPorts();
        sendStatus();
        break;
}
return null;
