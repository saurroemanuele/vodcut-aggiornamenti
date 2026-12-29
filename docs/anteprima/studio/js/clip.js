// NoonFrame Studio · Clipping, l'ingresso e il primo passo: il video (link o file), il template, il formato. Il resto del percorso sta in clip-lavoro.js
// (avanzamento e clip pronte), clip-una.js (una clip e le sue modifiche) e clip-stili.js (i miei stili); i dati in clip-core.js.
// Indirizzi: #clip · #clip/<lavoro> · #clip/<lavoro>/<clip> · #clip/stili · #clip/stili/<stile>.
// Una pagina è { head, left, foot, right, bar, mount, update, … }: il pannello a sinistra cambia contenuto, mai misura né posto.
import { t, $, $$, eur, nfmt, toast, saveData } from './core.js';
import { esc, ic, RM, phone } from './ui.js';
import { signedIn } from './session.js';
import { D, offerForPlan, offPrice, planOf, salePlans, levelFor } from './data.js';
import { openAuth, openPlans } from './modals.js';
import { S, dd, goBtn, glideAll, setClipSource, navTitle, when } from './kit.js';
import * as P from './pages.js';
import * as K from './clip-core.js';
import * as W from './clip-parete.js';
import * as X from './clip-esempio.js';
import * as Z from './clip-pezzi.js';
import * as J from './clip-lavoro.js';
import * as U from './clip-una.js';
import * as M from './clip-stili.js';

const { C } = K, { put, API } = Z;
let V = { v: 'home', id: '', n: 0 };

// ------------------------------------------------------------ dove siamo
const ID = /^[0-9a-f-]{36}$/i;
function where() {
  const [r, a = '', b = ''] = location.hash.replace(/^#/, '').split('/');
  if (r !== 'clip') return V;
  if (a === 'stili') return { v: b ? 'stile' : 'stili', id: b, n: 0 };
  if (ID.test(a)) return { v: /^\d{1,3}$/.test(b) ? 'one' : 'job', id: a.toLowerCase(), n: Number(b) || 0 };
  return { v: 'home', id: '', n: 0 };
}
const PAGES = { home: null, job: J.page, one: U.page, stili: M.page, stile: M.edit };
const pageOf = () => PAGES[V.v];
export const clipTitle = () => t('cl.title');

// ------------------------------------------------------------ apertura, cambio di indirizzo, chiusura
// una pagina `full` (l'editor dello stile) scrive da sé tutto il pannello
const panel = (p) => (p.full ? p.left() : `<div class="tp-h">${p.head()}</div><div class="tp-s">${p.left()}</div><div class="tp-f" id="cf" data-ctx="cf">${p.foot()}</div>`);
function enter() {
  V = where();
  document.body.dataset.cp = V.v;
  if (pageOf().open) pageOf().open(V);
}
function leave() { const p = pageOf(); if (C.open && p.unmount) p.unmount(); }
export function clipC() {
  leave();
  enter();
  small = phone();
  return `<div class="tpg"><section class="tp-l" data-ctx="tpl" aria-labelledby="tph">${panel(pageOf())}</section><section class="tp-r" id="tpr" aria-label="${esc(t('s.tp.r'))}">${pageOf().right()}</section></div>`;
}
export function showClip() { C.open = true; after(); }
// tornando alla pagina da cui si era partiti (dall'editor, da una clip, dai miei stili) si ritrova il punto in cui si era; altrimenti si parte dall'alto.
// Sul computer scorre #bd, sul telefono la finestra
const POS = {}, placeOf = (v) => v.v + v.id + v.n;
const goesBack = (a, b) => a.v === 'stile' || (a.v === 'one' && b.v === 'job' && a.id === b.id) || (a.v === 'stili' && b.v === 'home');
// da una pagina del Clipping a un'altra il guscio resta fermo: cambia solo quello che c'è dentro
export function route() {
  const R = $('#tpr'), L = $('.tp-l'), bd = $('#bd');
  if (!C.open || !R || !L) return false;
  const was = V;
  POS[placeOf(was)] = [bd.scrollTop, scrollY];
  leave();
  enter();
  const p = pageOf(), at = (goesBack(was, V) && POS[placeOf(V)]) || [0, 0], same = p.same && p.same(was);
  if (same) p.moved();
  else {
    L.innerHTML = panel(p);
    R.innerHTML = p.right();
    if (!RM()) for (const b of [$('.tp-s', L) || L.firstElementChild, R]) b.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
  }
  after();
  if (!same) bd.scrollTop = at[0];
  if (phone()) scrollTo(0, at[1]);
  if (p.arrived) p.arrived();
  Z.land();
  return true;
}
// lo schermo è passato da telefono a computer o viceversa (rotazione, finestra ristretta): qualche pezzo è diverso, si riscrive la pagina dov'è
let small = false;
function redraw() {
  small = phone();
  leave();
  if (pageOf().open) pageOf().open(V);
  $('.tp-l').innerHTML = panel(pageOf());
  $('#tpr').innerHTML = pageOf().right();
  after();
}
function after() {
  const p = pageOf(), m = $('#mact');
  if (m) m.cpHtml = null;                    // la barra in basso la scrivono anche gli altri strumenti
  if (p.mount) p.mount();
  W.mount($('#cv'));
  glideAll();
  K.wake();
  paint();
}
export function hideClip() {
  if (S.r === 'libreria') K.covers();        // lì si vedono i fotogrammi di tutti i progetti
  if (S.r === 'libreria' || S.r === 'home') K.relink();
  if (!C.open) return;
  leave();
  C.open = false;
  clearTimeout(C.estT);
  W.stopAll();
  K.schedule();
  delete document.body.dataset.cp;
}

function paint() {
  if (!C.open) { others(); return; }
  if (!$('#tpr')) return;
  const p = pageOf(), cf = $('#cf');
  if (p.update) p.update();
  if (cf) put(cf, p.foot());
  put('#mact', !phone() || p.full ? '' : p.bar ? p.bar() : barOf(cf));
}
// telefono: il pulsante sta nella barra in basso, sempre con una riga sopra (quante clip, o perché non si può ancora), così la barra non cambia altezza.
// Per chi non ha mai pagato c'è anche il motivo
function barOf(cf) {
  const g = cf && $('.gw', cf), b = g && $('.cp-pw > b', cf), m = g && ($('.cp-pwl', cf) || $('.meta', cf));
  return g ? (b ? `<b class="cp-pwt">${b.innerHTML}</b>` : '') + (m ? m.outerHTML : '') + g.outerHTML : '';
}

// ------------------------------------------------------------ avvio
export function init(api) {
  Object.assign(API, api, { paint, retry, pending: U.pending });
  api.regDD((k) => (k === 'cplang' ? langDD() : J.menu(k) || M.menu(k)));
  setClipSource(() => (signedIn() ? C.jobs.map(itemOf) : []));
  P.setClipRate(() => C.perHour);
  P.setClipDetails(details);
  Object.assign(K.UI, { paint, all: () => S.r === 'libreria', notify: (n) => api.notify(n), edited: (id, n, bad) => { U.settled(id, n, bad); J.settled(id, n); const p = C.open && pageOf(); if (p && p.edited) p.edited(id, n, bad); } });
  K.boot();
  PAGES.home = home;
  W.source('w', (id) => W.sceneOf(id, W.videoOwn()));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'cl') { e.preventDefault(); K.onLink(e.target.value, true); }
    else if (C.open && pageOf().key) pageOf().key(e);
  });
  document.addEventListener('paste', (e) => { if (e.target.id === 'cl') setTimeout(() => K.onLink(e.target.value, true), 0); });
  drop();
  addEventListener('resize', () => { clearTimeout(rsz); rsz = setTimeout(() => { if (C.open && $('#tpr')) { if (small !== phone()) redraw(); else fit(); } }, 60); });
  // chi entra dalla Home e poi apre il Clipping trova le scritte dei template già pronte: i loro caratteri si scaricano a pagina ferma
  const calm = () => (window.requestIdleCallback ? requestIdleCallback(W.ready, { timeout: 5000 }) : setTimeout(W.ready, 2500));
  if (saveData()) return;
  if (document.readyState === 'complete') calm(); else addEventListener('load', calm, { once: true });
}
let rsz = 0;
// accesso o uscita: niente lavori o saldo di un altro account
export function resetClip() { K.reset(); if (C.open) paint(); }

// ------------------------------------------------------------ passo 1, a sinistra: il video
const ytCover = (u) => { const m = u.match(/[?&]v=([\w-]{11})/); return m ? 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg' : ''; };
function srcHtml() {
  const f = C.file, e = C.est;
  if (f) return fileHtml(f, e);
  if (C.link.url && (e || C.estBusy)) {
    const meta = e ? [K.PLAT[e.platform], e.channel, e.duration ? K.durTxt(e.duration) : ''].filter(Boolean).map(esc).join(' · ') : esc(t('cl.reading'));
    return Z.videoBlock({ img: K.wide(e ? e.thumb : ytCover(C.link.url)), platform: e ? e.platform : platOf(C.link.url), title: e ? e.title || t('cl.untitled') : platName(C.link.url), meta, busy: !e, btn: swap('cl2.change') });
  }
  const paste = !!(navigator.clipboard && navigator.clipboard.readText), file = K.can('file') || !known();
  // se può passare da solo il link va bene com'è: il pulsante del campo diventa «Riprova». Sotto: il file, che non cambia mai, e accanto i loghi
  // oppure cosa non va
  const btn = C.estErr && C.estWhy === 'again' ? ['cp-reread', 'cl2.again'] : paste ? ['cl-paste', 'cl.paste'] : null;
  const say = C.estErr ? `<p class="cp-ve" role="alert"><span>${esc(C.estErr)}</span></p>`
    : C.lost && file ? `<p class="cp-ve soft"><span>${esc(t('cl2.lost', { f: C.lost }))}</span></p>` : '';
  const logos = `<span class="cp-vl" role="img" aria-label="${esc(t(K.SOURCES.includes('youtube') ? 's.cl.src' : 's.cl.src0'))}">${K.SOURCES.map((p) => K.platLogo(p, file ? 17 : 21)).join('')}</span>`;
  return `<div class="cp-vb"><div class="cp-lnk"><span aria-hidden="true">${ic('link', 17)}</span><input id="cl" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" aria-label="${esc(t('cl.link'))}" aria-invalid="${!!C.estErr}" placeholder="${esc(t('cl2.ph'))}" value="${esc(C.raw)}">${btn ? `<button type="button" class="btn" data-act="${btn[0]}">${esc(t(btn[1]))}</button>` : ''}</div>
    <div class="cp-vm">${file ? `<button type="button" class="cp-vf${S.focusFile ? ' qui' : ''}" data-act="cp-file" aria-label="${esc(t('cl2.file.aria'))}" ${known() ? '' : 'disabled'}><i>${ic('upload', 16, 1.9)}</i><span>${esc(t('cl2.file.pick'))}</span></button>` : ''}${say || logos}</div></div>`;
}
const swap = (k) => `<button type="button" class="cp-vx" data-act="cp-clear">${esc(t(k))}</button>`;
const platOf = (u) => (/twitch/.test(u) ? 'twitch' : /kick/.test(u) ? 'kick' : /drive\.google/.test(u) ? 'drive' : 'youtube');
const platName = (u) => ({ drive: 'Google Drive' }[platOf(u)] || K.PLAT[platOf(u)]);
// il file: chi non è entrato (o non ha un piano) lo vede già in copertina, il caricamento parte dopo
function fileHtml(f, e) {
  const left = f.left == null ? '' : f.left < 60 ? t('cl2.left.s') : t('cl2.left', { m: Math.ceil(f.left / 60) });
  const base = [e && e.duration ? K.durTxt(e.duration) : '', K.sizeTxt(f.size)].filter(Boolean).join(' · ');
  const meta = f.state === 'err' ? f.err : f.state !== 'up' ? base
    : f.stuck ? t('cl2.up.stuck') : f.phase === 'controllo' || f.p >= 1 ? t('cl2.up.check') : f.phase !== 'carico' ? t('cl2.up.prep') : [Math.floor(f.p * 100) + '%', f.speed > 0 ? K.sizeTxt(f.speed) + '/s' : '', left].filter(Boolean).join(' · ');
  const btn = (f.state === 'err' && f.again ? `<button type="button" class="cp-vx b2" data-act="cp-again">${esc(t('pay.retry'))}</button>` : '') + swap(f.state === 'up' ? 'cl.cancel' : 'cl2.change');
  return Z.videoBlock({ img: f.img, platform: 'file', title: (e && e.title) || f.name, meta: esc(meta), btn, p: f.state === 'up' ? f.p : null, cls: f.state === 'err' ? 'bad' : f.stuck ? 'stuck' : '' });
}

// ------------------------------------------------------------ passo 1, a sinistra: template, formato, lingua, cosa cercare
function tplRow() {
  const name = K.tplName(C.tpl);
  return `<button type="button" class="cp-tr" data-act="cp-wall" aria-label="${esc(t('cl2.tpl.chg') + ', ' + name)}"><span class="cp-trm">${W.sample('w:' + C.tpl, W.sceneOf(C.tpl, W.videoOwn()))}</span><b>${esc(name)}</b>${ic('chevr', 18, 1.8)}</button>`;
}
// i comandi che dipendono dal server ci sono da subito, spenti finché non ha risposto: arrivando non spostano niente
const known = () => C.capsState || C.caps.length;
const styled = () => K.can('look') || !known();
const custom = () => (styled() ? `<button type="button" class="cp-lk" data-act="cp-edit" ${known() ? '' : 'disabled'}>${esc(t('cl2.custom'))}</button>` : '');
const guess = () => { const k = C.est && C.est.kind; return k ? t(k === 'gaming' ? 'cl2.kind.g' : 'cl2.kind.p') : ''; };
const langDD = () => ({ t: t('cl2.lang'), list: () => K.LANGS.map((l) => ({ v: l || 'auto', l: Z.langName(l) })), cur: () => C.lang || 'auto',
  set: (v) => { C.lang = v === 'auto' ? '' : v; K.saveChoice(); paint(); return '[data-dd="cplang"]'; } });
const label = (k, extra = '') => `<div class="pl"><span class="cp-k">${esc(t(k))}</span>${extra}</div>`;
function homeLeft() {
  return `${phone() ? `<div id="cptop">${topHtml()}</div>` : ''}<div class="ps cp-p1">${label('cl2.video')}<div id="cpv">${srcHtml()}</div></div>
    <div class="ps cp-p2" id="cpt">${phone() ? stripHtml() : label('cl2.tpl', `<span id="cptc">${custom()}</span>`) + `<div id="cptr">${tplRow()}</div>`}</div>
    <div class="ps cp-p3">${label('cl2.fmt', `<span id="cpk">${esc(guess())}</span>`)}<div id="cpf">${Z.formats(['auto', 'podcast', 'gaming', 'fit'], C.mode, 'cp-mode')}</div></div>
    <div class="ps cp-p4">${label('cl2.lang')}${dd('cplang', `<span class="v" id="cplv">${esc(Z.langName(C.lang))}</span>`, '', 'blk')}</div>
    <div class="ps cp-p5"><div class="pl"><label for="ca">${esc(t('cl.ask'))}</label><span>${esc(t('cl.opt'))}</span></div><div class="win-pr"><textarea id="ca" rows="1" maxlength="${K.ASK_MAX}" placeholder="${esc(t('cl2.ask.ph'))}">${esc(C.ask)}</textarea></div></div>`;
}

// telefono: in cima i tuoi video in fila, oppure cosa fa la pagina. Restano anche col video scelto: sotto non si sposta niente
const topHtml = () => (showJobs() ? jobsHtml() : `<h2 class="cp-hi d">${exTitle()}</h2>`);
// col video riconosciuto, se la fila dei template non si vede tutta, la pagina scorre fino al video
function toVideo() {
  const a = $('.cp-p1'), b = $('.cp-strip'), m = $('#mact');
  if (!a || !b || !m || b.getBoundingClientRect().bottom < m.getBoundingClientRect().top + 6) return;
  scrollBy({ top: a.getBoundingClientRect().top - 72, behavior: RM() ? 'auto' : 'smooth' });
}

// ------------------------------------------------------------ passo 1, a destra: l'esempio, i tuoi video, la parete dei template
const COUNT = 'nf.clip.n';      // quanti video c'erano l'ultima volta: mentre si leggono, il posto è già quello giusto
const count = () => K.store.get(COUNT) ?? 3;
const showJobs = () => signedIn() && (C.jobs.length > 0 || ((C.jobsState === 'load' || C.jobsState === 'idle') && count() > 0) || (C.jobsState === 'err' && !C.jobs.length));
const homeMode = () => (C.est || (C.link.url && C.estBusy) || C.file ? 'est' : showJobs() ? 'jobs' : 'new');
function homeRight() {
  return `<div class="cp" id="cpr" data-m="${homeMode()}"><section class="cp-ex" id="cpx" aria-labelledby="cpxt">${exHtml()}</section>
    ${phone() ? '' : `<section class="cp-js" id="cpj" aria-labelledby="cpjt">${showJobs() ? jobsHtml() : ''}</section>
    <section class="hbox cp-w" id="cpw" aria-labelledby="cpwt"><div class="sh"><h2 id="cpwt">${esc(t('cl2.tpls'))}</h2><span id="cpwm">${mineLink()}</span></div><div class="cp-wall" id="cpwl">${wallHtml()}</div></section>`}</div>`;
}
const mineLink = () => (!styled() ? '' : phone() ? custom() + mine() : mine());
const mine = () => `<a${phone() ? ' class="cp-lk"' : ''}${known() ? ' href="#clip/stili"' : ' aria-disabled="true"'}>${esc(t('cl2.mine'))}</a>`;
const exTitle = () => Z.duo(t('cl2.ex.t'));
const exHtml = () => X.html(exTitle(), `<ol class="cp-st">${[1, 2, 3].map((n) => `<li><b class="num" aria-hidden="true">${n}</b><span>${esc(t('cl2.ex.' + n))}</span></li>`).join('')}</ol>`);
function wallHtml() {
  if (!known()) return '<span class="cp-tp"><span class="cp-sh sk"></span><span class="cp-nm"><span class="sk"></span></span></span>'.repeat(15);
  return W.cards(W.allIds(), { src: 'w', own: W.videoOwn(), cur: C.tpl, custom: !phone() && K.can('look') });
}
function stripHtml() { return `<div class="pl"><span class="cp-k">${esc(t('cl2.tpls'))}</span><span id="cpwm">${mineLink()}</span></div><div class="cp-strip" id="cpwl">${wallHtml()}</div>`; }
// la parete si rifà solo quando cambiano le schede o l'immagine sotto: la scelta sposta solo il segno
let wallKey = '';
const wallSig = () => { const o = W.videoOwn(); return [known() ? 1 : 0, W.allIds().map((id) => { const s = K.mineOf(id); return id + (s ? K.styleName(s) + JSON.stringify(s.look) : ''); }).join(), o ? o.img + o.title + o.kind : '', C.mode, W.rowShift()].join('|'); };
function paintWall() {
  const box = $('#cpwl');
  if (!box) return;
  const k = wallSig();
  if (k !== wallKey || !box.firstElementChild) {
    wallKey = k;
    const x = box.scrollLeft;
    box.innerHTML = wallHtml();
    box.scrollLeft = x;
    fit();
    W.mount($('#cv'));
  } else W.mark(box, C.tpl);
  put('#cpwm', mineLink());
}
// colonne della parete e dei tuoi video, secondo la larghezza vera
function fit() {
  const w = $('#cpwl');
  if (w && w.classList.contains('cp-wall')) { const c = W.columns(w.clientWidth, M.fills() ? 0 : W.allIds().length); w.style.setProperty('--c', c); if (M.fill(w, c)) W.mount($('#cv')); }
  const p = pageOf();
  if (p.fit) p.fit();
}

// i tuoi video: le copertine delle clip in fila, il titolo sopra il velo. La prima scheda si allarga quanto basta a chiudere la riga
const maxJ = () => (phone() ? 6 : 3);      // sul computer una riga, così sotto si vedono i template
// la faccia di un progetto, la stessa in tutte le pagine: le sue clip in fila (i fotogrammi puliti: col server di prima ci sono solo le copertine già
// scritte e il velo è più scuro), altrimenti la copertina del video, altrimenti il logo di dove viene. s dice se è cambiata
function face(j) {
  const wait = K.isOk(j) && K.coming(j), pics = K.isOk(j) && !wait ? K.sorted(j).filter((c) => c.poster).slice(0, 9) : [], cov = pics.length || wait ? '' : K.noBars(K.coverOf(j));
  if (pics.length) return { s: 'clip' + pics.length, h: `<span class="cp-jp${pics[0].base ? '' : ' tx'}">${pics.map((c) => `<img src="${esc(c.base || c.poster)}" alt="" loading="lazy" decoding="async">`).join('')}</span>` };
  if (wait) return { s: 'wait', h: `<span class="cp-jp">${'<span class="sk"></span>'.repeat(5)}</span>` };
  if (cov) return { s: cov, h: `<img class="cp-i" src="${esc(cov)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` };
  return { s: 'logo', h: `<span class="cp-vb0" aria-hidden="true">${K.platLogo(j.platform, 34)}</span>` };
}
const pctOf = (j) => Math.max(1, Math.round(j.progress * 100));
function jobsHtml() {
  const list = C.jobs.slice(0, maxJ()), n = list.length || Math.min(maxJ(), count() || 1);
  const h = `<div class="sh"><h2 id="cpjt">${esc(t('cl.proj'))}</h2>${C.jobs.length > maxJ() ? `<a href="#libreria/clip">${esc(t('cl2.all'))}</a>` : ''}</div>`;
  if (C.jobsState === 'err' && !C.jobs.length) return `${h}<div class="cp-no"><p>${esc(t('cl.proj.err'))}</p><button type="button" class="btn" data-act="cl-reload">${ic('retry', 15)}${esc(t('pay.retry'))}</button></div>`;
  return `${h}<div class="cp-jg" data-n="${n}">${list.length ? list.map(jobCard).join('') : '<span class="cp-j sk"></span>'.repeat(n)}</div>`;
}
function jobCard(j) {
  const run = K.isRun(j), ok = K.isOk(j);
  const sub = run ? Z.phaseOf(j) : ok ? [Z.clipsN(j.clips.length), K.delTxt(j, true)].filter(Boolean).join(' · ') : Z.stateOf(j);
  return `<a class="cp-j${ok || run ? '' : ' dim'}" href="#clip/${j.id}">${face(j).h}<span class="cp-jv" aria-hidden="true"></span><span class="cp-jt"><b class="d">${esc(j.title || t('cl.untitled'))}</b><small>${esc(sub)}</small></span>${run ? `<span class="cp-jr num" aria-hidden="true">${pctOf(j)}%</span><i class="cp-vp" style="--p:${pctOf(j)}%"></i>` : ''}</a>`;
}

// ------------------------------------------------------------ il pulsante: quanto costa, quante clip, perché non si può ancora
const WHY = { link: 'cl.go.check', file: 'cl2.f.fix', again: 'cl2.n.again', stay: 'cl2.n.again' };
const need = (k, v) => `<span class="meta need">${esc(t(k, v))}</span>`;
function homeFoot() {
  if (signedIn() && C.paid === false) return paywallHtml();
  const run = K.runJob(), bal = K.balance(), est = C.est, ph = C.perHour, f = C.file;
  let label = t('cl.go'), act = 'cl-go', dis = false, cost = '', unit = null, aUnit = null, left = '';
  // il prezzo di questo video, o quanto costa un'ora finché il video non c'è: sta sempre nella riga sopra, a destra
  if (est && est.cost) cost = nfmt(est.cost); else if (ph) { cost = nfmt(ph); unit = t('s.per.hour'); aUnit = t('s.cr.hour'); }
  const n = est && est.duration ? K.howMany(est.duration, est.kind) : null, many = n ? t(n.sure ? 'cl2.n.about' : 'cl2.n.upto', { n: n.n }) : t('s.cl.meta');
  if (!signedIn()) { label = t('cl.go.login'); act = 'cl-login'; left = `<span class="meta">${esc(many)}</span>`; }
  else if (C.busy) { dis = true; left = `<span class="meta">${esc(many)}</span>`; }
  else if (run) { dis = true; left = `<span class="meta cp-goj"><a class="cp-lk" href="#clip/${run.id}">${esc(t('cl.n.one'))}</a></span>`; }
  else if (f && f.state !== 'ok' && !(f.state === 'err' && est && !est.enough)) { dis = true; left = need(f.state === 'err' ? 'cl2.f.fix' : 'cl2.up.wait'); }
  else if (C.estBusy && !est) { dis = true; left = need('cl.reading'); }
  else if (!est) { dis = true; left = need(WHY[C.estWhy] || 'cl2.n.video'); }
  else if (!est.enough || (bal != null && bal < est.cost)) { label = t('cl.go.top'); act = 'cl-top'; left = need('cl.n.short', { b: nfmt(bal || 0) }); }
  else left = `<span class="meta">${esc(many)}</span>`;
  if (C.goErr) left = `<span class="meta need err" role="alert">${esc(C.goErr)}</span>`;
  const aria = cost ? `${label}, ${cost} ${aUnit || t('s.cr')}` : label;
  let btn = goBtn(act, label, cost, dis, aria, unit);
  if (C.busy) btn = btn.replace('class="go"', 'class="go busy"');
  return left + btn;
}
const short = () => K.gap(C.est && C.est.cost);
// la ricarica più piccola che basta per questo video (offerte comprese); id come nella finestra delle ricariche
function packFor(cost) {
  const list = [
    ...D.offers.filter((o) => o.kind === 'pack' && o.credits > 0 && o.price > 0).map((o) => ({ id: 'o:' + o.id, credits: o.credits, price: o.price })),
    ...D.packs.filter((k) => k.credits > 0 && k.price > 0).map((k) => ({ id: 'p:' + k.id, credits: k.credits, price: k.price })),
  ].filter((x) => !cost || x.credits >= cost).sort((a, b) => a.price - b.price);
  return list[0] || null;
}
// chi non ha mai pagato: le scelte restano in vista, cambia solo il piede. Il pulsante sta dov'era «Crea le clip» e dice tutto il prezzo, anche dopo il
// primo mese; sotto, il solo video (quando si sa quanto costa) e gli altri piani
function paywallHtml() {
  K.step('pw_view');
  // si propone il primo pacchetto che basta per questo video: chi paga deve poter creare subito le clip. Se non ne basta nessuno si guardano tutti
  const miss = short(), base = planOf('starter') || salePlans()[0] || null, l = miss ? levelFor(miss) : base && { ...base.levels[0], plan: base };
  const plan = l && l.plan, off = plan ? offerForPlan(plan.id) : null, now = plan ? eur(off ? offPrice(l, off) : l.price) : '', pk = C.est && C.est.cost ? packFor(miss) : null;
  const label = !plan ? t('cl.pw.all') : off ? t('cl.pw.try', { p: plan.name, e: now }) : t('cl.pw.sub', { p: plan.name });
  const fine = !plan ? t('cl.pw.anytime') : off && off.once ? t('cl.pw.then', { e: eur(l.price) }) : off && off.months > 1 ? t('pl.tot.offn', { n: off.months, p: eur(l.price) }) : t('cl.pw.month', { e: now });
  return `<div class="cp-pw"><b>${Z.lock(15)}${esc(t('cl.pw.t'))}</b></div>
    <span class="gw"><button type="button" class="go two" data-act="${plan ? 'cl-pwtry' : 'cl-pwall'}" data-plan="${esc(plan ? plan.id : '')}" data-cr="${plan ? l.credits : ''}"><span class="gl">${esc(label)}</span><small>${esc(fine)}</small></button></span>
    <div class="cp-pwl">${pk ? `<button type="button" class="cp-lk" data-act="cl-pwpack" data-pick="${esc(pk.id)}">${esc(t('cl2.pw.pack', { e: eur(pk.price) }))}</button>` : ''}${plan ? `<button type="button" class="cp-lk" data-act="cl-pwall">${esc(t('cl.pw.all'))}</button>` : ''}</div>`;
}

const home = {
  head: () => Z.head(navTitle('clip'), t('cl2.sub')),
  left: homeLeft,
  right: homeRight,
  foot: homeFoot,
  mount() {
    wallKey = wallSig(); fit(); grow($('#ca'));
    const s = $('.cp-strip'), b = s && s.querySelector('[aria-pressed="true"]');      // telefono: il template scelto è già in vista
    if (b) s.scrollLeft = b.offsetLeft - s.offsetLeft - 16;
    X.mount($('#cpx'));
  },
  unmount: X.stop,
  // salvato uno stile, la sua scheda (che è quella scelta) è in vista nella parete
  arrived() {
    const b = M.justSaved() && !phone() && $('#cpwl .cp-tp[aria-pressed="true"]'), r = b && b.getBoundingClientRect();
    if (r && (r.top < 126 || r.bottom > innerHeight)) $('#bd').scrollTop = wallTop();
  },
  update() {
    const f = document.activeElement && document.activeElement.id === 'cl' ? document.activeElement : null;
    // mentre si scrive nel campo si aggiorna solo quello che gli sta sotto
    if (f && !C.link.url && !C.file) live(f); else put('#cpv', srcHtml());
    put('#cptr', tplRow(), () => W.mount($('#cptr')));
    put('#cptc', custom());
    put('#cpk', esc(guess()));
    put('#cpf', Z.formats(['auto', 'podcast', 'gaming', 'fit'], C.mode, 'cp-mode'));
    put('#cplv', esc(Z.langName(C.lang)));
    if (C.jobsState === 'ok') { const n = C.jobs.length; if (K.store.get(COUNT) !== n) K.store.set(COUNT, n); }
    put('#cpj', showJobs() ? jobsHtml() : '');
    put('#cptop', topHtml());
    const r = $('#cpr'), m = homeMode();
    if (r && r.dataset.m !== m) { r.dataset.m = m; if (m === 'est') { if (phone()) setTimeout(toVideo, 80); else $('#bd').scrollTop = 0; } if (!RM()) $$(':scope > section', r).forEach((x) => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' })); }
    paintWall();
  },
};
// il campo resta quello che stai usando: cambiano il suo pulsante e la riga sotto (errore, oppure file e loghi)
function live(f) {
  const tmp = document.createElement('div');
  tmp.innerHTML = srcHtml();
  const x = f.parentNode.querySelector('.btn'), y = tmp.querySelector('.cp-lnk .btn');
  if (x && y) { if (x.outerHTML !== y.outerHTML) x.replaceWith(y); } else if (y) f.after(y); else if (x) x.remove();
  const a = $('#cpv .cp-vm'), b = tmp.querySelector('.cp-vm');
  if (a && b) { if (a.innerHTML !== b.innerHTML) a.replaceWith(b); f.setAttribute('aria-invalid', String(!!C.estErr)); $('#cpv').cpHtml = null; }
}
function grow(x) { if (!x) return; x.style.height = 'auto'; x.style.height = Math.min(112, x.scrollHeight) + 'px'; }

// ------------------------------------------------------------ scegliere un file, trascinarlo ovunque sulla pagina
const pickInput = () => {
  let x = $('#cpfi');
  if (!x) { x = Object.assign(document.createElement('input'), { type: 'file', id: 'cpfi', accept: K.FILE_ACCEPT, hidden: true }); x.addEventListener('change', () => { K.takeFile(x.files[0]); x.value = ''; }); document.body.append(x); }
  return x;
};
function drop() {
  let depth = 0;
  const files = (e) => C.open && e.dataTransfer && [...e.dataTransfer.types].includes('Files'), ours = () => V.v === 'home' && K.can('file');
  const show = (on) => { const b = $('#cpv .cp-vb'); document.body.classList.toggle('cp-drag', on); if (b) b.dataset.drop = on ? t('cl2.drop') : ''; };
  addEventListener('dragenter', (e) => { if (files(e) && ours()) { depth++; e.preventDefault(); show(true); } });
  addEventListener('dragover', (e) => { if (files(e)) { e.preventDefault(); e.dataTransfer.dropEffect = ours() ? 'copy' : 'none'; } });
  addEventListener('dragleave', (e) => { if (files(e) && ours() && --depth <= 0) { depth = 0; show(false); } });
  addEventListener('drop', (e) => { if (!files(e)) return; e.preventDefault(); depth = 0; show(false); if (ours()) K.takeFile(e.dataTransfer.files[0]); });
}

// ------------------------------------------------------------ i video del clipping nei tuoi lavori (Libreria, Recenti, Account): portano a #clip/<lavoro>
// old: le clip sono già state cancellate. Resta in Libreria, non nei Recenti
function itemOf(j) {
  const run = K.isRun(j), old = j.status === 'done' && !K.isOk(j), bad = !run && j.status !== 'done';
  return { id: 'c:' + j.id, src: 'clip', raw: j, tool: 'clip', kind: 'clip', state: run ? 'run' : bad ? 'bad' : old ? 'old' : 'ok', st: old ? Z.stateOf(j) : '',
    title: j.title || t('cl.untitled'), model: K.PLAT[j.platform] || '', created: j.created_at, credits: j.refunded ? 0 : j.credits,
    dur: j.duration ? K.durTxt(j.duration) : '', why: bad && j.status !== 'cancelled' ? K.jobErr(j) : '', cover: faceBox(j), card: (where) => cardOf(j, where) };
}
const faceBox = (j) => { const f = face(j); return `<span class="cp-fa${K.isOk(j) || K.isRun(j) ? '' : ' old'}" data-cpj="${j.id}" data-s="${esc(f.s)}">${f.h}</span>`; };
// la scheda: 'lc' nella Libreria, 'rb' nei Recenti e in Account. Titolo, quante clip e quando; mentre lavora la percentuale e la fase vere
function cardOf(j, where) {
  const id = 'c:' + j.id, run = K.isRun(j), name = j.title || t('cl.untitled'), sub = run ? Z.phaseOf(j) : `${Z.stateOf(j)} · ${when(j.created_at)}`;
  const pct = run ? `<span class="cp-jr num" aria-hidden="true">${pctOf(j)}%</span>` : '', bar = run ? `<i class="cp-vp" style="--p:${pctOf(j)}%"></i>` : '';
  // senza copertina (solo il logo) non c'è un formato da rispettare: data-ar 0, e nella Libreria non prende una riga intera (fewPlan in kit.js)
  const ar = where === 'lc' && face(j).s === 'logo' ? 0 : 1.7778;
  const txt = `<b>${esc(name)}</b><small>${esc(sub)}</small>`, at = `style="--ar:1.7778" data-ar="${ar}" data-sel="${id}"${run ? ` data-cprun="${j.id}"` : ''}`;
  if (where === 'rb') return `<button type="button" class="rb-c clp" ${at} aria-label="${esc(name + ', ' + (run ? Z.stateOf(j) : sub))}">${faceBox(j)}${pct}<span class="rb-t">${txt}</span>${bar}</button>`;
  const fresh = !S.seen[id] && Date.now() - (Date.parse(j.created_at || '') || 0) < 120000;
  return `<button type="button" class="wc lc clp${S.lib.sel === id ? ' cur' : ''}${fresh ? ' new' : ''}" ${at}><span class="wc-m">${faceBox(j)}${bar}</span>${pct}<span class="lc-t">${txt}</span></button>`;
}
// fuori dal Clipping si tocca solo la scheda del progetto cambiato: i fotogrammi arrivati, la percentuale che va avanti
function others() {
  if (S.r === 'home') P.onClipRate();
  for (const e of $$('[data-cpj]')) {
    const j = K.jobOf(e.dataset.cpj), f = j && face(j), bad = f && $('img.no', e);
    // stessa faccia, indirizzi nuovi: si rifà solo se quella di prima non si è caricata
    if (f && (e.dataset.s !== f.s || (bad && !f.h.includes(esc(bad.getAttribute('src')))))) { e.dataset.s = f.s; e.innerHTML = f.h; }
  }
  for (const e of $$('[data-cprun]')) {
    const j = K.jobOf(e.dataset.cprun), n = $('.cp-jr', e), b = $('.cp-vp', e), s = $('small', e);
    if (!j || !K.isRun(j)) continue;
    if (n) n.textContent = pctOf(j) + '%';
    if (b) b.style.setProperty('--p', pctOf(j) + '%');
    if (s) s.textContent = Z.phaseOf(j);
  }
}
// dettagli nella Libreria: copertina, dati e «Apri» che porta alle clip
function details(w) {
  const j = w.raw;
  const rows = [K.isOk(j) ? [t('nav.clip'), nfmt(j.clips.length)] : [t('s.col.state'), Z.stateOf(j)], [t('s.col.date'), Z.dayHour(w.created)],
    ...(w.dur ? [[t('s.size'), w.dur]] : []), ...(w.credits ? [[t('tab.credits'), nfmt(w.credits)]] : [])];
  const left = K.isOk(j) ? K.delTxt(j) : '', why = w.why ? [w.why, j.refunded ? t('s.refunded') + '.' : ''].filter(Boolean).join(' ') : '';
  return `<div class="ps"><div class="dpv cl-dpv">${w.cover}</div><div class="dk">${ic('s-clip', 14)}${esc([t('s.clip'), w.model].filter(Boolean).join(' · '))}</div><div class="dt">${esc(w.title)}</div>
    <dl class="dl">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>
    <div class="ps bcol">${why ? `<p class="dnote">${esc(why)}</p>` : ''}<button type="button" class="btn pri lg" data-act="cl-open" data-id="${esc(j.id)}">${ic('s-clip', 16)}${esc(t(K.isOk(j) ? 's.cl.see' : 's.lib.open'))}</button>${K.isRun(j) ? '' : `<div class="qa">${left ? `<span class="dnote">${esc(left)}</span>` : ''}<button type="button" class="qb del" data-act="cl-del" data-id="${esc(j.id)}">${ic('trash', 14)}${esc(t('tr.del'))}</button></div>`}</div>`;
}

// ------------------------------------------------------------ clic, selettori, campi
async function paste() {
  try { const s = await navigator.clipboard.readText(); if (s) K.onLink(s.trim(), true); } catch (e) { const f = $('#cl'); if (f) f.focus(); }
}
// rifare le clip dello stesso video: il link torna nel campo, le scelte restano
export function retry(id) {
  const j = K.jobOf(id);
  if (!j) return;
  if (j.url && K.readLink(j.url).url) K.onLink(j.url, true);
  API.go('clip');
}
async function go() {
  if (!signedIn()) { openAuth('sign', '#clip'); return; }
  if (!K.ready()) { const f = $('#cl'); if (f) f.focus(); return; }
  if (K.runJob()) { toast(t('cl.e.one')); return; }
  try { const id = await K.start(); if (id && C.open && V.v === 'home') location.hash = '#clip/' + id; } catch (e) { openAuth('login', '#clip'); }
}
export function click(x, d, e) {
  const p = C.open && pageOf();
  if (p && p.click && p.click(x, d, e)) return true;
  switch (d.act) {
    case 'cl-paste': paste(); return true;
    case 'cl-go': go(); return true;
    case 'cl-login': K.step('clip_login'); K.saveDraft(); openAuth('sign', '#clip'); return true;
    case 'cl-top': openPlans({ need: short() }); return true;   // ricarica o piano: la finestra si apre sulla prima cosa che basta
    case 'cl-pwtry': K.step('pw_trial_click'); K.step('pw_pick_' + (d.plan || 'starter')); openPlans({ tab: 'plans', pick: d.plan, credits: Number(d.cr) || 0, per: 'month', need: short() }); return true;      // il prezzo sul pulsante è quello di un mese
    case 'cl-pwpack': K.step('pw_pack_click'); openPlans({ tab: 'packs', pack: d.pick, need: short() }); return true;
    case 'cl-pwall': K.step('pw_plans'); openPlans({ tab: 'plans', need: short() }); return true;
    case 'cl-reload': K.loadJobs(); return true;
    case 'cl-retry': retry(d.id); return true;
    case 'cl-open': if (d.id) API.go('clip/' + d.id); return true;
    case 'cl-del': Z.askRemove(d.id, () => { if (S.lib.sel === 'c:' + d.id) S.lib.sel = ''; if (C.open && V.id === d.id) API.go('clip', true); }); return true;
    case 'cp-new': API.go('clip'); return true;
    case 'cp-clear': K.clearVideo(); { const f = $('#cl'); if (f && !phone()) f.focus({ preventScroll: true }); } return true;
    case 'cp-file': S.focusFile = false; x.classList.remove('qui'); pickInput().click(); return true;
    case 'cp-again': K.retryFile(); return true;
    case 'cp-reread': K.retryLink(); return true;
    case 'cp-tpl': K.pick(d.id); { const v = W.viewOf('w:' + d.id); if (v) v.restart(); } paint(); return true;
    case 'cp-mode': C.mode = d.v; K.saveChoice(); paint(); return true;
    case 'cp-wall': toWall(); return true;
    case 'cp-edit': M.from(C.tpl); return true;
    case 'cp-make': M.make(); return true;
    default: return false;
  }
}
// la riga del template: lo sguardo va alla parete, e la scheda scelta si accende un attimo
function toWall() {
  const w = $('#cpw'), b = w && w.querySelector('.cp-tp[aria-pressed="true"]');
  if (!w) return;
  $('#bd').scrollTo({ top: wallTop(), behavior: RM() ? 'auto' : 'smooth' });
  if (!b) return;
  b.focus({ preventScroll: true });
  if (!RM()) b.firstElementChild.animate([{ boxShadow: '0 0 0 2.5px #3D7FFF, 0 0 0 11px rgba(61, 127, 255, .42)' }, { boxShadow: '0 0 0 2.5px #3D7FFF, 0 0 0 11px rgba(61, 127, 255, 0)' }], { duration: 900, easing: 'ease-out' });
}
const wallTop = () => { const bd = $('#bd'); return Math.max(0, $('#cpw').getBoundingClientRect().top - bd.getBoundingClientRect().top + bd.scrollTop - 74); };
export function seg(name, v) { const p = C.open && pageOf(); return !!(p && p.seg && p.seg(name, v)); }
export function input(x) {
  if (x.id === 'cl') { K.onLink(x.value, false); return true; }
  if (x.id === 'ca') { C.ask = x.value.slice(0, K.ASK_MAX); grow(x); K.saveDraft(); return true; }
  const p = C.open && pageOf();
  return !!(p && p.input && p.input(x));
}
export function change(x) { const p = C.open && pageOf(); return !!(p && p.change && p.change(x)); }
