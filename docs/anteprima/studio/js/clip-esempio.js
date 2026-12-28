// NoonFrame Studio · Clipping, l'apertura della pagina per chi comincia: un video lungo, la sua linea del tempo e le clip che ne escono. Le clip sono
// pezzi veri di quel video, coi template veri: la cornice segue chi parla, il cursore va da un momento buono all'altro e la clip di quel momento si accende.
// Comanda il tempo del video: con «meno movimento» o «risparmio dati» sta fermo lui e resta fermo tutto, sul primo momento.
import { $ } from './core.js';
import * as K from './clip-core.js';
import * as W from './clip-parete.js';

const LONG = '1:42:08', BARS = 64, HOP = 0.42;      // HOP: i secondi che il cursore ci mette per passare al momento dopo
// i momenti: da a a b nel video che si vede, le sue barre nella linea del tempo, quando comincia nel video intero, la clip e il suo template
const CUT = [
  { a: 0, b: 2.95, from: 9, to: 16, at: '15:32', clip: 'h1', tpl: 'impatto' },
  { a: 2.95, b: 5.8, from: 28, to: 35, at: '46:18', clip: 'h2', tpl: 'bolla' },
  { a: 5.8, b: 9.62, from: 47, to: 56, at: '1:19:05', clip: 'h3', tpl: 'riquadro' },
];
const scene = (i) => W.ourScene(K.lookToSend(CUT[i].tpl), CUT[i].clip);
W.source('x', (i) => scene(Number(i)));

// la voce di un'ora e quaranta in 64 barre: alte dove succede qualcosa
const tall = (i) => {
  const c = CUT.find((x) => i >= x.from && i < x.to), n = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
  return Math.round(c ? 62 + 38 * n : 16 + 40 * n * (0.55 + 0.45 * Math.sin(i / 3.1)));
};
function bars() {
  let h = '';
  for (let i = 0; i < BARS; i++) {
    const a = CUT.findIndex((x) => x.from === i), z = CUT.some((x) => x.to === i + 1);
    h += `${a >= 0 ? `<span data-n="${a}">` : ''}<i style="--h:${tall(i)}%"></i>${z ? '</span>' : ''}`;
  }
  return h;
}
export const html = (title, steps) => `<div class="cp-xl"><h2 class="d" id="cpxt">${title}</h2>
    <div class="cp-xv" aria-hidden="true"><div class="cp-xw">${W.film('h')}<i class="cp-xf"></i><i class="cp-xf b"></i></div></div>
    <div class="cp-xt" aria-hidden="true"><span class="cp-xb">${bars()}</span><i class="cp-xp"></i><span class="cp-xn num"><span>${CUT[0].at}</span><span>${LONG}</span></span></div></div>
  <div class="cp-xc" aria-hidden="true"><div>${CUT.map((c, i) => `<span class="cp-sh" data-n="${i}">${W.frame('x:' + i, scene(i))}</span>`).join('')}</div></div>${steps}`;

// ------------------------------------------------------------ in moto finché il video gira (parte e si ferma da solo, kit.js)
let box = null, v = null, raf = 0, on = -1;
const ease = (x) => x * x * (3 - 2 * x);
function show(i, bar) {
  if (on !== i) { on = i; box.dataset.s = i; $('.cp-xn > span', box).textContent = CUT[i].at; }
  $('.cp-xp', box).style.transform = `translateX(${(bar / BARS * 100).toFixed(2)}%)`;
}
function step() {
  raf = 0;
  if (!box || !box.isConnected) return;
  const x = v.currentTime, i = Math.max(0, CUT.findIndex((c) => x < c.b)), c = CUT[i], n = (i + 1) % CUT.length, hop = c.b - HOP;
  if (x < hop) show(i, c.from + (c.to - c.from) * Math.max(0, x - c.a) / (hop - c.a));
  else show(n, c.to + (CUT[n].from - c.to) * ease(Math.min(1, (x - hop) / HOP)));
  run();
}
function run() { if (!raf && v && !v.paused) raf = requestAnimationFrame(step); }
export function mount(root) {
  stop();
  box = root;
  v = box && $('.cp-xw video', box);
  if (!v) { box = null; return; }
  show(0, CUT[0].from + 2);
  v.addEventListener('playing', run);
  run();
}
export function stop() { cancelAnimationFrame(raf); raf = 0; box = v = null; on = -1; }
