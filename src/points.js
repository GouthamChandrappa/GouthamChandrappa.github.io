// One field of 335 points that can take the shape of each project.
// Coordinates are in a unit space of -1..1, scaled to fit the canvas.
import NYC from './nyc.js';

const N = NYC.length;
const TAU = Math.PI * 2;
const still = matchMedia('(prefers-reduced-motion: reduce)');

function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const byX = (a, b) => a.x - b.x;
const near = (pts, p, k) =>
  pts.map((q, i) => [(q.x - p.x) ** 2 + (q.y - p.y) ** 2, i]).sort((a, b) => a[0] - b[0]).slice(0, k).map((e) => e[1]);
// Where the shape looks when nobody is pointing at it.
const wander = (t) => ({ x: Math.sin(t * 0.37) * 0.45, y: Math.cos(t * 0.51) * 0.38 });

// Each shape: pts (with x, y), frame(t, pointer) run once per frame,
// mark(point, index, out) sets the target, over(ctx, s, t) draws on top.
const shapes = {
  nyc() {
    const pts = NYC.map(([x, y]) => ({ x: x / 1000, y: y / 1000 })).sort(byX);
    let q, hit = [];
    return {
      pts,
      frame(t, p) { q = p || wander(t); hit = near(pts, q, 3); },
      mark(p, i, o) {
        o.hi = hit.includes(i) ? 1 : 0;
        o.w = o.h = o.hi ? 0.05 : 0.026;
        o.a = o.hi ? 1 : 0.72;
      },
      over(c, s) {
        c.lineWidth = 1.5;
        c.beginPath();
        for (const i of hit) { c.moveTo(q.x * s, q.y * s); c.lineTo(pts[i].x * s, pts[i].y * s); }
        c.stroke();
        c.beginPath(); c.arc(q.x * s, q.y * s, 0.035 * s, 0, TAU); c.stroke();
      },
    };
  },

  wafer() {
    const cells = [], step = 0.0895, r = seeded(7);
    for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) {
      const x = i * step, y = j * step;
      cells.push({ x, y, d: Math.hypot(x, y), n: r() });
    }
    const pts = cells.sort((a, b) => a.d - b.d).slice(0, N);
    const R = pts[N - 1].d;
    for (const p of pts) { p.d /= R; p.g = Math.atan2(p.y, p.x); }
    pts.sort(byX);
    const kinds = [
      ['Edge ring', (p) => p.d > 0.87 && p.n < 0.93],
      ['Scratch', (p) => Math.abs(p.y - 0.7 * p.x - 0.12 * Math.sin(p.x * 4) - 0.08) < 0.05 && p.x > -0.6 && p.x < 0.5],
      ['Donut', (p) => p.d > 0.3 && p.d < 0.56 && p.n < 0.88],
      ['Center', (p) => p.d < 0.32 && p.n < 0.94],
      ['Edge local', (p) => p.d > 0.7 && p.g > -0.9 && p.g < 0.15 && p.n < 0.9],
      ['Random', (p) => p.n < 0.22],
      ['Local', (p) => Math.hypot(p.x + 0.35, p.y - 0.3) < 0.24 && p.n < 0.92],
      ['Near full', (p) => p.n < 0.9],
    ];
    let k = kinds[0];
    return {
      pts,
      frame(t) { k = kinds[Math.floor(t / 2.4) % kinds.length]; },
      mark(p, i, o) {
        o.hi = k[1](p) || (p.n > 0.985) ? 1 : 0;
        o.w = o.h = 0.072; o.r = 0.12; o.a = o.hi ? 1 : 0.3;
      },
      over(c, s) {
        c.lineWidth = 1.5;
        c.beginPath(); c.arc(0, 0, (R + 0.07) * s, 0.53 * Math.PI, 2.47 * Math.PI); c.stroke();
      },
      label: () => k[0],
    };
  },

  globe() {
    const r = seeded(3), pts = [];
    for (let i = 0; i < N; i++) {
      const y = 1 - (2 * (i + 0.5)) / N;
      pts.push({ lat: Math.asin(y) + (r() - 0.5) * 0.2, lon: i * 2.39996 + (r() - 0.5) * 0.5, v: 0.6 + r() * 0.8, x: 0, y: 0 });
    }
    const R = 0.93;
    let spin = 0, tilt = 0.35;
    return {
      pts,
      frame(t, p) {
        spin += ((p ? p.x * 1.6 : 0) + t * 0.12 - spin) * 0.08;
        tilt += ((p ? -p.y * 0.9 : 0.35) - tilt) * 0.08;
        for (const q of pts) {
          const l = q.lon + spin + t * 0.035 * q.v * (1 + Math.cos(q.lat * 2)), c = Math.cos(q.lat);
          const X = c * Math.sin(l), Y = Math.sin(q.lat), Z = c * Math.cos(l);
          q.x = X * R; q.y = -(Y * Math.cos(tilt) - Z * Math.sin(tilt)) * R;
          q.z = Y * Math.sin(tilt) + Z * Math.cos(tilt);
        }
      },
      mark(p, i, o) {
        o.w = o.h = p.z > 0 ? 0.024 + p.z * 0.02 : 0.018;
        o.a = p.z > 0 ? 0.45 + p.z * 0.55 : 0.2;
        o.hi = i % 16 === 0 && p.z > 0 ? 1 : 0;
      },
      over(c, s) { c.globalAlpha = 0.45; c.lineWidth = 1.5; c.beginPath(); c.arc(0, 0, (R + 0.03) * s, 0, TAU); c.stroke(); },
    };
  },

  pages() {
    const r = seeded(21), pts = [], W = 0.56, per = Math.ceil(N / 3);
    for (let g = 0; g < 3; g++) {
      let x = 0, row = 0;
      const left = -0.94 + g * 0.66;
      for (let k = 0; k < per && pts.length < N; k++) {
        const w = 0.045 + r() * 0.06;
        if (x + w > W) { x = 0; row++; }
        pts.push({ x: left + x + w / 2, y: -0.72 + row * 0.079, w, chunk: g * 100 + Math.floor(row / 2) });
        x += w + 0.018;
      }
    }
    const ids = [...new Set(pts.map((p) => p.chunk))];
    const mid = ids.map((id) => {
      const m = pts.filter((p) => p.chunk === id);
      return { x: m.reduce((s, p) => s + p.x, 0) / m.length, y: m.reduce((s, p) => s + p.y, 0) / m.length };
    });
    pts.sort(byX);
    let on = new Set();
    return {
      pts,
      frame(t, p) {
        if (p) on = new Set(near(mid, p, 5).map((i) => ids[i]));
        else { const n = Math.floor(t / 2.8); on = new Set([3, 7, 12, 16, 21].map((k) => ids[(k * (n + 1) + n * 5) % ids.length])); }
      },
      mark(p, i, o) { o.w = p.w; o.h = 0.034; o.r = 0.3; o.hi = on.has(p.chunk) ? 1 : 0; o.a = o.hi ? 1 : 0.36; },
    };
  },

  swarm() {
    const bins = 27, r = seeded(5), h = Array(bins).fill(0), pts = [];
    const weight = (b) => { const u = b / (bins - 1); return 1.25 * Math.exp(-(((u - 0.12) / 0.13) ** 2)) + 0.8 * Math.exp(-(((u - 0.9) / 0.1) ** 2)) + 0.07; };
    const total = [...h.keys()].reduce((s, b) => s + weight(b), 0);
    const want = h.map((_, b) => (weight(b) / total) * N);
    for (let i = 0; i < N; i++) {
      let b = 0;
      for (let k = 1; k < bins; k++) if (want[k] - h[k] > want[b] - h[b]) b = k;
      pts.push({ b, k: h[b]++ });
    }
    for (const p of pts) { p.x = -0.95 + (p.b / (bins - 1)) * 1.9; p.y = (p.k - (h[p.b] - 1) / 2) * (1.86 / Math.max(...h)); p.n = r(); }
    pts.sort(byX);
    let cut = 0;
    return {
      pts,
      frame(t, p) { cut = p ? Math.max(-0.98, Math.min(0.98, p.x)) : 0.1 + Math.sin(t * 0.5) * 0.3; },
      mark(p, i, o) { o.hi = p.x > cut ? 1 : 0; o.w = o.h = 0.05; o.a = o.hi ? 1 : 0.42; },
      over(c, s) {
        c.lineWidth = 1.5; c.setLineDash([6, 5]);
        c.beginPath(); c.moveTo(cut * s, -0.96 * s); c.lineTo(cut * s, 0.96 * s); c.stroke(); c.setLineDash([]);
      },
      label: () => `Threshold ${((cut + 0.95) / 1.9).toFixed(2).replace('-', '')}`,
    };
  },
};

const KEYS = ['x', 'y', 'w', 'h', 'r', 'a', 'hi'];

export function createField(canvas, first, { onLabel } = {}) {
  const ctx = canvas.getContext('2d');
  const now = Array.from({ length: N }, () => Object.fromEntries(KEYS.map((k) => [k, 0])));
  const out = {};
  let shape = shapes[first](), pointer = null, running = false, raf = 0;
  let W = 0, H = 0, s = 1, t = 0, last = 0, since = 9, label = '';

  function paint(snap, dt) {
    shape.frame(t, pointer);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.translate(W / 2, H / 2);
    const css = getComputedStyle(canvas);
    const base = css.getPropertyValue('--mark').trim() || '#fff', high = css.getPropertyValue('--hit').trim() || '#fff';
    for (let i = 0; i < N; i++) {
      const p = shape.pts[i], c = now[i];
      out.x = p.x; out.y = p.y; out.r = 0.5; out.a = 1; out.hi = 0;
      shape.mark(p, i, out);
      // Points leave in a wave from left to right when the shape changes.
      const lag = (i / N) * 0.45;
      const f = snap ? 1 : since < lag ? 0 : 1 - Math.exp(-dt * Math.min(14, 2 + (since - lag) * 9));
      for (const k of KEYS) c[k] += (out[k] - c[k]) * f;
      const w = c.w * s, h = c.h * s, x = c.x * s, y = c.y * s;
      ctx.globalAlpha = c.a;
      ctx.fillStyle = c.hi > 0.5 ? high : base;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - h / 2, w, h, Math.min(w, h) * c.r);
      ctx.fill();
    }
    if (shape.over && since > 0.9) {
      ctx.globalAlpha = 0.9; ctx.strokeStyle = high; ctx.fillStyle = high;
      shape.over(ctx, s, t);
    }
    ctx.restore();
    const l = shape.label ? shape.label() : '';
    if (l !== label) onLabel?.((label = l));
  }
  function loop(ms) {
    const dt = Math.min(0.05, (ms - last) / 1000 || 0.016);
    last = ms; t += dt; since += dt;
    paint(false, dt);
    if (running) raf = requestAnimationFrame(loop);
  }
  const api = {
    set(name) { shape = shapes[name](); since = 0; t = 0; if (!running || still.matches) { since = 9; paint(true, 0); } },
    play() { if (running || still.matches) return; running = true; last = 0; raf = requestAnimationFrame(loop); },
    pause() { running = false; cancelAnimationFrame(raf); },
    resize() {
      const b = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
      if (!b.width) return;
      W = b.width; H = b.height; s = (Math.min(W, H) / 2) * 0.96;
      canvas.width = W * d; canvas.height = H * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      paint(!running, 0);
    },
    point(e) {
      if (!e) pointer = null;
      else { const b = canvas.getBoundingClientRect(); pointer = { x: (e.clientX - b.left - W / 2) / s, y: (e.clientY - b.top - H / 2) / s }; }
      if (!running) paint(true, 0);
    },
  };
  new ResizeObserver(api.resize).observe(canvas);
  api.resize();
  return api;
}
