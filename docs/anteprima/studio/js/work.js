// NoonFrame Studio · motore della generazione (senza disegno): modelli veri, modulo di ogni strumento, preventivo del server,
// caricamento dei file, partenza, lavori in corso, risultati e libreria. Ripreso da trasforma.js (13-17 dic), stesse regole:
// il prezzo lo calcola sempre il server, i file vanno solo nel nostro storage, i crediti tornano se un lavoro non riesce.
// La pagina (studio.js) ascolta l'evento 'work' e ridisegna solo il pezzo che è cambiato.
import { t, $, el, nfmt, dfmt, dayHour, toast, svg, ICON, CFG, emit, LANG } from './core.js';
import { pause } from './ui.js';
import { D, refresh, allLevels, isPaid } from './data.js';
import { openModal, closeModal, openAuth, openPlans, confirmBox } from './modals.js';
import * as G from './gen.js';
import { sessionLost } from './session.js';
import { askAfterGen } from './feedback.js';
import * as K from './clip-core.js';

// strumento → modo di gen. models: null = tutti i modelli del server con quel modo (tolti quelli di Trasforma)
export const TOOLS = {
  crea: { mode: 't2v', k: 't2v', models: null, kind: 'video' },
  foto: { mode: 't2i', k: 't2i', models: null, kind: 'image' },
  voce: { mode: 'tts', k: 'tts', models: null, kind: 'audio' },
  musica: { mode: 'music', k: 'music', models: null, kind: 'audio' },
  sfx: { mode: 'sfx', k: 'sfx', models: null, kind: 'audio' },
  muovi: { mode: 'motion', k: 'motion', models: ['kling-mc-3', 'kling-mc-26'], kind: 'video' },
  sostituisci: { mode: 'recast', k: 'recast', models: ['recast'], kind: 'video' },
  modifica: { mode: 'v2v', k: 'v2v', models: ['kling-o1-edit', 'grok-edit'], kind: 'video' },
};
export const TEXT_TOOLS = ['crea', 'foto', 'voce', 'musica', 'sfx'];
export const TRANS = ['muovi', 'sostituisci', 'modifica'];
const IDS = Object.keys(TOOLS);
export const isText = (tool) => !!TOOLS[tool] && !TOOLS[tool].models;
const KIND_OF = { t2v: 'video', i2v: 'video', r2v: 'video', motion: 'video', recast: 'video', v2v: 'video', t2i: 'image', i2i: 'image', tts: 'audio', music: 'audio', sfx: 'audio', sts: 'audio', dub: 'audio', iso: 'audio' };
const MODE_TOOL = { t2v: 'crea', r2v: 'crea', t2i: 'foto', i2i: 'foto', tts: 'voce', music: 'musica', sfx: 'sfx', motion: 'muovi', recast: 'sostituisci', v2v: 'modifica' };
const RESERVED = new Set(['input', 'prompt', 'fal', 'label']);

// Aspetto di Video: si aggiunge alla frase in inglese (i modelli la capiscono meglio); «Scrivi il tuo» aggiunge il testo così com'è
export const LOOK = {
  style: { real: 'photorealistic', cinema: 'cinematic film look', anim: '3D animation style', anime: 'anime style', cartoon: 'cartoon style' },
  camera: { fixed: 'static camera', track: 'smooth tracking shot', drone: 'aerial drone shot', close: 'close-up shot', hand: 'handheld camera' },
  light: { day: 'natural daylight', golden: 'golden hour light', night: 'moody night lighting', neon: 'neon lights', studio: 'studio lighting' },
  color: { warm: 'warm color grading', cool: 'cool color grading', vivid: 'vibrant saturated colors', pastel: 'pastel colors', bw: 'black and white' },
};

// ------------------------------------------------------------ stato
export const V = {
  models: null, mFor: '', mErr: null, mBusy: false, mRun: 0, mOld: false, plan: '', moved: false,
  open: [], failed: [], assets: [], more: false, lib: 'idle', libFor: '', libAt: 0, libTry: 0, jobsFor: '', pollT: 0, restored: {},
  pause: null, pzFor: '', pzT: 0,
};
const F = {};   // un modulo per strumento
const Q = {};   // preventivo per strumento
let UID = 0;
const note = (part, tool) => emit('work', { part, tool: tool || '' });

export function form(id) {
  if (!F[id]) F[id] = { model: '', params: {}, prompt: '', look: {}, lookC: {}, video: null, image: null, refs: [], rights: false, cast: [], gone: [] };
  return F[id];
}
const qOf = (id) => (Q[id] || (Q[id] = { q: null, key: '', err: null, busy: false, seq: 0, t: 0, goErr: null, sending: false }));

// «Pubblico» e «Proteggi la copia» (contratto «condivisi»): bar.js legge public.studio_share_get e accende SH.on.
// Spento (o lettura non riuscita): niente interruttori e niente `share` nel start. Con file caricati (Trasforma, foto di
// riferimento) il lavoro non può mai essere pubblico: lo dice l'interfaccia e il server lo forza comunque.
export const SH = { on: false, def: false };
export const usesFiles = (tool) => !isText(tool) || refMode(tool);
// chi spegne «Pubblico» non se lo ritrova acceso: il no resta in questo browser e vale per tutti gli strumenti (lo dicono i Termini, #pubblico)
const NOPUB = 'nf.bar.nopub';
const noPub = () => store.get('localStorage', NOPUB) === 1;
export function share(tool) {
  const f = form(tool);
  if (!f.share) f.share = { public: SH.def && !noPub(), protect: false };
  return f.share;
}
export function setPublic(tool, on) {
  share(tool).public = !!on;
  if (!on) for (const id of IDS) if (F[id] && F[id].share) F[id].share.public = false;
  store.set('localStorage', NOPUB, on ? 0 : 1);
  saveSoon();
}
// «Risultati»: 1 o 2, solo Video e Immagini. Con 2 Genera fa due partenze di fila con chiavi diverse. Quanti lavori possono stare aperti
// insieme lo dice il server (campo max di jobs, 2 se manca; oltre risponde «busy»): se non c'è posto per due il 2 si spegne e conta 1
// (la scelta resta salvata e torna quando i lavori finiscono)
export const RUNS = ['crea', 'foto'];
export const runsOn = (tool) => RUNS.includes(tool);
export const runsFree = () => V.open.length + 2 <= (V.max || 2);
export const runs = (tool) => (runsOn(tool) && form(tool).n === 2 && runsFree() ? 2 : 1);
export function setRuns(tool, v) {
  if (!runsOn(tool)) return;
  form(tool).n = Number(v) === 2 ? 2 : 1;
  saveSoon();
  note('go', tool);
}

// ------------------------------------------------------------ memoria: modulo (sessione) e lavori partiti (24 ore, per «Riprova»)
const SS = 'nf.tr.form', LJ = 'nf.tr.jobs', HID = 'nf.tr.hide';
// box è un nome: con la memoria del browser bloccata dà errore già scrivere localStorage, quindi si chiede qui dentro
const store = {
  get(box, k) { try { return JSON.parse(window[box].getItem(k) || 'null'); } catch (e) { return null; } },
  set(box, k, v) { try { window[box].setItem(k, JSON.stringify(v)); } catch (e) { /* bloccata o piena: pazienza */ } },
};
// quello che è salvato vale solo per chi l'ha scritto. Quello scritto da ospite è di chi entra subito dopo nella stessa scheda: tornando da
// Google si ritrova
function savedForms() {
  const x = store.get('sessionStorage', SS);
  return x && x.f && typeof x.f === 'object' && (!x.u || x.u === (D.user ? D.user.id : '')) ? x.f : {};
}
const rid = (s) => (s && s.status === 'ready' && s.id ? s.id : null);
const packCast = (f) => f.cast.map((x) => ({ kind: x.kind, name: x.name, set: !!x.set, imgs: x.imgs.map(rid).filter(Boolean) })).filter((x) => x.imgs.length);
function saveForms() {
  const was = savedForms(), out = {};
  for (const id of IDS) {
    const f = F[id];
    // uno strumento non ancora riaperto in questa visita: resta quello che c'era
    if (was[id] && !V.restored[id] && !(f && f.prompt)) { out[id] = was[id]; continue; }
    if (!f) continue;
    out[id] = { model: f.model, params: f.params, prompt: f.prompt, look: f.look, lookC: f.lookC, video: rid(f.video), image: rid(f.image), refs: f.refs.map(rid).filter(Boolean),
      cast: packCast(f), gone: f.gone.length ? f.gone : undefined,
      share: f.share || null, n: f.n === 2 ? 2 : 1 };
  }
  store.set('sessionStorage', SS, { u: D.user ? D.user.id : '', f: out });
}
let saveT = 0;
export function saveSoon() { clearTimeout(saveT); saveT = setTimeout(saveForms, 400); }
export function jobsRec() {
  const r = store.get('localStorage', LJ);
  const ok = r && typeof r === 'object' && !Array.isArray(r) ? r : {};
  const now = Date.now();
  for (const k of Object.keys(ok)) if (!ok[k] || now - Number(ok[k].at || 0) > 24 * 3600e3) delete ok[k];
  return ok;
}
export function hidden() { const h = store.get('localStorage', HID); return Array.isArray(h) ? h.slice(-50) : []; }

// accesso o uscita: si riparte da zero (niente file o lavori di un altro account). Se la sessione è scaduta da sola chi scriveva è ancora qui:
// il testo e le scelte restano sullo schermo, i file no
export function reset() {
  const stay = sessionLost();
  for (const id of IDS) if (F[id]) {
    slotsOf(F[id]).forEach(dropSlot);
    keepNames(F[id], F[id].cast);
    if (stay) Object.assign(F[id], { video: null, image: null, refs: [], rights: false, cast: [] }); else delete F[id];
  }
  for (const id of Object.keys(Q)) delete Q[id];
  clearTimeout(V.pollT); clearTimeout(saveT);
  Object.assign(V, { models: null, mFor: '', mErr: null, mBusy: false, mRun: V.mRun + 1, mOld: false, plan: '', moved: false, open: [], failed: [], assets: [], more: false, lib: 'idle', libFor: '', jobsFor: '', pollT: 0, restored: {}, pause: null, pzFor: '' });
  G.forgetModels();
}

// ------------------------------------------------------------ caricamento: modelli, libreria, lavori, pausa
// copia dell'ultimo elenco dei modelli nel browser (per account e lingua, 7 giorni): il campo Modello si riempie subito,
// poi arriva l'elenco vero del server e prende il suo posto (prezzi e preventivo restano sempre quelli del server)
const MK = 'nf.st.models';
function oldModels(who) {
  const c = store.get('localStorage', MK);
  const ok = c && c.v === 1 && c.who === who && c.lang === LANG && Date.now() - Number(c.at || 0) < 7 * 864e5;
  return ok && Array.isArray(c.list) && c.list.length ? c.list : null;
}
function keepModels(who, list) {
  if (Array.isArray(list) && list.length) store.set('localStorage', MK, { v: 1, who, lang: LANG, at: Date.now(), list });
}
// in questo strumento c'è già qualcosa di scritto o di caricato, anche nella bozza dell'altra volta
export function begun(tool) {
  if (V.models) restoreForm(tool);
  const f = form(tool);
  return !!(f.prompt.trim() || slotsOf(f).length);
}
export function load(tool) {
  const who = D.user ? D.user.id : '';
  if (tool) V.want = tool;   // la Home chiede l'elenco due volte, la prima senza dire per cosa: quando arriva si riprende il modulo di chi l'ha chiesto per ultimo
  if ((!V.models || V.mFor !== who || V.mOld) && !V.mBusy) {
    if (!V.models || V.mFor !== who) {
      const c = oldModels(who);
      Object.assign(V, { models: c, mFor: c ? who : '', mOld: !!c });
      if (c) note('models');
    }
    V.mBusy = true;
    V.moved = V.moved && !!V.models;
    const at = V.plan, run = V.mRun, old = () => run !== V.mRun;   // old: intanto si è usciti o entrati, questa risposta è di prima
    G.models().then((list) => { if (old()) return; V.models = list; V.mFor = who; V.mErr = null; V.mOld = V.moved = !!at && at !== V.plan; if (!V.mOld) keepModels(who, list); })
      .catch((e) => { if (!old()) V.mErr = e; })
      .finally(() => { if (old()) return; const k = V.want; V.mBusy = false; if (k) restoreForm(k); note('models'); if (V.moved && !V.mErr) load(k); else if (k) requote(k); });
  } else if (tool && V.models) { restoreForm(tool); requote(tool); }
  // dopo un errore non si riprova a ogni ridisegno (la pagina chiamava il server di continuo e l'errore non si vedeva mai): solo dopo
  // 20 secondi, oppure con «Riprova»
  if (D.user && (V.libFor !== who || V.lib === 'err') && !(V.lib === 'err' && Date.now() - V.libBad < 20e3)) loadLib(true);
  if (D.user && V.pzFor !== who) { V.pzFor = who; G.guard().then((r) => setPause(r && r.pause)).catch(() => { V.pzFor = ''; }); }
}

// chi può usare un modello dipende dal piano, e l'elenco arriva una volta sola: se il piano cambia a pagina aperta (appena pagato, o finito) si
// richiede. Finché non arriva vale il piano nuovo, così dopo il pagamento il pulsante è subito «Genera»
const RANK = { free: 0, starter: 1, pro: 2, ultimate: 3 };
export function planMoved(tool) {
  const p = D.user && D.acct ? D.acct.plan || 'free' : '', was = V.plan;
  if (!p || p === was) return;
  V.plan = p;
  if (!was) return;   // la prima volta che si sa: l'elenco è stato chiesto con questo stesso piano
  V.moved = V.mOld = true;
  for (const id of Object.keys(Q)) invalidate(id);   // anche i preventivi dicono se il piano basta: quello di prima non vale più
  G.forgetModels();
  load(tool);
}
const shut = (x) => (V.moved ? (RANK[V.plan] || 0) < (RANK[x.minPlan] ?? 1) : !!x.locked);
// nessun modello di questo strumento è compreso nel piano: i video per chi è gratis
export const shutAll = (tool) => { const l = toolModels(tool).filter((m) => !m.soon); return !!l.length && l.every(shut); };

// ------------------------------------------------------------ modelli e regole del modello scelto
export const mById = (id) => (V.models || []).find((m) => m.id === id) || null;
const TR_MODELS = IDS.filter((x) => TOOLS[x].models).flatMap((x) => TOOLS[x].models);
// i modi che gen sa far girare: quelli con i loro parametri (gli altri non si mostrano)
const usable = (m, mode) => !!(m && m.modes && m.modes.includes(mode) && m.params && m.params[mode]);
// foto di riferimento (Video e Foto): il riquadro c'è solo se almeno un modello le sa usare; con una foto il modo diventa r2v (Video) o i2i (Foto).
// Un elenco solo, e ogni foto ha un nome da richiamare nel testo con la @: { id, kind, name, set, imgs }. kind 'c' = personaggio (resta uguale in tutto
// il video, fino a 3 viste), 'p' = qualsiasi altra foto; set = lo ha deciso chi la guarda. Mai un elemento senza foto né senza nome
export const REFS = { crea: 'r2v', foto: 'i2i' };
export const CAST = { chars: 4, per_char: 3, photos: 10, scene: 4 };   // gli stessi limiti del server (CAST_MAX in gen)
export const refModels = (tool) => (REFS[tool] ? (V.models || []).filter((m) => !TR_MODELS.includes(m.id) && usable(m, REFS[tool])) : []);
export const castOn = (tool) => !!REFS[tool] && refModels(tool).length > 0;
export const hasCast = (tool) => castOn(tool) && form(tool).cast.length > 0;
export const modeOf = (tool) => (hasCast(tool) ? REFS[tool] : TOOLS[tool].mode);
export const refMode = (tool) => !!REFS[tool] && modeOf(tool) === REFS[tool];
// crediti per ogni foto in più del modello scelto: un numero, oppure uno per risoluzione (Krea)
export function refPerImg(tool) {
  const m = model(tool), r = m && m.refRate;
  if (!r || r.per_img == null) return 0;
  if (typeof r.per_img === 'number') return r.per_img;
  const v = r.per_img[params(tool).resolution];
  return Number(v != null ? v : Math.max(0, ...Object.values(r.per_img).map(Number).filter(Number.isFinite))) || 0;
}
export function toolModels(tool) {
  const mode = modeOf(tool);
  const list = TOOLS[tool].models ? TOOLS[tool].models.map(mById) : (V.models || []).filter((m) => !TR_MODELS.includes(m.id));
  return list.filter((m) => usable(m, mode));
}
// chi non ha un piano parte da un modello di immagini che i suoi pochi crediti pagano, non dal più caro in cima all'elenco
const LIGHT = ['muse-image-2', 'muse-image', 'flux-31-fast-img'];
const light = (ms) => (isPaid() ? null : LIGHT.map((id) => ms.find((m) => m.id === id && m.ready && !shut(m))).find(Boolean) || null);
// il modello scelto non sa fare questo modo (non accetta ancora le foto): il più vicino è dello stesso produttore, meglio se della stessa fascia
function near(ms, id) {
  const on = ms.filter((m) => m.ready && !m.soon), xs = on.length ? on : ms;   // uno in pausa solo se non c'è altro
  const o = mById(id), mk = (m) => ((m.params || {}).info || {}).maker, same = o && mk(o) ? xs.filter((m) => mk(m) === mk(o)) : [];
  return same.find((m) => m.tier === o.tier) || same[0] || (o ? null : light(xs)) || xs[0] || null;
}
export function model(tool) {
  const ms = toolModels(tool), id = form(tool).model;
  return ms.find((m) => m.id === id) || near(ms, id);
}
// il modello scelto, quando al suo posto ce n'è un altro perché non accetta le foto che ci sono (null se va bene lui)
export function swapped(tool) { const o = refMode(tool) ? mById(form(tool).model) : null, m = o && model(tool); return m && m.id !== o.id ? o : null; }
export function spec(tool) { const m = model(tool); return (m && m.params && m.params[modeOf(tool)]) || {}; }
export const inSpec = (tool) => spec(tool).input || {};
export const refsSpec = (tool) => inSpec(tool).refs || null;
export const refsMax = (tool) => Number((refsSpec(tool) || {}).max || 0);
export function promptMax(tool) {
  const pr = spec(tool).prompt || {}, m = model(tool);
  return Number(pr.max || (m && m.params && m.params.prompt_max) || 2000);
}
export function promptMin(tool) { return Number((spec(tool).prompt || {}).min || 0); }
// parametri del modello: scelte (values) e interruttori (default vero/falso)
// sempre nello stesso ordine, qualunque sia quello del modello
const ORDER = ['aspect_ratio', 'duration', 'resolution', 'orientation', 'voice', 'voice_b', 'instrumental', 'audio', 'keep_audio'];
const rank = (p) => { const i = ORDER.indexOf(p.k); return i < 0 ? ORDER.length : i; };
function listOf(sp) {
  const out = [];
  for (const [k, s] of Object.entries(sp)) {
    if (RESERVED.has(k) || !s || typeof s !== 'object') continue;
    if (Array.isArray(s.values)) out.push({ k, values: s.values, def: s.default });
    else if (typeof s.default === 'boolean') out.push({ k, bool: true, def: s.default });
  }
  return out.sort((a, b) => rank(a) - rank(b));
}
export const paramList = (tool) => listOf(spec(tool));
// ------------------------------------------------------------ il telaio dei comandi
// La colonna mostra sempre le scelte di tutti i modelli
// dello strumento, nello stesso posto e con la stessa misura; quello che il modello scelto non ha resta fermo e spento (off), non sparisce.
// all = i valori di tutti i modelli (le tessere del Formato), n = quanti ne ha al massimo uno solo, only = l'unico modello che ce l'ha
function family(tool) {
  const ids = TOOLS[tool].models, base = TOOLS[tool].mode;
  const ms = ids ? ids.map(mById) : (V.models || []).filter((m) => !TR_MODELS.includes(m.id));
  const out = [];
  for (const m of ms) for (const mode of [base, REFS[tool]]) if (mode && usable(m, mode)) out.push({ m, sp: m.params[mode] });
  return out;
}
export function frame(tool) {
  const own = paramList(tool), all = new Map();
  for (const { m, sp } of family(tool)) for (const p of listOf(sp)) {
    const o = all.get(p.k) || { k: p.k, bool: !!p.bool, lists: [], who: new Map() };
    if (!p.bool) o.lists.push(p.values.map(String));
    o.who.set(m.id, m);
    all.set(p.k, o);
  }
  return [...all.values()].sort((a, b) => rank(a) - rank(b)).map((o) => {
    const p = own.find((x) => x.k === o.k), ls = o.lists.sort((a, b) => b.length - a.length);
    return { ...(p || { k: o.k, bool: o.bool, values: [], def: null }), off: !p, all: [...new Set(ls.flat())], n: ls.length ? ls[0].length : 0, only: o.who.size === 1 ? [...o.who.values()][0] : null };
  });
}
// i file che chiede almeno un modello dello strumento (Trasforma): { video, image, refs }, col massimo più alto e i modelli che li vogliono
export function frameIn(tool) {
  const out = {};
  for (const { m, sp } of family(tool)) for (const [k, v] of Object.entries(sp.input || {})) {
    const o = out[k] || (out[k] = { max: 0, who: [] });
    o.max = Math.max(o.max, Number((v || {}).max || 0));
    if (!o.who.includes(m)) o.who.push(m);
  }
  return out;
}
export function params(tool) {
  const f = form(tool), out = {};
  for (const p of paramList(tool)) {
    const v = f.params[p.k];
    out[p.k] = p.bool ? (typeof v === 'boolean' ? v : p.def) : (p.values.map(String).includes(String(v)) ? p.values.find((x) => String(x) === String(v)) : p.def);
  }
  return out;
}
export function setParam(tool, k, v) {
  const d = paramList(tool).find((p) => p.k === k);
  if (!d) return;
  form(tool).params[k] = d.bool ? !!v : d.values.find((x) => String(x) === String(v));
  changed(tool);
}
export function setModel(tool, id) {
  const f = form(tool);
  const old = params(tool);
  f.model = id;
  // le scelte uguali restano (durata, formato…), le altre tornano a quelle del modello
  f.params = {};
  for (const p of paramList(tool)) if (old[p.k] != null && (p.bool || p.values.map(String).includes(String(old[p.k])))) f.params[p.k] = old[p.k];
  changed(tool);
}
// credito al secondo per un video senza stacchi (Recast conta anche i secondi delle inquadrature)
export function perSec(m) {
  const r = (m && m.rates) || {};
  return (Number(r.out_s) || 0) + (Number(r.billed_s) || 0) + (Number(r.in_s) || 0);
}
// prezzo «da» di un modello per le liste (copia del listino del server: il prezzo vero è sempre quello del preventivo)
export function fromPrice(m, tool) {
  if (!m) return null;
  const mode = modeOf(tool), r = m.rates || {}, p = (m.prices || {})[mode] || {};
  if (mode === 't2v' || mode === 'r2v') {
    let best = Infinity;
    for (const row of Object.values(p)) for (const [d, c] of Object.entries(row || {})) { const x = Number(c) / Number(d); if (x > 0 && x < best) best = x; }
    return Number.isFinite(best) ? { n: Math.ceil(best), unit: 's' } : null;
  }
  if (mode === 't2i' || mode === 'i2i') {
    const all = Object.values(p).flatMap((row) => Object.values(row || {})).map(Number).filter((x) => x > 0);
    if (r.per_image && typeof r.per_image === 'object') all.push(...Object.values(r.per_image).map(Number).filter((x) => x > 0));
    return all.length ? { n: Math.min(...all), unit: 'img' } : null;
  }
  if (mode === 'tts') return r.per_1k_chars ? { n: Number(r.per_1k_chars), unit: 'k' } : null;
  if (mode === 'music') return r.per_min ? { n: Number(r.per_min), unit: 'min' } : null;
  if (mode === 'sfx') return r.audio_s ? { n: Number(r.audio_s), unit: 's' } : null;
  const s = perSec(m);
  return s ? { n: s, unit: 's' } : null;
}

// stato dello strumento per chi guarda: ospite, in arrivo, piano, in pausa
export function gate(tool) {
  if (!D.user) return { kind: 'guest' };
  if (V.mErr && !V.models) return { kind: 'err' };
  if (!V.models) return { kind: 'wait' };
  const ms = toolModels(tool);
  if (!ms.length || ms.every((m) => m.soon)) return { kind: 'soon' };
  const m = model(tool);
  if (m && shut(m)) return { kind: 'locked', plan: m.minPlan || 'starter' };
  if (m && !m.ready) return { kind: 'paused' };
  return { kind: 'ok' };
}

// la frase con le scelte di Aspetto in coda (solo Video), entro il limite di caratteri del modello
export function fullPrompt(tool) {
  const f = form(tool), base = f.prompt.trim();
  if (tool !== 'crea') return base;
  const bits = [];
  for (const k of Object.keys(LOOK)) {
    const v = f.look[k];
    if (f.lookC[k]) { const own = String(v || '').trim().slice(0, 80); if (own) bits.push(own); }
    else if (v && LOOK[k][v]) bits.push(LOOK[k][v]);
  }
  if (!bits.length) return base;
  const out = base.replace(/[.\s]+$/, '') + '. ' + bits.join(', ') + '.';
  return out.length <= promptMax(tool) ? out : base;
}
export function setLook(k, v, own) {
  const f = form('crea');
  if (own) { f.lookC[k] = true; f.look[k] = typeof v === 'string' ? v : ''; }
  else { delete f.lookC[k]; if (v && LOOK[k] && LOOK[k][v]) f.look[k] = v; else delete f.look[k]; }
  saveSoon();
  requote('crea');   // le scelte di Aspetto allungano il testo: possono cambiare il prezzo del testo lungo
  note('go', 'crea');
}

// ------------------------------------------------------------ preventivo
const byChars = (tool) => TOOLS[tool].mode === 'tts';
// testi lunghi, come il server (gen: LONG_FREE e LONG_STEP): oltre 2.000 caratteri 1 credito ogni 1.000 iniziati, la voce no.
// Si conta il testo che parte davvero (con Aspetto), pulito come lo pulisce il server, fino al limite del modello
export const LONG_FREE = 2000, LONG_STEP = 1000;
const BAD_CH = /[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g;
const tidy = (v) => String(v || '').replace(BAD_CH, ' ').replace(/ {2,}/g, ' ').trim();
const tidyLen = (v) => tidy(v).length;
export function longCr(tool) {
  if (!TOOLS[tool] || byChars(tool)) return 0;
  return Math.max(0, Math.ceil((Math.min(promptMax(tool), tidyLen(fullPrompt(tool))) - LONG_FREE) / LONG_STEP));
}
function usedSlots(tool) {
  const f = form(tool), sp = inSpec(tool), out = [];
  if (refMode(tool)) return castSlots(f.cast);
  if (sp.video && f.video) out.push(f.video);
  if (sp.image && f.image) out.push(f.image);
  if (sp.refs) out.push(...f.refs.filter((s) => s.status !== 'bad'));
  return out;
}
function inputsBody(tool) {
  const f = form(tool), sp = inSpec(tool), o = {};
  if (refMode(tool)) {
    const ids = (x) => x.imgs.map(rid).filter(Boolean), of = (k) => f.cast.filter((x) => x.kind === k && ids(x).length);
    const chars = of('c').map((x) => ({ name: x.name, main: true, imgs: ids(x) })), ps = of('p');
    // un server di prima non conosce le foto col nome: gliele si dà come le sapeva usare
    return G.refs() > 1 ? { chars, photos: ps.map((x) => ({ name: x.name, img: ids(x)[0] })), scene: [] } : { chars, scene: ps.map((x) => ids(x)[0]) };
  }
  if (sp.video && f.video && f.video.status === 'ready') o.video = f.video.id;
  if (sp.image && f.image && f.image.status === 'ready') o.image = f.image.id;
  if (sp.refs) o.refs = f.refs.filter((s) => s.status === 'ready').map((s) => s.id);
  return o;
}
// cosa manca prima di poter chiedere il prezzo ('' = niente)
export function missing(tool) {
  if (BACK[tool]) return 'wait';
  const f = form(tool), sp = inSpec(tool);
  if (refMode(tool)) {
    const ss = castSlots(f.cast);
    if (ss.some((s) => s.status === 'up' || s.status === 'check')) return 'wait';
    if (ss.some((s) => s.status === 'bad')) return 'cast_bad';
    return castIssues(tool).length ? 'cast_img' : '';
  }
  if (sp.video && (!f.video || f.video.status === 'bad')) return 'video';
  if (sp.image && (!f.image || f.image.status === 'bad')) return 'image';
  if (sp.refs) {
    const ok = f.refs.filter((s) => s.status === 'ready').length;
    if (ok < Number(sp.refs.min || 0) && !f.refs.some((s) => s.status === 'up' || s.status === 'check')) return 'refs';
  }
  if (usedSlots(tool).some((s) => s.status === 'up' || s.status === 'check')) return 'wait';
  return '';
}
const kChars = (tool) => (byChars(tool) ? Math.max(1, Math.ceil(form(tool).prompt.trim().length / 1000)) : 0);
// quando le foto sono più di quante ne prende il modello conta anche quali sono nel testo (entrano prima loro), non ogni lettera scritta
const tight = (tool) => refMode(tool) && (count(tool) > refTotal(tool) || form(tool).cast.length > 7);
// il prezzo guarda le foto e non i loro nomi: dato un nome, il preventivo resta buono e Genera non si spegne
const inKey = (tool) => { const o = inputsBody(tool); return refMode(tool) ? [o.chars.map((x) => x.imgs), o.photos ? o.photos.map((x) => x.img) : o.scene] : o; };
const qKey = (tool) => JSON.stringify([model(tool) && model(tool).id, modeOf(tool), params(tool), inKey(tool), kChars(tool), longCr(tool), tight(tool) ? [...named(tool)].sort() : 0]);
const goKey = (tool) => qKey(tool) + '|' + fullPrompt(tool) + '|' + (refMode(tool) ? form(tool).cast.map((x) => x.name).join('|') : '') + '|' + (SH.on ? JSON.stringify(share(tool)) : '');
export function requote(tool) {
  const s = qOf(tool);
  clearTimeout(s.t);
  if (tool && refMode(tool)) expire(tool);
  if (!tool || !D.user || gate(tool).kind !== 'ok' || missing(tool)) { s.busy = false; return; }
  const key = qKey(tool);
  if (s.q && s.key === key && !s.err) return;
  s.busy = true;
  s.t = setTimeout(async () => {
    const my = ++s.seq, m = model(tool), who = refMode(tool) ? new Map(form(tool).cast.map((x) => [lowN(x.name), x.id])) : null;
    try {
      const r = await G.quote({ model: m.id, mode: modeOf(tool), params: params(tool), inputs: inputsBody(tool), ...(byChars(tool) || refMode(tool) || longCr(tool) ? { prompt: fullPrompt(tool) } : {}) });
      if (my !== s.seq) return;
      // chi resta fuori il server lo dice per nome: si tiene chi è, perché intanto il nome può cambiare
      if (who && r.cast) r.out = new Set([].concat(r.cast.unused || [], r.cast.left || []).map((n) => who.get(lowN(n))).filter((id) => id != null));
      s.q = r; s.key = key; s.err = null; s.bad = 0;
      s.last = { m: m.id, cr: r.credits };
      if ('paused' in r) setPause(r.paused);
    } catch (e) {
      if (my !== s.seq) return;
      s.q = null; s.key = key; s.err = e;
      if (e.code === 'input_gone') dropGone(tool, key);
      // rete o server giù: si richiede da solo dopo 6, 12 e 24 secondi, poi ogni 30. Se no «Genera» resterebbe spento
      if (e.net || e.status >= 500) { s.bad = (s.bad || 0) + 1; s.t = setTimeout(() => requote(tool), Math.min(30e3, 3000 * 2 ** s.bad)); }
    }
    s.busy = false;
    note('go', tool);
  }, 250);
  note('go', tool);
}
function dropGone(tool, key) {
  if (refMode(tool)) { recheck(tool, key); return; }
  trSlots(form(tool)).forEach((x) => { if (x.status === 'ready') { x.status = 'bad'; x.err = G.errMsg({ code: 'input_gone' }); } });
  note('slots', tool);
}
// il preventivo valido per quello che c'è adesso nel modulo (null se non c'è o è vecchio)
export function quoteNow(tool) { const s = qOf(tool); return s.q && s.key === qKey(tool) ? s.q : null; }
// gli id delle foto e dei personaggi che il modello scelto lascia fuori
export const leftOut = (tool) => { const q = refMode(tool) ? quoteNow(tool) : null; return (q && q.out) || new Set(); };
// crediti cambiati (pagamento, lavoro finito): il prossimo preventivo si chiede di nuovo, così «ti servono crediti» non resta vecchio
export function invalidate(tool) { const s = Q[tool]; if (s) { s.q = null; s.key = ''; } }

// Muovi e Sostituisci riguardano sempre persone; Modifica solo se nel video si vede qualcuno (lo dice il controllo del file)
export function needFaces(tool) {
  const q = quoteNow(tool);
  if (q) return !!q.faces;
  if (refMode(tool)) return castSlots(form(tool).cast).some((s) => s.people && s.people !== 'none');
  if (isText(tool)) return false;
  if (TOOLS[tool].k !== 'v2v') return true;
  return usedSlots(tool).some((s) => s.people && s.people !== 'none');
}
// la casella dei diritti ha due frasi, quella lunga dice anche che chi si vede è d'accordo: una spunta data alla corta non vale per la lunga
export function setRights(tool, on) { form(tool).rights = on && (needFaces(tool) ? 'both' : 'files'); }
export const rightsOk = (tool) => { const r = form(tool).rights; return needFaces(tool) ? r === 'both' : !!r; };

// ------------------------------------------------------------ pulsante Genera: cosa dice, quanto costa, cosa fa
// testo oltre il limite: niente si taglia da solo, si dice quanto ne accetta il modello scelto
function overMsg(tool) { return t('s.pr.over', { n: nfmt(promptMax(tool)) }); }
// nella finestra dei piani il conto parte dal modello che si stava usando
const countOn = (tool) => { const m = model(tool), k = { t2v: 'v', t2i: 'f' }[TOOLS[tool].mode]; return k && m ? { [k]: m.id } : null; };
// a chi non ha un piano si propone il primo che basta per quello che sta creando. Il preventivo non lo riceve: vale il prezzo del listino
function unlock(tool, min) {
  const p = params(tool), row = (((model(tool) || {}).prices || {})[modeOf(tool)] || {})[p.resolution] || {}, need = (Number(row[p.duration]) || 0) * runs(tool);
  const ls = allLevels().filter((l) => (RANK[l.plan.id] || 0) >= (RANK[min] || 1)), l = ls.find((x) => x.credits >= need) || ls[ls.length - 1], id = l ? l.plan.id : min || 'starter';
  const say = (x) => t('tr.locked.cta', { plan: G.planName(x) });
  return { label: say(id), wide: ls.map((x) => say(x.plan.id)).sort((a, b) => b.length - a.length)[0], act: () => openPlans({ tab: 'plans', pick: id, credits: l ? l.credits : 0, model: countOn(tool) }) };
}
// chi non è mai entrato crea l'account, chi ha la sessione scaduta rientra e riprende
const signIn = (tool) => openAuth(sessionLost() ? 'login' : 'sign', '#' + tool);
// Nella casella c'è solo il link di un video (o il link con due parole): i modelli i link non li aprono, uscirebbe un video a caso e i crediti sarebbero
// spesi. Si propone il Clipping, col link già dentro. Per la voce solo se c'è il link e basta: una frase da leggere può contenerne uno
const URLS = /(?:https?:\/\/|www\.)\S+|\b(?:m\.)?(?:youtu\.be|youtube\.com|twitch\.tv|kick\.com|drive\.google\.com)\/\S+/gi;
export function onlyLink(tool) {
  if (!isText(tool)) return null;
  const s = form(tool).prompt.trim(), l = s.match(URLS);
  if (!l) return null;
  const rest = s.replace(URLS, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim(), bare = rest.length < 3;
  if (!bare && (rest.length > 60 || TOOLS[tool].mode === 'tts')) return null;
  const url = l.map((x) => K.readLink(x).url).find(Boolean) || '';
  return url || bare ? { url } : null;
}
function toClip(tool, url) {
  // un file che si sta caricando nel Clipping non si butta per un link: si va a vedere quello, e il link resta qui
  if (!(K.C.file && K.C.file.state === 'up')) { K.putLink(url); form(tool).prompt = ''; saveSoon(); }
  location.hash = '#clip';
}
// { need: frase al posto del riepilogo, cost, dim: il prezzo è l'ultimo che si sapeva, act, off, wait, err, more,
//   at: dove si sistema quello che manca (text, cast, files, rights), per portarci chi tocca il pulsante spento sul telefono,
//   tell: la frase si legge sempre, anche sul telefono }
export function goState(tool) {
  const g = gate(tool), n = runs(tool), s = qOf(tool);
  // chi può generare vede sempre un prezzo accanto a «Genera», anche quando è spento: l'ultimo di quel modello, più chiaro, o un trattino finché non si
  // sa. Così il pulsante non cambia mai misura. Senza l'elenco dei modelli lo dice il piano
  const can = g.kind === 'ok' || g.kind === 'paused' || (!V.models && !!D.acct && !!RANK[D.acct.plan]), slot = can ? { hold: true, dim: true } : {};
  const last = s.last && s.last.cr != null && s.last.m === (model(tool) || {}).id ? { cost: s.last.cr * n, dim: true } : slot;
  // prima di tutto il resto: per fare le clip non servono né un modello né lo stesso piano
  const lk = onlyLink(tool);
  if (lk) return lk.url ? { need: t('s.go.link'), label: t('s.go.clip'), act: () => toClip(tool, lk.url), tell: true } : { need: t('s.go.url'), off: true, at: 'text', tell: true, ...last };
  if (g.kind === 'guest') return { label: t('s.go.login'), act: () => signIn(tool) };
  if (g.kind === 'wait') return { need: t('tr.go.wait'), off: true, wait: true, ...slot };
  if (g.kind === 'err') return { need: V.mErr.net ? t('js.offline') : t('tr.go.paused'), off: true, ...slot };
  if (g.kind === 'paused') return { need: t('tr.go.paused'), off: true, ...slot };
  if (g.kind === 'soon') return { need: t('tr.go.soon'), off: true };
  if (g.kind === 'locked') return unlock(tool, g.plan);
  const pz = pauseOn();
  if (pz) return { need: pzWhen(pz.until), label: t('s.go.why'), act: openPause };
  const miss = missing(tool);
  const CAST_NEED = { cast_bad: 's.ref.need.bad', cast_img: 's.cast.need.img' };
  if (miss) return { need: t(miss === 'wait' ? 'tr.go.need.wait' : CAST_NEED[miss] || 'tr.go.need.' + TOOLS[tool].k), off: true, hint: miss === 'wait' || CAST_NEED[miss] ? '' : 'f',
    ...last,
    at: miss === 'wait' ? '' : CAST_NEED[miss] ? 'cast' : 'files' };
  if (s.sending) return { need: t('tr.go.sending'), off: true, wait: true, ...last };
  const q = quoteNow(tool);
  if (s.err && s.key === qKey(tool)) return { need: G.errMsg(s.err), off: true, err: true, ...slot };
  // mentre si ricalcola il prezzo resta quello di prima, più chiaro (stale): il pulsante non lampeggia e il numero poi conta fino al nuovo
  if (s.busy || !q) return { need: t('tr.go.price'), off: true, wait: true, ...last, stale: last.cost != null };
  if (q.soon) return { need: t('tr.go.soon'), off: true, ...slot };
  if (q.locked && shut(q)) return unlock(tool, q.minPlan);
  if (!q.ready) return { need: t('tr.go.paused'), off: true, ...slot };
  const goErr = s.goErr && s.goErr.key === goKey(tool) ? s.goErr.msg : '';
  // con 2 risultati il saldo deve bastare per tutti e due (il server controlla comunque ogni partenza)
  if (!q.enough || (n > 1 && Number(q.balance) < q.credits * n)) {
    const need = q.credits * n - q.balance;
    return { cost: q.credits * n, need: t('tr.go.more', { n: nfmt(need) }), label: t('cl.go.top'), act: () => openPlans({ need, model: countOn(tool) }), more: true };
  }
  const f = form(tool);
  if (isText(tool)) {
    if (f.prompt.trim().length < 3) return { cost: q.credits * n, need: t('tr.go.prompt.' + TOOLS[tool].k), off: true, hint: 'p', at: 'text' };
    if (f.prompt.length > promptMax(tool)) return { cost: q.credits * n, need: overMsg(tool), off: true, at: 'text' };
    if (refMode(tool) && !rightsOk(tool)) return { cost: q.credits * n, need: t('s.go.rights'), off: true, at: 'rights' };
    return { cost: q.credits * n, act: () => start(tool), err: goErr };
  }
  if (promptMin(tool) > 0 && f.prompt.trim().length < Math.max(3, promptMin(tool))) return { cost: q.credits * n, need: t('tr.go.prompt'), off: true, hint: 'p', at: 'text' };
  if (f.prompt.length > promptMax(tool)) return { cost: q.credits * n, need: overMsg(tool), off: true, at: 'text' };
  if (!rightsOk(tool)) return { cost: q.credits * n, need: t('s.go.rights'), off: true, at: 'rights' };
  return { cost: q.credits * n, act: () => start(tool), err: goErr };
}

// ------------------------------------------------------------ file
const trSlots = (f) => [f.video, f.image, ...f.refs].filter(Boolean);
export const castSlots = (c) => c.flatMap((x) => x.imgs);
export const slotsOf = (f) => [...trSlots(f), ...castSlots(f.cast)];
function alive(tool, s) { const f = F[tool]; return !!f && slotsOf(f).includes(s); }
function changed(tool) {
  note('slots', tool);
  requote(tool);
  saveSoon();
}
export function canPick(tool) {
  if (!D.user) { signIn(tool); return false; }
  const g = gate(tool);
  if (g.kind === 'locked') { unlock(tool, g.plan).act(); return false; }
  if (g.kind !== 'ok' && g.kind !== 'paused') { toast(g.kind === 'soon' ? t('tr.go.soon') : t('js.err')); return false; }
  // senza un piano le immagini si creano solo da testo (gen_free): con una foto serve un piano, e si vede prima di caricarla
  if (REFS[tool] && (model(tool) || {}).minPlan === 'free' && (RANK[V.plan] || 0) < 1) { unlock(tool, 'starter').act(); return false; }
  if (pauseOn()) { openPause(); return false; }
  return true;
}
export function addFiles(tool, name, list) {
  if (!canPick(tool)) return;
  const f = form(tool);
  if (name === 'refs' && !refsSpec(tool)) return;
  let files = list;
  if (name.startsWith('r:')) { addViews(tool, name.slice(2), files); return; }
  if (name.startsWith('w:')) { const one = photosOnly(files)[0]; if (one) upload(tool, name, one); return; }
  if (name === 'refs') {
    const room = refsMax(tool) - f.refs.length;
    if (room <= 0) { toast(t('tr.e.refs_max', { max: refsMax(tool) })); return; }
    if (files.length > room) toast(t('tr.e.refs_max', { max: refsMax(tool) }));
    files = files.slice(0, room);
  } else files = files.slice(0, 1);
  for (const file of files) upload(tool, name, file);
}
// limiti del video sommati su tutti i modelli dello strumento (per dire subito «troppo lungo» prima di caricare)
function looseLimits(tool) {
  let min = Infinity, max = 0;
  for (const m of toolModels(tool)) {
    const v = (((m.params || {})[TOOLS[tool].mode] || {}).input || {}).video;
    if (!v) continue;
    min = Math.min(min, Number(v.min_s || 0));
    max = Math.max(max, Number(v.max_s || 0), ...Object.values((v.max_s_by && v.max_s_by.values) || {}).map(Number));
  }
  return { min: Number.isFinite(min) ? min : 0, max: max || 60 };
}
async function upload(tool, name, file) {
  const f = form(tool);
  const kind = name === 'video' ? 'video' : 'image';
  const s = { uid: ++UID, kind, status: 'up', pct: 0, url: '', err: '', tag: '', meta: null, people: null, id: '', w: 0, h: 0, exp: '', ctrl: new AbortController() };
  if (name === 'refs') f.refs.push(s);
  else if (name.startsWith('r:')) { const x = refOf(tool, name.slice(2)); if (!x) return; x.imgs.push(s); }
  // «Cambia foto»: la nuova prende il posto di quella che c'era; nome, tipo e testo restano
  else if (name.startsWith('w:')) { const [, id, u] = name.split(':'), x = refOf(tool, id), i = x ? x.imgs.findIndex((y) => String(y.uid) === u) : -1; if (i < 0) return; dropSlot(x.imgs[i]); x.imgs[i] = s; }
  else { if (f[name]) dropSlot(f[name]); f[name] = s; }
  changed(tool);
  const bad = (msg, tag) => { if (!alive(tool, s)) return; s.status = 'bad'; s.err = msg; s.tag = tag || ''; changed(tool); };
  const mime = G.mimeOf(file, kind);
  if (!mime) return bad(G.errMsg({ code: 'in_type' }));
  if (file.size > G.MAX[kind]) return bad(t(kind === 'video' ? 'tr.e.big_video' : 'tr.e.big_image'));
  const pr = await G.probe(file, kind);
  if (!alive(tool, s)) { if (pr && pr.url) URL.revokeObjectURL(pr.url); return; }
  if (pr && pr.url) s.url = pr.url;
  if (pr && pr.width) { s.w = pr.width; s.h = pr.height; }
  if (kind === 'video' && pr && pr.duration) {
    s.dur = pr.duration;
    const lim = looseLimits(tool);
    if (pr.duration > lim.max + 0.5) return bad(t('tr.e.video_long', { max: lim.max }));
    if (lim.min && pr.duration < lim.min - 0.1) return bad(t('tr.e.video_short', { min: lim.min }));
  }
  changed(tool);
  try {
    const i = await G.upload(file, mime, (p) => { s.pct = p; note('progress', tool); }, s.ctrl.signal);
    if (!alive(tool, s)) return;
    s.id = i.id; s.status = 'check';
    changed(tool);
    const r = await G.waitInput(i.id, s.ctrl.signal);
    if (!alive(tool, s)) return;
    if (r.status !== 'ready') return bad(r.status === 'deleted' ? G.errMsg({ code: 'input_gone' }) : G.inputMsg(r), r.status === 'deleted' ? '' : G.inputTag(r));
    s.status = 'ready'; s.meta = r; s.people = r.people || null;
    if (r.duration) s.dur = Number(r.duration);
    if (r.width) { s.w = Number(r.width); s.h = Number(r.height) || 0; }
    s.exp = r.expires || '';
    guess(tool, s);
    saveForms();
    changed(tool);
  } catch (e) {
    if (e.abort) return;
    if (e.code === 'plan') { V.models = null; G.forgetModels(); load(tool); }
    if (e.code === 'paused_user') { const d = e.data || {}; setPause({ until: d.until, asked: !!d.asked }); }
    bad(G.errMsg(e));
  }
}
function dropSlot(s) {
  try { s.ctrl && s.ctrl.abort(); } catch (e) { /* niente */ }
  if (s.url && s.url.startsWith('blob:')) URL.revokeObjectURL(s.url);
}
export function removeSlot(tool, s) {
  const f = form(tool);
  dropSlot(s);
  if (f.video === s) f.video = null;
  if (f.image === s) f.image = null;
  f.refs = f.refs.filter((x) => x !== s);
  f.cast.forEach((x) => { x.imgs = x.imgs.filter((y) => y !== s); });
  keepNames(f, f.cast.filter((x) => !x.imgs.length));
  f.cast = f.cast.filter((x) => x.imgs.length);
  saveForms();
  changed(tool);
}

// ------------------------------------------------------------ foto di riferimento
export const refOf = (tool, id) => form(tool).cast.find((x) => String(x.id) === String(id)) || null;
const many = (c, k) => c.filter((x) => x.kind === k).length;
const pMax = () => (G.refs() > 1 ? CAST.photos : CAST.scene);
export const count = (tool) => castSlots(form(tool).cast).length;
// quante foto prende in tutto il modello che le userebbe (quello scelto, o il più vicino che le accetta), e quante viste di un personaggio
export const refModel = (tool) => { const ms = refModels(tool), id = form(tool).model; return ms.find((m) => m.id === id) || near(ms, id); };
const refSpec = (tool) => { const m = refModel(tool); return (m && (m.params[REFS[tool]].input || {}).cast) || {}; };
export const refTotal = (tool) => Math.max(1, Number(refSpec(tool).total) || 16);
export const views = (tool) => Math.max(1, Math.min(CAST.per_char, Number(refSpec(tool).per_char) || CAST.per_char));
// quante foto ci stanno in tutto adesso: quelle dei personaggi più al massimo 10 altre, mai oltre quelle del modello; Kling conta anche i posti,
// uno per personaggio e uno per foto (refSlots)
export const cap = (tool) => {
  const c = form(tool).cast, k = many(c, 'c'), own = count(tool) - many(c, 'p'), slots = Number((refModel(tool) || {}).refSlots) || Infinity;
  return Math.min(refTotal(tool), own + Math.min(pMax(), Math.max(0, slots - k)));
};
export const room = (tool) => Math.max(0, cap(tool) - count(tool));
// perché adesso non se ne possono aggiungere ('' = si può): quelle salvate stanno tornando, o ci sono già tutte
export function noRoom(tool) {
  if (BACK[tool]) return t('tr.go.need.wait');
  if (room(tool)) return '';
  const m = refModel(tool), max = cap(tool);
  return max < refTotal(tool) ? t('tr.e.photos_many', { max: max - count(tool) + many(form(tool).cast, 'p') }) : t('s.ref.max', { model: m ? m.name : '', max });
}
// i nomi, come il server (readCast): una lettera all'inizio, al massimo 24 caratteri, niente nomi che sembrano segnaposto. Quelli che dà la pagina
// (foto1, foto2…) vanno bene: il modello riceve solo il numero della foto
const AUTO = LANG === 'en' || LANG === 'fr' ? 'photo' : 'foto', AUTO_RE = /^(foto|photo)\s?\d{1,2}$/iu;
const NAME_RE = /^\p{L}[\p{L}\p{N} '’.-]{0,23}$/u;
const NAME_TOKEN = /^(image|immagine|imagen|figure|element|elemento|character|personaggio|video|audio|foto|photo)\s*\d*$/iu;
// il punto o il trattino in fondo sono della frase, non del nome
export const tidyName = (v) => String(v || '').trim().replace(/^@+/, '').replace(/[\s.'’-]+$/u, '').trim().replace(/\s+/g, ' ');
const lowN = (s) => String(s).toLocaleLowerCase('it');
export const isAuto = (x) => AUTO_RE.test(x.name);
// il numero è nuovo anche se la foto di prima ha preso il nome in un'altra lingua: «foto1» e «photo1» insieme si confondono
const freeName = (c) => { for (let n = 1; ; n++) if (!c.some((x) => isAuto(x) && Number(x.name.replace(/\D/g, '')) === n)) return AUTO + n; };
export function nameErr(tool, x, v) {
  const n = tidyName(v);
  if (!n) return 'empty';
  if (!NAME_RE.test(n)) return 'bad';
  if (NAME_TOKEN.test(n) && !AUTO_RE.test(n)) return 'word';
  return form(tool).cast.some((y) => y !== x && lowN(y.name) === lowN(n)) ? 'twice' : '';
}
// dove sono i nomi in un testo, come li trova il server: il nome intero, prima i più lunghi; un personaggio anche senza la @, le altre foto solo con la @
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+');
// i punti dove c'è src, mai attaccato a una parola. La lettera prima si guarda a parte e non con un lookbehind: Safari prima della 16.4 non lo
// conosce e si fermerebbe tutto Studio
const GLUED = /[\p{L}\p{N}_@]$/u;
function finds(s, src) {
  const re = new RegExp(`${src}(?![\\p{L}\\p{N}_])`, 'giu'), out = [];
  for (let m; (m = re.exec(s)); ) {
    const a = m.index;
    if (a && GLUED.test(s.slice(Math.max(0, a - 2), a))) re.lastIndex = a + (s.codePointAt(a) > 0xffff ? 2 : 1);
    else out.push([a, a + m[0].length]);
  }
  return out;
}
export function marks(tool, v) {
  const out = [], c = form(tool).cast.slice().sort((a, b) => b.name.length - a.name.length).map((x) => [x, `@${x.kind === 'c' ? '?' : ''}${reEsc(x.name)}`]);
  // un nome trovato diventa un vuoto lungo uguale (il segnaposto del server): così si vede anche quello attaccato, «@foto2@foto1»
  let s = String(v || ''), was = null;
  for (let n = 0; n < c.length && was !== s; n++) {
    was = s;
    for (const [x, src] of c) for (const [a, b] of finds(s, src)) { out.push({ a, b, x }); s = s.slice(0, a) + '\0'.repeat(b - a) + s.slice(b); }
  }
  return out.sort((p, q) => p.a - q.a);
}
// i nomi delle foto tolte: chi li ha lasciati nel testo lo deve sapere
function keepNames(f, xs) {
  for (const x of xs) if (!f.gone.some((n) => lowN(n) === lowN(x.name))) f.gone.push(x.name);
  f.gone = f.gone.slice(-20);
}
// nomi con la @ che nessuna foto ha: quelli delle foto tolte e, se ce ne sono altre, quelli che dà la pagina (foto2)
export function orphans(tool, v) {
  const f = form(tool), s = String(v || ''), names = f.gone.map(reEsc);
  if (f.cast.length) names.push('(?:foto|photo)\\s?\\d{1,2}');
  if (!names.length) return [];
  const all = marks(tool, s);
  return finds(s, `@(?:${names.sort((a, b) => b.length - a.length).join('|')})`).filter(([a, b]) => !all.some((o) => a < o.b && b > o.a)).map(([a, b]) => ({ a, b, no: true }));
}
export const named = (tool) => new Set(marks(tool, fullPrompt(tool)).map((m) => m.x.id));
// le foto (non i personaggi, che ci sono sempre) che il testo non spiega ancora
export const unsaid = (tool) => { const n = named(tool); return form(tool).cast.filter((x) => x.kind === 'p' && !n.has(x.id)); };
// qui vanno solo foto: un video, un PDF o altro non entra, e lo si dice con le parole giuste
function photosOnly(files) {
  const ok = files.filter((f) => G.mimeOf(f, 'image'));
  if (ok.length < files.length) toast(t('s.ref.type'));
  return ok;
}
// foto nuove: ognuna entra con un nome suo (foto1, foto2…; la prima con quello chiesto, se è libero), poi la si tocca per dire cos'è. Restituisce quelle entrate
export function addRefs(tool, list, name) {
  if (!castOn(tool)) return [];
  if (BACK[tool]) { toast(noRoom(tool)); return []; }   // entrando adesso prenderebbero il posto di quelle salvate
  const files = photosOnly(list), c = form(tool).cast, was = hasCast(tool), n = room(tool), out = [];
  for (const file of files.slice(0, n)) {
    const x = { id: ++UID, kind: 'p', name: name && !out.length && !nameErr(tool, null, name) ? tidyName(name) : freeName(c), set: false, imgs: [] };
    c.push(x);
    out.push(x);
    upload(tool, 'r:' + x.id, file);
  }
  // le altre restano fuori: la stessa frase del «+» pieno, se il posto manca solo alle foto (un personaggio ci starebbe ancora)
  if (files.length > n) { const m = refModel(tool); toast(cap(tool) < refTotal(tool) ? noRoom(tool) : t('s.ref.full', { model: m ? m.name : '', max: cap(tool), n: files.length - n })); }
  if (!was && out.length) castStarted(tool);
  return out;
}
// un'altra vista dello stesso personaggio (di lato, a figura intera)
function addViews(tool, id, list) {
  const x = refOf(tool, id);
  if (!x || !castOn(tool)) return;
  const files = photosOnly(list), max = views(tool), n = Math.max(0, Math.min(max - x.imgs.length, refTotal(tool) - count(tool))), m = refModel(tool);
  if (files.length > n) toast(max - x.imgs.length <= n ? t('s.cast.max.photos', { max }) : t('s.ref.full', { model: m ? m.name : '', max: refTotal(tool), n: files.length - n }));
  for (const file of files.slice(0, n)) upload(tool, 'r:' + id, file);
}
// una foto dove si vede una persona sola è un personaggio, finché non lo decide chi la guarda; cambiata la foto si riguarda
function guess(tool, s) {
  const c = form(tool).cast, x = c.find((y) => y.imgs[0] === s);
  if (!x || x.set) return;
  if (x.kind === 'p' && s.people === 'one' && many(c, 'c') < CAST.chars && (G.refs() > 1 || !isAuto(x))) x.kind = 'c';   // un server di prima non vuole un personaggio che si chiama foto1
  else if (x.kind === 'c' && s.people !== 'one' && x.imgs.length === 1 && many(c, 'p') < pMax()) x.kind = 'p';
}
export function setKind(tool, id, k) {
  const c = form(tool).cast, x = refOf(tool, id);
  if (!x) return false;
  if (x.kind !== k) {
    if (k === 'c' && many(c, 'c') >= CAST.chars) { toast(t('s.cast.max.chars', { max: CAST.chars })); return false; }
    if (k === 'p' && many(c, 'p') + x.imgs.length > pMax()) { toast(t('tr.e.photos_many', { max: pMax() })); return false; }
    x.kind = k;
    // solo un personaggio ha più viste: diventato una foto qualsiasi, le altre sono foto per conto loro. Se cambia idea tornano sue quelle rimaste
    // com'erano: mai rinominate, mai toccate, mai scritte nel testo
    if (k === 'p') x.imgs.splice(1).forEach((s, i) => c.splice(c.indexOf(x) + 1 + i, 0, { id: ++UID, kind: 'p', name: freeName(c), set: true, of: x.id, imgs: [s] }));
    else {
      const said = named(tool);
      c.filter((y) => y.of === x.id && y.kind === 'p' && isAuto(y) && !said.has(y.id)).slice(0, Math.max(0, views(tool) - x.imgs.length)).forEach((y) => { x.imgs.push(...y.imgs); c.splice(c.indexOf(y), 1); });
    }
  }
  x.set = true;
  x.of = 0;
  changed(tool);
  return true;
}
// il nome nuovo, se va bene ('' = fatto): dove nel testo c'era quello di prima si scrive questo
export function rename(tool, id, v) {
  const f = form(tool), x = refOf(tool, id), n = tidyName(v);
  if (!x) return '';
  const e = nameErr(tool, x, n);
  if (e || n === x.name) return e;
  for (const m of marks(tool, f.prompt).filter((o) => o.x === x).reverse()) f.prompt = f.prompt.slice(0, m.a) + (f.prompt[m.a] === '@' ? '@' : '') + n + f.prompt.slice(m.b);
  x.name = n;
  changed(tool);
  return '';
}
export function removeRef(tool, id) {
  const f = form(tool), x = refOf(tool, id);
  if (!x) return;
  x.imgs.forEach(dropSlot);
  keepNames(f, [x]);
  f.cast = f.cast.filter((y) => y !== x);
  saveForms();
  changed(tool);
}
// con le foto si usano solo i modelli che le accettano: se quello scelto non le prende, lo si dice una volta
function castStarted(tool) {
  const m = mById(form(tool).model), next = refModel(tool);
  if (m && next && !usable(m, REFS[tool])) toast(t('s.cast.model', { old: m.name, new: next.name }));
}
// foto che non vanno bene per il modello scelto (misure del modello: lato minimo, forma)
export function castIssues(tool) {
  const cs = inSpec(tool).cast || {}, out = [], per = Math.max(1, Number(cs.per_char || CAST.per_char));
  // le viste oltre quelle che prende il modello non partono, e il server non le guarda
  for (const s of form(tool).cast.flatMap((x) => x.imgs.slice(0, per))) {
    if (s.status !== 'ready' || !s.w || !s.h) continue;
    const ar = s.w / s.h;
    if (cs.min_px && Math.min(s.w, s.h) < cs.min_px) out.push({ s, code: 'image_small', min: cs.min_px });
    else if (cs.max_px && Math.max(s.w, s.h) > cs.max_px) out.push({ s, code: 'image_big', max: cs.max_px });
    else if ((cs.ar_min && ar < cs.ar_min) || (cs.ar_max && ar > cs.ar_max)) out.push({ s, code: 'image_ratio' });
  }
  return out;
}
// una foto resta 24 ore; per partire deve averne ancora almeno mezz'ora (come il server)
function expire(tool) {
  let any = false;
  for (const s of castSlots(form(tool).cast)) {
    if (s.status === 'ready' && s.exp && Date.parse(s.exp) - Date.now() < 32 * 60e3) { s.status = 'bad'; s.err = t('s.cast.old'); any = true; }
  }
  if (any) { saveForms(); note('slots', tool); }
}
// il server dice che una foto non c'è più: si controllano una per una (una volta per preventivo) e si segna solo quella
async function recheck(tool, key) {
  const s0 = qOf(tool);
  if (s0.re === key) return;
  s0.re = key;
  for (const s of castSlots(form(tool).cast).filter((x) => x.status === 'ready')) {
    try {
      const r = await G.getInput(s.id), i = r.input || {};
      if (i.status !== 'ready' || (i.expires && Date.parse(i.expires) - Date.now() < 32 * 60e3)) { s.status = 'bad'; s.err = t('s.cast.old'); }
    } catch (e) { /* resta com'è */ }
  }
  saveForms();
  changed(tool);
}

// modulo salvato nella sessione (ricarica della pagina): i file pronti tornano al loro posto
function restoreForm(tool) {
  if (V.restored[tool]) return;
  V.restored[tool] = true;
  const x = savedForms()[tool], f = form(tool);
  if (!x || typeof x !== 'object') return;
  if (typeof x.model === 'string' && !f.model) f.model = x.model;
  if (x.params && typeof x.params === 'object' && !Object.keys(f.params).length) f.params = x.params;
  if (x.look && typeof x.look === 'object') f.look = x.look;
  if (x.lookC && typeof x.lookC === 'object') f.lookC = x.lookC;
  if (typeof x.prompt === 'string' && !f.prompt) f.prompt = x.prompt;
  if (Array.isArray(x.gone)) f.gone = x.gone.filter((n) => typeof n === 'string').slice(-20);
  if (x.share && typeof x.share === 'object' && !f.share) f.share = { public: x.share.public === true && !noPub(), protect: x.share.protect === true };
  if (x.n === 2 && runsOn(tool) && !f.n) f.n = 2;
  putBack(tool, { video: x.video, image: x.image, refs: x.refs, cast: x.cast })
    .then((n) => { if (n) toast(t(!REFS[tool] ? 'tr.e.input_gone' : n > 1 ? 's.cast.olds' : 's.cast.old')); });   // quelle che non ci sono più non spariscono in silenzio
  note('form', tool);
}
// quello che arriva con un link (arrivo.js): modello, impostazioni e frase prendono il posto di quelli di prima, il resto (file, aspetto) rimane.
// Si scrive anche fra i moduli salvati, che è da dove si riprende dopo l'accesso con Google
export function put(tool, { model: id, params: a, prompt }) {
  const f = form(tool), x = {};
  if (id) { x.model = id; x.params = {}; }
  if (a && Object.keys(a).length) x.params = a;
  if (prompt) x.prompt = prompt;
  Object.assign(f, x);
  if (V.restored[tool]) { changed(tool); return; }
  const all = savedForms();
  all[tool] = { ...(all[tool] || {}), ...x };
  store.set('sessionStorage', SS, { u: D.user ? D.user.id : '', f: all });
}
// rimette nel modulo i file già caricati (solo quelli ancora pronti); restituisce quanti non ci sono più. BACK: intanto non si può generare, se no
// partirebbe (e si pagherebbe) un video senza i suoi personaggi. Si alza subito, prima di ridisegnare: chi chiama ridisegna dopo
const BACK = {};
async function putBack(tool, ins) {
  const some = !!(ins.video || ins.image || (Array.isArray(ins.refs) && ins.refs.length) || castIn(ins.cast).length);
  if (some) BACK[tool] = (BACK[tool] || 0) + 1;
  try { return await refill(tool, ins); } finally { if (some) BACK[tool]--; changed(tool); }
}
// le foto salvate, in un elenco solo qualunque sia la forma: quella di adesso, il modulo di prima ({ chars, scene }) e un lavoro ({ chars, photos, scene })
function castIn(c) {
  const arr = (a) => (Array.isArray(a) ? a.filter((x) => x && typeof x === 'object') : []), ids = (a) => (Array.isArray(a) ? a : []);
  if (Array.isArray(c)) return arr(c).map((x) => ({ kind: x.kind === 'c' ? 'c' : 'p', name: x.name, set: x.set === true, ids: ids(x.imgs) }));
  const o = c && typeof c === 'object' ? c : {};
  return [...arr(o.chars).map((x) => ({ kind: 'c', name: x.name, set: true, ids: ids(x.imgs) })),
    ...arr(o.photos).map((x) => ({ kind: 'p', name: x.name, set: true, ids: [x.img] })), ...ids(o.scene).map((id) => ({ kind: 'p', name: '', set: true, ids: [id] }))];
}
async function refill(tool, ins) {
  const f = form(tool);
  let gone = 0;
  const one = async (id, kind) => {
    if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id)) return null;
    try {
      const r = await G.getInput(id);
      const i = r.input || {};
      if (i.status !== 'ready' || i.kind !== kind) { gone++; return null; }
      return { uid: ++UID, kind, status: 'ready', pct: 1, url: i.url || '', err: '', tag: '', meta: i, people: i.people || null, id: i.id, dur: Number(i.duration) || 0, w: Number(i.width) || 0, h: Number(i.height) || 0, exp: i.expires || '', shown: true, ctrl: null };
    } catch (e) { gone++; return null; }
  };
  if (ins.video && !f.video) f.video = await one(ins.video, 'video');
  if (ins.image && !f.image) f.image = await one(ins.image, 'image');
  if (Array.isArray(ins.refs)) for (const id of ins.refs.slice(0, 4)) { if (f.refs.some((s) => s.id === id)) continue; const s = await one(id, 'image'); if (s) f.refs.push(s); }
  const want = castOn(tool) && !f.cast.length ? castIn(ins.cast) : [];
  if (want.length) {
    const got = await Promise.all(want.map(async (x) => ({ ...x, imgs: (await Promise.all(x.ids.slice(0, x.kind === 'c' ? CAST.per_char : 1).map((id) => one(id, 'image')))).filter(Boolean) })));
    keepNames(f, got.filter((x) => !x.imgs.length && x.name).map((x) => ({ name: tidyName(x.name) })));
    if (!f.cast.length) {   // intanto può averne aggiunte altre chi è davanti alla pagina
      for (const x of got) {
        if (!x.imgs.length || many(f.cast, x.kind) >= (x.kind === 'c' ? CAST.chars : pMax())) continue;
        const n = tidyName(x.name);
        f.cast.push({ id: ++UID, kind: x.kind, name: nameErr(tool, null, n) ? freeName(f.cast) : n, set: x.set, imgs: x.imgs });
      }
    }
  }
  return gone;
}

// ------------------------------------------------------------ partenza
const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2, 10));
// la rete è caduta mentre la richiesta era in viaggio, o ha risposto qualcun altro al posto di gen (i suoi codici sono tutti minuscoli): il lavoro
// può essere partito lo stesso, coi crediti già presi
const unsure = (e) => !!e && (!!e.net || (e.status >= 500 && (['http', 'internal'].includes(e.code) || !/^[a-z_]+$/.test(e.code || ''))));
// si richiede con la stessa chiave: se era partito il server ridà quel lavoro, senza farlo pagare di nuovo
async function launch(body) {
  for (let i = 0; ; i++) {
    try { return await G.start(body); } catch (e) { if (!unsure(e) || i > 1) throw e; }
    await G.sleep(i ? 4000 : 1500);
  }
}
// e se nemmeno così arriva una risposta si guarda nell'elenco del server, poi fra i risultati (nel frattempo può essere già finito).
// had = i lavori e i risultati che c'erano prima; lib: la Libreria era già arrivata
const seenNow = () => ({ ids: V.open.concat(V.failed, V.assets).map((x) => x.id), lib: !!D.user && V.libFor === D.user.id });
async function seek(body, had) {
  const same = (p) => Object.keys(body.params).every((k) => !p || p[k] == null || String(p[k]) === String(body.params[k]));
  const mine = (x) => !had.ids.includes(x.id) && !(x.job && had.ids.includes(x.job)) && x.model === body.model && (!x.mode || x.mode === body.mode) && same(x.params) && tidy(x.prompt) === tidy(body.prompt);
  const ok = await loadJobs(), j = V.open.find(mine);
  if (j || !ok || !had.lib) return j || null;
  await loadLib(true, true);
  const a = V.assets.find((x) => x.job && mine(x));
  return a ? { id: a.job, status: 'saving', model: a.model, mode: a.mode, params: a.params, credits: a.credits, prompt: a.prompt, created: a.created } : null;
}
// partenze rimaste senza risposta: { u, tool, gk, key, body, had, at }. gk = com'era il modulo: finché torna uguale, «Genera» usa la stessa chiave.
// Vuoto per il secondo risultato, che non si rifà mai da solo. Si cercano per mezz'ora: subito dopo, quando torna la rete, tornando sulla scheda
let LOST = [];
function lose(tool, gk, body, had) {
  LOST = LOST.filter((l) => l.key !== body.key).concat({ u: D.user ? D.user.id : '', tool, gk, key: body.key, body, had, at: Date.now() });
  for (const ms of [8e3, 30e3, 12e4]) setTimeout(relook, ms);
}
async function relook() {
  for (const l of LOST.slice()) {
    const age = Date.now() - l.at;
    if (!D.user || l.u !== D.user.id || age < 3e3 || age > 18e5 || qOf(l.tool).sending) continue;
    const j = await seek(l.body, l.had), s = qOf(l.tool);
    if (!j || !LOST.includes(l) || !D.user || l.u !== D.user.id) continue;
    LOST = LOST.filter((x) => x !== l);
    if (s.goErr && s.goErr.key === l.gk) s.goErr = null;
    toast(t('rs.found'));   // al posto di «premi di nuovo Genera»
    if (l.gk && goKey(l.tool) === l.gk) { started(l.tool, j, l.body); continue; }
    // intanto nel modulo c'è altro: il lavoro compare nell'elenco, il modulo resta com'è
    known(j.id);
    refresh();
    note('list');
    note('go', l.tool);
  }
}
// un lavoro che si sa già di chi è non può essere quello di un'altra partenza persa
const known = (id) => { for (const l of LOST) l.had = { ...l.had, ids: l.had.ids.concat(id) }; };
addEventListener('online', relook);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') relook(); });

async function start(tool) {
  const f = form(tool), m = model(tool), s = qOf(tool), q = quoteNow(tool), text = isText(tool);
  if (!m || !q) return;
  s.sending = true;
  s.goErr = null;
  saveForms();   // se la sessione è scaduta si rientra passando da Google: quello che c'è nel modulo si ritrova
  note('go', tool);
  // la partenza di prima è rimasta senza risposta ed è uguale a questa: stessa chiave, così non si paga due volte
  const gk = goKey(tool), l0 = LOST.find((l) => l.gk === gk && l.tool === tool && D.user && l.u === D.user.id), key = l0 ? l0.key : newKey(), n = runs(tool), had = l0 ? l0.had : seenNow();
  const body = { model: m.id, mode: modeOf(tool), params: params(tool), inputs: inputsBody(tool), prompt: fullPrompt(tool), credits: q.credits, key };
  // una sola casella: «ho il diritto di usare questi file e chi si vede mi ha dato il permesso»
  if (!text || refMode(tool)) body.declare = { rights: true, faces: needFaces(tool) && rightsOk(tool) };
  if (SH.on) { const sh = share(tool); body.share = { public: !!sh.public && !usesFiles(tool), protect: !!sh.protect }; }
  const found = () => { LOST = LOST.filter((l) => l !== l0); };
  // il secondo risultato: stesso lavoro con un'altra chiave (non è un doppione). Se il server lo rifiuta il primo resta partito: si dice perché e non si
  // riprova da soli. Se la sua risposta si è persa può essere partito anche lui: compare da solo (relook)
  const second = async (id) => {
    if (n !== 2) return;
    const b2 = { ...body, key: newKey() }, h2 = { ...had, ids: had.ids.concat(id) };
    try { const r2 = await launch(b2); started(tool, r2.job, b2); } catch (e2) {
      const lost = unsure(e2), j = lost ? await seek(b2, h2) : null;
      if (j) { started(tool, j, b2); return; }
      if (lost) lose(tool, '', b2, h2);
      toast(lost ? t('rs.lost2') : t('rs.fail2', { e: G.errMsg(e2) }));
    }
  };
  const run = async () => {
    try {
      // il preventivo dice già quali regole mancano: si chiedono prima, senza una partenza rifiutata (il server controlla comunque)
      if (Array.isArray(q.missing) && q.missing.length) {
        s.sending = false; note('go', tool);
        const ok = await askConsent(q.missing);
        if (!ok) return;
        q.missing = [];
        s.sending = true; note('go', tool);
      }
      let r = await launch(body);
      // quella chiave era di un lavoro finito male, coi crediti già restituiti: si riparte da capo
      if (r.again && r.job && ['failed', 'cancelled'].includes(r.job.status)) { body.key = newKey(); r = await launch(body); }
      found();
      started(tool, r.job, body);
      await second(r.job.id);
    } catch (e) {
      const d = e.data || {}, lost = unsure(e), j = lost ? await seek(body, had) : null;
      if (j) { found(); started(tool, j, body); await second(j.id); return; }
      if (lost) lose(tool, gk, body, had); else if (!e.auth) found();   // un no del server vuol dire che con quella chiave non era partito niente
      if (e.auth) { openAuth('login', '#' + tool); return; }   // la sessione è scaduta: il testo resta, si rientra e si riprende
      if (e.code === 'consent' && Array.isArray(d.missing) && d.missing.length) {
        s.sending = false; note('go', tool);
        if (await askConsent(d.missing)) { s.sending = true; note('go', tool); return run(); }
        return;
      }
      if (e.code === 'price_changed' && d.credits) { s.q = { ...s.q, credits: Number(d.credits), enough: s.q.balance >= Number(d.credits) }; s.last = { m: m.id, cr: Number(d.credits) }; toast(G.errMsg(e)); return; }
      if (e.code === 'credits') {   // il saldo è sceso nel frattempo: si rilegge, poi si apre su quello che basta
        s.q = null; requote(tool);
        await refresh();
        openPlans({ need: Math.max(1, q.credits * n - (D.acct ? D.acct.balance : 0)), model: countOn(tool) });
        return;
      }
      if (e.code === 'plan') { unlock(tool, d.minPlan).act(); return; }
      // chi non ha un piano ha finito le immagini di oggi: glielo si dice, e i piani si aprono da soli
      if (['free_full', 'rate_day'].includes(e.code) && !isPaid()) { toast(G.errMsg(e)); unlock(tool, 'starter').act(); return; }
      if (e.code === 'input_gone') { dropGone(tool, goKey(tool)); toast(G.errMsg(e)); return; }
      if (e.code === 'paused_user') { setPause({ until: d.until, asked: !!d.asked }); openPause(); return; }
      if (e.code === 'prompt_blocked' && d.until) setPause({ until: d.until, asked: false });
      if (e.code === 'declare_faces') { if (s.q) s.q = { ...s.q, faces: true }; f.rights = false; }
      if (e.code === 'busy') loadJobs();   // può essercene uno partito da un altro dispositivo: quando finisce lo si sa
      const msg = lost ? t('tr.e.lost') : G.errMsg(e);
      s.goErr = { key: goKey(tool), msg, code: e.code || '' };
      toast(msg);
    }
  };
  try { await run(); } finally { s.sending = false; note('go', tool); relook(); }
}
function started(tool, job, body) {
  known(job.id);
  // i file adesso sono del lavoro: il modulo si svuota (il testo resta), la casella si rispunta a ogni video.
  // Le foto di riferimento restano: servono anche al prossimo video (fino a 24 ore dal caricamento)
  const rec = jobsRec();
  const f = form(tool);
  rec[job.id] = { tool, model: body.model, params: body.params, prompt: f.prompt.trim(), look: { ...f.look }, lookC: { ...f.lookC }, inputs: body.inputs, at: Date.now() };
  store.set('localStorage', LJ, rec);
  trSlots(f).forEach(dropSlot);
  f.video = null; f.image = null; f.refs = []; f.rights = false;
  qOf(tool).q = null;
  saveForms();
  V.open = [{ ...job, mode: job.mode || body.mode, model: job.model || body.model, prompt: job.prompt || body.prompt }, ...V.open.filter((j) => j.id !== job.id)];
  refresh();   // il lavoro compare subito nella colonna a destra: niente avviso
  changed(tool);
  note('list');
  poll();
}

// avvisi da confermare una volta (regole su video, persone e contenuti AI): si registrano in ai_consents
function askConsent(missingList) {
  return new Promise((resolve) => {
    const m = openModal('trm');
    if (!m) { resolve(false); return; }
    let done = false;
    const end = (v) => { if (done) return; done = true; obs.disconnect(); resolve(v); };
    const obs = new MutationObserver(() => { if (m.hidden) end(false); });
    obs.observe(m, { attributes: true, attributeFilter: ['hidden'] });
    // Video, Foto e audio chiedono l'avviso generale sui contenuti AI; Trasforma le sue quattro regole
    const genOnly = missingList.every((v) => String(v).startsWith('studio-gen'));
    // foto di riferimento: le regole sulle persone vere senza quelle sul video di partenza (Trasforma)
    const people = !genOnly && !missingList.some((v) => String(v).startsWith('studio-video'));
    $('#trm-t').textContent = t('tr.cons.t');
    $('#trm-s').textContent = t(genOnly ? 'tr.cons.g.s' : people ? 's.cons.r.s' : 'tr.cons.s');
    const ok = el('button', { class: 'pw-go', type: 'button', 'data-focus': '' }, t('tr.cons.ok'));
    ok.addEventListener('click', async () => {
      ok.disabled = true;
      try { await G.consent(missingList); end(true); closeModal('trm'); } catch (e) { ok.disabled = false; toast(G.errMsg(e)); }
    });
    const rules = genOnly ? ['tr.cons.g.1', 'tr.cons.g.2', 'tr.cons.g.3'] : people ? ['s.cons.r.1', 's.cons.r.2', 's.cons.r.3'] : ['tr.cons.1', 'tr.cons.2', 'tr.cons.3', 'tr.cons.4'];
    $('#trm-b').replaceChildren(
      el('ul', { class: 'tr-rules' }, ...rules.map((k) => el('li', null, el('span', { class: 'tr-ri', html: svg(ICON.check, 13, 3) }), el('span', null, t(k))))),
      el('p', { class: 'tr-legal' }, ...legal()),
      ok,
      el('button', { class: 'pw-link', type: 'button', 'data-close': '' }, t('tr.cancel')));
    setTimeout(() => ok.focus(), 40);
  });
}
function legal() {
  const out = [];
  t('auth.legal').split(/(\{terms\}|\{privacy\})/).forEach((p) => {
    if (p === '{terms}') out.push(el('a', { href: CFG.links.terms, target: '_blank', rel: 'noopener' }, t('auth.terms')));
    else if (p === '{privacy}') out.push(el('a', { href: CFG.links.privacy, target: '_blank', rel: 'noopener' }, t('auth.privacy')));
    else if (p) out.push(p);
  });
  return out;
}

// ------------------------------------------------------------ lavori e risultati
export const kindOf = (x) => x.kind || KIND_OF[x.mode] || KIND_OF[((mById(x.model) || {}).modes || [])[0]] || 'video';
export function toolOfItem(x) {
  if (x.mode && MODE_TOOL[x.mode]) return MODE_TOOL[x.mode];
  const fixed = IDS.find((k) => TOOLS[k].models && TOOLS[k].models.includes(x.model));
  if (fixed) return fixed;
  const m = mById(x.model);
  return (m && IDS.find((k) => isText(k) && m.modes && m.modes.includes(TOOLS[k].mode))) || 'crea';
}
// quiet: si rinnova l'elenco senza togliere quello che si vede (vedi freshLib)
export async function loadLib(first, quiet) {
  if (!D.user || V.lib === 'busy') return;
  const who = D.user.id;
  V.lib = 'busy';
  if (!quiet) note('list');
  try {
    const before = !first && V.assets.length ? V.assets[V.assets.length - 1].created : null;
    const r = await G.library({ act: 'list', ...(before ? { before } : {}) });
    if (!D.user || D.user.id !== who) return;
    const items = Array.isArray(r.items) ? r.items : [];
    V.assets = first ? items : V.assets.concat(items.filter((a) => !V.assets.some((b) => b.id === a.id)));
    V.more = !!r.more;
    V.lib = 'ok';
    V.libFor = who;
    if (first) V.libAt = Date.now();
  } catch (e) {
    if (!D.user || D.user.id !== who) return;
    if (!first) { V.lib = 'ok'; if (!quiet) toast(t('tr.res.err')); }   // «Carica altri» non riuscito: quello che c'è resta e si può riprovare
    else { V.lib = 'err'; V.libBad = Date.now(); }
  }
  note('list');
  if (first && !quiet) loadJobs();
}
// I link dei file della libreria li firma gen e valgono un'ora: con la pagina aperta più a lungo foto e video restavano neri
// finché non si ricaricava. Si chiede di nuovo l'elenco (con le stesse pagine già aperte) dopo 45 minuti, quando si torna
// sulla scheda del browser, ogni 5 minuti con la pagina in vista, e subito se un file firmato non si carica.
const LIB_TTL = 45 * 60e3;
export async function freshLib(force) {
  if (!D.user || V.lib === 'busy' || V.libFor !== D.user.id || !V.libAt) return;
  const age = Date.now() - V.libAt;
  if (force ? age < 5 * 60e3 : age < LIB_TTL) return;   // un file che non va con link appena firmati non è un link scaduto
  if (Date.now() - V.libTry < 20e3) return;
  V.libTry = Date.now();
  const had = V.assets.length;
  await loadLib(true, true);
  for (let k = 0; k < 3 && V.lib === 'ok' && V.more && V.assets.length < had; k++) await loadLib(false, true);
}
document.addEventListener('error', (e) => {
  const x = e.target, src = x && (x.tagName === 'IMG' || x.tagName === 'VIDEO') ? String(x.currentSrc || x.src || '') : '';
  if (!CFG.sb || !src.startsWith(CFG.sb + '/storage/v1/object/sign/')) return;
  freshLib(true);
  freshSlot(src.split('#')[0]);
}, true);
// lo stesso per i file del modulo: quelli ripresi dopo una ricarica hanno un link che dura un'ora, il file 24. Una volta ogni 5 minuti per file
async function freshSlot(src) {
  for (const tool of Object.keys(F)) {
    for (const s of slotsOf(F[tool])) {
      if (s.url !== src || s.status !== 'ready' || Date.now() - (s.asked || 0) < 5 * 60e3) continue;
      s.asked = Date.now();
      try {
        const i = (await G.getInput(s.id)).input || {};
        if (i.url && alive(tool, s)) { s.url = i.url; note('slots', tool); }
      } catch (err) { /* resta com'è */ }
    }
  }
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') freshLib(false); });
setInterval(() => { if (document.visibilityState === 'visible') freshLib(false); }, 5 * 60e3);
async function loadJobs() {
  if (!D.user) return;
  const who = D.user.id, seen = () => { if (D.user && D.user.id === who) V.jobsFor = who; };   // jobsFor: l'elenco dei lavori è completo (vedi ghost in stage.js)
  const late = setTimeout(() => { seen(); note('list'); }, 1500);   // se tardano, intanto si vede la Libreria
  let ok = false;
  try {
    const r = await G.jobs(), open = Array.isArray(r.open) ? r.open : [];
    if (!D.user || D.user.id !== who) { clearTimeout(late); return; }
    // uno che era in corso e nell'elenco non c'è più è finito: resta finché il giro dei 4 secondi non dice com'è andata, se no nessuno avvisa
    const ended = V.open.filter((x) => !open.some((y) => y.id === x.id));
    V.open = open.concat(ended);
    V.max = Number(r.max) || 2;
    V.failed = (Array.isArray(r.recent) ? r.recent : []).filter((x) => !ended.some((y) => y.id === x.id));
    ok = true;
  } catch (e) { /* resta quello che c'era */ }
  clearTimeout(late);
  seen();
  note('list');
  poll();
  return ok;
}
// un lavoro è finito e c'è di nuovo posto: «al massimo N insieme» non vale più
function freed() {
  for (const s of Object.values(Q)) if (s.goErr && s.goErr.code === 'busy') s.goErr = null;
  note('go');
}
// ogni 4 secondi, finché c'è un lavoro in corso (anche fuori dalla pagina dello strumento: l'avviso arriva nella campanella)
function poll() {
  clearTimeout(V.pollT);
  V.pollT = 0;
  if (!V.open.length) return;
  V.pollT = setTimeout(async () => {
    V.pollT = 0;
    if (document.visibilityState === 'visible' && D.user) {
      let any = false;
      const was = V.open.length;
      for (const j of V.open.slice()) {
        let r;
        try { r = await G.status(j.id); } catch (e) { if (e.code === 'job') { V.open = V.open.filter((x) => x.id !== j.id); any = true; } continue; }
        const nj = { ...j, ...(r.job || {}) };
        if (nj.status === 'done') {
          V.open = V.open.filter((x) => x.id !== j.id);
          if (r.asset) V.assets = [{ job: j.id, ...r.asset }, ...V.assets.filter((a) => a.id !== r.asset.id)];
          emit('done', { job: nj, asset: r.asset || null });
          askAfterGen(nj.id || j.id);
          any = true;
        } else if (nj.status === 'failed' || nj.status === 'cancelled') {
          V.open = V.open.filter((x) => x.id !== j.id);
          V.failed = [nj, ...V.failed.filter((x) => x.id !== j.id)];
          emit('failed', { job: nj });
          refresh();
          any = true;
        } else {
          if (nj.status !== j.status || nj.queue !== j.queue) any = true;
          V.open = V.open.map((x) => (x.id === j.id ? nj : x));
        }
      }
      if (any) note('list');
      if (V.open.length < was) freed();
    }
    poll();
  }, 4000);
}
export async function download(id, b) {
  const wake = pause(b);
  try {
    const r = await G.library({ act: 'url', asset: id });
    if (r.url && String(r.url).startsWith(CFG.sb + '/storage/v1/')) {
      const a = el('a', { href: r.url, rel: 'noopener' });
      document.body.append(a); a.click(); a.remove();
    }
  } catch (e) { toast(G.errMsg(e)); }
  wake();
}
export async function cancelJob(id, b) {
  const wake = pause(b);
  try {
    const r = await G.cancel(id);
    V.open = V.open.filter((x) => x.id !== id);
    if (r.job) V.failed = [r.job, ...V.failed.filter((x) => x.id !== id)];
    toast(t('tr.job.cancelled'));
    refresh();
    freed();
  } catch (e) { toast(G.errMsg(e)); wake(); }
  note('list');
}
export function hideFailed(id) {
  const h = hidden();
  if (!h.includes(id)) h.push(id);
  store.set('localStorage', HID, h);
  note('list');
}
// i file di un lavoro partito da qui: con le foto di riferimento sono { chars, photos, scene }
const insOf = (rec) => { const i = rec.inputs || {}; return Array.isArray(i.chars) || Array.isArray(i.scene) ? { cast: i } : i; };
// «Rifai»: il modulo torna com'era per quel lavoro (raw = il risultato in Libreria). Nel browser da cui è partito si sa tutto per 24 ore: testo e Aspetto
// separati, e le foto di riferimento, che si rimettono se ci sono ancora. Altrimenti lo si dice: senza le sue foto uscirebbe un'altra persona
export async function remake(tool, raw) {
  const f = form(tool), rec = jobsRec()[raw.job] || {}, ins = insOf(rec), refs = !!ins.cast;
  slotsOf(f).forEach(dropSlot);
  Object.assign(f, { model: raw.model || f.model, params: { ...(raw.params || {}) }, prompt: String(rec.prompt || raw.prompt || f.prompt), look: rec.look || {}, lookC: rec.lookC || {}, rights: false, cast: [], gone: [] });
  V.restored[tool] = true;
  const back = refs ? putBack(tool, { cast: ins.cast }) : 0;
  changed(tool);
  if (refs ? await back : raw.share && raw.share.locked) toast(t('s.cast.again'));
}
// «Riprova con gli stessi file»: i file di un lavoro non riuscito restano pronti fino a 24 ore
export async function restoreJob(id, go) {
  const rec = jobsRec()[id];
  if (!rec || !TOOLS[rec.tool]) return;
  const f = form(rec.tool);
  slotsOf(f).forEach(dropSlot);
  Object.assign(f, { model: rec.model || '', params: rec.params || {}, prompt: rec.prompt || '', look: rec.look || {}, lookC: rec.lookC || {}, video: null, image: null, refs: [], rights: false, cast: [], gone: [] });
  V.restored[rec.tool] = true;
  const back = putBack(rec.tool, insOf(rec));
  go(rec.tool);
  if (await back) toast(t('tr.e.input_gone'));
  saveForms();
}

// ------------------------------------------------------------ pausa dopo i tentativi bloccati
export function pauseOn() {
  const p = V.pause;
  return p && Date.parse(p.until) > Date.now() ? p : null;
}
function setPause(p) {
  clearTimeout(V.pzT);
  V.pause = p && p.until && Date.parse(p.until) > Date.now() ? { until: p.until, asked: !!p.asked } : null;
  // alla fine della pausa il pulsante torna da solo (setTimeout regge al massimo circa 24 giorni)
  if (V.pause) V.pzT = setTimeout(() => { V.pause = null; note('go'); }, Math.min(Date.parse(V.pause.until) - Date.now() + 1000, 2e9));
  note('go');
}
// «fino alle 18:30», «fino a domani alle 9:00», oltre: con la data
function pzWhen(iso) {
  const at = new Date(iso), now = new Date();
  const time = dfmt(iso, { hour: '2-digit', minute: '2-digit' });
  const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((day(at) - day(now)) / 864e5);
  if (diff <= 0) return t('tr.go.pz0', { time });
  if (diff === 1) return t('tr.go.pz1', { time });
  return t('tr.go.pzd', { date: dayHour(iso) });
}
export function openPause() {
  const m = openModal('trm');
  if (!m) return;
  $('#trm-t').textContent = t('tr.pz.t');
  const body = $('#trm-b');
  const closeBtn = (main) => el('button', { class: main ? 'pw-go' : 'pw-link', type: 'button', 'data-close': '', ...(main ? { 'data-focus': '' } : {}) }, t('tr.pz.ok'));
  const end = (key) => { $('#trm-s').textContent = t(key); body.replaceChildren(closeBtn(true)); };
  const pz = pauseOn();
  if (!pz) { end('tr.pz.over'); return; }
  $('#trm-s').textContent = t('tr.pz.s');
  const why = [];
  t('tr.pz.why').split(/(\{terms\})/).forEach((x) => {
    if (x === '{terms}') why.push(el('a', { href: CFG.links.terms + '#studio', target: '_blank', rel: 'noopener' }, t('auth.terms')));
    else if (x) why.push(x);
  });
  const head = el('p', { class: 'tr-pz-when' }, pzWhen(pz.until));
  const lg = el('p', { class: 'tr-legal' }, ...why);
  if (pz.asked) { body.replaceChildren(head, el('p', { class: 'tr-pz-msg' }, t('tr.pz.asked')), lg, closeBtn(true)); return; }
  const nt = el('textarea', { class: 'tr-ta', rows: '3', maxlength: '500', placeholder: t('tr.pz.note'), 'aria-label': t('tr.pz.note') });
  const ask = el('button', { class: 'pw-go', type: 'button', 'data-focus': '' }, t('tr.pz.ask'));
  ask.addEventListener('click', async () => {
    ask.disabled = true;
    try {
      const r = await G.appeal(nt.value.trim());
      if (!r || !r.paused) { setPause(null); end('tr.pz.over'); return; }
      setPause({ until: pz.until, asked: true });
      end(r.already ? 'tr.pz.asked' : 'tr.pz.sent');
    } catch (e) { ask.disabled = false; toast(G.errMsg(e)); }
  });
  body.replaceChildren(head, lg, nt, ask, closeBtn(false));
}

// segnala un risultato (persona vera, personaggio noto, minore, contenuto): lo guarda il team
export function openReport(id) {
  const m = openModal('trm');
  if (!m) return;
  $('#trm-t').textContent = t('tr.rep.t');
  $('#trm-s').textContent = t('tr.rep.s');
  const reasons = ['persona_reale', 'personaggio_pubblico', 'minore', 'contenuto', 'altro'];
  let reason = '';
  const send = el('button', { class: 'pw-go', type: 'button', disabled: true }, t('tr.rep.send'));
  const nt = el('textarea', { class: 'tr-ta', rows: '3', maxlength: '500', placeholder: t('tr.rep.note'), 'aria-label': t('tr.rep.note') });
  const list = el('div', { class: 'tr-reasons', role: 'radiogroup', 'aria-label': t('tr.rep.t') }, ...reasons.map((r) => {
    const inp = el('input', { type: 'radio', name: 'tr-rep', value: r, id: 'tr-r-' + r, ...(r === reasons[0] ? { 'data-focus': '' } : {}) });
    inp.addEventListener('change', () => { reason = r; send.disabled = false; });
    return el('label', { class: 'tr-reason', for: 'tr-r-' + r }, inp, el('span', null, t('tr.rep.' + r)));
  }));
  send.addEventListener('click', async () => {
    if (!reason) return;
    send.disabled = true;
    try { await G.library({ act: 'report', asset: id, reason, note: nt.value.trim() }); closeModal('trm'); toast(t('tr.rep.done')); } catch (e) { send.disabled = false; toast(G.errMsg(e)); }
  });
  $('#trm-b').replaceChildren(list, nt, send, el('button', { class: 'pw-link', type: 'button', 'data-close': '' }, t('tr.cancel')));
}
export function confirmDel(id, after) {
  confirmBox({ title: t('s.del.q'), text: t('tr.del.s'), ok: t('tr.del.ok'), danger: true, onOk: async () => {
    try {
      await G.library({ act: 'del', asset: id });
      V.assets = V.assets.filter((a) => a.id !== id);
      closeModal('trm');
      toast(t('s.del.done'));
      note('list');
      if (after) after();
    } catch (e) { toast(G.errMsg(e)); throw e; }
  } });
}
