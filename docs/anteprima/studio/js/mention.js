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
  document.addEventListener('input', (e) => { if (isTa(e.target) && !ren) { wrote = performance.now(); cut = /^delete/.test(e.inputType || ''); syncOne(e.target.closest('.mnw')); upd(true); } });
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
  // fuori dal pannello o dalla lista: si chiudono (un'altra miniatura apre il suo pannello col clic). Il pannello dopo il clic e non alla pressione:
  // chiudendosi scrive il nome e ridisegna la fila, e il clic di chi ha premuto lì (+, ×, diritti) andrebbe perso. Genera invece deve già partire
  // col nome nuovo. Se il clic non arriva (il dito scorre, o in Safari ha toccato un punto vuoto) si chiude lo stesso
  document.addEventListener('pointerdown', (e) => {
    const x = e.target;
    onTile = !!(x.closest && x.closest('[data-mt]'));
    late = P && !onTile && !(x.closest && x.closest('#mnc')) ? ++press : 0;
    if (L.open && !(x.closest && x.closest('#mnl')) && x !== L.ta) closeList();
  }, true);
  const shut = (n) => { if (n && n === late) closePanel(false); };
  document.addEventListener('click', (e) => { if (late && e.target.closest && e.target.closest('.go')) shut(late); else if (late) setTimeout(shut, 0, late); }, true);
  document.addEventListener('pointercancel', () => { if (late) setTimeout(shut, 0, late); }, true);
  document.addEventListener('pointerup', () => { if (late) setTimeout(shut, 400, late); }, true);
  document.addEventListener('cancel', (e) => { if (e.target && e.target.id === 'fin') pend = null; }, true);
  addEventListener('resize', () => { closeList(); anchorPanel(); sync(); });
  const v = window.visualViewport;   // la tastiera del telefono accorcia solo questa
  if (v) for (const k of ['resize', 'scroll']) v.addEventListener(k, place);
  addEventListener('hashchange', () => { closeList(); closePanel(false); });
  on('work', (e) => {
    if (!e || e.part === 'list') return;
    if (e.part === 'slots' && P) paintPanel();
    if (e.part === 'slots') tell(cur());
    sync();
  });
}

// ------------------------------------------------------------ 1. la fila delle foto
// hat-1 = nella Home c'è il «+» ma nessuna foto: sta accanto al testo e la barra non si alza (con le foto la fila va sopra)
const solo = (h) => S.r === 'home' && !!h && !h.includes('class="hat-t');
export const trayHtml = (tool) => { const h = trayIn(tool); return `<div class="hatw${solo(h) ? ' hat-1' : ''}" id="hatw">${h}</div>`; };
const shown = new Set();   // miniature già mostrate: l'entrata morbida solo la prima volta
function trayIn(tool) {
  if (!live(tool)) return '';
  const c = W.form(tool).cast, home = S.r === 'home';
  // pagine Video e Foto, ancora senza foto: una striscia sola, alta come la fila, così aggiungendone una non si muove niente
  if (!c.length && !home) {
    return `<button type="button" class="hat-z" data-up="hnew"><span class="hat-zi">${ic('plus', 18, 2)}</span><span class="hat-zt"><b>${esc(t('s.at.add'))}</b><small class="z-pc">${esc(t('s.ref.how'))}</small><small class="z-tel">${esc(t('s.ref.what'))}</small></span><b class="hat-zd" aria-hidden="true">${esc(t('s.ref.drop'))}</b></button>`;
  }
  const st = { said: W.named(tool), out: W.leftOut(tool), iss: W.castIssues(tool), tool }, free = W.room(tool) > 0;
  const add = `<button type="button" class="hat-a" data-up="hnew" ${free ? '' : 'aria-disabled="true"'} aria-label="${esc(t('s.at.add'))}" title="${esc(t('s.at.add'))}">${free ? ic('plus', 18, 2) : ''}${c.length ? `<small class="num">${W.count(tool)}/${W.cap(tool)}</small>` : ''}</button>`;
  const ck = home && c.length ? `<label class="ck hat-ck"><input type="checkbox" id="rights" ${W.rightsOk(tool) ? 'checked' : ''}><span class="ckb">${ic('check', 11, 2.6)}</span>${rightsTxt(tool)}</label>` : '';
  return `<div class="hat" role="group" aria-label="${esc(t('s.ref.tray'))}">${add}${c.map((x) => tile(x, st)).join('')}</div>${ck}`;
}
// la frase accanto alla spunta si allunga quando in una foto si vede qualcuno: il posto è sempre quello della lunga, se no la barra si alzerebbe da sola
export const rightsTxt = (tool) => `<span class="ck-t" data-w="${esc(t('tr.dec.both'))}"><span>${esc(t(W.needFaces(tool) ? 'tr.dec.both' : 'tr.dec.rights'))}</span></span>`;
const loading = (s) => s.status === 'up' || s.status === 'check';
function tile(x, { said, out, iss, tool }) {
  const id = String(x.id), fresh = shown.has(id) ? '' : ' fresh', s = x.imgs[0], no = wrong(tool, x, iss), bad = !!no && no.s.status === 'bad', w = !!no && !bad, who = x.kind === 'c', open = !!P && P.id === id;
  shown.add(id);
  return `<span class="hat-t${bad ? ' bad' : ''}${w ? ' warn' : ''}${x.imgs.length > 1 ? ' stk' : ''}${out.has(x.id) ? ' out' : ''}${open ? ' on' : ''}${fresh}" data-k="${id}">`
    + `<button type="button" class="hat-b" data-mt="${id}" aria-haspopup="dialog" aria-expanded="${open}" aria-label="${esc(t(who ? 's.ref.tile.c' : 's.ref.tile.p', { name: x.name }) + (no ? '. ' + no.why : ''))}"${no ? ` title="${esc(no.why)}"` : ''}>${s.url ? `<img src="${esc(s.url)}" alt="" draggable="false">` : `<span class="hat-0">${ic('foto', 18)}</span>`}`
    + `${x.imgs.some(loading) ? `<i class="rg-w" role="status" aria-label="${esc(t('s.up.check'))}"></i>` : ''}${bad || w ? `<i class="rg-x">${ic('info', 13)}</i>` : ''}${who ? `<i class="hat-k">${ic('user', 10, 2.2)}</i>` : ''}<span class="hat-c${said.has(x.id) ? ' in' : ''}${W.isAuto(x) ? ' hat-n' : ''}"><i aria-hidden="true">@</i>${esc(x.name)}</span></button>`
    + `<button type="button" class="hat-x" data-mtx="${id}" aria-label="@${esc(x.name)}: ${esc(t('s.at.del.s'))}" title="${esc(t('s.at.del.s'))}">${ic('x', 10, 2.6)}</button></span>`;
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
// perché una foto non va, col suo nome, a chi usa un lettore di schermo: a schermo lo dicono il bordo della miniatura e la riga sotto il testo.
// Una riga nascosta sempre sua: quelle a schermo si ridisegnano di continuo e la stessa frase verrebbe ripetuta
let told = '';
function tell(tool) {
  const iss = live(tool) ? W.castIssues(tool) : [], x = live(tool) ? W.form(tool).cast.find((y) => wrong(tool, y, iss)) : null, now = x ? `@${x.name}: ${wrong(tool, x, iss).why}` : '';
  if (now === told) return;
  told = now;
  let b = $('#mnsay');
  if (!b) {
    if (!now) return;
    b = document.createElement('p');
    b.id = 'mnsay'; b.className = 'sr';
    b.setAttribute('role', 'alert');
    document.body.append(b);
  }
  b.textContent = x && P && P.id === String(x.id) ? '' : now;   // col pannello aperto lo dice già lui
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
  if (!live(tool)) return '';
  const iss = W.castIssues(tool), x = W.unsaid(tool).find((y) => !wrong(tool, y, iss)), gone = x ? null : W.orphans(tool, W.form(tool).prompt)[0];   // una foto che non va prima si cambia
  if (!x && !gone) return '';
  const name = x ? '@' + x.name : W.form(tool).prompt.slice(gone.a, gone.b), [a, z] = t(x ? 's.ref.off' : 's.ref.gone', { name: '\0' }).split('\0').map(esc);
  // tre pezzi: il nome, «non è nel testo» (tip-r) e la domanda (tip-q). Nella Home, se non c'è posto, spariscono da destra (fitTip in bar.js)
  const q = x ? z.search(/\s?:/) : -1, rest = q < 0 ? z : `<span class="tip-r">${z.slice(0, q)}</span><span class="tip-q">${z.slice(q)}</span>`;
  return `<span class="tip-t">${a}<b>${esc(name)}</b>${rest}</span>${x ? `<button type="button" data-mins="${x.id}">${esc(t('s.ref.ins'))}</button>` : ''}`;
}
export const hintHtml = (tool) => { const h = tip(tool); return h || (live(tool) && W.hasCast(tool)) ? `<span class="hat-h">${h}</span>` : ''; };

// ------------------------------------------------------------ foto che arrivano: scelte col «+», trascinate, incollate
// how: 'pick', 'drop', 'paste'. Con una sola, scelta o trascinata, si apre il suo pannello; incollando si resta nel testo
export function add(tool, files, how) {
  if (!W.V.models) { toast(t('tr.go.wait')); return; }
  // foto ancora chiuse per questo account: lo si dice a chi lascia una foto. Chi lascia nella Home un video di solito ne vuole le clip: gli si dice dove
  if (!W.castOn(tool)) {
    const has = (k) => files.some((f) => String(f.type).startsWith(k + '/') || G.mimeOf(f, k));
    if (has('image')) toast(t('s.ref.soon')); else if (S.r === 'home' && has('video')) toast(t('s.ref.vid'));
    return;
  }
  if (!W.canPick(tool)) return;
  const p = how === 'pick' && pend && pend.tool === tool ? pend : null, xs = W.addRefs(tool, files, p && p.name), ta = box_();
  pend = null;
  if (!xs.length) return;
  if (S.r === 'home') openBar();   // telefono: la barra si apre, così si vedono i nomi e il testo dove usarli
  if (!p) { if (how !== 'paste' && xs.length === 1) openPanel(String(xs[0].id)); return; }
  // chiesta dalla lista con la @ sola: al suo posto va il nome che ha preso la foto (quello scritto dopo la @ è già nel testo)
  if (!p.name && ta && ta.value[p.at] === '@') putName(ta, p.at, p.at + 1, xs[0].name);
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
  const naming = !!a && a.id === 'mncn';   // si sta dando il nome a una foto: un'immagine incollata lì è la prossima, e si passa al suo nome
  if (a && !isTa(a) && !naming && a.matches('input:not([type="checkbox"]), textarea, select, [contenteditable]')) return;   // si sta scrivendo altrove
  const fs = pics(dt);
  if (!fs.length || !bare(dt.getData('text/plain').trim(), fs)) return;
  e.preventDefault();
  add(tool, fs, naming ? 'drop' : 'paste');
}
// dove si lascia una foto trascinata sulla pagina: la casella del testo
export const dropBox = () => { const tool = cur(), ta = W.REFS[tool] && !over() ? box_() : null; return ta ? ta.closest('.cmp, .win-pr') : null; };

function remove(tool, id) {
  if (P && P.id === String(id)) closePanel(false, true);
  W.removeRef(tool, id);
}
// clic dalla pagina (studio.js → tools.js): miniatura, la sua ×, «Inserisci»
export function click(x, d, e) {
  if (d.up === 'hnew') {
    pend = null;   // «+» premuto a mano: niente nome rimasto da una @ di prima
    const no = live(cur()) ? W.noRoom(cur()) : '';
    if (no) { toast(no); return true; }
  }
  if (d.mt) { if (P && P.id === d.mt) { if (!e || !(e.detail > 1)) closePanel(false); } else openPanel(d.mt); return true; }
  if (d.mtx) { remove(cur(), d.mtx); return true; }
  if (d.mins) { put(W.refOf(cur(), d.mins)); return true; }
  return false;
}

// ------------------------------------------------------------ 2. il pannello di una foto
let P = null;      // { tool, id }
let late = 0, press = 0;   // premuto fuori dal pannello (il numero della pressione): si chiude dopo il clic
let onTile = false;   // premuto su una miniatura: ci pensa il clic. In Safari un pulsante non prende il fuoco, che va a quello che lo contiene
let ren = false;   // il nome sta cambiando nel testo: il fuoco passa un attimo dalla casella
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
    if (P && !late && !onTile && !ren && to && !p.contains(to) && !(to.closest && to.closest('[data-mt]'))) closePanel(false);
  });
  return p;
}
// tutto al suo posto e della stessa misura, che sia un personaggio o un'altra foto: cambiano solo le parole e il «+» delle altre viste
function skeleton(x) {
  return `<div class="seg mnc-k" role="group" data-seg="mnc" aria-label="${esc(t('s.at.kind'))}"><span class="sth" aria-hidden="true"></span>`
    + `<button type="button" data-mk="c">${ic('user', 14)}${esc(t('s.at.char'))}</button><button type="button" data-mk="p">${ic('foto', 14)}${esc(t('tr.t2i.short'))}</button></div>`
    + `<div class="mnc-v"></div><label class="mnc-n"><span aria-hidden="true">@</span><input type="text" id="mncn" value="${esc(x.name)}" maxlength="24" aria-label="${esc(t('s.ref.name'))}" aria-describedby="mncs" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"></label>`
    + `<p class="mnc-s" id="mncs" role="status"></p><button type="button" class="mnc-p"><span></span></button>`;
}
function viewsHtml(tool, x) {
  const warn = new Set(W.castIssues(tool).map((i) => i.s)), more = x.imgs.length > 1, free = x.kind === 'c' && x.imgs.length < W.views(tool);
  return x.imgs.map((s) => `<span class="mnc-i${s.status === 'bad' ? ' bad' : ''}${warn.has(s) ? ' warn' : ''}">${s.url ? `<img src="${esc(s.url)}" alt="" draggable="false">` : ic('foto', 18)}${loading(s) ? '<i class="rg-w"></i>' : ''}${s.status === 'bad' || warn.has(s) ? `<i class="rg-x">${ic('info', 13)}</i>` : ''}${loading(s) ? '' : `<button type="button" class="mnc-c" data-msw="${s.uid}" aria-label="${esc(t('prof.photo_change'))}" title="${esc(t('prof.photo_change'))}"><i>${ic('retry', 15)}</i></button>`}${more ? `<button type="button" class="hat-x" data-mrm="${s.uid}" aria-label="${esc(t('s.at.del.s'))}">${ic('x', 10, 2.6)}</button>` : ''}</span>`).join('')
    + (free ? `<button type="button" class="mnc-a" data-mang="1">${ic('plus', 15, 2)}<small>${esc(t('s.cast.angle.s'))}</small></button>` : '');
}
// la foto che non va (rifiutata, o di misure che il modello non prende) e perché
function wrong(tool, x, iss = W.castIssues(tool)) {
  const bad = x.imgs.find((s) => s.status === 'bad'), i = bad ? null : iss.find((y) => x.imgs.includes(y.s)), m = i && W.model(tool);
  return bad ? { s: bad, why: bad.err || t('js.err') } : i ? { s: i.s, why: t('s.cast.img', { model: m ? m.name : '', why: t('tr.e.' + i.code, { min: i.min, max: i.max }) }) } : null;
}
const NAME_NO = { bad: 's.cast.name.bad', word: 's.ref.name.no', twice: 's.ref.twice' };
function paintPanel() {
  const p = $('#mnc'), x = P && W.refOf(P.tool, P.id);
  if (!P || !p) return;
  if (!x) { closePanel(false, true); return; }
  const isC = x.kind === 'c', v = W.tidyName($('#mncn', p).value), e = W.nameErr(P.tool, x, v), no = wrong(P.tool, x), err = NAME_NO[e] ? t(NAME_NO[e]) : no ? no.why : '', say = (s, txt) => { const b = $(s, p); if (b.textContent !== txt) b.textContent = txt; };
  $$('[data-mk]', p).forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.mk === 'c') === isC)));
  // le viste ridisegnate col fuoco dentro (foto cambiata, vista aggiunta o tolta): il fuoco resta lì, o Esc e Tab non saprebbero più del pannello
  const vs = $('.mnc-v', p), a = document.activeElement, had = vs.contains(a) ? (a.dataset.mang ? '[data-mang]' : a.dataset.mrm ? '[data-mrm]' : '[data-msw]') : '';
  if (redraw(vs, viewsHtml(P.tool, x)) && had && !vs.contains(document.activeElement)) ($(had, vs) || $('button', vs) || p).focus({ preventScroll: true });
  // la riga sotto il nome spiega a cosa serve, o cosa non va: sta sempre allo stesso posto. Con una foto che non va il pulsante serve a cambiarla
  say('.mnc-s', err || t(isC ? (P.tool === 'foto' ? 's.ref.c.s.i' : 's.ref.c.s') : 's.ref.p.s'));
  $('.mnc-s', p).classList.toggle('err', !!err);
  $('#mncn', p).setAttribute('aria-invalid', String(!!NAME_NO[e]));
  say('.mnc-p span', no ? t('prof.photo_change') : t('s.ref.put', { name: '@' + (e ? x.name : v) }));
  $('.mnc-p', p).dataset.mgo = no ? no.s.uid : '';
  glideAll();
  anchorPanel();
}
function openPanel(id) {
  const tool = cur(), x = W.refOf(tool, id);
  if (!x || !live(tool)) return;
  if (P) closePanel(false);
  closeList();
  const p = panelEl();
  late = 0; onTile = false;
  P = { tool, id: String(id) };
  p.classList.remove('open');
  p.innerHTML = skeleton(x);
  p.setAttribute('aria-label', t('s.at.panel'));
  // lasciata sulla pagina con la colonna scorsa: prima si vede la sua miniatura, se no il pannello si aprirebbe lontano da lei
  const b = $(sel(id));
  if (b && S.r !== 'home') b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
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
// il nome cambia anche nella casella che si ha davanti (se è di quello strumento: con «indietro» la pagina è già un'altra); il cursore resta sulla stessa parola
function rename(tool, id, v) {
  const ta = tool === cur() ? box_() : null, x = W.refOf(tool, id), ms = ta && x ? W.marks(tool, ta.value).filter((m) => m.x === x) : [], e = W.rename(tool, id, v), now = W.form(tool).prompt;
  if (e || !ta || ta.value === now) return e;
  const to = (c) => ms.reduce((s, m) => (m.b <= c ? s + (ta.value[m.a] === '@' ? 1 : 0) + x.name.length - (m.b - m.a) : s), c), a = to(ta.selectionStart), b = to(ta.selectionEnd);
  // scritto come se fosse battuto, così Ctrl+Z torna ancora indietro: serve il fuoco nella casella, che poi torna dov'era. Col dito aprirebbe la tastiera
  // e con la barra chiusa la aprirebbe: lì si cambia e basta
  if (ms.length && !touchy() && !(S.r === 'home' && folded())) {
    const at = document.activeElement, from = ms[0].a, end = ms[ms.length - 1].b;
    ren = true;
    replaceRange(ta, from, end, now.slice(from, now.length - (ta.value.length - end)));
    if (at === document.body || !at) ta.blur(); else if (at !== ta) at.focus({ preventScroll: true });
    ren = false;
  }
  if (ta.value !== now) ta.value = now;
  ta.setSelectionRange(a, b);
  API.typed(tool);
  return '';
}
export function closePanel(back, drop) {
  late = 0;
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
  // col dito: il nome che ha dato la pagina si seleziona al primo tocco, così si scrive subito il proprio
  if (x && !P.sel && e.target.id === 'mncn' && touchy() && W.isAuto(x)) { P.sel = true; e.target.select(); }
  if (!b || !x) return;
  const d = b.dataset, swap = d.msw || d.mgo;
  if (swap) { API.pick(tool, `w:${x.id}:${swap}`); return; }
  if (d.mk) { commit(); if (!W.setKind(tool, x.id, d.mk)) paintPanel(); return; }
  if (d.mang) { API.pick(tool, 'r:' + x.id); return; }
  if (d.mrm) { const s = x.imgs.find((y) => String(y.uid) === d.mrm); if (s) W.removeSlot(tool, s); return; }
  if (d.mgo === '') { if (commit()) return; closePanel(false, true); put(x); }
}
// @nome nel testo, dove stava il cursore (in fondo se non ci si è mai scritto). Con del testo selezionato si aggiunge dopo: col pannello aperto la
// selezione non si vede, e prendendo il suo posto cancellerebbe quello che uno ha scritto
const seen = new WeakSet();
function put(x) {
  const ta = box_();
  if (!ta || !x) return;
  const a = seen.has(ta) ? ta.selectionEnd : ta.value.length, pre = ta.value.slice(0, a);
  putName(ta, a, a, x.name, pre && !/\s$/.test(pre) ? ' ' : '');
}

// ------------------------------------------------------------ 3. la lista delle foto dopo una @
const L = { open: false, ta: null, at: -1, tok: '', items: [], i: 0, by: '', dis: null };   // by = la voce scelta con le frecce o col puntatore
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
let wrote = 0, cut = false, here = null;   // l'ultima lettera scritta (o cancellata: cut) e la @ messa adesso: { ta, at, end }
const kOf = (o) => (o.add ? '+' : (o.as ? 'as:' : 'n:') + o.x.id);
// typed = si sta scrivendo. La lista si apre solo così: passando su un nome con le frecce o col clic non deve uscire, né fermare le frecce
function upd(typed) {
  const ta = document.activeElement;
  if (!isTa(ta)) { closeList(); return; }
  const tool = cur();
  if (!W.REFS[tool] || !W.castOn(tool) || ta.selectionStart !== ta.selectionEnd) { closeList(); return; }
  const m = /(?:^|[^\p{L}\p{N}_@])@([\p{L}\p{N}'’.-]{0,24})$/u.exec(ta.value.slice(0, ta.selectionStart));
  if (!m) { L.dis = here = null; closeList(); return; }
  const at = ta.selectionStart - m[1].length - 1, tok = m[1], q = low(tok), now = typed || performance.now() - wrote < 120;   // su certi telefoni il cursore si sposta un attimo dopo la lettera
  if (!now && !L.open) return;
  if (now && !tok && !cut) here = { ta, at, end: 0 };
  const own = !!here && here.ta === ta && here.at === at && (now || ta.selectionStart <= here.end);
  if (own && now) here.end = ta.selectionStart;
  // dentro una parola già scritta («@don|na») scegliendo ne resterebbe un pezzo. Con la @ messa adesso davanti a una parola («Ecco @|scena») invece serve
  if (!own && /[\p{L}\p{N}_]/u.test(ta.value[ta.selectionStart] || '')) { closeList(); return; }
  if (L.dis && L.dis.ta === ta && L.dis.at === at) { closeList(); return; }   // chiusa con Esc su questa @
  const all = W.form(tool).cast.map((x) => ({ x, n: x.name }));
  const hit = (n) => low(n).startsWith(q) ? 0 : low(n).split(/[\s'’.-]+/).some((w) => w.startsWith(q)) ? 1 : 2;
  const items = all.filter((o) => !q || hit(o.n) < 2).sort((a, b) => hit(a.n) - hit(b.n));
  // un nome nuovo: lo può prendere una foto che ha ancora quello automatico, o la prossima
  // («@giacca.» è la fine della frase; «@fo» è l'inizio di foto1, che c'è già)
  const nice = tok.length > 1 && W.tidyName(tok) === tok && !all.some((o) => !hit(o.n)) && !W.nameErr(tool, null, tok) ? tok : '';
  if (nice) all.filter((o) => W.isAuto(o.x)).forEach((o) => items.push({ x: o.x, as: nice }));
  if (W.room(tool) > 0 && (nice || !q)) items.push({ add: true, name: nice });
  // niente da scegliere, anche quando il nome è scritto per intero ed è l'unico: la lista coprirebbe i comandi e Invio non andrebbe a capo
  if (!items.length || (items.length === 1 && items[0].n && low(items[0].n) === q)) { closeList(); return; }
  const same = L.open && L.ta === ta && L.at === at;
  if (!same) L.by = '';
  // già scelta è solo una foto che si chiama così: «Usa il nome» e «Nuova foto» si scelgono apposta, Invio deve poter andare a capo
  const mine = L.by ? items.findIndex((o) => kOf(o) === L.by) : -1;
  Object.assign(L, { ta, at, tok, items, i: mine >= 0 ? mine : items[0].n || !q ? 0 : -1 });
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
  return `<div class="mnl-o${o.add ? ' add' : ''}" role="option" id="mnl-${i}" data-mi="${i}" aria-selected="${i === L.i}"${o.as ? ` aria-label="${esc(lab)} (@${esc(o.x.name)})"` : ''}>${pic}${txt}</div>`;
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
  L.by = kOf(L.items[L.i]);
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
// @nome al posto di [a, b]. La lista non si riapre su questo nome e, se dopo c'è già uno spazio, il cursore lo supera: si continua a scrivere
function putName(ta, a, b, name, pre = '') {
  const at = a + pre.length, end = at + name.length + 1;
  L.dis = { ta, at };
  replaceRange(ta, a, b, pre + '@' + name + (/^[\s.,;:!?)]/.test(ta.value.slice(b)) ? '' : ' '));
  if (/\s/.test(ta.value[end] || '') && ta.value[end] !== '\n' && ta.selectionStart === end) ta.setSelectionRange(end + 1, end + 1);
}
function pick(i) {
  const o = L.items[i], ta = L.ta;
  if (!o || !ta) return;
  const tool = cur(), at = L.at, end = ta.selectionStart, n = o.add ? o.name : o.as || o.n;
  closeList();
  // «Nuova foto @giacca»: il nome resta nel testo, poi si sceglie la foto. Con la @ sola il nome arriva insieme alla foto
  if (n) putName(ta, at, end, n);
  if (o.as) rename(tool, o.x.id, o.as);
  if (o.add) { pend = { tool, name: o.name, at }; API.pick(tool, 'hnew'); }
}

// ------------------------------------------------------------ tastiera (in cattura)
function onKeyCap(e) {
  if (e.isComposing || e.keyCode === 229) return;
  const p = $('#mnc'), tg = e.target, d = (tg && tg.dataset) || {};
  if (P && p && (p.contains(tg) || d.mt === P.id || tg === document.body)) {
    if (e.key === 'Escape') { stop(e); closePanel(true, true); return; }
    // Tab gira dentro il pannello e le cifre non cambiano pagina, come nel pannello delle impostazioni (bar.js)
    if (e.key === 'Tab') {
      const f = $$('button, input', p).filter((x) => x.offsetParent), i = f.indexOf(document.activeElement);
      stop(e);
      f[i < 0 ? (e.shiftKey ? f.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus({ preventScroll: true });
      return;
    }
    if (/^[0-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) e.stopPropagation();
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
const spans = (tool, v) => W.marks(tool, v).concat(W.orphans(tool, v)).sort((p, q) => p.a - q.a);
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
