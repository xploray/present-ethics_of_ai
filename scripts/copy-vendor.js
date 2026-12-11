// Copies runtime files of npm dependencies (reveal.js, Chart.js, GSAP) from
// node_modules into resources/vendor/, so Neutralino (documentRoot = /resources/)
// can serve them offline. Runs automatically after `npm install` (postinstall).
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const nm = path.join(root, 'node_modules');
const vendor = path.join(root, 'resources', 'vendor');

const groups = {
  reveal: {
    from: 'reveal.js/dist',
    files: ['reset.css', 'reveal.css', 'reveal.js', 'theme/black.css', 'plugin/notes.js'],
  },
  chartjs: { from: 'chart.js/dist', files: ['chart.umd.min.js'] },
  gsap: { from: 'gsap/dist', files: ['gsap.min.js', 'SplitText.min.js'] },
};

fs.rmSync(vendor, { recursive: true, force: true });
let n = 0;
for (const [name, g] of Object.entries(groups)) {
  for (const f of g.files) {
    const src = path.join(nm, g.from, f);
    const dest = path.join(vendor, name, f);
    if (!fs.existsSync(src)) {
      console.error(`Missing ${src}. Run \`npm install\` first.`);
      process.exit(1);
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
    n++;
  }
}
console.log(`Copied ${n} vendor files into resources/vendor/`);
