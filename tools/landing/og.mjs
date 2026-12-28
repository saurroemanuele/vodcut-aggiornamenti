// NoonFrame · le immagini della pagina d'ingresso per i social (docs/landing/og-<lingua>.jpg, 1200 x 630): un fotogramma nostro col titolo della prima scena.
// Si rifanno a mano, solo se cambia il titolo o il fotogramma. Servono Chrome e playwright-core (non sta nel repo: si passa la cartella dove c'è).
//   node tools/landing/og.mjs --pw C:/percorso/node_modules --foto fotogramma.png [--po "50% 30%"] [--zoom 1.4] [--out cartella] [--solo it,en]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), DOCS = path.join(HERE, '..', '..', 'docs'), LANGS = ['it', 'en', 'fr', 'de', 'pt', 'es'];
const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf('--' + k); return i < 0 ? d : a[i + 1]; };
const { chromium } = createRequire(path.join(opt('pw', HERE), 'x.js'))('playwright-core');
const out = opt('out', path.join(DOCS, 'landing')), solo = opt('solo', LANGS.join()).split(',');

const T = {};
for (const r of fs.readFileSync(path.join(HERE, 'testi.txt'), 'utf8').split(/\r?\n/)) {
  const m = r.match(/^!?([\w.]+)\s*=\s*(.*)$/);
  if (m) T[m[1]] = m[2].split('|||').map((s) => s.trim());
}
const say = (k, l) => T[k][LANGS.indexOf(l)];
const b64 = (f) => fs.readFileSync(f).toString('base64'), type = (f) => ({ png: 'png', jpg: 'jpeg', webp: 'webp' })[path.extname(f).slice(1)];
const foto = opt('foto'), page = (l) => `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: H; src: url(data:font/woff2;base64,${b64(path.join(DOCS, 'studio/fonts/host-grotesk.woff2'))}); font-weight: 300 800; }
* { box-sizing: border-box; margin: 0; }
body { width: 1200px; height: 630px; overflow: hidden; position: relative; background: #07090E; color: #F3F6FB; font-family: H; }
img.f { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: ${opt('po', '50% 30%')}; transform-origin: ${opt('po', '50% 30%')}; transform: scale(${opt('zoom', 1)}); }
i { position: absolute; inset: 0; background: linear-gradient(to top, #07090E 0, rgba(7, 9, 14, .86) 16%, rgba(7, 9, 14, .5) 38%, rgba(7, 9, 14, .1) 66%, rgba(7, 9, 14, .28)); }
.n { position: absolute; left: 56px; top: 44px; display: flex; align-items: center; gap: 16px; font: 700 40px/1 H; letter-spacing: -.03em; }
.n img { width: 50px; height: 50px; }
h1 { position: absolute; left: 54px; bottom: 50px; font: 700 ${l === 'de' || l === 'fr' ? 102 : 116}px/.97 H; letter-spacing: -.05em; }
h1 b { display: block; color: #4A8BFF; font-weight: 700; }
</style><img class="f" src="data:image/${type(foto)};base64,${b64(foto)}"><i></i>
<div class="n"><img src="data:image/png;base64,${b64(path.join(DOCS, 'logo.png'))}">NoonFrame</div><h1>${say('lp.t.crea', l)}<b>${say('lp.t.o.crea', l)}</b></h1>`;

const b = await chromium.launch({ channel: 'chrome', args: ['--mute-audio'] });
try {
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  for (const l of solo) {
    await p.setContent(page(l));
    await p.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
    const f = path.join(out, `og-${l}.jpg`);
    await p.screenshot({ path: f, type: 'jpeg', quality: 86 });
    console.log(f, Math.round(fs.statSync(f).size / 1024) + ' KB');
  }
} finally { await b.close(); }
