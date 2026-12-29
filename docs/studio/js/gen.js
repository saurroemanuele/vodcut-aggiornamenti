// NoonFrame Studio · funzione "gen": modelli, file caricati, preventivo, lavori e libreria.
// Il prezzo lo calcola sempre il server: quello che si vede qui è solo la sua copia.
// I file vanno solo nel nostro storage (link firmato dal server), mai direttamente al fornitore.
import { t, nfmt, CFG, LANG } from './core.js';
import { fn, signedIn } from './session.js';
import { mname } from './ui.js';

const call = (op, body, auth = true) => fn('gen', { op, lang: LANG, ...(body || {}) }, { auth });

// ---- modelli (con i prezzi e chi può usarli): una richiesta per stato dell'accesso
let modelsP = null, modelsFor = '';
let refsV = 2;   // il riquadro delle foto che capisce il server (campo refs dell'elenco dei modelli): 2 = personaggi e foto col nome, 1 = quello di prima
export const refs = () => refsV;
export function models(force) {
  const who = signedIn() ? 'in' : 'out';
  if (!force && modelsP && modelsFor === who) return modelsP;
  modelsFor = who;
  const p = call('models', {}, signedIn()).then((j) => { refsV = Number(j.refs) || 1; return j; }).then((j) => (Array.isArray(j.models) ? j.models : []).map((m) => (m && typeof m.name === 'string' ? { ...m, name: mname(m.name) } : m)));
  modelsP = p;
  p.catch(() => { if (modelsP === p) modelsP = null; });   // se non arriva, la prossima volta si richiede
  return p;
}
export function forgetModels() { modelsP = null; modelsFor = ''; }

export const quote = (b) => call('quote', b);
export const start = (b) => call('start', { surface: 'web', ...b });
export const consent = (versions) => call('consent', { versions });
export const jobs = () => call('jobs');
export const status = (job) => call('status', { job });
export const cancel = (job) => call('cancel', { job });
export const library = (b) => call('library', b);
export const getInput = (id) => call('input', { input: id });
// pausa dopo i tentativi bloccati: com'è adesso, e «Chiedi di controllare» (una volta per pausa, nota facoltativa)
export const guard = () => call('guard');
export const appeal = (note) => call('appeal', { note });

// ---- file: tipi e pesi massimi (gli stessi del server)
export const MAX = { video: 100 * 1024 * 1024, image: 15 * 1024 * 1024 };
export const ACCEPT = { video: 'video/mp4,video/quicktime,.mp4,.mov,.m4v', image: 'image/jpeg,image/png,image/webp' };
const MIME = { 'video/mp4': 'video', 'video/quicktime': 'video', 'image/jpeg': 'image', 'image/png': 'image', 'image/webp': 'image' };
const EXT = { mp4: 'video/mp4', m4v: 'video/mp4', mov: 'video/quicktime', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
// tipo del file (alcuni browser non lo danno per i .mov: si guarda l'estensione)
export function mimeOf(file, kind) {
  let m = String((file && file.type) || '').toLowerCase();
  if (!MIME[m]) m = EXT[String((file && file.name) || '').split('.').pop().toLowerCase()] || '';
  return m && (!kind || MIME[m] === kind) ? m : '';
}

// durata e misure lette dal browser prima di caricare (per dire subito "troppo lungo"); null se non ci riesce
export function probe(file, kind) {
  return new Promise((resolve) => {
    let url = '';
    try { url = URL.createObjectURL(file); } catch (e) { resolve(null); return; }
    const done = (v) => { clearTimeout(tm); resolve(v); };
    const tm = setTimeout(() => done(null), 5000);
    if (kind === 'image') {
      const im = new Image();
      im.onload = () => done({ url, width: im.naturalWidth, height: im.naturalHeight });
      im.onerror = () => done({ url });
      im.src = url;
      return;
    }
    const v = document.createElement('video');
    v.muted = true;
    v.preload = 'metadata';
    v.onloadedmetadata = () => done({ url, duration: Number.isFinite(v.duration) ? v.duration : null, width: v.videoWidth, height: v.videoHeight });
    v.onerror = () => done({ url });
    v.src = url;
  });
}

// caricamento: indirizzo firmato dal server, PUT del file con l'avanzamento, poi parte il controllo
export async function upload(file, mime, onProgress, signal) {
  const r = await call('upload', { mime, bytes: file.size });
  const url = String((r.upload && r.upload.url) || '');
  if (!url.startsWith(CFG.sb + '/storage/v1/')) throw Object.assign(new Error('upload_url'), { code: 'upload_failed' });
  await put(url, file, mime, onProgress, signal);
  const p = await call('prep', { input: r.input.id });
  return p.input || r.input;
}
function put(url, file, mime, onProgress, signal) {
  return new Promise((resolve, reject) => {
    if (signal && signal.aborted) { reject(Object.assign(new Error('abort'), { abort: true })); return; }
    const x = new XMLHttpRequest();
    x.open('PUT', url);
    x.setRequestHeader('content-type', mime);
    x.upload.onprogress = (e) => { if (e.lengthComputable && onProgress) onProgress(e.loaded / e.total); };
    x.onload = () => {
      if (x.status >= 200 && x.status < 300) resolve();
      else reject(Object.assign(new Error('put'), { status: x.status, code: x.status === 413 ? 'up_big' : 'upload_failed' }));
    };
    x.onerror = () => reject(Object.assign(new Error('net'), { net: true, code: 'upload_failed' }));
    x.onabort = () => reject(Object.assign(new Error('abort'), { abort: true }));
    if (signal) signal.addEventListener('abort', () => x.abort(), { once: true });
    x.send(file);
  });
}

// controllo del file sul nostro server: lo stato si chiede ogni 2 secondi circa, al massimo per 6 minuti
export async function waitInput(id, signal) {
  const end = Date.now() + 6 * 60000;
  let wait = 1500;
  while (Date.now() < end) {
    await sleep(wait, signal);
    wait = Math.min(3000, wait + 250);
    let j;
    try { j = await getInput(id); } catch (e) { if (e.net || e.code === 'rate') continue; throw e; }
    const i = j.input || {};
    if (['ready', 'bad', 'deleted'].includes(i.status)) return i;
  }
  return { id, status: 'bad', error: 'check_down' };
}
export function sleep(ms, signal) {
  return new Promise((res, rej) => {
    if (signal && signal.aborted) { rej(Object.assign(new Error('abort'), { abort: true })); return; }
    const tm = setTimeout(res, ms);
    if (signal) signal.addEventListener('abort', () => { clearTimeout(tm); rej(Object.assign(new Error('abort'), { abort: true })); }, { once: true });
  });
}

// ---- frasi per l'utente (i messaggi della funzione sono in italiano: qui ogni codice ha la sua frase in 6 lingue)
const PLAN = { starter: 'Starter', pro: 'Pro', ultimate: 'Ultimate' };
export const planName = (p) => PLAN[p] || 'Starter';
const SAME = {
  ref_small: 'image_small', ref_big: 'image_big', ref_ratio: 'image_ratio', input: 'input_gone', input_meta: 'input_gone',
  provider_down: 'provider', provider_params: 'provider', provider_reply: 'provider', input_link: 'provider',
  not_ready: 'paused', provider_off: 'paused', moderation_off: 'moderation_down', job: 'gone', asset: 'gone',
  scene_many: 'photos_many',
  bad_key: 'reload', bad_mode: 'reload', bad_request: 'reload', bad_price: 'reload', consent_version: 'reload', too_large: 'reload',
};
const CODES = ['auth', 'blocked', 'rate', 'free_full', 'soon', 'paused', 'busy', 'input_busy', 'provider', 'prompt_short', 'prompt_long', 'prompt_speech',
  'video_short', 'video_long', 'video_small', 'video_big', 'video_shot', 'video_cuts', 'image_small', 'image_big', 'image_ratio',
  'need_video', 'need_image', 'input_gone', 'in_type', 'in_size', 'model', 'cancel_late', 'bad_reason', 'moderation_down', 'studio_down', 'gone',
  'reload', 'upload_failed', 'up_big', 'declare_rights', 'declare_faces',
  // foto di riferimento
  'cast_many', 'photos_many', 'cast_name', 'cast_twice', 'cast_same', 'cast_photo', 'cast_photos', 'cast_unused', 'need_refs'];
const MOD = ['minori', 'sesso', 'persone_reali', 'violenza', 'odio', 'autolesionismo', 'illegale', 'inganno', 'sicurezza'];
export function errMsg(e) {
  if (!e) return t('js.err');
  if (e.auth) return t('tr.e.auth');
  if (e.net || !navigator.onLine) return t('js.offline');
  const d = e.data || {};
  const c = SAME[e.code] || e.code || '';
  if (c === 'plan') return t('tr.e.plan', { plan: planName(d.minPlan) });
  if (c === 'credits') return t('tr.e.credits', { n: nfmt(d.credits) });
  if (c === 'busy') return t('tr.e.busy', { max: Number(d.max) || 2 });
  if (c === 'rate_day') {   // limite di 24 ore: fra quanto si libera un posto, «7 h 23 min» in tutte le lingue
    const n = Math.ceil((d.wait > 0 ? d.wait * 1000 : Date.parse(d.at) - Date.now()) / 6e4), w = [n >= 60 ? `${Math.floor(n / 60)}\u00a0h` : '', n % 60 ? `${n % 60}\u00a0min` : ''].filter(Boolean).join('\u00a0');
    return n > 0 && d.max ? t('tr.e.rate_day', { max: d.max, w }) : t('tr.e.rate_day0');
  }
  if (c === 'price_changed') return t('tr.e.price_changed', { n: nfmt(d.credits) });
  // con until questo tentativo ha fatto partire la pausa: si dice subito
  if (c === 'prompt_blocked') return t('tr.mod.' + (MOD.includes(d.cat) ? d.cat : 'sicurezza')) + (d.until ? ' ' + t('tr.e.now_paused') : '');
  if (c === 'paused_user') return t('tr.e.paused_user');
  if (c === 'video_fps') return d.min ? t('tr.e.fps_min', { n: d.min }) : t('tr.e.fps_max', { n: d.max });
  if (c === 'refs_count') return Number(d.min) > 0 ? t('tr.e.refs_count', { min: d.min, max: d.max }) : t('tr.e.refs_max', { max: d.max });
  if (c === 'in_big') return Number(d.max) > MAX.image ? t('tr.e.big_video') : t('tr.e.big_image');
  if (CODES.includes(c)) return t('tr.e.' + c, { min: d.min, max: d.max, name: d.name || '' });
  return e.msg && LANG === 'it' ? e.msg : t('js.err');
}

// file che non ha passato il controllo
const MEDIA = ['sesso', 'abuso_minori', 'minori', 'violenza', 'odio', 'illegale', 'personaggio_pubblico'];
const IN = ['check_down', 'bad_file', 'bad_type', 'no_video', 'too_long', 'too_short', 'too_small', 'too_big', 'minor'];
// etichetta corta sul file rifiutato dal controllo (NSFW, Minorenne...): vuota per gli errori tecnici
const TAG = { sesso: 'nsfw', abuso_minori: 'minor', minori: 'minor', minor: 'minor', violenza: 'violence', odio: 'hate', illegale: 'illegal', personaggio_pubblico: 'famous' };
export function inputTag(i) {
  if (!i) return '';
  const k = i.error === 'blocked' ? (TAG[i.cat] || 'blocked') : (TAG[i.error] || '');
  return k ? t('tr.tag.' + k) : '';
}

export function inputMsg(i) {
  if (!i) return t('tr.in.bad_file');
  if (i.error === 'blocked') return t('tr.in.' + (MEDIA.includes(i.cat) ? i.cat : 'blocked'));
  return t('tr.in.' + (IN.includes(i.error) ? i.error : 'bad_file'));
}

// perché un lavoro non è riuscito (riga in più sotto "ti abbiamo restituito i crediti")
export function failMsg(j) {
  const e = String((j && j.error) || '');
  if ((j && j.status === 'cancelled') || e === 'cancelled') return t('tr.f.cancel');
  if (e === 'safety') return t('tr.f.safety');
  if (e === 'label_failed') return t('tr.f.label');
  // controllo del risultato e firma C2PA (gen dalla versione 21): i crediti tornano sempre
  if (e === 'result_blocked') return t('tr.f.result_blocked');
  if (e === 'result_check_down') return t('tr.f.result_check');
  if (e === 'mark_failed') return t('tr.f.mark');
  if (e.startsWith('copy_')) return t('tr.f.copy');
  if (['timeout', 'expired', 'stuck'].includes(e)) return t('tr.f.slow');
  if (e === 'provider_params') return t('tr.f.params');
  if (['provider_down', 'provider_reply', 'provider_error', 'input_link'].includes(e)) return t('tr.f.provider');
  return t('tr.f.other');
}
