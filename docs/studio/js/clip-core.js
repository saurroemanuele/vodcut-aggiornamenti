// NoonFrame Studio · Clipping, i dati: link, file, stima, lavori, modifiche, stili salvati. Qui non si disegna niente: chi disegna si registra in UI.
// Parla con la funzione webclip. Quello che sa fare il server lo dice lui con «caps» (status): la pagina mostra solo quello, così va d'accordo
// anche con un server più vecchio (nessun caps: link, sei template, modifica di titolo, durata e formato).
import { t, CFG, LANG, on, emit } from './core.js';
import { ic, phone } from './ui.js';
import { signedIn, fn, hit, counts } from './session.js';
import { D, refresh } from './data.js';
import { lookOf, TPL, HOOKS, SUBS } from './cliplook.js';
import { carica } from './carica.js';

const KEEP_DAYS = 7;      // le clip restano 7 giorni
export const ASK_MAX = 200;
export const HOOK_MAX = 80;
export const W_MAX = 80;         // parole corrette per volta
const MAX_BYTES = 10 * 1024 ** 3;
export const FILE_ACCEPT = 'video/*,.mkv,.flv,.ts,.mts,.m2ts';
const URL_TTL = 50 * 60e3;       // i link firmati delle clip valgono un'ora: dopo 50 minuti si chiedono di nuovo
const DRAFT_TTL = 2 * 3600e3;    // link e testo scritti prima di entrare: due ore
const WAIT = 20e3;               // oltre, la risposta si dà per persa e si riprova
const SB_FILES = new RegExp('^' + String(CFG.sb || 'https://jhoidpugjjvvkjccyrxg.supabase.co').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '/');
const THUMB = /^https:\/\/(i\.ytimg\.com|i[0-9]\.ytimg\.com|static-cdn\.jtvnw\.net|images\.kick\.com)\//;
export const PLAT = { youtube: 'YouTube', twitch: 'Twitch', kick: 'Kick', drive: 'Drive' };
// da dove si parte: YouTube si nomina solo quando sul sito funziona (tools/youtube.py)
export const SOURCES = ['youtube', 'twitch', 'kick', 'drive'].filter((p) => p !== 'youtube' || CFG.yt);
const BAD = CFG.yt ? 'cl.e.link' : 'cl.e.link0';
export const PF_NAME = { tiktok: 'TikTok', reels: 'Reels', shorts: 'Shorts' };
// loghi veri delle piattaforme, a una tinta (Simple Icons, CC0): niente tessere colorate
const PLAT_D = {
  youtube: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
  twitch: 'M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z',
  kick: 'M1.333 0h8v5.333H12V2.667h2.667V0h8v8H20v2.667h-2.667v2.666H20V16h2.667v8h-8v-2.667H12v-2.666H9.333V24h-8Z',
  drive: 'M12.01 1.485c-2.082 0-3.754.02-3.743.047.01.02 1.708 3.001 3.774 6.62l3.76 6.574h3.76c2.081 0 3.753-.02 3.742-.047-.005-.02-1.708-3.001-3.775-6.62l-3.76-6.574zm-4.76 1.73a789.828 789.861 0 0 0-3.63 6.319L0 15.868l1.89 3.298 1.885 3.297 3.62-6.335 3.618-6.33-1.88-3.287C8.1 4.704 7.255 3.22 7.25 3.214zm2.259 12.653-.203.348c-.114.198-.96 1.672-1.88 3.287a423.93 423.948 0 0 1-1.698 2.97c-.01.026 3.24.042 7.222.042h7.244l1.796-3.157c.992-1.734 1.85-3.23 1.906-3.323l.104-.167h-7.249z',
};
export const platLogo = (p, s = 16) => (PLAT_D[p] ? `<svg class="plg" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${PLAT_D[p]}"/></svg>` : p === 'file' ? ic('clip', s, 1.5) : ic('link', s));
// fasi del lavoro, coi nomi del server di oggi e con quelli nuovi
const STAGE = { queued: 0, start: 0, download: 0, prepare: 1, analyze: 1, clips: 2, moments: 2, render: 3, upload: 4, done: 5 };
export const STEPS = ['dl', 'an', 'find', 'make', 'end'];
export const stageOf = (j) => (j.status === 'queued' ? 0 : STAGE[j.stage] ?? 0);

// ------------------------------------------------------------ link: come lo sistemerebbe il browser, nella forma che vuole il server
const LINKS = [/^https:\/\/(www\.|m\.)?twitch\.tv\/videos\/\d{5,14}(\?\S*)?$/, /^https:\/\/(www\.)?kick\.com\/[A-Za-z0-9_\-]{2,30}\/videos\/[0-9a-fA-F\-]{8,40}(\?\S*)?$/,
  /^https:\/\/(www\.|m\.)?youtube\.com\/(watch\?v=|live\/)[\w\-]{11}([&?]\S*)?$/, /^https:\/\/youtu\.be\/[\w\-]{11}(\?\S*)?$/,
  /^https:\/\/drive\.google\.com\/file\/d\/[A-Za-z0-9_\-]{20,}\/view(\?resourcekey=[A-Za-z0-9_\-]{1,80})?$/];
function normLink(raw) {
  let s = String(raw || '').replace(/[\u200b-\u200f\u2060\ufeff]/g, '').trim().replace(/\\/g, '/');
  const inText = s.match(/(?:^|[^A-Za-z])(h?t?tps?:?\/{1,3}[^\s<>"']+)/i);
  if (inText) s = inText[1];
  const sch = s.match(/^([A-Za-z]{3,7})(:?\/*|:)/);
  if (sch && sch[2] && /^(https?|htps?|ttps?|htttps?|hhttps?|httsp|htpps|httpss|hhtps)$/i.test(sch[1])) s = 'https://' + s.slice(sch[0].length).replace(/^\/+/, '');
  if (!/^https?:\/\//i.test(s) && /^(www\.|m\.)?(twitch\.tv|player\.twitch\.tv|clips\.twitch\.tv|kick\.com|youtube\.com|youtu\.be|drive\.google\.com)\//i.test(s)) s = 'https://' + s;
  let u;
  try { u = new URL(s.replace(/^http:/i, 'https:')); } catch (e) { return { url: String(raw || '').trim() }; }
  const h = u.hostname.toLowerCase().replace(/^(www|m|mobile)\./, ''), p = u.pathname.replace(/\/+$/, '');
  if (h === 'twitch.tv' || h === 'player.twitch.tv') {
    const id = (p.match(/^\/(?:\w{2,30}\/)?(?:videos?|v)\/(\d{5,14})$/) || [])[1] || (h === 'player.twitch.tv' && ((u.searchParams.get('video') || '').replace(/^v/, '').match(/^\d{5,14}$/) || [])[0]);
    if (id) return { url: 'https://www.twitch.tv/videos/' + id };
    if (/\/clip\//.test(p)) return { err: 'cl.e.clip' };
    if (h === 'twitch.tv' && /^\/\w{2,30}(\/(videos|about|schedule))?$/.test(p)) return { err: 'cl.e.channel' };
  }
  if (h === 'clips.twitch.tv') return { err: 'cl.e.clip' };
  if (h === 'kick.com') {
    const m = p.match(/^\/([A-Za-z0-9_\-]{2,30})\/videos\/([0-9a-fA-F\-]{8,40})$/);
    if (m) return { url: 'https://kick.com/' + m[1] + '/videos/' + m[2] };
    if (/\/clips?\//.test(p) || u.searchParams.get('clip')) return { err: 'cl.e.clip' };
    if (/^\/[A-Za-z0-9_\-]{2,30}(\/videos)?$/.test(p)) return { err: 'cl.e.channel' };
  }
  if (h === 'youtube.com' || h === 'music.youtube.com') {
    const v = u.searchParams.get('v'), m = p.match(/^\/(?:live|shorts|embed)\/([\w\-]{11})$/);
    const id = (v && /^[\w\-]{11}$/.test(v) ? v : null) || (m && m[1]);
    if (id) return { url: 'https://www.youtube.com/watch?v=' + id };
    if (/^\/(@[\w.\-]{2,40}|channel\/[\w\-]{10,40}|c\/[\w.\-]{2,40}|user\/[\w.\-]{2,40})(\/\w+)?$/.test(p)) return { err: 'cl.e.channel' };
  }
  if (h === 'youtu.be') { const m = p.match(/^\/([\w\-]{11})$/); if (m) return { url: 'https://www.youtube.com/watch?v=' + m[1] }; }
  // Google Drive: il link del file condiviso con chiunque abbia il link, sempre nella forma /file/d/<id>/view
  if (h === 'drive.google.com' || h === 'docs.google.com' || h === 'drive.usercontent.google.com') {
    if (/^\/(a\/[^/]+\/)?drive\/(u\/\d+\/)?(mobile\/)?folders\//.test(p) || (/^\/(embedded)?folderview$/.test(p) && u.searchParams.get('id'))) return { err: 'cl.e.drive' };
    const rk = /^[A-Za-z0-9_\-]{1,80}$/.test(u.searchParams.get('resourcekey') || '') ? u.searchParams.get('resourcekey') : '';
    let id = (p.match(/^(?:\/a\/[^/]+)?\/file(?:\/u\/\d+)?\/d\/([A-Za-z0-9_\-]{20,})(?:\/|$)/) || [])[1] || '';
    if (!id && /^\/(a\/[^/]+\/)?(open|uc|download)$/.test(p) && /^[A-Za-z0-9_\-]{20,}$/.test(u.searchParams.get('id') || '')) id = u.searchParams.get('id');
    if (id) return { url: 'https://drive.google.com/file/d/' + id + '/view' + (rk ? '?resourcekey=' + rk : '') };
  }
  return { url: s };
}
// il link buono, oppure la frase che dice cosa non va
export function readLink(raw) {
  if (!String(raw || '').trim()) return { url: '', err: '' };
  const n = normLink(raw);
  if (n.err) return { url: '', err: n.err };
  return LINKS.some((rx) => rx.test(n.url)) ? { url: n.url, err: '' } : { url: '', err: BAD };
}

// ------------------------------------------------------------ errori: sempre frasi nostre nella lingua della pagina, mai il testo del server
// Prima i codici (errorCode di un lavoro, why e code di una risposta), poi le frasi in italiano del server di oggi
const SRV = [
  [/YouTube.{0,60}in pausa/i, 'cl2.e.yt_pause'],
  [/link non e' supportato|link non è supportato|^Incolla il link/i, BAD],
  [/ancora in corso|ancora in diretta/i, 'cl.e.live'],
  [/YouTube in questo momento/i, 'cl.e.youtube'],
  [/non e' pubblic|non è pubblic/i, 'cl.e.private'],
  [/troppo grande/i, 'cl.e.drivebig'],
  [/bloccato i download/i, 'cl.e.drivequota'],
  [/\bMP4\b/, 'cl2.f.read'],
  [/Google Drive|non e' un video|non è un video|cartella/i, 'cl.e.drive'],
  [/Non trovo/i, 'cl.e.notfound'],
  [/troppo corto/i, 'cl.e.short'],
  [/fino a 6 ore/i, 'cl.e.long'],
  [/momenti abbastanza forti/i, 'cl.e.moments'],
  [/più di quanto sapevamo/i, 'cl2.e.costo'],
  [/Crediti non sufficienti|servono \d+ crediti/i, 'cl.e.nocredits'],
  [/Qualcosa non ha funzionato da parte nostra|interrotto da parte nostra/i, 'cl.e.ours'],
  [/server delle clip non risponde/i, 'cl.e.down'],
  [/trovare le clip/i, 'cl.e.find'],
  [/scaricare/i, 'cl.e.download'],
  [/leggere/i, 'cl.e.read'],
];
function srvKey(msg) {
  const s = String(msg || '');
  for (const [rx, k] of SRV) if (rx.test(s)) return k === 'cl.e.youtube' && can('file') ? 'cl2.e.yt_file' : k;
  return '';
}
const BY_CODE = { blocked: 'cl.e.blocked', paused: 'cl.e.paused', off: 'cl.e.paused', cap: 'cl.e.paused', limit: 'cl.e.limit', full: 'cl.e.full', rate: 'cl.e.rate', down: 'cl.e.down',
  short: 'cl.e.short', long: 'cl.e.long', trial_long: 'cl.e.long', credits: 'cl.e.nocredits', ours: 'js.err', costo: 'cl2.e.costo', no_clips: 'cl.e.moments', peek_cap: 'cl2.e.peek_cap',
  empty: 'cl2.f.empty', type: 'cl2.f.type', big: 'cl2.f.big', file: 'cl2.f.file', no_audio: 'cl2.f.no_audio', file_gone: 'cl2.f.gone', uploading: 'cl2.f.two',
  a_meta: 'cl2.f.cut', durata: 'cl2.f.cut', audio: 'cl2.f.read', no_video: 'cl2.f.read', grande: 'cl2.f.k4', solo_audio: 'cl2.f.only',
  moved: 'cl2.f.moved', net: 'cl2.f.net', replaced: 'cl2.f.replaced', server: 'cl2.f.server', closed: 'cl2.ed.closed', same: 'cl2.ed.same', clip_short: 'cl2.d.min', clip_long: 'cl2.d.max',
  look: 'cl2.ed.look', stale: 'cl2.ed.stale', none: 'cl2.w.none', styles_many: 'cl2.st.full', locked: 'cl.locked' };
const YT = ['yt_private', 'yt_age', 'yt_members', 'yt_paid', 'yt_premiere', 'yt_geo', 'yt_processing', 'yt_gone', 'yt_drm', 'yt_live', 'yt_music', 'yt_optout', 'yt_format', 'yt_big', 'yt_net', 'yt_slow', 'yt_pause'];
const OWN = ['yt_age', 'yt_members', 'yt_geo'];   // chi ha il video può caricarlo: si dice solo se il caricamento c'è
function codeTxt(c) {
  if (YT.includes(c)) return t('cl2.e.' + c) + (!can('file') ? '' : OWN.includes(c) ? ' ' + t('cl2.own') : c === 'yt_pause' ? ' ' + t('cl2.orfile') : '');
  return BY_CODE[c] ? t(BY_CODE[c]) : '';
}
// queste frasi dicono che i crediti sono tornati: valgono solo per un lavoro a cui erano stati scalati
const BACK = ['cl.e.ours', 'cl.e.find'];
export function errMsg(e) {
  if (!e) return t('js.err');
  if (e.net) return t(navigator.onLine ? 'js.err' : 'js.offline');
  if (e.code === 'busy') return t(e.status === 409 ? 'cl.e.one' : 'cl.e.full');
  if (e.code === 'cost' && num(e.data && e.data.cost) != null) return t('cl2.ed.now', { n: num(e.data.cost) });
  if (e.code === 'words_many') return t('cl2.w.max', { n: W_MAX });
  const x = codeTxt(e.data && e.data.why) || codeTxt(e.code);
  if (x) return x;
  const k = srvKey(e.data && typeof e.data.error === 'string' ? e.data.error : '');
  if (k) return t(BACK.includes(k) ? 'js.err' : k);
  if (e.code === 'link') return t(BAD);
  if (e.code === 'probe') return t('cl.e.read');
  return t('js.err');
}
// passa da solo (rete, server fermo, troppo traffico): con lo stesso video si può riprovare. Gli altri errori dipendono dal link o dal file,
// oppure riprovare non serve (YouTube in pausa)
const SOON = ['yt_net', 'yt_slow', 'yt_processing', 'net', 'server', 'replaced', 'rate', 'full', 'down', 'credits', 'file_gone', 'uploading'], STAY = ['limit', 'blocked', 'peek_cap', 'yt_pause'];
function passes(e) {
  const why = String((e.data && e.data.why) || ''), code = String(e.code || '');
  if (SOON.includes(why) || SOON.includes(code)) return true;
  return !YT.includes(why) && !STAY.includes(code) && (!!e.net || e.status === 429 || e.status >= 500 || errMsg(e) === t('js.err'));      // «Riprova tra poco» ha sempre il suo pulsante
}
// perché un lavoro non è riuscito: il codice, poi la frase del server, altrimenti «da parte nostra»
const jobCode = (j) => (j.errorCode === 'ours' ? '' : codeTxt(j.errorCode));
const jobKey = (j) => { const k = j.errorCode === 'ours' ? 'cl.e.ours' : srvKey(j.error) || srvKey(j.message) || 'cl.e.ours'; return BACK.includes(k) && !j.refunded ? 'js.err' : k; };
export const jobErr = (j) => jobCode(j) || t(jobKey(j));
// la frase dell'errore dice già che i crediti sono tornati
export const saysRefund = (j) => !jobCode(j) && BACK.includes(jobKey(j));

// ------------------------------------------------------------ numeri e date
export const num = (v) => (v == null || v === '' || isNaN(Number(v)) ? null : Number(v));
export function durTxt(sec) {
  const tm = Math.max(1, Math.round((Number(sec) || 0) / 60));
  if (tm < 60) return t('cl.m', { m: tm });
  return tm % 60 ? t('cl.hm', { h: Math.floor(tm / 60), m: tm % 60 }) : t('cl.h', { h: tm / 60 });
}
export const mmss = (s) => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
export const hms = (s) => { s = Math.max(0, Math.round(s || 0)); const h = Math.floor(s / 3600); return (h ? h + ':' : '') + String(Math.floor(s / 60) % 60).padStart(h ? 2 : 1, '0') + ':' + String(s % 60).padStart(2, '0'); };
export const scoreTone = (v) => (v == null ? '' : v >= 90 ? 'a' : v >= 75 ? 'b' : v >= 60 ? 'c' : 'd');
export const endOf = (j) => { const b = Date.parse(j.finished_at || j.created_at || ''); return b ? b + KEEP_DAYS * 864e5 : 0; };
const dayOf = (x) => { const d = new Date(x); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
// oggi, domani, tra n giorni: una clip sola, più clip, e in due parole accanto al numero di clip («ancora 3 giorni»)
const DEL = {
  one: ['cl.del.today', 'cl.del.tom', 'cl.del.in'],
  more: ['cl2.del.today', 'cl2.del.tom', 'cl2.del.in'],
  brief: ['cl2.left.today', 'cl2.left.tom', 'cl2.left.in'],
};
export function delTxt(j, brief) {
  const end = endOf(j);
  if (!end) return '';
  const d = dayOf(end) - dayOf(Date.now());      // giorni di calendario, come la data che si legge nel progetto
  return t(DEL[brief ? 'brief' : j.clips.length === 1 ? 'one' : 'more'][Math.max(0, Math.min(2, d))], { n: d });
}
export function bestPf(pf) {
  if (!pf || typeof pf !== 'object') return null;
  const e = Object.entries(pf).filter(([k, v]) => PF_NAME[k] && num(v) != null).sort((x, y) => y[1] - x[1]);
  return e.length && e[0][1] - (e[1] ? e[1][1] : 0) >= 3 ? e[0][0] : null;   // quasi pari: nessuna piattaforma in evidenza (come nell'app)
}
// quante clip escono (regola del server, massimo 12): parlato una ogni 3 minuti, altrimenti 8 all'ora; se il tipo non si sa si dice «fino a»
export function howMany(dur, kind) {
  const lim = (x) => Math.max(3, Math.min(12, Math.round(x))), talk = lim(dur / 180), other = lim(dur / 450);
  if (!(dur > 0)) return null;
  if (kind === 'podcast') return { n: talk, sure: true };
  return kind === 'gaming' ? { n: other, sure: true } : { n: Math.max(talk, other), sure: false };
}
// un titolo lungo tagliato a parola intera
export const cutTitle = (s, max = 72) => { const x = String(s || '').replace(/\s+/g, ' ').trim(); return x.length > max ? x.slice(0, max + 1).replace(/\s+\S*$/, '').replace(/[\s,;:–-]+$/, '') : x; };
export const sizeTxt = (b) => (b >= 1024 ** 3 ? (b / 1024 ** 3).toLocaleString(LANG, { maximumFractionDigits: 1 }) + ' GB' : Math.max(1, Math.round(b / 1048576)) + ' MB');

// ------------------------------------------------------------ statistiche del percorso (una volta per scheda o per lavoro, come la pagina clip)
export function step(d, key) {
  const k = 'nf.step.' + d + (key ? '.' + key : '');
  if (!counts()) return;
  try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { /* modalità privata: si conta lo stesso */ }
  hit('tab', d);
}

// ------------------------------------------------------------ memoria di questo dispositivo
export const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* modalità privata: resta per questa visita */ } },
};
export const visit = {      // finché la scheda è aperta
  get(k) { try { return JSON.parse(sessionStorage.getItem(k) || 'null'); } catch (e) { return null; } },
  set(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* come sopra */ } },
};

// ------------------------------------------------------------ stato
export const C = {
  open: false,                                      // la pagina del Clipping è aperta
  raw: '', ask: '', link: { url: '', err: '' },
  est: null, estFor: '', estBusy: false, estErr: '', estWhy: '', estSeq: 0, estT: 0,      // estWhy: cosa non va, 'link', 'file', 'again' (passa da solo) o 'stay' (YouTube in pausa: il link è giusto, riprovare non serve)
  file: null,                                       // il video dal computer: { name, size, state, p, phase, speed, left, stuck, upload, err, again, img, dur }
  lost: '',                                         // nome del file scelto prima di entrare: va scelto di nuovo
  tpl: 'auto', mode: 'auto', lang: '', touched: false,       // touched: scelto a mano per questo video
  jobs: [], jobsFor: '', jobsState: 'idle', listAt: 0, listBusy: false, miss: {}, jobBusy: {}, jobErr: {}, fails: 0,
  paid: null, perHour: 0, balance: null, caps: [], capsState: '', capsBusy: false,      // '' ancora non si sa, 'ok' l'ha detto il server, 'old' non lo dice
  busy: false, goErr: '', cancelling: '', stopping: '', pollT: 0, acctSig: '',
};
// chi disegna: paint() dopo ogni cambio, notify() per la campanella, edited() quando una modifica è finita
export const UI = { paint() {}, notify() {}, edited() {}, all: () => false };
const up = () => UI.paint();
export const uid = () => (D.user ? D.user.id : '');      // chi c'è adesso: una risposta arrivata dopo l'uscita o il cambio di account non vale più
const call = (body, { auth = true, ms = WAIT, name = 'webclip' } = {}) => Promise.race([
  fn(name, body, auth ? { auth: true } : undefined),
  new Promise((_, no) => { setTimeout(() => no(Object.assign(new Error('net'), { net: true, slow: true })), ms); }),
]);

// una risposta persa, o che non si legge: il server può aver fatto lo stesso quello che gli si è chiesto, e prima di dire che non va si guarda
const lost = () => Object.assign(new Error('lost'), { lost: true });

// ------------------------------------------------------------ cosa sa fare il server
const CAPS = ['look', 'edit_look', 'edit_all', 'words', 'base', 'styles', 'studio_mail', 'file'];
export const can = (c) => C.caps.includes(c);
function setCaps(list) {
  const ok = Array.isArray(list);
  if (!ok && C.capsState === 'ok') return;
  C.caps = ok ? CAPS.filter((c) => list.includes(c)) : [];
  C.capsState = ok ? 'ok' : 'old';
  store.set('nf.clip.caps', { at: Date.now(), caps: C.caps });
  if (!TPLS().includes(C.tpl) && !mineOf(C.tpl)) C.tpl = nearOld(C.tpl);
  if (can('styles') && signedIn()) syncStyles();
}
// chi non è entrato: lo dice la parte pubblica (se non risponde, si fa come col server di sempre)
async function guestCaps() {
  if (C.capsState || C.capsBusy) return;
  C.capsBusy = true;
  try { const r = await call({ op: 'caps' }, { auth: false, ms: 6000, name: 'webclip-pub' }); money(r); setCaps(r.caps); } catch (e) { if (!(e.net && C.caps.length)) setCaps(null); }
  C.capsBusy = false;
  up();
}

// ------------------------------------------------------------ template, i miei stili, scelta
const OLD_TPL = ['auto', 'classico', 'verde', 'riquadro', 'pulito', 'impatto', 'neon'];
export const TPLS = () => (can('look') ? ['auto', ...TPL] : OLD_TPL);
// lo stile di prima più vicino: serve al server che non conosce «look»
const NEAR_S = { classico: 'classico', karaoke: 'verde', riquadro: 'riquadro', impatto: 'impatto', pulito: 'pulito', titolo: 'classico', intervista: 'pulito', gaming: 'classico' };
const NEAR_H = { classico: 'classico', verde: 'verde', box: 'box', neon: 'neon', pulito: 'pulito', impatto: 'impatto', titolo: 'classico', morbido: 'box', intervista: 'box', gaming: 'classico' };
export function oldOf(look) {
  if (!look || look.auto) return { subs: { style: 'classico', pos: 'auto', words: 'poche' }, hook: { on: !look || look.hook.on !== false, style: 'classico' } };
  const s = look.subs, h = look.hook;
  const style = s.box ? 'riquadro' : s.preset === 'classico' && String(s.hiColor).toUpperCase() === '#3DDC84' ? 'verde' : NEAR_S[s.preset] || 'classico';
  return { subs: { style, pos: ['centro', 'basso'].includes(s.pos) ? s.pos : 'auto', words: s.words === 'parola' || s.words === 'frase' ? s.words : 'poche' },
    hook: { on: h.on !== false, style: NEAR_H[h.preset] || 'classico' } };
}
const nearOld = (id) => (id === 'auto' || !TPL.includes(id) ? 'auto' : OLD_TPL.find((x) => x !== 'auto' && lookOf(x).hook.preset === NEAR_H[lookOf(id).hook.preset]) || 'classico');
function cleanLook(x) {
  if (!x || typeof x !== 'object') return null;
  const id = x.id === 'auto' || TPL.includes(x.id) ? x.id : 'mio', b = lookOf(id === 'mio' ? 'classico' : id), o = (v) => (v && typeof v === 'object' ? v : {});
  const hook = { ...(id === 'mio' ? { on: true } : b.hook), ...o(x.hook) }, subs = { ...b.subs, ...o(x.subs) };
  if (!HOOKS[hook.preset]) hook.preset = 'classico';
  if (!SUBS[subs.preset]) subs.preset = 'classico';
  return { id, auto: id === 'auto' || !!x.auto, hook, subs, badge: { ...b.badge, ...o(x.badge) } };
}

const SK = 'nf.clipstyles', MAX_STYLES = 40;
const newId = () => Math.random().toString(36).slice(2, 10);
const MODES = ['auto', 'podcast', 'gaming', 'fit'], oneOf = (v, list, d) => (list.includes(v) ? v : d);
export const LANGS = ['', 'it', 'en', 'fr', 'de', 'pt', 'es'];
function cleanStyle(x) {
  const look = x && typeof x === 'object' ? cleanLook(x.look) : null;
  if (!look) return null;
  return { id: /^[\w-]{1,24}$/.test(String(x.id)) ? String(x.id) : newId(), name: String(x.name || '').slice(0, 30), look, mode: oneOf(x.mode, MODES, 'auto'), lang: oneOf(x.lang, LANGS, ''),
    ...(x.o && typeof x.o === 'object' ? { o: x.o } : {}) };
}
// gli stili della pagina di prima (cinque sottotitoli, sei titoli) diventano stili nuovi; o = le scelte di prima, per il server che le vuole così
function fromOld(x) {
  const o = x && typeof x === 'object' ? x : {}, s = o.subs || {}, h = o.hook || {};
  const old = { mode: oneOf(o.mode, MODES, 'auto'), subs: { style: oneOf(s.style, ['classico', 'verde', 'riquadro', 'pulito', 'impatto'], 'classico'), pos: oneOf(s.pos, ['auto', 'centro', 'basso'], 'auto'), words: oneOf(s.words, ['parola', 'poche', 'frase'], 'poche') },
    hook: { on: h.on !== false, style: oneOf(h.style, ['classico', 'verde', 'box', 'neon', 'pulito', 'impatto'], 'classico') } };
  const l = lookOf(old.subs.style);
  l.id = 'mio';
  l.subs.pos = old.subs.pos;
  l.subs.words = old.subs.words === 'poche' ? 'tre' : old.subs.words;
  if (l.hook.preset !== old.hook.style) l.hook = { preset: old.hook.style, anim: 'pop' };
  l.hook.on = old.hook.on;
  return { look: l, mode: old.mode, lang: '', o: old };
}
export const ST = { list: [], cur: '', was: '', rev: 0, base: [], who: '', state: '', err: false };      // base e was: stili e predefinito dell'ultima volta che erano uguali a quelli dell'account
function readStyles() {
  const s = store.get(SK);
  let list = [], cur = '';
  if (s && s.v === 2) { list = Array.isArray(s.list) ? s.list : []; cur = s.cur; Object.assign(ST, { rev: num(s.rev) || 0, base: Array.isArray(s.base) ? s.base : [], was: String(s.was ?? (num(s.rev) ? s.cur : '') ?? ''), who: String(s.who || '') }); }
  else if (s && Array.isArray(s.list)) { list = s.list.map((x) => ({ id: x && x.id, name: x && x.name, ...fromOld(x && x.o) })); cur = s.mode === 'mine' ? s.cur : ''; }
  else { const old = store.get('nf.opts'); if (old && typeof old === 'object') { list = [{ id: newId(), name: '', ...fromOld(old) }]; cur = store.get('nf.sty') === 'auto' ? '' : list[0].id; } }
  ST.list = list.map(cleanStyle).filter(Boolean).slice(0, MAX_STYLES);
  ST.cur = ST.list.some((x) => x.id === cur) ? cur : '';
  if (C.tpl.startsWith('s:') && !mineOf(C.tpl)) C.tpl = 'auto';      // tolto in un'altra scheda
}
const writeStyles = () => store.set(SK, { v: 2, list: ST.list, cur: ST.cur, was: ST.was, rev: ST.rev, base: ST.base, who: ST.who });
const noStyles = () => Object.assign(ST, { list: [], base: [], cur: '', was: '', rev: 0, who: '' });
// quelli che si possono usare con questo server
export const mine = () => (can('look') ? ST.list : ST.list.filter((x) => x.o));
export const mineOf = (id) => (String(id).startsWith('s:') ? ST.list.find((x) => 's:' + x.id === id) || null : null);
// uno stile per i video da gioco: lo dice il formato salvato con lui, oppure il suo titolo (nato dal template Gaming)
export const gameStyle = (x) => x.mode === 'gaming' || (x.mode === 'auto' && !x.look.auto && x.look.hook.preset === 'gaming');
export const styleName = (x) => x.name || t('cl.sty.n', { n: ST.list.indexOf(x) + 1 });
export const tplName = (id) => { const s = mineOf(id); return s ? styleName(s) : t('cl2.t.' + (TPL.includes(id) ? id : 'auto')); };
// due stili si vedono uguali? Il nome del template non conta; con l'automatico contano solo acceso, spento e nome del canale
const val = (v) => (typeof v === 'string' ? (/^#[0-9a-f]{6}$/i.test(v) ? v.toUpperCase() : v) : typeof v === 'number' ? +v.toFixed(4) : v);
const flat = (o) => Object.keys(o).sort().map((k) => [k, val(o[k])]);
const lookSig = (l) => JSON.stringify(l.auto ? [1, l.hook.on !== false, l.subs.on !== false, flat(l.badge)] : [0, flat(l.hook), flat(l.subs), flat(l.badge)]);
export const sameLook = (a, b) => !!a && !!b && lookSig(a) === lookSig(b);
// da che template (o da quale dei miei stili) viene lo stile di un lavoro o di una clip: '' se non è nessuno di questi
export function tplOf(l) {
  if (!l) return '';
  if (l.id !== 'mio' && sameLook(l, lookOf(l.id))) return l.id;
  const my = ST.list.find((x) => sameLook(x.look, l));
  return my ? 's:' + my.id : '';
}
export const lookName = (l) => (l ? tplOf(l) ? tplName(tplOf(l)) : t('cl2.t.' + l.id) : '');
function chosenLook() { const s = mineOf(C.tpl); return s ? s.look : lookOf(C.tpl); }
// col server di sempre «Automatico» è il classico giallo: l'anteprima lo dice
export const seenLook = (id) => { const s = mineOf(id); return s ? s.look : lookOf(id === 'auto' && !can('look') ? 'classico' : id); };
// lo stile da mandare al server per un template: con «Automatico» sceglie lui
export const lookToSend = (id) => { const s = mineOf(id); return s ? s.look : lookOf(id); };
// nelle modifiche un server che non prende lo stile intero (edit_look) cambia solo i sottotitoli, coi sei di sempre: il titolo resta com'è, e l'anteprima pure
export const editIds = (all) => (can('look') && !can('edit_look') ? OLD_TPL.slice(1) : all);
export const editLook = (id, was) => (can('edit_look') ? lookToSend(id) : { ...seenLook(id), id: 'mio', auto: false, hook: was.hook });
export function pick(id, auto) {
  const s = mineOf(id);
  if (!s && !TPLS().includes(id)) return;
  C.tpl = id;
  if (!auto) { C.touched = true; C.goErr = ''; }
  if (s) { if (s.mode !== 'auto') C.mode = s.mode; if (s.lang) C.lang = s.lang; }
  saveChoice();
}
export const saveChoice = () => store.set('nf.clip.scelte', { tpl: C.tpl, mode: C.mode, lang: C.lang });

// salva sul dispositivo subito, sull'account poco dopo
let syncT = 0;
function saveStyles() {
  writeStyles();
  if (!can('styles') || !signedIn()) return;
  clearTimeout(syncT);
  syncT = setTimeout(pushStyles, 500);
}
export function putStyle(x) {
  const s = cleanStyle(x), i = ST.list.findIndex((y) => y.id === s.id);
  if (i >= 0) ST.list[i] = s; else if (ST.list.length < MAX_STYLES) ST.list.push(s); else return null;
  saveStyles();
  return s;
}
export const newStyle = (look, name) => putStyle({ id: newId(), name: name || '', look, mode: 'auto', lang: '' });
export function dropStyle(id) {
  ST.list = ST.list.filter((x) => x.id !== id);
  if (ST.cur === id) ST.cur = '';
  if (C.tpl === 's:' + id) { C.tpl = 'auto'; saveChoice(); }
  saveStyles();
}
export const fullStyles = () => ST.list.length >= MAX_STYLES;
const same = (a, b) => JSON.stringify([a.name, a.look, a.mode, a.lang]) === JSON.stringify([b.name, b.look, b.mode, b.lang]);
// unisce quello che c'è qui con quello dell'account, partendo dall'ultima volta che erano uguali: vince chi ha cambiato
function merge(local, base, remote) {
  const out = [], by = (l, id) => l.find((x) => x.id === id);
  for (const r of remote) {
    const l = by(local, r.id), b = by(base, r.id);
    if (!l && b && same(b, r)) continue;                 // tolto qui
    out.push(l && (!b || !same(b, l)) ? l : r);
  }
  for (const l of local) if (!by(remote, l.id)) { const b = by(base, l.id); if (!b || !same(b, l)) out.push(l); }
  return out.slice(0, MAX_STYLES);
}
const cleanList = (l) => (Array.isArray(l) ? l : []).map(cleanStyle).filter(Boolean).slice(0, MAX_STYLES);
function takeStyles(r) {
  const remote = cleanList(r.list);
  ST.list = merge(ST.list, ST.base, remote);
  const cur = ST.cur !== ST.was ? ST.cur : String(r.cur || '');      // cambiato qui (anche tolto): vale quello di qui
  ST.cur = ST.list.some((x) => x.id === cur) ? cur : '';
  ST.was = String(r.cur || '');
  ST.rev = num(r.rev) || 0;
  ST.base = remote;
  ST.who = uid().slice(0, 8);
  writeStyles();
}
async function syncStyles() {
  const who = uid().slice(0, 8);
  if (!who || ST.state === who) return;
  ST.state = who;
  if (ST.who && ST.who !== who) noStyles();   // gli stili di un altro account non restano qui
  try {
    const r = await call({ op: 'styles' });
    if (uid().slice(0, 8) !== who) return;
    takeStyles(r);
    ST.err = false;
    if (JSON.stringify(ST.list) !== JSON.stringify(ST.base) || ST.cur !== ST.was) pushStyles();
  } catch (e) { if (uid().slice(0, 8) !== who) return; ST.state = ''; ST.err = !e.auth; }
  first();
  up();
}
let pushing = false;
async function pushStyles(again) {
  if (!can('styles') || !signedIn() || (pushing && !again)) { if (pushing) { clearTimeout(syncT); syncT = setTimeout(pushStyles, 900); } return; }
  pushing = true;
  const sent = ST.list.map(({ o, ...x }) => x), cur = ST.cur, who = uid();
  try {
    const r = await call({ op: 'styles', rev: ST.rev, cur, list: sent });
    if (uid() === who) {
      ST.rev = num(r.rev) || ST.rev + 1;
      ST.base = cleanList(r.list && r.list.length === sent.length ? r.list : sent);
      ST.was = cur;
      ST.who = who.slice(0, 8);
      ST.err = false;
      writeStyles();
    }
  } catch (e) {
    if (uid() !== who) { /* uscito nel frattempo: non si salva niente */ } else if (e.code === 'stale' && e.data && !again) { takeStyles(e.data); up(); await pushStyles(true); } else ST.err = !e.auth;
  }
  pushing = false;
  up();
}
// si parte dallo stile predefinito, finché non se ne sceglie un altro per questo video
export function first() {
  if (C.touched || !ST.cur || !mineOf('s:' + ST.cur) || !mine().some((x) => x.id === ST.cur)) return;
  pick('s:' + ST.cur, true);
}
export function setDefault(id) {
  ST.cur = ST.cur === id ? '' : id;
  if (ST.cur) { C.touched = false; first(); }
  saveStyles();
}

// ------------------------------------------------------------ link e stima
export function onLink(v, now) {
  C.raw = v;
  clearTimeout(C.estT);
  const l = readLink(v);
  C.link = l;
  C.goErr = '';
  C.lost = '';
  C.estWhy = l.err ? 'link' : '';
  if (l.url && C.file) dropFile();
  saveDraft();
  if (!l.url) {
    C.est = null; C.estFor = ''; C.estBusy = false; C.estSeq++;
    C.estErr = l.err && now ? t(l.err) : '';
    // mentre scrivi l'errore aspetta un attimo (il link potrebbe non essere finito)
    if (l.err && !now) C.estT = setTimeout(() => { if (C.link.err) { C.estErr = t(C.link.err); up(); } }, 900);
    up();
    return;
  }
  if (l.url === C.estFor && (C.est || C.estBusy)) { up(); return; }
  C.estErr = '';
  if (now) estimate(l.url);
  else { C.estT = setTimeout(() => estimate(l.url), 500); up(); }
}
async function estimate(url, quiet) {
  const my = ++C.estSeq;
  C.estFor = url;
  C.estBusy = true;
  if (!quiet) C.est = null;
  C.estErr = C.estWhy = '';
  up();
  try {
    const r = signedIn() ? await call({ op: 'estimate', url }, { ms: 90e3 }) : await call({ op: 'peek', url }, { auth: false, ms: 90e3, name: 'webclip-pub' });
    if (my !== C.estSeq) return;
    if (!r.platform && !num(r.duration)) throw lost();
    C.est = {
      platform: String(r.platform || ''), title: String(r.title || ''), channel: String(r.channel || ''), duration: num(r.duration) || 0,
      thumb: site(r.thumbnail), cost: num(r.cost) || 0, enough: r.enough !== false,
      kind: oneOf(r.kind, ['podcast', 'gaming'], ''),
    };
    if (Array.isArray(r.caps)) setCaps(r.caps);
    money(r);
    step('clip_paste');
  } catch (e) {
    if (my !== C.estSeq) return;
    C.est = null;
    if (e.auth) return;
    if (e.code === 'trial_out') C.paid = false; else { C.estErr = errMsg(e); C.estWhy = passes(e) ? 'again' : [e.code, e.data && e.data.why].includes('yt_pause') ? 'stay' : 'link'; }
  } finally {
    if (my === C.estSeq) { C.estBusy = false; up(); }
  }
}
export const retryLink = () => { if (C.link.url && !C.estBusy) estimate(C.link.url); };
// saldo, crediti all'ora e chi non ha mai pagato: li dicono la stima, l'elenco e il caricamento
function money(r) {
  if (num(r.perHour)) C.perHour = num(r.perHour);
  if (C.file && C.est && !C.est.cost) C.est.cost = costOf(C.est.duration);      // il file era già letto, mancava solo il prezzo
  if (!signedIn()) return;
  if (num(r.balance) != null) C.balance = num(r.balance);
  if (r.trialOut === true) C.paid = false;
  else if (r.trialOut === false && C.paid === null) C.paid = true;
}
export const balance = () => (C.balance != null ? C.balance : D.acct ? D.acct.balance : null);
// quanti crediti mancano per una spesa: la finestra dei piani li dice e si apre su quello che basta
export const gap = (cost) => Math.max(0, (cost || 0) - (balance() || 0));
const costOf = (sec) => (C.perHour && sec ? Math.max(10, Math.ceil(sec / 3600 * C.perHour)) : 0);
// il video è pronto per partire: link riconosciuto o file arrivato
export const ready = () => !!C.est && (C.file ? C.file.state === 'ok' : !!C.link.url);

// ------------------------------------------------------------ un video dal computer: copertina letta dal browser, caricamento a pezzi (carica.js)
const VIDEO = /\.(mp4|mov|m4v|mkv|webm|avi|flv|ts|mts|m2ts|mpg|mpeg|wmv|3gp)$/i;
const isVideo = (f) => !!f && (/^video\//.test(f.type) || VIDEO.test(f.name || ''));
let RAW = null, STOP = null;      // il file e chi lo ferma stanno fuori dallo stato
export function takeFile(f) {
  if (!f || C.busy) return;      // mentre il lavoro parte il video resta quello
  dropFile();
  clearTimeout(C.estT);
  C.estSeq++;
  Object.assign(C, { raw: '', link: { url: '', err: '' }, est: null, estFor: '', estBusy: false, estErr: '', estWhy: '', goErr: '', lost: '' });
  const bad = !f.size ? 'empty' : !isVideo(f) ? 'type' : f.size > MAX_BYTES ? 'big' : '';
  if (bad) { C.estErr = codeTxt(bad); C.estWhy = 'file'; saveDraft(); up(); return; }
  RAW = f;
  const me = C.file = { name: f.name, size: f.size, state: 'wait', p: 0, phase: '', speed: 0, left: null, stuck: false, upload: '', err: '', again: false, img: '', dur: 0 };
  C.est = { platform: 'file', title: f.name.replace(/\.[a-z0-9]{2,4}$/i, ''), channel: '', duration: 0, thumb: '', cost: 0, enough: true, kind: '' };
  saveDraft();
  peekFile(f).then((x) => {
    if (C.file !== me) return;
    Object.assign(me, x);
    if (C.est && !C.est.duration) { C.est.duration = x.dur; C.est.cost = costOf(x.dur); }
    if (C.est) C.est.thumb = x.img;
    if (x.dur && (x.dur < 120 || x.dur > 6 * 3600 + 60)) failFile(x.dur < 120 ? 'short' : 'long');
    up();
  });
  if (signedIn() && C.paid !== false) sendFile(); else up();
}
function failFile(code) {
  if (STOP) STOP.abort();
  STOP = null;
  if (C.file) Object.assign(C.file, { state: 'err', err: codeTxt(code) || t('js.err'), again: SOON.includes(code) });
}
// durata (al decimo come il server, così il prezzo non cambia a caricamento finito) e un fotogramma: chi non li sa leggere (MKV, HEVC…) va avanti senza
function peekFile(f) {
  return new Promise((ok) => {
    const v = document.createElement('video'), url = URL.createObjectURL(f), out = { dur: 0, img: '' };
    let over = false;
    const end = () => { if (over) return; over = true; clearTimeout(tm); URL.revokeObjectURL(url); v.removeAttribute('src'); v.load(); ok(out); };
    const tm = setTimeout(end, 9000);
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.onloadedmetadata = () => { if (isFinite(v.duration)) { out.dur = Math.round(v.duration * 10) / 10; v.currentTime = Math.min(v.duration * 0.2, 90); } else end(); };
    v.onseeked = () => {
      try {
        const k = Math.min(1, 640 / (v.videoWidth || 1)), c = document.createElement('canvas');
        c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
        if (c.width && c.height) { c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); out.img = c.toDataURL('image/jpeg', 0.78); }
      } catch (e) { /* formato che il browser non disegna */ }
      end();
    };
    v.onerror = end;
    v.src = url;
  });
}
async function sendFile() {
  const me = C.file, f = RAW;
  if (!me || !f || me.state === 'up' || me.state === 'ok') return;
  if (!can('file')) { me.state = 'wait'; up(); return; }
  me.state = 'up';
  me.err = '';
  const ctl = STOP = new AbortController();
  up();
  try {
    const r = await carica(f, {
      begin: (d) => fn('webclip', { op: 'upload_begin', ...d }, { auth: true }),
      done: (d) => fn('webclip', { op: 'upload_done', ...d }, { auth: true }),
      signal: ctl.signal,
      onProgress: (s) => { if (C.file !== me) return; Object.assign(me, { p: s.p || 0, phase: s.fase, speed: s.velocita || 0, left: s.restano, stuck: !!s.fermo, upload: s.upload || me.upload }); up(); },
    });
    if (C.file !== me) return;
    me.state = 'ok'; me.p = 1; me.stuck = false; me.upload = String(r.upload || me.upload);
    C.est = { ...C.est, title: C.est.title || String(r.title || ''), duration: num(r.duration) || me.dur, cost: num(r.cost) || 0, enough: r.enough !== false, kind: oneOf(r.kind, ['podcast', 'gaming'], ''), thumb: me.img };
    money(r);
    step('clip_paste');
  } catch (e) {
    if (C.file !== me || e.code === 'abort' || e.name === 'AbortError') return;
    if (e.auth) me.state = 'wait';
    else if (e.code === 'trial_out') { me.state = 'wait'; C.paid = false; }
    else { me.state = 'err'; me.err = errMsg(e); me.again = passes(e); if (e.code === 'credits') C.est.enough = false; }
  }
  if (STOP === ctl) STOP = null;
  up();
}
// il link scritto nella pagina d'ingresso (arrivo.js): come se fosse stato incollato qui. link: quello che c'è adesso
export const putLink = (v) => onLink(v, true);
export const link = () => C.link.url || '';
export const retryFile = () => { if (C.file && RAW) { C.file.state = 'wait'; sendFile(); } };
// il file non serve più: si ferma e si butta anche quello già arrivato
function dropFile() {
  const me = C.file, busy = STOP;
  if (busy) busy.abort();
  STOP = null; RAW = null;
  if (!me) return;
  C.file = null;
  C.est = null;
  if (me.upload && signedIn()) call({ op: 'upload_drop', upload: me.upload }).catch(() => {});
}
const uploading = () => !!C.file && C.file.state === 'up';
addEventListener('beforeunload', (e) => { if (uploading() && C.file.p > 0.01) { e.preventDefault(); e.returnValue = ''; } });
// si toglie il video scelto e si riparte
export function clearVideo() {
  if (C.busy) return;
  dropFile();
  clearTimeout(C.estT);
  C.estSeq++;
  Object.assign(C, { raw: '', link: { url: '', err: '' }, est: null, estFor: '', estBusy: false, estErr: '', estWhy: '', goErr: '', lost: '' });
  saveDraft();
  up();
}

// ------------------------------------------------------------ quello che hai scritto prima di entrare ti aspetta (due ore, solo in questa scheda)
export function saveDraft() {
  const has = C.raw || C.ask || C.file;
  visit.set('nf.clip.bozza', has ? { at: Date.now(), raw: C.raw.slice(0, 600), ask: C.ask, file: C.file ? C.file.name : '' } : null);
}
function readDraft() {
  const d = visit.get('nf.clip.bozza');
  if (!d || !(Date.now() - d.at < DRAFT_TTL)) return;
  C.raw = String(d.raw || '');
  C.ask = String(d.ask || '').slice(0, ASK_MAX);
  C.link = readLink(C.raw);
  C.lost = !C.raw && d.file ? String(d.file).slice(0, 120) : '';
  C.touched = true;
}

// ------------------------------------------------------------ lavori e clip: puliti campo per campo
const file = (v) => (typeof v === 'string' && SB_FILES.test(v) ? v : ''), site = (v) => (typeof v === 'string' && THUMB.test(v) ? v : '');
const pc = (v) => (num(v) == null ? null : Math.max(0, Math.min(100, Math.round(num(v)))));
// dove il motore mette le scritte su questa clip, in parti dello schermo (vedi view in cliplook.js). 0 o niente: il server non lo dice
const part = (v) => { const x = num(v) || 0; return x > 0 && x <= 1 ? x : 0; };
const band = (b) => Array.isArray(b) && b.length > 1 && b.every((x) => typeof x === 'number' && x >= 0 && x <= 1) && b[0] < b[1];
const MARKS = ['cam', 'top', 'spot', 'avoid', 'subY', 'subMax', 'chan'];
const cleanMarks = (c) => ({ cam: part(c.cam), top: part(c.top), spot: part(c.spot), avoid: Array.isArray(c.avoid) ? c.avoid.filter(band).slice(0, 12) : null, subY: part(c.subY), subMax: part(c.subMax), chan: [1, 2, 3].includes(c.chan) ? c.chan : null });
export const marks = (c) => Object.fromEntries(MARKS.map((k) => [k, c[k]]));
function cleanClip(c) {
  if (!c || typeof c !== 'object') return null;
  const pf = {};
  if (c.pf && typeof c.pf === 'object') for (const k of Object.keys(PF_NAME)) if (pc(c.pf[k]) != null) pf[k] = pc(c.pf[k]);
  return {
    n: Math.max(0, Math.round(num(c.n) || 0)), v: num(c.v) || 0, name: String(c.name || ''), score: pc(c.score), why: String(c.why || ''), hook: String(c.hook || ''), pf,
    dur: num(c.dur) || 0, a: num(c.a) || 0, b: num(c.b) || 0, locked: !!c.locked, layout: oneOf(c.layout, ['split', 'full', 'fit'], ''),
    kind: oneOf(c.kind, ['gaming', 'podcast', 'fit'], ''), auto: oneOf(c.auto, ['gaming', 'intervista'], ''),
    left: num(c.editsLeft), look: cleanLook(c.look), hasWords: !!c.hasWords, video: file(c.video), poster: file(c.poster), base: file(c.base),
    ...cleanMarks(c),
    typed: typeof c.typed === 'boolean' ? c.typed : null, kw: Array.isArray(c.kw) ? c.kw.filter((x) => typeof x === 'string' && x).slice(0, 3) : null,
  };
}
function cleanJob(j) {
  if (!j || typeof j !== 'object' || !/^[0-9a-f-]{36}$/i.test(String(j.id || ''))) return null;
  const st = ['queued', 'running', 'done', 'failed', 'cancelled'].includes(j.status) ? j.status : 'failed', e = j.editing && typeof j.editing === 'object' ? j.editing : null;
  return {
    id: String(j.id), url: String(j.url || ''), platform: String(j.platform || ''), status: st, stage: String(j.stage || ''), progress: Math.max(0, Math.min(1, num(j.progress) || 0)),
    message: String(j.message || ''), title: String(j.title || ''), duration: num(j.duration) || 0, credits: num(j.credits) || 0, refunded: !!j.refunded, error: String(j.error || ''), errorCode: String(j.errorCode || ''),
    clips: (Array.isArray(j.clips) ? j.clips : []).map(cleanClip).filter(Boolean), expired: !!j.expired, created_at: String(j.created_at || ''), finished_at: String(j.finished_at || ''),
    look: cleanLook(j.look), mode: oneOf(j.mode, MODES, ''), lang: oneOf(j.lang, LANGS, ''), eta: num(j.eta), locked: !!j.locked, thumb: site(j.thumbnail),
    editing: e ? { n: Math.round(num(e.n) || 0), progress: Math.max(0, Math.min(1, num(e.progress) || 0)), done: num(e.done), total: num(e.total), ns: Array.isArray(e.ns) ? e.ns.map(Number) : null } : null,
    editErr: j.editErr && typeof j.editErr === 'object' ? { n: Math.round(num(j.editErr.n) || 0), at: String(j.editErr.at || ''), left: Array.isArray(j.editErr.ns) ? j.editErr.ns.length : 0 } : null,
    editUntil: Date.parse(j.editUntil || '') || 0, editCost: num(j.editCost) == null ? 3 : num(j.editCost), at: 0,
  };
}
// com'è inquadrata una clip, coi nomi del disegno (cliplook.js): lo dice il server, altrimenti vale il formato scelto
export const LAY_KIND = { split: 'gaming', full: 'podcast', fit: 'fit' };
const KIND_LAY = { gaming: 'split', podcast: 'full', fit: 'fit' };
// il titolo l'ha scritto la persona? Nello stile da gioco sul video c'è il nome della clip, ma chi ne ha scritto uno vede il suo.
// Se il server non lo dice: in una clip mai modificata no, in una modificata sì, a meno che non sia proprio il nome
export const typedOf = (c) => (c.typed == null ? c.left !== 3 && cutTitle(c.hook) !== cutTitle(c.name) : c.typed);
export const kindOf = (j, c) => c.kind || LAY_KIND[c.layout] || (['gaming', 'fit'].includes(j.mode) ? j.mode : 'podcast');
export const layOf = (j, c) => KIND_LAY[c.kind] || c.layout || KIND_LAY[j.mode] || '';
// lo stile che si vede davvero: con «Automatico» ogni clip prende quello più adatto, e il server dice quale (auto)
export function onClip(look, auto) {
  if (!look || !look.auto || !auto) return look;
  const x = lookOf(auto);
  return { ...x, hook: { ...x.hook, on: look.hook.on !== false }, subs: { ...x.subs, on: look.subs.on !== false }, badge: look.badge || x.badge };
}
export const isRun = (j) => !!j && (j.status === 'queued' || j.status === 'running');
export const isOk = (j) => !!j && j.status === 'done' && !j.expired && j.clips.length > 0;
export const runJob = () => C.jobs.find(isRun) || null;
export const jobOf = (id) => C.jobs.find((j) => j.id === id) || null;
export const sorted = (j) => j.clips.slice().sort((x, y) => (y.score ?? -1) - (x.score ?? -1) || x.a - y.a);
const posterOf = (j) => (sorted(j).find((c) => c.poster) || {}).poster || '';
// un'immagine del progetto senza scritte sopra, se c'è
export const picOf = (j) => (sorted(j).find((c) => c.base) || {}).base || posterOf(j);
export const fresh = (j) => !!j && !!j.at && Date.now() - j.at < URL_TTL;
export const editable = (j) => isOk(j) && j.editUntil > Date.now();
// lo stile del progetto è quello della maggior parte delle clip: dopo «Cambia template» non è più quello con cui era partito
export function projLook(j) {
  const g = [[j.look, 0]];
  for (const c of j.clips) {
    if (c.locked) continue;
    const x = c.look ? g.find((y) => sameLook(y[0], c.look)) : g[0];
    if (x) x[1]++; else g.push([c.look, 1]);
  }
  return g.sort((a, b) => b[1] - a[1])[0][0];
}
// quanto costa una modifica: gratis finché ci sono, poi il prezzo del server. all = tutte le clip insieme
export const editPrice = (j, c) => (c.left == null || c.left > 0 ? 0 : j.editCost);
// lo stesso stile a tutte: le clip bloccate e quelle che ce l'hanno già non si rifanno
export const toRedo = (j, look) => j.clips.filter((c) => !c.locked && !sameLook(c.look || j.look, look));
export const allPrice = (j, look) => toRedo(j, look).reduce((s, c) => s + editPrice(j, c), 0);
// gli indirizzi firmati cambiano a ogni risposta: finché valgono si tengono quelli di prima, così copertine e video non si ricaricano
function putJob(j) {
  const i = C.jobs.findIndex((x) => x.id === j.id), old = i >= 0 ? C.jobs[i] : null;
  if (old) {
    const keep = fresh(old);
    let all = true;
    for (const c of j.clips) {
      const p = old.clips.find((x) => x.n === c.n), o = p && p.v === c.v ? p : null;
      if (o && keep) for (const k of ['video', 'poster', 'base']) c[k] = o[k] || c[k];
      if (o && !j.at) { c.hasWords = c.hasWords || o.hasWords; c.look = c.look || o.look; c.typed = c.typed == null ? o.typed : c.typed; c.kw = c.kw || o.kw; for (const k of MARKS) c[k] = c[k] || o[k]; }
      // l'elenco può non dire com'è inquadrata: vale quello che si sapeva, se il formato non è stato cambiato a mano
      if (p && !j.at) { c.kind = c.kind || (c.layout ? '' : p.kind); c.auto = c.auto || p.auto; }
      if (!c.video && !c.locked) all = false;
    }
    if (keep && all) j.at = old.at;
    if (!j.look) j.look = old.look;
    if (!j.title) j.title = old.title;
    if (!j.thumb) j.thumb = old.thumb;
    C.jobs[i] = j;
  } else C.jobs.unshift(j);
  return j;
}
// l'elenco dei lavori è cambiato: barra laterale, Libreria e Recenti si ridisegnano. Per i fotogrammi che arrivano e la percentuale no: basta la loro scheda (UI.paint)
let listSig = '';
function listChanged() {
  const s = C.jobs.map((j) => j.id + j.status + j.clips.length + (j.expired ? 'x' : '')).join(',');
  if (s !== listSig) { listSig = s; emit('work', { part: 'list' }); }
}

// la copertina del video di partenza: la tiene il server. Quello di prima no: la ricorda questa scheda (di un file c'è solo qui), e YouTube si ricava dal link
const COV = visit.get('nf.clip.cop') || {};
export function coverOf(j) {
  if (!j) return '';
  const yt = (j.url.match(/[?&]v=([\w-]{11})/) || [])[1];
  return COV[j.id] || j.thumb || (yt ? 'https://i.ytimg.com/vi/' + yt + '/hqdefault.jpg' : '');
}
// YouTube ci dà la copertina piccola, in 4:3 con due strisce nere. Quasi sempre ne esiste una grande in 16:9: appena arriva, le pagine usano quella
const BIG = {};
export function wide(u) {
  const id = (String(u || '').match(/ytimg\.com\/vi\/([\w-]{11})\/hqdefault\.jpg$/) || [])[1];
  if (!id) return u || '';
  if (BIG[id] == null) {
    BIG[id] = '';
    const im = new Image();
    im.referrerPolicy = 'no-referrer';
    im.onload = () => { if (im.naturalWidth > 640) { BIG[id] = im.src; up(); } };      // se non esiste arriva un riquadrino grigio
    im.src = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  }
  return BIG[id] || u;
}
// la misura piccola è già in 16:9: per le miniature, e dove le strisce si vedrebbero finché non arriva quella grande
export const small = (u) => String(u || '').replace(/(ytimg\.com\/vi\/[\w-]{11}\/)hqdefault\.jpg$/, '$1mqdefault.jpg');
export const noBars = (u) => small(wide(u));
function keepCover(id, img) {
  if (!img || !(THUMB.test(img) || img.startsWith('data:image/jpeg;base64,'))) return;
  const ids = Object.keys(COV);
  if (ids.length > 7) delete COV[ids[0]];
  COV[id] = img;
  visit.set('nf.clip.cop', COV);
}

// ------------------------------------------------------------ elenco, lavoro, avanzamento
let reading = null;      // la lettura in corso
export const loadJobs = () => (!uid() ? Promise.resolve() : C.listBusy ? reading : (reading = readJobs(uid())));
// quella in corso può essere partita prima di quello che è appena successo: si aspetta e si rilegge
const relist = async () => { if (C.listBusy) await reading; await loadJobs(); };
async function readJobs(who) {
  C.listBusy = true;
  C.jobsFor = who;
  if (!C.jobs.length) C.jobsState = 'load';
  up();
  try {
    const r = await call({ op: 'status', covers: true });
    if (uid() !== who) return;
    if (!Array.isArray(r.jobs)) throw lost();
    const list = r.jobs.map(cleanJob).filter(Boolean), was = C.jobs;
    // restano anche i lavori aperti dal loro indirizzo, più vecchi dell'elenco
    C.jobs = was.filter((x) => x.far && !list.some((j) => j.id === x.id));
    for (const j of list.slice().reverse()) { const o = was.find((x) => x.id === j.id); if (o) C.jobs.unshift(o); putJob(j); if (o) tell(o, j); }
    C.jobsState = 'ok';
    C.jobErr = {};
    C.listAt = Date.now();
    if (typeof r.paid === 'boolean') { if (C.paid === false && r.paid) step('pw_trial_paid'); C.paid = r.paid; }
    money(r);
    setCaps(r.caps);
    if (C.file && C.file.state === 'wait' && C.paid !== false) sendFile();
  } catch (e) {
    if (e.auth || uid() !== who) return;
    C.jobsState = C.jobs.length ? 'ok' : 'err';
    if (!C.capsState && !C.caps.length) setCaps(null);
  } finally { if (uid() === who) C.listBusy = false; }
  listChanged();
  up();
  schedule();
  covers();
}
export async function loadJob(id) {
  if (!D.user || C.jobBusy[id]) return;
  C.jobBusy[id] = true;
  const who = uid();
  try {
    const r = await call({ op: 'status', job: id });
    if (uid() !== who) return;
    const j = cleanJob(r.job);
    if (j) { const far = !jobOf(id); j.at = Date.now(); putJob(j); if (far) j.far = true; delete C.miss[id]; delete C.jobErr[id]; }
    money(r);
  } catch (e) {
    if (e.auth || uid() !== who) return;
    if (e.status === 404 || e.status === 400) { C.miss[id] = true; C.jobs = C.jobs.filter((x) => x.id !== id); } else C.jobErr[id] = true;
  } finally { delete C.jobBusy[id]; }
  listChanged();
  up();
  schedule();
}
// i fotogrammi delle clip: con l'elenco il server manda i primi tre di ogni progetto. Quello di prima li manda solo col singolo lavoro: si leggono uno per
// volta, con calma (tutti nel Clipping e in Libreria, altrove gli ultimi). Il primo progetto del Clipping si legge comunque: sul computer la sua scheda è più larga
const toRead = () => C.jobs.filter(isOk).slice(0, C.open || UI.all() ? 10 : 3);
export const coming = (j) => !j.at && !C.jobErr[j.id] && toRead().includes(j) && (!posterOf(j) || (C.open && !phone() && toRead()[0] === j && j.clips.length > 3));
let covering = false;
export async function covers() {
  if (covering) return;
  covering = true;
  for (let k = 0; k < 10; k++) {
    const j = toRead().find(coming);
    if (!j || !D.user) break;
    await loadJob(j.id);
    await new Promise((ok) => { setTimeout(ok, 150); });
  }
  covering = false;
}
// la pagina di un progetto o di una sua clip: se manca, o se la sua versione qui è vecchia, si chiede al server. Una volta sola finché non risponde
export function need(id, open) {
  if (open) delete C.jobErr[id];
  const j = jobOf(id);
  if (signedIn() && !C.jobErr[id] && (!j ? !C.miss[id] : isOk(j) && !fresh(j))) loadJob(id);
}
// pagina lasciata aperta oltre un'ora: gli indirizzi firmati delle clip non valgono più e si chiedono di nuovo
export function freshen(id) { const j = jobOf(id), old = !!j && isOk(j) && !fresh(j); if (old) loadJob(id); return old; }
// lo stesso per le copertine dell'elenco, che si vedono anche in Libreria e nella Home. bad: una non si è caricata. Se l'elenco è appena stato letto quella
// è di prima, basta ridisegnarla (clip.js)
let tried = 0, redo = 0;
export function relink(bad) {
  const age = Date.now() - C.listAt;
  if (!signedIn() || !C.jobs.length || C.listBusy) return;
  if (age < (bad ? 5 * 60e3 : URL_TTL)) { if (bad && !redo) redo = setTimeout(() => { redo = 0; up(); }, 100); return; }
  if (Date.now() - tried > 20e3) { tried = Date.now(); loadJobs(); }
}

// un lavoro in corso (o una modifica) si segue anche fuori dal clipping, più piano: così la campanella avvisa quando le clip sono pronte
const live = () => C.jobs.filter((j) => isRun(j) || j.editing);
export function schedule() {
  clearTimeout(C.pollT);
  C.pollT = 0;
  if (!D.user || !live().length) return;
  C.pollT = setTimeout(poll, document.hidden || !C.open ? 15000 : Math.min(30000, 4000 * 2 ** Math.min(3, C.fails)));
}
let polling = false;
export async function poll() {
  clearTimeout(C.pollT);
  C.pollT = 0;
  if (polling || !D.user) return;
  polling = true;
  const who = uid();
  for (const x of live()) {
    try {
      const r = await call({ op: 'status', job: x.id });
      if (uid() !== who) { polling = false; return; }
      const j = cleanJob(r.job), was = jobOf(x.id) || x;      // com'era adesso: intanto può averlo già aggiornato l'elenco
      money(r);
      C.fails = 0;
      if (j) { j.at = Date.now(); j.far = was.far; putJob(j); tell(was, j); }
    } catch (e) {
      if (e.auth) { polling = false; return; }
      if (e.status === 404) { C.miss[x.id] = true; C.jobs = C.jobs.filter((y) => y.id !== x.id); } else C.fails++;
    }
  }
  polling = false;
  listChanged();
  up();
  schedule();
}
// «2 clip sono rimaste com'erano» si legge finché si resta sul progetto: tornandoci dopo non c'è più
const SEEN = store.get('nf.clip.visto') || {};
export const seenErr = (id) => SEEN[id] || '';
export function sawErr(j) {
  const at = j.editErr.at, ids = Object.keys(SEEN);
  if (!at || SEEN[j.id] === at) return;
  if (ids.length > 19) delete SEEN[ids[0]];
  SEEN[j.id] = at;
  store.set('nf.clip.visto', SEEN);
}
// una modifica non riuscita: quella clip, oppure quante sono rimaste com'erano
export const badTxt = (j) => { const e = j.editErr; return !e || e.n || !e.left ? t('cl2.ed.bad') : e.left === 1 ? t('cl2.ed.badn1') : t('cl2.ed.badn', { n: e.left }); };
// com'è andata: campanella, statistiche, crediti nella barra in alto (restituiti se non è andata)
function tell(was, j) {
  const name = j.title || t('cl.untitled'), go = 'clip/' + j.id;
  if (isRun(was) && !isRun(j)) {
    C.goErr = '';      // «un video alla volta» non vale più
    if (j.status === 'done') { step('clip_done', j.id); UI.notify({ key: 'c:' + j.id, t: t('cl.done.toast'), s: name, i: 's-clip', go }); }
    else UI.notify({ key: 'cf:' + j.id, t: t(j.status === 'cancelled' ? 'cl.st.cancel' : 'cl.failed'), s: name, i: 's-clip', bad: 1, go });
    refresh();
  }
  if (was.editing && !j.editing && C.stopping !== j.id) {
    const n = was.editing.n, bad = !!j.editErr && j.editErr.n === n, ver = (x) => (x.clips.find((c) => c.n === n) || {}).v;
    if (n && !bad && ver(was) === ver(j)) return;      // fermata da un'altra scheda: la clip è com'era
    UI.notify({ key: 'ce:' + j.id + ':' + n + ':' + Date.now(), t: bad ? badTxt(j) : t(n ? 'cl2.ed.ok' : 'cl2.ed.okall'), s: name, i: 's-clip', ...(bad ? { bad: 1 } : {}), go: n ? go + '/' + n : go });
    UI.edited(j.id, n, bad);
    refresh();
  }
}

// ------------------------------------------------------------ azioni
function runOpts() {
  const s = mineOf(C.tpl), look = chosenLook(), old = s && s.o && !can('look') ? s.o : oldOf(look);
  return { mode: C.mode, subs: { ...old.subs }, hook: { ...old.hook }, prompt: C.ask.trim().slice(0, ASK_MAX), ...(can('look') ? { look } : {}) };
}
// fa partire il lavoro e restituisce il suo id ('' se non è partito: il motivo è in C.goErr)
export async function start() {
  if (!ready() || C.busy) return '';
  C.busy = true;
  C.goErr = '';
  up();
  const est = C.est, url = C.file ? '' : C.link.url, opts = runOpts(), tid = mineOf(C.tpl) ? 'mio' : C.tpl, had = C.jobs.map((x) => x.id), me = uid();
  // partito: il campo si libera per il prossimo video; le scelte restano (o tornano allo stile predefinito)
  const begun = (j) => {
    step('clip_start');
    step('clip_tpl_' + tid);
    refresh();
    keepCover(j.id, est.thumb);
    listChanged();
    schedule();
    RAW = null;
    Object.assign(C, { raw: '', ask: '', link: { url: '', err: '' }, est: null, estFor: '', estErr: '', estWhy: '', file: null, touched: false });
    saveDraft();
    first();
    return j.id;
  };
  try {
    const r = (await call({ op: 'start', ...(C.file ? { upload: C.file.upload } : { url }), lang: C.lang, opts, surface: 'studio', ui: LANG, ...(site(est.thumb) ? { thumbnail: est.thumb } : {}) }, { ms: 60e3 })) || {};
    if (uid() !== me) return '';
    money(r);
    const j = cleanJob(r.job) || cleanJob({ id: r.job, url, platform: est.platform, status: 'queued', stage: 'queued', title: est.title, duration: est.duration, credits: est.cost, created_at: new Date().toISOString() });
    if (!j) throw lost();
    if (!j.look && can('look')) j.look = opts.look;
    if (!j.title) j.title = est.title;
    if (!j.duration) j.duration = est.duration;
    putJob(j);
    return begun(j);
  } catch (e) {
    if (e.auth) throw e;
    if (uid() !== me) return '';
    // la risposta si è persa: il lavoro può essere partito lo stesso, coi crediti già presi. Senza rete si guarda appena torna
    if (e.net || e.lost || e.status >= 500) { await relist(); const j = C.jobs.find((x) => isRun(x) && !had.includes(x.id)); if (j) return begun(j); C.unsure = !!e.net; }
    if (e.code === 'trial_out') C.paid = false;
    else if (e.code === 'credits') { C.goErr = t('cl.e.nocredits'); if (C.est) C.est.enough = false; }
    else {
      C.goErr = e.slow ? t('cl.e.down') : errMsg(e);
      if (e.code === 'busy' && e.status === 409) loadJobs();
      if (e.code === 'file_gone' && C.file) failFile('file_gone');
    }
    return '';
  } finally { if (uid() === me) C.busy = false; up(); }
}
export async function cancel(id) {
  if (!id || C.cancelling) return '';
  C.cancelling = id;
  up();
  let err = '';
  try { await call({ op: 'cancel', job: id }, { ms: 45e3 }); refresh(); } catch (e) { if (!e.auth) err = errMsg(e); }
  C.cancelling = '';
  await loadJob(id);
  return err;
}
export async function remove(id) {
  await call({ op: 'remove', job: id }, { ms: 60e3 });
  C.miss[id] = true;
  C.jobs = C.jobs.filter((x) => x.id !== id);
  listChanged();
  up();
}
// una clip (n) o tutte (0). changes come li vuole il server: vedi la pagina della clip
// cost = i crediti letti accanto al pulsante: se nel frattempo sono cambiati il server non tocca niente e lo dice.
// Torna quante parole corrette il server ha saltato, perché intanto erano cambiate altrove
export async function edit(id, n, changes, cost) {
  const me = uid(), old = jobOf(id), v = (j) => (j ? j.clips.reduce((s, c) => s + (n && c.n !== n ? 0 : c.v), 0) : 0), was = v(old);
  let r;
  try {
    r = (await call({ op: 'edit', job: id, n, changes, cost }, { ms: 60e3 })) || {};
    if (uid() !== me) return 0;
    const j = cleanJob(r.job);
    if (!j) throw lost();
    j.at = Date.now();
    putJob(j);
  } catch (e) {
    if (uid() !== me) return 0;
    // risposta persa: la modifica può essere partita. 404: il progetto è stato eliminato altrove, e la sua pagina lo dice
    if (!e.net && !e.lost && e.status !== 404) throw e;
    await loadJob(id);
    const j = jobOf(id);
    if (!j || !(j.editing ? j.editing.n === n : v(j) > was)) throw e;
    r = {};
  }
  money(r);
  step('clip_edit');
  up();
  schedule();
  return num(r.skipped) || 0;
}
// ferma la modifica in corso: le clip già rifatte restano, le altre com'erano, e i crediti tornano. La sa fare chi prende gli stili interi
export const canStop = () => can('edit_look');
export async function stopEdit(id) {
  if (!id || C.stopping) return '';
  C.stopping = id;
  up();
  let err = '';
  try { await call({ op: 'cancel', job: id, edit: true }, { ms: 45e3 }); refresh(); } catch (e) { if (!e.auth) err = errMsg(e); }
  await loadJob(id);
  C.stopping = '';
  up();
  return err;
}
// le parole di una clip, coi tempi dentro la clip. Si tengono finché la clip non cambia
const WORDS = new Map();
export const forgetWords = (j, c) => WORDS.delete(j.id + ':' + c.n + ':' + c.v);
export async function words(j, c) {
  const k = j.id + ':' + c.n + ':' + c.v;
  if (!WORDS.has(k)) {
    const p = call({ op: 'words', job: j.id, n: c.n }).then((r) => (Array.isArray(r.words) ? r.words : []).filter(Array.isArray).map((w) => [num(w[0]) || 0, num(w[1]) || 0, String(w[2] ?? '').slice(0, 60)]));
    p.catch(() => WORDS.delete(k));
    WORDS.set(k, p);
  }
  return WORDS.get(k);
}

// ------------------------------------------------------------ avvio, dati dell'account, accesso e uscita
export function boot() {
  readStyles();
  const c = store.get('nf.clip.scelte'), k = store.get('nf.clip.caps');
  if (k && Array.isArray(k.caps) && Date.now() - k.at < 30 * 864e5) C.caps = CAPS.filter((x) => k.caps.includes(x));
  if (c && typeof c === 'object') { C.mode = oneOf(c.mode, MODES, 'auto'); C.lang = oneOf(c.lang, LANGS, ''); if (TPLS().includes(c.tpl) || mineOf(c.tpl)) C.tpl = c.tpl; }
  readDraft();      // prima: chi ha già scelto per questo video non torna allo stile predefinito
  first();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || !D.user) return;
    if (live().length) poll();
    // un'altra scheda può aver cominciato, cambiato o tolto qualcosa
    else if (C.open && Date.now() - C.listAt > 4e3) loadJobs();
    else relink();
  });
  addEventListener('storage', (e) => { if (e.key === SK && !(can('styles') && signedIn())) { readStyles(); up(); } });
  addEventListener('online', () => { C.fails = 0; if (live().length) poll(); if (C.unsure) { C.unsure = false; C.goErr = ''; loadJobs(); } else if (C.open && C.jobsState === 'err') loadJobs(); if (C.open && C.estWhy === 'again') retryLink(); });
  on('data', onData);
}
// dopo l'accesso i tuoi video si leggono subito (anche fuori dal clipping: servono a Libreria e Recenti);
// dopo un pagamento (saldo o piano cambiati) si rileggono lavori, paywall e stima
function onData() {
  const who = D.user ? D.user.id : '';
  if (who && C.jobsFor !== who) loadJobs();
  const sig = D.acct ? D.acct.balance + '|' + D.acct.plan : '';
  if (sig !== C.acctSig) {
    const had = C.acctSig;
    C.acctSig = sig;
    if (had && who) {
      C.balance = null; C.goErr = ''; loadJobs();
      if (C.link.url && !C.busy) estimate(C.link.url, true);
      // un file non si stima di nuovo: il prezzo è quello, si riguardano i crediti. Se il caricamento si era fermato per quelli, riparte
      else if (C.file && C.est && !C.est.enough) { C.est.enough = true; if (C.file.state === 'err') retryFile(); }
    }
  }
  up();
}
// apertura della pagina: quello che manca si chiede adesso
export function wake() {
  const who = uid();
  if (!C.busy) C.goErr = '';
  if (who && (C.jobsFor !== who || C.jobsState === 'err')) loadJobs();
  else if (who) { relink(); schedule(); covers(); } else guestCaps();
  if (C.link.url && (C.estFor !== C.link.url || C.estErr) && !C.estBusy) estimate(C.link.url, true);
}
// accesso o uscita: niente lavori o saldo di un altro account (link, file e scelte restano: sono di questo dispositivo)
export function reset() {
  clearTimeout(C.pollT);
  const keep = C.file ? C.est : null;
  Object.assign(C, { est: keep, estFor: '', estErr: '', estBusy: false, jobs: [], jobsFor: '', jobsState: 'idle', listBusy: false, miss: {}, jobBusy: {}, jobErr: {}, fails: 0, paid: null, balance: null,
    estWhy: '', busy: false, goErr: '', cancelling: '', stopping: '', pollT: 0, acctSig: '' });
  if (!D.user) { C.capsState = ''; if (ST.who) { noStyles(); writeStyles(); if (mineOf(C.tpl) == null && C.tpl.startsWith('s:')) { C.tpl = 'auto'; saveChoice(); } } }
  ST.state = '';
  if (C.file && C.file.state !== 'wait') { if (STOP) STOP.abort(); STOP = null; Object.assign(C.file, { state: 'wait', p: 0, upload: '' }); }
  WORDS.clear();
  listChanged();
}
