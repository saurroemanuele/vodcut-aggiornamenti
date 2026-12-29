// NoonFrame Studio · pezzi in comune tra guscio, pagine e strumenti (proposta 36): stato della pagina, selettori che scivolano,
// tendine, pulsante Genera, anello dei crediti, i tuoi lavori in un solo elenco (risultati, lavori in corso, clip).
import { t, $, $$, el, nfmt, dfmt, LOCALE, saveData } from './core.js';
import { esc, ic, RM, MQ } from './ui.js';
import { D, planOf, isPaid } from './data.js';
import { V, kindOf, toolOfItem, mById, hidden, jobsRec, TRANS } from './work.js';
import { failMsg } from './gen.js';

// ------------------------------------------------------------ rotte e strumenti
export const WK = ['crea', 'foto', 'voce', 'musica', 'sfx'];
export const MODES = ['crea', 'foto', 'voce', 'musica', 'sfx', 'clip', 'muovi', 'sostituisci', 'modifica'];
export const ROUTES = ['home', ...MODES, 'libreria', 'trend', 'mcp', 'creator', 'account', 'piani', 'assistenza'];
export const TITLE_K = {
  home: 'nav.home', crea: 'nav.video', foto: 'tr.t2i.short', voce: 'tr.tts.short', musica: 'tr.music.short', sfx: 's.sfx', clip: 's.clip',
  muovi: 'tr.motion.short', sostituisci: 'tr.recast.short', modifica: 'tr.v2v.short', libreria: 'nav.library', trend: 'tr.trend.t', mcp: 'nav.mcp', creator: 'cr.title',
  account: 's.account', piani: 'foot.plans', assistenza: 'pop.help',
};
export const title = (r) => t(TITLE_K[r] || 'nav.home');
// nomi chiari nella barra a sinistra e in cima alla pagina dello strumento
const NAV_K = { foto: 'nav.images', muovi: 'sb.muovi', sostituisci: 'sb.sost', modifica: 'sb.mod' };
export const navTitle = (r) => (NAV_K[r] ? t(NAV_K[r]) : title(r));
// la riga sotto il titolo di ogni strumento
export const LINE_K = { crea: 'tr.t2v.h', foto: 's.line.foto', voce: 's.line.voce', musica: 's.line.musica', sfx: 's.line.sfx', clip: 'cl.hero', muovi: 'tr.motion.h', sostituisci: 'tr.recast.h', modifica: 'tr.v2v.h' };
// icona di ogni strumento nel set del prototipo
export const TOOL_IC = { crea: 'crea', foto: 'foto', voce: 'voce', musica: 'musica', sfx: 'sfx', clip: 's-clip', muovi: 'muovi', sostituisci: 'sostituisci', modifica: 'modifica' };
// le icone della barra a sinistra
export const NAV_IC = { crea: 's-video', foto: 's-img', voce: 's-voce', musica: 's-music', sfx: 's-sfx', clip: 's-clip', muovi: 's-muovi', sostituisci: 's-sost', modifica: 's-mod' };
// Libreria, Trend, Account e finestre chiamano e disegnano ogni strumento come la barra a sinistra; Home e pagine degli strumenti restano coi nomi corti
const asNav = () => S.r !== 'home' && !MODES.includes(S.r);
export const nameOf = (r) => (asNav() ? navTitle(r) : title(r));
export const toolIc = (r) => (asNav() ? NAV_IC : TOOL_IC)[r];

// ------------------------------------------------------------ stato della pagina
export const S = {
  r: 'home',
  hk: 'crea',            // tipo scelto nel riquadro della Home
  lib: { filter: 'tutti', sort: 'new', view: 'grid', sel: '' },
  trf: 'tutti',
  win: false, pv: null,
  mg: null,
  focusTa: false, focusFile: false,   // chi arriva dalla pagina d'ingresso: il cursore nella frase, o «un file» in evidenza
  hc: '', hcq: '',        // Centro assistenza: domanda aperta (#assistenza/<id>) e ricerca
  seen: {},              // lavori già visti (niente «nuovo» dopo il primo disegno)
};

// ------------------------------------------------------------ selettori e linguette che scivolano
const GEO = {};
export function glide(ind, act, key, mode) {
  if (!ind) return;
  if (!act || !act.offsetParent) { ind.style.opacity = '0'; return; }
  const g = { x: act.offsetLeft, y: act.offsetTop, w: act.offsetWidth, h: act.offsetHeight };
  const put = (v) => { ind.style.transform = mode === 'x' ? `translateX(${v.x}px)` : `translate(${v.x}px, ${v.y}px)`; ind.style.width = v.w + 'px'; if (mode !== 'x') ind.style.height = v.h + 'px'; };
  const fresh = ind.style.opacity !== '1', p = GEO[key];
  if (fresh) { ind.style.transition = 'none'; put(p && !RM() ? p : g); void ind.offsetWidth; ind.style.transition = ''; }
  ind.style.opacity = '1'; put(g); GEO[key] = g;
}
export function glideAll() {
  $$('.seg').forEach((s) => glide($('.sth', s), $('[aria-pressed="true"]', s), 'seg-' + s.dataset.seg, 'x'));
  $$('.tabs').forEach((tb, i) => glide($('.ul', tb), $('button.on', tb), 'tabs' + i, 'x'));
}
// labels: testi già pronti (si mettono così come sono, già con esc); cls 'ic' = solo icone con aria-label
export function seg(name, opts, cur, labels, cls = '') {
  return `<div class="seg ${cls}" role="group" data-seg="${esc(name)}"><span class="sth" aria-hidden="true"></span>${opts.map((o, i) => {
    const lab = labels ? labels[i] : esc(o);
    return `<button type="button" data-v="${esc(o)}" aria-pressed="${String(o) === String(cur)}" ${cls ? `aria-label="${esc(labels[i][1])}"` : ''}>${cls ? labels[i][0] : lab}</button>`;
  }).join('')}</div>`;
}
export const dd = (key, label, extra = '', cls = '') => `<button type="button" class="dd ${cls}" data-dd="${esc(key)}" aria-haspopup="listbox" aria-expanded="false">${extra}${label}${ic('chev', 13, 2)}</button>`;

// onda finta ma sempre uguale per lo stesso lavoro (i file audio non hanno una copertina). n: con più barre la sagoma resta quella, più fitta
export function wave(seed, n = 30) {
  let x = (hashNum(seed) + 3) * 7919, h = [];
  for (let i = 0; i < 30; i++) { x = (x * 9301 + 49297) % 233280; const env = Math.pow(Math.sin(((i + .5) / 30) * Math.PI), .55); h.push(Math.round(14 + (x / 233280) * 86 * env)); }
  if (n !== 30) h = Array.from({ length: n }, (_, i) => { const p = (i / (n - 1)) * 29, a = Math.floor(p), v = h[a] + ((h[a + 1] || h[a]) - h[a]) * (p - a); return Math.round(Math.max(8, v * (.62 + .38 * Math.abs(Math.sin(i * 1.9))))); });
  return `<span class="au-w">${h.map((v) => `<i style="height:${v}%"></i>`).join('')}</span>`;
}
function hashNum(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 100003; return h; }

// pulsante Genera con il costo accanto. Quando il prezzo cambia il numero conta fino al nuovo valore (circa 320 ms, rallenta alla fine)
// invece di saltare. Mentre il prezzo si ricalcola (stale) resta quello di prima, più chiaro, e il pulsante tiene l'aspetto che aveva
// (ma non si preme).
const LC = {}, LD = {}, LL = {}, CN = {}, CNT_MS = 320;
const isNum = (s) => /^[\d.,\s\u00a0\u202f]+$/.test(String(s)) && /\d/.test(String(s));
const numOf = (s) => +String(s).replace(/\D/g, '');
const cntAt = (c, now) => { const k = Math.min(1, (now - c.t) / CNT_MS); return Math.round(c.a + (c.b - c.a) * (1 - Math.pow(1 - k, 3))); };
let cntRaf = 0;
function cntTick() {
  cntRaf = 0;
  const now = performance.now();
  let more = false;
  for (const b of document.querySelectorAll('b[data-cnt]')) {
    const c = CN[b.dataset.cnt];
    if (!c || now - c.t >= CNT_MS) { if (c) b.textContent = c.f; b.removeAttribute('data-cnt'); continue; }
    b.textContent = nfmt(cntAt(c, now));
    more = true;
  }
  if (more) cntRaf = requestAnimationFrame(cntTick);
}
// dim: il prezzo è l'ultimo che si sapeva e il pulsante è spento davvero. wide: la scritta più lunga che può avere, gli tiene la larghezza
export function goBtn(act, label, cost, dis, aria, unit, stale, dim, wide) {
  const key = S.r + act, has = cost != null && cost !== '', now = performance.now();
  const prev = LC[key];
  if (has && prev !== undefined && prev !== cost && isNum(prev) && isNum(cost) && !RM()) {
    const c = CN[key];
    CN[key] = { a: c && now - c.t < CNT_MS ? cntAt(c, now) : numOf(prev), b: numOf(cost), t: now, f: cost };   // a metà conteggio riparte da dove è arrivato
    if (!cntRaf) cntRaf = requestAnimationFrame(cntTick);
  }
  LC[key] = cost;
  const c = has && CN[key] && CN[key].f === cost && now - CN[key].t < CNT_MS ? CN[key] : null;
  const was = LD[key];
  if (!stale) { LD[key] = !!dis; LL[key] = [label, aria]; }
  const keep = stale && was === false;
  if (keep && LL[key]) [label, aria] = LL[key];
  // al posto della parola «crediti» l'icona dei crediti (la stessa di ricariche e aiuto); resta scritto solo un «all'ora»
  return `<span class="gw${stale || dim ? ' st' : ''}">${has ? `<span class="gcost num" aria-hidden="true">${ic('coin', 16, 1.6)}<b${c ? ` data-cnt="${esc(key)}"` : ''}>${esc(c ? nfmt(cntAt(c, now)) : cost)}</b>${unit ? `<small>${esc(unit)}</small>` : ''}</span>` : ''}<button type="button" class="go${keep ? ' stale' : ''}" data-act="${esc(act)}" ${dis ? 'disabled' : ''} aria-label="${esc(aria || label)}" title="${dis ? '' : 'Ctrl + Enter'}"><span class="gl"${wide ? ` data-w="${esc(wide)}"` : ''}>${esc(label)}</span>${ic('arrow', 15, 2.1)}</button></span>`;
}

// ------------------------------------------------------------ crediti: quelli del piano rimasti, quelli in tutto, l'anello intorno alla foto
export const planPer = () => { const a = D.acct; if (!a || !isPaid()) return 0; const p = planOf(a.plan); return (p && p.monthly) || 0; };
export const planLeft = () => Math.max(0, (D.acct && D.acct.monthly) || 0);
export const credLeft = () => Math.max(0, (D.acct && D.acct.balance) || 0);
export const ringPct = () => { const per = planPer(); if (!per) return D.acct && D.acct.balance > 0 ? 100 : 0; return Math.max(0, Math.min(100, 100 * planLeft() / per)); };
export const accLabel = () => (D.acct ? t('s.acc.aria', { n: nfmt(credLeft()) }) : t('nav.account'));
export function ringSvg() {
  const p = ringPct();
  return `<svg class="cr" viewBox="0 0 40 40" aria-hidden="true"><circle class="cr-t" cx="20" cy="20" r="18.75"/><circle class="cr-a ${p <= 0 ? 'z' : ''}" cx="20" cy="20" r="18.75" pathLength="100" style="stroke-dashoffset:${(100 - p).toFixed(2)}"/></svg>`;
}

// ------------------------------------------------------------ date: «adesso», «5 min fa», «ieri», poi la data
const RTF = typeof Intl.RelativeTimeFormat === 'function' ? new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto', style: 'short' }) : null;
export function when(iso) {
  const ms = Date.parse(iso || '');
  if (!ms) return '';
  const s = Math.round((Date.now() - ms) / 1000);
  if (RTF) {
    if (s < 45) return RTF.format(0, 'second');
    if (s < 3600) return RTF.format(-Math.round(s / 60), 'minute');
    if (s < 86400) return RTF.format(-Math.round(s / 3600), 'hour');
    if (s < 7 * 86400) return RTF.format(-Math.round(s / 86400), 'day');
  }
  return dfmt(iso, { day: 'numeric', month: 'short' });
}
export const secs = (n) => (n >= 60 ? t('cl.m', { m: Math.round(n / 60) }) : t('tr.st.secs', { n: Math.max(1, Math.round(n)) }));
export function shortTitle(s, max = 56) {
  s = String(s || '').trim().replace(/\s+/g, ' ');
  if (s.length <= max) return s;
  const c = s.slice(0, max), sp = c.lastIndexOf(' ');
  return (sp > 24 ? c.slice(0, sp) : c).replace(/[\s,.;:–-]+$/, '') + '…';
}

// ------------------------------------------------------------ i tuoi lavori in un solo elenco
// id: 'a:' risultato, 'j:' lavoro in corso, 'f:' non riuscito, 'c:' video del clipping
let CLIP_SRC = () => [];
export function setClipSource(fn) { CLIP_SRC = fn; }
const KIND_F = { video: 'video', image: 'foto', audio: 'audio' };
export function items() {
  const out = [];
  const hid = hidden();
  const name = (x) => { const m = mById(x.model); return m ? m.name : ''; };
  for (const j of V.open) {
    const tool = toolOfItem(j);
    out.push({ id: 'j:' + j.id, src: 'job', raw: j, tool, kind: kindOf(j), state: 'run', title: shortTitle(j.prompt) || nameOf(tool), model: name(j), created: j.created, credits: j.credits });
  }
  for (const a of V.assets) {
    const tool = toolOfItem(a);
    const dur = a.duration ? secs(Number(a.duration)) : a.width && a.height ? a.width + '×' + a.height : '';
    out.push({ id: 'a:' + a.id, src: 'asset', raw: a, tool, kind: kindOf(a), state: 'ok', title: shortTitle(a.prompt) || nameOf(tool), model: name(a), created: a.created, credits: a.credits, dur, url: a.url });
  }
  const rec = V.failed.length ? jobsRec() : {};
  for (const j of V.failed) {
    if (hid.includes(j.id) || j.status === 'done') continue;
    const tool = toolOfItem(j), r = rec[j.id];
    // il server toglie il testo ai lavori non riusciti: il titolo viene dal testo salvato in questo browser (24 ore), poi dal modello
    out.push({ id: 'f:' + j.id, src: 'failed', raw: j, tool, kind: kindOf(j), state: 'bad', title: shortTitle(j.prompt || (r && r.prompt)) || name(j) || nameOf(tool), model: name(j), created: j.finished || j.created, credits: j.credits });
  }
  for (const c of CLIP_SRC()) out.push(c);
  return out.sort((x, y) => (Date.parse(y.created || '') || 0) - (Date.parse(x.created || '') || 0));
}
// filtri della Libreria
export const FILTERS = ['tutti', 'video', 'foto', 'audio', 'trasforma', 'clip'];
export const FILTER_K = { tutti: 's.f.all', video: 'nav.video', foto: 'nav.images', audio: 'nav.audio', trasforma: 'tr.title', clip: 's.clip' };
export function inFilter(w, f) {
  if (f === 'tutti') return true;
  if (f === 'clip') return w.kind === 'clip';
  if (f === 'trasforma') return TRANS.includes(w.tool);
  if (f === 'video') return w.kind === 'video' && !TRANS.includes(w.tool);
  return KIND_F[w.kind] === f;
}
// formato vero di un lavoro (larghezza / altezza): misure del file, poi il formato chiesto, poi quello di base del tipo.
// I progetti del clipping (le clip in fila) e l'audio restano larghi.
const AR_RE = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/;
export function arOf(w) {
  const r = w.raw || {};
  let a = 0;
  if (w.src === 'clip' || w.kind === 'audio') a = 16 / 9;
  else {
    if (Number(r.width) > 0 && Number(r.height) > 0) a = Number(r.width) / Number(r.height);
    else { const m = AR_RE.exec(String((r.params || {}).aspect_ratio || '')); if (m && Number(m[2]) > 0) a = Number(m[1]) / Number(m[2]); }
    if (!a) a = w.kind === 'image' ? 1 : 16 / 9;
  }
  return Math.max(0.5, Math.min(2.4, a));
}
export { AR_RE };   // «9:16» → 9 e 16: lo legge anche Trend per il formato delle schede (pages.js)
const arAttr = (w) => { const a = arOf(w).toFixed(4); return `style="--ar:${a}" data-ar="${a}"`; };
// da quanto è partito: «35 s», «4 min» (si aggiorna da solo, vedi sotto)
export const since = (iso) => { const ms = Date.parse(iso || ''); return ms ? secs(Math.max(1, (Date.now() - ms) / 1000)) : ''; };

// anteprima di un lavoro: video (primo fotogramma), foto, onda per l'audio, copertina del clipping
export function thumb(w, s = 16, big) {
  if (w.kind === 'audio') return `<span class="au" aria-hidden="true">${wave(w.id)}<span class="au-k">${ic(toolIc(w.tool) || 'voce', s)}</span></span>`;
  if (w.poster) return `<img src="${esc(w.poster)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
  if (w.cover) return w.cover;
  if (w.state !== 'ok' || !w.url) return `<span class="th0" aria-hidden="true"><span class="th0-i">${ic(toolIc(w.tool) || 'crea', big ? 20 : 17, 1.6)}</span></span>`;
  if (w.kind === 'image') return `<img src="${esc(w.url)}" alt="" loading="lazy">`;
  return `<video src="${esc(w.url)}#t=0.1" muted playsinline preload="metadata" aria-hidden="true" tabindex="-1"></video>`;
}
export function stateTxt(w) {
  if (w.st) return w.st;
  if (w.state === 'run') return t('cl.st.run');
  if (w.state === 'bad') return w.raw && w.raw.status === 'cancelled' ? t('cl.st.cancel') : t('cl.st.failed');
  return '';
}
// lavoro non riuscito: anteprima pulita con icona, stato e motivo al centro; «Elimina» sotto, accanto alla data.
// I progetti del clipping si eliminano davvero (webclip, op remove); i lavori di Studio si tolgono da questo browser.
function failCard(w) {
  const j = w.raw || {};
  const stop = j.status === 'cancelled' || j.error === 'cancelled';
  const sub = [j.refunded ? t('s.refunded') : '', when(w.created)].filter(Boolean).join(' · ');
  const del = esc(t('tr.del'));
  return `<div class="wcw" ${arAttr(w)}><button type="button" class="wc bad ${S.r === 'libreria' && S.lib.sel === w.id ? 'cur' : ''}" data-sel="${esc(w.id)}"><span class="wc-m"><span class="wc-f${stop ? ' stop' : ''}">${ic(stop ? 'stopc' : 'alert', 18, 1.6)}<span class="wc-fs">${esc(stateTxt(w))}</span>${stop ? '' : `<span class="wc-fw">${esc(w.why || failMsg(j))}</span>`}</span></span>
    <b>${esc(w.title)}</b><small>${esc(sub)}</small></button><button type="button" class="wc-del" data-act="${w.src === 'clip' ? 'cl-del' : 'w-hide'}" data-id="${esc(j.id)}" aria-label="${del}" title="${del}">${ic('trash', 14, 1.7)}<span>${del}</span></button></div>`;
}
// lavoro in corso: anteprima del formato chiesto, giro sottile, stato e tempo passato; sotto una riga che scorre
export function runMedia(w) {
  const j = w.raw || {};
  const q = j.status === 'queued' || j.status === 'new';
  const tm = since(w.created);
  return `<span class="wc-g"><span class="wc-sp" aria-hidden="true"></span><span class="wc-gs">${esc(q ? t('tr.job.queued') : t('cl.st.run'))}</span>${tm ? `<span class="wc-gt num" data-since="${esc(w.created)}">${esc(tm)}</span>` : ''}</span><i class="wc-bar" aria-hidden="true"></i>`;
}
export function workCard(w) {
  const run = w.state === 'run', bad = w.state === 'bad';
  if (bad) return failCard(w);
  const sub = run ? `<span class="dot run"></span>${esc(w.model || title(w.tool))}` : `${esc(title(w.tool))} · ${esc(when(w.created))}`;
  const fresh = !S.seen[w.id] && Date.now() - (Date.parse(w.created || '') || 0) < 120000;
  return `<button type="button" class="wc ${S.r === 'libreria' && S.lib.sel === w.id ? 'cur' : ''} ${fresh ? 'new' : ''} ${run ? 'run' : ''}" data-sel="${esc(w.id)}" ${arAttr(w)}><span class="wc-m">${run ? runMedia(w) : thumb(w)}${!run && w.dur && !w.cover ? `<span class="wc-d num">${esc(w.dur)}</span>` : ''}${!run && w.src === 'asset' && w.kind !== 'audio' && w.url ? `<span class="wc-x" aria-hidden="true">${ic('expand', 14, 1.9)}</span>` : ''}</span>
    <b>${esc(w.title)}</b><small>${sub}</small></button>`;
}

// ------------------------------------------------------------ griglia a colonne: ogni anteprima col suo formato vero
// Le schede arrivano in fila (dalla più recente) con data-ar; qui si mettono nella colonna più bassa, da sinistra,
// prima che la pagina si disegni. Senza questo passo resta la griglia normale (stesso formato, tre colonne).
const MAS_GAP = 16, MAS_TXT = 52;
const masCols = (w) => Math.max(2, Math.min(6, Math.floor((w + MAS_GAP) / ((w < 560 ? 150 : 226) + MAS_GAP))));
export function masonry(g, resized, list) {   // list: le schede nel nuovo ordine, quando l'elenco è cambiato (vedi paintLib in pages.js)
  const w = g.clientWidth;
  if (!w) return;
  const n = masCols(w);
  if (resized && g.dataset.cols === String(n)) return;
  const cards = list || [...g.querySelectorAll('[data-ar]')].filter((c) => c.parentElement === g || c.parentElement.parentElement === g);
  cards.forEach((c, i) => { if (c.dataset.i == null) c.dataset.i = i; if (resized) c.classList.remove('new'); });
  cards.sort((a, b) => a.dataset.i - b.dataset.i);
  const colW = (w - (n - 1) * MAS_GAP) / n, txt = g.dataset.txt ? Number(g.dataset.txt) : MAS_TXT, hs = new Array(n).fill(0);   // data-txt: quanto occupa il testo sotto l'anteprima (0 = è dentro)
  const cols = hs.map(() => el('div', { class: 'wg-col' }));
  for (const c of cards) {
    let k = 0;
    for (let i = 1; i < n; i++) if (hs[i] < hs[k] - 1) k = i;
    cols[k].append(c);
    hs[k] += colW / (Number(c.dataset.ar) || 16 / 9) + txt;
  }
  g.replaceChildren(...cols);
  g.dataset.cols = String(n);
  g.classList.add('mas');
}
// Pochi lavori (meno di 6) sul computer: con le colonne restava nera mezza pagina. Qui righe piene, ognuna alta uguale, coi formati veri: si
// provano tutte le divisioni in righe e si tiene quella con le altezze più vicine a quella giusta. Se per riempire la riga le schede
// diventerebbero enormi (una sola, o due verticali su uno schermo grande) accanto ci vanno gli strumenti, che altrimenti stanno sotto.
const FEW_FLEX = 1.25;   // audio, lavori non riusciti e progetti senza copertina (data-ar 0) non hanno un formato da rispettare: in una riga con altri sono larghi così
function fewPlan(cards, W, box) {
  const big = W < 760 ? 230 : W < 1000 ? 270 : 320, win = Math.max(300, innerHeight - 106), room = W < 760 ? 240 : W < 1000 ? 280 : 330;
  const A = cards.map((c) => (c.matches('.lc-au, .wcw, [data-ar="0"]') ? 0 : Number(c.dataset.ar) || 16 / 9)), n = A.length;
  const rowOf = (i, j, side) => {
    const r = A.slice(i, j), m = j - i, bad = cards.slice(i, j).some((c) => c.matches('.wcw'));
    if (r.every((a) => !a)) { const w = (W - (m - 1) * MAS_GAP) / m; return side ? null : { n: m, h: bad ? 214 : 176, cost: w < 200 ? 9 : 0.6 * Math.abs(Math.log(w / 380)) }; }
    const s = r.reduce((x, a) => x + (a || FEW_FLEX), 0), tall = s / m < 0.85, H = big * (tall ? 1.5 : 1);
    const h = side ? Math.min(600, win, (W - room - m * MAS_GAP) / s) : (W - (m - 1) * MAS_GAP) / s, k = h / H;
    const ok = k >= 0.66 && !(bad && h < 200) && (side || (k <= (m === 1 ? 1.85 : tall ? 1.7 : 1.55) && h <= win));
    if (side) return ok ? { n: m, h, side, cost: (W < 1000 ? 0.7 : 0.35) + 0.3 * Math.abs(Math.log(k)) } : null;
    return { n: m, h: ok ? h : Math.max(H * 0.66, bad ? 200 : 0, Math.min(H * 1.6, win, h)), cost: (ok ? 0.06 : 9) + Math.abs(Math.log(k)) };
  };
  let best = null;
  for (let b = 0; b < 1 << (n - 1); b++) {
    const cut = [];
    for (let i = 1, from = 0; i <= n; i++) if (i === n || (b >> (i - 1)) & 1) { cut.push([from, i]); from = i; }
    const rows = cut.map(([i, j]) => rowOf(i, j)), last = box && W >= 520 ? rowOf(...cut[cut.length - 1], true) : null;
    for (const o of last ? [rows, [...rows.slice(0, -1), last]] : [rows]) {
      const c = o.reduce((x, r) => x + r.cost, 0);
      if (!best || c < best.c) best = { c, o };
    }
  }
  return best.o;
}
export function fewFit(g, list) {
  const W = g.clientWidth;
  if (!W) return;
  const cards = list || [...g.querySelectorAll('[data-ar]')].sort((a, b) => a.dataset.i - b.dataset.i);
  if (!cards.length) return;
  cards.forEach((c, i) => { c.dataset.i = i; });
  const box = g.querySelector('.lz-few'), src = g.querySelector('.lz-src'), more = g.querySelector('.lib-more'), plan = fewPlan(cards, W, !!box), sig = plan.map((r) => r.n + (r.side ? 's' : '')).join();
  const same = !list && g.dataset.sig === sig;
  g.dataset.sig = sig;
  g.dataset.w = W + 'x' + innerHeight;
  let at = 0;
  const rows = plan.map((r, i) => {
    const x = same ? g.children[i] : el('div', { class: 'wgf-r' + (r.side ? ' side' : '') });
    x.style.setProperty('--h', Math.round(r.h) + 'px');
    if (!same) x.append(...cards.slice(at, at += r.n), ...(r.side ? [box] : []));
    return x;
  });
  const side = plan.some((r) => r.side);
  if (src) src.hidden = !side;   // strumenti accanto: sotto ci va il resto, sennò la pagina finirebbe a metà
  if (!same) g.replaceChildren(...rows, ...(more ? [more] : []), ...(box && !side ? [box] : []), ...(src ? [src] : []));
  if (fewRO && !g.dataset.ro) { g.dataset.ro = '1'; fewRO.observe(g); }
}
// la colonna cambia larghezza anche senza che cambi la finestra (barra a sinistra stretta o larga)
const fewRO = typeof ResizeObserver === 'function' ? new ResizeObserver((es) => {
  for (const { target: g } of es) if (!g.isConnected) fewRO.unobserve(g); else if (g.dataset.w !== g.clientWidth + 'x' + innerHeight) fewFit(g);
}) : null;
function masScan(nd) {
  const list = nd.matches && nd.matches('.wg[data-mas]') ? [nd] : nd.querySelectorAll ? [...nd.querySelectorAll('.wg[data-mas]')] : [];
  for (const g of list) if (!g.dataset.cols) masonry(g, false);
  const few = nd.matches && nd.matches('.wgf[data-few]') ? [nd] : nd.querySelectorAll ? [...nd.querySelectorAll('.wgf[data-few]')] : [];
  for (const g of few) if (!g.dataset.sig) fewFit(g);
  const rows = nd.matches && nd.matches('.rb[data-row]') ? [nd] : nd.querySelectorAll ? [...nd.querySelectorAll('.rb[data-row]')] : [];
  for (const g of rows) rowFit(g);
}

// mette subito al loro posto le schede appena disegnate, senza aspettare l'osservatore qui sotto
export const settle = (x) => { if (x) masScan(x); };
// Ridisegnare un pezzo non deve spostare la pagina: per un attimo è più bassa e il browser accorcia lo scorrimento (sul computer scorre #bd,
// sul telefono la finestra)
export function keepY(fn) {
  const sc = isPhone() ? document.scrollingElement : $('#bd'), y = sc ? sc.scrollTop : 0;
  fn();
  if (sc && sc.scrollTop !== y) sc.scrollTop = y;
}
// un pezzo di pagina dal suo HTML, ancora fermo: dentro un <template> foto e video non si scaricano finché non entrano nella pagina
export function frag(h) { const x = document.createElement('template'); x.innerHTML = h.trim(); return x.content; }
// Porta un pezzo di pagina al contenuto nuovo toccando solo quello che è cambiato: le anteprime già caricate non lampeggiano e un audio che
// suona non si ferma. Un file firmato di nuovo (stesso indirizzo, altra firma) si cambia solo se serve: foto non ancora arrivate, video fermi
const pathOf = (u) => String(u || '').replace(/[?#].*$/, '');
export function morph(a, b) {
  if (a.dataset && a.dataset.apl != null) {
    const x = a.querySelector('audio'), y = b.querySelector('audio'), s = x && x.getAttribute('src'), u = y && y.getAttribute('src');
    if (s && u && (s === u || (!x.paused && pathOf(s) === pathOf(u)))) return;
  }
  for (const { name, value } of [...b.attributes]) {
    const was = a.getAttribute(name);
    if (was === value || (name === 'src' && pathOf(was) === pathOf(value) && (a.tagName === 'IMG' ? a.complete && a.naturalWidth > 0 : a.paused === false))) continue;
    a.setAttribute(name, value);
  }
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && name !== 'data-i') a.removeAttribute(name);
  morphIn(a, b);
}
export function morphIn(a, b) {   // solo quello che c'è dentro
  const x = [...a.childNodes], y = [...b.childNodes];
  if (x.length !== y.length || x.some((c, i) => c.nodeName !== y[i].nodeName)) { a.replaceChildren(...y); return; }
  x.forEach((c, i) => { if (c.nodeType === 1) morph(c, y[i]); else if (c.data !== y[i].data) c.data = y[i].data; });
}

// Recenti della Home: una riga sola con la stessa altezza per tutti e ogni anteprima nel suo formato vero.
// Si prendono le anteprime finché la riga si riempie; la riga finisce esattamente al bordo (niente buchi) con
// un'altezza tenuta fra l'85% e il 120% di quella giusta: se per arrivare al bordo servirebbe di più, le anteprime
// si ritagliano di poco. Con poche anteprime restano all'altezza giusta, allineate a sinistra.
// Sul telefono una striscia da scorrere col dito.
const ROW_GAP = 12;
const rowH = (H, h) => Math.max(H * 0.85, Math.min(H * 1.2, h));
// quanto si allontana dal formato vero (ritaglio) e dall'altezza giusta: si sceglie la chiusura della riga che pesa meno
const rowCost = (H, h) => (Number.isFinite(h) && h > 0 ? Math.abs(Math.log(rowH(H, h) / h)) + 0.35 * Math.abs(Math.log(rowH(H, h) / H)) : Infinity);
export function rowFit(g) {
  const w = g.clientWidth;
  if (!w) return;
  const cards = [...g.children].filter((c) => c.dataset.ar);
  const strip = matchMedia('(max-width: 760px)').matches;
  g.dataset.w = String(w);
  g.classList.toggle('strip', strip);
  if (strip) { g.classList.remove('short', 'full'); cards.forEach((c) => c.classList.remove('rb-off')); return; }
  const H = w < 1000 ? 190 : 230;
  let sum = 0, n = 0, full = false;
  for (const c of cards) {
    const a = Number(c.dataset.ar) || 16 / 9;
    if ((sum + a) * H + n * ROW_GAP <= w) { sum += a; n++; continue; }
    // questa non ci sta: la riga si chiude con lei (più bassa) o senza (più alta), quella che pesa meno
    const hIn = (w - n * ROW_GAP) / (sum + a), hOut = n ? (w - (n - 1) * ROW_GAP) / sum : Infinity;
    if (rowCost(H, hIn) <= rowCost(H, hOut)) { sum += a; n++; }
    full = true;
    break;
  }
  if (!full && n && sum * H + (n - 1) * ROW_GAP >= w * 0.85) full = true;
  cards.forEach((c, i) => c.classList.toggle('rb-off', i >= n));
  g.classList.toggle('short', !full);
  g.classList.toggle('full', full);
  g.style.setProperty('--rh', Math.round(full ? rowH(H, (w - (n - 1) * ROW_GAP) / sum) : H) + 'px');
}
// Video che girano sempre: ogni <video data-ap> parte da solo quando si vede e si ferma quando esce dallo schermo, così la Home resta
// leggera anche con tante anteprime. Anche quelli con autoplay (vid, trMedia, vtMedia) portano data-ap: prima giravano tutti insieme anche
// fuori dallo schermo e lo scorrimento andava a scatti. Con «meno movimento» o «risparmio dati» resta fermo (parte passandoci sopra col
// mouse, come prima).
const apList = (nd) => (nd.matches && nd.matches('video[data-ap]') ? [nd] : nd.querySelectorAll ? [...nd.querySelectorAll('video[data-ap]')] : []);
let held = false;   // vedi apHold
// Safari toglie la copertina appena si chiede di partire, e finché non ha il primo fotogramma il riquadro è nero (anche due secondi). Intanto la copertina fa
// da sfondo, e quello che il video disegna sopra sta fuori dal riquadro
const APPLE = /Apple/.test(navigator.vendor || '');
function apCover(v) {
  if (!APPLE || !v.poster || v.readyState > 1 || v.dataset.cov) return;
  const c = getComputedStyle(v), show = () => { v.style.objectPosition = ''; }, at = () => { if (v.currentTime > 0) { show(); v.removeEventListener('timeupdate', at); } };
  v.dataset.cov = '1';
  v.style.background = `${c.objectPosition} / ${c.objectFit === 'contain' ? 'contain' : 'cover'} no-repeat url("${v.poster}")`;
  v.style.objectPosition = '-9999px 0';
  if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(show); else v.addEventListener('timeupdate', at);
}
function apPlay(v) {
  if (RM() || saveData() || !v.paused || (held && !v.closest('.modal'))) return;
  v.muted = true;
  v.preload = 'auto';
  apCover(v);
  const p = v.play();
  if (p && p.catch) p.catch(() => { if (v.dataset.cov) v.style.objectPosition = ''; });
}
const apIO = typeof IntersectionObserver === 'function'
  ? new IntersectionObserver((es) => {
    for (const e of es) {
      const v = e.target;
      if (!v.isConnected) { apIO.unobserve(v); continue; }
      if (e.isIntersecting) apPlay(v); else if (!v.paused) v.pause();
    }
  }, { rootMargin: '160px 160px' })
  : null;
// un video tolto dalla pagina continuerebbe a scaricarsi, togliendo la rete a quelli della pagina nuova: si ferma lì. Se torna in pagina riprende il suo file
const GONE = new WeakMap();
function apDrop(v) { const s = v.getAttribute('src'); if (s) { GONE.set(v, s); v.removeAttribute('src'); v.load(); } }
function apScan(nd) {
  for (const v of apList(nd)) {
    if (GONE.has(v)) { if (!v.getAttribute('src')) v.src = GONE.get(v); GONE.delete(v); }
    if (apIO) apIO.observe(v); else apPlay(v);
  }
}
// un video già a schermo comincia o smette di girare da solo (stage.js: dei tuoi lavori girano solo i primi)
export function apSet(v, on) {
  if (on === ('ap' in v.dataset)) return;
  v.toggleAttribute('data-ap', on);
  if (!on) { if (apIO) apIO.unobserve(v); v.pause(); } else if (apIO) apIO.observe(v); else apPlay(v);
}
// una finestra sopra la pagina (i piani): finché è aperta i video sotto stanno fermi, poi ripartono quelli a schermo
export function apHold(on) {
  if (on === held) return;
  held = on;
  for (const v of $$('video[data-ap]')) {
    if (v.closest('.modal')) continue;
    if (on) v.pause(); else if (apIO) { apIO.unobserve(v); apIO.observe(v); } else apPlay(v);
  }
}
// [data-rv] (pennellata delle schede grandi della Home): si dipinge quando entra nello schermo, una volta sola; con «meno movimento» subito
const rvList = (nd) => (nd.matches && nd.matches('[data-rv]') ? [nd] : nd.querySelectorAll ? [...nd.querySelectorAll('[data-rv]')] : []);
const rvIO = typeof IntersectionObserver === 'function'
  ? new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('rv-in'); rvIO.unobserve(e.target); } }, { threshold: 0.6 })
  : null;
function rvScan(nd) { for (const x of rvList(nd)) { if (rvIO && !RM()) rvIO.observe(x); else x.classList.add('rv-in'); } }
if (typeof MutationObserver === 'function') {
  new MutationObserver((ms) => {
    for (const m of ms) {
      for (const nd of m.removedNodes) if (nd.nodeType === 1) {
        for (const v of apList(nd)) if (!v.isConnected) { if (apIO) apIO.unobserve(v); apDrop(v); }
        if (rvIO) for (const x of rvList(nd)) if (!x.isConnected) rvIO.unobserve(x);
      }
      for (const nd of m.addedNodes) if (nd.nodeType === 1) { masScan(nd); apScan(nd); rvScan(nd); }
    }
  }).observe(document.documentElement, { childList: true, subtree: true });
}
let masT = 0;
addEventListener('resize', () => {
  cancelAnimationFrame(masT);
  masT = requestAnimationFrame(() => {
    $$('.wg[data-mas]').forEach((g) => masonry(g, true));
    $$('.wgf[data-few]').forEach((g) => { if (g.dataset.w !== g.clientWidth + 'x' + innerHeight) fewFit(g); });
    $$('.rb[data-row]').forEach((g) => { if (String(g.clientWidth) !== g.dataset.w) rowFit(g); });
  });
});
// il tempo va avanti anche senza ridisegnare: da quanto è partito un lavoro (data-since) e quando è finito (data-when, stage.js)
setInterval(() => {
  for (const e of $$('[data-since]')) e.textContent = since(e.dataset.since);
  for (const e of $$('[data-when]')) { const s = when(e.dataset.when); if (e.textContent !== s) e.textContent = s; }
}, 15000);
export const markSeen = (list) => { for (const w of list) S.seen[w.id] = 1; };
export const isPhone = () => MQ.matches;
