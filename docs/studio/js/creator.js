// NoonFrame Studio · programma Creator: la pagina #creator (come funziona, firme «Made with NoonFrame» da scaricare, modulo per candidarsi),
// la targhetta nella barra a sinistra e la voce «Creator» nella testata del telefono. Il codice dei creator (?ref=CODICE) sta in ref.js, lo stile in css/creator.css.
// La candidatura si salva solo con public.creator_apply: qui si controlla prima, così ogni errore esce accanto al suo campo.
import { t, $, $$, el, nfmt, CFG, LANG, LOCALE, cdn } from './core.js';
import { esc, ic, vid, M, RM, phone, backShuts, stepIn, stepOut } from './ui.js';
import { pubTry } from './session.js';
import { D } from './data.js';
import { openModal } from './modals.js';
import { playerHtml, mountPlayer, playerKey } from './player.js';
import * as REF from './ref.js';
import * as AREA from './creator-area.js';
import { repaint } from './studio.js';

// ------------------------------------------------------------ regole del programma: solo qui (sono quelle del database, tabella aff_partners)
const PCT = 15, MONTHS = 12, HOLD = 30, DISC = 10, MINF = 2000;
const V = { pct: PCT, months: MONTHS, hold: HOLD, disc: DISC, minf: nfmt(MINF) };
const perc = (n) => new Intl.NumberFormat(LOCALE, { style: 'percent' }).format(n / 100).replace('\u202f', '\u00a0');   // 30%, 30 % dove si scrive staccato
const SHORT = 13;                                                                            // secondi di media/creator/corto.mp4
const DIR = M + 'creator/';

// ------------------------------------------------------------ da dove ci si arriva: la targhetta (computer) e la voce nella testata (telefono, dove la barra a sinistra non c'è)
// La pennellata «Nuovo» è la stessa delle schede della Home, ferma; sul telefono si vede solo dove c'è posto (creator.css)
export const navLink = (r) => `<span class="crn-w"><a class="crn" href="#creator"${r === 'creator' ? ' aria-current="page"' : ''}>${esc(t('nav.creator'))} <span class="brl crn-b"><span class="brl-p"></span><span class="brl-t">${esc(t('nav.new'))}</span></span></a></span>`;
// Targhetta in fondo alla barra a sinistra (studio.js): icona piena, quanto si guadagna, e la pennellata che esce dall'angolo
export const sideCard = (r) => `<a class="sb-cr${r === 'creator' ? ' on' : ''}" href="#creator" title="${esc(t('nav.creator'))}"${r === 'creator' ? ' aria-current="page"' : ''}>${ic('s-creator', 19)}<span class="t"><b>${esc(t('nav.creator'))}</b><small>${esc(t('cr.side', { p: perc(PCT) }))}</small></span><span class="brl" aria-hidden="true"><span class="brl-p"></span><span class="brl-t">${esc(t('nav.new'))}</span></span></a>`;

// ------------------------------------------------------------ pagina
const SIGS = ['signature', 'logo', 'brush', 'stamp'], INKS = ['white', 'black'], FILMS = ['film', 'anime', 'ronin'];
let sig = 'signature', ink = 'white';
const sigSrc = (s = sig, c = ink, x = 'svg') => `${DIR}noonframe-${s}-${c}.${x}`;
// titolo: CREATOR e «Program» sono tracciati nostri, uguali in tutte le lingue; chi ascolta la pagina sente il nome nella sua lingua
const heroTitle = () => `<h2 class="crp-w"><span class="sr">${esc(t('cr.title'))}</span>
      <svg class="crp-w1" viewBox="${W.vb}" aria-hidden="true"><path d="${W.a}"/></svg>
      <svg class="crp-w2" viewBox="${W.vb}" aria-hidden="true"><defs><linearGradient id="crpg" gradientUnits="userSpaceOnUse" x1="0" y1="150" x2="60" y2="372"><stop offset="0" stop-color="#5F98FF"/><stop offset=".4" stop-color="#2F6BFF"/><stop offset="1" stop-color="#2A62F2"/></linearGradient></defs><path class="k" d="${W.b}"/><g fill="url(#crpg)"><path d="${W.c}"/><path stroke="url(#crpg)" stroke-width="2.6" stroke-linejoin="round" d="${W.b}"/></g></svg></h2>`;
const ring = () => `<svg class="crp-ring" viewBox="0 0 240 124" data-rv aria-hidden="true"><defs><mask id="crpm" maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="124"><path class="m" pathLength="1" d="${W.rm}"/></mask></defs><path mask="url(#crpm)" d="${W.r}"/></svg>`;
const under = () => `<svg class="crp-und" viewBox="0 0 200 30" data-rv aria-hidden="true"><path d="${W.u}"/></svg>`;
const numBox = (n, draw, title, text) => `<div class="crp-n"><div class="crp-nb"><b>${esc(n)}</b>${draw}</div><div class="crp-nt"><h3>${esc(title)}</h3><p>${esc(text)}</p></div></div>`;
// a fine riga non resta mai solo un numero («12 mesi», «10 %») né una parola di una o due lettere («Ti chiediamo», «in meno», «Só pedimos»)
const keep = (s) => s.split(' ').map((w, i, a) => w + (i > a.length - 2 ? '' : /\d$|^[^\s\d]{1,2}$/.test(w) ? '\u00a0' : ' ')).join('');
const bold = (s) => esc(s).replace(/\[([^\]]+)\]/g, '<b>$1</b>');

function sigHtml() {
  const card = (s) => `<button type="button" class="crs-c" data-cr="sig" data-v="${s}" aria-pressed="${s === sig}" aria-label="${esc(sigName(s))}"><img src="${sigSrc(s)}" alt="" data-s="${s}"></button>`;
  const dot = (c) => `<button type="button" class="crs-d ${c}" data-cr="ink" data-v="${c}" aria-pressed="${c === ink}" aria-label="${esc(inkName(c))}" title="${esc(inkName(c))}"><i></i></button>`;
  const file = (x) => `<a class="crs-f" data-x="${x}" href="${sigSrc(sig, ink, x)}" download="noonframe-${sig}-${ink}.${x}" aria-label="${esc(t('cr.s.dl', { f: x.toUpperCase() }))}">${x.toUpperCase()}</a>`;
  return `<div class="crs ${ink}">
      <div class="crs-g" role="group" aria-label="${esc(t('cr.s.which'))}">${SIGS.map(card).join('')}</div>
      <div class="crs-b"><div class="crs-i" role="group" aria-label="${esc(t('cr.s.ink'))}">${INKS.map(dot).join('')}</div><b class="crs-n" aria-hidden="true">${esc(sigName(sig))}</b><span class="crs-dl"><span aria-hidden="true">${esc(t('tr.dl'))}</span>${file('png')}${file('svg')}</span></div>
    </div>`;
}
const sigName = (s) => ({ signature: t('cr.s.signature'), logo: t('cr.s.logo'), brush: t('cr.s.brush'), stamp: t('cr.s.stamp') }[s]);
const inkName = (c) => (c === 'white' ? t('cr.s.white') : t('cr.s.black'));

const signSec = (film) => `<section class="crp-2 crp-v"><div class="crp-tx"><h2>${esc(t('cr.v.t'))}</h2><p>${esc(keep(t('cr.v.1')))}</p><p>${bold(keep(t('cr.v.2')))}</p></div>
      <div class="crp-r"><div class="crp-vs ${ink}">${FILMS.map(film).join('')}</div>${sigHtml()}</div></section>`;
export function creatorC() {
  fill();
  const film = (n) => `<span class="crp-vc"><video src="${cdn(`${DIR}${n}.mp4`)}" poster="${DIR}${n}.jpg" muted loop playsinline data-ap preload="none" tabindex="-1" aria-hidden="true"></video><img class="crp-m" data-s="${sig}" src="${sigSrc()}" alt=""></span>`;
  // chi è già nel programma: la sua area, poi le firme da mettere sui video
  if (AREA.mine()) return `<div class="crp crm">${AREA.areaC()}${signSec(film)}</div>`;
  return `<div class="crp${AREA.asking() ? ' ask' : ''}">
    <section class="crp-hero"><div class="crp-hv" aria-hidden="true">${vid('', true, { src: DIR + 'copertina.mp4', poster: DIR + 'copertina.jpg' })}</div>
      <div class="crp-ht">${heroTitle()}<p>${esc(keep(t('cr.h.p', V)))}</p>
        <div class="crp-ha"><button type="button" class="crp-go" data-cr="form">${esc(t('cr.apply'))}${ic('arrow', 17, 2.1).replace('class="i"', 'class="i dn"')}</button><button type="button" class="crp-pl" data-cr="short"><svg width="13" height="14" viewBox="0 0 13 14" aria-hidden="true"><path fill="currentColor" d="M1.2 1.3v11.4c0 .8.9 1.3 1.6.9l9.3-5.7c.7-.4.7-1.4 0-1.8L2.8.4C2.1 0 1.2.5 1.2 1.3Z"/></svg>${esc(t('cr.short'))}<small class="num">0:${SHORT}</small></button></div><small class="crp-hn">${esc(keep(t('cr.h.n', V)))}</small></div>
    </section>
    <section class="crp-ns">${numBox(perc(PCT), ring(), t('cr.n1.t'), keep(t('cr.n1.p', V)))}${numBox('−' + perc(DISC), under(), t('cr.n2.t'), keep(t('cr.n2.p', V)))}</section>
    ${signSec(film)}
    <section class="crp-2 crp-f${sent ? ' done' : ''}" id="crp-f"><div class="crp-tx"><div id="crp-ft">${formTx()}</div>
        <div class="crp-ph" aria-hidden="true">${[1, 2, 3].map((n) => `<img src="${DIR}foto-${n}.jpg" width="456" height="380" alt="" loading="lazy">`).join('')}</div></div>
      <div class="crp-r" id="crp-fr">${sent ? doneHtml() : formHtml()}</div></section>
  </div>`;
}
// titolo e testo accanto al modulo: a candidatura inviata non si invita più a candidarsi
const formTx = () => (sent ? `<h2>${esc(t('cr.ok.h'))}</h2><p>${esc(keep(t('cr.ok.s'))).replace('. ', '.<br>')}</p>` : `<h2>${esc(t('cr.f.t'))}</h2><p>${esc(keep(t('cr.f.p', V)))}</p>`);

// ------------------------------------------------------------ modulo: quello che si è scritto resta in memoria (non sul dispositivo) anche se
// la pagina si ridisegna (telefono girato, accesso da un'altra scheda)
const F = { name: '', surname: '', email: '', country: '', langs: [], profile: '', followers: '', video: '', idea: '', agree: false, site: '' };
let err = {}, fail = '', busy = false, sent = '', filled = '';
// chi è già entrato trova nome ed email del suo account, da correggere se vuole
function fill() {
  const u = D.user;
  if (!u || filled === u.id) return;
  filled = u.id;
  const [a, ...b] = String(u.name || '').trim().split(/\s+/);
  if (!F.name && !F.surname) { F.name = (a || '').slice(0, 80); F.surname = b.join(' ').slice(0, 80); }
  if (!F.email) F.email = u.email || '';
}
const row = (k, label, ctl, cls = '') => `<div class="crf-f ${cls}${err[k] ? ' bad' : ''}" data-f="${k}"><label class="crf-l" id="crf-l-${k}" for="crf-${k}">${esc(label)}</label><div class="crf-c">${ctl}</div>${errP(k)}</div>`;
const errP = (k) => `<p class="crf-e" id="crf-e-${k}"${err[k] ? '' : ' hidden'}>${esc(err[k] || '')}</p>`;
const inv = (k) => (err[k] ? ` aria-invalid="true" aria-describedby="crf-e-${k}"` : '');
const inp = (k, more) => `<input class="crf-in" id="crf-${k}" name="${k}" value="${esc(F[k])}" ${more}${inv(k)}>`;
const HTTPS = 'https://';
const URLA = 'type="text" inputmode="url" autocapitalize="none" autocorrect="off" spellcheck="false"';
const pick0 = (k) => `<button type="button" class="crf-in crf-s" id="crf-${k}" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="crf-l-${k} crf-${k}"${inv(k)}>${pickIn(k)}</button>`;
const pickIn = (k) => { const v = pickText(k); return `<span class="crf-v${v ? '' : ' no'}">${esc(v || t('cr.ph.pick'))}</span>${ic('chev', 16, 2)}`; };
function formHtml() {
  const link = `<a href="${esc(CFG.links.privacy)}#creator" target="_blank" rel="noopener">${esc(t('cr.agree.l'))}</a>`, rules = `<a href="${esc(CFG.links.terms)}#creator" target="_blank" rel="noopener">${esc(t('cr.agree.r'))}</a>`;
  return `<form class="crf" novalidate autocomplete="on"${busy ? ' aria-busy="true"' : ''}>
    ${row('name', t('cr.l.name'), inp('name', 'type="text" autocomplete="given-name" maxlength="80" enterkeyhint="next"'), 'h')}${row('surname', t('cr.l.surname'), inp('surname', 'type="text" autocomplete="family-name" maxlength="80" enterkeyhint="next"'), 'h')}
    ${row('email', t('cr.l.email'), inp('email', 'type="email" inputmode="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="254" enterkeyhint="next"'))}
    ${row('country', t('cr.l.country'), pick0('country'), 'h p')}${row('langs', t('cr.l.langs'), pick0('langs'), 'h p')}
    ${row('profile', t('cr.l.profile'), inp('profile', `${URLA} autocomplete="off" maxlength="400" placeholder="${esc(t('cr.ph.profile'))}" enterkeyhint="next"`), 'l')}${row('followers', t('cr.l.followers'), inp('followers', `type="text" inputmode="numeric" autocomplete="off" maxlength="14" placeholder="${esc(V.minf)}" enterkeyhint="next"`), 's')}
    ${row('video', t('cr.l.video'), inp('video', `${URLA} autocomplete="off" maxlength="600" placeholder="${HTTPS}" enterkeyhint="next"`))}
    ${row('idea', t('cr.l.idea'), `<textarea class="crf-in" id="crf-idea" name="idea" rows="4" maxlength="1000" placeholder="${esc(t('cr.ph.idea'))}"${inv('idea')}>${esc(F.idea)}</textarea>`)}
    <div class="crf-x" aria-hidden="true"><label>Site<input type="text" name="site" tabindex="-1" autocomplete="off" value="${esc(F.site)}"></label></div>
    <div class="crf-f crf-ck${err.agree ? ' bad' : ''}" data-f="agree"><label><input type="checkbox" id="crf-agree" name="agree"${F.agree ? ' checked' : ''}${inv('agree')}><span class="crf-b">${ic('check', 14, 2.6)}</span><span>${esc(t('cr.agree', { link: '\u0001', rules: '\u0002' })).replace('\u0001', link).replace('\u0002', rules)}</span></label>${errP('agree')}</div>
    <div class="crf-a"><button type="submit" class="crp-go"${busy ? ' aria-disabled="true"' : ''}>${sendIn()}</button><p class="crf-m" role="status">${esc(fail)}</p></div>
  </form>`;
}
const sendIn = () => (busy ? `<i class="crf-sp" aria-hidden="true"></i>${esc(t('cr.sending'))}` : esc(t('cr.send')) + ic('arrow', 17, 2.1));
function doneHtml() {
  return `<div class="crf-ok"><svg class="crf-ch" viewBox="0 0 64 52" aria-hidden="true"><path d="${W.k}"/></svg><h3 tabindex="-1">${esc(t('cr.ok.t'))}</h3><p>${esc(t('cr.ok.p', { email: sent }))}</p>
    <div class="crf-oa"><a class="btn lg" href="#home">${esc(t('prof.back'))}</a><button type="button" class="crf-re" data-cr="again">${esc(t('cr.ok.edit'))}</button></div></div>`;
}

// ---- controlli: gli stessi del database (contratto di creator_apply), con quello che la gente scrive davvero (senza https, «12k», «12.000»)
const MAIL = /^[^\s@,;:<>()[\]\\"]+@(?:[^\s@.,;:<>()[\]\\"]+\.)+[^\s@.,;:<>()[\]\\"]{2,}$/;
const PROFILE = /^(?:(?:www|m)\.)?instagram\.com$|^(?:(?:www|m|vm)\.)?tiktok\.com$/;
function url(s, host) {
  let v = String(s || '').trim();
  if (!v || /\s/.test(v)) return '';
  if (!/^https?:\/\//i.test(v)) v = 'https://' + v.replace(/^\/+/, '');
  let u;
  try { u = new URL(v); } catch (e) { return ''; }
  if (!/^https?:$/.test(u.protocol) || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(u.hostname) || u.username || u.password || u.port) return '';
  if (host && (!host.test(u.hostname) || u.pathname.replace(/\/+/g, '').length < 2)) return '';
  u.protocol = 'https:';
  if (host) { u.search = ''; u.hash = ''; }   // del profilo serve solo l'indirizzo, non i codici aggiunti da chi lo condivide
  return u.href;
}
const BIG = { k: 1e3, mila: 1e3, mil: 1e3, tsd: 1e3, m: 1e6, mln: 1e6, mio: 1e6, mi: 1e6 };
function count(s) {
  const m = /^(\d{1,3}(?:[.,' \u00a0\u202f’]\d{3})+|\d+(?:[.,]\d{1,2})?)\s*([a-z]{1,4})?\.?\s*\+?$/i.exec(String(s || '').trim());
  const big = m && m[2] ? BIG[m[2].toLowerCase()] : 0;
  if (!m || (m[2] && !big)) return NaN;
  if (big && !/[.,]\d{3}/.test(m[1])) return Math.round(Number(m[1].replace(',', '.')) * big);
  return /[.,]\d{1,2}$/.test(m[1]) ? NaN : Number(m[1].replace(/\D/g, '')) * (big || 1);
}
const line = (s) => String(s || '').replace(/\s+/g, ' ').trim();
function read() {
  const e = {}, w = (k, bad) => { if (bad) e[k] = msgOf(k); };
  const p = { name: line(F.name), surname: line(F.surname), email: F.email.trim(), country: F.country, langs: F.langs.slice(0, MAXL), profile: url(F.profile, PROFILE), followers: count(F.followers),
    video: F.video.trim() ? url(F.video) : null, idea: F.idea.trim(), lang: LANG, agree: F.agree === true, site: F.site };
  w('name', !p.name); w('surname', !p.surname); w('email', !MAIL.test(p.email) || p.email.length > 254); w('country', !p.country); w('langs', !p.langs.length);
  w('profile', !p.profile || p.profile.length > 300); w('followers', !(p.followers >= MINF && p.followers <= 5e8)); w('video', p.video === '' || (p.video || '').length > 500);
  w('idea', p.idea.length < 10 || p.idea.length > 1000); w('agree', !p.agree);
  return { p, e };
}
const msgOf = (k) => t('cr.e.' + k, V);
const FIELDS = ['name', 'surname', 'email', 'country', 'langs', 'profile', 'followers', 'video', 'idea', 'agree'];
function setErr(k, m) {
  if (m) err[k] = m; else delete err[k];
  const f = $(`.crf-f[data-f="${k}"]`), c = $('#crf-' + k), p = $('#crf-e-' + k);
  if (!f || !c || !p) return;
  f.classList.toggle('bad', !!m);
  p.hidden = !m; p.textContent = m || '';
  if (m) { c.setAttribute('aria-invalid', 'true'); c.setAttribute('aria-describedby', p.id); } else { c.removeAttribute('aria-invalid'); c.removeAttribute('aria-describedby'); }
}
const setFail = (m) => { fail = m; const x = $('.crf-m'); if (x) x.textContent = m; };
// il campo appena sistemato torna a posto subito, senza ripremere Invia
function recheck(k) {
  if (!err[k]) return;
  if (!read().e[k]) setErr(k, '');
  if (!Object.keys(err).length) setFail('');
}
function firstBad() {
  const k = FIELDS.find((x) => err[x]), c = k && $('#crf-' + k);
  if (!c) return;
  c.focus({ preventScroll: true });
  c.closest('.crf-f').scrollIntoView({ block: 'center', behavior: RM() ? 'auto' : 'smooth' });
}
function setBusy(v) {
  busy = v;
  const f = $('.crf'), b = $('.crf .crp-go');
  if (!f || !b) return;
  for (const [x, a] of [[f, 'aria-busy'], [b, 'aria-disabled']]) { if (v) x.setAttribute(a, 'true'); else x.removeAttribute(a); }   // non disabled: il pulsante perderebbe il fuoco
  b.style.minWidth = v ? b.offsetWidth + 'px' : '';   // «Invio in corso» è più corto: il pulsante resta largo uguale
  b.innerHTML = sendIn();
}
const WAIT = 20000;
async function send() {
  if (busy) return;
  closePick(false);
  const { p, e } = read();
  FIELDS.forEach((k) => setErr(k, e[k] || ''));
  if (Object.keys(e).length) { setFail(t('cr.e.fix')); firstBad(); return; }
  setFail(''); setBusy(true);
  let code = '';
  try {
    const r = await Promise.race([pubTry('creator_apply', { p }), new Promise((_, no) => setTimeout(() => no(new Error('slow')), WAIT))]);
    if (!r || r.ok !== true) code = 'net';
  } catch (x) { code = (/\bcr_([a-z]+)\b/.exec(x.msg || '') || [])[1] || 'net'; }
  setBusy(false);
  if (!code) { sent = p.email; paintForm(true); return; }
  // un campo che il server non accetta si segna al suo posto; il resto sotto il pulsante
  if (FIELDS.includes(code)) { setErr(code, msgOf(code)); setFail(t('cr.e.fix')); firstBad(); } else setFail(msgOf(code === 'rate' || code === 'bad' ? code : 'net'));
}
// solo il riquadro del modulo: il resto della pagina resta com'è (i video non ripartono)
function paintForm(focus) {
  const b = $('#crp-fr');
  if (!b) return;
  b.innerHTML = sent ? doneHtml() : formHtml();
  $('#crp-ft').innerHTML = formTx();
  $('#crp-f').classList.toggle('done', !!sent);
  if (!focus) return;
  if (sent || !phone()) $(sent ? '.crf-ok h3' : '#crf-name', b).focus({ preventScroll: true });   // sul telefono si aprirebbe la tastiera sopra il modulo
  const mid = sent && !phone();   // sul telefono la conferma sta sotto il suo titolo, senza le foto in mezzo (creator.css): si vede tutto dall'inizio della sezione
  (mid ? $('.crf-ok', b) : $('#crp-f')).scrollIntoView({ block: mid ? 'center' : 'start', behavior: RM() ? 'auto' : 'smooth' });
}

// ------------------------------------------------------------ paese (uno) e lingue (fino a 6): elenco nostro, si cerca scrivendo
const MAXL = 6;
const COUNTRIES = 'AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IM IN IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW';
const LANGUAGES = 'it en es fr de pt nl pl ro el ca eu gl sv da no fi is et lv lt cs sk sl hr sr bs mk sq bg hu ru uk be tr ar he fa ur hi bn pa gu ta te ml kn mr ne si th vi id ms tl zh ja ko ka hy az kk uz mn km lo my sw am ha yo ig zu xh af so rw mg eo la ga cy mt lb';
const plain = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const namer = (loc, type) => { let d = null; try { d = new Intl.DisplayNames([loc], { type }); } catch (e) { /* browser vecchio: resta il codice */ } return (c) => { try { return (d && d.of(c)) || c; } catch (e) { return c; } }; };
const LIST = {};
function listOf(k) {
  if (LIST[k]) return LIST[k];
  const type = k === 'country' ? 'region' : 'language', here = namer(LOCALE, type), en = namer('en', type), mine = (navigator.languages || [navigator.language || '']).map(String);
  const up = (s) => s.charAt(0).toLocaleUpperCase(LOCALE) + s.slice(1);
  const all = (k === 'country' ? COUNTRIES : LANGUAGES).split(' ').map((v) => { const n = up(here(v)); return { v, n, q: plain(`${n} ${en(v)} ${v}`) }; }).sort((a, b) => a.n.localeCompare(b.n, LOCALE));
  // in cima i più probabili: il paese del browser, la lingua della pagina e quella del browser
  const first = k === 'country' ? mine.map((x) => (/-([A-Z]{2})\b/.exec(x) || [])[1]).filter(Boolean).slice(0, 1) : [...new Set([LANG, mine[0].slice(0, 2).toLowerCase(), 'en'])];
  const top = first.map((v) => all.find((o) => o.v === v)).filter(Boolean);
  LIST[k] = [...top, ...all.filter((o) => !top.includes(o))];
  LIST[k].top = top.length;
  return LIST[k];
}
const nameOf = (k, v) => (listOf(k).find((o) => o.v === v) || { n: v }).n;
const pickText = (k) => (k === 'country' ? (F.country ? nameOf(k, F.country) : '') : F.langs.map((v) => nameOf(k, v)).join(', '));
const isOn = (k, v) => (k === 'country' ? F.country === v : F.langs.includes(v));
let open = '', at = -1, shown = [];
function openPick(k, q = '') {
  if (busy) return;
  closePick(false);
  const b = $('#crf-' + k), c = b && b.parentElement;
  if (!c) return;
  const many = k === 'langs', label = many ? t('cr.l.langs') : t('cr.l.country');
  c.append(el('div', { class: 'crf-p', id: 'crf-p' }));
  $('#crf-p').innerHTML = `<div class="crf-q">${ic('search', 16)}<input type="text" id="crf-q" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="crf-o" aria-label="${esc(t('s.pop.search.a'))}" placeholder="${esc(t('nav.search_btn'))}" autocomplete="off" autocapitalize="none" spellcheck="false" value="${esc(q)}"></div>
    <div class="crf-o" id="crf-o" role="listbox" tabindex="-1" aria-label="${esc(label)}"${many ? ' aria-multiselectable="true"' : ''}></div><p class="crf-0" hidden>${esc(t('s.pop.none'))}</p>
    ${many ? `<div class="crf-pf"><span class="num" id="crf-pn"></span><button type="button" class="btn" data-cr="picked">${esc(t('cr.pick.ok'))}</button></div>` : ''}`;
  open = k;
  stepIn();
  b.setAttribute('aria-expanded', 'true'); b.setAttribute('aria-controls', 'crf-o');
  paintOpts();
  // col dito la tastiera non si apre da sola: prima si vede l'elenco
  (matchMedia('(pointer: coarse)').matches ? $('#crf-o') : $('#crf-q')).focus({ preventScroll: true });
  $('#crf-p').scrollIntoView({ block: 'nearest', behavior: RM() ? 'auto' : 'smooth' });
}
function closePick(back) {
  if (!open) return;
  const b = $('#crf-' + open), p = $('#crf-p');
  if (p) p.remove();
  recheck(open);
  open = ''; at = -1; shown = [];
  stepOut();
  if (!b) return;
  b.setAttribute('aria-expanded', 'false'); b.removeAttribute('aria-controls');
  if (back) b.focus({ preventScroll: true });
}
function paintOpts() {
  const q = plain($('#crf-q').value.trim()), box = $('#crf-o'), L = listOf(open), full = open === 'langs' && F.langs.length >= MAXL;
  shown = !q ? L : L.filter((o) => q.split(/\s+/).every((w) => o.q.includes(w))).sort((a, b) => (b.q.startsWith(q) ? 1 : 0) - (a.q.startsWith(q) ? 1 : 0));
  const sel = q ? 0 : Math.max(0, shown.findIndex((o) => isOn(open, o.v)));
  box.innerHTML = shown.map((o, i) => `<div class="crf-i${!q && i === L.top - 1 ? ' end' : ''}" role="option" id="crf-i-${i}" data-v="${o.v}" aria-selected="${isOn(open, o.v)}"${full && !isOn(open, o.v) ? ' aria-disabled="true"' : ''}><span>${esc(o.n)}</span>${ic('check', 15, 2.2)}</div>`).join('');
  $('.crf-0').hidden = !!shown.length;
  const n = $('#crf-pn');
  if (n) n.textContent = t('vp.of', { a: F.langs.length, b: MAXL });
  at = -1; goTo(shown.length ? sel : -1);
}
function goTo(i) {
  const box = $('#crf-o'), old = $('.crf-i.on', box);
  if (old) old.classList.remove('on');
  at = i;
  const x = i >= 0 ? $('#crf-i-' + i) : null;
  for (const c of [$('#crf-q'), box]) { if (x) c.setAttribute('aria-activedescendant', x.id); else c.removeAttribute('aria-activedescendant'); }
  if (!x) return;
  x.classList.add('on');
  if (x.offsetTop < box.scrollTop) box.scrollTop = x.offsetTop; else if (x.offsetTop + x.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = x.offsetTop + x.offsetHeight - box.clientHeight;
}
function choose(v) {
  const k = open;
  if (k === 'country') { F.country = v; } else {
    if (!F.langs.includes(v) && F.langs.length >= MAXL) return;
    F.langs = F.langs.includes(v) ? F.langs.filter((x) => x !== v) : [...F.langs, v];
  }
  $('#crf-' + k).innerHTML = pickIn(k);
  recheck(k);
  if (k === 'country') { closePick(true); return; }
  const y = $('#crf-o').scrollTop, i = at;
  paintOpts(); goTo(i); $('#crf-o').scrollTop = y;
  if (document.activeElement === $('#crf-q')) $('#crf-q').select();   // si scrive subito la lingua dopo
}
function pickKey(e) {
  const n = shown.length;
  e.stopPropagation();   // non arrivano alla pagina: lì 1–9 aprono gli strumenti
  if (e.key === 'Escape') { e.preventDefault(); closePick(true); return; }
  if (e.key === 'Tab') { closePick(true); return; }   // il fuoco riparte dal campo e il tasto Tab va avanti da lì
  if (e.target.closest('.crf-pf')) return;
  if (e.key === 'Enter') { e.preventDefault(); if (at >= 0 && shown[at]) choose(shown[at].v); return; }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (n) goTo((at + (e.key === 'ArrowDown' ? 1 : -1) + n) % n); return; }
  if (e.key === ' ' && e.target.id === 'crf-o') { e.preventDefault(); if (at >= 0) choose(shown[at].v); return; }
  if (e.key.length === 1 && e.target.id === 'crf-o' && !e.ctrlKey && !e.metaKey && !e.altKey) $('#crf-q').focus({ preventScroll: true });   // si scrive: si cerca
}

// ------------------------------------------------------------ il corto, nella finestra col nostro lettore (senza audio)
function openShort() {
  let m = $('#crv');
  if (!m) {
    m = el('div', { class: 'modal crv-m', id: 'crv', hidden: true });
    m.innerHTML = `<div class="m-bg" data-close></div><div class="crv" role="dialog" aria-modal="true" aria-label="${esc(t('cr.title'))}"><div class="crv-v"></div><button type="button" class="crv-x" data-close aria-label="${esc(t('a11y.close'))}">${ic('x', 18, 2)}</button></div>`;
    document.body.append(m);
    document.addEventListener('keydown', (e) => { if (!m.hidden && !m.classList.contains('out')) playerKey(m, e); });
  }
  $('.crv-v', m).innerHTML = playerHtml(cdn(`${DIR}corto.mp4`), { poster: `${DIR}corto.jpg`, loop: false });
  const b = $('[data-cr="short"]');
  if (b) b.focus({ preventScroll: true });   // Safari non dà il fuoco al pulsante cliccato: così chiudendo si torna lì
  openModal('crv');
  const p = mountPlayer(m);
  p.video.muted = true;
  p.video.play().catch(() => {});
}

// ------------------------------------------------------------ dopo il disegno: ascoltatori solo sulla pagina, se ne vanno con lei
let drawn = 0;
export function afterPaint(r) {
  open = ''; at = -1; shown = [];
  const root = $('.crp');
  if (r !== 'creator' || !root) return;
  root.addEventListener('click', onClick);
  if (AREA.mine()) { AREA.wire(root); if (Date.now() - drawn > 5000) AREA.refresh(); drawn = Date.now(); } else {
    AREA.load((yes) => { const x = $('.crp'); if (yes && x) { drawn = Date.now(); repaint('center'); } else if (x) x.classList.remove('ask'); });
    root.classList.toggle('ask', AREA.asking());
    if (AREA.asking()) setTimeout(() => root.classList.remove('ask'), 900);
  }
  root.addEventListener('input', onInput);
  root.addEventListener('change', onInput);
  root.addEventListener('focusout', onBlur);
  root.addEventListener('keydown', onKey);
  root.addEventListener('submit', (e) => { e.preventDefault(); send(); });
  // le firme dell'altro colore pronte prima di sceglierle, così il cambio è immediato
  setTimeout(() => { if (root.isConnected) for (const s of SIGS) new Image().src = sigSrc(s, ink === 'white' ? 'black' : 'white'); }, 1500);
}
function toForm() {
  $('#crp-f').scrollIntoView({ block: 'start', behavior: RM() ? 'auto' : 'smooth' });
  const f = $('#crf-name');
  if (f && !phone()) f.focus({ preventScroll: true });   // sul telefono aprirebbe la tastiera sopra il modulo
}
function onClick(e) {
  const o = e.target.closest('.crf-i');
  if (o) { at = shown.findIndex((x) => x.v === o.dataset.v); choose(o.dataset.v); return; }
  const s = e.target.closest('.crf-s');
  if (s) { const k = s.id.slice(4); if (open === k) closePick(true); else openPick(k); return; }
  const b = e.target.closest('[data-cr]');
  if (!b) return;
  const { cr, v } = b.dataset;
  if (cr === 'form') toForm();
  else if (cr === 'short') openShort();
  else if (cr === 'sig' && SIGS.includes(v)) { sig = v; paintSig(); }
  else if (cr === 'ink' && INKS.includes(v)) { ink = v; paintSig(); }
  else if (cr === 'picked') closePick(true);
  else if (cr === 'again') { sent = ''; paintForm(true); }
}
// firma scelta: subito sui tre video, sulle quattro tessere e nei due file da scaricare
function paintSig() {
  $('.crs').className = 'crs ' + ink;
  $('.crp-vs').className = 'crp-vs ' + ink;
  $$('.crs-c').forEach((b) => { b.setAttribute('aria-pressed', String(b.dataset.v === sig)); $('img', b).src = sigSrc(b.dataset.v); });
  $$('.crs-d').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === ink)));
  $$('.crp-m').forEach((i) => { i.dataset.s = sig; i.src = sigSrc(); });
  $('.crs-n').textContent = sigName(sig);
  $$('.crs-f').forEach((a) => { a.href = sigSrc(sig, ink, a.dataset.x); a.download = `noonframe-${sig}-${ink}.${a.dataset.x}`; });
}
function onInput(e) {
  const x = e.target, k = x.name;
  if (x.id === 'crf-q') { if (e.type === 'input') paintOpts(); return; }
  if (!(k in F)) return;
  F[k] = x.type === 'checkbox' ? x.checked : x.value;
  recheck(k);
}
// uscendo da un campo scritto male lo si dice subito; un campo vuoto si segna solo premendo Invia
// Se si esce con un clic o un tocco si aspetta che sia finito: l'errore sposterebbe il pulsante sotto il dito e il clic andrebbe perso.
let down = false, tap = 0;
const touching = () => down || Date.now() - tap < 400;
function onBlur(e) {
  const x = e.target, k = x.name, to = e.relatedTarget;
  if (open && !touching() && to && !to.closest('.crf-f[data-f="' + open + '"]')) closePick(false);   // coi clic ci pensa pointerdown (Safari non dà il fuoco ai pulsanti)
  if (!(k in F) || x.type === 'checkbox' || k === 'site' || !String(F[k]).trim()) return;
  if (k === 'followers') { const n = count(F.followers); if (n > 0) { F.followers = nfmt(n); x.value = F.followers; } }   // «12k» diventa 12.000: si vede cosa abbiamo capito
  const check = () => {
    if (down) { setTimeout(check, 60); return; }
    if (document.activeElement && document.activeElement.id === 'crf-' + k) return;   // è già tornato nel campo
    const m = read().e[k] || '';
    if (!m || k !== 'idea') setErr(k, m);
  };
  if (touching()) setTimeout(check, 120); else check();
}
function onKey(e) {
  if (open && e.target.closest('#crf-p')) { pickKey(e); return; }
  const f = e.target.closest('input.crf-in');
  if (f && e.key === 'Enter' && !e.isComposing) {   // Invio porta al campo dopo (come «Avanti» sulla tastiera del telefono): non manda un modulo a metà
    e.preventDefault();
    const all = $$('input.crf-in, .crf-s, textarea.crf-in', $('#crp-fr')), n = all[all.indexOf(f) + 1];
    if (n) n.focus();
    return;
  }
  const s = e.target.closest('.crf-s');
  if (!s) return;
  if (open && e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closePick(true); return; }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openPick(s.id.slice(4)); return; }
  if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); e.stopPropagation(); openPick(s.id.slice(4), e.key); const q = $('#crf-q'); q.focus({ preventScroll: true }); q.setSelectionRange(1, 1); }
}

export function init() {
  document.addEventListener('pointerdown', (e) => { down = true; if (open && !e.target.closest('.crf-f[data-f="' + open + '"]')) closePick(false); }, true);
  for (const x of ['pointerup', 'pointercancel']) document.addEventListener(x, () => { down = false; tap = Date.now(); }, true);
  backShuts([() => !!$('#crf-p'), () => closePick(true)]);
  REF.init();
}

// ------------------------------------------------------------ tracciati (scritte e pennellate nostre; «Program» viene da un carattere OFL)
// a, b, c = CREATOR, Program, la riga sotto; r, rm = cerchio e la sua linea centrale (lo fa disegnare); u = due righe; k = spunta
const W = {
  vb: '-8 -6 1016 400',
  a: 'M731.4 162.9Q715 153.8 706.6 134.7Q698.1 115.6 698.1 86.1Q698.1 56.5 706.6 37.4Q715 18.4 731.4 9.3Q747.9 0.1 771.9 0.1Q796.1 0.1 812.6 9.3Q829.1 18.4 837.5 37.4Q845.9 56.5 845.9 86.1Q845.9 115.6 837.5 134.7Q829.1 153.8 812.6 162.9Q796.1 172.1 771.9 172.1Q747.9 172.1 731.4 162.9ZM153.1 3L234 3Q252.6 3 264 10.1Q275.3 17.2 280.5 29.1Q285.7 40.9 285.7 55Q285.7 69.4 280.8 81.3Q275.8 93.3 265.5 101.3L290.6 169.2L238.2 169.2L220.2 113.4L201.6 113.4L201.6 169.2L153.1 169.2L153.1 3ZM943.5 3Q962.1 3 973.4 10.1Q984.8 17.2 990 29.1Q995.2 40.9 995.2 55Q995.2 69.4 990.2 81.3Q985.3 93.3 974.9 101.3L1000 169.2L947.6 169.2L929.6 113.4L911.1 113.4L911.1 169.2L862.5 169.2L862.5 3L943.5 3ZM471.5 3L533.4 3L579.6 169.2L528.3 169.2L523.2 145.2L480.1 145.2L475.1 169.2L425.4 169.2L471.5 3ZM300.7 3L419 3L419 42L349.3 42L349.3 65.8L408.2 65.8L408.2 104L349.3 104L349.3 130.2L420.4 130.2L420.4 169.2L300.7 169.2L300.7 3ZM31.5 162.6Q15.6 153.2 7.8 134.1Q0 115 0 86Q0 42.6 18.2 21.3Q36.5 0 72.1 0Q92.3 0 106.8 7.5Q121.3 14.9 129.1 30.7Q136.9 46.5 136.9 71.4L90.4 71.4Q90.4 61.1 88.5 53.8Q86.6 46.6 82.3 42.8Q78 39 70.7 39Q62.5 39 57.9 43Q53.2 47.1 51.4 54.8Q49.5 62.4 49.5 73.3L49.5 98.9Q49.5 109.9 51.5 117.5Q53.5 125.2 58.1 129.2Q62.7 133.2 70.6 133.2Q78.3 133.2 82.9 129.6Q87.5 126 89.6 118.9Q91.7 111.8 91.7 101.8L136.9 101.8Q136.9 125.9 129.3 141.4Q121.8 157 107.2 164.5Q92.6 172.1 71.6 172.1Q47.4 172.1 31.5 162.6ZM605.7 43.2L563 43.2L563 3L696.4 3L696.4 43.2L654.2 43.2L654.2 169.2L605.7 169.2L605.7 43.2ZM783.4 130.8Q788 128.3 790.9 123.8Q793.8 119.3 795.1 113Q796.4 106.6 796.4 98.9L796.4 73.3Q796.4 65.6 795.1 59.3Q793.8 53 790.9 48.4Q788 43.9 783.4 41.4Q778.7 39 771.9 39Q765.1 39 760.5 41.4Q755.8 43.9 753 48.4Q750.1 53 748.9 59.3Q747.6 65.6 747.6 73.3L747.6 98.9Q747.6 106.6 748.9 113Q750.1 119.3 753 123.8Q755.8 128.3 760.5 130.8Q765.1 133.2 771.9 133.2Q778.7 133.2 783.4 130.8ZM934.1 77.4Q940.2 77.4 943.2 71.9Q946.2 66.3 946.2 58.3Q946.2 53.1 944.8 49.1Q943.5 45 940.8 42.5Q938.2 40 934.1 40L911.1 40L911.1 77.4L934.1 77.4ZM224.7 77.4Q230.7 77.4 233.7 71.9Q236.7 66.3 236.7 58.3Q236.7 53.1 235.4 49.1Q234 45 231.4 42.5Q228.8 40 224.7 40L201.6 40L201.6 77.4L224.7 77.4ZM515.5 108.3L509 76.1Q508.4 73.6 507.7 69.8Q506.9 65.9 506.1 61.4Q505.3 56.9 504.4 52.4Q503.5 47.9 502.8 44.4L500.7 44.4Q500 48.9 498.9 54.5Q497.9 60.1 496.8 65.8Q495.6 71.5 494.5 76.1L488 108.3L515.5 108.3Z',
  b: 'M587.7 207.3Q579.9 203.4 577.2 199.1Q576.3 197.6 576.2 196.9Q575.5 192.5 578.2 190.6Q580.9 188.7 587.3 187.8Q589.8 187.4 602.7 191.6Q615.6 195.8 618.8 195.3Q622 194.9 627.5 192.1Q633 189.4 636.4 188.8Q639.9 188.3 641.7 189.6Q648.3 196.2 648.6 197.7Q648.8 199.3 647.5 200.5Q646.2 201.7 639.3 208.2Q632.5 214.7 626 221.3Q619.5 228 614 235.8Q608.6 243.7 609.3 247.9Q609.4 248.6 610.5 248.4Q621.7 246.7 676.5 194.8Q683.5 187.6 691.7 181.3Q705.4 170.6 716.5 168.9Q720.8 168.5 724.1 173.9Q726 171.4 727.7 171.1Q729.5 170.8 732.4 173.1Q733.7 173.2 735.2 174.2Q736.8 175.2 737.1 177.4Q737.4 179.7 734.7 182.8Q730.9 189.3 725.8 197.5Q720.7 205.8 718.5 209.4Q716.3 213 714 217.5Q710.1 225.1 710.3 229.4Q730.5 215.7 771.2 175.3Q773.5 169.9 775 167.4Q776.6 164.9 778.8 164.6Q781 164.3 784.2 166.4Q787.3 168.6 787.7 171.2Q788.1 173.9 786.8 177Q781.3 191.7 777.6 196.4Q777.1 197.1 777.2 197.7Q777.2 198.2 777.7 198.2L778.3 197.9L805 172.7Q815.2 163.3 817.4 162.9Q819.6 162.6 822.4 163.7Q825.2 164.7 825.4 166.5Q825.7 168.3 824.9 170.2L813.4 192.2Q811 196.1 811.1 196.6Q811.1 197 811.4 197L812.4 196.2Q837.3 173.1 846.1 164.3Q854.9 155.5 856.6 153.2Q859.4 150.5 861.5 150.2Q863.6 149.9 864.4 150.2L869.8 153.3Q872.2 154.1 872.5 155.8Q872.7 157.6 872 158.9Q861 175 854.4 184.7Q847.8 194.3 844.8 198.8Q840.1 206.6 839.4 211Q838 214.4 838.4 216.8Q838.7 218.8 841.3 218.4Q843.8 218.1 850.1 213.9Q856.4 209.8 864.9 202Q873.4 194.1 887.3 179.9Q901.2 165.6 911.7 155.6Q914 156.9 914.3 159.1Q914.6 161.3 912.9 163.4Q906.8 171.4 897.5 183.3Q888.1 195.3 868.4 216Q848.6 236.6 839.7 238Q822.6 240.5 819.9 222.3Q818.9 215.4 823.1 207.1L830.7 192.5Q831.7 190.3 831.7 190Q831.7 190 831.6 189.9Q831.5 189.8 830.5 191Q796.6 229 786.8 236.1Q785.1 237.5 782.5 237.9Q775.1 239 774.2 232.3Q773.8 230.1 774.7 228.2Q784.8 207.6 790.7 200.1L793.9 195.8Q794.3 195.2 794.2 194.8Q794.1 194.4 793.7 194.4Q793.3 194.5 792.5 195.5L771.5 217.7Q753.3 237 751.5 238.3Q749.8 239.6 748.2 239.8Q746.7 240.1 743.1 238.7Q739.4 237.3 739.1 234.8Q739 234.2 739.5 233Q754.2 210.9 762.1 195.5Q756.2 202.2 750.7 208.5Q744.6 215.4 736.7 224Q728.7 232.5 722.4 238.7Q707.1 253.5 702.9 254.1Q698.7 254.7 696.5 252.3Q694.3 249.9 693.3 243.1L692.9 228.6Q692.8 227.9 692.5 227.9Q692.2 228 691.4 229Q689 232.6 685.2 237.8Q681.5 243 671.8 252.3Q662.2 261.6 655.5 262.6Q654.4 262.5 652.6 262.2Q650.9 261.9 647.7 259.2Q644.6 256.5 643.7 250.7Q643.2 247.1 645.7 240.8Q641.2 245.3 636.5 249.8Q616.7 268.8 606.7 270.3Q591.1 272.6 588.8 257.1Q587.6 248.6 592 239.9Q596.5 231.2 612.8 215.1Q609 215.7 602.3 214.7Q595.5 213.8 593.3 211.4Q588.3 217.4 575.9 231.5Q572.9 234.5 567.6 235.3Q562.3 236.1 562 234.4Q561.8 232.7 564.9 229.3Q575.9 219 587.7 207.3ZM353.7 242.2Q345.9 238.4 343.2 234Q342.3 232.6 342.2 231.9Q341.5 227.5 344.2 225.6Q346.8 223.7 353.3 222.7Q355.7 222.4 368.6 226.6Q381.5 230.8 384.8 230.3Q388 229.8 393.5 227.1Q399 224.3 402.4 223.8Q405.9 223.3 407.6 224.6Q414.3 231.1 414.5 232.7Q414.8 234.2 413.5 235.5Q412.2 236.7 405.3 243.1Q398.4 249.6 391.9 256.3Q385.4 262.9 380 270.8Q374.6 278.6 375.2 282.9Q375.3 283.5 376.4 283.4Q385.5 282 422.8 248.1Q423.9 246.2 425.1 244.2Q439 221.3 463.1 207.9Q465.3 207.6 466.6 208.4Q467.8 209.3 468.7 209.2Q469.6 209.2 470.9 208Q472.2 206.8 474.7 206.3Q477.1 205.8 480.2 208.3Q484.2 210.7 484.8 214.9Q486.7 227.4 476.9 248.6Q483.1 247.7 495.2 238.1Q499.9 234.4 504.1 230.8Q510.8 222.3 520.5 214.1Q522.3 212.6 524.1 211.2L525 210.3Q525.1 210.3 525.2 210.4Q536.6 202.1 549.2 198.7Q558.6 199.3 561.9 203.4Q562.3 203.1 563.7 202.9Q565 202.7 568.6 204.8Q572.2 206.8 572.5 209Q572.8 211.1 571.2 213.1Q569.6 215.2 554.5 243.5Q539.4 271.7 534.3 282.3Q529.2 292.8 527.2 297.5Q525.1 302.3 518.5 314.6Q511.8 327 504.7 337.2Q497.6 347.5 486.9 357.6Q476.3 367.7 465.7 371.6Q461.1 372.3 456.1 371Q446.6 368.5 445.1 358.3Q443.2 345.4 464.7 324.4Q486.2 303.3 498 301.6Q499.8 301.3 499.9 302Q500 302.6 498 304.5Q480.8 320.5 467.4 338Q454 355.6 455 362.1Q455.1 362.9 456.5 362.7Q457.8 362.5 461.8 359Q471.3 349.8 487.9 326.9Q505.9 299.7 509.8 292.3Q516.7 279.2 526.8 264.8L530.5 259.4Q530.7 258.9 531.1 258.4Q531.5 257.9 532 256.7Q533.3 253.7 533.1 253.6Q533.1 253.6 533.1 253.6Q532.4 253.7 530.5 256.2Q528.6 258.8 525.1 263.3Q521.6 267.8 512.8 275.8Q504 283.8 498 284.7Q492 285.6 488 282.1Q484.1 278.6 483.4 274.1Q482.7 269.5 487.2 259.5Q488.3 257.1 489.5 254.5Q481.9 259.4 475.7 260.3Q474.4 260.5 471.6 260.5Q450.9 293.4 432.9 296.1Q420.6 296.1 416.5 289.9Q414.2 286.8 413.5 281.7Q412.9 278.1 413.3 274Q408.1 279.4 402.4 284.8Q382.7 303.8 372.7 305.3Q357.1 307.6 354.8 292.1Q353.5 283.6 358 274.9Q362.5 266.1 378.7 250.1Q375 250.6 368.2 249.7Q361.5 248.8 359.3 246.4Q354.3 252.4 341.9 266.5Q338.9 269.4 333.6 270.2Q328.2 271 328 269.4Q327.7 267.7 330.9 264.3Q341.8 254 353.7 242.2ZM343.2 174.3Q350.7 182.5 352.4 193.8Q354.1 205.1 342 221.9Q330 238.7 311.2 252.1Q292.4 265.5 277.4 267.7Q262.4 270 253.9 258.5Q223.3 315.6 220.1 327.2Q220.5 328.3 220.8 330.4Q221.1 332.5 218.7 332.8Q216.2 333.2 211.7 329.7Q207.2 326.2 206.1 318.6Q205.7 316.4 205.8 315Q205.6 300 237.9 251.1Q270.2 202.2 286 190.3Q289.3 188 291 187.7Q292.8 187.5 294.9 188.3Q296.9 189.1 297.2 190.7Q297.4 192.3 296.6 193.3Q282.6 213.1 279.8 217.4L257.9 252Q257.6 252.7 257.7 253.4Q257.9 255 259.9 254.7Q268.8 253.3 283.3 245.9Q297.7 238.6 311.5 228.7Q325.2 218.8 334.6 206.8Q343.9 194.8 342.6 186Q341.5 178.6 326.9 177.2Q312.4 175.7 296.3 178.1Q280.2 180.5 262.2 187.9Q244.2 195.2 231.3 203.9Q218.4 212.7 208.4 221.6Q198.4 230.5 193.5 236.7Q188.6 243 188.9 244.7Q189.1 246.4 190.7 246.1Q192.3 245.9 198.8 242.7Q219.9 232 239.4 216.4Q240.8 215.2 241.4 215.2Q242 215.1 242 215.6Q242.1 216.2 239.9 220.3Q237.7 224.4 233.5 230.3Q229.4 236.3 224.4 242Q219.3 247.8 212.6 252.3Q205.9 256.8 199.1 257.8Q192.4 258.8 185 254.4Q177.6 249.9 176.2 240.5Q174.8 231 182.5 218.5Q190.2 206 203.9 193.7Q217.6 181.5 239.3 171.2Q260.9 160.9 282.4 157.7Q304 154.5 325.4 162.2Q335.7 166.1 343.2 174.3ZM525.1 248.4Q538 236 548.1 224.1Q558.2 212.1 558 210.6Q557.9 210.1 557 210.2Q545.9 214.4 533.1 226.3Q520.3 238.2 512.8 248.7Q505.3 259.1 505.6 261.6Q505.7 262.2 506.6 262.1Q512.3 260.8 525.1 248.4ZM448.5 269.6Q457.5 258.7 457.4 255.1Q454.4 253.3 450.5 247.9Q446.7 242.4 446.4 242.5Q440.5 249.9 436.4 259.2Q430.1 274.7 430.9 280Q431.2 281.8 432.3 281.6Q439.4 280.5 448.5 269.6ZM683.9 223.8Q696 210.8 706.6 198.1L717.4 185.4Q718.1 184.4 718.1 184Q718 183.7 717.4 183.8Q708.9 185.1 696.8 196.7Q684.7 208.4 676.4 220.7Q668.1 233 668.7 236.7Q668.8 237.2 669.2 237.1Q671.9 236.7 683.9 223.8ZM464 228.2Q458 236.2 458.4 238.9Q458.5 239.5 460.1 241.3Q461.8 243.1 462.4 243Q466.2 242.5 469.6 232.6Q473 222.8 472.8 221.4Q472.6 219.9 472.2 220Q469.9 220.3 464 228.2Z',
  c: 'M292.9 386Q292.4 383.9 297.2 382.1Q302 380.3 312 375Q321.9 369.7 324 369Q326 368.3 332.7 367Q339.5 365.8 367.2 358.7Q394.8 351.7 403.6 350.3Q412.4 349 418.4 347.3Q424.3 345.6 433.8 343.4Q443.2 341.3 449.7 340.4Q456.3 339.5 462.8 337.9Q469.4 336.4 486.3 334.1Q503.3 331.7 510 330.6Q516.8 329.4 523.5 327.8Q530.3 326.3 537.3 325.2Q544.3 324.2 547.8 323.3Q551.3 322.4 565.9 320.6Q580.5 318.7 602.5 314.7Q624.4 310.7 635.5 309.7Q646.6 308.7 664.4 306.6Q682.2 304.5 699.3 301.7Q716.5 298.9 743.5 296Q770.5 293 784.1 292.2Q797.6 291.3 807.7 290.2Q817.8 289.1 832.1 288.4Q846.3 287.6 857.9 286.3Q869.5 284.9 885.4 283.9Q901.2 282.9 923 282.4Q944.7 282 959.7 281.1Q974.8 280.2 974.8 280.5L974.9 281.4Q974.9 281.9 963 283.3Q951.2 284.8 922.7 289.2Q894.3 293.6 867.2 296.6Q840.1 299.5 829.7 301.3Q819.3 303 795.9 306.3Q772.5 309.5 765.7 310.1Q759 310.7 752.4 312Q745.7 313.2 742.3 313.4Q739 313.6 728.9 315.3Q718.8 317 712 317.6Q705.1 318.1 694.9 319.8Q684.6 321.5 677.6 322.2Q670.6 322.9 656.4 325.8Q642.2 328.6 627.6 330.8Q613 333 609.3 333.9Q605.7 334.8 591.1 337.1Q576.4 339.5 555.2 343.9Q534 348.2 513.7 351.4Q493.4 354.5 480.1 357.3Q466.9 360.2 453.8 361.9Q440.7 363.6 419.6 367Q398.6 370.5 393.2 371.8Q387.8 373.1 380.1 374.2Q372.4 375.3 364.9 376.7Q357.5 378.2 350.4 380.1Q343.4 381.9 338.9 382.7Q334.4 383.5 328.2 385.1Q322 386.7 314.5 386.7Q306.9 386.6 302.4 386.9Q298 387.2 295.7 387.6Q293.4 388.1 292.9 386ZM462.6 384.9Q462.3 383.7 467.8 382.1Q473.2 380.5 486.1 375.8Q498.9 371.1 515.2 367.7Q531.6 364.3 551.7 359.2Q571.9 354.1 578.3 352.9Q584.6 351.8 593.4 349.6Q602.2 347.4 605.2 347.1Q608.2 346.8 614 345.4Q619.8 343.9 628.6 342.7Q637.5 341.4 640.4 340.7Q643.3 340 678.4 335.3Q713.5 330.6 742.1 327.6Q770.6 324.5 777.2 324Q783.8 323.4 807 322.4Q830.1 321.4 837.7 320.8Q845.2 320.2 845.3 320.4L845.3 320.9Q845.3 321.1 830.1 323.2Q814.9 325.2 799.7 327.6Q784.5 330.1 761.6 332.8Q738.6 335.6 715.2 339.6Q691.8 343.7 677.4 346.3Q662.9 348.9 654.2 350.8Q645.6 352.8 616.3 358.1Q587 363.3 580.7 364.9Q574.5 366.4 550.7 370.9Q526.9 375.3 514.1 378.5Q501.3 381.7 495.4 382.5Q489.5 383.4 479.7 384.1Q469.8 384.9 466.3 385.5Q462.9 386.1 462.6 384.9ZM703.7 308.3Q700 308.8 700 309Q700.1 309.4 776.6 300.8Q854.3 292.1 854.3 291.7Q854.3 291.7 851.1 291.9Q832.2 293.5 798.4 297Q764.6 300.4 744.4 302.8Q724.2 305.3 703.7 308.3ZM801.5 301Q878.2 292 890 290.8Q901.9 289.7 936.5 285.7Q952.3 283.9 952.2 283.8Q952.2 283.8 929.4 286.3Q887.7 290.9 856.6 293.9Q825.5 296.9 798.6 300.1Q771.7 303.4 748.3 306.7Q742.8 307.5 742.8 307.6Q742.8 307.9 801.5 301ZM632.3 313.9Q610.4 317.3 588.5 321.1Q582.7 322.1 582.7 322.2Q582.7 322.5 628.1 315.8Q689.6 306.8 706.7 304.3Q712.3 303.4 712.3 303.4Q712.3 303.2 689 306.1Q654.2 310.5 632.3 313.9ZM870.2 288.5Q863.8 289.1 863.9 289.2Q863.9 289.4 908.3 285.9Q917.5 285.2 927.5 284.4Q950 282.6 950 282.5Q950 282.4 934.2 283.4Q893.6 286.2 870.2 288.5ZM795.2 298.9Q776.6 301.1 776.6 301.1Q776.6 301.2 794.9 299.1Q831.7 295 858.9 292.6Q886 290.1 908.8 287.7Q915.9 287 915.9 286.9Q915.9 286.8 881.9 290Q832.3 294.6 795.2 298.9ZM866.5 289.7Q858.7 290.4 858.7 290.5Q858.7 290.7 907.1 286.6Q949.5 283 949.5 282.8Q949.5 282.8 934.3 283.9Q930.8 284.2 927.5 284.4Q920.3 285 910.7 285.7Q909.5 285.8 908.3 285.9Q884.5 287.9 866.5 289.7ZM644.2 319.1Q636 320.5 636 320.6Q636 320.8 671.7 315.6Q706.5 310.6 706.4 310.4Q706.4 310.2 697 311.4Q669.4 314.9 644.2 319.1ZM494.5 340.5Q485 342.2 485 342.3Q485 342.5 530.3 334.7Q573.1 327.4 573.1 327.2Q573.1 327.1 560.5 329.2Q524.7 334.9 494.5 340.5ZM549.9 334.5Q541.1 336.2 541.1 336.3Q541.1 336.4 550 335Q567.8 332.3 589.7 328.3Q600.6 326.4 600.6 326.3Q600.6 326.1 589.6 327.8Q567.6 331.2 549.9 334.5ZM656.5 346.7Q648.7 348.2 648.7 348.3Q648.7 348.4 679.6 343.1Q710.6 337.8 710.6 337.6Q710.6 337.5 702.9 338.7Q679.7 342.4 656.5 346.7ZM832.2 289.3Q825.9 290 825.9 290Q825.9 290.2 836 289.4Q854.1 288.1 869.8 286.5Q876.8 285.8 876.8 285.7Q876.8 285.6 866 286.4Q846.4 287.9 832.2 289.3ZM557.4 334.3Q549.1 335.8 549.1 335.8Q549.1 335.9 583.1 330.2Q616.7 324.6 616.6 324.5Q616.6 324.4 608 325.8Q582.3 329.8 557.4 334.3ZM778.9 329.7Q749 333.6 749 333.8Q749 333.8 758.4 332.7Q784.5 329.5 804.9 326.5Q811.2 325.5 811.2 325.5Q811.2 325.3 778.9 329.7ZM757.6 327Q748.5 328 748.5 328.1Q748.5 328.1 760.9 326.9Q784 324.7 809.3 323Q821.1 322.2 821.1 322.1Q821.1 322.1 805.9 323Q777.3 324.8 757.6 327ZM632.7 315.9Q628.2 316.7 628.2 316.7Q628.2 316.8 650.5 313.5Q671.4 310.5 671.4 310.4Q671.3 310.3 665.1 311.2Q647.3 313.5 632.7 315.9ZM945.8 282.1Q927.5 283.1 927.5 283.2Q927.5 283.2 933.8 283Q950.9 282.3 962.9 281.4Q966.4 281.1 966.3 281.1Q966.3 280.9 945.8 282.1ZM681.8 336.8Q677.2 337.5 677.2 337.5Q677.2 337.6 699.4 334.6Q720.2 331.8 720.2 331.7Q720.2 331.7 714 332.4Q696.3 334.6 681.8 336.8ZM717.5 337.7Q715 338.1 715 338.2Q715 338.3 730.1 336Q743.5 334 743.5 334Q743.5 333.9 738.8 334.5Q726.2 336.2 717.5 337.7Z',
  r: 'M23.1 59.7Q22.4 59.2 26.6 53.1Q30.8 47 32.8 44.9Q34.9 42.9 38.7 40.1Q42.4 37.3 50 33.3Q57.6 29.2 61 27.7Q64.4 26.2 71.8 23.7Q79.2 21.1 91.1 18.2Q103.1 15.3 113.5 14.1Q124 12.8 132.2 12.5Q140.5 12.3 146.6 12.5Q152.7 12.6 162.2 14Q171.7 15.3 180.2 17.5Q188.6 19.8 191.7 20.9Q194.7 22 198.8 24.1Q202.8 26.1 205.2 27.7Q207.5 29.3 211.4 32.7Q215.3 36.2 217.3 39.1Q219.3 42 220.2 44.1Q221.2 46.1 221.7 48.3Q222.2 50.4 222.4 53.7Q222.6 57 222.2 59.2Q221.8 61.5 219.9 65.8Q218 70.2 215.7 73.4Q213.5 76.6 210.4 79.6Q207.3 82.6 203.6 85.5Q199.8 88.3 197 90.1Q194.1 91.9 189.4 94.3Q184.6 96.8 177.5 99.7Q170.3 102.7 166.5 103.9Q162.6 105.2 154.4 107.2Q146.2 109.2 139.8 110.5Q133.4 111.7 126.8 112.3Q120.2 113 109.1 113.4Q98.1 113.8 87.4 113.2Q76.8 112.7 68.8 111.3Q60.8 109.9 55.3 108.5Q49.8 107.1 41.8 103.8Q33.8 100.6 31.1 99.1Q28.3 97.6 23.8 94.2Q19.3 90.8 16.8 87.9Q14.3 85 12.7 81.9Q11.1 78.8 10.2 75.5Q9.4 72.2 9.6 68.8Q9.8 65.4 10.4 63.1Q10.9 60.8 12.6 57.5Q14.4 54.2 15.9 51.9Q17.5 49.7 21.7 45.5Q26 41.2 30 38.2Q34.1 35.1 38.8 32.4Q43.6 29.7 52.9 25.8Q62.2 21.9 72.8 18.8Q83.3 15.7 97 13.5Q110.7 11.2 110.8 11.4Q110.8 11.6 97.2 14.3Q83.7 17 75.3 19.7Q66.9 22.3 57.6 26.4Q48.3 30.4 42 34Q35.7 37.7 33 39.6Q30.3 41.6 25.1 46.5Q19.8 51.5 17.7 54.7Q15.7 57.8 14.6 60.9Q13.4 64 13 67Q12.6 70 13 72.8Q13.4 75.7 14.6 78.5Q15.8 81.4 17.8 84.1Q19.8 86.7 23.7 90Q27.6 93.4 31.5 95.5Q35.3 97.7 39.7 99.6Q44.2 101.5 49.2 103.2Q54.2 104.8 63.7 106.6Q73.2 108.3 77.2 108.8Q81.3 109.2 89.7 109.6Q98.1 110 109 109.6Q119.8 109.1 132.6 107.3Q145.4 105.5 157.1 102Q168.8 98.5 175.8 95.8Q182.8 93 185.9 91.4Q188.9 89.8 195.5 85.4Q202.1 81 205.2 78.2Q208.2 75.5 210.6 72.6Q212.9 69.8 214.5 66.9Q216.1 64.1 216.7 62.2Q217.3 60.3 217.7 57.5Q218 54.8 217.6 52.1Q217.2 49.5 215.7 46.1Q214.1 42.6 212.9 41Q211.6 39.4 210.1 37.8Q208.5 36.2 205.5 34Q202.6 31.8 197.6 29.3Q192.7 26.8 189.8 25.7Q187 24.6 178.9 22.3Q170.8 20 159.6 18.6Q148.4 17.3 140.5 17.3Q132.5 17.3 126.3 17.6Q120.2 17.9 116.1 18.4Q112 18.9 106 19.9Q99.9 20.8 92.1 22.6Q84.2 24.3 76.8 26.6Q69.5 29 58.4 34.1Q47.4 39.2 40.3 44.3Q33.2 49.4 31.2 51.3Q29.3 53.2 26.6 56.7Q23.8 60.2 23.1 59.7ZM69.2 108.5Q77.1 109.7 69.3 108.4Q61.4 107.2 57.2 106.1Q53 105.1 61 106.8Q69.1 108.5 63.4 107.4Q57.7 106.2 52.5 104.7Q47.2 103.2 41.1 100.7Q35 98.2 31.2 96Q27.4 93.8 23.4 90.4Q19.4 87.1 17.4 84.4Q15.3 81.7 14.4 79.8Q13.4 77.8 12.9 75.9Q12.3 73.9 12.2 70.9Q12 67.9 12.4 65.9Q12.7 63.8 13.5 61.7Q14.2 59.6 16 56.5Q17.9 53.4 20.5 50.3Q23.2 47.2 27.9 43.2Q32.7 39.2 38.7 35.5Q44.7 31.8 51.9 28.4Q59 25.1 67 22.2Q75.1 19.2 81.7 17.4Q88.3 15.6 99.5 13.5Q110.8 11.4 99.5 13.5Q88.3 15.6 79.6 18Q70.8 20.5 61.2 24.3Q51.5 28.1 43.4 32.6Q35.4 37.1 30.2 41Q25.1 45 22.2 48.1Q19.3 51.1 16.6 55.3Q14 59.5 13.2 61.6Q12.5 63.7 12.1 65.8Q11.8 67.9 11.9 70.9Q12 74 12.6 76Q13.2 77.9 14.1 79.9Q15.1 81.8 17.1 84.6Q19.2 87.3 23.2 90.7Q27.2 94 31.1 96.2Q34.9 98.5 41 100.9Q47.1 103.4 54.3 105.3Q61.4 107.2 69.2 108.5ZM171.4 100.4Q180.6 97 171.4 100.3Q162.2 103.6 151.9 106.1Q141.7 108.6 130.9 110.1Q120 111.6 111.3 112Q102.5 112.5 91.8 112.1Q81.1 111.6 71.1 110.2Q61.1 108.7 52.3 106.1Q43.4 103.6 37.5 100.9Q31.5 98.2 37.4 101Q43.4 103.7 52.2 106.3Q61.1 108.8 71.1 110.3Q81.1 111.9 91.8 112.3Q102.5 112.7 111.3 112.3Q120.1 111.8 130.9 110.3Q141.7 108.8 152 106.3Q162.2 103.8 171.4 100.4ZM11.5 69.9Q11.5 72 11.6 68.9Q11.8 65.8 12.4 63.7Q13 61.6 15.2 57.3Q17.5 53.1 21.3 49Q25 44.9 27.4 42.9Q29.8 40.8 34 38Q38.2 35.1 46.7 30.7Q55.1 26.3 63 23.3Q70.8 20.3 79.5 17.9Q88.3 15.5 99.5 13.4Q110.8 11.3 99.5 13.4Q88.2 15.4 79.5 17.8Q70.7 20.2 62.9 23.2Q55 26.1 46.5 30.5Q38 34.8 33.8 37.7Q29.6 40.6 27.2 42.6Q24.8 44.7 21.1 48.8Q17.3 53 15.1 57.2Q12.8 61.5 12.1 64.7Q11.4 67.9 11.5 69.9ZM11.8 76.2Q12.4 78.2 11.7 75.1Q11 72 11 69.9Q11 67.8 11.8 64.6Q12.5 61.4 13.5 59.3Q14.4 57.1 16.6 53.9Q18.7 50.7 20.6 48.6Q22.5 46.5 24.7 44.5Q27 42.4 31 39.5Q35 36.5 43.1 32.1Q51.3 27.6 60.7 23.9Q70.2 20.2 79.2 17.8Q88.2 15.3 99.5 13.3Q110.7 11.2 97.1 13.8Q83.5 16.3 75 18.8Q66.5 21.3 58.9 24.4Q51.2 27.4 43 31.9Q34.9 36.3 32.1 38.3Q29.4 40.3 25.9 43.3Q22.3 46.4 20.5 48.5Q18.6 50.6 16.4 53.8Q14.3 57 13.3 59.2Q12.3 61.3 11.6 64.6Q10.9 67.8 11.1 71Q11.2 74.1 11.8 76.2ZM194 89Q201.1 84.6 194 89Q186.9 93.3 178.2 96.9Q169.6 100.6 159.8 103.5Q149.9 106.3 139.3 108.2Q128.7 110.1 117.8 111Q106.9 111.9 96.1 111.7Q85.3 111.5 75.2 110.2Q65 109 57.6 107.2Q50.3 105.4 57.6 107.2Q65 109 75.2 110.3Q85.3 111.6 96.1 111.8Q106.9 112 117.8 111.2Q128.7 110.3 139.4 108.4Q150 106.5 159.8 103.6Q169.6 100.7 178.3 97Q186.9 93.3 194 89ZM52.2 105.5Q57.5 107 52.2 105.5Q47 104 42.3 102.2Q37.6 100.3 33.4 98.1Q29.3 96 26 93.6Q22.6 91.1 19.9 88.5Q17.3 85.8 15.4 82.9Q13.6 80.1 12.6 77.1Q11.6 74.1 11.5 71Q11.3 67.9 12 64.7Q12.7 61.5 13.7 59.4Q14.6 57.2 16.8 54Q18.9 50.8 21.8 47.7Q24.8 44.6 28.5 41.6Q32.3 38.6 36.7 35.8Q41.1 33 46.2 30.3Q51.3 27.7 57 25.3Q62.6 23 57 25.3Q51.3 27.7 46.2 30.3Q41.1 32.9 36.7 35.7Q32.2 38.5 28.5 41.5Q24.7 44.5 21.8 47.7Q18.8 50.8 16.7 54Q14.5 57.2 13.6 59.3Q12.6 61.4 11.9 64.6Q11.2 67.8 11.3 71Q11.5 74.1 12.5 77.1Q13.5 80.2 15.3 83Q17.2 85.9 19.8 88.6Q22.5 91.2 25.9 93.7Q29.3 96.1 33.4 98.2Q37.5 100.4 42.2 102.2Q46.9 104.1 52.2 105.5ZM19.4 49.3Q16.7 52.5 19.4 49.4Q22.2 46.2 27 42.1Q31.9 38.1 36.4 35.3Q40.8 32.5 46 29.9Q51.1 27.3 56.8 24.9Q62.5 22.6 70.8 20Q79.1 17.4 83.7 16.3Q88.2 15.2 99 13.2Q109.7 11.3 98.9 13.2Q88.2 15.1 83.6 16.2Q79.1 17.2 70.8 19.9Q62.4 22.5 56.7 24.8Q51.1 27.1 45.9 29.7Q40.8 32.3 36.3 35.2Q31.8 38 27 42.1Q22.1 46.1 19.4 49.3ZM196.1 89Q201.7 85.5 194.5 89.8Q187.3 94.1 180.5 97.1Q173.6 100.2 166 102.7Q158.3 105.1 147.9 107.5Q137.5 109.8 145.9 108.1Q154.3 106.3 164 103.3Q173.6 100.3 182.1 96.4Q190.5 92.6 196.1 89Z',
  rm: 'M23.1 59.7L27.6 54Q32 48.2 39.2 42.9Q46.4 37.6 55.8 32.9Q65.3 28.3 76.4 24.7Q87.5 21.2 99.6 18.9Q111.7 16.6 124.1 15.7Q136.5 14.8 148.3 15.4Q160.2 16 170.9 18.1Q181.5 20.2 190.3 23.6Q199 27 205.4 31.6Q211.8 36.1 215.3 41.5Q218.9 47 219.4 52.9Q219.9 58.8 217.3 64.9Q214.7 71 209.1 76.8Q203.5 82.7 195.2 88Q186.9 93.2 176.3 97.5Q165.8 101.8 153.7 104.9Q141.6 108.1 128.6 109.7Q115.6 111.4 102.6 111.6Q89.5 111.7 77.3 110.3Q65 108.9 54.3 106Q43.6 103.1 35.2 98.9Q26.8 94.7 21.2 89.4Q15.6 84.1 13.3 78.1Q11 72 12.2 65.6Q13.3 59.2 17.9 52.9Q22.5 46.5 30.2 40.5Q37.9 34.6 48.3 29.5Q58.7 24.3 71.1 20.4Q83.5 16.4 97.1 13.8L110.7 11.2',
  u: 'M4 15Q3.9 14.4 8.9 12.6Q14 10.9 28.5 9Q43.1 7 47.8 6.8Q52.5 6.6 60 5.8Q67.5 5 87 4.7Q106.4 4.4 125.8 5Q145.1 5.7 170.5 5.3Q196 4.9 196 5.1Q196 5.3 178.2 7.3Q160.3 9.3 135.8 9.4Q111.4 9.4 104 10Q96.6 10.5 80.9 10.7Q65.2 11 45.1 12.7Q25 14.4 19.9 15.2Q14.7 16 9.4 15.8Q4.1 15.6 4 15ZM38 25Q37.9 24.5 43.5 23.1Q49.1 21.7 59.6 20.2Q70.1 18.7 83.1 17.5Q96.1 16.4 105.1 16.1Q114.2 15.8 130.8 16.1Q147.4 16.4 158.7 17.3Q170 18.2 170 18.5Q170 18.7 150 18.8Q130 18.9 106.1 20.4Q82.1 22 65.8 23.7Q49.6 25.5 43.8 25.5Q38.1 25.5 38 25ZM154.3 6.1Q133.4 6.1 126.1 6Q122.7 6 122.7 6Q122.7 6.1 127.3 6.3Q135.8 6.6 145.9 6.7Q156 6.8 165.6 6.4Q168.6 6.3 168.6 6.2Q168.6 6 154.3 6.1ZM81.3 18.8Q78.4 19.1 78.4 19.1Q78.4 19.2 89.4 18.4Q100.8 17.5 100.8 17.4Q100.7 17.4 98.1 17.5Q90 17.9 81.3 18.8ZM124.1 17.2Q121.6 17.2 121.6 17.3Q121.6 17.3 132.9 17.4Q143.8 17.5 143.8 17.4Q143.8 17.4 140.8 17.3Q132.1 17 124.1 17.2Z',
  k: 'M5 27Q6 25.9 7.2 26.8Q8.4 27.7 10.9 29Q13.3 30.2 14 30.9Q14.7 31.5 15.9 32.9Q17 34.2 19.2 37.6Q21.4 41.1 23.4 38.3Q25.4 35.6 26.5 33.3Q27.5 31 28.9 29Q30.4 27 34.8 22Q39.3 16.9 44.4 12.8Q49.5 8.7 54.6 6.1Q59.7 3.6 60 4Q60.3 4.4 59.6 5Q59 5.5 51.9 12Q44.8 18.5 41.3 23.1Q37.8 27.6 32.8 36Q27.7 44.3 26.1 46Q24.6 47.6 22.8 48Q21 48.4 20.1 48.2Q19.2 48 17.6 46.6Q15.9 45.2 15.1 44.2Q14.2 43.1 12.7 40.1Q11.2 37.1 10.3 36.3Q9.4 35.5 6.7 31.8Q4 28.1 5 27ZM35.9 23.1Q29.7 30.4 32.6 26.4Q35.5 22.5 39.2 18.6Q42.9 14.7 47 11.5Q51.1 8.3 55.1 6.2Q59.2 4.1 54.6 6.8Q50 9.4 46 12.6Q42 15.7 35.9 23.1ZM43.4 17.9Q39.2 22.1 42.7 18.2Q46.2 14.3 53.1 9.2Q60.1 4.1 53.8 8.8Q47.5 13.6 43.4 17.9ZM21.1 47Q19.7 46.9 21.2 47.1Q22.6 47.2 24.3 46Q26 44.8 29.9 38.1Q33.9 31.3 29.8 38Q25.8 44.7 24.2 45.9Q22.6 47.1 21.1 47Z',
};
