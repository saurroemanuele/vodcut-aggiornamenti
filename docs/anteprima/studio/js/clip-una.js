// NoonFrame Studio · Clipping, una clip (#clip/<lavoro>/<clip>): a destra il video grande col punteggio e «Scarica», a sinistra le modifiche in schede.
// Appena cambia qualcosa il video lascia il posto all'anteprima: il fotogramma pulito della clip con titolo e sottotitoli disegnati da cliplook.js.
// Le modifiche non salvate restano finché la scheda è aperta: si può passare a un'altra clip, ricaricare o rientrare e ritrovarle.
import { t, $, $$, LOCALE, toast } from './core.js';
import { esc, ic, RM, phone, rewrite } from './ui.js';
import { signedIn } from './session.js';
import { openAuth, openPlans } from './modals.js';
import { seg as segHtml, glideAll } from './kit.js';
import { lookOf, shown, chunks } from './cliplook.js';
import { playerHtml, mountPlayer, playerKey } from './player.js';
import * as K from './clip-core.js';
import * as W from './clip-parete.js';
import * as Z from './clip-pezzi.js';
import * as J from './clip-lavoro.js';
import { openEditor } from './clip-stili.js';

const { C } = K, { put, API } = Z;
const { W_MAX } = K, W_LEN = 40, REACH = 60, MIN = 5, MAX = 180;      // limiti delle modifiche (li controlla anche il server)
let id = '', n = 0;
let tab = 'titolo', see = 'video', sel = -1;      // scheda aperta, cosa si vede («video» o «pre»), parola scelta
let E = null, err = '', poor = false, busy = false;      // la modifica che si sta preparando; poor: mancano i crediti, e la riga se ne va quando arrivano
const fail = (x, p = false) => { err = x; poor = p; };
let WD = null, wKey = '', wBad = false;           // le parole della clip, coi loro tempi
let P = null, plKey = '', tabKey = '';
const job = () => K.jobOf(id);
const clip = () => { const j = job(); return (j && j.clips.find((c) => c.n === n)) || null; };
const key = () => id + ':' + n;
const alone = () => { const j = job(); return !!j && j.clips.length === 1; };
const upTo = () => (alone() ? ['#clip', t('cl2.allv')] : ['#clip/' + id, t('cl2.allc')]);      // da qui si torna alle clip del progetto, o ai video se la clip è una sola
const near = (d) => { const j = job(), l = j ? K.sorted(j) : []; return l[l.findIndex((c) => c.n === n) + d] || null; };

// ------------------------------------------------------------ com'è adesso, cosa si sta cambiando
const lookNow = (j, c) => c.look || j.look || lookOf('classico');
// con «Automatico» la webcam messa sopra porta con sé lo stile da gioco; cambiando formato in un altro modo lo stile resta quello che c'era
const autoNow = (c) => (E && K.LAY_KIND[E.layout] === 'gaming' ? 'gaming' : c.auto);
// nelle clip da gioco, finché nessuno scrive un titolo, sul video c'è il nome intero della clip e non la frase corta. Vale per lo stile di adesso
// e per quello che si sta scegliendo (E.look): il titolo che non hai toccato cambia insieme al template, come nel video
function now(j, c, l = (E && E.look) || lookNow(j, c), auto = autoNow(c)) {
  const full = c.name && (c.left === 3 || c.hook) && !K.typedOf(c) && shown(K.onClip(l, auto), K.kindOf(j, c)).hook.preset === 'gaming';
  return { text: (full ? K.cutTitle(c.name) : c.hook).slice(0, K.HOOK_MAX), on: !!(c.hook || full) && l.hook.on !== false };
}
const titleCh = (b, d = E) => d.on !== b.on || (d.on && d.text.trim() !== b.text.trim());
const touched = (d, b) => titleCh(b, d) || !!d.layout || !!d.look || !!d.da || !!d.db || d.w.size > 0;

// ------------------------------------------------------------ le bozze: una per clip, dell'account che le ha fatte
const KEPT = 'nf.clip.mod', DR = new Map(), SENT = new Set();      // SENT: le modifiche mandate da qui e non ancora finite
let back = false;                                                 // quelle lasciate nella scheda sono già state rilette
// w le parole corrette, was com'erano; at dove comincia e finisce la clip, v la sua versione; d = c'è qualcosa di non salvato
function fresh(j, c) {
  const b = now(j, c, lookNow(j, c), c.auto);
  return { u: K.uid(), v: c.v, at: [c.a, c.b], b, text: b.text, on: b.on, mine: false, layout: '', tpl: '', look: null, da: 0, db: 0, w: new Map(), was: new Map(), d: false };
}
// la clip è cambiata mentre la si modificava (un'altra scheda, un altro dispositivo): titolo, formato e stile scelti restano, parole e tagli solo se comincia
// e finisce ancora dove prima. all = il template cambiato a tutte da qui: conta l'ultima scelta, quindi lo stile della bozza non vale più
function rebase(d, j, c, all) {
  const x = fresh(j, c);
  if (d.mine && titleCh(x.b, d)) Object.assign(x, { text: d.text, on: d.on, mine: true });
  if (d.layout && d.layout !== K.layOf(j, c)) x.layout = d.layout;
  if (d.look && !all && !K.sameLook(d.look, c.look || j.look)) Object.assign(x, { tpl: d.tpl, look: d.look });
  if (d.at[0] === c.a && d.at[1] === c.b) Object.assign(x, { da: d.da, db: d.db, w: d.w, was: d.was });
  x.d = touched(x, x.b);
  return x;
}
function recall() {
  if (back || !K.uid()) return;
  back = true;
  const l = K.visit.get(KEPT);
  for (const x of Array.isArray(l) ? l : []) try { DR.set(x[0], { ...x[1], w: new Map(x[1].w), was: new Map(x[1].was) }); } catch (e) { /* scritta a metà: si perde solo quella */ }
}
function keep() {
  if (!back) return;
  const l = [...DR].filter(([, d]) => d.d).map(([k, d]) => [k, { ...d, w: [...d.w], was: [...d.was] }]);
  K.visit.set(KEPT, l.length ? l : null);
}
const waiting = () => [...DR].filter(([, d]) => d.d && d.u === K.uid());
// le clip di un progetto con modifiche non salvate
export const pending = (jid) => { recall(); return waiting().map(([k]) => k.split(':')).filter((x) => x[0] === jid).map((x) => Number(x[1])); };
function draft() {
  const j = job(), c = clip(), k = key();
  if (!c) { E = null; return; }
  recall();
  const d = DR.get(k), old = d && d.u === K.uid() ? d : null, sent = SENT.delete(k);
  if (old && old.v === c.v) { if (sent) SENT.add(k); E = old; return; }
  const all = J.allFrom(id), hold = old && old.d && !sent;
  E = hold ? rebase(old, j, c, all) : fresh(j, c);
  if (hold && !all) fail(t('cl2.ed.moved'));
  DR.set(k, E);
}
// una modifica fatta da qui è finita, anche con un'altra pagina aperta: la sua bozza non serve più. Col template cambiato a tutte le altre si riallineano
export function settled(jid, m, bad) {
  const j = K.jobOf(jid), all = !m && J.allFrom(jid);
  for (const [k, d] of [...DR]) {
    const [x, y] = k.split(':'), c = x === jid && j && j.clips.find((q) => q.n === Number(y));
    if (!c) continue;
    if (m === c.n && SENT.delete(k)) { if (!bad) DR.delete(k); } else if (all && c.v !== d.v) DR.set(k, rebase(d, j, c, true));
  }
}
addEventListener('pagehide', keep);
document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
// chiudendo la scheda si perderebbero. Con una finestra aperta (accesso, pagamento) si esce per tornare, e al ritorno ci sono
addEventListener('beforeunload', (e) => { if (waiting().length && !$('.modal:not([hidden])')) { e.preventDefault(); e.returnValue = ''; } });
// chi esce dall'account non lascia niente
document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-act="logout"]')) { DR.clear(); SENT.clear(); E = null; K.visit.set(KEPT, null); } }, true);

// scritto o scelto da te: da qui non segue più il template (se torna uguale a quello che c'era, sì)
const write = (x) => { Object.assign(E, x); E.mine = titleCh(now(job(), clip())); };
// la frase da provare negli altri stili: la tua, o quella corta che ci metterebbe il motore (in quello da gioco va il nome, vedi nameOf)
const phrase = (j, c) => (titleCh(now(j, c)) ? E.text : c.hook || E.text);
// il nome della clip, che fa da titolo solo se non ne è stato scritto un altro: né prima né adesso
const nameOf = (j, c) => (K.typedOf(c) || E.text.trim() !== now(j, c).text.trim() ? '' : c.name);
// l'elenco dei lavori arriva prima dei dati completi della clip: se il titolo non l'hai toccato, segue quello che c'è davvero sul video
function follows(j, c) {
  const b = now(j, c), was = E.b;
  if (b.text === was.text && b.on === was.on) return;
  if (!E.mine) Object.assign(E, b);
  E.b = b;
  fillTitle();
  W.redraw('u');
}
const dirty = () => { const c = clip(); return !!(E && c) && touched(E, now(job(), c)); };
// cambi che si vedono nell'anteprima: i tagli si vedono nel video
const seen = () => { const c = clip(); return !!(E && c) && (titleCh(now(job(), c)) || !!E.layout || !!E.look || E.w.size > 0); };
const closed = (j, c) => c.locked || !K.editable(j);
// la si sta rifacendo: solo lei, o insieme alle altre col template nuovo (quelle già pronte no). Finché dura i comandi stanno fermi
const working = (j, c = clip()) => (c && j.editing && J.busyClip(j, c, K.sorted(j).indexOf(c)) ? j.editing : null);
const shut = (j, c) => closed(j, c) || !!working(j, c);
// i titoli già scritti per questa clip che non sono quello sul video: il corto o il lungo del post
const ready = (j, c) => { const was = now(j, c).text.trim(); return [...new Set([c.hook, K.cutTitle(c.name)].map((x) => x.trim()))].filter((x) => x && x !== was); };
// come le vuole il server: solo quello che è cambiato
function changes(j, c) {
  const b = now(j, c), o = {};
  let look = E.look;
  if (titleCh(b)) o.hook = E.on ? E.text.trim().slice(0, K.HOOK_MAX) : '';
  if (o.hook && (look || lookNow(j, c)).hook.on === false) { const l = look || lookNow(j, c); look = { ...l, hook: { ...l.hook, on: true } }; }
  if (E.layout) o.layout = E.layout;
  if (E.da || E.db) Object.assign(o, { da: E.da, db: E.db });
  if (look && K.can('edit_look')) o.look = look; else if (look) o.subs = K.oldOf(look).subs;
  if (E.w.size) o.words = [...E.w].sort((x, y) => x[0] - y[0]).map(([i, x]) => [i, E.was.get(i), x]);
  return o;
}

// ------------------------------------------------------------ l'anteprima
function pvWords(l, kind) {
  if (!WD || !WD.length) return W.sampleWords(kind);
  // con la parola scelta: il suo gruppo e quello dopo, gli stessi del video
  const w = WD.map((x, i) => [x[0], x[1], E.w.has(i) ? E.w.get(i) : x[2], i]).filter((x) => x[2]);
  if (tab !== 'parole' || sel < 0 || !w.length) return w.slice(0, 12);
  const gs = chunks(w, shown(l, kind).subs.words), at = w.findIndex((x) => x[3] >= sel), k = at < 0 ? w.length - 1 : at;
  let da = 0, g = 0;
  while (da + gs[g].length <= k) da += gs[g++].length;
  return w.slice(da, da + gs[g].length + (gs[g + 1] || []).length);
}
const kindNow = (j, c) => (E.layout ? K.LAY_KIND[E.layout] : K.kindOf(j, c));
// as = il tipo di video che chiede l'editor dello stile: la stessa clip, col titolo in vista anche se lì è spento
function scene(as) {
  const j = job(), c = clip();
  if (!c || !E) return { look: lookOf('classico'), kind: 'podcast', words: [] };
  const l = E.look || lookNow(j, c), kind = as || kindNow(j, c), moved = !!E.layout || kind !== kindNow(j, c);
  const say = as ? phrase(j, c).trim() || W.shortTitle(c.name, 60) : E.on && tab !== 'parole' ? E.text.trim() : '';
  // col formato cambiato (o senza fotogramma pulito) si usa un fotogramma del video, tagliato nel formato giusto; la copertina solo se non ce n'è uno
  const flat = !moved && !!c.base, real = K.stillOf(j.url, K.coverOf(j)), img = flat ? c.base : real || K.wide(K.coverOf(j));
  return { ...W.clipScene({ ...l, hook: { ...l.hook, on: !!say } }, { img, kind, auto: moved && kind === 'gaming' ? 'gaming' : c.auto, ...(moved ? {} : K.marks(c)), hook: say, title: say && nameOf(j, c), kw: c.kw, words: pvWords(l, kind) }), hook: say, flat };
}
function setSee(v) {
  see = v;
  const s = $('#cpsc');
  if (s) s.dataset.v = v;
  $$('[data-seg="cpsee"] button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
  glideAll();
  if (v === 'pre') { if (P) P.video.pause(); loadWords(); W.redraw('u'); }
  rest();
}
// mentre si guarda il video l'anteprima sotto sta ferma, e riparte quando torna in vista
const rest = () => { const v = W.viewOf('u:pre'); if (v) v.hold(see !== 'pre'); };
const wake = (b) => { W.mount(b); rest(); };
// qualcosa è cambiato: si guarda l'anteprima (con la durata si guarda il video, che parte dal punto nuovo)
let shownAt = 0;
function changed(again) {
  fail('');
  if (tab === 'durata') { if (see !== 'video') setSee('video'); } else if (see !== 'pre') { setSee('pre'); again = true; }
  put('#cppr', W.frame('u:pre', scene(), 'film'), wake);
  const v = W.viewOf('u:pre');
  if (v) { v.redraw(); if (again || performance.now() - shownAt > 2300) { shownAt = performance.now(); v.restart(); } }
  API.paint();
}

// ------------------------------------------------------------ le parole
function loadWords() {
  const j = job(), c = clip();
  if (!c || !K.can('words') || !c.hasWords) return;
  const k = key() + ':' + c.v;
  if (wKey === k) return;      // già lette, in arrivo o non riuscite: per riprovare si azzera wKey
  wKey = k; WD = null; wBad = false;
  // arrivate: «Parole» si riscrive (paintTab), nelle altre schede cambiano solo le anteprime. Intanto ci si può stare scrivendo il titolo
  K.words(j, c).then((l) => { if (wKey !== k) return; WD = l; W.redraw('u'); W.redraw('e'); API.paint(); }, () => { if (wKey !== k) return; wBad = true; API.paint(); });
}
const wordNow = (i) => (E.w.has(i) ? E.w.get(i) : WD[i][2]);
function setWord(i, v) {
  const x = v.replace(/\s+/g, ' ').trim().slice(0, W_LEN);
  if (x === WD[i][2]) E.w.delete(i);
  else if (E.w.has(i) || E.w.size < W_MAX) { E.w.set(i, x); E.was.set(i, WD[i][2]); }
  else { fail(t('cl2.w.max', { n: W_MAX })); API.paint(); return; }
  syncWords();
  changed();
}
function pickWord(i) {
  sel = i;
  if (P) { P.video.currentTime = WD[i][0]; mark(); }
  syncWords(true);
  W.redraw('u');
  const f = $('#cpwi'), v = W.viewOf('u:pre');
  if (v) v.restart();      // l'anteprima riparte da quella parola
  if (f) { f.focus({ preventScroll: true }); f.select(); }
}
function syncWords(fill) {
  const list = $('#cpwl'), f = $('#cpwi'), x = $('[data-act="cp-wx"]');
  if (!list || !WD) return;
  $$('.cp-wd', list).forEach((b, i) => {
    const s = wordNow(i), ch = E.w.has(i);
    b.className = 'cp-wd' + (ch ? s ? ' ch' : ' cp-cut' : '') + (i === sel ? ' on' : '');
    if (b.textContent !== (s || WD[i][2])) b.textContent = s || WD[i][2];
    b.setAttribute('aria-pressed', String(i === sel));
    b.tabIndex = i === Math.max(0, sel) ? 0 : -1;
  });
  const has = sel >= 0 && !shut(job(), clip());
  f.disabled = !has;
  if (fill || !has) f.value = has ? wordNow(sel) : '';
  x.disabled = !has;
  x.dataset.v = has && E.w.has(sel) && !E.w.get(sel) ? '1' : '';
  x.textContent = t(x.dataset.v ? 'cl2.w.back' : 'cl2.w.cut');
}
// le parole sono una tappa sola del tasto Tab: dentro ci si muove con le frecce, avanti e indietro o di riga in riga. Torna quale parola, o -1
function wordTo(l, i, k) {
  if (k === 'ArrowLeft' || k === 'ArrowRight') return Math.max(0, Math.min(l.length - 1, i + (k === 'ArrowLeft' ? -1 : 1)));
  if (k === 'Home' || k === 'End') return k === 'Home' ? 0 : l.length - 1;
  if (k !== 'ArrowUp' && k !== 'ArrowDown') return -1;
  const at = l.map((b) => { const r = b.getClientRects()[0]; return { y: Math.round(r.top), x: r.left + r.width / 2 }; }), me = at[i], up = k === 'ArrowUp';
  const rows = at.map((p) => p.y).filter((y) => (up ? y < me.y - 4 : y > me.y + 4)), y = up ? Math.max(...rows) : Math.min(...rows);
  return rows.length ? at.reduce((b, p, q) => (Math.abs(p.y - y) < 5 && (b < 0 || Math.abs(p.x - me.x) < Math.abs(at[b].x - me.x)) ? q : b), -1) : i;
}
// la parola detta adesso
let said = -1;
function mark() {
  if (!P || !WD || tab !== 'parole') return;
  const at = P.video.currentTime + 0.04;
  let i = WD.findIndex((w) => w[0] > at);
  i = (i < 0 ? WD.length : i) - 1;
  if (i === said) return;
  const l = $$('#cpwl .cp-wd');
  if (l[said]) l[said].classList.remove('now');
  if (l[i]) l[i].classList.add('now');
  said = i;
}

// ------------------------------------------------------------ inizio e fine
const reach = (j, c) => ({ from: Math.max(0, c.a - REACH), to: Math.min(j.duration || Infinity, c.b + REACH) });
const half = (v) => Math.round(v * 2) / 2;
// si va di mezzo secondo in mezzo secondo; ai limiti (il video, i 60 secondi, quanto può durare una clip) si arrotonda verso dentro
function setEdge(h, v) {
  const j = job(), c = clip(), L = reach(j, c), A = c.a + E.da, B = c.b + E.db;
  const [lo, hi] = h === 'a' ? [Math.max(-REACH, L.from - c.a, B - MAX - c.a), Math.min(REACH, B - MIN - c.a)] : [Math.max(-REACH, A + MIN - c.b), Math.min(REACH, L.to - c.b, A + MAX - c.b)];
  const x = half(v);
  E[h === 'a' ? 'da' : 'db'] = x < lo ? Math.ceil(lo * 2 - 1e-6) / 2 : x > hi ? Math.floor(hi * 2 + 1e-6) / 2 : x;
  syncDur();
}
const secs = (v) => (v ? (v > 0 ? '+' : '−') + Math.abs(v).toLocaleString(LOCALE) : '0') + ' s';
// la striscia mostra la clip con un po' di spazio attorno, così i bordi si prendono bene. Si allarga solo quando un bordo le arriva vicino, mai mentre si trascina
let win = null;
function room(j, c) {
  const L = reach(j, c), A = Math.min(c.a, c.a + E.da), B = Math.max(c.b, c.b + E.db), m = Math.max(6, c.dur / 4), k = key() + ':' + c.v;
  if (win && win.k === k && ($('.cp-th.drag') || ((A - win.from > 1.5 || win.from <= L.from) && (win.to - B > 1.5 || win.to >= L.to)))) return win;
  return win = { k, from: Math.max(L.from, A - m), to: Math.min(L.to, B + m) };
}
function syncDur() {
  const j = job(), c = clip(), tl = $('#cptl');
  if (!tl || !c) return;
  const L = reach(j, c), G = room(j, c), A = c.a + E.da, B = c.b + E.db, no = shut(j, c);
  const p = (x) => (Math.min(1, Math.max(0, (x - G.from) / (G.to - G.from))) * 100).toFixed(3) + '%';
  for (const [k, x] of [['--a', A], ['--b', B], ['--oa', c.a], ['--ob', c.b], ['--st', G.from + (G.to - G.from > 90 ? 10 : 5)]]) tl.style.setProperty(k, p(x));
  $('#cpdl').textContent = K.mmss(c.dur - E.da + E.db);
  for (const [h, v, x] of [['a', E.da, A], ['b', E.db, B]]) {
    $('#cpd' + h).textContent = K.hms(x);
    $('#cpn' + h).textContent = v ? secs(v) : '';
    const s = $(`.cp-th[data-h="${h}"]`, tl);
    s.setAttribute('aria-valuenow', String(v));
    s.setAttribute('aria-valuetext', secs(v) + ', ' + K.hms(x));
  }
  $$('[data-act="cp-nu"]').forEach((b) => {
    const a = b.dataset.h === 'a', d = Number(b.dataset.v), x = a ? A + d : B + d, len = a ? B - x : x - A;
    b.disabled = no || x < L.from - 0.01 || x > L.to + 0.01 || len < MIN - 0.01 && d * (a ? 1 : -1) > 0 || len > MAX + 0.01 && d * (a ? 1 : -1) < 0 || Math.abs((a ? E.da : E.db) + d) > REACH;
  });
}
// si riguarda il taglio: dall'inizio nuovo, oppure gli ultimi due secondi
function playCut(h) {
  if (!P) return;
  const c = clip(), from = Math.max(0, E.da), to = c.dur + Math.min(0, E.db);
  P.video.currentTime = h === 'a' ? from : Math.max(from, to - 2);
  if (!RM()) P.video.play().catch(() => {});
}
function wireDur(root) {
  $$('.cp-th', root).forEach((b) => {
    const h = b.dataset.h;
    const at = (x) => { const c = clip(), G = room(job(), c), r = $('#cptl').getBoundingClientRect(); return G.from + Math.min(1, Math.max(0, (x - r.left) / r.width)) * (G.to - G.from) - (h === 'a' ? c.a : c.b); };
    b.addEventListener('pointerdown', (e) => { if (e.button || b.getAttribute('aria-disabled') === 'true') return; e.preventDefault(); b.focus({ preventScroll: true }); try { b.setPointerCapture(e.pointerId); } catch (x) { /* niente */ } b.classList.add('drag'); });
    b.addEventListener('pointermove', (e) => { if (b.classList.contains('drag')) setEdge(h, at(e.clientX)); });
    for (const k of ['pointerup', 'pointercancel']) b.addEventListener(k, () => { if (!b.classList.contains('drag')) return; b.classList.remove('drag'); syncDur(); changed(); playCut(h); });
    b.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: -0.5, ArrowDown: -0.5, ArrowRight: 0.5, ArrowUp: 0.5, PageDown: -5, PageUp: 5 }[e.key];
      if (!d || b.getAttribute('aria-disabled') === 'true') return;
      e.preventDefault(); e.stopPropagation();
      setEdge(h, (h === 'a' ? E.da : E.db) + d); changed(); playCut(h);
    });
  });
}

// ------------------------------------------------------------ le schede. Il contenuto si scrive quando si apre; poi cambiano solo i valori
const TABS = () => ['titolo', ...(K.can('words') ? ['parole'] : []), 'durata', 'stile'];
const styleIds = () => K.editIds(W.allIds());
const curTpl = (j, c) => E.tpl || K.tplOf(E.look || c.look || j.look);
const BODY = {
  titolo: (j, c, no) => `<div class="ps cp-ti">${Z.toggle('cp-hon', t('cl2.h.t'), E.on, no)}
      <div class="win-pr"><textarea id="cpht" rows="3" maxlength="${K.HOOK_MAX}" aria-label="${esc(t('cl2.h.t'))}" placeholder="${esc(t('cl2.h.ph'))}" ${no || !E.on ? 'disabled' : ''}>${esc(E.text)}</textarea><span class="cp-cnt num" id="cphc" aria-hidden="true"></span></div></div>
      <div class="ps" id="cprd" hidden></div>`,
  parole: (j, c, no) => `<div class="ps cp-wp"><div class="cp-wb"><input id="cpwi" type="text" maxlength="${W_LEN}" autocomplete="off" spellcheck="true" enterkeyhint="next" aria-label="${esc(t('cl2.w.fix'))}" placeholder="${esc(t('cl2.w.tap'))}" disabled><button type="button" class="btn" data-act="cp-wx" disabled>${esc(t('cl2.w.cut'))}</button></div>
      <div class="cp-wl" id="cpwl" role="group" aria-label="${esc(t('cl2.e.parole'))}">${!c.hasWords ? `<p class="cp-0">${esc(t('cl2.w.none'))}</p>` : WD ? WD.map((w, i) => `<button type="button" class="cp-wd" data-act="cp-wd" data-i="${i}" ${no ? 'disabled' : ''}>${esc(w[2])}</button>`).join(' ')
    : wBad ? `<p class="cp-0">${esc(t('js.err'))}</p><button type="button" class="btn" data-act="cp-wre">${ic('retry', 15)}${esc(t('pay.retry'))}</button>` : '<span class="sk"></span>'.repeat(26)}</div></div>`,
  durata: (j, c, no) => { const L = reach(j, c), nu = (h, v) => `<button type="button" data-act="cp-nu" data-h="${h}" data-v="${v}" aria-label="${esc(t(h === 'a' ? 'cl2.d.a' : 'cl2.d.b') + ' ' + secs(v))}">${secs(v).replace(' ', '\u00a0')}</button>`;
    const row = (h, k) => `<div class="cp-nd"><div class="pl"><span class="cp-k">${esc(t(k))}</span><span class="num" id="cpn${h}"></span></div><div class="cp-nb">${nu(h, -5)}${nu(h, -0.5)}<b class="num" id="cpd${h}"></b>${nu(h, 0.5)}${nu(h, 5)}</div></div>`;
    const th = (h, k, lo, hi) => `<button type="button" class="cp-th ${h}" role="slider" data-h="${h}" aria-label="${esc(t(k))}" aria-valuemin="${lo}" aria-valuemax="${hi}" aria-disabled="${no}"></button>`;
    return `<div class="ps cp-du"><div class="cp-dn"><b class="d num" id="cpdl"></b></div>
      <div class="cp-tl" id="cptl"><span class="cp-tli" aria-hidden="true">${c.poster ? `<img src="${esc(c.poster)}" alt="">`.repeat(16) : ''}</span><i class="cp-tls" aria-hidden="true"></i>${th('a', 'cl2.d.a', half(L.from - c.a), REACH)}${th('b', 'cl2.d.b', -REACH, half(L.to - c.b))}</div>${row('a', 'cl2.d.a')}${row('b', 'cl2.d.b')}</div>`; },
  stile: (j, c, no) => `<div class="ps cp-p3"><div class="pl"><span class="cp-k">${esc(t('cl2.fmt'))}</span></div><div id="cplf">${Z.formats(['full', 'split', 'fit'], E.layout || K.layOf(j, c), 'cp-lay', no)}</div></div>
      <div class="ps"><div class="pl"><span class="cp-k">${esc(t('cl2.tpl'))}</span>${K.can('look') && K.can('edit_look') ? `<button type="button" class="cp-lk" data-act="cp-own" ${no ? 'disabled' : ''}>${esc(t('cl2.custom'))}</button>` : ''}</div>
      <div class="cp-pick${no ? ' off' : ''}" id="cppk" ${no ? 'inert' : ''}>${W.cards(styleIds(), { src: 'e', own: ownOf(j, c), cur: curTpl(j, c), still: true, act: 'cp-sty', mode: K.kindOf(j, c) })}</div></div>`,
};
// nelle schede dei template la clip com'è, col titolo che avrebbe in ognuno; se l'hai tolto tu, un esempio preso dal nome
const ownOf = (j, c) => { const off = E.mine && !E.on; return c.base ? { img: c.base, flat: true, kind: K.kindOf(j, c), auto: c.auto, ...K.marks(c), hook: off ? '' : phrase(j, c), title: off ? c.name : nameOf(j, c), kw: c.kw, words: pvWords(lookNow(j, c), K.kindOf(j, c)) } : null; };
function paintTab(j, c) {
  const no = shut(j, c), k = [tab, key(), c.v, no, tab === 'parole' ? [!!WD, wBad, wKey].join() : tab === 'stile' ? styleIds().join() : ''].join('|'), b = $('#cpeb');
  if (!b || k === tabKey) return;
  tabKey = k;
  said = -1; win = null;
  // la stessa scheda scritta di nuovo: chi ci sta lavorando resta dov'è, col fuoco e con l'elenco allo stesso punto
  const is = [tab, key(), tab === 'stile' ? styleIds().join() : ''].join('|'), same = b.cpTab === is, y = same ? b.scrollTop : 0, x = same && tab === 'stile' ? $('#cppk').scrollLeft : 0;
  const back = rewrite(b, BODY[tab](j, c, no));
  b.cpTab = is;
  b.dataset.t = tab;
  b.scrollTop = y;
  if (tab === 'titolo') syncTitle();
  if (tab === 'parole') { loadWords(); syncWords(true); mark(); }
  if (tab === 'durata') { wireDur(b); syncDur(); }
  // il template di adesso è già in vista: nella griglia si scende fino a lui, nella fila del telefono si scorre di lato
  if (tab === 'stile') { loadWords(); W.mount(b); const s = $('.cp-tp[aria-pressed="true"]', b), p = $('#cppk'); if (same) p.scrollLeft = x; else if (s && phone()) p.scrollLeft = s.offsetLeft - p.offsetLeft - 16; else if (s) { const r = s.getBoundingClientRect(), q = b.getBoundingClientRect(); if (r.bottom > q.bottom) b.scrollTop = r.top - q.top - (q.height - r.height) / 2; } }
  if (back()) queueMicrotask(Z.land);
}
// conto delle lettere, titoli pronti e quello in uso
function syncTitle() {
  const x = $('#cphc'), r = $('#cprd');
  if (!r) return;
  const j = job(), c = clip(), l = ready(j, c), no = shut(j, c) ? 'disabled' : '';
  x.textContent = E.text.length + ' / ' + K.HOOK_MAX;
  put(r, l.length ? `<div class="pl"><span class="cp-k">${esc(t('cl2.h.ready'))}</span></div>${l.map((s, i) => `<button type="button" class="cp-ry" data-act="cp-use" data-i="${i}" aria-pressed="false" ${no}>${esc(s)}</button>`).join('')}` : '');
  r.hidden = !l.length;
  $$('.cp-ry', r).forEach((b) => b.setAttribute('aria-pressed', String(E.on && b.textContent === E.text.trim())));
}
// il titolo della bozza nei comandi della scheda. Il campo non si riscrive mai (chi ci sta scrivendo perderebbe il cursore) e, se c'è già quel testo, non si tocca
function fillTitle() {
  const f = $('#cpht'), s = $('[data-act="cp-hon"]');
  if (!f) return;
  f.disabled = !E.on || shut(job(), clip());
  if (f.value.replace(/\n/g, ' ') !== E.text) f.value = E.text;
  s.setAttribute('aria-checked', String(E.on));
  syncTitle();
}
function setTitle(on, text) {
  write({ on, text });
  fillTitle();
  changed(true);
}
// i tagli si guardano nel video; tornando alle altre schede si rivede l'anteprima, se c'è qualcosa di cambiato da vedere
function setTab(v) {
  const to = v === 'durata' ? 'video' : tab === 'durata' && seen() ? 'pre' : see;
  tab = v;
  tabKey = '';
  if (v !== 'parole') sel = -1;
  API.paint();
  if (to !== see) setSee(to); else if (see === 'pre') W.redraw('u');
}

// ------------------------------------------------------------ a sinistra
// mentre si carica (pagina ricaricata, indirizzo aperto da solo) i posti sono già segnati in grigio: all'arrivo dei dati i comandi non si spostano
const SK = '<span class="sk"></span>', WAIT_DL = () => Z.mainBtn('cp-dl', t('cl.v.dl'), true, false, ic('down', 16, 2));
const waitTab = () => `<div class="ps cp-wk cp-wti" aria-hidden="true">${SK.repeat(5)}</div>`;
const waitInfo = () => `<div class="cp-ih cp-wk" aria-hidden="true">${SK.repeat(3)}</div><div class="cp-why cp-wk" aria-hidden="true"><b>${SK}</b><div>${SK.repeat(4)}</div></div><div class="cp-dl1">${WAIT_DL()}</div>`;
const waitNav = () => { const a = (i) => `<span class="cp-ib off" aria-hidden="true">${ic(i, 18, 2)}</span>`; return `${a('chevl')}<span class="num cp-gh" aria-hidden="true">${esc(t('cl2.pos', { a: n, b: n }))}</span>${a('chevr')}`; };
const waitStrip = () => `<div class="cp-k">${esc(t('cl2.rest'))}</div><div class="cp-film" aria-hidden="true">${SK.repeat(6)}</div>`;
const tabsHtml = () => segHtml('cpe', TABS(), tab, TABS().map((x) => esc(t('cl2.e.' + x))));
const left = () => `<div class="cp-et" id="cpet">${tabsHtml()}</div><div class="cp-eb" id="cpeb">${waitTab()}</div>`;
// il piede ha sempre la stessa riga e lo stesso pulsante: cambia cosa dicono. act: «Annulla» toglie le modifiche in sospeso (cp-undo) o ferma quella in
// corso (cp-stop); '' = c'è ma è spento, senza = qui non serve
function foot() {
  const j = job(), c = clip();
  const row = (say, cls, act) => `<span class="cp-fr1"><span class="meta ${cls}" ${cls.includes('err') ? 'role="alert"' : ''}>${esc(say) || '&nbsp;'}</span>${act == null ? '' : `<button type="button" class="cp-lk" data-act="${act || 'cp-undo'}" ${act ? '' : 'disabled'}>${esc(t('cl.cancel'))}</button>`}</span>`;
  const save = (off, spin) => Z.mainBtn('cp-save', t('cl2.save'), off, spin);
  if (!c || !E) return row('', '') + save(true);
  if (c.locked) return row(t('cl2.lock'), 'need') + save(true);
  if (!K.editable(j)) return row(t('cl2.ed.closed'), 'need') + Z.mainBtn('cp-redo', t('cl2.redo'), !K.readLink(j.url).url, false, '', ' alt');
  if (poor && !K.gap(K.editPrice(j, c))) fail('');
  const w = working(j, c), d = dirty(), off = busy || !!w, undo = d && !off ? 'cp-undo' : '';
  if (err) return row(err, 'need err', undo) + save(!d || off || !!j.editing, off);
  if (w) return row(t('cl2.ed.go'), 'need', stopAct(j)) + save(true, true);
  return (j.editing ? row(t('cl2.ed.busy'), 'need', undo) : row(Z.priceTxt(K.editPrice(j, c), c.left), '', undo)) + save(!d || off || !!j.editing, off);
}
// si ferma solo la modifica di questa clip: quella di tutte si ferma dal progetto. '' = il comando c'è ma è spento
const stopAct = (j) => (j.editing.n && K.canStop() && C.stopping !== id ? 'cp-stop' : '');
// telefono: titolo e «Scarica» fermi in basso («Salva» se ci sono modifiche in sospeso); le modifiche stanno in un foglio col suo pulsante.
// Al posto del titolo, quando serve, cosa non va o perché la clip non si può modificare
function bar() {
  const j = job(), c = clip();
  if (sheet() || (!c && J.use(id) !== 'load')) return '';
  if (!c) return `<b class="cp-bt1 cp-wk">${SK}</b><span class="cp-b2"><button type="button" class="btn" data-act="cp-mod" disabled>${ic('pen', 16)}${esc(t('cl2.edit'))}</button>${WAIT_DL()}</span>`;
  if (poor && !K.gap(K.editPrice(j, c))) fail('');
  const w = working(j, c), no = closed(j, c), save = !no && !w && dirty(), why = err || (c.locked ? t('cl2.lock') : no ? t('cl2.ed.closed') : '');
  const one = w ? `<button type="button" class="btn" data-act="cp-stop" ${stopAct(j) ? '' : 'disabled'}>${ic('x', 16, 2)}${esc(t('cl.cancel'))}</button>` : `<button type="button" class="btn" data-act="cp-mod" ${no ? 'disabled' : ''}>${ic('pen', 16)}${esc(t('cl2.edit'))}</button>`;
  return `<b class="cp-bt1${why ? ' why' : ''}${err ? ' err' : ''}" ${err ? 'role="alert"' : ''}>${esc(why || c.name || c.hook || t('cl.untitled'))}</b><span class="cp-b2">${one}${save ? Z.mainBtn('cp-save', t('cl2.save'), busy || !!j.editing, busy) : dlBtn(j, c)}</span>`;
}
// spento mentre la clip si sta rifacendo: scaricherebbe quella di prima
const dlBtn = (j, c, alt) => (c.locked ? Z.mainBtn('cp-lock', t('cl.pw.all')) : Z.mainBtn('cp-dl', t('cl.v.dl'), !c.video || !!working(j, c), false, ic('down', 16, 2), alt ? ' alt' : ''));
const sheet = () => document.body.classList.contains('cp-ed');
// «Personalizza»: l'editor si apre su questa clip, con le sue scritte e le sue immagini. Al ritorno si è dove si era, foglio del telefono compreso
let again = '';
function own(j, c) {
  const was = E;
  again = sheet() ? key() : '';
  openEditor({ tpl: curTpl(j, c), look: K.onClip(E.look || lookNow(j, c), autoNow(c)), kind: kindNow(j, c), scene, back: 'clip/' + id + '/' + n, done: (s) => { was.tpl = 's:' + s.id; was.look = s.look; } });
}
function openSheet(on) {
  document.body.classList.toggle('cp-ed', on);
  Z.followKeys(on);
  Z.backCloses(on ? () => openSheet(false) : null);
  if (on) { scrollTo(0, 0); if (P) P.video.pause(); } else if (see === 'pre' && !dirty()) setSee('video');
  API.paint();
  glideAll();
  const f = $(on ? '[data-seg="cpe"] [aria-pressed="true"]' : '[data-act="cp-mod"]');
  if (f && !f.disabled) f.focus({ preventScroll: true }); else queueMicrotask(Z.land);
}

// ------------------------------------------------------------ a destra: il video, e accanto quello che serve per pubblicarlo
const right = () => `<div class="cp cp-one" id="cpr"><div class="cp-stg"><div class="cp-scr" id="cpsc" data-v="${see}"><div class="cp-scv" id="cpvd"><span class="cp-fr sk"></span></div><div class="cp-scp" id="cppr" aria-hidden="true"></div><div class="cp-scw" id="cpbw" role="status" hidden></div></div></div>
    <aside class="cp-sd"><div class="cp-sr"><a class="cp-bk cp-pb" href="${upTo()[0]}" aria-label="${esc(upTo()[1])}">${ic('x', 20, 2)}</a><div id="cpsv">${segHtml('cpsee', ['video', 'pre'], see, [esc(t('cl2.v.video')), esc(t('cl2.v.pre'))])}</div><div id="cpnv" class="cp-nv">${waitNav()}</div></div><div id="cpsi" class="cp-in">${waitInfo()}</div><div id="cpsl" class="cp-sl">${waitStrip()}</div></aside></div>`;
function navHtml(j) {
  if (j.clips.length === 1) return J.moreBtn();
  const l = K.sorted(j), i = l.findIndex((c) => c.n === n);
  const a = (c, icon, k) => (c ? `<a class="cp-ib" id="cpn-${icon}" href="#clip/${id}/${c.n}" aria-label="${esc(t(k))}">${ic(icon, 18, 2)}</a>` : `<span class="cp-ib off" aria-hidden="true">${ic(icon, 18, 2)}</span>`);
  return `${a(l[i - 1], 'chevl', 'cl.v.prev')}<span class="num">${esc(t('cl2.pos', { a: i + 1, b: l.length }))}</span>${a(l[i + 1], 'chevr', 'cl.v.next')}`;
}
function infoHtml(j, c) {
  const best = K.bestPf(c.pf), pf = Object.keys(K.PF_NAME).filter((k) => c.pf[k] != null), name = c.name || c.hook || t('cl.untitled');
  return `<div class="cp-ih"><h2 class="d" title="${esc(name)}">${esc(name)}</h2><button type="button" class="cp-lk" data-act="cp-copy">${ic('copy', 15)}${esc(t('s.copy'))}</button></div>
    ${c.score != null || c.why ? `<div class="cp-why">${c.score == null ? '' : `<b class="d num" data-t="${K.scoreTone(c.score)}" aria-label="${esc(t('cl2.score', { n: c.score }))}">${c.score}</b>`}<div>${c.why ? `<h3>${esc(t('cl2.why'))}</h3><p title="${esc(c.why)}">${esc(c.why)}</p>` : `<h3>${esc(t('cl2.scoreT'))}</h3>`}</div></div>` : ''}
    ${pf.length ? `<dl class="cp-pf">${pf.map((k) => `<div class="${k === best ? 'best' : ''}"><dt>${K.PF_NAME[k]}</dt><dd><i style="--p:${c.pf[k]}%"></i><span class="num">${c.pf[k]}</span></dd></div>`).join('')}</dl>` : ''}
    <div class="cp-dl1">${dlBtn(j, c, dirty())}</div>`;
}
const stripHtml = (j) => `<div class="cp-k">${esc(t('cl2.rest'))}</div><div class="cp-film">${K.sorted(j).map((c, i) => `<a href="#clip/${id}/${c.n}" ${c.n === n ? 'aria-current="true"' : ''} aria-label="${esc(t('cl2.pos', { a: i + 1, b: j.clips.length }) + ' · ' + (c.name || c.hook))}">${c.poster ? `<img src="${esc(c.poster)}" alt="" loading="lazy" decoding="async">` : ''}</a>`).join('')}</div>`;
function paintStage(j, c) {
  const k = [key(), c.v, c.video, c.poster].join('|'), box = $('#cpvd');
  if (k !== plKey) {
    plKey = k;
    P = null;
    box.innerHTML = c.video && !c.locked ? playerHtml(c.video, { poster: c.poster, auto: !RM() && !sheet() && see === 'video', label: c.name || c.hook || t('cl.untitled') }) : `<span class="cp-fr${c.locked ? ' locked' : ''}">${c.poster ? `<img class="cp-i" src="${esc(c.poster)}" alt="">` : '<span class="cp-dots"></span>'}${c.locked ? `<span class="cp-lkd">${Z.lock(30)}</span>` : ''}</span>`;
    P = mountPlayer(box);
    if (P) { follow(P.video); P.video.addEventListener('error', () => K.freshen(id)); }
  }
  if (!$('#cppr').firstElementChild) put('#cppr', W.frame('u:pre', scene(), 'film'), wake);
  const w = working(j, c), v = $('#cpbw'), pct = w ? Math.round(w.progress * 100) : 0;
  put(v, w ? `<b class="d num" aria-hidden="true"><span id="cpbp"></span>%</b><span>${esc(t('cl2.ed.run'))}</span>` : '');
  if (w) { $('#cpbp').textContent = String(pct); if (P && !P.video.paused) P.video.pause(); }
  v.hidden = !w;
  $('#cpsc').toggleAttribute('data-run', !!w);      // le scritte dell'anteprima non stanno sotto la percentuale
}
// mentre il video va: la parola detta si accende, e coi tagli nuovi il video resta dentro
function follow(v) {
  let raf = 0;
  const tick = () => {
    if (!v.isConnected || v.paused) { raf = 0; return; }
    mark();
    const c = clip();
    if (E && c && tab === 'durata') { const a = Math.max(0, E.da), b = c.dur + Math.min(0, E.db); if (v.currentTime < a - 0.25 || (E.db < 0 && v.currentTime > b)) v.currentTime = a; }
    raf = requestAnimationFrame(tick);
  };
  v.addEventListener('play', () => { if (see === 'pre') setSee('video'); if (!raf) raf = requestAnimationFrame(tick); });
  v.addEventListener('seeked', mark);
}

// ------------------------------------------------------------ aggiornamento
function update() {
  const s = J.use(id), j = job(), c = clip();
  if (!$('#cpr')) return;
  K.need(id);
  J.alone(s);
  // il lavoro è in corso, non è riuscito o la clip non c'è: la pagina giusta è quella del progetto
  if (s === 'run' || s === 'end' || (s === 'ok' && !c)) { setTimeout(() => { if (C.open && location.hash.startsWith('#clip/' + id + '/')) API.go('clip/' + id, true); }, 0); return; }
  put('.tp-h', Z.head(t('cl2.edit.t'), (j && j.title) || '\u00a0', ...upTo()));
  const x = $('.cp-pb'); if (x) { [x.href] = upTo(); x.setAttribute('aria-label', upTo()[1]); }
  if (s !== 'ok') { if (s !== 'load') { plKey = ''; $('#cpr').className = 'cp'; $('#cpr').innerHTML = J.boxHtml(); } return; }
  if (!E || E.v !== c.v) { draft(); tabKey = ''; W.redraw('u'); } else follows(j, c);
  E.d = dirty();
  if ($('#cpr').className === 'cp') { $('#cpr').outerHTML = right(); plKey = ''; }
  if (!TABS().includes(tab)) tab = 'titolo';
  if (see === 'pre') loadWords();
  if (put('#cpet', tabsHtml())) glideAll();
  paintTab(j, c);
  paintStage(j, c);
  put('#cpnv', navHtml(j));
  put('#cpsi', infoHtml(j, c));
  put('#cpsl', j.clips.length > 1 ? stripHtml(j) : '', (b) => { const a = $('[aria-current]', b), f = $('.cp-film', b); if (a) f.scrollLeft = a.offsetLeft - (f.clientWidth - a.offsetWidth) / 2; });
  const g = $('[data-seg="cpsee"] [data-v="pre"]'); if (g) g.disabled = c.locked;
}
async function save() {
  // mentre si salva si può passare a un'altra clip o a un'altra pagina: quello che torna dopo non deve toccarla
  const j = job(), c = clip(), k = key(), jid = id, m = n, here = () => k === key() && !!$('#cpsc');
  if (!c || busy || j.editing || !dirty() || closed(j, c)) return;
  const ch = changes(j, c), cost = K.editPrice(j, c);
  busy = true; fail('');
  API.paint();
  try {
    // un'altra scheda o il telefono possono averla cambiata: prima si guarda com'è adesso, e se è un'altra non si manda (lo dice la riga accanto a «Salva»)
    if (Date.now() - j.at > 5e3) {
      await K.loadJob(jid);
      const a = K.jobOf(jid), b = a && a.clips.find((x) => x.n === m);
      if (!b || b.v !== c.v || a.editing) { busy = false; if (b && b.v !== c.v && !here()) toast(t('cl2.ed.moved')); API.paint(); return; }
    }
    const lost = await K.edit(jid, m, ch, cost);
    SENT.add(k);
    busy = false;
    if (phone() && here()) openSheet(false);
    if (lost) toast(t('cl2.ed.stale'));
  } catch (e) {
    busy = false;
    if (e.auth) openAuth('login', '#clip/' + jid + '/' + m);
    else if (e.code === 'credits') { if (here()) fail(t('cl2.ed.nocr'), true); openPlans({ tab: 'packs', need: K.gap(cost) || 1 }); }
    else if (e.code === 'locked') openPlans({ tab: 'plans' });
    else {
      const say = e.code === 'busy' && e.status === 409 ? t('cl2.ed.busy') : K.errMsg(e);
      if (here()) fail(say); else toast(say);
      // qualcosa è cambiato nel frattempo (un'altra scheda, un altro dispositivo): si rilegge
      if (e.status === 409) { if (e.code === 'stale') { K.forgetWords(j, c); if (DR.has(k)) DR.get(k).w.clear(); if (here()) { WD = null; wKey = ''; tabKey = ''; loadWords(); } } K.loadJob(jid); }
    }
  }
  API.paint();
}
// ferma la modifica in corso: la clip resta com'era e le modifiche tornano in sospeso
async function stop() {
  const bad = await K.stopEdit(id);
  if (bad) toast(bad);
}
function undo() {
  DR.delete(key());
  draft();
  sel = -1; tabKey = $('#cpeb').cpTab = ''; fail('');
  put('#cppr', W.frame('u:pre', scene(), 'film'), wake);
  setSee('video');
  API.paint();
}
// «Scarica» con modifiche non salvate darebbe la clip di prima: si dice cosa fare e si va al pulsante giusto
function down() {
  if (!dirty()) { Z.download(id, [n]); return; }
  toast(t('cl2.ed.first'));
  const b = $('#cf [data-act="cp-save"]');
  if (b && !phone()) b.focus({ preventScroll: true });
}

export const page = {
  open(v) {
    id = v.id; n = v.n; sel = -1; fail(''); see = 'video'; WD = null; wKey = ''; plKey = tabKey = '';
    J.use(id);
    draft();
    if (tab !== 'durata' && seen()) see = 'pre';
    K.need(id, true);
  },
  head: () => Z.head(t(phone() ? 'cl2.edit' : 'cl2.edit.t'), '\u00a0', ...upTo()),
  left, foot, right, bar, update,
  // da una clip all'altra resta fermo tutto: cambia quello che c'è dentro
  same: (was) => was.v === 'one' && was.id === id && !!$('#cpsc'),
  moved() { const b = $('#cppr'); b.cpHtml = null; b.innerHTML = ''; $('#cpsc').dataset.v = see; if (!RM()) $('#cpsc').animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' }); },
  mount() {
    W.source('u', () => scene());
    W.source('e', (x) => { const j = job(), c = clip(); if (!c || !E) return {}; const o = ownOf(j, c), k = K.kindOf(j, c); return { ...W.sceneOf(x, o, k), ...(K.can('edit_look') ? {} : { look: K.editLook(x, K.onClip(lookNow(j, c), c.auto)) }) }; });
    if ([again, Z.next.sheet].includes(key()) && phone()) openSheet(true);
    again = Z.next.sheet = '';
  },
  // passando a un'altra clip dello stesso video il foglio del telefono resta aperto
  unmount() { P = null; plKey = tabKey = ''; delete document.body.dataset.cpw; if (location.hash.startsWith('#clip/' + id + '/')) return; if (sheet()) Z.backCloses(null); Z.followKeys(false); document.body.classList.remove('cp-ed'); },
  edited(jid, m, bad) {
    if (jid !== id || (m && m !== n)) return;
    if (bad) { if (m) fail(t('cl2.ed.bad')); return; }
    E = null; sel = -1;
    setSee('video');
  },
  key(e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || $('.modal:not([hidden])')) return;
    const x = e.target, at = x && x.closest ? x : document.body;
    if (e.key === 'Escape' && sheet()) { e.preventDefault(); openSheet(false); return; }
    if (x.id === 'cpwi') {
      // Invio: la parola dopo. Freccia su e giù: avanti e indietro
      const d = e.key === 'Enter' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      if (d && WD) { e.preventDefault(); const i = Math.max(0, Math.min(WD.length - 1, sel + d)); if (i !== sel) { pickWord(i); const b = $$('#cpwl .cp-wd')[i]; if (b) b.scrollIntoView({ block: 'nearest' }); } }
      return;
    }
    if (at.closest('input, textarea, [role="slider"], #pop')) return;
    const w = at.closest('.cp-wd');
    if (w) {
      const l = $$('#cpwl .cp-wd'), i = l.indexOf(w), to = wordTo(l, i, e.key);
      if (to >= 0) { e.preventDefault(); w.tabIndex = -1; l[to].tabIndex = 0; l[to].focus(); return; }
    }
    if (see === 'video' && playerKey($('#cpsc'), e)) return;
    const to = e.key === 'ArrowLeft' ? near(-1) : e.key === 'ArrowRight' ? near(1) : null;
    if (to) { e.preventDefault(); location.hash = '#clip/' + id + '/' + to.n; }
  },
  seg(name, v) {
    if (name === 'cpe') { setTab(v); return true; }
    if (name === 'cpsee') { setSee(v); if (v === 'video' && P && !RM()) P.video.play().catch(() => {}); return true; }
    return false;
  },
  input(x) {
    if (!E) return false;
    // «<» e «>» il server li toglie: si tolgono qui, così si vede subito quello che uscirà
    if ((x.id === 'cpht' || x.id === 'cpwi') && /[<>]/.test(x.value)) { const at = x.value.slice(0, x.selectionStart).replace(/[<>]/g, '').length; x.value = x.value.replace(/[<>]/g, ''); x.setSelectionRange(at, at); }
    if (x.id === 'cpht') { write({ text: x.value.replace(/\n/g, ' ').slice(0, K.HOOK_MAX) }); syncTitle(); changed(); return true; }
    if (x.id === 'cpwi' && sel >= 0) { setWord(sel, x.value); return true; }
    return false;
  },
  click(x, d, e) {
    const j = job(), c = clip();
    if (d.act === 'cp-lock') { openPlans({ tab: 'plans' }); return true; }
    if (d.act === 'cp-in') { openAuth('login', '#clip/' + id + '/' + n); return true; }
    if (d.act === 'cp-re') { delete C.jobErr[id]; K.loadJob(id); API.paint(); return true; }
    if (!c || !E) return false;
    switch (d.act) {
      case 'cp-hon': setTitle(!E.on, E.text.trim() || E.on ? E.text : W.shortTitle(c.name, 60)); return true;
      // premuto di nuovo, torna quello che c'è sul video
      case 'cp-use': { const b = now(j, c); if (x.getAttribute('aria-pressed') === 'true') setTitle(b.on, b.text); else setTitle(true, x.textContent); return true; }
      case 'cp-wd': pickWord(Number(d.i)); return true;
      case 'cp-wx': { const f = $('#cpwi'), back = !!d.v; setWord(sel, back ? WD[sel][2] : ''); f.value = back ? WD[sel][2] : ''; return true; }
      case 'cp-wre': wKey = ''; loadWords(); tabKey = ''; API.paint(); return true;
      case 'cp-nu': setEdge(d.h, (d.h === 'a' ? E.da : E.db) + Number(d.v)); changed(); playCut(d.h); return true;
      case 'cp-lay': { const l = K.layOf(j, c); E.layout = d.v === l ? '' : d.v; put('#cplf', Z.formats(['full', 'split', 'fit'], E.layout || l, 'cp-lay')); } follows(j, c); changed(true); return true;
      case 'cp-sty': { const back = d.id === K.tplOf(c.look || j.look); E.tpl = back ? '' : d.id; E.look = back ? null : K.editLook(d.id, K.onClip(lookNow(j, c), c.auto)); follows(j, c); W.mark($('#cppk'), curTpl(j, c)); changed(true); return true; }
      case 'cp-own': own(j, c); return true;
      case 'cp-undo': undo(); return true;
      case 'cp-save': save(); return true;
      case 'cp-redo': API.retry(id); return true;
      case 'cp-copy': Z.copyText(c.name || c.hook); return true;
      case 'cp-stop': stop(); return true;
      case 'cp-dl': down(); return true;
      case 'cp-mod': openSheet(true); return true;
      default: break;
    }
    // sul telefono la freccia in testa al foglio lo chiude
    if (sheet() && x.classList && x.classList.contains('cp-bk')) { e.preventDefault(); openSheet(false); return true; }
    return false;
  },
};
