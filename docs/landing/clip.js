// NoonFrame · pagina d'ingresso: dal video lungo alle clip. Un podcast nostro, tre momenti buoni e le tre clip che ne escono davvero. Titoli e sottotitoli
// sono quelli dei template veri, disegnati dallo stesso codice di Studio (docs/studio/js/cliplook.js), gemello del motore che fa il video.
import { t, $, $$, on } from '../studio/js/core.js';
import { lookOf, view } from '../studio/js/cliplook.js';
import { dpr, lim } from './base.js';

// i momenti: da a a b nel video che si vede, le sue barre nella linea del tempo, quando comincia nel video intero, la clip
export const CUT = [
  { a: 0, b: 2.95, from: 9, to: 16, at: '15:32', id: 'h1' },
  { a: 2.95, b: 5.8, from: 28, to: 35, at: '46:18', id: 'h2' },
  { a: 5.8, b: 9.62, from: 47, to: 56, at: '1:19:05', id: 'h3' },
];
const BARS = 64;
export const cutAt = (s) => { const i = CUT.findIndex((c) => s < c.b); return i < 0 ? CUT.length - 1 : i; };
const barAt = (s) => { const c = CUT[cutAt(s)]; return (c.from + (c.to - c.from) * lim((s - c.a) / (c.b - c.a))) / BARS; };

// ------------------------------------------------------------ le scritte di ogni clip: uno stile sopra una delle nostre, con le frasi di quella clip
const LOOK = { h1: 'impatto', h2: 'bolla', h3: 'riquadro', g1: 'gaming', p3: 'neon', g4: 'verde', p5: 'titolo', g2: 'karaoke', p7: 'morbido', p6: 'riquadro', g3: 'impatto' };
const long = (s) => s.split(/\s+/).filter((w) => w.length > 4).sort((a, b) => b.length - a.length).slice(0, 2);
export function sceneOf(id) {
  const game = id[0] === 'g', hook = t(`cl2.x.${id}.h`), title = game ? t(`cl2.x.${id}.t`) : '';
  return { look: lookOf(LOOK[id]), kind: game ? 'gaming' : 'podcast', hook, title: title.replace(/\*/g, '') || hook,
    kw: title ? [...title.matchAll(/\*([^*]+)\*/g)].map((m) => m[1]) : long(hook), words: t(`cl2.x.${id}.w`).split(' '), spot: id === 'h3' ? .5 : undefined };
}
// le clip di una scena. Finché la scena è coperta le scritte stanno ferme: l'animazione costa solo quando si vede. Piccole, titolo e parlato stanno
// insieme (both), come nei riquadri di Studio; grandi, prima il titolo e poi il parlato, come nel video vero, e due vicine non fanno mai lo stesso
const V = new Map();      // riquadro .clp → la sua anteprima viva
export function mount(root, both) {
  const sc = root.closest('.sc'), l = $$('.clp', root).map((f) => { const v = view($('canvas', f), () => sceneOf(f.dataset.id), { both }); v.hold(true); V.set(f, v); return v; });
  let first = !both;
  on('scena', (e) => {
    if (e.s !== sc) return;
    for (const v of l) v.hold(!e.on);
    if (e.on && first) { first = false; l.forEach((v, i) => setTimeout(() => v.restart(), i % 3 * 1900)); }
  });
}
export const restart = (f) => { const v = V.get(f); if (v) v.restart(); };
export const redraw = () => { for (const v of V.values()) v.redraw(); };

// ------------------------------------------------------------ la linea del tempo del video lungo: i tre momenti accesi e il cursore che ci passa sopra
const wild = (n) => Math.abs(Math.sin(n) * 43758.5453) % 1;
export class Wave {
  constructor(box) { this.box = box; this.c = $('canvas', box); this.g = this.c.getContext('2d'); this.p = 0; this.W = 0; this.was = ''; }
  size() {
    const k = dpr(), b = this.box, W = b.clientWidth, H = b.clientHeight;
    if (W === this.W && H === this.H && k === this.k) return;
    this.W = W; this.H = H; this.k = k; this.was = '';
    this.c.width = Math.round(W * k); this.c.height = Math.round(H * k);
  }
  // s: a che punto è il video, dt: secondi dall'ultima volta. Il cursore scivola da un momento all'altro
  draw(s, dt) {
    const { g, W, H, k } = this;
    if (!W) return;
    const q = cutAt(s), to = barAt(s), d = to - this.p;
    this.p = Math.abs(d) > .004 ? this.p + d * Math.min(1, dt * 7) : to;
    const key = `${q}|${Math.round(this.p * W * 2)}`;
    if (key === this.was) return;
    this.was = key;
    const small = W < 500, hop = small ? 5 : 7, wide = small ? 2 : 2.5, n = Math.floor(W / hop), hours = H > 44, h = hours ? H - 24 : H;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, W, H);
    for (let i = 0; i < n; i++) {
      const u = (i + .5) / n * BARS, c = CUT.findIndex((x) => u >= x.from && u < x.to), r = wild(i * 12.9898), a = h * (c >= 0 ? .58 + .42 * r : .14 + .4 * r * (.55 + .45 * Math.sin(u / 3.1)));
      g.fillStyle = c === q ? '#4A8BFF' : c >= 0 ? 'rgba(243,246,251,.82)' : 'rgba(243,246,251,.3)';
      g.fillRect(i * hop + (hop - wide) / 2, (h - a) / 2, wide, a);
    }
    if (hours) {
      g.font = `500 ${small ? 12 : 13.5}px Geist, sans-serif`;
      g.textBaseline = 'alphabetic';
      CUT.forEach((c, i) => { g.fillStyle = i === q ? '#fff' : 'rgba(205,214,228,.72)'; g.fillText(c.at, c.from / BARS * W + 2, H - 4); });
    }
    g.fillStyle = '#fff';
    g.fillRect(this.p * W - 1, 0, 2, h);
  }
}
