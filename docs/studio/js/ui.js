// NoonFrame Studio · pezzi comuni della proposta 36: icone a due toni, video che girano, loghi dei modelli, foto profilo.
// Qui non ci sono frasi: i testi passano tutti da t() (core.js).
import { CFG, t, el, nfmt, reducedMotion, saveData, cdn } from './core.js';

export const M = '/studio/media/';
export const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (n) => nfmt(n);
// Privacy, Termini e Cookie in una riga piccola (menu dell'account; nelle pagine c'è il piede, footer.js); «Cookie» riapre la finestra dei cookie (docs/consenso.js)
export const cookieA = () => `<a href="${esc(CFG.links.privacy)}#cookie" data-cookie title="${esc(t('foot.cookie.t'))}">${esc(t('foot.cookie'))}</a>`;
export const legalHtml = () => `<p class="lgl">${['privacy', 'terms'].map((k) => `<a href="${esc(CFG.links[k])}" target="_blank" rel="noopener">${esc(t('foot.' + k))}</a>`).join('')}${cookieA()}</p>`;
export const RM = () => reducedMotion();
export const MQ = matchMedia('(max-width: 760px)');
export const phone = () => MQ.matches;
// la parte di finestra che si vede davvero: con la tastiera del telefono o del tablet aperta finisce sopra i tasti (ingrandita con le dita, non conta)
export const viewY = () => { const v = window.visualViewport; return v && (v.scale < 1.05 || innerHeight - v.height * v.scale > 40) ? { top: Math.max(0, v.offsetTop), bottom: Math.min(innerHeight, v.offsetTop + v.height) } : { top: 0, bottom: innerHeight }; };
export const MAC = /Mac|iPhone|iPad/.test(navigator.platform || '');
// Safari su iPhone non manda il clic quando si tocca un punto della pagina dove non c'è niente da premere: chi si chiude «toccando fuori» (menu,
// notifiche, impostazioni della barra) ascolta anche questo. Solo col dito e se non si è mosso; dove il clic arriva, chiudere due volte non cambia niente
export function onEmptyTap(fn) {
  let at = null;
  document.addEventListener('pointerdown', (e) => { at = e.pointerType === 'mouse' || !e.target.closest || e.target.closest('button, a, input, textarea, select, label, [role="slider"], [role="option"]') ? null : [e.clientX, e.clientY]; }, true);
  document.addEventListener('pointercancel', () => { at = null; }, true);
  document.addEventListener('pointerup', (e) => { const p = at; at = null; if (p && Math.hypot(e.clientX - p[0], e.clientY - p[1]) < 10) fn(e.target); }, true);
}

/* Il cerchio del fuoco è per chi usa la tastiera, ma Safari lo disegna anche quando è la pagina a rimettere il fuoco dopo un tocco o un clic: chiuso «Crea»
   restava acceso intorno al pulsante. Finché si tocca o si clicca, html.nf-tch lo spegne (studio.css); nei campi di testo resta, come negli altri browser */
const HT = document.documentElement, FIELD = 'input, textarea, select, [contenteditable]';
if (matchMedia('(pointer: coarse)').matches) HT.classList.add('nf-tch');
addEventListener('pointerdown', () => HT.classList.add('nf-tch'), true);
addEventListener('keydown', (e) => {
  if (/^(Tab|Escape|Arrow|Home$|End$|Page)/.test(e.key) || (/^(Enter| )$/.test(e.key) && (e.ctrlKey || e.metaKey || !(e.target.matches && e.target.matches(FIELD))))) HT.classList.remove('nf-tch');
}, true);
// tenendo premuto Invio un pulsante si preme una volta sola (alcuni costano crediti)
addEventListener('keydown', (e) => { if (e.repeat && e.key === 'Enter' && e.target.closest && e.target.closest('button, a')) e.preventDefault(); }, true);
export const tabbed = (el) => el.matches(':focus-visible') && (el.matches(FIELD) || !HT.classList.contains('nf-tch'));   // ci si è arrivati con la tastiera

// Chi lavora in un pezzo di pagina che si ridisegna non perde il posto. hold() si chiama prima di riscriverlo e torna la funzione che rimette il fuoco (e il
// cursore, nei campi) sullo stesso comando: si chiama quando i comandi nuovi sono pronti, e dice se il fuoco era lì dentro. Con near, se quel comando non
// c'è più, il fuoco va a quello che ne ha preso il posto
const attr = (k, v) => `[data-${k}="${CSS.escape(v)}"]`;
function nameOf(f) {
  if (f.id) return '#' + CSS.escape(f.id);
  const d = f.dataset, s = f.closest('[data-seg]'), k = ['dd', 'bar', 'sel'].find((x) => d[x]);
  if (s && d.v != null) return attr('seg', s.dataset.seg) + ' ' + attr('v', d.v);
  if (k) return attr(k, d[k]);
  if (d.act) return attr('act', d.act) + ['id', 'v', 'n', 'h', 'i'].map((x) => (d[x] == null ? '' : attr(x, d[x]))).join('');
  return f.getAttribute('href') ? `a[href="${CSS.escape(f.getAttribute('href'))}"]` : '';
}
export function hold(b) {
  const a = document.activeElement, f = a !== b && b.contains(a) ? a : null;
  if (!f) return () => false;
  const all = (q) => (q ? [...b.querySelectorAll(q)] : []), key = nameOf(f), kin = f.localName + (f.classList[0] ? '.' + CSS.escape(f.classList[0]) : '');
  const i = all(key).indexOf(f), j = all(kin).indexOf(f), pos = f.selectionStart != null ? [f.selectionStart, f.selectionEnd] : null;
  return (near) => {
    const l = all(key), n = l[i] || l[0] || (near ? all(kin)[j] : null);
    if (n && !n.disabled && n !== document.activeElement) { n.focus({ preventScroll: true }); if (pos && n.setSelectionRange) try { n.setSelectionRange(...pos); } catch (e) { /* campo senza selezione */ } }
    return true;
  };
}
export function rewrite(b, html) { const back = hold(b); b.innerHTML = html; return back; }
// Un pulsante spento mentre si aspetta il server perde il fuoco: riacceso lo riprende, ma solo se intanto non si è premuto né toccato niente. Chi scorre con
// la barra spaziatrice non deve ritrovarsi su «Genera»
let moves = 0;
for (const k of ['keydown', 'pointerdown']) addEventListener(k, () => { moves++; }, true);
export const still = () => { const n = moves; return () => n === moves && document.activeElement === document.body; };
export function pause(b) {
  const idle = b && b === document.activeElement ? still() : null;
  if (b) b.disabled = true;
  return () => { if (b) b.disabled = false; if (idle && idle()) b.focus({ preventScroll: true }); };
}

/* «Indietro» sul telefono (il tasto o il gesto) chiude quello che sta sopra la pagina, non la pagina: finché c'è qualcosa di aperto la cronologia ha un
   passo in più (nfov). Chiudendo in un altro modo il passo si toglie; se intanto si è andati altrove resta lì, e tornandoci sopra lo si salta */
export const isUp = (id) => { const m = document.getElementById(id); return !!m && !m.hidden && !m.classList.contains('out'); };
const OVER = [], held = () => !!(history.state && history.state.nfov), over = () => OVER.find(([up]) => up());
let was = held(), off = -1e4, then = null;   // was: si stava su quel passo; off: quando si è chiesto di toglierlo; then: cosa fare appena è tolto
const leaving = () => performance.now() - off < 1200;
const leave = () => { if (!leaving()) { off = performance.now(); history.back(); } };
export const backShuts = (...l) => { OVER.push(...l); };   // [è aperto?, chiudilo], da quello più in alto
// 'manual': tolto il passo la pagina resta dov'è. Intanto può essersi spostata («Rifai» la porta in cima, sotto le notifiche si scorre) e il browser la rimetterebbe dov'era
export function stepIn() {
  if (!phone() || held()) return;
  const s = { ...history.state, nfov: 1 }, same = s.nfplans && !isUp('plans');   // dalla finestra dei piani all'accesso: il passo resta uno
  if (same) delete s.nfplans;
  try { history.scrollRestoration = 'manual'; history[same ? 'replaceState' : 'pushState'](s, ''); was = true; } catch (e) { /* si torna indietro come prima */ }
}
export function stepOut() { setTimeout(() => { if (held() && !over()) leave(); }); }
export const spare = () => held() && !over();                                      // il passo è di qualcosa appena chiuso: chi ne vuole uno suo lo riusa
export const stepFree = (fn) => { if (held() && leaving()) then = fn; else fn(); };   // lo si sta togliendo: chi ne vuole uno suo aspetta
// una voce del foglio porta altrove: la pagina nuova prende il posto del passo, così «indietro» torna dritto a quella di prima
export function stepTo(h) {
  if (!held() || h === location.hash) return false;
  history.replaceState(null, '', h);
  setTimeout(() => dispatchEvent(new HashChangeEvent('hashchange')));
  return true;
}
// prima di mettere una pagina al posto di questa il passo va tolto, se no quella di prima resterebbe sotto
export function stepOff(fn) {
  if (!held()) return false;
  then = fn;
  leave();
  setTimeout(() => { if (then !== fn) return; then = null; history.replaceState(null, ''); fn(); }, 900);   // il browser non è tornato indietro
  return true;
}
// si cambia pagina davvero (un'altra lingua): prima via il passo, se no toglierlo dopo fermerebbe il cambio
export const goTo = (url) => { const go = () => { location.href = url; }; if (!stepOff(go)) go(); };
addEventListener('popstate', () => {
  const mine = leaving(), had = was, f = then, o = over(), y = scrollY;
  was = held(); off = -1e4; then = null;
  if (!was) setTimeout(() => {
    if (held()) return;
    history.scrollRestoration = 'auto';
    // dopo un «indietro» Chrome si segna dov'è la pagina solo se si muove: se no la volta dopo rimetteva il punto di prima
    if (had && scrollY === y) for (const to of [y ? y - 1 : 1, y]) scrollTo({ top: to, behavior: 'instant' });
  }, 400);
  if (f) f();
  else if (was) { if (!o) stepOut(); }
  else if (o && had) { if (mine) stepIn(); else { o[1](); if (over()) stepIn(); } }
});
// pagina ricaricata con qualcosa di aperto (un foglio, i piani, il pagamento, un foglio del Clipping): ognuno aveva il suo passo e adesso non c'è più
const left = () => ['nfov', 'nfplans', 'nfpay', 'cpSheet'].filter((k) => history.state && history.state[k]).length;
if (left()) addEventListener('load', () => setTimeout(() => { const n = left() - (isUp('plans') ? 1 : 0); if (n > 0 && !over()) history.go(-n); }, 600));

/* icone morbide a due toni (dal prototipo 36) */
export const I = {
  // barra a sinistra: nostre, solo contorno, il riempimento .f si accende sulla voce scelta
  's-home': '<path class="f" d="M4.5 10.2 12 4.3l7.5 5.9v8.6c0 .9-.8 1.7-1.7 1.7h-3.3v-5a2.5 2.5 0 0 0-5 0v5H6.2c-.9 0-1.7-.8-1.7-1.7Z"/><path d="M4.5 10.2 12 4.3l7.5 5.9v8.6c0 .9-.8 1.7-1.7 1.7h-3.3v-5a2.5 2.5 0 0 0-5 0v5H6.2c-.9 0-1.7-.8-1.7-1.7Z"/>',
  's-lib': '<rect class="f" x="4" y="4" width="6.8" height="6.8" rx="2"/><rect x="4" y="4" width="6.8" height="6.8" rx="2"/><rect x="13.2" y="4" width="6.8" height="6.8" rx="2"/><rect x="4" y="13.2" width="6.8" height="6.8" rx="2"/><circle cx="16.6" cy="16.6" r="3.4"/>',
  's-trend': '<path class="f" d="M12 20.6c3.4 0 6-2.6 6-6 0-3.5-2.4-5.3-3.5-8.4-.3-.9-1.5-1-2-.2-.6 1-.9 2.2-.9 3.4-1-.5-1.8-1.5-2.1-2.6-.2-.6-1-.8-1.4-.3C6.8 8.2 6 10.5 6 13c0 4.4 2.6 7.6 6 7.6Z"/><path d="M12 20.6c3.4 0 6-2.6 6-6 0-3.5-2.4-5.3-3.5-8.4-.3-.9-1.5-1-2-.2-.6 1-.9 2.2-.9 3.4-1-.5-1.8-1.5-2.1-2.6-.2-.6-1-.8-1.4-.3C6.8 8.2 6 10.5 6 13c0 4.4 2.6 7.6 6 7.6Z"/><path d="M12 20.6c-1.5 0-2.6-1.2-2.6-2.7 0-1.5 1.2-2.5 2.6-3.9 1.4 1.4 2.6 2.4 2.6 3.9 0 1.5-1.1 2.7-2.6 2.7Z"/>',
  's-video': '<rect class="f" x="3" y="6" width="13" height="12" rx="3"/><rect x="3" y="6" width="13" height="12" rx="3"/><path d="m16 10.4 3.9-2.3c.5-.3 1.1.1 1.1.6v6.6c0 .6-.6.9-1.1.6L16 13.6"/>',
  's-img': '<rect class="f" x="3.5" y="4.5" width="17" height="15" rx="3.5"/><rect x="3.5" y="4.5" width="17" height="15" rx="3.5"/><circle cx="9" cy="9.8" r="1.6"/><path d="m4 16.8 4.2-3.9a1.6 1.6 0 0 1 2.2 0l5.9 5.6M12.6 15.2l1.9-1.8a1.6 1.6 0 0 1 2.2 0l3.6 3.3"/>',
  's-voce': '<rect class="f" x="8.8" y="3.5" width="6.4" height="11" rx="3.2"/><rect x="8.8" y="3.5" width="6.4" height="11" rx="3.2"/><path d="M5.8 11.4a6.2 6.2 0 0 0 12.4 0M12 17.6v2.9"/>',
  's-music': '<path d="M9 18V6.6c0-.5.3-.9.8-1l8.4-1.9c.6-.1 1.2.3 1.2 1V16M9 9.8l10.4-2.3"/><circle class="f" cx="6.6" cy="18" r="2.4"/><circle cx="6.6" cy="18" r="2.4"/><circle class="f" cx="17" cy="16" r="2.4"/><circle cx="17" cy="16" r="2.4"/>',
  's-sfx': '<path class="f" d="M4 9.6h2.8l4.1-3.5c.6-.5 1.6-.1 1.6.8v10.2c0 .8-1 1.3-1.6.8l-4.1-3.5H4c-.6 0-1-.4-1-1v-2.8c0-.6.4-1 1-1Z"/><path d="M4 9.6h2.8l4.1-3.5c.6-.5 1.6-.1 1.6.8v10.2c0 .8-1 1.3-1.6.8l-4.1-3.5H4c-.6 0-1-.4-1-1v-2.8c0-.6.4-1 1-1Z"/><path d="M16 9.3a4 4 0 0 1 0 5.4M18.6 6.9a7.4 7.4 0 0 1 0 10.2"/>',
  's-clip': '<circle class="f" cx="6.6" cy="7" r="2.6"/><circle cx="6.6" cy="7" r="2.6"/><circle class="f" cx="6.6" cy="17" r="2.6"/><circle cx="6.6" cy="17" r="2.6"/><path d="M8.8 8.5 20 17M8.8 15.5 20 7"/>',
  's-muovi': '<circle class="f" cx="14.6" cy="4.9" r="1.9"/><circle cx="14.6" cy="4.9" r="1.9"/><path d="m8.4 10 3.3-2.2a2 2 0 0 1 2.5.2l2.3 2.3 2.6.7"/><path d="m12.4 8.3-1.6 5.2 3.3 2.4-.9 4.6"/><path d="m10.8 13.5-2 3.4-3.6.4"/><path d="M3 9.6h3M2.4 12.8h3.4"/>',
  's-sost': '<circle class="f" cx="9.4" cy="8.8" r="3.3"/><circle cx="9.4" cy="8.8" r="3.3"/><path d="M3.6 19.6c.9-3 3-4.6 5.8-4.6 1.3 0 2.5.4 3.4 1"/><path d="M15.6 15a3.4 3.4 0 0 1 5.8-.6M21.6 12.4v2.2h-2.2M21.4 18.6a3.4 3.4 0 0 1-5.8.6M15.4 21.2V19h2.2"/>',
  's-mod': '<path d="M4.8 19.2 14.6 9.4"/><path class="f" d="m13.4 8.2 1.6-1.6a1.5 1.5 0 0 1 2.1 0l.3.3a1.5 1.5 0 0 1 0 2.1l-1.6 1.6Z"/><path d="m13.4 8.2 1.6-1.6a1.5 1.5 0 0 1 2.1 0l.3.3a1.5 1.5 0 0 1 0 2.1l-1.6 1.6Z"/><path d="M8.3 3.6v3M6.8 5.1h3M19 13.4v3M17.5 14.9h3M19.6 3.6v1.8M18.7 4.5h1.8"/>',
  's-mcp': '<path d="M4.6 11.4 11.4 4.6a2.9 2.9 0 0 1 4.1 4.1l-6.3 6.3"/><path d="m9.2 15 6.4-6.4a2.9 2.9 0 0 1 4.1 4.1l-6.6 6.6a.9.9 0 0 0 0 1.3l1.3 1.3"/>',
  // Agent (in arrivo): un fumetto con dentro il triangolo del video
  's-agent': '<path class="f" d="M5.4 5h13.2A2.4 2.4 0 0 1 21 7.4v7.4a2.4 2.4 0 0 1-2.4 2.4h-6L8.4 20.4v-3.2h-3A2.4 2.4 0 0 1 3 14.8V7.4A2.4 2.4 0 0 1 5.4 5Z"/><path d="M5.4 5h13.2A2.4 2.4 0 0 1 21 7.4v7.4a2.4 2.4 0 0 1-2.4 2.4h-6L8.4 20.4v-3.2h-3A2.4 2.4 0 0 1 3 14.8V7.4A2.4 2.4 0 0 1 5.4 5Z"/><path d="m10.5 8.7 4.3 2.4-4.3 2.4Z"/>',
  // l'app sul telefono (la linea in basso è quella per tornare alla schermata Home) e il programma Creator (una persona con la stella)
  's-app': '<rect class="f" x="6.4" y="3" width="11.2" height="18" rx="2.9"/><rect x="6.4" y="3" width="11.2" height="18" rx="2.9"/><path d="M10.4 17.9h3.2"/>',
  's-creator': '<g fill="currentColor" stroke="none"><circle cx="9.6" cy="7.4" r="4.4"/><path d="M1.9 20.2c.5-4.1 3.5-6.8 7.7-6.8 1 0 1.9.2 2.7.4-.5.9-.4 2 .4 2.8l.9.9-.3 1.9c-.1.5 0 1 .2 1.4H2.7c-.5 0-.9-.3-.8-.6Z"/><path class="st" d="m18.1 11.9 1.5 3 3.3.5-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.5Z"/></g>',
  's-panel': '<rect x="3.5" y="4.5" width="17" height="15" rx="3.2"/><path d="M9.6 4.5v15"/>',
  's-ig': '<rect x="3.4" y="3.4" width="17.2" height="17.2" rx="5.2"/><circle cx="12" cy="12" r="4.1"/><path d="M16.9 7.1h.01" stroke-width="2.2"/>',
  // «Crea» nella barra del telefono
  's-plus': '<circle class="f" cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="8.4"/><path d="M12 8.4v7.2M8.4 12h7.2"/>',
  // passi per mettere l'app sul telefono: Condividi, Aggiungi alla schermata Home, menu del browser (i segni che si vedono sul telefono)
  'g-share': '<path d="M12 14.6V3.6M8.2 7.2 12 3.4l3.8 3.8"/><path d="M8.4 10.2H7.2A2.2 2.2 0 0 0 5 12.4v6A2.2 2.2 0 0 0 7.2 20.6h9.6a2.2 2.2 0 0 0 2.2-2.2v-6a2.2 2.2 0 0 0-2.2-2.2h-1.2"/>',
  'g-add': '<rect x="4" y="4" width="16" height="16" rx="4.4"/><path d="M12 8.4v7.2M8.4 12h7.2"/>',
  'g-menu': '<path d="M12 5.6h.01M12 12h.01M12 18.4h.01" stroke-width="3"/>',
  home: '<path class="f" d="M5.6 10.3 12 5l6.4 5.3v7.5c0 1.3-1.1 2.4-2.4 2.4H8c-1.3 0-2.4-1.1-2.4-2.4Z"/><path d="M3.9 11.6 12 4.8l8.1 6.8"/><path d="M5.6 10.3v7.5c0 1.3 1.1 2.4 2.4 2.4h8c1.3 0 2.4-1.1 2.4-2.4v-7.5"/><path d="M10 20.2v-3.6a2 2 0 0 1 4 0v3.6"/>',
  lib: '<rect class="f" x="4" y="4" width="7" height="7" rx="2.6"/><rect class="f" x="13" y="13" width="7" height="7" rx="2.6"/><rect x="4" y="4" width="7" height="7" rx="2.6"/><rect x="13" y="4" width="7" height="7" rx="2.6"/><rect x="4" y="13" width="7" height="7" rx="2.6"/><rect x="13" y="13" width="7" height="7" rx="2.6"/>',
  user: '<circle class="f" cx="12" cy="8.6" r="3.6"/><circle cx="12" cy="8.6" r="3.6"/><path d="M5.2 19.6c1.2-2.9 3.8-4.5 6.8-4.5s5.6 1.6 6.8 4.5"/>',
  card: '<rect class="f" x="3.5" y="5.5" width="17" height="13" rx="3.2"/><rect x="3.5" y="5.5" width="17" height="13" rx="3.2"/><path d="M3.5 10h17M7.5 14.6h3"/>',
  logout: '<path class="f" d="M5 7.2C5 5.4 6.4 4 8.2 4H12v16H8.2C6.4 20 5 18.6 5 16.8Z"/><path d="M12 4H8.2C6.4 4 5 5.4 5 7.2v9.6C5 18.6 6.4 20 8.2 20H12"/><path d="M16 8.6 19.4 12 16 15.4M19.2 12H10.5"/>',
  crea: '<rect class="f" x="2.8" y="6.4" width="12.8" height="11.2" rx="3"/><rect x="2.8" y="6.4" width="12.8" height="11.2" rx="3"/><path d="m15.6 10.3 4.2-2.5c.6-.3 1.3.1 1.3.8v6.8c0 .7-.7 1.1-1.3.8l-4.2-2.5"/>',
  pen: '<path d="M4.8 19.2l.7-3.4 9.8-9.8a1.9 1.9 0 0 1 2.7 2.7l-9.8 9.8z"/><path d="m13.9 7.4 2.7 2.7"/>',
  foto: '<rect class="f" x="3.4" y="5" width="17.2" height="14" rx="3.4"/><rect x="3.4" y="5" width="17.2" height="14" rx="3.4"/><circle cx="9" cy="10.2" r="1.7"/><path d="m4.4 17.4 4.5-4.3 3.3 3 2.7-2.4 4.7 4.2"/>',
  voce: '<rect class="f" x="9" y="3.4" width="6" height="11.2" rx="3"/><rect x="9" y="3.4" width="6" height="11.2" rx="3"/><path d="M5.7 11.2a6.3 6.3 0 0 0 12.6 0M12 17.5v3M9.2 20.5h5.6"/>',
  sfx: '<path class="f" d="M3.2 10.6c0-.7.5-1.2 1.2-1.2h2.4l3.9-3.3c.6-.5 1.5-.1 1.5.7v10.4c0 .8-.9 1.2-1.5.7l-3.9-3.3H4.4c-.7 0-1.2-.5-1.2-1.2z"/><path d="M3.2 10.6c0-.7.5-1.2 1.2-1.2h2.4l3.9-3.3c.6-.5 1.5-.1 1.5.7v10.4c0 .8-.9 1.2-1.5.7l-3.9-3.3H4.4c-.7 0-1.2-.5-1.2-1.2z"/><path d="M15.4 9.3a3.8 3.8 0 0 1 0 5.4M18.2 6.6a7.6 7.6 0 0 1 0 10.8"/>',
  musica: '<circle class="f" cx="7.4" cy="17.4" r="2.7"/><circle cx="7.4" cy="17.4" r="2.7"/><circle class="f" cx="17.2" cy="15.4" r="2.7"/><circle cx="17.2" cy="15.4" r="2.7"/><path d="M10.1 17.4V6.7l9.8-2.3v11"/><path d="m10.1 9.7 9.8-2.3"/>',
  muovi: '<rect class="f" x="9.5" y="4.5" width="11" height="15" rx="3.4"/><rect x="9.5" y="4.5" width="11" height="15" rx="3.4"/><path d="M3.4 8.8h3M2.4 12h4M3.4 15.2h3"/>',
  sostituisci: '<circle class="f" cx="9" cy="10" r="3.2"/><circle cx="9" cy="10" r="3.2"/><path d="M3.6 19.6c1-2.8 3-4.3 5.4-4.3s4.4 1.5 5.4 4.3"/><path d="M15.6 6h5M19 4.3 20.6 6 19 7.7M20.6 11h-5M17.2 9.3 15.6 11l1.6 1.7"/>',
  modifica: '<rect class="f" x="3.4" y="5" width="15" height="13" rx="3.4"/><path d="M11.6 18H6.8c-1.9 0-3.4-1.5-3.4-3.4V8.4C3.4 6.5 4.9 5 6.8 5h8.2c1.9 0 3.4 1.5 3.4 3.4v1.4"/><path d="m13.8 20.2.5-2.7 5.2-5.2a1.55 1.55 0 0 1 2.2 2.2l-5.2 5.2Z"/>',
  clip: '<rect class="f" x="13" y="3.5" width="8.2" height="17" rx="2.9"/><path d="M13 17H5.4c-1.6 0-2.9-1.3-2.9-2.9V9.9C2.5 8.3 3.8 7 5.4 7H13"/><rect x="13" y="3.5" width="8.2" height="17" rx="2.9"/>',
  trend: '<path class="f" d="M4 19.5h16V8.4l-7 7-3.6-3.6L4 17.2Z"/><path d="m4 15.8 5.4-5.4 3.6 3.6 7-7"/><path d="M15.2 7H20v4.8"/>',
  mcp: '<path class="f" d="M7 10h10v2.4a5 5 0 0 1-10 0Z"/><path d="M7 10h10v2.4a5 5 0 0 1-10 0Z"/><path d="M9.6 10V5.4M14.4 10V5.4M12 17.4v2.8"/>',
  people: '<circle class="f" cx="9" cy="9" r="3.2"/><circle cx="9" cy="9" r="3.2"/><path d="M3.6 19c.9-2.7 2.9-4.1 5.4-4.1s4.5 1.4 5.4 4.1"/><path d="M15.3 6.2a3 3 0 0 1 0 5.6M17.4 14.9c1.5.6 2.5 1.9 3 4.1"/>',
  ext: '<path d="M9.6 6.6h7.8v7.8M17.1 6.9 7 17"/>',
  mail: '<rect class="f" x="3.5" y="5.5" width="17" height="13" rx="3.2"/><rect x="3.5" y="5.5" width="17" height="13" rx="3.2"/><path d="m4.6 7.8 7.4 5.3 7.4-5.3"/>',
  help: '<circle class="f" cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="8.4"/><path d="M9.8 9.7a2.3 2.3 0 0 1 4.4.8c0 1.6-2.2 2-2.2 3.5M12 16.8h.01"/>',
  office: '<rect class="f" x="5" y="4" width="10" height="16" rx="2.4"/><rect x="5" y="4" width="10" height="16" rx="2.4"/><path d="M15 9.5h2.6c1.3 0 2.4 1.1 2.4 2.4V20M8.5 8h3M8.5 11.6h3M8.5 15.2h3M3.5 20h17"/>',
  pause: '<path d="M9 6.5v11M15 6.5v11"/>',
  vol: '<path d="M4.5 9.6h2.9l4-3.4c.5-.4 1.1 0 1.1.6v10.4c0 .6-.6 1-1.1.6l-4-3.4H4.5a.9.9 0 0 1-.9-.9V10.5c0-.5.4-.9.9-.9Z"/><path d="M16 9.2a4 4 0 0 1 0 5.6M18.6 6.6a7.6 7.6 0 0 1 0 10.8"/>',
  mute: '<path d="M4.5 9.6h2.9l4-3.4c.5-.4 1.1 0 1.1.6v10.4c0 .6-.6 1-1.1.6l-4-3.4H4.5a.9.9 0 0 1-.9-.9V10.5c0-.5.4-.9.9-.9Z"/><path d="m16.2 9.6 4.8 4.8M21 9.6l-4.8 4.8"/>',
  shrink: '<path d="M9.5 4.5v5h-5M14.5 19.5v-5h5M4.5 4.5l5 5M19.5 19.5l-5-5"/>',
  copy: '<rect class="f" x="8.5" y="8.5" width="11" height="11" rx="2.8"/><rect x="8.5" y="8.5" width="11" height="11" rx="2.8"/><path d="M15.5 8.5V7.3c0-1.5-1.3-2.8-2.8-2.8H7.3c-1.5 0-2.8 1.3-2.8 2.8v5.4c0 1.5 1.3 2.8 2.8 2.8h1.2"/>',
  coin: '<circle class="f" cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="8.4"/><path d="M12 9.5 14.5 12 12 14.5 9.5 12Z" fill="currentColor" stroke-linejoin="round"/>',
  plus: '<path d="M12 5.8v12.4M5.8 12h12.4"/>',
  check: '<path d="m5.6 12.6 4.1 4.1 8.7-9.3"/>',
  chevr: '<path d="m10 7.6 4.4 4.4-4.4 4.4"/>',
  chevl: '<path d="M14 7.6 9.6 12l4.4 4.4"/>',
  expand: '<path d="M14.5 4.5h5v5M9.5 19.5h-5v-5M19.5 4.5l-5.6 5.6M4.5 19.5l5.6-5.6"/>',
  globe: '<circle class="f" cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="8.2"/><path d="M3.8 12h16.4M12 3.8c2.2 2.3 3.3 5 3.3 8.2s-1.1 5.9-3.3 8.2c-2.2-2.3-3.3-5-3.3-8.2s1.1-5.9 3.3-8.2Z"/>',
  x: '<path d="m7.2 7.2 9.6 9.6M16.8 7.2l-9.6 9.6"/>',
  bell: '<path d="M6.3 9.4a5.7 5.7 0 0 1 11.4 0c0 4.6 1.3 6.6 2.2 7.5a.5.5 0 0 1-.36.85H4.46a.5.5 0 0 1-.36-.85c.9-.9 2.2-2.9 2.2-7.5Z"/><path d="M10.3 20.6a1.9 1.9 0 0 0 3.4 0"/>',
  search: '<circle cx="11" cy="11" r="6.4"/><path d="m20 20-4.4-4.4"/>',
  chev: '<path d="m7.6 10 4.4 4.4 4.4-4.4"/>',
  arrow: '<path d="M5.2 12h13M13.6 7.2l4.8 4.8-4.8 4.8"/>',
  link: '<path d="M10.3 13.7a3.9 3.9 0 0 0 5.6.3l2.6-2.6a3.9 3.9 0 0 0-5.6-5.6l-1.2 1.2"/><path d="M13.7 10.3a3.9 3.9 0 0 0-5.6-.3l-2.6 2.6a3.9 3.9 0 0 0 5.6 5.6l1.2-1.2"/>',
  upload: '<path d="M12 15.6V7.4M8.6 10.6 12 7.2l3.4 3.4"/><path d="M5.5 15.2v1.4c0 1.6 1.3 2.9 2.9 2.9h7.2c1.6 0 2.9-1.3 2.9-2.9v-1.4"/>',
  info: '<circle class="f" cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="8.4"/><path d="M12 16v-4.4M12 8.4h.01"/>',
  alert: '<circle class="f" cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="8.4"/><path d="M12 7.8v4.8M12 15.9h.01"/>',
  stopc: '<circle cx="12" cy="12" r="8.4"/><path d="M8.8 12h6.4"/>',
  down: '<path d="M12 4.8v10.2M8 11.2l4 4 4-4"/><path d="M5.5 19.4h13"/>',
  list: '<path d="M9.6 7h9.4M9.6 12h9.4M9.6 17h9.4"/><circle cx="5.2" cy="7" r="1.2" fill="currentColor" stroke="none"/><circle cx="5.2" cy="12" r="1.2" fill="currentColor" stroke="none"/><circle cx="5.2" cy="17" r="1.2" fill="currentColor" stroke="none"/>',
  play: '<path class="f" d="M8.5 6.8v10.4c0 .8.9 1.3 1.6.8l7.6-5.2c.6-.4.6-1.2 0-1.6L10.1 6c-.7-.5-1.6 0-1.6.8Z"/><path d="M8.5 6.8v10.4c0 .8.9 1.3 1.6.8l7.6-5.2c.6-.4.6-1.2 0-1.6L10.1 6c-.7-.5-1.6 0-1.6.8Z"/>',
  trash: '<path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.9 12.2h9.2L17.5 7M10.3 10.8v5M13.7 10.8v5"/>',
  flag: '<path class="f" d="M5.5 4.8h11.2l-2 3.9 2 3.9H5.5Z"/><path d="M5.5 20.2V4.8h11.2l-2 3.9 2 3.9H5.5"/>',
  star: '<path class="f" d="m12 4.6 2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7Z"/><path d="m12 4.6 2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5-3.6-3.5 5-.7Z"/>',
  retry: '<path d="M5.2 12a6.8 6.8 0 0 1 11.9-4.5M18.8 12a6.8 6.8 0 0 1-11.9 4.5"/><path d="M17.6 4.2v3.6H14M6.4 19.8v-3.6H10"/>',
};
export const ic = (n, s = 16, w = 1.7) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n] || ''}</svg>`;
// video dimostrativo che gira da solo, senza audio (con «meno movimento» o «risparmio dati» resta l'immagine). `o` = {src, poster} di un
// file che sostituisce quello di docs/studio/media (grafiche delle schede rifatte dal pannello): senza copertina il primo fotogramma utile
export const vid = (name, auto, o) => {
  const src = o ? cdn(o.src) + (o.poster ? '' : '#t=1') : cdn(`${M}${name}.mp4`), poster = o ? o.poster || '' : `${M}${name}.jpg`;
  return `<video src="${esc(src)}"${poster ? ` poster="${esc(poster)}"` : ''} muted loop playsinline ${auto && !reducedMotion() && !saveData() ? 'autoplay preload="auto" data-ap' : `preload="${poster ? 'none' : 'metadata'}"`} aria-hidden="true" tabindex="-1"></video>`;
};
export const DSC = (s = 16) => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52.07.07 0 0 0-.08.04c-.21.38-.44.87-.61 1.25a18.27 18.27 0 0 0-5.49 0 12.6 12.6 0 0 0-.62-1.25.08.08 0 0 0-.08-.04 19.74 19.74 0 0 0-4.88 1.52.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06c0 .02.01.04.03.06a19.9 19.9 0 0 0 5.99 3.03.08.08 0 0 0 .08-.03c.46-.63.87-1.3 1.23-1.99a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.89.08.08 0 0 1-.01-.13l.37-.29a.07.07 0 0 1 .08-.01c3.93 1.79 8.18 1.79 12.06 0a.07.07 0 0 1 .08.01l.37.29a.08.08 0 0 1-.01.13c-.6.35-1.22.65-1.87.89a.08.08 0 0 0-.04.11c.36.7.77 1.36 1.22 1.99a.08.08 0 0 0 .09.03 19.84 19.84 0 0 0 6-3.03.08.08 0 0 0 .03-.06c.5-5.18-.84-9.67-3.55-13.66a.06.06 0 0 0-.03-.03zM8.02 15.33c-1.18 0-2.16-1.09-2.16-2.42s.96-2.42 2.16-2.42c1.21 0 2.18 1.1 2.16 2.42 0 1.33-.96 2.42-2.16 2.42zm7.97 0c-1.18 0-2.15-1.09-2.15-2.42s.95-2.42 2.15-2.42c1.21 0 2.18 1.1 2.16 2.42 0 1.33-.95 2.42-2.16 2.42z"/></svg>`;
export const LG = (k, s = 18) => `<svg class="lg" width="${s}" height="${s}" aria-hidden="true"><use href="#lg-${k}"/></svg>`;
export const GOOGLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z"/><path fill="#FBBC05" d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2L6.4 14z"/><path fill="#EA4335" d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 3.1 7.4L6.4 10c.8-2.3 3-4.1 5.6-4.1z"/></svg>';

/* loghi dei modelli: a una tinta, senza tessera. Dal nome del modello (id) e dall'azienda (maker) */
const LOGO_ID = [
  [/^happywan|^wan-/, 'wan'], [/^happy-horse/, 'happyhorse'], [/^seedance|^seedream|^seed-/, 'bytedance'], [/^flux/, 'flux'],
  [/^veo/, 'google'], [/^omni|^gemini/, 'gemini'], [/^nano-banana/, 'nanobanana'], [/^kling/, 'kling'], [/^hailuo/, 'hailuo'],
  [/^minimax|^recast/, 'minimax'], [/^ray/, 'luma'], [/^ltx/, 'lightricks'], [/^grok/, 'grok'], [/^pixverse/, 'pixverse'],
  [/^vidu/, 'vidu'], [/^ideogram/, 'ideogram'], [/^mai-/, 'microsoft'], [/^qwen/, 'qwen'], [/^krea/, 'krea'], [/^recraft/, 'recraft'],
  [/^muse/, 'meta'], [/^eleven/, 'elevenlabs'], [/^inworld/, 'inworld'],
];
const LOGO_MAKER = { Alibaba: 'wan', ByteDance: 'bytedance', 'Black Forest Labs': 'flux', Google: 'google', Kling: 'kling', MiniMax: 'minimax', Luma: 'luma',
  Lightricks: 'lightricks', xAI: 'grok', PixVerse: 'pixverse', Vidu: 'vidu', Meta: 'meta', ElevenLabs: 'elevenlabs', Ideogram: 'ideogram', Microsoft: 'microsoft',
  Krea: 'krea', Recraft: 'recraft', Inworld: 'inworld' };
const LOGO_IMG = { wan: M + 'wan.png', inworld: M + 'inworld-mono.png' };
export function logoKey(m) {
  const id = String((m && m.id) || '');
  const hit = LOGO_ID.find(([re]) => re.test(id));
  if (hit) return hit[1];
  return LOGO_MAKER[makerOf(m)] || '';
}
// nel listino un modello ha un pezzo di nome in italiano: si mostra quello vero. Flux 3 e 3.1 sono due modelli con lo stesso nome, uno per i video e uno per
// le immagini: in un elenco solo si devono distinguere
export const mname = (s) => String(s).replace(/ Dialoghi$/, ' Dialogue').replace(/^FLUX\.(\d(?:\.\d)?)( Fast)?$/, 'Flux $1$2 Image').replace(/^FLUX\.(?=\d)/, 'Flux ');
export const makerOf = (m) => String((m && m.params && m.params.info && m.params.info.maker) || '');
export function mlogo(m) {
  const k = typeof m === 'string' ? m : logoKey(m);
  if (!k) return `<span class="wm">${ic('crea', 15)}</span>`;
  return `<span class="wm">${LOGO_IMG[k] ? `<img src="${LOGO_IMG[k]}" alt="">` : `<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#ml-${k}"/></svg>`}</span>`;
}

/* foto profilo: la foto se c'è (senza mandare l'indirizzo della pagina a Google), altrimenti le iniziali */
export function initials(u) {
  const s = (u && (u.name || u.email)) || '';
  const p = s.replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean);
  return ((p[0] || '')[0] || '').toUpperCase() + ((p[1] || '')[0] || '').toUpperCase();
}
export function avIn(u) {
  const x = el('span', { class: 'av-in' });
  x.textContent = initials(u);
  if (u && u.avatar) {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = () => { x.style.backgroundImage = `url("${u.avatar}")`; x.textContent = ''; };
    img.src = u.avatar;
  }
  return x;
}
// la stessa cosa come HTML, per le parti scritte con le stringhe: la foto la mette paintAvatars() dopo
export const avHtml = (u) => `<span class="av" data-av="1">${esc(initials(u))}</span>`;
export function paintAvatars(u, root = document) {
  if (!u || !u.avatar) return;
  root.querySelectorAll('[data-av]').forEach((x) => {
    if (x.dataset.done === u.avatar) return;
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = () => { x.style.backgroundImage = `url("${u.avatar}")`; x.style.backgroundSize = 'cover'; x.style.backgroundPosition = 'center'; x.textContent = ''; x.dataset.done = u.avatar; };
    img.src = u.avatar;
  });
}
