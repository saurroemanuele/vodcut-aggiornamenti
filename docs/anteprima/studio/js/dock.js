// NoonFrame Studio · barra della Home sempre visibile in basso, su ogni dispositivo (26 dic 2026).
// La posizione la fa il CSS (.home-q, attaccata al fondo mentre la pagina scorre). Qui:
// - telefono: le tre icone stanno sopra la barra; a riposo due righe (testo e comandi), toccandola si apre, toccando fuori si richiude;
// - finestre basse e telefono girato: a riposo una riga sola, si apre e si chiude allo stesso modo;
// - tastiera del telefono: finché si scrive la barra sta subito sopra la tastiera e la barra delle sezioni sparisce;
// - quanto spazio occupa (--nf-dock), per gli avvisi e il riquadro del voto, e quanto può crescere il testo;
// - con il tasto Tab niente resta nascosto dietro la barra;
// - telefono: «indietro» chiude la barra aperta, non la pagina.
import { $, t } from './core.js';
import { RM, phone, viewY, tabbed, backShuts, stepIn, stepOut } from './ui.js';

const LOW = matchMedia('(max-width: 760px), (max-height: 560px)');
const EASE = 'cubic-bezier(.22,.8,.3,1)';
const POPS = '#pop, #ddv, .bpop, .mnc, .mnl, .modal, .win, .fbk, .sheet';   // menu e finestre aperti dalla barra: toccarli non la richiude
const root = document.documentElement;
let API = {}, ON = false, hold = false, born = 0, at = [0, 0], tap = [0, 0];   // born, at = quando e dove è stata toccata per aprirla; tap = ultimo tocco
export const low = () => LOW.matches;
export const tiny = () => root.classList.contains('nf-tiny');   // telefono in orizzontale con la tastiera aperta: resta pochissimo posto
const box = () => $('.home-q');
const px = (v) => Math.max(0, Math.round(v)) + 'px';
// sul telefono in verticale le icone del tipo stanno sopra la barra: quanto spazio prendono (0 se sono di lato o nascoste)
const rail = (b) => { const k = $('.kr', b), c = $('.cmp', b); return k && c && k.offsetHeight && k.offsetTop + k.offsetHeight <= c.offsetTop ? c.offsetTop - k.offsetTop : 0; };

export function init(api) {
  API = api;
  document.addEventListener('focusin', onFocus);
  document.addEventListener('pointerdown', onDown, true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('pointercancel', closeLate);
  document.addEventListener('pointerup', () => { if (late) setTimeout(closeLate, 90); });
  document.addEventListener('keydown', onKey);
  document.addEventListener('input', (e) => { if (e.target.id === 'pr' && folded()) setOn(true); });   // chiusa con Esc, il fuoco è ancora nel testo
  const bd = $('#bd');
  bd.addEventListener('scroll', () => bd.parentElement.classList.toggle('sc', bd.scrollTop > 6), { passive: true });
  LOW.addEventListener('change', () => { const b = box(); ON = !!b && writes(document.activeElement, b); paint(); stepOut(); });   // se si sta scrivendo resta aperta
  addEventListener('resize', () => { fit(); measure(); });
  const v = window.visualViewport;
  if (v) { v.addEventListener('resize', onView); v.addEventListener('scroll', onView); }
  document.addEventListener('focusout', () => { if (root.classList.contains('nf-typing')) setTimeout(onView, 400); });   // finito di scrivere: la barra delle sezioni torna sempre
  shrunk();
  backShuts([() => { const b = box(); return !!b && b.classList.contains('on'); }, fold]);   // per ultima: prima si chiude quello che si è aperto dalla barra
}

// ------------------------------------------------------------ misure
const RO = typeof ResizeObserver === 'function' ? new ResizeObserver(onSize) : null;
let seen = null, wide = 0, later = 0;
// se cambia la larghezza della casella (menu a sinistra aperto o chiuso, foto tolta: il «+» torna accanto al testo) il testo va a capo in un altro punto
function onSize() {
  const ta = $('#pr'), w = ta ? ta.offsetWidth : 0;
  if (w !== wide) {
    wide = w;
    clearTimeout(later);
    // mentre l'altezza si sta animando (maniglia) la misura sarebbe quella di mezzo: si rifà alla fine
    if (ta && ta.getAnimations && ta.getAnimations().length) later = setTimeout(fit, 240); else requestAnimationFrame(fit);
  }
  measure();
}
// dopo ogni disegno della pagina o della barra
export function paint() {
  const b = box();
  if (!b) { ON = false; seen = null; ['--nf-dock', '--nf-bl', '--nf-br'].forEach((k) => root.style.removeProperty(k)); root.classList.remove('nf-typing', 'nf-tiny', 'nf-over', 'nf-snug'); return; }
  b.classList.toggle('on', ON && low());
  const c = $('.cmp', b);
  if (RO && c !== seen) { RO.disconnect(); RO.observe(c); if ($('#pr')) RO.observe($('#pr')); seen = c; }
  say();
  fit();
  measure();
}
// a riposo sul telefono l'esempio sarebbe tagliato a metà: la riga dice «Cosa creiamo oggi?» per intero, aperta torna l'esempio
function say() {
  const ta = $('#pr'), shut = phone() && folded();
  if (!ta) return;
  if (!ta.dataset.ph) ta.dataset.ph = ta.placeholder;
  ta.placeholder = shut ? t('home.hello') : ta.dataset.ph;
}
// dove finisce la barra: si misura sulla finestra e non sulla barra, che può essere a metà della sua animazione
function foot(b) {
  const tb = $('#tb'), y = root.classList.contains('nf-typing') ? viewY().bottom : phone() && tb.offsetHeight ? tb.getBoundingClientRect().top : $('#bd').getBoundingClientRect().bottom;
  return y - parseFloat(getComputedStyle(b).paddingBottom);
}
function measure() {
  const b = box(), c = b && $('.cmp', b);
  if (!c) return;
  // con la tastiera del telefono aperta e poco posto le icone sopra la barra spariscono (56 = icone e il loro spazio)
  const typing = root.classList.contains('nf-typing');
  root.classList.toggle('nf-snug', phone() && typing && c.offsetHeight + 56 > foot(b) - viewY().top);
  root.style.setProperty('--nf-dock', px(c.offsetHeight + rail(b) + parseFloat(getComputedStyle(b).paddingBottom)));
  // dove comincia e dove finisce di lato: la finestra dei cookie le sta al centro
  const r = c.getBoundingClientRect();
  root.style.setProperty('--nf-bl', px(r.left));
  root.style.setProperty('--nf-br', px(root.clientWidth - r.right));
  // telefono, barra aperta con testo lungo, foto o tastiera: se arriva alla testata, è la testata a lasciare il posto
  root.classList.toggle('nf-over', phone() && (ON || typing) && foot(b) - c.offsetHeight - rail(b) < $('#mt').getBoundingClientRect().bottom + 6);
}
const fit = () => { const ta = $('#pr'); if (ta) API.fit(ta); };
// quanto può essere alta la casella: non oltre il 45% della finestra e mai fino a coprire la testata. Sul telefono a riposo due righe di testo
export function prMax(ta) {
  const cap = Math.max(220, Math.round(innerHeight * 0.45)), c = ta && ta.closest('.home-q .cmp');
  if (!c) return cap;
  if (phone() && folded()) return 72;
  // in alto si ferma alla testata; con la tastiera aperta, dove comincia la parte che si vede (sul telefono anche sopra la testata)
  const b = box(), typing = root.classList.contains('nf-typing'), y0 = $('#bd').getBoundingClientRect().top;
  const top = typing ? Math.max(viewY().top, phone() ? 0 : y0) : phone() ? Math.max(0, $('#mt').getBoundingClientRect().bottom) : y0 + parseFloat(getComputedStyle(b).paddingTop);
  return Math.max(44, Math.min(cap, Math.round(foot(b) - top - 12 - rail(b) - (c.offsetHeight - ta.offsetHeight))));
}

// i menu e i pannelli della barra si aprono sopra il suo bordo, così il testo resta leggibile; se lì c'è poco posto, appena sopra il loro pulsante.
// Dà il punto in cui finiscono: need = quanto sono alti, gap = distanza dal pulsante
export function roof(el, need, gap) {
  const y = el.getBoundingClientRect().top - gap, c = el.closest('.home-q .cmp');
  if (!c) return y;
  const top = c.getBoundingClientRect().top - 8;
  return top - viewY().top - 8 >= Math.min(need, 300) ? Math.min(top, y) : y;
}

// ------------------------------------------------------------ una riga a riposo, aperta quando serve (telefono e finestre basse)
export const folded = () => { const b = box(); return !!b && low() && !b.classList.contains('on'); };
function setOn(v) {
  const b = box();
  ON = v;
  if (!b || !low() || b.classList.contains('on') === v) return;
  const c = $('.cmp', b), h0 = c.offsetHeight;
  if (v) { born = Date.now(); at = tap; }
  b.classList.toggle('on', v);
  if (v) stepIn(); else stepOut();
  say();
  fit();
  if (!v && $('#pr')) $('#pr').scrollTop = $('#pr').scrollLeft = 0;   // richiusa: si vede l'inizio del testo
  if (API.glide) API.glide();
  if (RM() || !c.animate) return;
  // sale tutta insieme, sfumatura e luce comprese, da dietro la barra delle sezioni o dal fondo della finestra
  const d = c.offsetHeight - h0;
  if (d > 0) b.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 220, easing: EASE });
  else c.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 140, easing: 'ease-out' });
}
export function open(focus) {
  setOn(true);
  const ta = $('#pr');
  if (focus && ta) { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); }
}
export function fold() {
  const b = box(), a = document.activeElement;
  if (!ON || !b) return;
  if (a && a.id === 'pr') a.blur();
  setOn(false);
}
const inPop = (el) => !!(el && el.closest && el.closest(POPS));
const popOpen = () => !!document.querySelector('#pop.open, .bpop:not([hidden]), .mnc:not([hidden]), .mnl:not([hidden]), .modal:not([hidden]), .win.open');
function onFocus(e) {
  const b = box(), el = e.target;
  if (!b || !el.closest) return;
  // sul telefono, da tastiera, si apre appena ci si entra: a riposo la metà dei comandi non si vede
  if (b.contains(el)) { if (!hold && folded() && (el.id === 'pr' || (phone() && tabbed(el)))) setOn(true); return; }
  // solo con la tastiera: in Safari toccare un pulsante della barra sposta il fuoco sulla pagina, e quello non deve richiuderla
  if (!tabbed(el) || el.contains(b)) return;
  if (ON && !inPop(el) && !popOpen()) setOn(false);
  // con il tasto Tab: se l'elemento è dietro la barra la pagina scorre quanto basta
  if (!el.closest('#cv')) return;
  requestAnimationFrame(() => {
    const c = $('.home-q .cmp');
    if (!c || document.activeElement !== el) return;
    const r = el.getBoundingClientRect(), over = Math.min(r.bottom + 14 - c.getBoundingClientRect().top, r.top - 90);
    if (over > 0) scroller().scrollBy({ top: over, behavior: 'auto' });
  });
}
const scroller = () => { const b = $('#bd'); return b && getComputedStyle(b).overflowY !== 'visible' ? b : window; };
let eat = 0;   // il tocco sul velo chiude la barra e basta: non apre anche la scheda che c'è sotto
// Senza velo (finestre basse) la barra si chiude al clic e non alla pressione: in fondo alla pagina, chiudendosi, le schede si spostano e il clic
// andrebbe perso. Col dito che scorre il clic non arriva: chiude pointercancel
let late = false;
const closeLate = () => { if (late) { late = false; fold(); } };
function onDown(e) {
  const b = box(), x = e.target;
  eat = 0; late = false; tap = [e.clientX, e.clientY];
  if (!ON || !b || !low() || inPop(x) || popOpen()) return;   // con un menu aperto il tocco fuori chiude solo quello
  const veil = !!x.classList && x.classList.contains('cmpw');   // il velo è un suo pseudo-elemento (studio.css)
  if (veil) {
    // il bordo della barra e lo spazio tra le icone non sono fuori; il vuoto accanto alle icone sì
    const near = (el, m) => { const r = el && el.offsetHeight && el.getBoundingClientRect(); return r && e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m; };
    if (near($('.cmp', b), 10) || near($('.kr', b), 10)) return;
    eat = Date.now();
  } else if (b.contains(x)) return;
  if (veil) fold(); else late = true;
}
function onClick(e) {
  const x = e.target;
  closeLate();
  if (!x.closest) return;
  const no = () => { e.preventDefault(); e.stopPropagation(); };
  if (eat && Date.now() - eat < 700 && !x.closest('.home-q .cmp, .home-q .kr')) { eat = 0; no(); return; }
  // secondo tocco di un doppio tocco sulla riga chiusa: intanto sotto il dito è arrivato Genera, e partirebbe da solo (detail: non vale per la tastiera)
  if (e.detail && Date.now() - born < 700 && Math.hypot(e.clientX - at[0], e.clientY - at[1]) < 48 && x.closest('.home-q .cmp-f, .home-q .kr')) { no(); return; }
  if (!folded()) return;
  if (x.closest('.home-q .cmp') && !x.closest('button, a, label, input')) open(true);
}
function onKey(e) {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !box() || popOpen()) return;
  const x = e.target, up = e.key === 'PageUp' || (e.key === ' ' && e.shiftKey);
  // Pagina giù e Spazio: la pagina avanza di quello che si vede sopra la barra, altrimenti una striscia resterebbe sempre saltata
  if ((up || e.key === 'PageDown' || e.key === ' ') && (x === document.body || (x.closest('#cv') && !x.closest('input, textarea, button, [role="slider"]')))) {
    const top = Math.max(0, phone() ? $('#mt').getBoundingClientRect().bottom : $('#bd').getBoundingClientRect().top), h = $('.home-q .cmp').getBoundingClientRect().top - top;
    e.preventDefault();
    scroller().scrollBy({ top: (up ? -1 : 1) * Math.max(60, h - 70), behavior: RM() ? 'auto' : 'smooth' });
    return;
  }
  if (e.key !== 'Escape' || !ON || !low()) return;
  // Esc: si richiude ma il fuoco resta nella barra, chi usa la tastiera non riparte dall'inizio della pagina
  const a = document.activeElement;
  setOn(false);
  if (box().contains(a) && !a.offsetParent && $('#pr')) { hold = true; $('#pr').focus({ preventScroll: true }); hold = false; }
}

// ------------------------------------------------------------ tastiera del telefono e del tablet
// La tastiera copre la pagina senza rimpicciolirla: quanto manca sotto si misura contro il fondo vero, cioè la barra delle sezioni sul telefono
// e la pagina che scorre sugli altri schermi. Si conta anche la pagina ingrandita (altezza per scala): ingrandire con due dita non è la tastiera.
// Nei browser dentro le app Android invece è la finestra che si accorcia: si confronta con l'altezza più grande vista a questa larghezza
// (solo sugli schermi da toccare: sul computer una finestra stretta che si abbassa non è una tastiera)
let tall = 0, across = 0;
const TOUCH = matchMedia('(pointer: coarse)');
const shrunk = () => { if (innerWidth !== across) { across = innerWidth; tall = 0; } tall = Math.max(tall, innerHeight); return TOUCH.matches && phone() && tall - innerHeight > 120; };
function onView() {
  const v = window.visualViewport, tb = $('#tb'), b = box(), was = root.classList.contains('nf-typing'), app = shrunk();
  const bot = (tb && tb.offsetHeight ? tb : $('#bd')).getBoundingClientRect().bottom;
  const typing = !!b && (bot - v.height * v.scale > 40 || app) && writes(document.activeElement, b);
  if (!typing && !was) return;
  root.classList.toggle('nf-typing', typing);
  root.classList.toggle('nf-tiny', typing && innerWidth > innerHeight && v.height < 300);
  if (typing) root.style.setProperty('--nf-kb', px(bot - v.offsetTop - v.height)); else root.style.removeProperty('--nf-kb');
  if (b) { fit(); measure(); }
  if (API.moved) API.moved();
}
// si sta scrivendo nella barra, nel nome di una sua foto o nella ricerca di una sua tendina
function writes(a, b) {
  if (!a || !/^(TEXTAREA|INPUT)$/.test(a.tagName)) return false;
  return b.contains(a) || !!a.closest('.mnc') || (!!a.closest('#pop') && !!$('[data-dd][aria-expanded="true"]', b));
}
