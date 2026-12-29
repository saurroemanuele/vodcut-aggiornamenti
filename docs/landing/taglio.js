// NoonFrame · pagina d'ingresso: il taglio. Il video lungo a tutto schermo e l'inquadratura verticale che segue chi parla. Sul computer si sposta
// l'inquadratura e tutto il resto si spegne; sul telefono l'inquadratura è lo schermo, ed è il film largo che gli scorre dietro.
// Tutto quello che sta sopra il video è un disegno solo: il velo col buco, le cornici e le scritte, con lo stesso codice delle clip vere.
import { t, $, on, reducedMotion } from '../studio/js/core.js';
import { lookOf, hookStyle, hookContent, drawText, drawSubs, chunks, font, fontOk } from '../studio/js/cliplook.js';
import { dpr, lim, beat, wake } from './base.js';
import { seen } from './scene.js';
import { CUT, Wave, cutAt } from './clip.js';

const SC = $('#clipping'), BOX = $('.sc-in', SC), TIT = $('.tg-t', SC), V = $('.tg-f video', SC), C = $('.tg-b', SC), G = C.getContext('2d'), wave = new Wave($('.ond-tg', SC)), MAP = $('.tg-m i', SC);
const W0 = 960, H0 = 540;             // il video, nelle sue misure
// l'inquadratura di ogni momento, in quelle misure: [x, y, largo, alto]; cx: chi parla, al centro sul telefono. Il terzo ha due persone, una per volta
const Q = [{ a: [670, 68, 171, 304], cx: 787 }, { a: [106, 68, 171, 304], cx: 187 }, { a: [70, 104, 232, 206], b: [670, 88, 232, 206], cx: 187, cx2: 787 }];
const LOOK = lookOf('intervista'), STYLE = hookStyle(LOOK.hook), SUBS = { ...LOOK.subs, sizeV: .052 };
const EDGE = 24;                       // quanto resta fra l'inquadratura e il bordo dello schermo
const PART = 5 / 9;                    // nel terzo, a che punto comincia a parlare la seconda persona

let Z = {}, a = null, b = null, pan = null, was = '', TXT = null, heads = [];
// le parole di ogni momento, a gruppi come nel video. La terza frase è un botta e risposta: la seconda voce comincia dal primo «no»
function texts() {
  const say = (id) => t(`cl2.x.${id}.w`).split(' '), cut = (w) => { const i = w.findIndex((x, n) => n && /^(no|non|nein|não)$/i.test(x)); return i > 0 ? [w.slice(0, i), w.slice(i)] : [w.slice(0, Math.ceil(w.length / 2)), w.slice(Math.ceil(w.length / 2))]; };
  const g = (w) => ({ n: w.length, l: chunks(w, SUBS.words) }), [x, y] = cut(say('h3'));
  return [[g(say('h1'))], [g(say('h2'))], [g(x), g(y)]];
}
// la parola detta adesso: [il suo gruppo, quale parola del gruppo]
function word(T, u) {
  let k = lim(Math.floor(u * T.n), 0, T.n - 1), i = 0;
  while (k >= T.l[i].length) k -= T.l[i++].length;
  return [i, k];
}
export function resize() {
  const W = SC.clientWidth, H = BOX.clientHeight, s = Math.max(W / W0, H / H0), k = dpr(), up = TIT.offsetTop;
  wave.size();
  if (Z.W === W && Z.H === H && Z.k === k && Z.up === up) return;
  const y = (H - H0 * s) * .3;
  Z = { W, H, s, k, y, up, x: (W - W0 * s) / 2, tall: W / H < 1.15, top: ($('.tst').offsetHeight + 8 - y) / s, low: ($('.ond-tg', SC).offsetTop - 10 - y) / s };
  C.width = Math.round(W * k);
  C.height = Math.round(H * k);
  a = b = pan = null; was = ''; heads = [];
}
// su una finestra bassa l'inquadratura si stringe quanto basta per stare fra la testata e la linea del tempo
const fit = ([x, y, w, h]) => { const f = lim((Z.low - Z.top) / h, .3); return [x + w * (1 - f) / 2, lim(y, Z.top, Math.max(Z.top, Z.low - h * f)), w * f, h * f]; };
const sub = (T, u, box) => {
  const [i, k] = word(T, u), [x, y, w, h] = box, H = w * 16 / 9;   // le lettere sono grandi come in una clip larga così
  G.save();
  G.translate(x, y);
  drawSubs(G, SUBS, T.l[i], k, w, H, h * .9 / H, 'none', 1);
  G.restore();
};
const head = (q, w) => {
  const k = `${q}|${Math.round(w)}`;
  if (!heads[q] || heads[q].k !== k) { const im = drawText({ ...STYLE, content: hookContent(t(`cl2.x.${CUT[q].id}.h`)) }, w * 16 / 9 * Z.k); heads[q] = { k, im }; }
  return heads[q].im;
};
function draw(dt) {
  const s = V.currentTime, q = cutAt(s), z = Q[q], u = lim((s - CUT[q].a) / (CUT[q].b - CUT[q].a)), still = reducedMotion(), e = 1 - Math.exp(-dt * 8.5);
  wave.draw(s, dt);
  const second = q === 2 && u >= PART, T = TXT[q][second ? 1 : 0], v = q === 2 ? lim(second ? (u - PART) / (1 - PART) : u / PART, 0, .999) : u, at = word(T, v).join();
  if (Z.tall) {
    const cx = second ? z.cx2 : z.cx, to = lim(Z.W / 2 - cx * Z.s, Z.W - W0 * Z.s, 0);
    pan = pan === null || still ? to : pan + (to - pan) * e;
    const k = `${pan.toFixed(1)}|${q}${second}${at}`;
    if (k === was) return;
    was = k;
    V.style.transform = `translate(${pan.toFixed(1)}px, ${Z.y}px) scale(${Z.s})`;
    const wide = Z.W / Z.s / W0;
    MAP.style.width = `${(wide * 100).toFixed(2)}%`;
    MAP.style.transform = `translateX(${(-pan / Z.s / W0 / wide * 100).toFixed(2)}%)`;
    G.setTransform(Z.k, 0, 0, Z.k, 0, 0);
    G.clearRect(0, 0, Z.W, Z.H);
    sub(T, v, [0, Math.min(Z.H * (Z.H < 620 ? .05 : .1), Z.up - 10 - Z.H * .45), Z.W, Z.H * .5]);   // sempre sopra il titolo, anche quando va su tre righe
    return;
  }
  // nel secondo momento chi parla si sposta: l'inquadratura lo segue
  const A = fit(q === 1 ? [s < 4.25 ? 62 : 106, 68, 171, 304] : z.a), B = z.b ? fit(z.b) : A;
  if (!a || still) { a = [...A]; b = [...B]; }
  for (let i = 0; i < 4; i++) { a[i] += (A[i] - a[i]) * e; b[i] += (B[i] - b[i]) * e; }
  // su uno schermo meno largo del video l'inquadratura accesa resta tutta in vista: è il film che si sposta quel tanto
  const f = second ? B : A, l = Z.x + f[0] * Z.s, r = l + f[2] * Z.s, to = Z.x + Math.max(0, EDGE - l) - Math.max(0, r - Z.W + EDGE);
  pan = pan === null || still ? to : pan + (to - pan) * e;
  const px = (r) => [pan + r[0] * Z.s, Z.y + r[1] * Z.s, r[2] * Z.s, r[3] * Z.s].map((n) => Math.round(n * 2) / 2), one = px(a), two = px(b), k = `${one}|${two}|${q}${second}${at}`;
  if (k === was) return;
  was = k;
  V.style.transform = `translate(${pan.toFixed(1)}px, ${Z.y}px) scale(${Z.s})`;
  G.setTransform(Z.k, 0, 0, Z.k, 0, 0);
  G.clearRect(0, 0, Z.W, Z.H);
  G.fillStyle = 'rgba(7,9,14,.56)';
  G.fillRect(0, 0, Z.W, Z.H);
  G.clearRect(...one);
  G.clearRect(...two);
  G.strokeStyle = '#fff';
  G.lineWidth = 2;
  G.strokeRect(...one);
  if (Math.abs(one[0] - two[0]) > 3) G.strokeRect(...two);
  if (q < 2) {
    const im = head(q, one[2]), f = Math.min(1, .9 * one[2] / (im.width / Z.k)), w = im.width / Z.k * f, h = im.height / Z.k * f;
    G.drawImage(im, one[0] + (one[2] - w) / 2, one[1] + one[3] * .03, w, h);
  }
  sub(T, v, second ? two : one);
}

export function init() {
  TXT = texts();
  resize();
  // il carattere arriva dopo: da lì le scritte si rifanno
  const again = () => { was = ''; heads = []; };
  font(SUBS.font).then(again);
  font(STYLE.font).then(again);
  on('scena', (e) => { if (e.s === SC && e.on) { was = ''; resize(); } });
  beat((now, dt) => { if (!seen(SC)) return false; draw(dt); return !V.paused || !fontOk(SUBS.font); });
  V.addEventListener('playing', () => { was = ''; wake(); });
}
