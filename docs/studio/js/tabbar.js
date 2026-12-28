// NoonFrame Studio · barra in basso del telefono: una capsula di vetro staccata dal fondo, cinque voci con la scritta sotto l'icona.
// Scorrendo in giù le scritte vanno via e la capsula si stringe, risalendo torna intera. Qui si decide quando (classe nf-mini su <html>);
// il movimento lo fa tutto il CSS («barra in basso del telefono» in studio.css), anche per quello che le sta sopra.
import { t, $, $$ } from './core.js';
import { esc, ic, phone, tabbed } from './ui.js';
import { S, MODES } from './kit.js';
import { signedIn } from './session.js';

const root = document.documentElement;

// ------------------------------------------------------------ voci
// quale si accende in ogni pagina: gli strumenti stanno sotto «Crea», le pagine dell'account sotto «Account», Creator nessuna
const TAB = { home: 'home', clip: 'clip', trend: 'trend', libreria: 'libreria', account: 'account', piani: 'account', assistenza: 'account', mcp: 'account' };
const tabOf = (r) => TAB[r] || (MODES.includes(r) ? 'crea' : '');
// trends: true, false o null (prima visita, non si sa ancora). La barra nasce subito intera, senza Trend se non si sa, e per questa visita resta
// così: se i trend ci sono la loro voce entra dalla visita dopo, e niente cambia posto sotto il dito. Se spariscono la voce se ne va
let sig = '', has = null;
export function paintBar(trends) {
  if (has == null || trends === false) has = !!trends;
  const tb = $('#tb'), me = signedIn(), key = (me ? '1' : '0') + (has ? '1' : '0');
  if (key !== sig) {
    sig = key;
    const cell = (tag, tab, icon, label, at) => `<${tag} ${at} data-tab="${tab}">${ic(icon, 24, 1.6)}<span>${esc(label)}</span></${tag}>`;
    const link = (tab, icon, label) => cell('a', tab, icon, label, `href="#${tab}"`);
    const btn = (tab, icon, label, does) => cell('button', tab, icon, label, `type="button" data-act="${does}" aria-haspopup="dialog"`);
    const first = link('home', 's-home', t('nav.home')) + link('clip', 's-clip', t('s.clip')) + btn('crea', 's-plus', t('tr.go.crea'), 'tools');
    const lib = link('libreria', 's-lib', t('nav.library')), acc = me ? link('account', 'user', t('s.account')) : btn('accedi', 'user', t('nav.login'), 'login');
    tb.innerHTML = `<div class="tb-c">${first}${has ? link('trend', 's-trend', t('tr.trend.t')) + lib : lib + acc}</div>`;
  }
  const on = tabOf(S.r);
  $$('[data-tab]', tb).forEach((x) => { if (x.dataset.tab === on) x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
}

// ------------------------------------------------------------ intera o stretta
// La pagina del telefono scorre con la finestra: un ascolto solo, che legge dove siamo e basta (le misure si prendono quando cambia l'altezza).
// Vicino all'inizio è sempre intera; il rimbalzo di iPhone in cima e in fondo non conta, perché la posizione si ferma ai bordi veri
const TOP = 40, DOWN = 10, UP = 8;
// menu aperti dalla barra della Home, che si sposta insieme a questa: finché ce n'è uno non si muove niente
const MENU = '#pop.open, .bpop:not([hidden]), .mnc:not([hidden]), .mnl:not([hidden])';
let last = 0, run = 0, max = 0, mini = false;
function set(on) {
  if (on === mini || document.querySelector(MENU)) return;
  mini = on;
  root.classList.toggle('nf-mini', on);
}
function onScroll() {
  const y = Math.max(0, Math.min(max, scrollY)), d = y - last;
  last = y;
  if (!d || !phone() || root.classList.contains('nf-typing') || root.classList.contains('nf-keys')) return;
  run = (d > 0) === (run > 0) ? run + d : d;
  if (y <= TOP || run <= -UP) set(false);
  else if (run >= DOWN) set(true);
}
// pagina nuova o foglio aperto: si riparte dalla barra intera
export function barFull() {
  run = 0;
  last = Math.max(0, scrollY);
  if (!mini) return;
  mini = false;
  root.classList.remove('nf-mini');
}
const room = () => { max = Math.max(0, root.scrollHeight - innerHeight); };

// La tastiera di solito copre la barra da sola. Nei browser dentro le app Android invece accorcia la finestra, e la barra salirebbe sopra i tasti
// togliendo posto a quello che si scrive: lì sparisce e la scheda coi pulsanti prende il suo posto. Nella Home no: alla barra dei testi pensa
// dock.js, che per sapere dove finisce la pagina misura questa barra
let tall = 0, across = 0;
const TOUCH = matchMedia('(pointer: coarse)'), WRITE = 'textarea, input:not([type="range"]):not([type="checkbox"]):not([type="radio"]):not([type="file"])';
function keys() {
  if (innerWidth !== across) { across = innerWidth; tall = 0; }
  tall = Math.max(tall, innerHeight);
  const a = document.activeElement, on = phone() && TOUCH.matches && tall - innerHeight > 120 && !!a && a.matches(WRITE) && !$('.home-q');
  if (on && !root.classList.contains('nf-keys')) barFull();
  root.classList.toggle('nf-keys', on);
}

export function initBar() {
  const tb = $('#tb'), mact = $('#mact');
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { room(); keys(); });
  addEventListener('focusin', keys);
  addEventListener('focusout', () => setTimeout(keys, 400));   // chiudendosi, la tastiera allunga la finestra da sé: questo serve se non lo fa
  if (window.ResizeObserver) {
    new ResizeObserver(room).observe(document.body);
    // la scheda con Genera cambia altezza da una pagina all'altra: chi le sta sopra (il voto, l'avviso dell'app) legge da qui quanto salire
    // al fotogramma dopo: la misura sposta altri pezzi osservati, e Safari altrimenti segna un errore in console
    new ResizeObserver(() => requestAnimationFrame(() => root.style.setProperty('--mact', (mact.offsetHeight ? mact.offsetHeight + 8 : 0) + 'px'))).observe(mact);
  }
  room();
  keys();
  tb.addEventListener('focusin', (e) => { if (tabbed(e.target)) barFull(); });   // da tastiera le scritte servono
  tb.addEventListener('touchstart', () => {}, { passive: true });   // Safari accende :active solo dove qualcuno ascolta il tocco
}
