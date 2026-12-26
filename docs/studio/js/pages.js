// NoonFrame Studio · pagine della proposta 36: Home (Novità, «Cosa creiamo oggi?», Strumenti, Trend, Recenti), Trend, MCP,
// Libreria con i dettagli a destra, Account, Piani e crediti. Tutto dai dati veri: pannelli del pannello admin, listino,
// modelli e lavori dell'account. Niente schede finte: quello che non c'è non si mostra.
import { t, $, $$, nfmt, eur, dfmt, CFG, LANG, on, toast } from './core.js';
import { esc, ic, vid, LG, GOOGLE, mlogo, M, RM, phone, avHtml, DSC } from './ui.js';
import { D, isPaid, planOf, planLabel, upPlan, isTopPlan, salePlans, offerForPlan, bestPack } from './data.js';
import { signedIn, pub, rpc } from './session.js';
import { openAuth } from './modals.js';
import * as W from './work.js';
import { failMsg } from './gen.js';
import { S, WK, MODES, title, TOOL_IC, seg as segHtml, dd, glideAll, items, FILTERS, FILTER_K, inFilter, thumb, workCard, when, credLeft, planLeft, planPer, stateTxt, shortTitle, wave, arOf, runMedia } from './kit.js';
import * as TL from './tools.js';

let API = {};
export function init(api) {
  API = api;
  // lingua dalla pagina Account: si cambia aprendo la stessa pagina nell'altra lingua
  api.regDD((key) => (key === 'lang' ? { t: t('s.lang'), list: () => Object.keys(CFG.langs || {}).map((l) => ({ v: l, l: (CFG.langNames || {})[l] || l })), cur: () => CFG.lang, set: (v) => { const to = (CFG.langs || {})[v]; if (to && v !== CFG.lang) location.href = to + location.search + location.hash; } } : null));
  api.regDD((key) => (key === 'sort' ? { t: t('s.sort'), list: () => [{ v: 'new', l: t('s.sort.new') }, { v: 'old', l: t('s.sort.old') }], cur: () => S.lib.sort, set: (v) => { S.lib.sort = v === 'old' ? 'old' : 'new'; repaintLib(); } } : null));
  loadPanels();
  loadTrends();
  loadShowcase();
  loadCommunity();
  loadTools();
  on('session', () => { loadPanels(); CATS = null; loadMe(); });
  on('ob-done', () => loadMe());
  document.addEventListener('animationend', (e) => {
    if (e.animationName !== 'mgfill' || S.r !== 'mcp' || !S.mg || S.mg.p) return;
    mgStep((S.mg.s + 1) % MG()[S.mg.a].steps.length);
  });
}
const okLink = (u) => typeof u === 'string' && (/^https:\/\/[^\s<>"']+$/i.test(u) || /^mailto:[^\s<>"']+$/i.test(u));
const extLink = (u) => /^https:/i.test(u) && !u.startsWith(location.origin + '/');
const linkAttrs = (u) => `href="${esc(u)}"${extLink(u) ? ' target="_blank" rel="noopener"' : ''}`;
const arrows = () => `<button type="button" class="arw" data-scr="-1" aria-label="${esc(t('s.prev'))}" disabled>${ic('chevr', 16, 2).replace('<path', '<path transform="rotate(180 12 12)"')}</button><button type="button" class="arw" data-scr="1" aria-label="${esc(t('s.next'))}">${ic('chevr', 16, 2)}</button>`;

// ------------------------------------------------------------ pannelli delle Novità (dal pannello admin, nella lingua della pagina)
const PK = 'nf.studio.panels.' + LANG;
let PANELS = null;
try { const c = JSON.parse(localStorage.getItem(PK) || 'null'); if (Array.isArray(c)) PANELS = c; } catch (e) { /* niente */ }
async function loadPanels() {
  const list = await pub('studio_panels_get', { p_lang: LANG });
  if (!Array.isArray(list)) return;
  PANELS = list.filter((p) => p && typeof p.id === 'string' && p.text && typeof p.text === 'object');
  try { localStorage.setItem(PK, JSON.stringify(PANELS.filter((p) => !p.test))); } catch (e) { /* spazio pieno */ }
  if (S.r === 'home' && !S.win) paintNews();
}
const PMEDIA = { discord: 'n-discord', creators: 'creator', contest: 'contest', annuncio: 'hw-eroe' };
const PIC = { discord: () => DSC(14), creators: () => ic('people', 14), contest: () => ic('trend', 14), annuncio: () => ic('bell', 14) };
function panelLink(p) {
  if (okLink(p.link)) return p.link;
  if (p.kind === 'discord') return CFG.links.discord;
  if (p.kind === 'creators' && CFG.links.ugc) return CFG.links.ugc;
  return '';
}
function panelCard(p, big) {
  const T = p.text, k = p.kind === 'discord' ? 'com' : 'ugc', link = panelLink(p);
  const s = (x) => (typeof T[x] === 'string' ? T[x] : '');
  const when = [s('until'), s('date')].filter(Boolean).join(' ');
  const tt = s('title'), long = tt.length > 22;
  const inner = `<span class="nc nc-${k}"><span class="nc-m">${vid(PMEDIA[p.kind] || 'hw-drago', true)}</span><span class="nc-ov"></span>${p.test ? `<span class="nc-team">${esc(t('news.team'))}</span>` : ''}
    <span class="nc-tx">${s('chip') ? `<span class="nc-k">${(PIC[p.kind] || PIC.annuncio)()}${esc(s('chip'))}</span>` : ''}<span class="d ${long ? 'w' : ''}">${esc(tt)}</span>${when ? `<span class="nc-s">${esc(when)}</span>` : ''}
    ${s('cta') ? `<span class="nc-cta ${big ? '' : 'sm'}">${esc(s('cta'))}${ic(link && extLink(link) ? 'ext' : 'arrow', 14, 2)}</span>` : ''}</span></span>`;
  const aria = `aria-label="${esc([s('chip'), tt].filter(Boolean).join(': '))}"`;
  return link ? `<a class="nwi" ${linkAttrs(link)} ${aria}>${inner}</a>` : `<button type="button" class="nwi" data-act="soon" ${aria}>${inner}</button>`;
}
// la scheda che vende: il piano sopra il tuo (con lo sconto del primo mese se c'è), oppure la ricarica a chi ha già il più grande
// Il muro dietro: solo video fatti da noi con Studio, che girano (24 dic, Emanuele: «dovresti mettere i video che abbiamo generato noi,
// non questi attuali che sembrano davvero degli stock»). Tre colonne da quattro, ognuna ripetuta per lo scorrimento senza fine;
// girano solo i riquadri che si vedono (data-ap, vedi kit.js), gli altri restano sulla copertina.
const PROWALL = ['vt-anime', 'hw-ronin', 'gk-notte', 'mv-cavaliere-balla', 'mv-robot-balla', 'vt-eroe', 'hw-tram2', 'ed-hover', 'vt-isola', 'sw-androide', 'vt-neon', 'gk-giorno'];
function proCard() {
  const tile = (m) => `<video src="${M}${m}.mp4" poster="${M}${m}.jpg" muted loop playsinline data-ap preload="none" tabindex="-1"></video>`;
  const wall = `<span class="pm" aria-hidden="true">${[0, 1, 2].map((c) => { const im = PROWALL.slice(c * 4, c * 4 + 4).map(tile).join(''); return `<span class="pm-c">${im}${im}</span>`; }).join('')}</span>`;
  const up = upPlan();
  if (up) {
    const off = offerForPlan(up.id), price = off ? off.price : up.price;
    const tag = off && off.pct > 0 ? `<span class="pg pg-col" aria-hidden="true"><b>−${off.pct}%</b><i></i><small>${esc(t('s.first.m'))}</small></span>` : '';
    const aria = `${t('nav.up', { p: up.name })}: ${t('pay.credits', { n: nfmt(up.monthly) })}, ${eur(price)} ${off ? t('pay.first') : t('pay.per_month')}`;
    return `<button type="button" class="nwi" data-act="up" data-pick="${esc(up.id)}" aria-label="${esc(aria)}"><span class="nc nc-pro ${tag ? 'tg-1' : ''}">${wall}<span class="nc-ov"></span>${tag}
      <span class="nc-tx"><span class="nc-k">${ic('card', 14)}${esc(t('pop.plan', { p: up.name }))}</span><span class="d">${nfmt(up.monthly)} <i>${esc(t('s.cr.month'))}</i></span>${up.tagline ? `<span class="nc-s">${esc(up.tagline)}</span>` : ''}
      <span class="pr-r"><span class="nc-btn">${esc(t('nav.up', { p: up.name }))}${ic('arrow', 14, 2)}</span><span class="pr-p"><b>${esc(eur(price))}${off ? `<s>${esc(eur(up.price))}</s>` : ''}</b><small>${esc(off ? t('pay.first') : t('pay.per_month'))}</small></span></span></span></span></button>`;
  }
  const k = isTopPlan() ? bestPack() : null;
  if (!k) return '';
  return `<button type="button" class="nwi" data-act="topup" data-pick="${esc(k.id)}" aria-label="${esc(t('pop.topup') + ': ' + nfmt(k.credits) + ' ' + t('s.cr') + ', ' + eur(k.price))}"><span class="nc nc-pro">${wall}<span class="nc-ov"></span>
    <span class="nc-tx"><span class="nc-k">${ic('coin', 14)}${esc(t('pop.topup'))}</span><span class="d">+${nfmt(k.credits)} <i>${esc(t('s.cr'))}</i></span>
    <span class="pr-r"><span class="nc-btn">${esc(t('pop.get'))}${ic('arrow', 14, 2)}</span><span class="pr-p"><b>${esc(eur(k.price))}</b></span></span></span></span></button>`;
}
function newsHtml() {
  const ps = (PANELS || []).slice();
  const first = ps.find((p) => p.kind === 'discord') || ps[0];
  const rest = ps.filter((p) => p !== first);
  const cards = [];
  if (first) cards.push(panelCard(first, true));
  const pro = proCard();
  if (pro) cards.push(pro);
  rest.slice(0, 4 - cards.length).forEach((p) => cards.push(panelCard(p, false)));
  return cards.length ? `<section aria-labelledby="h-nw"><h2 class="sr" id="h-nw">${esc(t('news.label'))}</h2><div class="nw" id="nw" data-n="${cards.length}">${cards.join('')}</div></section>` : '';
}
function paintNews() { setBox($('#nwbox'), newsHtml()); }

// ------------------------------------------------------------ Trend (si riempie da solo dal pannello: finché è vuoto non si mostra)
const TRK = 'nf.studio.trends.' + LANG;
let TRENDS = null, trLoaded = false;
try { const c = JSON.parse(localStorage.getItem(TRK) || 'null'); if (Array.isArray(c)) TRENDS = c; } catch (e) { /* niente */ }
const MODE_TOOL = { t2v: 'crea', r2v: 'crea', t2i: 'foto', i2i: 'foto', tts: 'voce', music: 'musica', sfx: 'sfx', motion: 'muovi', recast: 'sostituisci', v2v: 'modifica' };
const SB_PUB = String(CFG.sb || '') + '/storage/v1/object/public/';
const okMedia = (u) => typeof u === 'string' && !!CFG.sb && u.startsWith(SB_PUB);
function cleanTrend(x) {
  if (!x || typeof x !== 'object' || typeof x.title !== 'string') return null;
  const tool = MODE_TOOL[x.mode] || (MODES.includes(x.tool) ? x.tool : 'crea');
  const cover = okMedia(x.cover) ? x.cover : '', poster = okMedia(x.poster) ? x.poster : '';
  if (!cover && !poster) return null;
  return { id: String(x.id || ''), title: x.title.slice(0, 80), tool, model: typeof x.model === 'string' ? x.model : '', params: x.params && typeof x.params === 'object' ? x.params : {}, prompt: typeof x.prompt === 'string' ? x.prompt.slice(0, 2000) : '', cover, poster, video: /\.(mp4|webm)(\?|$)/i.test(cover) };
}
async function loadTrends() {
  const list = await pub('studio_trends_get', { p_lang: LANG });
  trLoaded = true;
  TRENDS = Array.isArray(list) ? list.map(cleanTrend).filter(Boolean).slice(0, 30) : [];
  try { localStorage.setItem(TRK, JSON.stringify(TRENDS)); } catch (e) { /* niente */ }
  API.repaint && API.repaint('side');
  if (S.r === 'home' && !S.win) { const b = $('#trbox'); if (b) { b.innerHTML = trendRow(); $$('.tnr', b).forEach(syncArrows); } }
  if (S.r === 'trend' && !S.win) API.render(false);
}
export const hasTrends = () => !!(TRENDS && TRENDS.length);
export const trendsKnown = () => trLoaded;
// le anteprime piccole girano sempre anche loro, solo quando si vedono (data-ap, vedi kit.js)
const trMedia = (x, auto) => (x.video ? `<video src="${esc(x.cover)}"${x.poster ? ` poster="${esc(x.poster)}"` : ''} muted loop playsinline ${auto && !RM() ? 'autoplay preload="auto" data-ap' : `data-ap preload="${x.poster ? 'none' : 'metadata'}"`} aria-hidden="true"></video>` : `<img src="${esc(x.cover || x.poster)}" alt="" loading="lazy">`);
const TRF = ['tutti', 'video', 'foto', 'trasforma'];
const trIn = (x, f) => f === 'tutti' || (f === 'video' ? x.tool === 'crea' : f === 'foto' ? x.tool === 'foto' : W.TRANS.includes(x.tool));
function trendNum(x, n) {
  const i = TRENDS.indexOf(x);
  return `<button type="button" class="tn hv" data-trend="${i}" aria-label="${esc(n + '. ' + x.title + ', ' + t('s.tr.see'))}"><span class="tn-n" aria-hidden="true">${n}</span><span class="tn-c">${trMedia(x, false)}<span class="tn-t"><b>${esc(x.title)}</b><em>${ic(TOOL_IC[x.tool], 13)}${esc(title(x.tool))}${x.prompt ? `<i class="sep"></i>${esc(t('s.prompt'))}` : ''}</em></span></span></button>`;
}
function spotlight(x) {
  return `<button type="button" class="ts" data-trend="${TRENDS.indexOf(x)}" aria-label="${esc(t('s.tr.n1') + ': ' + x.title)}"><span class="ts-m">${trMedia(x, true)}</span><span class="ts-n" aria-hidden="true">1</span><span class="ts-in"><span class="ts-k">${ic('trend', 14, 2)}${esc(t('s.tr.n1'))}</span><span class="ts-d">${esc(x.title)}</span>${x.prompt ? `<span class="ts-q">“${esc(shortTitle(x.prompt, 140))}”</span>` : ''}<span class="ts-l">${ic(TOOL_IC[x.tool], 15)}${esc(title(x.tool))}</span><span class="ts-go">${esc(t('s.tr.redo'))}${ic('arrow', 15, 2.1)}</span></span></button>`;
}
function trendRow() {
  if (!hasTrends()) return '';
  return `<div class="sh"><h2>${esc(t('tr.trend.t'))}</h2><span class="sha"><a href="#trend">${esc(t('home.all'))}</a>${TRENDS.length > 4 ? arrows() : ''}</span></div><div class="tnr">${TRENDS.slice(0, 8).map((x, i) => trendNum(x, i + 1)).join('')}</div>`;
}
export function trendC() {
  if (!hasTrends()) return `<div class="lib0"><span class="lib0-i">${ic('trend', 26, 1.6)}</span><h2>${esc(t('s.tr.none'))}</h2><p>${esc(t('s.tr.none.s'))}</p><div class="lib0-a"><a class="btn" href="#home">${ic('home', 16)}${esc(t('nav.home'))}</a></div></div>`;
  const f = S.trf, list = TRENDS.filter((x) => trIn(x, f)), lab = { tutti: t('s.f.all'), video: t('nav.video'), foto: t('tr.t2i.short'), trasforma: t('tr.title') };
  return `<div class="ltop ttop"><div class="tabs" role="group" aria-label="${esc(t('s.filter'))}"><span class="ul" aria-hidden="true"></span>${TRF.map((k) => `<button type="button" data-trf="${k}" class="${f === k ? 'on' : ''}" aria-pressed="${f === k}">${esc(lab[k])}<span class="num">${TRENDS.filter((x) => trIn(x, k)).length}</span></button>`).join('')}</div></div>
    ${list.length ? spotlight(list[0]) : `<div class="empty">${esc(t('s.empty'))}</div>`}
    ${list.length > 1 ? `<div class="sh"><h2>${esc(t('s.tr.top'))}</h2><span class="sha">${list.length > 5 ? arrows() : ''}</span></div><div class="tnr">${list.slice(1).map((x, i) => trendNum(x, i + 2)).join('')}</div>` : ''}
    ${cmRow()}`;
}
function pvHtml(x) {
  const m = x.model ? W.mById(x.model) : null;
  const spec = [[t('s.tool'), title(x.tool)], ...(m ? [[t('s.model'), m.name]] : [])];
  return `<header class="win-h">${ic(TOOL_IC[x.tool], 22)}<div class="win-tt"><h2 id="winh">${esc(x.title)}</h2><small>${esc(title(x.tool))}${m ? ' · ' + esc(m.name) : ''}</small></div><button type="button" class="win-x" data-act="win-x" aria-label="${esc(t('a11y.close'))}">${ic('x', 16, 2)}</button></header>
    <div class="pv-b"><div class="pv-v">${trMedia(x, true)}</div><div class="pv-r">
      ${x.prompt ? `<span class="pv-k">${esc(t('s.prompt'))}<button type="button" class="btn pv-cp" data-act="pv-copy">${ic('copy', 14)}${esc(t('s.copy'))}</button></span><p class="pv-p">${esc(x.prompt)}</p>` : ''}
      <dl class="pv-s">${spec.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
      <div class="pv-f"><button type="button" class="go" data-act="pv-use"><span class="gl">${esc(t(x.cm && !x.prompt ? 'cm.try' : 's.tr.redo'))}</span>${ic('arrow', 15, 2.1)}</button></div>
    </div></div>`;
}
function useTrend(x) {
  const f = W.form(x.tool);
  if (x.prompt) f.prompt = x.prompt;
  if (x.model && W.toolModels(x.tool).some((m) => m.id === x.model)) W.setModel(x.tool, x.model);
  for (const [k, v] of Object.entries(x.params || {})) W.setParam(x.tool, k, v);
  W.saveSoon();
  API.closeWin(false);
  S.focusTa = true;
  API.go(x.tool);
}

// ------------------------------------------------------------ dalla community: video degli utenti che hanno lasciato acceso «Pubblico»
// (25 dic, Emanuele: «così possiamo ripubblicare i video… effetto catena»). Li mette online solo il pannello (Studio › Video della
// community), dopo averli guardati; public.studio_community_get restituisce niente finché «Mostra in Studio» è spento. Senza autore.
// Con «Proteggi la copia» il testo non arriva: si può solo provare lo stesso modello con le stesse impostazioni.
const CMK = 'nf.studio.cm.' + LANG;
let CM = [];
try { const c = JSON.parse(localStorage.getItem(CMK) || 'null'); if (Array.isArray(c)) CM = c.filter((x) => x && x.cm && x.name && okMedia(x.cover)); } catch (e) { /* niente */ }
const CM_TOOL = { video: 'crea', image: 'foto' };
const CM_VID = /[.](mp4|webm)([?]|$)/i;
function cleanCm(x) {
  if (!x || typeof x !== 'object' || !CM_TOOL[x.kind]) return null;
  const video = okMedia(x.video) ? x.video : '', poster = okMedia(x.poster) ? x.poster : '';
  const cover = x.kind === 'video' ? video : video || poster;
  if (!cover) return null;
  const name = typeof x.model_name === 'string' && x.model_name ? x.model_name.slice(0, 60) : typeof x.model === 'string' ? x.model.slice(0, 60) : '';
  return { cm: true, id: String(x.id || ''), title: t('cm.t'), name: name || t('cm.t'), tool: CM_TOOL[x.kind], model: typeof x.model === 'string' ? x.model : '', params: x.params && typeof x.params === 'object' ? x.params : {},
    prompt: typeof x.prompt === 'string' ? x.prompt.slice(0, 2000) : '', cover, poster, video: x.kind === 'video' && CM_VID.test(cover) };
}
async function loadCommunity() {
  const list = await pub('studio_community_get', { p_lang: LANG });
  if (!Array.isArray(list)) return;   // non ancora online o rete giù: resta quello di prima
  CM = list.map(cleanCm).filter(Boolean).slice(0, 24);
  try { localStorage.setItem(CMK, JSON.stringify(CM)); } catch (e) { /* spazio pieno */ }
  if (S.r === 'home' && !S.win) { const b = $('#cmbox'); if (b) { b.innerHTML = cmRow(); $$('.tnr', b).forEach(syncArrows); } }
  if (S.r === 'trend' && !S.win) API.render(false);
}
function cmCard(x, i) {
  return `<button type="button" class="cmc hv" data-cm="${i}" aria-label="${esc(x.name + ', ' + t('s.tr.see'))}">${trMedia(x, true)}<span class="cmc-t"><b>${esc(x.name)}</b><em>${ic(TOOL_IC[x.tool], 13)}${esc(title(x.tool))}${x.prompt ? `<i class="sep"></i>${esc(t('s.prompt'))}` : ''}</em></span></button>`;
}
function cmRow() {
  if (!CM.length) return '';
  return `<section class="cms"><div class="sh"><h2>${esc(t('cm.t'))}</h2><span class="sha">${CM.length > 4 ? arrows() : ''}</span></div><div class="tnr cmr">${CM.map(cmCard).join('')}</div></section>`;
}

// ------------------------------------------------------------ vetrina degli Strumenti: i modelli video più nuovi, ognuno con un video fatto da lui
// La riempie da sola la funzione trend (pannello admin › Trend di Studio › Vetrina). Finché è vuota restano le schede fisse.
const VTK = 'nf.studio.vt.' + LANG;
let VT = [];
try { const c = JSON.parse(localStorage.getItem(VTK) || 'null'); if (Array.isArray(c)) VT = c; } catch (e) { /* niente */ }
function cleanShow(x) {
  if (!x || typeof x !== 'object' || typeof x.model !== 'string' || x.mode !== 't2v') return null;
  const cover = okMedia(x.cover) ? x.cover : '', poster = okMedia(x.poster) ? x.poster : '';
  if (!cover) return null;
  return { id: String(x.id || ''), model: x.model.slice(0, 60), name: typeof x.name === 'string' ? x.name.slice(0, 60) : x.model, prompt: typeof x.prompt === 'string' ? x.prompt.slice(0, 600) : '',
    cover, poster, video: x.type !== 'image' && /\.(mp4|webm)(\?|$)/i.test(cover), fresh: x.fresh === true };
}
async function loadShowcase() {
  const list = await pub('studio_showcase_get', { p_lang: LANG });
  if (!Array.isArray(list)) return;   // non ancora online o rete giù: resta quello di prima
  VT = list.map(cleanShow).filter(Boolean).slice(0, 12);
  try { localStorage.setItem(VTK, JSON.stringify(VT)); } catch (e) { /* spazio pieno */ }
  if (S.r === 'home' && !S.win) paintTools();
}
// le schede piccole girano sempre, solo quando si vedono (data-ap, vedi kit.js); senza copertina, finché non partono (o con «meno
// movimento») mostrano il fotogramma a 1,5 secondi invece del primo, che spesso è scuro o ancora fermo (#t: anche Safari sull'iPhone
// lo carica con preload="metadata")
const vtMedia = (x, auto) => (x.video ? `<video src="${esc(x.cover)}${x.poster || (auto && !RM()) ? '' : '#t=1.5'}"${x.poster ? ` poster="${esc(x.poster)}"` : ''} muted loop playsinline ${auto && !RM() ? 'autoplay preload="auto" data-ap' : `data-ap preload="${x.poster ? 'none' : 'metadata'}"`} aria-hidden="true"></video>` : `<img class="bg" src="${esc(x.cover)}" alt="" loading="lazy">`);
// larghezze: righe piene da 3 schede; con 2 in più le ultime due a metà riga, con 1 in più le ultime quattro a metà (una sola: tutta la riga).
// Sul tablet (2 colonne) con un numero dispari l'ultima prende tutta la riga (vodd), così non resta un buco.
// La stessa regola riempie le righe delle schede fisse sotto la vetrina (rowCls): una scheda da sola prende tutta la riga.
function rowCls(i, n, big) {
  if (n === 1) return big ? 'mx6 mbig ' : 'mx6 ';
  const half = n % 3 === 2 ? i >= n - 2 : n % 3 === 1 ? i >= n - 4 : false;
  return (half ? 'mw ' : '') + (n % 2 && i === n - 1 ? 'vodd ' : '');
}

// Dal pannello (Trend di Studio › Vetrina, public.studio_tools_get): le schede fisse nascoste (`hide`, chiavi `hk` di tools() qui sotto), le
// parti blu dei titoli (`blue`: chiave della scheda, o 'm:<modello>' per la vetrina → posizioni delle parti di titleParts), l'ordine delle schede
// (`order`) e se seguire l'onboarding (`adapt`). Le stesse chiavi stanno in FIXED e ORDER_DEF di supabase/functions/trend/vetrina.ts.
// Una scheda nascosta sparisce solo dalla Home: il modello resta acceso nel resto di Studio.
const TK = 'nf.studio.tools';
const HKEYS = ['happywan', 'clipping', 'muovi', 'sostituisci', 'modifica-kling', 'modifica-grok', 'mcp'];
const BKEY = /^(happywan|clipping|muovi|sostituisci|modifica-kling|modifica-grok|mcp|m:[a-z0-9][a-z0-9._-]{0,63})$/;
// ordine (Emanuele, 24 dic: «vorrei poter decidere la posizione precisa di tutti i pannelli»): chiavi fisse, 'm:<modello>' per una scheda della
// vetrina e 'vetrina' = il posto delle schede della vetrina non elencate; vuoto = ORDER_DEF. Le prime due schede visibili sono le grandi in alto.
const ORDER_DEF = ['happywan', 'clipping', 'vetrina', 'muovi', 'sostituisci', 'modifica-kling', 'modifica-grok', 'mcp'];
// grafiche delle schede rifatte dal pannello (Trend di Studio › Vetrina › Grafica, `media`): per nome del file di Studio l'indirizzo pubblico
// nel bucket trend, cartella strumenti/, e la copertina. Stessi nomi e stessa regola degli indirizzi di public.studio_tools_get
// (migrazione 20261224040000_studio_strumenti_grafiche); mv-robot e sw-ritratto sono foto, gli altri video. Senza: i file di docs/studio/media.
const MKEYS = ['hw-ronin', 'mcp-ronin', 'mv-break', 'mv-robot-balla', 'mv-robot', 'sw-androide', 'sw-ritratto', 'ed-moto', 'ed-hover', 'gk-giorno', 'gk-notte'];
const MPIC = new Set(['mv-robot', 'sw-ritratto']);
const MURL = /^trend\/strumenti\/(?:[A-Za-z0-9_-]{1,64}\/){1,4}[A-Za-z0-9_-]{1,64}\.(mp4|jpg|jpeg|png|webp)$/;
const mExt = (u) => (typeof u === 'string' && okMedia(u) ? (MURL.exec(u.slice(SB_PUB.length)) || [])[1] || '' : '');
function cleanMedia(m) {
  const out = {};
  if (!m || typeof m !== 'object' || Array.isArray(m)) return out;
  for (const k of MKEYS) {
    const v = m[k];
    if (!v || typeof v !== 'object') continue;
    const e = mExt(v.src);
    if (!e || (MPIC.has(k) ? e === 'mp4' : e !== 'mp4')) continue;
    out[k] = MPIC.has(k) || !mExt(v.poster) || mExt(v.poster) === 'mp4' ? { src: v.src } : { src: v.src, poster: v.poster };
  }
  return out;
}
let MEDIA = {};
const tv = (name, auto) => vid(name, auto, MEDIA[name]);
const tp = (name) => esc(MEDIA[name] ? MEDIA[name].src : `${M}${name}.jpg`);
let HIDE = new Set(), BLUE = {}, ORDER = [], ADAPT = false;
function setTools(r) {
  const h = new Set((Array.isArray(r.hide) ? r.hide : []).filter((k) => HKEYS.includes(k)));
  const b = {};
  if (r.blue && typeof r.blue === 'object' && !Array.isArray(r.blue)) {
    for (const [k, a] of Object.entries(r.blue)) if (BKEY.test(k) && Array.isArray(a)) b[k] = a.filter((i) => Number.isInteger(i) && i >= 0 && i < 20);
  }
  const o = [...new Set((Array.isArray(r.order) ? r.order : []).filter((k) => typeof k === 'string' && (k === 'vetrina' || BKEY.test(k))))].slice(0, 40);
  const a = r.adapt === true;
  const md = cleanMedia(r.media);
  const same = h.size === HIDE.size && [...h].every((k) => HIDE.has(k)) && JSON.stringify(b) === JSON.stringify(BLUE) && o.join() === ORDER.join() && a === ADAPT && JSON.stringify(md) === JSON.stringify(MEDIA);
  HIDE = h; BLUE = b; ORDER = o; ADAPT = a; MEDIA = md;
  return same;
}
try { const c = JSON.parse(localStorage.getItem(TK) || 'null'); if (c && typeof c === 'object') setTools(c); } catch (e) { /* niente */ }
async function loadTools() {
  const r = await pub('studio_tools_get', {});
  if (!r || !Array.isArray(r.hide)) return;   // non ancora online o rete giù: resta quello di prima
  const same = setTools(r);
  try { localStorage.setItem(TK, JSON.stringify({ hide: [...HIDE], blue: BLUE, order: ORDER, adapt: ADAPT, media: MEDIA })); } catch (e) { /* spazio pieno */ }
  if (!same && S.r === 'home' && !S.win) paintTools();
  loadMe();
}
// Ordine secondo l'onboarding (`adapt`, Emanuele: «se un utente ha messo in onboarding che non vuole fare clipping glielo mettiamo in basso…
// viceversa se ha selezionato clipping»): public.studio_me_create dà solo cosa ha scelto chi è collegato nell'ultima risposta a «Cosa vuoi
// creare?» o «Cosa crei di più?» (video, foto, clip, audio). Si tiene solo in memoria, mai sul dispositivo. Prima le schede di quelle scelte,
// poi le altre, sempre nell'ordine del pannello. Le schede di Clipping sono «clip», MCP non ha una categoria, tutte le altre sono «video».
const CATK = ['video', 'foto', 'clip', 'audio'];
let CATS = null, catsBusy = false;
async function loadMe() {
  if (!ADAPT || !signedIn()) { if (CATS) { CATS = null; if (S.r === 'home' && !S.win) paintTools(); } return; }
  if (catsBusy) return;
  catsBusy = true;
  let c = null;
  try { const r = await rpc('studio_me_create', {}); c = new Set((r && Array.isArray(r.cats) ? r.cats : []).filter((x) => CATK.includes(x))); } catch (e) { /* non ancora online o rete giù: ordine del pannello */ }
  catsBusy = false;
  if (!c || !signedIn()) return;
  const same = CATS && CATS.size === c.size && [...c].every((x) => CATS.has(x));
  CATS = c;
  if (!same && S.r === 'home' && !S.win) paintTools();
}
const catOf = (o) => (o.hk === 'clipping' ? 'clip' : o.hk === 'mcp' ? '' : 'video');
// l'ordine finale delle schede visibili: posto nell'ordine del pannello (una scheda fissa che manca va in fondo, nell'ordine di sempre;
// una scheda della vetrina non elencata va al posto 'vetrina'), poi con l'onboarding prima le categorie scelte
function arrange(list) {
  const ord = ORDER.length ? ORDER : ORDER_DEF;
  const at = new Map(ord.map((k, i) => [k, i]));
  const slot = at.has('vetrina') ? at.get('vetrina') : ord.length;
  const out = list.map((o, j) => {
    const k = o.bk || o.hk;
    return { o, j, i: at.has(k) ? at.get(k) : o.vt ? slot : ord.length + 1 };
  }).sort((a, b) => a.i - b.i || a.j - b.j).map((x) => x.o);
  if (!ADAPT || !CATS || !CATS.size) return out;
  const yes = out.filter((o) => CATS.has(catOf(o)));
  return yes.length && yes.length < out.length ? [...yes, ...out.filter((o) => !CATS.has(catOf(o)))] : out;
}
// titoli bianco e blu (Emanuele, 23 dic: «un gioco di colori come fa pollo.ai… nel nostro caso blu e bianco»). Parti: parole separate da spazi,
// e una parola attaccata si divide dove ricomincia una maiuscola (HappyWan → Happy|Wan). Senza scelta dal pannello è blu l'ultima parte, se ce
// n'è più d'una. Stessa regola di titleParts in supabase/functions/trend/vetrina.ts e in trend.js del pannello.
function titleParts(s) {
  return String(s).trim().split(/\s+/).filter(Boolean).flatMap((w, i) => w.replace(/([a-z])([A-Z])/g, '$1\n$2').split('\n').map((x, j) => ({ x, sp: i > 0 && j === 0 })));
}
function titleHtml(s, pick) {
  const ps = titleParts(s), n = ps.length;
  const on = new Set(Array.isArray(pick) ? pick : n > 1 ? [n - 1] : []);
  return ps.map((o, i) => (o.sp ? ' ' : '') + (on.has(i) ? `<i>${esc(o.x)}</i>` : esc(o.x))).join('').replace(/<\/i>( ?)<i>/g, '$1');
}
function showcase(add) {
  const list = VT.filter((x) => x.model !== 'happywan').map((x) => ({ x, m: W.mById(x.model) })).filter((v) => v.m || !W.V.models);
  list.forEach(({ x, m }) => add({ k: 'crea', bk: 'm:' + x.model, vt: true, hv: true, go: 'crea', m, name: m ? m.name : x.name, sub: m ? TL.mDesc(m, 'crea') : '', tool: 'crea', model: x.model,
    fresh: !!x.fresh, card: (o) => vtMedia(x, o.big) }));
}

// ------------------------------------------------------------ Strumenti della Home: i modelli veri, col prezzo «da» del listino
const SWAP = '<svg class="i" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9h13l-3.5-3.5M19 15H6l3.5 3.5"/></svg>';
const CURSOR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3.5 19 12l-6.2 1.4L9.6 19.5Z" fill="#fff" stroke="#0A0D14" stroke-width="1.4" stroke-linejoin="round"/></svg>';
const LR = '<svg class="i" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 7-5 5 5 5M15 7l5 5-5 5"/></svg>';
function tools() {
  const top = [], mid = [], tail = [];
  const crea = W.mById('happywan') || W.toolModels('crea')[0];
  if (crea || !W.V.models) top.push({ hk: 'happywan', k: 'crea', go: 'crea', m: crea, name: crea ? crea.name : 'HappyWan', sub: crea ? TL.mDesc(crea, 'crea') : '', tool: 'crea',
    // video nuovo del 24 dic (Emanuele: «per il resto fai tutti video personalizzati»): un cyber-ronin sul tetto di una città al neon, fatto con HappyWan
    card: () => tv('hw-ronin', true), cc: 'dim' });
  top.push({ hk: 'clipping', k: 'clip', go: 'clip', name: t('s.clip'), sub: t('cl.hero'), clip: true,
    // il video di Emanuele (24 dic: «video da usare in home su clipping»): la live diventa le clip verticali coi sottotitoli
    card: () => vid('clipping', true), cc: 'mclip' });
  showcase((o) => mid.push(o));
  const tr = [
    // video nuovi del 24 dic (Emanuele: «per il resto fai tutti video personalizzati»), tutti fatti con i modelli di Studio:
    // Muovi = il ballerino e il robot samurai che fa gli stessi passi; Sostituisci = l'uomo nel vicolo diventa l'androide della foto (targhetta
    // corta, senza scritta, così non copre la faccia); Kling = la moto che diventa una moto volante, con la
    // tendina che scorre; Grok = il villaggio di giorno e di notte con la pioggia
    ['muovi', 'muovi', 'kling-mc-3', false, () => `<span class="mvs" data-sync aria-hidden="true">${tv('mv-break', true)}${tv('mv-robot-balla', true)}</span><span class="rf rs" aria-hidden="true"><img src="${tp('mv-robot')}" alt="">${ic('arrow', 13, 2)}</span>`],
    // Sostituisci: il risultato porta sempre la scritta «Generato con AI» in basso a sinistra (la mette il server); nella scheda non si vede
    // (Emanuele, 24 dic: «toglilo che è molto brutto»): con `mrecast` il video è più alto della scheda e la parte in basso con la scritta resta fuori
    ['sostituisci', 'sostituisci', 'recast', false, () => `${tv('sw-androide', true)}<span class="rf cp" aria-hidden="true"><img src="${tp('sw-ritratto')}" alt="">${SWAP}</span>`, 'mrecast'],
    ['modifica-kling', 'modifica', 'kling-o1-edit', false, () => `<span class="wp" data-sync aria-hidden="true">${tv('ed-moto', true)}${tv('ed-hover', true)}</span><span class="wl" aria-hidden="true"></span>`],
    ['modifica-grok', 'modifica', 'grok-edit', false, () => `<span class="wp st" data-sync aria-hidden="true">${tv('gk-giorno', true)}${tv('gk-notte', true)}</span><span class="spl" aria-hidden="true"><em>${LR}</em></span>`],
  ];
  for (const [hk, tool, id, hv, card, cc] of tr) {
    const m = W.mById(id);
    if (!m && W.V.models) continue;
    tail.push({ hk, hv, k: tool, go: tool, m, name: m ? m.name : id, sub: id === 'grok-edit' ? t('tr.m.grok_edit') : t(tool === 'muovi' ? 'tr.motion.h' : tool === 'sostituisci' ? 'tr.recast.h' : 'tr.v2v.h'), tool, card, model: id, ...(cc ? { cc } : {}) });
  }
  tail.push({ hk: 'mcp', k: 'mcp', go: 'mcp', name: 'MCP', sub: t('s.mcp.card'), mcp: true,
    // la clip di Emanuele (24 dic: «la nuova clip da mettere in home dove c'è mcp»): Claude, ChatGPT, Cursor e VS Code collegati a
    // NoonFrame, la chat che crea il video della balena e poi le clip. Come Clipping, la cura lui: niente grafica dal pannello
    card: () => vid('mcp', true), cc: 'mmcp' });
  // schede nascoste dal pannello fuori, poi l'ordine del pannello (e dell'onboarding): le prime due sono le grandi in alto, le altre a righe da
  // tre che si ricompongono senza buchi
  const L = arrange([...top, ...mid, ...tail].filter((o) => !HIDE.has(o.hk)));
  const big = L.slice(0, 2), rest = L.slice(2);
  big.forEach((o) => { o.big = true; o.cls = big.length === 1 ? 'mx6 mbig' : 'mw mbig'; });
  rest.forEach((o, i) => { o.big = false; o.cls = (rowCls(i, rest.length, false) + (o.hv ? 'hv' : '')).trim(); });
  return L;
}
function ptHtml(o) {
  if (o.clip) return C_PER() ? `<span class="pt"><b>${nfmt(C_PER())}<small>${esc(t('s.cr.hour'))}</small></b></span>` : '';
  const f = o.m ? W.fromPrice(o.m, o.tool) : null;
  if (!f) return '';
  return `<span class="pt"><b><small>${esc(t('s.from'))}</small>${nfmt(f.n)}<small>${esc(t('s.cr.s'))}</small></b></span>`;
}
let C_PER = () => 0;
export function setClipRate(fn) { C_PER = fn; }
function toolCard(o) {
  // solo il titolo grande (Emanuele, 24 dic: «deve rimanere solo il titolo grosso, togli tutti i sottotitoli»; la scheda MCP si chiama MCP).
  // La frase resta solo per chi usa un lettore di schermo, insieme allo strumento: sulla scheda niente targhetta né sottotitolo
  // Le due schede grandi in alto hanno sopra il titolo una pennellata blu (Emanuele, 24 dic: «una cosa dinamica… tipo un nuovo modello»,
  // «non quelle targhette, qualcosa di più bello… effetto pennello»): «Nuovo modello» per i modelli entrati da poco, altrimenti «In evidenza»
  const brt = o.big ? t(o.fresh ? 'home.brnew' : 'home.brfeat') : '';
  const lbl = (brt ? brt + ': ' : '') + (o.mcp ? 'MCP' : title(o.k) + ', ' + o.name) + (o.sub ? ': ' + o.sub : '');
  const brl = brt ? `<span class="brl" data-rv aria-hidden="true"><span class="brl-p"></span><span class="brl-t">${esc(brt)}</span></span>` : '';
  const tx = `<span class="mx-tx">${brl}<span class="d">${titleHtml(o.name, BLUE[o.bk || o.hk])}</span></span>`;
  return `<a class="mxi ${o.cls}" href="#${o.go}" ${o.model ? `data-model="${esc(o.model)}"` : ''} data-mk="${esc(o.k)}" aria-label="${esc(lbl)}"><span class="mxc ${o.cc || ''}"><span class="mx-ov"></span>${o.card(o)}${ptHtml(o)}${tx}</span></a>`;
}

// ------------------------------------------------------------ Recenti
// una riga sola: stessa altezza, ogni anteprima nel suo formato vero (rowFit in kit.js sceglie quante ne stanno);
// sul telefono una striscia da scorrere. Sulle foto niente misure in pixel, sui video la durata. I lavori in corso come
// nella Libreria (rotellina e tempo, senza scritte sotto), quelli non riusciti solo nella Libreria e nella pagina dello strumento.
function recentCard(w) {
  const run = w.state === 'run', bad = w.state === 'bad', a = arOf(w).toFixed(4);
  const media = run ? runMedia(w) : w.kind === 'audio' ? thumb(w, 16) : w.poster || w.kind === 'image' || !w.url ? thumb(w, 16).replace('<img ', '<img class="rb-im" ') : `<video src="${esc(w.url)}#t=0.1" muted loop playsinline data-ap preload="metadata" aria-hidden="true"></video>`;
  return `<button type="button" class="rb-c ${run ? 'run' : ''} ${bad ? 'bad' : ''}" style="--ar:${a}" data-ar="${a}" data-sel="${esc(w.id)}" aria-label="${esc(w.title + ', ' + (run || bad ? stateTxt(w) : title(w.tool)))}">${media}${w.dur && w.kind !== 'image' ? `<span class="rb-d num">${esc(w.dur)}</span>` : ''}${run ? '<i class="rb-bar"></i>' : `<span class="rb-t"><b>${esc(w.title)}</b><small>${bad ? esc(stateTxt(w)) : `${esc(title(w.tool))} · ${esc(when(w.created))}`}</small></span>`}</button>`;
}
function recentHtml() {
  const list = signedIn() ? items().filter((w) => w.state !== 'bad').slice(0, 10) : [];
  // nel riquadro con la luce blu in alto, come Strumenti (Emanuele, 24 dic); senza lavori niente riquadro
  return list.length ? `<section class="hbox" aria-labelledby="rch"><div class="sh"><h2 id="rch">${esc(t('s.recent'))}</h2><a href="#libreria">${esc(t('nav.library'))}</a></div><div class="rb" data-row>${list.map(recentCard).join('')}</div></section>` : '';
}
// Strumenti e Recenti si ridisegnano solo se è cambiato qualcosa: altrimenti i video che girano ripartirebbero da capo a ogni
// aggiornamento dei dati (crediti, lavori, modelli)
const PAINTED = new WeakMap();
function setBox(b, h) { if (!b || PAINTED.get(b) === h) return; PAINTED.set(b, h); b.innerHTML = h; }
export function paintRecent() { setBox($('#rcbox'), recentHtml()); }

// ------------------------------------------------------------ Home
export function homeC() {
  const nw = newsHtml(), mx = tools().map(toolCard).join(''), rc = recentHtml();
  // appena la pagina è al suo posto, le scatole sanno già cosa contengono (il primo aggiornamento non le ridisegna)
  queueMicrotask(() => { [['#nwbox', nw], ['#mxbox', mx], ['#rcbox', rc]].forEach(([q, h]) => { const x = $(q); if (x) PAINTED.set(x, h); }); });
  return `<div id="nwbox">${nw}</div>
    <section class="home-q" aria-label="${esc(t('home.hello'))}"><i class="hq-bg" aria-hidden="true"></i>${TL.composer()}</section>
    <section class="hbox" aria-labelledby="mxh"><div class="sh"><h2 id="mxh">${esc(t('s.g.tools'))}</h2></div><div class="mx" id="mxbox">${mx}</div></section>
    <div id="trbox">${trendRow()}</div>
    <div id="cmbox">${cmRow()}</div>
    <div id="rcbox">${rc}</div>`;
}
function paintTools() { setBox($('#mxbox'), tools().map(toolCard).join('')); }

// ------------------------------------------------------------ MCP: la guida che va avanti da sola (schermate disegnate)
const MCP_URL = 'https://jhoidpugjjvvkjccyrxg.supabase.co/functions/v1/mcp';
const CUR_JSON = `{\n  "mcpServers": {\n    "noonframe": {\n      "url": "${MCP_URL}"\n    }\n  }\n}`;
const B = (s) => s.replace(/\[([^\]]+)\]/g, '<b>$1</b>');
let MG_ = null;
function MG() {
  if (MG_) return MG_;
  const s = (k) => B(esc(t(k)));
  MG_ = [
    { name: 'Claude', lg: 'claude', note: t('s.mg.cl.note'), steps: [
      { t: t('s.mg.cl.1'), d: s('s.mg.cl.1d'), go: [t('s.mg.cl.go'), 'https://claude.ai/customize/connectors'], m: 'cl1' },
      { t: t('s.mg.paste'), d: s('s.mg.cl.2d'), c: MCP_URL, m: 'cl2' },
      { t: t('s.mg.link'), d: s('s.mg.cl.3d'), m: 'ok' },
      { t: t('s.mg.ask'), d: s('s.mg.ask.d'), m: 'clchat' }] },
    { name: 'Claude Code', lg: 'claude', steps: [
      { t: t('s.mg.add'), d: s('s.mg.term'), c: `claude mcp add --transport http noonframe ${MCP_URL}`, m: 'cc1' },
      { t: t('s.mg.auth'), d: s('s.mg.cc.2d'), m: 'cc2' },
      { t: t('s.mg.link'), d: s('s.mg.browser'), m: 'ok' },
      { t: t('s.mg.ask'), d: s('s.mg.ask.d2'), m: 'ccchat' }] },
    { name: 'ChatGPT', lg: 'openai', note: t('s.mg.gp.note'), steps: [
      { t: t('s.mg.gp.1'), d: s('s.mg.gp.1d'), go: [t('s.mg.gp.1'), 'https://chatgpt.com/plugins'], m: 'gp1' },
      { t: t('s.mg.paste'), d: s('s.mg.gp.2d'), c: MCP_URL, m: 'gp2' },
      { t: t('s.mg.link'), d: s('s.mg.google'), m: 'ok' },
      { t: t('s.mg.gp.4'), d: s('s.mg.gp.4d'), m: 'gpchat' }] },
    { name: 'Codex', lg: 'openai', steps: [
      { t: t('s.mg.add'), d: s('s.mg.term'), c: `codex mcp add noonframe --url ${MCP_URL}`, m: 'cx1' },
      { t: t('s.mg.auth'), d: s('s.mg.cx.2d'), c: 'codex mcp login noonframe', m: 'ok' },
      { t: t('s.mg.ask'), d: s('s.mg.ask.d2'), m: 'cxchat' }] },
    { name: 'Cursor', lg: 'cursor', steps: [
      { t: t('s.mg.cu.1'), d: s('s.mg.cu.1d'), c: CUR_JSON, m: 'cu1' },
      { t: t('s.mg.link'), d: s('s.mg.cu.2d'), m: 'ok' },
      { t: t('s.mg.cu.3'), d: s('s.mg.ask.d2'), m: 'cuchat' }] },
    { name: 'VS Code', app: 'Visual Studio Code', lg: 'vscode', steps: [
      { t: t('s.mg.add'), d: s('s.mg.vs.1d'), c: MCP_URL, m: 'vs1' },
      { t: t('s.mg.link'), d: s('s.mg.vs.2d'), m: 'ok' },
      { t: t('s.mg.vs.3'), d: s('s.mg.vs.3d'), m: 'vschat' }] },
  ];
  return MG_;
}
const ASK_K = ['s.ask.1', 's.ask.2', 's.ask.3', 's.ask.4'];
const NFI = `<img src="${M}nf-logo.png" alt="">`;
const BW = (cls, url, body) => `<div class="mok mok-${cls}" aria-hidden="true"><div class="mok-bar"><i></i><i></i><i></i><span class="mok-u">${url}</span></div><div class="mok-b">${body}</div></div>`;
const TW = (cls, tt, body) => `<div class="mok mok-${cls}" aria-hidden="true"><div class="mok-bar"><i></i><i></i><i></i><span class="mok-tt">${tt}</span></div><div class="mok-b">${body}</div></div>`;
const CLIPS = `<span class="mok-clips">${[['22%', '0:42'], ['47%', '0:35'], ['78%', '0:51']].map(([p, d]) => `<span><img src="${M}creator.jpg" alt="" style="object-position:${p} 50%"><em>${d}</em></span>`).join('')}</span>`;
const SKW = [62, 48, 74, 36, 58, 80, 44, 66, 52, 70, 40, 60, 54, 72, 46, 64, 38, 68, 56];
const SKC = (n) => SKW.slice(0, n).map((w, k) => `<p><i>${k + 1}</i><b style="width:${w}%"></b></p>`).join('');
function mockHtml(a, m) {
  // le schermate delle altre app restano nella loro lingua (inglese); le nostre frasi seguono la pagina
  const ask = esc(t('s.ask.1')), cost = esc(t('s.mg.cost')), done = esc(t('s.mg.done')), go = esc(t('s.mg.go')), PR = '<span class="pr">~/project $</span> ';
  const u = D.user || {}, nm = esc(u.name || u.email || 'NoonFrame');
  const clPage = (menu) => `<span class="cl-r">${LG('claude', 18)}<i></i><i></i><i></i></span><div class="cl-m"><span class="cl-k">Customize</span><div class="cl-h"><h4>Connectors</h4><span class="cl-b ${menu ? 'pr' : ''}">+ Add</span></div>${menu ? '<span class="cl-dd"><span class="hl">Add custom connector</span></span>' : ''}${'<span class="cl-row"><i></i><span><b></b><b></b></span><u></u></span>'.repeat(4)}</div>`;
  const gpPage = (menu) => `<span class="gp-s">${LG('openai', 18)}${'<b></b>'.repeat(6)}</span><div class="gp-m"><div class="gp-h"><h4>Plugins</h4><span class="gp-pl ${menu ? 'pr' : ''}">+</span></div>${menu ? '<span class="gp-dd"><span class="hl">Add custom MCP server</span></span>' : ''}<div class="gp-g">${'<span class="gp-c"><i></i><b></b><b></b></span>'.repeat(6)}</div></div>`;
  if (m === 'ok') return BW('nf', 'noonframe.com/collega.html', `<div class="nfc"><img class="nfc-l" src="${M}nf-logo.png" alt=""><h4>${esc(t('s.mg.ok.t', { a: a.app || a.name }))}</h4><div class="nfc-a">${avHtml(u)}<span><b>${nm}</b><small>${esc(t('acc.google'))}</small></span></div><ul>${['s.mg.ok.1', 's.mg.ok.2', 's.mg.ok.3'].map((k) => `<li>${ic('check', 13, 2.4)}${esc(t(k))}</li>`).join('')}</ul><p>${esc(t('s.mg.ok.p'))}</p><div class="nfc-f"><span class="g">${esc(t('tr.cancel'))}</span><span class="p hl">${esc(t('s.mg.link'))}</span></div></div>`);
  if (m === 'cl1') return BW('claude', 'claude.ai/customize/connectors', clPage(true));
  if (m === 'cl2') return BW('claude', 'claude.ai/customize/connectors', clPage(false) + `<span class="mok-ov"></span><div class="cl-mod"><h4>Add custom connector</h4><label>Name<span class="fld">NoonFrame</span></label><label>Remote MCP server URL<span class="fld">${MCP_URL}</span></label><div class="cl-mf"><span class="g">Cancel</span><span class="p hl">Add</span></div></div>`);
  if (m === 'clchat') return BW('claude', 'claude.ai/new', `<span class="cl-r">${LG('claude', 18)}<i></i><i></i><i></i></span><div class="ch2"><span class="u">${ask}</span><span class="tl">${NFI}estimate_clips</span><p>${cost}</p><span class="u">${go}</span><span class="tl">${NFI}create_clips</span>${CLIPS}<p>${done}</p></div><div class="cl-in"><span class="pls">+</span><span class="cp">${NFI}NoonFrame</span><span class="phd">Reply to Claude…</span><span class="sd">${ic('arrow', 14, 2.2)}</span></div>`);
  if (m === 'gp1') return BW('gpt', 'chatgpt.com/plugins', gpPage(true));
  if (m === 'gp2') return BW('gpt', 'chatgpt.com/plugins', gpPage(false) + `<span class="mok-ov"></span><div class="gp-mod"><h4>Add custom MCP server</h4><label>Name<span class="fld">NoonFrame</span></label><label>Description<span class="fld"></span></label><label>Connection<span class="fld">${MCP_URL}</span></label><label>Authentication<span class="fld sel">OAuth${ic('chev', 12)}</span></label><span class="chk"><i>${ic('check', 10, 3)}</i>I understand and want to continue</span><div class="gp-mf"><span class="p hl">Create as a plugin</span></div></div>`);
  if (m === 'gpchat') return BW('gpt', 'chatgpt.com', `<span class="gp-s">${LG('openai', 18)}${'<b></b>'.repeat(6)}</span><div class="ch2"><span class="u"><em>@NoonFrame</em> ${ask}</span><span class="who">${NFI}NoonFrame</span><p>${cost}</p><span class="u"><em>@NoonFrame</em> ${go}</span>${CLIPS}<p>${done}</p></div><div class="gp-in"><span class="pls">+</span><span class="phd">Ask anything</span><span class="sd">${ic('arrow', 14, 2.2)}</span></div>`);
  if (m === 'cc1') return TW('tm', 'project — zsh', `<p>${PR}claude mcp add --transport http noonframe ${MCP_URL}</p><p class="dm">Added HTTP MCP server noonframe with URL: ${MCP_URL} to local config</p><p>${PR}<span class="cur"></span></p>`);
  if (m === 'cc2') return TW('tm', 'project — claude', `<p>${PR}claude</p><div class="tm-in">&gt; /mcp</div><div class="tm-pn"><p><b>noonframe MCP Server</b></p><p>Status: <span class="yl">! Needs authentication</span></p><p class="dm">URL: ${MCP_URL}</p><p class="sel">❯ 1. Authenticate</p><p class="dm">&nbsp; 2. Disable</p></div>`);
  if (m === 'ccchat') return TW('tm', 'project — claude', `<p class="us">&gt; ${ask}</p><p><span class="gr">⏺</span> <b>noonframe - estimate_clips</b> (MCP)</p><p><span class="wh">⏺</span> ${cost}</p><p class="us">&gt; ${go}</p><p><span class="gr">⏺</span> <b>noonframe - create_clips</b> (MCP)</p><p><span class="wh">⏺</span> ${done}</p><div class="tm-in">&gt; <span class="cur"></span></div>`);
  if (m === 'cx1') return TW('tm', 'project — zsh', `<p>${PR}codex mcp add noonframe --url ${MCP_URL}</p><p>${PR}<span class="cur"></span></p>`);
  if (m === 'cxchat') return TW('tm', 'project — codex', `<div class="cx-h"><b>&gt;_ OpenAI Codex</b></div><p class="us">› ${ask}</p><p><span class="gr">•</span> Called <b>noonframe.estimate_clips</b></p><p><span class="wh">•</span> ${cost}</p><p class="us">› ${go}</p><p><span class="gr">•</span> Called <b>noonframe.create_clips</b></p><p><span class="wh">•</span> ${done}</p>`);
  if (m === 'cu1') {
    const K = (x) => `<span class="k">"${x}"</span>`, Vv = (x) => `<span class="v">"${x}"</span>`;
    const L = ['{', `  ${K('mcpServers')}: {`, `    ${K('noonframe')}: {`, `      ${K('url')}: ${Vv(MCP_URL)}`, '    }', '  }', '}'];
    return TW('ed', 'mcp.json — Cursor', `<div class="ed-tabs"><span>${LG('cursor', 12)}mcp.json <small>~/.cursor</small></span></div><div class="ed-code">${L.map((l, k) => `<p><i>${k + 1}</i><span>${l}</span></p>`).join('')}</div>`);
  }
  if (m === 'cuchat') return TW('ed', 'project — Cursor', `<div class="ed-split"><div class="ed-l">${SKC(19)}</div><div class="ed-chat"><span class="ed-ct">${LG('cursor', 12)}Agent</span><span class="u">${ask}</span><span class="tcl">${ic('check', 11, 2.4)}Called estimate_clips</span><p>${cost}</p><span class="u">${go}</span><span class="tcl">${ic('check', 11, 2.4)}Called create_clips</span>${CLIPS}<p>${done}</p></div></div>`);
  if (m === 'vs1') return TW('ed vs', 'project — Visual Studio Code', `<div class="ed-l">${SKC(19)}</div><div class="vs-pal"><span class="vs-q">&gt;MCP: Add Server<span class="cur"></span></span><span class="on hl">MCP: Add Server</span><span>MCP: Browse MCP Servers</span><span>MCP: List Servers</span></div>`);
  if (m === 'vschat') return TW('ed vs', 'project — Visual Studio Code', `<div class="ed-split"><div class="ed-l">${SKC(19)}</div><div class="ed-chat"><span class="ed-ct">CHAT</span><span class="u">${ask}</span><span class="tcl">${ic('check', 11, 2.4)}Ran estimate_clips · noonframe</span><p>${cost}</p><span class="u">${go}</span><span class="tcl">${ic('check', 11, 2.4)}Ran create_clips · noonframe</span>${CLIPS}<p>${done}</p></div></div>`);
  return '';
}
const MG_T = 5000;
function mgBar(a) {
  const on = S.mg.s;
  return a.steps.map((st, k) => `<button type="button" class="mg-sg ${k < on ? 'done' : ''} ${k === on ? 'on' : ''}" data-mgs="${k}" ${k === on ? 'aria-current="step"' : ''} aria-label="${esc(t('s.mg.step', { n: k + 1 }) + ': ' + st.t)}"><span class="lb"><i>${k + 1}</i><span>${esc(st.t)}</span></span><span class="mg-tr"><b></b></span></button>`).join('');
}
function mgAct(a) {
  const k = S.mg.s, st = a.steps[k], json = st.c && st.c[0] === '{';
  const code = st.c && !json ? `<div class="mg-c"><code>${esc(st.c)}</code><button type="button" class="btn" data-act="mg-copy" data-k="${k}">${ic('copy', 13)}${esc(t('s.copy'))}</button></div>` : '';
  const btns = st.go || json ? `<div class="mg-x">${json ? `<button type="button" class="btn" data-act="mg-copy" data-k="${k}">${ic('copy', 14)}${esc(t('s.mg.copyconf'))}</button>` : ''}${st.go ? `<a class="btn" href="${esc(st.go[1])}" target="_blank" rel="noopener">${esc(st.go[0])}${ic('ext', 14)}</a>` : ''}</div>` : '';
  return `<p class="mg-d"><b class="mg-at">${k + 1}. ${esc(st.t)}</b>${st.d}</p>${code}${btns}`;
}
function mgHtml() {
  const L = MG(), a = L[S.mg.a], st = a.steps[S.mg.s], p = S.mg.p;
  return `<div class="mg-t" role="group" aria-label="${esc(t('s.mg.which'))}">${L.map((x, k) => `<button type="button" class="mg-tb ${k === S.mg.a ? 'on' : ''}" data-mga="${k}" aria-pressed="${k === S.mg.a}">${LG(x.lg, 16)}${esc(x.name)}</button>`).join('')}</div>
    <div class="mg-p ${p ? 'paused' : ''}" style="--mgt:${MG_T}ms"><div class="mg-bar" role="group" aria-label="${esc(t('s.mg.steps'))}">${mgBar(a)}<button type="button" class="mg-pp" data-act="mg-pp" aria-pressed="${p}" aria-label="${esc(t(p ? 's.resume' : 'tr.a.pause'))}">${ic(p ? 'play' : 'pause', 13, 2.2)}</button></div>
    <div class="mg-r" data-mock="${st.m}">${mockHtml(a, st.m)}</div>
    <div class="mg-ab" aria-live="polite">${mgAct(a)}</div></div>
    <p class="mg-fn">${a.note ? esc(a.note) + ' ' : ''}${esc(t('s.mg.fn'))}</p>`;
}
function mgStep(k) {
  const a = MG()[S.mg.a];
  S.mg.s = k;
  $$('.mg-sg').forEach((b, i) => { b.classList.toggle('done', i < k); b.classList.remove('on'); b.removeAttribute('aria-current'); });
  const b = $(`.mg-sg[data-mgs="${k}"]`);
  if (!b) return;
  void b.offsetWidth; b.classList.add('on'); b.setAttribute('aria-current', 'step');
  const r = $('.mg-r'); r.dataset.mock = a.steps[k].m; r.innerHTML = mockHtml(a, a.steps[k].m);
  $('.mg-ab').innerHTML = mgAct(a);
}
function mgPause(p) {
  S.mg.p = p; $('.mg-p').classList.toggle('paused', p);
  const b = $('.mg-pp'); b.setAttribute('aria-pressed', String(p)); b.setAttribute('aria-label', t(p ? 's.resume' : 'tr.a.pause')); b.innerHTML = ic(p ? 'play' : 'pause', 13, 2.2);
}
// incluso nel piano, oppure il pulsante per sceglierne uno
const incHtml = () => (isPaid() ? `<span class="mg-inc">${ic('check', 14, 2.2)}${esc(t('s.mcp.inc', { p: planLabel() }))}</span>` : `<button type="button" class="btn pri mg-inc" data-act="up">${esc(t('s.mcp.need'))}</button>`);
export function mcpC() {
  if (!S.mg) S.mg = { a: 0, s: 0, p: RM() };
  return `<header class="mg-hd"><div><h2>${esc(t('s.mcp.h'))}</h2><p>${esc(t('s.mcp.p'))}</p></div>${incHtml()}</header>
    <div class="mg-srv"><span class="mg-sk">${esc(t('s.mcp.srv'))}</span><code>${MCP_URL}</code><button type="button" class="btn" data-act="mcp-copy">${ic('copy', 14)}${esc(t('s.copy'))}</button></div>
    <div id="mgw">${mgHtml()}</div>
    <section class="mg-sec"><div class="mg-sh2"><h2>${esc(t('s.mcp.can'))}</h2><span>${esc(t('s.mcp.tap'))}</span></div>
    <div class="ask-g">${ASK_K.map((q, k) => `<button type="button" class="ask" data-act="ask-copy" data-q="${k}" aria-label="${esc(t('s.mcp.copyq') + ': ' + t(q))}"><span>${esc(t(q))}</span>${ic('copy', 14)}</button>`).join('')}</div></section>
    <section class="mg-sec"><div class="mg-sh2"><h2>${esc(t('acc.agents'))}</h2></div>
    <a class="ag-e" href="${esc(CFG.links.connect || '/collega.html')}">${ic('mcp', 18)}<span>${esc(t('s.mcp.list'))}<small>${esc(t('s.mcp.list.s'))}</small></span>${ic('chevr', 14, 2)}</a></section>`;
}
async function copyText(s) {
  try { await navigator.clipboard.writeText(s); toast(t('s.copied')); } catch (e) { toast(t('js.err')); }
}

// ------------------------------------------------------------ Libreria
const count = (f) => items().filter((w) => inFilter(w, f)).length;
function libList() {
  let l = items().filter((w) => inFilter(w, S.lib.filter));
  if (S.lib.sort === 'old') l = l.slice().reverse();
  return l;
}
// i risultati pronti della Libreria, nell'ordine scelto (per scorrerli a schermo intero)
export const libIds = () => libList().filter((w) => w.src === 'asset' && w.state === 'ok' && w.url).map((w) => w.id);
// «Rifai»: lo strumento con la stessa frase, lo stesso modello e le stesse scelte (i file caricati no: vanno rimessi)
export function again(w) {
  const raw = (w && w.raw) || {}, tool = w && w.tool;
  if (!tool) return;
  if (W.isText(tool)) {
    const f = W.form(tool);
    if (raw.prompt) f.prompt = String(raw.prompt);
    if (raw.model && W.toolModels(tool).some((m) => m.id === raw.model)) W.setModel(tool, raw.model);
    for (const [k, v] of Object.entries(raw.params || {})) W.setParam(tool, k, v);
    W.saveSoon();
    S.focusTa = true;
  }
  API.go(tool);
}
export function libC() {
  if (!signedIn()) return `<div class="lib0"><span class="lib0-i">${ic('lib', 26, 1.6)}</span><h2>${esc(t('s.lib.guest'))}</h2><p>${esc(t('s.lib.guest.s'))}</p><div class="lib0-a"><button type="button" class="btn pri" data-act="login">${esc(t('nav.login'))}</button></div></div>`;
  const all = items();
  if (!all.length && W.V.lib !== 'ok' && W.V.lib !== 'err') return `<div class="wg">${'<span class="wc sk"><span class="wc-m"></span><b></b><small></small></span>'.repeat(6)}</div>`;
  if (!all.length && W.V.lib === 'err') return `<div class="lib0"><span class="lib0-i">${ic('lib', 26, 1.6)}</span><h2>${esc(t('tr.res.err'))}</h2><div class="lib0-a"><button type="button" class="btn" data-act="lib-retry">${esc(t('pay.retry'))}</button></div></div>`;
  if (!all.length) return `<div class="lib0"><span class="lib0-i">${ic('lib', 26, 1.6)}</span><h2>${esc(t('s.lib.none'))}</h2><p>${esc(t('s.lib.none.s'))}</p>
    <div class="lib0-a">${WK.map((k) => `<a class="btn" href="#${k}">${ic(TOOL_IC[k], 16)}${esc(title(k))}</a>`).join('')}<a class="btn" href="#clip">${ic('clip', 16)}${esc(title('clip'))}</a></div></div>`;
  const l = libList();
  const row = (w) => `<button type="button" class="lr ${S.lib.sel === w.id ? 'cur' : ''}" data-sel="${esc(w.id)}" role="row">${w.kind === 'audio' ? `<span class="lr-au">${ic(TOOL_IC[w.tool] || 'voce', 16)}</span>` : `<span class="lr-m">${thumb(w, 14)}</span>`}<b>${esc(w.title)}</b><span class="m c-t">${esc(title(w.tool))}</span><span class="m num c-d">${esc(w.dur || '')}</span><span class="m c-q">${esc(w.model || '')}</span><span class="m c-w">${esc(when(w.created))}</span><span class="sts"><span class="dot ${w.state === 'run' ? 'run' : w.state === 'bad' ? 'bad' : ''}"></span>${esc(w.state === 'ok' ? t('s.ready') : stateTxt(w))}</span></button>`;
  const body = !l.length ? `<div class="empty">${esc(t('s.empty'))}</div>` : S.lib.view === 'grid'
    ? `<div class="wg" data-mas>${l.map(workCard).join('')}</div>`
    : `<div class="lst" role="table"><div class="lr hd" role="row"><span></span><span>${esc(t('s.col.title'))}</span><span class="c-t">${esc(t('s.tool'))}</span><span class="c-d">${esc(t('tr.p.duration'))}</span><span class="c-q">${esc(t('s.model'))}</span><span class="c-w">${esc(t('s.col.date'))}</span><span>${esc(t('s.col.state'))}</span></div>${l.map(row).join('')}</div>`;
  const more = W.V.more && S.lib.filter !== 'clip' ? `<div class="lib-more"><button type="button" class="btn" data-act="lib-more" ${W.V.lib === 'busy' ? 'disabled' : ''}>${esc(t('s.lib.more'))}</button></div>` : '';
  return `<div class="ltop"><div class="tabs" role="group" aria-label="${esc(t('s.filter'))}"><span class="ul" aria-hidden="true"></span>${FILTERS.map((k) => `<button type="button" data-filter="${k}" class="${S.lib.filter === k ? 'on' : ''}" aria-pressed="${S.lib.filter === k}">${esc(t(FILTER_K[k]))}<span class="num">${count(k)}</span></button>`).join('')}</div>
      <div class="ltools">${dd('sort', `<span>${esc(t(S.lib.sort === 'new' ? 's.sort.new' : 's.sort.old'))}</span>`)}${segHtml('view', ['grid', 'list'], S.lib.view, [[ic('lib', 16), t('s.grid')], [ic('list', 16), t('s.list')]], 'ic')}</div></div>${body}${more}`;
}
function repaintLib() { if (S.r === 'libreria') API.repaint('center'); }
// dettagli del lavoro scelto (a destra; sul telefono nel foglio)
let CLIP_ACT = () => '';
export function setClipDetails(fn) { CLIP_ACT = fn; }
export function libProps() {
  if (!signedIn()) return null;
  const all = items();
  const w = all.find((x) => x.id === S.lib.sel) || all.find((x) => inFilter(x, S.lib.filter));
  if (!w) return null;
  if (w.src === 'clip') return { t: t('s.details'), b: CLIP_ACT(w) };
  const raw = w.raw || {}, m = W.mById(raw.model);
  // anteprima col formato vero; un risultato pronto (foto o video) si apre a schermo intero
  const open = w.state === 'ok' && w.url && w.kind !== 'audio';
  const media = w.state === 'bad' ? '' : w.state === 'run' ? runMedia(w) : w.state !== 'ok' || !w.url ? `<span class="dpv0">${thumb(w, 22, true)}</span>`
    : w.kind === 'image' ? `<img src="${esc(w.url)}" alt="">`
    : w.kind === 'audio' ? `<span class="dpv-au">${wave(w.id)}<audio src="${esc(w.url)}" controls preload="none"></audio></span>`
    : `<video src="${esc(w.url)}#t=0.1" muted playsinline preload="metadata" aria-hidden="true" tabindex="-1"></video><span class="dpv-p" aria-hidden="true">${ic('play', 18, 1.6)}</span>`;
  const size = w.kind === 'image' && raw.width && raw.height ? `${raw.width}×${raw.height}` : '';
  const rows = [[t('s.tool'), title(w.tool)], ...(m ? [[t('s.model'), m.name]] : []), [t('s.col.date'), dfmt(w.created, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })], ...(size ? [[t('s.dim'), size]] : w.dur ? [[t('s.size'), w.dur]] : []), ...(w.credits ? [[t('tab.credits'), nfmt(w.credits)]] : []), [t('s.col.state'), w.state === 'ok' ? t('s.ready') : stateTxt(w)]];
  const id = raw.id;
  const qb = (a, icn, k, cls = '') => `<button type="button" class="qb ${cls}" data-act="${a}" data-id="${esc(id)}">${ic(icn, 14)}${esc(t(k))}</button>`;
  let acts = '';
  if (w.state === 'ok') acts = `<button type="button" class="btn pri lg" data-act="w-dl" data-id="${esc(id)}">${ic('down', 16, 2)}${esc(t('tr.dl'))}</button><button type="button" class="btn lg" data-act="w-again">${ic('retry', 16)}${esc(t('s.again'))}</button>
    <div class="qa">${qb('w-rep', 'flag', 'tr.report')}${qb('w-del', 'trash', 'tr.del', 'del')}</div>`;
  else if (w.state === 'run') acts = `<p class="dnote">${esc(t(raw.status === 'queued' ? 'tr.job.queued' : 'tr.job.running'))}. ${esc(t('tr.job.away'))}</p><button type="button" class="btn lg" data-act="w-cancel" data-id="${esc(id)}">${esc(t('tr.job.cancel'))}</button>`;
  else acts = `<p class="dnote">${esc(t(raw.status === 'cancelled' ? 'tr.job.cancelled' : 'tr.job.failed'))}${raw.status === 'cancelled' ? '' : `<span class="dwhy">${esc(failMsg(raw))}</span>`}</p>${W.jobsRec()[id] ? `<button type="button" class="btn pri lg" data-act="w-retry" data-id="${esc(id)}">${ic('retry', 16)}${esc(t('tr.job.retry'))}</button>` : ''}<div class="qa">${qb('w-hide', 'trash', 'tr.del', 'del')}</div>`;
  const pv = !media ? '' : open
    ? `<button type="button" class="dpv dpv-o" style="--ar:${arOf(w).toFixed(4)}" data-act="mv-open" data-id="${esc(w.id)}" aria-label="${esc(t('s.mv.open'))}">${media}<span class="dpv-x" aria-hidden="true">${ic('expand', 14, 1.9)}</span></button>`
    : `<div class="dpv ${w.kind === 'audio' ? 'au' : ''} ${w.state === 'run' ? 'run' : ''}" style="--ar:${arOf(w).toFixed(4)}">${media}</div>`;
  return { t: t('s.details'), b: `<div class="ps">${pv}<div class="dt">${esc(raw.prompt ? shortTitle(raw.prompt, 160) : w.title)}</div>
    <dl class="dl">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>
    <div class="ps bcol">${acts}</div>${w.state === 'ok' && (w.kind === 'video' || w.kind === 'image') ? `<p class="note">${ic('info', 14)}${esc(t('s.ai.mark'))}</p>` : ''}` };
}

// ------------------------------------------------------------ Account
export function accountC() {
  if (!signedIn()) return `<div class="lib0"><span class="lib0-i">${ic('user', 26, 1.6)}</span><h2>${esc(t('acc.need'))}</h2><p>${esc(t('acc.need_s'))}</p><div class="lib0-a"><button type="button" class="btn pri" data-act="login">${esc(t('nav.login'))}</button></div></div>`;
  const u = D.user || {}, a = D.acct;
  if (!a) return `<div class="empty">${esc(t(D.err ? 'acc.err' : 'acc.loading'))}</div>`;
  const pl = planLeft(), ex = Math.max(0, a.extra || 0), paid = isPaid(), per = planPer(), up = upPlan(), n = items().length;
  const renew = a.planUntil ? t(a.nextGrant ? 'acc.until' : 'acc.ends', { d: dfmt(a.planUntil, { day: 'numeric', month: 'long' }) }) : '';
  const ai = (h) => `<span class="ai">${h}</span>`;
  const row = (href, icon, label, right, out) => `<a class="arow" href="${esc(href)}"${out ? ' target="_blank" rel="noopener"' : ''}>${ai(icon)}<span class="al">${esc(label)}</span>${right ? `<em class="num">${esc(right)}</em>` : ''}${ic(out ? 'ext' : 'chevr', out ? 13 : 15, out ? 1.9 : 2).replace('class="i"', 'class="i ar"')}</a>`;
  return `<div class="acc">
    <section class="acard ame">${avHtml(u)}<div class="ame-t"><b>${esc(u.name || u.email || '')}</b><small>${GOOGLE}<span>${esc(u.name && u.email ? u.email : t('acc.google'))}</span></small></div><button type="button" class="btn" data-act="pedit">${esc(t('s.edit'))}</button></section>
    <section class="acard">
      <div class="ah"><h3>${esc(t('tab.credits'))}</h3><button type="button" class="btn" data-act="topup">${ic('plus', 15, 2)}${esc(t('s.go.more'))}</button></div>
      <div class="abig num">${nfmt(credLeft())}<span>${esc(t('s.cr'))}</span></div>
      ${paid && (pl || ex) ? `<div class="asplit" aria-hidden="true"><i class="a" style="flex:${pl}"></i><i class="b" style="flex:${ex}"></i></div>
      <div class="aleg"><span><i class="a"></i>${esc(t('acc.monthly'))}<b class="num">${nfmt(pl)}</b></span><span><i class="b"></i>${esc(t('acc.extra'))}<b class="num">${nfmt(ex)}</b></span></div>` : ''}
      <p class="anote">${esc(t('s.cr.what'))}</p>
    </section>
    <section class="acard">
      <div class="ah"><h3>${esc(t('s.sub'))}</h3></div>
      <div class="apl"><div><b>${esc(paid ? planLabel() : t('pop.free'))}</b><small class="num">${esc(paid ? [per ? t('pay.credits', { n: nfmt(per) }) : '', renew].filter(Boolean).join(' · ') : t('acc.free_s'))}</small></div>
        <div class="abt">${paid ? `<button type="button" class="btn" data-act="portal">${esc(t('acc.manage'))}</button>` : ''}${up ? `<button type="button" class="btn pri" data-act="up" data-pick="${esc(up.id)}">${esc(t('nav.up', { p: up.name }))}</button>` : ''}${!paid && !up ? `<a class="btn" href="#piani">${esc(t('acc.choose'))}</a>` : ''}</div></div>
    </section>
    <section class="acard alist">
      ${row('#libreria', ic('lib', 16), t('s.works'), n ? nfmt(n) : '')}
      <div class="arow">${ai(ic('globe', 16))}<span class="al">${esc(t('s.lang'))}</span>${dd('lang', `<span>${esc((CFG.langNames || {})[CFG.lang] || CFG.lang)}</span>`, '', 'adl')}</div>
    </section>
    <section class="acard alist">
      ${row(CFG.links.help, ic('help', 16), t('pop.help'))}
      ${row(CFG.links.discord, DSC(16), t('news.discord.chip'), '', true)}
      ${row('#mcp', ic('mcp', 16), 'MCP')}
      ${row(`${CFG.links.contact}?subject=Enterprise`, ic('office', 16), t('nav.enterprise'), t('s.ent.s'))}
    </section>
    <div><button type="button" class="alog" data-act="logout">${ic('logout', 16)}${esc(t('acc.logout'))}</button></div>
  </div>`;
}

// ------------------------------------------------------------ Centro assistenza (#assistenza, #assistenza/<domanda>)
// [categoria, icona, [[domanda, dove porta]]]: testi hc.<domanda>.q e .a, categorie hc.c.<categoria>.
// Solo risposte controllate su termini, privacy e testi di Studio: niente prezzi, niente cose non ancora online.
const HC = [
  ['inizio', 'home', [['cosa'], ['scarica'], ['entra'], ['inapp'], ['libreria', 'lib']]],
  ['crediti', 'coin', [['crediti', 'piani'], ['saldo', 'account'], ['scadenza'], ['cambio', 'piani'], ['disdetta', 'account'], ['pagato', 'mail'], ['rimborso', 'mail']]],
  ['crea', 'crea', [['modello'], ['tempo', 'lib'], ['annulla'], ['durata'], ['elimina', 'lib']]],
  ['clip', 'clip', [['clip', 'clip'], ['lunghezza'], ['clipdurata'], ['mcp', 'mcp'], ['mcplimiti', 'connect']]],
  ['problemi', 'retry', [['fallito'], ['bloccato'], ['risultato'], ['pochi', 'piani']]],
  ['sicurezza', 'flag', [['regole', 'terms'], ['etichetta'], ['pausa'], ['segnala'], ['faccia', 'report']]],
  ['account', 'user', [['google'], ['addestra'], ['profilo', 'account'], ['dati', 'mail'], ['cookie', 'privacy']]],
];
const HC_GO = {
  piani: () => ['#piani', t('hc.go.piani')], account: () => ['#account', t('hc.go.account')], lib: () => ['#libreria', t('hc.go.lib')],
  clip: () => ['#clip', t('hc.go.clip')], mcp: () => ['#mcp', t('hc.go.mcp')], mail: () => [CFG.links.contact, t('hc.mail')],
  connect: () => [CFG.links.connect, t('hc.go.connect'), 1], terms: () => [CFG.links.terms, t('hc.go.terms'), 1],
  privacy: () => [CFG.links.privacy, t('hc.go.privacy'), 1], report: () => [CFG.links.report, t('foot.report'), 1],
};
const hcQ = (id) => t('hc.' + id + '.q'), hcA = (id) => t('hc.' + id + '.a');
const hcAll = () => HC.flatMap(([c, , qs]) => qs.map(([id, go]) => ({ c, id, go })));
const nrm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// per la ricerca in alto (⌘K)
export const hcFaq = () => hcAll().map((x) => ({ id: x.id, q: hcQ(x.id), a: hcA(x.id) }));
const hcLink = (h, icon, label, out) => `<a class="arow" href="${esc(h)}"${out ? ' target="_blank" rel="noopener"' : ''}><span class="ai">${icon}</span><span class="al">${esc(label)}</span>${ic(out ? 'ext' : 'chevr', out ? 13 : 15, out ? 1.9 : 2).replace('class="i"', 'class="i ar"')}</a>`;
function hcItem(x, open, cat) {
  const g = x.go && HC_GO[x.go] ? HC_GO[x.go]() : null;
  const go = g && g[0] ? `<a class="hc-go" href="${esc(g[0])}"${g[2] ? ' target="_blank" rel="noopener"' : ''}>${esc(g[1])}${ic(g[2] ? 'ext' : 'chevr', 13, 2)}</a>` : '';
  return `<div class="hc-i${open ? ' open' : ''}" id="hq-${x.id}"><h3><button type="button" class="hc-q" data-hcq="${x.id}" aria-expanded="${open}" aria-controls="ha-${x.id}"><span>${esc(hcQ(x.id))}${cat ? `<small>${esc(t('hc.c.' + x.c))}</small>` : ''}</span>${ic('chev', 16, 2)}</button></h3><div class="hc-a" id="ha-${x.id}" role="region" aria-label="${esc(hcQ(x.id))}"><div><p>${esc(hcA(x.id))}</p>${go}</div></div></div>`;
}
function hcBody() {
  const q = S.hcq.trim(), w = nrm(q).split(/\s+/).filter(Boolean);
  if (!w.length) return HC.map(([c, , qs]) => `<section class="hc-s" id="hc-${c}" aria-labelledby="hch-${c}"><h2 id="hch-${c}">${esc(t('hc.c.' + c))}</h2><div class="hc-l">${qs.map(([id, go]) => hcItem({ c, id, go }, S.hc === id)).join('')}</div></section>`).join('');
  const hits = hcAll().filter((x) => { const s = nrm(hcQ(x.id) + ' ' + hcA(x.id) + ' ' + t('hc.c.' + x.c)); return w.every((k) => s.includes(k)); });
  if (!hits.length) return `<p class="hc-none" role="status">${esc(t('hc.none', { q }))}</p>`;
  return `<p class="hc-n num" role="status">${esc(t('hc.res', { n: hits.length }))}</p><div class="hc-l">${hits.map((x) => hcItem(x, hits.length === 1, true)).join('')}</div>`;
}
export function helpC() {
  return `<div class="hc${S.hcq.trim() ? ' srch' : ''}">
    <label class="hc-f">${ic('search', 17)}<input id="hcq" type="search" value="${esc(S.hcq)}" placeholder="${esc(t('hc.search'))}" aria-label="${esc(t('hc.search'))}" aria-controls="hcb" autocomplete="off" spellcheck="false" enterkeyhint="search" maxlength="80"></label>
    <div class="hc-w">
      <nav class="hc-nav" aria-label="${esc(t('hc.cats'))}">${HC.map(([c, icon]) => `<button type="button" data-hcc="${c}">${ic(icon, 16)}<span>${esc(t('hc.c.' + c))}</span></button>`).join('')}</nav>
      <div class="hc-m">
        <div id="hcb">${hcBody()}</div>
        <section class="acard alist hc-more" aria-labelledby="hcmt"><div class="hc-mh"><h2 id="hcmt">${esc(t('hc.more.t'))}</h2><p>${esc(t('hc.more.s'))}</p></div>
          ${hcLink(CFG.links.contact, ic('mail', 16), t('hc.mail'))}
          ${hcLink(CFG.links.discord, DSC(16), t('news.discord.chip'), true)}
          ${hcLink(CFG.links.report, ic('flag', 16), t('foot.report'), true)}
        </section>
      </div>
    </div>
  </div>`;
}
// la categoria che si sta leggendo, accesa nell'elenco a sinistra (sul telefono la riga in alto la tiene in vista)
let hcIO = null;
function hcMark(c) {
  const nav = $('.hc-nav');
  if (!nav) return;
  let on = null;
  $$('[data-hcc]', nav).forEach((b) => { const y = b.dataset.hcc === c; b.classList.toggle('on', y); if (y) { b.setAttribute('aria-current', 'true'); on = b; } else b.removeAttribute('aria-current'); });
  if (on && phone()) nav.scrollTo({ left: Math.max(0, on.offsetLeft - 16), behavior: RM() ? 'auto' : 'smooth' });
}
function hcSpy() {
  if (hcIO) { hcIO.disconnect(); hcIO = null; }
  const secs = $$('.hc-s');
  if (!secs.length) { hcMark(''); return; }
  if (!('IntersectionObserver' in window)) { hcMark(secs[0].id.slice(3)); return; }
  const vis = {};
  hcIO = new IntersectionObserver((es) => {
    es.forEach((en) => { vis[en.target.id] = en.isIntersecting; });
    const s = secs.find((x) => vis[x.id]);
    if (s) hcMark(s.id.slice(3));
  }, { rootMargin: phone() ? '-130px 0px -55% 0px' : '-8px 0px -55% 0px' });
  secs.forEach((s) => hcIO.observe(s));
}
function paintHC() {
  const b = $('#hcb'), w = $('.hc');
  if (!b) return;
  b.innerHTML = hcBody();
  if (w) w.classList.toggle('srch', !!S.hcq.trim());
  hcSpy();
}
function hcToggle(id) {
  const it = document.getElementById('hq-' + id);
  if (!it) return;
  const open = !it.classList.contains('open');
  it.classList.toggle('open', open);
  const b = $('.hc-q', it);
  if (b) b.setAttribute('aria-expanded', String(open));
  if (open) S.hc = id; else if (S.hc === id) S.hc = '';
  // il link della domanda aperta si può copiare e mandare (#assistenza/<domanda>)
  if (!S.hcq.trim()) history.replaceState(null, '', location.pathname + location.search + '#assistenza' + (S.hc ? '/' + S.hc : ''));
}
function hcCat(c) {
  if (S.hcq.trim()) { S.hcq = ''; const q = $('#hcq'); if (q) q.value = ''; paintHC(); }
  const s = document.getElementById('hc-' + c);
  if (!s) return;
  hcMark(c);
  s.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' });
}

// ------------------------------------------------------------ Piani e crediti (i prezzi veri del listino; si compra nella finestra di pagamento)
export function plansC() {
  const plans = salePlans();
  if (!plans.length) return `<div class="empty">${esc(t(D.err ? 'acc.err' : 'acc.loading'))}</div>`;
  const mine = isPaid() ? D.acct.plan : '', up = upPlan();
  const cards = plans.map((p) => {
    const me = p.id === mine, rec = !mine && up && up.id === p.id, off = offerForPlan(p.id);
    return `<div class="pc ${rec ? 'rec' : ''} ${me ? 'me' : ''}"><div class="pc-n"><b>${esc(p.name)}</b><span>${esc(me ? t('pay.yours') : rec ? t('pay.popular') : off ? '−' + off.pct + '%' : '')}</span></div>${p.tagline ? `<div class="pc-t">${esc(p.tagline)}</div>` : ''}
      <div class="pc-p"><b class="num">${esc(eur(off ? off.price : p.price))}</b>${off ? `<s class="num">${esc(eur(p.price))}</s>` : ''}<span>${esc(off ? t('pay.first') : t('pay.per_month'))}</span></div>
      <div class="pc-c num">${esc(t('pay.credits', { n: nfmt(p.monthly) }))}</div>
      ${Array.isArray(p.perks) && p.perks.length ? `<ul>${p.perks.map((x) => `<li>${ic('check', 14, 2.2)}<span>${esc(x)}</span></li>`).join('')}</ul>` : ''}
      ${me ? `<button type="button" class="btn blk lg" data-act="portal">${esc(t('acc.manage'))}</button>` : `<button type="button" class="btn blk lg ${rec ? 'pri' : ''}" data-act="plans" data-tab="plans" data-pick="${esc(p.id)}">${esc(t('nav.up', { p: p.name }))}</button>`}</div>`;
  }).join('');
  // nel quadratino la sigla della ricarica (XS, S, L); le offerte hanno l'icona dei crediti e il loro nome accanto
  const tag = (id) => { const s = String(id || '').toUpperCase(); return /^[A-Z0-9]{1,3}$/.test(s) ? s : ''; };
  const packs = [...D.offers.filter((o) => o.kind === 'pack' && o.credits > 0 && o.price > 0).map((o) => ({ id: 'o:' + o.id, tag: '', name: o.title || '', credits: o.credits, price: o.price, badge: o.badge })),
    ...D.packs.filter((k) => k.credits > 0 && k.price > 0).map((k) => ({ id: 'p:' + k.id, tag: tag(k.id), name: tag(k.id) ? '' : k.name, credits: k.credits, price: k.price }))];
  const pk = packs.map((k) => `<div class="pk"><span class="pk-n" title="${esc(k.name || k.tag)}">${k.tag ? esc(k.tag) : ic('coin', 17)}</span><span class="pk-m"><b class="num">${esc(t('s.cr.n', { n: nfmt(k.credits) }))}</b>${k.name ? `<span>${esc(k.name)}</span>` : ''}${k.badge ? `<em>${esc(k.badge)}</em>` : ''}</span><span class="pz num">${esc(eur(k.price))}</span><button type="button" class="btn" data-act="plans" data-tab="packs" data-pack="${esc(k.id)}">${esc(t('pop.get'))}</button></div>`).join('');
  return `<div class="plans">${cards}</div>${pk ? `<div class="sh"><h2>${esc(t('acc.extra'))}</h2><span class="m">${esc(t('s.packs.s'))}</span></div><div class="packs">${pk}</div>` : ''}`;
}

// ------------------------------------------------------------ dopo il disegno, dati cambiati
export function syncArrows(row) {
  const sh = row.previousElementSibling, max = row.scrollWidth - row.clientWidth - 2;
  if (!sh) return;
  const [a, b] = $$('.arw', sh);
  if (a) a.disabled = row.scrollLeft <= 2;
  if (b) b.disabled = row.scrollLeft >= max;
}
export function afterPaint(r) {
  $$('.tnr', $('#cv')).forEach(syncArrows);
  if (r === 'home' || r === 'libreria') { W.load(null); }
  if (r === 'assistenza') {
    hcSpy();
    // la domanda del link aperta e in vista (dopo che la pagina è tornata in cima)
    if (S.hc) setTimeout(() => { const it = document.getElementById('hq-' + S.hc); if (it && S.r === 'assistenza') it.scrollIntoView({ block: 'start', behavior: 'auto' }); }, 30);
  } else if (hcIO) { hcIO.disconnect(); hcIO = null; }
}
export function refreshPage(r) {
  if (r === 'home') { paintNews(); paintTools(); paintRecent(); return; }
  // MCP: cambia solo «incluso nel piano»; la guida che va avanti da sola resta dov'è
  if (r === 'mcp') { const x = $('.mg-inc'), h = incHtml(); if (x && x.outerHTML !== h) x.outerHTML = h; return; }
  API.repaint('center');
}
export function onModels() { if (S.r === 'home') paintTools(); }

// ------------------------------------------------------------ clic, selettori, campi
export function click(x, d, e) {
  if (d.trend != null) { const tr = TRENDS && TRENDS[+d.trend]; if (tr) { S.pv = tr; API.openWin(pvHtml(tr), x, '#win [data-act="pv-use"]'); } return true; }
  if (d.cm != null) { const it = CM[+d.cm]; if (it) { S.pv = it; API.openWin(pvHtml(it), x, '#win [data-act="pv-use"]'); } return true; }
  if (d.trf) { S.trf = TRF.includes(d.trf) ? d.trf : 'tutti'; API.repaint('center'); API.refocus(`[data-trf="${S.trf}"]`); return true; }
  if (d.filter) { S.lib.filter = FILTERS.includes(d.filter) ? d.filter : 'tutti'; S.lib.sel = ''; API.repaint('center'); API.refocus(`[data-filter="${S.lib.filter}"]`); return true; }
  if (d.scr) { const row = x.closest('.sh').nextElementSibling; row.scrollBy({ left: +d.scr * row.clientWidth * 0.8, behavior: RM() ? 'auto' : 'smooth' }); return true; }
  if (d.mga != null) { S.mg = { a: +d.mga, s: 0, p: S.mg.p }; $('#mgw').innerHTML = mgHtml(); API.refocus(`[data-mga="${d.mga}"]`); return true; }
  if (d.mgs != null) { mgStep(+d.mgs); return true; }
  if (d.hcq) { hcToggle(d.hcq); return true; }
  if (d.hcc) { hcCat(d.hcc); return true; }
  switch (d.act) {
    case 'pv-use': if (S.pv) useTrend(S.pv); return true;
    case 'pv-copy': if (S.pv) copyText(S.pv.prompt); return true;
    case 'mg-pp': mgPause(!S.mg.p); return true;
    case 'mg-copy': { const st = MG()[S.mg.a].steps[+d.k]; if (st && st.c) copyText(st.c); return true; }
    case 'mcp-copy': copyText(MCP_URL); return true;
    case 'ask-copy': copyText(t(ASK_K[+d.q] || ASK_K[0])); return true;
    case 'lib-more': W.loadLib(false); return true;
    case 'lib-retry': W.loadLib(true); return true;
    case 'w-dl': W.download(d.id, x); return true;
    case 'w-rep': W.openReport(d.id); return true;
    case 'w-del': W.confirmDel(d.id, () => { S.lib.sel = ''; }); return true;
    case 'w-cancel': W.cancelJob(d.id, x); return true;
    case 'w-hide': W.hideFailed(d.id); S.lib.sel = ''; return true;
    case 'w-again': { const w = items().find((y) => y.id === S.lib.sel); if (w) again(w); return true; }
    case 'mv-open': API.openWork(d.id, x); return true;
    case 'w-retry': W.restoreJob(d.id, (tool) => API.go(tool)); return true;
    default: return false;
  }
}
export function seg(name, v) {
  if (name === 'view') { S.lib.view = v === 'list' ? 'list' : 'grid'; API.repaint('center'); API.refocus(`[data-seg="view"] [data-v="${S.lib.view}"]`); return true; }
  return false;
}
export function input(x) {
  if (x && x.id === 'hcq') { S.hcq = String(x.value || '').slice(0, 80); paintHC(); return true; }
  return false;
}
void openAuth; void planOf; void phone; void mlogo;
