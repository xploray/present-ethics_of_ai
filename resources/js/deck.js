/* Ethics of AI deck: reveal.js setup plus all slide animations.
   Libraries (vendored, offline): reveal.js, GSAP, Chart.js. */
(function () {
  'use strict';

  const COLORS = {
    accent: '#ff8a3d', accent2: '#ffb067', blue: '#4da3ff', red: '#ff5a4e',
    green: '#3ddc97', violet: '#a78bfa', muted: '#7d7d7d', grid: 'rgba(255,255,255,.08)',
  };
  const $$ = (root, sel) => Array.from(root.querySelectorAll(sel));
  const hiddenByFragment = (el) => {
    const f = el.closest('.fragment');
    return f && !f.classList.contains('visible');
  };

  /* ------------------------------------------------------------ Chart.js */
  Chart.defaults.color = '#cfcfcf';
  Chart.defaults.font.family = '"Source Sans Pro", Helvetica, sans-serif';
  Chart.defaults.font.size = 18;
  Chart.defaults.devicePixelRatio = Math.max(2, window.devicePixelRatio || 1);

  // Draws each bar's value at its (animated) tip.
  const valueLabels = {
    id: 'valueLabels',
    afterDatasetsDraw(chart, _args, opts) {
      if (!opts || !opts.formatter) return;
      const { ctx } = chart;
      const horizontal = chart.options.indexAxis === 'y';
      ctx.save();
      ctx.font = `600 ${opts.size || 20}px "Source Sans Pro", Helvetica, sans-serif`;
      ctx.fillStyle = opts.color || '#fff';
      chart.data.datasets.forEach((ds, di) => {
        const meta = chart.getDatasetMeta(di);
        if (meta.hidden) return;
        meta.data.forEach((bar, i) => {
          const text = opts.formatter(ds.data[i], i, di);
          if (horizontal) {
            ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
            ctx.fillText(text, bar.x + 10, bar.y);
          } else {
            ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
            ctx.fillText(text, bar.x, bar.y - 8);
          }
        });
      });
      ctx.restore();
    },
  };
  Chart.register(valueLabels);

  const stagger = (ctx) => (ctx.type === 'data' && ctx.mode === 'default'
    ? ctx.dataIndex * 220 + ctx.datasetIndex * 120 : 0);

  const baseOptions = (extra) => Object.assign({
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 1500, easing: 'easeOutQuart', delay: stagger },
    plugins: { legend: { display: false }, tooltip: { enabled: false } },
    layout: { padding: { top: 30, right: 90 } },
  }, extra);

  const pct = (v) => `${v}%`;
  const CHARTS = {
    gender: () => ({
      type: 'bar',
      data: {
        labels: ['Darker-skinned women', 'Darker-skinned men', 'Lighter-skinned women', 'Lighter-skinned men'],
        datasets: [{ data: [34.7, 12.0, 7.1, 0.3], borderRadius: 8, barThickness: 34,
          backgroundColor: [COLORS.red, COLORS.accent2, COLORS.accent2, COLORS.blue] }],
      },
      options: baseOptions({
        indexAxis: 'y',
        scales: {
          x: { min: 0, max: 40, grid: { color: COLORS.grid }, ticks: { callback: pct } },
          y: { grid: { display: false } },
        },
        plugins: { legend: { display: false }, tooltip: { enabled: false }, valueLabels: { formatter: pct } },
      }),
    }),
    compas: () => ({
      type: 'bar',
      data: {
        labels: [['Labelled higher risk,', 'did NOT reoffend'], ['Labelled lower risk,', 'DID reoffend']],
        datasets: [
          { label: 'White defendants', data: [23.5, 47.7], backgroundColor: COLORS.blue, borderRadius: 8 },
          { label: 'Black defendants', data: [44.9, 28.0], backgroundColor: COLORS.accent, borderRadius: 8 },
        ],
      },
      options: baseOptions({
        layout: { padding: { top: 34, right: 10 } },
        scales: { y: { min: 0, max: 60, grid: { color: COLORS.grid }, ticks: { callback: pct } }, x: { grid: { display: false } } },
        plugins: { legend: { display: true, position: 'bottom', labels: { boxWidth: 18, padding: 18 } }, tooltip: { enabled: false }, valueLabels: { formatter: pct } },
      }),
    }),
    fairness: () => ({
      type: 'bar',
      data: {
        labels: ['Correct predictions', ['Wrongly labelled', 'higher risk']],
        datasets: [
          { label: 'White defendants', data: [59, 23.5], backgroundColor: COLORS.blue, borderRadius: 8 },
          { label: 'Black defendants', data: [63, 44.9], backgroundColor: COLORS.accent, borderRadius: 8 },
        ],
      },
      options: baseOptions({
        layout: { padding: { top: 34, right: 10 } },
        scales: { y: { min: 0, max: 80, grid: { color: COLORS.grid }, ticks: { callback: pct } }, x: { grid: { display: false } } },
        plugins: { legend: { display: true, position: 'bottom', labels: { boxWidth: 18, padding: 18 } }, tooltip: { enabled: false }, valueLabels: { formatter: pct } },
      }),
    }),
    jobs: () => ({
      type: 'bar',
      data: {
        labels: ['Created', 'Displaced', 'Net change'],
        datasets: [{ data: [170, 92, 78], borderRadius: 10, backgroundColor: [COLORS.green, COLORS.red, COLORS.accent] }],
      },
      options: baseOptions({
        layout: { padding: { top: 34, right: 10 } },
        scales: { y: { min: 0, max: 200, grid: { color: COLORS.grid }, ticks: { callback: (v) => `${v}M` } }, x: { grid: { display: false } } },
        plugins: { legend: { display: false }, tooltip: { enabled: false }, valueLabels: { formatter: (v, i) => (i === 1 ? `−${v}M` : `+${v}M`) } },
      }),
    }),
    energy: () => ({
      type: 'bar',
      data: {
        labels: ['2024', '2030 (projected)'],
        datasets: [{ data: [415, 945], borderRadius: 10, barPercentage: .6, backgroundColor: [COLORS.blue, COLORS.accent] }],
      },
      options: baseOptions({
        layout: { padding: { top: 34, right: 10 } },
        scales: { y: { min: 0, max: 1100, grid: { color: COLORS.grid }, title: { display: true, text: 'TWh per year' } }, x: { grid: { display: false } } },
        plugins: { legend: { display: false }, tooltip: { enabled: false }, valueLabels: { formatter: (v) => `${v} TWh` } },
      }),
    }),
    qubits: () => {
      const shown = ['1 billion', '20 million', '< 1 million', '100,000', '10,000'];
      const ticks = { 1e3: '1K', 1e4: '10K', 1e5: '100K', 1e6: '1M', 1e7: '10M', 1e8: '100M', 1e9: '1B' };
      return {
        type: 'bar',
        data: {
          labels: ['2012 estimate', '2019 (Google)', '2025 (Google)', 'Feb 2026', 'Latest (Oratomic)'],
          datasets: [{ data: [1e9, 2e7, 1e6, 1e5, 1e4], borderRadius: 8, barThickness: 34,
            backgroundColor: [COLORS.blue, COLORS.blue, COLORS.blue, COLORS.blue, COLORS.accent] }],
        },
        options: baseOptions({
          indexAxis: 'y',
          layout: { padding: { top: 10, right: 110 } },
          animation: { duration: 1300, easing: 'easeOutQuart', delay: (c) => (c.type === 'data' && c.mode === 'default' ? c.dataIndex * 380 : 0) },
          scales: {
            x: { type: 'logarithmic', min: 1e3, max: 3e9, grid: { color: COLORS.grid }, ticks: { callback: (v) => ticks[v] || '' } },
            y: { grid: { display: false } },
          },
          plugins: { legend: { display: false }, tooltip: { enabled: false }, valueLabels: { formatter: (_v, i) => shown[i] } },
        }),
      };
    },
  };

  const liveCharts = new Map(); // canvas -> Chart
  function startCharts(frame) {
    $$(frame, 'canvas[data-chart]').forEach((cv) => {
      if (hiddenByFragment(cv)) return;
      if (liveCharts.has(cv)) liveCharts.get(cv).destroy();
      const make = CHARTS[cv.dataset.chart];
      if (make) liveCharts.set(cv, new Chart(cv, make()));
    });
  }
  function stopCharts(frame) {
    $$(frame, 'canvas[data-chart]').forEach((cv) => {
      if (liveCharts.has(cv)) { liveCharts.get(cv).destroy(); liveCharts.delete(cv); }
    });
  }

  /* ------------------------------------------------------------ counters */
  function formatNumber(v, dec) {
    return dec > 0 ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US');
  }
  function runCounter(el, delay) {
    const to = parseFloat(el.dataset.to);
    const dec = parseInt(el.dataset.decimals || '0', 10);
    const pre = el.dataset.prefix || '';
    const suf = el.dataset.suffix || '';
    const obj = { v: parseFloat(el.dataset.from || '0') };
    gsap.killTweensOf(el._counter || {});
    el._counter = obj;
    el.textContent = pre + formatNumber(obj.v, dec) + suf;
    gsap.to(obj, {
      v: to, duration: parseFloat(el.dataset.duration || '1.8'), delay: delay || 0, ease: 'power3.out',
      onUpdate: () => { el.textContent = pre + formatNumber(obj.v, dec) + suf; },
    });
  }
  function runCounters(root, delay) {
    $$(root, '.count').forEach((el) => { if (!hiddenByFragment(el)) runCounter(el, delay); });
  }

  /* ------------------------------------------------------------ canvas loops */
  const loops = new Map(); // canvas -> {stop}
  function sizeCanvas(cv) {
    const r = cv.getBoundingClientRect();
    const scale = 2;
    const w = cv.clientWidth || r.width; const h = cv.clientHeight || r.height;
    cv.width = Math.max(1, Math.round(w * scale)); cv.height = Math.max(1, Math.round(h * scale));
    return { w: cv.width, h: cv.height, s: scale };
  }

  function ripple(cv, mode) {
    const { w, h, s } = sizeCanvas(cv);
    const ctx = cv.getContext('2d');
    const cx = w / 2; const cy = h / 2 - 10 * s;
    const pts = [];
    const rand = mulberry(mode === 'model' ? 7 : 3);
    if (mode === 'person') {
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2 + (i % 2) * 0.13;
        const r = (i % 2 ? 105 : 72) * s;
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.82, d: r });
      }
    } else {
      const R = Math.hypot(w, h) / 2;
      for (let i = 0; i < 3200; i++) {
        const a = rand() * Math.PI * 2; const r = Math.sqrt(rand()) * R;
        pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, d: r });
      }
    }
    const maxD = Math.max(...pts.map((p) => p.d));
    const t0 = performance.now();
    let raf = 0;
    const ease = (x) => 1 - Math.pow(1 - x, 3);
    const draw = (now) => {
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = mode === 'model' ? COLORS.accent : COLORS.blue;
      for (const p of pts) {
        const delay = 0.3 + (p.d / maxD) * (mode === 'model' ? 2.2 : 1.2);
        const k = Math.min(1, Math.max(0, (t - delay) / 0.7));
        if (k <= 0) continue;
        const e = ease(k);
        const x = cx + (p.x - cx) * e; const y = cy + (p.y - cy) * e;
        if (mode === 'person') {
          ctx.strokeStyle = `rgba(77,163,255,${0.25 * e})`; ctx.lineWidth = 1.5 * s;
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
          ctx.globalAlpha = e; ctx.beginPath(); ctx.arc(x, y, 7 * s, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.globalAlpha = e * (0.55 + 0.45 * Math.sin(t * 2 + p.d));
          ctx.fillRect(x, y, 1.8 * s, 1.8 * s);
        }
      }
      ctx.globalAlpha = 1;
      const pulse = 1 + 0.12 * Math.sin(t * 4);
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(cx, cy, 12 * s * pulse, 0, Math.PI * 2); ctx.fill();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return { stop: () => cancelAnimationFrame(raf) };
  }

  function network(cv) {
    const { w, h, s } = sizeCanvas(cv);
    const ctx = cv.getContext('2d');
    const rand = mulberry(11);
    const nodes = Array.from({ length: 70 }, () => ({
      x: rand() * w, y: rand() * h, vx: (rand() - 0.5) * 0.35 * s, vy: (rand() - 0.5) * 0.35 * s,
    }));
    const link = 150 * s;
    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const n of nodes) {
        n.x += n.vx; n.y += n.vy;
        if (n.x < 0 || n.x > w) n.vx *= -1;
        if (n.y < 0 || n.y > h) n.vy *= -1;
      }
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i]; const b = nodes[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < link) {
            ctx.strokeStyle = `rgba(255,138,61,${0.22 * (1 - d / link)})`;
            ctx.lineWidth = 1.2 * s;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      ctx.fillStyle = 'rgba(255,176,103,.8)';
      for (const n of nodes) { ctx.beginPath(); ctx.arc(n.x, n.y, 2.4 * s, 0, Math.PI * 2); ctx.fill(); }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return { stop: () => cancelAnimationFrame(raf) };
  }

  // Bias slide: one dot (a person) hurts a few; after the [data-bias-step] fragment the same dot is an AI and the harm floods the frame.
  function biasSpread(cv) {
    const { w, h, s } = sizeCanvas(cv);
    const ctx = cv.getContext('2d');
    const step = cv.closest('.frame').querySelector('[data-bias-step]');
    const cx = 640 * s; const cy = 400 * s;
    const rand = mulberry(5);
    const few = Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2 + 0.4; const r = (80 + (i % 3) * 26) * s;
      return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.8 };
    });
    const R = Math.hypot(w, h) / 2;
    const many = Array.from({ length: 6000 }, () => {
      const a = rand() * Math.PI * 2; const r = 120 * s + Math.sqrt(rand()) * R;
      return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, d: r / R, j: rand() };
    });
    let mode = null; let tm = 0; let raf = 0;
    const ease = (x) => 1 - Math.pow(1 - x, 3);
    const draw = (now) => {
      const ai = step.classList.contains('visible');
      if (ai !== mode) { mode = ai; tm = now; }
      const t = (now - tm) / 1000;
      ctx.clearRect(0, 0, w, h);
      const tint = ai ? COLORS.violet : COLORS.accent;
      if (ai) {
        for (let k = 0; k < 3; k++) { // shock-wave rings
          const p = ((t * 0.5 + k / 3) % 1);
          ctx.strokeStyle = `rgba(167,139,250,${0.35 * (1 - p)})`; ctx.lineWidth = 2 * s;
          ctx.beginPath(); ctx.arc(cx, cy, p * R, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = COLORS.red;
        for (const p of many) {
          const k = Math.min(1, Math.max(0, (t - 0.3 - p.d * 2.4) / 0.5));
          if (k <= 0) continue;
          const head = p.y < 150 * s ? 0.3 : 1; // keep the title readable
          ctx.globalAlpha = ease(k) * head * (0.5 + 0.4 * Math.sin(now / 500 + p.j * 6));
          const z = (2.6 - 1.2 * p.d) * s * (1 + (1 - k) * 2);
          ctx.fillRect(p.x - z / 2, p.y - z / 2, z, z);
        }
        ctx.globalAlpha = 1;
      }
      few.forEach((p, i) => {
        const k = ai ? 1 : Math.min(1, Math.max(0, (t - 1.2 - i * 0.12) / 0.5));
        if (k <= 0) return;
        const e = ease(k);
        ctx.strokeStyle = `rgba(255,90,78,${0.35 * e})`; ctx.lineWidth = 1.5 * s;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + (p.x - cx) * e, cy + (p.y - cy) * e); ctx.stroke();
        ctx.fillStyle = COLORS.red; ctx.globalAlpha = e;
        ctx.beginPath(); ctx.arc(cx + (p.x - cx) * e, cy + (p.y - cy) * e, 8 * s, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      });
      const pulse = 1 + 0.15 * Math.sin(now / 250);
      ctx.fillStyle = tint; ctx.globalAlpha = 0.25;
      ctx.beginPath(); ctx.arc(cx, cy, 30 * s * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.arc(cx, cy, 16 * s, 0, Math.PI * 2); ctx.fill();
      if (ai) {
        ctx.strokeStyle = tint; ctx.lineWidth = 2 * s; ctx.setLineDash([6 * s, 6 * s]); ctx.lineDashOffset = -now / 40;
        ctx.beginPath(); ctx.arc(cx, cy, 42 * s, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#111'; ctx.font = `700 ${13 * s}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('AI', cx, cy + s);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return { stop: () => cancelAnimationFrame(raf) };
  }

  // Privacy slide: a face seen once fades (shopkeeper); after the [data-step] fragment an AI camera trails it city to city.
  function mapTrail(cv) {
    const { w, h, s } = sizeCanvas(cv);
    const ctx = cv.getContext('2d');
    const step = cv.closest('.frame').querySelector('[data-step]');
    const M = Math.min(w, h); const ox = (w - M) / 2; const oy = (h - M) / 2;
    const P = ([x, y]) => [ox + x * M, oy + y * M];
    // shortcut: rough hand-drawn India outline, fine for a dot-matrix backdrop, not a real map
    const outline = [[.30,.02],[.40,.05],[.42,.15],[.50,.22],[.62,.28],[.75,.30],[.85,.25],[.98,.28],[.95,.38],[.85,.42],[.80,.40],[.75,.48],[.68,.50],[.60,.58],[.52,.68],[.48,.80],[.42,.97],[.36,.90],[.32,.78],[.26,.62],[.22,.55],[.14,.50],[.05,.44],[.10,.38],[.18,.36],[.22,.28],[.28,.20],[.25,.10]];
    const shape = new Path2D();
    outline.forEach((p, i) => { const [x, y] = P(p); if (i) shape.lineTo(x, y); else shape.moveTo(x, y); });
    shape.closePath();
    const grid = [];
    for (let y = oy; y < oy + M; y += 12 * s) for (let x = ox; x < ox + M; x += 12 * s) if (ctx.isPointInPath(shape, x, y)) grid.push([x, y]);
    const C = { Hyderabad: [.36,.62], Bengaluru: [.34,.80], Chennai: [.43,.79], Mumbai: [.20,.58], Ahmedabad: [.17,.46], Jaipur: [.27,.35], Delhi: [.33,.27], Lucknow: [.45,.34], Kolkata: [.70,.47] };
    const route = ['Hyderabad', 'Bengaluru', 'Chennai', 'Mumbai', 'Ahmedabad', 'Jaipur', 'Delhi', 'Lucknow', 'Kolkata'].map((n) => ({ n, p: P(C[n]) }));
    const trail = []; let total = 0; route[0].at = 0;
    for (let i = 1; i < route.length; i++) {
      const [ax, ay] = route[i - 1].p; const [bx, by] = route[i].p; const d = Math.hypot(bx - ax, by - ay);
      for (let u = 0; u < d; u += 10 * s) trail.push({ x: ax + (bx - ax) * u / d, y: ay + (by - ay) * u / d, at: total + u });
      total += d; route[i].at = total;
    }
    const speed = total / 5; // whole trail in ~5 s
    let mode = null; let tm = 0; let raf = 0;
    const draw = (now) => {
      const ai = step.classList.contains('visible');
      if (ai !== mode) { mode = ai; tm = now; }
      const t = (now - tm) / 1000;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = ai ? 'rgba(167,139,250,.28)' : 'rgba(255,255,255,.16)';
      for (const [x, y] of grid) ctx.fillRect(x - s, y - s, 2.4 * s, 2.4 * s);
      ctx.font = `600 ${12 * s}px sans-serif`; ctx.textAlign = 'center';
      const [hx, hy] = route[0].p;
      if (!ai) {
        for (const c of route) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.arc(c.p[0], c.p[1], 3 * s, 0, 7); ctx.fill(); }
        const a = t < 0.5 ? 0 : t < 1 ? (t - 0.5) * 2 : t < 2.6 ? 1 : Math.max(0, 1 - (t - 2.6));
        ctx.globalAlpha = a * 0.3; ctx.fillStyle = COLORS.accent;
        ctx.beginPath(); ctx.arc(hx, hy, 26 * s * (1 + 0.15 * Math.sin(now / 250)), 0, 7); ctx.fill();
        ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(hx, hy, 11 * s, 0, 7); ctx.fill();
        ctx.globalAlpha = 1; ctx.fillStyle = a > 0.5 ? '#fff' : COLORS.muted;
        ctx.fillText(t < 2.6 ? 'Seen' : 'Forgotten', hx, hy - 34 * s);
        if (t > 3.6) { ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.setLineDash([4 * s, 4 * s]); ctx.lineWidth = 1.5 * s; ctx.beginPath(); ctx.arc(hx, hy, 11 * s, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
      } else {
        const done = Math.max(0, t - 0.4) * speed;
        ctx.fillStyle = COLORS.violet;
        for (const p of trail) { if (p.at > done) break; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(p.x, p.y, 3 * s, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1;
        for (const c of route) {
          const hit = c.at <= done; const [x, y] = c.p;
          ctx.font = `${14 * s}px sans-serif`; ctx.fillText('📷', x - 20 * s, y + 6 * s);
          ctx.fillStyle = hit ? COLORS.red : 'rgba(255,255,255,.4)';
          ctx.beginPath(); ctx.arc(x, y, (hit ? 7 : 4) * s, 0, 7); ctx.fill();
          if (hit) {
            const since = (done - c.at) / speed;
            if (since < 1) { ctx.strokeStyle = `rgba(255,90,78,${1 - since})`; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.arc(x, y, (8 + since * 30) * s, 0, 7); ctx.stroke(); }
            ctx.font = `700 ${11 * s}px sans-serif`; ctx.fillStyle = COLORS.red; ctx.fillText('MATCH', x, y + 22 * s);
          }
          ctx.font = `600 ${12 * s}px sans-serif`; ctx.fillStyle = '#ddd'; ctx.fillText(c.n, x, y - 14 * s);
        }
        let hp = route[route.length - 1].p;
        const head = trail.find((p) => p.at > done);
        if (head) hp = [head.x, head.y];
        ctx.fillStyle = COLORS.violet; ctx.globalAlpha = 0.3;
        ctx.beginPath(); ctx.arc(hp[0], hp[1], 22 * s * (1 + 0.15 * Math.sin(now / 200)), 0, 7); ctx.fill();
        ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(hp[0], hp[1], 10 * s, 0, 7); ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return { stop: () => cancelAnimationFrame(raf) };
  }

  /* ------------------------------------------------------------ fix-slide scenes (looping canvas) */
  function scene(cv, kind) {
    const { w, h, s } = sizeCanvas(cv);
    const ctx = cv.getContext('2d');
    const t0 = performance.now(); let raf = 0;
    const loop = (now) => { ctx.clearRect(0, 0, w, h); SCENES[kind](ctx, (now - t0) / 1000, w, h, s); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    return { stop: () => cancelAnimationFrame(raf) };
  }
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const mix = (a, b, k) => a + (b - a) * k;
  function dot(c, x, y, r, fill, a = 1) { c.globalAlpha = a; c.fillStyle = fill; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.globalAlpha = 1; }
  function label(c, txt, x, y, px, fill = '#ddd', s = 2, weight = 600) { c.font = `${weight} ${px * s}px sans-serif`; c.fillStyle = fill; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, x, y); }
  function node(c, x, y, r, fill, txt, s) { dot(c, x, y, r * 1.5, fill, 0.18); dot(c, x, y, r, fill); label(c, txt, x, y, r / s * 0.7, '#111', s, 800); }
  const SCENES = {
    // Bias fix: decisions pass a test gate; unfair (red) ones are flagged and fixed (green) before reaching the AI.
    gate(c, t, w, h, s) {
      const gx = w * 0.45, ax = w * 0.85, cy = h / 2, x0 = w * 0.04;
      c.strokeStyle = 'rgba(61,220,151,.8)'; c.lineWidth = 3 * s; c.setLineDash([8 * s, 8 * s]);
      c.beginPath(); c.moveTo(gx, h * 0.14); c.lineTo(gx, h * 0.86); c.stroke(); c.setLineDash([]);
      label(c, '🧪 Test gate', gx, h * 0.08, 18, '#3ddc97', s, 700);
      node(c, ax, cy, 44 * s, COLORS.violet, 'AI', s);
      for (let i = 0; i < 16; i++) {
        const p = ((t / 7 + i / 16) % 1); const x = mix(x0, ax - 50 * s, p);
        const y0 = cy + Math.sin(i * 7.3) * h * 0.33; const y = mix(y0, cy, clamp((x - gx) / (ax - 50 * s - gx)));
        const unfair = i % 3 === 0; const past = x >= gx;
        const col = unfair ? (past ? COLORS.green : COLORS.red) : COLORS.blue;
        dot(c, x, y, 9 * s, col, p > 0.95 ? (1 - p) * 20 : 1);
        if (unfair && past && x - gx < 60 * s) {
          const k = (x - gx) / (60 * s);
          c.strokeStyle = `rgba(61,220,151,${1 - k})`; c.lineWidth = 2 * s; c.beginPath(); c.arc(x, y, (10 + k * 22) * s, 0, 7); c.stroke();
          label(c, '⚑ fixed', x, y - 22 * s, 12, '#3ddc97', s, 700);
        }
      }
    },
    // Privacy fix: each data piece is locked until the person sends a "Yes" key.
    locks(c, t, w, h, s) {
      const cy = h / 2, px = w * 0.1, ax = w * 0.9, items = ['🪪', '📱', '📍', '🙂', '🏥'];
      node(c, px, cy, 40 * s, COLORS.accent, 'You', s); node(c, ax, cy, 40 * s, COLORS.violet, 'AI', s);
      const T = t % 10;
      items.forEach((ic, k) => {
        const x = mix(w * 0.28, w * 0.72, k / 4); const u = (T - 0.6 - k * 1.7) / 1.7;
        let ix = x, iy = cy, a = 1;
        if (u > 0 && u < 0.5) { const e = u / 0.5; label(c, '🔑', mix(px, x, e), mix(cy, cy - 60 * s, Math.sin(e * Math.PI)) - 10 * s, 28, '#fff', s); label(c, 'Yes', mix(px, x, e), mix(cy, cy - 60 * s, Math.sin(e * Math.PI)) - 36 * s, 14, '#3ddc97', s, 800); }
        if (u > 0.5) { const e = clamp((u - 0.5) / 0.5); ix = mix(x, ax, e); a = 1 - e * 0.9; }
        label(c, ic, ix, iy, 34, '#fff', s); c.globalAlpha = a > 0.15 ? 1 : 0;
        label(c, u > 0.5 ? '🔓' : '🔒', x, cy + 42 * s, 22, '#fff', s); c.globalAlpha = 1;
      });
      label(c, 'Asks first. Takes only what you allow.', w / 2, h * 0.88, 16, '#9a9a9a', s);
    },
    // Jobs fix: removed (grey) workers cross a reskilling bridge and turn green at new desks.
    bridge(c, t, w, h, s) {
      const gy = h * 0.62, l = w * 0.3, r = w * 0.7;
      c.fillStyle = '#2a2a2a'; c.fillRect(0, gy, l, h - gy); c.fillRect(r, gy, w - r, h - gy);
      c.strokeStyle = COLORS.accent; c.lineWidth = 5 * s; c.beginPath(); c.moveTo(l, gy); c.quadraticCurveTo(w / 2, gy - 50 * s, r, gy); c.stroke();
      for (let k = 1; k < 10; k++) { const x = mix(l, r, k / 10); const y = gy - Math.sin(k / 10 * Math.PI) * 25 * s; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 14 * s); c.stroke(); }
      label(c, '🎓 Reskilling', w / 2, gy - 70 * s, 20, COLORS.accent2, s, 700);
      for (let k = 0; k < 7; k++) label(c, '🖥️', mix(r + 30 * s, w - 30 * s, (k % 4) / 3), gy + 50 * s + Math.floor(k / 4) * 60 * s, 28, '#fff', s);
      const T = t % 11;
      for (let i = 0; i < 7; i++) {
        const u = clamp((T - i * 0.9) / 3.2); const x = mix(l * 0.4 + (i % 3) * 30 * s, r + 30 * s + ((i % 4) / 3) * (w - r - 60 * s), u);
        const onBridge = x > l && x < r; const y = onBridge ? gy - Math.sin((x - l) / (r - l) * Math.PI) * 25 * s - 16 * s : (u >= 1 ? gy + 26 * s + Math.floor(i / 4) * 60 * s : gy - 16 * s);
        const green = clamp((x - r) / (20 * s));
        dot(c, x, y, 11 * s, green > 0.5 ? COLORS.green : '#7d7d7d');
      }
    },
    // Copyright fix: works flow to the AI; the empty arrow back to creators fills with coins.
    royalty(c, t, w, h, s) {
      const cx = w * 0.16, ax = w * 0.84, cy = h / 2;
      node(c, cx, cy, 46 * s, COLORS.accent, '✍️', s); node(c, ax, cy, 46 * s, COLORS.violet, 'AI', s);
      label(c, 'Creators', cx, cy + 80 * s, 18, '#ddd', s); label(c, 'AI company', ax, cy + 80 * s, 18, '#ddd', s);
      const top = cy - 70 * s, bot = cy + 70 * s, x1 = cx + 70 * s, x2 = ax - 70 * s;
      c.lineWidth = 3 * s; c.strokeStyle = 'rgba(255,255,255,.3)';
      c.beginPath(); c.moveTo(x1, top); c.lineTo(x2, top); c.stroke();
      c.setLineDash([8 * s, 8 * s]); c.strokeStyle = t > 1.5 ? 'rgba(255,176,103,.7)' : 'rgba(255,255,255,.25)';
      c.beginPath(); c.moveTo(x2, bot); c.lineTo(x1, bot); c.stroke(); c.setLineDash([]);
      label(c, '📄 Works', w / 2, top - 26 * s, 16, '#bbb', s); label(c, t > 1.5 ? '🪙 Royalties' : 'Nothing back', w / 2, bot + 28 * s, 16, t > 1.5 ? COLORS.accent2 : '#7d7d7d', s, 700);
      for (let i = 0; i < 5; i++) { const p = (t / 3 + i / 5) % 1; label(c, '📄', mix(x1, x2, p), top, 22, '#fff', s); }
      if (t > 1.5) for (let i = 0; i < 8; i++) { const p = ((t - 1.5) / 3 + i / 8) % 1; if ((t - 1.5) / 3 > i / 8 || (t - 1.5) > 3) label(c, '🪙', mix(x2, x1, p), bot, 24, '#fff', s); }
    },
    // Safety fix: one AI passes three gates and is approved; another skips them and is stopped.
    approval(c, t, w, h, s) {
      const T = t % 11, y1 = h * 0.36, y2 = h * 0.8;
      const gates = [['Safety test', 0.3], ['Misuse test', 0.47], ['Human can stop it', 0.64]];
      gates.forEach(([n, gx], gi) => {
        const x = w * gx; const passed = T > 0.8 + (gx - 0.2) * 7;
        c.strokeStyle = passed ? COLORS.green : 'rgba(255,255,255,.35)'; c.lineWidth = 4 * s;
        c.beginPath(); c.moveTo(x, y1 - 50 * s); c.lineTo(x, y1 + 50 * s); c.stroke();
        label(c, (passed ? '✓ ' : '') + n, x, y1 - (gi % 2 ? 88 : 66) * s, 13, passed ? COLORS.green : '#aaa', s, 700);
      });
      const bx = mix(w * 0.08, w * 0.74, clamp((T - 0.5) / 4));
      c.fillStyle = COLORS.violet; c.fillRect(bx - 26 * s, y1 - 22 * s, 52 * s, 44 * s); label(c, 'AI', bx, y1, 16, '#111', s, 800);
      if (T > 4.7) {
        label(c, '✅ APPROVED FOR RELEASE', w * 0.74, y1 + 62 * s, 14, COLORS.green, s, 800);
        for (let k = 0; k < 5; k++) { const yy = y1 + (k - 2) * 36 * s; const e = clamp((T - 5) / 1.2); c.strokeStyle = 'rgba(61,220,151,.6)'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(w * 0.74 + 30 * s, y1); c.lineTo(mix(w * 0.74 + 30 * s, w * 0.96, e), mix(y1, yy, e)); c.stroke(); if (e >= 1) label(c, '🌍', w * 0.96, yy, 16, '#fff', s); }
      }
      const b2 = mix(w * 0.08, w * 0.27, clamp((T - 1) / 1.5));
      c.fillStyle = '#7d7d7d'; c.fillRect(b2 - 26 * s, y2 - 22 * s, 52 * s, 44 * s); label(c, 'AI', b2, y2, 16, '#111', s, 800);
      label(c, 'skips the gates', w * 0.08, y2 + 40 * s, 12, '#9a9a9a', s);
      c.strokeStyle = COLORS.red; c.lineWidth = 6 * s; c.beginPath(); c.moveTo(w * 0.3, y2 - 34 * s); c.lineTo(w * 0.3, y2 + 34 * s); c.stroke();
      if (T > 2.5) label(c, '⛔ NOT APPROVED', w * 0.45, y2, 16, COLORS.red, s, 800);
    },
    // Monopoly fix: new smaller wells appear; village links spread across all of them.
    wells(c, t, w, h, s) {
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * 0.42, T = t % 12;
      const grow = clamp((T - 1.5) / 1.2);
      const wellsAt = [[cx, cy, 'Big company', 44]].concat([[-1, -1, 'Public AI'], [1, -1, 'Startups'], [0, 1.15, 'Shared compute']].map(([dx, dy, n]) => [cx + dx * R * 0.55, cy + dy * R * 0.45, n, 26]));
      const vill = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * Math.PI * 2; return [cx + Math.cos(a) * R * 1.15, cy + Math.sin(a) * R * 0.95]; });
      vill.forEach(([x, y]) => {
        let best = 0, bd = 1e9; wellsAt.forEach(([wx, wy], k) => { if (k && grow < 0.5) return; const d = Math.hypot(wx - x, wy - y); if (d < bd) { bd = d; best = k; } });
        const [wx, wy] = wellsAt[best];
        c.strokeStyle = best ? 'rgba(61,220,151,.55)' : 'rgba(77,163,255,.45)'; c.lineWidth = 1.5 * s; c.setLineDash([5 * s, 5 * s]); c.lineDashOffset = -t * 20 * s;
        c.beginPath(); c.moveTo(x, y); c.lineTo(wx, wy); c.stroke(); c.setLineDash([]);
        dot(c, x, y, 8 * s, '#cfcfcf');
      });
      wellsAt.forEach(([x, y, n, r], k) => {
        const sc = k ? grow : 1; if (sc <= 0) return;
        dot(c, x, y, r * s * sc * 1.5, k ? COLORS.green : COLORS.blue, 0.2); dot(c, x, y, r * s * sc, k ? COLORS.green : COLORS.blue);
        label(c, '🪣', x, y, (k ? 18 : 30) * sc, '#fff', s); label(c, n, x, y + (r + 16) * s, 13, '#ddd', s, 700);
      });
    },
  };

  function startLoops(frame) {
    $$(frame, 'canvas[data-scene]').forEach((cv) => loops.set(cv, scene(cv, cv.dataset.scene)));
    $$(frame, 'canvas[data-trail]').forEach((cv) => loops.set(cv, mapTrail(cv)));
    $$(frame, 'canvas[data-bias]').forEach((cv) => loops.set(cv, biasSpread(cv)));
    $$(frame, 'canvas[data-ripple]').forEach((cv) => loops.set(cv, ripple(cv, cv.dataset.ripple)));
    $$(frame, 'canvas[data-network]').forEach((cv) => loops.set(cv, network(cv)));
  }
  function stopLoops(frame) {
    $$(frame, 'canvas[data-ripple], canvas[data-network], canvas[data-bias], canvas[data-trail], canvas[data-scene]').forEach((cv) => {
      if (loops.has(cv)) { loops.get(cv).stop(); loops.delete(cv); }
    });
  }

  // Small deterministic PRNG so layouts are identical on every run.
  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ------------------------------------------------------------ SVG builders (run once) */
  const NS = 'http://www.w3.org/2000/svg';
  const svgEl = (tag, attrs) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  };

  function buildNet(svg) {
    const layers = [4, 5, 5, 3];
    const xs = [40, 150, 270, 380];
    const rand = mulberry(5);
    const pos = layers.map((n, li) => Array.from({ length: n }, (_, i) => ({ x: xs[li], y: 125 + (i - (n - 1) / 2) * 50 })));
    const gEdges = svgEl('g', {}); const gPulse = svgEl('g', {}); const gNodes = svgEl('g', {});
    for (let l = 0; l < layers.length - 1; l++) {
      for (const a of pos[l]) {
        for (const b of pos[l + 1]) {
          gEdges.appendChild(svgEl('line', { class: 'edge', x1: a.x, y1: a.y, x2: b.x, y2: b.y }));
          if (rand() < 0.45) {
            const p = svgEl('line', { class: 'pulse', x1: a.x, y1: a.y, x2: b.x, y2: b.y });
            p.style.animationDelay = `${(-rand() * 2.2).toFixed(2)}s`;
            gPulse.appendChild(p);
          }
        }
      }
    }
    pos.flat().forEach((p, i) => {
      const c = svgEl('circle', { class: 'node', cx: p.x, cy: p.y, r: 11 });
      c.style.animationDelay = `${(i * 0.13).toFixed(2)}s`;
      gNodes.appendChild(c);
    });
    svg.append(gEdges, gPulse, gNodes);
  }

  function buildLattice(svg, puzzle) {
    const W = 560; const H = 470;
    const o = { x: 250, y: 250 };
    const b1 = { x: 54, y: 15 }; const b2 = { x: 21, y: 50 };
    const defs = svgEl('defs', {});
    const mk = svgEl('marker', { id: 'arrow', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' });
    mk.appendChild(svgEl('path', { d: 'M0 0 L10 5 L0 10 z', fill: '#fff' }));
    defs.appendChild(mk); svg.appendChild(defs);
    const gPts = svgEl('g', { class: 'pts' });
    const pts = [];
    for (let i = -12; i <= 12; i++) {
      for (let j = -12; j <= 12; j++) {
        const x = o.x + i * b1.x + j * b2.x; const y = o.y + i * b1.y + j * b2.y;
        if (x > 14 && x < W - 14 && y > 14 && y < H - 14) {
          pts.push({ x, y });
          gPts.appendChild(svgEl('circle', { class: 'pt', cx: x, cy: y, r: 5 }));
        }
      }
    }
    svg.appendChild(gPts);
    svg.appendChild(svgEl('line', { class: 'basis', x1: o.x, y1: o.y, x2: o.x + b1.x, y2: o.y + b1.y, stroke: COLORS.blue }));
    svg.appendChild(svgEl('line', { class: 'basis', x1: o.x, y1: o.y, x2: o.x + b2.x, y2: o.y + b2.y, stroke: COLORS.green }));
    const target = puzzle ? { x: 392, y: 132 } : { x: 168, y: 352 };
    const near = pts.map((p) => ({ ...p, d: Math.hypot(p.x - target.x, p.y - target.y) })).sort((a, b) => a.d - b.d);
    const probes = svgEl('g', {});
    const tries = puzzle ? near.slice(0, 5).reverse() : near.slice(0, 3).reverse();
    tries.forEach((p) => probes.appendChild(svgEl('line', { class: 'probe', x1: target.x, y1: target.y, x2: p.x, y2: p.y })));
    svg.appendChild(probes);
    svg.appendChild(svgEl('circle', { class: 'found', cx: near[0].x, cy: near[0].y, r: 12 }));
    svg.appendChild(svgEl('circle', { class: 'target', cx: target.x, cy: target.y, r: 10 }));
    const label = svgEl('text', { x: target.x + 16, y: target.y - 14, fill: COLORS.red, 'font-size': 20 });
    label.textContent = 'target';
    svg.appendChild(label);
  }

  function animateLattice(svg) {
    const pts = $$(svg, '.pt');
    const tl = gsap.timeline();
    tl.fromTo(pts, { scale: 0, transformOrigin: '50% 50%', opacity: 0 },
      { scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(2)', stagger: { each: 0.004, from: 'center' } });
    tl.fromTo($$(svg, '.basis'), { opacity: 0 }, { opacity: 1, duration: 0.4 }, '-=0.2');
    tl.fromTo($$(svg, '.target'), { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.5, ease: 'back.out(3)' });
    $$(svg, '.probe').forEach((pr) => {
      tl.fromTo(pr, { opacity: 0 }, { opacity: 0.9, duration: 0.2 }).to(pr, { opacity: 0.2, duration: 0.2 }, '+=0.12');
    });
    tl.fromTo($$(svg, '.found'), { opacity: 0, scale: 0.2, transformOrigin: '50% 50%' }, { opacity: 1, scale: 1, duration: 0.6, ease: 'back.out(3)' });
    return tl;
  }

  function buildRsa(el) {
    const rand = mulberry(2048);
    let d = String(1 + Math.floor(rand() * 9));
    while (d.length < 617) d += Math.floor(rand() * 10);
    el.textContent = d;
    el.setAttribute('title', 'Illustrative 617-digit number, the size of an RSA-2048 modulus');
    const cap = document.createElement('div');
    cap.className = 'tiny muted';
    cap.textContent = '↑ an RSA-2048 key is a number with 617 digits (illustrative digits)';
    el.after(cap);
  }

  /* ------------------------------------------------------------ per-slide enter / leave */
  const activeTweens = [];
  let typingTimer = 0;

  function enter(frame) {
    if (!frame) return;
    frame.classList.add('on');

    const items = $$(frame, '[data-anim]:not([data-id])');
    if (items.length) {
      activeTweens.push(gsap.fromTo(items, { autoAlpha: 0, y: 40, scale: 0.97, filter: 'blur(12px)' }, {
        autoAlpha: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 1, ease: 'expo.out', stagger: 0.07, delay: 0.3, clearProps: 'transform,filter,opacity,visibility', // hand state back to CSS (step swaps hide items)
      }));
    }
    const words = $$(frame, 'h1 .word, .head h2 .word');
    if (words.length) {
      activeTweens.push(gsap.fromTo(words, { yPercent: 115, rotate: 4 }, {
        yPercent: 0, rotate: 0, duration: 1.1, ease: 'expo.out', stagger: 0.06, delay: 0.15,
      }));
    }
    const kick = $$(frame, '.head .kicker');
    if (kick.length) {
      activeTweens.push(gsap.fromTo(kick, { clipPath: 'inset(0 100% 0 0)' }, {
        clipPath: 'inset(0 0% 0 0)', duration: 0.9, ease: 'power3.inOut', clearProps: 'clipPath',
      }));
    }
    const panel = frame.querySelector('.side-panel');
    if (panel) {
      activeTweens.push(gsap.fromTo(panel, { clipPath: 'inset(0 0 0 100% round 26px)', x: 40 }, {
        clipPath: 'inset(0 0 0 0% round 26px)', x: 0, duration: 1.2, ease: 'expo.inOut', delay: 0.2, clearProps: 'clipPath',
      }));
    }
    const topics = frame.querySelector('[data-topics]');
    if (topics) {
      const figs = Array.from(topics.children);
      figs.forEach((f, i) => f.style.setProperty('--i', i));
      const st = { each: 0.08, grid: [2, 4], from: 'start' };
      const t = gsap.timeline({ delay: 0.3 });
      t.fromTo(figs, { autoAlpha: 0, y: 90, rotateX: -65, scale: 0.9, transformPerspective: 1100, transformOrigin: '50% 100%', filter: 'blur(10px)' },
        { autoAlpha: 1, y: 0, rotateX: 0, scale: 1, filter: 'blur(0px)', duration: 1.1, ease: 'expo.out', stagger: st, clearProps: 'transform,filter' });
      t.fromTo(figs.map((f) => f.querySelector('img')), { scale: 1.45 }, { scale: 1, duration: 1.6, ease: 'expo.out', stagger: st }, 0);
      activeTweens.push(t);
    }
    runCounters(frame, 0.35);
    startCharts(frame);
    startLoops(frame);

    $$(frame, '[data-meter]').forEach((m) => { m.style.width = '0'; setTimeout(() => { m.style.width = `${m.dataset.meter}%`; }, 500); });

    $$(frame, '.typed').forEach((el) => {
      const text = el.dataset.type; let i = 0; el.textContent = '';
      clearInterval(typingTimer);
      setTimeout(() => {
        typingTimer = setInterval(() => {
          el.textContent = text.slice(0, ++i);
          if (i >= text.length) clearInterval(typingTimer);
        }, 28);
      }, 900);
    });

    const tl = frame.querySelector('[data-timeline]');
    if (tl) {
      const t = gsap.timeline({ delay: 0.3 });
      t.fromTo(tl.querySelector('.axis'), { scaleX: 0 }, { scaleX: 1, duration: 1.4, ease: 'power2.inOut' });
      t.fromTo($$(tl, '.ev'), { autoAlpha: 0, y: (i) => (i % 2 ? 24 : -24) }, { autoAlpha: 1, y: 0, duration: 0.6, stagger: 0.22, ease: 'power3.out' }, 0.25);
      t.fromTo($$(tl, '.dot'), { scale: 0 }, { scale: 1, duration: 0.5, stagger: 0.22, ease: 'back.out(3)' }, 0.25);
      activeTweens.push(t);
    }

    const pyr = frame.querySelector('[data-pyramid]');
    if (pyr) {
      activeTweens.push(gsap.fromTo(Array.from(pyr.children).reverse(), { autoAlpha: 0, y: 30, scaleX: 0.7 },
        { autoAlpha: 1, y: 0, scaleX: 1, duration: 0.7, stagger: 0.18, ease: 'power3.out', delay: 0.4 }));
    }

    const pr = frame.querySelector('[data-principles]');
    if (pr) {
      activeTweens.push(gsap.fromTo(pr.children, { autoAlpha: 0, scale: 0.5, rotation: -6 },
        { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.7, stagger: 0.12, ease: 'back.out(1.7)', delay: 0.3 }));
    }

    $$(frame, 'svg[data-lattice]').forEach((svg) => activeTweens.push(animateLattice(svg)));

    const hn = frame.querySelector('[data-hndl]');
    if (hn) {
      const t = gsap.timeline({ delay: 0.5 });
      t.fromTo(hn.querySelector('.hn-a'), { strokeDashoffset: 225 }, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut' });
      t.fromTo(hn.querySelector('.hn-b'), { strokeDashoffset: 225 }, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut' }, '+=0.5');
      activeTweens.push(t);
    }
  }

  function leave(frame) {
    if (!frame) return;
    frame.classList.remove('on');
    stopCharts(frame);
    stopLoops(frame);
  }

  function frameOf(slide) { return slide ? slide.querySelector(':scope > .frame') : null; }

  /* ------------------------------------------------------------ reveal */
  function init() {
    $$(document, 'svg[data-net]').forEach(buildNet);
    $$(document, 'svg[data-lattice]').forEach((s) => buildLattice(s, s.dataset.lattice === 'puzzle'));
    $$(document, '[data-rsa]').forEach(buildRsa);
    // Split headings into masked words once; enter() animates them. Auto-animate headings ([data-id]) stay whole.
    if (window.SplitText) {
      gsap.registerPlugin(SplitText);
      $$(document, '.frame.hero h1, .head h2:not([data-id])').forEach((el) => SplitText.create(el, { type: 'words', mask: 'words', wordsClass: 'word' }));
    }

    Reveal.initialize({
      width: 1280,
      height: 720,
      margin: 0.04,
      center: false,
      hash: true,
      controls: true,
      progress: true,
      slideNumber: 'c/t',
      transition: 'fade',
      transitionSpeed: 'default',
      backgroundTransition: 'fade',
      autoAnimateDuration: 0.9,
      autoAnimateEasing: 'cubic-bezier(.22,1,.36,1)',
      defaultTiming: 60,
      plugins: [RevealNotes],
    });

    // T toggles speaker notes on screen (useful inside the Neutralino window,
    // where the S pop-up speaker view may not be allowed to open).
    Reveal.addKeyBinding({ keyCode: 84, key: 'T', description: 'Toggle notes on screen' }, () => {
      Reveal.configure({ showNotes: !Reveal.getConfig().showNotes });
    });

    Reveal.on('ready', (e) => enter(frameOf(e.currentSlide)));
    Reveal.on('slidechanged', (e) => {
      activeTweens.splice(0).forEach((t) => t.kill());
      leave(frameOf(e.previousSlide));
      enter(frameOf(e.currentSlide));
    });
    Reveal.on('fragmentshown', (e) => {
      (e.fragments || [e.fragment]).forEach((f) => {
        if (f.classList.contains('count')) runCounter(f);
        runCounters(f, 0.1);
        const frame = f.closest('.frame');
        $$(f, 'canvas[data-chart]').forEach(() => startCharts(frame));
      });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
