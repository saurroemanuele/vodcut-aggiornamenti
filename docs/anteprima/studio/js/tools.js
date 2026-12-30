// NoonFrame Studio · pagine degli strumenti della proposta 36 (comandi a sinistra, i tuoi lavori ed esempi a destra) e il riquadro
// «Cosa creiamo oggi?» della Home. Tutto sopra work.js: modelli veri, parametri del modello scelto, prezzo del server, file nel nostro storage.
import { t, $, nfmt, hasT } from './core.js';
import { esc, ic, mlogo, makerOf, RM, phone, isUp, backShuts, rewrite, still } from './ui.js';
import { D } from './data.js';
import { signedIn } from './session.js';
import * as W from './work.js';
import * as G from './gen.js';
import * as MN from './mention.js';
import { S, WK, MODES, title, navTitle, LINE_K, seg as segHtml, dd, goBtn, glideAll } from './kit.js';
import { on } from './core.js';
import * as B from './bar.js';
import * as DK from './dock.js';
import * as ST from './stage.js';

let API = {};
const TEXT = W.TEXT_TOOLS, TRANS = W.TRANS;
const isTool = (r) => TEXT.includes(r) || TRANS.includes(r);
const cur = () => (S.r === 'home' ? S.hk : S.r);
export const lineOf = (m) => t(LINE_K[m] || 'tr.t2v.h');

export function init(api) {
  API = api;
  api.regDD(ddSpec);
  B.init({ grow, paintFoot, cur, vLab, pLab, isTool });   // barra delle impostazioni (bar.js)
  backShuts([() => isUp('mnc'), () => MN.closePanel(false)]);   // il pannello di una foto sta sopra la barra della Home: «indietro» chiude prima lui
  DK.init({ fit: B.fitPr, glide: glideAll, moved: () => { api.placeDD(); B.placePop(); MN.place(); } });   // barra della Home sempre visibile in basso (dock.js)
  on('work', (e) => onWork(e || {}));
  dropFiles();
  const mact = $('#mact'); if (mact) mact.addEventListener('click', whyNot);
  document.addEventListener('mousedown', (e) => { if (e.target.closest && e.target.closest('.prx')) e.preventDefault(); });   // il fuoco resta dov'è: con la tastiera del telefono aperta, resta aperta
  document.addEventListener('visibilitychange', askModels);
  addEventListener('online', askModels);
  MN.init({ pick: pickFile, typed: promptChanged });   // foto di riferimento nella casella del testo, menzioni @ e nomi in blu (mention.js)
}
// File trascinati: su un riquadro di caricamento, oppure ovunque sulla pagina dove c'è la casella che prende le foto di riferimento. Quello che si trascina
// da qui dentro (una miniatura, un risultato) vale solo lasciandolo nella casella, se no un trascinamento per sbaglio la riempirebbe
function dropFiles() {
  let lit = null, off = 0, inner = false;
  const files = (e) => !!(e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files'));
  const light = (s) => { clearTimeout(off); if (s === lit) return; if (lit) lit.classList.remove('drag'); lit = s; if (s) s.classList.add('drag'); };
  const where = (e) => {
    const s = e.target.closest && e.target.closest('[data-up]'), b = MN.dropBox();
    if (s && s.dataset.up !== 'hnew') return s;
    return b && (!inner || b.contains(e.target)) ? b : null;
  };
  document.addEventListener('dragstart', () => { inner = true; }, true);
  document.addEventListener('dragend', () => { inner = false; light(null); }, true);
  // si accende solo se il file verrà preso: chi non ha ancora le foto di riferimento, lasciandolo, legge che arrivano presto
  document.addEventListener('dragover', (e) => { if (!files(e)) return; const s = where(e); if (s) e.preventDefault(); light(s && (s.dataset.up || W.castOn(cur())) ? s : null); });
  document.addEventListener('dragleave', (e) => { if (!e.relatedTarget) { clearTimeout(off); off = setTimeout(() => light(null), 400); } });   // uscita dalla finestra
  document.addEventListener('drop', (e) => {
    const s = files(e) ? where(e) : null, list = s && isTool(cur()) ? Array.from(e.dataTransfer.files || []) : [];
    light(null);
    if (!s || !isTool(cur())) return;
    e.preventDefault();
    if (!list.length) return;
    if (s.dataset.up) W.addFiles(cur(), s.dataset.up, list); else MN.add(cur(), list, 'drop');
  });
}

// ------------------------------------------------------------ guscio della pagina di uno strumento (anche il clipping lo usa)
export function shell(r, body, foot, right) {
  return `<div class="tpg"><section class="tp-l" data-ctx="tpl" aria-labelledby="tph"><div class="tp-h"><div class="tp-tt"><h1 id="tph">${esc(navTitle(r))}</h1><small>${esc(lineOf(r))}</small></div></div>
      <div class="tp-s">${body}</div><div class="tp-f" id="cf" data-ctx="cf">${foot}</div></section>
    <section class="tp-r" id="tpr" aria-label="${esc(t('s.tp.r'))}">${right}</section></div>`;
}

// ------------------------------------------------------------ etichette di modelli e parametri
const vName = (v) => { const x = /^([a-z]+)_(it|en|es|fr|de|pt_br)$/.exec(String(v)); return x ? x[1][0].toUpperCase() + x[1].slice(1) + ` (${x[2].slice(0, 2)})` : String(v).replace(/_/g, ' '); };
// la riga sotto il nome del modello: per Video, Musica e SFX la durata massima del modello scelto nel modo di adesso
// (dai suoi parametri, così cambia da sola quando cambiano i modelli), con «con audio» se l'audio si può accendere
export function mDesc(m, tool) {
  const k = 'tr.m.' + String(m.id).replace(/-/g, '_');
  if (hasT(k)) return t(k);
  const sp = tool && m.params ? m.params[W.modeOf(tool)] : null;
  const ds = sp && sp.duration && Array.isArray(sp.duration.values) ? sp.duration.values.map(Number).filter((x) => x > 0) : [];
  if (ds.length) return t(sp.audio && typeof sp.audio.default === 'boolean' ? 'tr.m.upto.a' : 'tr.m.upto', { d: vLab(tool, 'duration', Math.max(...ds)) });
  return String(m.desc || '');
}
function priceTxt(m, tool) {
  const f = W.fromPrice(m, tool);
  if (!f) return '';
  const n = nfmt(f.n);
  return f.unit === 's' ? t(f.n === 1 ? 's.p.s1' : 's.p.s', { n }) : f.unit === 'img' ? t('s.p.img', { n }) : f.unit === 'k' ? t('s.p.k', { n }) : t('s.p.min', { n });
}
const pLab = (k) => (hasT('tr.p.' + k) ? t('tr.p.' + k) : '');
function vLab(tool, k, v) {
  if (k === 'duration') return W.TOOLS[tool].mode === 'music' && Number(v) >= 60 ? t('tr.min', { n: Math.round(Number(v) / 60) }) : t('tr.st.secs', { n: v });
  if (k === 'voice' || k === 'voice_b') return vName(v);
  if (k === 'orientation' && hasT('tr.p.orientation.' + v)) return t('tr.p.orientation.' + v);
  return String(v);
}
const shown = (tool) => W.paramList(tool).filter((p) => pLab(p.k));

// ------------------------------------------------------------ modello scelto
// segnaposto finché l'elenco dei modelli sta arrivando; «sk-w» se ne va se il server non risponde (strumenti.css: da telefono, finché c'è,
// sotto il modulo non si mostra niente, così le impostazioni che arrivano non spingono giù la vetrina già a schermo)
const skc = () => 'sk' + (W.V.mErr ? '' : ' sk-w');
function modelBlock(tool) {
  const ms = W.toolModels(tool), m = W.model(tool);
  if (!m) return W.V.models ? '' : `<div class="ps"><div class="pl">${esc(t('s.model'))}</div><div class="dd mdd one ${skc()}"><span class="wm"></span><span class="mm"><b></b><small></small></span></div></div>`;
  const no = W.swapped(tool), inner = `<span class="mm${no ? ' mm2' : ''}"><b>${esc(m.name)}</b>${no ? `<small>${esc(t('s.cast.swap', { old: no.name }))}</small>` : `<small>${esc(makerOf(m) ? t('tr.by', { m: makerOf(m) }) : mDesc(m, tool))}</small>`}</span>`;
  return `<div class="ps"><div class="pl">${esc(t('s.model'))}<span class="num" id="kper">${esc(priceTxt(m, tool))}</span></div>${ms.length > 1 ? dd('m:' + tool, inner, mlogo(m), 'mdd') : `<div class="dd mdd one">${mlogo(m)}${inner}</div>`}</div>`;
}
function modelDD(tool) {
  const ms = W.toolModels(tool).slice();
  const order = [];
  ms.forEach((m) => { const k = makerOf(m); if (!order.includes(k)) order.push(k); });
  ms.sort((a, b) => order.indexOf(makerOf(a)) - order.indexOf(makerOf(b)));
  // prezzo corto su ogni riga e l'unità una volta sola in cima, se tutti i modelli contano allo stesso modo;
  // si può scegliere qualsiasi modello anche quando non si può ancora generare (ospite, in arrivo): lo dice il pulsante Genera
  const fp = ms.map((m) => W.fromPrice(m, tool));
  const units = [...new Set(fp.filter(Boolean).map((f) => f.unit))];
  const unit = units.length === 1 ? units[0] : '';
  const short = (f) => (!f ? '' : unit === 's' || unit === 'img' ? t('s.pu.from', { n: nfmt(f.n) }) : nfmt(f.n));
  // con le foto l'elenco è più corto: lo dice il titolo
  return { t: t(W.refMode(tool) ? 's.model.ref' : 's.model'), head: W.refMode(tool), wide: true, search: true, unit: unit ? t('s.pu.' + unit) : '',
    list: () => ms.map((m, i) => ({ v: m.id, l: m.name, s: mDesc(m, tool), r: unit ? short(fp[i]) : priceTxt(m, tool), lg: mlogo(m), g: makerOf(m) })),
    cur: () => (W.model(tool) || {}).id || '', set: (v) => { W.setModel(tool, v); paintLeft(tool); } };
}

// ------------------------------------------------------------ parametri del modello (scelte, interruttori, voci)
// La lista viene da W.frame: le scelte di tutti i modelli dello strumento, sempre nello stesso posto e con la stessa misura. Quelle che il
// modello scelto non ha restano spente al loro posto (p.off): cambiando modello la colonna non si muove
function paramHtml(tool, p, P) {
  const lab = pLab(p.k), v = P[p.k];
  const own = B.colCtl(tool, p, P);
  if (own) return own;
  if (p.bool) return `<div class="ps">${B.toggle(p, v)}</div>`;
  const off = p.off ? `<span class="off-t">${esc(t('s.off'))}</span>` : '', vals = p.off ? p.all : p.values;
  if (p.n > 6) return `<div class="ps"><div class="pl">${esc(lab)}${off}</div>${dd(`p:${tool}:${p.k}`, `<span class="v">${esc(p.off ? t('s.auto') : vLab(tool, p.k, v))}</span>`, '', 'blk' + (p.off ? ' off' : ''))}</div>`;
  const seg = segHtml(`p:${tool}:${p.k}`, vals, v, vals.map((x) => esc(vLab(tool, p.k, x))));
  return `<div class="ps"><div class="pl">${esc(lab)}${off}</div>${p.off ? `<div class="seg-off" inert>${seg}</div>` : seg}</div>`;
}
// le voci: due riquadri affiancati (etichetta piccola sopra il nome), il secondo si accende solo coi modelli per i dialoghi
function voicesHtml(tool, P, b) {
  const one = (k, lab) => dd(`p:${tool}:${k}`, `<small>${esc(lab)}</small><span class="v">${esc(vLab(tool, k, P[k]))}</span>`);
  if (!b) return `<div class="ps"><div class="pl">${esc(pLab('voice'))}</div><div class="looks one">${one('voice', pLab('voice'))}</div></div>`;
  const two = b.off ? `<div class="dd off" aria-disabled="true" title="${esc(B.offWhy(b))}"><small>${esc(t('s.voice.b'))}</small><span class="v no">${esc(t('s.voice.no'))}</span></div>` : one('voice_b', t('s.voice.b'));
  return `<div class="ps"><div class="pl">${esc(t('s.voices'))}</div><div class="looks">${one('voice', t('s.voice.a'))}${two}</div></div>`;
}
function winSet(tool) {
  if (!W.model(tool)) return '';
  const P = W.params(tool), list = W.frame(tool).filter((p) => pLab(p.k)), vb = list.find((p) => p.k === 'voice_b');
  let b = list.map((p) => (p.k === 'voice_b' ? '' : p.k === 'voice' ? voicesHtml(tool, P, vb) : paramHtml(tool, p, P))).join('');
  b += B.runsCol(tool);
  if (tool === 'crea' && W.model(tool)) b += `<div class="ps"><div class="pl">${esc(t('s.look'))}<span>${esc(t('cl.opt'))}</span></div><div class="looks">${lookHtml()}</div></div>`;
  return b;
}
function lookHtml() {
  const f = W.form('crea');
  return Object.keys(W.LOOK).map((k) => {
    const own = !!f.lookC[k], v = f.look[k] || '';
    const val = own ? t('s.look.own') : v ? t(`tr.look.${k}.${v}`) : t('s.none');
    // scritto a mano: il menu diventa un campo con la X che riporta alla scelta (come nella 36)
    if (own) return `<div class="lkc"><small>${esc(t('tr.look.' + k))}</small><input type="text" maxlength="80" data-lkc="${k}" value="${esc(v)}" placeholder="${esc(t('s.look.ph'))}" aria-label="${esc(t('tr.look.' + k))}" autocomplete="off" spellcheck="false"><button type="button" class="lkx" data-lkx="${k}" aria-label="${esc(t('s.look.x', { x: t('tr.look.' + k) }))}">${ic('x', 12, 2.2)}</button></div>`;
    return dd('look:' + k, `<small>${esc(t('tr.look.' + k))}</small><span class="v${v ? '' : ' no'}">${esc(val)}</span>`);
  }).join('');
}
function lookDD(k) {
  const f = W.form('crea');
  return { t: t('tr.look.' + k), list: () => [{ v: '', l: t('s.none') }, ...Object.keys(W.LOOK[k]).map((o) => ({ v: o, l: t(`tr.look.${k}.${o}`) })), { v: '__c', l: t('s.look.own'), ico: 'pen', cls: 'own' }],
    cur: () => (f.lookC[k] ? '__c' : f.look[k] || ''),
    set: (v) => { if (v === '__c') W.setLook(k, f.lookC[k] ? f.look[k] : '', true); else W.setLook(k, v, false); const box = $('.looks'); if (box) box.innerHTML = lookHtml(); paintCount('crea'); if (v === '__c') return `[data-lkc="${k}"]`; return undefined; } };
}
function ddSpec(key) {
  if (key.startsWith('m:')) { const tool = key.slice(2); return isTool(tool) ? modelDD(tool) : null; }
  if (key.startsWith('look:')) { const k = key.slice(5); return W.LOOK[k] ? lookDD(k) : null; }
  if (key.startsWith('p:')) {
    const [, tool, k] = key.split(':');
    if (!isTool(tool)) return null;
    const p = W.paramList(tool).find((x) => x.k === k);
    if (!p || p.bool) return null;
    return { t: pLab(k), search: p.values.length > 8, list: () => p.values.map((v) => ({ v: String(v), l: vLab(tool, k, v) })), cur: () => String(W.params(tool)[k]),
      set: (v) => { W.setParam(tool, k, v); if (S.r === tool) { const s = $('#winset'); if (s) s.innerHTML = winSet(tool); } } };
  }
  return null;
}

// ------------------------------------------------------------ riepilogo, pulsante Genera, nota sotto
function summary(tool) {
  const P = W.params(tool);
  if (W.TOOLS[tool].mode === 'tts') {
    const n = W.form(tool).prompt.trim().length;
    return [t('s.chars', { n: nfmt(n) }), P.voice ? vName(P.voice) : '', P.voice_b ? vName(P.voice_b) : ''].filter(Boolean).join(' · ');
  }
  return shown(tool).filter((p) => !p.bool).map((p) => vLab(tool, p.k, P[p.k])).concat(W.runs(tool) === 2 ? ['2'] : []).join(' · ');
}
function quick(tool) {
  const m = W.model(tool), ms = W.toolModels(tool);
  if (!m) return '';
  const md = ms.length > 1 ? dd('m:' + tool, `<span>${esc(m.name)}</span>`, mlogo(m), 'mdl') : `<span class="dd one mdl">${mlogo(m)}<span>${esc(m.name)}</span></span>`;
  const P = W.params(tool), want = { crea: ['duration', 'resolution'], foto: ['aspect_ratio', 'resolution'], voce: ['voice'], musica: ['duration'], sfx: ['duration'] }[tool] || [];
  // Formato, Durata, Qualità e Risultati in un riepilogo che apre il pannello di bar.js; la voce resta il suo menu
  return md + (B.sumBtn(tool) || want.map((k) => W.paramList(tool).find((p) => p.k === k && !p.bool)).filter(Boolean).map((p) => dd(`p:${tool}:${p.k}`, `<span class="num">${esc(vLab(tool, p.k, P[p.k]))}</span>`)).join('')) + B.moreBtn(tool);
}
function goBits(tool, home) {
  const g = W.goState(tool);
  const cost = g.cost != null ? nfmt(g.cost) : '';
  const label = g.label || t('tr.g.go');
  const btn = goBtn('go:' + tool, label, cost || (g.hold ? '–' : ''), !!g.off, cost ? `${label}, ${cost} ${t('s.cr')}` : label, '', !!g.stale, !!g.dim, g.wide);
  return { g, btn };
}
function footInner(tool, home) {
  const { g, btn } = goBits(tool, home);
  // testo vuoto: niente frase (il pulsante è spento e il riquadro dice già cosa scrivere); il rosso solo per gli errori veri
  const say = g.need && g.hint !== 'p' && !g.stale;
  // cq-a = c'è la scelta Voce, Musica, SFX; cq-0 = casella vuota (studio.css, barra della Home a riposo)
  let left = home ? `<span class="cmp-q${AUD.includes(tool) ? ' cq-a' : ''}${W.form(tool).prompt.trim() ? '' : ' cq-0'}">${AUD.includes(tool) ? audSeg(tool) : ''}${quick(tool)}</span>` : say ? `<span class="meta need ${g.err && !g.cost ? 'err' : ''}">${esc(g.need)}</span>` : `<span class="meta"><span class="num">${esc(summary(tool))}</span></span>`;
  const more = home ? '' : B.moreBtn(tool);
  if (more) left = `<span class="bar-row">${left}${more}</span>`;
  // con le foto, nella Home: quello che manca si sa già mentre arriva il prezzo. Se la frase cambiasse quando arriva, la riga lampeggerebbe
  const said = W.form(tool).prompt.trim().length > 2, ask = home && said && W.refMode(tool) && !W.rightsOk(tool);
  const few = home ? trimmed(tool) : '';
  const noteTxt = g.err && typeof g.err === 'string' ? g.err : home && g.need && !g.wait && !g.hint && !g.stale ? g.need : ask && g.wait ? t('s.go.rights') : few;
  const ai = !home && W.spec(tool).label === true ? t('tr.label.note') : '';
  const red = !!g.err && !g.info;
  const tip = home && said && !ask && !noteTxt && (!g.need || g.wait) ? MN.tip(tool) : '';   // nella Home il consiglio sulle foto sta qui, quando non c'è altro da dire
  const nt = noteTxt ? `<p class="tp-n${red ? ' err' : ''}"${red ? ' role="alert"' : ''}>${ic('info', 13)}${few && noteTxt === few ? `<span class="tp-t nt-l" title="${esc(few)}">${esc(few)}</span><span class="tp-t nt-c">${esc(trimmed(tool, true))}</span>` : `<span class="tp-t">${esc(noteTxt)}</span>`}</p>` : tip ? `<p class="tp-n tip">${ic('info', 13)}${tip}</p>` : '';
  // con le foto la riga resta anche quando non dice niente: se comparisse e sparisse, la barra si muoverebbe mentre si tocca
  const row = nt || (home && W.castOn(tool) && W.hasCast(tool) ? `<p class="tp-n tp-0" aria-hidden="true">${ic('info', 13)}&nbsp;</p>` : '');
  return `${left}<span class="sp"></span>${btn}${row || (ai ? `<p class="tp-n">${ic('info', 13)}${esc(ai)}</p>` : '')}`;
}
let goIdle = null;   // «Genera» si spegne mentre parte e mentre arriva il prezzo: riacceso riprende il fuoco, se intanto non si è fatto altro (still in ui.js)
export function paintFoot(tool) {
  if (!tool || tool !== cur() || !isTool(tool)) return;
  const cf = $('#cf');
  if (cf) {
    const was = cf.contains(document.activeElement) && document.activeElement.matches('.go');
    rewrite(cf, footInner(tool, S.r === 'home'))();
    const go = $('.go', cf);
    if (was) goIdle = still();
    if (goIdle && !goIdle()) goIdle = null;
    if (goIdle && go && !go.disabled) { goIdle = null; go.focus({ preventScroll: true }); }
  }
  if (cf && S.r === 'home' && AUD.includes(tool)) glideAll();   // la scelta Voce / Musica / SFX è nuova: il segno sotto torna al suo posto
  const k = $('#kper'), m = W.model(tool);
  if (k && m) k.textContent = priceTxt(m, tool);
  const mact = $('#mact');
  if (mact) mact.innerHTML = isTool(S.r) ? mactHtml(S.r) : '';
}
// telefono: la scheda in basso col pulsante. Il riepilogo e le frasi stanno in fondo al modulo, fuori dallo schermo: un errore si legge anche qui,
// sopra il pulsante, e quello che manca lo dice il pulsante spento quando si tocca (finché manca proprio quello), portando al campo giusto.
// La scheda è appoggiata in basso: con la frase cresce verso l'alto e il pulsante resta dov'è
let whyOf = '';
function mactHtml(tool) {
  const { g, btn } = goBits(tool), err = !g.err || g.info ? '' : typeof g.err === 'string' ? g.err : g.need || '', why = !err && (g.tell || (whyOf && whyOf === tool + g.need)) ? g.need : '';
  return (err || why ? `<p class="mw${err ? ' err' : ''}" role="${err ? 'alert' : 'status'}">${esc(err || why)}</p>` : '') + btn;
}
function whyNot() {
  const tool = S.r;
  if (!isTool(tool)) return;
  const g = W.goState(tool);
  if (!g.off || g.wait || !g.need) return;
  whyOf = tool + g.need;
  paintFoot(tool);
  const ta = $('#wpr') || $('#tp'), hat = $('#hatw'), to = { text: ta, cast: hat && hat.closest('.win-pr'), files: $('#tps'), rights: $('#tprights') }[g.at];
  if (!to) return;
  if (to === ta) to.focus({ preventScroll: true });
  to.scrollIntoView({ block: 'center', behavior: RM() ? 'auto' : 'smooth' });
  if (to === ta) return;
  to.classList.remove('hey'); void to.offsetWidth; to.classList.add('hey');
}

// ------------------------------------------------------------ «Cosa creiamo oggi?» (Home)
const ph = (tool) => {
  const k = W.TOOLS[tool].k, h = MN.hello(tool);
  if (h) return h;
  if (k === 'tts' && W.paramList(tool).some((p) => p.k === 'voice_b')) return t('tr.ph.dlg', { nl: '\n' });
  return t('tr.ph.' + k);
};
// tre pulsanti piccoli a sinistra, fuori dalla barra, solo icone (il nome nel suggerimento e per i lettori di schermo): Video, Immagini,
// Audio; con Audio, Voce, Musica e SFX diventano una scelta dentro la barra, accanto a modello e impostazioni
const AUD = ['voce', 'musica', 'sfx'];
const HG = [{ g: 'video', hk: 'crea', ic: 'crea', l: 'nav.video' }, { g: 'img', hk: 'foto', ic: 'foto', l: 'nav.images' }, { g: 'audio', ic: 'sfx', l: 'nav.audio' }];
const grpOf = (k) => (k === 'crea' ? 'video' : k === 'foto' ? 'img' : 'audio');
let lastAud = 'voce';
function audSeg(k) {
  return `<div class="seg ka" role="group" data-seg="hka" aria-label="${esc(t('home.audio'))}"><span class="sth" aria-hidden="true"></span>${AUD.map((x) => `<button type="button" data-v="${x}" data-hk="${x}" aria-pressed="${x === k}">${esc(title(x))}</button>`).join('')}</div>`;
}
export function composer() {
  const k = S.hk, f = W.form(k), g = grpOf(k);
  if (AUD.includes(k)) lastAud = k;
  const rail = HG.map((x) => { const lab = esc(t(x.l)); return `<button type="button" class="kb" data-hk="${x.g === 'audio' ? lastAud : x.hk}" aria-pressed="${x.g === g}" aria-label="${lab}" title="${lab}">${ic(x.ic, 16)}</button>`; }).join('');
  return `<div class="cmpw"><div class="kr" role="group" aria-label="${esc(t('home.modes'))}">${rail}</div><div class="cmp">${MN.trayHtml(k)}
    ${MN.box(`<textarea id="pr" rows="2" aria-label="${esc(t('tr.prompt.' + W.TOOLS[k].k))}" placeholder="${esc(ph(k))}" maxlength="${PASTE_MAX}">${esc(f.prompt)}</textarea>`)}
    ${prxHtml(k)}<div class="cmp-f" id="cf" data-ctx="cf">${footInner(k, true)}</div>${B.grip()}</div></div>`;
}
function paintComposer() {
  const c = $('.cmpw');
  if (!c) return;
  const had = document.activeElement && document.activeElement.id === 'pr';
  c.outerHTML = composer();
  DK.paint();
  MN.sync();
  MN.place();
  glideAll();
  if (had) { const ta = $('#pr'); ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); }
}

// ------------------------------------------------------------ colonna di sinistra
// Il testo non si taglia mai da solo (incollando un testo lungo prima si perdeva la fine): oltre il limite del modello il contatore
// diventa rosso e Genera dice quanti caratteri accetta. Il contatore compare quando il testo si avvicina al limite (la voce sempre),
// con i crediti in piu' del testo lungo (oltre 2.000 caratteri, come il server)
const PASTE_MAX = 20000;
// La × in alto a destra toglie il testo con un tocco; le foto restano. Per qualche secondo al suo posto c'è «Rimetti il testo»: un tocco per sbaglio
// non fa perdere una frase lunga. Sta sempre nello stesso punto e la casella le lascia sempre il posto (studio.css), così comparendo non sposta niente
const UNDO = '<svg class="i" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 5 4 9.5 8.5 14M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3"/></svg>';
const GONE_MS = 8000, MOUSE = matchMedia('(hover: hover) and (pointer: fine)');
let gone = null, goneT = 0;   // il testo appena tolto: { tool, text, at }
const promptTa = () => (S.r === 'home' ? $('#pr') : $('#wpr') || $('#tp'));
const prxNow = (tool) => (W.form(tool).prompt ? 'x' : gone && gone.tool === tool ? 'back' : '');
const prxLab = (k) => t(k === 'back' ? 's.pr.back' : 's.pr.clear');
const prxIc = (k) => (k === 'back' ? UNDO : ic('x', 16, 1.9));
const prxHtml = (tool) => { const k = prxNow(tool), l = esc(prxLab(k)); return `<button type="button" class="prx" data-prx="${k}" aria-label="${l}" title="${l}">${prxIc(k)}</button>`; };
function paintPrx(tool) {
  const b = $('.prx'), k = prxNow(tool);
  if (!b || b.dataset.prx === k) return;
  b.dataset.prx = k;
  if (!k) return;   // sparendo resta com'era
  b.innerHTML = prxIc(k);
  b.title = prxLab(k);
  b.setAttribute('aria-label', b.title);
}
function writePrompt(tool, ta, v) {
  const go = () => {
    // col mouse si scrive come farebbe la persona, così anche Ctrl+Z funziona. Col dito no: si aprirebbe la tastiera
    if (MOUSE.matches) { ta.focus({ preventScroll: true }); ta.select(); try { document.execCommand(v ? 'insertText' : 'delete', false, v); } catch (e) { /* si fa a mano qui sotto */ } }
    if (ta.value === v && W.form(tool).prompt === v) return;
    ta.value = W.form(tool).prompt = v;
    W.saveSoon();
    W.requote(tool);
    promptChanged(tool);
  };
  if (S.r === 'home') B.smooth(ta, go); else go();
}
function tapPrx(tool) {
  const ta = promptTa(), k = prxNow(tool);
  if (!ta || !k) return;
  if (k === 'back') {
    if (Date.now() - gone.at < 400) return;   // il secondo colpo di un doppio clic
    const { text } = gone;
    gone = null;
    writePrompt(tool, ta, text);
    return;
  }
  gone = { tool, text: ta.value, at: Date.now() };
  clearTimeout(goneT);
  goneT = setTimeout(() => { gone = null; const c = cur(); if (isTool(c)) paintPrx(c); }, GONE_MS);
  writePrompt(tool, ta, '');
}
function countHtml(tool) {
  const n = W.form(tool).prompt.length, max = W.promptMax(tool), x = W.longCr(tool);
  if (W.TOOLS[tool].mode !== 'tts' && n < Math.min(1500, max * 0.7) && n <= max) return '';
  const extra = x ? `<span class="pr-x" title="${esc(t('s.pr.long.why', { free: nfmt(W.LONG_FREE), step: nfmt(W.LONG_STEP) }))}">${esc(t(x > 1 ? 's.pr.long' : 's.pr.long1', { n: x }))}</span>` : '';
  return `<span class="num${n > max ? ' over' : ''}" id="wcc">${extra}${nfmt(n)} / ${nfmt(max)}</span>`;
}
const prbHtml = (tool) => MN.hintHtml(tool) + countHtml(tool);
// la casella cresce con il testo fino a meta' schermo circa, poi scorre
function grow(ta) {
  if (!ta) return;
  if (ta.id === 'wpr' && W.REFS[S.r]) ta.rows = $('#tpup .hat-h') ? 4 : 6;   // con le foto sotto il testo c'è una riga in più: la casella resta alta uguale
  ta.style.height = 'auto';
  const max = ta.id === 'pr' ? DK.prMax(ta) : Math.max(220, Math.round(innerHeight * 0.6));
  let h = ta.scrollHeight + 2;
  // vuota, la casella è alta come la sua frase d'invito, che su uno schermo stretto prende più righe: la prima lettera non deve accorciarla
  if (ta.id === 'pr') { const k = ta.clientWidth + '|' + ta.rows; if (!ta.value) ta.h0 = [k, h]; else if (ta.h0 && ta.h0[0] === k) h = Math.max(h, ta.h0[1]); }
  ta.style.height = Math.min(h, max) + 'px';
  ta.style.overflowY = h > max ? 'auto' : 'hidden';
}
function promptBox(tool) {
  const f = W.form(tool), refs = !!W.REFS[tool];
  return `<div class="ps"><div class="win-pr">${refs ? MN.trayHtml(tool) : ''}${MN.box(`<textarea id="wpr" rows="6" aria-label="${esc(t('tr.prompt.' + W.TOOLS[tool].k))}" placeholder="${esc(ph(tool))}" maxlength="${PASTE_MAX}">${esc(f.prompt)}</textarea>${prxHtml(tool)}`)}
    <div class="pr-b" id="tpup">${prbHtml(tool)}</div></div>${refs ? `<div id="castnote">${notesHtml(tool)}</div>` : ''}</div>`;
}
// quello che decide modello e scelte: finché è uguale, aggiungendo o togliendo foto non si ridisegnano
const setKey = (tool) => { const m = W.model(tool); return [m && m.id, W.modeOf(tool), W.form(tool).model].join('|'); };
function textLeft(tool) {
  // i diritti sulle foto subito sotto la casella dove stanno: in fondo alle impostazioni non si vedevano
  return `<div id="tpm">${modelBlock(tool)}</div>${promptBox(tool)}${W.REFS[tool] ? `<div class="ps ps-ck" id="tprights"${W.hasCast(tool) ? '' : ' hidden'}>${rightsHtml(tool)}</div>` : ''}<div id="winset" data-k="${esc(setKey(tool))}">${winSet(tool)}</div>`;
}

// ------------------------------------------------------------ foto di riferimento (Video e Foto): la fila sta nella casella del testo (mention.js),
// qui le righe sotto la casella e quello che cambia quando le foto cambiano
// il modello scelto ne prende meno: quante ne usa, e quali foto e personaggi restano fuori (dal preventivo, che conta solo quelle pronte)
function trimmed(tool, short) {
  const m = W.model(tool), q = W.refMode(tool) ? W.quoteNow(tool) : null, a = Number(q && q.cast && q.cast.images) || 0, c = W.form(tool).cast, b = W.castSlots(c).filter((s) => s.status === 'ready').length;
  if (!m || !a || a >= b) return '';
  const out = W.leftOut(tool), l = short ? [] : c.filter((x) => out.has(x.id));
  return t(l.length ? 's.cast.trim.n' : 's.cast.trim', { model: m.name, a, b, names: l.map((x) => '@' + x.name).join(', ') });
}
function notesHtml(tool) {
  if (!W.refMode(tool)) return '';
  const m = W.model(tool), bad = W.castSlots(W.form(tool).cast).find((s) => s.status === 'bad'), iss = W.castIssues(tool)[0], few = trimmed(tool), pi = W.refPerImg(tool), out = [];
  if (bad) out.push(['err', bad.err || t('js.err')]);
  if (iss) out.push(['err', t('s.cast.img', { model: m ? m.name : '', why: t('tr.e.' + iss.code, { min: iss.min, max: iss.max }) })]);
  if (few) out.push(['warn', few]);
  if (m && pi) out.push(['', t((m.refRate.free ? 's.cast.rate.free' : 's.cast.rate') + (pi === 1 ? '1' : ''), { n: nfmt(pi), free: m.refRate.free, model: m.name })]);
  return out.map(([k, x]) => `<p class="cst-n ${k}">${ic('info', 13)}<span>${esc(x)}</span></p>`).join('');
}
function paintNotes(tool) { const b = $('#castnote'); if (b && S.r === tool) b.innerHTML = notesHtml(tool); }
// la casella dei diritti c'è solo con le foto; la frase cambia se dentro si vede qualcuno
function paintRights(tool) {
  const b = $('#tprights'), h = b ? rightsHtml(tool) : '';
  if (!b || S.r !== tool) return;
  b.hidden = W.REFS[tool] ? !W.hasCast(tool) : false;
  if (b.__h !== h) { b.__h = h; rewrite(b, h)(); }
}
// il consiglio sotto il testo: la prima foto che il testo non spiega ancora
function paintHint(tool) {
  const b = $('#tpup');
  if (!b || S.r !== tool) return;
  const old = b.querySelector('.hat-h'), now = MN.hintHtml(tool);
  if (old && now) { if (old.__h !== now) { old.insertAdjacentHTML('afterend', now); const x = old.nextElementSibling; x.__h = now; old.remove(); } } else if (old) old.remove(); else if (now) b.insertAdjacentHTML('afterbegin', now);
}
// foto aggiunte, tolte, controllate o cambiate di nome: la fila, le righe che ne parlano e, se il modello adesso è un altro, lui con le sue scelte.
// Il testo che si sta scrivendo non si tocca
function paintRefs(tool) {
  if (!W.REFS[tool] || tool !== cur()) return;
  MN.paintTray(tool);
  MN.paintHello(ph(tool));
  if (S.r !== 'home') {
    const w = $('#winset'), k = setKey(tool);
    if (w && w.dataset.k !== k) { w.dataset.k = k; rewrite($('#tpm'), modelBlock(tool))(); rewrite(w, winSet(tool))(); glideAll(); }
    paintRights(tool);
    paintHint(tool);
    paintNotes(tool);
    grow($('#wpr'));
  } else {   // con la prima foto (o tolta l'ultima) il testo cambia larghezza: l'altezza si rifà subito, se no la barra farebbe un saltino
    const ta = $('#pr');
    if (ta && !(ta.getAnimations && ta.getAnimations().length)) B.fitPr(ta);
  }
  MN.sync();
}

// Trasforma: i file, il modello, le scelte, la frase, la casella dei diritti
function slotHtml(tool, name, s, sp) {
  const kind = name === 'video' ? 'video' : 'image';
  if (!s) return `<button type="button" class="slot" data-up="${name}"><span class="up-i">${ic('upload', 20)}</span><b>${esc(t(kind === 'video' ? 'tr.up.video' : 'tr.up.image'))}</b><small>${esc(t(kind === 'video' ? 'tr.up.vfmt' : 'tr.up.ifmt'))}</small></button>`;
  if (s.status === 'up' || s.status === 'check') {
    const pct = Math.round((s.pct || 0) * 100);
    return `<div class="slot up" role="status">${s.url ? (kind === 'video' ? `<video src="${esc(s.url)}#t=0.1" muted playsinline preload="metadata" aria-hidden="true" tabindex="-1"></video>` : `<img src="${esc(s.url)}" alt="">`) : ''}<span class="up-i">${ic('upload', 20)}</span><b>${esc(s.status === 'up' ? t('s.up.pct', { n: pct }) : t('s.up.check'))}</b><span class="bar"><i style="width:${s.status === 'up' ? Math.max(4, pct) : 100}%"></i></span><button type="button" class="rm" data-rm="${s.uid}" aria-label="${esc(t('tr.cancel'))}">${ic('x', 13, 2.2)}</button></div>`;
  }
  if (s.status === 'bad') return `<div class="slot bad" role="alert"><span class="up-i">${ic('info', 20)}</span><b>${esc(s.err || t('js.err'))}</b><button type="button" class="btn sm" data-up="${name}" data-again="${s.uid}">${esc(t('tr.up.other'))}</button></div>`;
  const media = s.url ? (kind === 'video' ? `<video src="${esc(s.url)}#t=0.1" muted playsinline preload="metadata" aria-hidden="true" tabindex="-1"></video>` : `<img src="${esc(s.url)}" alt="">`) : `<span class="up-i">${ic(kind === 'video' ? 'play' : 'foto', 20)}</span>`;
  return `<div class="slot full">${media}<span class="tag num">${esc(kind === 'video' && s.dur ? t('tr.st.secs', { n: Math.round(s.dur) }) : t('tr.t2i.short'))}</span><button type="button" class="rm" data-rm="${s.uid}" aria-label="${esc(t('tr.del'))}">${ic('x', 13, 2.2)}</button></div>`;
}
function refsHtml(tool) {
  const f = W.form(tool), max = W.refsMax(tool);
  if (!f.refs.length) return `<button type="button" class="slot" data-up="refs"><span class="up-i">${ic('upload', 20)}</span><b>${esc(t('tr.up.add'))}</b><small>${esc(t('tr.up.ifmt'))}</small></button>`;
  return `<div class="slot refs"><div class="rg">${f.refs.map((s) => `<span class="${s.status}">${s.url ? `<img src="${esc(s.url)}" alt="">` : ''}${s.status === 'up' || s.status === 'check' ? `<i class="rg-w" role="status" aria-label="${esc(t('s.up.check'))}"></i>` : ''}${s.status === 'bad' ? `<i class="rg-x" title="${esc(s.err)}">${ic('info', 14)}</i>` : ''}<button type="button" class="rm" data-rm="${s.uid}" aria-label="${esc(t('tr.del'))}">${ic('x', 11, 2.4)}</button></span>`).join('')}${f.refs.length < max ? `<button type="button" class="add" data-up="refs" aria-label="${esc(t('tr.up.add'))}">${ic('plus', 18)}</button>` : ''}</div>${f.refs.filter((s) => s.status === 'bad').map((s) => `<p class="slot-e" role="alert">${esc(s.err)}</p>`).join('')}</div>`;
}
function hintOf(tool, name, max) {
  const k = W.TOOLS[tool].k, v = W.inSpec(tool).video;
  if (name === 'video' && v) return t('tr.hint.video', { min: Number(v.min_s || 2), max: Number(v.max_s || 30) });
  if (name === 'image' && hasT(`tr.hint.${k}.image`)) return t(`tr.hint.${k}.image`);
  if (name === 'refs' && hasT(`tr.hint.${k}.refs`)) return t(`tr.hint.${k}.refs`, { n: max });
  return '';
}
// i riquadri sono quelli di tutti i modelli dello strumento (W.frameIn): se il modello scelto non usa le foto il riquadro resta al suo posto,
// spento, e dice con quale modello si accende. Le foto già caricate restano: tornando a quel modello ci sono ancora
function slotsHtml(tool) {
  // finché i modelli non arrivano i due riquadri dei file hanno già il loro posto
  if (!W.V.models && !W.V.mErr) return ['video', tool === 'muovi' ? 'image' : 'refs'].map((x) => `<div class="col"><div class="lab">${esc(t(`tr.slot.${W.TOOLS[tool].k}.${x}`))}</div><div class="slot ${skc()}"></div></div>`).join('');
  const sp = W.inSpec(tool), f = W.form(tool), k = W.TOOLS[tool].k, all = W.model(tool) ? W.frameIn(tool) : sp, cols = [];
  for (const name of ['video', 'image', 'refs']) {
    if (!all[name]) continue;
    const lab = hasT(`tr.slot.${k}.${name}`) ? t(`tr.slot.${k}.${name}`) : '', off = !sp[name], who = off && all[name].who.length === 1 ? all[name].who[0].name : '';
    const max = off ? all[name].max : W.refsMax(tool), h = hintOf(tool, name, max);
    const slot = off ? `<div class="slot off"><span class="up-i">${ic('upload', 20)}</span><b>${esc(who ? t('s.only', { model: who }) : t('s.off'))}</b></div>` : name === 'refs' ? refsHtml(tool) : slotHtml(tool, name, f[name], sp[name]);
    cols.push(`<div class="col${off ? ' off' : ''}"><div class="lab">${esc(lab)}${name === 'refs' && !off ? `<span class="num">${f.refs.length}/${max}</span>` : ''}</div>${slot}${h ? `<small class="hint">${esc(h)}</small>` : ''}</div>`);
  }
  return cols.join('');
}
// schede dei modelli tutte alte uguali: nome e prezzo sulla prima riga, la descrizione su una riga sola
function modelsHtml(tool) {
  const ms = W.toolModels(tool), m = W.model(tool);
  if (!ms.length) return W.V.models ? '' : W.TOOLS[tool].models.length < 2 ? `<i class="${skc()}" hidden></i>` : `<div class="ps"><div class="pl">${esc(t('s.model'))}</div>${`<span class="mo ${skc()}"></span>`.repeat(W.TOOLS[tool].models.length)}</div>`;
  if (ms.length === 1) return '';
  return `<div class="ps"><div class="pl">${esc(t('s.model'))}</div>${ms.map((x) => { const on = m && m.id === x.id, ps = W.perSec(x); return `<button type="button" class="mo ${on ? 'on' : ''}" data-mo="${esc(x.id)}" aria-pressed="${on}"><span class="rd"></span>${mlogo(x)}<span class="mo-t"><span class="mo-h"><b>${esc(x.name)}</b>${ps ? `<em class="num">${esc(t(ps === 1 ? 's.p.s1' : 's.p.s', { n: nfmt(ps) }))}</em>` : ''}</span><small>${esc(mDesc(x, tool))}</small></span></button>`; }).join('')}</div>`;
}
function rightsHtml(tool) {
  return `<label class="ck"><input type="checkbox" id="rights" ${W.rightsOk(tool) ? 'checked' : ''}><span class="ckb">${ic('check', 12, 2.6)}</span>${W.REFS[tool] ? MN.rightsTxt(tool) : `<span>${esc(t(W.needFaces(tool) ? 'tr.dec.both' : 'tr.dec.rights'))}</span>`}</label>`;
}
function trLeft(tool) {
  const k = W.TOOLS[tool].k, f = W.form(tool), need = W.promptMin(tool) > 0;
  return `<div id="tpm">${modelsHtml(tool)}</div>
    <div class="ps"><div class="tp-sl" id="tps">${slotsHtml(tool)}</div></div>
    <div id="winset">${winSet(tool)}</div>
    <div class="ps"><div class="pl">${esc(t(need ? 'tr.prompt.req' : 'tr.prompt.opt'))}</div><div class="win-pr"><textarea id="tp" rows="3" maxlength="${PASTE_MAX}" aria-label="${esc(t(need ? 'tr.prompt.req' : 'tr.prompt.opt'))}" placeholder="${esc(t('tr.ph.' + k))}">${esc(f.prompt)}</textarea>${prxHtml(tool)}<div class="pr-b" id="tpup">${prbHtml(tool)}</div></div></div>
    <div class="ps" id="tprights">${rightsHtml(tool)}</div>`;
}
function leftHtml(tool) { return TEXT.includes(tool) ? textLeft(tool) : trLeft(tool); }
// la colonna di sinistra di nuovo, con lo scorrimento e il cursore dove erano
function paintLeft(tool) {
  if (S.r === 'home') { if (S.hk === tool) paintComposer(); return; }
  if (S.r !== tool) return;
  const box = $('.tp-s');
  if (!box) return;
  const a = document.activeElement, id = a && a.id, sel = a && a.selectionStart != null ? [a.selectionStart, a.selectionEnd] : null, top = box.scrollTop;
  box.innerHTML = leftHtml(tool);
  grow($('#wpr') || $('#tp'));
  MN.sync();
  box.scrollTop = top;
  const back = id && (id === 'wpr' || id === 'tp') ? $('#' + id) : null;
  if (back) { back.focus({ preventScroll: true }); if (sel) back.setSelectionRange(sel[0], sel[1]); }
  paintFoot(tool);
  MN.place();
  glideAll();
}

// ------------------------------------------------------------ colonna di destra: i tuoi lavori, la scheda grande, gli esempi (stage.js)
export const paintWorks = (r) => ST.paint(r);
// Muovi (Come funziona e scheda della Home): il video da copiare e il risultato vanno a tempo, cosi' si vede che i movimenti sono gli stessi
// (gli eventi dei video non salgono: si ascoltano in cattura)
document.addEventListener('timeupdate', (e) => {
  const v = e.target;
  if (!(v instanceof HTMLVideoElement)) return;
  const g = v.closest('[data-sync]');
  if (!g) return;
  const vs = [...g.querySelectorAll('video')];
  if (vs.length < 2 || v !== vs[0]) return;
  for (const o of vs.slice(1)) if (!o.paused && o.readyState > 2 && Math.abs(o.currentTime - v.currentTime) > 0.2) o.currentTime = v.currentTime;
}, true);
function useIdea(i) {
  const r = cur(), x = ST.ideaOf(r, i);
  if (!x) return;
  const f = W.form(r);
  f.prompt = x;
  W.saveSoon();
  W.requote(r);   // con le foto, col testo lungo e con la voce il prezzo dipende anche dal testo
  const ta = $(S.r === 'home' ? '#pr' : '#wpr');
  if (!ta) return;
  ta.value = f.prompt;
  promptChanged(r);
  if (S.r === 'home') { DK.open(true); return; }
  if (phone()) { ta.scrollIntoView({ block: 'center', behavior: RM() ? 'auto' : 'smooth' }); return; }
  ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length);
}

// ------------------------------------------------------------ pagina intera
export function toolC(r) {
  return shell(r, leftHtml(r), footInner(r, false), ST.right(r));
}
export function afterPaint(r) {
  if (isTool(r)) { ST.paint(r); ST.mount(); W.load(r); }
  else if (r === 'home') W.load(S.hk);
  const mact = $('#mact');
  if (mact && r !== 'clip') mact.innerHTML = isTool(r) ? mactHtml(r) : '';   // il clipping mette da sé il suo pulsante
  DK.paint(); grow($('#wpr')); grow($('#tp'));
  MN.sync();
}
let lastBal = null;
export function onData(r) {
  const b = D.acct ? D.acct.balance : null, tool = r === 'home' ? S.hk : r;
  W.planMoved(isTool(tool) ? tool : null);
  if (b === lastBal) return;
  lastBal = b;
  for (const id of Object.keys(W.TOOLS)) W.invalidate(id);   // anche quelli degli altri strumenti: dicevano «ti servono crediti» col saldo di prima
  if (isTool(tool) && signedIn()) W.requote(tool);
}
// l'elenco dei modelli non è arrivato: si riprova da soli dopo 3, 6, 12 e 24 secondi, come fa il listino (data.js), per la pagina aperta in quel momento,
// poi ogni 30 finché il server non torna; e subito quando torna la rete o si torna sulla scheda del browser
let mTry = 0, mT = 0;
function askModels() {
  const tool = isTool(S.r) ? S.r : S.r === 'home' ? S.hk : null;
  if (document.visibilityState !== 'visible') return;
  if (W.V.mErr && !W.V.mErr.auth) W.load(tool); else if (tool) W.requote(tool);   // con il prezzo già giusto non chiede niente
}
function again() {
  clearTimeout(mT);
  if (!W.V.mErr) { mTry = 0; return; }   // anche con l'elenco dell'altra volta già davanti (work.js, oldModels)
  mT = setTimeout(askModels, mTry < 4 ? 3000 * 2 ** mTry++ : 30e3);
}
// Chi non ha un piano crea solo immagini: per lui la barra della Home parte da lì, non dai video che non può usare (lo dice l'elenco del server). Vale
// finché non sceglie un tipo o non comincia a scrivere; appena ha un piano si torna a Video
let hkSet = false;
function startKind() {
  if (hkSet || !W.V.models || (S.hk !== 'crea' && S.hk !== 'foto') || W.begun(S.hk)) return false;
  const k = D.user && W.shutAll('crea') && !W.shutAll('foto') ? 'foto' : 'crea', moved = k !== S.hk;
  S.hk = k;
  return moved;
}
function onWork(e) {
  if (e.part === 'models') {
    again();
    const moved = startKind();
    if (isTool(S.r)) paintLeft(S.r);
    else if (S.r === 'home') { paintComposer(); if (moved) setTimeout(() => W.load(S.hk)); }   // dopo: chi ci ha chiamato sta ancora leggendo l'elenco
    return;
  }
  const tool = e.tool, c = cur();
  if (e.part === 'list') return;
  if (!tool || tool !== c) { if (e.part === 'go' && !tool) paintFoot(c); return; }
  if (e.part === 'go') { paintFoot(tool); if (W.REFS[tool]) { MN.paintTray(tool); paintNotes(tool); paintRights(tool); } return; }
  if (e.part === 'slots' || e.part === 'progress') {
    if (S.r === tool && TRANS.includes(tool)) {
      const s = $('#tps'); if (s) rewrite(s, slotsHtml(tool))(true);
      const rg = $('#tprights'); if (rg && e.part === 'slots') rg.innerHTML = rightsHtml(tool);
    }
    if (e.part === 'slots') { paintRefs(tool); paintFoot(tool); }
    return;
  }
  if (e.part === 'form') paintLeft(tool);
}
// solo il contatore: cambia scrivendo e con le scelte di Aspetto
function paintCount(tool) {
  const b = $('#tpup');
  if (!b || S.r !== tool) return;
  const c = b.querySelector('#wcc'), h = countHtml(tool);
  if (c) { if (h) c.outerHTML = h; else c.remove(); } else if (h) b.insertAdjacentHTML('beforeend', h);
}
function promptChanged(tool) {
  const ta = promptTa();
  paintCount(tool);
  paintPrx(tool);
  if (W.REFS[tool]) paintHint(tool);
  grow(ta);
  MN.sync();
  MN.seeCaret(ta);
  if (W.REFS[tool]) MN.paintTray(tool);   // sotto le miniature il nome diventa blu appena il testo lo usa
  paintFoot(tool);
}

// ------------------------------------------------------------ clic, selettori, campi
let pick = null;
function pickFile(tool, name) {
  if (!W.canPick(tool)) return;
  const fin = $('#fin');
  if (!fin) return;
  pick = { tool, name };
  fin.accept = name === 'video' ? G.ACCEPT.video : G.ACCEPT.image;
  fin.multiple = name === 'refs' || name === 'hnew' || name.startsWith('r:');
  fin.value = '';
  fin.click();
}
export function click(x, d, e) {
  if (d.hk && WK.includes(d.hk)) {
    hkSet = true;
    S.hk = d.hk;
    paintComposer();
    W.load(S.hk);
    const ta = $('#pr'); if (ta && !phone()) ta.focus({ preventScroll: true });
    return true;
  }
  if (x.classList.contains('mxi') && d.model && d.mk && isTool(d.mk)) { W.form(d.mk).model = d.model; W.saveSoon(); return false; }
  if (MN.click(x, d, e)) return true;
  if (d.act && d.act.startsWith('go:')) {
    const tool = d.act.slice(3);
    if (!isTool(tool)) return true;
    const g = W.goState(tool);
    if (g.act) g.act();
    return true;
  }
  if (!isTool(S.r) && S.r !== 'home') return false;
  const tool = cur();
  if (d.prx != null) { if (isTool(tool)) tapPrx(tool); return true; }
  if (d.up) { e.preventDefault(); if (d.again) { const s = W.slotsOf(W.form(tool)).find((z) => String(z.uid) === d.again); if (s) W.removeSlot(tool, s); } pickFile(tool, d.up); return true; }
  if (d.rm) { const s = W.slotsOf(W.form(tool)).find((z) => String(z.uid) === d.rm); if (s) W.removeSlot(tool, s); return true; }
  if (d.mo) { W.setModel(tool, d.mo); paintLeft(tool); API.refocus(`[data-mo="${d.mo}"]`); return true; }
  if (d.tgl) { const v = !(x.getAttribute('aria-checked') === 'true'); W.setParam(tool, d.tgl, v); x.setAttribute('aria-checked', String(v)); return true; }
  if (d.widea != null) { useIdea(+d.widea); return true; }
  if (d.lkx && W.LOOK[d.lkx]) { W.setLook(d.lkx, '', false); const box = $('.looks'); if (box) box.innerHTML = lookHtml(); paintCount('crea'); API.refocus(`[data-dd="look:${d.lkx}"]`); return true; }
  return false;
}
export function seg(name, v) {
  if (!name.startsWith('p:')) return false;
  const [, tool, k] = name.split(':');
  if (isTool(tool)) W.setParam(tool, k, v);
  return true;
}
export function input(x) {
  if (x.id === 'pr' || x.id === 'wpr' || x.id === 'tp') {
    const tool = cur();
    if (!isTool(tool)) return true;
    W.form(tool).prompt = x.value;
    W.saveSoon();
    // il preventivo si chiede di nuovo solo se cambia qualcosa che conta (migliaia di caratteri, nomi): vedi qKey
    W.requote(tool);
    promptChanged(tool);
    return true;
  }
  if (x.dataset && x.dataset.lkc) { W.setLook(x.dataset.lkc, x.value, true); paintCount('crea'); return true; }
  return false;
}
export function change(x) {
  if (x.id === 'rights') { const tool = cur(); if (isTool(tool)) { W.setRights(tool, x.checked); paintFoot(tool); } return true; }
  if (x.id === 'fin' && pick) {
    const files = Array.from(x.files || []), p = pick;
    pick = null; x.value = '';
    if (files.length) { if (p.name === 'hnew') MN.add(p.tool, files, 'pick'); else W.addFiles(p.tool, p.name, files); }
    return true;
  }
  return false;
}
void MODES; void D;
