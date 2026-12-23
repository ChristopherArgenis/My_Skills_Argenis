// Load the page as a viewer would, press play, let it run, report errors and the clock.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path';
const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const root = path.resolve(import.meta.dirname, '..');
const b = await chromium.launch({ args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
const p = await b.newPage({ viewport: { width: +(process.argv[3] || 1000), height: +(process.argv[4] || 563) } });
const logs = []; p.on('console', (m) => { if (!/GPU stall|fallback|ReadPixels/.test(m.text())) logs.push(m.type() + ': ' + m.text().slice(0, 300)); }); p.on('pageerror', (e) => logs.push('pageerror: ' + e.message));
const ct = { html: 'text/html', js: 'text/javascript', mp3: 'audio/mpeg' };
await p.route('http://app.local/**', (r) => { const f = new URL(r.request().url()).pathname.slice(1) || 'index.html'; const fp = path.join(root, f); if (!fs.existsSync(fp)) return r.fulfill({ status: 404 }); r.fulfill({ contentType: ct[f.split('.').pop()], body: fs.readFileSync(fp) }); });
await p.route('https://cdn.jsdelivr.net/npm/three@0.188.0/**', (r) => { const f = r.request().url().split('three@0.188.0/')[1]; r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(root, 'node_modules/three', f)) }); });
await p.goto('http://app.local/index.html' + (process.argv[5] || ''));
await p.waitForTimeout(8000);
await p.screenshot({ path: process.argv[2] + '_start.png' });
await p.click(process.env.SILENT ? '#bSilent' : '#bStart'); const w0 = Date.now();
await p.waitForTimeout(12000);
const el = (Date.now() - w0) / 1000; const st = await p.evaluate(() => ({ wall: 0, sound: document.getElementById('bSound').textContent, load: document.getElementById('load').textContent, prog: document.getElementById('prog').style.transform }));
await p.screenshot({ path: process.argv[2] + '_play.png' });
console.log('elapsed', el.toFixed(1), 'T', (parseFloat(st.prog.slice(7)) * 54).toFixed(1), JSON.stringify(st)); console.log(logs.join('\n'));
await b.close();
