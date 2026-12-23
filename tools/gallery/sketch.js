// The flat drawings under the gallery's paintings. bake.cjs draws each one in a browser,
// then oil.py paints over it with brush strokes. Sizes are in picture units (Wonderla and Township are 1600 x 1100).
const TAU = Math.PI * 2;
function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function grad(x, y0, y1, stops) { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(([p, c]) => g.addColorStop(p, c)); return g; }
function glow(x, cx, cy, r, c, a = 1) { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); g.addColorStop(0, c); g.addColorStop(1, c.length === 7 ? c + '00' : 'transparent'); x.save(); x.globalAlpha = a; x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); x.restore(); }
function disc(x, cx, cy, r, c, ry = r) { x.fillStyle = c; x.beginPath(); x.ellipse(cx, cy, r, ry, 0, 0, TAU); x.fill(); }
function poly(x, pts, c) { x.fillStyle = c; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); }
function line(x, pts, c, w) { x.strokeStyle = c; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); }
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => f(v).toString(16).padStart(2, '0')).join(''); }
function mix(a, b, t) { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }

/* ---------- Wonderla: violet and yellow, by day and lit up ---------- */
const TRACK = 'M-80 700 C 90 700 110 380 270 360 S 500 660 700 650 S 1010 170 1230 160 S 1500 420 1400 560 S 1290 720 1700 690';
const WPAL = {
  day: { sky: [[0, '#7f86ea'], [.35, '#b9b3f3'], [.62, '#fbd9c8'], [.8, '#ffe9b0']], hill: ['#b9aeea', '#938ada', '#7a9a86'], ground: ['#8cae74', '#5f8a63'], track: '#8f84dd', post: '#a79fe6', rim: '#f7f3ff', rimd: '#8d86dd', y: '#f8c62e', yd: '#d99318', v: '#5d57dc', vd: '#3b36a8', cream: '#fff6dd', leg: '#ece8ff', legd: '#a39be4', person: ['#4a44b8', '#f8c62e', '#e8674a', '#fff6dd'] },
  night: { sky: [[0, '#0c0b35'], [.4, '#221d63'], [.68, '#4a2f85'], [.82, '#8a4480']], hill: ['#2b2468', '#221d57', '#191749'], ground: ['#1d1a4d', '#100f33'], track: '#6158bd', post: '#38318a', rim: '#e6dfff', rimd: '#6a60cf', y: '#ffbe3a', yd: '#d97f1e', v: '#4741c4', vd: '#292480', cream: '#ffe6a0', leg: '#b9b0f5', legd: '#5f55be', person: ['#8a82ee', '#ffbe3a', '#ef7a66', '#ffe6a0'] },
};
function hills(x, W, y, amp, c, k, bottom) { x.fillStyle = c; x.beginPath(); x.moveTo(0, bottom); for (let i = 0; i <= 80; i++) { const u = i / 80; x.lineTo(u * W, y + Math.sin(u * 7 * k + k) * amp + Math.sin(u * 17 + k * 3) * amp * .3); } x.lineTo(W, bottom); x.fill(); }
function tree(x, cx, y, s, c) { x.fillStyle = shade(c, -.4); x.fillRect(cx - s * .07, y - s * .5, s * .14, s * .5); [[0, -.95, .42], [-.28, -.7, .34], [.28, -.7, .34], [0, -.62, .4]].forEach(([a, b, r]) => disc(x, cx + a * s, y + b * s, r * s, c)); disc(x, cx - s * .14, y - s * 1.05, s * .22, shade(c, .22)); }
function person(x, cx, y, s, c, skin) { line(x, [[cx - s * .12, y], [cx, y - s * .45], [cx + s * .13, y]], shade(c, -.45), s * .15); line(x, [[cx, y - s * .5], [cx, y - s * .78]], c, s * .34); disc(x, cx, y - s * 1.13, s * .17, skin); }
function tent(x, cx, y, w, h, p, n) {                       // a striped top on a round stage
  const eave = y - h * .52, r = w / 2;
  disc(x, cx, y, r * 1.05, p.vd, h * .09); disc(x, cx, y - h * .045, r * 1.05, p.y, h * .085); disc(x, cx, y - h * .06, r, p.cream, h * .07);
  poly(x, [[cx - r * .93, eave], [cx + r * .93, eave], [cx + r * .93, y - h * .07], [cx - r * .93, y - h * .07]], mix(p.vd, p.cream, .35));
  for (let i = 0; i <= 8; i++) { const u = Math.cos(Math.PI - i / 8 * Math.PI); line(x, [[cx + u * r * .9, eave], [cx + u * r * .9, y - h * .05]], i % 2 ? p.y : p.cream, w * .018); }
  for (let i = 0; i < 6; i++) { const u = (i + .5) / 6 * 2 - 1, yy = y - h * .24 + (i % 2) * h * .07; const c = [p.v, p.yd, p.person[2]][i % 3]; disc(x, cx + u * r * .75, yy, w * .05, c, h * .055); line(x, [[cx + u * r * .75 + w * .035, yy - h * .02], [cx + u * r * .75 + w * .06, yy - h * .08]], c, w * .03); }
  for (let i = 0; i < n; i++) { const a = Math.cos(Math.PI - i / n * Math.PI), b = Math.cos(Math.PI - (i + 1) / n * Math.PI); poly(x, [[cx, y - h], [cx + a * r * 1.1, eave], [cx + b * r * 1.1, eave]], i % 2 ? p.y : p.v); disc(x, cx + (a + b) / 2 * r * 1.1, eave, Math.abs(b - a) * r * .55, i % 2 ? p.yd : p.vd, h * .05); }
  line(x, [[cx, y - h], [cx, y - h * 1.13]], p.vd, w * .02); poly(x, [[cx, y - h * 1.13], [cx + w * .13, y - h * 1.08], [cx, y - h * 1.03]], p.person[2]);
}
function wonderlaBack(x, W, H, mode) {
  const p = WPAL[mode], r = rng(5), night = mode === 'night';
  x.fillStyle = grad(x, 0, H, p.sky); x.fillRect(0, 0, W, H);
  if (night) { glow(x, 1450, 130, 260, '#fff0b0', .45); x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(1450, 130, 48, .3, 4.4); x.quadraticCurveTo(1420, 150, 1450 + Math.cos(.3) * 48, 130 + Math.sin(.3) * 48); x.fill(); for (let i = 0; i < 90; i++) disc(x, r() * W, r() * 520, 1.6 + r() * 2.6, '#f3eaff'); } else { glow(x, 180, 640, 420, '#fff6c8', .9); disc(x, 180, 640, 62, '#fffbe0'); }
  hills(x, W, 760, 45, p.hill[0], 1.1, H); hills(x, W, 815, 30, p.hill[1], 1.9, H);
  for (let i = 0; i < 24; i++) tree(x, r() * W, 860 + r() * 12, 60 + r() * 60, mix(p.hill[1], p.hill[2], r()));
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', TRACK); const L = path.getTotalLength(), P2 = new Path2D(TRACK);
  for (let i = 1; i < 26; i++) { const q = path.getPointAtLength(L * i / 26); if (q.y < 830) line(x, [[q.x, q.y], [q.x + (i % 2 ? 10 : -10), 880]], p.post, 7); }
  x.strokeStyle = p.track; x.lineWidth = 24; x.lineCap = 'butt'; x.stroke(P2); x.strokeStyle = shade(p.track, .55); x.lineWidth = 12; x.stroke(P2); x.setLineDash([5, 15]); x.strokeStyle = shade(p.track, -.35); x.lineWidth = 20; x.stroke(P2); x.setLineDash([]);
  x.fillStyle = grad(x, 850, H, [[0, p.ground[0]], [1, p.ground[1]]]); x.beginPath(); x.moveTo(0, 875); x.quadraticCurveTo(W / 2, 845, W, 880); x.lineTo(W, H); x.lineTo(0, H); x.fill();
  poly(x, [[560, H], [1040, H], [880, 880], [740, 880]], mix(p.ground[0], p.cream, night ? .25 : .6));
  // the swing ride's tower; its chairs are drawn live
  const cx = 1275;
  poly(x, [[cx - 62, 905], [cx + 62, 905], [cx + 48, 640], [cx - 48, 640]], p.v); poly(x, [[cx + 10, 905], [cx + 62, 905], [cx + 48, 640], [cx + 8, 640]], p.vd);
  for (let i = 0; i < 4; i++) x.fillStyle = i % 2 ? p.y : p.cream, x.fillRect(cx - 46 + i * 23, 600, 23, 72);
  x.fillStyle = p.y; x.fillRect(cx - 32, 470, 64, 130); x.fillStyle = p.yd; x.fillRect(cx + 6, 470, 26, 130);
  if (night) { glow(x, 340, 800, 330, '#ffb84a', .8); glow(x, cx, 560, 300, '#ffb84a', .5); }
  tent(x, 330, 925, 360, 300, p, 11);
  for (const lx of [560, 1100, 1480]) { if (night) glow(x, lx, 760, 130, '#ffcf6a', .95); line(x, [[lx, 910], [lx, 770]], p.vd, 9); poly(x, [[lx - 17, 742], [lx + 17, 742], [lx + 11, 780], [lx - 11, 780]], night ? '#fff0b8' : p.cream); poly(x, [[lx - 22, 744], [lx + 22, 744], [lx, 722]], p.vd); }
}
function canopy(x, W, H, mode) {                            // the swing ride's top, 460 x 230
  const p = WPAL[mode], cx = W / 2; x.translate(0, 20);
  disc(x, cx, 130, 205, p.vd, 50); for (let i = 0; i < 12; i++) { const a = Math.cos(Math.PI - i / 12 * Math.PI), b = Math.cos(Math.PI - (i + 1) / 12 * Math.PI); const ya = Math.sin(i / 12 * Math.PI) * 48, yb = Math.sin((i + 1) / 12 * Math.PI) * 48; poly(x, [[cx + a * 210, 92 + ya], [cx + b * 210, 92 + yb], [cx + b * 210, 142 + yb], [cx + a * 210, 142 + ya]], i % 2 ? p.y : p.yd); disc(x, cx + (a + b) * 105, 117 + (ya + yb) / 2, 13 * (1 - Math.abs(a + b) / 2.4), p.cream, 14); }
  for (let i = 0; i < 12; i++) { const a = Math.cos(Math.PI - i / 12 * Math.PI), b = Math.cos(Math.PI - (i + 1) / 12 * Math.PI); poly(x, [[cx, 6], [cx + a * 214, 92 + Math.sin(i / 12 * Math.PI) * 48], [cx + b * 214, 92 + Math.sin((i + 1) / 12 * Math.PI) * 48]], i % 2 ? p.v : shade(p.v, .3)); }
  disc(x, cx, 8, 17, p.y);
}
function wheel(x, W, H, mode) {                             // 760 x 760, the hub in the middle
  const p = WPAL[mode], c = W / 2; const ring = (r, w, col) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(c, c, r, 0, TAU); x.stroke(); };
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; line(x, [[c, c], [c + Math.cos(a) * 325, c + Math.sin(a) * 325]], p.rimd, 11); line(x, [[c, c], [c + Math.cos(a) * 325, c + Math.sin(a) * 325]], p.rim, 6); }
  ring(210, 10, p.rimd); ring(210, 5, p.rim); ring(328, 30, p.rimd); ring(328, 19, p.rim); disc(x, c, c, 48, p.rimd); disc(x, c, c, 39, p.y); disc(x, c, c, 17, p.v);
}
function cabin(x, W, H, mode) {                             // 100 x 120, hung from the top middle
  const p = WPAL[mode]; line(x, [[50, 6], [50, 26]], p.vd, 8); x.fillStyle = p.v; x.beginPath(); x.ellipse(50, 46, 40, 24, 0, Math.PI, TAU); x.fill(); x.fillStyle = mode === 'night' ? '#fff0b0' : '#dff0ff'; x.fillRect(16, 46, 68, 26); line(x, [[17, 46], [17, 74]], p.vd, 6); line(x, [[83, 46], [83, 74]], p.vd, 6); disc(x, 38, 62, 9, p.person[2]); disc(x, 62, 62, 9, p.vd);
  x.fillStyle = p.y; x.beginPath(); x.moveTo(9, 72); x.lineTo(91, 72); x.lineTo(82, 104); x.quadraticCurveTo(50, 116, 18, 104); x.fill(); x.fillStyle = p.yd; x.beginPath(); x.moveTo(56, 72); x.lineTo(91, 72); x.lineTo(82, 104); x.quadraticCurveTo(70, 110, 56, 111); x.fill();
}
function wonderlaFront(x, W, H, mode) {                     // the wheel's legs and the people, 1600 x 1100
  const p = WPAL[mode], r = rng(21), cx = 800, cy = 480;
  for (const [dx, c, w] of [[165, p.legd, 40], [-165, p.legd, 40], [165, p.leg, 25], [-165, p.leg, 25]]) line(x, [[cx, cy], [cx + dx, 930]], c, w);
  disc(x, cx, cy, 34, p.legd); disc(x, cx, cy, 24, p.y); x.fillStyle = p.vd; x.fillRect(cx - 215, 915, 430, 34); x.fillStyle = p.v; x.fillRect(cx - 215, 915, 430, 15); for (let i = 0; i < 9; i++) disc(x, cx - 195 + i * 49, 932, 8, p.y);
  const sk = ['#e8b08a', '#b9794f', '#8a5636']; for (const px of [70, 128, 520, 575, 655, 760, 846, 1050, 1165, 1210, 1390, 1530]) person(x, px, 990 + r() * 46, 62 + r() * 10, p.person[(r() * 4) | 0], sk[(r() * 3) | 0]);
  for (let i = 0; i < 26; i++) { const bx = i / 25 * W + (r() - .5) * 40; disc(x, bx, H + 6, 52 + r() * 26, mix(p.ground[1], p.hill[1], r() * .6), 40 + r() * 26); }
  if (mode === 'day') for (let i = 0; i < 40; i++) disc(x, r() * W, 1050 + r() * 45, 6, ['#f8c62e', '#ffffff', '#e8674a'][i % 3]);
}
function train(x, W, H, mode) { const p = WPAL[mode]; x.fillStyle = p.person[2]; x.beginPath(); x.roundRect(6, 30, 68, 28, 12); x.fill(); x.fillStyle = p.y; x.fillRect(10, 44, 60, 7); disc(x, 26, 24, 10, '#c98a5e'); disc(x, 52, 24, 10, '#8a5636'); line(x, [[26, 28], [18, 10]], '#c98a5e', 5); line(x, [[52, 28], [60, 10]], '#8a5636', 5); }
function cloud(x, W, H, mode) { const c = mode === 'night' ? ['#3a3384', '#5a4aa8', '#7a63bd'] : ['#cfc6f2', '#f6eefc', '#ffffff']; [[.5, .62, .44, .22, 0], [.3, .55, .17, .24, 1], [.52, .4, .2, .32, 1], [.72, .55, .16, .22, 1], [.46, .32, .13, .18, 2], [.28, .46, .09, .12, 2], [.7, .47, .09, .12, 2]].forEach(([a, b, rx, ry, k]) => disc(x, a * W, b * H, rx * W, c[k], ry * H)); }

/* ---------- Township: a street of cubes on an island in the clouds ---------- */
const C = 43, ISO = (a, b, z) => [(a - b) * C, (a + b) * C / 2 - z * C * .98];
function box(x, o, a, b, z, w, d, h, c, n = 0) {            // a,b,z is the far bottom corner; the lit side faces the street
  const q = (i, j, k) => { const p = ISO(a + i, b + j, z + k); return [o[0] + p[0], o[1] + p[1]]; };
  const N = (v) => (n ? mix(v, '#1a1c55', .56) : v);
  poly(x, [q(0, 0, h), q(w, 0, h), q(w, d, h), q(0, d, h)], N(shade(c, .22))); poly(x, [q(0, d, 0), q(w, d, 0), q(w, d, h), q(0, d, h)], N(c)); poly(x, [q(w, 0, 0), q(w, d, 0), q(w, d, h), q(w, 0, h)], N(shade(c, -.3)));
}
function face(x, o, a, b, z, w, h, c) { const q = (i, k) => { const p = ISO(a + i, b, z + k); return [o[0] + p[0], o[1] + p[1]]; }; poly(x, [q(0, 0), q(w, 0), q(w, h), q(0, h)], c); }   // on the street side
function side(x, o, a, b, z, d, h, c) { const q = (j, k) => { const p = ISO(a, b + j, z + k); return [o[0] + p[0], o[1] + p[1]]; }; poly(x, [q(0, 0), q(d, 0), q(d, h), q(0, h)], c); }
function island(x, W, H, mode, front) {                     // front: only what stands on the near side of the road, so cars can pass behind it
  const n = mode === 'night' ? 1 : 0, o = [W / 2 - 130, 330], r = rng(9), N = (v) => (n ? mix(v, '#1a1c55', .56) : v);
  if (!front) {
  for (let s = 0; s < 25; s++) for (let a = 0; a < 16; a++) { const b = s - a; if (b < 0 || b > 9) continue; const e = Math.min(a + 1, 16 - a, b + 1, 10 - b) / 5; const dp = 1.4 + e * 4.2 + r() * 1.7; box(x, o, a, b, -dp, 1, 1, dp - .5, ['#9a6a44', '#8a5a3c', '#7d6256', '#a87a4c'][(r() * 4) | 0], n); }
  box(x, o, 0, 0, -.5, 16, 10, .5, '#a9764a', n); box(x, o, 0, 0, 0, 16, 4.4, .12, '#ead9b8', n); box(x, o, 0, 4.2, 0, 16, 2.6, .04, '#6c7180', n); box(x, o, 0, 6.8, 0, 16, 3.2, .16, '#86c667', n); box(x, o, 0, 6.8, .1, 16, .6, .1, '#ead9b8', n);
  for (let i = 0; i < 10; i++) box(x, o, .5 + i * 1.6, 5.4, .05, .8, .14, .02, '#fff3d0', n); for (let i = 0; i < 5; i++) box(x, o, 9.1, 4.4 + i * .5, .05, 1.3, .26, .02, '#fff8e8', n);
  const lit = n ? '#ffd873' : '#bfe6ee', dark = n ? '#ffb84d' : '#8fc6d6';
  const shops = [[.3, 2.9, 5.6, '#4b7f98', '#2e5266', '#f4f0e0'], [3.4, 2.8, 4.4, '#ee8f78', '#c4523f', '#fff3df'], [6.4, 2.9, 5.1, '#f2c456', '#cf5b3a', '#fff3df'], [9.6, 2.6, 4, '#df7f9b', '#a63f63', '#fff3df'], [12.4, 3.2, 4.8, '#a78ade', '#6a4fb5', '#fff3df']];
  shops.forEach(([a, w, h, c, dk, cr], k) => {
    box(x, o, a, .4, .1, w, 3, h, c, n); if (k === 4) { for (const z of [2.2, 3.6]) for (const d of [.9, 2.2]) side(x, o, a + w, .4 + d - .3, z, .7, .8, lit); }
    const fr = 3.4; for (const z of h > 5 ? [2.2, 3.7] : [2.2]) for (let i = 0; i < 2; i++) { const wx = a + w * (.14 + i * .46); face(x, o, wx - .08, fr, z - .08, w * .28 + .16, 1.06, N(cr)); face(x, o, wx, fr, z, w * .28, .9, i ^ (k & 1) ? lit : dark); }
    face(x, o, a + .14, fr, .1, w - .28, 1.25, N(dk)); face(x, o, a + .28, fr, .3, w * .48, .9, n ? '#ffe39a' : '#fbe8b8'); face(x, o, a + w * .66, fr, .1, w * .22, 1.1, N(shade(dk, -.25)));
    for (let i = 0; i < 7; i++) { const q = (u, t) => { const p = ISO(a + w * u, fr + t * .75, 1.95 - t * .5); return [o[0] + p[0], o[1] + p[1]]; }; poly(x, [q(i / 7, 0), q((i + 1) / 7, 0), q((i + 1) / 7, 1), q(i / 7, 1)], N(i % 2 ? cr : dk)); }
    if (k === 0 || k === 3) for (let i = 0; i < 4; i++) box(x, o, a + i * .24, .4 + i * .3, h + .1 + i * .32, w - i * .48, 3 - i * .6, .32, k ? '#7e4a62' : '#48566b', n);
    else { box(x, o, a - .08, .32, h + .1, w + .16, 3.16, .2, cr, n); box(x, o, a + w * .65, .8, h + .3, .6, .6, .9, '#c0694c', n); }
    if (k === 1) { box(x, o, a + .7, 1.6, h + .3, 1.3, 1.3, .35, '#d9964a', n); box(x, o, a + .6, 1.5, h + .65, 1.5, 1.5, .16, '#74b545', n); box(x, o, a + .65, 1.55, h + .81, 1.4, 1.4, .25, '#7c3d26', n); box(x, o, a + .7, 1.6, h + 1.06, 1.3, 1.3, .5, '#eab061', n); }
    if (k === 2) { box(x, o, a + .7, 1.7, h + .3, 1, .8, .9, '#d8412f', n); for (let i = 0; i < 4; i++) box(x, o, a + .74 + i * .24, 1.9 + (i % 2) * .25, h + 1.1, .18, .18, .6 + (i % 3) * .2, '#f9d35c', n); }
    if (k === 4) { box(x, o, a + .3, 1.9, h + .3, .8, .8, .8, '#ef6a5a', n); box(x, o, a + 1.2, 2, h + .3, .7, .7, .7, '#53b7ae', n); box(x, o, a + .7, 1.95, h + 1.1, .7, .7, .7, '#f6c63f', n); }
  });
  }
  const green = ['#4f9c4e', '#5fb254', '#3f8a4a'];
  const things = [[.8, 8, 't'], [2.6, 9, 't'], [4.4, 7.8, 'l'], [4.6, 8.7, 'b'], [6.4, 8.6, 'f'], [8.3, 9, 't'], [8.6, 7.7, 'l'], [10.4, 8.4, 'h'], [12, 9, 't'], [12.6, 7.7, 'l'], [13.4, 8.4, 'b'], [14.8, 8.9, 't'], [1.4, 3.8, 'p'], [5, 3.9, 'p'], [8.7, 3.8, 'p'], [11.6, 3.85, 'p'], [6.2, 7, 'p'], [11, 7.05, 'p'], [2.4, 7, 'p']].sort((p, q) => p[0] + p[1] - q[0] - q[1]);
  for (const [a, b, k] of things) {
    if (front && b < 6.9) continue;
    if (k === 't') { box(x, o, a, b, .15, .3, .3, .7, '#80512f', n); const g = green[(r() * 3) | 0]; box(x, o, a - .45, b - .45, .8, 1.2, 1.2, .8, g, n); box(x, o, a - .25, b - .25, 1.6, .8, .8, .7, shade(g, .1), n); box(x, o, a - .05, b - .05, 2.3, .4, .4, .4, shade(g, .2), n); }
    if (k === 'b') for (let i = 0; i < 6; i++) box(x, o, a + (i % 3) * .45, b + (i > 2 ? .4 : 0), .15, .36, .36, .35 + r() * .2, ['#ef6a5a', '#f6c63f', '#e88bb0', '#fff'][(r() * 4) | 0], n);
    if (k === 'f') { box(x, o, a - .2, b - .5, .15, 1.5, 1.4, .3, '#d9d5cc', n); box(x, o, a, b - .3, .4, 1.1, 1, .1, '#6cc9e6', 0); box(x, o, a + .42, b + .05, .5, .24, .24, .7, '#eefaff', 0); }
    if (k === 'h') { box(x, o, a, b, .15, .8, .7, .1, '#a2222a', n); box(x, o, a, b, .25, .8, .7, 1.75, '#dd3b34', n); face(x, o, a + .12, b + .7, .5, .56, 1.2, n ? '#ffe9a8' : '#cfeaf0'); }
    if (k === 'l') { box(x, o, a, b, .15, .12, .12, 2, '#3c4256', n); const q = ISO(a + .06, b + .06, 2.4); if (n) glow(x, o[0] + q[0], o[1] + q[1], 110, '#ffcf6a', .8); box(x, o, a - .12, b - .12, 2.1, .36, .36, .42, n ? '#fff1b5' : '#fff6da', 0); }
    if (k === 'p') { box(x, o, a, b, .15, .28, .28, .55, ['#3e63b8', '#d8543f', '#f0b53a', '#5a9c6a'][(r() * 4) | 0], n); box(x, o, a + .03, b + .03, .7, .22, .22, .26, ['#e8b08a', '#b9794f', '#8a5636'][(r() * 3) | 0], n); }
  }
}
function car(x, W, H, mode, c) {                            // drives along the street, 170 x 130
  const n = mode === 'night' ? 1 : 0, o = [60, 52]; for (const a of [.3, 1.25]) box(x, o, a, .72, 0, .36, .12, .3, '#22242e', n); box(x, o, 0, 0, .16, 1.9, .8, .42, c, n); box(x, o, .4, .06, .56, 1, .68, .4, shade(c, .2), n); face(x, o, .5, .74, .62, .34, .26, n ? '#ffe39a' : '#cfeaf0'); face(x, o, .95, .74, .62, .34, .26, n ? '#ffe39a' : '#cfeaf0'); side(x, o, 1.9, .08, .26, .16, .16, '#fff3b8'); side(x, o, 1.9, .54, .26, .16, .16, '#fff3b8');
}
function townshipBack(x, W, H, mode) {
  const n = mode === 'night', r = rng(14); x.fillStyle = grad(x, 0, H, n ? [[0, '#0f1550'], [.5, '#2c2f86'], [.8, '#6b4a9c'], [1, '#c4749a']] : [[0, '#53b3dc'], [.45, '#9ddbe6'], [.75, '#e3f1d9'], [1, '#fff0c8']]); x.fillRect(0, 0, W, H);
  if (n) { glow(x, 260, 210, 300, '#fff2c0', .5); disc(x, 260, 210, 66, '#fff3cf'); disc(x, 240, 195, 13, '#eadfae'); disc(x, 285, 228, 9, '#eadfae'); for (let i = 0; i < 110; i++) disc(x, r() * W, r() * 680, 1.5 + r() * 2.6, '#fdf4ff'); } else { glow(x, 260, 210, 330, '#fff7cf', .95); disc(x, 260, 210, 72, '#fffbe2'); }
  for (let b = 0; b < 3; b++) for (let i = 0; i < 16; i++) { const cx = i / 15 * W + (r() - .5) * 60, cy = 930 + b * 70 + Math.sin(i * 1.3 + b) * 22; disc(x, cx, cy + 70, 85 + r() * 45, (n ? ['#54489c', '#7a5aa8', '#a56fb0'] : ['#d8efe9', '#f3f7e8', '#fffaf0'])[b], 75); }
}
function puff(x, W, H, mode) { const n = mode === 'night' ? .45 : 0, o = [W / 2 - 60, 80], c = '#fdf3e8'; for (const [a, b, z, w, d, h] of [[0, 0, 0, 5, 2.4, .8], [.7, .3, .8, 2, 1.6, .8], [2.4, .4, .8, 1.8, 1.5, .5], [1, .5, 1.6, 1, 1, .4]]) { const p = n ? mix(c, '#3a3a92', .55) : c; box(x, o, a, b, z, w, d, h, p); } }
function balloon(x, W, H, mode) {                           // 240 x 340
  const n = mode === 'night'; if (n) glow(x, 120, 130, 120, '#ffb84a', .7); const cols = ['#e8674a', '#fff3df', '#f6b93f', '#fff3df', '#e8674a', '#fff3df', '#f6b93f']; cols.forEach((c, i) => { const u = Math.cos(Math.PI - i / 7 * Math.PI), v = Math.cos(Math.PI - (i + 1) / 7 * Math.PI); x.fillStyle = n ? mix(c, '#d9702a', .3) : c; x.beginPath(); x.moveTo(120, 14); x.bezierCurveTo(120 + u * 125, 14, 120 + u * 125, 160, 120 + u * 24, 240); x.lineTo(120 + v * 24, 240); x.bezierCurveTo(120 + v * 125, 160, 120 + v * 125, 14, 120, 14); x.fill(); }); line(x, [[98, 240], [104, 285]], '#7a4b2a', 4); line(x, [[142, 240], [136, 285]], '#7a4b2a', 4); x.fillStyle = '#a5683a'; x.fillRect(98, 282, 44, 36); x.fillStyle = '#7a4b2a'; x.fillRect(98, 282, 44, 9); disc(x, 111, 274, 8, '#e8b08a'); disc(x, 129, 275, 8, '#8a5636');
}
function islet(x, W, H, mode) { const n = mode === 'night' ? 1 : 0, o = [W / 2, 90], r = rng(3); for (let s = 0; s < 5; s++) for (let a = 0; a < 3; a++) { const b = s - a; if (b < 0 || b > 2) continue; const d = (a === 1 && b === 1 ? 3.4 : 1.4) + r() * .8; box(x, o, a, b, -d, 1, 1, d, ['#9a6a44', '#8a5a3c', '#7d6256'][(r() * 3) | 0], n); } box(x, o, 0, 0, 0, 3, 3, .3, '#86c667', n); box(x, o, .7, .6, .3, 1.4, 1.3, 1, '#fbe3c0', n); face(x, o, 1.1, 1.9, .5, .5, .5, n ? '#ffd873' : '#8fc6d6'); box(x, o, .55, .45, 1.3, 1.7, 1.6, .3, '#d9593e', n); box(x, o, .85, .75, 1.6, 1.1, 1, .3, '#d9593e', n); }

/* ---------- Your sky: a hill to lie on and look up from ---------- */
function hill(x, W, H) {                                    // 1800 x 640
  x.translate(0, 80);
  x.fillStyle = grad(x, 120, H, [[0, '#17285a'], [.4, '#0c1738'], [1, '#050a1c']]); x.beginPath(); x.moveTo(0, 330); x.bezierCurveTo(300, 300, 520, 170, 900, 175); x.bezierCurveTo(1250, 180, 1500, 300, W, 270); x.lineTo(W, H); x.lineTo(0, H); x.fill();
  glow(x, 905, 175, 260, '#ffb65a', .5);
  const t = (a, b, s) => { line(x, [[a, b + 30], [a + 6, b - s * .5]], '#081026', s * .09); for (const [dx, dy, k] of [[0, -1, .34], [-.3, -.72, .3], [.32, -.75, .29], [.05, -.6, .36], [-.18, -1.05, .2]]) disc(x, a + dx * s, b + dy * s, k * s, '#0b1a3c'); disc(x, a - s * .2, b - s * 1.02, s * .17, '#1c3a70'); };
  t(1330, 235, 210); t(1460, 262, 140); t(240, 318, 120);
  // two people on the hill, with a lantern between them
  line(x, [[850, 184], [812, 192], [790, 180]], '#25346e', 17); line(x, [[850, 182], [858, 138]], '#e8674a', 25); disc(x, 862, 112, 14, '#d29a72'); disc(x, 865, 106, 14, '#1a1330', 11); line(x, [[858, 142], [832, 178]], '#e8674a', 9);
  line(x, [[962, 184], [1000, 194], [1022, 184]], '#3b2c66', 17); line(x, [[962, 182], [955, 134]], '#f3b83c', 25); disc(x, 951, 107, 14, '#9a6443'); disc(x, 947, 101, 15, '#20142c', 12); line(x, [[955, 140], [980, 100], [992, 76]], '#f3b83c', 9);
  glow(x, 905, 172, 70, '#ffe9a0', 1); x.fillStyle = '#fff3c4'; x.fillRect(897, 158, 16, 24); line(x, [[895, 156], [905, 146], [915, 156]], '#6a4a1c', 4); line(x, [[894, 185], [916, 185]], '#6a4a1c', 5);
  const r = rng(8); for (let i = 0; i < 260; i++) { const gx = r() * W, gy = 330 + r() * 230; line(x, [[gx, gy], [gx + (r() - .5) * 14, gy - 16 - r() * 18]], ['#1b3468', '#12264f', '#0a1530'][(r() * 3) | 0], 3); }
}

/* ---------- the name, a still life and a portrait ---------- */
function nameBack(x, W, H) {
  x.fillStyle = '#141b52'; x.fillRect(0, 0, W, H);
  const bands = [['#141b52', -.1], ['#2f2f96', .16], ['#615ee4', .29], ['#a56bc9', .41], ['#ee5a38', .52], ['#f79a4e', .62], ['#fbd15c', .72], ['#7cc6a4', .84], ['#2c8f8c', .93]];
  for (const [c, p] of bands) { x.fillStyle = c; x.beginPath(); x.moveTo(0, H + 5); for (let i = 0; i <= 90; i++) { const u = i / 90; x.lineTo(u * W, H * (p + Math.sin(u * 5.2 + p * 5) * .085 + Math.sin(u * 11 + p * 9) * .025 - (u - .5) * .16)); } x.lineTo(W, H + 5); x.fill(); }
  glow(x, W * .8, H * .2, 240, '#ffe9a0', .6); disc(x, W * .8, H * .2, 62, '#fff1bd'); const r = rng(4); for (let i = 0; i < 26; i++) disc(x, r() * W, r() * H * .22, 4 + r() * 4, '#fff1bd');
}
function nameFront(x, W, H) { x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; let fs = 420; x.font = `600 ${fs}px Caveat`; fs *= W * .82 / x.measureText('Ajai Arjun').width; x.font = `600 ${fs}px Caveat`; const y = H * .5; for (const [dx, dy, c, w] of [[12, 14, '#121741', 26], [0, 0, '#fff4d6', 11]]) { x.strokeStyle = x.fillStyle = c; x.lineWidth = w; x.strokeText('Ajai Arjun', W / 2 + dx, y + dy); x.fillText('Ajai Arjun', W / 2 + dx, y + dy); } }
function still(x, W, H) {                                   // Blog, 1000 x 1200
  x.fillStyle = grad(x, 0, 700, [[0, '#17403f'], [1, '#2f6f68']]); x.fillRect(0, 0, W, H); poly(x, [[0, 60], [640, 0], [980, 0], [240, 760], [0, 760]], '#3f8579'); poly(x, [[0, 200], [520, 0], [640, 0], [0, 560]], '#5a9f8c');
  x.fillStyle = grad(x, 700, H, [[0, '#c9803c'], [1, '#8a4a22']]); x.fillRect(0, 700, W, H); poly(x, [[0, 760], [520, 700], [1000, 700], [1000, 780], [300, H], [0, H]], '#dc9a52');
  const book = (bx, y, w, h, c) => { x.fillStyle = shade(c, -.35); x.fillRect(bx, y, w, h); x.fillStyle = c; x.fillRect(bx, y, w, h * .72); x.fillStyle = shade(c, .45); x.fillRect(bx + w * .12, y + h * .2, w * .05, h * .4); x.fillRect(bx + w * .8, y + h * .2, w * .05, h * .4); x.fillStyle = '#f6ead0'; x.fillRect(bx + w * .3, y + h * .26, w * .36, h * .16); };
  book(90, 672, 470, 74, '#615ee4'); book(120, 604, 420, 68, '#ee5a38'); book(80, 540, 440, 64, '#f3c32c'); book(150, 486, 350, 54, '#46b3ae');
  // the mug; its steam is drawn live
  disc(x, 745, 782, 175, '#7d4120', 34); x.strokeStyle = '#d9d2c4'; x.lineWidth = 30; x.beginPath(); x.arc(852, 660, 58, -1.4, 1.5); x.stroke(); x.fillStyle = '#f6efe0'; x.beginPath(); x.moveTo(600, 560); x.lineTo(610, 755); x.quadraticCurveTo(725, 810, 838, 755); x.lineTo(850, 560); x.fill(); x.fillStyle = '#cfc6b6'; x.beginPath(); x.moveTo(760, 560); x.lineTo(760, 785); x.quadraticCurveTo(810, 778, 838, 755); x.lineTo(850, 560); x.fill(); x.fillStyle = '#ee5a38'; x.fillRect(606, 640, 236, 28); disc(x, 725, 560, 125, '#fffaf0', 32); disc(x, 725, 563, 108, '#4a2412', 25); disc(x, 700, 558, 50, '#7a4322', 10);
  // the open notebook
  poly(x, [[60, 1080], [470, 1130], [505, 860], [170, 830]], '#5a2f18'); poly(x, [[950, 1050], [480, 1130], [505, 860], [850, 822]], '#5a2f18'); poly(x, [[80, 1058], [470, 1108], [502, 850], [180, 818]], '#fff6de'); poly(x, [[930, 1030], [476, 1108], [505, 850], [842, 808]], '#f3e6c6'); poly(x, [[440, 1104], [476, 1108], [505, 850], [482, 848]], '#d5c39c');
  for (let i = 0; i < 6; i++) { const t = i / 6.4 + .08, l = [180 - 100 * t + 30, 818 + 240 * t + 4], e = [500 - 32 * t - 40, 850 + 258 * t - 4]; const u = [.95, .8, .9, .55, .9, .4][i]; line(x, [l, [l[0] + (e[0] - l[0]) * u, l[1] + (e[1] - l[1]) * u]], '#3a4a9a', 9); }
  line(x, [[560, 1010], [640, 930], [700, 985], [790, 880]], '#ee5a38', 13); disc(x, 640, 930, 13, '#ee5a38'); disc(x, 700, 985, 13, '#ee5a38'); disc(x, 790, 880, 15, '#ee5a38');
  line(x, [[600, 1140], [880, 1000]], '#1c2458', 26); line(x, [[590, 1145], [640, 1120]], '#f3c32c', 26); line(x, [[572, 1154], [588, 1146]], '#e8e0d0', 12);
}
function bust(x, W, H) {                                    // Me, 1000 x 1300: a formal portrait, sort of
  x.fillStyle = grad(x, 0, H, [[0, '#3a2a20'], [1, '#1d1a1c']]); x.fillRect(0, 0, W, H); glow(x, 640, 430, 640, '#a0713a', .9); glow(x, 700, 380, 340, '#d9a55a', .6);
  x.fillStyle = '#1f2a5e'; x.beginPath(); x.moveTo(40, H); x.bezierCurveTo(70, 990, 200, 930, 390, 880); x.lineTo(610, 880); x.bezierCurveTo(800, 930, 930, 990, 960, H); x.fill(); x.fillStyle = '#2c3c80'; x.beginPath(); x.moveTo(590, 880); x.bezierCurveTo(800, 930, 930, 990, 960, H); x.lineTo(720, H); x.fill();
  poly(x, [[400, 880], [500, 1200], [600, 880]], '#fbf3df'); poly(x, [[395, 860], [500, 930], [605, 860], [600, 790], [400, 790]], '#f1e4c6'); poly(x, [[380, 878], [300, 985], [390, 1040], [500, H], [500, 1190]], '#141c44'); poly(x, [[620, 878], [700, 985], [610, 1040], [500, H], [500, 1190]], '#17204e');
  poly(x, [[500, 940], [380, 885], [380, 1005]], '#f3b72c'); poly(x, [[500, 940], [620, 885], [620, 1005]], '#e09a1f'); disc(x, 500, 943, 27, '#c97f14'); for (let i = 0; i < 3; i++) disc(x, 500, 1050 + i * 62, 8, '#c9b78f'); poly(x, [[690, 1090], [800, 1075], [780, 1150], [745, 1100], [720, 1155]], '#ee5a38');
}
function donut(x, W, H) {                                   // 640 x 640; it can turn
  const c = W / 2, r = rng(6); disc(x, c, c, 292, '#b8743a'); disc(x, c, c, 284, '#e3a55c'); x.fillStyle = '#f28fb4'; x.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * TAU, k = 258 + Math.sin(a * 7) * 11 + Math.sin(a * 11 + 1) * 7; x.lineTo(c + Math.cos(a) * k, c + Math.sin(a) * k); } x.fill(); x.strokeStyle = '#f9bcd0'; x.lineWidth = 40; x.beginPath(); x.arc(c, c, 185, 0, TAU); x.stroke(); x.strokeStyle = '#d96a96'; x.lineWidth = 18; x.beginPath(); x.arc(c, c, 100, 0, TAU); x.stroke();
  x.globalCompositeOperation = 'destination-out'; disc(x, c, c, 84, '#000'); x.globalCompositeOperation = 'source-over'; const cols = ['#fff6dd', '#615ee4', '#46b3ae', '#f3c32c', '#ee5a38'];
  for (let i = 0; i < 80; i++) { const a = i * 2.39996, k = 118 + 120 * Math.sqrt((i + .5) / 80), b = r() * TAU, px = c + Math.cos(a) * k, py = c + Math.sin(a) * k; line(x, [[px - Math.cos(b) * 12, py - Math.sin(b) * 12], [px + Math.cos(b) * 12, py + Math.sin(b) * 12]], cols[i % 5], 11); }
}

/* ---------- On the desk: three pages from a sketchbook ---------- */
function page(x, W, H, which) {                             // 420 x 540, pencil and a little colour
  const r = rng(which.length * 7), pen = (pts, c = '#33363f', w = 2.6) => { for (let k = 0; k < 2; k++) line(x, pts.map(([a, b]) => [a + (r() - .5) * 3.4, b + (r() - .5) * 3.4]), c, w); }; const arc = (cx, cy, rx, ry, a, b, c, w) => pen([...Array(28)].map((_, i) => { const t = a + (b - a) * i / 27; return [cx + Math.cos(t) * rx, cy + Math.sin(t) * ry]; }), c, w);
  const wash = (pts, c, a = .5) => { x.globalAlpha = a; poly(x, pts, c); x.globalAlpha = 1; }; const say = (t, px, py, s = 30) => { x.fillStyle = '#33363f'; x.font = `600 ${s}px Caveat`; x.textAlign = 'center'; x.fillText(t, px, py); };
  x.fillStyle = '#fbf5e4'; x.beginPath(); x.moveTo(3, 5); x.lineTo(W - 5, 2); x.lineTo(W - 2, H - 6); x.lineTo(5, H - 2); x.fill();
  if (which === 'carbon') { wash([[60, 330], [60, 255], [120, 250], [160, 200], [290, 200], [330, 255], [365, 262], [365, 330]], '#46b3ae', .55); pen([[60, 330], [60, 255], [120, 250], [160, 200], [290, 200], [330, 255], [365, 262], [365, 330], [60, 330]]); pen([[140, 250], [172, 214], [220, 214], [220, 252]]); pen([[236, 252], [236, 214], [282, 214], [312, 254]]); for (const c of [130, 295]) { arc(c, 332, 32, 32, 0, 6.4); arc(c, 332, 12, 12, 0, 6.4); } [[50, 290, 18], [24, 262, 24], [52, 222, 30]].forEach(([a, b, k]) => arc(a + 8, b, k, k * .8, 0, 6.4, '#7a7f8c')); pen([[30, 368], [390, 366]]); say('how many grams was that?', 210, 440, 34); for (let i = 0; i < 6; i++) { wash([[70 + i * 48, 500], [70 + i * 48, 500 - [18, 34, 12, 26, 40, 9][i]], [96 + i * 48, 500 - [18, 34, 12, 26, 40, 9][i]], [96 + i * 48, 500]], '#ee5a38', .6); } pen([[56, 501], [370, 500]]); say('Carbon footprint', 210, 90, 48); }
  if (which === 'cinema') { wash([[210, 150], [70, 420], [350, 420]], '#f3c32c', .4); wash([[30, 120], [92, 120], [66, 280], [84, 440], [30, 440]], '#ee5a38', .6); wash([[390, 120], [328, 120], [354, 280], [336, 440], [390, 440]], '#ee5a38', .6); pen([[30, 120], [92, 120], [66, 280], [84, 440], [30, 440], [30, 120]]); pen([[390, 120], [328, 120], [354, 280], [336, 440], [390, 440], [390, 120]]); pen([[160, 400], [260, 400], [270, 440], [150, 440], [160, 400]]); pen([[185, 400], [192, 350], [228, 350], [235, 400]]); const s = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? 25 : 58; s.push([210 + Math.cos(a) * k, 292 + Math.sin(a) * k]); } wash(s, '#f3c32c', .8); pen(s, '#33363f', 3); say('Cinema hall of fame', 210, 90, 46); say('and the winner is…', 210, 500, 34); }
  if (which === 'money') { say('Where the money went', 210, 90, 43); const flow = (y0, w, y1, c) => { x.globalAlpha = .55; x.fillStyle = c; x.beginPath(); x.moveTo(50, y0); x.bezierCurveTo(200, y0, 220, y1, 360, y1); x.lineTo(360, y1 + w); x.bezierCurveTo(220, y1 + w, 200, y0 + w, 50, y0 + w); x.fill(); x.globalAlpha = 1; pen([[360, y1], [360, y1 + w]], '#33363f', 4); }; flow(180, 90, 140, '#615ee4'); flow(270, 60, 270, '#46b3ae'); flow(330, 40, 362, '#f3c32c'); flow(370, 26, 436, '#ee5a38'); pen([[50, 178], [50, 398]], '#33363f', 5); say('rent', 325, 192, 28); say('food', 325, 308, 28); say('fun', 328, 390, 28); say('?', 330, 458, 30); say('one river out', 160, 500, 34); }
}
const V = (f, w, h) => [f, w, h];
const DRAW = { 'wonderla-back': V(wonderlaBack, 1600, 1100), 'wonderla-front': V(wonderlaFront, 1600, 1100), wheel: V(wheel, 760, 760), cabin: V(cabin, 100, 120), canopy: V(canopy, 460, 230), train: V(train, 80, 64), cloud: V(cloud, 420, 200), 'township-back': V(townshipBack, 1600, 1100), island: V(island, 1240, 1080), 'island-front': V((x, w, h, m) => island(x, w, h, m, true), 1240, 1080), 'car-red': V((x, w, h, m) => car(x, w, h, m, '#d8412f'), 170, 130), 'car-green': V((x, w, h, m) => car(x, w, h, m, '#6cbf6a'), 170, 130), puff: V(puff, 420, 260), balloon: V(balloon, 240, 340), islet: V(islet, 280, 330), hill: V(hill, 1800, 640), 'name-back': V(nameBack, 1400, 900), 'name-front': V(nameFront, 1400, 900), still: V(still, 1000, 1200), bust: V(bust, 1000, 1300), donut: V(donut, 640, 640), 'page-carbon': V((x, w, h) => page(x, w, h, 'carbon'), 420, 540), 'page-cinema': V((x, w, h) => page(x, w, h, 'cinema'), 420, 540), 'page-money': V((x, w, h) => page(x, w, h, 'money'), 420, 540) };
window.sketch = (name, mode) => { const [f, w, h] = DRAW[name]; const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h, mode); return c.toDataURL('image/png').split(',')[1]; };
window.sketches = Object.keys(DRAW);
