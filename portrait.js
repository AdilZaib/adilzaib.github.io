// A portrait drawn live from thousands of dots. It scatters to dust between chapters and re-forms,
// and each chapter adds its own hand-drawn doodle, margin note and drifting terms.

const INK = '#141a18', HOT = '#2a5cf0';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');

// one entry per chapter: a margin note, the words that drift nearby, and doodle strokes in portrait space (0..1)
const house = (x, y, s) => [[x, y + s], [x, y + s * 0.45], [x + s * 0.5, y], [x + s, y + s * 0.45], [x + s, y + s], [x, y + s]];
const CHAPTERS = [
  { note: "that's me, beard and all", words: ['php artisan', '200 OK', '{ }', 'git push', 'queue:work', 'SELECT *'], doodle: [] },
  { note: 'exams, and a lot of chai', words: ['O(n log n)', 'B-tree', 'TCP/IP', '3NF', 'malloc()', 'big-O'],
    doodle: [[[0.2, 0.1], [0.49, 0.0], [0.78, 0.1], [0.49, 0.2], [0.2, 0.1]], [[0.78, 0.1], [0.8, 0.27]], [[0.78, 0.27], [0.8, 0.33], [0.82, 0.27]]] },
  { note: 'learned more here than in any classroom', words: ['dispatch', 'inventory', 'rota', 'delivery note', 'stock count', 'early shift'],
    doodle: [[[0.9, 0.3], [1.08, 0.3], [1.08, 0.58], [0.9, 0.58], [0.9, 0.3]], [[0.96, 0.27], [1.02, 0.27], [1.02, 0.32], [0.96, 0.32], [0.96, 0.27]], [[0.93, 0.4], [0.95, 0.42], [0.98, 0.37]], [[1.0, 0.4], [1.05, 0.4]], [[0.93, 0.49], [0.95, 0.51], [0.98, 0.46]], [[1.0, 0.49], [1.05, 0.49]]] },
  { note: 'nights and weekends', words: ['wp_query', 'composer install', 'invoice sent', 'revision 2', 'deploy', 'client call'],
    doodle: [[[0.19, 0.46], [0.2, 0.25], [0.32, 0.08], [0.49, 0.03], [0.66, 0.08], [0.78, 0.25], [0.79, 0.46]], [[0.15, 0.4], [0.22, 0.4], [0.22, 0.56], [0.15, 0.56], [0.15, 0.4]], [[0.76, 0.4], [0.83, 0.4], [0.83, 0.56], [0.76, 0.56], [0.76, 0.4]]] },
  { note: 'heads down, shipping', words: ['migration', 'unit test', 'refactor', 'API v1', 'code review', 'release'],
    doodle: [[[0.96, 0.36], [0.9, 0.44], [0.96, 0.52]], [[1.0, 0.54], [1.04, 0.34]], [[1.08, 0.36], [1.14, 0.44], [1.08, 0.52]]] },
  { note: 'still writing code', words: ['webhook: HMAC', 'queue:work', 'sync ok', 'PR review', 'redis', 'cron'],
    doodle: [house(-0.1, 0.2, 0.11), house(1.0, 0.14, 0.11), house(1.04, 0.52, 0.11), house(-0.14, 0.58, 0.11), [[0.01, 0.27], [0.2, 0.33]], [[1.0, 0.22], [0.8, 0.3]], [[1.04, 0.58], [0.82, 0.55]], [[-0.03, 0.63], [0.18, 0.56]]] },
  { note: 'the calendar, always right', words: ['free dates', 'booked', 'check-in', 'live price', 'iCal', 'direct'],
    doodle: [[[0.93, 0.36], [0.97, 0.32], [1.02, 0.32], [1.06, 0.36], [1.06, 0.41], [1.02, 0.45], [0.97, 0.45], [0.93, 0.41], [0.93, 0.36]], [[1.0, 0.45], [1.0, 0.68]], [[1.0, 0.6], [1.05, 0.6]], [[1.0, 0.66], [1.06, 0.66]]] },
  { note: "it can look, it can't touch", words: ['MCP', 'read-only', 'RAG', 'scope: account', 'tools[ ]', 'budget'],
    doodle: [[[0.9, 0.36], [1.08, 0.36], [1.08, 0.52], [0.9, 0.52], [0.9, 0.36]], [[0.99, 0.36], [0.99, 0.29]], [[0.975, 0.28], [0.99, 0.265], [1.005, 0.28], [0.99, 0.295], [0.975, 0.28]], [[0.945, 0.43], [0.96, 0.43]], [[1.02, 0.43], [1.035, 0.43]], [[0.95, 0.48], [0.99, 0.495], [1.03, 0.48]]] },
  { note: 'still learning', words: ['AI-native', 'roadmap', 'ship', 'mentor', 'team', 'guest first'],
    doodle: [[[0.86, 0.66], [0.92, 0.66], [0.92, 0.56], [0.98, 0.56], [0.98, 0.46], [1.04, 0.46], [1.04, 0.36], [1.1, 0.36]], [[1.07, 0.3], [1.07, 0.12]], [[1.02, 0.18], [1.07, 0.11], [1.12, 0.18]]] },
  { note: 'say hello', words: ['php artisan', '200 OK', '{ }', 'git push', 'queue:work', 'SELECT *'],
    doodle: [[[0.86, 0.2], [0.9, 0.14]], [[0.9, 0.25], [0.97, 0.21]], [[0.91, 0.31], [0.98, 0.32]]] },
];
// A chapter listed here shows its own picture instead of the default portrait (and drops its doodle).
// Square PNG on a pure white background, e.g. { 3: 'photo/chapter-3.png' }
const CHAPTER_IMAGES = Object.fromEntries([...Array(10)].map((_, k) => [k, `photo/chapter-${k}.jpg`]));
// Look of the stipple. paper: tones lighter than this stay blank; gamma: higher = lighter skin;
// detail: local sharpening; eyes: how much the eye shadows are lifted (0 = off); body: how much clothing is thinned; size: dot size.
const TUNE = { paper: 0.08, gamma: 1.5, detail: 1.0, body: 0.3, size: 0.58, eyes: 0.38 };
// Every few seconds some of the portrait's own dots fly out, spell one of the chapter's words, hold, and fly home.
const WORDS = [['booked', 'check-in', 'synced', 'calendar', 'paid', 'channel sync', 'shipped', 'deposit', 'webhook', 'iCal'], ['big-O', 'B-tree', 'TCP/IP'], ['dispatch', 'rota', 'stock count'], ['invoice sent', 'deploy', 'revision 2'], ['refactor', 'unit test', 'release'],
  ['PR review', 'sync ok', 'queue:work'], ['free dates', 'booked', 'check-in'], ['read-only', 'MCP', 'RAG'], ['mentor', 'ship', 'learn'], ['say hello', '200 OK']];
const wcache = new Map();
function wordPts(text, F, st) {
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
  const font = `800 ${F}px "Schibsted Grotesk", system-ui, sans-serif`; g.font = font;
  const w = Math.ceil(g.measureText(text).width) + 8, h = Math.ceil(F * 1.5); c.width = w; c.height = h;
  g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2);
  const d = g.getImageData(0, 0, w, h).data, pts = [];
  for (let y = 0; y < h; y += st) for (let x = 0; x < w; x += st) if (d[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] > 120) pts.push(x - w / 2 + rnd() * 1.1, y - h / 2 + rnd() * 1.1);
  // shuffle pairs so a capped word thins evenly instead of losing its bottom rows
  for (let i = pts.length / 2 - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); let t = pts[i * 2]; pts[i * 2] = pts[j * 2]; pts[j * 2] = t; t = pts[i * 2 + 1]; pts[i * 2 + 1] = pts[j * 2 + 1]; pts[j * 2 + 1] = t; }
  return { pts: Float32Array.from(pts), half: w / 2 };
}
const SLOTS = [[-0.14, 0.36], [1.1, 0.1], [1.16, 0.74], [-0.2, 0.74], [0.98, 0.9], [0.06, -0.04]];

let seed = 9; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (x) => x * x * (3 - 2 * x);

const img = new Image();
let dots = null, N = 0;       // flat arrays: home x/y, position x/y, size, scatter x/y, speed
const steady = matchMedia('(max-width:900px),(hover:none) and (pointer:coarse)');
const probe = (h) => { const d = document.createElement('div'); d.style.cssText = `position:fixed;top:0;left:0;width:0;height:${h};visibility:hidden;pointer-events:none`; document.body.appendChild(d); return d; };
const probeS = probe('100svh'), probeL = probe('100lvh');
let vw = 1, vh = 1, sh = 1, dpr = 1, narrow = false, tops = [], cols = [], panels = [], colEnd = 0;
const screens = [...document.querySelectorAll('[data-scene]')];

function measure() {
  const was = narrow;
  vw = document.documentElement.clientWidth; vh = sh = innerHeight; narrow = vw <= 900; dpr = Math.min(devicePixelRatio || 1, 2);
  let ch = vh;
  // phones: the browser's toolbar slides away as you scroll and the visible height changes with it.
  // Slides and canvas are sized to the tall screen and the portrait is placed inside the short one, so nothing moves or is rebuilt when it does.
  if (steady.matches && probeS.offsetHeight && probeL.offsetHeight) { vh = probeS.offsetHeight; sh = ch = probeL.offsetHeight; }
  // only touch the bitmap when its size really changed: assigning the same size still wipes the frame
  const cw = Math.round(vw * dpr), chh = Math.round(ch * dpr);
  if (canvas.width !== cw || canvas.height !== chh) { canvas.width = cw; canvas.height = chh; }
  const y = scrollY;
  tops = screens.map((s) => s.getBoundingClientRect().top + y);
  cols = screens.map((s) => { const c = s.querySelector('.col'); const r = c ? c.getBoundingClientRect() : { height: 0, right: 0 }; return { h: r.height, right: r.right }; });
  colEnd = Math.max(0, ...cols.slice(1).map((c) => c.right)); // the first slide is centred, so it does not push the others
  panels = [...document.querySelectorAll('.panel')].map((p) => { const r = p.getBoundingClientRect(); return [r.top + y, r.bottom + y]; });
  if (dots && was !== narrow) build(img);
}
new ResizeObserver(measure).observe(document.body);
measure();

// scroll is read inside the frame loop, never from a scroll listener
function target() { let v = 0; for (let k = 1; k < tops.length; k++) v += clamp01((scrollY + sh - tops[k]) / (sh * 0.92)); return v; }

function sample(img, count) {
  // Photographic stipple: every pixel of the picture may place at most one tiny dot, and the darker
  // the pixel the likelier it does. No outlines are drawn; tone alone builds the face.
  const S = 640, off = document.createElement('canvas'); off.width = off.height = S;
  const o = off.getContext('2d', { willReadFrequently: true });
  o.fillStyle = '#fff'; o.fillRect(0, 0, S, S); o.drawImage(img, 0, 0, S, S);
  const px = o.getImageData(0, 0, S, S).data, M = S * S;
  const d = new Float32Array(M), t = new Float32Array(M), soft = new Float32Array(M), p = new Float32Array(M);
  for (let i = 0; i < M; i++) d[i] = 1 - (px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114) / 255;
  const blur = (src, dst) => { for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { const i = y * S + x; dst[i] = (src[i] * 4 + (src[i - 1] + src[i + 1] + src[i - S] + src[i + S]) * 2 + src[i - S - 1] + src[i - S + 1] + src[i + S - 1] + src[i + S + 1]) / 16; } };
  blur(d, t); blur(t, soft); blur(soft, t); blur(t, soft);
  let sum = 0;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, u = x / S, v = y / S;
    // local contrast keeps eyes, brows and beard texture crisp; the curve leaves skin as a light scatter
    // around the eyes the overall shadow is lifted, while the fine detail (lashes, pupils, brows) is kept
    const eyes = TUNE.eyes * smooth(clamp01(1 - Math.hypot((u - 0.5) / 0.21, (v - 0.365) / 0.085)));
    const tone = clamp01(soft[i] * (1 - eyes) + (1 + TUNE.detail) * (d[i] - soft[i]));
    let q = Math.pow(clamp01((tone - TUNE.paper) / (1 - TUNE.paper - 0.06)), TUNE.gamma);
    // shoulders thin out and dissolve so dark clothing never becomes a solid block or a hard edge
    const low = smooth(clamp01((v - 0.56) / 0.22)), edge = (1 - smooth(clamp01((v - 0.76) / 0.24))) * smooth(clamp01(u / 0.06)) * smooth(clamp01((1 - u) / 0.06));
    p[i] = Math.min(0.82, q * (1 - TUNE.body * low) * edge);
    // the face keeps the density it had with thinner clothing; darker clothing only adds dots, it never borrows them
    sum += Math.min(0.82, q * (1 - 0.68 * low) * edge);
  }
  const k = Math.min(1.25, (count * 0.8) / Math.max(1, sum)), cap = count * 2;
  const ax = new Float32Array(cap), ay = new Float32Array(cap);
  let n = 0;
  for (let y = 0; y < S && n < cap; y++) for (let x = 0; x < S && n < cap; x++) {
    if (rnd() < p[y * S + x] * k) { ax[n] = (x + rnd()) / S; ay[n] = (y + rnd()) / S; n++; }
  }
  // shuffle so dot order is unrelated to position, then keep exactly `count`
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); let w = ax[i]; ax[i] = ax[j]; ax[j] = w; w = ay[i]; ay[i] = ay[j]; ay[j] = w; }
  const hx = new Float32Array(count), hy = new Float32Array(count), sz = new Float32Array(count);
  for (let i = 0; i < count; i++) { const j = n ? i % n : 0; hx[i] = ax[j]; hy[i] = ay[j]; sz[i] = TUNE.size * (0.85 + rnd() * 0.3); }
  return { hx, hy, sz };
}

const extra = {}, sets = {};
let wasUnder = null;
function build(img) {
  N = narrow ? 60000 : 137500;
  const x = new Float32Array(N), y = new Float32Array(N), sx = new Float32Array(N), sy = new Float32Array(N), sp = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = rnd() * 6.283, r = 0.25 + rnd() * 0.75;
    sx[i] = Math.cos(a) * r; sy[i] = Math.sin(a) * r; sp[i] = 0.05 + rnd() * 0.1;
    x[i] = rnd() * vw; y[i] = rnd() * vh;
  }
  // per-dot half of the shimmer, so the frame needs four trig calls instead of two per dot
  const s1 = new Float32Array(N), c1 = new Float32Array(N), s2 = new Float32Array(N), c2 = new Float32Array(N);
  for (let i = 0; i < N; i++) { s1[i] = Math.sin(i * 0.37); c1[i] = Math.cos(i * 0.37); s2[i] = Math.sin(i * 0.53); c2[i] = Math.cos(i * 0.53); }
  dots = { ...sample(img, N), x, y, sx, sy, sp, s1, c1, s2, c2 };
  for (const k in sets) delete sets[k]; // old sets are the wrong length after a rebuild
  sets[0] = dots;
  pump();
}
// the other chapters are sampled one at a time in idle moments, nearest chapter first, so loading never stalls a frame
let pumping = false;
const later = window.requestIdleCallback ? (fn) => requestIdleCallback(fn, { timeout: 600 }) : (fn) => setTimeout(fn, 200);
// touch screens: the page scrolls on the compositor, and every canvas frame drawn meanwhile makes that scroll stutter.
// So nothing is drawn while the page is moving; the portrait re-forms for the new slide once it comes to rest.
const touch = matchMedia('(hover:none) and (pointer:coarse)');
let lastY = scrollY, movedAt = -1e9, held = false;
function pump() {
  if (pumping || !dots) return;
  const here = Math.round(s), todo = Object.keys(extra).filter((k) => !sets[k]).sort((a, b) => Math.abs(a - here) - Math.abs(b - here));
  if (!todo.length) return;
  pumping = true;
  later(() => {
    pumping = false;
    if (touch.matches && performance.now() - movedAt < 160) { setTimeout(pump, 160); return; } // never sample mid-scroll
    const k = todo[0]; if (dots && !sets[k]) sets[k] = sample(extra[k], N); pump();
  });
}

let s = target(), px = -9999, py = -9999, last = performance.now(), clock = 0, intro = reduce ? 1 : 0;
addEventListener('pointermove', (e) => { px = e.clientX; py = e.clientY; }, { passive: true });
const clearPoint = () => { px = py = -9999; };
document.documentElement.addEventListener('pointerleave', clearPoint);
addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') clearPoint(); }, { passive: true });
addEventListener('pointercancel', clearPoint, { passive: true });

function strokePath(pts, bx, by, box, progress, wob) {
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  len *= box * dpr;
  ctx.setLineDash([len * progress, len + 4]);
  ctx.beginPath();
  pts.forEach(([u, v], i) => { const X = Math.min(vw - 5, Math.max(5, bx + u * box + Math.sin(i * 7.3 + wob) * 0.8)) * dpr, Y = (by + v * box + Math.cos(i * 5.1 + wob) * 0.8) * dpr; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
  ctx.stroke();
}

// Pacing. Screens faster than ~100 Hz are drawn at 60, a resting portrait at 30 (only a sub-pixel shimmer moves then).
// If frames still run slow, fewer and slightly larger dots are drawn until they do not: q is the share drawn.
let lastDraw = 0, idle = false, calm = 0, covered = false, cost = 0, lag = 16, q = 1, ticks = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const tg = target();
  if (touch.matches && !reduce) {
    const yNow = scrollY;
    // the last stretch of a swipe settling on a section creeps along for a long time: once it is nearly there and slow, treat it as arrived
    const dy = Math.abs(yNow - lastY), near = Math.abs(tg - Math.round(tg)) < 0.05 && dy < 2.5;
    if (yNow !== lastY) { lastY = yNow; if (!near) movedAt = now; }
    const moving = now - movedAt < 70, far = Math.abs(tg - s) > 0.5;
    const hold = moving && far; // the slide under the portrait has changed: fade the old one out (opacity only, no drawing)
    if (hold !== held) { held = hold; canvas.classList.toggle('hold', hold); }
    if (moving) { last = now; return; }
    if (far) s = tg + (s < tg ? -0.24 : 0.24); // at rest: start loose and gather into the slide that is on screen
  }
  const gap = now - lastDraw;
  if (gap < 11 || (idle && gap < 30 && Math.abs(tg - s) < 0.002)) return;
  lastDraw = now;
  const t0 = performance.now();
  draw(now, tg);
  if (covered || reduce) return;
  cost += (performance.now() - t0 - cost) * 0.1;
  if (!idle && gap < 250) lag += (gap - lag) * 0.1;
  if (++ticks % 20 === 0) {
    // on phones the ink buffer makes drawing cost the whole story; a browser capped at 30 fps (low power mode) must not thin the sketch
    const slow = narrow ? cost > 11 : cost > 12 || lag > 21, fast = narrow ? cost < 8 : cost < 9.5 && lag < 18.5;
    if (slow) q = Math.max(0.4, q - 0.08); else if (fast && q < 1) q = Math.min(1, q + 0.03);
    window.__pf = { cost: +cost.toFixed(2), lag: +lag.toFixed(1), q: +q.toFixed(2), n: N };
  }
}
const PHONE_INK = 1.28;
let hotIdx = new Int32Array(24000), hotN = 0; // dots under the pointer, drawn in blue after the rest
let ink = null, outImg = null, out32 = null, inkW = 0, inkH = 0;
function draw(now, tg) {
  const dt = Math.min(0.05, (now - last) / 1000), step = dt * 60; last = now;
  if (!reduce) clock += dt;
  intro = Math.min(1, intro + dt * 0.6);
  const pace = touch.matches ? 2.2 : 1.8; // phones re-form the portrait after every swipe; desktop gathers briskly too so big screens do not wait
  s += (tg - s) * (reduce ? 1 : Math.min(1, dt * 5 * pace));
  if (!dots) return;
  // nothing to draw while an opaque content panel covers the whole screen: wipe once, then do no canvas work
  const top = scrollY; let hid = false; for (let i = 0; i < panels.length; i++) if (top >= panels[i][0] && top + vh <= panels[i][1]) { hid = true; break; }
  if (hid) { if (!covered) { covered = true; ctx.clearRect(0, 0, canvas.width, canvas.height); } return; }
  covered = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const k = Math.min(CHAPTERS.length - 1, Math.round(s)), away = Math.abs(s - k);
  const settle = smooth(1 - clamp01(away / 0.3)) * smooth(clamp01((intro - 0.55) / 0.45));
  const scatter = reduce ? 0 : smooth(clamp01(away / 0.5)) * 0.55;

  // where the portrait sits: beside the words on wide screens, beneath them on phones
  // sized from the room the chapter's text leaves, so the two never overlap
  const under = narrow || k === 0; // portrait sits under the words: always on phones, and on the first slide
  if (under !== wasUnder) { wasUnder = under; document.documentElement.classList.toggle('hero-centred', under && !narrow); }
  // the last slide is shorter on tablets and desktop so the footer shows beneath it: the portrait keeps to the part that is visible
  const peek = k === CHAPTERS.length - 1 && vw >= 700, PH = peek ? vh * 0.64 : vh;
  const room = PH - (k ? vh * 0.08 : 0) - (narrow ? 96 : 112) - (cols[k] ? cols[k].h : 0) - (narrow ? 48 : 34);
  const box = narrow ? Math.max(140, Math.min(vw * 0.74, vh * 0.42, room)) : under ? Math.max(240, Math.min(vh * 0.66, vw * 0.5, room)) : Math.max(220, Math.min(vh * 0.78, vw * 0.44, vw - colEnd - 70, peek ? PH - 108 : 1e9));
  const bx = under ? (vw - box) / 2 : Math.min(vw - box - 16, Math.max(colEnd + 36, vw * 0.71 - box / 2 + (k % 2 ? 6 : -6) * settle));
  const by = under ? PH - box - 14 : peek ? 92 + (PH - 92 - box) / 2 : vh * 0.53 - box / 2;

  const { x, y, sx, sy, sp, s1, c1, s2, c2 } = dots, { hx, hy, sz } = sets[k] || dots;
  const R = narrow ? 60 : 95, unit = Math.max(1, (box / 640) * dpr * 1.7) * (narrow ? PHONE_INK : 1);
  // the word being written, if any: the last `wn` dots (dot order is random, so they come from all over the portrait)
  let wp = null, wn = 0, wcx = 0, wcy = 0, wt = 0, whalf = 0;
  if (!reduce && settle > 0.97 && document.fonts.check('800 20px "Schibsted Grotesk"')) {
    const T = 7.5, n = Math.floor(clock / T); wt = clock - n * T;
    if (wt > 0.5 && wt < 6) {
      const list = WORDS[k], text = list[n % list.length], F = Math.max(18, Math.round(box * (narrow ? 0.085 : 0.078))), key = text + F + (narrow ? 'n' : 'w');
      let wc = wcache.get(key); if (!wc) { wc = wordPts(text, F, narrow ? 0.85 : 1.45); wcache.set(key, wc); }
      wp = wc.pts; whalf = wc.half; wn = Math.min(narrow ? 3600 : 4200, wp.length / 2);
      const heroWide = k === 0 && !narrow, right = n % 2 === 1;
      wcx = bx + box * (heroWide ? (right ? 1.36 : -0.36) : 0.84);
      wcx = Math.min(vw - whalf - 14, Math.max((narrow || under ? (heroWide ? 48 : 14) : colEnd + 14) + whalf, wcx)); // 48: clear of the section guide on the left edge
      wcy = by + box * (heroWide ? (n % 4 > 1 ? 0.62 : 0.3) : 0.08);
    }
  }
  const w0 = N - wn, i0 = N - Math.round(N * q), grow = unit / Math.sqrt(q);
  const sA = Math.sin(clock * 0.9) * 0.35, cA = Math.cos(clock * 0.9) * 0.35, sB = Math.sin(clock * 0.7) * 0.35, cB = Math.cos(clock * 0.7) * 0.35;
  if (wn || settle <= 0.97) calm = clock + 1.6;
  idle = clock > calm && (px < bx - R || px > bx + box + R || py < by - R || py > by + box + R);
  ctx.fillStyle = '#1b201e';
  const soft = narrow && !window.__hard, W = canvas.width, H = canvas.height;
  let minX = W, minY = H, maxX = 0, maxY = 0;
  if (soft && (!ink || inkW !== W || inkH !== H)) { ink = new Float32Array(W * H); outImg = ctx.createImageData(W, H); out32 = new Uint32Array(outImg.data.buffer); inkW = W; inkH = H; }
  hotN = 0;
  for (let i = i0; i < N; i++) {
    let tx = bx + hx[i] * box + sx[i] * scatter * box, ty = by + hy[i] * box + sy[i] * scatter * box;
    if (i >= w0) { const j = i - w0, f = j / wn; if (wt > 0.5 + f * 0.9 && wt < 5.1 + f * 0.9) { tx = wcx + wp[j * 2]; ty = wcy + wp[j * 2 + 1]; } }
    const ddx = tx - px, ddy = ty - py, d2 = ddx * ddx + ddy * ddy;
    let near = false;
    if (d2 < R * R) {
      const d = Math.sqrt(d2) || 1;
      const f = 1 - d / R, push = narrow ? 34 : 14; tx += (ddx / d) * f * f * push; ty += (ddy / d) * f * f * push; // desktop: a gentle nudge, so the face stays whole inside the ring
      // desktop: a loose ring of dots around the pointer turns blue, with a light sprinkle inside it
      if (!narrow) { const h = (i * 0.618034) % 1, u = d / R; const g = (u - 0.44) / 0.09; near = h < 0.14 * Math.exp(-g * g) + (u < 0.44 ? 0.03 : 0.01); }
    }
    if (!reduce) { tx += sA * c1[i] + cA * s1[i]; ty += cB * c2[i] - sB * s2[i]; } // faint living shimmer
    if (reduce) { x[i] = tx; y[i] = ty; } else { const kf = Math.min(1, sp[i] * step * pace); x[i] += (tx - x[i]) * kf; y[i] += (ty - y[i]) * kf; }
    const size = sz[i] * grow;
    if (!soft) { if (near && hotN < hotIdx.length) hotIdx[hotN++] = i; else ctx.fillRect(x[i] * dpr, y[i] * dpr, size, size); continue; }
    // phones: add the dot's coverage to the ink buffer (same anti-aliased square, no draw call)
    const X = x[i] * dpr, Y = y[i] * dpr, X1 = X + size, Y1 = Y + size;
    if (X < 0 || Y < 0 || X1 >= W || Y1 >= H) continue;
    const xa = X | 0, ya = Y | 0, xb = Math.ceil(X1), yb = Math.ceil(Y1);
    if (xa < minX) minX = xa; if (xb > maxX) maxX = xb; if (ya < minY) minY = ya; if (yb > maxY) maxY = yb;
    for (let qy = ya; qy < yb; qy++) {
      const cy = (qy + 1 < Y1 ? qy + 1 : Y1) - (qy > Y ? qy : Y), row = qy * W;
      for (let qx = xa; qx < xb; qx++) {
        const v = ink[row + qx] + ((qx + 1 < X1 ? qx + 1 : X1) - (qx > X ? qx : X)) * cy * 255;
        ink[row + qx] = v > 255 ? 255 : v;
      }
    }
  }
  if (hotN) { ctx.fillStyle = HOT; for (let j = 0; j < hotN; j++) { const i = hotIdx[j], size = sz[i] * grow * 1.3; ctx.fillRect(x[i] * dpr, y[i] * dpr, size, size); } }
  if (soft && maxX > minX) {
    // one pass turns ink into pixels and empties the buffer; one call puts them on the canvas
    for (let qy = minY; qy < maxY; qy++) { const row = qy * W; for (let qx = minX; qx < maxX; qx++) { const v = ink[row + qx]; out32[row + qx] = v ? (v << 24) | 0x1e201b : 0; ink[row + qx] = 0; } }
    ctx.putImageData(outImg, 0, 0, minX, minY, maxX - minX, maxY - minY);
  }

  if (settle < 0.01) return;
  const ch = CHAPTERS[k];

  // doodle, drawn on as the chapter settles
  ctx.globalAlpha = settle; ctx.strokeStyle = HOT; ctx.lineWidth = 2.2 * dpr; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (!sets[k]) ch.doodle.forEach((path, i) => strokePath(path, bx, by, box, clamp01(settle * 1.4 - i * 0.06), Math.floor(clock * 3) * 0.9));

  // margin note with a hand-drawn arrow to the portrait
  ctx.fillStyle = HOT; ctx.font = `600 ${Math.round((narrow ? 21 : 27 * Math.max(1, Math.min(1.7, vw / 1600))) * dpr)}px Caveat, cursive`;
  const nx = narrow ? vw / 2 : bx + box * 0.2, ny = narrow ? by - 14 : by + box * 0.02;
  const fit = narrow ? Math.min(1, ((vw - 24) * dpr) / ctx.measureText(ch.note).width) : 1;
  ctx.save(); ctx.translate(nx * dpr, ny * dpr); ctx.rotate(-0.06); ctx.scale(fit, fit);
  ctx.textAlign = narrow ? 'center' : 'right'; ctx.fillText(ch.note, 0, 0); ctx.restore();
  ctx.setLineDash([]); ctx.lineWidth = 1.8 * dpr;
  if (!narrow) {
    const ax = nx + 8, ay = ny + 6, ex = bx + box * 0.3, ey = by + box * 0.17;
    ctx.beginPath(); ctx.moveTo(ax * dpr, ay * dpr); ctx.quadraticCurveTo((ex + 4) * dpr, (ay - 4) * dpr, ex * dpr, ey * dpr);
    ctx.moveTo((ex - 9) * dpr, (ey - 6) * dpr); ctx.lineTo(ex * dpr, ey * dpr); ctx.lineTo((ex + 6) * dpr, (ey - 10) * dpr); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

img.onload = () => { build(img); document.fonts.load('600 24px Caveat').finally(() => requestAnimationFrame(frame)); };
img.src = CHAPTER_IMAGES[0];
for (const k in CHAPTER_IMAGES) { if (+k === 0) continue; const im = new Image(); im.decoding = 'async'; im.onload = () => { extra[k] = im; pump(); }; im.src = CHAPTER_IMAGES[k]; }
