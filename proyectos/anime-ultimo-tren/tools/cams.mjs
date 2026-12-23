// usage: node tools/cams.mjs outPrefix "t1,t2,..." [W] [H] [query]   — stills by trailer time (skill: testing.md)
import { createRequire } from 'module';
import fs from 'fs';
import path from 'path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const sharp = require('sharp');
const root = path.resolve(import.meta.dirname, '..');
const [out, list, W = '1260', H = '540', extra = ''] = process.argv.slice(2);
const times = list.split(',').map(Number);
const browser = await chromium.launch({ args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +W, height: Math.round(+W * 9 / 16) }, deviceScaleFactor: 1 });
const logs = [];
page.on('console', (m) => { const t = m.text(); if (!/GPU stall|Automatic fallback|ReadPixels/.test(t)) logs.push('[' + m.type() + '] ' + t.slice(0, 900)); });
page.on('pageerror', (e) => logs.push('[pageerror] ' + e.message));
const types = { html: 'text/html', js: 'text/javascript' };
await page.route('http://app.local/**', (r) => { let f = new URL(r.request().url()).pathname.slice(1) || 'index.html'; const p = path.join(root, f); if (!fs.existsSync(p)) return r.fulfill({ status: 404 }); r.fulfill({ contentType: types[f.split('.').pop()] || 'application/octet-stream', body: fs.readFileSync(p) }); });
await page.route('https://cdn.jsdelivr.net/npm/three@0.188.0/**', (r) => { const f = r.request().url().split('three@0.188.0/')[1]; r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(root, 'node_modules/three', f)) }); });
const t0 = Date.now();
await page.goto('http://app.local/index.html?step=1&' + extra);
try { await page.waitForFunction('window.__shotReady || window.__shotError', null, { timeout: 600000 }); } catch (e) { console.log(logs.join('\n')); throw e; }
const err = await page.evaluate('window.__shotError || null'); if (err) { console.log('[shotError] ' + err); console.log(logs.join('\n')); process.exit(1); }
await page.evaluate(() => { document.getElementById('start').hidden = true; });
console.log('ready in', ((Date.now() - t0) / 1000).toFixed(1) + 's');
const files = [];
for (const t of times) {
  await page.evaluate((t) => { window.__seek(t); window.__step(); }, t);
  const f = `${out}_${String(t).replace('.', '_')}.png`;
  await page.locator('#frame').screenshot({ path: f, timeout: 180000 });
  files.push([f, 't=' + t]);
}
console.log('done in', ((Date.now() - t0) / 1000).toFixed(1) + 's');
console.log(logs.slice(0, 25).join('\n'));
await browser.close();
const cols = Math.min(3, files.length), tw = 640, th = Math.round(tw * 9 / 21), rows = Math.ceil(files.length / cols), comps = [];
for (let i = 0; i < files.length; i++) {
  const label = Buffer.from(`<svg width="${tw}" height="22"><rect width="100%" height="100%" fill="#000"/><text x="6" y="16" font-family="monospace" font-size="14" fill="#fff">${files[i][1]}</text></svg>`);
  comps.push({ input: await sharp(files[i][0]).resize(tw, th).toBuffer(), left: (i % cols) * tw, top: Math.floor(i / cols) * (th + 22) + 22 });
  comps.push({ input: label, left: (i % cols) * tw, top: Math.floor(i / cols) * (th + 22) });
}
await sharp({ create: { width: cols * tw, height: rows * (th + 22), channels: 3, background: '#000' } }).composite(comps).jpeg({ quality: 88 }).toFile(out + '_sheet.jpg');
