// Exports the offline HTML deck (dist/html/Ethics-of-AI.html) to dist/Ethics-of-AI.pptx and dist/Ethics-of-AI-Slides.pdf.
// PDF: one page per slide in its final state (every click shown), no animations.
// Headless Chrome runs with the network switched off (proves the deck is offline), captures every
// slide and every click state as a 1920x1080 image, and each becomes one PowerPoint slide with the
// matching part of the speaker notes. Clicking through the .pptx follows the same steps as the live deck.
// shortcut: slides are pictures (animations become still frames); rebuild natively only if editing in PowerPoint is needed.
// Usage: node tools/export-pptx.mjs
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import pptxgen from 'pptxgenjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const htmlFile = path.join(root, 'dist', 'html', 'Ethics-of-AI.html');
const outFile = path.join(root, 'dist', 'Ethics-of-AI.pptx');
const pdfFile = path.join(root, 'dist', 'Ethics-of-AI-Slides.pdf');
if (!fs.existsSync(htmlFile)) { console.error('Run `npm run build:html` first.'); process.exit(1); }

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const port = 9700 + Math.floor(Math.random() * 200);
const prof = fs.mkdtempSync('/tmp/deckpptx-');
const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${prof}`,
  '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let ws; let id = 0; const pending = new Map(); const failed = [];
async function connect() {
  for (let i = 0; i < 50 && !ws; i++) {
    try {
      const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === 'page');
      if (page) ws = new WebSocket(page.webSocketDebuggerUrl);
    } catch {}
    if (!ws) await sleep(200);
  }
  await new Promise((r) => ws.addEventListener('open', r));
  ws.addEventListener('message', (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Network.loadingFailed') failed.push(msg.params.errorText);
    if (msg.method === 'Network.requestWillBeSent' && !/^(data|file|about|blob):/.test(msg.params.request.url)) failed.push(msg.params.request.url);
  });
}
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const evaluate = async (expr) => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
const shot = async () => Buffer.from((await send('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).result.data, 'base64');

try {
  await connect();
  await send('Network.enable');
  await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await send('Page.navigate', { url: `file://${htmlFile}` });
  for (let i = 0; i < 100 && !(await evaluate('!!(window.Reveal && Reveal.isReady())')); i++) await sleep(100);
  await evaluate(`Reveal.configure({ margin: 0, controls: false, progress: false, slideNumber: false, transition: 'none', backgroundTransition: 'none', hash: false })`);

  const slides = await evaluate(`Reveal.getSlides().map((s) => ({
    notes: (s.querySelector('aside.notes') || {}).textContent || '',
    slow: !!s.querySelector('canvas[data-trail], canvas[data-bias]'),
  }))`);
  const pres = new pptxgen();
  pres.layout = 'LAYOUT_16x9';
  pres.title = 'Ethics of AI';
  pres.author = 'Logic Legends, PVKK Degree College';

  let count = 0;
  const finals = []; // last click state of each slide, for the PDF
  for (let h = 0; h < slides.length; h++) {
    const wait = slides[h].slow ? 6000 : 3500; // let entrances, counters and canvas scenes settle
    await evaluate(`Reveal.slide(${h}, 0, -1)`);
    const shots = [];
    do { await sleep(wait); shots.push(await shot()); } while (await evaluate('Reveal.nextFragment()'));
    // One notes part per click; extra parts (e.g. "[click]" mentioned in how-to text) stay with the last step.
    const parts = slides[h].notes.trim().split(/\[click\](?! in the notes)/);
    while (parts.length > shots.length) { const tail = parts.pop(); parts[parts.length - 1] += ' ' + tail; }
    finals.push(shots[shots.length - 1]);
    shots.forEach((img, step) => {
      const s = pres.addSlide();
      s.background = { color: '121212' };
      s.addImage({ data: 'image/jpeg;base64,' + img.toString('base64'), x: 0, y: 0, w: 10, h: 5.625, altText: `Slide ${h + 1}, step ${step + 1}` });
      const head = shots.length > 1 ? `Slide ${h + 1} · step ${step + 1} of ${shots.length}\n\n` : `Slide ${h + 1}\n\n`;
      s.addNotes(head + (parts[step] || '').replace(/^\s*SAY:\s*/m, '').trim());
      count++;
    });
    process.stdout.write(`\rslide ${h + 1}/${slides.length}, ${count} PowerPoint slides`);
  }
  if (failed.length) { console.error('\nNetwork requests attempted (deck is not offline):', failed); process.exitCode = 1; }
  await pres.writeFile({ fileName: outFile });
  // Folder entries in the zip can stop cloud services (OneDrive, SharePoint) from opening the file.
  spawnSync('zip', ['-dq', outFile, '*/']);
  // PDF: one 16:9 page per slide, final state, printed by the same offline Chrome.
  const pages = finals.map((b) => `<img src="data:image/jpeg;base64,${b.toString('base64')}">`).join('');
  const tmpHtml = path.join(prof, 'slides.html');
  fs.writeFileSync(tmpHtml, `<!DOCTYPE html><style>@page{size:13.333in 7.5in;margin:0}body{margin:0;background:#121212}
img{display:block;width:13.333in;height:7.5in;break-after:page}</style>${pages}`);
  await send('Page.navigate', { url: `file://${tmpHtml}` });
  await sleep(1500);
  const pdf = await send('Page.printToPDF', { paperWidth: 13.333, paperHeight: 7.5, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0, printBackground: true, preferCSSPageSize: true });
  fs.writeFileSync(pdfFile, Buffer.from(pdf.result.data, 'base64'));
  console.log(`\nWrote ${path.relative(process.cwd(), pdfFile)} (${finals.length} pages, ${(fs.statSync(pdfFile).size / 1048576).toFixed(1)} MB)`);
  console.log(`Wrote ${path.relative(process.cwd(), outFile)} (${count} slides, ${(fs.statSync(outFile).size / 1048576).toFixed(1)} MB). Network requests: ${failed.length}`);
} finally {
  chrome.kill();
  fs.rmSync(prof, { recursive: true, force: true });
}
