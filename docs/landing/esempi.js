// NoonFrame · pagina d'ingresso: la parete degli esempi. Tre righe di video e immagini nostri che vanno e vengono piano; ogni tanto una tessera si accende e
// si legge che cos'è (sul telefono sotto al titolo, sul computer anche nella barra). Toccandola entra nella barra la frase intera che l'ha creata, col suo modello.
// Le righe si muovono da sole finché nessuno le prende in mano: da lì scorrono col dito, con la rotella o con le frecce.
import { $, $$, on, reducedMotion } from '../studio/js/core.js';
import { TEL, lim, still } from './base.js';
import { seen } from './scene.js';
import { watchImg } from './video.js';
import { fill, hint } from './barra.js';
import { whole } from './pezzi.js';

const SC = $('#esempi'), SAY = $('.pa-f', SC), SPEED = 22, EACH = 3400;   // punti al secondo, e quanto resta accesa una tessera
// r: la finestra della riga, n: quello che ci scorre dentro, k: a che punto è del suo giro (0–1), back: sta tornando, a: il movimento, mine: è in mano alla persona
const ROWS = $$('.pa', SC).map((r, i) => ({ r, n: $('.pa-n', r), k: [.12, .5, .3][i], back: i === 1, a: null, mine: false }));
const rowOf = (n) => ROWS.find((o) => o.r.contains(n));
let lit = null, over = null, turn = 0, count = 0, wait = 0, sayT = 0;

// ------------------------------------------------------------ il movimento: passo costante, e ai due capi rallenta prima di tornare
// z: i punti in cui rallenta, all: quanto sarebbe lungo il giro a passo pieno. Dal posto al momento, per riprendere da dove la riga era rimasta
const when = (o, x) => (x < o.z ? 2 * Math.sqrt(x * o.z) : x > o.far - o.z ? o.all - 2 * Math.sqrt((o.far - x) * o.z) : x + o.z);
function where(o) {
  if (!o.a) return o.r.scrollLeft;
  o.back = Math.floor(o.a.currentTime / o.ms) % 2 === 1;
  return lim(-new DOMMatrixReadOnly(getComputedStyle(o.n).transform).m41, 0, o.far);
}
function halt(o) { const x = where(o); if (o.a) o.a.cancel(); o.a = null; return x; }
function move(o, x) {
  o.far = o.n.offsetWidth - o.r.clientWidth;
  if (o.mine) return;
  if (still() || o.far < 40) { o.r.scrollLeft = x == null ? o.far * o.k : x; return; }
  o.z = Math.min(70, o.far * .15);
  o.all = o.far + 2 * o.z;
  o.ms = o.all / SPEED * 1000;
  const e = 2 * o.z / o.all, at = (p) => `translate3d(${-p}px,0,0)`, p = when(o, x == null ? o.far * o.k : lim(x, 0, o.far)) / o.all;
  o.r.scrollLeft = 0;
  o.a = o.n.animate([{ transform: at(0), easing: 'cubic-bezier(.333,0,.667,.333)' }, { transform: at(o.z), offset: e, easing: 'linear' }, { transform: at(o.far - o.z), offset: 1 - e, easing: 'cubic-bezier(.333,.667,.667,1)' }, { transform: at(o.far) }],
    { duration: o.ms, iterations: Infinity, direction: 'alternate' });
  o.a.currentTime = (o.back ? 2 - p : p) * o.ms;
  run();
}
function run() { const go = seen(SC) && !document.hidden; for (const o of ROWS) if (o.a) { if (go && over !== o) o.a.play(); else o.a.pause(); } }
// da qui la riga la muove la persona: resta dov'è
function take(o) { if (o.mine) return; const x = halt(o); o.mine = true; o.r.scrollLeft = x; }

// ------------------------------------------------------------ la tessera accesa
function light(te) {
  if (te === lit) return;
  if (lit) lit.classList.remove('on');
  lit = te;
  if (te) te.classList.add('on');
  const p = te ? $('.te-p', te).textContent : '', read = p.replace(/-(?=\S)/g, '-\u2060');   // read: come si legge sotto il titolo, senza andare a capo dopo un trattino
  hint(te ? { t: te.dataset.t, m: te.dataset.m, p, v: whole(te.dataset.v, te.dataset.p) } : null);
  if (!TEL.matches || !te) return;
  clearTimeout(sayT);
  if (reducedMotion() || !SAY.textContent) { SAY.textContent = read; return; }
  SAY.classList.add('muta');
  sayT = setTimeout(() => { SAY.textContent = read; SAY.classList.remove('muta'); }, 200);
}
// la prossima: una riga alla volta, fra le tessere larghe abbastanza da leggerci una frase quella accesa meno di recente. Meglio se si vede intera e se il
// nome del modello resta dentro finché è accesa
function next() {
  clearTimeout(wait);
  if (!seen(SC) || document.hidden || $('.te:focus-visible', SC)) return;   // con la tastiera su una tessera resta accesa quella
  let best = null;   // la tessera, e quante righe più avanti sta
  for (let k = 0; k < ROWS.length && !over; k++) {
    const o = ROWS[(turn + k) % ROWS.length], b = o.r.getBoundingClientRect(), mid = (b.left + b.right) / 2, dis = (n) => { const x = n.getBoundingClientRect(); return Math.abs((x.left + x.right) / 2 - mid); };
    const cut = (n) => { const x = n.getBoundingClientRect(); return Math.max(0, b.left - x.left, x.right - b.right) / x.width; };
    const l = $$('.te', o.r).filter((n) => n !== lit && n.offsetWidth > (TEL.matches ? 60 : 200) && cut(n) < .34);
    if (!l.length) continue;
    // go: di quanto si sposta la riga finché la tessera è accesa. _out: di quanto uscirebbe il nome, più 1 se la tessera non si vede intera. Con 0 va bene,
    // se no si guarda la riga dopo
    const go = o.a ? (where(o), o.back ? 1 : -1) * SPEED * EACH / 1000 : 0;
    for (const n of l) { const q = $('.te-n', n); n._out = Math.max(0, b.left - q.getBoundingClientRect().left - Math.min(go, 0), q.lastElementChild.getBoundingClientRect().right + Math.max(go, 0) - b.right) + (cut(n) > .03 ? 1 : 0); }
    const te = l.sort((a, c) => a._out - c._out || (a._at || 0) - (c._at || 0) || dis(a) - dis(c))[0];
    if (!best || te._out < best[0]._out) best = [te, k];
    if (!te._out) break;
  }
  if (best) {
    best[0]._at = ++count;
    turn = (turn + best[1] + 1) % ROWS.length;
    light(best[0]);
  }
  if (!still()) wait = setTimeout(next, EACH);
}

export function layout() { for (const o of ROWS) { const x = o.a ? where(o) : -1; if (o.a) { o.k = o.far > 0 ? x / o.far : o.k; o.a.cancel(); o.a = null; } move(o); } }

export function init() {
  for (const o of ROWS) watchImg(o.n);
  // un pezzo ridisegnato: la riga riparte da dove era
  SC.addEventListener('pezzo', (e) => { const o = rowOf(e.target); if (!o) return; if (lit && !lit.isConnected) { lit = null; hint(null); } watchImg(o.n); layout(); });
  on('scena', (e) => { if (e.s !== SC) return; run(); if (e.on) wait = setTimeout(next, 900); else { clearTimeout(wait); light(null); } });
  document.addEventListener('visibilitychange', () => { run(); if (!document.hidden) next(); });

  SC.addEventListener('click', (e) => { const te = e.target.closest('.te'); if (te) fill(te.dataset.t, te.dataset.m, whole(te.dataset.v, te.dataset.p)); });
  // col puntatore sopra una riga si ferma, e si legge la frase di quella tessera
  SC.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    const te = e.target.closest('.te'), o = te && rowOf(te);
    if (o === over && te === lit) return;
    over = o || null;
    run();
    if (te) { te._at = ++count; light(te); }
  });
  SC.addEventListener('pointerleave', () => { over = null; run(); clearTimeout(wait); wait = setTimeout(next, 1600); });
  // col dito: mentre si tocca la riga sta ferma. Se poi non è stata spostata di lato (si stava scorrendo la pagina) riprende da lì
  SC.addEventListener('touchstart', (e) => { const o = rowOf(e.target); if (!o || o.mine || !o.a) return; const x = halt(o); o.r.scrollLeft = x; o.held = [x, o.r.scrollLeft]; }, { passive: true });
  for (const k of ['touchend', 'touchcancel']) {
    SC.addEventListener(k, (e) => {
      const o = rowOf(e.target);
      if (!o || !o.held) return;
      const [x, was] = o.held;
      o.held = null;
      if (Math.abs(o.r.scrollLeft - was) > 3) o.mine = true; else move(o, x);
    }, { passive: true });
  }
  SC.addEventListener('wheel', (e) => { const o = Math.abs(e.deltaX) > Math.abs(e.deltaY) && rowOf(e.target); if (o) take(o); }, { passive: true });
  // con la tastiera: un passo per riga, e dentro la riga le frecce
  SC.addEventListener('focusin', (e) => {
    const te = e.target.closest('.te'), o = te && rowOf(te);
    if (!o || !te.matches(':focus-visible')) return;
    take(o);
    o.r.scrollLeft = te.offsetLeft - (o.r.clientWidth - te.offsetWidth) / 2;
    light(te);
  });
  SC.addEventListener('focusout', () => { clearTimeout(wait); wait = setTimeout(next, 1600); });
  SC.addEventListener('keydown', (e) => {
    const te = e.target.closest('.te');
    if (!te) return;
    const l = $$('.te', te.parentNode), i = l.indexOf(te), n = l[{ ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: l.length - 1 }[e.key]];
    if (!n) return;
    e.preventDefault();
    te.tabIndex = -1;
    n.tabIndex = 0;
    n.focus();
  });
}
