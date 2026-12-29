// NoonFrame · pagina d'ingresso: le scene. Ognuna si ferma in alto e quella dopo le passa sopra, come in sala fra un film e l'altro: le luci della
// prima si abbassano mentre arriva la seconda. Qui si sa sempre quale scena si vede; le altre parti lo sentono dall'evento «scena» {s, on}.
import { $, emit, reducedMotion } from '../studio/js/core.js';
import { TEL, lim, scenes, wake } from './base.js';
import { plan } from './video.js';
import { S, place, follow, openBar } from './barra.js';
import { tabbed } from '../studio/js/ui.js';

const HEAD = $('.tst'), MAIN = $('main');
// l'altezza intera dello schermo, quella con le barre del browser ritirate: innerHeight sul telefono cambia mentre si scorre
const PROBE = document.body.appendChild(Object.assign(document.createElement('i'), { className: 'sonda' }));
const STEPS = [];
let spot = null, wide = 0;   // la scena che si vede e quanta ne è passata, con la larghezza di quando si è misurato: girando il telefono si torna lì
let held = 0;                // sul telefono: l'altezza per cui è disegnata la pagina
let L = [], end = 0, queued = 0;   // L: {s, box: quello che c'è dentro, y, h, film: comincia con una dissolvenza, still: non arretra, flow: scorre come una pagina normale, on: si vede}

export const seen = (s) => L.some((o) => o.s === s && o.on);
export const each = (f) => { STEPS.push(f); };       // f(y, altezza della finestra) a ogni passo
export const span = (s) => { const i = L.findIndex((o) => o.s === s); return i < 0 ? null : [L[i].y, i + 1 < L.length ? L[i + 1].y : end]; };

// l'altezza delle scene del telefono si legge adesso e poi non cambia più, qualunque cosa facciano le barre del browser (--vh in landing.css).
// Resta con la pagina, nella cronologia: ricaricando o tornando indietro il browser rimette il punto di prima, e là deve esserci la stessa scena
export function pin() {
  const h = PROBE.offsetHeight, w = innerWidth, [ow, oh] = (history.state || {}).nfh || [];
  held = !TEL.matches ? 0 : ow === w && Math.abs(oh - h) < 150 ? oh : h;
  if (held) ROOT.style.setProperty('--vh', `${held / 100}px`); else ROOT.style.removeProperty('--vh');
  if (held && (ow !== w || oh !== held)) try { history.replaceState({ ...history.state, nfh: [w, held] }, ''); } catch (e) { /* vale per questa volta */ }
}

// i posti veri: prima si legge tutto, poi si scrive
export function measure() {
  const vh = held || PROBE.offsetHeight, same = wide === ROOT.clientWidth, at = wide ? spot : null, was = L, l = scenes(), m = l.map((s) => { const c = getComputedStyle(s); return [s.offsetHeight, parseFloat(c.marginTop) || 0, c.position !== 'sticky']; });
  let y = MAIN.offsetTop;
  L = l.map((s, i) => {
    const o = was.find((x) => x.s === s) || { s, box: $('.sc-in', s), film: 'film' in s.dataset, still: 'ferma' in s.dataset };
    y += i ? m[i][1] : 0;
    o.y = y;
    o.h = m[i][0];
    o.flow = m[i][2];
    y += o.h;
    return o;
  });
  end = y;
  for (const o of L) { const v = `${Math.min(0, vh - o.h)}px`; if (o.top !== v) { o.top = v; o.s.style.setProperty('--top', v); } }
  wide = ROOT.clientWidth;
  // quello che si guarda resta dov'è anche se una scena più su ha cambiato altezza: Safari da solo non lo fa. Chrome a volte sì (allora è già a posto)
  const o = at && L.find((x) => x.s === at.s), d = o ? o.y - at.y : 0;
  if (o && !same) scrollTo({ top: o.y + at.f * o.h, behavior: 'instant' });
  else if (Math.abs(d) > 1 && Math.abs(scrollY - at.at - d) > 1) scrollTo({ top: scrollY + d, behavior: 'instant' });
  step();
}

export function step() {
  queued = 0;
  const y = scrollY, vh = innerHeight, U = L.length - 1, flat = TEL.matches || reducedMotion();
  let now = 0, mid = 0;
  if (U < 0) return;
  for (let i = 0; i <= U; i++) {
    const o = L[i], n = L[i + 1], c = n ? n.y - y : 1e9, on = o.y - y < vh && c > 0, under = c <= 0;   // c: quanto manca perché quella dopo arrivi in cima
    if (o.y <= y + 2) now = i;
    if (o.y <= y + vh * .5) mid = i;
    if (o.under !== under) { o.under = under; o.s.classList.toggle('giu', under); }
    if (o.on !== on) { o.on = on; emit('scena', { s: o.s, on }); if (on) wake(); }
    if (!on && o.dark === undefined) continue;
    // le luci si abbassano: quando la prossima è quasi in cima la scena di prima è spenta, così nessuna scritta resta sospesa sopra un film
    const dark = !n || o.flow ? 1 : n.film ? lim((c / vh - .2) / .4) : lim((c / vh - .1) / .34);
    if (o.dark !== dark) { o.dark = dark; o.box.style.opacity = dark < 1 ? dark.toFixed(3) : ''; }
    // e mentre la prossima le passa sopra arretra appena
    const back = flat || !n || o.still || o.flow ? 0 : lim(1 - c / vh);
    if (o.back !== back) { o.back = back; o.box.style.transform = back > 0 && back < 1 ? `translate3d(0,${(-back * vh * .07).toFixed(1)}px,0)` : ''; }
  }
  for (const f of STEPS) f(y, vh);
  const o = L[now], n = L[now + 1], tall = o.flow || o.h > vh + 8;
  if (wide === ROOT.clientWidth) spot = { s: o.s, f: (y - o.y) / o.h, y: o.y, at: y };
  HEAD.classList.toggle('nuda', (!now && S.mode === 'clip') || !(o.film || (n && n.film && n.y - y < vh * .3)));
  HEAD.classList.toggle('forte', now > 0 && now < U && tall && y > o.y + 8);
  HEAD.classList.toggle('esce', now === U && $('h2', o.s).getBoundingClientRect().top < HEAD.offsetHeight + 6);
  follow(L[mid].s.id);
  place(y, L[U].y);
  plan();
}

// va a una scena. Lontano si abbassano le luci e si riaccendono là: scorrere tutta la pagina farebbe partire ogni film che c'è in mezzo
const ROOT = document.documentElement;
let going = 0;
export function jump(id, smooth = true) {
  if (id === 'barra') { openBar(null, true); return true; }
  const o = L.find((x) => x.s.id === id);
  if (!o) return false;
  // con la tastiera si continua dalla scena in cui si è arrivati: il fuoco va sul suo titolo
  const go = (how) => scrollTo({ top: o.y, behavior: how }), land = () => { const h = $('h1, h2', o.s); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } };
  clearTimeout(going);
  ROOT.classList.remove('salto');
  if (!smooth || reducedMotion()) { go('instant'); land(); }
  else if (Math.abs(o.y - scrollY) < innerHeight * 1.7) { go('smooth'); going = setTimeout(land, 700); }
  else {
    ROOT.classList.add('salto');
    going = setTimeout(() => { go('instant'); step(); land(); going = setTimeout(() => ROOT.classList.remove('salto'), 90); }, 230);
  }
  return true;
}

export function init() {
  addEventListener('scroll', () => { if (!queued) queued = requestAnimationFrame(step); }, { passive: true });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || !jump(a.getAttribute('href').slice(1))) return;
    e.preventDefault();
    if (a.getAttribute('href') !== '#barra') history.replaceState(history.state, '', a.getAttribute('href'));
  });
  addEventListener('hashchange', () => jump(location.hash.slice(1), false));
  // con la tastiera: se il fuoco finisce in una scena coperta o sotto la barra, la pagina ci torna
  MAIN.addEventListener('focusin', (e) => {
    const s = e.target.closest('.sc'), i = L.findIndex((o) => o.s === s);
    if (i < 0 || !tabbed(e.target)) return;
    const o = L[i], b = e.target.getBoundingClientRect(), c = i < L.length - 1 ? L[i + 1].y - scrollY : 1e9;
    if (b.top > c - 60 || b.bottom > innerHeight - 90 || b.top < 70) scrollTo({ top: lim(o.y + (b.top - s.getBoundingClientRect().top) - innerHeight * .45, o.y, o.y + Math.max(0, o.h - innerHeight)), behavior: 'instant' });
  });
  // una scena che cambia altezza (una domanda che si apre, le novità arrivate dal pannello) sposta tutte quelle dopo
  new ResizeObserver(() => { if (wide === ROOT.clientWidth && Math.abs(MAIN.offsetHeight - (end - MAIN.offsetTop)) > 1) measure(); }).observe(MAIN);
}
