// NoonFrame Studio · guscio della proposta 36: barra in alto (come il pannello admin), barra laterale, menu dell'account,
// notifiche dalla campanella, ricerca, tendine su misura, foglio del telefono, finestra dei trend e rotte (#home, #crea, #libreria…).
// Le pagine stanno in pages.js, gli strumenti in tools.js, il clipping in clip.js. Niente dati inventati: tutto viene dal server.
import { t, $, $$, nfmt, dfmt, CFG, SEARCH, on, emit, toast } from './core.js';
import { esc, ic, DSC, MAC, RM, MQ, phone, viewY, avHtml, paintAvatars, onEmptyTap } from './ui.js';
import { D, isPaid, upPlan, isTopPlan, planLabel } from './data.js';
import { signedIn, logout } from './session.js';
import { roof } from './dock.js';
import { openAuth, openPlans, closeModal } from './modals.js';
import { openPortal } from './account.js';
import { openEdit } from './profile.js';
import { S, WK, MODES, ROUTES, title, navTitle, TOOL_IC, glideAll, ringSvg, ringPct, accLabel, planLeft, planPer, credLeft, items, thumb, when, markSeen, FILTERS, stateTxt } from './kit.js';
import * as W from './work.js';
import { TRANS } from './work.js';
import { failMsg } from './gen.js';
import * as P from './pages.js';
import * as TL from './tools.js';
import * as CL from './clip.js';
import { canView, openView, initViewer, viewerSync } from './viewer.js';

const DISCORD = () => CFG.links.discord;
const PLAN_ROUTES = { plans: 'piani' };
// rotte di prima: i link vecchi (email, segnalibri) portano ancora nel posto giusto
const OLD = { video: 'crea', suoni: 'sfx', audio: 'voce', trasforma: 'muovi', agenti: 'mcp', plans: 'piani', profilo: 'account' };

// ------------------------------------------------------------ tendine: ogni modulo registra le sue
const DDS = [];
export const regDD = (fn) => DDS.push(fn);
const ddSpec = (key) => { for (const f of DDS) { const s = f(key); if (s) return s; } return null; };

// ------------------------------------------------------------ barra laterale
let sideKey = '';
// niente «Recenti» in fondo alla barra (24 dic, Emanuele: «qui in basso toglierei la voce recenti»): i lavori stanno nella Libreria
const okCount = () => (signedIn() ? items().filter((w) => w.state === 'ok').length : 0);
const sideSig = () => [signedIn() ? 1 : 0, okCount(), P.hasTrends() ? 1 : 0].join(':');
export function syncSide() {
  if (!$('#sb .sb-in') || sideKey !== sideSig()) { paintSide(); return; }
  navOn();
  $$('#sb .nv').forEach((a) => { if (a.getAttribute('href') === '#' + S.r) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}
// Barra a sinistra come quella di Pollo AI (24 dic notte, Emanuele: «il logo di NoonFrame deve essere interno alla barra a sinistra… adattare
// la barra a sinistra come quella di pollo ai… mettere dei copy migliori alle diciture»): pannello staccato dai bordi, logo in alto col pulsante
// che la stringe, voci con le icone nostre, MCP e Community in fondo, sotto l'account con i crediti e la campanella (la barra in alto non c'è più).
// Lo scheletro si disegna una volta, poi si ridisegnano solo le voci (.sb-in). L'account è tornato nella barra in alto (paintTop).
const SBC = 'nf.sbc';
const SI = { crea: 's-video', foto: 's-img', voce: 's-voce', musica: 's-music', sfx: 's-sfx', clip: 's-clip', muovi: 's-muovi', sostituisci: 's-sost', modifica: 's-mod' };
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
// Ombra dove c'è altro da scorrere e barra di scorrimento nostra (26 dic, Emanuele: «in basso ci vuole dell'ombra altrimenti non capisco che posso
// scorrere»; «la barra che esce quando scorro… custom, fine, minimal, elegante, sul grigio scuro»). Quella del browser è nascosta (studio.css):
// questa sta sopra le voci senza togliere spazio, esce mentre si scorre o entrando col mouse, e si può trascinare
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
export function paintSide() {
  sbSkel();
  const r = S.r, box = $('#sb .sb-in'), keep = box.scrollTop;
  const nv = (key, icon, label, cls, extra = '') => `<a class="nv ${cls} ${r === key ? 'on' : ''}" href="#${key}" title="${esc(label)}" ${r === key ? 'aria-current="page"' : ''}>${ic(icon, 19, 1.6)}<span class="t">${esc(label)}</span>${extra}</a>`;
  const tl = (m) => nv(m, SI[m], sbLabel(m), 'tl');
  const n = okCount();
  box.innerHTML = `<nav aria-label="Studio">${nv('home', 's-home', t('nav.home'), 'main')}${nv('libreria', 's-lib', t('nav.library'), 'main', n ? `<span class="n num">${nfmt(n)}</span>` : '')}${P.hasTrends() ? nv('trend', 's-trend', t('tr.trend.t'), 'main') : ''}
        <button type="button" class="nv main soon" data-act="soon" title="${esc(t('nav.agent') + ' · ' + t('nav.soon'))}">${ic('s-agent', 19, 1.6)}<span class="t">${esc(t('nav.agent'))}</span><span class="n">${esc(t('nav.soon'))}</span></button></nav>
      <nav aria-label="${esc(t('sb.g.new'))}" class="sb-grp"><div class="sb-t">${esc(t('sb.g.new'))}</div>${WK.map(tl).join('')}</nav>
      <nav aria-label="${esc(t('sb.g.video'))}" class="sb-grp"><div class="sb-t">${esc(t('sb.g.video'))}</div>${tl('clip')}${TRANS.map(tl).join('')}</nav>
      <nav aria-label="${esc(t('s.g.more'))}" class="sb-end">${nv('mcp', 's-mcp', 'MCP', 'tl')}
        <a class="nv tl" href="${esc(DISCORD())}" target="_blank" rel="noopener" title="${esc(t('news.discord.title'))}">${DSC(19)}<span class="t">${esc(t('news.discord.chip'))}</span>${ic('ext', 14, 1.9).replace('class="i"', 'class="i x"')}</a></nav>`;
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
function navOn() { $$('#sb .nv').forEach((a) => a.classList.toggle('on', a.getAttribute('href') === '#' + S.r)); glideAll(); }

// ------------------------------------------------------------ menu dell'account (si apre passandoci sopra col mouse, un clic lo tiene aperto)
const LONG = { day: 'numeric', month: 'long' };
function accHtml() {
  const u = D.user || {}, a = D.acct, per = planPer(), pl = planLeft(), up = upPlan();
  const pct = per ? Math.max(0, Math.min(100, Math.round(100 * pl / per))) : 0;
  const sub = per ? (a && a.nextGrant ? t('tab.renew', { d: dfmt(a.nextGrant, LONG) }) : '') : t('acc.free_s');
  const langs = Object.keys(CFG.langs || {}).map((l) => `<button type="button" data-act="setlang" data-l="${esc(l)}" aria-checked="${l === CFG.lang}">${esc((CFG.langNames || {})[l] || l)}${l === CFG.lang ? ic('check', 14, 2) : ''}</button>`).join('');
  const ext = ic('ext', 13, 1.9).replace('class="i"', 'class="i x"');
  return `<a class="acw-h" href="#account">${avHtml(u)}<span class="acw-who"><b>${esc(u.name || u.email || '')}</b>${u.name && u.email ? `<small>${esc(u.email)}</small>` : ''}</span></a>
    <div class="acw-c">
      <div class="acw-ct"><span>${esc(isPaid() ? t('pop.plan', { p: planLabel() }) : t('pop.free'))}</span><a class="acw-n num" href="#piani">${a ? `<b>${nfmt(credLeft())}</b>${esc(t('s.cr'))}` : '<b>…</b>'}</a></div>
      ${per ? `<div class="acw-bar" role="img" aria-label="${esc(t('pop.tip_bar', { n: nfmt(pl), m: nfmt(per) }))}"><i style="width:${pct}%"></i></div>` : ''}
      ${sub ? `<p class="acw-s">${esc(sub)}</p>` : ''}
      <div class="acw-bt"><a class="acw-b" href="#piani" data-act="topup">${esc(t('s.go.more'))}</a>${up ? `<a class="acw-b pri" href="#piani" data-act="up">${esc(t('nav.up', { p: up.name }))}</a>` : ''}</div>
    </div>
    <div class="acw-l"><a href="#account">${ic('user', 16)}${esc(t('s.account'))}</a>${isPaid() ? `<button type="button" data-act="portal">${ic('card', 16)}${esc(t('acc.manage'))}</button>` : ''}<a href="#mcp">${ic('mcp', 16)}MCP</a></div>
    <div class="acw-l"><a href="${esc(CFG.links.help)}">${ic('help', 16)}${esc(t('pop.help'))}</a><a href="${esc(DISCORD())}" target="_blank" rel="noopener">${DSC(16)}${esc(t('news.discord.chip'))}${ext}</a>
      <button type="button" data-act="lang" aria-expanded="false">${ic('globe', 16)}${esc(t('s.lang'))}<em>${esc((CFG.langNames || {})[CFG.lang] || '')}${ic('chev', 13, 2)}</em></button>
      <div class="acw-lang"><div>${langs}</div></div></div>
    <div class="acw-l"><button type="button" data-act="logout">${ic('logout', 16)}${esc(t('acc.logout'))}</button></div>`;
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
// Barra in alto di nuovo (24 dic notte, Emanuele: «vorrei la navbar anche in alto, con Inizia gratis… metti un po' di spazio sopra»): solo a
// destra della barra a sinistra, senza sfondo, senza ricerca e senza logo (il logo resta nella barra a sinistra). Campanella e foto con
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
  const row = (x, i) => `<button type="button" class="ntf-i ${x.u ? 'u' : ''}" data-ntf="${i}"><span class="ntf-m ${x.bad ? 'bad' : ''}">${ic(x.i || 'crea', 18)}</span><span class="ntf-t"><b>${x.u ? `<span class="sr">${esc(t('s.ntf.unread'))} </span>` : ''}${esc(x.t)}</b><small>${esc(x.s || '')}${x.s ? ' · ' : ''}${esc(when(x.w))}</small></span><i class="ntf-u" aria-hidden="true"></i></button>`;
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
  if (focus) setTimeout(() => { const f = $('.ntf-i, .ntf-all', p); if (f) f.focus({ preventScroll: true }); }, 30);
}
function closeNtf(refocus) {
  const p = $('#ntf');
  if (!p.classList.contains('open')) return;
  p.classList.remove('open');
  $$('.ntb').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  if (refocus && ntfFrom && ntfFrom.offsetParent) ntfFrom.focus();
}
// un lavoro scelto da una notifica, dalla ricerca o dai Recenti: un risultato pronto si apre a schermo intero dove sei,
// il resto (in corso, non riuscito, clipping) nella Libreria
export function openWork(id, from) {
  if (canView(id)) { openView(id, viewIds(), from); return; }
  S.lib.sel = id;
  if (location.hash === '#libreria') render(false); else location.hash = '#libreria';
}
// i risultati da scorrere nel visualizzatore: quelli della Libreria (filtro scelto), dello strumento aperto, o tutti
const okAsset = (w) => w.src === 'asset' && w.state === 'ok' && w.url;
function viewIds(x) {
  if (S.r === 'libreria' && !(x && x.closest && x.closest('#sb'))) return P.libIds();
  if (WK.includes(S.r) && x && x.closest && x.closest('#tpw')) return items().filter((w) => w.tool === S.r && okAsset(w)).map((w) => w.id);
  return items().filter(okAsset).map((w) => w.id);
}
function ntfGo(i) {
  const x = NTF[i];
  if (!x) return;
  x.u = 0; ntfSave(); paintBell(); closeNtf(false);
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
    ${tool ? `<button type="button" class="mt-t" data-act="tools" aria-haspopup="dialog">${esc(navTitle(r))}${ic('chev', 16, 2)}</button>` : r === 'home' ? `<h1 class="sr">${esc(t('home.hello'))}</h1>` : `<span class="sr">${esc(title(r))}</span>`}
    <span class="sp"></span>${me}`;
  paintAvatars(D.user, $('#mt'));
  const it = (href, icon, label, cur) => `<a href="${href}" ${cur ? 'aria-current="page"' : ''}>${ic(icon, 22)}${esc(label)}</a>`;
  $('#tb').innerHTML = it('#home', 'home', t('nav.home'), r === 'home')
    + (P.hasTrends() ? it('#trend', 'trend', t('tr.trend.t'), r === 'trend') : it('#mcp', 'mcp', 'MCP', r === 'mcp'))
    + `<button type="button" data-act="tools" aria-haspopup="dialog" ${tool ? 'aria-current="page"' : ''}><span class="pl2">${ic('plus', 17, 2.2)}</span>${esc(t('tr.go.crea'))}</button>`
    + it('#libreria', 'lib', t('nav.library'), r === 'libreria')
    + it('#account', 'user', t('s.account'), r === 'account' || r === 'piani' || r === 'assistenza' || (r === 'mcp' && P.hasTrends()));
}

// ------------------------------------------------------------ centro e pannello a destra
function paintCenter(enter) {
  const r = S.r, cv = $('#cv');
  const wide = r === 'home' || r === 'libreria' || r === 'piani' || r === 'trend' || r === 'mcp', tp = MODES.includes(r);
  cv.className = 'cv' + (tp ? ' tp' : wide ? ' wide' : '') + (enter && !RM() ? ' enter' : '');
  $('#ph').classList.toggle('wide', wide);
  if (r === 'clip') { cv.innerHTML = CL.clipC(); CL.showClip(); }
  else {
    CL.hideClip();
    cv.innerHTML = r === 'home' ? P.homeC() : r === 'trend' ? P.trendC() : r === 'mcp' ? P.mcpC() : tp ? TL.toolC(r) : r === 'libreria' ? P.libC() : r === 'account' ? P.accountC() : r === 'assistenza' ? P.helpC() : P.plansC();
  }
  paintAvatars(D.user, cv);
  P.afterPaint(r);
  TL.afterPaint(r);
}
export function paintProps(enter) {
  const spec = S.r === 'libreria' ? P.libProps() : null, b = $('#pnlb'), keep = b.scrollTop;
  document.body.classList.toggle('np', !spec);
  document.body.classList.toggle('tool', MODES.includes(S.r));
  $('#pnlh').textContent = spec ? spec.t : '';
  b.className = 'pnl-b' + (enter && !RM() ? ' enter' : '');
  if (!spec || phone()) { b.innerHTML = ''; $('#pnlf').innerHTML = ''; glideAll(); return; }
  b.innerHTML = spec.b; b.scrollTop = keep; $('#pnlf').innerHTML = '';
  glideAll();
}
// solo il pezzo che serve: chi chiama sa cosa è cambiato
export function repaint(part) {
  if (part === 'side') { paintSide(); glideAll(); return; }
  if (part === 'center') { paintCenter(false); paintProps(false); glideAll(); return; }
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
  const cols = sp.unit ? `<div class="pop-cols" aria-hidden="true"><span>${esc(sp.t)}</span><span>${esc(sp.unit)}</span></div>` : '';
  pop.innerHTML = `<div class="pop-t">${esc(sp.t)}</div>${srch}${cols}<div role="listbox" aria-label="${esc(sp.unit ? `${sp.t}, ${sp.unit}` : sp.t)}">${rows}</div>${srch ? `<p class="pop-0" hidden>${esc(t('s.pop.none'))}</p>` : ''}`;
  pop.style.height = '';
  pop.classList.toggle('wide', !!sp.wide);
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
  pop.style.left = Math.max(8, Math.min(r.left, innerWidth - pop.offsetWidth - 8)) + 'px';
  pop.style.top = Math.max(v.top + 8, up ? end - pop.offsetHeight : r.bottom + 6) + 'px';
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
}
function pickDD(v) {
  const o = ddOpen;
  if (!o) return;
  const sp = ddSpec(o.key);
  closeDD(false);
  const focus = sp.set(v);
  glideAll();
  if (focus === false) return;
  refocus(typeof focus === 'string' ? focus : `${o.ctx ? `[data-ctx="${o.ctx}"] ` : ''}[data-dd="${o.key}"]`);
}
export function refocus(sel) { const x = $(sel); if (x) x.focus({ preventScroll: true }); }

// ------------------------------------------------------------ foglio del telefono
let sheetFrom = null;
export function openSheet(head, html, from) {
  const sh = $('#sheet');
  sh.innerHTML = `<div class="sheet-h"><span id="shh">${esc(head)}</span><button type="button" class="sheet-x" data-act="sheet-x" aria-label="${esc(t('a11y.close'))}">${ic('x', 15, 2)}</button></div>${html}`;
  sh.setAttribute('aria-labelledby', 'shh');
  paintAvatars(D.user, sh);
  document.body.classList.add('sh-open'); sheetFrom = from || null;
  setTimeout(() => { const f = $('a, button:not(.sheet-x)', sh) || $('.sheet-x', sh); f && f.focus({ preventScroll: true }); }, 40);
}
export function closeSheet(refocusIt) {
  if (!document.body.classList.contains('sh-open')) return;
  document.body.classList.remove('sh-open');
  $$('#sheet video').forEach((v) => v.pause());
  if (refocusIt && sheetFrom && document.contains(sheetFrom)) sheetFrom.focus();
}
function toolsSheet(from) {
  const row = (m) => `<a class="tr-r" href="#${m}" ${S.r === m ? 'aria-current="page"' : ''}><span class="tr-i">${ic(TOOL_IC[m], 21)}</span><span><b>${esc(navTitle(m))}</b><small>${esc(TL.lineOf(m))}</small></span></a>`;
  openSheet(t('tr.go.crea'), `<div class="tr-g">${esc(t('s.g.tools'))}</div>${[...WK, 'clip'].map(row).join('')}<div class="tr-g">${esc(t('tr.title'))}</div>${TRANS.map(row).join('')}
    <button type="button" class="tr-r soon" data-act="soon"><span class="tr-i">${ic('s-agent', 21, 1.6)}</span><span><b>${esc(t('nav.agent'))}</b><small>${esc(t('nav.soon'))}</small></span></button>`, from);
}

// ------------------------------------------------------------ finestra (anteprima di un trend)
let winFrom = null;
export function openWin(html, from, focusSel) {
  closeAcc(false); closeDD(false); closeSheet(false);
  const w = $('#win'), was = S.win;
  $('.win-p', w).innerHTML = html;
  S.win = true; if (!was) winFrom = from || document.activeElement;
  w.classList.add('open'); w.setAttribute('aria-hidden', 'false');
  document.body.classList.add('win-open');
  setTimeout(() => { const b = focusSel && $(focusSel); if (b && !phone()) b.focus({ preventScroll: true }); else $('#win .win-p').focus({ preventScroll: true }); }, 40);
}
export function closeWin(refocusIt) {
  if (!S.win) return;
  S.win = false; S.pv = null; closeDD(false);
  const w = $('#win'); w.classList.remove('open'); w.setAttribute('aria-hidden', 'true');
  $$('#win video').forEach((v) => v.pause());
  document.body.classList.remove('win-open');
  if (refocusIt && winFrom && document.contains(winFrom) && winFrom.offsetParent) winFrom.focus({ preventScroll: true });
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
  if (location.hash === h) render();
  else if (replace) { history.replaceState(null, '', location.pathname + location.search + h); render(); }
  else location.hash = h;
}
export function render(scroll = true) {
  const raw = location.hash.replace(/^#/, '').split('/')[0];
  S.r = parse();
  if (S.r === 'trend' && !P.hasTrends() && P.trendsKnown()) S.r = 'home';
  document.body.dataset.r = S.r;
  document.title = S.r === 'home' ? 'NoonFrame Studio' : `${navTitle(S.r)} · NoonFrame Studio`;
  closeAcc(false); closeDD(false); closeSheet(false); closeWin(false); closeNtf(false); closeSearch(false);
  syncSide(); paintHead(); paintBell(); paintCenter(true); paintProps(true);
  glideAll();
  if (scroll) { $('#bd').scrollTop = 0; if (phone()) window.scrollTo(0, 0); }
  // il link della finestra dei piani (#plans, anche dopo l'accesso): la pagina dei piani con la finestra aperta
  if (PLAN_ROUTES[raw] && signedIn()) setTimeout(() => openPlans(), 60);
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
  if (D.user && (S.r === 'home' || S.r === 'libreria') && W.V.libFor !== D.user.id && W.V.lib !== 'busy') W.load(null);
  TL.onData(S.r);
  glideAll();
}
export function onWorkList() {
  syncSide();
  viewerSync();
  if (S.r === 'libreria' && !S.win) { paintCenter(false); paintProps(false); glideAll(); }
  else if (S.r === 'home') P.paintRecent();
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
    case 'pedit': openEdit(); return true;
    case 'topup': e.preventDefault(); closeAcc(false); closeSheet(false); if (!signedIn()) openAuth('sign', '#piani'); else openPlans({ tab: 'packs', pack: d.pick }); return true;
    case 'up': {
      e.preventDefault(); closeAcc(false); closeSheet(false);
      const up = upPlan();
      openPlans(up ? { tab: 'plans', pick: d.pick || up.id } : isTopPlan() ? { tab: 'packs' } : null);
      return true;
    }
    case 'plans': e.preventDefault(); closeAcc(false); closeSheet(false); openPlans(d.pick ? { tab: d.tab || 'plans', pick: d.pick } : d.tab ? { tab: d.tab, pack: d.pack } : null); return true;
    case 'ntf': openNtf(x, e.detail === 0); return true;
    case 'sbc': setSbc(!sbcOn()); return true;
    case 'ntf-read': NTF.forEach((n) => { n.u = 0; }); ntfSave(); paintBell(); $('#ntf').innerHTML = ntfHtml(); return true;
    case 'win-x': closeWin(true); return true;
    case 'tools': toolsSheet(x); return true;
    case 'accsheet': openSheet(t('s.account'), `<div class="acw-in">${accHtml()}</div>`, x); return true;
    case 'lang': { const l = $('.acw-lang', x.closest('#acw, .acw-in')), o = !l.classList.contains('open'); l.classList.toggle('open', o); x.setAttribute('aria-expanded', String(o)); return true; }
    case 'setlang': {
      const to = (CFG.langs || {})[d.l];
      if (to && d.l !== CFG.lang) location.href = to + location.search + location.hash;
      return true;
    }
    case 'sheet-x': closeSheet(true); return true;
    case 'soon': toast(t('js.soon')); return true;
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
  if (e.target.closest('.modal')) return;
  const x = e.target.closest('button, a');
  if (!x || x.disabled) return;
  if (x.id === 'meb') {
    if (!$('#acw').classList.contains('open')) { clearTimeout(accT); openAcc(x, e.detail === 0); }
    else if (accHover) { accHover = false; clearTimeout(accT); }
    else closeAcc(false);
    return;
  }
  if (x.closest('#acw') && x.tagName === 'A') closeAcc(false);
  if (x.closest('#sheet') && x.tagName === 'A') closeSheet(false);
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
    S.lib.sel = d.sel;
    if (S.r !== 'libreria') { location.hash = '#libreria'; return; }
    $$('[data-sel]').forEach((b) => b.classList.toggle(b.classList.contains('rc') ? 'on' : 'cur', b.dataset.sel === S.lib.sel));
    paintProps();
    if (phone()) { const p = P.libProps(); if (p) openSheet(p.t, `<div class="prm">${p.b}</div>`, x); }
  }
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
  document.addEventListener('input', onInput);
  document.addEventListener('change', (e) => { TL.change(e.target) || CL.change(e.target); });
  $('#scrim').addEventListener('click', () => closeSheet(true));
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
  addEventListener('hashchange', () => { closeModal(); render(); });
  MQ.addEventListener('change', () => render(false));
  // nei browser dentro le app Android la tastiera accorcia la finestra: una tendina della barra della Home si sposta con lei e resta aperta
  let winW = innerWidth;
  addEventListener('resize', () => {
    if (ddOpen && innerWidth === winW && ddOpen.btn.closest('.home-q')) placeDD(); else closeDD(false);
    winW = innerWidth;
    closeSearch(false); closeNtf(false); glideAll();
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(glideAll);
  P.init({ regDD, render, go, openWin, closeWin, openSheet, repaint, refocus, notify, openWork });
  TL.init({ regDD, render, go, repaint, refocus, notify, placeDD });
  CL.init({ regDD, go, refocus, notify, openWork });
  initViewer({ again: P.again });
  on('work', (e) => { if (!e) return; if (e.part === 'list') onWorkList(); else if (e.part === 'models') { P.onModels(); syncSide(); } });
  on('done', ({ job, asset }) => {
    const tool = W.toolOfItem(asset || job || {}), kind = W.kindOf(asset || job || {});
    notify({ key: 'd:' + (job && job.id), t: t(kind === 'image' ? 'tr.done.image' : kind === 'audio' ? 'tr.done.audio' : 'tr.done'), s: title(tool), i: TOOL_IC[tool], sel: asset ? 'a:' + asset.id : '' });
  });
  on('failed', ({ job }) => {
    const tool = W.toolOfItem(job || {});
    notify({ key: 'f:' + (job && job.id), t: t(job && job.status === 'cancelled' ? 'tr.job.cancelled' : 'tr.job.failed'), s: job && job.status !== 'cancelled' ? failMsg(job) : title(tool), i: TOOL_IC[tool], bad: 1, sel: 'f:' + (job && job.id) });
  });
  render(false);
}
void emit; void thumb; void dfmt;
