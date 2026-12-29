// NoonFrame · pagina d'ingresso: voce, musica e SFX. Un trailer nostro, fatto tutto coi modelli di Studio. Finché nessuno lo chiede gira muto; «Ascolta» lo fa
// ripartire da capo col suono, e le parole si accendono mentre la voce le dice. Sotto ci sono le sue tre tracce: toccandone una la frase da cui è nata entra
// nella barra. Il suono non parte mai da solo, e se ne va appena la scena non si vede più.
import { t, $, on } from '../studio/js/core.js';
import { esc } from '../studio/js/ui.js';
import { hit } from '../studio/js/session.js';
import { dpr, still, beat, wake } from './base.js';
import { seen, each, span } from './scene.js';
import { add, source, plan } from './video.js';
import { fill } from './barra.js';

const SC = $('#suoni'), V = $('video', SC), SAY = $('.suo-p', SC), BOX = $('.suo-x', SC), C = $('canvas', BOX), G = C.getContext('2d');
// tools/landing/trailer.json: d = quando arriva il colpo, fine = quanto dura il suono, g = le parole a gruppi [parola, inizio, fine], v m s = le tre onde (0–99)
const A = JSON.parse($('#nf-suoni').textContent), WAVES = [A.v, A.m, A.s];
const PROMPT = { voce: 's.ex.voce.4', musica: 's.ex.musica.2', sfx: 's.ex.sfx.5' };
let live = false, fade = 0, W = 0, H = 0, X0 = 0, words = [], at = -2;

// ------------------------------------------------------------ ascoltare e smettere
const say = () => SC.classList.toggle('sente', live);
function listen() {
  clearInterval(fade);
  source(V);
  live = true;
  Object.assign(V, { loop: false, volume: 1, muted: false, currentTime: 0 });
  const p = V.play();
  if (p) p.catch(stop);
  say();
  wake();
  hit('tab', 'lp_ascolta');
}
// il suono si spegne in un quarto di secondo e il film va avanti muto
function stop() {
  if (!live) return;
  live = false;
  say();
  V.loop = true;
  let k = 1;
  clearInterval(fade);
  fade = setInterval(() => {
    k -= .13;
    if (k > 0 && !V.paused) { V.volume = k * k; return; }
    clearInterval(fade);
    V.muted = true;
    V.volume = 1;
    if (V.ended) V.currentTime = 0;
    plan();
  }, 30);
}

// ------------------------------------------------------------ le parole: si legge un gruppo alla volta, e dopo l'ultimo torna il titolo
function build() {
  SAY.innerHTML = A.g.map((g) => `<span class="sg">${g.map(([w]) => `<span>${esc(w)}</span>`).join(' ')}</span>`).join('');
  words = A.g.map((g, i) => ({ n: SAY.children[i], from: g[0][1] - .15, to: i + 1 < A.g.length ? A.g[i + 1][0][1] - .15 : A.d - .02, w: g.map(([, a, b], j) => ({ n: SAY.children[i].children[j], a, b })) }));
}
function speak(s) {
  const i = live ? words.findIndex((g) => s >= g.from && s < g.to) : -1;
  if (i !== at) { at = i; words.forEach((g, k) => g.n.classList.toggle('on', k === i)); SC.classList.toggle('parla', live && s < A.d); }
  else if (live && s >= A.d) SC.classList.remove('parla');
  if (i >= 0) for (const x of words[i].w) { const c = s < x.a ? '' : s < x.b ? 'ora' : 'gia'; if (x.n.className !== c) x.n.className = c; }
}

// ------------------------------------------------------------ le tre tracce: le onde vere dei tre suoni e il cursore, che è il punto del film
export function resize() {
  const k = dpr(), first = $('.trk', BOX);
  W = C.clientWidth;
  H = C.clientHeight;
  C.width = Math.round(W * k);
  C.height = Math.round(H * k);
  G.setTransform(k, 0, 0, k, 0, 0);
  X0 = first ? parseFloat(getComputedStyle(first).getPropertyValue('--eti')) || 0 : 0;
  draw(V.currentTime || 0);
}
function draw(s) {
  if (!W) return;
  const len = V.duration || 10.96, L = W - X0, row = H / 3, step = Math.max(L / 220, 4.4), wide = step * .56, x = X0 + L * Math.min(1, s / len);
  G.clearRect(0, 0, W, H);
  WAVES.forEach((w, i) => {
    const mid = row * (i + .5), top = row * .4;
    for (let p = X0; p < W - wide; p += step) {
      const sec = (p - X0) / L * len, j = sec / A.fine * w.length, v = j < w.length ? w[Math.floor(j)] / 99 : 0, h = Math.max(1, v * top);
      G.fillStyle = p < x ? (v ? '#4A8BFF' : 'rgba(74,139,255,.6)') : v ? 'rgba(255,255,255,.44)' : 'rgba(255,255,255,.2)';
      G.fillRect(p, mid - h, wide, h * 2);
    }
  });
  G.fillStyle = '#fff';
  G.fillRect(Math.round(x) - .75, 2, 1.5, H - 4);
}

export function init() {
  build();
  add(V, { keep: () => live });
  $('.suo-b', SC).addEventListener('click', () => (live ? stop() : listen()));
  for (const k of ['ended', 'pause']) V.addEventListener(k, stop);
  BOX.addEventListener('click', (e) => {
    const b = e.target.closest('.trk');
    if (!b) return;
    stop();
    fill(b.dataset.t, b.dataset.m, t(PROMPT[b.dataset.t]));
  });
  BOX.addEventListener('pezzo', resize);
  // fuori dalla scena, anche solo per metà, il suono si spegne
  each((y, vh) => { const p = live && span(SC); if (p && (y + vh * .5 < p[0] || y + vh * .5 > p[1])) stop(); });
  on('scena', (e) => { if (e.s === SC && e.on) wake(); });
  beat(() => {
    if (!seen(SC)) return false;
    const s = V.currentTime || 0;
    speak(s);
    draw(s);
    return live || !still();
  });
}
