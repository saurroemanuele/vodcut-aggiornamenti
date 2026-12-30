// NoonFrame Studio · foto di riferimento dentro la casella del testo e nomi con la @ (29 dic 2026).
// Un pezzo solo per la barra della Home e per le pagine Video e Foto, sopra lo stesso modulo (W.form(tool).cast): passando da una all'altra resta tutto.
//  1. La fila: «+» e le miniature sopra il testo, ognuna col suo @nome. Le foto si scelgono, si trascinano o si incollano nel testo.
//  2. Il pannello di una foto (clic sulla miniatura): Personaggio o Foto, il nome, a cosa serve, le altre viste, «Scrivi @nome nel testo».
//  3. La lista dopo una @, sotto il cursore (frecce, Invio o Tab, Esc, mouse e dito).
//  4. I nomi nel testo in blu, con uno strato specchio dietro la casella (testo della casella trasparente, cursore visibile). Se lo specchio non va a capo
//     come la casella si spegne da solo: meglio niente blu che una casella rotta.
import { t, $, $$, on, toast } from './core.js';
import { esc, ic, viewY, stepIn, stepOut, phone } from './ui.js';
import { roof, folded, open as openBar } from './dock.js';
import { S, glideAll } from './kit.js';
import * as G from './gen.js';
import * as W from './work.js';

let API = {};
const TAS = ['pr', 'wpr'];   // caselle con i nomi
const cur = () => (S.r === 'home' ? S.hk : S.r);
const tidy = (v) => String(v || '').trim().replace(/^@+/, '').trim().replace(/\s+/g, ' ');
const low = (s) => String(s).toLocaleLowerCase('it');
const isTa = (x) => !!x && x.tagName === 'TEXTAREA' && TAS.includes(x.id);
const box_ = () => $(S.r === 'home' ? '#pr' : '#wpr');
const touchy = () => matchMedia('(pointer: coarse)').matches;   // col dito non si apre la tastiera da soli
const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
const sel = (id) => `[data-mt="${String(id).replace(/"/g, '')}"]`;
// si vede solo dove c'è una casella (Home, Video, Foto) e almeno un modello accetta le foto (i file aperti all'account)
const live = (tool) => tool === cur() && !!W.REFS[tool] && W.castOn(tool);

export function init(api) {
  API = api;
  document.addEventListener('keydown', onKeyCap, true);   // in cattura: prima di Esc e Invio di studio.js
  document.addEventListener('input', (e) => { if (isTa(e.target)) { syncOne(e.target.closest('.mnw')); upd(); } });
  document.addEventListener('paste', onPaste);
  document.addEventListener('selectionchange', () => { const a = document.activeElement; if (isTa(a)) seen.add(a); if (L.open || isTa(a)) upd(); });
  document.addEventListener('keyup', (e) => { if (isTa(e.target) && /^(Arrow|Home|End|Page)/.test(e.key)) upd(); });
  document.addEventListener('click', (e) => { if (isTa(e.target)) upd(); });
  document.addEventListener('focusout', (e) => { if (isTa(e.target)) setTimeout(() => { if (!isTa(document.activeElement)) closeList(); }, 0); });
  document.addEventListener('scroll', (e) => {
    if (isTa(e.target)) { const w = e.target.closest('.mnw'), m = w && $('.mnm', w); if (m) m.scrollTop = e.target.scrollTop; }
    if (L.open && e.target.id !== 'mnl') placeList();   // se scorre la lista stessa resta dove l'hai portata
    if (P) anchorPanel();
  }, true);
  // fuori dal pannello o dalla lista: si chiudono (un'altra miniatura apre il suo pannello col clic)
  document.addEventListener('pointerdown', (e) => {
    const x = e.target;
    if (P && !(x.closest && x.closest('#mnc, [data-mt]'))) closePanel(false);
    if (L.open && !(x.closest && x.closest('#mnl')) && x !== L.ta) closeList();
  }, true);
  document.addEventListener('cancel', (e) => { if (e.target && e.target.id === 'fin') pend = null; }, true);
  addEventListener('resize', () => { closeList(); anchorPanel(); sync(); });
  const v = window.visualViewport;   // la tastiera del telefono accorcia solo questa
  if (v) for (const k of ['resize', 'scroll']) v.addEventListener(k, place);
  addEventListener('hashchange', () => { closeList(); closePanel(false); });
  on('work', (e) => {
    if (!e || e.part === 'list') return;
    if (e.part === 'slots' && P) paintPanel();
    sync();
  });
}

// ------------------------------------------------------------ 1. la fila delle foto
// hat-1 = nella Home c'è il «+» ma nessuna foto: sta accanto al testo e la barra non si alza (con le foto la fila va sopra)
const solo = (h) => S.r === 'home' && !!h && !h.includes('class="hat-t');
export const trayHtml = (tool) => { const h = trayIn(tool); return `<div class="hatw${solo(h) ? ' hat-1' : ''}" id="hatw">${h}</div>`; };
const shown = new Set();   // miniature già mostrate: l'entrata morbida solo la prima volta
// quelle che il modello scelto non fa entrare, per nome (preventivo del server)
const outside = (tool) => { const q = W.quoteNow(tool), l = q && q.cast && q.cast.left; return new Set((Array.isArray(l) ? l : []).map(low)); };
function trayIn(tool) {
  if (!live(tool)) return '';
  const c = W.form(tool).cast, home = S.r === 'home';
  // pagine Video e Foto, ancora senza foto: una striscia sola, alta come la fila, così aggiungendone una non si muove niente
  if (!c.length && !home) {
    return `<button type="button" class="hat-z" data-up="hnew"><span class="hat-zi">${ic('plus', 18, 2)}</span><span class="hat-zt"><b>${esc(t('s.at.add'))}</b><small class="z-pc">${esc(t('s.ref.how'))}</small><small class="z-tel">${esc(t('s.ref.what'))}</small></span><b class="hat-zd" aria-hidden="true">${esc(t('s.ref.drop'))}</b></button>`;
  }
  const st = { said: W.named(tool), out: outside(tool), warn: new Set(W.castIssues(tool).map((x) => x.s)) }, free = W.room(tool) > 0;
  const add = `<button type="button" class="hat-a" data-up="hnew" ${free ? '' : 'disabled'} aria-label="${esc(t('s.at.add'))}" title="${esc(t('s.at.add'))}">${free ? ic('plus', 18, 2) : ''}${c.length ? `<small class="num">${W.count(tool)}/${W.refTotal(tool)}</small>` : ''}</button>`;
  const ck = home && c.length ? `<label class="ck hat-ck"><input type="checkbox" id="rights" ${W.form(tool).rights ? 'checked' : ''}><span class="ckb">${ic('check', 11, 2.6)}</span><span>${esc(t(W.needFaces(tool) ? 'tr.dec.both' : 'tr.dec.rights'))}</span></label>` : '';
  return `<div class="hat" role="group" aria-label="${esc(t('s.ref.tray'))}">${add}${c.map((x) => tile(x, st)).join('')}</div>${ck}`;
}
const loading = (s) => s.status === 'up' || s.status === 'check';
function tile(x, { said, out, warn }) {
  const id = String(x.id), fresh = shown.has(id) ? '' : ' fresh', s = x.imgs[0], bad = x.imgs.find((y) => y.status === 'bad'), w = !bad && x.imgs.some((y) => warn.has(y)), who = x.kind === 'c', open = !!P && P.id === id;
  shown.add(id);
  const why = bad ? bad.err || t('js.err') : '';
  return `<span class="hat-t${bad ? ' bad' : ''}${w ? ' warn' : ''}${x.imgs.length > 1 ? ' stk' : ''}${out.has(low(x.name)) ? ' out' : ''}${open ? ' on' : ''}${fresh}" data-k="${id}">`
    + `<button type="button" class="hat-b" data-mt="${id}" aria-haspopup="dialog" aria-expanded="${open}" aria-label="${esc(t(who ? 's.ref.tile.c' : 's.ref.tile.p', { name: x.name }))}"${why ? ` title="${esc(why)}"` : ''}>${s.url ? `<img src="${esc(s.url)}" alt="" draggable="false">` : `<span class="hat-0">${ic('foto', 18)}</span>`}`
    + `${x.imgs.some(loading) ? `<i class="rg-w" role="status" aria-label="${esc(t('s.up.check'))}"></i>` : ''}${bad || w ? `<i class="rg-x">${ic('info', 13)}</i>` : ''}${who ? `<i class="hat-k">${ic('user', 10, 2.2)}</i>` : ''}<span class="hat-c${said.has(x.id) ? ' in' : ''}${W.isAuto(x) ? ' hat-n' : ''}"><i aria-hidden="true">@</i>${esc(x.name)}</span></button>`
    + `<button type="button" class="hat-x" data-mtx="${id}" aria-label="${esc(t('s.at.del.s'))}" title="${esc(t('s.at.del.s'))}">${ic('x', 10, 2.6)}</button></span>`;
}
// di nuovo solo quello che è cambiato; le immagini già a schermo restano le stesse, se no lampeggiano
function redraw(b, html) {
  if (b.__h === html) return false;
  const old = new Map($$('img', b).map((i) => [i.src, i]));
  b.innerHTML = html;
  $$('img', b).forEach((i) => { const o = old.get(i.src); if (o) i.replaceWith(o); });
  b.__h = html;
  return true;
}
// foto aggiunte, tolte, controllate, nominate: solo la fila (il testo e il resto restano dove sono)
export function paintTray(tool) {
  const b = $('#hatw');
  if (!b || tool !== cur() || !W.REFS[tool]) return;
  const a = document.activeElement, d = (a && b.contains(a) && a.dataset) || {}, fr = !!a && a.id === 'rights', row = $('.hat', b), x = row ? row.scrollLeft : 0, n = $$('.hat-t', b).length, html = trayIn(tool);
  if (!redraw(b, html)) { anchorPanel(); return; }
  b.classList.toggle('hat-1', solo(html));
  const now = $('.hat', b);
  if (now) now.scrollLeft = $$('.hat-t', b).length > n ? now.scrollWidth : x;   // una nuova si vede
  const back = d.mt ? $(sel(d.mt)) : d.mtx ? $(`[data-mtx="${d.mtx}"]`) || $('[data-up="hnew"]', b) : d.up ? $('[data-up="hnew"]', b) : fr ? $('#rights') : null;
  if (back) back.focus({ preventScroll: true });
  anchorPanel();
}
// il segnaposto della casella: con le foto una frase coi loro nomi, per far vedere come si spiega a cosa servono; '' = l'esempio di sempre
export function hello(tool) {
  if (!live(tool)) return '';
  const c = W.form(tool).cast, of = (k) => c.filter((x) => x.kind === k).map((x) => '@' + x.name), cs = of('c'), ps = of('p');
  if (!c.length) return S.r === 'home' ? t(tool === 'foto' ? 's.ref.ph.i' : 's.ref.ph') : '';
  if (cs.length && ps.length) return t('s.ref.ph.cp', { a: cs[0], b: ps[0] });
  return cs.length > 1 ? t('s.ref.ph.cc', { a: cs[0], b: cs[1] }) : t(cs.length ? 's.ref.ph.c' : 's.ref.ph.p', { a: cs[0] || ps[0] });
}
export function paintHello(txt) {
  const ta = box_();
  if (!ta) return;
  if (ta.id === 'pr') { ta.dataset.ph = txt; if (phone() && folded()) return; }   // barra chiusa del telefono: la frase corta di dock.js
  if (ta.placeholder !== txt) ta.placeholder = txt;
}
// la prima foto che il testo non spiega ancora, col suo nome da mettere con un tocco (o un nome rimasto senza la sua foto); '' = tutto a posto.
// Nelle pagine sta sotto il testo, in una riga sempre sua; nella Home accanto a Genera (tools.js)
export function tip(tool) {
  if (!live(tool) || !W.hasCast(tool)) return '';
  const x = W.unsaid(tool)[0], gone = x ? null : lost(tool, W.form(tool).prompt)[0];
  if (!x && !gone) return '';
  const name = x ? '@' + x.name : W.form(tool).prompt.slice(gone.a, gone.b), [a, z] = t(x ? 's.ref.off' : 's.ref.gone', { name: '\0' }).split('\0').map(esc);
  // tre pezzi: il nome, «non è nel testo» (tip-r) e la domanda (tip-q). Nella Home, se non c'è posto, spariscono da destra (fitTip in bar.js)
  const q = x ? z.search(/\s?:/) : -1, rest = q < 0 ? z : `<span class="tip-r">${z.slice(0, q)}</span><span class="tip-q">${z.slice(q)}</span>`;
  return `<span class="tip-t">${a}<b>${esc(name)}</b>${rest}</span>${x ? `<button type="button" data-mins="${x.id}">${esc(t('s.ref.ins'))}</button>` : ''}`;
}
export const hintHtml = (tool) => (live(tool) && W.hasCast(tool) ? `<span class="hat-h">${tip(tool)}</span>` : '');

// ------------------------------------------------------------ foto che arrivano: scelte col «+», trascinate, incollate
// how: 'pick', 'drop', 'paste'. Con una sola, scelta o trascinata, si apre il suo pannello; incollando si resta nel testo
export function add(tool, files, how) {
  if (!W.V.models) { toast(t('tr.go.wait')); return; }
  if (!W.castOn(tool)) { toast(t('s.ref.soon')); return; }
  if (!W.canPick(tool)) return;
  const ok = files.filter((f) => G.mimeOf(f, 'image'));
  if (ok.length < files.length) toast(G.errMsg({ code: 'in_type' }));
  const p = how === 'pick' && pend && pend.tool === tool ? pend : null, xs = W.addRefs(tool, ok, p && p.name), ta = box_();
  pend = null;
  if (!xs.length) return;
  if (S.r === 'home') openBar();   // telefono: la barra si apre, così si vedono i nomi e il testo dove usarli
  if (!p) { if (how !== 'paste' && xs.length === 1) openPanel(String(xs[0].id)); return; }
  // chiesta dalla lista con la @ sola: al suo posto va il nome che ha preso la foto (quello scritto dopo la @ è già nel testo)
  if (!p.name && ta && ta.value[p.at] === '@') replaceRange(ta, p.at, p.at + 1, '@' + xs[0].name + (/^\s/.test(ta.value.slice(p.at + 1)) ? '' : ' '));
}
const pics = (dt) => {
  let l = Array.from((dt && dt.files) || []);
  if (!l.length) l = Array.from((dt && dt.items) || []).filter((i) => i.kind === 'file').map((i) => i.getAsFile()).filter(Boolean);
  return l.filter((f) => /^image\//.test(f.type) || G.mimeOf(f, 'image'));
};
// insieme all'immagine c'è un testo vero? Word ed Excel danno anche la foto delle righe copiate: lì conta il testo. Il nome del file o l'indirizzo no
const bare = (s, fs) => !s || /^(https?|file|blob|data):\S+$/i.test(s) || s.split(/\r?\n/).every((r) => fs.some((f) => f.name === r.trim().split(/[\\/]/).pop()));
const over = () => S.win || !!$('.modal:not([hidden]), .nfob, body.sh-open');   // una finestra o un foglio sopra la pagina
function onPaste(e) {
  const tool = cur(), a = document.activeElement, dt = e.clipboardData;
  if (e.defaultPrevented || !dt || !W.REFS[tool] || !box_() || over()) return;
  if (a && !isTa(a) && a.matches('input:not([type="checkbox"]), textarea, select, [contenteditable]')) return;   // si sta scrivendo altrove
  const fs = pics(dt);
  if (!fs.length || !bare(dt.getData('text/plain').trim(), fs)) return;
  e.preventDefault();
  add(tool, fs, 'paste');
}
// dove si lascia una foto trascinata sulla pagina: la casella del testo
export const dropBox = () => { const tool = cur(), ta = W.REFS[tool] && !over() ? box_() : null; return ta ? ta.closest('.cmp, .win-pr') : null; };

function remove(tool, id) {
  if (P && P.id === String(id)) closePanel(false, true);
  W.removeRef(tool, id);
}
// clic dalla pagina (studio.js → tools.js): miniatura, la sua ×, «Inserisci»
export function click(x, d, e) {
  if (d.up === 'hnew') pend = null;   // «+» premuto a mano: niente nome rimasto da una @ di prima
  if (d.mt) { if (P && P.id === d.mt) { if (!e || !(e.detail > 1)) closePanel(false); } else openPanel(d.mt); return true; }
  if (d.mtx) { remove(cur(), d.mtx); return true; }
  if (d.mins) { put(W.refOf(cur(), d.mins)); return true; }
  return false;
}

// ------------------------------------------------------------ 2. il pannello di una foto
let P = null;      // { tool, id }
let pend = null;   // la prossima foto è stata chiesta dalla lista: { tool, name, at }
function panelEl() {
  let p = $('#mnc');
  if (p) return p;
  p = document.createElement('div');
  p.id = 'mnc';
  p.className = 'mnc';
  p.tabIndex = -1;
  p.setAttribute('role', 'dialog');
  p.hidden = true;
  document.body.append(p);
  p.addEventListener('click', onPanelClick);
  p.addEventListener('input', (e) => { e.stopPropagation(); paintPanel(); });
  p.addEventListener('change', (e) => e.stopPropagation());
  p.addEventListener('focusout', (e) => {
    const to = e.relatedTarget;
    if (P && to && !p.contains(to) && !(to.closest && to.closest('[data-mt]'))) closePanel(false);
  });
  return p;
}
// tutto al suo posto e della stessa misura, che sia un personaggio o un'altra foto: cambiano solo le parole e il «+» delle altre viste
function skeleton(x) {
  return `<div class="seg mnc-k" role="group" data-seg="mnc" aria-label="${esc(t('s.at.kind'))}"><span class="sth" aria-hidden="true"></span>`
    + `<button type="button" data-mk="c">${ic('user', 14)}${esc(t('s.at.char'))}</button><button type="button" data-mk="p">${ic('foto', 14)}${esc(t('tr.t2i.short'))}</button></div>`
    + `<div class="mnc-v"></div><label class="mnc-n"><span aria-hidden="true">@</span><input type="text" id="mncn" value="${esc(x.name)}" maxlength="24" aria-label="${esc(t('s.ref.name'))}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></label>`
    + `<p class="mnc-s"></p><button type="button" class="mnc-p" data-mput="1"><span></span></button><p class="mnc-e" role="alert"></p>`;
}
function viewsHtml(tool, x) {
  const warn = new Set(W.castIssues(tool).map((i) => i.s)), more = x.imgs.length > 1, free = x.kind === 'c' && x.imgs.length < W.views(tool);
  return x.imgs.map((s) => `<span class="mnc-i${s.status === 'bad' ? ' bad' : ''}${warn.has(s) ? ' warn' : ''}">${s.url ? `<img src="${esc(s.url)}" alt="" draggable="false">` : ic('foto', 18)}${loading(s) ? '<i class="rg-w"></i>' : ''}${s.status === 'bad' || warn.has(s) ? `<i class="rg-x">${ic('info', 13)}</i>` : ''}${more ? `<button type="button" class="hat-x" data-mrm="${s.uid}" aria-label="${esc(t('s.at.del.s'))}">${ic('x', 10, 2.6)}</button>` : ''}</span>`).join('')
    + (free ? `<button type="button" class="mnc-a" data-mang="1">${ic('plus', 15, 2)}<small>${esc(t('s.cast.angle.s'))}</small></button>` : '');
}
function errOf(tool, x, e) {
  if (e === 'bad') return t('s.cast.name.bad');
  if (e === 'twice') return t('s.ref.twice');
  const bad = x.imgs.find((s) => s.status === 'bad');
  if (bad) return bad.err || t('js.err');
  const iss = W.castIssues(tool).find((i) => x.imgs.includes(i.s)), m = W.model(tool);
  return iss ? t('s.cast.img', { model: m ? m.name : '', why: t('tr.e.' + iss.code, { min: iss.min, max: iss.max }) }) : '';
}
function paintPanel() {
  const p = $('#mnc'), x = P && W.refOf(P.tool, P.id);
  if (!P || !p) return;
  if (!x) { closePanel(false, true); return; }
  const isC = x.kind === 'c', v = tidy($('#mncn', p).value), e = W.nameErr(P.tool, x, v), say = (s, txt) => { const b = $(s, p); if (b.textContent !== txt) b.textContent = txt; };
  $$('[data-mk]', p).forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.mk === 'c') === isC)));
  redraw($('.mnc-v', p), viewsHtml(P.tool, x));
  say('.mnc-s', t(isC ? (P.tool === 'foto' ? 's.ref.c.s.i' : 's.ref.c.s') : 's.ref.p.s'));
  say('.mnc-p span', t('s.ref.put', { name: '@' + (e ? x.name : v) }));
  say('.mnc-e', errOf(P.tool, x, e));
  glideAll();
  anchorPanel();
}
function openPanel(id) {
  const tool = cur(), x = W.refOf(tool, id);
  if (!x || !live(tool)) return;
  if (P) closePanel(false);
  closeList();
  const p = panelEl();
  P = { tool, id: String(id) };
  p.classList.remove('open');
  p.innerHTML = skeleton(x);
  p.setAttribute('aria-label', t('s.at.panel'));
  p.hidden = false;
  paintPanel();
  void p.offsetWidth;
  p.classList.add('open');
  stepIn();
  const n = $('#mncn', p);
  if (touchy()) p.focus({ preventScroll: true }); else { n.focus({ preventScroll: true }); n.select(); }
}
// il nome vale quando si chiude, si preme Invio o si tocca altro nel pannello: a ogni lettera cambierebbe anche nel testo. Se non va resta quello di prima
function commit() {
  const i = $('#mncn'), e = P && i ? rename(P.tool, P.id, i.value) : '';
  return e === 'empty' ? '' : e;
}
// il nome cambia anche nella casella che si ha davanti; il cursore resta sulla stessa parola
function rename(tool, id, v) {
  const ta = box_(), x = W.refOf(tool, id), ms = ta && x ? W.marks(tool, ta.value).filter((m) => m.x === x) : [], e = W.rename(tool, id, v), now = W.form(tool).prompt;
  if (e || !ta || ta.value === now) return e;
  const to = (c) => ms.reduce((s, m) => (m.b <= c ? s + (ta.value[m.a] === '@' ? 1 : 0) + x.name.length - (m.b - m.a) : s), c), a = to(ta.selectionStart), b = to(ta.selectionEnd);
  ta.value = now;
  ta.setSelectionRange(a, b);
  API.typed(tool);
  return '';
}
export function closePanel(back, drop) {
  if (!P) return;
  if (!drop) commit();
  const id = P ? P.id : '', p = $('#mnc');
  P = null;
  if (p) { p.classList.remove('open'); p.hidden = true; p.innerHTML = ''; }
  markTiles();
  stepOut();
  if (back) { const b = $(sel(id)); if (b) b.focus({ preventScroll: true }); }
}
function markTiles() {
  $$('.hat-t').forEach((x) => {
    const o = !!P && P.id === x.dataset.k;
    x.classList.toggle('on', o);
    const b = $('.hat-b', x); if (b) b.setAttribute('aria-expanded', String(o));
  });
}
// nella Home sopra la barra, così non copre il testo e Genera; nelle pagine sotto la sua miniatura. Se la miniatura non c'è più si chiude
function anchorPanel() {
  const p = $('#mnc');
  if (!P || !p || p.hidden) return;
  const b = $(sel(P.id));
  if (!b || !b.offsetParent) { closePanel(false, true); return; }
  markTiles();
  const r = b.getBoundingClientRect(), pw = p.offsetWidth, ph = p.offsetHeight, v = viewY(), low_ = Math.max(v.top + 8, Math.min(r.bottom + 8, v.bottom - ph - 8));
  let top = low_;
  if (S.r === 'home') { top = roof(b, ph, 8) - ph; if (top < v.top + 8) top = low_; }
  p.style.left = Math.round(Math.max(12, Math.min(r.left - 4, innerWidth - pw - 12))) + 'px';
  p.style.top = Math.round(top) + 'px';
}
function onPanelClick(e) {
  e.stopPropagation();
  const b = e.target.closest('button'), tool = P && P.tool, x = P && W.refOf(tool, P.id);
  if (!b || !x) return;
  const d = b.dataset;
  if (d.mk) { commit(); if (!W.setKind(tool, x.id, d.mk)) paintPanel(); return; }
  if (d.mang) { API.pick(tool, 'r:' + x.id); return; }
  if (d.mrm) { const s = x.imgs.find((y) => String(y.uid) === d.mrm); if (s) W.removeSlot(tool, s); return; }
  if (d.mput) { if (commit()) return; closePanel(false, true); put(x); }
}
// @nome nel testo, dove stava il cursore (in fondo se non ci si è mai scritto)
const seen = new WeakSet();
function put(x) {
  const ta = box_();
  if (!ta || !x) return;
  const v = ta.value, a = seen.has(ta) ? ta.selectionStart : v.length, b = seen.has(ta) ? ta.selectionEnd : v.length, pre = v.slice(0, a);
  replaceRange(ta, a, b, (pre && !/\s$/.test(pre) ? ' ' : '') + '@' + x.name + (/^[\s.,;:!?)]/.test(v.slice(b)) ? '' : ' '));
}

// ------------------------------------------------------------ 3. la lista delle foto dopo una @
const L = { open: false, ta: null, at: -1, tok: '', items: [], i: 0, dis: null };
function listEl() {
  let l = $('#mnl');
  if (l) return l;
  l = document.createElement('div');
  l.id = 'mnl';
  l.className = 'mnl';
  l.setAttribute('role', 'listbox');
  l.hidden = true;
  document.body.append(l);
  // la casella tiene il cursore: niente perdita del fuoco toccando la lista
  let td = null;
  l.addEventListener('pointerdown', (e) => { e.preventDefault(); td = e.pointerType === 'mouse' ? null : [e.clientX, e.clientY]; });
  l.addEventListener('pointercancel', () => { td = null; });   // il dito sta scorrendo la lista
  l.addEventListener('mousedown', (e) => e.preventDefault());
  // col dito il nome si sceglie quando si alza: in Safari, fermato il pointerdown, il clic non arriva. Fermando anche il touchend non resta un clic
  // in ritardo che, a lista ormai chiusa, premerebbe quello che c'è sotto (per esempio Genera)
  l.addEventListener('touchend', (e) => {
    const c = e.changedTouches[0], d = td;
    td = null;
    if (!d || !c || Math.hypot(c.clientX - d[0], c.clientY - d[1]) > 10) return;
    const o = e.target.closest && e.target.closest('[data-mi]');
    e.preventDefault();
    if (o) pick(+o.dataset.mi);
  });
  l.addEventListener('click', (e) => { e.stopPropagation(); const o = e.target.closest('[data-mi]'); if (o) pick(+o.dataset.mi); });
  l.addEventListener('pointermove', (e) => { const o = e.target.closest('[data-mi]'); if (o && +o.dataset.mi !== L.i) setActive(+o.dataset.mi); });
  return l;
}
function upd() {
  const ta = document.activeElement;
  if (!isTa(ta)) { closeList(); return; }
  const tool = cur();
  if (!W.REFS[tool] || !W.castOn(tool) || ta.selectionStart !== ta.selectionEnd) { closeList(); return; }
  const m = /(?:^|[^\p{L}\p{N}_@])@([\p{L}\p{N}'’.-]{0,24})$/u.exec(ta.value.slice(0, ta.selectionStart));
  if (!m) { L.dis = null; closeList(); return; }
  const at = ta.selectionStart - m[1].length - 1, tok = m[1], q = low(tok);
  if (L.dis && L.dis.ta === ta && L.dis.at === at) { closeList(); return; }   // chiusa con Esc su questa @
  const all = W.form(tool).cast.map((x) => ({ x, n: x.name }));
  const hit = (n) => low(n).startsWith(q) ? 0 : low(n).split(/[\s'’.-]+/).some((w) => w.startsWith(q)) ? 1 : 2;
  const items = all.filter((o) => !q || hit(o.n) < 2).sort((a, b) => hit(a.n) - hit(b.n));
  // un nome nuovo: lo può prendere una foto che ha ancora quello automatico, o la prossima
  const nice = tok.length > 1 && !W.nameErr(tool, null, tok) ? tok : '';
  if (nice) all.filter((o) => W.isAuto(o.x)).forEach((o) => items.push({ x: o.x, as: nice }));
  if (W.room(tool) > 0 && (nice || !q)) items.push({ add: true, name: nice });
  if (!items.length) { closeList(); return; }
  const same = L.open && L.ta === ta && L.at === at;
  // «Nuova foto» non è mai già scelta mentre si scrive un nome: Invio deve poter andare a capo
  Object.assign(L, { ta, at, tok, items, i: same && L.i >= 0 && L.i < items.length ? L.i : items[0].add && q ? -1 : 0 });
  paintList();
}
function hiName(n, tok) {
  return tok && low(n).startsWith(low(tok)) ? `<b>${esc(n.slice(0, tok.length))}</b>${esc(n.slice(tok.length))}` : esc(n);
}
function rowHtml(o, i) {
  const s = o.x && o.x.imgs.find((y) => y.url);
  const pic = o.add ? `<span class="mnl-p add">${ic('plus', 13, 2.2)}</span>` : `<span class="mnl-p">${s ? `<img src="${esc(s.url)}" alt="">` : ic('foto', 13)}</span>`;
  const lab = o.add ? (o.name ? t('s.ref.new', { name: o.name }) : t('s.at.add')) : o.as ? t('s.at.name.as', { name: o.as }) : '';
  const txt = lab ? `<span class="mnl-t">${esc(lab)}</span>` : `<span class="mnl-t"><i aria-hidden="true">@</i>${hiName(o.n, L.tok)}</span>${o.x.kind === 'c' ? `<span class="mnl-s" title="${esc(t('s.at.char'))}">${ic('user', 13)}</span>` : ''}`;
  return `<div class="mnl-o${o.add ? ' add' : ''}" role="option" id="mnl-${i}" data-mi="${i}" aria-selected="${i === L.i}">${pic}${txt}</div>`;
}
const activeId = () => { if (!L.ta) return; if (L.i < 0) L.ta.removeAttribute('aria-activedescendant'); else L.ta.setAttribute('aria-activedescendant', 'mnl-' + L.i); };
function paintList() {
  const l = listEl(), ta = L.ta;
  l.innerHTML = L.items.map(rowHtml).join('');
  l.setAttribute('aria-label', t('s.ref.tray'));
  const was = L.open;
  L.open = true;
  l.hidden = false;
  ta.setAttribute('aria-autocomplete', 'list');
  ta.setAttribute('aria-controls', 'mnl');
  ta.setAttribute('aria-expanded', 'true');
  activeId();
  placeList();
  if (!was) { l.classList.remove('open'); void l.offsetWidth; }
  l.classList.add('open');
}
function setActive(i) {
  L.i = i < 0 ? L.items.length - 1 : i % L.items.length;
  $$('#mnl [data-mi]').forEach((o) => o.setAttribute('aria-selected', String(+o.dataset.mi === L.i)));
  const o = $('#mnl-' + L.i);
  if (o) o.scrollIntoView({ block: 'nearest' });
  activeId();
}
function closeList() {
  if (!L.open) return;
  L.open = false;
  const l = $('#mnl');
  if (l) { l.classList.remove('open'); l.hidden = true; }
  if (L.ta) { L.ta.setAttribute('aria-expanded', 'false'); L.ta.removeAttribute('aria-activedescendant'); }
}
// la barra o la pagina si sono spostate (tastiera del telefono): la lista e il pannello le seguono
export function place() { if (L.open) placeList(); if (P) anchorPanel(); }
// sotto la @ (sopra se sotto non c'è posto), dentro la parte che si vede: con la tastiera aperta la lista si accorcia e non finisce dietro i tasti
function placeList() {
  const l = $('#mnl'), ta = L.ta;
  if (!l || !ta || !document.contains(ta)) { closeList(); return; }
  const tb = ta.getBoundingClientRect();
  let r = charRect(ta, L.at);
  if (!r) r = { left: tb.left + 16, top: tb.top + 16, bottom: tb.top + 40 };
  const top0 = Math.max(tb.top, Math.min(r.top, tb.bottom - 20)), bot0 = Math.max(tb.top + 20, Math.min(r.bottom, tb.bottom));
  // l'altezza che le servirebbe (252 = max-height del CSS) si legge senza toglierle quella che ha: altrimenti a ogni scorrimento tornerebbe in cima
  const h = Math.min(252, l.scrollHeight), v = viewY(), dn = v.bottom - bot0 - 16, over = top0 - v.top - 16, up = h > dn && over > dn, room = up ? over : dn;
  l.style.maxHeight = h > room ? Math.max(96, Math.round(room)) + 'px' : '';
  l.style.left = Math.round(Math.max(10, Math.min(r.left - 12, innerWidth - l.offsetWidth - 10))) + 'px';
  l.style.top = Math.round(Math.max(v.top + 10, up ? top0 - l.offsetHeight - 6 : bot0 + 6)) + 'px';
}
// il testo al posto di [a, b], col cursore dopo: insertText tiene l'annulla del browser; se non c'è, si scrive il valore e si avvisa
function replaceRange(ta, a, b, txt) {
  ta.focus({ preventScroll: true });
  ta.setSelectionRange(a, b);
  let ok = false;
  try { ok = document.execCommand('insertText', false, txt); } catch (e) { ok = false; }
  if (!ok || ta.value.slice(a, a + txt.length) !== txt) {
    ta.setRangeText(txt, a, Math.min(b, ta.value.length), 'end');
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
function pick(i) {
  const o = L.items[i], ta = L.ta;
  if (!o || !ta) return;
  const tool = cur(), at = L.at, end = ta.selectionStart, n = o.add ? o.name : o.as || o.n;
  closeList();
  // «Nuova foto @giacca»: il nome resta nel testo, poi si sceglie la foto. Con la @ sola il nome arriva insieme alla foto
  if (n) replaceRange(ta, at, end, '@' + n + (/^\s/.test(ta.value.slice(end)) ? '' : ' '));
  if (o.as) rename(tool, o.x.id, o.as);
  if (o.add) { pend = { tool, name: o.name, at }; API.pick(tool, 'hnew'); }
}

// ------------------------------------------------------------ tastiera (in cattura)
function onKeyCap(e) {
  if (e.isComposing || e.keyCode === 229) return;
  const p = $('#mnc'), tg = e.target, d = (tg && tg.dataset) || {};
  if (P && p && (p.contains(tg) || d.mt === P.id)) {
    if (e.key === 'Escape') { stop(e); closePanel(true, true); return; }
    if (e.key === 'Enter' && tg.id === 'mncn') {
      stop(e);
      if (commit()) return;   // il nome non va: il pannello resta aperto e dice perché
      closePanel(false, true);
      const ta = box_();
      if (ta && !touchy()) { const n = seen.has(ta) ? ta.selectionEnd : ta.value.length; ta.focus({ preventScroll: true }); ta.setSelectionRange(n, n); }
      return;
    }
    if (!d.mt) return;
  }
  if (d.mt && (e.key === 'Delete' || e.key === 'Backspace')) {
    stop(e);
    const i = $$('.hat-b').indexOf(tg);
    remove(cur(), d.mt);
    const all = $$('.hat-b'), next = all[Math.min(i, all.length - 1)] || $('#hatw [data-up]') || box_();
    if (next) next.focus({ preventScroll: true });
    return;
  }
  if (!L.open || tg !== L.ta || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { stop(e); setActive(e.key === 'ArrowDown' ? L.i + 1 : Math.max(-1, L.i - 1)); return; }
  if ((e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey && L.i >= 0) { stop(e); pick(L.i); return; }
  if (e.key === 'Escape') { stop(e); L.dis = { ta: L.ta, at: L.at }; closeList(); }
}

// ------------------------------------------------------------ 4. i nomi in blu: lo strato specchio dietro la casella
// La casella e lo specchio hanno lo stesso carattere, gli stessi margini e la stessa larghezza (presi dalla casella, non scritti a mano),
// così le righe vanno a capo negli stessi punti. Il testo della casella diventa trasparente solo quando c'è un nome da colorare.
export const box = (html) => `<div class="mnw"><div class="mnm" aria-hidden="true"></div>${html}</div>`;
const PROPS = ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontStretch', 'fontVariant', 'fontFeatureSettings', 'fontVariationSettings', 'fontKerning',
  'lineHeight', 'letterSpacing', 'wordSpacing', 'textTransform', 'textIndent', 'textAlign', 'tabSize', 'whiteSpace', 'overflowWrap', 'wordBreak', 'direction',
  'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'];
let hlOff = false;   // lo specchio non andava a capo come la casella: niente blu fino al prossimo caricamento della pagina
// Spazio che il browser mette dentro la casella oltre ai margini (Safari su iPhone: circa 3 px per lato, non si toglie): si misura una volta
// con una riga lunga senza a capo, nella casella e in un div uguale. Se la differenza è strana, niente blu.
let inset = null;
function measureInset(cs) {
  const ta = document.createElement('textarea'), d = document.createElement('div');
  const base = 'position:absolute;left:-9999px;top:0;visibility:hidden;width:40px;height:40px;border:0;padding:0;margin:0;overflow:hidden;white-space:pre;box-sizing:content-box;';
  ta.setAttribute('wrap', 'off');
  ta.setAttribute('aria-hidden', 'true');
  ta.tabIndex = -1;
  ta.style.cssText = base;
  d.style.cssText = base;
  for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'wordSpacing', 'fontFeatureSettings']) { ta.style[k] = cs[k]; d.style[k] = cs[k]; }
  const probe = 'MWil0@ '.repeat(10);   // solo per misurare, non si vede
  ta.value = probe;
  d.textContent = probe;
  document.body.append(ta, d);
  const diff = ta.scrollWidth - d.scrollWidth;
  ta.remove(); d.remove();
  if (Math.abs(diff) <= 1) return 0;
  if (diff >= 2 && diff <= 10) return diff / 2;
  hlOff = true;
  return 0;
}
const RO = typeof ResizeObserver === 'function' ? new ResizeObserver((es) => es.forEach((e) => syncOne(e.target.closest('.mnw')))) : null;
const watched = new WeakSet();
export function sync() { $$('.mnw').forEach(syncOne); }
// un nome automatico (foto2) che non è di nessuna foto: quella foto è stata tolta
const GONE = /(?<![\p{L}\p{N}_@])@(?:foto|photo)\s?\d{1,2}(?![\p{L}\p{N}_])/giu;
function lost(tool, v) {
  const ms = W.marks(tool, v);
  return [...v.matchAll(GONE)].map((m) => ({ a: m.index, b: m.index + m[0].length, no: true })).filter((o) => !ms.some((x) => o.a < x.b && o.b > x.a));
}
const spans = (tool, v) => W.marks(tool, v).concat(lost(tool, v)).sort((p, q) => p.a - q.a);
function mirrorHtml(v, rs) {
  let out = '', at = 0;
  for (const { a, b, no } of rs) { out += esc(v.slice(at, a)) + `<mark class="mn-h${no ? ' no' : ''}">${esc(v.slice(a, b))}</mark>`; at = b; }
  return out + esc(v.slice(at)) + (!v || v.endsWith('\n') ? '\u200b' : '');
}
function syncOne(w) {
  if (!w) return;
  const ta = $('textarea', w), m = $('.mnm', w);
  if (!ta || !m || !ta.offsetParent) return;
  if (RO && !watched.has(ta)) { watched.add(ta); RO.observe(ta); }
  const cs = getComputedStyle(ta), st = m.style;
  for (const k of PROPS) if (st[k] !== cs[k]) st[k] = cs[k];
  if (inset === null) inset = measureInset(cs);
  if (inset) { st.paddingLeft = parseFloat(cs.paddingLeft) + inset + 'px'; st.paddingRight = parseFloat(cs.paddingRight) + inset + 'px'; }
  st.left = ta.offsetLeft + ta.clientLeft + 'px';
  st.top = ta.offsetTop + ta.clientTop + 'px';
  st.width = ta.clientWidth + 'px';
  st.height = ta.clientHeight + 'px';
  const tool = cur(), v = ta.value;
  const rs = !hlOff && live(tool) ? spans(tool, v) : [];
  const html = mirrorHtml(v, rs);
  if (m.__h !== html) { m.innerHTML = html; m.__h = html; }
  m.scrollTop = ta.scrollTop;
  w.classList.toggle('on', rs.length > 0 && fits(ta, m));
}
// controllo di sicurezza: con il testo più lungo della casella, specchio e casella devono essere alti uguali (stessi a capo)
function fits(ta, m) {
  if (hlOff) return false;
  if (ta.scrollHeight <= ta.clientHeight + 4) return true;
  const h = m.style.height;
  m.style.height = '0px';
  const mh = m.scrollHeight;
  m.style.height = h;
  m.scrollTop = ta.scrollTop;
  if (Math.abs(mh - ta.scrollHeight) <= 3) return true;
  hlOff = true;
  return false;
}
// casella arrivata all'altezza massima: si deve vedere la riga dove sta il cursore (incollando un testo lungo restava in cima)
export function seeCaret(ta) {
  if (!ta || ta !== document.activeElement || ta.scrollHeight <= ta.clientHeight + 1) return;
  const n = ta.value.length, p = ta.selectionStart;
  if (p >= n) { ta.scrollTop = ta.scrollHeight; return; }
  const r = charRect(ta, p), b = ta.getBoundingClientRect();
  if (!r) ta.scrollTop = Math.round((p / n) * ta.scrollHeight - ta.clientHeight / 2);
  else if (r.top < b.top + 14) ta.scrollTop -= b.top + 14 - r.top;
  else if (r.bottom > b.bottom - 10) ta.scrollTop += r.bottom - b.bottom + 10;
}
// rettangolo del carattere in posizione pos (la @), letto dallo specchio
function charRect(ta, pos) {
  const w = ta.closest('.mnw'), m = w && $('.mnm', w);
  if (!m) return null;
  syncOne(w);
  const tw = document.createTreeWalker(m, NodeFilter.SHOW_TEXT);
  let n, left = pos;
  while ((n = tw.nextNode())) {
    if (left < n.length) {
      const r = document.createRange();
      r.setStart(n, left);
      r.setEnd(n, left + 1);
      const b = r.getClientRects()[0] || r.getBoundingClientRect();
      return b && b.height ? { left: b.left, top: b.top, bottom: b.bottom } : null;
    }
    left -= n.length;
  }
  return null;
}
