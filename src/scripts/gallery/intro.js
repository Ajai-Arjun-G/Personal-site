// The opening: the name is painted on the bare wall, the frame closes around it, then the gallery appears.
// Stroke paths follow the middle of each letter in public/gallery/name.webp (x and y from 0 to 1).
const raw = (pts) => pts.map(([x, y]) => [(x / 1216 - .07) / .86, (y / 848 - .07) / .86]);
const A = [[428, 354], [352, 320], [290, 362], [240, 442], [226, 490], [262, 507], [330, 465], [390, 398], [412, 362], [394, 425], [414, 476], [456, 497]];
const STROKES = [
  { p: raw(A), t: 620 },
  { p: raw([[524, 328], [530, 385], [506, 480], [480, 560], [430, 642], [388, 636], [372, 598]]), t: 460 },
  { p: raw(A.map(([x, y]) => [x + 374, y])), t: 620 },
  { p: raw([[905, 356], [886, 430], [864, 512]]), t: 260 },
  { p: raw([[582, 196], [562, 226]]), t: 130 }, { p: raw([[946, 222], [930, 258]]), t: 130 },
  { p: raw([[992, 462], [966, 484]]), t: 170, ink: '#24225a' },
];
const LIFT = 95, GROUND = 1150;
const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const ease = (t) => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;

function curve(pts, n = 70) { // a smooth line through the points, evenly spaced
  const P = [pts[0], ...pts, pts[pts.length - 1]], out = [];
  for (let i = 1; i < P.length - 2; i++) for (let k = 0; k < 24; k++) { const t = k / 24, f = (a) => .5 * (2 * P[i][a] + (P[i + 1][a] - P[i - 1][a]) * t + (2 * P[i - 1][a] - 5 * P[i][a] + 4 * P[i + 1][a] - P[i + 2][a]) * t * t + (3 * P[i][a] - P[i - 1][a] - 3 * P[i + 1][a] + P[i + 2][a]) * t ** 3); out.push([f(0), f(1)]); }
  out.push(pts[pts.length - 1]); const L = [0]; for (let i = 1; i < out.length; i++) L.push(L[i - 1] + Math.hypot((out[i][0] - out[i - 1][0]) * 1.43, out[i][1] - out[i - 1][1]));
  return Array.from({ length: n + 1 }, (_, k) => { const d = L[L.length - 1] * k / n; let i = 1; while (i < L.length - 1 && L[i] < d) i++; const f = (d - L[i - 1]) / (L[i] - L[i - 1] || 1); return [out[i - 1][0] + (out[i][0] - out[i - 1][0]) * f, out[i - 1][1] + (out[i][1] - out[i - 1][1]) * f]; });
}
function brush(x, px, py, k, ink, tilt) { // a flat hog-hair brush, its tip on the canvas
  x.save(); x.translate(px, py); x.rotate(tilt); x.scale(k, k); x.shadowColor = 'rgba(50,30,20,.35)'; x.shadowBlur = 16; x.shadowOffsetX = 18; x.shadowOffsetY = 22;
  const wood = x.createLinearGradient(-9, 0, 9, 0); wood.addColorStop(0, '#5d2c1a'); wood.addColorStop(.35, '#b5653a'); wood.addColorStop(1, '#4a2114'); x.fillStyle = wood; x.beginPath(); x.moveTo(-8, -108); x.bezierCurveTo(-13, -170, -5, -260, -3, -372); x.quadraticCurveTo(0, -380, 3, -372); x.bezierCurveTo(5, -260, 13, -170, 8, -108); x.fill();
  x.shadowColor = 'transparent'; const tin = x.createLinearGradient(-15, 0, 15, 0); tin.addColorStop(0, '#6f6a64'); tin.addColorStop(.3, '#f4f0e8'); tin.addColorStop(.6, '#a8a29a'); tin.addColorStop(1, '#5f5a55'); x.fillStyle = tin; x.beginPath(); x.moveTo(-15, -58); x.lineTo(15, -58); x.lineTo(9, -112); x.lineTo(-9, -112); x.fill(); x.fillStyle = 'rgba(60,50,45,.4)'; x.fillRect(-14, -72, 28, 3); x.fillRect(-12, -84, 24, 3);
  x.fillStyle = '#d8b27a'; x.beginPath(); x.moveTo(-15, -58); x.bezierCurveTo(-20, -34, -16, -12, -6, 2); x.lineTo(8, 2); x.bezierCurveTo(17, -12, 20, -34, 15, -58); x.fill();
  x.fillStyle = ink; x.beginPath(); x.moveTo(-18, -30); x.bezierCurveTo(-17, -12, -12, 0, -4, 5); x.lineTo(7, 4); x.bezierCurveTo(15, -6, 18, -16, 18, -32); for (let i = 4; i >= -4; i--) x.lineTo(i * 4.2, -30 - (i % 2 ? 9 : 0)); x.fill();
  x.strokeStyle = 'rgba(70,35,15,.28)'; x.lineWidth = 1; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(i * 4.4, -56); x.quadraticCurveTo(i * 5.4, -26, i * 2.2, 0); x.stroke(); }
  x.restore();
}

// piece: the element on the wall. box: the painting's place inside it. frame: the finished frame canvas.
export async function paintName({ piece, box, frame, pad }) {
  const [ground, name] = await Promise.all([load('/gallery/name-ground.webp'), load('/gallery/name.webp')]); if (!ground || !name) return;
  const M = 260, d = Math.min(2, devicePixelRatio || 1) * 1.1, W = box.w + M * 2, H = box.h + M * 2, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = W * d; c.height = H * d; Object.assign(c.style, { position: 'absolute', left: box.x - M + 'px', top: box.y - M + 'px', width: W + 'px', height: H + 'px', pointerEvents: 'none', zIndex: 1 }); piece.appendChild(c);
  const O = 16; // the ground runs a little under the mat, so its ragged edge is hidden once framed
  const layer = () => { const q = document.createElement('canvas'); q.width = (box.w + O * 2) * d; q.height = (box.h + O * 2) * d; const y = q.getContext('2d'); y.scale(d, d); y.translate(O, O); y.lineCap = y.lineJoin = 'round'; return [q, y]; };
  const [wash, wx] = layer(), [ink, ix] = layer(), [tmp, tx] = layer();
  // the ground goes on in six wide passes, each made of many bristle lines
  const rows = 6, bristles = Array.from({ length: rows }, () => Array.from({ length: 34 }, () => [Math.random(), Math.random() * .028, .972 + Math.random() * .028]));
  let done = 0; const lines = STROKES.map((s) => curve(s.p)); let start = 0; const total = GROUND + STROKES.reduce((a, s) => a + s.t + LIFT, 0) + 180;
  let skip = false; const hurry = () => { skip = true; }; for (const e of ['pointerdown', 'keydown', 'wheel']) addEventListener(e, hurry, { once: true, passive: true });
  const at = ([u, v]) => [u * box.w, v * box.h];
  await new Promise((ok) => requestAnimationFrame(function step(now) {
    start ||= now; const t = skip ? total : now - start; let tip = null, col = '#e0672f', tilt = .5;
    const g = Math.min(1, t / GROUND) * rows, gh = box.h + O * 2, gw = box.w + O * 2, rh = gh / rows;
    wx.clearRect(-O, -O, gw, gh); wx.lineWidth = rh / 13; wx.strokeStyle = '#000';
    for (let r = 0; r < Math.min(rows, Math.ceil(g)); r++) { const f = ease(Math.min(1, g - r)), back = r % 2; for (const [v, a, b] of bristles[r]) { const y = -O + (r + .06 + v * .88) * rh, x0 = -O + (back ? b : a) * gw, x1 = -O + (back ? a : b) * gw, xe = x0 + (x1 - x0) * Math.min(1, f * 1.04); wx.beginPath(); wx.moveTo(x0, y); wx.lineTo(xe, y + Math.sin(v * 9 + xe * .012) * 2.4); wx.stroke(); } if (r === Math.ceil(g) - 1 && g < rows) tip = [(back ? 1 - f : f) * box.w, (r + .5) * rh]; }
    if (t >= GROUND * .98) { wx.fillRect(0, 0, box.w, box.h); }
    if (tip) { col = '#f2b98c'; tilt = .42; }
    let clock = t - GROUND; ix.lineWidth = box.h * .128;
    for (const [i, s] of STROKES.entries()) {
      if (clock <= 0) break; const f = ease(Math.min(1, clock / s.t)), L = lines[i], n = Math.max(1, Math.round(f * (L.length - 1)));
      if (i >= done) { ix.beginPath(); L.slice(0, n + 1).forEach((q, k) => ix[k ? 'lineTo' : 'moveTo'](...at(q))); ix.stroke(); }
      if (clock < s.t) { tip = at(L[n]); col = s.ink || '#e0672f'; tilt = .5 + Math.sin(f * 6) * .08; } else if (clock < s.t + LIFT && STROKES[i + 1]) { const k = (clock - s.t) / LIFT, a = at(L[L.length - 1]), b = at(lines[i + 1][0]); tip = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * 26]; col = STROKES[i + 1].ink || '#e0672f'; if (i >= done) done = i + 1; }
      clock -= s.t + LIFT;
    }
    if (skip) { ix.fillRect(0, 0, box.w, box.h); tip = null; }
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
    for (const [mask, pic] of [[wash, ground], [ink, name]]) { tx.globalCompositeOperation = 'source-over'; tx.clearRect(-O, -O, gw, gh); if (pic === ground) tx.drawImage(pic, -O, -O, gw, gh); tx.drawImage(pic, 0, 0, box.w, box.h); tx.globalCompositeOperation = 'destination-in'; tx.drawImage(mask, -O, -O, gw, gh); x.drawImage(tmp, M - O, M - O, gw, gh); }
    if (tip) brush(x, tip[0] + M, tip[1] + M, box.h / 420, col, tilt);
    if (t < total) requestAnimationFrame(step); else ok();
  }));
  // four rails slide in and meet at the mitres
  const fw = frame.offsetWidth, fh = frame.offsetHeight, left = frame.style.left, top = frame.style.top, m = Math.min(fw, fh) / 2;
  const cut = [`0 0,${fw}px 0,${fw}px 2px,${fw - m}px ${m + 2}px,${m}px ${m + 2}px,0 2px`, `${fw}px 0,${fw}px ${fh}px,${fw - m}px ${fh - m}px,${fw - m}px ${m}px`, `0 ${fh}px,0 ${fh - 2}px,${m}px ${fh - m - 2}px,${fw - m}px ${fh - m - 2}px,${fw}px ${fh - 2}px,${fw}px ${fh}px`, `0 0,${m}px ${m}px,${m}px ${fh - m}px,0 ${fh}px`], from = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const rails = cut.map((p, i) => { const r = document.createElement('canvas'); r.width = frame.width; r.height = frame.height; r.getContext('2d').drawImage(frame, 0, 0); Object.assign(r.style, { position: 'absolute', left, top, width: fw + 'px', height: fh + 'px', clipPath: `polygon(${p})`, zIndex: 2, pointerEvents: 'none' }); piece.appendChild(r); return r.animate([{ transform: `translate(${from[i][0] * 210}px,${from[i][1] * 210}px)`, opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], { duration: skip ? 260 : 880, delay: skip ? 0 : i % 2 * 130, easing: 'cubic-bezier(.3,.9,.35,1)', fill: 'both' }).finished.then(() => r); });
  const parts = await Promise.all(rails); for (const e of ['pointerdown', 'keydown', 'wheel']) removeEventListener(e, hurry);
  return () => { c.remove(); parts.forEach((r) => r.remove()); };
}
