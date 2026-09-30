// Serves the dashboard and the data downloads.
//   GET /glove                    -> dashboard/index.html (read on every request, so edits
//                                    show up on refresh without redeploying)
//   GET /glove/data/dataset.json  -> raw training recordings
//   GET /glove/data/dataset.csv   -> same recordings, one row per gyro sample
//   GET /glove/data/model.json    -> trained model
const dir = env.get('GLOVE_DIR');
const file = msg.req.params && msg.req.params.file;
msg.headers = { 'Cache-Control': 'no-store' };

function send(status, type, body) {
    msg.statusCode = status;
    msg.headers['Content-Type'] = type;
    msg.payload = body;
    return msg;
}

try {
    const reqUrl = (msg.req && msg.req.url) || '';
    const query = (msg.req && msg.req.query) || {};
    const imgParam = msg.req && msg.req.params && (msg.req.params.img || msg.req.params.file);

    // 1. Static Image / Logo Serving
    if (reqUrl.includes('/Images/') || reqUrl.includes('/images/') || reqUrl.includes('/Logos/') || reqUrl.includes('/logos/')) {
        const rawName = path.basename(reqUrl.split('?')[0]);
        const imgName = decodeURIComponent(rawName);
        let imgPath = path.join(dir, 'dashboard', 'Images', imgName);
        if (!fs.existsSync(imgPath)) {
            imgPath = path.join(dir, 'Logos', imgName);
        }
        if (fs.existsSync(imgPath)) {
            const ext = path.extname(imgPath).toLowerCase();
            const mime = ext === '.png' ? 'image/png' : (ext === '.jpg' || ext === '.jpeg') ? 'image/jpeg' : ext === '.svg' ? 'image/svg+xml' : 'application/octet-stream';
            return send(200, mime, fs.readFileSync(imgPath));
        }
    }

    // 2. Data Downloads
    if (file === 'dataset.json' || file === 'model.json') {
        msg.headers['Content-Disposition'] = 'attachment; filename="' + file + '"';
        return send(200, 'application/json', fs.readFileSync(path.join(dir, 'data', file), 'utf8'));
    }
    if (file === 'dataset.csv') {
        const ds = JSON.parse(fs.readFileSync(path.join(dir, 'data', 'dataset.json'), 'utf8'));
        const rows = ['sample_id,label,recorded_at,t_ms,gyro_x,gyro_y,gyro_z,bend_thumb,bend_index,bend_middle,bend_ring,bend_pinky'];
        for (const s of ds.samples) {
            const at = new Date(s.at).toISOString();
            for (const r of s.samples) rows.push([s.id, '"' + s.label + '"', at, r[0], r[1], r[2], r[3], r.length >= 9 ? r.slice(4, 9).join(',') : ',,,,'].join(','));
        }
        msg.headers['Content-Disposition'] = 'attachment; filename="dataset.csv"';
        return send(200, 'text/csv', rows.join('\n') + '\n');
    }

    // 3. Operational Cockpit (/glove/dashboard or ?view=dashboard)
    if (reqUrl.includes('/dashboard') || query.view === 'dashboard') {
        return send(200, 'text/html; charset=utf-8', fs.readFileSync(path.join(dir, 'dashboard', 'index.html'), 'utf8'));
    }

    // 4. Front-Door Landing Page (Default /glove, /glove/landing)
    const landingPath = path.join(dir, 'dashboard', 'landing.html');
    if (fs.existsSync(landingPath)) {
        return send(200, 'text/html; charset=utf-8', fs.readFileSync(landingPath, 'utf8'));
    }

    // Fallback
    return send(200, 'text/html; charset=utf-8', fs.readFileSync(path.join(dir, 'dashboard', 'index.html'), 'utf8'));
} catch (e) {
    return send(404, 'text/plain', 'Not available yet: ' + e.message);
}
