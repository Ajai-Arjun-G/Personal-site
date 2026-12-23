// node tools/gallery/sketch.cjs OUT_DIR   writes the flat drawings that oil.py paints over
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const out = process.argv[2], TWO = ['wonderla-back', 'wonderla-front', 'wheel', 'cabin', 'canopy', 'train', 'cloud', 'township-back', 'island', 'island-front', 'car-red', 'car-green', 'puff', 'balloon', 'islet'];
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', (e) => { throw e; });
  const font = fs.readFileSync(path.join(__dirname, '../../public/fonts/caveat-600.woff2')).toString('base64');
  await p.setContent(`<style>@font-face{font-family:Caveat;font-weight:600;src:url(data:font/woff2;base64,${font})}</style><p style="font:600 20px Caveat">Ajai</p>`);
  await p.evaluate(() => document.fonts.load('600 20px Caveat')); await p.addScriptTag({ path: path.join(__dirname, 'sketch.js') });
  fs.mkdirSync(out, { recursive: true });
  for (const n of await p.evaluate(() => window.sketches)) for (const m of TWO.includes(n) ? ['day', 'night'] : ['day']) fs.writeFileSync(path.join(out, m === 'night' ? `${n}-night.png` : `${n}.png`), Buffer.from(await p.evaluate(([a, c]) => window.sketch(a, c), [n, m]), 'base64'));
  await b.close();
})();
