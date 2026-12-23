// The living pictures. Each scene lays painted layers (public/gallery, made by tools/gallery) over each other
// and moves them. Everything is drawn in the picture's own units; wall.js decides where that lands on screen.
import { TAU, clamp, lerp, smooth, rng } from '../home/util.js';

const files = {};
export function art(name) {
  if (!files[name]) { const im = new Image(); im.decoding = 'async'; im.src = `/gallery/${name}.webp`; files[name] = im; }
  return files[name];
}
export const loaded = (name) => art(name).decode().catch(() => {});
const ready = (im) => im.complete && im.naturalWidth > 0;

// One painted layer. Layers that have a night version fade over to it as the lights go down.
function lay(x, name, night, px, py, w, h) {
  const day = art(name); const a = x.globalAlpha;
  if (ready(day)) x.drawImage(day, px, py, w, h);
  if (night > 0.004) { const dark = art(name + '-night'); if (ready(dark)) { x.globalAlpha = a * night; x.drawImage(dark, px, py, w, h); x.globalAlpha = a; } }
}
const flat = (x, name, px, py, w, h) => lay(x, name, 0, px, py, w, h);

const lamps = {};
function lampSprite(c) {
  if (!lamps[c]) { const s = document.createElement('canvas'); s.width = s.height = 64; const x = s.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#ffffff'); g.addColorStop(0.16, c); g.addColorStop(0.45, c + '55'); g.addColorStop(1, c + '00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); lamps[c] = s; }
  return lamps[c];
}
export function light(x, px, py, r, c, a = 1) { if (a <= 0) return; const o = x.globalAlpha; x.globalAlpha = o * clamp(a); x.drawImage(lampSprite(c), px - r, py - r, r * 2, r * 2); x.globalAlpha = o; }

/* ---------- Wonderla ---------- */
const TRACK = 'M-80 700 C 90 700 110 380 270 360 S 500 660 700 650 S 1010 170 1230 160 S 1500 420 1400 560 S 1290 720 1700 690'; // same line as tools/gallery/sketch.js
function wonderla() {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', TRACK);
  const length = path.getTotalLength(), rail = Array.from({ length: 501 }, (_, i) => path.getPointAtLength((length * i) / 500));
  const at = (d) => { const f = clamp(d / length) * 500, i = Math.min(499, f | 0), k = f - i, a = rail[i], b = rail[i + 1]; return [lerp(a.x, b.x, k), lerp(a.y, b.y, k), Math.atan2(b.y - a.y, b.x - a.x)]; };
  const HUB = [800, 480], RIM = 328, CRUISE = 0.13;
  let turn = 0, spin = CRUISE, ride = 500, swing = 0, grab = null, next = 0.6; const rockets = [], sparks = [], balloons = [];
  const colours = ['#ffcf5a', '#ff8a6a', '#b9a4ff', '#7fe0d0', '#ffffff'];
  function burst(px, py) { const c = colours[(Math.random() * 5) | 0], n = 46, big = 150 + Math.random() * 90; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, v = big * (i % 2 ? 1 : 0.62); sparks.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 2 ? c : colours[(i >> 1) % 5], t: 0, life: 1.3 + Math.random() * 0.7 }); } }
  return {
    w: 1600, h: 1100, view: [800, 505, 1010], inside: [800, 560], fill: ['#4f7a5c', '#0f0e30'],
    down(px, py) { const d = Math.hypot(px - HUB[0], py - HUB[1]); grab = d < 440 ? { a: Math.atan2(py - HUB[1], px - HUB[0]), t: performance.now() } : null; return !!grab; },
    drag(px, py) { if (!grab) return; const a = Math.atan2(py - HUB[1], px - HUB[0]), now = performance.now(); let d = a - grab.a; d -= Math.round(d / TAU) * TAU; turn += d; spin = lerp(spin, clamp((d * 1000) / Math.max(8, now - grab.t), -7, 7), 0.5); grab = { a, t: now }; },
    up() { grab = null; },
    tap(px, py, night) { if (night > 0.5) rockets.push({ x: px, y: 940, to: Math.min(py, 620), t: 0 }); else for (let i = 0; i < 7; i++) balloons.push({ x: px + (Math.random() - 0.5) * 90, y: py + Math.random() * 60, c: ['#f8c62e', '#5d57dc', '#e8674a', '#46b3ae'][i % 4], s: 13 + Math.random() * 9, k: Math.random() * TAU, t: 0 }); },
    draw(x, t, dt, s) {
      const n = s.night, px = s.px;
      if (!grab) { spin = lerp(spin, CRUISE, 1 - Math.exp(-dt * 0.55)); turn += spin * dt; }
      x.save(); x.translate(-px * 10, 0); lay(x, 'wonderla-back', n, -16, -11, 1632, 1122);
      [[180, 90, 330, 9], [980, 60, 250, 6], [560, 210, 210, 12]].forEach(([cx, cy, w, v], i) => lay(x, 'cloud', n, ((cx + t * v + 500) % 2200) - 500 - px * (8 + i * 5), cy, w, w * 0.476));
      // the train slows on the way up and rushes on the way down
      const lead = at(ride); ride += dt * (110 + 21 * Math.sqrt(Math.max(0, lead[1] - 150))); if (ride > length + 700) ride = 0;
      for (let i = 0; i < 5; i++) { const d = ride - i * 56; if (d < 4 || d > length - 4) continue; const [cx, cy, a] = at(d); x.save(); x.translate(cx, cy); x.rotate(a); lay(x, 'train', n, -28, -46, 56, 45); x.restore(); }
      // swing ride
      swing += dt * 0.9; const cx = 1275, chairs = Array.from({ length: 12 }, (_, i) => swing + (i / 12) * TAU).sort((a, b) => Math.sin(a) - Math.sin(b));
      for (const a of chairs) { const c = Math.cos(a), z = Math.sin(a); if (z < 0 && Math.abs(c) < 0.24) continue; const ax = cx + c * 176, ay = 545 + z * 42, bx = cx + c * 268, by = 742 + z * 58 + Math.sin(t * 1.7 + a * 3) * 5, dim = z < 0 ? 0.6 : 1; x.globalAlpha = dim; x.strokeStyle = n > 0.5 ? '#a79cf0' : '#6a63cf'; x.lineWidth = 3; x.beginPath(); x.moveTo(ax - 4, ay); x.lineTo(bx - 7, by); x.moveTo(ax + 4, ay); x.lineTo(bx + 7, by); x.stroke(); x.lineCap = 'round'; const col = ['#e8674a', '#f8c62e', '#fff6dd'][Math.round(((a - swing) / TAU) * 12 + 24) % 3]; x.strokeStyle = col; x.lineWidth = 17; x.beginPath(); x.moveTo(bx, by - 14); x.lineTo(bx + c * 5, by + 3); x.stroke(); x.strokeStyle = '#3b36a8'; x.lineWidth = 7; x.beginPath(); x.moveTo(bx - 11, by + 9); x.lineTo(bx + 11, by + 9); x.lineTo(bx + 15 + c * 6, by + 24); x.stroke(); x.fillStyle = '#b9794f'; x.beginPath(); x.arc(bx, by - 31, 9, 0, TAU); x.fill(); x.globalAlpha = 1; }
      lay(x, 'canopy', n, cx - 230, 402, 460, 230);
      x.restore();
      // balloons let go by day
      for (let i = balloons.length; i--;) { const b = balloons[i]; b.t += dt; b.y -= dt * (90 + b.s * 5); b.x += Math.sin(b.t * 2 + b.k) * dt * 26; if (b.y < -80) { balloons.splice(i, 1); continue; } x.strokeStyle = 'rgba(60,54,168,.55)'; x.lineWidth = 2; x.beginPath(); x.moveTo(b.x, b.y + b.s); x.quadraticCurveTo(b.x + 6, b.y + b.s * 2, b.x, b.y + b.s * 3.2); x.stroke(); x.fillStyle = b.c; x.beginPath(); x.ellipse(b.x, b.y, b.s, b.s * 1.2, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.ellipse(b.x - b.s * 0.3, b.y - b.s * 0.4, b.s * 0.2, b.s * 0.34, 0.5, 0, TAU); x.fill(); }
      // fireworks behind the wheel at night
      if (n > 0.6 && s.near > 0.5 && !s.calm) { next -= dt; if (next < 0) { next = 1.5 + Math.random() * 1.6; rockets.push({ x: 180 + Math.random() * 1240, y: 940, to: 120 + Math.random() * 300, t: 0 }); } }
      if (rockets.length || sparks.length) {
        x.save(); x.globalCompositeOperation = 'lighter';
        for (let i = rockets.length; i--;) { const r = rockets[i]; r.t += dt / 0.75; const y = lerp(r.y, r.to, 1 - (1 - clamp(r.t)) ** 2); light(x, r.x, y, 22, '#ffcf5a'); light(x, r.x, y + 26, 13, '#ffcf5a', 0.5); if (r.t >= 1) { burst(r.x, r.to); rockets.splice(i, 1); } }
        for (let i = sparks.length; i--;) { const p = sparks[i]; p.t += dt; if (p.t > p.life) { sparks.splice(i, 1); continue; } const k = Math.exp(-dt * 1.5); p.vx *= k; p.vy = p.vy * k + 42 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const f = 1 - p.t / p.life; light(x, p.x, p.y, 8 + f * 9, p.c, f * 1.5); }
        x.restore();
      }
      // the wheel: cabins hang from the rim and stay upright
      x.save(); x.translate(HUB[0] + px * 5, HUB[1]); x.save(); x.rotate(turn); lay(x, 'wheel', n, -380, -380, 760, 760); x.restore();
      for (let i = 0; i < 14; i++) { const a = turn + (i / 14) * TAU; x.save(); x.translate(Math.cos(a) * RIM, Math.sin(a) * RIM); x.rotate(clamp(-spin * 0.09, -0.5, 0.5) + Math.sin(t * 1.6 + i) * 0.035); lay(x, 'cabin', n, -41, -6, 82, 98); x.restore(); }
      if (n > 0.05) { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 42; i++) { const a = turn + (i / 42) * TAU, on = 0.45 + 0.55 * Math.sin(t * 5 - i * 1.05) ** 2; light(x, Math.cos(a) * RIM, Math.sin(a) * RIM, 20, i % 3 ? '#ffd27a' : '#c9b8ff', n * on); } x.globalCompositeOperation = 'source-over'; }
      x.restore();
      lay(x, 'wonderla-front', n, -10 + px * 14, 0, 1620, 1114);
    },
  };
}

/* ---------- Township ---------- */
const C = 43, iso = (a, b, z) => [(a - b) * C, ((a + b) * C) / 2 - z * C * 0.98]; // the island's grid, as in sketch.js
function township() {
  const cars = [[4.45, 1.05, 'car-red', 0], [5.75, 1.45, 'car-green', 7], [4.45, 1.05, 'car-green', 9.5], [5.75, 1.45, 'car-red', 14]].map(([b, v, f, a]) => ({ b, v, f, a })); const coins = [], smoke = []; let puffAt = 0;
  return {
    w: 1600, h: 1100, view: [800, 555, 1010], inside: [800, 560], fill: ['#f6f3e2', '#8d609f'],
    tap(px, py) { for (let i = 0; i < 5; i++) coins.push({ x: px, y: py, vx: (Math.random() - 0.5) * 320, vy: -420 - Math.random() * 260, k: Math.random() * TAU, t: 0 }); for (const c of cars) c.hop = 1; },
    draw(x, t, dt, s) {
      const n = s.night, px = s.px, py = s.py;
      lay(x, 'township-back', n, -20 - px * 8, -14 - py * 4, 1640, 1128);
      [[90, 420, 230, 7], [1220, 250, 250, 10], [760, 60, 190, 6]].forEach(([a, b, w, v], i) => lay(x, 'puff', n, ((a + t * v + 400) % 2200) - 400 - px * (12 + i * 6), b, w, w * 0.62));
      lay(x, 'islet', n, 60 - px * 20, 640 + Math.sin(t * 0.7) * 12, 170, 200); lay(x, 'islet', n, 1400 - px * 26, 700 + Math.sin(t * 0.6 + 2) * 14, 130, 153);
      lay(x, 'balloon', n, 1310 + Math.sin(t * 0.21) * 60 - px * 32, 130 + Math.sin(t * 0.43) * 26 - py * 10, 170, 241);
      x.save(); x.translate(800 + px * 10, 40 + Math.sin(t * 0.8) * 9 + py * 5); x.scale(0.96, 0.96); x.translate(-620, 0);
      lay(x, 'island', n, 0, 0, 1240, 1080);
      for (const c of [...cars].sort((p, q) => p.a + p.b - q.a - q.b)) { c.a += dt * c.v; if (c.a > 14.2) c.a = -0.1; const o = iso(c.a, c.b, 0.06); c.hop = Math.max(0, (c.hop || 0) - dt * 2.4); const up = Math.sin(clamp(c.hop) * Math.PI) * 34; x.globalAlpha = clamp(Math.min(c.a + 0.1, 14.2 - c.a) * 2); lay(x, c.f, n, 490 + o[0] - 60, 330 + o[1] - 52 - up, 170, 130); if (n > 0.05) { x.globalCompositeOperation = 'lighter'; const q = iso(c.a + 2.4, c.b + 0.4, 0.2); light(x, 490 + q[0], 330 + q[1], 48, '#ffe39a', n * 0.7 * x.globalAlpha); x.globalCompositeOperation = 'source-over'; } x.globalAlpha = 1; }
      lay(x, 'island-front', n, 0, 0, 1240, 1080);
      puffAt -= dt; if (puffAt < 0) { puffAt = 0.75; const [a, h] = [[5.5, 5.6], [8.6, 6.3], [14.8, 6]][(Math.random() * 3) | 0], o = iso(a, 1.1, h); smoke.push({ x: 490 + o[0], y: 330 + o[1], t: 0, k: Math.random() * TAU }); }
      for (let i = smoke.length; i--;) { const p = smoke[i]; p.t += dt / 3.4; if (p.t > 1) { smoke.splice(i, 1); continue; } const r = 9 + p.t * 20; x.fillStyle = n > 0.5 ? '#8f82c4' : '#fffaf0'; x.globalAlpha = Math.sin(p.t * Math.PI) * 0.65; x.fillRect(p.x + Math.sin(p.k + p.t * 4) * 12 - r / 2, p.y - p.t * 95 - r / 2, r, r); } x.globalAlpha = 1;
      x.restore();
      for (let i = coins.length; i--;) { const c = coins[i]; c.t += dt; c.vy += 980 * dt; c.x += c.vx * dt; c.y += c.vy * dt; if (c.y > 1200) { coins.splice(i, 1); continue; } const w = Math.cos(c.t * 9 + c.k); x.fillStyle = '#b9741a'; x.fillRect(c.x - Math.abs(w) * 19 - 4, c.y - 19, Math.abs(w) * 38 + 8, 38); x.fillStyle = '#ffd24a'; x.fillRect(c.x - Math.abs(w) * 19, c.y - 19, Math.abs(w) * 38, 38); x.fillStyle = '#fff1ad'; x.fillRect(c.x - Math.abs(w) * 10, c.y - 11, Math.abs(w) * 20, 22); }
    },
  };
}

/* ---------- Your sky ---------- */
function yourSky(font) {
  // Made-up people. Each star loses its light over time, and a tap (being in touch) brings it back.
  const people = [['Mom', 760, 220, 1], ['Dad', 590, 310, 0.9], ['Best friend', 935, 300, 0.75], ['Brother', 700, 440, 0.95], ['Cousin', 520, 540, 0.3], ['Old teammate', 860, 520, 0.5], ['Neighbour', 1040, 465, 0.65], ['School friend', 985, 640, 0.22]].map(([name, x, y, glow]) => ({ name, x, y, glow, ring: 9 }));
  const lines = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [5, 6], [2, 6], [5, 7]]; const r = rng(12), dust = Array.from({ length: 70 }, () => [r() * 1700 - 50, r() * 800, 3 + r() * 8, r() * TAU, 0.6 + r() * 2]);
  let shoot = 2.5, trail = null, look = 0, aim = 0, held = null;
  const place = (p) => [p.x + look * 0.55, p.y];
  return {
    w: 1600, h: 1100, view: [790, 510, 1000], inside: [790, 540], fill: ['#060c20', '#060c20'],
    down(px) { held = { px, from: aim }; return true; }, drag(px) { if (held) aim = clamp(held.from + (px - held.px) * 0.7, -130, 130); }, up() { held = null; },
    tap(px, py) { let best = null, d = 95; for (const p of people) { const [a, b] = place(p), e = Math.hypot(a - px, b - py); if (e < d) { d = e; best = p; } } if (best) { best.glow = 1.25; best.ring = 0; } else trail = { x: px - 160, y: py - 90, t: 0 }; },
    draw(x, t, dt, s) {
      look = lerp(look, aim - s.px * 22, 1 - Math.exp(-dt * 5)); const sway = Math.sin(t * 0.05) * 0.014;
      x.save(); x.translate(800 + look * 0.45, 500); x.rotate(sway); x.scale(1.02, 1.02); flat(x, 'nebula', -950, -650, 1900, 1300); x.restore();
      x.save(); x.globalCompositeOperation = 'lighter';
      for (const [a, b, q, k, v] of dust) light(x, a + look * (0.35 + q * 0.02), b, q * 1.6, '#cfe2ff', 0.15 + 0.6 * Math.sin(t * v + k) ** 2);
      shoot -= dt; if (shoot < 0 && !s.calm) { shoot = 5 + Math.random() * 6; trail = { x: 250 + Math.random() * 700, y: 60 + Math.random() * 200, t: 0 }; }
      if (trail) { trail.t += dt / 0.9; const e = trail.t; if (e > 1) trail = null; else for (let i = 0; i < 16; i++) { const u = e - i * 0.018; if (u > 0) light(x, trail.x + u * 620, trail.y + u * 300, 17 - i * 0.8, '#d8ecff', (1 - i / 16) * Math.sin(e * Math.PI) * 1.2); } }
      const show = clamp(s.in * 2 - 1);
      for (const [a, b] of lines) { const A = people[a], B = people[b], [ax, ay] = place(A), [bx, by] = place(B), k = Math.min(A.glow, B.glow, 1); x.strokeStyle = `rgba(214,232,255,${0.16 + k * 0.62})`; x.lineWidth = 2 + k * 2.4; x.setLineDash(k < 0.35 ? [6, 13] : []); x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); } x.setLineDash([]);
      people.forEach((p, i) => { const [a, b] = place(p); p.glow = Math.max(i % 3 ? 0.2 : 0.4, p.glow - dt * 0.022); const k = Math.min(p.glow, 1.25), f = k < 0.45 ? 0.75 + 0.25 * Math.sin(t * 7 + i * 2) : 1; light(x, a, b, 34 + k * 62, i % 2 ? '#ffd9a0' : '#a9cdff', (0.25 + k * 0.6) * f); light(x, a, b, 14 + k * 16, '#ffffff', (0.6 + k * 0.6) * f); p.ring += dt; if (p.ring < 1.4) { x.strokeStyle = `rgba(255,232,180,${1 - p.ring / 1.4})`; x.lineWidth = 4; x.beginPath(); x.arc(a, b, 20 + smooth(p.ring / 1.4) * 150, 0, TAU); x.stroke(); } });
      x.restore();
      if (show > 0.02) { x.font = `500 ${s.small ? 32 : 25}px ${font}`; x.textAlign = 'center'; people.forEach((p) => { const [a, b] = place(p); x.globalAlpha = show * (0.6 + 0.4 * Math.min(1, p.glow)); x.lineWidth = 6; x.lineJoin = 'round'; x.strokeStyle = 'rgba(6,10,34,.75)'; x.strokeText(p.name, a, b + 54); x.fillStyle = '#fff6e0'; x.fillText(p.name, a, b + 54); }); x.globalAlpha = 1; }
      flat(x, 'hill', -110 + look * 0.9, 560, 1800, 640);
      light(x, 795 + look * 0.9, 805, 120 + Math.sin(t * 6) * 5, '#ffcf7a', 0.35);
    },
  };
}

/* ---------- the name, the still life, the portrait ---------- */
function name() {
  // On the first look the picture paints itself: broad strokes for the ground, then the letters from left to right.
  const mask = document.createElement('canvas'), layer = document.createElement('canvas'); mask.width = layer.width = 700; mask.height = layer.height = 450; const m = mask.getContext('2d'), l = layer.getContext('2d');
  const strokes = Array.from({ length: 13 }, (_, i) => [i % 2 ? 760 : -60, 6 + i * 36, i % 2 ? -60 : 760, 22 + i * 36]); let made = 0;
  function reveal(x, file, k, paths, width) {
    if (k <= 0) return; if (k >= 1) { flat(x, file, 0, 0, 1400, 900); return; }
    m.clearRect(0, 0, 700, 450); m.lineCap = 'round'; m.lineWidth = width; const f = k * paths.length;
    paths.forEach(([ax, ay, bx, by], i) => { const u = clamp(f - i); if (u <= 0) return; m.beginPath(); m.moveTo(ax, ay); m.lineTo(lerp(ax, bx, u), lerp(ay, by, u) + Math.sin(u * 9 + i) * 5); m.stroke(); });
    l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, 700, 450); l.drawImage(mask, 0, 0); l.globalCompositeOperation = 'source-in'; const im = art(file); if (ready(im)) l.drawImage(im, 0, 0, 700, 450); x.drawImage(layer, 0, 0, 1400, 900);
  }
  const letters = Array.from({ length: 22 }, (_, i) => { const a = 46 + i * 29; return i % 2 ? [a + 16, 335, a, 110] : [a, 110, a + 16, 335]; });
  return {
    w: 1400, h: 900, view: [700, 450, 810], inside: [700, 450], fill: ['#2c8f8c', '#141b52'],
    get done() { return made >= 1; }, finish() { made = 1; }, speed: 1 / 3.1,
    draw(x, t, dt, s) {
      if (s.painting) made = Math.min(1, made + dt * this.speed); x.fillStyle = '#efe6d2'; x.fillRect(0, 0, 1400, 900);
      x.save(); x.translate(700, 450); x.scale(1.02, 1.02); x.translate(-700 - s.px * 8, -450 - s.py * 5); reveal(x, 'name-back', made / 0.6, strokes, 44); x.restore();
      if (made >= 1) { x.save(); x.globalCompositeOperation = 'lighter'; [[120, 60, 0], [330, 130, 2], [545, 45, 4], [760, 95, 1], [960, 40, 3]].forEach(([a, b, k]) => light(x, a, b, 34, '#ffe9a0', 0.1 + 0.55 * Math.sin(t * 1.3 + k) ** 2)); light(x, 1120, 180, 210 + Math.sin(t) * 9, '#ffe9a0', 0.3); x.restore(); }
      x.save(); x.translate(s.px * 9, s.py * 6); reveal(x, 'name-front', (made - 0.55) / 0.45, letters, 40); x.restore();
    },
  };
}
function still() {
  let puff = 0; return { w: 1000, h: 1200, view: [510, 690, 1000], fill: ['#8a4a22', '#8a4a22'], tap() { puff = 1; }, draw(x, t, dt) { flat(x, 'still', 0, 0, 1000, 1200); puff = Math.max(0, puff - dt * 0.5); x.save(); x.globalCompositeOperation = 'screen'; for (let i = 0; i < 26; i++) { const u = (i / 26 + t * 0.11) % 1, k = i % 2 ? 1 : -1; light(x, 725 + k * 26 + Math.sin(u * 7 + t * 0.8 + k) * (16 + u * 42), 545 - u * (330 + puff * 130), 34 + u * 62, '#f4efe4', Math.sin(u * Math.PI) * (0.2 + puff * 0.3)); } x.restore(); } };
}
function portrait() {
  let turn = 0, spin = 0, dy = 0; const bits = [], cols = ['#fff6dd', '#615ee4', '#46b3ae', '#f3c32c', '#ee5a38'];
  return { w: 1000, h: 1300, view: [500, 640, 1240], fill: ['#1d1a1c', '#1d1a1c'],
    tap() { spin = 9; for (let i = 0; i < 46; i++) bits.push({ x: 500 + (Math.random() - 0.5) * 420, y: 420 + (Math.random() - 0.5) * 380, vx: (Math.random() - 0.5) * 420, vy: -200 - Math.random() * 420, a: Math.random() * TAU, v: (Math.random() - 0.5) * 12, c: cols[i % 5] }); },
    draw(x, t, dt, s) {
      flat(x, 'bust', 0, 0, 1000, 1300); spin *= Math.exp(-dt * 1.5); turn += (spin + 0.05) * dt; dy = Math.sin(t * 1.1) * 7; const dx = s.px * 16, w = 580;
      x.save(); x.translate(500 + dx, 505 + dy + s.py * 10); x.globalAlpha = 0.4; x.fillStyle = '#120a08'; x.beginPath(); x.ellipse(22, 26, w * 0.43, w * 0.43, 0, 0, TAU); x.ellipse(22, 26, w * 0.14, w * 0.14, 0, 0, TAU, true); x.fill(); x.globalAlpha = 1; x.rotate(turn + Math.sin(t * 0.7) * 0.05); flat(x, 'donut', -w / 2, -w / 2, w, w); x.restore();
      x.lineCap = 'round'; x.lineWidth = 11; for (let i = bits.length; i--;) { const b = bits[i]; b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.v * dt; if (b.y > 1400) { bits.splice(i, 1); continue; } x.strokeStyle = b.c; x.beginPath(); x.moveTo(b.x - Math.cos(b.a) * 13, b.y - Math.sin(b.a) * 13); x.lineTo(b.x + Math.cos(b.a) * 13, b.y + Math.sin(b.a) * 13); x.stroke(); }
    } };
}
export const makeScenes = (font) => ({ name: name(), wonderla: wonderla(), township: township(), 'your-sky': yourSky(font), blog: still(), me: portrait() });
export const FILES = {
  day: { name: ['name-back', 'name-front'], wonderla: ['wonderla-back', 'wheel', 'wonderla-front', 'cabin', 'canopy', 'train', 'cloud'], township: ['township-back', 'island', 'island-front', 'car-red', 'car-green', 'puff', 'balloon', 'islet'], 'your-sky': ['nebula', 'hill'], blog: ['still'], me: ['bust', 'donut'], desk: ['page-carbon', 'page-cinema', 'page-money'] },
};
FILES.night = [...FILES.day.wonderla, ...FILES.day.township].map((f) => f + '-night');
