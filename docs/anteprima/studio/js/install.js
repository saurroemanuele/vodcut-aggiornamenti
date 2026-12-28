// NoonFrame Studio · l'app sul telefono: Studio si aggiunge alla
// schermata Home e si apre a tutto schermo, senza store. Dal computer si apre una finestra col codice da inquadrare (noonframe.com/app); dal telefono
// il pulsante «Installa» dove il browser lo permette (Android), altrimenti i due passi da fare a mano (iPhone). I manifest li scrive build.py
// (docs/studio/app/<lingua>.webmanifest). Niente service worker: per installare non serve più.
import { t, $, el, toast, emit } from './core.js';
import { esc, ic, phone, RM } from './ui.js';
import { IN_APP, signedIn, preview, framed } from './session.js';
import { openModal, closeModal } from './modals.js';

const UA = navigator.userAgent || '', DIR = '/studio/app/', SHORT = 'noonframe.com/app';
const IOS = /iPhone|iPod|iPad/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1);   // l'iPad si presenta come un Mac
const DROID = /Android/i.test(UA);
// già aperta come app: la voce non serve
export const asApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

let ask = null, sheet = null, shut = null;   // ask: la richiesta di installazione del browser (Chrome, Edge, Samsung); sheet e shut: come aprire e chiudere il foglio del telefono
const step = (n, icon, main, small) => `<li><span class="ga-n">${ic(icon, 20, 1.7)}</span><span><b>${main}</b>${small ? `<small>${esc(small)}</small>` : ''}</span></li>`;
// nelle frasi il nome del pulsante da toccare sta fra [quadre]: diventa bianco
const mark = (s) => esc(s).replace(/\[([^\]]+)\]/g, '<em>$1</em>');
function phoneHtml() {
  const head = `<div class="ga-id"><img src="${DIR}icona-180.png" width="56" height="56" alt=""><span><b>NoonFrame Studio</b><small>noonframe.com</small></span></div>`;
  if (IN_APP) return `${head}<p class="ga-p">${esc(t('app.inapp'))}</p><button type="button" class="ga-go" data-act="app-copy">${esc(t('auth.copy'))}</button>`;
  if (ask) return `${head}<button type="button" class="ga-go" data-act="app-go">${esc(t('app.go'))}</button>`;
  return `${head}<ol class="ga-st">${IOS
    ? step(1, 'g-share', mark(t('app.ios.1')), t('app.ios.1s')) + step(2, 'g-add', mark(t('app.ios.2')))
    : step(1, 'g-menu', mark(t('app.and.1'))) + step(2, 'g-add', mark(t('app.and.2')))}</ol>`;
}
const deskHtml = () => `<div class="ga-tx"><h2 class="auth-t" id="ga-t">${esc(t('app.t'))}</h2><p class="ga-p">${esc(t('app.s'))}</p>
      <div class="ga-qr"><img src="${DIR}qr.svg" width="132" height="132" alt="${esc(t('app.qr', { u: SHORT }))}"></div><span class="ga-u">${SHORT}</span></div>
    <div class="ga-ph" aria-hidden="true"><span class="ga-tel"><img src="${DIR}telefono.jpg" alt=""></span></div>`;

export function openApp(from) {
  if (asApp()) return;
  if (IOS || DROID) never();   // chi ha visto come si fa non ha più bisogno dell'avviso
  if (phone()) { sheet(t('app.menu'), `<div class="ga-sh">${phoneHtml()}</div>`, from); return; }
  const hand = IOS || DROID, b = $('#ga-b');   // un tablet: gli stessi passi del telefono, nella finestra
  b.classList.toggle('one', hand);
  $('.ga-c', b).innerHTML = hand ? `<div class="ga-tx"><h2 class="auth-t" id="ga-t">${esc(t('app.menu'))}</h2>${phoneHtml()}</div>` : deskHtml();
  openModal('getapp');
}
// la richiesta del browser è arrivata (o è stata usata) mentre il foglio era aperto: si aggiorna
function redraw() { const b = $('.ga-sh') || $('#ga-b.one .ga-tx'); if (b && b.offsetParent) b.innerHTML = (b.classList.contains('ga-sh') ? '' : `<h2 class="auth-t" id="ga-t">${esc(t('app.menu'))}</h2>`) + phoneHtml(); }
export async function appClick(a) {
  if (a === 'app-copy') {
    try { await navigator.clipboard.writeText('https://' + SHORT); toast(t('auth.copied')); } catch (e) { prompt('', 'https://' + SHORT); }
    return;
  }
  const e = ask;
  if (!e) return;
  ask = null;
  let r = null;
  try { e.prompt(); r = await e.userChoice; } catch (x) { /* già usata: restano i passi a mano */ }
  if (r && r.outcome === 'accepted') { shut(false); closeModal('getapp'); return; }   // «L’app è sul telefono» lo dice appinstalled
  redraw();
}
// ------------------------------------------------------------ l'avviso «NoonFrame sulla schermata Home»
// Sul telefono esce da solo, con calma: qualche secondo dopo la scelta sui cookie e solo quando non c'è altro aperto. Chiuso, o lasciato lì, torna dopo
// una settimana e al massimo tre volte in tutto. Con «Non mostrarlo più», con i passi aperti o con l'app installata non torna.
// Esce solo dove la pagina resta visibile: con quello che ha sotto copre al massimo metà schermo (ROOM; su un iPhone con le barre di Safari aperte, alto
// 660, nella Home sta al 48%), e meno dove c'è il pulsante fisso e si compila (FORM); se no aspetta un'altra pagina o uno schermo più alto, e aspettare
// non conta fra le volte.
// Memoria tecnica, solo in questo browser: nf.app = { n: volte che è uscito, t: l'ultima, off: 1 se non deve più uscire }
const MEM = 'nf.app', TIMES = 3, WEEK = 7 * 864e5, STAY = 25000, ROOM = .5, FORM = .38;
const SHOW = /[?&]avviso=app\b/.test(location.search);   // per rivederlo: ?avviso=app lo fa uscire subito, senza contare le volte
const OPEN = '.modal:not([hidden]), .co-bg, .win.open, .ntf.open, .pop.open, .bpop:not([hidden]), .mnc:not([hidden]), .mnl:not([hidden]), .home-q.on, #nf-consenso';
const ELSE = '.sh-open, .cp-ed, [data-r="piani"], [data-r="creator"], [data-cp="one"], [data-cp="stile"]';   // fogli aperti, pagamento, candidatura, una clip sotto mano
const door = () => !signedIn() && /^(libreria|account)$/.test(document.body.dataset.r || '');   // da ospiti lì c'è solo «Accedi»
let note = null, soon = 0, bye = 0;
const recall = () => { try { return JSON.parse(localStorage.getItem(MEM)) || {}; } catch (e) { return { off: 1 }; } };   // senza memoria uscirebbe a ogni visita: allora mai
const keep = (x) => { try { localStorage.setItem(MEM, JSON.stringify(x)); return true; } catch (e) { return false; } };
const due = () => { const m = recall(); return SHOW || (!m.off && (m.n || 0) < TIMES && Math.abs(Date.now() - (m.t || 0)) > WEEK); };
// la finestra dei cookie (consenso.js) viene prima: finché aspetta una risposta l'avviso non c'è. Dove quella finestra manca si parte dal caricamento
function asking() {
  const c = window.NFConsenso;
  if (!c) return false;
  if (typeof c.attesa === 'boolean') return c.attesa;
  try { return !localStorage.getItem('nf.consenso'); } catch (e) { return false; }
}
function busy() {
  const a = document.activeElement;
  return document.visibilityState !== 'visible' || !phone() || asking() || !!document.querySelector(OPEN) || document.body.matches(ELSE) || door()
    || /\bnf(ob-open|-typing|-keys)\b/.test(document.documentElement.className) || !!(a && a.matches('input, textarea, select'));
}
// quanto copre: dal bordo di sopra dell'avviso al fondo dello schermo (sotto ha il pulsante fisso o la barra dei testi, e la barra in basso)
const fits = (n) => { const h = n.offsetHeight; return h > 0 && h + parseFloat(getComputedStyle(n).bottom) <= innerHeight * ($('#mact').offsetHeight ? FORM : ROOM); };
// le due azioni su una riga; dove non ci stanno (schermi strettissimi, scritte ingrandite) la seconda va sotto, al centro
function rows(n) { const b = $('.ahs-b', n), [go, no] = b.children; b.classList.remove('giu'); b.classList.toggle('giu', no.offsetTop > go.offsetTop); }
// mentre è fuori segue la pagina: dove non c'è più posto si fa da parte, e torna se il posto c'è di nuovo
function place() {
  if (!note) return;
  rows(note);
  const ok = !door() && fits(note);
  note.classList.toggle('on', ok);
  note.inert = !ok;
}
function plan(ms) { clearTimeout(soon); soon = setTimeout(tryNote, ms); }
function tryNote() {
  if (note || !due() || asApp()) return;
  if (document.querySelector('.fbk')) return;   // c'è già la domanda sul voto: per questa visita basta quella
  if (busy()) { plan(4000); return; }
  const n = el('section', { class: 'ahs', role: 'region', 'aria-labelledby': 'ahs-t', onclick: onNote, onkeydown: (e) => { if (e.key === 'Escape') { e.stopPropagation(); hideNote(true); } },
    html: `<img src="${DIR}icona-180.png" width="44" height="44" alt=""><p class="ahs-tx"><b id="ahs-t">${esc(t('app.hs.t'))}</b><span>${esc(t('app.hs.s'))}</span></p>
      <button type="button" class="ahs-x" data-n="x" aria-label="${esc(t('a11y.close'))}">${ic('x', 14, 2)}</button>
      <div class="ahs-b"><button type="button" class="ahs-go" data-n="go">${goTxt()}</button><button type="button" class="ahs-no" data-n="no">${esc(t('app.hs.no'))}</button></div>` });
  $('#tb').before(n);
  rows(n);
  const ok = fits(n);   // le misure servono anche a disegnare la posizione di partenza: entra salendo
  if (!ok || (!SHOW && !keep({ n: (recall().n || 0) + 1, t: Date.now() }))) { n.remove(); if (!ok) plan(4000); return; }
  note = n;
  note.classList.add('on');
  stay();
}
const goTxt = () => esc(t(ask ? 'app.hs.add' : 'app.hs.how'));   // «Aggiungi» solo dove il browser sa farlo da solo
function stay() { clearTimeout(bye); bye = setTimeout(() => { if (note && (document.visibilityState !== 'visible' || note.contains(document.activeElement))) stay(); else hideNote(); }, STAY); }
function hideNote(byKey) {
  const c = note;
  if (!c) return;
  note = null;
  clearTimeout(bye);
  if (byKey && c.contains(document.activeElement)) { const b = $('#tb [aria-current], #tb [data-tab]'); if (b) b.focus({ preventScroll: true }); }
  c.classList.remove('on');
  setTimeout(() => c.remove(), RM() ? 0 : 280);
}
function never() { keep({ off: 1 }); hideNote(); }
function onNote(e) {
  const b = e.target.closest('[data-n]'), a = b && b.dataset.n;
  if (!a) return;
  if (a === 'no') keep({ off: 1 });
  else if (a === 'go') { if (ask) appClick('app-go'); else openApp(); }
  hideNote(e.detail === 0);
}
function initNote() {
  if (!(IOS || DROID) || IN_APP || preview() || framed() || Math.min(screen.width, screen.height) > 760) return;
  document.addEventListener('nf-consenso', () => { if (!note) plan(7000); });
  // cambia pagina, l'altezza dello schermo o quella di ciò che gli sta sotto (--mact, --nf-dock: stanno nello stile di <html>)
  addEventListener('resize', place);
  const look = new MutationObserver(place);
  look.observe(document.body, { attributes: true, attributeFilter: ['data-r', 'data-cp'] });
  look.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] });
  // con l'account aperto si lascia prima il posto alla domanda sul voto, che esce a 7 secondi (feedback.js)
  plan(SHOW ? 900 : signedIn() ? 12000 : 7000);
}

export function initApp(openSheet, closeSheet) {
  sheet = openSheet; shut = closeSheet;
  // nella finestra (tablet) i clic non passano dal gestore di Studio, che si ferma sulle finestre
  $('#getapp').addEventListener('click', (e) => { const b = e.target.closest('[data-act^="app-"]'); if (b) appClick(b.dataset.act); });
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); ask = e; redraw(); if (note) { $('.ahs-go', note).textContent = t('app.hs.add'); place(); } });
  addEventListener('appinstalled', () => { ask = null; never(); closeSheet(false); closeModal('getapp'); toast(t('app.ok')); });
  // aperta come app o chiusa: la barra si ridisegna con o senza la voce
  matchMedia('(display-mode: standalone)').addEventListener('change', () => emit('app'));
  initNote();
}
