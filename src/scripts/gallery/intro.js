// The opening: a flat colour comes up on the bare wall, then the name, then two hands carry the whole
// frame in and set it down over them. The gallery's camera then steps back to the wall.

const SKIN = '#c58a5f', SKIN_DARK = '#9c6440', SKIN_LIGHT = '#dea47a', NAIL = '#efc3a2', SLEEVE = '#2c3458', CUFF = '#3d4775';

// A right hand gripping the right edge of a frame, seen from the front: the thumb lies on the rail,
// the fingers are hidden behind it, and the arm runs off down and to the right.
// The frame's outer edge is x = 0, the grip is at y = 0; the rail lies at x < 0.
function handSvg() {
  return `<svg viewBox="-90 -150 900 1100" width="900" height="1100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs><linearGradient id="skin" x1="0" x2="1" y1="0" y2=".3"><stop offset="0" stop-color="${SKIN_LIGHT}"/><stop offset=".55" stop-color="${SKIN}"/><stop offset="1" stop-color="${SKIN_DARK}"/></linearGradient></defs>
    <path d="M44 96 L330 700" stroke="${SKIN}" stroke-width="74" stroke-linecap="round"/>
    <path d="M150 300 L560 1160" stroke="${SLEEVE}" stroke-width="100" stroke-linecap="round"/>
    <path d="M118 262 L150 330" stroke="${CUFF}" stroke-width="104" stroke-linecap="round" opacity=".9"/>
    <path fill="url(#skin)" d="M-2 -84 C20 -98 54 -92 64 -62 C74 -30 76 22 74 62 C76 84 84 100 86 116 L30 132 C18 112 10 92 6 72
      C-14 54 -38 28 -56 4 C-66 -8 -62 -26 -48 -28 C-34 -22 -16 -4 -2 10 Z"/>
    <path d="M-48 -28 C-34 -22 -16 -4 -2 10" stroke="${SKIN_DARK}" stroke-width="3" fill="none" opacity=".35"/>
    <path d="M6 72 C-2 62 -8 56 -14 50" stroke="${SKIN_DARK}" stroke-width="4" fill="none" opacity=".45" stroke-linecap="round"/>
    <path d="M10 -82 C26 -84 40 -74 44 -60 M4 -40 C20 -42 34 -34 40 -22" stroke="${SKIN_DARK}" stroke-width="3.5" fill="none" opacity=".35" stroke-linecap="round"/>
    <ellipse cx="-49" cy="-16" rx="9" ry="7" transform="rotate(-48 -49 -16)" fill="${NAIL}"/>
  </svg>`;
}

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

// piece: the element on the wall. box: where the picture sits in it. frame: the finished frame canvas.
// draw(ctx, w, h, part) paints the picture: part 'ground' is the colour, 'text' the name.
// size: the frame's outer width and height.
export async function frameName({ piece, box, frame, draw, size }) {
  await document.fonts.load(`600 ${Math.round(box.h * .5)}px Caveat`).catch(() => {});
  let skip = false; const hurry = () => { skip = true; };
  const ev = ['pointerdown', 'keydown', 'wheel']; for (const e of ev) addEventListener(e, hurry, { once: true, passive: true });
  const art = piece.querySelector('.art'), made = [];
  const add = (el, css) => { Object.assign(el.style, { position: 'absolute', pointerEvents: 'none' }, css); piece.appendChild(el); made.push(el); return el; };
  const d = Math.min(2, devicePixelRatio || 1) * 1.2;
  const layer = (part, z) => {
    const c = document.createElement('canvas'); c.width = Math.ceil(box.w * d); c.height = Math.ceil(box.h * d);
    const x = c.getContext('2d'); x.scale(d, d); draw(x, box.w, box.h, part);
    return add(c, { left: box.x + 'px', top: box.y + 'px', width: box.w + 'px', height: box.h + 'px', clipPath: art ? art.style.clipPath : '', zIndex: z, opacity: 0 });
  };
  const play = (el, frames, o) => el.animate(frames, { fill: 'both', easing: 'cubic-bezier(.25,.8,.3,1)', ...o, duration: skip ? 1 : o.duration, delay: skip ? 0 : o.delay || 0 }).finished;

  // 1. the colour, then the name
  const ground = layer('ground', 1), text = layer('text', 1);
  await play(ground, [{ opacity: 0 }, { opacity: 1 }], { duration: 700 });
  await play(text, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 750, delay: 150 });
  if (!skip) await wait(350);

  // 2. the whole frame, carried in by two hands and set down
  const fw = frame.offsetWidth, fh = frame.offsetHeight;
  const rig = add(document.createElement('div'), { left: '0px', top: '0px', width: '0px', height: '0px', zIndex: 2 });
  const lift = document.createElement('div'); // the frame's shadow while it is still off the wall
  Object.assign(lift.style, { position: 'absolute', left: -size.W / 2 + 'px', top: -size.H / 2 + 'px', width: size.W + 'px', height: size.H + 'px', boxShadow: '40px 80px 90px rgba(30,30,50,.38)', borderRadius: '4px' });
  rig.appendChild(lift);
  const copy = document.createElement('canvas'); copy.width = frame.width; copy.height = frame.height; copy.getContext('2d').drawImage(frame, 0, 0);
  Object.assign(copy.style, { position: 'absolute', left: frame.style.left, top: frame.style.top, width: fw + 'px', height: fh + 'px' });
  rig.appendChild(copy);
  const k = size.H / 560, hands = [1, -1].map((side) => {
    const h = document.createElement('div'); h.innerHTML = handSvg();
    Object.assign(h.style, { position: 'absolute', left: side * size.W / 2 - 90 + 'px', top: '-150px', width: '900px', height: '1100px', transformOrigin: '90px 150px', transform: `scale(${side * k},${k})`, filter: 'drop-shadow(8px 14px 10px rgba(30,20,20,.3))' });
    rig.appendChild(h); return { h, side };
  });
  await play(rig, [
    { opacity: 0, transform: 'translate(-40px,-170px) scale(1.2) rotate(-2.5deg)' },
    { opacity: 1, offset: .22 },
    { opacity: 1, transform: 'translate(0,-10px) scale(1.012) rotate(.3deg)', offset: .8 },
    { opacity: 1, transform: 'none' },
  ], { duration: 1700, easing: 'cubic-bezier(.3,.6,.35,1)' });
  play(lift, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 });
  if (!skip) await wait(250);

  // 3. the hands let go and move away
  await Promise.all(hands.map(({ h, side }) => play(h, [
    { transform: `scale(${side * k},${k})`, opacity: 1 },
    { transform: `translate(${side * 90}px,30px) scale(${side * k},${k})`, opacity: 1, offset: .45 },
    { transform: `translate(${side * 420}px,260px) scale(${side * k},${k})`, opacity: 0 },
  ], { duration: 900, easing: 'cubic-bezier(.5,0,.6,1)' })));
  for (const e of ev) removeEventListener(e, hurry);
  return () => made.forEach((el) => el.remove());
}
