// NoonFrame Studio · pagine degli strumenti della proposta 36 (comandi a sinistra, i tuoi lavori ed esempi a destra) e il riquadro
// «Cosa creiamo oggi?» della Home. Tutto sopra work.js: modelli veri, parametri del modello scelto, prezzo del server, file nel nostro storage.
import { t, $, $$, nfmt, hasT } from './core.js';
import { esc, ic, vid, mlogo, makerOf, M, RM, phone } from './ui.js';
import { D } from './data.js';
import { signedIn } from './session.js';
import * as W from './work.js';
import * as G from './gen.js';
import { S, WK, MODES, title, LINE_K, TOOL_IC, seg as segHtml, dd, goBtn, glideAll, items, workCard, wave } from './kit.js';
import { on } from './core.js';

let API = {};
const TEXT = W.TEXT_TOOLS, TRANS = W.TRANS;
const isTool = (r) => TEXT.includes(r) || TRANS.includes(r);
const cur = () => (S.r === 'home' ? S.hk : S.r);
export const lineOf = (m) => t(LINE_K[m] || 'tr.t2v.h');

export function init(api) {
  API = api;
  api.regDD(ddSpec);
  on('work', (e) => onWork(e || {}));
  // file trascinati su un riquadro di caricamento
  document.addEventListener('dragover', (e) => { const s = e.target.closest && e.target.closest('[data-up]'); if (s) { e.preventDefault(); s.classList.add('drag'); } });
  document.addEventListener('dragleave', (e) => { const s = e.target.closest && e.target.closest('[data-up]'); if (s) s.classList.remove('drag'); });
  document.addEventListener('drop', (e) => {
    const s = e.target.closest && e.target.closest('[data-up]');
    if (!s || !isTool(S.r)) return;
    e.preventDefault(); s.classList.remove('drag');
    const files = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
    if (files.length) W.addFiles(S.r, s.dataset.up, files);
  });
}

// ------------------------------------------------------------ guscio della pagina di uno strumento (anche il clipping lo usa)
export function shell(r, body, foot, right) {
  return `<div class="tpg"><section class="tp-l" data-ctx="tpl" aria-labelledby="tph"><div class="tp-h"><div class="tp-tt"><h1 id="tph">${esc(title(r))}</h1><small>${esc(lineOf(r))}</small></div></div>
      <div class="tp-s">${body}</div><div class="tp-f" id="cf" data-ctx="cf">${foot}</div></section>
    <section class="tp-r" id="tpr" aria-label="${esc(t('s.tp.r'))}">${right}</section></div>`;
}

// ------------------------------------------------------------ etichette di modelli e parametri
const vName = (v) => { const x = /^([a-z]+)_(it|en|es|fr|de|pt_br)$/.exec(String(v)); return x ? x[1][0].toUpperCase() + x[1].slice(1) + ` (${x[2].slice(0, 2)})` : String(v).replace(/_/g, ' '); };
const mDesc = (m) => { const k = 'tr.m.' + String(m.id).replace(/-/g, '_'); return hasT(k) ? t(k) : String(m.desc || ''); };
function priceTxt(m, tool) {
  const f = W.fromPrice(m, tool);
  if (!f) return '';
  const n = nfmt(f.n);
  return f.unit === 's' ? t('s.p.s', { n }) : f.unit === 'img' ? t('s.p.img', { n }) : f.unit === 'k' ? t('s.p.k', { n }) : t('s.p.min', { n });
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
function modelBlock(tool) {
  const ms = W.toolModels(tool), m = W.model(tool);
  if (!m) return W.V.models ? '' : `<div class="ps"><div class="pl">${esc(t('s.model'))}</div><div class="dd mdd one sk"><span class="wm"></span><span class="mm"><b></b><small></small></span></div></div>`;
  const inner = `<span class="mm"><b>${esc(m.name)}</b><small>${esc(makerOf(m) ? t('tr.by', { m: makerOf(m) }) : mDesc(m))}</small></span>`;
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
  return { t: t('s.model'), wide: true, search: true, unit: unit ? t('s.pu.' + unit) : '',
    list: () => ms.map((m, i) => ({ v: m.id, l: m.name, s: mDesc(m), r: unit ? short(fp[i]) : priceTxt(m, tool), lg: mlogo(m), g: makerOf(m) })),
    cur: () => (W.model(tool) || {}).id || '', set: (v) => { W.setModel(tool, v); paintLeft(tool); } };
}

// ------------------------------------------------------------ parametri del modello (scelte, interruttori, voci)
function paramHtml(tool, p, P) {
  const lab = pLab(p.k), v = P[p.k];
  if (p.bool) return `<div class="ps"><button type="button" class="tgl" role="switch" data-tgl="${esc(p.k)}" aria-checked="${!!v}">${esc(lab)}<span class="sw"></span></button></div>`;
  if (p.k === 'voice' || p.k === 'voice_b' || p.values.length > 6) return `<div class="ps"><div class="pl">${esc(lab)}</div>${dd(`p:${tool}:${p.k}`, `<span class="v">${esc(vLab(tool, p.k, v))}</span>`, '', 'blk')}</div>`;
  return `<div class="ps"><div class="pl">${esc(lab)}</div>${segHtml(`p:${tool}:${p.k}`, p.values, v, p.values.map((x) => esc(vLab(tool, p.k, x))))}</div>`;
}
// la voce come nella 36: un riquadro largo quanto la colonna (etichetta piccola sopra il nome), due affiancati per i dialoghi
function voicesHtml(tool, P, two) {
  const one = (k, lab) => dd(`p:${tool}:${k}`, `<small>${esc(lab)}</small><span class="v">${esc(vLab(tool, k, P[k]))}</span>`);
  return `<div class="ps"><div class="pl">${esc(two ? t('s.voices') : pLab('voice'))}</div><div class="looks${two ? '' : ' one'}">${two ? one('voice', t('s.voice.a')) + one('voice_b', t('s.voice.b')) : one('voice', pLab('voice'))}</div></div>`;
}
function winSet(tool) {
  const P = W.params(tool), list = shown(tool), two = list.some((p) => p.k === 'voice_b');
  let b = list.map((p) => (p.k === 'voice_b' ? '' : p.k === 'voice' && !p.bool ? voicesHtml(tool, P, two) : paramHtml(tool, p, P))).join('');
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
    set: (v) => { if (v === '__c') W.setLook(k, f.lookC[k] ? f.look[k] : '', true); else W.setLook(k, v, false); const box = $('.looks'); if (box) box.innerHTML = lookHtml(); if (v === '__c') return `[data-lkc="${k}"]`; return undefined; } };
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
  return shown(tool).filter((p) => !p.bool).map((p) => vLab(tool, p.k, P[p.k])).join(' · ');
}
function quick(tool) {
  const m = W.model(tool), ms = W.toolModels(tool);
  if (!m) return '';
  const md = ms.length > 1 ? dd('m:' + tool, `<span>${esc(m.name)}</span>`, mlogo(m)) : `<span class="dd one">${mlogo(m)}<span>${esc(m.name)}</span></span>`;
  const P = W.params(tool), want = { crea: ['duration', 'resolution'], foto: ['aspect_ratio', 'resolution'], voce: ['voice'], musica: ['duration'], sfx: ['duration'] }[tool] || [];
  return md + want.map((k) => W.paramList(tool).find((p) => p.k === k && !p.bool)).filter(Boolean).map((p) => dd(`p:${tool}:${p.k}`, `<span class="num">${esc(vLab(tool, p.k, P[p.k]))}</span>`)).join('');
}
function goBits(tool) {
  const g = W.goState(tool);
  const cost = g.cost != null ? nfmt(g.cost) : '';
  const label = g.label || t('tr.g.go');
  const btn = goBtn('go:' + tool, label, cost, !!g.off, cost ? `${label}, ${cost} ${t('s.cr')}` : label);
  return { g, btn };
}
function footInner(tool, home) {
  const { g, btn } = goBits(tool);
  const left = home ? `<span class="cmp-q">${quick(tool)}</span>` : g.need ? `<span class="meta need ${g.err && !g.cost ? 'err' : ''}">${esc(g.need)}</span>` : `<span class="meta"><span class="num">${esc(summary(tool))}</span></span>`;
  const noteTxt = g.err && typeof g.err === 'string' ? g.err : home && g.need && !g.wait ? g.need : '';
  const ai = !home && (tool === 'crea' || TRANS.includes(tool)) ? t('tr.label.note') : '';
  return `${left}<span class="sp"></span>${btn}${noteTxt ? `<p class="tp-n err" role="alert">${ic('info', 13)}${esc(noteTxt)}</p>` : ai ? `<p class="tp-n">${ic('info', 13)}${esc(ai)}</p>` : ''}`;
}
export function paintFoot(tool) {
  if (!tool || tool !== cur() || !isTool(tool)) return;
  const cf = $('#cf');
  if (cf) cf.innerHTML = footInner(tool, S.r === 'home');
  const k = $('#kper'), m = W.model(tool);
  if (k && m) k.textContent = priceTxt(m, tool);
  const mact = $('#mact');
  if (mact) mact.innerHTML = isTool(S.r) ? goBits(S.r).btn : '';
}

// ------------------------------------------------------------ «Cosa creiamo oggi?» (Home)
const ph = (tool) => {
  const k = W.TOOLS[tool].k;
  if (k === 'tts' && W.paramList(tool).some((p) => p.k === 'voice_b')) return t('tr.ph.dlg', { nl: '\n' });
  return t('tr.ph.' + k);
};
export function composer() {
  const k = S.hk, f = W.form(k);
  return `<div class="cmp"><div class="kt" role="group" aria-label="${esc(t('home.modes'))}">${WK.map((x) => `<button type="button" data-hk="${x}" aria-pressed="${x === k}">${ic(TOOL_IC[x], 16)}${esc(title(x))}</button>`).join('')}</div>
    <textarea id="pr" rows="4" aria-label="${esc(t('tr.prompt.' + W.TOOLS[k].k))}" placeholder="${esc(ph(k))}" maxlength="${W.promptMax(k)}">${esc(f.prompt)}</textarea>
    <div class="cmp-f" id="cf" data-ctx="cf">${footInner(k, true)}</div></div>`;
}
function paintComposer() {
  const c = $('.cmp');
  if (!c) return;
  const had = document.activeElement && document.activeElement.id === 'pr';
  c.outerHTML = composer();
  glideAll();
  if (had) { const ta = $('#pr'); ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); }
}

// ------------------------------------------------------------ colonna di sinistra
function promptBox(tool) {
  const f = W.form(tool), max = W.promptMax(tool), tts = W.TOOLS[tool].mode === 'tts';
  return `<div class="ps"><div class="win-pr"><textarea id="wpr" rows="6" aria-label="${esc(t('tr.prompt.' + W.TOOLS[tool].k))}" placeholder="${esc(ph(tool))}" maxlength="${max}">${esc(f.prompt)}</textarea>
    <div class="pr-b" id="tpup">${tts ? `<span class="num ${f.prompt.length > max ? 'over' : ''}" id="wcc">${nfmt(f.prompt.length)} / ${nfmt(max)}</span>` : ''}</div></div></div>`;
}
function textLeft(tool) {
  return `<div id="tpm">${modelBlock(tool)}</div>${promptBox(tool)}<div id="winset">${winSet(tool)}</div>`;
}
// Trasforma: i file, il modello, le scelte, la frase, la casella dei diritti
function slotHtml(tool, name, s, sp) {
  const kind = name === 'video' ? 'video' : 'image';
  if (!s) return `<button type="button" class="slot" data-up="${name}"><span class="up-i">${ic('upload', 20)}</span><b>${esc(t(kind === 'video' ? 'tr.up.video' : 'tr.up.image'))}</b><small>${esc(t(kind === 'video' ? 'tr.up.vfmt' : 'tr.up.ifmt'))}</small></button>`;
  if (s.status === 'up' || s.status === 'check') {
    const pct = Math.round((s.pct || 0) * 100);
    return `<div class="slot up" role="status">${s.url ? (kind === 'video' ? `<video src="${esc(s.url)}#t=0.1" muted playsinline preload="metadata" aria-hidden="true"></video>` : `<img src="${esc(s.url)}" alt="">`) : ''}<span class="up-i">${ic('upload', 20)}</span><b>${esc(s.status === 'up' ? t('s.up.pct', { n: pct }) : t('s.up.check'))}</b><span class="bar"><i style="width:${s.status === 'up' ? Math.max(4, pct) : 100}%"></i></span><button type="button" class="rm" data-rm="${s.uid}" aria-label="${esc(t('tr.cancel'))}">${ic('x', 13, 2.2)}</button></div>`;
  }
  if (s.status === 'bad') return `<div class="slot bad" role="alert"><span class="up-i">${ic('info', 20)}</span><b>${esc(s.err || t('js.err'))}</b><button type="button" class="btn sm" data-up="${name}" data-again="${s.uid}">${esc(t('tr.up.other'))}</button></div>`;
  const media = s.url ? (kind === 'video' ? `<video src="${esc(s.url)}#t=0.1" muted playsinline preload="metadata" aria-hidden="true"></video>` : `<img src="${esc(s.url)}" alt="">`) : `<span class="up-i">${ic(kind === 'video' ? 'play' : 'foto', 20)}</span>`;
  return `<div class="slot full">${media}<span class="tag num">${esc(kind === 'video' && s.dur ? t('tr.st.secs', { n: Math.round(s.dur) }) : t('tr.t2i.short'))}</span><button type="button" class="rm" data-rm="${s.uid}" aria-label="${esc(t('tr.del'))}">${ic('x', 13, 2.2)}</button></div>`;
}
function refsHtml(tool) {
  const f = W.form(tool), max = W.refsMax(tool);
  if (!f.refs.length) return `<button type="button" class="slot" data-up="refs"><span class="up-i">${ic('upload', 20)}</span><b>${esc(t('tr.up.add'))}</b><small>${esc(t('tr.up.ifmt'))}</small></button>`;
  return `<div class="slot refs"><div class="rg">${f.refs.map((s) => `<span class="${s.status}">${s.url ? `<img src="${esc(s.url)}" alt="">` : ''}${s.status === 'up' || s.status === 'check' ? `<i class="rg-w" role="status" aria-label="${esc(t('s.up.check'))}"></i>` : ''}${s.status === 'bad' ? `<i class="rg-x" title="${esc(s.err)}">${ic('info', 14)}</i>` : ''}<button type="button" class="rm" data-rm="${s.uid}" aria-label="${esc(t('tr.del'))}">${ic('x', 11, 2.4)}</button></span>`).join('')}${f.refs.length < max ? `<button type="button" class="add" data-up="refs" aria-label="${esc(t('tr.up.add'))}">${ic('plus', 18)}</button>` : ''}</div>${f.refs.filter((s) => s.status === 'bad').map((s) => `<p class="slot-e" role="alert">${esc(s.err)}</p>`).join('')}</div>`;
}
function hintOf(tool, name) {
  const k = W.TOOLS[tool].k, v = W.inSpec(tool).video;
  if (name === 'video' && v) return t('tr.hint.video', { min: Number(v.min_s || 2), max: Number(v.max_s || 30) });
  if (name === 'image' && hasT(`tr.hint.${k}.image`)) return t(`tr.hint.${k}.image`);
  if (name === 'refs' && hasT(`tr.hint.${k}.refs`)) return t(`tr.hint.${k}.refs`, { n: W.refsMax(tool) });
  return '';
}
function slotsHtml(tool) {
  const sp = W.inSpec(tool), f = W.form(tool), k = W.TOOLS[tool].k, cols = [];
  for (const name of ['video', 'image', 'refs']) {
    if (!sp[name]) continue;
    const lab = hasT(`tr.slot.${k}.${name}`) ? t(`tr.slot.${k}.${name}`) : '';
    const h = hintOf(tool, name);
    cols.push(`<div class="col"><div class="lab">${esc(lab)}${name === 'refs' ? `<span class="num">${f.refs.length}/${W.refsMax(tool)}</span>` : ''}</div>${name === 'refs' ? refsHtml(tool) : slotHtml(tool, name, f[name], sp[name])}${h ? `<small class="hint">${esc(h)}</small>` : ''}</div>`);
  }
  return cols.join('');
}
function modelsHtml(tool) {
  const ms = W.toolModels(tool), m = W.model(tool);
  if (!ms.length) return W.V.models ? '' : `<div class="ps"><div class="pl">${esc(t('s.model'))}</div>${'<span class="mo sk"></span>'.repeat(2)}</div>`;
  if (ms.length === 1) return '';
  return `<div class="ps"><div class="pl">${esc(t('s.model'))}</div>${ms.map((x) => { const on = m && m.id === x.id, ps = W.perSec(x); return `<button type="button" class="mo ${on ? 'on' : ''}" data-mo="${esc(x.id)}" aria-pressed="${on}"><span class="rd"></span>${mlogo(x)}<span><b>${esc(x.name)}</b><small>${esc(mDesc(x))}</small></span>${ps ? `<em class="num">${esc(t('s.p.s', { n: nfmt(ps) }))}</em>` : ''}</button>`; }).join('')}</div>`;
}
function rightsHtml(tool) {
  const f = W.form(tool);
  return `<label class="ck"><input type="checkbox" id="rights" ${f.rights ? 'checked' : ''}><span class="ckb">${ic('check', 12, 2.6)}</span><span>${esc(t(W.needFaces(tool) ? 'tr.dec.both' : 'tr.dec.rights'))}</span></label>`;
}
function trLeft(tool) {
  const k = W.TOOLS[tool].k, f = W.form(tool), need = W.promptMin(tool) > 0;
  const norefs = tool === 'modifica' && W.model(tool) && !W.refsSpec(tool) ? `<p class="hint">${esc(t('tr.norefs'))}</p>` : '';
  return `<div class="ps"><div class="tp-sl" id="tps">${slotsHtml(tool)}</div>${norefs}</div>
    <div id="tpm">${modelsHtml(tool)}</div>
    <div id="winset">${winSet(tool)}</div>
    <div class="ps"><div class="pl">${esc(t(need ? 'tr.prompt.req' : 'tr.prompt.opt'))}</div><div class="win-pr"><textarea id="tp" rows="3" maxlength="${W.promptMax(tool)}" aria-label="${esc(t(need ? 'tr.prompt.req' : 'tr.prompt.opt'))}" placeholder="${esc(t('tr.ph.' + k))}">${esc(f.prompt)}</textarea></div></div>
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
  box.scrollTop = top;
  if (id && (id === 'wpr' || id === 'tp')) { const x = $('#' + id); if (x) { x.focus({ preventScroll: true }); if (sel) x.setSelectionRange(sel[0], sel[1]); } }
  paintFoot(tool);
  glideAll();
}

// ------------------------------------------------------------ colonna di destra: i tuoi lavori, poi esempi o «Come funziona»
const RES_K = { crea: 'tr.res', foto: 'tr.res.image', voce: 'tr.res.audio', musica: 'tr.res.audio', sfx: 'tr.res.audio' };
const LIB_F = { crea: 'video', foto: 'foto', voce: 'audio', musica: 'audio', sfx: 'audio' };
function tpWorks(r) {
  if (!signedIn()) return '';
  const list = items().filter((w) => w.tool === r && w.src !== 'clip');
  if (!list.length) return '';
  return `<div class="sh" id="res-h"><h2>${esc(t(RES_K[r] || 'tr.res'))}<span class="num">${nfmt(list.length)}</span></h2><a href="#libreria/${LIB_F[r] || 'trasforma'}">${esc(t('nav.library'))}</a></div><div id="res"><div class="wg">${list.slice(0, 12).map(workCard).join('')}</div></div>`;
}
export function paintWorks(r) { const b = $('#tpw'); if (b) b.innerHTML = tpWorks(r); }
// esempi: i video della vetrina con la loro frase
const EX_CREA = [['tr.ex.1', 'hw-drago', 1], ['tr.ex.2', 'hw-samurai', 1], ['tr.ex.3', 'hw-auto', 1], ['tr.ex.4', 'hw-eroe', 1], ['tr.ex.5', 'm-medusa', 0], ['tr.ex.6', 'm-astronauta', 0]];
const EX_FOTO = [['s.ex.foto.1', 'm-scarpa'], ['s.ex.foto.2', 'm-montagne'], ['s.ex.foto.3', 'm-gocce'], ['s.ex.foto.4', 'm-tokyo']];
const EX_AU = { voce: ['s.ex.voce.1', 's.ex.voce.2', 's.ex.voce.3'], musica: ['s.ex.musica.1', 's.ex.musica.2', 's.ex.musica.3', 's.ex.musica.4'], sfx: ['s.ex.sfx.1', 's.ex.sfx.2', 's.ex.sfx.3', 's.ex.sfx.4'] };
const exList = (r) => (r === 'crea' ? EX_CREA : r === 'foto' ? EX_FOTO : (EX_AU[r] || []).map((k) => [k]));
function exTile(r, x, i, big) {
  const [k, media, mv] = x, use = t(r === 'voce' ? 's.ex.text' : 's.ex.prompt');
  const m = mv ? vid(media, big) : `<img src="${M}${media}.jpg" alt="" loading="lazy">`;
  return `<button type="button" class="ex ${big ? 'big' : ''} ${mv && !big ? 'hv' : ''}" data-widea="${i}" aria-label="${esc(use + ': ' + t(k))}">${m}<span class="ex-t"><b>${esc(t(k))}</b><span class="ex-u" aria-hidden="true">${esc(use)}${ic('arrow', 13, 2.1)}</span></span></button>`;
}
function exRow(r, x, i) {
  const use = t(r === 'voce' ? 's.ex.text' : 's.ex.prompt');
  return `<button type="button" class="exl-r" data-widea="${i}" aria-label="${esc(use + ': ' + t(x[0]))}"><span class="exl-i" aria-hidden="true">${ic(TOOL_IC[r], 16)}</span><span class="exl-t">${esc(t(x[0]))}</span><span class="exl-u" aria-hidden="true"><span>${esc(use)}</span>${ic('arrow', 13, 2.1)}</span></button>`;
}
const HOW = {
  muovi: [{ img: 'creator' }, { img: 'm-astronauta' }, { v: 'hw-eroe' }],
  sostituisci: [{ img: 'hw-samurai' }, { img: 'm-ritratto' }, { v: 'hw-samurai' }],
  modifica: [{ img: 'hw-auto' }, { p: 's.how.v2v' }, { v: 'hw-auto', nt: 1 }],
};
function howHtml(r) {
  const k = W.TOOLS[r].k;
  const lab = r === 'muovi' ? ['tr.slot.motion.video', 'tr.slot.motion.image'] : r === 'sostituisci' ? ['tr.slot.recast.video', 'tr.slot.recast.refs'] : ['tr.slot.v2v.video', 'tr.prompt.req'];
  void k;
  return `<div class="sh"><h2>${esc(t('tr.g.t'))}</h2></div><div class="hw">${HOW[r].map((x, i) => `<figure class="hw-c ${x.p ? 'tx' : ''}"><span class="hw-m ${x.nt ? 'ngt' : ''}">${x.v ? vid(x.v, true) : x.img ? `<img src="${M}${x.img}.jpg" alt="" loading="lazy">` : `<span class="hw-p">“${esc(t(x.p))}”</span>`}</span><figcaption><span class="hw-n num" aria-hidden="true">${i + 1}</span>${esc(t(lab[i] || 's.result'))}</figcaption></figure>`).join('')}</div>`;
}
function tpRight(r) {
  let ex = '';
  if (TRANS.includes(r)) ex = howHtml(r);
  else if (EX_AU[r]) ex = `<div class="sh"><h2>${esc(t('s.ex.t'))}</h2></div><div class="exl">${exList(r).map((x, i) => exRow(r, x, i)).join('')}</div>`;
  else ex = `<div class="sh"><h2>${esc(t('s.ex.t'))}</h2></div><div class="ex-g ${r === 'crea' ? '' : 'two'}">${exList(r).map((x, i) => exTile(r, x, i, r === 'crea' && i === 0)).join('')}</div>`;
  return `<div id="tpw">${tpWorks(r)}</div>${ex}`;
}
function useIdea(i) {
  const r = cur(), x = exList(r)[i];
  if (!x) return;
  const f = W.form(r);
  f.prompt = t(x[0]);
  W.saveSoon();
  if (W.TOOLS[r].mode === 'tts') W.requote(r);
  const ta = $(S.r === 'home' ? '#pr' : '#wpr');
  if (!ta) return;
  ta.value = f.prompt;
  promptChanged(r);
  if (phone()) { ta.scrollIntoView({ block: 'center', behavior: RM() ? 'auto' : 'smooth' }); return; }
  ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length);
}

// ------------------------------------------------------------ pagina intera
export function toolC(r) {
  return shell(r, leftHtml(r), footInner(r, false), tpRight(r));
}
export function afterPaint(r) {
  if (isTool(r)) W.load(r);
  else if (r === 'home') W.load(S.hk);
  const mact = $('#mact');
  if (mact && r !== 'clip') mact.innerHTML = isTool(r) ? goBits(r).btn : '';   // il clipping mette da sé il suo pulsante
}
let lastBal = null;
export function onData(r) {
  const b = D.acct ? D.acct.balance : null;
  if (b === lastBal) return;
  lastBal = b;
  const tool = r === 'home' ? S.hk : r;
  if (isTool(tool) && signedIn()) { W.invalidate(tool); W.requote(tool); }
}
function onWork(e) {
  const tool = e.tool, c = cur();
  if (e.part === 'models') {
    if (isTool(S.r)) paintLeft(S.r);
    else if (S.r === 'home') paintComposer();
    return;
  }
  if (e.part === 'list') return;
  if (!tool || tool !== c) { if (e.part === 'go' && !tool) paintFoot(c); return; }
  if (e.part === 'go') { paintFoot(tool); return; }
  if (e.part === 'slots' || e.part === 'progress') {
    if (S.r === tool && TRANS.includes(tool)) {
      const s = $('#tps'); if (s) s.innerHTML = slotsHtml(tool);
      const rg = $('#tprights'); if (rg && e.part === 'slots') rg.innerHTML = rightsHtml(tool);
    }
    if (e.part === 'slots') paintFoot(tool);
    return;
  }
  if (e.part === 'form') paintLeft(tool);
}
function promptChanged(tool) {
  const max = W.promptMax(tool), n = W.form(tool).prompt.length, c = $('#wcc');
  if (c) { c.textContent = `${nfmt(n)} / ${nfmt(max)}`; c.classList.toggle('over', n > max); }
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
  fin.multiple = name === 'refs';
  fin.value = '';
  fin.click();
}
export function click(x, d, e) {
  if (d.hk && WK.includes(d.hk)) {
    S.hk = d.hk;
    paintComposer();
    W.load(S.hk);
    const ta = $('#pr'); if (ta && !phone()) ta.focus({ preventScroll: true });
    return true;
  }
  if (x.classList.contains('mxi') && d.model && d.mk && isTool(d.mk)) { W.form(d.mk).model = d.model; W.saveSoon(); return false; }
  if (d.act && d.act.startsWith('go:')) {
    const tool = d.act.slice(3);
    if (!isTool(tool)) return true;
    const g = W.goState(tool);
    if (g.act) g.act();
    return true;
  }
  if (!isTool(S.r) && S.r !== 'home') return false;
  const tool = cur();
  if (d.up) { e.preventDefault(); if (d.again) { const s = W.slotsOf(W.form(tool)).find((z) => String(z.uid) === d.again); if (s) W.removeSlot(tool, s); } pickFile(tool, d.up); return true; }
  if (d.rm) { const s = W.slotsOf(W.form(tool)).find((z) => String(z.uid) === d.rm); if (s) W.removeSlot(tool, s); return true; }
  if (d.mo) { W.setModel(tool, d.mo); paintLeft(tool); API.refocus(`[data-mo="${d.mo}"]`); return true; }
  if (d.tgl) { const v = !(x.getAttribute('aria-checked') === 'true'); W.setParam(tool, d.tgl, v); x.setAttribute('aria-checked', String(v)); return true; }
  if (d.widea != null) { useIdea(+d.widea); return true; }
  if (d.lkx && W.LOOK[d.lkx]) { W.setLook(d.lkx, '', false); const box = $('.looks'); if (box) box.innerHTML = lookHtml(); API.refocus(`[data-dd="look:${d.lkx}"]`); return true; }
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
    if (W.TOOLS[tool].mode === 'tts') W.requote(tool);
    promptChanged(tool);
    return true;
  }
  if (x.dataset && x.dataset.lkc) { W.setLook(x.dataset.lkc, x.value, true); return true; }
  return false;
}
export function change(x) {
  if (x.id === 'rights') { const tool = cur(); if (isTool(tool)) { W.form(tool).rights = x.checked; paintFoot(tool); } return true; }
  if (x.id === 'fin' && pick) {
    const files = Array.from(x.files || []), p = pick;
    pick = null; x.value = '';
    if (files.length) W.addFiles(p.tool, p.name, files);
    return true;
  }
  return false;
}
void MODES; void wave; void D;
