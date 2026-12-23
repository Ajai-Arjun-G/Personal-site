// The gallery wall: one canvas, one camera, and a stop for each painting. Everything moves by click, tap or key.
// The words, buttons and links are ordinary HTML from src/pages/v/gallery.astro.
import { clamp, lerp, smooth, easeInOut } from '../home/util.js';
import { art, loaded, light, makeScenes, FILES } from './scenes.js';

const PAD = 60; // room for the shadow around each frame file (tools/gallery/frames.py)
// Where things hang. `wide` and `tall` are the centres on a landscape and a portrait wall.
const PIECES = [
  { id: 'name', stop: 'top', shape: 'rect', w: 860, h: 580, bw: 80, wide: [0, -330], tall: [50, -330] },
  { id: 'wonderla', shape: 'oval', w: 720, h: 720, bw: 74, wide: [-960, -260], tall: [-400, -1130] },
  { id: 'township', shape: 'rect', w: 840, h: 630, bw: 66, wide: [970, -305], tall: [440, -1130] },
  { id: 'your-sky', shape: 'arch', w: 620, h: 800, bw: 64, wide: [-210, 500], tall: [-430, 550] },
  { id: 'desk', shape: 'pages', w: 770, h: 340, bw: 0, wide: [575, 400], tall: [430, 1030] },
  { id: 'blog', shape: 'rect', w: 430, h: 520, bw: 50, wide: [1250, 480], tall: [190, 410] },
  { id: 'me', shape: 'oval', w: 450, h: 570, bw: 60, wide: [-890, 500], tall: [670, 435] },
];
const WALLS = { wide: { box: [-1330, -630, 1480, 965], floor: 1050 }, tall: { box: [-775, -1500, 895, 1290], floor: 1400 } };
const NIGHT_INK = new Set(['your-sky']);

export function startGallery() {
  const $ = (s) => document.querySelector(s), body = document.body, cv = $('#cv'), x = cv.getContext('2d', { alpha: false });
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stops = [...document.querySelectorAll('.stop')], cards = stops.map((s) => s.querySelector('.card')), ids = stops.map((s) => s.id);
  const scenes = makeScenes(getComputedStyle(body).fontFamily), hang = $('#hang');
  const pieces = PIECES.map((p) => ({ ...p, stop: ids.indexOf(p.stop || p.id), scene: scenes[p.id], a: 0, lamp: 0, near: 0, lift: 0, up: false, T: null }));
  const at = (stop) => pieces.find((p) => p.stop === stop), WALL = ids.indexOf('wall'), TOP = 0;
  let W = 1, H = 1, dpr = 1, quality = 1, tall = false, wall = WALLS.wide;
  let cur = 0, inside = false, enter = 0, night = 0, nightTo = 0, opened = false;
  const cam = { x: 0, y: 0, z: 1 }; let move = null, mx = 0, my = 0, px = 0, py = 0;

  /* ----- a real button over every painting, so the wall works with a keyboard and a screen reader ----- */
  for (const p of pieces) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'piece'; const label = stops[p.stop].dataset.name;
    b.innerHTML = `<span>${p.id === 'name' ? 'Ajai Arjun' : label}</span>`; b.setAttribute('aria-label', `Go to ${label}`);
    b.addEventListener('click', () => go(p.stop)); b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') p.over = true; }); b.addEventListener('pointerleave', () => { p.over = false; });
    hang.append(b); p.el = b;
  }
  const rail = $('#rail');
  stops.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<span>${s.dataset.name}</span>`; b.setAttribute('aria-label', s.dataset.name); b.onclick = () => go(i); rail.append(b); });
  const bead = document.createElement('i'); bead.className = 'bead'; rail.append(bead);

  /* ----- where the camera should be ----- */
  const xy = (p) => (tall ? p.tall : p.wide);
  // Up close, the rest of the wall slides away from the painting you came to see, so nothing crowds it.
  const about = { x: 0, y: 0, gap: 1 }, spread = (a, b) => [a + (a - about.x) * (about.gap - 1), b + (b - about.y) * (about.gap - 1)];
  const seenAt = (p) => spread(...xy(p));
  const aboutFor = (i) => { if (i === WALL) return { x: about.x, y: about.y, gap: 1 }; const [a, b] = xy(at(i)); return { x: a, y: b, gap: tall || H < 480 ? 2.7 : i === TOP ? 1.25 : 1.9 }; };
  function room(i) {                                          // the part of the screen left over for the picture
    const top = H < 480 ? 44 : 66, foot = H < 480 ? 56 : 92;
    if (i === TOP) return [W * 0.06, top, W * 0.94, H - (H < 480 ? 122 : 184)];
    if (i === WALL) return [W * (tall ? 0.02 : 0.03), top - 4, W * (tall ? 0.9 : 0.955), H - foot + (tall ? 12 : 4)];
    const r = cards[i].getBoundingClientRect();
    return W < H * 1.05 ? [W * 0.05, top, W * 0.92, r.top - 22] : [W * 0.04, top, r.left - W * 0.035, H - foot];
  }
  function frameFor(i) {
    const [x0, y0, x1, y1] = room(i); let bx, by, w, h;
    if (i === WALL) { const b = wall.box; bx = (b[0] + b[2]) / 2; by = (b[1] + b[3]) / 2; w = b[2] - b[0]; h = b[3] - b[1]; } else { const p = at(i); [bx, by] = xy(p); w = p.w; h = p.h; }
    const z = Math.min((x1 - x0) / w, (y1 - y0) / h, i === WALL ? 9 : 1.5);
    return { x: bx + (W / 2 - (x0 + x1) / 2) / z, y: by + (H / 2 - (y0 + y1) / 2) / z, z };
  }
  function innerFor(p) { const k = Math.max(W / (p.w - p.bw * 2), H / (p.h - p.bw * 2)) * (p.shape === 'rect' ? 1.03 : 1.5); const [a, b] = xy(p); return { x: a, y: b, z: k }; }
  function fly(to, ms) {
    if (inside) homeFor(at(cur)); // measure the words first, they decide how much room the picture gets
    const apart = aboutFor(cur); if (about.gap === 1) Object.assign(about, { x: apart.x, y: apart.y });
    if (calm) { Object.assign(cam, to); Object.assign(about, apart); move = null; enter = inside ? 1 : 0; settle(); return; }
    const from = { ...cam }, far = (Math.hypot(to.x - from.x, to.y - from.y) * Math.min(from.z, to.z)) / Math.hypot(W, H);
    move = { from, to, a0: { ...about }, a1: apart, t: 0, ms: ms || clamp(850 + far * 520, 850, 1500), dip: inside || enter > 0.1 ? 0 : clamp(far * 0.34, 0, 0.34), e0: enter, e1: inside ? 1 : 0 };
  }
  function settle() { cards[cur].classList.add('live'); }

  /* ----- moving between stops ----- */
  function address(i, within) { return i === TOP ? location.pathname + location.search : `#${ids[i]}${within ? '-inside' : ''}`; }
  function read() { const h = location.hash.slice(1), within = h.endsWith('-inside'), i = ids.indexOf(within ? h.slice(0, -7) : h); return [Math.max(0, i), within && !!stops[Math.max(0, i)].dataset.scene]; }
  function go(i, within = false, remember = true) {
    i = clamp(i, 0, stops.length - 1); if (i === cur && within === inside && opened) return;
    if (remember) history.pushState(null, '', address(i, within));
    if (i !== TOP) scenes.name.finish();
    if (cur === TOP && i === WALL && !calm) pieces.forEach((p, n) => { p.wait = performance.now() + n * 170; }); // the lamps come on one after another
    const same = i === cur; cur = i; inside = within; opened = true; if (!same) for (const p of pieces) p.over = false;
    dress(); fly(inside ? innerFor(at(i)) : frameFor(i), same ? 1350 : 0);
    if (!calm) setTimeout(() => { if (cur === i) settle(); }, same ? 380 : 520); // the words arrive just before the camera stops
  }
  function dress() {
    body.dataset.at = ids[cur]; body.classList.toggle('in', inside);
    stops.forEach((s, i) => { s.inert = i !== cur; if (i !== cur) cards[i].classList.remove('live'); });
    pieces.forEach((p) => { const here = p.stop === cur; p.el.classList.toggle('here', here); p.el.inert = inside || cur === TOP || here; });
    [...rail.querySelectorAll('button')].forEach((b, i) => (i === cur ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    bead.style.setProperty('--i', cur);
    const next = cur === stops.length - 1 ? WALL : cur + 1; $('#next span').textContent = cur === stops.length - 1 ? 'Start again' : stops[next].dataset.name; $('#next').dataset.to = next;
    $('#bar').classList.toggle('on', cur !== TOP); $('#prev').hidden = cur <= WALL; $('#all').hidden = cur === WALL; tone();
  }
  function tone() { body.classList.toggle('dark', nightTo > 0 || (inside && NIGHT_INK.has(ids[cur]))); }
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(ids.indexOf(g.dataset.go)); return; }
    if (e.target.closest('[data-in]')) go(cur, true); else if (e.target.closest('[data-out]')) go(cur, false);
  });
  $('#next').onclick = (e) => go(+e.currentTarget.dataset.to); $('#prev').onclick = () => go(cur - 1);
  addEventListener('popstate', () => { const [i, w] = read(); go(i, w, false); });
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; const onControl = e.target.closest?.('a,button');
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); go(cur === stops.length - 1 ? WALL : cur + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); go(cur - 1); }
    else if (e.key === 'Escape') { if (inside) go(cur); else if (cur !== TOP) go(WALL); }
    else if (e.key === 'Home') go(TOP);
    else if ((e.key === 'Enter' || e.key === ' ') && !onControl) { if (cur === TOP) go(WALL); else if (stops[cur].dataset.scene) go(cur, !inside); }
  });
  let nudge = 0; addEventListener('wheel', () => { const n = cur === TOP ? $('.begin') : $('#next'); if (calm || performance.now() - nudge < 900) return; nudge = performance.now(); n.animate([{ transform: 'none' }, { transform: 'scale(1.07)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }); }, { passive: true });

  /* ----- the light switch ----- */
  const sw = $('#lights'); let nightFiles = null;
  async function lights(off, quick) {
    sw.setAttribute('aria-pressed', off); sw.querySelector('span').textContent = off ? 'Lights on' : 'Lights off'; nightTo = off ? 1 : 0; tone();
    try { localStorage.setItem('aj-lights', off ? 'off' : 'on'); } catch { /* private mode */ }
    if (off) { nightFiles ||= Promise.all(FILES.night.map(loaded)); if (quick) { await nightFiles; night = nightTo; } }
  }
  sw.onclick = () => lights(nightTo === 0);

  /* ----- touching the pictures ----- */
  let hold = null;
  const toScene = (p, e) => { const [ox, oy, s] = p.T; return [(e.clientX - ox) / s, (e.clientY - oy) / s]; };
  function over(p, e) { if (!p?.scene || !p.T) return false; if (inside) return true; const [a, b] = xy(p), w = (p.w / 2 - p.bw) * cam.z, h = (p.h / 2 - p.bw) * cam.z; const dx = (e.clientX - (W / 2 + (a - cam.x) * cam.z)) / w, dy = (e.clientY - (H / 2 + (b - cam.y) * cam.z)) / h; return p.shape === 'oval' ? dx * dx + dy * dy < 1 : Math.abs(dx) < 1 && Math.abs(dy) < 1; }
  cv.addEventListener('pointerdown', (e) => { if (e.button > 0) return; const p = at(cur), on = cur > WALL && over(p, e); hold = { p, on, x: e.clientX, y: e.clientY, far: 0, id: e.pointerId, grip: on && p.scene.down?.(...toScene(p, e)) }; if (hold.grip) { cv.setPointerCapture(e.pointerId); body.classList.add('dragging'); } });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' || hold) { mx = (e.clientX / W) * 2 - 1; my = (e.clientY / H) * 2 - 1; } if (hold && e.pointerId === hold.id) { hold.far = Math.max(hold.far, Math.hypot(e.clientX - hold.x, e.clientY - hold.y)); if (hold.grip && hold.far > 6) hold.p.scene.drag(...toScene(hold.p, e)); } else if (e.pointerType === 'mouse') { const p = at(cur); cv.style.cursor = e.target === cv && (cur === TOP || (cur > WALL && over(p, e) && (stops[cur].dataset.scene || p.scene.tap))) ? 'pointer' : ''; } });
  function drop(e) {
    if (!hold || e.pointerId !== hold.id) return; const h = hold; hold = null; h.p?.scene?.up?.(); body.classList.remove('dragging'); if (e.type === 'pointercancel' || h.far > 6 || e.target !== cv) return;
    if (cur === TOP) go(WALL); else if (cur === WALL) return; else if (inside) h.p.scene.tap(...toScene(h.p, e), night); else if (h.on) { if (stops[cur].dataset.scene) go(cur, true); else h.p.scene.tap?.(...toScene(h.p, e), night); } else go(WALL);
  }
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);

  /* ----- drawing ----- */
  let tile = null; const low = document.createElement('canvas'), lx = low.getContext('2d', { alpha: false });
  // Paintings you are not looking at are kept as pictures and refreshed in turn, two a frame, which phones thank us for.
  let turnOf = 0;
  function refresh(p, z, t) {
    const w = (p.w - p.bw * 2 + 4) * z, h = (p.h - p.bw * 2 + 4) * z, c = (p.buf ||= document.createElement('canvas')), cw = Math.ceil(w * dpr), ch = Math.ceil(h * dpr), g = (p.pen ||= c.getContext('2d')); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; }
    const s = p.scene, k = (z * (p.h - p.bw * 2)) / s.view[2], n = night > 0.5 ? 1 : 0, dt = calm ? 0 : Math.min(0.12, t - (p.at ?? t)); p.at = t; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w + 2, h + 2); g.save(); opening(g, p, w / 2, h / 2, z); g.clip(); g.fillStyle = s.fill[n]; g.fillRect(0, 0, w, h); g.translate(w / 2 - s.view[0] * k, h / 2 - s.view[1] * k); g.scale(k, k);
    s.draw(g, t, dt, { night: smooth(night), px: 0, py: 0, near: 0, in: 0, calm, small: false, painting: opened || cur === TOP }); g.restore();
  }
  function opening(x, p, cx, cy, z) {                            // the hole in the frame, a hair bigger so no wall shows at the rim
    const w = (p.w / 2 - p.bw + 2) * z, h = (p.h / 2 - p.bw + 2) * z; x.beginPath();
    if (p.shape === 'rect') x.rect(cx - w, cy - h, w * 2, h * 2); else if (p.shape === 'oval') x.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2); else { x.arc(cx, cy - h + w, w, Math.PI, 0); x.lineTo(cx + w, cy + h); x.lineTo(cx - w, cy + h); x.closePath(); }
  }
  function hangOne(p, t, dt) {
    const [a, b] = seenAt(p), z = cam.z * (1 + p.lift * 0.025), cx = W / 2 + (a - cam.x) * cam.z, cy = H / 2 + (b - cam.y) * cam.z, rw = (p.w / 2 + PAD) * z, rh = (p.h / 2 + PAD) * z;
    if (p.a < 0.01 || cx + rw < 0 || cx - rw > W || cy + rh < 0 || cy - rh > H) return; x.globalAlpha = p.a;
    if (p.shape === 'pages') { ['page-carbon', 'page-cinema', 'page-money'].forEach((f, i) => sheet(f, cx + (i - 1) * 262 * z, cy - (165 + [6, -16, 10][i]) * z, 240 * z, [-0.035, 0.02, 0.045][i] + (calm ? 0 : Math.sin(t * 0.9 + i * 1.8) * 0.008), i)); x.globalAlpha = 1; return; }
    const s = p.scene, e = p.stop === cur || p.e > 0 ? (p.e || 0) : 0; const s0 = (z * (p.h - p.bw * 2)) / s.view[2]; let ox = cx - s.view[0] * s0, oy = cy - s.view[1] * s0, k = s0;
    if (e > 0) {
      const q = p.home; k = Math.exp(lerp(Math.log(s0), Math.log(q.k), e)); ox = lerp(cx, q.ox + s.view[0] * q.k, e) - s.view[0] * k; oy = lerp(cy, q.oy + s.view[1] * q.k, e) - s.view[1] * k;
    }
    p.T = [ox, oy, k];
    if (p.stop !== cur && p.e === 0) { if (!p.buf || p.due) { refresh(p, z, t); p.due = false; } const bw = (p.w - p.bw * 2 + 4) * z, bh = (p.h - p.bw * 2 + 4) * z; x.drawImage(p.buf, cx - bw / 2, cy - bh / 2, bw, bh); }
    else {
      p.at = t; x.save(); opening(x, p, cx, cy, z); x.clip(); x.fillStyle = s.fill[night > 0.5 ? 1 : 0]; x.fillRect(Math.max(0, cx - rw), Math.max(0, cy - rh), Math.min(W, rw * 2), Math.min(H, rh * 2));
      x.translate(ox, oy); x.scale(k, k); x.beginPath(); x.rect(0, 0, s.w, s.h); x.clip(); const g = p.near; s.draw(x, t, calm ? 0 : dt, { night: smooth(night), px: calm ? 0 : px * g, py: calm ? 0 : py * g, near: g, in: e, calm, small: W < 700, painting: opened || cur === TOP }); x.restore();
    }
    if (e > 0 && p.home.foot < H) { const c = s.fill[night > 0.5 ? 1 : 0], f = p.home.foot, gr = x.createLinearGradient(0, f - 70, 0, f); gr.addColorStop(0, c + '00'); gr.addColorStop(1, c); x.globalAlpha = smooth(e * 1.4 - 0.4); x.fillStyle = gr; x.fillRect(0, f - 70, W, H - f + 70); }
    x.globalAlpha = p.a; x.drawImage(art('frame-' + p.id), cx - rw, cy - rh, rw * 2, rh * 2);
    if (p.id === 'wonderla' && night > 0.02) { x.globalCompositeOperation = 'lighter'; const n = Math.round((Math.PI * p.w) / 46), r = p.w / 2 - 0.475 * p.bw; for (let i = 0; i < n; i++) { const q = -Math.PI / 2 + ((i + 0.5) / n) * Math.PI * 2; light(x, cx + Math.cos(q) * r * z, cy + Math.sin(q) * r * z, 30 * z, '#ffcf6a', night * (calm || (i + ((t * 5) | 0)) % 3 ? 1 : 0.3)); } x.globalCompositeOperation = 'source-over'; }
    x.globalAlpha = 1;
  }
  function sheet(file, cx, top, w, tilt, i) {                  // a sketchbook page held up by two bits of tape
    const h = (w * 540) / 420, im = art(file); if (!im.naturalWidth) return; x.save(); x.translate(cx, top); x.rotate(tilt); const a = x.globalAlpha; x.fillStyle = '#2a1c30'; for (const [d, o] of [[0.012, 0.16], [0.028, 0.1], [0.05, 0.06]]) { x.globalAlpha = a * o; x.fillRect(-w / 2 + w * d, w * d * 1.2, w, h); } x.globalAlpha = a; x.drawImage(im, -w / 2, 0, w, h);
    x.fillStyle = ['rgba(243,195,44,.86)', 'rgba(238,90,56,.8)', 'rgba(97,94,228,.75)'][i]; x.save(); x.rotate(-0.05); x.fillRect(-w * 0.16, -w * 0.05, w * 0.32, w * 0.1); x.restore(); x.restore();
  }
  function wallpaper() {
    const im = art('plaster'); if (!tile && im.naturalWidth) { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#b4c6de'; g.fillRect(0, 0, 512, 512); tile = x.createPattern(c, 'repeat'); }
    x.fillStyle = tile || '#a9bbd3'; if (tile) { const s = clamp(cam.z * 1.1, 0.35, 1.6); tile.setTransform(new DOMMatrix([s, 0, 0, s, W / 2 - cam.x * cam.z, H / 2 - cam.y * cam.z])); } x.fillRect(0, 0, W, H);
    const fy = H / 2 + (spread(0, wall.floor)[1] - cam.y) * cam.z, fl = art('floor'); if (fy < H && fl.naturalWidth) { const w = Math.max(6400 * cam.z, W * 1.7), h = (w * 420) / 2048; x.drawImage(fl, W / 2 - cam.x * cam.z - w / 2, fy, w, h); if (fy + h < H) { x.fillStyle = '#b57c46'; x.fillRect(0, fy + h - 1, W, H); } }
  }
  function lighting() {                                       // a small picture of the light, multiplied over the wall
    const n = smooth(night), w = low.width, h = low.height, sx = w / W, far = cur > WALL ? 1 : 0; shadeTo = lerp(shadeTo, far, 0.06); const day = lerp(0.93, 0.74, shadeTo), am = [lerp(255 * day, 30, n), lerp(251 * day, 30, n), lerp(246 * day, 74, n)];
    lx.globalCompositeOperation = 'source-over'; lx.fillStyle = `rgb(${am.map(Math.round)})`; lx.fillRect(0, 0, w, h); lx.globalCompositeOperation = 'lighter';
    for (const p of pieces) { if (p.lamp < 0.01) continue; const [a, b] = seenAt(p), cx = (W / 2 + (a - cam.x) * cam.z) * sx, cy = (H / 2 + (b - p.h * 0.05 - cam.y) * cam.z) * sx, rx = (p.w * 0.5 + 190) * cam.z * sx * 1.25, ry = (p.h * 0.5 + 190) * cam.z * sx * 1.3; lx.globalAlpha = clamp(p.lamp * lerp(0.4, 1, n)); lx.drawImage(pool(), cx - rx, cy - ry, rx * 2, ry * 2); }
    lx.globalAlpha = 1; x.globalCompositeOperation = 'multiply'; x.imageSmoothingEnabled = true; x.drawImage(low, 0, 0, W, H); x.globalCompositeOperation = 'source-over';
  }
  let shadeTo = 0, poolSprite = null;
  function pool() { if (!poolSprite) { poolSprite = document.createElement('canvas'); poolSprite.width = poolSprite.height = 160; const g = poolSprite.getContext('2d'), r = g.createRadialGradient(80, 80, 0, 80, 80, 80); r.addColorStop(0, 'rgba(255,240,214,1)'); r.addColorStop(0.5, 'rgba(255,236,204,.86)'); r.addColorStop(0.72, 'rgba(255,214,160,.36)'); r.addColorStop(1, 'rgba(255,190,130,0)'); g.fillStyle = r; g.fillRect(0, 0, 160, 160); } return poolSprite; }
  function homeFor(p) {                                       // how a picture fills the screen once you are inside it
    const s = p.scene, portrait = W < H * 1.05, card = cards[p.stop].getBoundingClientRect(), foot = portrait ? Math.min(H, card.top + 60) : H, k = Math.max(W / s.w, foot / s.h) * 1.05;
    const fx = portrait ? W / 2 : card.left / 2 + W * 0.02; p.home = { k, foot, ox: clamp(fx - s.inside[0] * k, W - s.w * k, 0), oy: clamp(foot / 2 - s.inside[1] * k, foot - s.h * k, 0) };
  }

  /* ----- the loop ----- */
  let last = performance.now(), clock = 0, slow = 0, seenFrames = 0;
  function frame(now) {
    const ms = now - last, dt = Math.min(0.05, ms / 1000); last = now; clock += calm ? 0 : dt;
    if (++seenFrames > 50 && ms < 200) { slow = lerp(slow, ms, 0.04); if (slow > 27 && quality > 0.5) { quality *= 0.75; slow = 16; seenFrames = 0; size(true); } } // too heavy for this device: draw fewer pixels
    px = lerp(px, mx, 0.06); py = lerp(py, my, 0.06); const ease = (k) => (calm ? 1 : 1 - Math.exp(-dt * k)); night = Math.abs(nightTo - night) < 0.002 ? nightTo : lerp(night, nightTo, ease(2.6));
    if (move) {
      move.t = Math.min(1, move.t + (dt * 1000) / move.ms); const u = easeInOut(move.t), f = move.from, g = move.to, z = Math.exp(lerp(Math.log(f.z), Math.log(g.z), u));
      const r = Math.abs(g.z / f.z - 1) < 0.02 ? u : (1 / z - 1 / f.z) / (1 / g.z - 1 / f.z); // keeps the target steady on screen while zooming
      cam.x = lerp(f.x, g.x, move.dip ? u : r); cam.y = lerp(f.y, g.y, move.dip ? u : r); cam.z = z * (1 - move.dip * Math.sin(u * Math.PI)); enter = lerp(move.e0, move.e1, u); for (const k of ['x', 'y', 'gap']) about[k] = lerp(move.a0[k], move.a1[k], u); if (move.t >= 1) move = null;
    }
    for (const p of pieces) { const here = p.stop === cur; if (p.up) p.a = lerp(p.a, 1, ease(5)); p.near = lerp(p.near, here ? 1 : 0, ease(5)); p.lift = lerp(p.lift, p.over && !here ? 1 : 0, ease(10)); const want = p.up && (cur > TOP || here) ? (cur > WALL ? (here ? 1 : 0.34) : 0.85 + p.lift * 0.15) : 0; if (now > (p.wait || 0)) p.lamp = lerp(p.lamp, want, ease(4)); p.e = here ? enter : (p.e || 0) * (1 - ease(9)); if (p.e < 0.004) p.e = 0; }
    const others = pieces.filter((p) => p.scene && p.up && p.stop !== cur); for (let i = 0; i < Math.min(2, others.length); i++) others[turnOf++ % others.length].due = true;
    x.setTransform(dpr, 0, 0, dpr, 0, 0); const me = pieces.find((p) => p.stop === cur && p.e > 0);
    if (!me || me.e < 0.995) { wallpaper(); for (const p of pieces) if (p !== me) hangOne(p, clock, dt); lighting(); } if (me) hangOne(me, clock, dt);
    place(); requestAnimationFrame(frame);
  }
  let placed = '';
  function place() {                                          // keep the buttons and small labels on their paintings
    const key = `${cam.x.toFixed(1)},${cam.y.toFixed(1)},${cam.z.toFixed(4)},${about.gap.toFixed(3)},${W}`; if (key === placed) return; placed = key;
    for (const p of pieces) { const [a, b] = seenAt(p), w = p.w * cam.z, h = p.h * cam.z; Object.assign(p.el.style, { width: `${w}px`, height: `${h}px`, transform: `translate(${W / 2 + (a - cam.x) * cam.z - w / 2}px,${H / 2 + (b - cam.y) * cam.z - h / 2}px)` }); }
  }
  function size(keep) {
    W = innerWidth; H = innerHeight; tall = W < H * 0.95; wall = tall ? WALLS.tall : WALLS.wide; dpr = Math.min(devicePixelRatio || 1, 2) * quality; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); low.width = Math.ceil(W / 8); low.height = Math.ceil(H / 8); placed = '';
    pieces.forEach((p) => { if (p.scene?.inside) homeFor(p); }); if (keep) return; move = null; enter = inside ? 1 : 0; Object.assign(about, aboutFor(cur)); Object.assign(cam, inside ? innerFor(at(cur)) : frameFor(cur));
  }
  let again = 0; addEventListener('resize', () => { cancelAnimationFrame(again); again = requestAnimationFrame(() => size()); });

  /* ----- opening ----- */
  let seen = 0; try { seen = +localStorage.getItem('aj-gallery') || 0; localStorage.setItem('aj-gallery', Date.now()); if (localStorage.getItem('aj-lights') === 'off') lights(true, true); } catch { /* private mode */ }
  if (calm) scenes.name.finish(); else if (seen) scenes.name.speed *= 2.4;
  const [i0, w0] = read(); cur = i0; inside = w0; if (cur !== TOP) scenes.name.finish(); dress(); size(); if (cur === TOP && !calm) cam.z *= 1.07;
  const bring = (p) => Promise.all([...(FILES.day[p.id] || []).map(loaded), p.shape === 'pages' ? 0 : loaded('frame-' + p.id)]).then(() => { p.up = true; });
  const first = at(cur) || pieces[0]; loaded('floor');
  Promise.all([bring(first), loaded('plaster')]).then(() => { last = performance.now(); body.classList.add('ready'); opened = true; settle(); if (cur === TOP && !calm) fly(frameFor(TOP), 1600); requestAnimationFrame(frame); return Promise.all(pieces.filter((p) => p !== first).map(bring)); }).then(() => { nightFiles ||= new Promise((r) => (window.requestIdleCallback || setTimeout)(() => r(Promise.all(FILES.night.map(loaded))), { timeout: 4000 })); });
  addEventListener('pageshow', (e) => { if (e.persisted) last = performance.now(); });
}
