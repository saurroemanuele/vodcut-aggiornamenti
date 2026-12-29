// NoonFrame Studio · guscio della proposta 36: barra in alto (come il pannello admin), barra laterale, menu dell'account,
// notifiche dalla campanella, ricerca, tendine su misura, foglio del telefono, finestra dei trend e rotte (#home, #crea, #libreria…).
// Le pagine stanno in pages.js, gli strumenti in tools.js, il clipping in clip.js. Niente dati inventati: tutto viene dal server.
import { t, $, $$, nfmt, dfmt, CFG, SEARCH, on, emit, toast, saveData } from './core.js';
import { esc, ic, DSC, MAC, RM, MQ, M, vid, phone, viewY, tabbed, rewrite, avHtml, paintAvatars, onEmptyTap, legalHtml, isUp, backShuts, stepIn, stepOut, stepTo, stepFree, stepOff, goTo } from './ui.js';
import { D, isPaid, upPlan, isTopPlan, myPeriod, planLabel } from './data.js';
import { signedIn, logout, erased } from './session.js';
import { roof } from './dock.js';
import { openAuth, openPlans, closeModal } from './modals.js';
import { late, upLabel, plansDD, planLink } from './paywall.js';
import { openPortal, askErase } from './account.js';
import { openEdit } from './profile.js';
import { S, WK, MODES, ROUTES, title, navTitle, TOOL_IC, NAV_IC, keepY, settle, morphIn, frag, glideAll, ringSvg, ringPct, accLabel, planLeft, planPer, credLeft, items, thumb, when, markSeen, FILTERS, stateTxt, apHold } from './kit.js';
import * as W from './work.js';
import { TRANS } from './work.js';
import { failMsg } from './gen.js';
import * as P from './pages.js';
import * as TL from './tools.js';
import * as CL from './clip.js';
import { openApp, appClick, asApp, initApp } from './install.js';
import { paintBar, barFull, initBar } from './tabbar.js';
import * as CR from './creator.js';
import { mountFoot } from './footer.js';
import { canView, openView, closeView, initViewer, viewerSync } from './viewer.js';
import { arrive } from './arrivo.js';

const DISCORD = () => CFG.links.discord;
// Instagram e Discord: icone piccole in fondo alla barra a sinistra; sul telefono in fondo al foglio dell'account.
// Chi non è entrato ha accanto anche la lingua: gli altri la trovano nel loro menu
const langBtn = (n) => { const l = `${t('s.lang')}: ${(CFG.langNames || {})[CFG.lang] || CFG.lang}`; return `<button type="button" data-dd="lang" aria-haspopup="listbox" aria-expanded="false" aria-label="${esc(l)}" title="${esc(l)}">${ic('globe', n, 1.6)}</button>`; };
const social = (n) => `<div class="soc">${[['Instagram', CFG.links.instagram, ic('s-ig', n + 1, 1.6)], ['Discord', DISCORD(), DSC(n - 1)]].map(([name, url, icon]) =>
  `<a href="${esc(url)}" target="_blank" rel="noopener" aria-label="${name}" title="${name}">${icon}</a>`).join('')}${signedIn() ? '' : langBtn(n)}</div>`;
const PLAN_ROUTES = { plans: 'piani' };
// rotte di prima: i link vecchi (email, segnalibri) portano ancora nel posto giusto
const OLD = { video: 'crea', suoni: 'sfx', audio: 'voce', trasforma: 'muovi', agenti: 'mcp', plans: 'piani', profilo: 'account' };

// ------------------------------------------------------------ tendine: ogni modulo registra le sue
const DDS = [];
export const regDD = (fn) => DDS.push(fn);
const ddSpec = (key) => { for (const f of DDS) { const s = f(key); if (s) return s; } return null; };

// ------------------------------------------------------------ barra laterale
let sideKey = '';
// niente «Recenti» in fondo alla barra: i lavori stanno nella Libreria. Il numero accanto è lo stesso di «Tutti» in Libreria e di «I tuoi
// lavori» in Account, anche con quelli in corso e non riusciti. Si scrive quando l'elenco è arrivato: prima ce ne sarebbe solo una parte. Il
// server ne manda pochi per volta: finché ce ne sono altri c'è un «+»
const okCount = () => (signedIn() && D.user && W.V.libFor === D.user.id ? items().length : 0);
const sideSig = () => [signedIn() ? 1 : 0, okCount(), W.V.more ? 1 : 0, P.hasTrends() ? 1 : 0].join(':');
export function syncSide() {
  if (!$('#sb .sb-in') || sideKey !== sideSig()) { paintSide(); return; }
  navOn();
  $$('#sb .nv').forEach((a) => { if (a.getAttribute('href') === '#' + S.r) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
// Barra a sinistra: pannello staccato dai bordi, logo in alto col pulsante che la stringe, voci con le icone nostre.
// Lo scheletro si disegna una volta, poi si ridisegnano solo le voci (.sb-in). L'account sta nella barra in alto (paintTop).
const SBC = 'nf.sbc';
const SI = { crea: 's-video', foto: 's-img', clip: 's-clip', muovi: 's-muovi', sostituisci: 's-sost', modifica: 's-mod' };
// Voce, Musica e SFX non hanno una voce loro: si scelgono da «Audio» nella barra della Home
const MAKE = ['crea', 'foto'];
const sbLabel = navTitle;
const sbcOn = () => document.body.classList.contains('sbc');
function sbxAttrs() { const l = t(sbcOn() ? 'nav.sb.expand' : 'nav.sb.collapse'); return `aria-label="${esc(l)}" title="${esc(l)}" aria-pressed="${sbcOn()}"`; }
function sbSkel() {
  if ($('#sb .sb-in')) return;
  $('#sb').innerHTML = `<div class="sb-top"><a class="sb-br" href="#home" aria-label="NoonFrame Studio, ${esc(t('nav.home'))}"><nf-logo class="nf-logo" size="24" effect="clip"></nf-logo><span class="sb-wm"><b>NoonFrame</b><span>Studio</span></span></a>
      <button type="button" class="sb-x" data-act="sbc" ${sbxAttrs()}>${ic('s-panel', 18, 1.6)}</button></div>
    <div class="sb-sc"><div class="sb-in"></div><i class="sb-sh up" aria-hidden="true"></i><i class="sb-sh dn" aria-hidden="true"></i><span class="sb-tk" aria-hidden="true"><i class="sb-th"></i></span></div>`;
  sideBar();
}
// Ombra dove c'è altro da scorrere e barra di scorrimento nostra, fine e grigio scuro. Quella del browser è nascosta (studio.css): questa
// sta sopra le voci senza togliere spazio, esce mentre si scorre o entrando col mouse, e si può trascinare
let sbT = 0;
function sideMark() {
  const c = $('#sb .sb-sc'), b = $('#sb .sb-in'), th = $('#sb .sb-th');
  if (!c) return;
  const h = b.clientHeight, room = b.scrollHeight - h, y = Math.max(0, Math.min(room, b.scrollTop)), on = h > 0 && room > 1;
  c.classList.toggle('dn', on && y < room - 2);
  c.classList.toggle('up', on && y > 2);
  th.hidden = !on;
  if (!on) return;
  const tk = th.parentElement.clientHeight, len = Math.max(36, Math.min(120, Math.round(tk * h / b.scrollHeight)));   // mai una riga lunga quanto la barra
  th.style.height = len + 'px';
  th.style.transform = `translateY(${((tk - len) * y / room).toFixed(1)}px)`;
}
function sideFlash() {
  const c = $('#sb .sb-sc');
  c.classList.add('mv');
  clearTimeout(sbT);
  sbT = setTimeout(() => c.classList.remove('mv'), 900);
}
function sideBar() {
  const c = $('#sb .sb-sc'), b = $('#sb .sb-in'), th = $('#sb .sb-th');
  b.addEventListener('scroll', () => { sideMark(); sideFlash(); }, { passive: true });
  c.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') sideFlash(); });
  th.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    e.preventDefault();
    const y0 = e.clientY, s0 = b.scrollTop, k = (b.scrollHeight - b.clientHeight) / Math.max(1, th.parentElement.clientHeight - th.offsetHeight);
    const move = (x) => { b.scrollTop = s0 + (x.clientY - y0) * k; };
    const end = () => { th.classList.remove('on'); th.removeEventListener('pointermove', move); th.removeEventListener('pointerup', end); th.removeEventListener('pointercancel', end); };
    th.setPointerCapture(e.pointerId);
    th.classList.add('on');
    th.addEventListener('pointermove', move); th.addEventListener('pointerup', end); th.addEventListener('pointercancel', end);
  });
  if (window.ResizeObserver) new ResizeObserver(sideMark).observe(b);
}
// Voci, ordine e spazi della barra a sinistra (26 dic): un passo solo di 34 px per tutto, titoletti compresi; la Libreria dopo la lineetta; in
// fondo l'app per il telefono, il programma Creator e le icone di Instagram e Discord. Numero e targhetta «Presto» stanno sulla stessa colonna a
// destra
export function paintSide() {
  sbSkel();
  const r = S.r, box = $('#sb .sb-in'), keep = box.scrollTop, n = okCount();
  const cur = (key) => (r === key ? 'aria-current="page"' : '');
  const row = (icon, label, extra = '') => `${ic(icon, 18, 1.6)}<span class="t">${esc(label)}</span>${extra}`;
  const nv = (key, icon, label, extra) => `<a class="nv ${r === key ? 'on' : ''}" href="#${key}" title="${esc(label)}" ${cur(key)}>${row(icon, label, extra)}</a>`;
  const tl = (m) => nv(m, SI[m], sbLabel(m));
  const grp = (name, html) => `<nav aria-label="${esc(name)}"><div class="sb-t" aria-hidden="true">${esc(name)}</div>${html}</nav>`;
  const agent = `<button type="button" class="nv soon" data-act="soon" title="${esc(t('nav.agent') + ' · ' + t('nav.soon'))}">${row('s-agent', t('nav.agent'), `<span class="sb-tag">${esc(t('nav.soon'))}</span>`)}</button>`;
  const app = asApp() ? '' : `<button type="button" class="nv" data-act="app" aria-haspopup="dialog" title="${esc(t('app.t'))}">${row('s-app', t('nav.app'))}</button>`;
  const crt = ROUTES.includes('creator') ? CR.sideCard(r) : '';
  rewrite(box, `<nav aria-label="Studio">${nv('home', 's-home', t('nav.home'))}${P.hasTrends() ? nv('trend', 's-trend', t('tr.trend.t')) : ''}</nav>
      ${grp(t('sb.g.new'), MAKE.map(tl).join('') + agent + nv('mcp', 's-mcp', 'MCP'))}
      ${grp(t('sb.g.video'), tl('clip') + TRANS.map(tl).join(''))}
      <nav aria-label="${esc(t('nav.library'))}" class="sb-lib">${nv('libreria', 's-lib', t('nav.library'), n ? `<span class="n num">${nfmt(n)}${W.V.more ? '+' : ''}</span>` : '')}</nav>
      <nav aria-label="${esc(t('s.g.more'))}" class="sb-end">${app}${crt}${social(18)}</nav>`)();
  sideKey = sideSig();
  box.scrollTop = keep;
  sideMark();
}
function setSbc(on) {
  document.body.classList.toggle('sbc', on);
  try { if (on) localStorage.setItem(SBC, '1'); else localStorage.removeItem(SBC); } catch (e) { /* niente spazio */ }
  const b = $('#sb .sb-x');
  if (b) { const l = t(on ? 'nav.sb.expand' : 'nav.sb.collapse'); b.setAttribute('aria-label', l); b.title = l; b.setAttribute('aria-pressed', String(on)); }
  closeAcc(false); closeNtf(false);
  sideMark();
  glideAll();
}
// anche la targhetta Creator; chi usa un lettore di schermo sente su quale pagina si trova
function navOn() {
  $$('#sb .nv, #sb .sb-cr').forEach((a) => {
    const on = a.getAttribute('href') === '#' + S.r;
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  glideAll();
}

// ------------------------------------------------------------ menu dell'account (si apre passandoci sopra col mouse, un clic lo tiene aperto)
const LONG = { day: 'numeric', month: 'long', year: 'numeric' };
function accHtml(sheet) {   // sheet: il foglio del telefono, dove Discord sta già fra le icone in fondo
  const u = D.user || {}, a = D.acct, per = planPer(), pl = planLeft(), bad = late(), up = bad ? null : upPlan();
  const pct = per ? Math.max(0, Math.min(100, Math.round(100 * pl / per))) : 0;
  const sub = per ? (a && a.nextGrant ? t('tab.renew', { d: dfmt(a.nextGrant, LONG) }) : '') : t('acc.free_s');
  const langs = Object.keys(CFG.langs || {}).map((l) => `<button type="button" data-act="setlang" data-l="${esc(l)}" aria-checked="${l === CFG.lang}">${esc((CFG.langNames || {})[l] || l)}${l === CFG.lang ? ic('check', 14, 2) : ''}</button>`).join('');
  const ext = ic('ext', 13, 1.9).replace('class="i"', 'class="i x"');
  return `<a class="acw-h" href="#account">${avHtml(u)}<span class="acw-who"><b>${esc(u.name || u.email || '')}</b>${u.name && u.email ? `<small>${esc(u.email)}</small>` : ''}</span></a>
    <div class="acw-c">
      <div class="acw-ct"><span>${esc(isPaid() ? t('pop.plan', { p: planLabel() }) : t('pop.free'))}</span><a class="acw-n num" href="#piani">${a ? `<b>${nfmt(credLeft())}</b>${esc(t('s.cr'))}` : '<b>…</b>'}</a></div>
      ${per ? `<div class="acw-bar" role="img" aria-label="${esc(t('pop.tip_bar', { n: nfmt(pl), m: nfmt(per) }))}"><i style="width:${pct}%"></i></div>` : ''}
      ${bad ? `<p class="acw-s bad">${esc(t('pl.fail'))}</p>` : sub ? `<p class="acw-s">${esc(sub)}</p>` : ''}
      <div class="acw-bt">${bad ? `<button type="button" class="acw-b pri" data-act="card">${esc(t('pl.card'))}</button>` : `<a class="acw-b" href="#piani" data-act="topup">${esc(t('s.go.more'))}</a>`}${up ? `<a class="acw-b pri num" href="#piani" data-act="up">${esc(upLabel(up, true))}</a>` : ''}</div>
    </div>
    <div class="acw-l"><a href="#account">${ic('user', 16)}${esc(t('s.account'))}</a>${isPaid() ? `<button type="button" data-act="portal">${ic('card', 16)}${esc(t('acc.manage'))}</button>` : ''}<a href="#mcp">${ic('s-mcp', 16)}MCP</a>${asApp() ? '' : `<button type="button" data-act="app">${ic('s-app', 16)}${esc(t('app.menu'))}</button>`}</div>
    <div class="acw-l"><a href="${esc(CFG.links.help)}">${ic('help', 16)}${esc(t('pop.help'))}</a>${sheet ? '' : `<a href="${esc(DISCORD())}" target="_blank" rel="noopener">${DSC(16)}${esc(t('news.discord.chip'))}${ext}</a>`}
      <button type="button" data-act="lang" aria-expanded="false">${ic('globe', 16)}${esc(t('s.lang'))}<em>${esc((CFG.langNames || {})[CFG.lang] || '')}${ic('chev', 13, 2)}</em></button>
      <div class="acw-lang"><div>${langs}</div></div></div>
    <div class="acw-l"><button type="button" data-act="logout">${ic('logout', 16)}${esc(t('acc.logout'))}</button></div>${legalHtml()}`;
}
let accT = 0, accHover = false;
function openAcc(btn, focus = true) {
  const w = $('#acw');
  if (w.classList.contains('open')) return;
  closeDD(false); closeNtf(false); closeSearch(false);
  w.innerHTML = accHtml();
  paintAvatars(D.user, w);
  besideSide(w, btn, 8);
  w.classList.add('open'); btn.setAttribute('aria-expanded', 'true');
  if (focus) setTimeout(() => { const f = $('a, button', w); f && f.focus({ preventScroll: true }); }, 30);
}
function closeAcc(refocus) {
  clearTimeout(accT); accHover = false;
  const w = $('#acw');
  if (!w.classList.contains('open')) return;
  w.classList.remove('open');
  const b = $('#meb');
  if (b) { b.setAttribute('aria-expanded', 'false'); if (refocus) b.focus(); }
}
// finestrella aperta da un pulsante: a destra della barra a sinistra (in basso, allineata al pulsante) oppure sotto il pulsante
function besideSide(w, btn, gap) {
  const r = btn.getBoundingClientRect(), sb = btn.closest('#sb');
  w.classList.toggle('side', !!sb);
  if (sb) {
    w.style.top = 'auto'; w.style.right = 'auto';
    w.style.left = (sb.getBoundingClientRect().right + 10) + 'px';
    w.style.bottom = Math.max(10, innerHeight - r.bottom) + 'px';
  } else {
    w.style.bottom = 'auto'; w.style.left = 'auto';
    w.style.top = (r.bottom + gap) + 'px';
    w.style.right = Math.max(10, document.documentElement.clientWidth - r.right) + 'px';
  }
}
function hoverOpen() {
  clearTimeout(accT);
  if ($('#acw').classList.contains('open')) return;
  accT = setTimeout(() => { const b = $('#meb'); if (b && b.offsetParent && !$('#acw').classList.contains('open')) { openAcc(b, false); accHover = true; } }, 45);
}
function hoverClose() { clearTimeout(accT); if (accHover) accT = setTimeout(() => closeAcc(false), 220); }

// ------------------------------------------------------------ barra in alto
// Solo a destra della barra a sinistra, senza sfondo, senza ricerca e senza logo (il logo sta nella barra a sinistra). Campanella e foto con
// l'anello dei crediti; chi non è entrato vede Accedi e Inizia gratis.
export function paintTop() {
  sbSkel();
  const me = signedIn()
    ? `<button type="button" class="hb-b ntb" id="ntb" data-act="ntf" aria-label="${esc(t('nav.notifications'))}" aria-haspopup="dialog" aria-expanded="false" aria-controls="ntf">${ic('bell', 20, 1.6)}<i class="hb-dot" aria-hidden="true"></i></button>
      <button type="button" class="hb-me" id="meb" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(accLabel())}">${ringSvg()}${avHtml(D.user)}</button>`
    : `<button type="button" class="hb-lg" data-act="login">${esc(t('nav.login'))}</button><button type="button" class="hb-go" data-act="signup">${esc(t('nav.signup'))}</button>`;
  $('#hb').innerHTML = `<div class="hb-r">${me}</div>`;
  paintAvatars(D.user, $('#hb'));
  paintBell();
}
// crediti cambiati: anello e numeri senza ridisegnare la barra
export function paintRing() {
  const p = ringPct();
  $$('.cr-a').forEach((c) => { c.style.strokeDashoffset = (100 - p).toFixed(2); c.classList.toggle('z', p <= 0); });
  $$('#meb, .mt-a').forEach((b) => b.setAttribute('aria-label', accLabel()));
}

// ------------------------------------------------------------ quello che scorre si scioglie prima della testata (.hf, studio.css)
// Due strisce. La seconda serve sul telefono sotto quello che resta fermo più in basso (filtri, elenco dell'assistenza, piani a confronto): la prima si
// ritira mentre lui arriva, e torna a sciogliere anche lui quando la sua parte di pagina finisce ed esce in alto
let hfs = [], hfk = '';
function melt() {
  const ph = phone(), k = (v, n = 24) => Math.max(0, Math.min(1, v / n));
  let a = Math.max(k(ph ? scrollY : $('#bd').scrollTop), ph ? .41 : .13), b = 0, y = 0, on = false;   // il minimo sono i 14 e 8 px vuoti in cima alla pagina
  const e = ph ? $('.lbar .tabs, .hc-nav, .py-cmp thead', $('#cv')) : null;
  if (e && !e.closest('details:not([open])')) {   // dentro una riga chiusa ha ancora le sue misure, ma non si vede
    const r = e.getBoundingClientRect(), top = parseFloat(getComputedStyle(e).top) || 0, out = k(top - r.top);
    y = Math.round(r.bottom);   // non un pixel prima: coprirebbe metà della riga blu sotto la voce scelta
    b = k(top - e.closest('table, .hc-w, .cv').getBoundingClientRect().top) * (1 - out);
    a = out || Math.min(a, k(r.top - top, hfs[0].offsetHeight));
    on = r.top - top < 24;
  }
  const s = [a, b, b && y, on].join();
  if (s === hfk) return;
  hfk = s;
  hfs[0].style.transform = `scaleY(${a})`;
  hfs[1].style.transform = `translateY(${y}px) scaleY(${b})`;
  document.documentElement.classList.toggle('nf-stk', on);
}
function initMelt() {
  hfs = ['hf', 'hf hf2'].map((c) => { const i = document.createElement('i'); i.className = c; i.setAttribute('aria-hidden', 'true'); return i; });
  $('#bd').after(...hfs);
  $('#bd').addEventListener('scroll', melt, { passive: true });
  addEventListener('scroll', melt, { passive: true });
  addEventListener('resize', melt);
  addEventListener('toggle', melt, true);
}

// ------------------------------------------------------------ notifiche: i tuoi lavori finiti, dalla campanella (restano 7 giorni su questo dispositivo)
let NTF = [], ntfFor = '', ntfFrom = null;
const NK = () => 'nf.ntf.' + (D.user ? D.user.id : '');
function ntfLoad() {
  const who = D.user ? D.user.id : '';
  if (ntfFor === who) return;
  ntfFor = who;
  NTF = [];
  if (!who) return;
  try { const x = JSON.parse(localStorage.getItem(NK()) || '[]'); if (Array.isArray(x)) NTF = x.filter((n) => n && typeof n.t === 'string' && Date.now() - (Date.parse(n.w) || 0) < 7 * 864e5).slice(0, 30); } catch (e) { NTF = []; }
}
function ntfSave() { try { localStorage.setItem(NK(), JSON.stringify(NTF.slice(0, 30))); } catch (e) { /* pazienza */ } }
const unread = () => NTF.filter((x) => x.u).length;
export function notify(n) {
  ntfLoad();
  if (n.key && NTF.some((x) => x.key === n.key)) return;
  NTF.unshift({ u: 1, w: new Date().toISOString(), ...n });
  ntfSave();
  paintBell();
  const p = $('#ntf');
  if (p.classList.contains('open')) p.innerHTML = ntfHtml();
}
function paintBell() {
  ntfLoad();
  const n = unread();
  $$('.ntb').forEach((b) => { b.classList.toggle('has', n > 0); b.setAttribute('aria-label', n ? t('s.ntf.n', { n }) : t('nav.notifications')); });
}
function ntfHtml() {
  const n = unread();
  const row = (x, i) => `<button type="button" class="ntf-i ${x.u ? 'u' : ''}" data-ntf="${i}"><span class="ntf-m ${x.bad ? 'bad' : ''}">${ic(x.i || 'crea', 18)}</span><span class="ntf-t"><b>${x.u ? `<span class="sr">${esc(t('s.ntf.unread'))} </span>` : ''}${esc(x.t)}</b><small>${x.s ? `<span>${esc(x.s)}</span>` : ''}<span class="ntf-w">${esc(when(x.w))}</span></small></span><i class="ntf-u" aria-hidden="true"></i></button>`;
  return `<div class="ntf-h"><b>${esc(t('nav.notifications'))}${n ? `<span>${esc(n === 1 ? t('s.ntf.new1') : t('s.ntf.newN', { n }))}</span>` : ''}</b>${n ? `<button type="button" class="ntf-all" data-act="ntf-read">${esc(t('s.ntf.read'))}</button>` : ''}</div>
    <div class="ntf-l">${NTF.length ? NTF.map(row).join('') : `<p class="ntf-0">${esc(t('s.ntf.none'))}</p>`}</div>`;
}
function openNtf(btn, focus) {
  const p = $('#ntf');
  if (p.classList.contains('open')) { closeNtf(false); return; }
  closeAcc(false); closeDD(false); closeSearch(false);
  ntfFrom = btn;
  p.innerHTML = ntfHtml();
  if (phone()) { p.style.top = ''; p.style.right = ''; p.style.bottom = ''; p.style.left = ''; }
  else besideSide(p, btn, 9);
  p.classList.add('open'); btn.setAttribute('aria-expanded', 'true');
  stepIn();
  if (focus) setTimeout(() => { const f = $('.ntf-i, .ntf-all', p); if (f) f.focus({ preventScroll: true }); }, 30);
}
function closeNtf(refocus) {
  const p = $('#ntf');
  if (!p.classList.contains('open')) return;
  p.classList.remove('open');
  $$('.ntb').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  if (refocus && ntfFrom && ntfFrom.offsetParent) ntfFrom.focus({ preventScroll: true });
  stepOut();
}
// un lavoro scelto da una notifica, dalla ricerca o dai Recenti: un risultato pronto si apre a schermo intero dove sei, un video del Clipping
// nella sua pagina, il resto (in corso, non riuscito) nella Libreria
export function openWork(id, from) {
  if (canView(id)) { openView(id, viewIds(), from); return; }
  if (id.startsWith('c:')) { go('clip/' + id.slice(2)); return; }   // un video del Clipping ha la sua pagina
  S.lib.sel = id;
  if (location.hash === '#libreria') render(false); else go('libreria');
}
// i risultati da scorrere nel visualizzatore: quelli della Libreria (filtro scelto), dello strumento aperto, o tutti
const okAsset = (w) => w.src === 'asset' && w.state === 'ok' && w.url;
function viewIds(x) {
  if (S.r === 'libreria' && !(x && x.closest && x.closest('#sb'))) return P.libIds();
  if ((WK.includes(S.r) || TRANS.includes(S.r)) && x && x.closest && x.closest('#tpw')) return items().filter((w) => w.tool === S.r && okAsset(w)).map((w) => w.id);
  return items().filter(okAsset).map((w) => w.id);
}
function ntfGo(i) {
  const x = NTF[i];
  if (!x) return;
  x.u = 0; ntfSave(); paintBell(); closeNtf(true);
  if (x.sel) openWork(x.sel);
  else if (x.go) go(x.go);
}

// ------------------------------------------------------------ ricerca: strumenti, pagine e i tuoi lavori
const SRK = { crea: 'video prompt happywan kling veo seedance', foto: 'foto immagine image photo nano banana seedream flux', voce: 'voce voice tts elevenlabs minimax', musica: 'musica music elevenlabs', sfx: 'sfx suoni sound effetti elevenlabs', muovi: 'kling motion control', sostituisci: 'volto face recast persone', modifica: 'kling o1 grok edit', clip: 'clip link twitch youtube kick drive podcast' };
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
let srI = 0, srL = [];
function srItems(q) {
  const tools = [...WK, 'clip', ...TRANS].map((m) => ({ g: t('s.g.tools'), t: title(m), i: TOOL_IC[m], k: SRK[m], go: m }));
  const pages = [
    { g: t('s.sr.pages'), t: t('nav.home'), i: 'home', go: 'home' },
    { g: t('s.sr.pages'), t: t('nav.library'), i: 'lib', go: 'libreria' },
    ...(P.hasTrends() ? [{ g: t('s.sr.pages'), t: t('tr.trend.t'), i: 'trend', go: 'trend' }] : []),
    { g: t('s.sr.pages'), t: 'MCP', i: 'mcp', k: 'claude chatgpt cursor codex', go: 'mcp' },
    { g: t('s.sr.pages'), t: t('foot.plans'), i: 'card', k: 'pro starter ultimate', go: 'piani' },
    { g: t('s.sr.pages'), t: t('s.account'), i: 'user', go: 'account' },
    { g: t('s.sr.pages'), t: t('pop.help'), i: 'help', k: 'faq aiuto help hilfe aide ayuda ajuda supporto support', go: 'assistenza' },
  ];
  // le domande del Centro assistenza: si cercano nella domanda e nella risposta
  const faqs = P.hcFaq().map((x) => ({ g: t('pop.help'), t: x.q, i: 'help', k: x.a, go: 'assistenza/' + x.id }));
  const works = signedIn() ? items().slice(0, 40).map((w) => ({ g: t('prof.works'), t: w.title, i: TOOL_IC[w.tool] || 'crea', sub: w.state === 'run' ? t('cl.st.run') : title(w.tool), k: title(w.tool), sel: w.id })) : [];
  // le parole chiave della pagina (nf-search) restano: nomi degli strumenti in ogni lingua
  const extra = (SEARCH || []).map((x) => ({ k: norm(x.l || '') }));
  void extra;
  const n = norm(q.trim());
  if (!n) return [...tools, ...works.slice(0, 3)];
  return [...tools, ...pages, ...works, ...faqs].filter((x) => norm(x.t + ' ' + (x.k || '')).includes(n)).slice(0, 8);
}
function paintSearch() {
  const q = $('#q'), box = $('#sres');
  srL = srItems(q.value);
  if (srI >= srL.length) srI = 0;
  let g = '', html = '';
  srL.forEach((x, i) => {
    if (x.g !== g) { g = x.g; html += `<div class="srs-g" role="presentation">${esc(g)}</div>`; }
    html += `<button type="button" class="srs-i" role="option" id="sro-${i}" data-sri="${i}" aria-selected="${i === srI}" tabindex="-1"><span class="srs-k">${ic(x.i, 16)}</span><span class="t">${esc(x.t)}</span>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</button>`;
  });
  box.innerHTML = html || `<p class="srs-none">${esc(t('s.sr.none', { q: q.value.trim() }))}</p>`;
  if (srL.length) q.setAttribute('aria-activedescendant', 'sro-' + srI); else q.removeAttribute('aria-activedescendant');
}
function openSearch() {
  const box = $('#sres'), s = $('#hbs');
  if (!s || !s.offsetParent) return;
  closeAcc(false); closeNtf(false); closeDD(false);
  const r = s.getBoundingClientRect();
  box.style.left = r.left + 'px'; box.style.top = (r.bottom + 8) + 'px'; box.style.width = r.width + 'px';
  srI = 0; paintSearch();
  box.classList.add('open'); $('#q').setAttribute('aria-expanded', 'true');
}
function closeSearch(blur) {
  const box = $('#sres');
  if (!box.classList.contains('open')) return;
  box.classList.remove('open');
  const q = $('#q');
  if (q) { q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); if (blur) q.blur(); }
}
function srGo(i) {
  const x = srL[i];
  if (!x) return;
  const q = $('#q'); q.value = ''; closeSearch(true);
  if (x.sel) openWork(x.sel); else go(x.go);
}

// ------------------------------------------------------------ intestazioni (computer, telefono, barra in basso)
const SUB_K = { trend: 's.trend.sub', mcp: 's.mcp.sub', assistenza: 'hc.sub' };
function paintHead() {
  const r = S.r, tool = MODES.includes(r);
  $('#ph').innerHTML = `<h1>${esc(r === 'home' ? t('home.hello') : title(r))}</h1>${SUB_K[r] ? `<span class="phs">${esc(t(SUB_K[r]))}</span>` : ''}`;
  const me = signedIn()
    ? `<button type="button" class="mt-b ntb" data-act="ntf" aria-label="${esc(t('nav.notifications'))}" aria-haspopup="dialog" aria-expanded="false" aria-controls="ntf">${ic('bell', 21)}<i class="hb-dot" aria-hidden="true"></i></button><button type="button" class="mt-a" data-act="accsheet" aria-haspopup="dialog" aria-label="${esc(accLabel())}">${ringSvg()}${avHtml(D.user)}</button>`
    : `<button type="button" class="hb-go" data-act="login">${esc(t('nav.login'))}</button>`;
  $('#mt').innerHTML = `<a class="mk" href="#home" aria-label="${esc(t('nav.home'))}"><nf-logo class="nf-logo" size="28" effect="clip"></nf-logo></a>
    ${tool ? `<button type="button" class="mt-t" data-act="tools" aria-haspopup="dialog"><span>${esc(navTitle(r))}</span>${ic('chev', 16, 2)}</button>` : r === 'home' ? `<h1 class="sr">${esc(t('home.hello'))}</h1>` : `<span class="sr">${esc(title(r))}</span>`}
    ${CR.navLink(r)}${me}`;
  paintAvatars(D.user, $('#mt'));
  paintBar(P.trendsHint());
}

// ------------------------------------------------------------ centro e pannello a destra
function paintCenter(enter) {
  const r = S.r, cv = $('#cv');
  const wide = r === 'home' || r === 'libreria' || r === 'piani' || r === 'trend' || r === 'mcp' || r === 'creator', tp = MODES.includes(r);
  cv.className = 'cv' + (tp ? ' tp' : wide ? ' wide' : '') + (enter && !RM() ? ' enter' : '');
  $('#ph').classList.toggle('wide', wide);
  // prima di disegnare: chi misura lo spazio (le griglie del Clipping) trova già i margini e le colonne di questa pagina
  document.body.classList.toggle('tool', tp);
  if (r !== 'libreria') document.body.classList.add('np');
  if (r === 'clip') { cv.innerHTML = CL.clipC(); mountFoot(); CL.showClip(); }
  else {
    CL.hideClip();
    cv.innerHTML = r === 'home' ? P.homeC() : r === 'trend' ? P.trendC() : r === 'mcp' ? P.mcpC() : r === 'creator' ? CR.creatorC() : tp ? TL.toolC(r) : r === 'libreria' ? P.libC() : r === 'account' ? P.accountC() : r === 'assistenza' ? P.helpC() : P.plansC();
    mountFoot();   // il piede torna subito al suo posto, prima che qualcuno misuri: con la pagina più corta lo scorrimento salterebbe in su
  }
  paintAvatars(D.user, cv);
  P.afterPaint(r);
  TL.afterPaint(r);
  CR.afterPaint(r);
}
let propsOf = '';   // il lavoro che si vede nel riquadro: se è lo stesso si aggiorna solo quello che è cambiato (l'ascolto di una voce va avanti)
export function paintProps(enter) {
  const spec = S.r === 'libreria' ? P.libProps() : null, b = $('#pnlb'), keep = b.scrollTop;
  document.body.classList.toggle('np', !spec);
  document.body.classList.toggle('tool', MODES.includes(S.r));
  $('#pnlh').textContent = spec ? spec.t : '';
  b.className = 'pnl-b' + (enter && !RM() ? ' enter' : '');
  if (!spec || phone()) { b.innerHTML = ''; propsOf = ''; $('#pnlf').innerHTML = ''; glideAll(); return; }
  if (!enter && spec.id && spec.id === propsOf) morphIn(b, frag(spec.b));
  else { b.innerHTML = spec.b; b.scrollTop = spec.id === propsOf ? keep : 0; }
  propsOf = spec.id || '';
  $('#pnlf').innerHTML = '';
  glideAll();
}
// solo il pezzo che serve: chi chiama sa cosa è cambiato
export function repaint(part) {
  if (part === 'side') { paintSide(); paintBar(P.trendsHint()); glideAll(); return; }
  if (part === 'center') { paintCenter(false); paintProps(false); glideAll(); return; }
  // Libreria: cambiano solo le schede cambiate. Se cambia il tipo di pagina si ridisegna, ma senza spostare quello che si sta guardando
  if (part === 'lib') { paintProps(false); if (!P.paintLib()) keepY(() => { paintCenter(false); settle($('#cv')); }); glideAll(); return; }
  if (part === 'all') { render(false); }
}

// ------------------------------------------------------------ tendine su misura
let ddOpen = null, ddY = 0;
function openDD(btn) {
  const key = btn.dataset.dd, sp = ddSpec(key);
  if (!sp) return;
  if (ddOpen && ddOpen.btn === btn) { closeDD(true); return; }
  closeDD(false); closeAcc(false);
  const pop = $('#pop'), cur = String(sp.cur()), list = sp.list();
  let g0 = null;
  const rows = list.map((o) => {
    let pre = '';
    if (o.g && o.g !== g0) { g0 = o.g; pre = `<div class="pop-g" data-g="${esc(o.g)}" role="presentation">${esc(o.g)}</div>`; }
    if (o.cls === 'own') pre += '<div class="pop-sep" role="presentation"></div>';
    return pre + `<button type="button" class="opt ${o.cls || ''}" role="option" data-ov="${esc(o.v)}" data-og="${esc(o.g || '')}" data-q="${esc(norm(`${o.l} ${o.g || ''}`))}" aria-selected="${String(o.v) === cur}" ${o.off ? 'aria-disabled="true"' : ''}>${o.lg || ''}${o.ico ? `<span class="oi">${ic(o.ico, 15)}</span>` : ''}<span class="ol"><b title="${esc(o.l)}">${esc(o.l)}</b>${o.s ? `<small>${esc(o.s)}</small>` : ''}</span>${o.r ? `<em class="num">${esc(o.r)}</em>` : ''}<span class="oc">${ic('check', 15, 2.2)}</span></button>`;
  }).join('');
  const srch = sp.search && list.length > 8 ? `<div class="pop-s">${ic('search', 15)}<input id="pops" type="search" placeholder="${esc(t('s.pop.search', { n: list.length }))}" aria-label="${esc(t('s.pop.search.a'))}" autocomplete="off" spellcheck="false"></div>` : '';
  const cols = sp.unit || sp.head ? `<div class="pop-cols" aria-hidden="true"><span>${esc(sp.t)}</span>${sp.unit ? `<span>${esc(sp.unit)}</span>` : ''}</div>` : '';
  pop.innerHTML = `${sp.end ? '' : `<div class="pop-t">${esc(sp.t)}</div>`}${srch}${cols}<div role="listbox" aria-label="${esc(sp.unit ? `${sp.t}, ${sp.unit}` : sp.t)}">${rows}</div>${srch ? `<p class="pop-0" hidden>${esc(t('s.pop.none'))}</p>` : ''}`;
  pop.style.height = '';
  pop.classList.toggle('wide', !!sp.wide);
  pop.classList.toggle('end', !!sp.end);      // il menu di un pulsante «⋯»: allineato al suo bordo destro
  pop.classList.toggle('tall', !!sp.tall);    // righe alte, col numero a destra in vista
  const r = btn.getBoundingClientRect();
  pop.classList.remove('open', 'up');
  // larga quanto il campo che l'ha aperta e allineata ai suoi bordi; i campi piccoli (le pillole della Home) la aprono un po' più larga
  const vw = innerWidth - 16, fit = !!sp.wide || r.width >= 240;
  pop.classList.toggle('fit', fit);
  pop.style.width = fit ? Math.min(vw, Math.max(r.width, sp.wide ? 320 : 210)) + 'px' : '';
  pop.style.minWidth = fit ? '' : Math.min(vw, Math.max(r.width, 210)) + 'px';
  putDD(btn);
  void pop.offsetWidth;
  pop.classList.add('open');
  btn.setAttribute('aria-expanded', 'true');
  const ctx = btn.closest('[data-ctx]');
  ddOpen = { btn, key, ctx: ctx ? ctx.dataset.ctx : '' };
  // telefono: un velo (#ddv) sotto la tendina. Toccando fuori si chiude e basta, senza premere anche quello che c'è lì sotto
  if (phone()) {
    const v = document.createElement('button');
    v.type = 'button'; v.id = 'ddv'; v.tabIndex = -1; v.setAttribute('aria-hidden', 'true');
    document.body.append(v);
    stepIn();
  }
  const lb = $('[role="listbox"]', pop), sel = $('.opt[aria-selected="true"]', pop) || $('.opt', pop);
  if (sel) { lb.scrollTop = Math.max(0, sel.offsetTop - lb.offsetTop - (lb.clientHeight - sel.offsetHeight) / 2); sel.focus({ preventScroll: true }); }
}
// sotto il pulsante se ci sta, altrimenti dalla parte dove c'è più posto; se è poco la lista si accorcia e scorre
function putDD(btn) {
  const pop = $('#pop'), lb = $('[role="listbox"]', pop), r = btn.getBoundingClientRect(), v = btn.closest('.home-q') ? viewY() : { top: 0, bottom: innerHeight };
  const kept = parseFloat(pop.style.height) || 0;   // si sta cercando (filterPop)
  pop.style.height = lb.style.maxHeight = '';
  const own = pop.offsetHeight, h = Math.max(own, kept), end = roof(btn, h, 6), dn = v.bottom - r.bottom - 14, over = end - v.top - 8, up = h > dn && over > dn, room = up ? over : dn;
  if (own > room) lb.style.maxHeight = Math.max(96, lb.offsetHeight - (own - room)) + 'px';
  if (kept) pop.style.height = Math.min(kept, room) + 'px';
  const w = pop.offsetWidth, flush = pop.classList.contains('end') || r.left + w > innerWidth - 8;   // vicino al bordo dello schermo si allinea al lato destro del pulsante
  pop.style.left = Math.max(8, Math.min(flush ? r.right - w : r.left, innerWidth - w - 8)) + 'px';
  pop.style.top = Math.max(v.top + 8, Math.min(up ? end - pop.offsetHeight : r.bottom + 6, v.bottom - pop.offsetHeight - 8)) + 'px';
  ddY = r.top;
  pop.classList.toggle('up', up);
}
export const placeDD = () => { if (ddOpen && document.contains(ddOpen.btn)) putDD(ddOpen.btn); };   // la barra si è spostata (tastiera del telefono)
function filterPop(q) {
  const pop = $('#pop'), n = norm(q.trim()), opts = $$('.opt', pop);
  if (pop.classList.contains('up') && !pop.style.height) pop.style.height = pop.offsetHeight + 'px';   // aperto verso l'alto: cercando resta alto uguale, attaccato alla barra
  opts.forEach((o) => { o.hidden = !!n && !o.dataset.q.includes(n); });
  $$('.pop-g', pop).forEach((g) => { g.hidden = !opts.some((o) => !o.hidden && o.dataset.og === g.dataset.g); });
  const e = $('.pop-0', pop); if (e) e.hidden = opts.some((o) => !o.hidden);
}
export function closeDD(refocus) {
  if (!ddOpen) return;
  $('#pop').classList.remove('open');
  ddOpen.btn.setAttribute('aria-expanded', 'false');
  if (refocus && document.contains(ddOpen.btn)) ddOpen.btn.focus({ preventScroll: true });
  ddOpen = null;
  const v = $('#ddv'); if (v) v.remove();
  stepOut();
}
function pickDD(v) {
  const o = ddOpen;
  if (!o) return;
  const sp = ddSpec(o.key);
  closeDD(true);   // prima di scegliere: se la voce apre una finestra, chiudendola il fuoco torna a questo pulsante
  const focus = sp.set(v);
  glideAll();
  if (focus === false) return;
  refocus(typeof focus === 'string' ? focus : `${o.ctx ? `[data-ctx="${o.ctx}"] ` : ''}[data-dd="${o.key}"]`);
}
export function refocus(sel) { const x = $(sel); if (x) x.focus({ preventScroll: true }); }

// ------------------------------------------------------------ foglio del telefono
let sheetFrom = null, sheetGone = null;      // sheetGone: cosa fare quando il foglio si chiude, da qualunque parte
export function openSheet(head, html, from, gone) {
  const sh = $('#sheet'), was = sheetGone; sheetGone = gone || null;
  if (was) was();   // con la tastiera si può aprire un foglio da un altro: quello di prima mette via le sue cose
  sh.innerHTML = `<div class="sheet-h"><span id="shh">${esc(head)}</span><button type="button" class="sheet-x" data-act="sheet-x" aria-label="${esc(t('a11y.close'))}">${ic('x', 20, 1.8)}</button></div>${html}`;
  sh.setAttribute('aria-labelledby', 'shh');
  paintAvatars(D.user, sh);
  document.body.classList.add('sh-open'); sheetFrom = from || null;
  stepIn();
  barFull();
  // il fuoco va sulla prima voce solo se si arriva dalla tastiera; col dito o da un link va al foglio: niente cerchio intorno a una voce (Safari lo mostrerebbe)
  const keys = !!from && tabbed(from);
  setTimeout(() => { const f = (keys && ($('a, button:not(.sheet-x)', sh) || $('.sheet-x', sh))) || sh; f.focus({ preventScroll: true }); }, 40);
}
export function closeSheet(refocusIt) {
  if (!document.body.classList.contains('sh-open')) return;
  document.body.classList.remove('sh-open');
  $$('#sheet video').forEach((v) => v.pause());
  if (refocusIt && sheetFrom && document.contains(sheetFrom)) sheetFrom.focus({ preventScroll: true });
  const g = sheetGone; sheetGone = null; if (g) g();
  stepOut();
}
// il foglio segue il dito tirato giù dalla testa (maniglia e titolo); lasciato in basso, o con un colpo veloce, si chiude
function sheetPull(sh) {
  let id = null, y0 = 0, t = 0, dy = 0, v = 0;
  sh.addEventListener('pointerdown', (e) => {
    if (id != null || e.pointerType === 'mouse' || !e.target.closest('.sheet-h') || e.target.closest('button')) return;
    id = e.pointerId; y0 = e.clientY; t = e.timeStamp; dy = v = 0; sh.style.transition = 'none';
  });
  sh.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const y = Math.max(0, e.clientY - y0), ms = e.timeStamp - t;
    if (ms > 0) { v += ((y - dy) / ms - v) * .6; t = e.timeStamp; }
    dy = y; sh.style.transform = `translateY(${y}px)`;
  });
  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null; sh.style.transition = sh.style.transform = '';
    if (e.type === 'pointerup' && (dy > 110 || (dy > 24 && v > .35 && e.timeStamp - t < 80))) closeSheet(true);
  };
  sh.addEventListener('pointerup', end); sh.addEventListener('pointercancel', end);
}
// «Crea»: si sceglie guardando i risultati, senza icone. I filmati (media/cr-*) sono leggeri e fatti apposta: girano solo a foglio aperto, e intanto quelli
// della pagina stanno fermi; alla chiusura si lasciano andare. Con «meno movimento» o «risparmio dati» resta la copertina
const MK = [['clip', 'clip'], ['crea', 'video'], ['foto', 'foto'], ['muovi', 'muovi'], ['sostituisci', 'sost'], ['modifica', 'mod']];
function toolsSheet(from) {
  const here = (m) => (S.r === m ? ' aria-current="page"' : '');
  let vv = [], n = 0, go = 0;
  openSheet(t('tr.go.crea'), `<div class="mkg">${MK.map(([m, f]) => `<a class="cmk" href="#${m}"${here(m)}><img src="${M}cr-${f}.jpg" alt="" decoding="sync">${f === 'foto' ? '' : vid('cr-' + f)}<b>${esc(navTitle(m)).replace(' ', '<br>')}</b></a>`).join('')}</div>
    <div class="mkl"><a href="#mcp"${here('mcp')}>MCP</a><button type="button" data-act="soon">${esc(t('nav.agent'))}<span class="sb-tag">${esc(t('nav.soon'))}</span></button></div>`, from, () => {
    clearTimeout(go); apHold(false);
    setTimeout(() => vv.forEach((v) => { v.removeAttribute('src'); v.load(); }), 400);   // a foglio sceso, così la copertina non lampeggia
  });
  if (RM() || saveData()) return;
  apHold(true);
  vv = $$('#sheet .cmk video');
  // partono a foglio arrivato e uno dopo l'altro: accenderne cinque insieme mentre sale lo farebbe scattare. La copertina è il loro primo fotogramma
  // e sta anche sotto, come immagine: Safari per un attimo, e a volte più a lungo, toglie quella del filmato prima di averlo disegnato
  const next = () => { const v = vv[n++]; if (!v) return; v.muted = true; v.play().catch(() => {}); go = setTimeout(next, 90); };
  go = setTimeout(next, 400);
}
// le copertine si prendono a pagina ferma, con calma: alla prima apertura ci sono già
const warmSheet = () => { if (phone() && !saveData()) MK.forEach(([, f]) => { const i = new Image(); i.fetchPriority = 'low'; i.src = `${M}cr-${f}.jpg`; }); };

// ------------------------------------------------------------ finestra (anteprima di un trend)
let winFrom = null;
export function openWin(html, from, focusSel) {
  closeAcc(false); closeDD(false); closeSheet(false);
  const w = $('#win'), was = S.win;
  $('.win-p', w).innerHTML = html;
  S.win = true; if (!was) winFrom = from || document.activeElement;
  w.classList.add('open'); w.setAttribute('aria-hidden', 'false');
  document.body.classList.add('win-open');
  stepIn();
  setTimeout(() => { const b = focusSel && $(focusSel); if (b && !phone()) b.focus({ preventScroll: true }); else $('#win .win-p').focus({ preventScroll: true }); }, 40);
}
export function closeWin(refocusIt) {
  if (!S.win) return;
  S.win = false; S.pv = null; closeDD(false);
  const w = $('#win'); w.classList.remove('open'); w.setAttribute('aria-hidden', 'true');
  $$('#win video').forEach((v) => v.pause());
  document.body.classList.remove('win-open');
  if (refocusIt && winFrom && document.contains(winFrom) && winFrom.offsetParent) winFrom.focus({ preventScroll: true });
  stepOut();
}

// ------------------------------------------------------------ rotte
function parse() {
  let [r0, sub] = location.hash.replace(/^#/, '').split('/');
  r0 = OLD[r0] || r0;
  const r = ROUTES.includes(r0) ? r0 : 'home';
  if (r === 'libreria' && sub && FILTERS.includes(sub)) S.lib.filter = sub;
  // #assistenza/<domanda>: quella domanda aperta; entrando nella pagina (o con una domanda precisa) la ricerca riparte vuota
  if (r === 'assistenza') { S.hc = sub && /^[a-z]{2,20}$/.test(sub) ? sub : ''; if (S.hc || S.r !== 'assistenza') S.hcq = ''; }
  return r;
}
export function go(r, replace) {
  const h = '#' + r;
  if (replace && stepOff(() => go(r, true))) return;
  if (location.hash === h) render();
  else if (replace) { history.replaceState(null, '', location.pathname + location.search + h); if (!clipStep()) render(); }
  // da qualcosa di aperto sopra la pagina (il lettore, la barra della Home) la pagina nuova prende il posto del suo passo: «indietro» e «avanti» tornano giusti
  else stepFree(() => { if (!stepTo(h)) location.hash = h; });
}
// da una pagina all'altra del Clipping (#clip, #clip/<lavoro>, #clip/stili…) il guscio resta fermo: cambia solo quello che c'è dentro
function clipStep() {
  if (S.r !== 'clip' || parse() !== 'clip' || !CL.route()) return false;
  barFull();
  closeAcc(false); closeDD(false); closeSheet(false); closeNtf(false); closeSearch(false);
  return true;
}
export function render(scroll = true) {
  const door = arrive();   // un link con dentro qualcosa (arrivo.js): il modulo si riempie e l'indirizzo torna pulito
  const raw = location.hash.replace(/^#/, '').split('/')[0];
  S.r = parse();
  if (S.r === 'trend' && !P.hasTrends() && P.trendsKnown()) S.r = 'home';
  document.body.dataset.r = S.r;
  document.title = S.r === 'home' ? 'NoonFrame Studio' : `${navTitle(S.r)} · NoonFrame Studio`;
  closeAcc(false); closeDD(false); closeSheet(false); closeWin(false); closeNtf(false); closeSearch(false);
  barFull();
  syncSide(); paintHead(); paintBell(); paintCenter(true); paintProps(true);
  glideAll();
  if (scroll) { $('#bd').scrollTop = 0; if (phone()) window.scrollTo(0, 0); }
  melt();
  // il link della finestra dei piani (#plans, anche dopo l'accesso): la pagina dei piani con la finestra aperta
  if (PLAN_ROUTES[raw] && signedIn()) setTimeout(() => openPlans(), 60);
  if (raw === 'app') setTimeout(() => openApp(), 60);   // noonframe.com/app, inquadrato dal computer
  // chi arriva dalla pagina d'ingresso: da «Inizia gratis», «Accedi» o «Genera», oppure con un piano già scelto
  if (door) setTimeout(() => (door.pick ? planLink(door) : openAuth(door, '#' + S.r)), 60);
  if (S.focusTa) {
    S.focusTa = false;
    const ta = $('#wpr');
    if (ta && !phone()) { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); }
  }
  markSeen(items());
}

// ------------------------------------------------------------ dati cambiati: si ridisegna solo quello che li mostra
export function onData() {
  paintTop();
  paintHead();
  paintRing();
  syncSide();
  if ($('#acw').classList.contains('open')) { $('#acw').innerHTML = accHtml(); paintAvatars(D.user, $('#acw')); }
  if (!S.win && (S.r === 'account' || S.r === 'piani' || S.r === 'home' || S.r === 'mcp')) { P.refreshPage(S.r); }
  // l'account è arrivato dopo il disegno della pagina: Libreria e lavori si chiedono adesso, senza aspettare un altro clic
  if (D.user && (S.r === 'home' || S.r === 'libreria' || S.r === 'account') && W.V.libFor !== D.user.id && W.V.lib !== 'busy') W.load(null);
  TL.onData(S.r);
  glideAll();
}
export function onWorkList() {
  syncSide();
  viewerSync();
  if (S.r === 'libreria' && !S.win) repaint('lib');
  else if (S.r === 'home') P.paintRecent();
  else if (S.r === 'account') P.refreshPage('account');
  else if (MODES.includes(S.r) && S.r !== 'clip') TL.paintWorks(S.r);
  markSeen(items());
}

// ------------------------------------------------------------ azioni
function act(a, x, d, e) {
  switch (a) {
    case 'login': openAuth('login', location.hash || ''); return true;
    case 'signup': openAuth('sign', location.hash || ''); return true;
    case 'logout': closeAcc(false); closeSheet(false); logout(); go('home'); return true;
    case 'portal': closeAcc(false); openPortal(x); return true;
    case 'card': closeAcc(false); openPortal(x, 'sub_card'); return true;
    case 'pedit': openEdit(); return true;
    case 'erase': askErase(() => go('home')); return true;
    case 'topup': e.preventDefault(); closeAcc(true); closeSheet(false); openPlans({ tab: 'packs', pack: d.pick }); return true;
    case 'up': {
      e.preventDefault(); closeAcc(true); closeSheet(false);
      // chi preme un pulsante con un prezzo al mese lo ritrova uguale (data-per); con un abbonamento si parla nel suo periodo
      const up = upPlan();
      openPlans(up ? { tab: 'plans', pick: up.id, credits: up.monthly, per: d.per || myPeriod() } : isTopPlan() ? { tab: 'packs' } : null);
      return true;
    }
    case 'plans': e.preventDefault(); closeAcc(false); closeSheet(false); openPlans(d.pick ? { tab: d.tab || 'plans', pick: d.pick } : d.tab ? { tab: d.tab, pack: d.pack } : null); return true;
    case 'ntf': openNtf(x, e.detail === 0); return true;
    case 'sbc': setSbc(!sbcOn()); return true;
    case 'ntf-read': { const keys = tabbed(x); NTF.forEach((n) => { n.u = 0; }); ntfSave(); paintBell(); $('#ntf').innerHTML = ntfHtml(); if (keys) refocus('.ntf-i'); return true; }
    case 'win-x': closeWin(true); return true;
    case 'tools': toolsSheet(x); return true;
    case 'accsheet': openSheet(t('s.account'), `<div class="acw-in">${accHtml(true)}</div>${social(22)}`, x); return true;
    case 'lang': { const l = $('.acw-lang', x.closest('#acw, .acw-in')), o = !l.classList.contains('open'); l.classList.toggle('open', o); x.setAttribute('aria-expanded', String(o)); return true; }
    case 'setlang': {
      const to = (CFG.langs || {})[d.l];
      if (to && d.l !== CFG.lang) goTo(to + location.search + location.hash);
      return true;
    }
    case 'sheet-x': closeSheet(true); return true;
    case 'soon': toast(t('js.soon')); return true;
    case 'app': closeAcc(true); closeSheet(false); openApp(x); return true;
    case 'app-go': case 'app-copy': appClick(a); return true;
    default: return false;
  }
}
// toccato fuori da un pannello aperto: si chiude
function shutOut(x) {
  if (!x.closest('#acw, #meb')) closeAcc(false);
  if (!x.closest('#ntf, .ntb')) closeNtf(false);
  if (!x.closest('#hbs, #sres')) closeSearch(false);
  if (ddOpen && !x.closest('#pop') && x.closest('[data-dd]') !== ddOpen.btn) closeDD(false);
}
function onClick(e) {
  shutOut(e.target);
  if (e.target.closest('#hbs')) { const q = $('#q'); if (document.activeElement !== q) q.focus(); if (!$('#sres').classList.contains('open')) openSearch(); return; }
  if (e.target.closest('.modal')) { const b = e.target.closest('[data-dd]'); if (b) openDD(b); return; }   // nelle finestre qui passano solo le tendine
  const x = e.target.closest('button, a');
  if (!x || x.disabled) return;
  if (x.getAttribute('href') === '#main') { e.preventDefault(); $('#main').focus({ preventScroll: true }); return; }   // «Vai al contenuto»: non è una pagina
  if (x.id === 'meb') {
    if (!$('#acw').classList.contains('open')) { clearTimeout(accT); openAcc(x, e.detail === 0); }
    else if (accHover) { accHover = false; clearTimeout(accT); }
    else closeAcc(false);
    return;
  }
  if (x.closest('#acw') && x.tagName === 'A') closeAcc(!!x.dataset.act);   // apre una finestra: chiudendola il fuoco torna alla foto
  if (x.closest('#sheet') && x.tagName === 'A') closeSheet(false);
  // la voce della pagina in cui si è già (barra, marchio, piede, «Crea») riporta in cima
  if (x.matches('a[aria-current="page"], .mk, .sb-br') && x.getAttribute('href') === (location.hash || '#home') && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
    e.preventDefault();
    (phone() ? window : $('#bd')).scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' });
    return;
  }
  const d = x.dataset;
  if (d.ntf != null) { ntfGo(+d.ntf); return; }
  if (d.sri != null) { srGo(+d.sri); return; }
  if (d.dd) { openDD(x); return; }
  if (d.ov != null && x.closest('#pop')) { if (x.getAttribute('aria-disabled') !== 'true') pickDD(d.ov); return; }
  if (d.act && act(d.act, x, d, e)) return;
  if (TL.click(x, d, e) || P.click(x, d, e) || CL.click(x, d, e)) return;
  const g = x.closest('[data-seg]');
  if (g && d.v != null) {
    $$('button', g).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === d.v)));
    glideAll();
    if (TL.seg(g.dataset.seg, d.v) || P.seg(g.dataset.seg, d.v) || CL.seg(g.dataset.seg, d.v)) return;
    return;
  }
  if (d.sel != null) {
    // un risultato pronto si apre a schermo intero (nella Libreria resta anche scelto, coi dettagli a destra)
    if (canView(d.sel)) {
      if (S.r === 'libreria') { S.lib.sel = d.sel; $$('[data-sel]').forEach((b) => b.classList.toggle(b.classList.contains('rc') ? 'on' : 'cur', b.dataset.sel === S.lib.sel)); paintProps(); }
      openView(d.sel, viewIds(x), x);
      return;
    }
    if (d.sel.startsWith('c:')) { openWork(d.sel); return; }
    S.lib.sel = d.sel;
    if (S.r !== 'libreria') { location.hash = '#libreria'; return; }
    $$('[data-sel]').forEach((b) => b.classList.toggle(b.classList.contains('rc') ? 'on' : 'cur', b.dataset.sel === S.lib.sel));
    paintProps();
    if (phone()) { const p = P.libProps(); if (p) openSheet(p.t, `<div class="prm">${p.b}</div>`, x); }
    return;
  }
  if (x.matches('#sheet a[href^="#"]') && !e.defaultPrevented && !e.ctrlKey && !e.metaKey && !e.shiftKey && stepTo(x.getAttribute('href'))) e.preventDefault();
}
function onKey(e) {
  if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key || '').toLowerCase() === 'k' && !phone()) {
    const q = $('#q');
    if (!q || $('.modal:not([hidden])')) return;
    e.preventDefault(); if (S.win) closeWin(false);
    q.focus(); q.select(); openSearch(); return;
  }
  if (e.target.id === 'q') {
    const open = $('#sres').classList.contains('open');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) { openSearch(); return; }
      if (!srL.length) return;
      srI = (srI + (e.key === 'ArrowDown' ? 1 : -1) + srL.length) % srL.length; paintSearch();
      const el = $('#sro-' + srI); if (el) el.scrollIntoView({ block: 'nearest' });
      return;
    }
    if (e.key === 'Enter') { e.preventDefault(); if (open && srL.length) srGo(srI); return; }
    if (e.key === 'Escape') { e.preventDefault(); if (open) closeSearch(false); else { e.target.value = ''; e.target.blur(); } return; }
    if (e.key === 'Tab') closeSearch(false);
    return;
  }
  if (ddOpen) {
    const opts = $$('#pop .opt').filter((o) => !o.hidden), i = opts.indexOf(document.activeElement), inS = e.target.id === 'pops';
    if (inS && e.key === 'Enter') { e.preventDefault(); if (opts[0]) pickDD(opts[0].dataset.ov); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!opts.length) return; const dn = e.key === 'ArrowDown', n = i < 0 ? (dn ? 0 : opts.length - 1) : dn ? (i + 1) % opts.length : (i - 1 + opts.length) % opts.length; opts[n].focus(); return; }
    if (!inS && (e.key === 'Home' || e.key === 'End')) { e.preventDefault(); if (opts.length) opts[e.key === 'Home' ? 0 : opts.length - 1].focus(); return; }
    if (!inS && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== ' ') { const ps = $('#pops'); if (ps) ps.focus(); }
    if (e.key === 'Escape') { e.preventDefault(); closeDD(true); return; }
    if (e.key === 'Tab') { closeDD(true); e.preventDefault(); return; }
  }
  if ($('.modal:not([hidden])')) return;
  if (e.key === 'Escape') {
    if ($('#ntf').classList.contains('open')) { closeNtf(true); return; }
    if ($('#acw').classList.contains('open')) { closeAcc(true); return; }
    if (S.win) { e.preventDefault(); closeWin(true); return; }
    const o = document.body.classList.contains('sh-open'); closeSheet(o); return;
  }
  if (S.win && e.key === 'Tab') {
    const f = $$('button:not([disabled]), textarea, a[href]', $('#win .win-p')).filter((x) => x.offsetParent);
    const i = f.indexOf(document.activeElement);
    if (f.length && (i < 0 || (e.shiftKey && i === 0) || (!e.shiftKey && i === f.length - 1))) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
    return;
  }
  const tg = e.target;
  if (TL.key(e)) return;   // @ e Tab completa il nome di un personaggio
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && tg.closest('.cmp, .tp-l') && !S.win) {
    e.preventDefault();
    const b = $(phone() ? '#mact .go' : '#cf .go') || $('#cf .go');
    if (b && !b.disabled) b.click();
    return;
  }
  if (S.win || e.metaKey || e.ctrlKey || e.altKey || tg.closest('input, textarea, select, [contenteditable="true"]')) return;
  const n = '123456789'.indexOf(e.key);
  if (n >= 0) { e.preventDefault(); go(MODES[n]); }
}
function onInput(e) {
  const x = e.target;
  if (x.id === 'q') { if ($('#sres').classList.contains('open')) { srI = 0; paintSearch(); } else openSearch(); return; }
  if (x.id === 'pops') { filterPop(x.value); return; }
  if (TL.input(x) || CL.input(x) || P.input(x)) return;
}

// ------------------------------------------------------------ avvio
export function initStudio() {
  try { document.body.classList.toggle('sbc', localStorage.getItem(SBC) === '1'); } catch (e) { /* niente */ }
  document.addEventListener('click', onClick);
  onEmptyTap(shutOut);
  document.addEventListener('keydown', onKey);
  // uscendo col Tab da un pannello aperto il pannello si chiude: resterebbe sopra il comando a cui si è arrivati
  document.addEventListener('focusin', (e) => {
    const x = e.target; if (!tabbed(x)) return;
    if (!x.closest('#acw, #meb')) closeAcc(false);
    if (!x.closest('#ntf, .ntb')) closeNtf(false);
  });
  document.addEventListener('input', onInput);
  document.addEventListener('change', (e) => { TL.change(e.target) || CL.change(e.target); });
  $('#scrim').addEventListener('click', () => closeSheet(true));
  $('#sheet').addEventListener('touchstart', () => {}, { passive: true });   // come nella barra in basso: senza, Safari non accende :active
  sheetPull($('#sheet'));
  $('#win .win-bg').addEventListener('click', () => closeWin(true));
  document.addEventListener('scroll', (e) => {
    // la pagina scorre via da sotto la tendina: si chiude. Dalla barra della Home, che resta ferma, no: se la barra si sposta la segue
    if (ddOpen && !$('#pop').contains(e.target)) { if (!ddOpen.btn.closest('.home-q')) closeDD(false); else if (Math.abs(ddOpen.btn.getBoundingClientRect().top - ddY) > 2) putDD(ddOpen.btn); }
    if (e.target.classList && e.target.classList.contains('tnr')) P.syncArrows(e.target);
  }, true);
  // anteprime che partono passandoci sopra col mouse; quelle che girano sempre (data-ap, vedi kit.js) uscendo non si fermano
  document.addEventListener('mouseover', (e) => { const h = e.target.closest('.hv'); if (h && !RM()) { const v = $('video', h); if (v && v.paused) { v.preload = 'auto'; v.play().catch(() => {}); } } });
  document.addEventListener('mouseout', (e) => { const h = e.target.closest('.hv'); if (h && !h.contains(e.relatedTarget)) { const v = $('video', h); if (v && !('ap' in v.dataset)) v.pause(); } });
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType !== 'mouse') return;
    if (e.target.closest('#meb')) hoverOpen();
    else if (e.target.closest('#acw')) clearTimeout(accT);
  });
  document.addEventListener('pointerout', (e) => {
    if (e.pointerType !== 'mouse' || !e.target.closest('#meb, #acw')) return;
    const to = e.relatedTarget;
    if (to && to.closest && to.closest('#meb, #acw')) return;
    hoverClose();
  });
  addEventListener('hashchange', () => { closeModal(); if (!clipStep()) render(); });
  MQ.addEventListener('change', () => render(false));
  addEventListener('popstate', () => { if (!phone()) closeDD(false); });
  // cosa chiude «indietro» sul telefono, da quello che sta più in alto (ui.js)
  backShuts([() => !!ddOpen, () => closeDD(true)], ...['trm', 'auth', 'getapp', 'pedit', 'crv'].map((id) => [() => isUp(id), () => closeModal(id)]), [() => isUp('mv'), closeView],
    [() => S.win, () => closeWin(true)], [() => $('#ntf').classList.contains('open'), () => closeNtf(false)], [() => document.body.classList.contains('sh-open'), () => closeSheet(true)]);
  // nei browser dentro le app Android la tastiera accorcia la finestra: una tendina della barra della Home o dei piani si sposta con lei e resta aperta
  let winW = innerWidth;
  addEventListener('resize', () => {
    if (ddOpen && innerWidth === winW && ddOpen.btn.closest('.home-q, .py-cc')) placeDD(); else closeDD(false);
    winW = innerWidth;
    closeSearch(false); closeNtf(false); glideAll();
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(glideAll);
  P.init({ regDD, render, go, openWin, closeWin, openSheet, repaint, refocus, notify, openWork });
  TL.init({ regDD, render, go, repaint, refocus, notify, placeDD });
  CL.init({ regDD, go, refocus, notify, openWork, openSheet, closeSheet });
  regDD(plansDD);
  initApp(openSheet, closeSheet);
  initBar();
  initMelt();
  setTimeout(warmSheet, 3000);
  on('app', () => { sideKey = ''; syncSide(); });
  CR.init();
  initViewer({ again: P.again });
  on('work', (e) => { if (!e) return; if (e.part === 'list') onWorkList(); else if (e.part === 'models') { P.onModels(); syncSide(); } });
  on('done', ({ job, asset }) => {
    const tool = W.toolOfItem(asset || job || {}), kind = W.kindOf(asset || job || {});
    notify({ key: 'd:' + (job && job.id), t: t(kind === 'image' ? 'tr.done.image' : kind === 'audio' ? 'tr.done.audio' : 'tr.done'), s: navTitle(tool), i: NAV_IC[tool], sel: asset ? 'a:' + asset.id : '' });
  });
  on('failed', ({ job }) => {
    const tool = W.toolOfItem(job || {});
    notify({ key: 'f:' + (job && job.id), t: t(job && job.status === 'cancelled' ? 'tr.job.cancelled' : 'tr.job.failed'), s: job && job.status !== 'cancelled' ? failMsg(job) : navTitle(tool), i: NAV_IC[tool], bad: 1, sel: 'f:' + (job && job.id) });
  });
  render(false);
  if (erased) toast(t('acc.del.done'));
}
void emit; void thumb; void dfmt;
