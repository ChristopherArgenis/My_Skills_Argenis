// Render the score headless and print levels per 2 s window: RMS (dBFS), peak, and the share of energy above 3 kHz.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const root = path.resolve(import.meta.dirname, '..');
const b = await chromium.launch({ args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage();
await p.route('http://app.local/**', (r) => { const f = new URL(r.request().url()).pathname.slice(1); r.fulfill({ contentType: f.endsWith('.js') ? 'text/javascript' : 'text/html', body: fs.existsSync(path.join(root, f)) ? fs.readFileSync(path.join(root, f)) : fs.readFileSync(path.join(root, 'index.html'), 'utf8').replace(/<body>[\s\S]*<\/body>/, '<body></body>') }); });
await p.route('https://cdn.jsdelivr.net/npm/three@0.188.0/**', (r) => { const f = r.request().url().split('three@0.188.0/')[1]; r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(root, 'node_modules/three', f)) }); });
await p.goto('http://app.local/blank.html');
const out = await p.evaluate(async () => {
  const { renderScore } = await import('/src/music.js');
  const t0 = performance.now(); const buf = await renderScore(); const ms = performance.now() - t0;
  const d = buf.getChannelData(0), sr = buf.sampleRate, rows = [];
  for (let s = 0; s < buf.duration; s += 2) {
    let e = 0, hp = 0, pk = 0, prev = 0, i0 = Math.floor(s * sr), i1 = Math.min(d.length, Math.floor((s + 2) * sr));
    for (let i = i0; i < i1; i++) { const x = d[i]; e += x * x; pk = Math.max(pk, Math.abs(x)); const h = x - prev; prev = x; hp += h * h; }
    const n = i1 - i0; rows.push([s, (10 * Math.log10(e / n + 1e-12)).toFixed(1), pk.toFixed(2), (hp / (e + 1e-9) / 4).toFixed(3)]);
  }
  // write a 16-bit WAV for the user to listen to
  const L = buf.getChannelData(0), R = buf.getChannelData(1), N = L.length, ab = new ArrayBuffer(44 + N * 4), v = new DataView(ab);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + N * 4, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true); v.setUint32(24, sr, true); v.setUint32(28, sr * 4, true); v.setUint16(32, 4, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, N * 4, true);
  for (let i = 0; i < N; i++) { v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
  let bin = ''; const u8 = new Uint8Array(ab); for (let i = 0; i < u8.length; i += 0x8000) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return { ms, dur: buf.duration, rows, wav: btoa(bin) };
});
fs.writeFileSync(process.argv[2] || '/tmp/score.wav', Buffer.from(out.wav, 'base64'));
console.log('rendered in', out.ms.toFixed(0), 'ms, duration', out.dur.toFixed(1), 's');
console.log('t   rms_dB  peak  hf_share'); for (const r of out.rows) console.log(r.join('  '));
await b.close();
