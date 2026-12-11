// Headless check of every slide: console errors, failed requests, overflow, images.
// Usage: node tools/check-deck.mjs <url> <width> <height> <outDir> [shots=all|final|none]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [url, W, H, outDir, shots = 'final'] = process.argv.slice(2);
const width = +W, height = +H;
fs.mkdirSync(outDir, { recursive: true });
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9300 + Math.floor(Math.random() * 400);
const prof = fs.mkdtempSync('/tmp/deckchk-');
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`,
  '--hide-scrollbars', '--force-device-scale-factor=1', `--window-size=${width},${height}`, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let ws, id = 0; const pending = new Map(); const events = [];
async function connect() {
  for (let i = 0; i < 50; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); break; }
    } catch {}
    await sleep(200);
  }
  await new Promise((r) => ws.addEventListener('open', r));
  ws.addEventListener('message', (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); } else events.push(msg);
  });
}
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  return r.result?.result?.value;
};
async function shot(file) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(outDir, file), Buffer.from(r.result.data, 'base64'));
}

const CHECK = `(() => {
  const s = Reveal.getCurrentSlide(); const f = s.querySelector(':scope > .frame');
  const fr = f.getBoundingClientRect(); const k = fr.width / 1280; const issues = [];
  const rel = (r) => ({ l: (r.left - fr.left) / k, r: (r.right - fr.left) / k, t: (r.top - fr.top) / k, b: (r.bottom - fr.top) / k, w: r.width / k, h: r.height / k });
  const name = (el) => (el.className && el.className.baseVal === undefined ? '.' + String(el.className).trim().split(/\\s+/).join('.') : el.tagName) + ' "' + (el.textContent || '').trim().slice(0, 40) + '"';
  const visible = (el) => { const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const hero = f.classList.contains('hero');
  const m = { hero };
  const q = (sel) => f.querySelector(':scope > ' + sel);
  const kk = q('.head .kicker'), h2 = q('.head h2'), body = q('.body'), src = q('.src'), hint = q('.hint');
  // ---- 1. nothing outside the frame, nothing clipped
  for (const el of f.querySelectorAll('*')) {
    if (el.closest('aside.notes') || el.closest('.bg-canvas') || el.closest('svg') && el.tagName !== 'svg') continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const o = { l: (fr.left - r.left) / k, r: (r.right - fr.right) / k, t: (fr.top - r.top) / k, b: (r.bottom - fr.bottom) / k };
    const mx = Math.max(o.l, o.r, o.t, o.b);
    if (mx > 3 && !el.closest('.orbit .ring')) issues.push('outside frame by ' + mx.toFixed(0) + 'px: ' + name(el));
    if ((el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2) && /hidden|clip/.test(cs.overflow) && !el.matches('.rsa-num, .ripple, .ink, .fig, .meter, .b, .pipe-arrow, .orbit, .word-mask, .topics figure'))
      issues.push('clipped content: ' + name(el));
  }
  // ---- 2. layout-system measurements
  if (kk) { const r = rel(kk.getBoundingClientRect()); m.kickerTop = r.t; m.kickerLeft = r.l; }
  if (h2 && !hero) {
    const r = rel(h2.getBoundingClientRect()); m.titleTop = r.t; m.titleLeft = r.l; m.titleH = r.h; m.titleFont = parseFloat(getComputedStyle(h2).fontSize);
    if (r.h > 62) issues.push('title wraps to ' + Math.round(r.h / 57) + ' lines');
    if (h2.scrollWidth > h2.clientWidth + 1) issues.push('title wider than its box');
  }
  if (src) { const r = rel(src.getBoundingClientRect()); m.srcLeft = r.l; m.srcBottomGap = 720 - r.b; m.srcFont = parseFloat(getComputedStyle(src).fontSize); m.srcLines = Math.round(r.h / (m.srcFont * 1.35)); m.srcTop = r.t; }
  if (hint) { const r = rel(hint.getBoundingClientRect()); m.hintLeft = r.l; m.hintTop = r.t; }
  if (body && !hero) {
    const br = rel(body.getBoundingClientRect()); m.bodyTop = br.t; m.bodyBottom = br.b;
    const kids = [...body.children].filter(visible).map((c) => rel(c.getBoundingClientRect()));
    if (kids.length) {
      m.contentTop = Math.min(...kids.map((r) => r.t)); m.contentBottom = Math.max(...kids.map((r) => r.b));
      m.centreOffset = (m.contentTop + m.contentBottom) / 2 - (br.t + br.b) / 2;
      m.contentH = m.contentBottom - m.contentTop;
      if (m.contentTop < br.t - 2) issues.push('content above body zone by ' + (br.t - m.contentTop).toFixed(0) + 'px');
      if (m.contentBottom > br.b + 2) issues.push('content below body zone by ' + (m.contentBottom - br.b).toFixed(0) + 'px');
    }
    const lim = hint ? m.hintTop : src ? m.srcTop : 720;
    if (m.contentBottom > lim - 2) issues.push('content overlaps source/hint by ' + (m.contentBottom - lim).toFixed(0) + 'px');
    // side margins (80px) for everything in the body
    let minL = 1e9, maxR = -1e9;
    for (const el of body.querySelectorAll('*')) { if (el.closest('svg') && el.tagName !== 'svg' || el.closest('.orbit .ring') || !visible(el)) continue; const r = rel(el.getBoundingClientRect()); minL = Math.min(minL, r.l); maxR = Math.max(maxR, r.r); }
    m.minL = minL; m.maxR = maxR;
    if (minL < 78 || maxR > 1202) issues.push('breaks 80px side margin: left ' + minL.toFixed(0) + ', right ' + maxR.toFixed(0));
  }
  if (src) { const t = m.srcTop; if (hint && t < m.hintTop + 20 - 1) issues.push('source overlaps hint'); if (m.srcLines > 2) issues.push('source runs to ' + m.srcLines + ' lines'); }
  // ---- 3. equal cards in a row / column
  const eq = [];
  for (const p of f.querySelectorAll('.cols-2, .cols-3, .cols-4, .principles, .g12, .stack')) {
    const kids = [...p.children].filter((c) => c.matches('.card, .principle, .ripple') && visible(c)).map((c) => ({ c, r: rel(c.getBoundingClientRect()) }));
    if (kids.length < 2) continue;
    const rows = {}; for (const x of kids) (rows[Math.round(x.r.t / 20)] ||= []).push(x);
    for (const row of Object.values(rows)) if (row.length > 1) {
      const dh = Math.max(...row.map((x) => x.r.h)) - Math.min(...row.map((x) => x.r.h)); const dw = Math.max(...row.map((x) => x.r.w)) - Math.min(...row.map((x) => x.r.w));
      eq.push({ n: row.length, dh, dw }); if (dh > 2 || dw > 2) issues.push('unequal cards in a row: height diff ' + dh.toFixed(0) + 'px, width diff ' + dw.toFixed(0) + 'px');
    }
    // stacked cards (one per row): require equal widths and heights too
    const stacked = kids.filter((x) => Object.values(rows).find((r) => r.includes(x)).length === 1);
    if (stacked.length > 1 && p.matches('.stack')) { const dh = Math.max(...stacked.map((x) => x.r.h)) - Math.min(...stacked.map((x) => x.r.h)); if (dh > 2) issues.push('stacked cards differ in height by ' + dh.toFixed(0) + 'px'); eq.push({ n: stacked.length, dh, dw: 0, stacked: true }); }
  }
  m.eq = eq.length;
  const imgs = [...f.querySelectorAll('img')].filter((i) => !i.complete || !i.naturalWidth).map((i) => 'image not loaded: ' + i.getAttribute('src'));
  return { issues: issues.concat(imgs), m };
})()`;

(async () => {
  await connect();
  await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  await sleep(2500);
  const slides = await evaluate(`Reveal.getSlides().map(s => ({h: Reveal.getIndices(s).h, v: Reveal.getIndices(s).v || 0, frags: s.querySelectorAll('.fragment').length, title: (s.querySelector('.kicker')||s.querySelector('h1,h2'))?.textContent.trim().slice(0,50)}))`);
  const report = { width, height, slides: [] };
  for (const s of slides) {
    const tag = `${String(s.h).padStart(2, '0')}-${s.v}`;
    if (shots === 'all' && s.frags) {
      await evaluate(`Reveal.slide(${s.h}, ${s.v}, -1)`); await sleep(2600);
      await shot(`${tag}-a-start.png`);
    }
    await evaluate(`Reveal.slide(${s.h}, ${s.v}, ${s.frags ? s.frags - 1 : -1})`);
    await sleep(3200);
    const { issues, m } = await evaluate(CHECK);
    if (shots !== 'none') await shot(`${tag}-b-final.png`);
    report.slides.push({ slide: tag, title: s.title, issues, m });
  }
  const errors = events.filter((e) => (e.method === 'Runtime.exceptionThrown' && !/neutralino\.js/.test(JSON.stringify(e.params))) || (!/neutralino\.js|NL_TOKEN|connectToken/.test(JSON.stringify(e.params)) && e.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(e.params.type)) || (e.method === 'Log.entryAdded' && ['error', 'warning'].includes(e.params.entry.level)) || e.method === 'Network.loadingFailed' || (e.method === 'Network.responseReceived' && e.params.response.status >= 400))
    .map((e) => e.method + ': ' + JSON.stringify(e.params.exceptionDetails?.exception?.description || e.params.args?.map((a) => a.value || a.description) || e.params.entry?.text || e.params.errorText || e.params.response?.url).slice(0, 300));
  report.errors = errors;
  // alignment summary across all slides with the standard head/body/foot
  const std = report.slides.filter((x) => !x.m.hero);
  const spread = (key) => { const v = std.map((x) => x.m[key]).filter((n) => typeof n === 'number'); return v.length ? { min: +Math.min(...v).toFixed(1), max: +Math.max(...v).toFixed(1), n: v.length } : null; };
  report.alignment = { standardSlides: std.length, heroSlides: report.slides.length - std.length };
  for (const key of ['kickerTop', 'kickerLeft', 'titleTop', 'titleLeft', 'titleH', 'titleFont', 'bodyTop', 'bodyBottom', 'srcLeft', 'srcBottomGap', 'srcFont', 'hintLeft', 'hintTop', 'centreOffset', 'minL', 'maxR']) report.alignment[key] = spread(key);
  report.alignment.cardRowsChecked = report.slides.reduce((a, x) => a + (x.m.eq || 0), 0);
  fs.writeFileSync(path.join(outDir, `report-${width}x${height}.json`), JSON.stringify(report, null, 2));
  const bad = report.slides.filter((x) => x.issues.length);
  console.log(`${width}x${height}: ${slides.length} slides, ${bad.length} with layout issues, ${errors.length} console/network errors`);
  for (const b of bad) console.log('  ' + b.slide + ' ' + b.title + '\n    - ' + b.issues.slice(0, 6).join('\n    - '));
  for (const e of errors.slice(0, 15)) console.log('  ERR ' + e);
  console.log('alignment ' + JSON.stringify(report.alignment));
  ws.close(); chrome.kill(); try { fs.rmSync(prof, { recursive: true, force: true }); } catch {}
  process.exit(0);
})().catch((e) => { console.error(e); chrome.kill(); process.exit(1); });
