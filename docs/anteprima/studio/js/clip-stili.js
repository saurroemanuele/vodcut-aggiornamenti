// NoonFrame Studio · Clipping, i miei stili (#clip/stili) e la pagina dell'editor (#clip/stili/<stile o template>). L'editor è clip-style.js: qui si decide
// da quale stile parte, su quale video si prova e dove si torna. Uno stile vale per tutte le clip di una pagina social: titolo, sottotitoli e nome del canale.
import { t, $, toast } from './core.js';
import { esc, ic, phone } from './ui.js';
import { confirmBox, closeModal } from './modals.js';
import { dd } from './kit.js';
import { TPL } from './cliplook.js';
import * as K from './clip-core.js';
import * as W from './clip-parete.js';
import * as Z from './clip-pezzi.js';
import * as CS from './clip-style.js';

const { C, ST } = K, { put, API } = Z;
const styleOf = (id) => ST.list.find((x) => x.id === id) || null;
const off = () => !!C.capsState && !K.can('look');     // un server che non conosce gli stili: questa pagina non c'è
const DOTS = '<span class="cp-dot3" aria-hidden="true"><i></i><i></i><i></i></span>';

// ------------------------------------------------------------ aprire l'editor da un'altra pagina e tornarci
// o = { tpl: 'auto' | template | 's:<stile>' | '', look, kind, scene(kind), back, done(stile), swap }: scene è la stessa che disegna la pagina da cui si
// parte, così a parità di stile si vede la stessa cosa; swap = prende il posto del foglio da cui si apre. Quello che serve al ritorno vale solo per questa
// visita (cpEdit nella cronologia): riaprendo lo stesso stile dall'elenco si riparte da lì
let CTX = null, now = null, visits = 0, born = '';
export function openEditor(o) {
  const my = K.mineOf(o.tpl), at = my ? my.id : o.tpl || (o.look ? 'mio' : 'auto');
  CTX = { ...o, at, look: my ? my.look : o.look || K.lookToSend(at), n: ++visits };
  // al posto del foglio: stessa voce della cronologia, e la pagina cambia come con un indirizzo nuovo
  if (o.swap) { history.replaceState({ cpEdit: visits }, '', '#clip/stili/' + at); dispatchEvent(new HashChangeEvent('hashchange')); return; }
  API.go('clip/stili/' + at);
  history.replaceState({ cpEdit: visits }, '');
}
const mineCtx = (at) => (CTX && CTX.at === at && history.state && history.state.cpEdit === CTX.n ? CTX : null);
// si torna indietro davvero, così il tasto indietro del telefono non ripassa dall'editor. Se dall'editor si era provato ad andare altrove
// (from), la pagina di prima non è più quella da cui si è partiti
function out() {
  if (now.out) return;
  now.out = true;
  const s = history.state;
  if (now.n && s && s.cpEdit === now.n && (!s.from || s.from === '#' + now.back)) history.back(); else API.go(now.back, true);
}
// «Personalizza» nel primo passo: lo stile salvato diventa quello scelto
export const from = (tpl) => openEditor({ tpl, back: 'clip', ...W.scenesOf(tpl, W.videoOwn, C.mode), done: (x) => K.pick('s:' + x.id) });
// lo stile appena salvato, per la pagina che lo deve mettere in vista (lo si chiede una volta sola)
export const justSaved = () => { const x = born; born = ''; return x; };
// un nome già preso prende il numero dopo
function freeName(name) {
  const used = new Set(ST.list.map((x) => K.styleName(x).toLowerCase()));
  let s = name, n = 1;
  while (used.has(s.toLowerCase())) s = name.replace(/\s\d{1,2}$/, '').slice(0, 27) + ' ' + ++n;
  return s;
}
function save(look, name) {
  if (now.out) return true;
  const my = now.id && styleOf(now.id);
  if (!my && K.fullStyles()) { toast(t('cl2.st.full')); return false; }
  const s = my ? K.putStyle({ id: my.id, name, look, mode: my.mode, lang: my.lang }) : K.newStyle(look, freeName(name));
  if (!s) return false;
  born = s.id;
  if (now.done) now.done(s);
  out();
  return true;
}
export const edit = {
  full: true,      // il pannello lo scrive l'editor, con gli stessi pezzi delle altre pagine
  open(v) {
    const c = mineCtx(v.id), my = styleOf(v.id), tpl = v.id === 'auto' || TPL.includes(v.id), id = tpl ? v.id : 'classico';
    now = { id: my ? my.id : '', back: c ? c.back : 'clip/stili', n: c ? c.n : 0, done: c && c.done, ok: !!(c || my || tpl), out: false };
    const look = c ? c.look : my ? my.look : K.lookToSend(id), s = c || (my ? scenesOf(my) : W.scenesOf(id, () => null, 'auto'));
    const sub = my || (c && !c.tpl) ? '' : t('cs.from', { n: K.tplName(id) });
    CS.open({ look, name: my ? K.styleName(my) : freeName(t('cs.name.new')), sub, kind: s.kind, scene: (k) => { const x = s.scene(k); return { ...K.marks(x), hook: x.hook, title: x.title, kw: x.kw, words: x.words, under: W.under(x) }; }, onSave: save, onCancel: out });
  },
  head: () => '', foot: () => '', left: () => CS.left(), right: () => CS.right(),
  mount: () => CS.mount(),
  unmount: () => CS.unmount(),
  update() {
    if ((off() || !now.ok) && location.hash.startsWith('#clip/stili/')) setTimeout(() => API.go(off() ? 'clip' : 'clip/stili', true), 0);
    else CS.refresh();      // la copertina grande e le parole della clip possono arrivare dopo
  },
  click: (x, d) => CS.click(x, d), seg: (n, v) => CS.seg(n, v), input: (x) => CS.input(x), change: (x) => CS.change(x),
};

// ------------------------------------------------------------ l'elenco: a sinistra da dove si parte, a destra i tuoi stili sopra video diversi.
// Sul telefono c'è solo l'elenco: da quale template partire si sceglie in un foglio, dopo «Nuovo stile»
let base = 'auto', ren = '', drawn = '';        // template di partenza, stile a cui si sta cambiando nome, con quali funzioni sono disegnate le schede
let last = '', lastAt = 0;                      // lo stile appena salvato e quando
const HERO = [['gaming', 'g1', 'twitch', 'solid'], ['bolla', 'p9', 'tiktok', 'pill'], ['neon', 'p3', 'youtube', 'solid'], ['cinema', 'p4', 'instagram', 'minimal']];
// le prove di ogni scheda: la prima ne può mostrare sei, le altre tre (quante se ne vedono lo dice fit()). La stessa clip non si trova mai accanto né sotto
const PICS = [['g4', 'p7', 'p5'], ['g2', 'p2', 'p6'], ['g3', 'p9', 'p8'], ['g5', 'p6', 'p2'], ['g1', 'p5', 'p3']];
const pics = (i) => (i ? PICS[(i - 1) % PICS.length] : ['g1', 'p1', 'p3', 'p8', 'p9', 'p4']);
// aprendo uno stile l'editor mostra le stesse due prove della sua scheda
function scenesOf(x) {
  const [gaming, podcast] = pics(ST.list.indexOf(x)), pic = { gaming, podcast, fit: 'f2' };
  return { kind: K.gameStyle(x) ? 'gaming' : 'podcast', scene: (k) => W.ourScene(x.look, pic[k]) };
}
const baseCards = (o) => W.cards(['auto', ...TPL], { src: 'b', own: null, act: 'cp-base', mode: 'auto', ...o });
function card(x, i) {
  const id = 's:' + x.id, name = K.styleName(x);
  const nm = ren === x.id ? `<input id="cprn" class="d" type="text" maxlength="30" autocomplete="off" aria-label="${esc(t('cl.sty.name'))}" value="${esc(name)}">`
    : `<h3 class="d">${esc(name)}</h3>${ST.cur === x.id ? `<span class="cp-df"><i aria-hidden="true">${ic('check', 11, 3)}</i><span>${esc(t('cl2.st.def'))}</span></span>` : ''}`;
  return `<article class="cp-sc"><a class="cp-sa" href="#clip/stili/${esc(x.id)}" aria-label="${esc(t('cl2.st.edit', { n: name }))}">${pics(i).map((p) => `<span class="cp-sh">${W.frame('s:' + id + ':' + p, W.ourScene(x.look, p))}</span>`).join('')}</a>
    <div class="cp-sn">${nm}${dd('cpst:' + x.id, `${DOTS}<span class="sr">${esc(t('cl2.more'))}</span>`, '', 'cp-more')}</div></article>`;
}
function listHtml() {
  const l = K.mine();
  // sul computer freccia e titolo sono nel pannello accanto: qui resta solo l'avviso, quando c'è
  const top = `<div class="sh cp-lh">${Z.up()}<h2 id="cpsh">${esc(t('cl2.mine'))}</h2>${ST.err ? `<span class="m">${esc(t('cl2.st.local'))}</span>` : ''}</div>`;
  if (!l.length) return `${top}<section class="hbox cp-s0"><div class="cp-s0v" aria-hidden="true">${HERO.map(([x, p], i) => `<span class="cp-sh">${W.frame('h:' + i, chanScene(HERO[i]))}</span>`).join('')}</div><h2 class="d">${Z.duo(t('cl2.st.0'))}</h2><p>${esc(t('cl2.st.0s'))}</p></section>`;
  return `<section aria-labelledby="cpsh">${top}<div class="cp-sg">${l.map(card).join('')}</div></section>`;
}
// colonne, e quante prove per scheda: quante servono perché una non sia mai più alta di TALL (con uno stile solo nemmeno della pagina). Se l'ultima riga
// resta incompleta la prima scheda si allarga e ne mostra in proporzione. 28 e 18: margini e stacco delle schede
const TALL = 420;
function fit() {
  const g = $('.cp-sg');
  if (!g) return;
  const n = g.childElementCount, w = g.clientWidth, c = phone() ? 1 : Math.min(n, n < 5 || w <= 900 ? 2 : 3), rest = n % c, wide = rest ? c - rest + 1 : 1;
  const one = (w - 18 * (c - 1)) / c - 28, tall = (p) => (one - 10 * (p - 1)) / p * 16 / 9, room = innerHeight - g.getBoundingClientRect().top - $('#bd').scrollTop - 100;
  let p = phone() ? 3 : 2;
  while (p < (n === 1 ? 6 : 3) && tall(p) > (n === 1 ? Math.min(TALL, room) : TALL)) p++;
  g.style.setProperty('--c', c);
  g.firstElementChild.style.setProperty('--s', wide);
  [...g.children].forEach((x, i) => { x.dataset.p = i ? p : p * wide; });
}
// un template con sopra il nome di un canale: è quello che distingue una pagina social dall'altra
const chanLook = (id, platform, style) => { const l = K.lookToSend(id); return { ...l, badge: { ...l.badge, on: true, platform, style, handle: t('cl2.st.ch') } }; };
const chanScene = ([id, pic, ...ch]) => W.ourScene(chanLook(id, ...ch), pic);

// ------------------------------------------------------------ «Crea il tuo stile»: chiude l'ultima riga della parete del primo passo, larga quanto i posti
// liberi, con una prova per posto. Col video scelto le prove stanno sulla sua copertina
const MAKE = [['neon', 'p8', 'youtube', 'solid'], ['gaming', 'g2', 'twitch', 'solid'], ['bolla', 'p5', 'tiktok', 'pill'], ['impatto', 'g1', 'youtube', 'solid'], ['cinema', 'p3', 'instagram', 'minimal'], ['fumetto', 'g3', 'twitch', 'solid'], ['titolo', 'p1', 'tiktok', 'pill']];
function makeScene(i) {
  const m = MAKE[i], l = chanLook(m[0], m[2], m[3]), own = W.videoOwn();
  // solo titolo e canale, in alto: sotto c'è scritto cosa si fa da qui
  return { ...(own && own.img ? W.sceneOf(m[0], own) : W.ourScene(l, m[1])), look: { ...l, subs: { ...l.subs, on: false } }, spot: 0.32 };
}
export const fills = () => K.can('look') && !K.fullStyles();
export function fill(wall, c) {
  const rest = W.allIds().length % c, n = fills() && rest ? Math.min(c - rest, MAKE.length) : 0, was = $('.cp-mk', wall);
  if ((was ? Number(was.dataset.n) : 0) === n) return false;
  if (was) was.remove();
  if (n) wall.insertAdjacentHTML('beforeend', `<button type="button" class="cp-mk" data-act="cp-make" data-n="${n}" style="--n:${n}"><span class="cp-mv" aria-hidden="true">${MAKE.slice(0, n).map((m, i) => `<span>${W.frame('n:' + i, makeScene(i))}</span>`).join('')}</span><b class="d">${Z.duo(t('cl2.st.make'))}</b></button>`);
  return !!n;
}
export const make = () => from(K.mineOf(C.tpl) ? 'auto' : C.tpl);

// telefono: tutti i template in un foglio; toccandone uno si è già nell'editor, che prende il posto del foglio nella cronologia
function choose(x) {
  API.openSheet(t('cl2.st.pick'), `<div class="cp-all">${baseCards()}</div>`, x);
  W.mount($('#sheet'));
}
export const page = {
  open() { ren = ''; drawn = String(K.can('look')); if (C.tpl !== 'auto' && !K.mineOf(C.tpl)) base = C.tpl; },
  head: () => Z.head(t('cl2.mine'), t('cl2.st.sub'), '#clip', t('cl2.allv')),
  left: () => (phone() ? '' : `<div class="ps"><div class="pl"><span class="cp-k">${esc(t('cl2.tpls'))}</span></div><div class="cp-pick" id="cppk">${baseCards({ cur: base, still: true })}</div></div>`),
  foot: () => (phone() ? '' : `<span class="meta">${esc(t('cl2.st.from', { n: K.tplName(base) }))}</span>`) + Z.mainBtn('cp-snew', t('cl.sty.new'), K.fullStyles(), false, ic('plus', 16, 2)),
  right: () => `<div class="cp" id="cpr">${listHtml()}</div>`,
  fit,
  mount() {
    fit();
    seeBase();
  },
  update() {
    if (off()) { setTimeout(() => { if (location.hash === '#clip/stili') API.go('clip', true); }, 0); return; }
    if (drawn !== String(K.can('look'))) { drawn = String(K.can('look')); const b = $('#cppk'); if (b) { b.innerHTML = baseCards({ cur: base, still: true }); W.mount(b); } }
    const drew = put('#cpr', listHtml(), () => { fit(); W.mount($('#cpr')); });
    // salvando può arrivare anche quello che un altro dispositivo ha aggiunto: l'elenco cambia, lo stile appena fatto resta in vista
    if (drew && last && Date.now() - lastAt < 5000) show(last);
    if (drew && ren) { const f = $('#cprn'); if (f && document.activeElement !== f) { f.focus({ preventScroll: true }); f.select(); } }
  },
  key(e) { if (e.target.id !== 'cprn') return; if (e.key === 'Enter') { e.preventDefault(); rename(true); } else if (e.key === 'Escape') { e.preventDefault(); rename(false); } },
  // salvato uno stile, la sua scheda è in vista
  arrived() { last = justSaved(); lastAt = Date.now(); if (last) show(last); },
  click(x, d, e) {
    if (ren && x.id !== 'cprn') rename(true);
    // la scheda di uno stile è un link vero (si apre anche in un'altra finestra); col clic normale l'editor sa dove tornare
    const s = x.classList.contains('cp-sa') && !(e.ctrlKey || e.metaKey || e.shiftKey) && styleOf(x.hash.split('/')[2]);
    if (s) { e.preventDefault(); openEditor({ tpl: 's:' + s.id, back: 'clip/stili', ...scenesOf(s) }); return true; }
    const start = (tpl, swap) => openEditor({ tpl, swap, back: 'clip/stili', ...W.scenesOf(tpl, () => null, 'auto') });
    switch (d.act) {
      case 'cp-base': if (phone()) { start(d.id, true); return true; } base = d.id; W.mark($('#cppk'), base); API.paint(); return true;
      case 'cp-snew': if (phone()) choose(x); else start(base); return true;
      default: return false;
    }
  },
};
W.source('b', (x) => W.sceneOf(x, null, 'auto'));
W.source('s', (k) => { const at = k.lastIndexOf(':'), x = K.mineOf(k.slice(0, at)); return x ? W.ourScene(x.look, k.slice(at + 1)) : {}; });
W.source('h', (i) => chanScene(HERO[i]));
W.source('n', (i) => makeScene(i));
// il template da cui si parte è in vista nel pannello
function seeBase() {
  const b = $('#cppk .cp-tp[aria-pressed="true"]'), box = $('.tp-s');
  if (!b || !box) return;
  const r = b.getBoundingClientRect(), q = box.getBoundingClientRect();
  if (r.bottom > q.bottom) box.scrollTop += r.top - q.top - (q.height - r.height) / 2;
}
function show(id) { const a = $(`.cp-sa[href="#clip/stili/${CSS.escape(id)}"]`); if (a) a.closest('.cp-sc').scrollIntoView({ block: 'nearest' }); }
function rename(ok) {
  const f = $('#cprn'), x = styleOf(ren), v = f ? f.value.replace(/\s+/g, ' ').trim() : '', on = f && document.activeElement === f;
  ren = '';
  if (ok && x && v && v !== K.styleName(x)) K.putStyle({ ...x, name: v });
  API.paint();
  const b = on && x && $(`[data-dd="${CSS.escape('cpst:' + x.id)}"]`);
  if (b) b.focus({ preventScroll: true });   // con Invio o Esc si resta su questo stile
}
document.addEventListener('focusout', (e) => { if (e.target.id === 'cprn' && ren) setTimeout(() => { if (ren && document.activeElement !== $('#cprn')) rename(true); }, 0); });

// «⋯» di uno stile
export function menu(k) {
  const x = k.startsWith('cpst:') ? styleOf(k.slice(5)) : null;
  if (!x) return null;
  return { t: K.styleName(x), end: true, cur: () => (ST.cur === x.id ? 'def' : ''), list: () => [{ v: 'def', l: t('cl2.st.use') }, { v: 'dup', l: t('cl2.st.dup'), off: K.fullStyles() }, { v: 'ren', l: t('cl2.st.ren') }, { v: 'del', l: t('tr.del') }], set(v) {
    if (v === 'def') { K.setDefault(x.id); API.paint(); }
    if (v === 'dup') { K.newStyle(JSON.parse(JSON.stringify(x.look)), freeName(K.styleName(x))); API.paint(); }
    if (v === 'ren') { ren = x.id; API.paint(); return false; }
    if (v === 'del') confirmBox({ title: t('cl2.st.del.q', { n: K.styleName(x) }), text: t('cl2.st.del.s'), ok: t('tr.del.ok'), danger: true, onOk: () => { K.dropStyle(x.id); closeModal('trm'); API.paint(); } });
    return v !== 'del' && undefined;
  } };
}
