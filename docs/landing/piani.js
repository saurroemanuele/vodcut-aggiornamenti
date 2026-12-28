// NoonFrame · pagina d'ingresso: i piani misurati in pellicola. Ogni strisciolina è un video e la striscia è lunga quanti se ne fanno in un mese con quel
// modello: cambiando modello si rifanno i conti. Una alla volta le strisce si aprono e si vede il fotogramma, da sole o dove passa il puntatore.
import { $, $$, on, reducedMotion } from '../studio/js/core.js';
import { M, fmt } from '../studio/js/ui.js';
import { openMenu } from './menu.js';
import { groupsOf, face } from './barra.js';
import { many, sized, nVideo, first } from './pezzi.js';
import { dpr, lim, beat, wake } from './base.js';
import { seen } from './scene.js';

const SC = $('#piani'), LIST = $('.pia-l', SC), PICK = $('#pia-mod');
// le copertine delle strisce, tutte di video nostri, e il punto di ognuna che resta in una fessura stretta (in parti della larghezza)
const FR = [['vetrina/54de4333', .52], ['hw-ronin', .5], ['vetrina/bc85a1db', .5], ['hw-auto', .42], ['ex-lama', .72], ['vetrina/d4a485ee', .5], ['ex-volo', .5], ['vetrina/2c641d5b', .54], ['ex-aura', .62], ['ex-mente', .7], ['mu-musica', .62], ['hw-drago', .5], ['ex-fulmine', .66], ['ex-drago', .55]];
let X = {}, id = '', from = -1, shots = null, pics = null, F = [];
const model = () => (X.modelli || []).find((m) => m.id === id && m.u) || first(X);
const wild = (i) => Math.abs(Math.sin((i + 1) * 78.233) * 43758.5453) % 1;

class Film {
  constructor(r, i) {
    this.r = r; this.i = i; this.c = $('canvas', r); this.g = this.c.getContext('2d'); this.cr = Number(r.dataset.cr); this.n = 1; this.u = .3; this.m = null;
    const f = $('.pia-f', r);
    f.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') this.m = lim((e.clientX - f.getBoundingClientRect().left) / this.W); });
    f.addEventListener('pointerleave', () => { this.m = null; });
  }
  size() { const k = dpr(); this.W = this.c.clientWidth; this.H = this.c.clientHeight; this.k = k; this.c.width = Math.round(this.W * k); this.c.height = Math.round(this.H * k); }
  // s: secondi, dt: secondi dall'ultima volta, part: quanto della striscia si vede già (0–1)
  draw(s, dt, part) {
    const { g, W, H, n, k } = this, still = reducedMotion();
    if (!W || !n) return;
    const L = W * k, A = H * k, to = this.m ?? (still ? .38 : .5 - .5 * Math.cos(s / (n < 30 ? 3.4 : 5.6) + this.i * 1.9)), stop = L * part;
    this.u += (to - this.u) * (still ? 1 : 1 - Math.exp(-dt * (this.m === null ? 2.2 : 9)));
    // quella aperta è larga come il fotogramma, le vicine meno: la larghezza in più la danno tutte le altre
    const c = this.u * (n - 1), full = Math.min(H * 1.5, W * .4), open = (j) => { const q = Math.abs(j - c) / 2; return q < 1 ? Math.cos(q * Math.PI / 2) ** 2 : 0; };
    let sum = 0, x = 0;
    for (let j = Math.max(0, Math.ceil(c - 2)); j <= Math.min(n - 1, Math.floor(c + 2)); j++) sum += open(j);
    const amp = n < 3 ? 0 : Math.max(0, (full * n - W) / Math.max(1, W - full * sum)), one = L / (n + amp * sum);
    g.clearRect(0, 0, L, A);
    for (let j = 0; j < n && x < stop; j++) {
      const w = one * (1 + amp * open(j)), [im, at] = pics[(j * 5 + this.i * 4 + Math.floor(j / pics.length) * 3) % pics.length], gap = w > 9 * k ? 2 * k : w > 3.4 * k ? k * .8 : 0;
      const ww = Math.min(w - gap, stop - x), sw = Math.min(im.width, ww * im.height / A), wide = lim((w / k - 14) / 60), mid = im.width * (at + (wild(j) - .5) * .62 * (1 - wide));
      if (ww > .2) g.drawImage(im, lim(mid - sw / 2, 0, im.width - sw), 0, sw, im.height, x, 0, ww, A);
      x += w;
    }
  }
}

// i numeri e le misure, col modello scelto
export function count() {
  const m = model();
  if (!m) return;
  $('.pia-s', SC).textContent = sized(m);
  face(PICK, m);
  for (const p of F) {
    p.n = many(m, p.cr);
    $('.pia-n b', p.r).textContent = fmt(p.n);
    $('.pia-n span', p.r).textContent = nVideo(p.n);
    p.size();
  }
  if (!shots) return;
  // copie già alte quanto la striscia: nitide, e il disegno costa meno
  const A = Math.max(1, ...F.map((p) => p.c.height));
  pics = shots.map(([im, at]) => {
    const c = document.createElement('canvas'), w = im.naturalWidth || 1, h = im.naturalHeight || 1;
    c.height = A;
    c.width = Math.max(1, Math.round(A * w / h));
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, 0, 0, c.width, c.height);
    return [c, at];
  });
  wake();
}
function build() { F = $$('.pia-r', LIST).map((r, i) => new Film(r, i)); count(); }

export function init(d) {
  X = d;
  build();
  LIST.addEventListener('pezzo', build);
  PICK.addEventListener('click', () => openMenu(PICK, { title: PICK.getAttribute('aria-label').split(':')[0], wide: true, cur: (model() || {}).id, groups: groupsOf('crea', (m) => m.u), pick: (v) => { id = v; from = -1; count(); } }));
  // le copertine si prendono solo quando la sezione è vicina
  new IntersectionObserver((es, o) => {
    if (!es.some((e) => e.isIntersecting)) return;
    o.disconnect();
    Promise.all(FR.map(([n, at]) => new Promise((ok) => { const im = new Image(); im.onload = () => ok([im, at]); im.onerror = () => ok(null); im.src = `${M}${n}.jpg`; }))).then((l) => { shots = l.filter(Boolean); if (shots.length) count(); else shots = null; });
  }, { rootMargin: '30% 0px' }).observe(LIST);
  on('scena', (e) => { if (e.s === SC) wake(); });
  beat((s, dt) => {
    if (!seen(SC) || !pics) return false;
    if (from < 0) from = s;
    const u = lim((s - from) / 1.3), part = reducedMotion() ? 1 : 1 - (1 - u) ** 3;
    for (const p of F) p.draw(s, dt, part);
    return !reducedMotion();
  });
}
export const update = (d) => { X = d; count(); };
