// Output
// Turns one prediction into the final word and sends that same text to the LCD and
// the laptop speaker, so what is shown and what is spoken always match.
//
// In:  {topic:'prediction'} from Dataset & Model, {topic:'cmd'} from dashboard
// Out 1: LCD line -> Serial Manager   Out 2: text -> Speaker   Out 3: dashboard events

const FILE = path.join(env.get('GLOVE_DIR'), 'data', 'output.json');
const DEFAULTS = {
    speak: true,
    lcd: true,
    minConfidence: 0.55,
    speakUnknown: false,
    mode: 'sentence',
    sentencePauseMs: 2800,
    interWordPauseMs: 1100,
    signStableMs: 350,
    browserSpeak: true
};

let cfg = context.get('cfg');
if (!cfg) {
    let saved = {};
    try { saved = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) { }
    cfg = Object.assign({}, DEFAULTS, saved);
    context.set('cfg', cfg);
}

function settingsEvent() {
    return { topic: 'outputSettings', payload: cfg };
}

function formatLcdSentence(text) {
    const s = String(text || '').trim();
    if (s.length <= 16) return s;
    let splitIdx = 16;
    const spaceIdx = s.lastIndexOf(' ', 16);
    if (spaceIdx > 0) splitIdx = spaceIdx;
    const l1 = s.substring(0, splitIdx).trim();
    const l2 = s.substring(splitIdx).trim().substring(0, 16);
    return l1 + '|' + l2;
}

if (msg.topic === 'prediction') {
    const p = msg.payload;
    const confident = p.confidence === null || p.confidence >= cfg.minConfidence;
    const text = p.known && confident ? p.label : 'Unknown';
    const isUnknown = text === 'Unknown';

    // In word mode, immediately send to LCD and laptop speaker.
    // In sentence mode, defer speech/LCD until sentence is finalized by dashboard.
    const isWordMode = cfg.mode === 'word';
    const lcd = (cfg.lcd && isWordMode) ? { topic: 'write', payload: 'W,' + formatLcdSentence(text) } : null;
    const speak = (cfg.speak && !cfg.browserSpeak && isWordMode && (!isUnknown || cfg.speakUnknown))
        ? { topic: 'say', payload: isUnknown ? 'Unknown gesture' : text } : null;

    const ui = {
        topic: 'output',
        payload: Object.assign({}, p, { text, spoken: !!speak, lcdSent: !!lcd, at: Date.now() })
    };
    return [lcd, speak, ui];
}

if (msg.topic === 'cmd') {
    const c = msg.payload || {};
    if (c.cmd === 'outputSettings') {
        const n = c.settings || {};
        if ('speak' in n) cfg.speak = !!n.speak;
        if ('browserSpeak' in n) cfg.browserSpeak = !!n.browserSpeak;
        if ('lcd' in n) cfg.lcd = !!n.lcd;
        if ('speakUnknown' in n) cfg.speakUnknown = !!n.speakUnknown;
        if ('mode' in n) cfg.mode = n.mode === 'word' ? 'word' : 'sentence';
        if ('minConfidence' in n) {
            const v = parseFloat(n.minConfidence);
            if (isFinite(v)) cfg.minConfidence = Math.min(1, Math.max(0, v));
        }
        if ('sentencePauseMs' in n) {
            const v = parseInt(n.sentencePauseMs, 10);
            if (isFinite(v)) cfg.sentencePauseMs = Math.min(6000, Math.max(1500, v));
        }
        if ('interWordPauseMs' in n) {
            const v = parseInt(n.interWordPauseMs, 10);
            if (isFinite(v)) cfg.interWordPauseMs = Math.min(2500, Math.max(500, v));
        }
        if ('signStableMs' in n) {
            const v = parseInt(n.signStableMs, 10);
            if (isFinite(v)) cfg.signStableMs = Math.min(1000, Math.max(0, v));
        }
        try { fs.writeFileSync(FILE, JSON.stringify(cfg, null, 2)); } catch (e) { }
        return [null, null, settingsEvent()];
    }
    if (c.cmd === 'updateLcd') {
        const lcdRaw = String(c.lcdText || c.text || '').trim();
        if (!lcdRaw || !cfg.lcd) return null;
        const lcdText = formatLcdSentence(lcdRaw);
        return [{ topic: 'write', payload: 'W,' + lcdText }, null, null];
    }
    if (c.cmd === 'testOutput') {
        const text = String(c.text || 'Hello').trim();
        const lcdText = formatLcdSentence(text);
        const doSpeak = cfg.speak && !c.skipSpeak;
        return [
            cfg.lcd ? { topic: 'write', payload: 'W,' + lcdText } : null,
            doSpeak ? { topic: 'say', payload: text } : null,
            { topic: 'output', payload: { text, label: text, known: true, confidence: 1.0, source: 'test', spoken: doSpeak, lcdSent: cfg.lcd, at: Date.now() } }
        ];
    }
    if (c.cmd === 'speakSentence' || c.cmd === 'say') {
        const text = String(c.text || '').trim();
        if (!text) return null;
        // Hardware 16x2 HD44780 LCD is ASCII-only; prefer explicit ASCII lcdText when UI is in Arabic
        const lcdRaw = String(c.lcdText || text).trim();
        const lcdText = formatLcdSentence(lcdRaw);
        const lcd = cfg.lcd ? { topic: 'write', payload: 'W,' + lcdText } : null;
        const speak = (cfg.speak && !c.skipSpeak) ? { topic: 'say', payload: text } : null;
        const ui = {
            topic: 'output',
            payload: {
                text,
                label: text,
                known: true,
                confidence: 1.0,
                source: 'sentence',
                spoken: !!speak || !!c.skipSpeak,
                lcdSent: !!lcd,
                at: Date.now()
            }
        };
        return [lcd, speak, ui];
    }
    if (c.cmd === 'status') return [null, null, settingsEvent()];
}
return null;
