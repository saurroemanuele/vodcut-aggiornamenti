// NoonFrame Studio · Video: Crea video (dal testo) e Trasforma (Muovi come nel video, Sostituisci persone, Modifica il video);
// Foto e audio (16 dic): Crea foto, Voce (anche dialoghi a due voci), Musica, Effetti sonori, tutti da un testo.
// Rifatta il 13 dic sullo schema di Higgsfield: pannello corto a sinistra (immagine dello strumento, file in riquadri numerati,
// modello in una riga, impostazioni a chip, Genera col prezzo) e a destra "Come funziona" in tre passi finché non hai video,
// poi i tuoi video. Pochissimo testo: limiti e formati si dicono solo quando un file non va.
// Flusso: carichi i file (link firmato dal server, solo nel nostro storage) → il nostro server li pulisce e li controlla →
// preventivo del server → due caselle da spuntare → parte. Lavori in corso e video pronti stanno nella colonna dei risultati,
// anche dopo una ricarica della pagina. Il prezzo mostrato è sempre quello del server.
import { t, hasT, $, $$, el, nfmt, dfmt, toast, svg, ICON, CFG, reducedMotion, saveData } from './core.js';
import { signedIn } from './session.js';
import { D, refresh, upPlan } from './data.js';
import { openModal, closeModal, openAuth, openPlans } from './modals.js';
import * as G from './gen.js';
import { askAfterGen } from './feedback.js';

// Crea video, Foto e audio: tutti i modelli che il server dà per quel modo (models: null); Trasforma: i modelli di ogni strumento.
// kind = che cosa esce (decide come si mostra il risultato e quali risultati si vedono a destra)
export const TOOLS = {
  crea: { mode: 't2v', k: 't2v', models: null, tab: 'crea', kind: 'video' },
  muovi: { mode: 'motion', k: 'motion', models: ['kling-mc-3', 'kling-mc-26'], tab: 'tr', kind: 'video' },
  sostituisci: { mode: 'recast', k: 'recast', models: ['recast'], tab: 'tr', kind: 'video' },
  modifica: { mode: 'v2v', k: 'v2v', models: ['kling-o1-edit', 'grok-edit'], tab: 'tr', kind: 'video' },
  foto: { mode: 't2i', k: 't2i', models: null, tab: 'foto', kind: 'image' },
  voce: { mode: 'tts', k: 'tts', models: null, tab: 'audio', kind: 'audio' },
  musica: { mode: 'music', k: 'music', models: null, tab: 'audio', kind: 'audio' },
  suoni: { mode: 'sfx', k: 'sfx', models: null, tab: 'audio', kind: 'audio' },
};
const IDS = Object.keys(TOOLS);
const TR_IDS = IDS.filter((x) => TOOLS[x].tab === 'tr');
const isGen = (tool = cur) => !!tool && TOOLS[tool].mode === 't2v';
// strumenti che partono solo da un testo (niente file, niente caselle da spuntare)
const isText = (tool = cur) => !!tool && !TOOLS[tool].models;
// che cosa esce da un lavoro, dal suo modo (come MODE_KIND di gen)
const KIND_OF = { t2v: 'video', i2v: 'video', r2v: 'video', motion: 'video', recast: 'video', v2v: 'video', t2i: 'image', i2i: 'image', tts: 'audio', music: 'audio', sfx: 'audio', sts: 'audio', dub: 'audio', iso: 'audio' };
const kindOf = (x) => x.kind || KIND_OF[x.mode] || 'video';
export const hashOf = (tool) => '#' + (tool === 'crea' ? 'video' : tool || 'video');
const toolOf = (modelId) => {
  const fixed = IDS.find((x) => TOOLS[x].models && TOOLS[x].models.includes(modelId));
  if (fixed) return fixed;
  const m = mById(modelId);
  return (m && IDS.find((x) => isText(x) && m.modes && m.modes.includes(TOOLS[x].mode))) || '';
};
const DL_IC = 'M12 4.5v11M7.5 11l4.5 4.5 4.5-4.5M5 19.5h14';
const ic = (d, size) => el('span', { class: 'pi-ic', html: svg(d, size || 18) });
const RESERVED = new Set(['input', 'prompt', 'fal', 'label']);
const VID_IC = 'M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5zM10 9.2v5.6l4.8-2.8z';
// icone delle impostazioni (chip)
const PIC = {
  duration: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 7.5V12l3 2',
  resolution: 'M7.5 4.5h9l3.5 5L12 19.5 4 9.5zM4 9.5h16M9.5 4.5 12 19.5l2.5-15',
  audio: 'M4.5 9.5h3l4.5-4v13l-4.5-4h-3zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11',
  keep_audio: 'M4.5 9.5h3l4.5-4v13l-4.5-4h-3zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11',
  orientation: 'M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3',
  voice: 'M12 3.5a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0v-5a3 3 0 0 0-3-3zM6 11a6 6 0 0 0 12 0M12 17v3.5',
  voice_b: 'M9 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM4 19a5 5 0 0 1 10 0M16.5 10.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM15.5 14.2a4.5 4.5 0 0 1 5 4.8',
  instrumental: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  dot: 'M12 12h.01',
};
// icona grande dei risultati audio e della colonna vuota
const WAVE_IC = 'M3.5 12h2M7.5 8v8M11.5 5v14M15.5 9v6M19.5 11v2';
const MEDIA = '/studio/media/';
// le quattro schede in cima al pannello: video (Crea e Trasforma) oppure foto e audio
const GROUPS = { video: ['crea', 'muovi', 'sostituisci', 'modifica'], media: ['foto', 'voce', 'musica', 'suoni'] };
const tabsOf = (tool) => (TOOLS[tool] && TOOLS[tool].kind !== 'video' ? GROUPS.media : GROUPS.video);
const actOf = (tool) => (tool === 'crea' ? 'video' : 'tr-' + tool);
// immagine del riquadro del modello (una per modello, nell'ordine della lista): video che gira se c'è, se no la foto ferma
const MIMG = { crea: ['hw-drago', 'hw-eroe', 'hw-auto', 'hw-samurai'], muovi: ['creator', 'hw-eroe'], sostituisci: ['hw-samurai', 'creator'], modifica: ['hw-auto', 'hw-drago'],
  foto: ['m-ritratto', 'm-medusa', 'm-astronauta', 'm-tokyo', 'm-scarpa', 'm-montagne'], voce: ['m-onde'], musica: ['m-gocce'], suoni: ['m-montagne'] };
const HAS_VID = new Set(['hw-drago', 'hw-eroe', 'hw-auto', 'hw-samurai', 'creator', 'contest', 'n-discord']);
// i file da caricare, nell'ordine dei riquadri numerati (Muovi: prima chi si muove, poi i movimenti)
const SLOTS = { crea: [], muovi: ['image', 'video'], sostituisci: ['video', 'refs'], modifica: ['video', 'refs'], foto: [], voce: [], musica: [], suoni: [] };
// Crea video: stile, camera, luce e colore. Si aggiungono alla frase in inglese (i modelli la capiscono meglio); "Auto" = niente
const LOOK = {
  style: { img: 'm-medusa', v: { cinema: 'cinematic film look', real: 'photorealistic', anim: '3D animation style', anime: 'anime style' } },
  camera: { img: 'm-montagne', v: { fixed: 'static camera', track: 'smooth tracking shot', drone: 'aerial drone shot', push: 'slow push-in' } },
  light: { img: 'm-gocce', v: { day: 'natural daylight', golden: 'golden hour light', night: 'moody night lighting', neon: 'neon lights' } },
  color: { img: 'm-onde', v: { warm: 'warm color grading', cool: 'cool color grading', vivid: 'vibrant saturated colors', bw: 'black and white' } },
};
// a destra: idee da provare (frase tr.ex.N, con il video che parte quando ci passi sopra) e la fila Trend (apre uno strumento)
const EX = [['hw-drago', 1], ['hw-samurai', 1], ['hw-auto', 1], ['hw-eroe', 1], ['m-medusa', 0], ['m-astronauta', 0], ['m-tokyo', 0], ['contest', 1]];
const TREND = [['creator', 1, 'muovi'], ['hw-samurai', 1, 'sostituisci'], ['hw-auto', 1, 'modifica'], ['n-discord', 1, 'clip'], ['hw-drago', 1, 'ex:1'], ['m-medusa', 0, 'ex:5']];
// cosa è aperto nel pannello: elenco dei modelli, opzioni di una chip o di una tessera, frase facoltativa
const U = { mOpen: false, chip: '', look: '' };
// video che gira da solo e senza audio (con "meno movimento" o "risparmio dati" resta l'immagine ferma)
function loopVid(name, cls) {
  const v = el('video', { class: cls, poster: MEDIA + name + '.jpg', playsinline: true, loop: true, preload: 'none', 'aria-hidden': 'true', tabindex: '-1' });
  v.muted = true;
  if (!reducedMotion() && !saveData()) { v.autoplay = true; v.preload = 'auto'; v.src = MEDIA + name + '.mp4'; }
  return v;
}
function cardPic(name, cls) {
  return HAS_VID.has(name) ? loopVid(name, cls) : el('img', { class: cls, src: MEDIA + name + '.jpg', alt: '', decoding: 'async' });
}

let GO = () => {};   // navigazione: la decide app.js
// un solo gestore per la vista: clic sui comandi (data-tr) e file trascinati sui riquadri di caricamento
export function initTr(go) {
  GO = go;
  const box = $('#trw');
  if (!box) return;
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tr]');
    if (!b || b.disabled || !box.contains(b)) return;
    e.preventDefault();
    trAct(b.dataset.tr, b);
  });
  // idee e trend: il video parte quando ci passi sopra (con "meno movimento" o "risparmio dati" resta l'immagine)
  box.addEventListener('pointerover', (e) => {
    const c = e.target.closest('[data-vid]');
    if (!c || c.querySelector('video') || reducedMotion() || saveData()) return;
    const v = el('video', { class: 'as-cm', src: MEDIA + c.dataset.vid + '.mp4', playsinline: true, loop: true, autoplay: true, 'aria-hidden': 'true', tabindex: '-1' });
    v.muted = true;
    c.querySelector('.as-cm').after(v);
    c.addEventListener('pointerleave', () => v.remove(), { once: true });
  });
  box.addEventListener('dragover', (e) => { const z = e.target.closest('[data-slot]'); if (!z) return; e.preventDefault(); z.classList.add('over'); });
  box.addEventListener('dragleave', (e) => { const z = e.target.closest('[data-slot]'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('over'); });
  box.addEventListener('drop', (e) => {
    const z = e.target.closest('[data-slot]');
    if (!z) return;
    e.preventDefault();
    z.classList.remove('over');
    const fl = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
    if (fl.length) addFiles(z.dataset.slot, fl);
  });
}

// ------------------------------------------------------------ stato
const V = {
  models: null, mFor: '', mErr: null, mBusy: false,
  q: null, qFor: '', qErr: null, qBusy: false, qSeq: 0, qT: 0,
  busy: false, goErr: null, open: [], failed: [], assets: [], more: false, lib: 'idle', libFor: '', pollT: 0, restored: {},
  pause: null, pzFor: '', pzT: 0,   // pausa dopo i tentativi bloccati: { until, asked } finché dura
};
const F = {};   // un modulo per strumento: modello, parametri, testo, file, caselle
let cur = null; // strumento aperto (null = vista chiusa)
let built = '';
let UID = 0;

function form(id) {
  if (!F[id]) F[id] = { model: '', params: {}, prompt: '', look: {}, video: null, image: null, refs: [], dec: { rights: false, faces: false } };
  return F[id];
}

// ------------------------------------------------------------ memoria: modulo (sessione) e lavori partiti (24 ore, per "Riprova")
const SS = 'nf.tr.form', LJ = 'nf.tr.jobs', HID = 'nf.tr.hide';
const store = {
  get(s, k) { try { return JSON.parse(s.getItem(k) || 'null'); } catch (e) { return null; } },
  set(s, k, v) { try { s.setItem(k, JSON.stringify(v)); } catch (e) { /* modalità privata: pazienza */ } },
};
function saveForms() {
  const out = {};
  for (const id of IDS) {
    const f = F[id];
    if (!f) continue;
    const rid = (s) => (s && s.status === 'ready' && s.id ? s.id : null);
    out[id] = { model: f.model, params: f.params, prompt: f.prompt, look: f.look, video: rid(f.video), image: rid(f.image), refs: f.refs.map(rid).filter(Boolean) };
  }
  store.set(sessionStorage, SS, { u: D.user ? D.user.id : '', f: out });
}
function jobsRec() {
  const r = store.get(localStorage, LJ);
  const ok = r && typeof r === 'object' && !Array.isArray(r) ? r : {};
  const now = Date.now();
  for (const k of Object.keys(ok)) if (!ok[k] || now - Number(ok[k].at || 0) > 24 * 3600e3) delete ok[k];
  return ok;
}
function hidden() { const h = store.get(localStorage, HID); return Array.isArray(h) ? h.slice(-50) : []; }

// ------------------------------------------------------------ vista
export function showTr(tool) {
  cur = TOOLS[tool] ? tool : 'crea';
  built = '';
  paintTr();
}
export function hideTr() { cur = null; built = ''; clearTimeout(V.pollT); V.pollT = 0; }
export function trTitle() { return cur ? t('tr.' + TOOLS[cur].k + '.t') : t('tr.t2v.t'); }

// accesso o uscita: si riparte da zero (niente file o lavori di un altro account)
export function resetTr() {
  for (const id of IDS) if (F[id]) { slotsOf(F[id]).forEach(dropSlot); delete F[id]; }
  Object.assign(V, { models: null, mFor: '', mErr: null, q: null, qFor: '', qErr: null, open: [], failed: [], assets: [], more: false, lib: 'idle', libFor: '', restored: {} });
  G.forgetModels();
  built = '';
}

export function paintTr() {
  const box = $('#trw');
  if (!box || cur === null || box.closest('.view').hidden) return;
  const key = cur + '|' + (D.user ? D.user.id : '');
  if (built !== key) { built = key; build(box); load(); }
  update();
}

function load() {
  const who = D.user ? D.user.id : '';
  if ((!V.models || V.mFor !== who) && !V.mBusy) {
    V.mBusy = true;
    G.models().then((list) => { V.models = list; V.mFor = who; V.mErr = null; })
      .catch((e) => { V.mErr = e; })
      .finally(() => { V.mBusy = false; if (cur && D.user) restoreForm(cur); update(); requote(); });
  } else if (cur && D.user) { restoreForm(cur); requote(); }   // cambio di strumento coi modelli già arrivati: il prezzo si chiede subito
  if (D.user && (V.libFor !== who || V.lib === 'err')) loadLib(true);
  else if (D.user) loadJobs();
  if (D.user && V.pzFor !== who) { V.pzFor = who; G.guard().then((r) => setPause(r && r.pause)).catch(() => { V.pzFor = ''; }); }
}

// ------------------------------------------------------------ modelli e regole del modello scelto
const mById = (id) => (V.models || []).find((m) => m.id === id) || null;
function toolModels(tool) {
  const mode = TOOLS[tool].mode;
  const list = TOOLS[tool].models ? TOOLS[tool].models.map(mById) : (V.models || []).filter((m) => !TR_IDS.some((x) => TOOLS[x].models.includes(m.id)));
  return list.filter((m) => m && m.modes && m.modes.includes(mode));
}
function model(tool = cur) {
  const ms = toolModels(tool);
  const f = form(tool);
  return ms.find((m) => m.id === f.model) || ms[0] || null;
}
function spec(tool = cur) { const m = model(tool); return (m && m.params && m.params[TOOLS[tool].mode]) || {}; }
const inSpec = (tool = cur) => spec(tool).input || {};
function maxSec(v, params) {
  if (!v) return 0;
  const by = v.max_s_by;
  if (by && by.values && params[by.param] != null && by.values[params[by.param]] != null) return Number(by.values[params[by.param]]);
  return Number(v.max_s || 0);
}
// limiti del video sommati su tutti i modelli dello strumento (per dire subito "troppo lungo" prima di caricare)
function looseLimits(tool) {
  let min = Infinity, max = 0;
  for (const m of toolModels(tool)) {
    const v = ((m.params || {})[TOOLS[tool].mode] || {}).input?.video;
    if (!v) continue;
    min = Math.min(min, Number(v.min_s || 0));
    max = Math.max(max, Number(v.max_s || 0), ...Object.values((v.max_s_by && v.max_s_by.values) || {}).map(Number));
  }
  return { min: Number.isFinite(min) ? min : 0, max: max || 60 };
}
// parametri del modello: scelte (values) e interruttori (default vero/falso)
function paramList(tool = cur) {
  const sp = spec(tool), out = [];
  for (const [k, s] of Object.entries(sp)) {
    if (RESERVED.has(k) || !s || typeof s !== 'object') continue;
    if (Array.isArray(s.values)) out.push({ k, values: s.values, def: s.default });
    else if (typeof s.default === 'boolean') out.push({ k, bool: true, def: s.default });
  }
  return out;
}
function params(tool = cur) {
  const f = form(tool), out = {};
  for (const p of paramList(tool)) {
    const v = f.params[p.k];
    out[p.k] = p.bool ? (typeof v === 'boolean' ? v : p.def) : (p.values.includes(v) ? v : p.def);
  }
  return out;
}
// credito al secondo per un video senza stacchi (Recast conta anche i secondi delle inquadrature)
function perSec(m) {
  const r = (m && m.rates) || {};
  return (Number(r.out_s) || 0) + (Number(r.billed_s) || 0) + (Number(r.in_s) || 0);
}
const refsSpec = (tool = cur) => inSpec(tool).refs || null;
const refsMax = (tool = cur) => Number((refsSpec(tool) || {}).max || 0);

// stato dello strumento per chi guarda: ospite, in arrivo, piano, in pausa
function gate(tool) {
  if (!D.user) return { kind: 'guest' };
  if (V.mErr && !V.models) return { kind: 'err' };
  if (!V.models) return { kind: 'wait' };
  const ms = toolModels(tool);
  if (!ms.length || ms.every((m) => m.soon)) return { kind: 'soon' };
  const m = tool ? model(tool) : ms[0];
  if (m && m.locked) return { kind: 'locked', plan: m.minPlan || 'starter' };
  if (tool && m && !m.ready) return { kind: 'paused' };
  return { kind: 'ok' };
}

// ------------------------------------------------------------ costruzione della pagina
// a sinistra il pannello: schede Crea video / Trasforma, i tre strumenti, il video dello strumento, i file (riquadri numerati),
// la frase, il modello in una riga, le impostazioni a chip, le due caselle e Genera. A destra "Come funziona" o i tuoi video
function build(box) {
  const k = TOOLS[cur].k, f = form(cur), gen = isGen(), text = isText();
  Object.assign(U, { mOpen: false, chip: '', look: '' });
  const fileIn = el('input', { type: 'file', id: 'tr-file', hidden: true, tabindex: '-1' });
  fileIn.addEventListener('change', () => { const n = fileIn.dataset.for; const fl = Array.from(fileIn.files || []); fileIn.value = ''; if (n && fl.length) addFiles(n, fl); });
  const ta = el('textarea', { id: 'tr-p', class: 'tr-ta', rows: text ? '8' : '2', placeholder: placeholder(), spellcheck: 'true', 'aria-labelledby': 'tr-plab' });
  ta.value = f.prompt || '';
  // la voce costa a caratteri: il prezzo si richiede quando il testo passa un migliaio
  ta.addEventListener('input', () => { form(cur).prompt = ta.value; paintCount(); if (byChars()) requote(); paintGo(); saveSoon(); });
  const slots = SLOTS[cur] || [];
  box.replaceChildren(el('div', { class: 'vw', 'data-tool': cur, 'data-kind': TOOLS[cur].kind, 'data-text': text ? '1' : null },
    el('aside', { class: 'vw-panel', 'aria-labelledby': 'vw-h' },
      el('nav', { class: 'as-tabs', 'aria-label': t(TOOLS[cur].kind === 'video' ? 'tr.title' : 'tr.media.t') }, ...tabsOf(cur).map((id) => el('a', { class: 'as-tab', href: hashOf(id), 'data-act': actOf(id), 'aria-current': id === cur ? 'page' : null },
        el('span', { class: 'as-dot', 'aria-hidden': 'true' }), t('tr.' + TOOLS[id].k + '.short')))),
      el('div', { class: 'vw-body', id: 'tr-form' },
        el('h1', { class: 'vw-h', id: 'vw-h' }, trTitle()),
        el('div', { class: 'as-mcard', id: 'tr-mcard' }),
        el('div', { class: 'tr-mlist', id: 'tr-mlist', role: 'radiogroup', 'aria-label': t('tr.model'), hidden: true }),
        el('div', { class: 'tr-ban', id: 'tr-ban', hidden: true }),
        fileIn,
        slots.length ? el('div', { class: 'tr-tiles', id: 'tr-tiles' }, ...slots.map((name, i) => tile(name, i + 1, t('tr.slot.' + k + '.' + name)))) : null,
        slots.length ? el('div', { class: 'tr-errs', id: 'tr-errs', role: 'alert', hidden: true }) : null,
        promptBox(ta),
        gen ? el('div', { class: 'as-looks', id: 'tr-look' }) : null,
        el('div', { class: 'tr-opts', id: 'tr-opts' }),
        el('p', { class: 'tr-note', id: 'tr-note', hidden: true })),
      el('div', { class: 'tr-gobar vw-go' },
        text ? null : el('div', { class: 'tr-dec', id: 'tr-dec' }, chk()),
        el('button', { class: 'tr-go', id: 'tr-go', type: 'button' }),
        el('p', { class: 'tr-gos', id: 'tr-gos' }),
        el('p', { class: 'tr-goe', id: 'tr-goe', role: 'alert' }))),
    el('section', { class: 'tr-side vw-res', 'aria-label': t(resKey()) },
      el('div', { class: 'as-sec', id: 'tr-mine', hidden: true },
        el('h2', { class: 'as-h2', id: 'tr-res-h', tabindex: '-1' }, t(resKey())),
        el('div', { class: 'tr-list', id: 'tr-list' })),
      el('div', { class: 'as-sec', id: 'tr-ideas' }))));
  $('#tr-go', box).addEventListener('click', go);
}
// testi che cambiano con quello che esce: "I tuoi video", "Le tue foto", "I tuoi audio"
const byKind = (base, kind = TOOLS[cur] ? TOOLS[cur].kind : 'video') => (kind === 'video' ? base : base + '.' + kind);
const resKey = () => byKind('tr.res');
// esempio dentro il campo del testo: i dialoghi ne hanno uno loro, con una battuta per riga
function placeholder() {
  if (!cur) return '';
  if (TOOLS[cur].mode === 'tts' && spec().voice_b) return t('tr.ph.dlg', { nl: '\n' });
  return t('tr.ph.' + TOOLS[cur].k);
}
// il modello scelto costa a caratteri (voci)
const byChars = (tool = cur) => { const m = tool ? model(tool) : null; return !!(m && m.rates && Number(m.rates.per_1k_chars) > 0); };

// la frase, sempre aperta: l'etichetta resta per i lettori di schermo, a vista c'è l'esempio
function promptBox(ta) {
  return el('div', { class: 'tr-step tr-pstep' },
    el('div', { class: 'tr-pin', id: 'tr-pin' },
      el('label', { class: 'tr-lab', for: 'tr-p' }, el('span', { id: 'tr-plab' }), el('span', { class: 'tr-cnt', id: 'tr-cnt' })),
      ta));
}

// riquadro di un file, con il numero del passo e il nome sotto
function tile(name, n, label) {
  return el('div', { class: 'tr-step tr-tile', 'data-step': name },
    el('div', { class: 'tr-slot', 'data-slot': name }),
    el('div', { class: 'tr-cap' }, el('b', { 'aria-hidden': 'true' }, String(n)), el('span', null, label)));
}

// una casella sola, accanto al pulsante: i diritti sui file e, se nei file si vedono persone, anche il loro permesso (stesse due dichiarazioni di prima)
function chk() {
  const box = el('input', { type: 'checkbox', id: 'tr-d-ok', class: 'tr-cb' });
  box.addEventListener('change', () => { const f = form(cur); f.dec.rights = box.checked; f.dec.faces = box.checked && needFaces(); $('#tr-dec').classList.remove('want'); paintGo(); });
  return el('label', { class: 'tr-chk', for: 'tr-d-ok' }, box, el('span', { class: 'tr-box', html: svg(ICON.check, 13, 3) }), el('span', { id: 'tr-d-txt' }));
}

// azioni dentro la vista (data-tr): non passano dalle azioni generali della pagina
function trAct(a, b) {
  const f = cur ? form(cur) : null;
  const uid = Number(b.dataset.uid || 0);
  const find = () => f && slotsOf(f).find((s) => s.uid === uid);
  switch (a) {
    case 'pick': pick(b.dataset.for); break;
    case 'x': { const s = find(); if (s) removeSlot(s); break; }
    case 'model': if (f) { f.model = b.dataset.id; U.mOpen = false; afterChange(); focusKey('mrow'); } break;
    case 'mopen': U.mOpen = !U.mOpen; U.chip = ''; U.look = ''; paintModel(); paintOpts(); paintLook(); break;
    case 'chip': U.chip = U.chip === b.dataset.k ? '' : b.dataset.k; U.mOpen = false; U.look = ''; paintModel(); paintOpts(); paintLook(); break;
    case 'look': U.look = U.look === b.dataset.k ? '' : b.dataset.k; U.chip = ''; U.mOpen = false; paintModel(); paintOpts(); paintLook(); break;
    case 'lookv': if (f) { const v = b.dataset.v; if (v === 'auto') delete f.look[b.dataset.k]; else f.look[b.dataset.k] = v; U.look = ''; paintLook(); saveSoon(); focusKey('l:' + b.dataset.k); } break;
    case 'idea': useIdea(Number(b.dataset.i)); break;
    case 'trend': { const to = b.dataset.to; if (to === 'clip') location.hash = '#clip'; else if (to.startsWith('ex:')) useIdea(Number(to.slice(3))); else GO(to); break; }
    case 'param': if (f) { f.params[b.dataset.k] = parseVal(b.dataset.v); U.chip = ''; afterChange(); focusKey('c:' + b.dataset.k); } break;
    case 'toggle': if (f) { const p = params(); f.params[b.dataset.k] = !p[b.dataset.k]; afterChange(); } break;
    case 'login': openAuth('login', hashOf(cur)); break;
    case 'plans': openPlans({ tab: 'plans', pick: b.dataset.plan || 'starter' }); break;
    case 'retry-models': V.mErr = null; load(); update(); break;
    case 'dl': download(b.dataset.id, b); break;
    case 'rep': openReport(b.dataset.id); break;
    case 'del': confirmDel(b.dataset.id); break;
    case 'cancel': cancelJob(b.dataset.id, b); break;
    case 'again': restoreJob(b.dataset.id); break;
    case 'hide': hideFailed(b.dataset.id); break;
    case 'more': loadLib(false); break;
    case 'lib-retry': loadLib(true); break;
    default: break;
  }
}
const parseVal = (v) => (v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? Number(v) : v);
function afterChange() { V.q = null; V.qErr = null; paintModel(); paintOpts(); paintSlots(); paintNote(); paintDec(); paintCount(); requote(); paintGo(); saveSoon(); }
// un'idea della galleria (anche dalla Home): si apre Crea video con quella frase, pronta da modificare
export function useIdea(i) {
  if (!EX[i - 1]) return;
  usePrompt(t('tr.ex.' + i));
}
// la frase scritta nel campo della Home: si apre Crea video con la frase, il prezzo e il pulsante veri
export function usePrompt(text) {
  const f = form('crea');
  if (text) f.prompt = String(text).slice(0, 2000);
  saveForms();
  const fill = () => {
    const ta = $('#tr-p');
    if (!ta) return;
    ta.value = f.prompt;
    paintCount(); paintGo();
    const p = $('.vw-panel');
    if (p && !matchMedia('(min-width: 1000px)').matches) p.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    ta.focus({ preventScroll: true });
  };
  if (cur === 'crea') fill(); else { GO('crea'); setTimeout(fill, 60); }
}
// file trascinati sul campo della Home: si apre lo strumento e ognuno va nel suo riquadro (video → video, foto → foto o riferimenti)
export function handoff(tool, files) {
  if (!TOOLS[tool] || TOOLS[tool].tab !== 'tr') return;
  GO(tool);
  setTimeout(() => {
    if (cur !== tool) return;
    const slots = SLOTS[tool];
    const vids = files.filter((x) => /^video\//.test(x.type || ''));
    const imgs = files.filter((x) => /^image\//.test(x.type || ''));
    if (vids.length && slots.includes('video')) addFiles('video', vids.slice(0, 1));
    if (imgs.length) addFiles(slots.includes('image') ? 'image' : 'refs', imgs);
  }, 80);
}
let saveT = 0;
function saveSoon() { clearTimeout(saveT); saveT = setTimeout(saveForms, 400); }

// ------------------------------------------------------------ disegno
function update() {
  if (cur === null) return;
  paintBan();
  paintModel();
  paintSlots();
  paintLook();
  paintOpts();
  paintNote();
  paintDec();
  paintCount();
  paintGo();
  paintList();
}

function paintBan() {
  const b = $('#tr-ban');
  if (!b) return;
  const g = gate(cur);
  const btn = (txt, act, extra) => el('button', { class: 'b3 b3-ac', type: 'button', 'data-tr': act, ...(extra || {}) }, txt);
  let kids = null;
  // ospite: niente riquadro, basta il pulsante in basso ("Accedi per iniziare")
  if (g.kind === 'err') kids = [el('span', null, t('tr.merr')), el('button', { class: 'b3 b3-dk', type: 'button', 'data-tr': 'retry-models' }, t('pay.retry'))];
  else if (g.kind === 'soon') kids = [el('span', null, t(isText() ? 'tr.soon.t2v' : 'tr.soon'))];
  else if (g.kind === 'locked') kids = [el('span', null, t('tr.locked', { plan: G.planName(g.plan) })), btn(t('tr.locked.cta', { plan: G.planName(g.plan) }), 'plans', { 'data-plan': g.plan })];
  else if (g.kind === 'paused') kids = [el('span', null, t('tr.e.paused'))];
  b.hidden = !kids;
  b.dataset.kind = g.kind;
  if (kids) b.replaceChildren(...kids);
}

// ---- file
const slotsOf = (f) => [f.video, f.image, ...f.refs].filter(Boolean);
// durata accettata dal modello scelto (una riga piccola dentro il riquadro vuoto del video)
function vidLimits() {
  const v = inSpec().video;
  return v ? { min: Number(v.min_s || 0), max: maxSec(v, params()) } : looseLimits(cur);
}
function paintSlots() {
  if (!cur) return;
  const f = form(cur);
  let shown = 0;
  for (const z of $$('[data-slot]')) {
    const name = z.dataset.slot;
    const stepEl = z.closest('[data-step]');
    // Modifica con Grok: niente foto di riferimento (il modello usa solo la frase)
    const off = name === 'refs' && !refsSpec();
    stepEl.hidden = off;
    if (off) continue;
    shown++;
    if (name === 'refs') paintRefs(z, f.refs);
    else paintOne(z, name, f[name]);
  }
  const tl = $('#tr-tiles');
  if (tl) tl.dataset.n = String(shown);
  // gli errori dei file stanno sotto i riquadri, in una riga sola per file
  const errs = $('#tr-errs');
  if (errs) {
    const bad = [f.video, f.image, ...(refsSpec() ? f.refs : [])].filter((s) => s && s.status === 'bad' && s.err);
    errs.hidden = !bad.length;
    errs.replaceChildren(...bad.map((s) => el('p', { class: 'tr-err' }, s.err)));
  }
}
function paintOne(z, name, s) {
  const lim = name === 'video' ? vidLimits() : null;
  const sig = s ? s.uid + ':' + s.status : 'empty' + (lim ? ':' + lim.min + '-' + lim.max : '');
  if (z.dataset.sig === sig) { if (s) progress(s); return; }
  z.dataset.sig = sig;
  if (!s) {
    const vid = name === 'video';
    z.replaceChildren(el('button', { class: 'tr-drop', type: 'button', 'data-tr': 'pick', 'data-for': name },
      el('span', { class: 'tr-di', html: svg(vid ? VID_IC : ICON.image, 26, 1.7) }),
      el('span', { class: 'tr-dt' }, t(vid ? 'tr.up.video' : 'tr.up.image')),
      vid && lim && lim.max ? el('span', { class: 'tr-dh' }, t('tr.hint.video', { min: lim.min, max: lim.max })) : null));
    return;
  }
  const busy = s.status === 'check' || s.status === 'up';
  z.replaceChildren(el('div', { class: 'tr-file', 'data-st': s.status, 'data-tag': s.status === 'bad' && s.tag ? '1' : null },
    mediaEl(s),
    busy ? el('span', { class: 'tr-wait' }, el('span', { class: 'spin sm' })) : null,
    s.status === 'bad' ? (s.tag ? el('span', { class: 'tr-flag' }, s.tag) : el('span', { class: 'tr-rbad', html: svg(ICON.info, 22, 2) })) : null,
    el('span', { class: 'tr-fs', 'aria-live': 'polite' }),
    s.status === 'up' ? el('span', { class: 'tr-bar' }, el('i')) : null,
    s.status === 'bad' ? el('button', { class: 'tr-again', type: 'button', 'data-tr': 'pick', 'data-for': name }, t('tr.up.other')) : null,
    el('button', { class: 'tr-x', type: 'button', 'data-tr': 'x', 'data-uid': String(s.uid), 'aria-label': t('tr.remove') }, '✕')));
  progress(s);
}
function paintRefs(z, refs) {
  const max = refsMax();
  const sig = refs.map((s) => s.uid + ':' + s.status).join(',') + '|' + max;
  if (z.dataset.sig === sig) { refs.forEach(progress); return; }
  z.dataset.sig = sig;
  if (!refs.length) {
    z.replaceChildren(el('button', { class: 'tr-drop', type: 'button', 'data-tr': 'pick', 'data-for': 'refs' },
      el('span', { class: 'tr-di', html: svg(ICON.image, 26, 1.7) }),
      el('span', { class: 'tr-dt' }, t('tr.up.add'))));
    return;
  }
  const tiles = refs.map((s) => el('div', { class: 'tr-ref', 'data-st': s.status, 'data-uid': String(s.uid), 'data-tag': s.status === 'bad' && s.tag ? '1' : null },
    mediaEl(s),
    s.status === 'up' || s.status === 'check' ? el('span', { class: 'tr-wait' }, el('span', { class: 'spin sm' }), el('span', { class: 'tr-pct' })) : null,
    s.status === 'bad' ? (s.tag ? el('span', { class: 'tr-flag' }, s.tag) : el('span', { class: 'tr-rbad', html: svg(ICON.info, 18, 2) })) : null,
    el('button', { class: 'tr-x', type: 'button', 'data-tr': 'x', 'data-uid': String(s.uid), 'aria-label': t('tr.remove') }, '✕')));
  if (refs.length < max) {
    tiles.push(el('button', { class: 'tr-ref tr-add', type: 'button', 'data-tr': 'pick', 'data-for': 'refs', 'aria-label': t('tr.up.add') },
      el('span', { class: 'tr-di', html: svg(ICON.plus, 20, 2) })));
  }
  z.replaceChildren(el('div', { class: 'tr-refs', 'data-n': String(tiles.length) }, ...tiles));
  refs.forEach(progress);
}
function mediaEl(s) {
  if (!s.url) return el('span', { class: 'tr-media tr-blank', html: svg(s.kind === 'video' ? VID_IC : ICON.image, 24, 1.6) });
  if (s.kind === 'image') return el('img', { class: 'tr-media', src: s.url, alt: '' });
  const v = el('video', { class: 'tr-media', src: s.url + (s.url.startsWith('blob:') ? '#t=0.1' : ''), playsinline: true, preload: 'metadata', 'aria-hidden': 'true', tabindex: '-1' });
  v.muted = true;
  // il video pronto gira in silenzio dentro il riquadro, come un'anteprima
  if (s.status === 'ready') { v.loop = true; if (!reducedMotion()) { v.autoplay = true; v.preload = 'auto'; } }
  return v;
}
// riga di stato e barra senza ridisegnare il riquadro (niente sfarfallio del video)
function progress(s) {
  const x = $(`.tr-x[data-uid="${s.uid}"]`);
  const wrap = x && x.closest('.tr-file, .tr-ref');
  if (!wrap) return;
  const pct = Math.round((s.pct || 0) * 100);
  const line = $('.tr-fs', wrap);
  if (line) line.textContent = s.status === 'up' ? t('tr.st.up', { n: pct }) : s.status === 'check' ? t('tr.st.check') : s.status === 'bad' ? '' : readyLine(s);
  const bar = $('.tr-bar i', wrap);
  if (bar) bar.style.width = pct + '%';
  const p = $('.tr-pct', wrap);
  if (p) p.textContent = s.status === 'up' ? pct + '%' : '';
}
function readyLine(s) {
  const m = s.meta || {};
  const bits = [];
  if (m.duration) bits.push(t('tr.st.secs', { n: fmtSec(m.duration) }));
  if (m.shots) bits.push(m.shots === 1 ? t('tr.st.shot1') : t('tr.st.shots', { n: m.shots }));
  if (!m.duration && m.width && m.height) bits.push(m.width + '×' + m.height);
  return bits.join(' · ') || t('tr.st.ready');
}
const fmtSec = (x) => new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(Math.round(Number(x) * 10) / 10);

// ---- modello e impostazioni (si ridisegna tutto: dentro ci sono solo pulsanti). Le impostazioni vengono dal modello:
// scelte (values) come pulsanti affiancati, interruttori (default vero/falso) come levetta
// frase sotto il nome: quella del server nella lingua della pagina, se no quella scritta qui, se no niente
const mHint = (m) => { const key = 'tr.m.' + m.id.replace(/-/g, '_'); return m.desc || (hasT(key) ? t(key) : ''); };
// chi fa il modello (Google, ByteDance, ElevenLabs…): l'informativa promette di dirlo accanto a ogni modello
const maker = (m) => { const i = m && m.params && m.params.info; return i && typeof i.maker === 'string' ? i.maker.slice(0, 40) : ''; };
const byLine = (m) => (maker(m) ? t('tr.by', { m: maker(m) }) : '');
// prezzo più basso del modello: al secondo per Trasforma, per video intero per Crea video (dalla tabella del server),
// ogni 1.000 caratteri per le voci
function priceTag(m) {
  if (perSec(m)) return t('tr.perS', { n: nfmt(perSec(m)) });
  if (m.rates && Number(m.rates.per_1k_chars) > 0) return t('tr.perK', { n: nfmt(m.rates.per_1k_chars) });
  const tab = (m.prices && m.prices[TOOLS[cur].mode]) || {};
  const all = Object.values(tab).flatMap((r) => Object.values(r || {})).map(Number).filter((x) => x > 0);
  return all.length ? t('tr.from.t2v', { n: nfmt(Math.min(...all)) }) : '';
}
// nomi delle voci come li scrive il fornitore (luca_it, Wise_Woman): a vista "Luca (it)", "Wise Woman"; al server va il valore vero
const voiceName = (v) => {
  const s = String(v).replace(/_([a-z]{2})(_[a-z]{2})?$/, (x, a, b) => ' (' + a + (b ? '-' + b.slice(1) : '') + ')').replace(/_/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};
function valLabel(k, v) {
  if (k === 'orientation') return t('tr.p.orientation.' + v);
  if (k === 'duration') return cur && TOOLS[cur].mode === 'music' && Number(v) % 60 === 0 ? t('tr.min', { n: Number(v) / 60 }) : t('tr.st.secs', { n: v });
  if (k === 'voice' || k === 'voice_b') return voiceName(v);
  return String(v);
}
function focusKey(key) { const b = $(`[data-key="${key}"]`); b && b.focus(); }
// riquadro del modello: immagine, nome grande in basso, "Modello" in alto a destra (si apre la lista se ce n'è più di uno)
function paintModel() {
  const card = $('#tr-mcard'), list = $('#tr-mlist');
  if (!card || !list) return;
  const ms = toolModels(cur), m = model();
  const pics = MIMG[cur] || MIMG.crea;
  const pic = pics[Math.max(0, ms.indexOf(m)) % pics.length];
  const many = ms.length > 1;
  const sig = [m ? m.id : '', pic, many, U.mOpen, m && m.tier].join('|');
  if (card.dataset.sig !== sig) {
    card.dataset.sig = sig;
    const rate = m ? [byLine(m), priceTag(m)].filter(Boolean).join(' · ') : '';
    card.replaceChildren(...[cardPic(pic, 'as-mv'), el('span', { class: 'as-mshade', 'aria-hidden': 'true' }),
      m && m.tier === 'top' ? el('span', { class: 'as-badge' }, t('tag.top')) : null,
      many ? el('button', { class: 'as-mpick', type: 'button', 'data-tr': 'mopen', 'data-key': 'mrow', 'aria-expanded': U.mOpen ? 'true' : 'false', 'aria-controls': 'tr-mlist' },
        t('tr.model'), el('span', { class: 'tr-chev', html: svg('M7 10l5 5 5-5', 15, 2.2) })) : null,
      el('b', { class: 'as-mname' }, m ? m.name : t('tr.' + TOOLS[cur].k + '.short')),
      rate ? el('span', { class: 'as-mrate' }, rate) : null].filter(Boolean));
  }
  list.hidden = !(many && U.mOpen);
  if (list.hidden) { list.replaceChildren(); return; }
  list.replaceChildren(...ms.map((x) => {
    const xp = priceTag(x), hint = mHint(x);
    return el('button', { class: 'tr-model', type: 'button', role: 'radio', 'aria-checked': x.id === m.id ? 'true' : 'false', 'data-tr': 'model', 'data-id': x.id, 'data-key': 'm:' + x.id },
      el('span', { class: 'tr-mt' }, el('b', null, x.name), maker(x) ? el('span', { class: 'tr-mby' }, byLine(x)) : null, x.tier === 'top' ? el('span', { class: 'tr-tag' }, t('tag.top')) : null),
      hint ? el('span', { class: 'tr-mh' }, hint) : null, xp ? el('span', { class: 'tr-rate' }, xp) : null);
  }));
}
// Crea video: quattro tessere (stile, camera, luce, colore), un tocco apre le scelte sotto
function paintLook() {
  const box = $('#tr-look');
  if (!box) return;
  const lk = form(cur).look || {};
  const had = document.activeElement && box.contains(document.activeElement) ? document.activeElement.dataset.key : '';
  const tiles = Object.keys(LOOK).map((k) => el('button', { class: 'as-look', type: 'button', 'data-tr': 'look', 'data-k': k, 'data-key': 'l:' + k, 'aria-expanded': U.look === k ? 'true' : 'false', 'aria-controls': 'tr-lopts' },
    el('img', { src: MEDIA + LOOK[k].img + '.jpg', alt: '', loading: 'lazy', decoding: 'async' }),
    el('span', { class: 'as-lk' }, t('tr.look.' + k)),
    el('b', lk[k] ? { class: 'on' } : null, lk[k] ? t('tr.look.' + k + '.' + lk[k]) : t('tr.look.auto'))));
  let open = null;
  if (U.look && LOOK[U.look]) {
    const k = U.look, id = 'tr-ll-' + k;
    open = el('div', { class: 'tr-copts', id: 'tr-lopts' }, el('span', { class: 'tr-rl', id }, t('tr.look.' + k)),
      el('div', { class: 'tr-cseg', role: 'radiogroup', 'aria-labelledby': id }, ...['auto', ...Object.keys(LOOK[k].v)].map((v) => {
        const sel = (lk[k] || 'auto') === v;
        return el('button', { type: 'button', role: 'radio', 'aria-checked': sel ? 'true' : 'false', 'data-tr': 'lookv', 'data-k': k, 'data-v': v, 'data-key': 'lv:' + k + ':' + v },
          v === 'auto' ? t('tr.look.auto') : t('tr.look.' + k + '.' + v));
      })));
  }
  box.replaceChildren(el('div', { class: 'as-lrow' }, ...tiles), open || '');
  if (had) { const b = $(`[data-key="${had}"]`, box); b && b.focus(); }
}
// la frase con le scelte di stile in coda (solo Crea video), entro il limite di caratteri del modello
function fullPrompt(tool) {
  const f = form(tool), base = f.prompt.trim();
  if (!isGen(tool)) return base;
  const bits = Object.entries(f.look || {}).filter(([k, v]) => LOOK[k] && LOOK[k].v[v]).map(([k, v]) => LOOK[k].v[v]);
  if (!bits.length) return base;
  const pr = spec(tool).prompt || {}, m = model(tool);
  const max = Number(pr.max || (m && m.params && m.params.prompt_max) || 2000);
  const out = base.replace(/[.\s]+$/, '') + '. ' + bits.join(', ') + '.';
  return out.length <= max ? out : base;
}
// impostazioni come chip: un tocco apre le scelte sotto
function paintOpts() {
  const box = $('#tr-opts');
  if (!box) return;
  const act = document.activeElement;
  const had = act && box.contains(act) ? act.dataset.key : '';
  const p = params(), chips = [];
  let open = null;
  const v = inSpec().video || {};
  for (const d of paramList()) {
    if (d.bool) {
      chips.push(el('button', { class: 'tr-chip', type: 'button', role: 'switch', 'aria-checked': p[d.k] ? 'true' : 'false', 'data-tr': 'toggle', 'data-k': d.k, 'data-key': 'sw:' + d.k, title: t('tr.p.' + d.k), 'aria-label': t('tr.p.' + d.k) },
        // a vista basta "Audio" (barrato quando è spento), il nome intero resta nel suggerimento
        el('span', { class: 'tr-chi', html: svg(PIC[d.k] || PIC.dot, 15, 1.9) }), el('span', null, t(d.k === 'keep_audio' ? 'tr.p.audio' : 'tr.p.' + d.k))));
      continue;
    }
    const on = U.chip === d.k;
    const val = p[d.k];
    chips.push(el('button', { class: 'tr-chip', type: 'button', 'data-tr': 'chip', 'data-k': d.k, 'data-key': 'c:' + d.k, 'aria-expanded': on ? 'true' : 'false', 'aria-controls': 'tr-copts', title: t('tr.p.' + d.k), 'aria-label': t('tr.p.' + d.k) + ': ' + valLabel(d.k, val) },
      d.k === 'aspect_ratio' ? el('i', { class: 'tr-ar', style: { aspectRatio: String(val).replace(':', ' / ') } }) : el('span', { class: 'tr-chi', html: svg(PIC[d.k] || PIC.dot, 15, 1.9) }),
      el('span', null, valLabel(d.k, val))));
    if (on) {
      const id = 'tr-cl-' + d.k;
      open = el('div', { class: 'tr-copts', id: 'tr-copts' },
        el('span', { class: 'tr-rl', id }, t('tr.p.' + d.k)),
        el('div', { class: 'tr-cseg', role: 'radiogroup', 'aria-labelledby': id }, ...d.values.map((x) => {
          const sel = val === x;
          const max = d.k === 'orientation' && v.max_s_by && v.max_s_by.values ? v.max_s_by.values[x] : null;
          return el('button', { type: 'button', role: 'radio', 'aria-checked': sel ? 'true' : 'false', 'data-tr': 'param', 'data-k': d.k, 'data-v': String(x), 'data-key': d.k + ':' + x },
            d.k === 'aspect_ratio' ? el('i', { class: 'tr-ar', style: { aspectRatio: String(x).replace(':', ' / ') } }) : null,
            el('span', null, valLabel(d.k, x)), max ? el('small', null, t('tr.upto', { n: max })) : null);
        })));
    }
  }
  if (U.chip && !open) U.chip = '';
  box.replaceChildren(...[chips.length ? el('div', { class: 'tr-chips' }, ...chips) : null, open].filter(Boolean));
  box.hidden = !chips.length;
  if (had) { const b = $(`[data-key="${had}"]`, box); b && b.focus(); }
}

function paintNote() {
  const n = $('#tr-note');
  if (!n) return;
  const k = TOOLS[cur].k, f = form(cur), sp = spec();
  const lines = [];
  if (sp.label) lines.push(t('tr.label.note'));
  if (k === 'v2v' && !refsSpec() && f.refs.length) lines.push(t('tr.norefs'));
  if (k === 'tts' && sp.voice_b) lines.push(t('tr.dlg.note'));
  n.hidden = !lines.length;
  n.replaceChildren(...lines.map((x) => el('span', null, x)));
}

// Muovi e Sostituisci riguardano sempre persone; Modifica solo se nel video si vede qualcuno (lo dice il controllo del file)
function needFaces() {
  if (V.q && V.qFor === qKey()) return !!V.q.faces;
  const k = TOOLS[cur].k;
  if (isText()) return false;
  if (k !== 'v2v') return true;
  return usedSlots().some((s) => s.people && s.people !== 'none');
}
function paintDec() {
  const f = form(cur);
  const b = $('#tr-d-ok');
  if (!b) return;
  // se dopo la spunta servono anche le persone, il testo cambia e la casella va rispuntata
  const faces = needFaces();
  b.checked = !!f.dec.rights && (!faces || !!f.dec.faces);
  $('#tr-d-txt').textContent = t(faces ? 'tr.dec.both' : 'tr.dec.rights');
}
function paintCount() {
  const ta = $('#tr-p');
  if (!ta) return;
  const pr = spec().prompt || {}, m = model();
  const max = Number(pr.max || (m && m.params && m.params.prompt_max) || 2000), req = Number(pr.min || 0) > 0;
  ta.maxLength = max;
  $('#tr-plab').textContent = t(isText() ? 'tr.prompt.' + TOOLS[cur].k : req ? 'tr.prompt.req' : 'tr.prompt.opt');
  const ph = placeholder();
  if (ta.placeholder !== ph) ta.placeholder = ph;
  // le voci costano a caratteri: il conteggio si vede sempre
  const n = ta.value.length;
  $('#tr-cnt').textContent = n > max * 0.8 || (byChars() && n > 0) ? nfmt(n) + '/' + nfmt(max) : '';
}

// ---- preventivo
function usedSlots(tool = cur) {
  const f = form(tool), sp = inSpec(tool), out = [];
  if (sp.video && f.video) out.push(f.video);
  if (sp.image && f.image) out.push(f.image);
  if (sp.refs) out.push(...f.refs.filter((s) => s.status !== 'bad'));
  return out;
}
function inputsBody(tool = cur) {
  const f = form(tool), sp = inSpec(tool), o = {};
  if (sp.video && f.video && f.video.status === 'ready') o.video = f.video.id;
  if (sp.image && f.image && f.image.status === 'ready') o.image = f.image.id;
  if (sp.refs) o.refs = f.refs.filter((s) => s.status === 'ready').map((s) => s.id);
  return o;
}
// cosa manca prima di poter chiedere il prezzo ('' = niente)
function missing(tool = cur) {
  const f = form(tool), sp = inSpec(tool);
  if (sp.video && (!f.video || f.video.status === 'bad')) return 'video';
  if (sp.image && (!f.image || f.image.status === 'bad')) return 'image';
  if (sp.refs) {
    const ok = f.refs.filter((s) => s.status === 'ready').length;
    if (ok < Number(sp.refs.min || 0) && !f.refs.some((s) => s.status === 'up' || s.status === 'check')) return 'refs';
  }
  if (usedSlots(tool).some((s) => s.status === 'up' || s.status === 'check')) return 'wait';
  return '';
}
// le voci costano ogni 1.000 caratteri iniziati: il prezzo cambia solo quando il testo passa un migliaio
const kChars = () => (byChars() ? Math.max(1, Math.ceil(form(cur).prompt.trim().length / 1000)) : 0);
const qKey = () => (cur ? JSON.stringify([model() && model().id, params(), inputsBody(), kChars()]) : '');
// l'errore dell'ultima partenza resta sotto il pulsante finché non cambiano file, opzioni o frase
const goKey = () => (cur ? qKey() + '|' + form(cur).prompt.trim() : '');
function requote() {
  clearTimeout(V.qT);
  if (!cur || !D.user || gate(cur).kind !== 'ok' || missing()) { V.qBusy = false; return; }
  const key = qKey();
  if (V.q && V.qFor === key && !V.qErr) return;
  V.qBusy = true;
  V.qT = setTimeout(async () => {
    const my = ++V.qSeq, m = model();
    try {
      const r = await G.quote({ model: m.id, mode: TOOLS[cur].mode, params: params(), inputs: inputsBody(), ...(byChars() ? { prompt: fullPrompt(cur) } : {}) });
      if (my !== V.qSeq) return;
      V.q = r; V.qFor = key; V.qErr = null;
      if ('paused' in r) setPause(r.paused);
    } catch (e) {
      if (my !== V.qSeq) return;
      V.q = null; V.qFor = key; V.qErr = e;
      if (e.code === 'input_gone') dropGone();
    }
    V.qBusy = false;
    paintDec();
    paintGo();
  }, 250);
  paintGo();
}
// file scaduto o già usato: si toglie e si chiede di caricarlo di nuovo
function dropGone() {
  const f = form(cur);
  slotsOf(f).forEach((s) => { if (s.status === 'ready') { s.status = 'bad'; s.err = G.errMsg({ code: 'input_gone' }); } });
  paintSlots();
}

// ---- pulsante con il prezzo
function goState() {
  const g = gate(cur);
  if (g.kind === 'guest') return { txt: t('tr.go.login'), act: () => openAuth('login', hashOf(cur)) };
  if (g.kind === 'wait') return { txt: t('tr.go.wait'), off: true };
  if (g.kind === 'err') return { txt: t('tr.go.paused'), off: true };
  if (g.kind === 'soon') return { txt: t('tr.go.soon'), off: true };
  if (g.kind === 'locked') return { txt: t('tr.locked.cta', { plan: G.planName(g.plan) }), act: () => openPlans({ tab: 'plans', pick: g.plan }) };
  if (g.kind === 'paused') return { txt: t('tr.go.paused'), off: true };
  const pz = pauseOn();
  if (pz) return { txt: pzWhen(pz.until), act: openPause };
  const miss = missing();
  if (miss) return { txt: t('tr.go.need.' + (miss === 'wait' ? 'wait' : TOOLS[cur].k)), off: true };
  if (V.busy) return { txt: t('tr.go.sending'), off: true, wait: true };
  const fresh = V.q && V.qFor === qKey();
  if (V.qErr && V.qFor === qKey()) return { txt: t('tr.go.fix'), off: true, err: G.errMsg(V.qErr) };
  if (V.qBusy || !fresh) return { txt: t('tr.go.price'), off: true, wait: true };
  const q = V.q;
  if (q.soon) return { txt: t('tr.go.soon'), off: true };
  if (q.locked) return { txt: t('tr.locked.cta', { plan: G.planName(q.minPlan) }), act: () => openPlans({ tab: 'plans', pick: q.minPlan || 'starter' }) };
  if (!q.ready) return { txt: t('tr.go.paused'), off: true };
  if (!q.enough) {
    const up = upPlan();
    return { txt: t('tr.go.more', { n: nfmt(q.credits - q.balance) }), act: () => openPlans(up ? { tab: 'plans', pick: up.id } : { tab: 'packs' }), more: true };
  }
  // "Crea" col prezzo del server; con la frase vuota il prezzo si vede ma il pulsante aspetta
  if (isText()) return form(cur).prompt.trim().length < 3 ? { txt: t('tr.go.crea'), n: q.credits, off: true, hint: t('tr.go.prompt.' + TOOLS[cur].k) } : { txt: t('tr.go.crea'), n: q.credits, act: start, ok: true };
  const pr = spec().prompt || {};
  if (Number(pr.min || 0) > 0 && form(cur).prompt.trim().length < Math.max(3, Number(pr.min))) return { txt: t('tr.go.prompt'), off: true };
  return { txt: t('tr.go.crea'), n: q.credits, act: start, ok: true };
}
let goNow = null;
function paintGo() {
  const b = $('#tr-go');
  if (!b || !cur) return;
  const s = goState();
  goNow = s;
  // come Altershot: "Crea" e il prezzo con la moneta
  b.replaceChildren(el('span', null, s.txt), s.n ? el('span', { class: 'as-cost' }, el('span', { html: svg(ICON.coins, 17, 2) }), nfmt(s.n)) : '');
  if (s.n) b.setAttribute('aria-label', s.txt + ' · ' + t('tr.cr', { n: nfmt(s.n) })); else b.removeAttribute('aria-label');
  b.disabled = !!s.off;
  b.classList.toggle('wait', !!s.wait);
  b.classList.toggle('more', !!s.more);
  b.classList.toggle('ok', !!s.ok);
  const sub = $('#tr-gos'), q = V.q && V.qFor === qKey() ? V.q : null;
  const bits = [];
  if (s.hint) bits.push(s.hint);
  if (q && q.seconds && !isText()) bits.push(t('tr.secs', { n: q.seconds }));
  const shots = form(cur).video && form(cur).video.meta && form(cur).video.meta.shots;
  if (q && TOOLS[cur].k === 'recast' && shots) bits.push(shots === 1 ? t('tr.st.shot1') : t('tr.st.shots', { n: shots }));
  sub.textContent = bits.join(' · ');
  sub.hidden = !bits.length;
  $('#tr-goe').textContent = s.err || (V.goErr && V.goErr.key === goKey() ? V.goErr.msg : '');
}
function go() { if (goNow && goNow.act) goNow.act(); }

// ------------------------------------------------------------ caricamento dei file
function pick(name) {
  if (!D.user) { openAuth('login', hashOf(cur)); return; }
  const g = gate(cur);
  if (g.kind === 'locked') { openPlans({ tab: 'plans', pick: g.plan }); return; }
  if (g.kind !== 'ok' && g.kind !== 'paused') { toast(g.kind === 'soon' ? t('tr.soon') : t('js.err')); return; }
  if (pauseOn()) { openPause(); return; }
  const inp = $('#tr-file');
  const kind = name === 'video' ? 'video' : 'image';
  inp.accept = G.ACCEPT[kind];
  inp.multiple = name === 'refs';
  inp.dataset.for = name;
  inp.click();
}
function addFiles(name, list) {
  if (!D.user) { openAuth('login', hashOf(cur)); return; }
  const g = gate(cur);
  if (g.kind === 'locked') { openPlans({ tab: 'plans', pick: g.plan }); return; }
  if (g.kind !== 'ok' && g.kind !== 'paused') return;
  if (pauseOn()) { openPause(); return; }
  const f = form(cur);
  if (name === 'refs' && !refsSpec()) return;
  let files = list;
  if (name === 'refs') {
    const room = refsMax() - f.refs.length;
    if (room <= 0) { toast(t('tr.e.refs_max', { max: refsMax() })); return; }
    if (files.length > room) toast(t('tr.e.refs_max', { max: refsMax() }));
    files = files.slice(0, room);
  } else files = files.slice(0, 1);
  for (const file of files) upload(cur, name, file);
}
function alive(tool, s) { const f = F[tool]; return !!f && slotsOf(f).includes(s); }
function changed(tool) {
  if (cur !== tool) return;
  V.q = V.q && V.qFor === qKey() ? V.q : null;
  paintSlots(); paintNote(); paintDec(); requote(); paintGo();
}
async function upload(tool, name, file) {
  const f = form(tool);
  const kind = name === 'video' ? 'video' : 'image';
  const s = { uid: ++UID, kind, status: 'up', pct: 0, url: '', err: '', meta: null, people: null, name: file.name || '', id: '', ctrl: new AbortController() };
  if (name === 'refs') f.refs.push(s);
  else { if (f[name]) dropSlot(f[name]); f[name] = s; }
  changed(tool);
  const bad = (msg, tag) => { if (!alive(tool, s)) return; s.status = 'bad'; s.err = msg; s.tag = tag || ''; changed(tool); };
  const mime = G.mimeOf(file, kind);
  if (!mime) return bad(G.errMsg({ code: 'in_type' }));
  if (file.size > G.MAX[kind]) return bad(t(kind === 'video' ? 'tr.e.big_video' : 'tr.e.big_image'));
  const pr = await G.probe(file, kind);
  if (!alive(tool, s)) { if (pr && pr.url) URL.revokeObjectURL(pr.url); return; }
  if (pr && pr.url) s.url = pr.url;
  if (kind === 'video' && pr && pr.duration) {
    const lim = looseLimits(tool);
    if (pr.duration > lim.max + 0.5) return bad(t('tr.e.video_long', { max: lim.max }));
    if (lim.min && pr.duration < lim.min - 0.1) return bad(t('tr.e.video_short', { min: lim.min }));
  }
  changed(tool);
  try {
    const i = await G.upload(file, mime, (p) => { s.pct = p; if (cur === tool) progress(s); }, s.ctrl.signal);
    if (!alive(tool, s)) return;
    s.id = i.id; s.status = 'check';
    changed(tool);
    const r = await G.waitInput(i.id, s.ctrl.signal);
    if (!alive(tool, s)) return;
    if (r.status !== 'ready') return bad(r.status === 'deleted' ? G.errMsg({ code: 'input_gone' }) : G.inputMsg(r), r.status === 'deleted' ? '' : G.inputTag(r));
    s.status = 'ready'; s.meta = r; s.people = r.people || null;
    saveForms();
    changed(tool);
  } catch (e) {
    if (e.abort) return;
    if (e.code === 'plan') { V.models = null; G.forgetModels(); load(); }
    if (e.code === 'paused_user') { const d = e.data || {}; setPause({ until: d.until, asked: !!d.asked }); }
    bad(G.errMsg(e));
  }
}
function dropSlot(s) {
  try { s.ctrl && s.ctrl.abort(); } catch (e) { /* niente */ }
  if (s.url && s.url.startsWith('blob:')) URL.revokeObjectURL(s.url);
}
function removeSlot(s) {
  const f = form(cur);
  dropSlot(s);
  if (f.video === s) f.video = null;
  if (f.image === s) f.image = null;
  f.refs = f.refs.filter((x) => x !== s);
  saveForms();
  changed(cur);
}

// modulo salvato nella sessione (ricarica della pagina, telefono che chiude la scheda): i file pronti tornano al loro posto
async function restoreForm(tool) {
  if (V.restored[tool]) return;
  V.restored[tool] = true;
  const saved = store.get(sessionStorage, SS);
  if (!saved || saved.u !== (D.user && D.user.id) || !saved.f || !saved.f[tool]) return;
  const x = saved.f[tool], f = form(tool);
  if (typeof x.model === 'string') f.model = x.model;
  if (x.params && typeof x.params === 'object') f.params = x.params;
  if (x.look && typeof x.look === 'object') f.look = Object.fromEntries(Object.entries(x.look).filter(([k, v]) => LOOK[k] && LOOK[k].v[v]));
  if (typeof x.prompt === 'string' && !f.prompt) { f.prompt = x.prompt; const ta = $('#tr-p'); if (ta && cur === tool) ta.value = x.prompt; }
  await putBack(tool, { video: x.video, image: x.image, refs: x.refs });
}
// rimette nel modulo i file già caricati (solo quelli ancora pronti); restituisce quanti non ci sono più
async function putBack(tool, ins) {
  const f = form(tool);
  let gone = 0;
  const one = async (id, kind) => {
    if (typeof id !== 'string' || !/^[0-9a-f-]{36}$/.test(id)) return null;
    try {
      const r = await G.getInput(id);
      const i = r.input || {};
      if (i.status !== 'ready' || i.kind !== kind) { gone++; return null; }
      return { uid: ++UID, kind, status: 'ready', pct: 1, url: i.url || '', err: '', meta: i, people: i.people || null, name: '', id: i.id, ctrl: null };
    } catch (e) { gone++; return null; }
  };
  if (ins.video && !f.video) f.video = await one(ins.video, 'video');
  if (ins.image && !f.image) f.image = await one(ins.image, 'image');
  if (Array.isArray(ins.refs)) for (const id of ins.refs.slice(0, 4)) { if (f.refs.some((s) => s.id === id)) continue; const s = await one(id, 'image'); if (s) f.refs.push(s); }
  changed(tool);
  if (cur === tool) { paintOpts(); paintCount(); }
  return gone;
}

// ------------------------------------------------------------ partenza
async function start() {
  const f = form(cur), tool = cur, m = model(), q = V.q, gen = isText(tool);
  if (!gen && (!f.dec.rights || (needFaces() && !f.dec.faces))) {
    const d = $('#tr-dec');
    d.classList.remove('want'); void d.offsetWidth; d.classList.add('want');
    toast(t('tr.dec.need'));
    return;
  }
  V.busy = true;
  V.goErr = null;
  paintGo();
  const key = crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2, 10);
  const body = { model: m.id, mode: TOOLS[tool].mode, params: params(tool), inputs: inputsBody(tool), prompt: fullPrompt(tool), credits: q.credits, key };
  if (!gen) body.declare = { rights: true, faces: !!(needFaces() && f.dec.faces) };
  const run = async () => {
    try {
      // il preventivo dice già quali regole mancano: si chiedono prima, senza una partenza rifiutata (il server controlla comunque)
      if (q && Array.isArray(q.missing) && q.missing.length) {
        V.busy = false; paintGo();
        const ok = await askConsent(q.missing);
        if (!ok) return;
        V.q = { ...V.q, missing: [] };
        V.busy = true; paintGo();
      }
      const r = await G.start(body);
      started(tool, r.job, body);
    } catch (e) {
      const d = e.data || {};
      if (e.code === 'consent' && Array.isArray(d.missing) && d.missing.length) {
        V.busy = false; paintGo();
        if (await askConsent(d.missing)) { V.busy = true; paintGo(); return run(); }
        return;
      }
      if (e.code === 'price_changed' && d.credits) { V.q = { ...V.q, credits: Number(d.credits), enough: V.q.balance >= Number(d.credits) }; toast(G.errMsg(e)); return; }
      if (e.code === 'credits') { V.q = null; requote(); const up = upPlan(); openPlans(up ? { tab: 'plans', pick: up.id } : { tab: 'packs' }); return; }
      if (e.code === 'plan') { openPlans({ tab: 'plans', pick: d.minPlan || 'starter' }); return; }
      if (e.code === 'input_gone') { dropGone(); toast(G.errMsg(e)); return; }
      if (e.code === 'paused_user') { setPause({ until: d.until, asked: !!d.asked }); openPause(); return; }
      if (e.code === 'prompt_blocked' && d.until) setPause({ until: d.until, asked: false });
      if (e.code === 'declare_faces') { V.q = V.q ? { ...V.q, faces: true } : V.q; paintDec(); }
      V.goErr = { key: goKey(), msg: G.errMsg(e) };
    }
  };
  try { await run(); } finally { V.busy = false; if (cur === tool) paintGo(); }
}
function started(tool, job, body) {
  // i file adesso sono del lavoro: il modulo si svuota (il testo resta), le caselle si rispuntano a ogni video
  const rec = jobsRec();
  const f = form(tool);
  rec[job.id] = { tool, model: body.model, params: body.params, prompt: f.prompt.trim(), look: { ...(f.look || {}) }, inputs: body.inputs, at: Date.now() };
  store.set(localStorage, LJ, rec);
  slotsOf(f).forEach(dropSlot);
  f.video = null; f.image = null; f.refs = []; f.dec = { rights: false, faces: false };
  V.q = null;
  saveForms();
  V.open = [job, ...V.open.filter((j) => j.id !== job.id)];
  toast(t(byKind('tr.started', TOOLS[tool].kind)));
  refresh();
  if (cur === tool) { paintSlots(); paintNote(); paintDec(); requote(); paintGo(); paintList(); }   // il testo resta: prezzo nuovo per rifarlo
  poll();
  const side = $('.tr-side');
  if (side && !matchMedia('(min-width: 1000px)').matches) side.scrollIntoView({ behavior: 'smooth', block: 'start' });
  // il pulsante si è spento durante l'invio: il fuoco va sui risultati, dove compare il lavoro
  const h = $('#tr-res-h');
  if (h && (!document.activeElement || document.activeElement === document.body)) h.focus({ preventScroll: true });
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
    // Crea video chiede solo l'avviso generale sui contenuti AI; Trasforma le sue quattro regole
    const genOnly = missingList.every((v) => String(v).startsWith('studio-gen'));
    $('#trm-t').textContent = t('tr.cons.t');
    $('#trm-s').textContent = t(genOnly ? 'tr.cons.g.s' : 'tr.cons.s');
    const ok = el('button', { class: 'pw-go', type: 'button', 'data-focus': '' }, t('tr.cons.ok'));
    ok.addEventListener('click', async () => {
      ok.disabled = true;
      try { await G.consent(missingList); end(true); closeModal('trm'); } catch (e) { ok.disabled = false; toast(G.errMsg(e)); }
    });
    const rules = genOnly ? ['tr.cons.g.1', 'tr.cons.g.2', 'tr.cons.g.3'] : ['tr.cons.1', 'tr.cons.2', 'tr.cons.3', 'tr.cons.4'];
    $('#trm-b').replaceChildren(
      el('ul', { class: 'tr-rules' }, ...rules.map((k) => el('li', null, el('span', { class: 'tr-ri', html: svg(ICON.check, 13, 3) }), el('span', null, t(k))))),
      el('p', { class: 'tr-legal' }, ...legal()),
      ok,
      el('button', { class: 'pw-link', type: 'button', 'data-close': '' }, t('tr.cancel')));
    setTimeout(() => ok.focus(), 40);
  });
}
function legal() {
  const s = t('auth.legal');
  const out = [];
  s.split(/(\{terms\}|\{privacy\})/).forEach((p) => {
    if (p === '{terms}') out.push(el('a', { href: CFG.links.terms, target: '_blank', rel: 'noopener' }, t('auth.terms')));
    else if (p === '{privacy}') out.push(el('a', { href: CFG.links.privacy, target: '_blank', rel: 'noopener' }, t('auth.privacy')));
    else if (p) out.push(p);
  });
  return out;
}

// ------------------------------------------------------------ risultati: lavori in corso, non riusciti, video pronti
async function loadLib(first) {
  if (!D.user || V.lib === 'busy') return;
  const who = D.user.id;
  V.lib = 'busy';
  if (first) paintList();
  try {
    const before = !first && V.assets.length ? V.assets[V.assets.length - 1].created : null;
    const r = await G.library({ act: 'list', ...(before ? { before } : {}) });
    if (!D.user || D.user.id !== who) return;
    const items = Array.isArray(r.items) ? r.items : [];
    V.assets = first ? items : V.assets.concat(items.filter((a) => !V.assets.some((b) => b.id === a.id)));
    V.more = !!r.more;
    V.lib = 'ok';
    V.libFor = who;
  } catch (e) {
    V.lib = 'err';
  }
  paintList();
  if (first) loadJobs();
}
async function loadJobs() {
  if (!D.user) return;
  try {
    const r = await G.jobs();
    V.open = Array.isArray(r.open) ? r.open : [];
    V.failed = Array.isArray(r.recent) ? r.recent : [];
  } catch (e) { /* resta quello che c'era */ }
  paintList();
  poll();
}
function poll() {
  clearTimeout(V.pollT);
  V.pollT = 0;
  if (cur === null || !V.open.length) return;
  V.pollT = setTimeout(async () => {
    V.pollT = 0;
    if (document.visibilityState === 'visible' && D.user) {
      for (const j of V.open.slice()) {
        let r;
        try { r = await G.status(j.id); } catch (e) { if (e.code === 'job') V.open = V.open.filter((x) => x.id !== j.id); continue; }
        const nj = r.job || j;
        if (nj.status === 'done') {
          V.open = V.open.filter((x) => x.id !== j.id);
          if (r.asset) V.assets = [r.asset, ...V.assets.filter((a) => a.id !== r.asset.id)];
          toast(t(byKind('tr.done', kindOf(r.asset || nj))));
          askAfterGen(nj.id || j.id);
        } else if (nj.status === 'failed' || nj.status === 'cancelled') {
          V.open = V.open.filter((x) => x.id !== j.id);
          V.failed = [nj, ...V.failed.filter((x) => x.id !== j.id)];
          toast(nj.refunded ? t('tr.job.failed') : t('tr.job.failed0'));
          refresh();
        } else V.open = V.open.map((x) => (x.id === j.id ? nj : x));
      }
      paintList();
    }
    poll();
  }, 4000);
}

// a destra, come Altershot: i tuoi video (se ce ne sono), poi le idee da provare e la fila Trend
function paintList() {
  const box = $('#tr-list'), mine = $('#tr-mine');
  if (!box || !mine) return;
  const hid = hidden();
  // video e foto tutti insieme; gli audio ognuno nel suo strumento (le voci in Voce, la musica in Musica…), quelli di un modello che non c'è più in tutti
  const toolOfItem = (x) => (x.mode && IDS.find((k) => isText(k) && TOOLS[k].mode === x.mode)) || toolOf(x.model);
  const here = (x) => { if (kindOf(x) !== TOOLS[cur].kind) return false; if (TOOLS[cur].kind !== 'audio') return true; const tk = toolOfItem(x); return !tk || tk === cur; };
  const open = V.open.filter(here);
  const failed = V.failed.filter((j) => !hid.includes(j.id) && here(j));
  const assets = V.assets.filter(here);
  const wait = D.user && (V.lib === 'busy' || V.lib === 'idle');
  mine.hidden = !D.user || (!open.length && !failed.length && !assets.length && !wait && V.lib !== 'err');
  paintIdeas();
  if (mine.hidden) { box.dataset.sig = ''; box.replaceChildren(); return; }
  // lavori in corso in cima; poi errori e video pronti insieme, dal più recente
  const when = (x) => Date.parse(x.finished || x.created || '') || 0;
  const past = [...failed.map((j) => [when(j), failCard(j)]), ...assets.map((x) => [when(x), assetCard(x)])].sort((p, q) => q[0] - p[0]);
  const kids = [...open.map(jobCard), ...past.map((p) => p[1])];
  if (!kids.length) {
    if (wait) kids.push(el('div', { class: 'tr-skel' }), el('div', { class: 'tr-skel' }));
    else if (V.lib === 'err') kids.push(el('div', { class: 'pw-msg' }, t('tr.res.err'), el('button', { class: 'b-glass', type: 'button', 'data-tr': 'lib-retry' }, t('pay.retry'))));
  }
  if (V.more && assets.length) kids.push(el('button', { class: 'pw-link tr-more', type: 'button', 'data-tr': 'more', disabled: V.lib === 'busy' }, t('tr.more')));
  // i video e gli audio che stanno suonando non si fermano: si ridisegna solo se cambia qualcosa
  const sig = kids.map((k) => k.dataset.sig || k.className).join('|');
  if (box.dataset.sig === sig) return;
  box.dataset.sig = sig;
  for (const v of $$('video, audio', box)) {
    if (v.paused) continue;
    const keep = v.closest('[data-sig]');
    const i = keep ? kids.findIndex((k) => k.dataset.sig === keep.dataset.sig) : -1;
    if (i >= 0) kids[i] = keep;
  }
  box.replaceChildren(...kids);
}
// idee: immagine, modello e prezzo in alto, la frase in basso; un clic la mette in Crea video. Trend: aprono uno strumento
function paintIdeas() {
  const box = $('#tr-ideas');
  if (!box) return;
  if (TOOLS[cur].kind !== 'video') {
    const kind = TOOLS[cur].kind, mine = $('#tr-mine');
    const sig = 'empty:' + kind + ':' + (mine && !mine.hidden ? 1 : 0);
    if (box.dataset.sig === sig) return;
    box.dataset.sig = sig;
    box.hidden = !!(mine && !mine.hidden);
    box.replaceChildren(el('div', { class: 'tr-none' }, el('span', { class: 'tr-none-i', html: svg(kind === 'image' ? ICON.image : WAVE_IC, 30, 1.5) }), el('p', null, t('tr.empty.' + kind))));
    return;
  }
  box.hidden = false;
  const gm = toolModels('crea').find((m) => m.ready && !m.soon && !m.locked) || toolModels('crea')[0] || null;
  const tab = gm && gm.prices && gm.prices.t2v;
  const all = tab ? Object.values(tab).flatMap((r) => Object.values(r || {})).map(Number).filter((x) => x > 0) : [];
  const cost = all.length ? Math.min(...all) : 0;
  const sig = (gm ? gm.id : '') + ':' + cost;
  if (box.dataset.sig === sig) return;
  box.dataset.sig = sig;
  const pic = (name) => el('img', { class: 'as-cm', src: MEDIA + name + '.jpg', alt: '', loading: 'lazy', decoding: 'async' });
  const ideas = EX.map(([name, vid], i) => el('button', { class: 'as-card', type: 'button', 'data-tr': 'idea', 'data-i': String(i + 1), 'data-vid': vid ? name : null, title: t('tr.ex.use') },
    pic(name), el('span', { class: 'as-cshade', 'aria-hidden': 'true' }),
    gm ? el('span', { class: 'as-cb' }, gm.name) : null,
    cost ? el('span', { class: 'as-cc' }, el('span', { html: svg(ICON.coins, 13, 2.2) }), nfmt(cost)) : null,
    el('span', { class: 'as-ct' }, t('tr.ex.' + (i + 1)))));
  const trend = TREND.map(([name, vid, to], i) => el('button', { class: 'as-card as-tcard', type: 'button', 'data-tr': 'trend', 'data-to': to, 'data-vid': vid ? name : null },
    pic(name), el('span', { class: 'as-cshade', 'aria-hidden': 'true' }), el('span', { class: 'as-ct' }, t('tr.trend.' + (i + 1)))));
  box.replaceChildren(
    el('h2', { class: 'as-h2' }, t('tr.ex.t')), el('div', { class: 'as-grid' }, ...ideas),
    el('h2', { class: 'as-big' }, t('tr.trend.t')), el('div', { class: 'as-trend' }, ...trend));
}
const toolName = (modelId) => { const k = toolOf(modelId); return k ? t('tr.' + TOOLS[k].k + '.t') : ''; };
const modelName = (id) => (mById(id) || {}).name || '';
function metaLine(x, extra) {
  const bits = [modelName(x.model), extra, x.credits ? t('tr.cr', { n: nfmt(x.credits) }) : '', x.created ? dfmt(x.created, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''];
  return bits.filter(Boolean).join(' · ');
}
function jobCard(j) {
  const st = j.status === 'queued' ? (j.queue > 0 ? t('tr.job.queuedN', { n: j.queue }) : t('tr.job.queued'))
    : j.status === 'running' ? t('tr.job.running') : j.status === 'saving' ? t('tr.job.saving') : t('tr.job.new');
  return el('article', { class: 'tr-item tr-job', 'data-sig': 'j:' + j.id + ':' + j.status + ':' + (j.queue || 0) },
    el('div', { class: 'tr-vid tr-wv' }, el('span', { class: 'spin' }), el('span', { class: 'tr-wt' }, st), el('span', { class: 'tr-ws' }, t('tr.job.away'))),
    el('div', { class: 'tr-meta' }, el('b', null, toolName(j.model)), el('span', null, metaLine(j, j.seconds ? t('tr.st.secs', { n: j.seconds }) : ''))),
    j.status === 'queued' ? el('div', { class: 'tr-acts' }, el('button', { class: 'tr-a', type: 'button', 'data-tr': 'cancel', 'data-id': j.id }, t('tr.job.cancel'))) : null);
}
function failCard(j) {
  const rec = jobsRec()[j.id];
  const why = G.failMsg(j);
  const head = j.status === 'cancelled' ? t('tr.job.cancelled') : j.refunded ? t('tr.job.failed') : t('tr.job.failed0');
  return el('article', { class: 'tr-item tr-fail', 'data-sig': 'f:' + j.id + ':' + (rec ? 1 : 0) },
    el('div', { class: 'tr-vid tr-fv' }, el('span', { class: 'tr-fi2', html: svg(ICON.info, 22, 1.8) }), el('span', { class: 'tr-wt' }, head), why ? el('span', { class: 'tr-ws' }, why) : null),
    el('div', { class: 'tr-meta' }, el('b', null, toolName(j.model)), el('span', null, metaLine({ ...j, credits: 0 }))),
    el('div', { class: 'tr-acts' },
      rec ? el('button', { class: 'tr-a', type: 'button', 'data-tr': 'again', 'data-id': j.id }, t('tr.job.retry')) : null,
      el('button', { class: 'tr-a tr-ai', type: 'button', 'data-tr': 'hide', 'data-id': j.id, 'aria-label': t('tr.hide') }, ic(ICON.trash, 16))));
}
// il risultato come si usa: video col lettore, foto intera, audio col lettore sopra un'onda
function assetMedia(a) {
  const k = kindOf(a);
  if (k === 'image') return el('img', { class: 'tr-play tr-img', src: a.url || null, alt: '', loading: 'lazy', decoding: 'async' });
  if (k === 'audio') return audioBox(a);
  return el('video', { class: 'tr-play', src: a.url || null, controls: true, playsinline: true, preload: 'metadata' });
}
// audio: un player nostro (play, barra, tempo) al posto di quello del browser, che in una scheda stretta non si legge;
// sopra, l'inizio del testo, così si riconosce quale audio è. Ne suona uno alla volta.
const PLAY_IC = 'M8.5 6.2v11.6a.7.7 0 0 0 1.07.6l9.1-5.8a.7.7 0 0 0 0-1.2l-9.1-5.8a.7.7 0 0 0-1.07.6z';
const PAUSE_IC = 'M9 6.5v11M15 6.5v11';
const clock = (s) => { const n = Math.max(0, Math.floor(Number(s) || 0)); return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'); };
function audioBox(a) {
  const au = el('audio', { src: a.url || null, preload: 'metadata' });
  const ic = el('span', { class: 'tr-apb-i', html: svg(PLAY_IC, 17, 2) });
  const b = el('button', { class: 'tr-apb', type: 'button', 'aria-label': t('tr.a.play') }, ic);
  const r = el('input', { class: 'tr-apr', type: 'range', min: '0', max: '1000', step: '1', value: '0', 'aria-label': t('tr.a.seek') });
  const tm = el('span', { class: 'tr-apt' }, clock(a.duration));
  const dur = () => (Number.isFinite(au.duration) && au.duration > 0 ? au.duration : Number(a.duration) || 0);
  const show = () => {
    const d = dur(), p = d ? Math.min(1000, Math.round((au.currentTime / d) * 1000)) : 0;
    r.value = String(p);
    r.style.setProperty('--p', p / 10 + '%');
    tm.textContent = clock(au.currentTime > 0 ? au.currentTime : d);
  };
  const mode = () => {
    const on = !au.paused;
    ic.innerHTML = svg(on ? PAUSE_IC : PLAY_IC, 17, 2);
    b.setAttribute('aria-label', t(on ? 'tr.a.pause' : 'tr.a.play'));
    b.classList.toggle('on', on);
  };
  b.addEventListener('click', () => {
    if (!au.paused) { au.pause(); return; }
    for (const x of $$('.tr-aud audio')) if (x !== au) x.pause();
    au.play().catch(() => toast(t('js.err')));
  });
  r.addEventListener('input', () => { const d = dur(); if (d) au.currentTime = (Number(r.value) / 1000) * d; show(); });
  au.addEventListener('timeupdate', show);
  au.addEventListener('loadedmetadata', show);
  au.addEventListener('play', mode);
  au.addEventListener('pause', mode);
  au.addEventListener('ended', () => { au.currentTime = 0; mode(); show(); });
  const txt = String(a.prompt || '').trim().replace(/\s+/g, ' ');
  return el('div', { class: 'tr-aud' },
    txt ? el('p', { class: 'tr-aud-p' }, txt.length > 160 ? txt.slice(0, 160) + '…' : txt) : el('span', { class: 'tr-aud-i', html: svg(WAVE_IC, 34, 1.6) }),
    el('div', { class: 'tr-ap' }, b, r, tm), au);
}
function assetCard(a) {
  return el('article', { class: 'tr-item', 'data-sig': 'a:' + a.id, 'data-kind': kindOf(a) },
    el('div', { class: 'tr-vid' }, assetMedia(a), el('span', { class: 'tr-aitag' }, t('tr.ai'))),
    el('div', { class: 'tr-meta' }, el('b', null, toolName(a.model)), el('span', null, metaLine(a, a.duration ? t('tr.st.secs', { n: fmtSec(a.duration) }) : ''))),
    el('div', { class: 'tr-acts' },
      el('button', { class: 'tr-a', type: 'button', 'data-tr': 'dl', 'data-id': a.id }, ic(DL_IC, 15), t('tr.dl')),
      el('button', { class: 'tr-a', type: 'button', 'data-tr': 'rep', 'data-id': a.id }, t('tr.report')),
      el('button', { class: 'tr-a tr-ai', type: 'button', 'data-tr': 'del', 'data-id': a.id, 'aria-label': t('tr.del') }, ic(ICON.trash, 16))));
}

async function download(id, b) {
  b.disabled = true;
  try {
    const r = await G.library({ act: 'url', asset: id });
    if (r.url && String(r.url).startsWith(CFG.sb + '/storage/v1/')) {
      const a = el('a', { href: r.url, rel: 'noopener' });
      document.body.append(a); a.click(); a.remove();
    }
  } catch (e) { toast(G.errMsg(e)); }
  b.disabled = false;
}
async function cancelJob(id, b) {
  b.disabled = true;
  try {
    const r = await G.cancel(id);
    V.open = V.open.filter((x) => x.id !== id);
    if (r.job) V.failed = [r.job, ...V.failed.filter((x) => x.id !== id)];
    toast(t('tr.job.cancelled'));
    refresh();
  } catch (e) { toast(G.errMsg(e)); b.disabled = false; }
  paintList();
}
function hideFailed(id) {
  const h = hidden();
  if (!h.includes(id)) h.push(id);
  store.set(localStorage, HID, h);
  paintList();
}
// "Riprova con gli stessi file": i file di un lavoro non riuscito restano pronti fino a 24 ore
async function restoreJob(id) {
  const rec = jobsRec()[id];
  if (!rec || !TOOLS[rec.tool]) return;
  const f = form(rec.tool);
  slotsOf(f).forEach(dropSlot);
  Object.assign(f, { model: rec.model || '', params: rec.params || {}, prompt: rec.prompt || '', look: rec.look && typeof rec.look === 'object' ? rec.look : {}, video: null, image: null, refs: [], dec: { rights: false, faces: false } });
  V.restored[rec.tool] = true;
  GO(rec.tool);
  const gone = await putBack(rec.tool, rec.inputs || {});
  const ta = $('#tr-p');
  if (ta && cur === rec.tool) ta.value = f.prompt;
  if (gone) toast(t('tr.e.input_gone'));
  saveForms();
}

// ------------------------------------------------------------ pausa dopo i tentativi bloccati
// la mette il server (gen) dopo alcuni blocchi gravi: qui si dice fino a quando, perché, e si può chiedere di controllare
function pauseOn() {
  const p = V.pause;
  return p && Date.parse(p.until) > Date.now() ? p : null;
}
function setPause(p) {
  clearTimeout(V.pzT);
  V.pause = p && p.until && Date.parse(p.until) > Date.now() ? { until: p.until, asked: !!p.asked } : null;
  // alla fine della pausa il pulsante torna da solo (setTimeout regge al massimo circa 24 giorni)
  if (V.pause) V.pzT = setTimeout(() => { V.pause = null; if (cur) { paintGo(); requote(); } }, Math.min(Date.parse(V.pause.until) - Date.now() + 1000, 2e9));
  if (cur) paintGo();
}
// «fino alle 18:30», «fino a domani alle 9:00», oltre: con la data
function pzWhen(iso) {
  const at = new Date(iso), now = new Date();
  const time = dfmt(iso, { hour: '2-digit', minute: '2-digit' });
  const day = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diff = Math.round((day(at) - day(now)) / 864e5);
  if (diff <= 0) return t('tr.go.pz0', { time });
  if (diff === 1) return t('tr.go.pz1', { time });
  return t('tr.go.pzd', { date: dfmt(iso, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) });
}
function openPause() {
  const m = openModal('trm');
  if (!m) return;
  $('#trm-t').textContent = t('tr.pz.t');
  const body = $('#trm-b');
  const closeBtn = (main) => el('button', { class: main ? 'pw-go' : 'pw-link', type: 'button', 'data-close': '', ...(main ? { 'data-focus': '' } : {}) }, t('tr.pz.ok'));
  const end = (key) => { $('#trm-s').textContent = t(key); body.replaceChildren(closeBtn(true)); };
  const pz = pauseOn();
  if (!pz) { end('tr.pz.over'); return; }
  $('#trm-s').textContent = t('tr.pz.s');
  // il perché: decisione automatica secondo i Termini (sezione di Studio)
  const why = [];
  t('tr.pz.why').split(/(\{terms\})/).forEach((x) => {
    if (x === '{terms}') why.push(el('a', { href: CFG.links.terms + '#studio', target: '_blank', rel: 'noopener' }, t('auth.terms')));
    else if (x) why.push(x);
  });
  const head = el('p', { class: 'tr-pz-when' }, pzWhen(pz.until));
  const legal = el('p', { class: 'tr-legal' }, ...why);
  if (pz.asked) { body.replaceChildren(head, el('p', { class: 'tr-pz-msg' }, t('tr.pz.asked')), legal, closeBtn(true)); return; }
  const note = el('textarea', { class: 'tr-ta', rows: '3', maxlength: '500', placeholder: t('tr.pz.note'), 'aria-label': t('tr.pz.note') });
  const ask = el('button', { class: 'pw-go', type: 'button', 'data-focus': '' }, t('tr.pz.ask'));
  ask.addEventListener('click', async () => {
    ask.disabled = true;
    try {
      const r = await G.appeal(note.value.trim());
      if (!r || !r.paused) { setPause(null); end('tr.pz.over'); return; }
      setPause({ until: pz.until, asked: true });
      end(r.already ? 'tr.pz.asked' : 'tr.pz.sent');
    } catch (e) { ask.disabled = false; toast(G.errMsg(e)); }
  });
  body.replaceChildren(head, legal, note, ask, closeBtn(false));
}

// segnala un video (persona vera, personaggio noto, minore, contenuto): lo guarda il team
function openReport(id) {
  const m = openModal('trm');
  if (!m) return;
  $('#trm-t').textContent = t('tr.rep.t');
  $('#trm-s').textContent = t('tr.rep.s');
  const reasons = ['persona_reale', 'personaggio_pubblico', 'minore', 'contenuto', 'altro'];
  let reason = '';
  const send = el('button', { class: 'pw-go', type: 'button', disabled: true }, t('tr.rep.send'));
  const note = el('textarea', { class: 'tr-ta', rows: '3', maxlength: '500', placeholder: t('tr.rep.note'), 'aria-label': t('tr.rep.note') });
  const list = el('div', { class: 'tr-reasons', role: 'radiogroup', 'aria-label': t('tr.rep.t') }, ...reasons.map((r) => {
    const inp = el('input', { type: 'radio', name: 'tr-rep', value: r, id: 'tr-r-' + r });
    inp.addEventListener('change', () => { reason = r; send.disabled = false; });
    return el('label', { class: 'tr-reason', for: 'tr-r-' + r }, inp, el('span', null, t('tr.rep.' + r)));
  }));
  send.addEventListener('click', async () => {
    if (!reason) return;
    send.disabled = true;
    try { await G.library({ act: 'report', asset: id, reason, note: note.value.trim() }); closeModal('trm'); toast(t('tr.rep.done')); } catch (e) { send.disabled = false; toast(G.errMsg(e)); }
  });
  $('#trm-b').replaceChildren(list, note, send, el('button', { class: 'pw-link', type: 'button', 'data-close': '' }, t('tr.cancel')));
}
function confirmDel(id) {
  const m = openModal('trm');
  if (!m) return;
  $('#trm-t').textContent = t('tr.del.q');
  $('#trm-s').textContent = t('tr.del.s');
  const ok = el('button', { class: 'pw-go tr-danger', type: 'button' }, t('tr.del.ok'));
  ok.addEventListener('click', async () => {
    ok.disabled = true;
    try {
      await G.library({ act: 'del', asset: id });
      V.assets = V.assets.filter((a) => a.id !== id);
      closeModal('trm');
      toast(t('tr.del.done'));
      paintList();
    } catch (e) { ok.disabled = false; toast(G.errMsg(e)); }
  });
  $('#trm-b').replaceChildren(ok, el('button', { class: 'pw-link', type: 'button', 'data-close': '', 'data-focus': '' }, t('tr.cancel')));
}
