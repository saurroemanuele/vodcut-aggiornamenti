// NoonFrame Studio · foto nella barra della Home e menzioni dei personaggi stile Discord.
// Emanuele, 25 dic 2026 (con gli screenshot di Pollo AI): «anche in home devi poter allegare immagini, come nelle altre sezioni: facendo
// doppio clic puoi selezionare se è un personaggio o ambientazione, poi puoi nominarlo e taggarlo; inoltre la cosa del tag la voglio anche
// nelle altre chat: o scrivi il nome della persona e lo rileva in automatico oppure puoi taggarlo, stile Discord».
// Tutto sopra lo stesso modulo della pagina dello strumento (W.form(tool).cast): passando dalla Home alla pagina Video o Foto resta tutto.
//  1. Home: riquadro «+» e miniature dentro la barra, solo se un modello sa usare le foto (W.castOn: i file aperti all'account).
//     Clic o doppio clic su una miniatura apre il pannello: Personaggio / Ambientazione, nome con la @, Principale.
//  2. Menzioni: scrivendo @ nella barra della Home (#pr) o nella pagina (#wpr) si apre sotto il cursore la lista dei personaggi
//     (frecce, Invio o Tab, Esc, mouse). I nomi scritti senza @ si riconoscono come prima (W.named).
//  3. Evidenziazione: i nomi dei personaggi nel testo in blu, con uno strato specchio dietro la casella (testo della casella trasparente,
//     cursore visibile). Se lo specchio non va a capo come la casella si spegne da solo: meglio niente blu che una casella rotta.
import { t, $, $$, on } from './core.js';
import { esc, ic, viewY } from './ui.js';
import { roof } from './dock.js';
import { S, glideAll } from './kit.js';
import * as W from './work.js';

let API = {};
const TAS = ['pr', 'wpr'];   // caselle con le menzioni
const cur = () => (S.r === 'home' ? S.hk : S.r);
const tidy = (v) => String(v || '').trim().replace(/\s+/g, ' ');
const low = (s) => String(s).toLocaleLowerCase('it');
const isTa = (x) => !!x && x.tagName === 'TEXTAREA' && TAS.includes(x.id);
const stop = (e) => { e.preventDefault(); e.stopPropagation(); };
// come il server (readCast): una lettera all'inizio, al massimo 24 caratteri
const NAME_OK = /^\p{L}[\p{L}\p{N} '’.-]{0,23}$/u;
const named = (tool) => W.form(tool).cast.chars.map((x) => ({ x, n: tidy(x.name) })).filter((o) => o.n && !W.nameErr(tool, o.x));
const imgOf = (x) => (x ? x.imgs.find((s) => s.url) || null : null);
const sel = (k) => `[data-mt="${String(k).replace(/"/g, '')}"]`;

export function init(api) {
  API = api;
  document.addEventListener('keydown', onKeyCap, true);   // in cattura: prima di Esc e Invio di studio.js
  document.addEventListener('input', (e) => { if (isTa(e.target)) { syncOne(e.target.closest('.mnw')); upd(); } });
  document.addEventListener('selectionchange', () => { if (L.open || isTa(document.activeElement)) upd(); });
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
  document.addEventListener('dblclick', (e) => { const b = e.target.closest && e.target.closest('[data-mt]'); if (b && S.r === 'home') openPanel(cur(), b.dataset.mt, true); });
  document.addEventListener('cancel', (e) => { if (e.target && e.target.id === 'fin') pend = null; }, true);
  addEventListener('resize', () => { closeList(); anchorPanel(); sync(); });
  addEventListener('hashchange', () => { closeList(); closePanel(false); });
  on('work', (e) => {
    if (!e || e.part === 'list') return;
    if (e.part === 'slots' && e.tool) { paintTray(e.tool); namePend(e.tool); }
    sync();
  });
}

// ------------------------------------------------------------ 1. Home: «+» e miniature dentro la barra
const homeOn = (tool) => S.r === 'home' && !!W.REFS[tool] && W.castOn(tool);
// la barra intera accoglie le foto trascinate (tools.js, drop)
export const dropAttr = (tool) => (homeOn(tool) ? ' data-up="hnew"' : '');
export const placeholder = (tool) => (homeOn(tool) ? t(tool === 'foto' ? 's.at.ph.i' : 's.at.ph') : '');
// hat-1 = c'è il «+» ma nessuna foto: sta accanto al testo e la barra non si alza (con le foto la fila va sopra)
const solo = (h) => !!h && !h.includes('class="hat-t');
export const trayHtml = (tool) => { const h = trayIn(tool); return `<div class="hatw${solo(h) ? ' hat-1' : ''}" id="hatw">${h}</div>`; };
const seen = new Set();   // miniature già mostrate: l'entrata morbida solo la prima volta
function trayIn(tool) {
  if (!homeOn(tool)) return '';
  const f = W.form(tool), c = f.cast, use = W.castUse(tool), warn = new Set(W.castIssues(tool).map((x) => x.s));
  const room = c.chars.length < W.CAST.chars || c.scene.length < W.CAST.scene;
  const add = room ? `<button type="button" class="hat-a" data-up="hnew" aria-label="${esc(t('s.at.add'))}" title="${esc(t('s.at.add'))}">${ic('plus', 18, 2)}</button>` : '';
  const tiles = c.chars.map((x, i) => tile(tool, 'c:' + x.id, x.imgs[0], x, !!use[i], warn)).join('') + c.scene.map((s) => tile(tool, 's:' + s.uid, s, null, false, warn)).join('');
  const ck = W.hasCast(tool) ? `<label class="ck hat-ck"><input type="checkbox" id="rights" ${f.rights ? 'checked' : ''}><span class="ckb">${ic('check', 11, 2.6)}</span><span>${esc(t(W.needFaces(tool) ? 'tr.dec.both' : 'tr.dec.rights'))}</span></label>` : '';
  return `<div class="hat" role="group" aria-label="${esc(t('s.cast.t'))}">${add}${tiles}</div>${ck}`;
}
function tile(tool, key, s, x, inUse, warn) {
  const fresh = seen.has(key) ? '' : ' fresh';
  seen.add(key);
  const st = s ? s.status : 'none', busy = st === 'up' || st === 'check';
  const all = x ? x.imgs : [s];
  const bad = all.find((y) => y && y.status === 'bad'), w = all.some((y) => y && warn.has(y));
  const name = x ? tidy(x.name) : '';
  const lab = x ? (name ? t('s.at.tile.c', { name }) : t('s.at.tile.c0')) : t('s.at.tile.s');
  const cap = x ? `<span class="hat-c${inUse ? ' in' : ''}${name ? '' : ' no'}"><i aria-hidden="true">@</i>${esc(name)}</span>` : `<span class="hat-c sc" aria-hidden="true">${ic('foto', 12, 2)}</span>`;
  const media = s && s.url ? `<img src="${esc(s.url)}" alt="" draggable="false">` : `<span class="hat-0">${ic(x ? 'user' : 'foto', 18)}</span>`;
  const open = !!P && P.key === key;
  const why = bad ? bad.err || t('js.err') : '';
  return `<span class="hat-t ${st}${bad ? ' bad' : ''}${w && !bad ? ' warn' : ''}${x && x.imgs.length > 1 ? ' stk' : ''}${open ? ' on' : ''}${fresh}" data-k="${esc(key)}">`
    + `<button type="button" class="hat-b" data-mt="${esc(key)}" aria-haspopup="dialog" aria-expanded="${open}" aria-label="${esc(lab)}"${why ? ` title="${esc(why)}"` : ''}>${media}`
    + `${busy ? `<i class="rg-w" role="status" aria-label="${esc(t('s.up.check'))}"></i>` : ''}${bad || w ? `<i class="rg-x">${ic('info', 13)}</i>` : ''}${cap}</button>`
    + `<button type="button" class="hat-x" data-mtx="${esc(key)}" aria-label="${esc(t(x ? 's.cast.del' : 's.at.del.s'))}" title="${esc(t(x ? 's.cast.del' : 's.at.del.s'))}">${ic('x', 10, 2.6)}</button></span>`;
}
// foto caricate, tolte, controllate: solo le miniature (il testo e il resto della barra restano dove sono)
export function paintTray(tool) {
  const b = $('#hatw');
  if (!b || S.r !== 'home' || tool !== S.hk) return;
  const a = document.activeElement, d = (a && a.dataset) || {};
  const fk = d.mt || '', fx = d.mtx || '', fr = a && a.id === 'rights';
  const html = trayIn(tool);
  if (b.__h === html) { anchorPanel(); return; }
  b.innerHTML = html;
  b.classList.toggle('hat-1', solo(html));
  b.__h = html;
  const back = fk ? $(sel(fk)) : fx ? $(`[data-mtx="${fx}"]`) || $('.hat-a') || $('#pr') : fr ? $('#rights') : null;
  if (back) back.focus({ preventScroll: true });
  anchorPanel();
}
// «+» della Home: ogni foto diventa un personaggio (si sceglie dopo se è l'ambientazione); senza posto tra i personaggi va nell'ambientazione
export function addHome(tool, files) {
  if (!W.canPick(tool) || !W.castOn(tool)) return;
  const c = W.form(tool).cast, cr = Math.max(0, W.CAST.chars - c.chars.length), sr = Math.max(0, W.CAST.scene - c.scene.length);
  const want = pend && pend.tool === tool ? pend.name : '';
  pend = null;
  if (!cr && !sr) { W.addFiles(tool, 'cnew', files); return; }   // dice da sé quanti personaggi al massimo
  let first = '';
  files.slice(0, cr + sr).forEach((file, i) => {
    if (i < cr) {
      const x = W.addChar(tool);
      if (!x) return;
      if (!first && want) W.setCharName(tool, x.id, want);
      W.addFiles(tool, 'c:' + x.id, [file]);
      first = first || 'c:' + x.id;
    } else {
      W.addFiles(tool, 'scene', [file]);
      const s = c.scene[c.scene.length - 1];
      if (s) first = first || 's:' + s.uid;
    }
  });
  if (files.length > cr + sr) W.addFiles(tool, 'scene', files.slice(cr + sr));   // avvisa: al massimo tot foto
  if (first) openPanel(tool, first, true);
}
const parse = (tool, key) => {
  const id = String(key).slice(2);
  if (key[0] === 'c') { const x = W.charOf(tool, id); return x ? { x } : null; }
  const s = W.form(tool).cast.scene.find((y) => String(y.uid) === id);
  return s ? { s } : null;
};
function removeKey(tool, key) {
  const k = parse(tool, key);
  if (!k) return;
  if (P && P.key === key) closePanel(false);
  if (k.x) W.removeChar(tool, k.x.id);
  else W.removeSlot(tool, k.s);
}
// clic dalla pagina (studio.js → tools.js): miniatura e sua X
export function click(x, d) {
  if (d.up === 'hnew') pend = null;   // «+» premuto a mano: niente nome rimasto da una @ di prima
  if (d.mt) { if (S.r !== 'home') return false; openPanel(cur(), d.mt, false); return true; }
  if (d.mtx) { removeKey(cur(), d.mtx); return true; }
  return false;
}

// ------------------------------------------------------------ pannello della miniatura: Personaggio / Ambientazione, nome, Principale
let P = null;   // { tool, key, moving }
let pend = null;   // nome da dare al prossimo personaggio aggiunto dalla lista @ ({ tool, name, id?, fromList })
function panelEl() {
  let p = $('#mnc');
  if (p) return p;
  p = document.createElement('div');
  p.id = 'mnc';
  p.className = 'mnc';
  p.setAttribute('role', 'dialog');
  p.hidden = true;
  document.body.append(p);
  p.addEventListener('click', onPanelClick);
  p.addEventListener('input', onPanelInput);
  p.addEventListener('focusout', (e) => {
    const to = e.relatedTarget;
    if (P && to && !p.contains(to) && !(to.closest && to.closest('[data-mt]'))) closePanel(false);
  });
  return p;
}
function errOf(tool, k) {
  const all = k.x ? k.x.imgs : [k.s];
  if (k.x) { const e = W.nameErr(tool, k.x); if (e === 'bad') return t('s.cast.name.bad'); if (e === 'twice') return t('s.cast.name.twice'); }
  const bad = all.find((s) => s.status === 'bad');
  if (bad) return bad.err || t('js.err');
  const iss = W.castIssues(tool).find((i) => all.includes(i.s)), m = W.model(tool);
  return iss ? t('s.cast.img', { model: m ? m.name : '', why: t('tr.e.' + iss.code, { min: iss.min, max: iss.max }) }) : '';
}
function panelIn(tool, k) {
  const isC = !!k.x;
  const seg = `<div class="seg mnc-k" role="group" data-seg="mnc" aria-label="${esc(t('s.at.kind'))}"><span class="sth" aria-hidden="true"></span>`
    + `<button type="button" data-mk="c" aria-pressed="${isC}">${ic('user', 14)}${esc(t('s.at.char'))}</button>`
    + `<button type="button" data-mk="s" aria-pressed="${!isC}">${ic('foto', 14)}${esc(t('s.cast.scene.t'))}</button></div>`;
  if (!isC) return `${seg}<p class="mnc-s">${esc(t(tool === 'foto' ? 's.at.scene.s.i' : 's.at.scene.s'))}</p><p class="mnc-e" role="alert">${esc(errOf(tool, k))}</p>`;
  const x = k.x;
  const ang = x.imgs.length && x.imgs.length < W.CAST.per_char ? `<button type="button" class="mnc-ad" data-mang="1">${ic('plus', 12, 2.2)}${esc(t('s.cast.angle.s'))}</button>` : '';
  return `${seg}<label class="mnc-n"><span aria-hidden="true">@</span><input type="text" data-mname="${x.id}" value="${esc(x.name)}" maxlength="24" placeholder="${esc(t('s.cast.name.ph'))}" aria-label="${esc(t('s.cast.name'))}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done"></label>`
    + `<div class="mnc-r"><button type="button" class="chr-m" data-mmain="1" aria-pressed="${!!x.main}">${ic('star', 13)}${esc(t('s.cast.main'))}</button>${ang}</div>`
    + `<p class="mnc-e" role="alert">${esc(errOf(tool, k))}</p>`;
}
function focusIn(p) {
  const n = $('[data-mname]', p);
  if (n) { n.focus({ preventScroll: true }); const e = n.value.length; n.setSelectionRange(e, e); return; }
  const b = $('[data-mk][aria-pressed="true"]', p);
  if (b) b.focus({ preventScroll: true });
}
function openPanel(tool, key, focus) {
  const k = parse(tool, key);
  if (!k || S.r !== 'home') return;
  const p = panelEl(), same = !!P && P.key === key && !p.hidden;
  P = { tool, key, moving: false };
  if (!same) {
    p.classList.remove('open');
    p.innerHTML = panelIn(tool, k);
    p.setAttribute('aria-label', t('s.at.panel'));
    p.hidden = false;
    anchorPanel();
    glideAll();
    void p.offsetWidth;
    p.classList.add('open');
  } else anchorPanel();
  if (!same || focus) focusIn(p);
}
function closePanel(back) {
  if (!P) return;
  const key = P.key;
  P = null;
  const p = $('#mnc');
  if (p) { p.classList.remove('open'); p.hidden = true; p.innerHTML = ''; }
  markTiles();
  if (back) { const b = $(sel(key)); if (b) b.focus({ preventScroll: true }); }
}
function markTiles() {
  $$('.hat-t').forEach((x) => {
    const on = !!P && P.key === x.dataset.k;
    x.classList.toggle('on', on);
    const b = $('.hat-b', x); if (b) b.setAttribute('aria-expanded', String(on));
  });
}
// il pannello sta sopra la sua miniatura, così non copre il testo e Genera (sotto se sopra non c'è posto); se la miniatura non c'è più si chiude
function anchorPanel() {
  if (!P || P.moving) return;
  const p = $('#mnc');
  if (!p || p.hidden) return;
  const b = $(sel(P.key));
  if (!b || !b.offsetParent || S.r !== 'home') { closePanel(false); return; }
  markTiles();
  const r = b.getBoundingClientRect(), pw = p.offsetWidth, ph = p.offsetHeight;
  const v = viewY();
  let top = roof(b, ph, 8) - ph;
  if (top < v.top + 8) top = Math.max(v.top + 8, Math.min(r.bottom + 8, v.bottom - ph - 8));
  p.style.left = Math.round(Math.max(12, Math.min(r.left - 4, innerWidth - pw - 12))) + 'px';
  p.style.top = Math.round(top) + 'px';
}
function onPanelClick(e) {
  e.stopPropagation();
  const b = e.target.closest('button');
  if (!b || !P) return;
  const tool = P.tool, k = parse(tool, P.key);
  if (!k) { closePanel(false); return; }
  if (b.dataset.mk) { setKind(b.dataset.mk); return; }
  if (b.dataset.mmain && k.x) {
    const v = b.getAttribute('aria-pressed') !== 'true';
    W.setCharMain(tool, k.x.id, v);
    b.setAttribute('aria-pressed', String(v));
    paintTray(tool);
    return;
  }
  if (b.dataset.mang && k.x) API.pick(tool, 'c:' + k.x.id);
}
function onPanelInput(e) {
  const x = e.target;
  e.stopPropagation();
  if (!P || !x.dataset.mname) return;
  W.setCharName(P.tool, x.dataset.mname, x.value);
  const k = parse(P.tool, P.key), er = $('.mnc-e', $('#mnc'));
  if (k && er) er.textContent = errOf(P.tool, k);
  paintTray(P.tool);
  sync();
}
// Personaggio ↔ Ambientazione: le stesse foto passano dall'altra parte del modulo (nessun nuovo caricamento)
const lastName = new WeakMap();   // il nome di un personaggio diventato ambientazione: torna se si cambia idea
function setKind(kind) {
  const tool = P.tool, k = parse(tool, P.key), p = panelEl();
  if (!k || (kind === 'c') === !!k.x) return;
  P.moving = true;
  let nk = '';
  if (kind === 'c') {
    const x = W.sceneToChar(tool, k.s);
    if (x) { nk = 'c:' + x.id; const n = lastName.get(k.s); if (n && !tidy(x.name)) W.setCharName(tool, x.id, n); }
  } else if (k.x.imgs.length) {
    const n = tidy(k.x.name), s0 = k.x.imgs[0];
    if (W.charToScene(tool, k.x.id)) { nk = 's:' + s0.uid; if (n) lastName.set(s0, n); }
  }
  P.moving = false;
  if (!nk) {
    // non c'è posto dall'altra parte (lo dice l'avviso): la scelta torna com'era
    $$('[data-mk]', p).forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.mk === 'c') === !!k.x)));
    glideAll();
    return;
  }
  P.key = nk;
  paintTray(tool);
  p.innerHTML = panelIn(tool, parse(tool, nk));
  glideAll();
  anchorPanel();
  focusIn(p);
}
// un personaggio aggiunto dalla lista @ nella pagina dello strumento prende il nome scritto appena arriva la sua foto
function namePend(tool) {
  if (!pend || !pend.id || pend.tool !== tool) return;
  const x = W.charOf(tool, pend.id);
  if (!x) { pend = null; return; }
  if (!x.imgs.length) return;
  if (!tidy(x.name)) {
    W.setCharName(tool, x.id, pend.name);
    const inp = $(`[data-cname="${x.id}"]`);
    if (inp) inp.value = x.name;
    if (API.cards) API.cards(tool);
  }
  pend = null;
}

// ------------------------------------------------------------ 2. menzioni: la lista dei personaggi dopo una @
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
  const all = named(tool);
  const hit = (n) => low(n).startsWith(q) ? 0 : low(n).split(/[\s'’.-]+/).some((w) => w.startsWith(q)) ? 1 : 2;
  const items = all.filter((o) => !q || hit(o.n) < 2).sort((a, b) => hit(a.n) - hit(b.n)).map((o) => ({ n: o.n, x: o.x }));
  const nice = tok.length >= 2 && NAME_OK.test(tok) ? tok[0].toLocaleUpperCase('it') + tok.slice(1) : '';
  // personaggi con la foto ma ancora senza nome: si possono chiamare con quello che si sta scrivendo
  W.form(tool).cast.chars.filter((x) => !tidy(x.name) && x.imgs.length).forEach((x) => items.push({ x, unnamed: true, name: nice }));
  const c = W.form(tool).cast;
  if (c.chars.length < W.CAST.chars && !all.some((o) => low(o.n) === q && q)) items.push({ add: true, name: nice });
  if (!items.length) { closeList(); return; }
  const same = L.open && L.ta === ta && L.at === at;
  Object.assign(L, { ta, at, tok, items, i: same ? Math.min(L.i, items.length - 1) : 0 });
  paintList();
}
function hiName(n, tok) {
  return tok && low(n).startsWith(low(tok)) ? `<b>${esc(n.slice(0, tok.length))}</b>${esc(n.slice(tok.length))}` : esc(n);
}
function rowHtml(o, i) {
  const s = imgOf(o.x);
  const pic = o.add ? `<span class="mnl-p add">${ic('plus', 13, 2.2)}</span>` : `<span class="mnl-p">${s ? `<img src="${esc(s.url)}" alt="">` : ic('user', 13)}</span>`;
  const lab = o.add ? (o.name ? t('s.at.new.n', { name: o.name }) : t('s.cast.add')) : o.unnamed ? (o.name ? t('s.at.name.as', { name: o.name }) : t('s.at.noname')) : '';
  const txt = lab ? `<span class="mnl-t${o.unnamed && !o.name ? ' no' : ''}">${esc(lab)}</span>`
    : `<span class="mnl-t"><i aria-hidden="true">@</i>${hiName(o.n, L.tok)}</span>${o.x.main ? `<span class="mnl-s" title="${esc(t('s.cast.main'))}">${ic('star', 12)}</span>` : ''}`;
  return `<div class="mnl-o${o.add ? ' add' : ''}" role="option" id="mnl-${i}" data-mi="${i}" aria-selected="${i === L.i}">${pic}${txt}</div>`;
}
function paintList() {
  const l = listEl(), ta = L.ta;
  const head = L.items.some((o) => !o.add) ? `<div class="mnl-h" aria-hidden="true">${esc(t('s.cast.chars'))}</div>` : '';
  l.innerHTML = head + L.items.map(rowHtml).join('');
  l.setAttribute('aria-label', t('s.cast.chips'));
  const was = L.open;
  L.open = true;
  l.hidden = false;
  ta.setAttribute('aria-autocomplete', 'list');
  ta.setAttribute('aria-controls', 'mnl');
  ta.setAttribute('aria-expanded', 'true');
  ta.setAttribute('aria-activedescendant', 'mnl-' + L.i);
  placeList();
  if (!was) { l.classList.remove('open'); void l.offsetWidth; }
  l.classList.add('open');
}
function setActive(i) {
  L.i = (i + L.items.length) % L.items.length;
  $$('#mnl [data-mi]').forEach((o) => o.setAttribute('aria-selected', String(+o.dataset.mi === L.i)));
  const o = $('#mnl-' + L.i);
  if (o) o.scrollIntoView({ block: 'nearest' });
  if (L.ta) L.ta.setAttribute('aria-activedescendant', 'mnl-' + L.i);
}
function closeList() {
  if (!L.open) return;
  L.open = false;
  const l = $('#mnl');
  if (l) { l.classList.remove('open'); l.hidden = true; }
  if (L.ta) { L.ta.setAttribute('aria-expanded', 'false'); L.ta.removeAttribute('aria-activedescendant'); }
}
// la barra della Home si è spostata (tastiera del telefono): la lista e il pannello la seguono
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
  const tool = cur(), at = L.at, end = ta.selectionStart;
  closeList();
  if (o.add) {
    // «Nuovo personaggio @Marta»: la menzione resta nel testo (col nome scritto bene), poi si sceglie la foto
    if (o.name) replaceRange(ta, at, end, '@' + o.name + (/^\s/.test(ta.value.slice(end)) ? '' : ' '));
    addFromList(tool, o.name);
    return;
  }
  let n = o.n;
  if (o.unnamed) {
    if (!o.name) { focusName(tool, o.x); return; }
    W.setCharName(tool, o.x.id, o.name);
    const inp = $(`[data-cname="${o.x.id}"]`);
    if (inp) inp.value = o.name;
    if (API.cards) API.cards(tool);
    paintTray(tool);
    n = o.name;
  }
  replaceRange(ta, at, end, '@' + n + (/^\s/.test(ta.value.slice(end)) ? '' : ' '));
}
// «Aggiungi un personaggio» dalla lista: nella Home il «+», nella pagina la scheda nuova; il nome scritto dopo la @ diventa il suo
function addFromList(tool, name) {
  if (S.r === 'home') { pend = { tool, name, fromList: true }; API.pick(tool, 'hnew'); return; }
  const x = W.addChar(tool);
  if (!x) return;
  pend = name ? { tool, id: x.id, name, fromList: true } : null;
  API.pick(tool, 'c:' + x.id, String(x.id));
}
function focusName(tool, x) {
  if (S.r === 'home') { openPanel(tool, 'c:' + x.id, true); return; }
  const inp = $(`[data-cname="${x.id}"]`);
  if (inp) { inp.focus(); inp.scrollIntoView({ block: 'nearest' }); }
}

// ------------------------------------------------------------ tastiera (in cattura)
function onKeyCap(e) {
  if (e.isComposing || e.keyCode === 229) return;
  const p = $('#mnc'), tg = e.target, d = (tg && tg.dataset) || {};
  if (P && p && (p.contains(tg) || d.mt === P.key)) {
    if (e.key === 'Escape') { stop(e); closePanel(true); return; }
    if (e.key === 'Enter' && d.mname) {
      stop(e);
      closePanel(false);
      const ta = $('#pr');
      if (ta) { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); }
      return;
    }
    if (!d.mt) return;
  }
  if (d.mt && (e.key === 'Delete' || e.key === 'Backspace') && S.r === 'home') {
    stop(e);
    const all = $$('.hat-b'), i = all.indexOf(tg);
    removeKey(cur(), d.mt);
    const next = $$('.hat-b')[Math.min(i, $$('.hat-b').length - 1)] || $('.hat-a') || $('#pr');
    if (next) next.focus({ preventScroll: true });
    return;
  }
  if (!L.open || tg !== L.ta || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { stop(e); setActive(L.i + (e.key === 'ArrowDown' ? 1 : -1)); return; }
  if ((e.key === 'Enter' || e.key === 'Tab') && !e.shiftKey) { stop(e); pick(L.i); return; }
  if (e.key === 'Escape') { stop(e); L.dis = { ta: L.ta, at: L.at }; closeList(); }
}

// ------------------------------------------------------------ 3. evidenziazione: lo strato specchio dietro la casella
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
// i nomi dei personaggi nel testo, come li trova il server (W.named): il nome intero, anche con la @, prima i nomi più lunghi
function spans(tool, v) {
  const out = [];
  for (const n of named(tool).map((o) => o.n).sort((a, b) => b.length - a.length)) {
    const re = W.nameRe(n);
    let m;
    while ((m = re.exec(v))) {
      const a = m.index, b = a + m[0].length;
      if (b === a) { re.lastIndex++; continue; }
      if (!out.some(([x, y]) => a < y && b > x)) out.push([a, b]);
    }
  }
  return out.sort((p, q) => p[0] - q[0]);
}
function mirrorHtml(v, rs) {
  let out = '', at = 0;
  for (const [a, b] of rs) { out += esc(v.slice(at, a)) + `<mark class="mn-h">${esc(v.slice(a, b))}</mark>`; at = b; }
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
  const rs = !hlOff && W.REFS[tool] && W.castOn(tool) ? spans(tool, v) : [];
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
// rettangolo del carattere in posizione pos (la @), letto dallo specchio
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
