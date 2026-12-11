// Builds one self-contained, offline HTML file of the deck: dist/html/Ethics-of-AI.html.
// Every stylesheet, script, image and the icon is inlined, so it opens with a double-click,
// no server and no internet. Neutralino-only scripts are left out (they need the app).
const fs = require('fs');
const path = require('path');

const res = path.join(__dirname, '..', 'resources');
const outDir = path.join(__dirname, '..', 'dist', 'html');
const SKIP = new Set(['js/neutralino.js', 'js/main.js']);
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.gif': 'image/gif' };

const read = (rel) => {
  const file = path.join(res, rel);
  if (!fs.existsSync(file)) { console.error(`Missing ${file}. Run \`npm install\` first.`); process.exit(1); }
  return fs.readFileSync(file);
};
const dataUri = (rel) => `data:${MIME[path.extname(rel).toLowerCase()]};base64,${read(rel).toString('base64')}`;

let html = read('index.html').toString();
html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, rel) => `<style>\n${read(rel)}\n</style>`);
html = html.replace(/<link rel="icon" href="([^"]+)">/g, (_, rel) => `<link rel="icon" href="${dataUri(rel)}">`);
html = html.replace(/\s*<!--[^>]*Neutralino[^>]*-->/g, '');
html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, rel) => (SKIP.has(rel) ? ''
  : `<script>\n${read(rel).toString().replace(/<\/script/gi, '<\\/script')}\n</script>`));
html = html.replace(/src="(assets\/[^"]+)"/g, (_, rel) => `src="${dataUri(rel)}"`);

const markup = html.replace(/<script>[\s\S]*?<\/script>|<style>[\s\S]*?<\/style>/g, '');
const left = markup.match(/(?:src|href)="(?!data:|#)[^"]+"/g);
if (left) { console.error('Still references external files:', left); process.exit(1); }

fs.mkdirSync(outDir, { recursive: true });
const out = path.join(outDir, 'Ethics-of-AI.html');
fs.writeFileSync(out, html);
console.log(`Wrote ${path.relative(process.cwd(), out)} (${(html.length / 1048576).toFixed(1)} MB, fully offline)`);
