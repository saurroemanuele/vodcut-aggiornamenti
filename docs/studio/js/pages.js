// NoonFrame Studio · pagine della proposta 36: Home (Novità, «Cosa creiamo oggi?», Strumenti, Trend, Recenti), Trend, MCP,
// Libreria con i dettagli a destra, Account, Piani e crediti. Tutto dai dati veri: pannelli del pannello admin, listino,
// modelli e lavori dell'account. Niente schede finte: quello che non c'è non si mostra.
import { t, $, $$, nfmt, eur, dfmt, dayHour, leftHtml, CFG, LANG, on, toast } from './core.js';
import { esc, ic, vid, LG, GOOGLE, mlogo, M, RM, phone, avHtml, paintAvatars, DSC, goTo, rewrite } from './ui.js';
import { D, isPaid, planOf, planLabel, upPlan, isTopPlan, myPeriod, yearMonth, offerForPlan, offHours, bestPack, setClipHour } from './data.js';
import { signedIn, pub, rpc } from './session.js';
import { openAuth } from './modals.js';
import { asApp } from './install.js';
import { refreshPlans, late, upLabel, renewText } from './paywall.js';
export { plansC } from './paywall.js';   // la pagina dei piani sta nel suo file, con la finestra
import * as W from './work.js';
import { failMsg } from './gen.js';
import { audioHtml } from './player.js';
import { S, WK, MODES, nameOf as title, navTitle, TOOL_IC, NAV_IC, toolIc, seg as segHtml, dd, glideAll, items, FILTERS, FILTER_K, inFilter, thumb, workCard, when, credLeft, planLeft, planPer, stateTxt, shortTitle, wave, arOf, AR_RE, runMedia, ringSvg, masonry, fewFit, keepY, frag, morph, morphIn } from './kit.js';
import * as TL from './tools.js';

let API = {};
export function init(api) {
  API = api;
  // lingua dalla pagina Account: si cambia aprendo la stessa pagina nell'altra lingua
  api.regDD((key) => (key === 'lang' ? { t: t('s.lang'), list: () => Object.keys(CFG.langs || {}).map((l) => ({ v: l, l: (CFG.langNames || {})[l] || l })), cur: () => CFG.lang, set: (v) => { const to = (CFG.langs || {})[v]; if (to && v !== CFG.lang) goTo(to + location.search + location.hash); } } : null));
  api.regDD((key) => (key === 'sort' ? { t: t('s.sort'), list: () => [{ v: 'new', l: t('s.sort.new') }, { v: 'old', l: t('s.sort.old') }], cur: () => S.lib.sort, set: (v) => { S.lib.sort = v === 'old' ? 'old' : 'new'; repaintLib(); } } : null));
  loadPanels().finally(() => thaw('news'));
  loadTrends();
  loadShowcase().finally(() => thaw('show'));
  loadCommunity();
  loadTools().finally(() => thaw('tools'));
  if (cold) { on('data', () => thaw()); on('work', () => thaw()); setTimeout(() => thaw('late'), 2000); }
  on('session', () => { loadPanels(); CATS = null; loadMe(); });
  on('ob-done', () => loadMe());
  document.addEventListener('animationend', (e) => {
    if (e.animationName !== 'mgfill' || S.r !== 'mcp' || !S.mg || S.mg.p) return;
    mgStep((S.mg.s + 1) % MG()[S.mg.a].steps.length);
  });
  for (const k of ['load', 'loadedmetadata']) document.addEventListener(k, trSize, true);
  document.addEventListener('scroll', () => { if (S.r === 'assistenza' && !hcRaf) hcRaf = requestAnimationFrame(hcNow); }, { capture: true, passive: true });
  for (const k of ['wheel', 'touchmove', 'pointerdown', 'keydown']) document.addEventListener(k, () => { hcPin = false; }, { capture: true, passive: true });
  topbar();
}
// filtri e titoli stanno nella riga della testata e si fermano prima dei suoi comandi: quanto spazio prendono (--hbw, dal bordo destro)
// lo si misura, perché cambia con la lingua, con l'accesso e con le voci che si aggiungono
function topbar() {
  const h = $('#hb');
  if (!h || !window.ResizeObserver) return;
  let last = -1;
  const ro = new ResizeObserver(() => {
    const r = h.querySelector('.hb-r');
    const w = r && r.offsetWidth ? Math.ceil(document.documentElement.clientWidth - r.getBoundingClientRect().left) : 0;
    if (w === last) return;
    last = w;
    if (w) document.body.style.setProperty('--hbw', w + 'px'); else document.body.style.removeProperty('--hbw');   // testata ancora vuota: vale la misura di base del foglio di stile
    glideAll();   // con meno spazio i filtri perdono il numero: la linea sotto quello scelto segue la parola
  });
  const see = () => { ro.disconnect(); ro.observe(h); const r = h.querySelector('.hb-r'); if (r) ro.observe(r); };
  new MutationObserver(see).observe(h, { childList: true });
  see();
}
const okLink = (u) => typeof u === 'string' && (/^#[a-z0-9-]{2,30}$/.test(u) || /^https:\/\/[^\s<>"']+$/i.test(u) || /^mailto:[^\s<>"']+$/i.test(u));
const extLink = (u) => /^https:/i.test(u) && !u.startsWith(location.origin + '/');
const linkAttrs = (u) => `href="${esc(u)}"${extLink(u) ? ' target="_blank" rel="noopener"' : ''}`;
const arrows = () => `<button type="button" class="arw" data-scr="-1" aria-label="${esc(t('s.prev'))}" disabled>${ic('chevr', 16, 2).replace('<path', '<path transform="rotate(180 12 12)"')}</button><button type="button" class="arw" data-scr="1" aria-label="${esc(t('s.next'))}">${ic('chevr', 16, 2)}</button>`;

// ------------------------------------------------------------ pannelli delle Novità (dal pannello admin, nella lingua della pagina)
const PK = 'nf.studio.panels.' + LANG, TK = 'nf.studio.tools';
const localGet = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
let PANELS = null;
try { const c = JSON.parse(localStorage.getItem(PK) || 'null'); if (Array.isArray(c)) PANELS = c; } catch (e) { /* niente */ }
// prima apertura, niente in memoria: Novità e Strumenti aspettano i loro dati (al massimo due secondi) con le forme vuote al loro posto, poi
// compaiono una volta sola, già giusti. Così niente scende o cambia ordine mentre si guarda
let cold = !PANELS || !localGet(TK);
const got = new Set();
const GHOST = '<span class="nwi" aria-hidden="true"><span class="nc sk"></span></span>';
const ghostTool = (o) => `<span class="mxi ${o.cls}"${o.tel ? ` data-tel="${o.tel}"` : ''} aria-hidden="true"><span class="mxc sk"></span></span>`;
function thaw(k) {
  if (k) got.add(k);
  if (!cold || !(k === 'late' || (['news', 'show', 'tools'].every((x) => got.has(x)) && W.V.models && D.ready))) return;
  cold = false;
  if (S.r === 'home' && !S.win) { paintNews(); paintTools(); }
}
async function loadPanels() {
  const list = await pub('studio_panels_get', { p_lang: LANG });
  if (!Array.isArray(list)) return;
  PANELS = list.filter((p) => p && typeof p.id === 'string' && p.text && typeof p.text === 'object');
  try { localStorage.setItem(PK, JSON.stringify(PANELS.filter((p) => !p.test))); } catch (e) { /* spazio pieno */ }
  if (S.r === 'home' && !S.win) paintNews();
}
const PMEDIA = { discord: 'n-discord', creators: 'creator/copertina', contest: 'contest', annuncio: 'ex-mente' };
const PIC = { discord: () => DSC(14), creators: () => ic('people', 14), contest: () => ic('trend', 14), annuncio: () => ic('bell', 14) };
function panelLink(p) {
  if (p.kind === 'creators' && !/^(#|https:)/.test(p.link || '')) return '#creator';   // la pagina del programma (creator.js), mai la mail del pannello
  if (okLink(p.link)) return p.link;
  if (p.kind === 'discord') return CFG.links.discord;
  return '';
}
// da telefono si vedono tante schede piccole: i video con la copertina non hanno autoplay, li scarica e li avvia kit.js quando stanno per entrare
// nello schermo (data-ap). Con autoplay partivano tutti insieme appena aperta la pagina, anche quelli in fondo, e la barra si apriva a scatti
const calm = (h) => (phone() ? h.replace(/( poster="[^>]*?) autoplay preload="auto" data-ap/g, '$1 data-ap preload="none"') : h);
// il video o la foto della scheda, scelti dal pannello admin: il nome di un file di docs/studio/media oppure un file caricato da lì (bucket trend,
// cartella novita/). Senza, quello di sempre del suo tipo
const NMEDIA = /^[a-z0-9][a-z0-9/-]{0,60}$/, NFILE = /^trend\/(?:novita|strumenti)\/[A-Za-z0-9_/-]{1,300}\.(mp4|jpg|jpeg|png|webp)$/;
const nExt = (u) => (typeof u === 'string' && okMedia(u) ? (NFILE.exec(u.slice(SB_PUB.length)) || [])[1] || '' : '');
function panelMedia(p) {
  const e = nExt(p.media);
  if (e === 'mp4') return vid('', true, { src: p.media, poster: nExt(p.poster) && nExt(p.poster) !== 'mp4' ? p.poster : '' });
  if (e) return `<img src="${esc(p.media)}" alt="" decoding="async">`;
  return vid(typeof p.media === 'string' && NMEDIA.test(p.media) ? p.media : PMEDIA[p.kind] || 'ex-mente', true);
}
// i testi scritti dal pannello valgono per tutte le schede solo col server nuovo (manda anche `media`): prima i creator avevano quelli di Studio
const byPanel = (p) => 'media' in p;
function panelCard(p, big, wide) {
  const T = p.kind === 'creators' && !byPanel(p) ? { chip: t('cr.title'), title: t('cr.card'), cta: t('cr.apply') } : p.text, k = p.kind === 'creators' && !p.media ? 'ugc' : 'com', link = panelLink(p);
  const s = (x) => (typeof T[x] === 'string' ? T[x] : '');
  const when = s('sub') || [s('until'), s('date')].filter(Boolean).join(' ');
  const tt = s('title'), long = tt.length > 22;
  const inner = `<span class="nc nc-${k}"><span class="nc-m">${calm(panelMedia(p))}</span><span class="nc-ov"></span>${p.test ? `<span class="nc-team">${esc(t('news.team'))}</span>` : ''}
    <span class="nc-tx">${s('chip') ? `<span class="nc-k">${(PIC[p.kind] || PIC.annuncio)()}${esc(s('chip'))}</span>` : ''}<span class="d ${long ? 'w' : ''}">${esc(tt)}</span>${when ? `<span class="nc-s">${esc(when)}</span>` : ''}
    ${s('cta') ? `<span class="nc-cta ${big ? '' : 'sm'}">${esc(s('cta'))}${ic(link && extLink(link) ? 'ext' : 'arrow', 14, 2)}</span>` : ''}</span></span>`;
  const aria = `aria-label="${esc([s('chip'), tt].filter(Boolean).join(': '))}"`;
  const cls = `nwi ${wide ? 'nw-w' : 'nw-h'}`;
  return link ? `<a class="${cls}" ${linkAttrs(link)} ${aria}>${inner}</a>` : `<span class="${cls}">${inner}</span>`;   // senza link è un avviso: si legge e basta
}
// la scheda che vende: il piano sopra il tuo (con lo sconto del primo mese se c'è), oppure la ricarica a chi ha già il più grande
// Il muro dietro: solo video fatti da noi con Studio, che girano. Tre colonne da quattro, ognuna ripetuta per lo scorrimento senza fine;
// girano solo i riquadri che si vedono (data-ap, vedi kit.js), gli altri restano sulla copertina.
const PROWALL = ['vt-anime', 'hw-ronin', 'gk-notte', 'mv-cavaliere-balla', 'mv-robot-balla', 'ex-drago', 'ex-tram', 'ed-hover', 'ex-lama', 'sw-androide', 'ex-aura', 'gk-giorno'];
// il prezzo della proposta: al mese, col primo mese scontato se c'è; chi paga l'anno lo vede contato sull'anno. Il pulsante apre sullo stesso periodo
function upPrice(up) {
  const off = offerForPlan(up.id), y = !off && myPeriod() === 'year' && up.priceYear > 0, base = y ? yearMonth(up.priceYear) : up.price;
  return { off, base, price: off ? off.price : base, per: y ? 'year' : 'month', unit: off && off.months > 1 ? t('s.mo.n', { n: off.months }) : t(off && off.once ? 'pay.first' : 'pay.per_month') };
}
function proCard() {
  const tile = (m) => `<video src="${M}${m}.mp4" poster="${M}${m}.jpg" muted loop playsinline data-ap preload="none" tabindex="-1"></video>`;
  const wall = `<span class="pm" aria-hidden="true">${[0, 1, 2].map((c) => { const im = PROWALL.slice(c * 4, c * 4 + 4).map(tile).join(''); return `<span class="pm-c">${im}${im}</span>`; }).join('')}</span>`;
  // il pagamento non è riuscito: prima di vendere altro si sistema la carta
  if (late()) return `<button type="button" class="nwi" data-act="card" aria-label="${esc(`${t('pl.fail')}. ${t('pl.card')}`)}"><span class="nc nc-pro nc-lt">${wall}<span class="nc-ov"></span>
    <span class="nc-tx"><span class="nc-k">${ic('card', 14)}${esc(t('pop.plan', { p: planLabel() }))}</span><span class="d">${esc(t('pl.fail'))}</span><span class="pr-r"><span class="nc-btn">${esc(t('pl.card'))}${ic('arrow', 14, 2)}</span></span></span></span></button>`;
  const up = upPlan();
  if (up) {
    const { off, base, price, per, unit } = upPrice(up);
    const oh = offHours();   // lo sconto a ore: al posto di «il primo mese», che sta già accanto al prezzo, quanto manca
    const tag = off && off.pct > 0 ? `<span class="pg pg-col" aria-hidden="true"><b>−${off.pct}%</b>${off.once || off.months > 1 ? `<i></i><small>${oh && oh.ends ? leftHtml(oh.ends) : esc(off.once ? t('s.first.m') : t('s.off.n', { n: off.months }))}</small>` : ''}</span>` : '';
    const aria = `${upLabel(up)}: ${t('pay.credits', { n: nfmt(up.monthly) })}, ${eur(price)} ${unit}`;
    return `<button type="button" class="nwi" data-act="up" data-per="${per}"${upLabel(up, true).length > 13 ? ' data-long' : ''} aria-label="${esc(aria)}"><span class="nc nc-pro ${tag ? 'tg-1' : ''}">${wall}<span class="nc-ov"></span>${tag}
      <span class="nc-tx"><span class="nc-k">${ic('card', 14)}${esc(t('pop.plan', { p: up.name }))}</span><span class="d">${nfmt(up.monthly)} <i>${esc(t('s.cr.month'))}</i></span>${up.tagline ? `<span class="nc-s">${esc(up.tagline)}</span>` : ''}
      <span class="pr-r"><span class="nc-btn num">${esc(upLabel(up, phone()))}${ic('arrow', 14, 2)}</span><span class="pr-p"><b>${esc(eur(price))}${off ? `<s>${esc(eur(base))}</s>` : ''}</b><small>${esc(off && off.months > 1 ? t('pay.per_month') : unit)}</small></span></span></span></span></button>`;   // con più mesi la durata la dice già la fascia
  }
  const k = isTopPlan() ? bestPack() : null;
  if (!k) return '';
  return `<button type="button" class="nwi" data-act="topup" data-pick="${esc(k.id)}" aria-label="${esc(t('pop.topup') + ': ' + nfmt(k.credits) + ' ' + t('s.cr') + ', ' + eur(k.price))}"><span class="nc nc-pro">${wall}<span class="nc-ov"></span>
    <span class="nc-tx"><span class="nc-k">${ic('coin', 14)}${esc(t('pop.topup'))}</span><span class="d">+${nfmt(k.credits)} <i>${esc(t('s.cr'))}</i></span>
    <span class="pr-r"><span class="nc-btn">${esc(t('pop.get'))}${ic('arrow', 14, 2)}</span><span class="pr-p"><b>${esc(eur(k.price))}</b></span></span></span></span></button>`;
}
// Quali schede e in che ordine lo decide il pannello admin (Studio › Novità). La prima è la grande; quella dei crediti (kind 'piano') la disegna
// proCard secondo il piano di chi guarda, dal pannello si sposta o si toglie. Al massimo quattro.
// Col server di prima la scheda dei crediti non è nell'elenco: Discord, creator, crediti
const PLAN = { kind: 'piano' };
function newsList() {
  const ps = (PANELS || []).slice();
  if (ps.some(byPanel)) {
    const l = ps.slice(0, 4), has = l.some((p) => p.kind === 'piano');
    if (!has && late()) l.splice(1, 0, PLAN);   // il pagamento non è riuscito: l'avviso si vede sempre
    return l.slice(0, 4);
  }
  const first = ps.find((p) => p.kind === 'discord') || ps[0], rest = ps.filter((p) => p !== first).slice(0, first ? 2 : 3);
  return [...(first ? [first] : []), ...rest.slice(0, 1), PLAN, ...rest.slice(1)];
}
function newsHtml() {
  const tel = phone();
  // da telefono nel riquadro con la luce blu, come Strumenti: una grande in alto e sotto due a metà; se restano in due, la seconda è larga
  const box = (n, pro, cards) => `<section class="${tel ? 'hbox nwb' : 'nwb'}" aria-labelledby="h-nw">${tel ? `<div class="sh"><h2 id="h-nw">${esc(t('news.label'))}</h2></div>` : `<h2 class="sr" id="h-nw">${esc(t('news.label'))}</h2>`}<div class="nw" id="nw" data-n="${n}"${pro ? ' data-pro' : ''}>${cards}</div></section>`;
  const wide = (i, n) => i === 0 || (n % 2 === 0 && i === n - 1), size = (h, i, n) => h.replace('class="nwi', `class="nwi ${wide(i, n) ? 'nw-w' : 'nw-h'}`);
  if (cold) return box(3, true, [0, 1, 2].map((i) => size(GHOST, i, 3)).join(''));
  const pro = proCard() || (D.ready ? '' : GHOST);   // finché il listino non arriva il posto della scheda del piano c'è già
  const l = newsList().filter((p) => p.kind !== 'piano' || pro);
  if (!l.length) return '';
  // sul computer la scheda dei crediti sta nel posto alto della seconda colonna: in quello basso il prezzo e il pulsante non ci stanno
  const at = l.findIndex((p) => p.kind === 'piano');
  if (!tel && at > 1) l.splice(1, 0, l.splice(at, 1)[0]);
  return box(l.length, l.length > 1 && l[1].kind === 'piano', l.map((p, i) => (p.kind === 'piano' ? size(pro, i, l.length) : panelCard(p, i === 0, wide(i, l.length)))).join(''));
}
function paintNews() { setBox($('#nwbox'), newsHtml()); }

// ------------------------------------------------------------ pezzi in comune di Libreria, Trend, MCP, Account, Piani e Assistenza
// Stesso linguaggio della Home (26 dic): riquadro con la linea di luce, schede a tutto video col titolo grosso, pennellata, puntini.
// Lo stile sta in css/pagine.css
const DOTS = '<i class="dots" aria-hidden="true"></i>';
const brush = (s) => `<span class="brl" data-rv aria-hidden="true"><span class="brl-p"></span><span class="brl-t">${esc(s)}</span></span>`;
const nada = () => `<section class="hbox h0 pg0 pg1">${DOTS}<h2>${esc(t('s.empty'))}</h2></section>`;   // un filtro senza niente
const bgVid = (n) => `<video src="${M}${n}.mp4" poster="${M}${n}.jpg" muted loop playsinline data-ap preload="none" tabindex="-1" aria-hidden="true"></video>`;
// chi non è entrato (Libreria, Account): una scheda sola grande quanto la pagina, dietro un muro che scorre piano come una Libreria piena.
// Solo foto e video fatti con Studio: [file, formato, 1 = video che gira]
const MUR = [
  [['ex-lama', 1.5, 1], ['nb-drago', .75], ['nb-profumo', 1], ['gk-giorno', 1.5], ['mv-cavaliere', 1]],
  [['nb-ritratto', .75], ['ex-aura', 1.5, 1], ['mv-robot', 1], ['ex-fulmini', 1.7], ['sw-ritratto', .75]],
  [['mv-robot-balla', 1, 1], ['nb-gatto', 1.5], ['mcp-ronin', .6], ['ex-treno', 1.6], ['mv-ballo', 1]],
  [['sw-vicolo', 1], ['vt-anime', 1.4, 1], ['nb-astronauta', 1.7], ['mv-cavaliere-balla', 1], ['ex-tram', .8]],
  [['ex-oro', .8], ['ex-drago', 1.5, 1], ['nb-spadaccina', 1.2], ['mv-break', 1], ['nb-volpe', 1.1]],
];
const mur = () => `<span class="mur" aria-hidden="true">${MUR.map((c) => `<span class="mur-c">${c.map(([n, a, v]) => `<span class="mur-t" style="aspect-ratio:${a}">${v ? bgVid(n) : `<img src="${M}${n}.jpg" alt="">`}</span>`).join('')}</span>`).join('')}</span>`;
const gate = (h, s) => `<section class="gate">${mur()}<div class="gate-tx"><h2>${esc(h)}</h2><p>${esc(s)}</p><button type="button" class="btn pri lg" data-act="login">${esc(t('nav.login'))}${ic('arrow', 15, 2)}</button></div></section>`;
// uno strumento come scheda della Home: video o foto a tutta scheda e titolo grosso in basso a sinistra. Per Voce, Musica e SFX un'onda,
// ognuna con la sua forma; sopra scorre la parte già suonata
const ONDA = {
  voce: (x, i) => 0.12 + 0.88 * Math.pow(Math.abs(Math.sin(x * Math.PI * 4.4 + 0.35)), 1.5) * (0.6 + 0.4 * Math.abs(Math.sin(i * 2.3))),
  musica: (x, i) => (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, x * 1.15))) * (i % 4 === 0 ? 1 : 0.42 + 0.34 * Math.abs(Math.sin(i * 1.7))),
  sfx: (x, i) => (x < 0.2 ? 0.07 : Math.min(1, 1.1 * Math.exp(-(x - 0.2) * 3.6)) * (0.62 + 0.38 * Math.abs(Math.sin(i * 1.9)))),
};
function onda(k) {
  const n = 46, bars = Array.from({ length: n }, (_, i) => `<i style="height:${Math.round(100 * Math.max(0.05, Math.min(1, ONDA[k](i / (n - 1), i))))}%"></i>`).join('');
  return `<span class="onda" aria-hidden="true"><span class="onda-a">${bars}</span><span class="onda-a onda-b">${bars}</span></span>`;
}
const TILE = {
  crea: () => bgVid('ex-mente'), foto: () => `<span class="tri" aria-hidden="true">${['ex-oro', 'nb-spadaccina', 'nb-drago'].map((n) => `<img src="${M}${n}.jpg" alt="">`).join('')}</span>`,
  voce: () => onda('voce'), musica: () => onda('musica'), sfx: () => onda('sfx'), clip: () => bgVid('clipping'),
  muovi: () => `<span class="mvs" data-sync aria-hidden="true">${bgVid('mv-break')}${bgVid('mv-robot-balla')}</span>`, sostituisci: () => bgVid('sw-androide'), modifica: () => bgVid('ed-hover'),
};
const TILE_C = { clip: 'mclip', sostituisci: 'mrecast' };
const toolTile = (k) => `<a class="mxi lz-${k}" href="#${k}" aria-label="${esc(navTitle(k) + ': ' + TL.lineOf(k))}"><span class="mxc ${TILE_C[k] || ''}"><span class="mx-ov"></span>${TILE[k]()}<span class="mx-tx"><span class="d">${esc(navTitle(k))}</span></span></span></a>`;
const toolTiles = () => `<div class="lz">${[...WK, 'clip'].map(toolTile).join('')}</div>`;
// con poche cose (meno di 6) la pagina finirebbe a metà schermo: sotto ci sono gli strumenti
const FEW = 6;
const toolsBox = () => `<section class="hbox lz-few" aria-labelledby="lzh"><div class="sh"><h2 id="lzh">${esc(t('s.g.tools'))}</h2></div>${toolTiles()}</section>`;
const srcBox = () => `<section class="hbox lz-src" aria-labelledby="lzs" hidden><div class="sh"><h2 id="lzs">${esc(t('sb.g.video'))}</h2></div><div class="lz">${W.TRANS.map(toolTile).join('')}</div></section>`;   // si vede solo quando gli altri stanno accanto (fewFit in kit.js)
// elenco cambiato (filtro, ordine, vista): si riparte dall'alto, altrimenti si aprirebbe a metà
const toTop = () => { if (phone()) window.scrollTo(0, 0); else $('#bd').scrollTop = 0; };
// una riga di linguette più larga dello schermo: dopo un ridisegno resta dov'era e quella scelta si vede tutta
let tabX = 0;
const tabKeep = (q) => { const b = $(q); tabX = b ? b.scrollLeft : 0; };
function tabShow(q) {
  const b = $(q), on = b && $('.on', b);
  if (!on) return;
  b.scrollLeft = tabX;
  const a = b.getBoundingClientRect(), c = on.getBoundingClientRect();
  const d = c.left < a.left + 30 ? c.left - a.left - 30 : c.right > a.right - 30 ? c.right - a.right + 30 : 0;
  if (d) b.scrollBy({ left: d, behavior: RM() ? 'auto' : 'smooth' });
}

// ------------------------------------------------------------ Trend (si riempie da solo dal pannello: finché è vuoto non si mostra)
const TRK = 'nf.studio.trends.' + LANG, TRH = 'nf.trend';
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
  const list = await pub('studio_trends_get', { p_lang: LANG }), was = JSON.stringify(TRENDS), had = hasTrends();
  trLoaded = true;
  if (Array.isArray(list) || !TRENDS) TRENDS = Array.isArray(list) ? list.map(cleanTrend).filter(Boolean).slice(0, 30) : [];   // rete giù: resta l'elenco di prima
  const now = JSON.stringify(TRENDS);
  try { localStorage.setItem(TRK, now); if (Array.isArray(list)) localStorage.setItem(TRH, hasTrends() ? '1' : '0'); } catch (e) { /* niente */ }
  API.repaint && API.repaint('side');
  if (S.r === 'home' && !S.win) { const b = $('#trbox'); if (b) { b.innerHTML = trendRow(); $$('.tnr', b).forEach(syncArrows); } }
  // con lo stesso elenco la pagina resta com'è: ridisegnandola pennellata e video ripartivano da capo
  // (da vuoto a pieno invece si ridisegna tutto, una volta sola)
  if (S.r === 'trend' && !S.win && now !== was) { if (had && hasTrends()) keepY(() => API.repaint('center')); else API.render(false); }
}
export const hasTrends = () => !!(TRENDS && TRENDS.length);
export const trendsKnown = () => trLoaded;
// per la barra del telefono: se i trend ci sono lo ricorda questo dispositivo, così le voci nascono al loro posto (null: prima visita, non si sa ancora)
export function trendsHint() {
  if (hasTrends()) return true;
  if (trLoaded) return false;
  try { const v = localStorage.getItem(TRH); return v == null ? null : v === '1'; } catch (e) { return false; }
}
// le anteprime piccole girano sempre anche loro, solo quando si vedono (data-ap, vedi kit.js)
const trMedia = (x, auto) => (x.video ? `<video src="${esc(x.cover)}"${x.poster ? ` poster="${esc(x.poster)}"` : ''} muted loop playsinline ${auto && !RM() ? 'autoplay preload="auto" data-ap' : `data-ap preload="${x.poster ? 'none' : 'metadata'}"`} aria-hidden="true" tabindex="-1"></video>` : `<img src="${esc(x.cover || x.poster)}" alt="" loading="lazy">`);
const TRF = ['tutti', 'video', 'foto', 'trasforma'];
const trIn = (x, f) => f === 'tutti' || (f === 'video' ? x.tool === 'crea' : f === 'foto' ? x.tool === 'foto' : W.TRANS.includes(x.tool));
// formato di un trend: quello vero del file quando si sa, poi quello chiesto al modello, poi verticale (quasi tutti arrivano dai social)
const TAR = new Map(), TALL = 1.2;
const trKey = (x) => x.cover || x.poster;
function trAr(x) {
  const m = AR_RE.exec(String((x.params || {}).aspect_ratio || ''));
  return TAR.get(trKey(x)) || (m && Number(m[2]) > 0 ? Number(m[1]) / Number(m[2]) : 9 / 16);
}
const trLong = (x) => (x.title.length > 26 ? 'lt' : '');
const trAttr = (x) => `style="--ar:${trAr(x).toFixed(4)};--tl:${x.title.length}" data-tar="${esc(trKey(x))}"`;   // --tl: un titolo lungo si scrive più piccolo
function trSize(e) {
  const x = e.target, b = x.closest && x.closest('[data-tar]'), w = x.videoWidth || x.naturalWidth, h = x.videoHeight || x.naturalHeight;
  if (!b || !w || !h || Math.abs(Math.log((w / h) / Number(b.style.getPropertyValue('--ar')))) < 0.04) return;
  const a = w / h, u = b.dataset.tar;
  TAR.set(u, a);
  for (const y of $$('[data-tar]')) if (y.dataset.tar === u) {
    y.style.setProperty('--ar', a.toFixed(4));
    if (y.matches('.ts')) y.classList.toggle('tall', a < TALL);
    if (y.matches(phone() ? '.tn-w' : '.tn-w:not(.all)')) y.classList.toggle('side', a < TALL);
  }
}
const tnKind = (x) => `<span class="tn-k">${ic(toolIc(x.tool), 13)}<span>${esc(title(x.tool))}</span></span>`;
function trendNum(x, n, rk) {   // rk: nella classifica «Prompt» sta in un pezzo suo, che sparisce intero quando non ci sta
  const i = TRENDS.indexOf(x);
  return `<button type="button" class="tn hv" ${rk ? `style="--tl:${x.title.length}"` : ''} data-trend="${i}" aria-label="${esc(n + '. ' + x.title + ', ' + t('s.tr.see'))}"><span class="tn-n" aria-hidden="true">${n}</span><span class="tn-c">${trMedia(x, false)}<span class="tn-t"><b>${esc(x.title)}</b><em>${rk ? tnKind(x) : ic(toolIc(x.tool), 13) + esc(title(x.tool))}${!x.prompt ? '' : rk ? `<span class="tn-p"><i class="sep"></i>${esc(t('s.prompt'))}</span>` : `<i class="sep"></i>${esc(t('s.prompt'))}`}</em></span></span></button>`;
}
// la prima in grande, come le due schede grandi della Home: pennellata, titolo bianco e blu, un pulsante blu. Un video verticale si vede
// intero a destra (tall), uno orizzontale riempie la scheda
function spotlight(x) {
  return `<button type="button" class="ts ${trLong(x)} ${trAr(x) < TALL ? 'tall' : ''}" ${trAttr(x)} data-trend="${TRENDS.indexOf(x)}" aria-label="${esc(t('s.tr.n1') + ': ' + x.title)}">${DOTS}<span class="ts-n" aria-hidden="true">1</span><span class="ts-m">${trMedia(x, true)}</span><span class="ts-in">${brush(t('s.tr.n1'))}<span class="ts-d">${titleHtml(x.title)}</span>${x.prompt ? `<span class="ts-q">“${esc(shortTitle(x.prompt, 140))}”</span>` : ''}<span class="ts-r"><span class="ts-go">${esc(t('s.tr.redo'))}${ic('arrow', 15, 2.1)}</span><span class="ts-l">${ic(toolIc(x.tool), 15)}${esc(title(x.tool))}</span></span></span></button>`;
}
function trendRow() {
  if (!hasTrends()) return '';
  return `<div class="sh"><h2>${esc(t('tr.trend.t'))}</h2><span class="sha"><a href="#trend">${esc(t('home.all'))}</a>${TRENDS.length > 4 ? arrows() : ''}</span></div><div class="tnr">${TRENDS.slice(0, 8).map((x, i) => trendNum(x, i + 1)).join('')}</div>`;
}
// la classifica: quattro per riga (due sul telefono) e mai un buco in fondo, perché le prime sono larghe il doppio quanto serve. In una scheda
// larga un video verticale si vede intero, col testo accanto (side); una scheda da sola prende tutta la riga (all)
function rankWide(x, n, all) {
  return `<button type="button" class="tn tn-w hv ${all ? 'all' : ''} ${trLong(x)} ${(all && !phone()) || trAr(x) < TALL ? 'side' : ''}" ${trAttr(x)} data-trend="${TRENDS.indexOf(x)}" aria-label="${esc(n + '. ' + x.title + ', ' + t('s.tr.see'))}"><span class="tn-n" aria-hidden="true">${n}</span><span class="tn-c">${trMedia(x, false)}<span class="tn-t"><b>${esc(x.title)}</b>${x.prompt ? `<span class="tn-q">“${esc(shortTitle(x.prompt, 110))}”</span>` : ''}<em>${tnKind(x)}</em></span></span></button>`;
}
function rankHtml(list) {
  const n = list.length, c = phone() ? 2 : 4, w = n === 1 ? 1 : (c - (n % c)) % c;
  return list.map((x, i) => (i < w ? rankWide(x, i + 2, n === 1) : trendNum(x, i + 2, true))).join('');
}
// sotto la classifica: la community o, se i trend sono pochi, gli strumenti
const trTail = () => (CM.length ? `<div class="hbox cmb">${cmRow()}</div>` : hasTrends() && TRENDS.filter((x) => trIn(x, S.trf)).length < FEW ? toolsBox() : '');
function paintTail() { const b = $('#trcm'); setBox(b, trTail()); if (b) $$('.tnr', b).forEach(syncArrows); }
export function trendC() {
  tabKeep('.lbar .tabs');
  if (!hasTrends()) return !trLoaded ? `<div class="ts tsk sk" aria-hidden="true"></div><div class="hbox tsk" aria-hidden="true"><div class="rk">${'<span class="tn sk"></span>'.repeat(phone() ? 2 : 4)}</div></div>`
    : `<section class="hbox h0 pg0">${DOTS}<h2>${esc(t('s.tr.none'))}</h2><p>${esc(t('s.tr.none.s'))}</p><a class="btn" href="#home">${ic('home', 16)}${esc(t('nav.home'))}</a></section>`;
  // i filtri senza niente non si mostrano; se sono tutti dello stesso tipo non c'è niente da filtrare e al loro posto sta il titolo, come in MCP
  const F = TRF.filter((k) => TRENDS.some((x) => trIn(x, k))), tabs = F.some((k) => !TRENDS.every((x) => trIn(x, k)));
  if (!tabs || !F.includes(S.trf)) S.trf = 'tutti';
  const f = S.trf, list = TRENDS.filter((x) => trIn(x, f)), lab = { tutti: t('s.f.all'), video: t('nav.video'), foto: t('nav.images'), trasforma: t('tr.title') };
  // i filtri stanno nella riga della testata, come il saluto della Home; sotto la classifica c'è tutta, senza scorrere di lato
  return `${tabs ? `<div class="ltop lbar ttop"><div class="tabs" role="group" aria-label="${esc(t('s.filter'))}"><span class="ul" aria-hidden="true"></span>${F.map((k) => `<button type="button" data-trf="${k}" class="${f === k ? 'on' : ''}" aria-pressed="${f === k}">${esc(lab[k])}<span class="num">${TRENDS.filter((x) => trIn(x, k)).length}</span></button>`).join('')}</div></div>` : `<header class="thd"><h2>${esc(t('tr.trend.t'))}</h2></header>`}
    ${spotlight(list[0])}
    ${list.length > 1 ? `<section class="hbox" aria-labelledby="rkh"><div class="sh"><h2 id="rkh">${esc(t('s.tr.top'))}</h2></div><div class="rk">${rankHtml(list.slice(1))}</div></section>` : ''}
    <div id="trcm"></div>`;
}
function pvHtml(x) {
  const m = x.model ? W.mById(x.model) : null;
  const spec = [[t('s.tool'), navTitle(x.tool)], ...(m ? [[t('s.model'), m.name]] : [])];
  return `<header class="win-h">${ic(NAV_IC[x.tool], 22)}<div class="win-tt"><h2 id="winh">${esc(x.title)}</h2></div><button type="button" class="win-x" data-act="win-x" aria-label="${esc(t('a11y.close'))}">${ic('x', 16, 2)}</button></header>
    <div class="pv-b" ${trAttr(x)}><div class="pv-v">${trMedia(x, true)}</div><div class="pv-r">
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
// Li mette online solo il pannello (Studio › Video della community), dopo averli guardati; public.studio_community_get restituisce niente
// finché «Mostra in Studio» è spento. Senza autore. Con «Proteggi la copia» il testo non arriva: si può solo provare lo stesso modello con
// le stesse impostazioni.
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
  if (S.r === 'trend') paintTail();
}
function cmCard(x, i) {
  return `<button type="button" class="cmc hv" data-cm="${i}" aria-label="${esc(x.name + ', ' + t('s.tr.see'))}">${calm(trMedia(x, true))}<span class="cmc-t"><b>${esc(x.name)}</b><em>${ic(TOOL_IC[x.tool], 13)}${esc(title(x.tool))}${x.prompt ? `<i class="sep"></i>${esc(t('s.prompt'))}` : ''}</em></span></button>`;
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
// i video della vetrina arrivano come li ha fatti il modello, anche 14 MB per 5 secondi: di questi nel sito c'è una copia leggera con la sua copertina
// (media/vetrina, stesso nome del file). Quelli nuovi, finché non hanno la copia, si vedono dal loro indirizzo
const LITE = ['bc85a1db', '54de4333', 'd4a485ee', '2c641d5b'];
function lite(x) {
  const id = (/\/([0-9a-f]{8})\.mp4$/.exec(x.cover) || [])[1];
  return LITE.includes(id) ? { ...x, cover: `${M}vetrina/${id}.mp4`, poster: `${M}vetrina/${id}.jpg` } : x;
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
const vtMedia = (x, auto) => (x.video ? `<video src="${esc(x.cover)}${x.poster || (auto && !RM()) ? '' : '#t=1.5'}"${x.poster ? ` poster="${esc(x.poster)}"` : ''} muted loop playsinline ${auto && !RM() ? 'autoplay preload="auto" data-ap' : `data-ap preload="${x.poster ? 'none' : 'metadata'}"`} aria-hidden="true" tabindex="-1"></video>` : `<img class="bg" src="${esc(x.cover)}" alt="" loading="lazy">`);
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
const HKEYS = ['happywan', 'clipping', 'muovi', 'sostituisci', 'modifica-kling', 'modifica-grok', 'mcp'];
const BKEY = /^(happywan|clipping|muovi|sostituisci|modifica-kling|modifica-grok|mcp|m:[a-z0-9][a-z0-9._-]{0,63})$/;
// ordine delle schede, deciso dal pannello: chiavi fisse, 'm:<modello>' per una scheda della vetrina e 'vetrina' = il posto delle schede
// della vetrina non elencate; vuoto = ORDER_DEF. Le prime due schede visibili sono le grandi in alto.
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
// Ordine secondo l'onboarding (`adapt`): public.studio_me_create dà solo cosa ha scelto chi è collegato nell'ultima risposta a «Cosa vuoi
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
// titoli bianco e blu. Parti: parole separate da spazi, e una parola attaccata si divide dove ricomincia una maiuscola (HappyWan →
// Happy|Wan). Senza scelta dal pannello è blu l'ultima parte, se ce n'è più d'una. Stessa regola di titleParts in
// supabase/functions/trend/vetrina.ts e in trend.js del pannello.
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
    fresh: !!x.fresh, card: (o) => vtMedia(lite(x), o.big && !phone()) }));
}

// ------------------------------------------------------------ Strumenti della Home: i modelli veri, col prezzo «da» del listino
const SWAP = '<svg class="i" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9h13l-3.5-3.5M19 15H6l3.5 3.5"/></svg>';
const CURSOR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3.5 19 12l-6.2 1.4L9.6 19.5Z" fill="#fff" stroke="#0A0D14" stroke-width="1.4" stroke-linejoin="round"/></svg>';
const LR = '<svg class="i" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 7-5 5 5 5M15 7l5 5-5 5"/></svg>';
function tools() {
  const top = [], mid = [], tail = [];
  const crea = W.mById('happywan') || W.toolModels('crea')[0];
  if (crea || !W.V.models) top.push({ hk: 'happywan', k: 'crea', go: 'crea', m: crea, name: crea ? crea.name : 'HappyWan', sub: crea ? TL.mDesc(crea, 'crea') : '', tool: 'crea',
    // un cyber-ronin sul tetto di una città al neon, fatto con HappyWan
    card: () => tv('hw-ronin', true), cc: 'dim' });
  top.push({ hk: 'clipping', k: 'clip', go: 'clip', name: t('s.clip'), sub: t('cl.hero'), clip: true,
    // la live diventa le clip verticali coi sottotitoli
    card: () => vid('clipping', true), cc: 'mclip' });
  showcase((o) => mid.push(o));
  const tr = [
    // tutti fatti con i modelli di Studio:
    // Muovi = il ballerino e il robot samurai che fa gli stessi passi; Sostituisci = l'uomo nel vicolo diventa l'androide della foto (targhetta
    // corta, senza scritta, così non copre la faccia); Kling = la moto che diventa una moto volante, con la
    // tendina che scorre; Grok = il villaggio di giorno e di notte con la pioggia
    ['muovi', 'muovi', 'kling-mc-3', false, () => `<span class="mvs" data-sync aria-hidden="true">${tv('mv-break', true)}${tv('mv-robot-balla', true)}</span><span class="rf rs" aria-hidden="true"><img src="${tp('mv-robot')}" alt="">${ic('arrow', 13, 2)}</span>`],
    // Sostituisci: il risultato porta sempre la scritta «Generato con AI» in basso a sinistra (la mette il server); nella scheda non si vede:
    // con `mrecast` il video è più alto della scheda e la parte in basso con la scritta resta fuori
    ['sostituisci', 'sostituisci', 'recast', false, () => `${tv('sw-androide', true)}<span class="rf cp" aria-hidden="true"><img src="${tp('sw-ritratto')}" alt="">${SWAP}</span>`, 'mrecast'],
    ['modifica-kling', 'modifica', 'kling-o1-edit', false, () => `<span class="wp" data-sync aria-hidden="true">${tv('ed-moto', true)}${tv('ed-hover', true)}</span><span class="wl" aria-hidden="true"></span>`],
    ['modifica-grok', 'modifica', 'grok-edit', false, () => `<span class="wp st" data-sync aria-hidden="true">${tv('gk-giorno', true)}${tv('gk-notte', true)}</span><span class="spl" aria-hidden="true"><em>${LR}</em></span>`],
  ];
  const NM = { 'kling-mc-3': 'Kling 3.0', recast: 'MiniMax Recast', 'kling-o1-edit': 'Kling O1 Edit', 'grok-edit': 'Grok Imagine Edit' };   // finché l'elenco dei modelli non arriva
  for (const [hk, tool, id, hv, card, cc] of tr) {
    const m = W.mById(id);
    if (!m && W.V.models) continue;
    tail.push({ hk, hv, k: tool, go: tool, m, name: m ? m.name : NM[id], sub: id === 'grok-edit' ? t('tr.m.grok_edit') : t(tool === 'muovi' ? 'tr.motion.h' : tool === 'sostituisci' ? 'tr.recast.h' : 'tr.v2v.h'), tool, card, model: id, ...(cc ? { cc } : {}) });
  }
  tail.push({ hk: 'mcp', k: 'mcp', go: 'mcp', name: 'MCP', sub: t('s.mcp.card'), mcp: true,
    // Claude, ChatGPT, Cursor e VS Code collegati a NoonFrame, la chat che crea il video della balena e poi le clip. Come Clipping è un
    // video curato a mano: niente grafica dal pannello
    card: () => vid('mcp', true), cc: 'mmcp' });
  // schede nascoste dal pannello fuori, poi l'ordine del pannello (e dell'onboarding): le prime due sono le grandi in alto, le altre a righe da
  // tre che si ricompongono senza buchi
  const L = arrange([...top, ...mid, ...tail].filter((o) => !HIDE.has(o.hk)));
  const big = L.slice(0, 2), rest = L.slice(2);
  big.forEach((o) => { o.big = true; o.cls = big.length === 1 ? 'mx6 mbig' : 'mw mbig'; });
  const tel = mosaic(rest);
  rest.forEach((o, i) => { o.big = false; o.cls = (rowCls(i, rest.length, false) + (o.hv ? 'hv' : '')).trim(); o.tel = tel[i]; });
  return L;
}
// Mosaico del telefono (26 dic): dopo le due grandi le schede si incastrano in fasce che riempiono sempre la riga: una larga, due a metà, una alta
// con due basse accanto (a sinistra o a destra). Qualunque ordine arrivi dal pannello si provano tutte le combinazioni e vince quella dove ogni
// video ha la forma adatta (TEL_FIT, più basso è meglio: chi sta in piedi nelle alte, la live e la moto nelle larghe), senza due fasce uguali di
// seguito: così non resta mai un buco. Conta solo per il CSS del telefono
const TEL_BANDS = { w: ['larga'], h: ['meta', 'meta'], l: ['alta', 'bassa', 'bassa'], r: ['bassa', 'alta', 'bassa'] };
const TEL_FIT = {   // larga, metà, bassa, alta
  clipping: [0, 5, 6, 9], mcp: [1, 1.5, 0, 9], happywan: [2, 1, 2, 0], muovi: [0, 1, 1.5, 5], sostituisci: [2, 1, 2, 0],
  'modifica-kling': [0, 1, 0.5, 2], 'modifica-grok': [0.5, 1, 1, 1], vetrina: [1.5, 0.5, 1, 0.5],
};
const telFit = (o, f) => (TEL_FIT[o.hk] || TEL_FIT.vetrina)[['larga', 'meta', 'bassa', 'alta'].indexOf(f)];
function mosaic(list) {
  const memo = {};
  const best = (i, last) => {
    if (i === list.length) return { c: 0, f: [] };
    const k = last + i;
    if (memo[k]) return memo[k];
    for (const [b, fs] of Object.entries(TEL_BANDS)) {
      if (i + fs.length > list.length) continue;
      const nx = best(i + fs.length, b);
      const c = nx.c + (b === last ? 2 : 0) + fs.reduce((a, f, j) => a + telFit(list[i + j], f), 0);
      if (!memo[k] || c < memo[k].c) memo[k] = { c, f: [...fs, ...nx.f] };
    }
    return memo[k];
  };
  return best(0, 'h').f;   // le due grandi in cima sono già due a metà
}
function ptHtml(o) {
  if (o.clip) return C_PER() ? `<span class="pt"><b>${nfmt(C_PER())}<small>${esc(t('s.cr.hour'))}</small></b></span>` : '';
  const f = o.m ? W.fromPrice(o.m, o.tool) : null;
  if (!f) return '';
  return `<span class="pt"><b><small>${esc(t('s.from'))}</small>${nfmt(f.n)}<small>${esc(t('s.cr.s'))}</small></b></span>`;
}
let C_PER = () => 0;
export function setClipRate(fn) { C_PER = fn; setClipHour(fn); }
function toolCard(o) {
  // solo il titolo grande: sulla scheda niente targhetta né sottotitolo; la frase resta solo per chi usa un lettore di schermo, insieme allo
  // strumento. Le due schede grandi in alto hanno sopra il titolo una pennellata blu: «Nuovo modello» per i modelli entrati da poco,
  // altrimenti «In evidenza»
  const brt = o.big ? t(o.fresh ? 'home.brnew' : 'home.brfeat') : '';
  const lbl = (brt ? brt + ': ' : '') + (o.mcp ? 'MCP' : title(o.k) + ', ' + o.name) + (o.sub ? ': ' + o.sub : '');
  const brl = brt ? `<span class="brl" data-rv aria-hidden="true"><span class="brl-p"></span><span class="brl-t">${esc(brt)}</span></span>` : '';
  const tx = `<span class="mx-tx">${brl}<span class="d">${titleHtml(o.name, BLUE[o.bk || o.hk])}</span></span>`;
  return `<a class="mxi ${o.cls}" href="#${o.go}" ${o.model ? `data-model="${esc(o.model)}"` : ''} data-mk="${esc(o.k)}"${o.tel ? ` data-tel="${o.tel}"` : ''} aria-label="${esc(lbl)}"><span class="mxc ${o.cc || ''}"><span class="mx-ov"></span>${calm(o.card(o))}${ptHtml(o)}${tx}</span></a>`;
}

// ------------------------------------------------------------ Recenti
// una riga sola: stessa altezza, ogni anteprima nel suo formato vero (rowFit in kit.js sceglie quante ne stanno);
// sul telefono una striscia da scorrere. Sulle foto niente misure in pixel, sui video la durata. I lavori in corso come
// nella Libreria (rotellina e tempo, senza scritte sotto), quelli non riusciti solo nella Libreria e nella pagina dello strumento.
function recentCard(w) {
  if (w.card) return w.card('rb');   // un progetto del Clipping disegna da sé la sua scheda (clip.js)
  const run = w.state === 'run', bad = w.state === 'bad', a = arOf(w).toFixed(4);
  const media = run ? runMedia(w) : w.kind === 'audio' ? thumb(w, 16) : w.poster || w.kind === 'image' || !w.url ? thumb(w, 16).replace('<img ', '<img class="rb-im" ') : `<video src="${esc(w.url)}#t=0.1" muted loop playsinline data-ap preload="metadata" aria-hidden="true" tabindex="-1"></video>`;
  return `<button type="button" class="rb-c ${run ? 'run' : ''} ${bad ? 'bad' : ''}" style="--ar:${a}" data-ar="${a}" data-sel="${esc(w.id)}" aria-label="${esc(w.title + ', ' + (run || bad ? stateTxt(w) : title(w.tool)))}">${media}${w.dur && w.kind !== 'image' ? `<span class="rb-d num">${esc(w.dur)}</span>` : ''}${run ? '<i class="rb-bar"></i>' : `<span class="rb-t"><b>${esc(w.title)}</b><small>${bad ? esc(stateTxt(w)) : `${esc(title(w.tool))} · ${esc(when(w.created))}`}</small></span>`}</button>`;
}
function recentHtml() {
  const list = signedIn() ? items().filter((w) => w.state !== 'bad' && w.state !== 'old').slice(0, 10) : [];
  // nel riquadro con la luce blu in alto, come Strumenti; senza lavori niente riquadro
  return list.length ? `<section class="hbox" aria-labelledby="rch"><div class="sh"><h2 id="rch">${esc(t('s.recent'))}</h2><a href="#libreria">${esc(t('nav.library'))}</a></div><div class="rb" data-row>${list.map(recentCard).join('')}</div></section>` : '';
}
// Strumenti e Recenti si ridisegnano solo se è cambiato qualcosa: altrimenti i video che girano ripartirebbero da capo a ogni
// aggiornamento dei dati (crediti, lavori, modelli)
const PAINTED = new WeakMap();
function setBox(b, h) {
  if (!b || PAINTED.get(b) === h) return;
  const at = $$('.rb.strip', b).map((x) => x.scrollLeft);   // da telefono: una striscia già fatta scorrere resta dov'era
  PAINTED.set(b, h); rewrite(b, h)(true);
  $$('.rb', b).forEach((x, i) => { if (at[i]) { x.classList.add('strip'); x.scrollLeft = at[i]; } });
}
export function paintRecent() { setBox($('#rcbox'), recentHtml()); }

// ------------------------------------------------------------ Home
export function homeC() {
  const nw = newsHtml(), mx = mxHtml(), rc = recentHtml();
  // appena la pagina è al suo posto, le scatole sanno già cosa contengono (il primo aggiornamento non le ridisegna)
  queueMicrotask(() => { [['#nwbox', nw], ['#mxbox', mx], ['#rcbox', rc]].forEach(([q, h]) => { const x = $(q); if (x) PAINTED.set(x, h); }); });
  return `<div id="nwbox">${nw}</div>
    <section class="home-q" aria-label="${esc(t('home.hello'))}">${TL.composer()}</section>
    <section class="hbox" aria-labelledby="mxh"><div class="sh"><h2 id="mxh">${esc(t('s.g.tools'))}</h2></div><div class="mx" id="mxbox">${mx}</div></section>
    <div id="trbox">${trendRow()}</div>
    <div id="cmbox">${cmRow()}</div>
    <div id="rcbox">${rc}</div>`;
}
const mxHtml = () => tools().map(cold ? ghostTool : toolCard).join('');
function paintTools() { setBox($('#mxbox'), mxHtml()); }
// il prezzo all'ora del Clipping arriva con la prima risposta del server, spesso a scheda già disegnata: si aggiunge solo quello, così i video non ripartono
export function onClipRate() {
  const b = $('#mxbox'), c = b && $('[data-mk="clip"] .mx-tx', b), h = ptHtml({ clip: 1 });
  if (!c || !h || $('.pt', c.parentNode)) return;
  const now = mxHtml();
  if (PAINTED.get(b) === now.replace(h, '')) { c.insertAdjacentHTML('beforebegin', h); PAINTED.set(b, now); } else paintTools();
}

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
// incluso nel piano, oppure il pulsante per sceglierne uno; finché l'account non è arrivato il posto resta vuoto (chi ha già un piano leggeva per un
// attimo «Scegli un piano»)
const incHtml = () => (signedIn() && !D.acct ? '<span class="mg-inc" aria-hidden="true"></span>' : isPaid() ? `<span class="mg-inc">${ic('check', 14, 2.2)}${esc(t('s.mcp.inc', { p: planLabel() }))}</span>` : `<button type="button" class="btn${signedIn() ? ' pri' : ''} mg-inc" data-act="up">${esc(t('s.mcp.need'))}</button>`);   // chi non è entrato ha già «Inizia gratis» blu nella testata
export function mcpC() {
  if (!S.mg) S.mg = { a: 0, s: 0, p: RM() };
  return `<header class="mg-hd"><div><h2>${esc(t('s.mcp.h'))}</h2><p>${esc(t('s.mcp.p'))}</p></div>${incHtml()}</header>
    <div class="mg-srv"><span class="mg-sk">${esc(t('s.mcp.srv'))}</span><code>${MCP_URL}</code><button type="button" class="btn" data-act="mcp-copy">${ic('copy', 14)}${esc(t('s.copy'))}</button></div>
    <div id="mgw">${mgHtml()}</div>
    <div class="mg-2"><section class="hbox mg-can" aria-labelledby="mgch"><div class="sh"><h2 id="mgch">${esc(t('s.mcp.can'))}</h2><span class="m">${esc(t('s.mcp.tap'))}</span></div>
    <div class="ask-g">${ASK_K.map((q, k) => `<button type="button" class="ask" data-act="ask-copy" data-q="${k}" aria-label="${esc(t('s.mcp.copyq') + ': ' + t(q))}"><span>${esc(t(q))}</span>${ic('copy', 15)}</button>`).join('')}</div></section>
    <a class="mg-ag" href="${esc(CFG.links.connect || '/collega.html')}"><span class="mxc mmcp"><span class="mx-ov"></span>${bgVid('mcp')}<span class="mx-tx"><span class="d">${esc(t('hc.go.connect'))}${ic('arrow', 22, 2)}</span></span></span></a></div>`;
}
async function copyText(s) {
  try { await navigator.clipboard.writeText(s); toast(t('s.copied')); } catch (e) { toast(t('js.err')); }
}

// ------------------------------------------------------------ Libreria
// quanti sono, come si scrive accanto al filtro. Se il server ne ha altri da mandare c'è un «+», e dove non ne è arrivato nessuno non si scrive «0»
const count = (f) => {
  const n = items().filter((w) => inFilter(w, f)).length;
  return !W.V.more || f === 'clip' ? String(n) : n ? n + '+' : '';
};
function libList() {
  let l = items().filter((w) => inFilter(w, S.lib.filter));
  if (S.lib.sort === 'old') l = l.slice().reverse();
  return l;
}
// i risultati pronti della Libreria, nell'ordine scelto (per scorrerli a schermo intero)
export const libIds = () => libList().filter((w) => w.src === 'asset' && w.state === 'ok' && w.url).map((w) => w.id);
// «Rifai»: lo strumento com'era per quel lavoro (remake in work.js); i file caricati di Trasforma vanno rimessi
export function again(w) {
  const raw = (w && w.raw) || {}, tool = w && w.tool;
  if (!tool) return;
  if (W.isText(tool)) { W.remake(tool, raw); S.focusTa = true; }
  API.go(tool);
}
// una scheda della Libreria: anteprima a tutta scheda col suo formato vero e testo dentro, in basso a sinistra, come i Recenti della Home.
// I video partono passandoci sopra (hv), quelli non riusciti restano con il motivo in chiaro (workCard)
function libCard(w) {
  if (w.card) return w.card('lc');
  if (w.state === 'bad') return workCard(w);
  // in corso non c'è ancora niente da guardare: la scheda non è mai più alta di 5:4, poi prende il formato vero
  // i formati da cinema (21:9) in una colonna stretta sarebbero più bassi di durata e titolo: la scheda si ferma poco oltre il 16:9
  const run = w.state === 'run', a = Math.min(1.9, Math.max(arOf(w), run ? 0.8 : 0)).toFixed(4), cut = !!w.cover;
  const fresh = !S.seen[w.id] && Date.now() - (Date.parse(w.created || '') || 0) < 120000;
  return `<button type="button" class="wc lc ${S.lib.sel === w.id ? 'cur' : ''} ${fresh ? 'new' : ''} ${run ? 'run' : 'hv'} ${w.kind === 'audio' ? 'lc-au' : w.tool === 'sostituisci' && !run ? 'lc-re' : ''}" style="--ar:${a}" data-ar="${a}" data-sel="${esc(w.id)}"><span class="wc-m">${run ? runMedia(w) : w.kind === 'audio' ? `<span class="au" aria-hidden="true">${wave(w.id, 96)}</span>` : thumb(w)}</span>${!run && w.dur && !cut && w.kind !== 'image' ? `<span class="lc-d num">${esc(w.dur)}</span>` : ''}${!run && w.src === 'asset' && w.kind !== 'audio' && w.url ? `<span class="wc-x" aria-hidden="true">${ic('expand', 14, 1.9)}</span>` : ''}
    <span class="lc-t"><b>${esc(w.title)}</b><small>${esc(run ? w.model || title(w.tool) : `${w.title === title(w.tool) && w.model ? w.model : title(w.tool)} · ${when(w.created)}`)}</small></span></button>`;
}
// una riga dell'elenco
const libRow = (w) => `<button type="button" class="lr ${S.lib.sel === w.id ? 'cur' : ''}" data-sel="${esc(w.id)}" role="row">${w.kind === 'audio' ? `<span class="lr-au">${ic(toolIc(w.tool) || 'voce', 16)}</span>` : `<span class="lr-m ${w.tool === 'sostituisci' && w.state === 'ok' ? 're' : ''}">${thumb(w, 14)}</span>`}<b>${esc(w.title)}</b><span class="m c-t">${esc(title(w.tool))}</span><span class="m num c-d">${esc(w.dur || '')}</span><span class="m c-q">${esc(w.model || '')}</span><span class="m c-w">${esc(when(w.created))}</span><span class="sts"><span class="dot ${w.state === 'run' ? 'run' : w.state === 'bad' ? 'bad' : ''}"></span>${esc(w.state === 'ok' ? t('s.ready') : stateTxt(w))}</span></button>`;
// pronta quando sono arrivati i risultati e i lavori in corso: la pagina si disegna una volta sola (le clip si aggiungono da sole)
const libReady = () => W.V.lib === 'err' || (!!D.user && W.V.libFor === D.user.id && W.V.jobsFor === D.user.id);
// cosa si vede adesso. k è il tipo di pagina: finché non cambia si toccano solo le schede cambiate (paintLib). Con pochi lavori, sul computer righe
// piene (fewFit in kit.js), sul telefono uno solo prende tutta la larghezza; sotto ci sono gli strumenti
let LB = null, moreBusy = false;
function libView() {
  if (!signedIn()) return { k: 'gate' };
  if (!libReady()) return { k: 'wait' };
  if (!items().length) return { k: W.V.lib === 'err' ? 'err' : 'none' };
  const l = libList(), n = l.length;
  const few = l.reduce((s, w) => s + (w.card ? .5 : 1), 0) < FEW;   // strumenti sotto. Un progetto del Clipping che disegna da sé la sua scheda (card) è basso: vale mezza
  const kind = !n ? 'zero' : S.lib.view === 'list' ? 'list' : n >= FEW ? 'grid' : !phone() ? 'few' : n === 1 ? 'one' : 'grid';
  return { k: kind + (few ? '+' : ''), kind, few, l: l.map((w) => [w.id, kind === 'list' ? libRow(w) : libCard(w)]) };
}
// «Carica altri»: mentre arrivano gli altri la rotellina sta dentro il pulsante, che resta com'è. Se i risultati non si caricano si vede qui
function moreHtml() {
  if (W.V.lib === 'err') return `<p class="m">${esc(t('tr.res.err'))}</p><button type="button" class="btn" data-act="lib-retry">${ic('retry', 16)}${esc(t('pay.retry'))}</button>`;
  if (!W.V.more || S.lib.filter === 'clip') return '';
  return `<button type="button" class="btn ${moreBusy ? 'busy' : ''}" data-act="lib-more"${moreBusy ? ' aria-disabled="true" aria-busy="true"' : ''}>${esc(t('s.lib.more'))}</button>`;
}
function paintMore() { const b = $('#lbm'); if (b) morphIn(b, frag(moreHtml())); }
async function loadMore() {
  if (moreBusy) return;
  const n = libList().length;
  moreBusy = true;
  paintMore();
  for (let i = 0; i < 50 && W.V.lib === 'busy'; i++) await new Promise((r) => setTimeout(r, 200));   // l'elenco si stava già rinnovando da solo
  await W.loadLib(false);
  const f = document.activeElement, had = f && f.closest('#lbm');
  moreBusy = false;
  paintMore();
  // erano gli ultimi: il pulsante non c'è più e chi usa la tastiera riparte dal primo arrivato
  if (had && !f.isConnected) { const w = libList()[n], x = w && $(`#lbb [data-sel="${w.id}"]`); if (x) x.focus({ preventScroll: true }); }
}
// filtri, ordine e vista. L'ordine tiene il posto della voce più lunga: scegliendo l'altra la tendina non cambia misura
const lbar = (wait) => { const old = S.lib.sort === 'old'; return `<div class="ltop lbar"><div class="tabs" role="group" aria-label="${esc(t('s.filter'))}"><span class="ul" aria-hidden="true"></span>${FILTERS.map((k) => `<button type="button" data-filter="${k}" class="${S.lib.filter === k ? 'on' : ''}" aria-pressed="${S.lib.filter === k}">${esc(t(FILTER_K[k]))}<span class="num ${wait ? 'w' : ''}">${wait ? (k === 'tutti' ? '00' : '0') : count(k)}</span></button>`).join('')}</div>
      <div class="ltools">${dd('sort', `<span class="dd2"><span>${esc(t(old ? 's.sort.old' : 's.sort.new'))}</span><span aria-hidden="true">${esc(t(old ? 's.sort.new' : 's.sort.old'))}</span></span>`)}${segHtml('view', ['grid', 'list'], S.lib.view, [[ic('lib', 16), t('s.grid')], [ic('list', 16), t('s.list')]], 'ic')}</div></div>`; };
const LSK = `<div class="wg lsk" data-mas data-txt="0" aria-hidden="true">${[1.7, .75, 1, 1.4, 1, 1.7, .6, 1.5, 1.2, .8, 1.7, 1, .75, 1.4, 1, 1.7].map((a) => `<span class="wc sk" style="--ar:${a}" data-ar="${a}"><span class="wc-m"></span></span>`).join('')}</div>`;
export function libC() {
  tabKeep('.lbar .tabs');
  const v = LB = libView();
  if (v.k === 'gate') return gate(t('s.lib.guest'), t('s.lib.guest.s'));
  if (v.k === 'wait') return lbar(true) + LSK;
  if (v.k === 'err') return `<section class="hbox h0 pg0 pg1">${DOTS}<h2>${esc(t('tr.res.err'))}</h2><button type="button" class="btn" data-act="lib-retry">${ic('retry', 16)}${esc(t('pay.retry'))}</button></section>${toolsBox()}`;
  if (v.k === 'none') return `<section class="hbox h0 lz0">${DOTS}<header class="lz-h"><h2>${esc(t('s.lib.none'))}</h2><p>${esc(t('s.lib.none.s'))}</p></header>${toolTiles()}</section>`;
  const cards = v.l.map((x) => x[1]).join(''), end = `<div class="lib-more" id="lbm">${moreHtml()}</div>${v.few ? toolsBox() : ''}`;
  const body = v.kind === 'few' ? `<div class="wgf" data-few>${cards}${end}${srcBox()}</div>`
    : v.kind === 'zero' ? nada() + end
    : v.kind === 'one' ? `<div class="lc1">${cards}</div>${end}`
    : v.kind === 'grid' ? `<div class="wg" data-mas data-txt="0">${cards}</div>${end}`
    : `<div class="lst" role="table"><div class="lr hd" role="row"><span></span><span>${esc(t('s.col.title'))}</span><span class="c-t">${esc(t('s.tool'))}</span><span class="c-d">${esc(t('tr.p.duration'))}</span><span class="c-q">${esc(t('s.model'))}</span><span class="c-w">${esc(t('s.col.date'))}</span><span>${esc(t('s.col.state'))}</span></div>${cards}</div>${end}`;
  return `${lbar(false)}<div id="lbb">${body}</div>`;
}
// Dati cambiati (un lavoro va avanti, arrivano le clip, altri risultati): si toccano solo le schede cambiate, così la pagina non salta, le anteprime
// non lampeggiano e chi usa la tastiera non perde il posto. false = è cambiato il tipo di pagina, va ridisegnata (repaint in studio.js)
export function paintLib() {
  const v = libView(), box = $('#lbb');
  if (!LB || LB.k !== v.k || (v.l && !box)) return false;
  if (!v.l) return true;
  const was = new Map(LB.l), old = new Map($$('[data-sel]', box).map((x) => [x.dataset.sel, x.closest('.wcw') || x]));
  let moved = v.l.length !== LB.l.length || v.l.some(([id], i) => id !== LB.l[i][0]);
  const now = v.l.map(([id, h]) => {
    const x = old.get(id);
    if (x && was.get(id) === h) return x;
    const y = frag(h).firstElementChild;
    if (!x || x.tagName !== y.tagName) { moved = true; return y; }
    if (x.dataset.ar !== y.dataset.ar) moved = true;
    morph(x, y);
    return x;
  });
  if (moved) keepY(() => {
    const f = document.activeElement, on = f && box.contains(f);
    now.forEach((x, i) => { x.dataset.i = i; });
    if (v.kind === 'few') fewFit($('.wgf', box), now);
    else if (v.kind === 'grid') masonry($('.wg', box), false, now);
    else if (v.kind === 'one') $('.lc1', box).replaceChildren(...now);
    else if (v.kind === 'list') { const g = $('.lst', box); g.replaceChildren(g.firstElementChild, ...now); }
    if (on && f.isConnected && document.activeElement !== f) f.focus({ preventScroll: true });
  });
  $$('.lbar [data-filter] .num').forEach((x) => { const c = count(x.parentElement.dataset.filter); if (x.textContent !== c) x.textContent = c; });
  paintMore();
  LB = v;
  return true;
}
function repaintLib() { if (S.r === 'libreria') { API.repaint('center'); toTop(); } }
// dettagli del lavoro scelto (a destra; sul telefono nel foglio)
let CLIP_ACT = () => '';
export function setClipDetails(fn) { CLIP_ACT = fn; }
export function libProps() {
  if (!signedIn()) return null;
  // finché l'elenco non c'è, il riquadro ha già il suo posto: così la pagina accanto non cambia larghezza quando arriva
  if (!libReady()) return { t: t('s.details'), id: 'wait', b: `<div class="ps psk" aria-hidden="true"><span class="dpv" style="--ar:1.7778"></span>${'<i></i>'.repeat(7)}</div>` };
  const all = items();
  const w = all.find((x) => x.id === S.lib.sel) || all.find((x) => inFilter(x, S.lib.filter));
  if (!w) return null;
  if (w.src === 'clip') return { t: t('s.details'), id: w.id, b: CLIP_ACT(w) };
  const raw = w.raw || {}, m = W.mById(raw.model);
  // anteprima col formato vero; un risultato pronto (foto o video) si apre a schermo intero
  const open = w.state === 'ok' && w.url && w.kind !== 'audio';
  const media = w.state === 'bad' ? '' : w.state === 'run' ? runMedia(w) : w.state !== 'ok' || !w.url ? `<span class="dpv0">${thumb(w, 22, true)}</span>`
    : w.kind === 'image' ? `<img src="${esc(w.url)}" alt="">`
    : w.kind === 'audio' ? `<span class="dpv-au">${audioHtml(w.url, wave(w.id))}</span>`
    : `<video src="${esc(w.url)}#t=0.1" muted playsinline preload="metadata" aria-hidden="true" tabindex="-1"></video><span class="dpv-p" aria-hidden="true">${ic('play', 18, 1.6)}</span>`;
  const size = w.kind === 'image' && raw.width && raw.height ? `${raw.width}×${raw.height}` : '';
  const rows = [...(m ? [[t('s.model'), m.name]] : []), [t('s.col.date'), dayHour(w.created)], ...(size ? [[t('s.dim'), size]] : w.dur ? [[t('s.size'), w.dur]] : []), ...(w.credits && w.state !== 'bad' ? [[t('tab.credits'), nfmt(w.credits)]] : []), [t('s.col.state'), w.state === 'ok' ? t('s.ready') : stateTxt(w)]];
  const id = raw.id;
  const qb = (a, icn, k, cls = '') => `<button type="button" class="qb ${cls}" data-act="${a}" data-id="${esc(id)}">${ic(icn, 14)}${esc(t(k))}</button>`;
  let acts = '';
  if (w.state === 'ok') acts = `<button type="button" class="btn pri lg" data-act="w-dl" data-id="${esc(id)}">${ic('down', 16, 2)}${esc(t('tr.dl'))}</button><button type="button" class="btn lg" data-act="w-again" data-id="${esc(w.id)}">${ic('retry', 16)}${esc(t('s.again'))}</button>
    <div class="qa">${qb('w-rep', 'flag', 'tr.report')}${qb('w-del', 'trash', 'tr.del', 'del')}</div>${w.kind === 'video' || w.kind === 'image' ? `<p class="note">${ic('info', 14)}${esc(t('s.ai.mark'))}</p>` : ''}`;
  else if (w.state === 'run') acts = `<p class="dnote">${esc(t(raw.status === 'queued' ? 'tr.job.queued' : 'tr.job.running'))}. ${esc(t('tr.job.away'))}</p><button type="button" class="btn lg" data-act="w-cancel" data-id="${esc(id)}">${esc(t('tr.job.cancel'))}</button>`;
  else acts = `<p class="dnote">${esc(t(raw.status === 'cancelled' ? 'tr.job.cancelled' : 'tr.job.failed'))}${raw.status === 'cancelled' ? '' : `<span class="dwhy">${esc(failMsg(raw))}</span>`}</p>${W.jobsRec()[id] ? `<button type="button" class="btn pri lg" data-act="w-retry" data-id="${esc(id)}">${ic('retry', 16)}${esc(t('tr.job.retry'))}</button>` : ''}<div class="qa">${qb('w-hide', 'trash', 'tr.del', 'del')}</div>`;
  const pv = !media ? '' : open
    ? `<button type="button" class="dpv dpv-o" style="--ar:${arOf(w).toFixed(4)}" data-act="mv-open" data-id="${esc(w.id)}" aria-label="${esc(t('s.mv.open'))}">${media}<span class="dpv-x" aria-hidden="true">${ic('expand', 14, 1.9)}</span></button>`
    : `<div class="dpv ${w.kind === 'audio' ? 'au' : ''} ${w.state === 'run' ? 'run' : ''}" style="--ar:${arOf(w).toFixed(4)}">${media}</div>`;
  return { t: t('s.details'), id: w.id, b: `<div class="ps">${pv}<div class="dk">${ic(toolIc(w.tool) || 'crea', 14)}${esc(title(w.tool))}</div><div class="dt">${esc(raw.prompt ? shortTitle(raw.prompt, 160) : w.title)}</div>
    <dl class="dl">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>
    <div class="ps bcol">${acts}</div>` };
}

// ------------------------------------------------------------ Account
// in cima chi sei; poi crediti e abbonamento affiancati (quello che si può comprare ha dietro il muro dei video, come la scheda Pro della
// Home); poi gli ultimi lavori e i collegamenti a riquadri. Si ridisegna solo se cambia qualcosa: i video non ripartono da capo
const planWall = () => `<span class="pm" aria-hidden="true">${[0, 1, 2].map((c) => { const im = PROWALL.slice(c * 4, c * 4 + 4).map(bgVid).join(''); return `<span class="pm-c">${im}${im}</span>`; }).join('')}</span>`;
export function accountC() {
  if (!signedIn()) return gate(t('acc.need'), t('acc.need_s'));
  const h = accountHtml();
  queueMicrotask(() => { const b = $('#acbox'); if (b) PAINTED.set(b, h); });
  return `<div id="acbox">${h}</div>`;
}
// i tuoi lavori hanno la loro scatola: arrivano dopo e cambiano da soli, senza far ripartire i video della scheda del piano
function accWorks() {
  const all = items(), works = all.filter((w) => w.state !== 'bad' && w.state !== 'old'), bad = W.V.lib === 'err';   // old: clip scadute, restano solo in Libreria
  const head = (n, r) => `<div class="sh"><h2 id="acwh">${esc(t('s.works'))}${n ? `<span class="num">${nfmt(n)}${W.V.more ? '+' : ''}</span>` : ''}</h2>${r}</div>`;
  if (!libReady()) return `<section class="hbox" aria-busy="true">${head(0, '')}<div class="rb" data-row aria-hidden="true">${[1.7778, .5625, 1, 1.7778, 1.5, .75, 1.7778, 1].map((a) => `<span class="rb-c sk" style="--ar:${a}" data-ar="${a}"></span>`).join('')}</div></section>`;
  if (works.length) return `<section class="hbox" aria-labelledby="acwh">${head(all.length, `<a href="#libreria">${esc(t('nav.library'))}</a>`)}<div class="rb" data-row>${works.slice(0, 10).map(recentCard).join('')}</div></section>`;
  return `<section class="hbox lz6" aria-labelledby="acwh">${head(0, bad ? `<span class="m">${esc(t('tr.res.err'))}</span><button type="button" class="btn" data-act="lib-retry">${ic('retry', 15)}${esc(t('pay.retry'))}</button>` : `<span class="m">${esc(t('s.lib.none.s'))}</span>`)}${toolTiles()}</section>`;
}
const paintAccWorks = () => setBox($('#acwk'), accWorks());
function accountHtml() {
  const u = D.user || {}, a = D.acct;
  if (!a) return `<section class="hbox h0 pg0${D.err ? '' : ' wt'}">${DOTS}<h2>${esc(t(D.err ? 'acc.err' : 'acc.loading'))}</h2></section>`;
  const pl = planLeft(), ex = Math.max(0, a.extra || 0), paid = isPaid(), per = planPer(), bad = late(), up = bad ? null : upPlan(), pr = up ? upPrice(up) : null;
  const renew = bad ? t('pl.fail') : (renewText() || (a.planUntil ? t(a.nextGrant ? 'acc.until' : 'acc.ends', { d: dfmt(a.planUntil, { day: 'numeric', month: 'long' }) }) : '')).replace(/\.$/, '');
  const go = (href, icon, label, right, out) => `<a class="acx-g" href="${esc(href)}"${out ? ' target="_blank" rel="noopener"' : ''}><span class="acx-i">${icon}</span><span class="al">${esc(label)}</span>${right ? `<em class="num">${esc(right)}</em>` : ''}${ic(out ? 'ext' : 'chevr', out ? 14 : 16, out ? 1.9 : 2).replace('class="i"', 'class="i ar"')}</a>`;
  return `<div class="acx">
    <section class="hbox h0 acx-me">${DOTS}<span class="acx-av">${ringSvg()}${avHtml(u)}</span><div class="acx-who"><h2>${esc(u.name || u.email || '')}</h2><p>${GOOGLE}<span>${esc(u.name && u.email ? u.email : t('acc.google'))}</span></p></div>
      <button type="button" class="btn" data-act="pedit">${ic('pen', 15)}${esc(t('s.edit'))}</button></section>
    <div class="acx-2">
      <section class="pan acx-cr">${DOTS}
        <div class="ah"><h3>${esc(t('tab.credits'))}</h3><button type="button" class="btn" data-act="topup">${ic('plus', 15, 2)}${esc(t('s.go.more'))}</button></div>
        <div class="abig num">${nfmt(credLeft())}<span>${esc(t('s.cr'))}</span></div>
        ${paid && (pl || ex) ? `<div class="asplit" aria-hidden="true"><i class="a" style="flex:${pl}"></i><i class="b" style="flex:${ex}"></i></div>
        <div class="aleg"><span><i class="a"></i>${esc(t('acc.monthly'))}<b class="num">${nfmt(pl)}</b></span><span><i class="b"></i>${esc(t('acc.extra'))}<b class="num">${nfmt(ex)}</b></span></div>` : ''}
        <p class="anote">${esc(t(paid ? 's.cr.what' : 's.cr.free'))}</p>
      </section>
      <section class="pan acx-pl ${up ? 'sell' : ''}">${up ? planWall() : DOTS}
        <div class="ah"><h3>${esc(t('s.sub'))}</h3>${paid ? `<button type="button" class="btn" data-act="portal">${esc(t('acc.manage'))}</button>` : ''}</div>
        <div class="acx-pn ${paid ? '' : 'fr'}">${esc(paid ? planLabel() : t('pop.free'))}</div><p class="num">${paid ? [per ? t('pay.credits', { n: nfmt(per) }) : '', renew].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join('') : esc(t('acc.free_s'))}</p>
        ${bad ? `<div class="pr-r"><button type="button" class="btn pri" data-act="card">${esc(t('pl.card'))}</button></div>` : up ? `<div class="pr-r"><button type="button" class="btn pri num" data-act="up" data-per="${pr.per}">${esc(upLabel(up))}${ic('arrow', 14, 2)}</button><span class="pr-p"><b>${esc(eur(pr.price))}${pr.off ? `<s>${esc(eur(pr.base))}</s>` : ''}</b><small>${esc(pr.unit)}</small></span></div>` : !paid ? `<div class="pr-r"><a class="btn" href="#piani">${esc(t('acc.choose'))}</a></div>` : ''}
      </section>
    </div>
    <div class="acx-w" id="acwk"></div>
    <div class="acx-3">
      ${phone() && !asApp() ? `<button type="button" class="acx-g acx-app" data-act="app" aria-haspopup="dialog"><span class="acx-i">${ic('s-app', 18)}</span><span class="al">${esc(t('app.menu'))}</span>${ic('chevr', 16, 2).replace('class="i"', 'class="i ar"')}</button>` : ''}
      ${go(CFG.links.help, ic('help', 18), t('pop.help'))}
      ${go(CFG.links.discord, DSC(18), t('news.discord.chip'), '', true)}
      ${go('#mcp', ic('s-mcp', 18), 'MCP')}
      ${go(`${CFG.links.contact}?subject=Enterprise`, ic('office', 18), t('nav.enterprise'), t('s.ent.s'))}
      <div class="acx-g"><span class="acx-i">${ic('globe', 18)}</span><span class="al">${esc(t('s.lang'))}</span>${dd('lang', `<span>${esc((CFG.langNames || {})[CFG.lang] || CFG.lang)}</span>`, '', 'adl')}</div>
      <button type="button" class="acx-g" data-act="logout"><span class="acx-i">${ic('logout', 18)}</span><span class="al">${esc(t('acc.logout'))}</span></button>
    </div>
  </div>`;
}

// ------------------------------------------------------------ Centro assistenza (#assistenza, #assistenza/<domanda>)
// [categoria, icona, [[domanda, dove porta]]]: testi hc.<domanda>.q e .a, categorie hc.c.<categoria>.
// Solo risposte controllate su termini, privacy e testi di Studio: niente prezzi, niente cose non ancora online.
const HC = [
  ['inizio', 's-home', [['cosa'], ['scarica'], ['entra'], ['inapp'], ['libreria', 'lib']]],
  ['crediti', 'coin', [['crediti', 'piani'], ['saldo', 'account'], ['scadenza'], ['cambio', 'piani'], ['annuale', 'piani'], ['disdetta', 'account'], ['pagato', 'mail'], ['rimborso', 'mail']]],
  ['crea', 's-video', [['modello'], ['tempo', 'lib'], ['annulla'], ['durata'], ['marchio'], ['elimina', 'lib']]],
  ['clip', 's-clip', [['clip', 'clip'], ['lunghezza'], ['modificaclip', 'clip'], ['clipdurata'], ['mcp', 'mcp'], ['mcplimiti', 'connect']]],
  ['problemi', 'retry', [['fallito'], ['bloccato'], ['risultato'], ['pochi', 'piani']]],
  ['sicurezza', 'flag', [['regole', 'terms'], ['etichetta'], ['pausa'], ['segnala'], ['faccia', 'report']]],
  ['account', 'user', [['google'], ['addestra'], ['profilo', 'account'], ['dati', 'mail'], ['cookie', 'cookie']]],
];
const HC_GO = {
  piani: () => ['#piani', t('hc.go.piani')], account: () => ['#account', t('hc.go.account')], lib: () => ['#libreria', t('hc.go.lib')],
  clip: () => ['#clip', t('hc.go.clip')], mcp: () => ['#mcp', t('hc.go.mcp')], mail: () => [CFG.links.contact, t('hc.mail')],
  connect: () => [CFG.links.connect, t('hc.go.connect'), 1], terms: () => [CFG.links.terms, t('hc.go.terms'), 1],
  cookie: () => [CFG.links.privacy + '#cookie', t('hc.go.cookie'), 0, ' data-cookie'], report: () => [CFG.links.report, t('foot.report'), 1],
};
const hcQ = (id) => t('hc.' + id + '.q'), hcA = (id) => t('hc.' + id + '.a');
const hcAll = () => HC.flatMap(([c, , qs]) => qs.map(([id, go]) => ({ c, id, go })));
const nrm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[‘’´`ʼ]/g, "'").replace(/ß/g, 'ss').replace(/œ/g, 'oe');
// per la ricerca in alto (⌘K)
export const hcFaq = () => hcAll().map((x) => ({ id: x.id, q: hcQ(x.id), a: hcA(x.id) }));
const hcLink = (h, icon, label, out) => `<a class="acx-g" href="${esc(h)}"${out ? ' target="_blank" rel="noopener"' : ''}><span class="acx-i">${icon}</span><span class="al">${esc(label)}</span>${ic(out ? 'ext' : 'chevr', out ? 14 : 16, out ? 1.9 : 2).replace('class="i"', 'class="i ar"')}</a>`;
function hcItem(x, open, cat) {
  const g = x.go && HC_GO[x.go] ? HC_GO[x.go]() : null;
  const go = g && g[0] ? `<a class="hc-go" href="${esc(g[0])}"${g[2] ? ' target="_blank" rel="noopener"' : ''}${g[3] || ''}>${esc(g[1])}${ic(g[2] ? 'ext' : 'chevr', 13, 2)}</a>` : '';
  return `<div class="hc-i${open ? ' open' : ''}" id="hq-${x.id}"><h3><button type="button" class="hc-q" data-hcq="${x.id}" aria-expanded="${open}" aria-controls="ha-${x.id}"><span>${esc(hcQ(x.id))}${cat ? `<small>${esc(t('hc.c.' + x.c))}</small>` : ''}</span>${ic('chev', 16, 2)}</button></h3><div class="hc-a" id="ha-${x.id}" role="region" aria-label="${esc(hcQ(x.id))}"><div><p>${esc(hcA(x.id))}</p>${go}</div></div></div>`;
}
// Ricerca: contano le parole che dicono qualcosa, senza articoli e domande («come disdico l'abbonamento» → disdico, abbonamento), confrontate
// dall'inizio così vanno bene anche al plurale, coniugate o scritte a metà; se c'è quella giusta, le somiglianti alla lontana non contano. Prima le
// risposte con tutte le parole; se non ce ne sono, le più vicine e per ogni parola la domanda che ne parla: conta di più una parola rara e una
// trovata nella domanda, di meno una trovata solo nel nome della categoria
const HC_SKIP = new Set(`come cosa quando quanto quanta quanti quante perche dove chi che qual quale quali con per del dello della dei degli delle dal dalla dai nel nella sul sulla uno una gli non mio mia miei mie tuo tua suo sua voglio vorrei posso puo devo fare faccio avere sono siete hai questo questa
how what when where why who which the and for with from not can could does did how much many want would like need have has are you your mine this that make get
comment quoi que quel quelle quels quelles quand combien pourquoi les des une est sont avec pour dans sur mon mes ton tes son ses vous nous puis peux veux voudrais dois avoir faire pas cette
wie was wann wer warum wieso welche welcher welches der die das den dem des ein eine einen einem einer und mit von fur auf ich mein meine meinen kann konnen mochte will muss habe haben ist sind nicht mir man
como quanto quanta quantos quantas quando onde porque por qual quais que com para uma uns meu meus minha minhas seu sua quero queria posso preciso devo ter fazer nao isso este esta
cuando cuanto cuanta cuantos cuantas donde cual cuales con los las una unos mis tus quiero quisiera puedo debo tener hacer esto`.split(/\s+/));
const hcWords = (s) => [...new Set(nrm(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !HC_SKIP.has(w)))];
function hcFind(q) {
  const sp = (s) => nrm(s).split(/[^a-z0-9]+/), all = hcAll().map((x) => ({ x, q: sp(hcQ(x.id)), a: sp(hcA(x.id)), c: sp(t('hc.c.' + x.c)) }));
  const like = (w, l) => Math.max(0, ...l.map((v) => { let i = 0; while (i < w.length && v[i] === w[i]) i++; const k = i === w.length ? 1 : i > 3 ? i / Math.max(w.length, v.length) : 0; return k < 0.5 ? 0 : k; }));
  const W2 = hcWords(q).map((w) => {
    const hit = all.map((o) => [like(w, o.q), like(w, o.a), like(w, o.c)]), top = Math.max(...hit.map(([a, b]) => Math.max(a, b))) * 0.75;
    const in_ = hit.map(([a, b, c]) => (a && a >= top ? 2 * a : b && b >= top ? b : c >= top ? c * 0.4 : 0)), n = in_.filter(Boolean).length;
    return { in_, w: n ? Math.log(1 + all.length / n) : 0 };
  });
  if (!W2.length) { const k = nrm(q); return all.filter((o) => nrm(hcQ(o.x.id) + ' ' + hcA(o.x.id)).includes(k)).map((o) => o.x); }   // una o due lettere: come si scrivono
  const r = all.map((o, i) => ({ x: o.x, i, full: W2.every((k) => k.in_[i]), s: W2.reduce((s, k) => s + k.w * k.in_[i], 0) })).filter((o) => o.s).sort((a, b) => b.full - a.full || b.s - a.s);
  const full = r.filter((o) => o.full), own = new Set(W2.map((k) => r.find((o) => k.in_[o.i] >= 1)));
  return (full.length ? full : r.filter((o) => own.has(o) || o.s >= r[0].s * 0.5).slice(0, 6)).map((o) => o.x);
}
function hcBody() {
  const q = S.hcq.trim();
  if (!nrm(q)) return HC.map(([c, , qs]) => `<section class="hc-s pan" id="hc-${c}" aria-labelledby="hch-${c}"><h2 id="hch-${c}">${esc(t('hc.c.' + c))}</h2><div class="hc-l">${qs.map(([id, go]) => hcItem({ c, id, go }, S.hc === id)).join('')}</div></section>`).join('');
  const hits = hcFind(q);
  if (!hits.length) return `<section class="hc-s pan">${DOTS}<p class="hc-none" role="status">${esc(t('hc.none', { q }))}</p></section>`;
  return `<section class="hc-s pan"><p class="hc-n num" role="status">${esc(t('hc.res', { n: hits.length }))}</p><div class="hc-l">${hits.map((x) => hcItem(x, hits.length === 1, true)).join('')}</div></section>`;
}
// il titolo bianco e blu: è blu l'ultima parola, anche dopo un trattino (in tedesco «Hilfe-Center» restava tutto bianco)
function hcTitle() {
  const s = t('pop.help'), i = Math.max(s.lastIndexOf(' '), s.lastIndexOf('-')) + 1;
  return i ? `${esc(s.slice(0, i))}<i>${esc(s.slice(i))}</i>` : esc(s);
}
export function helpC() {
  return `<div class="hc${S.hcq.trim() ? ' srch' : ''}">
    <header class="hbox h0 hc-h">${DOTS}<span class="hc-t" aria-hidden="true">${hcTitle()}</span><p>${esc(t('hc.sub'))}</p>
      <label class="hc-f">${ic('search', 19)}<input id="hcq" type="search" value="${esc(S.hcq)}" placeholder="${esc(t('hc.search'))}" aria-label="${esc(t('hc.search'))}" aria-controls="hcb" autocomplete="off" spellcheck="false" enterkeyhint="search" maxlength="80"></label></header>
    <div class="hc-w">
      <div class="hc-side"><nav class="hc-nav" aria-label="${esc(t('hc.cats'))}">${HC.map(([c, icon]) => `<button type="button" data-hcc="${c}">${ic(icon, 17)}<span>${esc(t('hc.c.' + c))}</span></button>`).join('')}</nav>
        <section class="pan hc-more" aria-labelledby="hcmt"><div class="hc-mh"><h2 id="hcmt">${esc(t('hc.more.t'))}</h2><p>${esc(t('hc.more.s'))}</p></div>
          ${hcLink(CFG.links.contact, ic('mail', 18), t('hc.mail'))}
          ${hcLink(CFG.links.discord, DSC(18), t('news.discord.chip'), true)}
          ${hcLink(CFG.links.report, ic('flag', 18), t('foot.report'), true)}
        </section></div>
      <div class="hc-m" id="hcb">${hcBody()}</div>
    </div>
  </div>`;
}
// La categoria che si sta leggendo, accesa nell'elenco a sinistra (sul telefono la riga in alto la tiene in vista): l'ultima arrivata in alto; in
// fondo alla pagina l'ultima di tutte, che è troppo corta per arrivarci. Quella scelta nell'elenco resta accesa finché non si scorre a mano
let hcPin = false, hcRaf = 0;
function hcNow() {
  hcRaf = 0;
  if (S.r !== 'assistenza' || hcPin) return;
  const secs = $$('.hc-s[id]'), sc = phone() ? document.scrollingElement : $('#bd');
  if (!secs.length) { hcMark(''); return; }
  const line = phone() ? 170 : sc.getBoundingClientRect().top + 130, end = sc.scrollTop > 0 && sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 3;
  const c = end ? secs[secs.length - 1] : secs.filter((s) => s.getBoundingClientRect().top <= line).pop() || secs[0];
  if (!c.classList.contains('hc-now')) { $$('.hc-now').forEach((s) => s.classList.remove('hc-now')); c.classList.add('hc-now'); hcMark(c.id.slice(3)); }
}
function hcSet(c) { hcPin = true; $$('.hc-now').forEach((x) => x.classList.remove('hc-now')); hcMark(c); }
function hcMark(c) {
  const nav = $('.hc-nav');
  if (!nav) return;
  let on = null;
  $$('[data-hcc]', nav).forEach((b) => { const y = b.dataset.hcc === c; b.classList.toggle('on', y); if (y) { b.setAttribute('aria-current', 'true'); on = b; } else b.removeAttribute('aria-current'); });
  if (on && phone()) nav.scrollTo({ left: Math.max(0, on.offsetLeft - 16), behavior: RM() ? 'auto' : 'smooth' });
}
function paintHC() {
  const b = $('#hcb'), w = $('.hc');
  if (!b) return;
  b.innerHTML = hcBody();
  if (w) w.classList.toggle('srch', !!S.hcq.trim());
  hcPin = false; hcNow();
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
  hcSet(c);
  s.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' });
}

// ------------------------------------------------------------ dopo il disegno, dati cambiati
export function syncArrows(row) {
  const sh = row.previousElementSibling, max = row.scrollWidth - row.clientWidth - 2;
  if (!sh) return;
  const [a, b] = $$('.arw', sh), f = document.activeElement;
  if (a) a.disabled = row.scrollLeft <= 2;
  if (b) b.disabled = row.scrollLeft >= max;
  if (f && f.disabled && (f === a || f === b)) (f === a ? b : a).focus({ preventScroll: true });   // in fondo alla fila la freccia si spegne: il fuoco passa all'altra
}
export function afterPaint(r) {
  if (r === 'trend') paintTail();
  if (r === 'account') paintAccWorks();
  if (r === 'trend' || r === 'libreria') tabShow('.lbar .tabs');
  $$('.tnr', $('#cv')).forEach(syncArrows);
  if (r === 'home' || r === 'libreria' || r === 'account') { W.load(null); }
  if (r === 'assistenza') {
    hcPin = false; hcNow();
    // la domanda del link aperta e in vista (dopo che la pagina è tornata in cima)
    if (S.hc) setTimeout(() => { const it = document.getElementById('hq-' + S.hc), s = it && it.closest('.hc-s'); if (!s || S.r !== 'assistenza') return; hcSet(s.id.slice(3)); it.scrollIntoView({ block: 'start', behavior: 'auto' }); }, 30);
  }
}
export function refreshPage(r) {
  if (r === 'home') { paintNews(); paintTools(); paintRecent(); return; }
  // MCP: cambia solo «incluso nel piano»; la guida che va avanti da sola resta dov'è
  if (r === 'mcp') { const x = $('.mg-inc'), h = incHtml(); if (x && x.outerHTML !== h) x.outerHTML = h; return; }
  // Account e Piani: i video dietro le schede ripartirebbero a ogni aggiornamento, quindi si ridisegna solo quello che è cambiato
  if (r === 'account' && $('#acbox') && signedIn()) { const b = $('#acbox'), h = accountHtml(); if (PAINTED.get(b) !== h) { setBox(b, h); paintAvatars(D.user, b); } paintAccWorks(); return; }
  if (r === 'piani' && $('#plbox')) { refreshPlans(); return; }
  API.repaint('center');
}
export function onModels() { if (S.r === 'home') paintTools(); else if (S.r === 'libreria') API.repaint('lib'); else if (S.r === 'account') refreshPage('account'); }

// ------------------------------------------------------------ clic, selettori, campi
export function click(x, d, e) {
  if (d.trend != null) { const tr = TRENDS && TRENDS[+d.trend]; if (tr) { S.pv = tr; API.openWin(pvHtml(tr), x, '#win [data-act="pv-use"]'); } return true; }
  if (d.cm != null) { const it = CM[+d.cm]; if (it) { S.pv = it; API.openWin(pvHtml(it), x, '#win [data-act="pv-use"]'); } return true; }
  if (d.trf) { S.trf = TRF.includes(d.trf) ? d.trf : 'tutti'; API.repaint('center'); toTop(); API.refocus(`[data-trf="${S.trf}"]`); return true; }
  if (d.filter) { S.lib.filter = FILTERS.includes(d.filter) ? d.filter : 'tutti'; S.lib.sel = ''; API.repaint('center'); toTop(); API.refocus(`[data-filter="${S.lib.filter}"]`); return true; }
  if (d.scr) { const row = x.closest('.sh').nextElementSibling; row.scrollBy({ left: +d.scr * row.clientWidth * 0.8, behavior: RM() ? 'auto' : 'smooth' }); return true; }
  if (d.mga != null) { S.mg = { a: +d.mga, s: 0, p: S.mg.p }; tabKeep('.mg-t'); $('#mgw').innerHTML = mgHtml(); tabShow('.mg-t'); API.refocus(`[data-mga="${d.mga}"]`); return true; }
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
    case 'lib-more': loadMore(); return true;
    case 'lib-retry': W.loadLib(true); return true;
    case 'w-dl': W.download(d.id, x); return true;
    case 'w-rep': W.openReport(d.id); return true;
    case 'w-del': W.confirmDel(d.id, () => { S.lib.sel = ''; }); return true;
    case 'w-cancel': W.cancelJob(d.id, x); return true;
    case 'w-hide': W.hideFailed(d.id); S.lib.sel = ''; return true;
    case 'w-again': { const w = items().find((y) => y.id === d.id); if (w) again(w); return true; }
    case 'mv-open': API.openWork(d.id, x); return true;
    case 'w-retry': W.restoreJob(d.id, (tool) => API.go(tool)); return true;
    default: return false;
  }
}
export function seg(name, v) {
  if (name === 'view') { S.lib.view = v === 'list' ? 'list' : 'grid'; API.repaint('center'); toTop(); API.refocus(`[data-seg="view"] [data-v="${S.lib.view}"]`); return true; }
  return false;
}
export function input(x) {
  if (x && x.id === 'hcq') { S.hcq = String(x.value || '').slice(0, 80); paintHC(); return true; }
  return false;
}
void openAuth; void planOf; void phone; void mlogo;
