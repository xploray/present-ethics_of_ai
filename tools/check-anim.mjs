// Headless check that animations still run: counters reach their values, charts draw,
// auto-animate fires on the intended transitions, fragments reveal.
// Usage: node tools/check-anim.mjs <url> [width height]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const [url, W = '1280', H = '800'] = process.argv.slice(2);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9300 + Math.floor(Math.random() * 400);
const prof = fs.mkdtempSync('/tmp/deckanim-');
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`, '--hide-scrollbars', `--window-size=${W},${H}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws, id = 0; const pending = new Map();
let opened;
for (let i = 0; i < 50 && !ws; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); const p = l.find((t) => t.type === 'page'); if (p) { ws = new WebSocket(p.webSocketDebuggerUrl); opened = new Promise((r) => ws.addEventListener('open', r)); } } catch {} await sleep(200); }
await opened;
ws.addEventListener('message', (m) => { const msg = JSON.parse(m.data); if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); } });
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url }); await sleep(2500);
const results = []; const ok = (name, pass, info = '') => results.push({ name, pass, info });
// expected counter text = the text written in the HTML
await ev(`window.__exp = new Map(); document.querySelectorAll('.count').forEach((e, i) => { e.dataset.i = i; window.__exp.set(i, e.textContent); }); 1`);
const slides = await ev(`Reveal.getSlides().map((s) => ({ h: Reveal.getIndices(s).h, v: Reveal.getIndices(s).v || 0, f: s.querySelectorAll('.fragment').length, c: s.querySelectorAll('.count').length, ch: s.querySelectorAll('canvas[data-chart]').length, id: (s.querySelector('.kicker')||{}).textContent }))`);
for (const s of slides) {
  await ev(`Reveal.slide(${s.h}, ${s.v}, ${s.f ? s.f - 1 : -1})`); await sleep(3600);
  if (s.c) { const bad = await ev(`[...Reveal.getCurrentSlide().querySelectorAll('.count')].filter((e) => e.textContent !== window.__exp.get(+e.dataset.i)).map((e) => e.textContent + ' != ' + window.__exp.get(+e.dataset.i))`); ok(`counters ${s.h}-${s.v} (${s.c})`, !bad.length, bad.join('; ')); }
  if (s.ch) { const r = await ev(`[...Reveal.getCurrentSlide().querySelectorAll('canvas[data-chart]')].map((c) => { const ch = Chart.getChart(c); if (!ch) return 'no chart'; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4 * 40) if (d[i] > 0) n++; return n > 200 ? 'ok' : 'blank'; })`); ok(`chart ${s.h}-${s.v}`, r.every((x) => x === 'ok'), r.join(',')); }
}
// auto-animate on the intended transitions (core path = right arrow, deep dive = down)
async function trans(name, from, move, ids) {
  await ev(`Reveal.slide(${from[0]}, ${from[1]}, -1)`); await sleep(1800);
  await ev(`Reveal.${move}()`); await sleep(120);
  const r = await ev(`(() => { const s = [...document.querySelectorAll('.slides section')].filter((x) => /pending|running/.test(x.getAttribute('data-auto-animate') || '')); const cur = Reveal.getCurrentSlide(); return { anim: s.length, ids: ${JSON.stringify(ids)}.map((i) => !!cur.querySelector('[data-id="' + i + '"]')) }; })()`);
  ok('auto-animate ' + name, r.anim > 0 && r.ids.every(Boolean), JSON.stringify(r)); await sleep(1500);
}
const idx = (txt) => slides.find((s) => (s.id || '').includes(txt));
await trans('title → 01', [0, 0], 'right', ['kick']);
const s3 = idx('How AI learns'); await trans('03 → 03 example', [s3.h, 0], 'down', ['h3', 'datagrid']);
const s16 = slides.find((s) => (s.id || '').includes('Quantum computers and RSA') && s.v === 0);
await trans('16a → 16b (lock)', [s16.h, 0], 'right', ['lock']);
await trans('16b → 17a (lock morph)', [s16.h + 1, 0], 'right', ['lock']);
// fragments reveal one at a time
const f = await ev(`(() => { Reveal.slide(${idx('What is AI ethics?').h}, 0, -1); return Reveal.getCurrentSlide().querySelectorAll('.fragment.visible').length; })()`);
await sleep(500); await ev(`Reveal.nextFragment()`); await sleep(400);
const f2 = await ev(`Reveal.getCurrentSlide().querySelectorAll('.fragment.visible').length`);
ok('fragment build on 01', f === 0 && f2 > 0, `${f} -> ${f2}`);
// core path length
const core = await ev(`(() => { Reveal.slide(0, 0); let n = 1, g = 0; while (g++ < 100) { const b = Reveal.getIndices(); Reveal.right(); const a = Reveal.getIndices(); if (a.h === b.h) break; n++; } return n; })()`);
for (const r of results) console.log((r.pass ? 'PASS ' : 'FAIL ') + r.name + (r.pass ? '' : '  ' + r.info));
console.log(`${results.filter((r) => r.pass).length}/${results.length} passed; core path (right arrow only) = ${core} slides`);
ws.close(); chrome.kill(); try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
process.exit(0);
