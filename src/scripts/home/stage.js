// The home page: one set of dots that spells the name, breaks into the project dots,
// and then becomes a picture of each project. One click or tap moves one whole stop; nothing depends on scrolling.
// The words are ordinary HTML; this draws behind them and decides which stop is showing.
import { TAU, clamp, lerp, range, smooth, easeInOut, easeOutBack, rgb, css, mix, rng } from './util.js';
import { WORLDS } from './worlds.js';

const PAPER = rgb('#a9bbd3'), INK = '#181a22';
const NAME_INKS = ['#2f5fa5', '#6d5fd0', '#ee5a38', '#f3c32c'].map(rgb);
const SIZES = [0.8, 0.95, 1.1, 1.3, 1.55, 1.8];
const INTRO_END = 4.6;

export function startHome() {
  const $ = (s) => document.querySelector(s);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cv = $('#cv'), ctx = cv.getContext('2d');
  const sections = [...document.querySelectorAll('.stop')], copies = sections.map((s) => s.querySelector('.copy'));
  // Stops: 0 the name, 1 the dots, 2+ one world each.
  const stops = sections.map((s, i) => i < 2 ? { id: s.id, bg: PAPER, fg: INK } : { id: s.id, bg: rgb(s.dataset.color), fg: s.dataset.fg, name: s.dataset.name, kind: s.dataset.kind, world: s.id });
  const last = stops.length - 1;

  let vw = 0, vh = 0, dpr = 1, mobile = false, N = 0, cx = 0, cy = 0, R = 0;
  let nameX, nameY, nameC, nameS = 3, delay, bend, scatterX, scatterY, pushX, pushY, startX, startY, bufs = [], order;
  let bigs = [], pos = 0, jump = null, waiting = null, time = 0, intro = 0, rush = 1, ready = false;
  let mouse = { x: -999, y: -999, gx: 0, gy: 0, sx: 0, sy: 0 }, hover = null, drag = null, sparks = [], shapes = {};
  let spots = []; // where each stop's picture sits, and how big it is
  const turn = stops.map(() => ({ yaw: 0, v: 0 }));

  /* ---------- sizes, and where everything goes ---------- */
  function sampleName() {
    const c = document.createElement('canvas'), o = c.getContext('2d', { willReadFrequently: true });
    const font = (px) => `600 ${px}px "Fredoka Variable", sans-serif`, text = 'ajai.';
    o.font = font(200);
    const fs = Math.min(200 * Math.min(vw * (mobile ? 0.78 : 0.72), 1120) / o.measureText(text).width, vh - 210), W = Math.ceil(vw), H = Math.ceil(fs * 1.5);
    c.width = W; c.height = H; o.font = font(fs); o.textAlign = 'center'; o.fillText(text, W / 2 - (mobile ? 12 : 0), H * 0.72);
    const img = o.getImageData(0, 0, W, H).data;
    let step = Math.max(4, fs / 60), pts;
    for (;;) {
      pts = [];
      for (let y = step / 2; y < H; y += step) for (let x = step / 2; x < W; x += step) if (img[((y | 0) * W + (x | 0)) * 4 + 3] > 130) pts.push([x, y]);
      if (pts.length <= N) break;
      step *= 1.02;
    }
    const xs = pts.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), top = (vh < 560 ? vh / 2 - 38 : vh * (mobile ? 0.44 : 0.5)) - H * 0.72 + fs * 0.27, Rn = rng(4);
    nameS = step * 0.43;
    for (let i = 0; i < N; i++) {
      const p = pts[i % pts.length], u = (p[0] - x0) / (x1 - x0) * 3, k = Math.min(2, Math.floor(u)), f = smooth((u - k - (k === 2 ? 0.62 : 0.25)) / (k === 2 ? 0.06 : 0.5));
      nameX[i] = p[0]; nameY[i] = p[1] + top; nameC[i] = NAME_INKS[Rn() < f ? k + 1 : k]; // two inks, mixed dot by dot like a print
    }
    nameX.count = pts.length;
  }
  function layoutDots() {
    // Six sizes in random places, as far apart as they will go.
    const base = vh < 560 ? vw / 34 : clamp(Math.min(vw, vh) * (mobile ? 0.075 : 0.062), 24, 58), rand = Math.random, sizes = SIZES.slice().sort(() => rand() - 0.5), places = [];
    const worlds = stops.slice(2), left = mobile ? 14 : 40, right = mobile ? 44 : 110, top = mobile ? 120 : 130, bottom = vh - (mobile ? 130 : 110);
    worlds.forEach((_, k) => {
      const r = base * sizes[k], pad = Math.max(r, 74); let best = null, gap = -1e9;
      const wide = vw - left - right - 2 * pad, column = vh < 560 ? (k + 0.5) / worlds.length : 0; // on a low screen, one per column
      for (let t = 0; t < 160; t++) {
        const x = left + pad + (column || rand()) * wide, y = top + r + rand() * (bottom - top - 2 * r);
        const g = Math.min(...places.map((q) => Math.hypot(q.x - x, (q.y - y) * 0.78) - q.r - r), 1e6);
        if (g > gap) { gap = g; best = { x, y, r }; }
      }
      places.push(best);
    });
    const slot = places.map((_, k) => k).sort(() => rand() - 0.5);
    bigs.forEach((b, k) => Object.assign(b, places[slot[k]]));
    const Rn = rng(12);
    for (let i = 0; i < N; i++) { const b = bigs[i % bigs.length], a = Rn() * TAU, d = Math.sqrt(Rn()) * b.r * 0.85; startX[i] = b.x + Math.cos(a) * d; startY[i] = b.y + Math.sin(a) * d; }
  }
  function measure() {
    vw = document.documentElement.clientWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    const was = mobile; mobile = vw < 760;
    cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
    const n = mobile ? 1900 : 2600;
    if (n !== N || was !== mobile) {
      N = n;
      const f = () => new Float32Array(N), Rn = rng(7);
      nameX = f(); nameY = f(); nameC = new Array(N); delay = f(); bend = f(); scatterX = f(); scatterY = f(); pushX = f(); pushY = f(); startX = f(); startY = f();
      for (let i = 0; i < N; i++) { delay[i] = Rn(); bend[i] = Rn() * 2 - 1; scatterX[i] = Rn(); scatterY[i] = Rn(); }
      bufs = [0, 1].map(() => ({ x: f(), y: f(), z: f(), s: f(), f: new Uint8Array(N), c: new Array(N), axes: [] }));
      order = Array.from({ length: N }, (_, i) => i); shapes = {};
    }
    cx = mobile ? vw * 0.48 : vw * 0.675; cy = mobile ? vh * 0.35 : vh * 0.5; R = mobile ? Math.min(vw * 0.31, vh * 0.215) : Math.min(vw * 0.205, vh * 0.36);
    // On a phone the picture takes whatever room the words leave above them.
    spots = copies.map((el, i) => {
      if (!mobile || i < 2) return { cx, cy, R };
      const room = el.firstElementChild.offsetTop - 64;
      return { cx, cy: 64 + room / 2, R: Math.min(vw * 0.31, room / 2.25) };
    });
    sampleName(); layoutDots();
  }
  const shape = (id) => shapes[id] || (shapes[id] = WORLDS[id](N));

  /* ---------- moving between stops ---------- */
  // Every move is one whole stop: its colour floods out from whatever was clicked.
  function go(i, from, remember = true) {
    if (i < 0 || i > last) return;
    if (remember) { const url = i ? '#' + stops[i].id : location.pathname + location.search; if (i !== (waiting || jump || { b: pos }).b) history.pushState(null, '', url); }
    if (jump) { waiting = i === jump.b ? null : { b: i, from }; return; } // clicked again before it landed: go there next
    if (i === pos) return;
    if (!ready) { intro = INTRO_END; ready = true; document.body.classList.add('ready'); }
    jump = { a: pos, b: i, t: calm ? 1 : 0, from };
  }

  /* ---------- the four kinds of picture ---------- */
  function fill(buf, k, other, origin) {
    const st = stops[k];
    buf.sorted = false; buf.over = null;
    if (k === 0) {
      const t0 = 2.1;
      for (let i = 0; i < N; i++) {
        const spare = i >= nameX.count, d = t0 + (i % bigs.length) * 0.13 + delay[i] * 0.5, q = ready ? 1 : smooth(range(intro, d, d + 1.4)), arc = Math.sin(q * Math.PI) * bend[i] * 70;
        buf.x[i] = lerp(startX[i], nameX[i], q) + arc * 0.6; buf.y[i] = lerp(startY[i], nameY[i], q) - arc * 0.4;
        buf.s[i] = spare || (!ready && intro < d) ? 0 : nameS; buf.c[i] = nameC[i]; buf.f[i] = 0;
      }
      return;
    }
    if (k === 1) { // nothing but the big dots: small ones scatter from the name, or wait inside the dot they belong to
      const b = other > 1 ? origin || bigs[other - 2] : null;
      for (let i = 0; i < N; i++) {
        if (b) { const a = i * 2.39996, d = Math.sqrt(delay[i]) * b.r * 0.8; buf.x[i] = b.x + Math.cos(a) * d; buf.y[i] = b.y + Math.sin(a) * d; }
        else { buf.x[i] = scatterX[i] * vw; buf.y[i] = scatterY[i] * vh; }
        buf.s[i] = 0; buf.c[i] = nameC[i]; buf.f[i] = 0;
      }
      return;
    }
    const { cx, cy, R } = buf.spot = spots[k], w = shape(st.world), T = turn[k], sway = w.sway ?? 0.5;
    const yaw = w.yaw + T.yaw + (w.spin || 0) * time + mouse.sx * sway, pitch = w.pitch + mouse.sy * sway * 0.6 + (w.wobble || 0) * Math.sin(time * 0.7);
    const ca = Math.cos(yaw), sa = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), R1 = R * (w.zoom || 1), X = buf.x, Y = buf.y, Z = buf.z, S = buf.s;
    buf.sorted = !!w.sorted;
    w.frame((i, x, y, z, s, c, f = 0, nx, ny, nz) => {
      const x1 = ca * x + sa * z, z1 = ca * z - sa * x, z2 = sp * y + cp * z1, p = f ? 1 : 1 + z2 * 0.1;
      X[i] = cx + x1 * R1 * p; Y[i] = cy - (cp * y - sp * z1) * R1 * p; Z[i] = z2; buf.c[i] = c; buf.f[i] = f;
      S[i] = nx !== undefined && sp * ny + cp * (ca * nz - sa * nx) < 0.02 ? 0 : s * R1 * p; // faces turned away are not drawn
    }, time);
    // How a unit step along x, y and z looks on screen, for drawing cube faces.
    const ex = [ca, sa * sp], ey = [0, -cp], ez = [sa, -ca * sp];
    ez[1] = ca * sp; ex[1] = -sa * sp;
    buf.axes = [null, [ex, ez], [ez, ey], [ex, ey]];
    buf.over = w.over; buf.labels = w.labels; buf.graph = w.graph;
  }

  /* ---------- drawing ---------- */
  function graphPaper(c, a) {
    const g = 24;
    [[g, '#cfe3f5'], [g * 5, '#9cc3e6']].forEach(([d, col]) => {
      c.strokeStyle = col; c.globalAlpha = a; c.lineWidth = 1; c.beginPath();
      for (let x = 0.5; x < vw; x += d) { c.moveTo(x, 0); c.lineTo(x, vh); }
      for (let y = 0.5; y < vh; y += d) { c.moveTo(0, y); c.lineTo(vw, y); }
      c.stroke();
    });
    c.globalAlpha = 1;
  }
  function paintGround(k) {
    const st = stops[k]; ctx.fillStyle = css(st.bg); ctx.fillRect(0, 0, vw, vh);
    if (st.world === 'desk') graphPaper(ctx, 1);
    if (st.world === 'your-sky') { const g = ctx.createLinearGradient(0, 0, 0, vh); g.addColorStop(0, 'rgba(3,7,22,.7)'); g.addColorStop(1, 'rgba(48,72,170,.55)'); ctx.fillStyle = g; ctx.fillRect(0, 0, vw, vh); }
  }
  // A riso dot: flat ink, a second plate slightly out of register, and flecks where the ink missed.
  function bigDot(x, y, r, st, seed) {
    if (r < 0.5) return;
    ctx.fillStyle = css(mix(st.bg, [20, 22, 40], 0.45), 0.5); ctx.beginPath(); ctx.arc(x + r * 0.08, y + r * 0.08, r, 0, TAU); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip(); ctx.fillStyle = css(st.bg); ctx.fillRect(x - r, y - r, r * 2, r * 2);
    const q = rng(seed), fleck = st.world === 'desk' ? 'rgba(61,111,182,.5)' : 'rgba(255,250,240,.85)';
    if (st.world === 'desk') { ctx.strokeStyle = '#b9d5ee'; ctx.lineWidth = 1; ctx.beginPath(); for (let d = -r; d < r; d += 9) { ctx.moveTo(x + d, y - r); ctx.lineTo(x + d, y + r); ctx.moveTo(x - r, y + d); ctx.lineTo(x + r, y + d); } ctx.stroke(); }
    ctx.fillStyle = fleck; for (let i = 0; i < 16; i++) { ctx.beginPath(); ctx.arc(x + (q() * 2 - 1) * r, y + (q() * 2 - 1) * r, Math.max(0.7, r * 0.018), 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  function drawBigs(m, fadeFor, keep) {
    // m: 0 at the name, 1 at the dots.
    bigs.forEach((b, k) => {
      const st = stops[k + 2], tp = 0.15 + k * 0.26, tm = 2.1 + k * 0.13;
      const inIntro = easeOutBack(range(intro, tp, tp + 0.55), 1.9) * (1 - smooth(range(intro, tm, tm + 0.75)));
      let pop = ready ? easeOutBack(range(m, 0.35 + k * 0.05, 0.75 + k * 0.05), 1.6) : inIntro;
      if (keep !== k) pop *= 1 - fadeFor;
      b.grow = lerp(b.grow || 1, hover === k ? 1.14 : 1, calm ? 1 : 0.18);
      const bob = calm ? 0 : Math.sin(time * 1.1 + k * 1.7) * 2.4, r = b.r * Math.max(0, pop) * b.grow; b.at = [b.x, b.y + bob, r];
      if (keep === k && fadeFor > 0.02) return;
      bigDot(b.x, b.y + bob, r, st, k * 5 + 3);
      if (hover === k && r > 4) for (let j = 0; j < 18; j++) { const a = j / 18 * TAU + time * 0.7, q = r + 11; ctx.fillStyle = css(j % 3 ? st.world === 'desk' ? rgb('#3d6fb6') : st.bg : rgb(INK)); ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * q, b.y + bob + Math.sin(a) * q, 2.4, 0, TAU); ctx.fill(); }
      const la = ready ? smooth(range(m, 0.7, 1)) * (1 - fadeFor) : 0;
      if (la > 0.02) { ctx.globalAlpha = la; ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.font = `600 ${mobile ? 16 : 18}px "Fredoka Variable", sans-serif`; ctx.fillText(st.name, b.x, b.y + b.r + 27); ctx.globalAlpha = 1; }
    });
  }
  function drawDots(A, B, t, reach) {
    const pushOn = reach > 0, reach2 = reach * reach, only = !B, face = [];
    const from = A, to = B || A, main = t > 0.5 ? to : from;
    if (main.sorted) order.sort((a, b) => main.z[a] - main.z[b]);
    for (const k of [1, 2, 3]) face[k] = main.axes && main.axes[k];
    let lastStyle = '';
    for (let m = 0; m < N; m++) {
      const i = main.sorted ? order[m] : m;
      let x, y, s, c, f = 0;
      if (only) { x = from.x[i]; y = from.y[i]; s = from.s[i]; c = from.c[i]; f = from.f[i]; }
      else {
        const q = calm ? (t < 0.5 ? 0 : 1) : smooth((t - 0.12 - delay[i] * 0.38) / 0.5), arc = Math.sin(q * Math.PI) * bend[i] * 80;
        x = lerp(from.x[i], to.x[i], q) + arc; y = lerp(from.y[i], to.y[i], q) - arc * 0.6; s = lerp(from.s[i], to.s[i], q);
        c = q <= 0 ? from.c[i] : q >= 1 ? to.c[i] : mix(from.c[i], to.c[i], q);
        if (q > 0.93 && t > 0.5) f = to.f[i]; else if (q < 0.07 && t <= 0.5) f = from.f[i];
      }
      if (pushOn) { // the dots lean away from the pointer
        const dx = x - mouse.x, dy = y - mouse.y, d2 = dx * dx + dy * dy; let gx = 0, gy = 0;
        if (d2 < reach2) { const d = Math.sqrt(d2) || 1, k = 1 - d / reach; gx = dx / d * k * k * 46; gy = dy / d * k * k * 46; }
        pushX[i] += (gx - pushX[i]) * 0.18; pushY[i] += (gy - pushY[i]) * 0.18;
      } else { pushX[i] *= 0.85; pushY[i] *= 0.85; }
      x += pushX[i]; y += pushY[i];
      if (s < 0.25) continue;
      const style = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; if (style !== lastStyle) { ctx.fillStyle = style; lastStyle = style; }
      if (f) {
        const [u, v] = face[f], k = s * 1.01, ux = u[0] * k, uy = u[1] * k, wx = v[0] * k, wy = v[1] * k;
        ctx.beginPath(); ctx.moveTo(x - ux - wx, y - uy - wy); ctx.lineTo(x + ux - wx, y + uy - wy); ctx.lineTo(x + ux + wx, y + uy + wy); ctx.lineTo(x - ux + wx, y - uy + wy); ctx.fill();
      } else { ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill(); }
    }
  }
  function flourish(buf, k) {
    const { cx, cy, R } = buf.spot;
    if (buf.over) buf.over(ctx, (i) => [buf.x[i], buf.y[i]], k, time, R);
    if (buf.labels && k > 0.3) { ctx.globalAlpha = smooth(range(k, 0.3, 1)); ctx.fillStyle = '#1d2a36'; ctx.textAlign = 'center'; ctx.font = `600 ${mobile ? 13 : 17}px "Fredoka Variable", sans-serif`; buf.labels.forEach(([s, x, y]) => ctx.fillText(s, cx + x * R, cy - y * R)); ctx.globalAlpha = 1; }
  }

  function burst(x, y, k) {
    if (calm) return;
    const cols = { wonderla: ['#f1d535', '#ffffff', '#c9c8fb'], township: ['#f2b632', '#ffe08a', '#fff3e2'], 'your-sky': ['#ffffff', '#b5d6ff', '#ffd2a0'], me: ['#2f5fa5', '#f3c32c', '#ffc9d8', '#46b3ae'], blog: ['#1d2a36', '#fffef4', '#d9432f'] }[stops[k].world] || ['#e4572e', '#3d6fb6', '#3f9b6e', '#e9b949'];
    for (let i = 0; i < 46; i++) { const a = i / 46 * TAU, v = (i % 2 ? 230 : 140) * (0.8 + Math.random() * 0.4); sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: 0, d: 0.9 + Math.random() * 0.5, c: cols[i % cols.length], r: 2 + Math.random() * 3.4 }); }
    if (sparks.length > 300) sparks.splice(0, sparks.length - 300);
  }

  /* ---------- each frame ---------- */
  let prev = 0, shown = -1;
  function frame(now) {
    const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
    if (!calm) time += dt;
    if (!ready) { intro += dt * rush; if (intro >= INTRO_END || calm) { ready = true; document.body.classList.add('ready'); } }
    mouse.sx += (mouse.gx - mouse.sx) * 0.06; mouse.sy += (mouse.gy - mouse.sy) * 0.06;
    turn.forEach((T) => { if (!drag) { T.yaw += T.v * dt; T.v *= Math.pow(0.12, dt); } });

    let a, b, t, origin = null;
    if (jump) {
      jump.t = Math.min(1, jump.t + dt / (waiting ? 0.45 : 1.15)); ({ a, b } = jump); t = jump.t; origin = jump.from;
      if (jump.t >= 1) {
        pos = a = b; t = 0; b = null; origin = null; jump = null;
        if (waiting) { const w = waiting; waiting = null; go(w.b, w.from, false); }
      }
    } else { a = pos; t = 0; b = null; }
    const near = b !== null && t > 0.36 ? b : a;
    if (near !== shown) {
      shown = near; const st = stops[near];
      document.documentElement.style.setProperty('--fg', st.fg); document.body.dataset.at = st.id;
      updateBar(near);
      railButtons.forEach((el, i) => i === near ? el.setAttribute('aria-current', 'step') : el.removeAttribute('aria-current'));
    }
    const along = b === null ? a : lerp(a, b, easeInOut(t));
    bead.style.transform = `translateY(${along * RAIL}px)`;

    const A = bufs[0], B = bufs[1];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fill(A, a, b, origin); if (b !== null) fill(B, b, a, b === 1 ? null : origin);
    // Going back to the dots, a project shrinks into its own dot again.
    const closing = a > 1 && b === 1;
    paintGround(closing ? 1 : a);
    const isWorld = (k) => k !== null && k > 1, flood = calm ? (t < 0.5 ? 0 : 1) : easeInOut(range(t, 0, 0.62));
    // Dots layer (the name and the map), under any flood.
    const mapA = a < 2, mapM = a === 0 ? (b === 1 ? t : 0) : a === 1 ? (b === 0 ? 1 - t : 1) : 0;
    const chosen = isWorld(b) ? b - 2 : null;
    if (mapA) drawBigs(mapM, chosen !== null ? smooth(range(t, 0, 0.3)) : 0, a === 1 ? chosen : null);
    if (closing) {
      const d = bigs[a - 2], full = Math.hypot(Math.max(d.x, vw - d.x), Math.max(d.y, vh - d.y)) * 1.04, r = lerp(full, d.r, flood);
      drawBigs(1, 0, null);
      if (flood < 0.98) { ctx.save(); ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, TAU); ctx.clip(); paintGround(a); ctx.restore(); }
    } else if (b !== null && (isWorld(a) || isWorld(b))) {
      let o = origin || (a === 1 && isWorld(b) ? { x: bigs[b - 2].x, y: bigs[b - 2].y, r: bigs[b - 2].r } : { x: cx, y: vh + 40, r: 40 });
      const full = Math.hypot(Math.max(o.x, vw - o.x), Math.max(o.y, vh - o.y)) * 1.04, r = lerp(a === 1 ? o.r : 0, full, flood);
      if (!isWorld(a) && isWorld(b) && a === 1 && flood < 0.2) bigDot(o.x, o.y, r, stops[b], (b - 2) * 5 + 3);
      else if (r > 0) { ctx.save(); ctx.beginPath(); ctx.arc(o.x, o.y, r, 0, TAU); ctx.clip(); paintGround(b); if (b < 2) drawBigs(b, 0, null); ctx.restore(); }
    }
    if (isWorld(a)) flourish(A, b === null ? 1 : 1 - smooth(range(t, 0, 0.25)));
    if (isWorld(b)) flourish(B, range(t, 0.72, 1));
    drawDots(A, b === null ? null : B, t, coarse || drag ? 0 : near === 0 ? 95 : near === 1 ? 0 : 70);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]; p.t += dt; if (p.t > p.d) { sparks.splice(i, 1); continue; }
      p.vx *= 0.97; p.vy = p.vy * 0.97 + 190 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1 - p.t / p.d), 0, TAU); ctx.fill();
    }
    // Words arrive once the colour has.
    copies.forEach((el, i) => {
      let o = 0; if (i === a) o = b === null ? 1 : 1 - smooth(range(t, 0.02, 0.24)); else if (i === b) o = smooth(range(t, 0.68, 0.96));
      if (i < 2 && !ready) o = 0;
      if (el.dataset.o !== o.toFixed(2)) { el.dataset.o = o.toFixed(2); el.style.opacity = o; el.classList.toggle('live', o > 0.5); el.inert = o <= 0.5; }
    });
    bigs.forEach((d, k) => {
      const on = ready && !jump && near === 1 && t < 0.15 && d.at[2] > 6;
      if (on !== d.on) { d.on = on; d.el.classList.toggle('off', !on); d.el.tabIndex = on ? 0 : -1; if (!on && hover === k) hover = null; }
      if (on) { const s = Math.max(d.r * 2, 48); d.el.style.width = d.el.style.height = s + 'px'; d.el.style.transform = `translate(${d.x - s / 2}px,${d.y - s / 2}px)`; }
    });
    if (running) requestAnimationFrame(frame);
  }

  /* ---------- the dotted timeline and the buttons over the dots ---------- */
  const RAIL = innerHeight < 620 ? 30 : 42, rail = $('#rail'), bead = document.createElement('i'), coarse = matchMedia('(pointer: coarse)').matches;
  rail.style.setProperty('--gap', RAIL + 'px'); bead.className = 'bead';
  const railButtons = sections.map((s, i) => {
    const el = document.createElement('button'); el.type = 'button'; const tip = document.createElement('span'); tip.textContent = s.dataset.name; el.append(tip);
    el.addEventListener('click', () => { const q = el.getBoundingClientRect(); go(i, { x: q.x + q.width / 2, y: q.y + q.height / 2, r: 8 }); });
    rail.append(el); return el;
  });
  rail.append(bead);
  bigs = stops.slice(2).map((st, k) => {
    const el = document.createElement('button'); el.type = 'button'; el.className = 'dot off'; el.tabIndex = -1; el.setAttribute('aria-label', `${st.name}, ${st.kind}`);
    const b = { el, at: [0, 0, 0], on: false };
    el.addEventListener('click', () => go(k + 2, { x: b.x, y: b.y, r: b.r }));
    ['mouseenter', 'focus'].forEach((e) => el.addEventListener(e, () => { hover = k; })); ['mouseleave', 'blur'].forEach((e) => el.addEventListener(e, () => { if (hover === k) hover = null; }));
    $('#dots').append(el); return b;
  });
  document.querySelectorAll('[data-go]').forEach((el) => el.addEventListener('click', (e) => {
    const i = stops.findIndex((s) => s.id === el.dataset.go); if (i < 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); const q = el.getBoundingClientRect(); go(i, { x: q.x + q.width / 2, y: q.y + q.height / 2, r: 6 });
  }));

  /* ---------- pointer: lean, drag to turn, tap for a burst ---------- */
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; mouse.gx = e.clientX / vw - 0.5; mouse.gy = e.clientY / vh - 0.5; }
    if (drag) { const dx = e.clientX - drag.x; drag.x = e.clientX; drag.far += Math.abs(dx) + Math.abs(e.clientY - drag.y); drag.y = e.clientY; const T = turn[drag.k]; T.yaw += dx * 0.008; T.v = clamp(lerp(T.v, dx * 0.5, 0.5), -7, 7); }
  });
  document.documentElement.addEventListener('pointerleave', () => { mouse.x = mouse.y = -999; mouse.gx = mouse.gy = 0; });
  let hurried = false; // a tap during the intro only speeds it up
  addEventListener('pointerdown', (e) => {
    hurried = !ready; if (!ready) { rush = 5; return; }
    if (e.button || e.target.closest('a,button') || shown < 2 || jump) return;
    // Words can still be selected; only the picture's side of the page can be turned.
    if (e.target.closest('.words')) return;
    drag = { k: shown, x: e.clientX, y: e.clientY, far: 0 }; document.body.classList.add('dragging');
  });
  const drop = (e) => { if (!drag) return; if (e.type === 'pointerup' && drag.far < 6) burst(e.clientX, e.clientY, drag.k); drag = null; document.body.classList.remove('dragging'); };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  // On the name, anywhere will do.
  sections[0].addEventListener('click', (e) => { if (ready && !hurried && !e.target.closest('a,button')) go(1, { x: e.clientX, y: e.clientY, r: 8 }); });
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!ready) rush = 5;
    const at = (waiting || jump || { b: pos }).b;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); go(at + 1); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); go(at - 1); }
    if (e.key === 'Escape' && at > 1) go(1);
  });
  // Someone who scrolls out of habit gets a nudge towards the button.
  let nudged = 0; addEventListener('wheel', () => {
    if (!ready) { rush = 5; return; }
    if (calm || Date.now() - nudged < 1200) return; nudged = Date.now();
    document.querySelectorAll('.begin,#next').forEach((el) => el.animate([{ transform: 'none' }, { transform: 'translateY(-7px)' }, { transform: 'none' }, { transform: 'translateY(-3px)' }, { transform: 'none' }], { duration: 550, easing: 'ease-out' }));
  }, { passive: true });
  const fromAddress = () => Math.max(0, stops.findIndex((s) => '#' + s.id === location.hash));
  addEventListener('popstate', () => go(fromAddress(), null, false));

  /* ---------- previous, all the dots, next ---------- */
  const bar = $('#bar'), next = $('#next'), prevButton = $('#prev'), middle = (el) => { const q = el.getBoundingClientRect(); return { x: q.x + q.width / 2, y: q.y + q.height / 2, r: 10 }; };
  const step = (by) => (waiting || jump || { b: pos }).b + by;
  function updateBar(i) {
    bar.classList.toggle('on', i > 1); bar.inert = i < 2; if (i < 2) return;
    const to = i < last ? sections[i + 1] : sections[0];
    next.querySelector('span').textContent = i < last ? to.dataset.name : 'Start again';
    next.style.setProperty('--nc', to.dataset.color || '#a9bbd3'); next.style.setProperty('--nt', to.dataset.fg || INK);
  }
  next.addEventListener('click', () => { const i = step(1); go(i > last ? 0 : i, middle(next)); });
  prevButton.addEventListener('click', () => go(step(-1), middle(prevButton)));

  // A phone's address bar sliding away changes only the height a little; that must not reshuffle the dots.
  let later; addEventListener('resize', () => { clearTimeout(later); later = setTimeout(() => { if (!coarse || document.documentElement.clientWidth !== vw || Math.abs(innerHeight - vh) > 120) measure(); }, 120); });

  /* ---------- go ---------- */
  let running = true;
  document.addEventListener('visibilitychange', () => { const on = !document.hidden; if (on && !running) { running = true; requestAnimationFrame((n) => { prev = n; frame(n); }); } else if (!on) running = false; });
  measure();
  let seen = 0; try { seen = +localStorage.getItem('aj-seen') || 0; localStorage.setItem('aj-seen', Date.now()); } catch { /* private mode */ }
  if (Date.now() - seen < 6 * 36e5) rush = 1.9;        // you have seen this recently, so it goes quicker
  pos = fromAddress(); if (pos) intro = INTRO_END; // a link straight to a stop skips the intro
  scrollTo(0, 0);
  requestAnimationFrame((n) => { prev = n; frame(n); });
  document.documentElement.classList.add('drawn');
}
