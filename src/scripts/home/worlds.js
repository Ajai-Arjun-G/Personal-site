// What the dots turn into. A world places the same n dots every frame, in 3D:
// x right, y up, z towards the viewer, with 1 being roughly half the picture's height.
//   make(n) -> { sorted, frame(put, time) }
//   put(i, x, y, z, size, color, face)   face: 0 none, 1 top, 2 facing x, 3 facing z (drawn as flat tiles)
import { TAU, clamp, lerp, range, rgb, rng, smooth, easeInOut } from './util.js';

// Splits n dots over named parts by weight: { rim: [from, count], ... }
function share(n, parts) {
  const sum = Object.values(parts).reduce((a, b) => a + b, 0), out = {};
  let at = 0;
  const keys = Object.keys(parts);
  keys.forEach((k, i) => {
    const c = i === keys.length - 1 ? n - at : Math.floor(n * parts[k] / sum);
    out[k] = [at, c]; at += c;
  });
  return out;
}
const each = ([from, count], f) => { for (let j = 0; j < count; j++) f(from + j, j, count); };

/* ---------- Wonderla: a wheel with upright cabins, a coaster and a swing ride ---------- */
function wonderla(n) {
  const W = rgb('#ffffff'), Y = rgb('#f1d535'), D = rgb('#322f94'), P = rgb('#c9c8fb');
  const parts = share(n, { rimA: 9, rimB: 9, spokes: 12, cabins: 17, legs: 6, track: 17, posts: 5, train: 4, canopy: 9, chairs: 7, pole: 3, ground: 7 });
  const CX = -0.42, CY = 0.2, R = 0.76, CABINS = 12, SX = 0.86, SY = 0.2;
  const track = (u) => {
    const a = u * TAU;
    return [Math.cos(a) * 1.42, -0.42 + 0.5 * Math.pow(Math.sin(a * 1.5 + 0.5), 2) + 0.16 * Math.sin(a * 3), Math.sin(a) * 0.62 - 0.25];
  };
  return {
    pitch: 0.1, yaw: -0.42, sorted: true, zoom: 0.9,
    frame(put, t) {
      const spin = t * 0.22;
      [[parts.rimA, 0.09], [parts.rimB, -0.09]].forEach(([p, z]) => each(p, (i, j, c) => {
        const a = j / c * TAU + spin, lit = Math.sin(j * 0.9 - t * 5) > 0.55;
        put(i, CX + Math.cos(a) * R, CY + Math.sin(a) * R, z, lit ? 0.021 : 0.014, lit ? Y : W);
      }));
      each(parts.spokes, (i, j, c) => {
        const s = j % CABINS, k = (Math.floor(j / CABINS) + 0.5) / (c / CABINS), a = s / CABINS * TAU + spin;
        put(i, CX + Math.cos(a) * R * k, CY + Math.sin(a) * R * k, (s % 2 ? 0.07 : -0.07) * (1 - k * 0.2), 0.0105, P);
      });
      // Cabins hang from the rim and never tilt, whatever the wheel does.
      each(parts.cabins, (i, j, c) => {
        const s = j % CABINS, m = Math.floor(j / CABINS), rows = Math.max(1, Math.floor(c / CABINS)), a = s / CABINS * TAU + spin;
        const col = m % 4, row = Math.floor(m / 4), h = Math.ceil(rows / 4);
        put(i, CX + Math.cos(a) * R + (col - 1.5) * 0.036, CY + Math.sin(a) * R - 0.03 - row / h * 0.15, ((m * 7) % 3 - 1) * 0.045, 0.02, row === 0 ? W : row === h - 1 ? D : Y);
      });
      each(parts.legs, (i, j, c) => {
        const side = j % 4, k = Math.floor(j / 4) / (c / 4);
        put(i, CX + (side < 2 ? -1 : 1) * k * 0.46, CY - k * 1.05, (side % 2 ? 1 : -1) * (0.13 + k * 0.08), 0.017, W);
      });
      each(parts.track, (i, j, c) => { const p = track(j / c); put(i, p[0], p[1] + (j % 2 ? 0.022 : -0.022), p[2], 0.0115, j % 2 ? W : P); });
      each(parts.posts, (i, j) => { const p = track((j % 14) / 14), k = ((j / 14 | 0) + 0.5) / 9; put(i, p[0], lerp(p[1], -0.86, k % 1), p[2], 0.007, P); });
      each(parts.train, (i, j, c) => {
        const car = j % 7, m = Math.floor(j / 7), u = (t * 0.075 - car * 0.017 + 1000) % 1, p = track(u);
        put(i, p[0] + ((m % 3) - 1) * 0.022, p[1] + 0.05 + (Math.floor(m / 3) % 3) * 0.026, p[2] + ((m * 5) % 3 - 1) * 0.022, 0.021, car % 2 ? Y : D);
      });
      // The swing ride really turns, and its chairs fly outwards.
      const tilt = 0.12, turn = t * 0.9;
      each(parts.canopy, (i, j, c) => {
        const k = Math.sqrt((j + 0.5) / c), a = j * 2.39996, stripe = Math.floor((((a) % TAU) / TAU) * 12) % 2, x = Math.cos(a + turn) * k * 0.4, z = Math.sin(a + turn) * k * 0.4;
        put(i, SX + x, SY + (1 - k) * 0.2 + x * tilt, z, 0.02, stripe ? Y : W);
      });
      each(parts.chairs, (i, j, c) => {
        const s = j % 12, k = (Math.floor(j / 12) + 1) / Math.ceil(c / 12), a = s / 12 * TAU + turn, r = 0.37 + k * 0.17, x = Math.cos(a) * r;
        put(i, SX + x, SY - k * 0.3 + x * tilt, Math.sin(a) * r, k === 1 ? 0.03 : 0.007, k === 1 ? D : W);
      });
      each(parts.pole, (i, j, c) => { const a = j * 2.4, k = j / c; put(i, SX + Math.cos(a) * 0.045, lerp(SY, -0.86, k), Math.sin(a) * 0.045, 0.018, j % 5 < 2 ? Y : W); });
      each(parts.ground, (i, j, c) => { const k = Math.sqrt((j + 0.5) / c), a = j * 2.39996; put(i, Math.cos(a) * k * 1.6, -0.88, Math.sin(a) * k * 0.8 - 0.1, 0.009, D); });
    },
  };
}

/* ---------- Township: a voxel island. Each dot becomes one square face of a cube ---------- */
function township(n) {
  const C = {
    grass: '#b5d65a', grass2: '#a3c94c', dirt: '#a9683f', dirt2: '#8c5233', rock: '#6f4a4a', path: '#f3dcae', wall: '#fff3e2', roof: '#e2694f', roof2: '#c8523b',
    door: '#4a2f3c', glass: '#ffd45e', trunk: '#8c5233', leaf: '#4fa35a', leaf2: '#3d8c4c', cloud: '#ffffff', gold: '#f2b632', gold2: '#dd9f22', roof4: '#4c5eae', water: '#8fe0ea', wall2: '#f7bfa8', roof3: '#5a6fc0',
  };
  for (const k in C) C[k] = rgb(C[k]);
  const S = 19, vox = new Map(), key = (x, y, z) => x + ',' + y + ',' + z;
  const set = (x, y, z, c) => vox.set(key(x, y, z), [x, y, z, c]);
  const box = (x0, y0, z0, x1, y1, z1, c) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) set(x, y, z, typeof c === 'function' ? c(x, y, z) : c); };
  const R = rng(5);
  // Ground that crumbles away underneath, with two paths and a pond.
  box(0, 0, 0, S - 1, 0, S - 1, (x, y, z) => (x === 8 || (z === 9 && x > 1 && x < 17)) ? C.path : (x > 10 && x < 16 && z > 11 && z < 16 && !((x === 11 || x === 15) && (z === 12 || z === 15))) ? C.water : (x + z) % 2 ? C.grass : C.grass2);
  for (let x = 0; x < S; x++) for (let z = 0; z < S; z++) {
    const e = Math.min(x, z, S - 1 - x, S - 1 - z), deep = 1 + Math.min(5, e * 0.8 + R() * 1.8 | 0);
    for (let y = 1; y <= deep; y++) if (y < deep || deep < 3 || R() > 0.4) set(x, -y, z, y < 2 ? C.dirt : y < 4 ? C.dirt2 : C.rock);
  }
  const house = (x, z, w, d, h, wall, roof, roofB) => {
    box(x, 1, z, x + w - 1, h, z + d - 1, wall);
    for (let k = 0; k <= Math.floor(d / 2); k++) box(x, h + 1 + k, z + k, x + w - 1, h + 1 + k, z + d - 1 - k, k % 2 ? roofB : roof);
    const m = x + (w >> 1), f = z + d - 1; box(m, 1, f, m, 2, f, C.door);
    [[x + 1, f], [x + w - 2, f]].forEach(([a, b]) => set(a, 2, b, C.glass)); for (let q = z + 1; q < f; q += 2) set(x + w - 1, 2, q, C.glass);
  };
  house(1, 1, 6, 5, 3, C.wall, C.roof, C.roof2);
  house(11, 2, 6, 5, 4, C.wall2, C.roof3, C.roof4);
  house(1, 12, 5, 4, 2, C.wall, C.gold, C.gold2);
  box(12, 8, 3, 12, 9, 3, C.rock); // a chimney
  const tree = (x, z, h) => { box(x, 1, z, x, h, z, C.trunk); box(x - 1, h + 1, z - 1, x + 1, h + 2, z + 1, (a, b, c) => (a + b + c) % 2 ? C.leaf : C.leaf2); set(x, h + 3, z, C.leaf); };
  tree(17, 10, 1); tree(9, 17, 1);
  [[10, 8, C.roof], [7, 16, C.wall2], [17, 17, C.gold], [3, 8, C.gold]].forEach(([x, z, c]) => set(x, 1, z, c));
  const faces = [], DIR = [[0, 1, 0, 1], [1, 0, 0, 2], [-1, 0, 0, 2], [0, 0, 1, 3], [0, 0, -1, 3]];
  const mid = (S - 1) / 2, U = 0.088;
  const skin = (cells, scale, at, cloud) => {
    for (const [x, y, z, c] of cells.values()) for (const [dx, dy, dz, f] of DIR) {
      if (cells.has(key(x + dx, y + dy, z + dz))) continue;
      faces.push([(x + dx / 2) * scale + at[0], (y + dy / 2) * scale + at[1], (z + dz / 2) * scale + at[2], c.map((v) => v * (f === 1 ? 1 : f === 2 ? 0.88 : 0.77)), f, dx, dy, dz, cloud]);
    }
  };
  skin(vox, U, [-mid * U, -2 * U, -mid * U], 0);
  // Voxel clouds, circling with the island.
  const puff = [[0, 0], [1, 0], [2, 0], [3, 0], [1, 1], [2, 1]], cells = new Map();
  puff.forEach(([x, y]) => [0, 1].forEach((z) => cells.set(key(x, y, z), [x, y, z, C.cloud])));
  [[-1.05, 0.75, 0.55], [0.75, 0.62, -1.05], [0.95, -0.45, 0.75]].forEach((at, i) => skin(cells, U, at, i + 1));
  const time = (t, i) => t * 0.7 + i * 2;
  return {
    pitch: 0.58, yaw: 0.78, sorted: true, spin: 0.14,
    frame(put, t) {
      const bob = Math.sin(t * 0.9) * 0.03;
      for (let i = 0; i < n; i++) {
        const f = faces[i];
        if (f) put(i, f[0], f[1] + (f[8] ? Math.sin(time(t, f[8])) * 0.05 : bob), f[2], U / 2, f[3], f[4], f[5], f[6], f[7]);
        else put(i, 0, 0, 0, 0, C.cloud);
      }
    },
  };
}

/* ---------- Your sky: Orion, among a few thousand others ---------- */
const ORION = [[-0.42, 0.62, 3], [0.36, 0.56, 2.2], [-0.13, 0.03, 2], [0.0, 0.08, 2], [0.13, 0.13, 2], [-0.32, -0.6, 2], [0.46, -0.54, 3.1], [0.02, 0.86, 1.4], [-0.02, -0.2, 1.2], [-0.03, -0.32, 1.4],
  [-0.62, 0.98, 1.3], [-0.5, 1.2, 1.1], [-0.8, 1.22, 1.1], [0.88, 0.66, 1.4], [0.94, 0.42, 1.2], [0.9, 0.2, 1.1], [0.84, 0.88, 1.1]];
const LINKS = [[0, 7], [7, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6], [3, 8], [8, 9], [0, 10], [10, 11], [10, 12], [1, 13], [13, 14], [14, 15], [13, 16]];
function sky(n) {
  const R = rng(21), warm = rgb('#ffd2a0'), blue = rgb('#b5d6ff'), lilac = rgb('#c8c2ff'), white = rgb('#ffffff'), S = [];
  for (let i = 0; i < n; i++) {
    if (i < ORION.length) { const o = ORION[i]; S.push({ x: o[0], y: o[1] - 0.24, z: 0.12, s: 0.013 * o[2], c: i === 0 ? warm : i === 6 ? blue : white, w: 1.2 + R(), p: R() * TAU, star: true }); continue; }
    const c = R() < 0.18 ? warm : R() < 0.35 ? lilac : R() < 0.6 ? blue : white;
    if (R() < 0.62) { // a river of dust, corner to corner
      const u = R() * 5.4 - 2.7, k = (R() + R() + R() - 1.5) * 0.62;
      S.push({ x: u + k * 0.3, y: -u * 0.42 + k + 0.05, z: -0.9 + R() * 0.7, s: 0.0032 + R() * R() * 0.007, c, w: 0.5 + R() * 1.6, p: R() * TAU });
    } else S.push({ x: R() * 5.6 - 3.1, y: R() * 3.4 - 1.7, z: -1.6 + R() * 1.8, s: 0.003 + Math.pow(R(), 5) * 0.014, c, w: 0.5 + R() * 2, p: R() * TAU });
  }
  return {
    pitch: 0, yaw: 0, sway: 0.35,
    frame(put, t) { for (let i = 0; i < n; i++) { const s = S[i], tw = 0.72 + 0.28 * Math.sin(t * s.w * 1.7 + s.p); put(i, s.x, s.y, s.z, s.s * (s.star ? 0.85 + tw * 0.2 : tw), s.c); } },
    // The lines draw themselves from star to star, and the big stars get a glow.
    over(c, at, k, t, R0) {
      ORION.forEach((o, i) => {
        const [x, y] = at(i), r = R0 * 0.05 * o[2] * (0.85 + 0.15 * Math.sin(t * 1.4 + i)) * smooth(k), g = c.createRadialGradient(x, y, 0, x, y, r || 1);
        g.addColorStop(0, i === 0 ? 'rgba(255,190,130,.55)' : 'rgba(150,190,255,.55)'); g.addColorStop(1, 'rgba(120,160,255,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      });
      c.strokeStyle = 'rgba(200,220,255,.62)'; c.lineWidth = 1.5; c.lineCap = 'round'; c.setLineDash([1, 7]);
      LINKS.forEach(([a, b], i) => {
        const q = easeInOut(range(k, i / LINKS.length * 0.7, i / LINKS.length * 0.7 + 0.3)); if (q <= 0) return;
        const A = at(a), B = at(b); c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(lerp(A[0], B[0], q), lerp(A[1], B[1], q)); c.stroke();
      });
      c.setLineDash([]);
    },
  };
}

/* ---------- On the desk: three sketches on graph paper ---------- */
function desk(n) {
  const INK = rgb('#1d2a36'), RED = rgb('#e4572e'), BLUE = rgb('#3d6fb6'), GREEN = rgb('#3f9b6e'), YEL = rgb('#e9b949'), GREY = rgb('#9fb2c2');
  const p = share(n, { bus: 24, wheels: 6, smoke: 8, reel: 11, body: 6, beam: 10, screen: 9, river: 27 });
  const B = [-0.68, 0.5], C = [0.72, 0.5], M = [0, -0.55], R = rng(3), h = Array.from({ length: n }, R), g = Array.from({ length: n }, R);
  return {
    pitch: 0, yaw: 0, sway: 0.25, graph: true,
    labels: [['Carbon footprint', -0.68, 0.04], ['Cinema hall of fame', 0.72, 0.04], ['Where the money went', 0, -1.04]],
    frame(put, t) {
      const jig = Math.sin(t * 9) * 0.004;
      // A city bus, with windows.
      each(p.bus, (i, j, c) => {
        const cols = Math.round(Math.sqrt(c * 1.9)), rows = Math.floor(c / cols), x = j % cols, y = Math.floor(j / cols), u = x / (cols - 1), v = y / (rows - 1);
        const win = v > 0.52 && v < 0.86 && u > 0.05 && u < 0.95 && (u * 5.2) % 1 > 0.16;
        if (y >= rows) return put(i, B[0], B[1], 0, 0, RED);
        put(i, B[0] + (u - 0.5) * 0.84, B[1] - 0.2 + v * 0.42 + jig, 0, win ? 0.007 : 0.0145, win ? GREY : v < 0.12 ? INK : v > 0.36 && v < 0.46 ? YEL : RED);
      });
      each(p.wheels, (i, j, c) => { const s = j % 2 ? 1 : -1, k = Math.sqrt((j >> 1) / (c / 2)), a = (j >> 1) * 2.39996 - t * 3; put(i, B[0] + s * 0.24 + Math.cos(a) * k * 0.085, B[1] - 0.24 + Math.sin(a) * k * 0.085, 0.02, 0.012, k < 0.4 ? GREY : INK); });
      each(p.smoke, (i, j) => { const u = (h[i] + t * 0.16) % 1; put(i, B[0] + 0.45 + u * 0.24 + Math.sin(u * 8 + j) * 0.03, B[1] - 0.16 + u * 0.5 + (g[i] - 0.5) * 0.2 * u, 0, 0.022 * Math.sin(u * Math.PI), GREEN); });
      // A projector: two reels, a flickering beam, a screen.
      each(p.reel, (i, j, c) => { const s = j % 2, m = j >> 1, k = m / (c / 2), ring = k < 0.55, a = m * 2.39996, r = ring ? 0.105 : 0.075 * Math.sqrt((k - 0.55) / 0.45), b = ring ? k / 0.55 * TAU + t : Math.round(a / TAU * 5) / 5 * TAU + t; put(i, C[0] - 0.36 + (s ? 0.12 : -0.1) + Math.cos(b) * r, C[1] + 0.12 + (s ? 0.03 : 0) + Math.sin(b) * r, 0, 0.011, INK); });
      each(p.body, (i, j, c) => { const w = Math.ceil(Math.sqrt(c * 2)), x = j % w, y = Math.floor(j / w); put(i, C[0] - 0.5 + x / w * 0.3, C[1] - 0.03 - y / (c / w) * 0.15, 0, 0.011, RED); });
      each(p.beam, (i) => { const k = (h[i] + t * 0.3) % 1; put(i, C[0] - 0.18 + k * 0.42, C[1] - 0.1 + (g[i] - 0.5) * (0.05 + k * 0.4), 0, 0.007 + 0.005 * k, YEL); });
      each(p.screen, (i, j, c) => { const e = j / c * 4, s = Math.floor(e), f = e - s, w = 0.13, H = 0.23; put(i, C[0] + 0.36 + (s === 0 ? -w + f * 2 * w : s === 1 ? w : s === 2 ? w - f * 2 * w : -w), C[1] - 0.1 + (s === 0 ? -H : s === 1 ? -H + f * 2 * H : s === 2 ? H : H - f * 2 * H), 0, 0.012, BLUE); });
      // One river in, four streams out.
      each(p.river, (i) => {
        const b = Math.floor(g[i] * 4), wide = [0.13, 0.09, 0.07, 0.05][b], off = [0.24, 0.03, -0.14, -0.29][b], k = (h[i] + t * (0.05 + b * 0.008)) % 1, q = smooth(range(k, 0.3, 0.75)), lane = ((g[i] * 4) % 1) * 2 - 1;
        const start = [0.09, 0.01, -0.06, -0.12][b];
        put(i, M[0] - 0.95 + k * 1.9, M[1] + lerp(start, off, q) + lane * wide * 0.55, 0, 0.0125 * Math.min(1, k * 12, (1 - k) * 12), k < 0.3 + h[(i * 7) % n] * 0.12 ? BLUE : [BLUE, RED, YEL, GREEN][b]);
      });
    },
  };
}

/* ---------- Blog: an open notebook that keeps turning its page ---------- */
function blog(n) {
  const INK = rgb('#1d2a36'), CREAM = rgb('#fffef4'), RED = rgb('#d9432f'), BLUE = rgb('#2f5fa5');
  const COLS = n > 1800 ? 24 : 18, ROWS = n > 1800 ? 25 : 19, per = COLS * ROWS, R = rng(9), ink = [];
  for (let s = 0; s < 4; s++) for (let r = 0; r < ROWS; r++) { let word = 2 + R() * 5 | 0; const end = R() < 0.25 ? COLS * (0.35 + R() * 0.4) : COLS - 2; for (let c = 0; c < COLS; c++) { const on = r > 2 && r < ROWS - 2 && r % 2 === 1 && c > 1 && c < end && word-- > 0; if (word < 0) word = 2 + R() * 6 | 0; ink.push(r === 1 && c > 1 && c < COLS * 0.6 ? 2 : on ? 1 : 0); } }
  const W = 0.98, H = 1.36;
  return {
    pitch: 0.62, yaw: -0.3, sorted: true, zoom: 0.96,
    frame(put, t) {
      const flip = easeInOut(range(t % 5, 1.2, 3.4)) * Math.PI;
      for (let i = 0; i < n; i++) {
        const s = Math.floor(i / per), j = i % per, c = j % COLS, r = Math.floor(j / COLS), k = (c + 0.6) / COLS, y = (0.5 - (r + 0.5) / ROWS) * H;
        if (s > 2) { // the spiral, and nothing for the rest
          const m = i - per * 3, coil = m % 13, a = Math.floor(m / 13) / 9 * TAU; if (m >= 117) { put(i, 0, 0, -0.1, 0, INK); continue; }
          put(i, Math.cos(a) * 0.055, Math.sin(a) * 0.055 + 0.01, (coil / 12 - 0.5) * H * 0.94, 0.012, INK); continue;
        }
        // Pages lie flat, bowing up near the spine. The third one turns.
        const a = s === 0 ? 0 : s === 1 ? Math.PI : flip, bow = Math.sin(k * Math.PI) * (s === 2 ? 0.1 + 0.16 * Math.sin(flip) : 0.1);
        const x = Math.cos(a) * k * W - Math.sin(a) * bow * (s === 2 ? 1 : 0), up = (s === 2 ? Math.sin(a) * k * W + Math.abs(Math.cos(a)) * bow : bow) + (s === 2 ? 0.012 : 0);
        const kind = ink[s * per + (s === 1 || (s === 2 && a > Math.PI / 2) ? r * COLS + COLS - 1 - c : j)];
        put(i, x, up, -y, kind ? 0.0215 : 0.0165, kind === 2 ? RED : kind ? (s === 1 ? BLUE : INK) : CREAM);
      }
    },
  };
}

/* ---------- Me: a soft spot for confectionery ---------- */
function donut(n) {
  const DOUGH = rgb('#f2b872'), EDGE = rgb('#d98f4c'), ICE = rgb('#ffe3ea'), ICE2 = rgb('#ffc9d8'), SPR = ['#2f5fa5', '#f3c32c', '#181a22', '#6d6af1', '#46b3ae'].map(rgb);
  const A = 0.74, B = 0.37, P = [], sprinkles = Math.floor(n * 0.075), body = n - sprinkles, rows = Math.round(Math.sqrt(body * B / A)), R = rng(8);
  const weight = Array.from({ length: rows }, (_, r) => A + B * Math.cos(r / rows * TAU)), sum = weight.reduce((a, b) => a + b, 0);
  const drip = (u) => -0.05 + 0.1 * Math.sin(u * 5) + 0.07 * Math.sin(u * 8 + 1);
  let acc = 0;
  for (let r = 0; r < rows; r++) {
    const from = Math.round(acc / sum * body); acc += weight[r]; const c = Math.round(acc / sum * body) - from, v = r / rows * TAU;
    for (let j = 0; j < c; j++) { const u = (j + (r % 2) / 2) / c * TAU, up = Math.sin(v), iced = up > drip(u) + 0.12; P.push([u, v, iced ? B * 1.06 : B, iced ? (up > drip(u) + 0.3 ? ICE : ICE2) : up > drip(u) - 0.12 ? EDGE : DOUGH, 0.033]); }
  }
  for (let j = 0; P.length < n; j++) { const u = R() * TAU, v = Math.PI / 2 + (R() - 0.5) * 1.9, tilt = R() * TAU, col = SPR[j % 5]; for (let k = 0; k < 3 && P.length < n; k++) P.push([u + Math.cos(tilt) * k * 0.028, v + Math.sin(tilt) * k * 0.055, B * 1.13, col, 0.021]); }
  return {
    pitch: 0.92, yaw: 0, sorted: true, spin: 0.35, wobble: 0.16, zoom: 0.86,
    frame(put, t) {
      const b = 1 + 0.012 * Math.sin(t * 2);
      for (let i = 0; i < n; i++) { const [u, v, r, c, s] = P[i], cv = Math.cos(v), q = A + r * cv; put(i, Math.cos(u) * q * b, Math.sin(v) * r * b, Math.sin(u) * q * b, s, c, 0, Math.cos(u) * cv, Math.sin(v), Math.sin(u) * cv); }
    },
  };
}

export const WORLDS = { wonderla, township, 'your-sky': sky, desk, blog, me: donut };
