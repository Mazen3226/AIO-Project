// Builds the SignSpeaker Node-RED flow from the files in ./functions and deploys it.
//
//   node build-flows.js            build flows.json and deploy to http://127.0.0.1:1880
//   node build-flows.js --no-deploy   only write flows.json (import it manually in the editor)
//
// Function code lives in functions/<name>.js (optional <name>.final.js runs on stop),
// so it can be edited as normal JavaScript instead of inside the Node-RED editor.

const fs = require('fs');
const path = require('path');

const PROJECT_DIR = path.resolve(__dirname, '..');
const FN_DIR = path.join(__dirname, 'functions');
const NODE_RED = process.env.NODE_RED_URL || 'http://127.0.0.1:1880';
const TAB = 'ss_tab';

fs.mkdirSync(path.join(PROJECT_DIR, 'data', 'raw'), { recursive: true });

const read = f => fs.existsSync(path.join(FN_DIR, f)) ? fs.readFileSync(path.join(FN_DIR, f), 'utf8') : '';
const LIB = {
    fs: { var: 'fs', module: 'fs' },
    path: { var: 'path', module: 'path' },
    serialport: { var: 'SerialPortLib', module: 'serialport' },
    cp: { var: 'cp', module: 'child_process' },
    dgram: { var: 'dgram', module: 'dgram' },
    os: { var: 'os', module: 'os' }
};

function fn(id, name, file, outputs, libs, x, y, wires) {
    return {
        id, type: 'function', z: TAB, name,
        func: read(file + '.js'),
        outputs, timeout: 0, noerr: 0,
        initialize: '', finalize: read(file + '.final.js'),
        libs: libs.map(l => LIB[l]),
        x, y, wires
    };
}

function comment(id, name, info, x, y) {
    return { id, type: 'comment', z: TAB, name, info, x, y, wires: [] };
}

// MQTT login for the local Mosquitto broker (mqtt/credentials.env). The password is only
// sent to Node-RED when deploying (it stores it encrypted); it is not written to flows.json.
function readMqttCredentials() {
    const file = path.join(PROJECT_DIR, 'mqtt', 'credentials.env');
    const out = {};
    if (!fs.existsSync(file)) return null;
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
        const m = /^(\w+)=(.*)$/.exec(line.trim());
        if (m) out[m[1]] = m[2];
    }
    return { user: out.MQTT_USER || '', password: out.MQTT_PASSWORD || '' };
}

const nodes = [
    {
        id: TAB, type: 'tab', label: 'SignSpeaker', disabled: false,
        info: 'Smart glove training + recognition. Dashboard: http://127.0.0.1:1880/glove\nFunction code is generated from node-red/functions/*.js by build-flows.js.',
        env: [{ name: 'GLOVE_DIR', value: PROJECT_DIR, type: 'str' }]
    },
    { id: 'ss_ws', type: 'websocket-listener', path: '/ws/glove', wholemsg: 'false' },
    {
        id: 'ss_mqtt_broker', type: 'mqtt-broker', name: 'SignSpeaker Mosquitto (local)',
        broker: '127.0.0.1', port: '1883', clientid: 'signspeaker-nodered', autoConnect: true,
        usetls: false, protocolVersion: '4', keepalive: '30', cleansession: true, autoUnsubscribe: true,
        birthTopic: '', birthQos: '0', birthPayload: '', closeTopic: '', closeQos: '0', closePayload: '',
        willTopic: '', willQos: '0', willPayload: ''
    },

    comment('ss_c1', 'Glove data: USB serial or MQTT -> segmentation -> dataset / model -> LCD (receiver over MQTT/USB) + speaker',
        'Dashboard: http://127.0.0.1:1880/glove', 330, 40),

    {
        id: 'ss_tick', type: 'inject', z: TAB, name: 'every 1 s',
        props: [{ p: 'topic', vt: 'str' }], topic: 'tick',
        repeat: '1', crontab: '', once: true, onceDelay: '0.5',
        x: 130, y: 120, wires: [['ss_serial', 'ss_logger']]
    },
    {
        id: 'ss_boot', type: 'inject', z: TAB, name: 'start speech',
        props: [{ p: 'topic', vt: 'str' }, { p: 'payload' }], topic: 'cmd', payload: '{"cmd":"status"}', payloadType: 'json',
        repeat: '', crontab: '', once: true, onceDelay: '1',
        x: 140, y: 420, wires: [['ss_speaker']]
    },

    comment('ss_c3', 'Wi-Fi glove: Mosquitto broker -> Serial Manager (choose "Wi-Fi glove (MQTT)" in the dashboard)', '', 380, 80),
    {
        id: 'ss_mqtt_in', type: 'mqtt in', z: TAB, name: 'glove over MQTT', topic: 'signspeaker/glove/#', qos: '0',
        datatype: 'utf8', broker: 'ss_mqtt_broker', nl: false, rap: true, rh: 0, inputs: 0,
        x: 140, y: 200, wires: [['ss_serial']]
    },
    { id: 'ss_mqtt_status', type: 'status', z: TAB, name: 'MQTT link', scope: ['ss_mqtt_in'], x: 130, y: 240, wires: [['ss_serial']] },
    {
        id: 'ss_mqtt_rx_in', type: 'mqtt in', z: TAB, name: 'receiver status over MQTT', topic: 'signspeaker/receiver/#', qos: '0',
        datatype: 'utf8', broker: 'ss_mqtt_broker', nl: false, rap: true, rh: 0, inputs: 0,
        x: 170, y: 300, wires: [['ss_serial']]
    },
    {
        // Topic comes from the message (signspeaker/receiver/cmd). Not retained: a stale
        // "W,<word>" must not reappear on the LCD when the receiver reconnects.
        id: 'ss_mqtt_rx_out', type: 'mqtt out', z: TAB, name: 'receiver commands', topic: '', qos: '0', retain: 'false',
        broker: 'ss_mqtt_broker', x: 620, y: 100, wires: []
    },

    fn('ss_serial', 'Serial Manager', 'serial-manager', 3, ['serialport', 'fs', 'path', 'dgram', 'os'], 340, 160,
        [['ss_engine', 'ss_logger', 'ss_toui'], ['ss_toui'], ['ss_mqtt_rx_out']]),
    fn('ss_engine', 'Gesture Engine', 'gesture-engine', 3, ['fs', 'path'], 580, 160,
        [['ss_dataset'], ['ss_toui'], ['ss_serial']]),
    fn('ss_dataset', 'Dataset & Model', 'dataset-model', 3, ['fs', 'path'], 820, 160,
        [['ss_toui'], ['ss_output'], ['ss_serial']]),
    fn('ss_output', 'Output (LCD + speech)', 'output', 3, ['fs', 'path'], 1080, 160,
        [['ss_serial'], ['ss_speaker'], ['ss_toui']]),
    fn('ss_speaker', 'Speaker', 'speaker', 1, ['cp'], 1080, 280, [['ss_toui']]),
    fn('ss_logger', 'Raw Logger (CSV)', 'logger', 1, ['fs', 'path'], 580, 280, [['ss_toui']]),

    { id: 'ss_wsin', type: 'websocket in', z: TAB, name: 'dashboard commands', server: 'ss_ws', client: '', x: 150, y: 360, wires: [['ss_router']] },
    fn('ss_router', 'Command Router', 'ui-router', 6, [], 370, 360,
        [['ss_serial'], ['ss_engine'], ['ss_dataset'], ['ss_output'], ['ss_speaker'], ['ss_logger']]),
    fn('ss_toui', 'to dashboard', 'to-ui', 1, [], 1300, 220, [['ss_wsout']]),
    { id: 'ss_wsout', type: 'websocket out', z: TAB, name: 'dashboard events', server: 'ss_ws', client: '', x: 1490, y: 220, wires: [] },

    comment('ss_c2', 'Dashboard page, landing page, images and data downloads', '', 190, 500),
    { id: 'ss_http', type: 'http in', z: TAB, name: 'landing /glove', url: '/glove', method: 'get', upload: false, swaggerDoc: '', x: 130, y: 540, wires: [['ss_serve']] },
    { id: 'ss_http_dash', type: 'http in', z: TAB, name: 'cockpit /glove/dashboard', url: '/glove/dashboard', method: 'get', upload: false, swaggerDoc: '', x: 130, y: 500, wires: [['ss_serve']] },
    { id: 'ss_http_land', type: 'http in', z: TAB, name: 'landing /glove/landing', url: '/glove/landing', method: 'get', upload: false, swaggerDoc: '', x: 130, y: 460, wires: [['ss_serve']] },
    { id: 'ss_http_img1', type: 'http in', z: TAB, name: 'images /glove/Images/:img', url: '/glove/Images/:img', method: 'get', upload: false, swaggerDoc: '', x: 130, y: 420, wires: [['ss_serve']] },
    { id: 'ss_http_img2', type: 'http in', z: TAB, name: 'images /glove/images/:img', url: '/glove/images/:img', method: 'get', upload: false, swaggerDoc: '', x: 130, y: 380, wires: [['ss_serve']] },
    { id: 'ss_http_logo', type: 'http in', z: TAB, name: 'logos /glove/Logos/:img', url: '/glove/Logos/:img', method: 'get', upload: false, swaggerDoc: '', x: 130, y: 340, wires: [['ss_serve']] },
    { id: 'ss_http_r_img1', type: 'http in', z: TAB, name: 'root /Images/:img', url: '/Images/:img', method: 'get', upload: false, swaggerDoc: '', x: 130, y: 300, wires: [['ss_serve']] },
    { id: 'ss_http_r_img2', type: 'http in', z: TAB, name: 'root /images/:img', url: '/images/:img', method: 'get', upload: false, swaggerDoc: '', x: 130, y: 260, wires: [['ss_serve']] },
    { id: 'ss_http_r_logo', type: 'http in', z: TAB, name: 'root /Logos/:img', url: '/Logos/:img', method: 'get', upload: false, swaggerDoc: '', x: 130, y: 220, wires: [['ss_serve']] },
    { id: 'ss_http2', type: 'http in', z: TAB, name: 'data /glove/data/:file', url: '/glove/data/:file', method: 'get', upload: false, swaggerDoc: '', x: 160, y: 580, wires: [['ss_serve']] },
    fn('ss_serve', 'Serve dashboard / data', 'serve-dashboard', 1, ['fs', 'path'], 420, 560, [['ss_resp']]),
    { id: 'ss_resp', type: 'http response', z: TAB, name: '', statusCode: '', headers: {}, x: 630, y: 560, wires: [] }
];

const outFile = path.join(__dirname, 'flows.json');
fs.writeFileSync(outFile, JSON.stringify(nodes, null, 2));
console.log('Wrote ' + outFile + ' (' + nodes.length + ' nodes)');

if (process.argv.includes('--no-deploy')) process.exit(0);

(async () => {
    const ours = new Set(nodes.map(n => n.id));
    const res = await fetch(NODE_RED + '/flows', { headers: { 'Node-RED-API-Version': 'v1' } });
    if (!res.ok) throw new Error('GET /flows failed: ' + res.status);
    const existing = await res.json();
    // Keep everything that isn't part of this flow, replace our nodes.
    const cred = readMqttCredentials();
    const withCreds = nodes.map(n => n.id === 'ss_mqtt_broker' && cred ? Object.assign({}, n, { credentials: cred }) : n);
    const merged = existing.filter(n => !ours.has(n.id) && n.z !== TAB).concat(withCreds);
    const post = await fetch(NODE_RED + '/flows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Node-RED-API-Version': 'v1', 'Node-RED-Deployment-Type': 'full' },
        body: JSON.stringify(merged)
    });
    if (!post.ok) throw new Error('Deploy failed: ' + post.status + ' ' + await post.text());
    console.log('Deployed to ' + NODE_RED + '  ->  dashboard: ' + NODE_RED + '/glove');
})().catch(e => { console.error(e.message); process.exit(1); });
