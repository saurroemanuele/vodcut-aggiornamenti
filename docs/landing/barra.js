// NoonFrame · pagina d'ingresso: la barra. Sta ferma in basso e sono le scene a passarle sotto: in cima e in fondo alla pagina è piena, scorrendo resta
// in una riga. Si scrive un'idea e si sceglie il modello, oppure si incolla il link di un video: con un clic si passa da una cosa all'altra e quello che
// era scritto resta. «Genera» e «Crea le clip» portano in Studio con tutto già al suo posto (docs/studio/js/arrivo.js): qui non parte e non si paga niente.
// Quello che succede qui lo sanno le altre parti dall'evento «barra» (il bus di core.js): la barra non conosce nessuna scena.
import { CFG, t, $, $$, emit, reducedMotion } from '../studio/js/core.js';
import { esc, mlogo, fmt } from '../studio/js/ui.js';
import { hit } from '../studio/js/session.js';
import { readLink } from '../studio/js/clip-link.js';
import { pack, unpack } from '../studio/js/pacco.js';
import { clipHour, ytHour } from '../studio/js/data.js';
import { openMenu, closeMenu } from './menu.js';
import { NAME } from './pezzi.js';
import { TEL, FINE } from './base.js';

const PMAX = 5000;                                   // la frase più lunga che un modello accetta
const SOUND = ['voce', 'musica', 'sfx'];
const TYPE = (x) => (x === 'crea' ? 'video' : x === 'foto' ? 'foto' : 'audio');
// mode: crea o clip; type: video, foto o audio, e per l'audio sound; m: il modello scelto di ogni strumento; mine: la persona ha scelto o scritto qualcosa,
// da lì niente cambia più da solo
export const S = { mode: 'crea', type: 'video', sound: 'voce', text: '', link: '', mine: false, m: {} };
export const tool = () => (S.type === 'video' ? 'crea' : S.type === 'foto' ? 'foto' : S.sound);

const DOCK = $('#barra'), BAR = $('.bar', DOCK), MINI = $('.mini', DOCK), P = $('#frase'), V = $('#link'), USE = $('#usa'), SAY = $('#avv'), MOD = $('#mod');
const field = () => (S.mode === 'clip' ? V : P);
const DESC = P.placeholder;                          // «Descrivi quello che vuoi creare»
let MS = [], NEW = [], full = '', brief = '', going = false, slow = 0;

export function mine() { if (S.mine) return; S.mine = true; emit('barra', 'mio'); }

// ------------------------------------------------------------ verso Studio
// il codice di un creator che non è salvato sul dispositivo viaggia nell'indirizzo (docs/consenso.js)
function studio(h) {
  const u = new URL(CFG.links.studio, location.href), CK = window.NFConsenso;
  u.hash = h;
  return CK ? CK.codice.porta(u.href) : u.href;
}
// chi comincia a scrivere fra poco apre Studio: la pagina si prende prima
function warm() { if (!$('link[rel="prefetch"]')) document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: CFG.links.studio })); }
function go(h) {
  going = true;
  // chi preme lo vede subito, dalla barra piena e da quella in una riga
  for (const s of [$(S.mode === 'clip' ? '#p-clip .via span' : '#p-crea .via span', BAR), $('.mini-t span', MINI)]) { s.dataset.was = s.textContent; s.textContent = t(TEL.matches && (S.mode === 'crea' || MINI.contains(s)) ? 'lp.b.apro1' : 'lp.b.apro'); }
  keep();
  clearTimeout(slow);
  slow = setTimeout(back, 8000);   // Studio non è arrivato (rete lenta, Stop): si può riprovare
  location.href = studio(h);
}
// tornando da Studio la barra è di nuovo pronta, con quello che c'era scritto
function back() {
  going = false;
  clearTimeout(slow);
  for (const s of $$('[data-was]', DOCK)) { s.textContent = s.dataset.was; delete s.dataset.was; }
  if (P.value !== S.text) setText(P.value, true);
  if (V.value.trim() !== S.link) linkSeen();
  paintMini();
}
// quello che si è scelto e scritto resta con la pagina: nella cronologia del browser quando si va e si torna, in fondo all'indirizzo quando si cambia
// lingua. Sul dispositivo non si salva niente
const VMAX = 600;                                    // il link di un video
let saveT = 0;
const snap = () => ({ o: S.mode, x: tool(), m: S.m, p: P.value.slice(0, PMAX), v: V.value.slice(0, VMAX) });
const touched = () => S.mine || S.mode === 'clip' || !!V.value;
function keep() { clearTimeout(saveT); if (touched()) try { history.replaceState({ ...history.state, nfb: snap() }, ''); } catch (e) { /* si riparte da capo */ } }
function soon() { clearTimeout(saveT); saveT = setTimeout(keep, 600); }
export const carry = () => (touched() ? '#b=' + pack(snap()) : '');
export function bring() {   // si prende solo quello che si riconosce: un indirizzo può averlo preparato chiunque
  const h = location.hash.startsWith('#b='), z = h ? unpack(location.hash.slice(3)) : (history.state || {}).nfb;
  if (h) history.replaceState(history.state, '', location.pathname + location.search);
  if (!z || typeof z !== 'object') return;
  const str = (v, n) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, n) : '');
  for (const x of ['crea', 'foto', ...SOUND]) { const id = (z.m || {})[x]; if (MS.some((m) => m.t === x && m.id === id)) S.m[x] = id; }
  if (z.x === 'crea' || z.x === 'foto' || SOUND.includes(z.x)) setTool(z.x);
  P.value = str(z.p, PMAX);
  if (P.value) setText(P.value, true); else mine();
  V.value = str(z.v, VMAX).trim();
  if (V.value) linkSeen();
  setMode(z.o === 'clip' ? 'clip' : 'crea');
}

// ------------------------------------------------------------ modelli
const of = (x) => MS.filter((m) => m.t === x);
export const model = () => { const l = of(tool()); return l.find((m) => m.id === S.m[tool()]) || l[0] || null; };
const price = ([n, u]) => t('s.p.' + (u === 's' && n === 1 ? 's1' : u), { n: fmt(n) });
// voce e musica hanno un prezzo lungo da dire («crediti ogni 1.000 caratteri»): se è lo stesso per tutti si dice una volta, nel titolo del gruppo
const line = (m, bare) => ({ v: m.id, html: `${mlogo(m.l)}<span class="mnu-n">${esc(m.n)}</span><span class="mnu-p num">${esc(bare ? fmt(m.p[0]) : price(m.p))}</span>` });
function family(x, l) {
  const u = l.length ? l[0].p[1] : '', one = (u === 'k' || u === 'min') && l.every((m) => m.p[1] === u);
  return { t: esc(t(NAME[x]) + (one ? ' · ' + t('s.p.' + u, { n: '' }).trim() : '')), l: l.map((m) => line(m, one)) };
}
// le voci del menu: prima i modelli nuovi della vetrina, poi tutti gli altri. ok: quali vanno bene
export function groupsOf(x, ok = () => true) {
  const l = of(x).filter(ok), fresh = NEW.map((id) => l.find((m) => m.id === id)).filter(Boolean);
  return fresh.length ? [{ t: esc(t('lp.b.nuovi')), l: fresh.map((m) => line(m)) }, { t: esc(t('s.all')), l: l.filter((m) => !fresh.includes(m)).map((m) => line(m)) }] : [family(x, l)];
}
// un pulsante con dentro il modello scelto; la freccia in fondo resta la sua
export function face(b, m) {
  const k = [m.id, m.n, m.l].join('|');
  if (b.dataset.m === k) return;
  b.dataset.m = k;
  b.innerHTML = `${mlogo(m.l)}<span class="mod-n">${esc(m.n)}</span>${b.lastElementChild.outerHTML}`;
  b.setAttribute('aria-label', `${t('s.model')}: ${m.n}`);
}
function paintModel() { const m = model(); if (m) face(MOD, m); }
export function setModels(ms, fresh) { MS = ms; NEW = fresh; paintModel(); }
// il programma della prima scena va avanti da solo: la barra gli va dietro
export function tune(x, id) { if (SOUND.includes(x)) S.sound = x; if (id) S.m[x] = id; paintModel(); }
export function setModel(id) {
  const m = MS.find((x) => x.id === id);
  if (!m) return;
  mine();
  S.m[m.t] = id;
  hit('tab', 'lp_modello');
  setTool(m.t);
  soon();
}
export function setTool(x) {
  if (SOUND.includes(x)) S.sound = x;
  setMode('crea');
  if (S.type === TYPE(x)) { paintModel(); emit('barra', 'modello'); } else setType(TYPE(x));
}

// ------------------------------------------------------------ che cosa si fa e che cosa esce
export function setMode(m) {
  if (S.mode === m) return;
  closeMenu();
  S.mode = DOCK.dataset.modo = m;
  for (const b of $$('.tabs button', BAR)) { const on = b.dataset.modo === m; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }
  for (const p of $$('.pan', BAR)) p.inert = p.id !== 'p-' + m;
  paintMini();
  soon();
  emit('barra', 'modo');
}
function setType(x) {
  if (S.type === x) return;
  S.type = x;
  for (const b of $$('.tipi button', BAR)) { const on = b.dataset.tipo === x; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }
  paintModel();
  soon();
  emit('barra', 'tipo');
}
// schede e scelte: ogni gruppo è una voce sola, dentro si passa da una all'altra con le frecce
export function group(box, set) {
  box.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) set(b); });
  box.addEventListener('keydown', (e) => {
    const g = e.target.closest('[role="tablist"], [role="radiogroup"]'), l = g ? $$('button', g) : [], i = l.indexOf(document.activeElement);
    if (i < 0) return;
    const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: l.length - 1 }[e.key];
    if (to == null) return;
    e.preventDefault();
    const n = l[(to + l.length) % l.length];
    set(n);
    n.focus();
  });
}

// ------------------------------------------------------------ la frase. Finché il campo è vuoto ci si scrive da sola quella del film che si vede
const short = (s) => { const i = s.indexOf(':'), u = i > 0 && i < 90 ? s.slice(i + 1).trim() : s; return u ? u[0].toUpperCase() + u.slice(1) : s; };
// say: come si legge in breve, quando la frase intera comincia con le indicazioni per il modello
// quante parole stanno nelle due righe del campo: lo dice una copia invisibile. Sul telefono la seconda riga lascia il posto a «Usa la frase»
let typing = 0, goal = '', MIR = null;
function cut(s) {
  const w = P.clientWidth, c = getComputedStyle(P), l = s.split(' '), tail = TEL.matches ? USE.offsetWidth + 4 : 0;
  if (!w) return s;
  MIR = MIR || P.parentNode.appendChild(Object.assign(document.createElement('div'), { className: 'mis' }));
  Object.assign(MIR.style, { width: `${w}px`, font: c.font, lineHeight: c.lineHeight, letterSpacing: c.letterSpacing });
  const say = (n) => (n >= l.length ? s : `${l.slice(0, n).join(' ').replace(/[\s,.;:]+$/, '')}…`), high = parseFloat(c.lineHeight) * 2 + 2;
  const fits = (n) => { MIR.textContent = say(n); if (tail) MIR.append(Object.assign(document.createElement('i'), { style: `width:${tail}px` })); return MIR.offsetHeight <= high; };
  let a = 1, b = l.length;
  while (a < b) { const m = Math.ceil((a + b) / 2); if (fits(m)) a = m; else b = m - 1; }
  return say(a);
}
// in fondo alla pagina si chiede la propria: lì il campo dice cosa scrivere e non propone più la frase di un film
const idea = () => (here === 'fine' ? DESC : brief || short(full));
export function ghost(p, say, now) {
  full = p.slice(0, PMAX);
  brief = say || '';
  clearInterval(typing);
  typing = 0;
  goal = cut(idea());
  if (now || reducedMotion()) { P.placeholder = goal; return; }
  const step = Math.max(1, goal.length / 52);
  let i = 0;
  P.placeholder = '';
  typing = setInterval(() => { i += step; P.placeholder = goal.slice(0, Math.round(i)); if (i >= goal.length) { clearInterval(typing); typing = 0; } }, 26);
}
// la finestra è cambiata, o è arrivato il carattere giusto: la stessa frase, nella misura nuova
export function refit() { paintMini(); if (!full) return; goal = cut(idea()); if (!typing) P.placeholder = goal; }
// own: la frase della persona, col suo modello, quando un esempio ne ha preso il posto; lent: quell'esempio. Finché non lo cambia, il pulsante la rimette
let own = null, lent = '';
function useFace() {
  const on = !!S.text.trim(), again = on && !!own && S.text === lent;
  USE.classList.toggle('togli', on && !again);
  USE.classList.toggle('torna', again);
  $('.usa-t', USE).textContent = t(again ? 'lp.b.mia' : on ? 'lp.b.canc' : 'lp.b.usa');
}
function setText(v, typed) {
  S.text = v;
  mine();
  useFace();
  paintMini();
  soon();
  emit('barra', typed ? 'scrive' : 'testo');
}

// ------------------------------------------------------------ il link di un video
// finché YouTube è in pausa lo si dice qui: aprire Studio per sentirselo dire là è un giro a vuoto
const YT = /(^|[^\w-])(youtube\.com|youtu\.be|youtube-nocookie\.com)([^\w.-]|$)/i;
const PLAT = [['youtube', YT], ['twitch', /twitch\.tv/i], ['kick', /kick\.com/i], ['drive', /(drive|docs)\.google\.com/i]];
const read = (s) => (!CFG.yt && YT.test(s) ? { url: '', err: 'lp.b.yt' } : readLink(s));
const LIKE = /^(https?:\/\/|www\.)?[\w-]+(\.[\w-]+)*\.[a-z]{2,}(\/|\?|$)/i;   // somiglia a un indirizzo: se non è di quelli buoni si dice subito
// la frase accanto al link ha sempre il suo posto: cambiando non sposta niente
function tell(s, strong) { if (SAY.textContent !== s) SAY.textContent = s; SAY.classList.toggle('err', !!strong); V.setAttribute('aria-invalid', !!strong); }
// quanto costa un'ora: YouTube di più, quindi finché il link non c'è si dice da quanto si parte
export const cost = () => {
  if (SAY.classList.contains('err')) return;
  const yt = CFG.yt && YT.test(S.link), seen = yt || !!readLink(S.link).url;
  tell(t(CFG.yt && !seen ? 'lp.b.costod' : 'lp.b.costo', { n: fmt(yt ? ytHour() : clipHour()) }));
};
function linkSeen() {
  S.link = V.value.trim();
  const r = read(S.link), p = (PLAT.find(([, re]) => re.test(S.link)) || [])[0];
  for (const s of $$('.piat span', BAR)) s.classList.toggle('on', !!r.url && s.dataset.p === p);
  if (r.err && S.link.length > 9 && LIKE.test(S.link)) tell(t(r.err), true); else { SAY.classList.remove('err'); cost(); }
  paintMini();
  soon();
}

// il link di un video finito nella frase: chi lo mette lì vuole le clip
const ONE = /^(https?:\/\/|www\.)\S+$/i;           // è solo un indirizzo
function toClip(s) {
  const r = readLink(s), one = s.trim();
  if (!r.url && !ONE.test(one)) return false;
  P.value = '';
  setText('');
  V.value = r.url || one;
  linkSeen();
  openBar('clip', true);
  return true;
}
// «Accedi» e «Inizia gratis» portano in Studio anche quello che è già scritto. e: 1 si iscrive, 2 entra
function bag(e) {
  if (S.mode === 'clip') { const r = read(V.value); return r.url ? { t: 'clip', v: r.url, e } : null; }
  const m = model(), p = P.value.trim().slice(0, PMAX);
  return m && p ? { t: tool(), m: m.id, p, e } : null;
}

function send() {
  if (going || (S.mode === 'crea' && toClip(P.value))) return;
  if (S.mode === 'clip') {
    const r = read(V.value);
    if (!r.url) { tell(t(r.err || 'lp.b.vuota'), true); V.focus(); return; }
    hit('tab', 'lp_clip');
    go('#da=' + pack({ t: 'clip', v: r.url }));
    return;
  }
  // senza una frase vale quella che si sta vedendo: chi preme Genera al volo parte da lì. In fondo alla pagina si chiede la propria
  if (!P.value.trim() && here === 'fine') { P.focus(); return; }
  if (!P.value.trim() && full) { P.value = lent = full; setText(full); P.scrollTop = 0; }
  const m = model(), p = P.value.trim().slice(0, PMAX);
  hit('tab', 'lp_genera');
  go(m && p ? '#da=' + pack({ t: tool(), m: m.id, p, e: 1 }) : '#' + tool());
}

// ------------------------------------------------------------ piena o in una riga
// In una riga segue la scena: davanti alle clip è già su Clipping, davanti ai modelli su Crea. Aprendola si arriva lì, e quello che era scritto resta
const NEAR = { clipping: 'clip', clip: 'clip', esempi: 'crea', suoni: 'crea', modelli: 'crea' };
let here = '', held = false, heldY = 0, last = 1e9, tip = null, tipT = 0;
const near = () => NEAR[here] || S.mode, tipOf = () => (here === 'esempi' ? tip : null);
export function follow(id) {
  if (id === here) return;
  const was = here;
  here = id;
  DOCK.classList.toggle('sua', id === 'fine');
  if (id === 'fine' || was === 'fine') refit(); else paintMini();
}
function paintMini() {
  if (going) return;
  const clip = near() === 'clip', tel = TEL.matches, s = clip ? S.link || t(tel ? 'lp.b.link1' : 'cl2.ph') : S.text.trim() || (tipOf() || {}).p || t(tel ? 'lp.b.frase1' : 'lp.b.frase'), n = $('.mini-t span', MINI);
  if (n.textContent !== s) n.textContent = s;
  $('.mini-v', MINI).setAttribute('aria-label', t(clip ? 'cl.go' : 'tr.g.go'));
  for (const b of $$('[data-modo]', MINI)) b.setAttribute('aria-pressed', (b.dataset.modo === 'clip') === clip);
}
// y: dove si è, end: dove comincia l'ultima scena. Davanti ai piani la barra si toglie: lì si sceglie un piano, e coprirebbe le schede
export function place(y = scrollY, end = last) {
  last = end;
  const vh = innerHeight, far = Math.abs(y - heldY);
  if (held && far > 220 && !DOCK.contains(document.activeElement)) held = false;
  if (held && far > vh * .9) { held = false; if (BAR.contains(document.activeElement)) document.activeElement.blur(); }
  const big = held || y < vh * .42 || y + vh > end + vh * .62, now = big ? 'piena' : here === 'piani' ? 'via' : 'mini';
  if (DOCK.dataset.stato === now) return;
  DOCK.dataset.stato = now;
  BAR.inert = !big;
  MINI.inert = now !== 'mini';
  if (!big) closeMenu();
}
// apre la barra piena dovunque ci si trovi. from: da dove si è partiti, Esc riporta lì
let from = null;
export function openBar(m, focus) {
  if (!DOCK.contains(document.activeElement)) from = document.activeElement;
  if (m) setMode(m);
  held = true;
  heldY = scrollY;
  place();
  if (focus) field().focus({ preventScroll: true });
}

// ------------------------------------------------------------ una frase nostra, dalla parete degli esempi o dalle tracce dei suoni
// entra nella barra col suo strumento e col modello che l'ha fatta davvero
export function fill(x, id, p) {
  if (S.text.trim() && S.text !== lent) own = { p: S.text, x: tool(), m: { ...S.m } };
  mine();
  if (id) S.m[x] = id;
  P.value = lent = p.slice(0, PMAX);
  setText(P.value);
  P.scrollTop = 0;
  setTool(x);
  hit('tab', 'lp_esempio');
  openBar('crea', !TEL.matches);
}
// sul computer, davanti alla parete, la riga piccola dice che cos'è la tessera accesa {t, m, p, v}: toccandola entra la sua frase intera. Chi ha scritto
// la sua legge sempre la sua
export function hint(o) {
  if (TEL.matches) o = null;
  if ((o && o.p) === (tip && tip.p)) return;
  tip = o;
  clearTimeout(tipT);
  if (MINI.inert || S.text.trim() || here !== 'esempi' || reducedMotion()) { MINI.classList.remove('cambia'); paintMini(); return; }
  MINI.classList.add('cambia');
  tipT = setTimeout(() => { paintMini(); MINI.classList.remove('cambia'); }, 180);
}

// ------------------------------------------------------------ avvio
export function init(ms, fresh) {
  setModels(ms, fresh);
  cost();
  BAR.addEventListener('submit', (e) => { e.preventDefault(); send(); });
  BAR.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !held) return;
    held = false;
    document.activeElement.blur();
    place();
    if (from && from.isConnected) from.focus({ preventScroll: true });
    from = null;
  });
  group($('.tabs', BAR), (b) => setMode(b.dataset.modo));
  group($('.tipi', BAR), (b) => setType(b.dataset.tipo));
  // il suggerimento degli appunti di una tastiera scrive tutto insieme e senza l'evento «incolla»
  P.addEventListener('input', () => { const s = P.value; if (!(readLink(s).url || (s.length - S.text.length > 8 && ONE.test(s.trim()))) || !toClip(s)) setText(s, true); });
  P.addEventListener('focus', mine);
  for (const x of [P, V]) {
    x.addEventListener('focus', () => { warm(); emit('barra', 'fuoco'); });
    x.addEventListener('blur', () => emit('barra', 'via'));
  }
  // Invio manda, Maiuscolo + Invio va a capo; mentre si compone una lettera (accenti, tastiere asiatiche) Invio non è un invio. Col dito va a capo
  P.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && FINE.matches) { e.preventDefault(); send(); } });
  USE.addEventListener('click', () => {
    if (own && S.text === lent) { const o = own; own = null; Object.assign(S.m, o.m); setTool(o.x); P.value = o.p; setText(o.p, true); P.scrollTop = 0; return; }
    own = null;
    P.value = S.text.trim() ? '' : (lent = full);
    setText(P.value, !P.value);
    if (FINE.matches || !P.value) P.focus();
    P.scrollTop = 0;
  });
  V.addEventListener('input', linkSeen);
  // la tastiera del telefono copre il fondo dello schermo: la barra le sale sopra. Dove invece si accorcia la finestra resta in vista da sola, se ci sta
  const vv = window.visualViewport, typingIn = () => TEL.matches && [P, V].includes(document.activeElement);
  const lift = () => {
    DOCK.style.transform = '';
    const up = typingIn() ? DOCK.getBoundingClientRect().bottom + 12 - vv.offsetTop - vv.height : 0;
    if (up > 60) DOCK.style.transform = `translateY(${-Math.round(up)}px)`;
  };
  if (vv) for (const e of ['resize', 'scroll']) vv.addEventListener(e, lift);
  addEventListener('resize', () => { if (typingIn()) requestAnimationFrame(() => { if (BAR.getBoundingClientRect().top < 60) BAR.scrollIntoView({ block: 'end' }); }); });
  // Firefox manda il modulo col primo pulsante d'invio che trova, quello di «Crea», e qui è spento (inert): Invio non farebbe niente
  V.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); send(); } });
  // chi incolla nella frase il link di un video vuole le clip: si passa al Clipping col link già dentro
  P.addEventListener('paste', (e) => {
    const s = ((e.clipboardData && e.clipboardData.getData('text')) || '').trim();
    if (!P.value.trim() && s && !/\s/.test(s) && toClip(s)) e.preventDefault();
  });
  MOD.addEventListener('click', () => {
    mine();
    emit('barra', 'menu');
    openMenu(MOD, { title: t('s.model'), wide: true, cur: (model() || {}).id, groups: S.type === 'audio' ? SOUND.flatMap((x) => groupsOf(x)) : groupsOf(tool()), pick: setModel });
  });
  MINI.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const m = b.dataset.modo || near();
    if (b.classList.contains('mini-v') && (m === 'clip' ? read(S.link).url : S.text.trim())) { setMode(m); send(); return; }
    const o = tipOf();
    if (o && m === 'crea' && !b.dataset.modo && !S.text.trim()) { fill(o.t, o.m, o.v); return; }
    openBar(m, true);
  });
  for (const a of $$('.tst a[href$="#entra"], .tst a[href$="#inizia"]')) a.addEventListener('click', (e) => {
    const d = e.ctrlKey || e.metaKey || e.shiftKey ? null : bag(/#entra$/.test(a.href) ? 2 : 1);
    if (!d) return;
    e.preventDefault();
    keep();
    location.href = studio('#da=' + pack(d));
  });
  addEventListener('pageshow', back);
  addEventListener('pagehide', keep);
  back();
}
