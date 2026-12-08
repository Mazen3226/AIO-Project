// Gesture Engine
// Event-based segmentation of the glove stream, same idea as the receiver firmware:
//   WAITING -> movement -> ACTIVE -> quiet for QUIET ms -> FINISHED -> COOLDOWN
// "Movement" is wrist rotation (gyro) OR fingers bending/straightening (flex sensors).
// Also owns the mode (train / recognize), the recording session and the flex calibration.
//
// In:  {topic:'sample'} from Serial Manager, {topic:'cmd', payload:{cmd,...}} from dashboard
// Out 1: finished gesture -> Dataset & Model
//        samples: [[tMs, gx, gy, gz], ...] or, with calibrated flex sensors,
//                 [[tMs, gx, gy, gz, thumb, index, middle, ring, pinky], ...] (bend 0..1)
// Out 2: dashboard events (engine, phase, bias, toast)
// Out 3: LCD status line -> Serial Manager

const SETTINGS_FILE = path.join(env.get('GLOVE_DIR'), 'data', 'settings.json');
const DEFAULTS = {
    start: 0.20, end: 0.12,          // gyro movement (rad/s)
    flexStart: 0.08, flexEnd: 0.035, // finger bend change within ~120 ms (0..1)
    quiet: 180, minTime: 120, maxTime: 1500, cooldown: 250, preRoll: 3
};
const FINGERS = ['thumb', 'index', 'middle', 'ring', 'pinky'];
const FLEX_LAG = 3;          // compare bend with the value 3 samples (~120 ms) earlier
const CAL_MS = 1500;         // how long to hold a pose while calibrating
const MIN_CAL_SPAN = 60;     // straight vs bent must differ by at least this many ADC counts

let s = context.get('s');
// Rebuild state when the stored one comes from an older version of this node.
if (!s || s.version !== 2) {
    let saved = {};
    try { saved = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8')); } catch (e) { }
    s = {
        settings: Object.assign({}, DEFAULTS, saved.settings || {}),
        mode: saved.mode === 'recognize' ? 'recognize' : 'train',
        recording: false, label: saved.label || 'Hello',
        phase: 'waiting', buf: [], pre: [], startT: 0, quietSince: 0, cooldownUntil: 0,
        bias: saved.bias || { x: 0, y: 0, z: 0 }, biasTick: 0,
        cal: saved.cal || { straight: null, bent: null },
        capture: null, bendHist: [], smooth: null, hasFlex: false, lastNow: 0, version: 2
    };
    context.set('s', s);
    publishFlowState();
}

function save() {
    try {
        fs.writeFileSync(SETTINGS_FILE, JSON.stringify({ settings: s.settings, mode: s.mode, label: s.label, bias: s.bias, cal: s.cal }, null, 2));
    } catch (e) { node.warn('Cannot save settings: ' + e.message); }
}

function publishFlowState() {
    flow.set('mode', s.mode);
    flow.set('recLabel', s.recording ? s.label : '');
    flow.set('phase', s.phase);
}

function calibrated() {
    return !!(s.cal.straight && s.cal.bent);
}

function uiState() {
    return {
        topic: 'engine',
        payload: {
            mode: s.mode, recording: s.recording, label: s.label, phase: s.phase,
            settings: s.settings, bias: s.bias, cal: s.cal, calibrated: calibrated(),
            hasFlex: s.hasFlex, capturing: s.capture ? s.capture.pose : null
        }
    };
}

function toast(text, level) {
    return { topic: 'toast', payload: { text, level: level || 'info' } };
}

function lcdStatus() {
    if (s.mode === 'recognize') return { topic: 'write', payload: 'L,SignSpeaker|Waiting...' };
    if (s.recording) return { topic: 'write', payload: 'L,Recording:|' + s.label };
    return { topic: 'write', payload: 'L,Training mode|Paused' };
}

function setPhase(p) {
    if (s.phase === p) return;
    s.phase = p;
    flow.set('phase', p);
    node.send([null, { topic: 'phase', payload: p }, null]);
}

// The MPU6050 gyro doesn't read zero at rest (this one: X ~ -0.09, Z ~ 0.05 rad/s).
// While waiting with the hand roughly still, track that offset slowly and subtract
// it from every sample, so "still" really means ~0 for the start/end thresholds.
const BIAS_ALPHA = 0.03;

function trackBias(sample, correctedMag) {
    if (s.phase !== 'waiting' || correctedMag >= s.settings.start) return;
    const b = s.bias;
    b.x += BIAS_ALPHA * (sample.gx - b.x);
    b.y += BIAS_ALPHA * (sample.gy - b.y);
    b.z += BIAS_ALPHA * (sample.gz - b.z);
}

// Raw ADC -> bend 0 (straight) .. 1 (fully bent), using calibration or sensible defaults.
const DEF_STRAIGHT = [2890, 3760, 2875, 2876, 3088];
const DEF_BENT = [1500, 2300, 1450, 1500, 1700];

function toBend(raw) {
    const a = (s.cal && s.cal.straight) || DEF_STRAIGHT;
    const b = (s.cal && s.cal.bent) || DEF_BENT;
    return raw.map((v, i) => {
        const span = b[i] - a[i];
        if (Math.abs(span) < 30) return 0; // ignore dead/unresponsive flex sensor
        return Math.min(1, Math.max(0, (v - a[i]) / span));
    });
}

// ---------- calibration capture ----------

function captureStep(sample) {
    const cap = s.capture;
    if (sample.flex) cap.rows.push(sample.flex);
    if (Date.now() < cap.until) return;
    s.capture = null;

    if (cap.rows.length < 5) {
        node.send([null, [toast('Calibration failed: no finger data received. Is the flex glove connected?', 'error'), uiState()], null]);
        return;
    }
    const avg = FINGERS.map((_, i) => Math.round(cap.rows.reduce((sum, r) => sum + r[i], 0) / cap.rows.length));
    s.cal[cap.pose] = avg;
    s.smooth = null;
    s.bendHist = [];

    const msgs = [];
    if (calibrated()) {
        const weak = FINGERS.filter((_, i) => Math.abs(s.cal.bent[i] - s.cal.straight[i]) < MIN_CAL_SPAN);
        if (weak.length) {
            msgs.push(toast('These fingers barely changed between open hand and fist: ' + weak.join(', ') + '. Check their wiring, then calibrate again.', 'error'));
        } else {
            msgs.push(toast('Hand calibrated. Finger bend is now shown and recorded.', 'ok'));
        }
    } else {
        msgs.push(toast((cap.pose === 'straight' ? 'Open hand' : 'Fist') + ' saved. Now calibrate the ' + (cap.pose === 'straight' ? 'fist' : 'open hand') + '.', 'ok'));
    }
    save();
    msgs.push(uiState());
    node.send([null, msgs, null]);
}

// ---------- segmentation ----------

function step(sample) {
    const cfg = s.settings;
    const now = isNaN(sample.dev) ? sample.t : sample.dev;
    // Guard against ESP32 reboot or source switch causing timestamp jump backwards
    if (s.lastNow && now < s.lastNow - 1000) {
        s.buf = []; s.pre = []; s.startT = 0; s.quietSince = 0; s.cooldownUntil = 0;
        setPhase('waiting');
    }
    s.lastNow = now;
    const b = s.bias;
    const gx = sample.gx - b.x, gy = sample.gy - b.y, gz = sample.gz - b.z;
    const mag = Math.sqrt(gx * gx + gy * gy + gz * gz);

    if (!!sample.flex !== s.hasFlex) {
        s.hasFlex = !!sample.flex;
        node.send([null, uiState(), null]);
    }
    if (s.capture) captureStep(sample);

    // Finger bend, lightly smoothed, and how fast it is changing.
    let bend = null, flexMotion = 0;
    if (sample.flex && sample.flex.length >= 5) {
        const raw = toBend(sample.flex);
        s.smooth = s.smooth ? s.smooth.map((v, i) => v + 0.5 * (raw[i] - v)) : raw;
        bend = s.smooth;
        s.bendHist.push(bend);
        if (s.bendHist.length > FLEX_LAG + 1) s.bendHist.shift();
        const old = s.bendHist[0];
        for (let i = 0; i < 5; i++) flexMotion = Math.max(flexMotion, Math.abs(bend[i] - old[i]));
    }

    const row = { time: now, gx, gy, gz, bend };
    const moving = mag > cfg.start || flexMotion > cfg.flexStart;
    const still = mag < cfg.end && flexMotion < cfg.flexEnd;

    trackBias(sample, mag);
    if (++s.biasTick % 25 === 0) {
        node.send([null, { topic: 'bias', payload: { x: +b.x.toFixed(4), y: +b.y.toFixed(4), z: +b.z.toFixed(4) } }, null]);
        if (s.biasTick % 750 === 0) save();
    }

    if (s.phase === 'cooldown' && now >= s.cooldownUntil) setPhase('waiting');

    if (s.phase === 'cooldown') return;

    if (s.phase === 'waiting') {
        s.pre.push(row);
        if (s.pre.length > cfg.preRoll) s.pre.shift();
        if (moving) {
            s.buf = s.pre.slice();
            s.pre = [];
            s.startT = now;
            s.quietSince = 0;
            setPhase('active');
        }
        return;
    }

    // active
    s.buf.push(row);
    if (still) {
        if (!s.quietSince) s.quietSince = now;
    } else {
        s.quietSince = 0;
    }

    const quietDone = s.quietSince && now - s.quietSince >= cfg.quiet;
    if (!quietDone && now - s.startT < cfg.maxTime) return;

    // Keep the samples up to when the hand became still, plus the final held pose.
    const endT = quietDone ? s.quietSince : now;
    const duration = endT - s.startT;
    const rows = s.buf.filter(r => r.time <= endT);
    s.buf = [];

    if (duration < cfg.minTime || rows.length < 3) {
        setPhase('waiting');
        node.send([null, { topic: 'discarded', payload: { duration } }, null]);
        return;
    }

    s.cooldownUntil = now + cfg.cooldown;
    setPhase('cooldown');

    const flexRows = rows.filter(r => r.bend && r.bend.length === 5);
    const withFlex = flexRows.length >= Math.max(1, rows.length * 0.5);
    if (withFlex) {
        let lastBend = flexRows[0].bend;
        for (const r of rows) {
            if (!r.bend || r.bend.length !== 5) r.bend = lastBend.slice();
            else lastBend = r.bend;
        }
    }
    const t0 = rows[0].time;
    node.send([{
        topic: 'gesture',
        mode: s.mode,
        recording: s.mode === 'train' && s.recording,
        label: s.label,
        payload: {
            at: Date.now(),
            duration,
            flex: withFlex,
            samples: rows.map(r => {
                const out = [r.time - t0, +r.gx.toFixed(4), +r.gy.toFixed(4), +r.gz.toFixed(4)];
                return withFlex ? out.concat(r.bend.map(v => +v.toFixed(3))) : out;
            })
        }
    }, null, null]);
}

if (msg.topic === 'sample') {
    step(msg.payload);
    return null;
}

// Receiver (re)booted or simulator started: restore the LCD status screen.
if (msg.topic === 'device') return [null, null, lcdStatus()];

if (msg.topic !== 'cmd') return null;

const c = msg.payload || {};
const extra = [];
switch (c.cmd) {
    case 'mode':
        s.mode = c.mode === 'recognize' ? 'recognize' : 'train';
        s.recording = false;
        save();
        break;
    case 'record':
        s.mode = 'train';
        s.recording = true;
        if (c.label) s.label = String(c.label);
        if (s.hasFlex && !calibrated()) {
            extra.push(toast('Using default flex bounds. Calibrate open hand and fist for best finger accuracy.', 'info'));
        }
        save();
        break;
    case 'stop':
        s.recording = false;
        break;
    case 'label':
        if (c.label) s.label = String(c.label);
        save();
        break;
    case 'calibrate':
        if (c.pose !== 'straight' && c.pose !== 'bent') return null;
        s.capture = { pose: c.pose, until: Date.now() + CAL_MS, rows: [] };
        break;
    case 'resetCalibration':
        s.cal = { straight: null, bent: null };
        s.smooth = null;
        s.bendHist = [];
        save();
        break;
    case 'settings': {
        const n = {};
        for (const k of Object.keys(DEFAULTS)) {
            const v = parseFloat((c.settings || {})[k]);
            n[k] = isFinite(v) && v >= 0 ? v : s.settings[k];
        }
        if (n.end > n.start) n.end = n.start;
        if (n.flexEnd > n.flexStart) n.flexEnd = n.flexStart;
        s.settings = n;
        save();
        break;
    }
    case 'resetSettings':
        s.settings = Object.assign({}, DEFAULTS);
        save();
        break;
    case 'status':
        break;
    default:
        return null;
}

publishFlowState();
return [null, [uiState()].concat(extra), lcdStatus()];
