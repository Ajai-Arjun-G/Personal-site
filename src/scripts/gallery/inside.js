// Going into a painting. A painted picture fills the screen and its brush strokes start to move (WebGL);
// a second canvas on top adds what lives in it: shooting stars, a turning wheel, rain, dust in a projector beam.
// The words are ordinary HTML in InsidePainting.astro. The gallery calls openInside() and closeInside().

const $ = (s) => document.querySelector(s);
const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ramp = (t, a, b) => { t = clamp((t - a) / (b - a)); return t * t * (3 - 2 * t); };
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);

/* ---------- pictures ---------- */
const store = new Map();
function picture(name) {
  if (!store.has(name)) store.set(name, new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = `/gallery/in/${name}.webp`; }));
  return store.get(name);
}
const glowCache = {};
function glow(col) { // a soft round light, drawn once per colour
  if (glowCache[col]) return glowCache[col];
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(.18, `rgba(${col},.75)`); g.addColorStop(.45, `rgba(${col},.18)`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return glowCache[col] = c;
}
const light = (x, col, px, py, r, a) => { if (a <= 0 || r <= 0) return; x.globalAlpha = clamp(a); x.drawImage(glow(col), px - r, py - r, r * 2, r * 2); x.globalAlpha = 1; };

/* ---------- the moving paint ---------- */
const VERT = `#version 300 es
in vec2 p; out vec2 s; void main(){ s=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const FRAG = `#version 300 es
precision highp float;
in vec2 s; out vec4 o;
uniform sampler2D A,B,F; uniform vec2 scale,centre,core; uniform float mixB,time,amount,spin,aspect,reveal,dim;
float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
vec2 turn(vec2 uv,float a){ vec2 d=(uv-core)*vec2(aspect,1.); float c=cos(a),k=sin(a); d=mat2(c,k,-k,c)*d; return core+d/vec2(aspect,1.); }
vec3 paint(vec2 uv){ vec3 a=texture(A,uv).rgb; return mixB>.001?mix(a,texture(B,uv).rgb,mixB):a; }
void main(){
  vec2 uv=centre+(vec2(s.x,1.-s.y)-.5)*scale; vec3 c;
  float t=time, p1=fract(t), p2=fract(t+.5), w=abs(p1-.5)*2.;            // two copies of the picture take turns, so the strokes drift without end
  if(spin>0.){ float r=length((uv-core)*vec2(aspect,1.)), a=spin/(.35+r*2.2); c=mix(paint(turn(uv,(p1-.5)*a)),paint(turn(uv,(p2-.5)*a)),w); }
  else { vec3 f=texture(F,uv).rgb; vec2 d=(f.rg-.5)*2.*f.b*amount/vec2(aspect,1.); c=amount>0.?mix(paint(uv-d*(p1-.5)),paint(uv-d*(p2-.5)),w):paint(uv); }
  c*=dim;
  float e=length((s-.5)*vec2(1.25,1.))*.62+n(s*vec2(26.,9.))*.26+n(s*vec2(90.,24.))*.12;                // the picture arrives in ragged strokes from the middle
  float a=reveal>=1.?1.:smoothstep(0.,.07,reveal*1.12-e);
  o=vec4(c*a,a);
}`;
let gl = null, U = null; const texOf = new Map();
function setup() {
  if (gl !== null) return gl;
  gl = $('#in-gl').getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }) || false; if (!gl) return gl;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('gallery: no moving paint', gl.getProgramInfoLog(prog)); return gl = false; }
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  U = {}; for (const u of ['A', 'B', 'F', 'scale', 'centre', 'core', 'mixB', 'time', 'amount', 'spin', 'aspect', 'reveal', 'dim']) U[u] = gl.getUniformLocation(prog, u);
  gl.uniform1i(U.A, 0); gl.uniform1i(U.B, 1); gl.uniform1i(U.F, 2);
  $('#in-gl').addEventListener('webglcontextlost', (e) => { e.preventDefault(); texOf.clear(); gl = null; close(true); });
  return gl;
}
function texture(img) {
  if (texOf.has(img)) return texOf.get(img);
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  texOf.set(img, t); return t;
}

/* ---------- what lives in each painting ----------
   focus: the point that stays in view on narrow screens. flow: how far strokes drift. speed: how quickly.
   draw(x, s): x is a 2D context; s.at(u,v) turns a point in the picture into a point on screen, s.k is screen pixels per picture width. */
function stars(count, spread) { return Array.from({ length: count }, () => ({ a: rand(0, TAU), r: Math.sqrt(Math.random()) * spread, z: Math.random(), s: rand(.5, 1.6), t: rand(0, TAU), c: Math.random() < .25 ? '255,214,150' : Math.random() < .3 ? '160,190,255' : '255,255,255' })); }
const flight = stars(520, 1), fixed = Array.from({ length: 90 }, () => ({ u: Math.random(), v: Math.random(), t: rand(0, TAU), s: rand(.6, 1.6) }));
let shooting = [], nextShot = 0, drops = null, motes = null, sparks = [], nextBurst = 0;

function shootingStars(x, s, every) {
  if (s.now > nextShot) { nextShot = s.now + rand(every * .5, every * 1.4); const a = rand(.32, .62), dir = Math.random() < .7 ? 1 : -1; shooting.push({ x: dir > 0 ? rand(-.05, .6) * s.w : rand(.4, 1.05) * s.w, y: rand(-.05, .4) * s.h, dx: Math.cos(a) * dir, dy: Math.sin(a), v: rand(.75, 1.25) * Math.max(s.w, s.h), L: rand(.16, .3) * Math.max(s.w, s.h), life: rand(.7, 1.15), t: 0 }); }
  shooting = shooting.filter((q) => (q.t += s.dt) < q.life);
  for (const q of shooting) {
    const p = q.t / q.life, hx = q.x + q.dx * q.v * q.t, hy = q.y + q.dy * q.v * q.t, L = q.L * Math.sin(Math.PI * clamp(p * 1.05)), a = Math.sin(Math.PI * p);
    const g = x.createLinearGradient(hx, hy, hx - q.dx * L, hy - q.dy * L); g.addColorStop(0, `rgba(255,252,235,${a})`); g.addColorStop(.25, `rgba(190,215,255,${a * .55})`); g.addColorStop(1, 'rgba(150,170,255,0)');
    x.strokeStyle = g; x.lineCap = 'round'; x.lineWidth = 3.2; x.beginPath(); x.moveTo(hx, hy); x.lineTo(hx - q.dx * L, hy - q.dy * L); x.stroke(); light(x, '255,250,230', hx, hy, 17, a);
  }
}
// Orion, as it stands in the sky: shoulders, belt, knees, head, and the bow arm
const ORION = [[.30, .22], [.70, .27], [.44, .52], [.50, .50], [.56, .48], [.34, .84], [.74, .80], [.49, .10]], JOIN = [[7, 0], [7, 1], [0, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6]];
function figureBox(s) { const wide = s.w > 760, H = wide ? s.h * .66 : s.h * .4; return { x: (wide ? s.w * .73 : s.w * .5) - H * .5, y: wide ? s.h * .16 : s.h * .09, k: H }; }

const WORLDS = {
  'your-sky': {
    a: 'sky', dim: (i) => .86 - .5 * ramp(i, 1.2, 1.9) * (1 - .45 * ramp(i, 3.1, 3.9)), spin: .62, speed: .035, core: [.487, .45], focus: [.487, .46], zoom: [1.02, 1.5],
    draw(x, s) {
      const [cx, cy] = s.at(...this.core), R = Math.hypot(s.w, s.h) * .62, go = s.now * .016 + s.p * 1.5;
      for (const q of flight) {                                         // stars that come past you, faster as you read on
        const z = 1 - ((q.z + go) % 1), d = q.r / (z * 1.6 + .12) * R * .55, px = cx + Math.cos(q.a + s.now * .006) * d, py = cy + Math.sin(q.a + s.now * .006) * d; if (px < -20 || py < -20 || px > s.w + 20 || py > s.h + 20) continue;
        const tw = .65 + .35 * Math.sin(s.now * 2.1 * q.s + q.t), fade = ramp(1 - z, 0, .25) * ramp(z, 0, .08); light(x, q.c, px, py, q.s * (1.8 + (1 - z) * 5.5), tw * fade);
      }
      shootingStars(x, s, 2.2);
      const lone = Math.max(0, 1 - Math.abs(s.sec - 2) * 1.7), fig = Math.max(0, 1 - Math.abs(s.sec - 3) * 1.7), b = figureBox(s);
      if (lone > 0) {                                                    // one star fades while nobody calls, then a light reaches it
        const t = (s.now % 9) / 9, px = b.x + b.k * .5, py = b.y + b.k * .46, sent = clamp((t - .62) / .12), str = t < .1 ? 1 : t < .62 ? lerp(1, .13, ramp(t, .1, .58)) : t < .74 ? .13 : lerp(.13, 1, ramp(t, .74, .84));
        light(x, '120,160,255', px, py, 130 * str + 20, .5 * str * lone); light(x, '255,236,190', px, py, 52 * str + 12, lone * (.25 + str)); light(x, '255,255,255', px, py, 20 * str + 6, lone * (.35 + str));
        if (sent > 0 && sent < 1) { const fx = lerp(px, s.w * .5, 1 - sent), fy = lerp(py, s.h * 1.02, (1 - sent) ** 1.4); light(x, '255,214,150', fx, fy, 22, lone); light(x, '255,255,255', fx, fy, 9, lone); }
        x.globalAlpha = lone * (.45 + .55 * str); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = "600 34px Caveat"; x.fillText('Meera', px, py + 86); x.font = "500 14px Geist,system-ui"; x.fillText(t < .1 || t >= .78 ? 'Spoke today' : t < .62 ? `Quiet for ${Math.max(1, Math.round(ramp(t, .1, .62) * 5))} month${Math.round(ramp(t, .1, .62) * 5) > 1 ? 's' : ''}` : 'You call', px, py + 110); x.globalAlpha = 1;
      }
      if (fig > 0) {
        const P = ORION.map(([u, v]) => [b.x + u * b.k, b.y + v * b.k]), draw = clamp(fig * 1.5) * JOIN.length; x.lineCap = 'round'; x.lineWidth = 2; x.strokeStyle = `rgba(214,228,255,${.8 * fig})`;
        JOIN.forEach(([i, j], k) => { const f = clamp(draw - k); if (!f) return; x.beginPath(); x.moveTo(...P[i]); x.lineTo(lerp(P[i][0], P[j][0], f), lerp(P[i][1], P[j][1], f)); x.stroke(); });
        P.forEach((q, i) => { const tw = .85 + .15 * Math.sin(s.now * 2 + i); light(x, i % 3 ? '170,200,255' : '255,214,150', ...q, 34 * tw, fig); light(x, '255,255,255', ...q, 11, fig); });
      }
    },
  },
  wonderla: {
    a: 'park', b: 'park-night', flow: .05, speed: .05, focus: [.52, .45], zoom: [1, 1.12], sprites: ['wheel', 'legs', 'cabin'], night: [1.6, 3.1],
    draw(x, s) {
      const [wheel, legs, cabin] = s.sprites; if (!wheel) return; const [cx, cy] = s.at(.53, .34), R = s.k * .172, N = 14, a0 = s.now * .1, nt = s.night;
      const lh = R * 1.95, lw = lh * legs.width / legs.height; x.filter = nt > .02 ? `brightness(${1 - nt * .42})` : 'none';
      x.drawImage(legs, cx - lw / 2, cy - R * .02, lw, lh); x.save(); x.translate(cx, cy); x.rotate(a0); x.drawImage(wheel, -R * 1.07, -R * 1.07, R * 2.14, R * 2.14); x.restore();
      const cw = R * .27, ch = cw * cabin.height / cabin.width;
      for (let i = 0; i < N; i++) { const a = a0 + i / N * TAU, px = cx + Math.cos(a) * R, py = cy + Math.sin(a) * R, sw = Math.sin(s.now * 1.3 + i) * .05; x.save(); x.translate(px, py); x.rotate(sw); x.drawImage(cabin, -cw / 2, -ch * .06, cw, ch); x.restore(); }
      x.filter = 'none';
      if (nt > .02) {
        x.globalCompositeOperation = 'lighter';
        for (let i = 0; i < N; i++) { const a = a0 + i / N * TAU; light(x, '255,190,90', cx + Math.cos(a) * R, cy + Math.sin(a) * R + ch * .5, cw * 1.1, .62 * nt); }
        for (let i = 0; i < 56; i++) { const a = a0 + i / 56 * TAU; light(x, i % 2 ? '255,214,150' : '200,190,255', cx + Math.cos(a) * R, cy + Math.sin(a) * R, R * .04, nt * (.55 + .45 * Math.sin(s.now * 4 - i * .7))); }
        if (s.now > nextBurst && nt > .6 && !s.still) { nextBurst = s.now + rand(.9, 2); const bx = rand(.08, .92) * s.w, by = rand(.08, .34) * s.h, c = ['255,190,90', '200,170,255', '255,140,150', '150,220,255'][Math.random() * 4 | 0]; for (let i = 0; i < 46; i++) { const a = i / 46 * TAU + rand(-.05, .05), v = rand(.55, 1) * s.h * .24; sparks.push({ x: bx, y: by, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, c }); } }
        x.globalCompositeOperation = 'source-over';
      }
      front(x, s, .43, .515);                                             // the tents stand in front of the wheel
      sparks = sparks.filter((q) => (q.t += s.dt) < 1.7); for (const q of sparks) { const e = 1 - Math.exp(-q.t * 2.6); light(x, q.c, q.x + q.vx * e * .55, q.y + q.vy * e * .55 + q.t * q.t * 26, 7, (1 - q.t / 1.7) * nt); }
    },
  },
  township: {
    a: 'town-sky', b: 'town-sky-night', flow: .09, speed: .035, focus: [.5, .5], zoom: [1, 1.1], sprites: ['island', 'island-night', 'balloon'], night: [2.1, 3.6],
    draw(x, s) {
      const [day, dark, bal] = s.sprites; if (!day) return; const wide = s.w > 760, W = wide ? Math.min(s.w * .54, s.h * .96) : s.w * 1.04, H = W * day.height / day.width, hero = 1 - ramp(s.sec, .2, 1), last = ramp(s.sec, s.last - .8, s.last - .1);
      const cx = wide ? lerp(s.w * .7, s.w * .5, Math.max(hero, last)) : s.w * .5, cy = (wide ? s.h * lerp(.52, .4, Math.max(hero, last)) : s.h * .3) + Math.sin(s.now * .7) * s.h * .012, nt = s.night;
      const fly = (u, v, k, sp) => { const y = (((v - s.now * sp) % 1.3) + 1.3) % 1.3 - .15, w = W * k; x.filter = nt > .02 ? `brightness(${1 - nt * .45})` : 'none'; x.drawImage(bal, u * s.w + Math.sin(s.now * .4 + v * 9) * 18, y * s.h, w, w * bal.height / bal.width); x.filter = 'none'; };
      if (nt > .02) for (const q of fixed) light(x, '255,255,240', q.u * s.w, q.v * s.h * .7, 5 * q.s, nt * (.5 + .4 * Math.sin(s.now * 1.7 * q.s + q.t)));
      fly(.08, .7, .1, .012); fly(.88, .3, .075, .009);
      x.save(); x.translate(cx, cy); x.rotate(Math.sin(s.now * .45) * .008); x.drawImage(day, -W / 2, -H / 2, W, H); if (nt > .01) { x.globalAlpha = nt; x.drawImage(dark, -W / 2, -H / 2, W, H); x.globalAlpha = 1; } x.restore();
      const pay = Math.max(0, 1 - Math.abs(s.sec - 2) * 1.5);                                            // coins for finished tasks
      if (pay > 0) for (let i = 0; i < 9; i++) { const t = ((s.now * .22 + i / 9) % 1), px = cx + Math.sin(i * 2.4) * W * .26, py = cy - H * .04 - t * H * .52, r = W * .02, sq = Math.abs(Math.cos(s.now * 2.4 + i)) * .85 + .15; x.globalAlpha = pay * Math.sin(Math.PI * t); x.fillStyle = '#b9771d'; x.beginPath(); x.ellipse(px + 1.5, py + 2, r * sq, r, 0, 0, TAU); x.fill(); x.fillStyle = '#f7c64a'; x.beginPath(); x.ellipse(px, py, r * sq, r, 0, 0, TAU); x.fill(); x.fillStyle = '#ffe9a6'; x.beginPath(); x.ellipse(px - r * .2 * sq, py - r * .25, r * .45 * sq, r * .4, 0, 0, TAU); x.fill(); }
      x.globalAlpha = 1;
    },
  },
  cinema: {
    a: 'cinema', flow: 0, speed: .05, focus: [.5, .42], zoom: [1, 1.08], aside: true, screen: [.341, .406, .292, .195],
    draw(x, s) { // an old countdown leader on the screen, and dust in the projector's beam
      const [u, v, w, h] = this.screen, [x0, y0] = s.at(u, v), [x1, y1] = s.at(u + w, v + h), W = x1 - x0, H = y1 - y0, cx = x0 + W / 2, cy = y0 + H / 2, f = .9 + .1 * Math.sin(s.now * 31) * Math.sin(s.now * 17), n = 8 - Math.floor(s.now % 7), a = (s.now % 1) * TAU;
      x.save(); x.beginPath(); x.rect(x0, y0, W, H); x.clip(); x.globalAlpha = .93; x.fillStyle = `rgb(${236 * f | 0},${220 * f | 0},${184 * f | 0})`; x.fillRect(x0, y0, W, H);
      x.fillStyle = 'rgba(70,56,44,.34)'; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, W, -Math.PI / 2, a - Math.PI / 2); x.closePath(); x.fill();
      x.strokeStyle = '#33291f'; x.lineWidth = Math.max(1, H * .012); for (const r of [.4, .34]) { x.beginPath(); x.arc(cx, cy, H * r, 0, TAU); x.stroke(); } x.beginPath(); x.moveTo(x0, cy); x.lineTo(x1, cy); x.moveTo(cx, y0); x.lineTo(cx, y1); x.stroke();
      x.fillStyle = '#2a211a'; x.font = `700 ${H * .5}px Geist,system-ui`; x.textAlign = 'center'; x.fillText(String(n), cx + Math.sin(s.now * 23) * .8, cy + H * .18);
      if (Math.random() < .3) { x.fillRect(x0 + Math.random() * W, y0, 1, H); } x.restore();
      x.globalCompositeOperation = 'lighter'; const g = x.createLinearGradient(0, y1, 0, -s.h * .1); g.addColorStop(0, `rgba(255,232,180,${.17 * f})`); g.addColorStop(1, 'rgba(255,232,180,.03)'); x.fillStyle = g; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y0); x.lineTo(s.w * .5 + 24, -s.h * .12); x.lineTo(s.w * .5 - 24, -s.h * .12); x.fill(); light(x, '255,226,160', cx, cy, W * 1.25, .3 * f);
      dust(x, s, '255,236,200', .6); x.globalCompositeOperation = 'source-over';
    },
  },
  money: {
    a: 'river', flow: .075, speed: .11, focus: [.55, .5], zoom: [1, 1.22], paths: [[[.12, -.02], [.17, .1], [.28, .19], [.42, .24], [.55, .27], [.645, .3], [.665, .38], [.6, .47], [.47, .5], [.3, .53], [.14, .59], [-.03, .67]], [[.12, -.02], [.17, .1], [.28, .19], [.42, .24], [.55, .27], [.645, .3], [.665, .38], [.6, .46], [.48, .52], [.58, .61], [.72, .7], [.86, .8], [1.03, .88]]],
    draw(x, s) { // coins carried down the river
      for (let i = 0; i < 22; i++) { const P = this.paths[i % 2], t = ((s.now * .02 + i / 22) % 1) * (P.length - 1), k = Math.floor(t), f = t - k, [u, v] = [lerp(P[k][0], P[k + 1][0], f), lerp(P[k][1], P[k + 1][1], f)], [px, py] = s.at(u + Math.sin(i * 7.3) * .012, v + Math.cos(i * 5.1) * .01), r = s.k * lerp(.004, .009, v), e = Math.sin(Math.PI * t / (P.length - 1)); x.globalAlpha = clamp(e * 3); x.fillStyle = 'rgba(40,60,70,.5)'; x.beginPath(); x.ellipse(px, py + r * .5, r * 1.1, r * .55, 0, 0, TAU); x.fill(); x.fillStyle = '#e9b23c'; x.beginPath(); x.ellipse(px, py, r, r * .62, 0, 0, TAU); x.fill(); x.fillStyle = '#ffe39a'; x.beginPath(); x.ellipse(px - r * .2, py - r * .15, r * .5, r * .26, 0, 0, TAU); x.fill(); x.globalAlpha = 1; light(x, '255,244,200', px - r * .3, py - r * .2, r * 2.2, clamp(e * 3) * Math.max(0, Math.sin(s.now * 2 + i * 1.7)) ** 6); }
    },
  },
  carbon: {
    a: 'rain', flow: .03, speed: .06, focus: [.42, .5], zoom: [1, 1.15],
    draw(x, s) {
      drops ??= Array.from({ length: 260 }, () => ({ u: Math.random(), v: Math.random(), z: rand(.4, 1) })); x.lineCap = 'round';
      for (const q of drops) { if (!s.still) { q.v += s.dt * (1.1 + q.z * 1.3); if (q.v > 1.05) { q.v = -.08; q.u = Math.random(); } } const L = 16 + q.z * 34, px = (q.u * 1.1 - .02) * s.w - q.v * 40, py = q.v * s.h; x.strokeStyle = `rgba(226,232,250,${.12 + q.z * .26})`; x.lineWidth = .8 + q.z; x.beginPath(); x.moveTo(px, py); x.lineTo(px - L * .1, py + L); x.stroke(); }
      for (let i = 0; i < 26; i++) { const t = (s.now * .9 + i * .37) % 1, c = Math.floor(s.now * .9 + i * .37), u = (Math.sin(i * 91.7 + c * 13.1) * .5 + .5), v = .74 + (Math.sin(i * 37.3 + c * 7.7) * .5 + .5) * .24; x.strokeStyle = `rgba(240,240,255,${(1 - t) * .5})`; x.lineWidth = 1.4; x.beginPath(); x.ellipse(u * s.w, v * s.h, t * 26, t * 8, 0, 0, TAU); x.stroke(); }
    },
  },
  blog: {
    a: 'desk-day', flow: 0, speed: .05, focus: [.36, .5], zoom: [1, 1.18], cup: [.19, .57],
    draw(x, s) { x.globalCompositeOperation = 'lighter'; dust(x, s, '255,226,170', .55); x.globalCompositeOperation = 'source-over'; steam(x, s, this.cup); },
  },
  me: {
    a: 'desk-night', flow: 0, speed: .05, focus: [.6, .5], zoom: [1, 1.18], window: [.675, .08, .2, .48],
    draw(x, s) {
      const [u, v, w, h] = this.window; x.globalCompositeOperation = 'lighter';
      for (const q of fixed.slice(0, 60)) light(x, '255,255,235', ...s.at(u + q.u * w, v + q.v * h), 6 * q.s, .35 + .55 * Math.sin(s.now * 1.6 * q.s + q.t)); dust(x, s, '255,206,140', .3); x.globalCompositeOperation = 'source-over';
    },
  },
};
const strip = document.createElement('canvas');
function front(x, s, v0, v1) { // draws the lower part of the painting again, over whatever stands behind it, with a soft upper edge
  const c = strip, y = c.getContext('2d'), k = .75; if (c.width !== Math.round(s.w * k) || c.height !== Math.round(s.h * k)) { c.width = Math.round(s.w * k); c.height = Math.round(s.h * k); }
  const [x0, y0] = s.at(0, 0), [x1, y1] = s.at(1, 1), ya = s.at(0, v0)[1], yb = s.at(0, v1)[1]; y.setTransform(k, 0, 0, k, 0, 0); y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, s.w, s.h);
  y.drawImage(s.a, x0, y0, x1 - x0, y1 - y0); if (s.b && s.night > .01) { y.globalAlpha = s.night; y.drawImage(s.b, x0, y0, x1 - x0, y1 - y0); y.globalAlpha = 1; }
  y.globalCompositeOperation = 'destination-in'; const g = y.createLinearGradient(0, ya, 0, yb); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); y.fillStyle = g; y.fillRect(0, 0, s.w, s.h); x.drawImage(c, 0, 0, s.w, s.h);
}
function dust(x, s, col, a) { motes ??= Array.from({ length: 90 }, () => ({ u: Math.random(), v: Math.random(), s: rand(1.4, 4), t: rand(0, TAU) })); for (const q of motes) light(x, col, ((q.u + s.now * .006 * q.s + Math.sin(s.now * .3 + q.t) * .01) % 1) * s.w, (((q.v - s.now * .008 * q.s) % 1) + 1) % 1 * s.h, q.s * 1.7, a * (.5 + .5 * Math.sin(s.now * .8 + q.t))); }
function steam(x, s, [u, v]) { for (let i = 0; i < 16; i++) { const t = (s.now * .16 + i / 16) % 1, [px, py] = s.at(u + Math.sin(t * 7 + i + s.now * .4) * .008 * (1 + t * 2), v - t * .2); light(x, '255,250,240', px, py, s.k * (.012 + t * .032), Math.sin(Math.PI * t) * .13); } }

/* ---------- running it ---------- */
let open = null, raf = 0, last = 0, clock = 0, pointer = [0, 0], ease = [0, 0], shown = 0, onClose = null, onBack = null;
const root = $('#inside'), scroller = $('#in-scroll'), glc = $('#in-gl'), over = $('#in-over'), ox = over.getContext('2d');
function size() {
  const d = Math.min(devicePixelRatio || 1, 1.6), w = innerWidth, h = innerHeight; if (over.dataset.s === `${w},${h},${d}`) return; over.dataset.s = `${w},${h},${d}`;
  over.width = w * d; over.height = h * d; const g = Math.min(1, 1500 / Math.max(w, h)); glc.width = w * g; glc.height = h * g; if (gl) gl.viewport(0, 0, glc.width, glc.height);
}
function frame(now) {
  if (!open) return; raf = requestAnimationFrame(frame); size();
  const dt = Math.min(.05, (now - last) / 1000 || 0), still = calm(); last = now; if (!still) clock += dt;
  const W = open.world, w = innerWidth, h = innerHeight, top = scroller.scrollTop, max = Math.max(1, scroller.scrollHeight - scroller.clientHeight), p = clamp(top / max);
  const mid = top + h / 2; let sec = 0; for (const [i, q] of open.mids.entries()) { const b = open.mids[i + 1]; if (b === undefined) { sec = i; break; } if (mid < b) { sec = i + clamp((mid - q) / (b - q)); break; } }
  open.p = open.p === undefined ? p : lerp(open.p, p, still ? 1 : .08); open.sec = open.sec === undefined ? sec : lerp(open.sec, sec, still ? 1 : .12); if (!still) for (const i of [0, 1]) ease[i] = lerp(ease[i], pointer[i], .04);
  shown = still ? 1 : Math.min(1, shown + dt / 1.5);
  const end = open.mids.length - 1, aside = W.aside && w > 760 ? ramp(open.sec, .1, .9) * (1 - ramp(open.sec, end - .9, end - .1)) : 0; // steps sideways while a card is up
  const img = open.a, ia = img.width / img.height, sa = w / h, zoom = lerp(lerp(W.zoom[0], W.zoom[1], open.p), 1.42, aside) * 1.03, scale = (sa > ia ? [1, ia / sa] : [sa / ia, 1]).map((v) => v / zoom);
  const centre = [0, 1].map((i) => clamp(W.focus[i] - (i ? 0 : aside * .16) + ease[i] * .012, scale[i] / 2, 1 - scale[i] / 2)), night = W.night ? ramp(open.sec, ...W.night) : 0;
  if (gl) {
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); [img, open.b || img, open.flow || img].forEach((i, k) => { gl.activeTexture(gl.TEXTURE0 + k); gl.bindTexture(gl.TEXTURE_2D, texture(i)); });
    gl.uniform2fv(U.scale, scale); gl.uniform2fv(U.centre, centre); gl.uniform2fv(U.core, W.core || [.5, .5]); gl.uniform1f(U.mixB, open.b ? night : 0); gl.uniform1f(U.time, still ? 0 : clock * W.speed); gl.uniform1f(U.amount, open.flow && !still ? W.flow : 0); gl.uniform1f(U.spin, still ? 0 : W.spin || 0); gl.uniform1f(U.aspect, ia); gl.uniform1f(U.reveal, shown); gl.uniform1f(U.dim, W.dim ? W.dim(open.sec) : 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  ox.setTransform(over.width / w, 0, 0, over.height / h, 0, 0); ox.clearRect(0, 0, w, h);
  if (!gl) { ox.globalAlpha = shown; ox.drawImage(img, (centre[0] - scale[0] / 2) * img.width, (centre[1] - scale[1] / 2) * img.height, scale[0] * img.width, scale[1] * img.height, 0, 0, w, h); ox.globalAlpha = 1; }
  const a = ramp(shown, .55, 1); over.style.opacity = a;
  if (a > 0) W.draw(ox, { w, h, p: open.p, sec: open.sec, last: end, now: still ? 3 : clock, dt: still ? 0 : dt, still, night, a: img, b: open.b, k: w / scale[0], sprites: open.sprites, at: (u, v) => [((u - centre[0]) / scale[0] + .5) * w, ((v - centre[1]) / scale[1] + .5) * h] });
  if (shown > .6) root.classList.add('ready');
}
function measure() { if (open) open.mids = [...open.article.children].map((s) => s.offsetTop + s.offsetHeight / 2); }

export function preload(id) { const W = WORLDS[id]; if (!W) return Promise.resolve([]); return Promise.all([picture(W.a), W.b ? picture(W.b) : null, W.flow ? picture(W.a + '-flow') : null, ...(W.sprites || []).map(picture)]); }
export async function openInside(id, done) {
  const W = WORLDS[id], article = root.querySelector(`[data-in="${id}"]`); if (!W || !article) return false;
  const [a, b, flow, ...sprites] = await preload(id); if (!a) return false;
  setup(); onClose = done; root.hidden = false; root.classList.remove('ready'); root.querySelectorAll('[data-in]').forEach((e) => { e.hidden = e !== article; });
  shown = 0; clock = 0; last = performance.now(); shooting = []; sparks = []; nextShot = 1.6; nextBurst = 0; pointer = [0, 0]; scroller.scrollTop = 0; root.setAttribute('aria-label', article.querySelector('h2').textContent);
  open = { id, world: W, article, a, b, flow, sprites, mids: [] }; measure(); document.body.classList.add('in-painting'); cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  if (location.hash !== '#' + id) history.pushState({ inside: id }, '', '#' + id); (article.querySelector('.in-enter') || $('#in-back')).focus({ preventScroll: true }); return true;
}
function close(silent) { if (!open) return; open = null; cancelAnimationFrame(raf); root.hidden = true; document.body.classList.remove('in-painting'); if (!silent && location.hash) history.replaceState(null, '', location.pathname + location.search); const f = onClose; onClose = null; f && f(); }
export const closeInside = () => close();

root.addEventListener('click', (e) => {
  if (e.target.closest('#in-back,[data-in-back]')) { close(); return; }
  const n = e.target.closest('.in-next'); if (n) n.closest('section').nextElementSibling?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth', block: innerWidth > 760 ? 'center' : 'end' });
});
root.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { e.stopPropagation(); close(); }
  if (e.key !== 'Tab') return; const f = [...root.querySelectorAll('a,button')].filter((q) => q.offsetParent), i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
});
addEventListener('pointermove', (e) => { if (open && e.pointerType === 'mouse') pointer = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; });
addEventListener('resize', measure);
addEventListener('popstate', () => { if (open && location.hash !== '#' + open.id) close(true); });

import { paintName } from './intro.js';
window.GalleryParts = { openInside, closeInside, preload, paintName, has: (id) => id in WORLDS };
dispatchEvent(new Event('gallery-parts'));
