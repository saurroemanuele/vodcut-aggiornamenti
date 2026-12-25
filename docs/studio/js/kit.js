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
export const ROUTES = ['home', ...MODES, 'libreria', 'trend', 'mcp', 'account', 'piani', 'assistenza'];
export const TITLE_K = {
  home: 'nav.home', crea: 'nav.video', foto: 'tr.t2i.short', voce: 'tr.tts.short', musica: 'tr.music.short', sfx: 's.sfx', clip: 's.clip',
  muovi: 'tr.motion.short', sostituisci: 'tr.recast.short', modifica: 'tr.v2v.short', libreria: 'nav.library', trend: 'tr.trend.t', mcp: 'nav.mcp',
  account: 's.account', piani: 'foot.plans', assistenza: 'pop.help',
};
export const title = (r) => t(TITLE_K[r] || 'nav.home');
// nomi più chiari nella barra a sinistra e in cima alla pagina dello strumento (24 dic notte, Emanuele: «mettere dei copy migliori alle diciture»)
const NAV_K = { foto: 'nav.images', muovi: 'sb.muovi', sostituisci: 'sb.sost', modifica: 'sb.mod' };
export const navTitle = (r) => (NAV_K[r] ? t(NAV_K[r]) : title(r));
// la riga sotto il titolo di ogni strumento
export const LINE_K = { crea: 'tr.t2v.h', foto: 's.line.foto', voce: 's.line.voce', musica: 's.line.musica', sfx: 's.line.sfx', clip: 'cl.hero', muovi: 'tr.motion.h', sostituisci: 'tr.recast.h', modifica: 'tr.v2v.h' };
// icona di ogni strumento nel set del prototipo
export const TOOL_IC = { crea: 'crea', foto: 'foto', voce: 'voce', musica: 'musica', sfx: 'sfx', clip: 'clip', muovi: 'muovi', sostituisci: 'sostituisci', modifica: 'modifica' };

// ------------------------------------------------------------ stato della pagina
export const S = {
  r: 'home',
  hk: 'crea',            // tipo scelto nel riquadro della Home
  lib: { filter: 'tutti', sort: 'new', view: 'grid', sel: '' },
  trf: 'tutti',
  win: false, pv: null,
  mg: null,
  focusTa: false,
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

// onda finta ma sempre uguale per lo stesso lavoro (i file audio non hanno una copertina)
export function wave(seed) {
  let x = (hashNum(seed) + 3) * 7919, out = '';
  for (let i = 0; i < 30; i++) { x = (x * 9301 + 49297) % 233280; const env = Math.pow(Math.sin(((i + .5) / 30) * Math.PI), .55); out += `<i style="height:${Math.round(14 + (x / 233280) * 86 * env)}%"></i>`; }
  return `<span class="au-w">${out}</span>`;
}
function hashNum(s) { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 100003; return h; }

// pulsante Genera con il costo accanto. 25 dic, Emanuele («stra belle e fluide… come aumenta il numero e diminuisce», come Pollo AI):
// quando il prezzo cambia il numero conta fino al nuovo valore (circa 320 ms, rallenta alla fine) invece di saltare.
// Mentre il prezzo si ricalcola (stale) resta quello di prima, più chiaro, e il pulsante tiene l'aspetto che aveva (ma non si preme).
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
export function goBtn(act, label, cost, dis, aria, unit, stale) {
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
  // 25 dic, Emanuele: al posto della parola «crediti» l'icona dei crediti (la stessa di ricariche e aiuto); resta scritto solo un «all'ora»
  return `<span class="gw${stale ? ' st' : ''}">${has ? `<span class="gcost num" aria-hidden="true">${ic('coin', 16, 1.6)}<b${c ? ` data-cnt="${esc(key)}"` : ''}>${esc(c ? nfmt(cntAt(c, now)) : cost)}</b>${unit ? `<small>${esc(unit)}</small>` : ''}</span>` : ''}<button type="button" class="go${keep ? ' stale' : ''}" data-act="${esc(act)}" ${dis ? 'disabled' : ''} aria-label="${esc(aria || label)}" title="${dis ? '' : 'Ctrl + Enter'}"><span class="gl">${esc(label)}</span>${ic('arrow', 15, 2.1)}</button></span>`;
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
    out.push({ id: 'j:' + j.id, src: 'job', raw: j, tool, kind: kindOf(j), state: 'run', title: shortTitle(j.prompt) || title(tool), model: name(j), created: j.created, credits: j.credits });
  }
  for (const a of V.assets) {
    const tool = toolOfItem(a);
    const dur = a.duration ? secs(Number(a.duration)) : a.width && a.height ? a.width + '×' + a.height : '';
    out.push({ id: 'a:' + a.id, src: 'asset', raw: a, tool, kind: kindOf(a), state: 'ok', title: shortTitle(a.prompt) || title(tool), model: name(a), created: a.created, credits: a.credits, dur, url: a.url });
  }
  const rec = V.failed.length ? jobsRec() : {};
  for (const j of V.failed) {
    if (hid.includes(j.id) || j.status === 'done') continue;
    const tool = toolOfItem(j), r = rec[j.id];
    // il server toglie il testo ai lavori non riusciti: il titolo viene dal testo salvato in questo browser (24 ore), poi dal modello
    out.push({ id: 'f:' + j.id, src: 'failed', raw: j, tool, kind: kindOf(j), state: 'bad', title: shortTitle(j.prompt || (r && r.prompt)) || name(j) || title(tool), model: name(j), created: j.finished || j.created, credits: j.credits });
  }
  for (const c of CLIP_SRC()) out.push(c);
  return out.sort((x, y) => (Date.parse(y.created || '') || 0) - (Date.parse(x.created || '') || 0));
}
// filtri della Libreria
export const FILTERS = ['tutti', 'video', 'foto', 'audio', 'trasforma', 'clip'];
export const FILTER_K = { tutti: 's.f.all', video: 'nav.video', foto: 'tr.t2i.short', audio: 'nav.audio', trasforma: 'tr.title', clip: 'nav.clip' };
export function inFilter(w, f) {
  if (f === 'tutti') return true;
  if (f === 'clip') return w.kind === 'clip';
  if (f === 'trasforma') return TRANS.includes(w.tool);
  if (f === 'video') return w.kind === 'video' && !TRANS.includes(w.tool);
  return KIND_F[w.kind] === f;
}
// formato vero di un lavoro (larghezza / altezza): misure del file, poi il formato chiesto, poi quello di base del tipo.
// Le copertine del clipping sono clip verticali 9:16; l'audio resta largo.
const AR_RE = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/;
export function arOf(w) {
  const r = w.raw || {};
  let a = 0;
  if (w.src === 'clip') a = w.poster ? 9 / 16 : 16 / 9;
  else if (w.kind === 'audio') a = 16 / 9;
  else {
    if (Number(r.width) > 0 && Number(r.height) > 0) a = Number(r.width) / Number(r.height);
    else { const m = AR_RE.exec(String((r.params || {}).aspect_ratio || '')); if (m && Number(m[2]) > 0) a = Number(m[1]) / Number(m[2]); }
    if (!a) a = w.kind === 'image' ? 1 : 16 / 9;
  }
  return Math.max(0.5, Math.min(2.4, a));
}
const arAttr = (w) => { const a = arOf(w).toFixed(4); return `style="--ar:${a}" data-ar="${a}"`; };
// da quanto è partito: «35 s», «4 min» (si aggiorna da solo, vedi sotto)
const since = (iso) => { const ms = Date.parse(iso || ''); return ms ? secs(Math.max(1, (Date.now() - ms) / 1000)) : ''; };

// anteprima di un lavoro: video (primo fotogramma), foto, onda per l'audio, copertina del clipping
export function thumb(w, s = 16, big) {
  if (w.kind === 'audio') return `<span class="au" aria-hidden="true">${wave(w.id)}<span class="au-k">${ic(TOOL_IC[w.tool] || 'voce', s)}</span></span>`;
  if (w.poster) return `<img src="${esc(w.poster)}" alt="" loading="lazy" referrerpolicy="no-referrer">`;
  if (w.cover) return w.cover;
  if (w.state !== 'ok' || !w.url) return `<span class="th0" aria-hidden="true"><span class="th0-i">${ic(TOOL_IC[w.tool] || 'crea', big ? 20 : 17, 1.6)}</span></span>`;
  if (w.kind === 'image') return `<img src="${esc(w.url)}" alt="" loading="lazy">`;
  return `<video src="${esc(w.url)}#t=0.1" muted playsinline preload="metadata" aria-hidden="true" tabindex="-1"></video>`;
}
export function stateTxt(w) {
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
// (o che si riempie, quando il server dice a che punto è: clipping)
export function runMedia(w) {
  const j = w.raw || {};
  const q = j.status === 'queued' || j.status === 'new';
  const pct = w.src === 'clip' && !q && Number(j.progress) > 0 ? Math.max(3, Math.min(100, Math.round(Number(j.progress) * 100))) : 0;
  const tm = since(w.created);
  return `<span class="wc-g"><span class="wc-sp" aria-hidden="true"></span><span class="wc-gs">${esc(q ? t('tr.job.queued') : t('cl.st.run'))}${pct ? ` · <span class="num">${pct}%</span>` : ''}</span>${tm ? `<span class="wc-gt num" data-since="${esc(w.created)}">${esc(tm)}</span>` : ''}</span><i class="wc-bar ${pct ? 'det' : ''}" ${pct ? `style="--p:${pct}%"` : ''} aria-hidden="true"></i>`;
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
export function masonry(g, resized) {
  const w = g.clientWidth;
  if (!w) return;
  const n = masCols(w);
  if (resized && g.dataset.cols === String(n)) return;
  const cards = [...g.querySelectorAll('[data-ar]')].filter((c) => c.parentElement === g || c.parentElement.parentElement === g);
  cards.forEach((c, i) => { if (c.dataset.i == null) c.dataset.i = i; if (resized) c.classList.remove('new'); });
  cards.sort((a, b) => a.dataset.i - b.dataset.i);
  const colW = (w - (n - 1) * MAS_GAP) / n, hs = new Array(n).fill(0);
  const cols = hs.map(() => el('div', { class: 'wg-col' }));
  for (const c of cards) {
    let k = 0;
    for (let i = 1; i < n; i++) if (hs[i] < hs[k] - 1) k = i;
    cols[k].append(c);
    hs[k] += colW / (Number(c.dataset.ar) || 16 / 9) + MAS_TXT;
  }
  g.replaceChildren(...cols);
  g.dataset.cols = String(n);
  g.classList.add('mas');
}
function masScan(nd) {
  const list = nd.matches && nd.matches('.wg[data-mas]') ? [nd] : nd.querySelectorAll ? [...nd.querySelectorAll('.wg[data-mas]')] : [];
  for (const g of list) if (!g.dataset.cols) masonry(g, false);
  const rows = nd.matches && nd.matches('.rb[data-row]') ? [nd] : nd.querySelectorAll ? [...nd.querySelectorAll('.rb[data-row]')] : [];
  for (const g of rows) rowFit(g);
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
// Video che girano sempre (24 dic, Emanuele: «tutti i video devono sempre andare»): ogni <video data-ap> parte da solo quando
// si vede e si ferma quando esce dallo schermo, così la Home resta leggera anche con tante anteprime. Anche quelli con autoplay
// (vid, trMedia, vtMedia) portano data-ap: prima giravano tutti insieme anche fuori dallo schermo e lo scorrimento andava a scatti. Con «meno movimento»
// o «risparmio dati» resta fermo (parte passandoci sopra col mouse, come prima).
const apList = (nd) => (nd.matches && nd.matches('video[data-ap]') ? [nd] : nd.querySelectorAll ? [...nd.querySelectorAll('video[data-ap]')] : []);
function apPlay(v) {
  if (RM() || saveData() || !v.paused) return;
  v.muted = true;
  v.preload = 'auto';
  const p = v.play();
  if (p && p.catch) p.catch(() => {});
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
function apScan(nd) { for (const v of apList(nd)) { if (apIO) apIO.observe(v); else apPlay(v); } }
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
        if (apIO) for (const v of apList(nd)) if (!v.isConnected) apIO.unobserve(v);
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
    $$('.rb[data-row]').forEach((g) => { if (String(g.clientWidth) !== g.dataset.w) rowFit(g); });
  });
});
// il tempo dei lavori in corso va avanti anche senza ridisegnare
setInterval(() => { for (const e of $$('[data-since]')) e.textContent = since(e.dataset.since); }, 15000);
export const markSeen = (list) => { for (const w of list) S.seen[w.id] = 1; };
export const isPhone = () => MQ.matches;
