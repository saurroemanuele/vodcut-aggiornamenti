// NoonFrame Studio · Clipping (proposta 36). Incolli il link (YouTube, Twitch, Kick, Google Drive), scegli lo stile e il nostro server
// trova i momenti migliori e monta le clip verticali 9:16. Usa la funzione webclip così com'è: estimate, start, status, cancel.
// Le clip del clipping non si modificano (niente Modifica, niente Allunga): si guardano e si scaricano.
// Chi non è entrato vede l'anteprima del video (webclip-pub, peek) e poi accede; chi non ha mai pagato vede il paywall al posto del pulsante.
// Comandi a sinistra (link, cosa cercare, stile), a destra i tuoi video (avanzamento, clip pronte) e «Come escono».
import { t, $, el, nfmt, eur, dfmt, toast, svg, CFG, on, emit } from './core.js';
import { esc, ic, vid, RM, phone } from './ui.js';
import { signedIn, fn, hit } from './session.js';
import { D, offerForPlan, planOf, salePlans, refresh } from './data.js';
import { openModal, closeModal, openAuth, openPlans, confirmBox } from './modals.js';
import { S, seg as segHtml, dd, goBtn, glideAll, setClipSource, thumb } from './kit.js';
import { shell } from './tools.js';
import { playerHtml, mountPlayer, playerKey } from './player.js';
import * as P from './pages.js';

const KEEP_DAYS = 7;
const URL_TTL = 50 * 60e3;   // i link firmati delle clip valgono un'ora: dopo 50 minuti si chiedono di nuovo
const ASK_MAX = 200;
const DL_IC = 'M12 4.5v11M7.5 11l4.5 4.5 4.5-4.5M5 19.5h14';
const LOCK_IC = 'M7.5 11V8a4.5 4.5 0 0 1 9 0v3M5.5 11h13v9.5h-13z';
const PREV_IC = 'M14.5 6l-6 6 6 6';
const NEXT_IC = 'M9.5 6l6 6-6 6';
const put = (box, ...kids) => box.replaceChildren(...kids.flat().filter((k) => k != null && k !== false));
const SB_FILES = new RegExp('^' + String(CFG.sb || 'https://jhoidpugjjvvkjccyrxg.supabase.co').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '/');
const THUMB = /^https:\/\/(i\.ytimg\.com|i[0-9]\.ytimg\.com|static-cdn\.jtvnw\.net|images\.kick\.com)\//;
const PLAT = { youtube: 'YouTube', twitch: 'Twitch', kick: 'Kick', drive: 'Drive' };
const PF_NAME = { tiktok: 'TikTok', reels: 'Reels', shorts: 'Shorts' };
// loghi veri delle piattaforme, a una tinta (Simple Icons, CC0): niente tessere colorate
const PLAT_D = {
  youtube: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
  twitch: 'M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z',
  kick: 'M1.333 0h8v5.333H12V2.667h2.667V0h8v8H20v2.667h-2.667v2.666H20V16h2.667v8h-8v-2.667H12v-2.666H9.333V24h-8Z',
  drive: 'M12.01 1.485c-2.082 0-3.754.02-3.743.047.01.02 1.708 3.001 3.774 6.62l3.76 6.574h3.76c2.081 0 3.753-.02 3.742-.047-.005-.02-1.708-3.001-3.775-6.62l-3.76-6.574zm-4.76 1.73a789.828 789.861 0 0 0-3.63 6.319L0 15.868l1.89 3.298 1.885 3.297 3.62-6.335 3.618-6.33-1.88-3.287C8.1 4.704 7.255 3.22 7.25 3.214zm2.259 12.653-.203.348c-.114.198-.96 1.672-1.88 3.287a423.93 423.948 0 0 1-1.698 2.97c-.01.026 3.24.042 7.222.042h7.244l1.796-3.157c.992-1.734 1.85-3.23 1.906-3.323l.104-.167h-7.249z',
};
const platLogo = (p, s = 16) => (PLAT_D[p] ? `<svg class="pl" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${PLAT_D[p]}"/></svg>` : ic('link', s));
const STAGE = { queued: 0, start: 0, download: 0, prepare: 1, clips: 2, render: 3, upload: 3, done: 4 };
const STEPS = ['dl', 'an', 'find', 'make', 'end'];

// ------------------------------------------------------------ link: come lo sistemerebbe il browser, nella forma che vuole il server
const LINKS = [/^https:\/\/(www\.|m\.)?twitch\.tv\/videos\/\d{5,14}(\?\S*)?$/, /^https:\/\/(www\.)?kick\.com\/[A-Za-z0-9_\-]{2,30}\/videos\/[0-9a-fA-F\-]{8,40}(\?\S*)?$/,
  /^https:\/\/(www\.|m\.)?youtube\.com\/(watch\?v=|live\/)[\w\-]{11}([&?]\S*)?$/, /^https:\/\/youtu\.be\/[\w\-]{11}(\?\S*)?$/,
  /^https:\/\/drive\.google\.com\/file\/d\/[A-Za-z0-9_\-]{20,}\/view(\?resourcekey=[A-Za-z0-9_\-]{1,80})?$/];
function normLink(raw) {
  let s = String(raw || '').replace(/[​-‏⁠﻿]/g, '').trim().replace(/\\/g, '/');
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
function readLink(raw) {
  if (!String(raw || '').trim()) return { url: '', err: '' };
  const n = normLink(raw);
  if (n.err) return { url: '', err: n.err };
  return LINKS.some((rx) => rx.test(n.url)) ? { url: n.url, err: '' } : { url: '', err: 'cl.e.link' };
}

// ------------------------------------------------------------ messaggi del server (in italiano) → frase nella lingua della pagina
// Le frasi del server delle clip parlano ancora di "live": qui diventano le nostre, che dicono "video".
const SRV = [
  [/link non e' supportato|link non è supportato/i, 'cl.e.link'],
  [/ancora in corso|ancora in diretta/i, 'cl.e.live'],
  [/YouTube in questo momento/i, 'cl.e.youtube'],
  [/non e' pubblic|non è pubblic/i, 'cl.e.private'],
  [/troppo grande/i, 'cl.e.drivebig'],
  [/bloccato i download/i, 'cl.e.drivequota'],
  [/Google Drive|non e' un video|non è un video|cartella/i, 'cl.e.drive'],
  [/Non trovo/i, 'cl.e.notfound'],
  [/troppo corto/i, 'cl.e.short'],
  [/fino a 6 ore/i, 'cl.e.long'],
  [/momenti abbastanza forti/i, 'cl.e.moments'],
  [/Crediti non sufficienti|servono \d+ crediti/i, 'cl.e.nocredits'],
  [/Qualcosa non ha funzionato da parte nostra|interrotto da parte nostra/i, 'cl.e.ours'],
  [/server delle clip non risponde/i, 'cl.e.down'],
  [/trovare le clip/i, 'cl.e.find'],
  [/scaricare/i, 'cl.e.download'],
  [/leggere/i, 'cl.e.read'],
];
function srvKey(msg) {
  const s = String(msg || '');
  for (const [rx, k] of SRV) if (rx.test(s)) return k;
  return '';
}
const BY_CODE = { blocked: 'cl.e.blocked', paused: 'cl.e.paused', off: 'cl.e.paused', cap: 'cl.e.paused', limit: 'cl.e.limit', full: 'cl.e.full',
  rate: 'cl.e.rate', down: 'cl.e.down', short: 'cl.e.short', long: 'cl.e.long', trial_long: 'cl.e.long', credits: 'cl.e.nocredits' };
function errMsg(e) {
  if (!e) return t('js.err');
  if (e.net) return t(navigator.onLine ? 'js.err' : 'js.offline');
  if (e.code === 'busy') return t(e.status === 409 ? 'cl.e.one' : 'cl.e.full');
  if (BY_CODE[e.code]) return t(BY_CODE[e.code]);
  const k = srvKey(e.data && typeof e.data.error === 'string' ? e.data.error : '');
  if (k) return t(k);
  if (e.code === 'link') return t('cl.e.link');
  if (e.code === 'probe') return t('cl.e.read');
  return t('js.err');
}
function jobErr(j) {
  const k = srvKey(j.error) || srvKey(j.message);
  return t(k || (j.refunded ? 'cl.e.ours' : 'js.err'));
}

// ------------------------------------------------------------ numeri e date
const num = (v) => (v == null || v === '' || isNaN(Number(v)) ? null : Number(v));
function durTxt(sec) {
  const tm = Math.max(1, Math.round((Number(sec) || 0) / 60));
  if (tm < 60) return t('cl.m', { m: tm });
  return tm % 60 ? t('cl.hm', { h: Math.floor(tm / 60), m: tm % 60 }) : t('cl.h', { h: tm / 60 });
}
const mmss = (s) => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const hms = (s) => { s = Math.max(0, Math.round(s || 0)); const h = Math.floor(s / 3600); return (h ? h + ':' : '') + String(Math.floor(s / 60) % 60).padStart(h ? 2 : 1, '0') + ':' + String(s % 60).padStart(2, '0'); };
const scoreTone = (v) => (v == null ? '' : v >= 90 ? 'a' : v >= 75 ? 'b' : v >= 60 ? 'c' : 'd');
const endOf = (j) => { const b = Date.parse(j.finished_at || j.created_at || ''); return b ? b + KEEP_DAYS * 864e5 : 0; };
function delTxt(j) {
  const end = endOf(j);
  if (!end) return '';
  const d = Math.floor((end - Date.now()) / 864e5);
  return d <= 0 ? t('cl.del.today') : d === 1 ? t('cl.del.tom') : t('cl.del.in', { n: d });
}
function bestPf(pf) {
  if (!pf || typeof pf !== 'object') return null;
  const e = Object.entries(pf).filter(([k, v]) => PF_NAME[k] && num(v) != null).sort((x, y) => y[1] - x[1]);
  return e.length && e[0][1] - (e[1] ? e[1][1] : 0) >= 3 ? e[0][0] : null;   // quasi pari: nessuna piattaforma in evidenza (come nell'app)
}

// ------------------------------------------------------------ statistiche del percorso (una volta per scheda o per lavoro, come la pagina clip)
function step(d, key) {
  const k = 'nf.step.' + d + (key ? '.' + key : '');
  try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { /* modalità privata: si conta lo stesso */ }
  hit('tab', d);
}

// ------------------------------------------------------------ stili: automatico oppure i tuoi (uno per pagina social), salvati su questo dispositivo
const DEF = { mode: 'auto', subs: { style: 'classico', pos: 'auto', words: 'poche' }, hook: { on: true, style: 'classico' } };
const ROWS = [
  { id: 'kind', opts: ['auto', 'podcast', 'gaming', 'fit'], set: (o, v) => { o.mode = v; } },
  { id: 'subs', opts: ['classico', 'verde', 'riquadro', 'pulito', 'impatto'], set: (o, v) => { o.subs.style = v; } },
  { id: 'pos', opts: ['auto', 'centro', 'basso'], set: (o, v) => { o.subs.pos = v; } },
  { id: 'words', opts: ['parola', 'poche', 'frase'], set: (o, v) => { o.subs.words = v; } },
];
const HOOKS = ['classico', 'verde', 'box', 'neon', 'pulito', 'impatto'];
const MAX_STYLES = 8;
const SK = 'nf.clipstyles';
const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* modalità privata: resta per questa visita */ } },
};
const oneOf = (v, list, d) => (list.includes(v) ? v : d);
function cleanOpts(x) {
  const o = x && typeof x === 'object' ? x : {}, s = o.subs && typeof o.subs === 'object' ? o.subs : {}, h = o.hook && typeof o.hook === 'object' ? o.hook : {};
  return {
    mode: oneOf(o.mode, ROWS[0].opts, DEF.mode),
    subs: { style: oneOf(s.style, ROWS[1].opts, DEF.subs.style), pos: oneOf(s.pos, ROWS[2].opts, DEF.subs.pos), words: oneOf(s.words, ROWS[3].opts, DEF.subs.words) },
    hook: { on: h.on !== false, style: oneOf(h.style, HOOKS, DEF.hook.style) },
  };
}
const newId = () => Math.random().toString(36).slice(2, 10);
function loadStyles() {
  let s = store.get(SK);
  if (!s || typeof s !== 'object' || !Array.isArray(s.list)) {
    s = { list: [], cur: '', mode: 'auto' };
    // lo stile salvato dalla pagina clip di prima diventa il primo dei tuoi
    const old = store.get('nf.opts');
    if (old && typeof old === 'object') {
      const p = { id: newId(), name: '', o: cleanOpts(old) };
      s.list.push(p);
      s.cur = p.id;
      s.mode = store.get('nf.sty') === 'auto' ? 'auto' : 'mine';
    }
  }
  const list = s.list.filter((x) => x && typeof x === 'object').slice(0, MAX_STYLES)
    .map((x) => ({ id: /^[a-z0-9]{1,20}$/.test(String(x.id)) ? String(x.id) : newId(), name: String(x.name || '').slice(0, 30), o: cleanOpts(x.o) }));
  const cur = list.find((x) => x.id === s.cur) ? s.cur : list[0] ? list[0].id : '';
  return { list, cur, mode: s.mode === 'mine' && list.length ? 'mine' : 'auto' };
}
let ST = null;
const styles = () => ST || (ST = loadStyles());
const curStyle = () => { const s = styles(); return s.list.find((x) => x.id === s.cur) || null; };
const saveStyles = () => { const s = styles(); store.set(SK, { list: s.list, cur: s.cur, mode: s.mode }); };
const styleName = (p) => p.name || t('cl.sty.n', { n: styles().list.indexOf(p) + 1 });
const usedOpts = () => { const p = styles().mode === 'mine' ? curStyle() : null; return p ? p.o : DEF; };
function runOpts() {
  const o = usedOpts();
  return { mode: o.mode, subs: { ...o.subs }, hook: { ...o.hook }, prompt: C.ask.trim().slice(0, ASK_MAX) };
}

// ------------------------------------------------------------ stato
const C = {
  raw: '', ask: '',
  link: { url: '', err: '' },
  est: null, estFor: '', estBusy: false, estErr: '', estSeq: 0, estT: 0,
  jobs: [], jobsFor: '', jobsState: 'idle', paid: null, perHour: 0, balance: null,
  sel: '', job: null, jobAt: 0, jobBusy: '', jobErr: false,
  busy: false, goErr: '', cancelling: '', pollT: 0, acctSig: '',
  vi: -1,   // clip aperta nel visore
};
let open = false, API = {};

function cleanClip(c) {
  if (!c || typeof c !== 'object') return null;
  const pf = {};
  if (c.pf && typeof c.pf === 'object') for (const k of Object.keys(PF_NAME)) if (num(c.pf[k]) != null) pf[k] = Math.max(0, Math.min(100, Math.round(num(c.pf[k]))));
  return {
    n: Math.max(0, Math.round(num(c.n) || 0)), name: String(c.name || ''), score: num(c.score) == null ? null : Math.max(0, Math.min(100, Math.round(num(c.score)))),
    why: String(c.why || ''), hook: String(c.hook || ''), pf, dur: num(c.dur) || 0, a: num(c.a) || 0, b: num(c.b) || 0, locked: !!c.locked,
    video: typeof c.video === 'string' && SB_FILES.test(c.video) ? c.video : '', poster: typeof c.poster === 'string' && SB_FILES.test(c.poster) ? c.poster : '',
  };
}
function cleanJob(j) {
  if (!j || typeof j !== 'object' || !/^[0-9a-f-]{36}$/i.test(String(j.id || ''))) return null;
  const st = ['queued', 'running', 'done', 'failed', 'cancelled'].includes(j.status) ? j.status : 'failed';
  return {
    id: String(j.id), url: String(j.url || ''), platform: String(j.platform || ''), status: st, stage: String(j.stage || ''), progress: Math.max(0, Math.min(1, num(j.progress) || 0)),
    message: String(j.message || ''), title: String(j.title || ''), duration: num(j.duration) || 0, credits: num(j.credits) || 0, refunded: !!j.refunded, error: String(j.error || ''),
    clips: (Array.isArray(j.clips) ? j.clips : []).map(cleanClip).filter(Boolean), expired: !!j.expired, created_at: String(j.created_at || ''), finished_at: String(j.finished_at || ''),
  };
}
const isRun = (j) => !!j && (j.status === 'queued' || j.status === 'running');
const isOk = (j) => !!j && j.status === 'done' && !j.expired && j.clips.length > 0;
const runJob = () => C.jobs.find(isRun) || null;
const selJob = () => (C.job && C.job.id === C.sel ? C.job : C.jobs.find((j) => j.id === C.sel) || null);
const balance = () => (C.balance != null ? C.balance : D.acct ? D.acct.balance : null);
const sorted = (j) => j.clips.slice().sort((x, y) => (num(y.score) ?? -1) - (num(x.score) ?? -1) || x.a - y.a);
const posterOf = (j) => (j.clips.find((c) => c.poster) || {}).poster || '';
function putJob(j) {
  const i = C.jobs.findIndex((x) => x.id === j.id);
  if (i >= 0) C.jobs[i] = j; else C.jobs.unshift(j);
}
// l'elenco dei lavori è cambiato: barra laterale, Libreria e Recenti si ridisegnano (l'avanzamento in percentuale no)
let listSig = '';
function listChanged() {
  const s = C.jobs.map((j) => j.id + j.status + j.clips.length + (j.expired ? 'x' : '') + (posterOf(j) ? 'p' : '')).join(',');
  if (s !== listSig) { listSig = s; emit('work', { part: 'list' }); }
}

// ------------------------------------------------------------ i video del clipping nei tuoi lavori (Libreria, Recenti, ricerca)
function itemOf(j) {
  const pos = posterOf(j), bad = !isRun(j) && j.status !== 'done';
  return { id: 'c:' + j.id, src: 'clip', raw: j, tool: 'clip', kind: 'clip', state: isRun(j) ? 'run' : j.status === 'done' ? 'ok' : 'bad',
    title: j.title || t('cl.untitled'), model: PLAT[j.platform] || '', created: j.created_at, credits: j.refunded ? 0 : j.credits,
    dur: j.duration ? durTxt(j.duration) : '', poster: pos, why: bad && j.status !== 'cancelled' ? jobErr(j) : '',
    cover: !pos && j.status === 'done' ? coverHtml(j) : '' };
}
// clip già cancellate (dopo 7 giorni) o senza copertina: da dove viene il video e perché non c'è l'anteprima
function coverHtml(j) {
  return `<span class="th0 cv" aria-hidden="true"><span class="cv-l">${platLogo(j.platform, 22)}</span><span class="cv-t">${esc(stateOf(j))}</span></span>`;
}
// «Elimina» di un progetto: le clip si cancellano subito dal server (webclip, op remove), la riga sparisce dai tuoi lavori
function askRemove(id) {
  const j = C.jobs.find((x) => x.id === id);
  if (!j || isRun(j)) return;
  confirmBox({ title: t('cl.del.q'), text: t('cl.del.s'), ok: t('tr.del.ok'), danger: true, onOk: async () => {
    try {
      await fn('webclip', { op: 'remove', job: id }, { auth: true });
      C.jobs = C.jobs.filter((x) => x.id !== id);
      if (C.sel === id) { C.sel = ''; C.job = null; const nx = runJob() || C.jobs.find(isOk) || C.jobs[0]; if (nx) select(nx.id, true); }
      if (S.lib.sel === 'c:' + id) S.lib.sel = '';
      closeModal('trm');
      toast(t('s.del.done'));
      listChanged();
      update();
    } catch (e) { if (!e.auth) toast(errMsg(e)); throw e; }
  } });
}
const delBtn = (j, cls = 'qb del') => isRun(j) ? '' : `<button type="button" class="${cls}" data-act="cl-del" data-id="${esc(j.id)}">${ic('trash', 14)}${esc(t('tr.del'))}</button>`;
function stateOf(j) {
  const n = j.clips.length;
  if (isRun(j)) return t('cl.st.run') + ' · ' + Math.round(j.progress * 100) + '%';
  if (j.status === 'done') return j.expired ? t('cl.st.gone') : n === 1 ? t('cl.n.clip1') : t('cl.n.clips', { n });
  return j.status === 'cancelled' ? t('cl.st.cancel') : t('cl.st.failed');
}
// dettagli nella Libreria: copertina, dati e «Apri» che porta alle clip
function details(w) {
  const j = w.raw;
  const media = w.poster ? `<img src="${esc(w.poster)}" alt="" loading="lazy">` : `<span class="dpv0">${thumb(w, 22, true)}</span>`;
  const rows = [[t('s.tool'), t('s.clip')], ...(w.model ? [[t('s.src'), w.model]] : []), [t('s.col.date'), dfmt(w.created, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })],
    ...(w.dur ? [[t('s.size'), w.dur]] : []), ...(w.credits ? [[t('tab.credits'), nfmt(w.credits)]] : []), [t('s.col.state'), stateOf(j)]];
  const left = isOk(j) ? delTxt(j) : '';
  return `<div class="ps"><div class="dpv cl-dpv">${media}</div><div class="dt">${esc(w.title)}</div>
    <dl class="dl">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>
    <div class="ps bcol"><button type="button" class="btn pri lg" data-act="cl-open" data-id="${esc(j.id)}">${ic('clip', 16)}${esc(t(isOk(j) ? 's.cl.see' : 's.lib.open'))}</button>${left ? `<p class="dnote">${esc(left)}</p>` : ''}${isRun(j) ? '' : `<div class="qa">${delBtn(j)}</div>`}</div>`;
}

// ------------------------------------------------------------ avvio, apertura e chiusura della pagina
export function init(api) {
  API = api;
  api.regDD((k) => (k === 'chook' ? hookDD() : null));
  setClipSource(() => (signedIn() ? C.jobs.map(itemOf) : []));
  P.setClipRate(() => C.perHour);
  P.setClipDetails(details);
  // Invio e incolla nel campo del link: si controlla subito
  document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'cl') { e.preventDefault(); onLink(e.target.value, true); } });
  document.addEventListener('paste', (e) => { if (e.target.id === 'cl') setTimeout(() => onLink(e.target.value, true), 0); });
  const v = $('#clv');
  if (v) {
    v.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cv]');
      if (!b || b.disabled) return;
      e.preventDefault();
      if (b.dataset.cv === 'prev') viewer(C.vi - 1);
      else if (b.dataset.cv === 'next') viewer(C.vi + 1);
      else if (b.dataset.cv === 'dl') download([Number(b.dataset.n)]);
    });
    document.addEventListener('keydown', (e) => {
      if (v.hidden || e.target.closest('input, textarea')) return;
      if (playerKey($('#clv-b'), e)) return;   // spazio, K, M, F e le frecce sulla barra del video
      if (e.key === 'ArrowLeft') { e.preventDefault(); viewer(C.vi - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); viewer(C.vi + 1); }
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (runJob()) { clearTimeout(C.pollT); C.pollT = 0; pollRun(); }
    if (open) freshUrls();
  });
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
    if (had && who) { C.balance = null; loadJobs(); if (C.link.url) estimate(C.link.url, true); }
  }
  if (open) paintFoot();
}
export function showClip() { open = true; rKey = ''; detKey = ''; footKey = ''; paintClip(); }
export function hideClip() { open = false; clearTimeout(C.estT); schedule(); }
export const clipTitle = () => t('cl.title');

// accesso o uscita: niente lavori o saldo di un altro account (link e stili restano: sono di questo dispositivo)
export function resetClip() {
  clearTimeout(C.pollT);
  Object.assign(C, { est: null, estFor: '', estErr: '', estBusy: false, jobs: [], jobsFor: '', jobsState: 'idle', paid: null, balance: null,
    sel: '', job: null, jobAt: 0, jobBusy: '', jobErr: false, busy: false, goErr: '', cancelling: '', pollT: 0, acctSig: '', vi: -1 });
  rKey = '';
  listChanged();
}

export function paintClip() {
  if (!open) return;
  const who = D.user ? D.user.id : '';
  if (who && (C.jobsFor !== who || C.jobsState === 'err')) loadJobs();
  else if (who) { schedule(); freshUrls(); }
  if (C.link.url && (C.estFor !== C.link.url || C.estErr) && !C.estBusy) estimate(C.link.url, true);
  update();
}
function update() {
  if (!open || !$('#cl')) return;
  paintDet();
  paintFoot();
  paintRight();
}

// ------------------------------------------------------------ pagina: comandi a sinistra, i tuoi video e «Come escono» a destra
export function clipC() {
  rKey = ''; detKey = ''; footKey = '';
  return shell('clip', leftHtml(), '', `<div id="clr"></div><div class="sh"><h2>${esc(t('s.cl.how'))}</h2></div><div class="vfr" id="vfr">${framesHtml()}</div>`);
}
function leftHtml() {
  const canPaste = !!(navigator.clipboard && navigator.clipboard.readText);
  return `<div class="ps"><div class="lnkb"><div class="lnk"><span class="lnk-i">${ic('link', 17)}</span><input id="cl" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="${esc(t('cl.link'))}" aria-describedby="det" placeholder="${esc(t('s.cl.ph'))}" value="${esc(C.raw)}">${canPaste ? `<button type="button" class="btn" data-act="cl-paste">${esc(t('cl.paste'))}</button>` : ''}</div><div id="det" aria-live="polite"></div></div></div>
    <div class="ps"><div class="pl"><label for="ca">${esc(t('cl.ask'))}</label><span>${esc(t('cl.opt'))}</span></div><div class="win-pr"><textarea id="ca" rows="2" maxlength="${ASK_MAX}" placeholder="${esc(t('cl.ask.ph'))}">${esc(C.ask)}</textarea></div></div>
    <div id="cst">${styleHtml()}</div>`;
}

// ------------------------------------------------------------ link e stima
function onLink(v, now) {
  C.raw = v;
  clearTimeout(C.estT);
  const l = readLink(v);
  C.link = l;
  C.goErr = '';
  if (!l.url) {
    C.est = null; C.estFor = ''; C.estBusy = false; C.estSeq++;
    C.estErr = l.err ? t(l.err) : '';
    // mentre scrivi l'errore aspetta un attimo (il link potrebbe non essere finito)
    if (l.err && !now) { C.estErr = ''; C.estT = setTimeout(() => { if (C.link.err) { C.estErr = t(C.link.err); update(); } }, 900); }
    update();
    return;
  }
  const f = $('#cl');
  if (f && now && f.value.trim() !== l.url) f.value = C.raw = l.url;
  if (l.url === C.estFor && (C.est || C.estBusy)) { update(); return; }
  C.estErr = '';
  if (now) estimate(l.url);
  else { C.estT = setTimeout(() => estimate(l.url), 500); update(); }
}
async function estimate(url, quiet) {
  const my = ++C.estSeq;
  C.estFor = url;
  C.estBusy = true;
  if (!quiet) C.est = null;
  C.estErr = '';
  update();
  try {
    const r = signedIn() ? await fn('webclip', { op: 'estimate', url }, { auth: true }) : await fn('webclip-pub', { op: 'peek', url });
    if (my !== C.estSeq) return;
    C.est = {
      platform: String(r.platform || ''), title: String(r.title || ''), channel: String(r.channel || ''), duration: num(r.duration) || 0,
      thumb: typeof r.thumbnail === 'string' && THUMB.test(r.thumbnail) ? r.thumbnail : '', cost: num(r.cost) || 0, enough: r.enough !== false,
    };
    if (num(r.perHour)) C.perHour = num(r.perHour);
    if (signedIn()) {
      if (num(r.balance) != null) C.balance = num(r.balance);
      if (r.trialOut === true) C.paid = false;
      else if (r.trialOut === false && C.paid === null) C.paid = true;
    }
    step('clip_paste');
  } catch (e) {
    if (my !== C.estSeq) return;
    C.est = null;
    if (e.auth) { C.estErr = ''; update(); return; }
    if (e.code === 'trial_out') { C.paid = false; C.estErr = ''; }
    else C.estErr = errMsg(e);
  } finally {
    if (my === C.estSeq) { C.estBusy = false; update(); }
  }
}
function platBadge(p) {
  const k = PLAT[p] ? p : 'other';
  return `<span class="cl-pb" data-p="${k}" aria-hidden="true">${platLogo(p, 17)}</span>`;
}
function detHtml() {
  if (C.estBusy && !C.est) return `<div class="det"><span class="cl-sp" aria-hidden="true"></span><span><small>${esc(t('cl.reading'))}</small></span></div>`;
  let h = '';
  if (C.est) {
    const e = C.est, meta = [PLAT[e.platform] || '', e.channel, e.duration ? durTxt(e.duration) : ''].filter(Boolean).join(' · ');
    h = `<div class="det ${C.estBusy ? 'wait' : ''}">${e.thumb ? `<img src="${esc(e.thumb)}" alt="" referrerpolicy="no-referrer" loading="lazy">` : platBadge(e.platform)}<span><b>${esc(e.title || t('cl.untitled'))}</b>${meta ? `<small class="num">${esc(meta)}</small>` : ''}</span></div>`;
  }
  if (C.estErr) h += `<p class="det-e" role="alert">${ic('info', 14)}<span>${esc(C.estErr)}</span></p>`;
  return h || `<div class="src">${esc(t('s.cl.src'))}</div>`;
}
let detKey = '';
function paintDet() {
  const box = $('#det');
  if (!box) return;
  const h = detHtml();
  if (h !== detKey) { detKey = h; box.innerHTML = h; }
  const f = $('#cl');
  if (f) f.setAttribute('aria-invalid', C.estErr ? 'true' : 'false');
}

// ------------------------------------------------------------ stile delle clip
function styleHtml() {
  const s = styles();
  let h = `<div class="ps"><div class="pl">${esc(t('cl.sty.group'))}</div>${segHtml('cstyle', ['auto', 'mine'], s.mode, [esc(t('cl.sty.auto')), esc(t('cl.sty.mine'))])}${s.mode === 'auto' ? `<p class="hint">${esc(t('cl.sty.autoD'))}</p>` : ''}</div>`;
  const p = s.mode === 'mine' ? curStyle() : null;
  if (!p) return h;
  const o = p.o;
  h += `<div class="ps"><div class="cl-pres" role="group" aria-label="${esc(t('cl.sty.mine'))}">${s.list.map((x) => `<button type="button" class="cl-pre" data-cpre="${x.id}" aria-pressed="${x.id === s.cur}">${esc(styleName(x))}</button>`).join('')}${s.list.length < MAX_STYLES ? `<button type="button" class="cl-pre add" data-act="cl-pnew">${ic('plus', 13, 2.2)}${esc(t('cl.sty.new'))}</button>` : ''}</div>
    <input id="cpn" class="cl-pn" type="text" maxlength="30" autocomplete="off" placeholder="${esc(t('cl.sty.name'))}" aria-label="${esc(t('cl.sty.name'))}" value="${esc(p.name)}"></div>`;
  h += `<div class="ps"><div class="pl">${esc(t('cl.o.kind'))}</div>${segHtml('c:kind', ROWS[0].opts, o.mode, ROWS[0].opts.map((v) => esc(t('cl.k.' + v))))}</div>`;
  h += `<div class="ps"><div class="pl">${esc(t('cl.o.subs'))}</div><div class="subs">${ROWS[1].opts.map((v) => `<button type="button" class="sub" data-csub="${v}" aria-pressed="${o.subs.style === v}"><i class="s-${v}"><span>Aa</span></i>${esc(t('cl.s.' + v))}</button>`).join('')}</div></div>`;
  h += `<div class="ps"><div class="pl">${esc(t('cl.o.pos'))}</div>${segHtml('c:pos', ROWS[2].opts, o.subs.pos, ROWS[2].opts.map((v) => esc(t('cl.p.' + v))))}</div>`;
  h += `<div class="ps"><div class="pl">${esc(t('cl.o.words'))}</div>${segHtml('c:words', ROWS[3].opts, o.subs.words, ROWS[3].opts.map((v) => esc(t('cl.w.' + v))))}</div>`;
  h += `<div class="ps"><button type="button" class="tgl" role="switch" data-act="cl-hook" aria-checked="${o.hook.on}">${esc(t('cl.o.hook'))}<span class="sw"></span></button>${o.hook.on ? `<div class="cl-hk">${dd('chook', `<span class="v">${esc(t('cl.s.' + o.hook.style))}</span>`, '', 'blk')}</div>` : ''}</div>`;
  h += `<div class="ps cl-sf"><small>${esc(t('cl.sty.foot'))}</small>${s.list.length > 1 ? `<button type="button" class="cl-del" data-act="cl-pdel">${ic('trash', 14)}${esc(t('cl.sty.del'))}</button>` : ''}</div>`;
  return h;
}
function paintStyle(focus) {
  const box = $('#cst');
  if (!box) return;
  box.innerHTML = styleHtml();
  glideAll();
  if (focus) API.refocus(focus);
}
function hookDD() {
  return { t: t('cl.o.hook'), list: () => HOOKS.map((v) => ({ v, l: t('cl.s.' + v) })), cur: () => usedOpts().hook.style,
    set: (v) => { const p = curStyle(); if (!p || !HOOKS.includes(v)) return false; p.o.hook = { on: true, style: v }; saveStyles(); paintStyle(); return '[data-dd="chook"]'; } };
}
function addStyle() {
  const s = styles();
  if (s.list.length >= MAX_STYLES) return;
  const base = curStyle();
  const p = { id: newId(), name: '', o: cleanOpts(base ? base.o : DEF) };
  s.list.push(p);
  s.cur = p.id;
  s.mode = 'mine';
  saveStyles();
  paintStyle('#cpn');
  paintFrames();
}
// «Come escono»: quattro clip vere con i sottotitoli nello stile scelto
const CAPS = ['s.cl.cap.1', 's.cl.cap.2', 's.cl.cap.3', 's.cl.cap.4'];
const FRAMES = ['creator', 'hw-eroe', 'hw-samurai', 'n-discord'];
function framesHtml() {
  const o = usedOpts(), pos = o.subs.pos === 'auto' ? '' : 'p-' + o.subs.pos;
  return FRAMES.map((m, i) => {
    let c = t(CAPS[i]);
    if (o.subs.words === 'parola') c = c.split(' ')[0];
    return `<div class="vf">${vid(m, true)}<span class="cap s-${o.subs.style} ${pos}" aria-hidden="true"><span>${esc(c)}</span></span></div>`;
  }).join('');
}
// solo le scritte cambiano: i video restano dove sono
function paintFrames() {
  const box = $('#vfr');
  if (!box) return;
  const o = usedOpts(), pos = o.subs.pos === 'auto' ? '' : 'p-' + o.subs.pos;
  box.querySelectorAll('.cap').forEach((c, i) => {
    c.className = `cap s-${o.subs.style} ${pos}`;
    const s = c.firstElementChild, full = t(CAPS[i]);
    if (s) s.textContent = o.subs.words === 'parola' ? full.split(' ')[0] : full;
  });
}

// ------------------------------------------------------------ pulsante Crea le clip (o il paywall)
function footHtml() {
  if (signedIn() && C.paid === false) return paywallHtml();
  const run = runJob(), bal = balance(), est = C.est, ph = C.perHour;
  let label = t('cl.go'), act = 'cl-go', dis = false, cost = '', unit = null, aUnit = null, need = '', meta = t('s.cl.meta');
  const hour = () => { if (ph) { cost = nfmt(ph); unit = t('s.per.hour'); aUnit = t('s.cr.hour'); } };
  if (!signedIn()) { label = t('cl.go.login'); act = 'cl-login'; hour(); }
  else if (C.busy) { dis = true; if (est) cost = nfmt(est.cost); }
  else if (run) { label = t('cl.go.one'); dis = true; need = t('cl.n.one'); }
  else if (!C.link.url) { dis = true; hour(); need = C.link.err ? t('cl.go.check') : t('cl.n.paste'); }
  else if (C.estBusy && !est) { dis = true; need = t('cl.reading'); }
  else if (!est) { dis = true; need = C.estErr ? t('cl.go.check') : t('cl.n.paste'); }
  else if (!est.enough || (bal != null && bal < est.cost)) { label = t('cl.go.top'); act = 'cl-top'; cost = nfmt(est.cost); need = t('cl.n.short', { n: nfmt(est.cost), b: nfmt(bal || 0) }); }
  else { cost = nfmt(est.cost); meta = [est.duration ? durTxt(est.duration) : '', t('s.cl.meta')].filter(Boolean).join(' · '); }
  const aria = cost ? `${label}, ${cost} ${aUnit || t('s.cr')}` : label;
  const left = need ? `<span class="meta need">${esc(need)}</span>` : `<span class="meta"><span class="num">${esc(meta)}</span></span>`;
  let btn = goBtn(act, label, cost, dis, aria, unit);
  if (C.busy) btn = btn.replace('class="go"', 'class="go busy"');
  return `${left}<span class="sp"></span>${btn}${C.goErr ? `<p class="tp-n err" role="alert">${ic('info', 13)}${esc(C.goErr)}</p>` : ''}`;
}
// la ricarica più piccola che basta per questo video (offerte comprese); id come nella finestra delle ricariche
function packFor(cost) {
  const list = [
    ...D.offers.filter((o) => o.kind === 'pack' && o.credits > 0 && o.price > 0).map((o) => ({ id: 'o:' + o.id, credits: o.credits, price: o.price })),
    ...D.packs.filter((k) => k.credits > 0 && k.price > 0).map((k) => ({ id: 'p:' + k.id, credits: k.credits, price: k.price })),
  ].filter((x) => !cost || x.credits >= cost).sort((a, b) => a.price - b.price);
  return list[0] || null;
}
function paywallHtml() {
  step('pw_view');
  const plan = planOf('starter') || salePlans()[0] || null;
  const off = plan ? offerForPlan(plan.id) : null;
  const pk = C.est ? packFor(C.est.cost) : null;
  const main = plan
    ? `<button type="button" class="btn pri lg blk" data-act="cl-pwtry" data-plan="${esc(plan.id)}">${esc(off ? t('cl.pw.try', { p: plan.name, e: eur(off.price) }) : t('cl.pw.sub', { p: plan.name, e: eur(plan.price) }))}</button>`
    : `<button type="button" class="btn pri lg blk" data-act="cl-pwall">${esc(t('cl.pw.all'))}</button>`;
  const fine = off ? t('cl.pw.then', { e: eur(off.fullPrice) }) : plan ? t('cl.pw.anytime') : '';
  return `<div class="cl-pw"><div class="cl-pw-h"><span class="cl-pw-i" aria-hidden="true">${svg(LOCK_IC, 17, 2)}</span><b>${esc(t('cl.pw.t'))}</b></div>${off ? `<span class="cl-pw-off">${esc(t('cl.pw.off'))}</span>` : ''}${main}
    ${pk ? `<button type="button" class="cl-pw-l" data-act="cl-pwpack" data-pick="${esc(pk.id)}">${esc(t('cl.pw.pack', { e: eur(pk.price) }))}</button>` : ''}
    <div class="cl-pw-f">${fine ? `<small>${esc(fine)}</small>` : ''}${plan ? `<button type="button" class="cl-pw-l" data-act="cl-pwall">${esc(t('cl.pw.all'))}</button>` : ''}</div></div>`;
}
let footKey = '';
function paintFoot() {
  if (!open) return;
  const cf = $('#cf');
  if (!cf) return;
  const pw = signedIn() && C.paid === false;
  const h = footHtml();
  if (h !== footKey) {
    const had = document.activeElement && cf.contains(document.activeElement) ? document.activeElement.dataset.act : '';
    footKey = h;
    cf.innerHTML = h;
    cf.classList.toggle('pw-on', pw);
    if (had) { const b = cf.querySelector(`[data-act="${had}"]`); if (b && !b.disabled) b.focus({ preventScroll: true }); }
  }
  // sul telefono il pulsante sta nella barra in basso; col paywall la barra resta vuota (il paywall è nella pagina)
  const m = $('#mact');
  if (m) { const g = pw ? null : cf.querySelector('.gw'); m.innerHTML = g ? g.outerHTML : ''; }
}

// ------------------------------------------------------------ i tuoi video
async function loadJobs() {
  const who = D.user ? D.user.id : '';
  if (!who) return;
  C.jobsFor = who;
  if (!C.jobs.length) C.jobsState = 'load';
  update();
  try {
    const r = await fn('webclip', { op: 'status' }, { auth: true });
    if (!D.user || D.user.id !== who) return;
    C.jobs = (Array.isArray(r.jobs) ? r.jobs : []).map(cleanJob).filter(Boolean);
    C.jobsState = 'ok';
    if (typeof r.paid === 'boolean') { if (C.paid === false && r.paid) step('pw_trial_paid'); C.paid = r.paid; }
    if (num(r.balance) != null) C.balance = num(r.balance);
    if (num(r.perHour)) C.perHour = num(r.perHour);
    // si apre il lavoro in corso, altrimenti quello scelto prima, altrimenti l'ultimo con le clip pronte (o il più recente)
    const keep = C.jobs.find((j) => j.id === C.sel);
    const pick = runJob() || keep || C.jobs.find(isOk) || C.jobs[0] || null;
    const had = pick && C.job && C.job.id === pick.id ? C.job : null;
    if (!pick) { C.sel = ''; C.job = null; }
    else if (pick.id !== C.sel || !had || had.status !== pick.status) { if (had) C.job = null; select(pick.id, true); }
  } catch (e) {
    if (e.auth) return;
    if (!D.user || D.user.id !== who) return;
    C.jobsState = C.jobs.length ? 'ok' : 'err';
  }
  listChanged();
  update();
  schedule();
}
function select(id, quiet) {
  C.sel = id;
  C.jobErr = false;
  const j = C.jobs.find((x) => x.id === id);
  if (!C.job || C.job.id !== id) C.job = null;
  if (isOk(j)) loadJob(id);
  if (!quiet) update();
}
async function loadJob(id) {
  if (C.jobBusy === id) return;
  C.jobBusy = id;
  try {
    const r = await fn('webclip', { op: 'status', job: id }, { auth: true });
    const j = cleanJob(r.job);
    if (j) {
      putJob(j);
      if (C.sel === id) { C.job = j; C.jobAt = Date.now(); C.jobErr = false; }
    }
    if (num(r.balance) != null) C.balance = num(r.balance);
  } catch (e) {
    if (!e.auth && C.sel === id) C.jobErr = true;
  } finally {
    C.jobBusy = '';
    listChanged();
    update();
  }
}
// link firmati scaduti (pagina lasciata aperta): si chiedono di nuovo
function freshUrls() {
  const j = C.job;
  if (j && j.status === 'done' && !j.expired && Date.now() - C.jobAt > URL_TTL) loadJob(j.id);
}
const fresh = () => !!C.job && Date.now() - C.jobAt < URL_TTL;

// un lavoro in corso si segue anche fuori dal clipping (più piano): così la campanella avvisa quando le clip sono pronte
function schedule() {
  clearTimeout(C.pollT);
  C.pollT = 0;
  if (!D.user || !runJob()) return;
  C.pollT = setTimeout(pollRun, document.hidden || !open ? 15000 : 4000);
}
async function pollRun() {
  C.pollT = 0;
  const run = runJob();
  if (!run || !D.user) return;
  const who = D.user.id;
  try {
    const r = await fn('webclip', { op: 'status', job: run.id }, { auth: true });
    if (!D.user || D.user.id !== who) return;
    const j = cleanJob(r.job);
    if (num(r.balance) != null) C.balance = num(r.balance);
    if (j) {
      putJob(j);
      if (C.sel === j.id) { C.job = j; C.jobAt = Date.now(); }
      if (!isRun(j)) {
        const name = j.title || t('cl.untitled');
        if (j.status === 'done') {
          step('clip_done', j.id);
          if (!open) C.sel = j.id;
          API.notify({ key: 'c:' + j.id, t: t('cl.done.toast'), s: name, i: 'clip', go: 'clip' });   // l'avviso sta solo nella campanella
        } else {
          API.notify({ key: 'cf:' + j.id, t: t(j.status === 'cancelled' ? 'cl.st.cancel' : 'cl.failed'), s: name, i: 'clip', bad: 1, go: 'clip' });
        }
        refresh();   // crediti nella barra in alto (restituiti se non è andata)
      }
    }
  } catch (e) {
    if (e.auth) return;
  }
  listChanged();
  update();
  schedule();
}

// ------------------------------------------------------------ colonna di destra: i tuoi video, avanzamento, clip pronte, lavoro non riuscito
let rKey = '';
function paintRight() {
  const box = $('#clr');
  if (!box) return;
  const j = selJob();
  const key = [signedIn() ? 'u' : 'g', C.jobsState, C.jobs.map((x) => x.id + x.status + x.stage + Math.round(x.progress * 100) + x.clips.length + x.expired + x.refunded).join(','),
    C.sel, j && C.job === j ? C.jobAt : 0, C.jobBusy === C.sel, C.jobErr, C.cancelling].join('|');
  if (key === rKey) return;
  rKey = key;
  box.innerHTML = jobsHtml();
}
function jobsHtml() {
  if (!signedIn()) return '';
  const head = (n) => `<div class="sh"><h2>${esc(t('cl.proj'))}${n ? `<span class="num">${nfmt(n)}</span>` : ''}</h2>${n ? `<span class="m">${esc(t('cl.proj.keep'))}</span>` : ''}</div>`;
  if (C.jobsState === 'load' || C.jobsState === 'idle') return `${head(0)}<div class="cl-pjs">${'<span class="cl-pj sk"></span>'.repeat(2)}</div>`;
  if (C.jobsState === 'err' && !C.jobs.length) return `${head(0)}<div class="cl-end"><p>${esc(t('cl.proj.err'))}</p><button type="button" class="btn" data-act="cl-reload">${ic('retry', 15)}${esc(t('pay.retry'))}</button></div>`;
  if (!C.jobs.length) return '';
  const j = selJob();
  return `${head(C.jobs.length)}<div class="cl-pjs" role="group" aria-label="${esc(t('cl.proj'))}">${C.jobs.map(pjHtml).join('')}</div>${j ? `<div class="cl-main">${mainHtml(j)}</div>` : ''}`;
}
function pjHtml(j) {
  const pos = posterOf(j), dot = isRun(j) ? 'run' : isOk(j) ? '' : 'bad';
  return `<button type="button" class="cl-pj" data-cpj="${j.id}" aria-pressed="${j.id === C.sel}"><span class="cl-pjm">${pos ? `<img src="${esc(pos)}" alt="" loading="lazy">` : platBadge(j.platform)}</span><span class="cl-pjt"><b>${esc(j.title || t('cl.untitled'))}</b><small><span class="dot ${dot}"></span>${esc(stateOf(j))}</small></span></button>`;
}
function mainHtml(j) {
  if (isRun(j)) return progressHtml(j);
  if (isOk(j)) return doneHtml(j);
  return endedHtml(j);
}
function progressHtml(j) {
  const si = j.status === 'queued' ? 0 : STAGE[j.stage] ?? 0;
  const pct = Math.round(j.progress * 100);
  const meta = [j.title, j.duration ? durTxt(j.duration) : ''].filter(Boolean).join(' · ');
  const steps = STEPS.map((s, i) => {
    const st = i < si ? 'done' : i === si ? 'now' : 'next';
    const label = i === 0 && j.status === 'queued' ? t('cl.step.queue') : t('cl.step.' + s);
    return `<li data-s="${st}" ${st === 'now' ? 'aria-current="step"' : ''}><span class="cl-si">${st === 'done' ? ic('check', 12, 2.6) : ''}</span><span class="cl-sl">${esc(label)}</span><span class="cl-sr num">${st === 'done' ? esc(t('cl.step.done')) : st === 'now' && pct ? pct + '%' : ''}</span></li>`;
  }).join('');
  return `<div class="cl-run"><div class="cl-run-h"><b>${esc(t('cl.run.t'))}</b><small>${esc(meta ? meta + '. ' + t('cl.run.mail') : t('cl.run.mail'))}</small></div>
    <ol class="cl-steps">${steps}</ol>
    <div class="cl-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${esc(t('cl.run.t'))}"><i style="width:${Math.max(3, pct)}%"></i></div>
    <div class="cl-run-f"><button type="button" class="btn" data-act="cl-cancel" data-id="${j.id}" ${C.cancelling === j.id ? 'disabled' : ''}>${esc(t('cl.cancel'))}</button><small>${esc(t('cl.cancel.n'))}</small></div></div>`;
}
function endedHtml(j) {
  let h = '';
  if (j.status === 'cancelled') h = `<b>${esc(t('cl.st.cancel'))}</b>${j.refunded ? `<p>${esc(t('cl.refunded'))}</p>` : ''}`;
  else if (j.status === 'done') h = `<b>${esc(t('cl.st.gone'))}</b><p>${esc(j.title || t('cl.untitled'))}</p>`;
  else h = `<b>${esc(t('cl.failed'))}</b><p>${esc(jobErr(j))}</p>${j.refunded && !/ours|find/.test(srvKey(j.error)) ? `<p>${esc(t('cl.refunded'))}</p>` : ''}`;
  const again = j.url && readLink(j.url).url ? `<button type="button" class="btn" data-act="cl-retry" data-id="${j.id}">${ic('retry', 15)}${esc(t('cl.retry'))}</button>` : '';
  return `<div class="cl-end">${h}<div class="cl-end-a">${again}${delBtn(j)}</div></div>`;
}
function doneHtml(j) {
  const full = C.job && C.job.id === j.id ? C.job : null;
  const list = sorted(full || j);
  const n = list.length;
  const used = Math.max(0, j.credits || 0);
  const meta = [j.title || t('cl.untitled'), used && !j.refunded ? t('cl.used', { n: nfmt(used) }) : '', delTxt(j)].filter(Boolean).join(' · ');
  const err = !full && C.jobErr ? `<div class="cl-end sm"><p>${esc(t('cl.proj.err'))}</p><button type="button" class="btn" data-act="cl-rejob">${ic('retry', 15)}${esc(t('pay.retry'))}</button></div>` : '';
  return `<div class="cl-dh"><span class="cl-dt"><b>${esc(n === 1 ? t('cl.ready1') : t('cl.ready', { n }))}</b><small>${esc(meta)}</small></span><span class="cl-dha">${delBtn(j)}<button type="button" class="btn" data-act="cl-dlall" ${!full || !list.some((c) => c.video && !c.locked) ? 'disabled' : ''}>${ic('down', 15, 2)}${esc(t('cl.dlall'))}</button></span></div>${err}
    <p class="cl-note">${esc(t('cl.sorted'))}</p><div class="cl-grid">${list.map((c, i) => cardHtml(c, i, !!full)).join('')}</div>`;
}
function cardHtml(c, i, ready) {
  const best = bestPf(c.pf);
  const aria = t('cl.aria.clip', { n: i + 1, s: c.score == null ? '–' : c.score }) + (c.name ? ' · ' + c.name : '');
  return `<button type="button" class="cl-card ${c.locked ? 'locked' : ''}" data-ccard="${i}" ${c.locked ? 'data-locked="1"' : ''} aria-label="${esc(c.locked ? aria + ' · ' + t('cl.locked') : aria)}" ${!ready && !c.locked ? 'disabled' : ''}>${c.poster ? `<img src="${esc(c.poster)}" alt="" loading="lazy" decoding="async">` : '<span class="cl-np"></span>'}<span class="cl-sh" aria-hidden="true"></span>${c.score != null ? `<span class="cl-sc num" data-t="${scoreTone(c.score)}" aria-hidden="true">${c.score}</span>` : ''}${c.locked ? `<span class="cl-lk" aria-hidden="true">${svg(LOCK_IC, 22, 2)}</span>` : ''}<span class="cl-cb" aria-hidden="true"><span class="num">${mmss(c.dur)}</span>${best ? `<span>${esc(t('cl.best', { p: PF_NAME[best] }))}</span>` : ''}</span></button>`;
}

// ------------------------------------------------------------ visore di una clip (niente modifica: guardi e scarichi)
function viewer(i) {
  const j = C.job;
  if (!j) return;
  const list = sorted(j);
  if (!list.length) return;
  const idx = Math.max(0, Math.min(list.length - 1, i));
  if (idx === C.vi && !$('#clv').hidden) return;
  C.vi = idx;
  const c = list[idx];
  const box = $('#clv-b');
  if (!box) return;
  const pfRows = Object.keys(PF_NAME).filter((k) => c.pf[k] != null);
  const end = endOf(j);
  // il lettore coi comandi nostri, come nel visore della Libreria (quelli di Chrome si disegnavano più stretti del video)
  const vidEl = c.video ? el('div', { class: 'clv-v', 'aria-label': t('cl.v.of', { i: idx + 1, n: list.length }), role: 'group', html: playerHtml(c.video, { poster: c.poster || '', auto: false, loop: false }) })
    : el('span', { class: 'clv-v cl-np' });
  put(box,
    el('div', { class: 'clv-stage' },
      el('button', { class: 'clv-nav', type: 'button', 'data-cv': 'prev', 'aria-label': t('cl.v.prev'), disabled: idx === 0, html: svg(PREV_IC, 20, 2.2) }),
      el('div', { class: 'clv-frame' }, vidEl),
      el('button', { class: 'clv-nav', type: 'button', 'data-cv': 'next', 'aria-label': t('cl.v.next'), disabled: idx === list.length - 1, html: svg(NEXT_IC, 20, 2.2) })),
    el('aside', { class: 'clv-side' },
      el('div', { class: 'clv-top' }, el('span', { id: 'clv-t' }, t('cl.v.of', { i: idx + 1, n: list.length })),
        el('button', { class: 'pw-x clv-x', type: 'button', 'data-close': true, 'aria-label': t('a11y.close'), html: ic('x', 16, 2) })),
      c.score != null ? el('div', { class: 'clv-score' }, el('b', { 'data-t': scoreTone(c.score) }, String(c.score)), el('span', null, t('cl.v.viral'))) : null,
      pfRows.length ? el('div', { class: 'clv-card' },
        el('span', { class: 'clv-k' }, t('cl.v.pf')),
        ...pfRows.map((k) => el('div', { class: 'clv-pf' }, el('span', null, PF_NAME[k]), el('span', { class: 'clv-pfb' }, el('i', { style: { width: c.pf[k] + '%' } })), el('b', null, String(c.pf[k])))),
        el('span', { class: 'clv-note' }, t('cl.v.pfnote'))) : null,
      c.why ? el('div', { class: 'clv-card' }, el('span', { class: 'clv-k' }, t('cl.v.why')), el('p', null, c.why)) : null,
      el('div', { class: 'clv-det' },
        el('div', null, el('span', null, t('cl.v.dur')), el('b', null, mmss(c.dur))),
        el('div', null, el('span', null, t('cl.v.at')), el('b', null, t('cl.v.from', { t: hms(c.a) }))),
        c.hook ? el('div', { class: 'clv-hook' }, el('span', null, t('cl.v.hook')), el('b', null, c.hook)) : null),
      el('button', { class: 'btn pri lg clv-dl', type: 'button', 'data-cv': 'dl', 'data-n': String(c.n), disabled: !c.video, html: ic('down', 17, 2.1) + esc(t('cl.v.dl')) }),
      end ? el('span', { class: 'clv-until' }, t('cl.v.until', { d: dfmt(new Date(end).toISOString(), { day: 'numeric', month: 'long' }) })) : null));
  mountPlayer(box);
  if ($('#clv').hidden) openModal('clv');
}
function fileName(c) { return 'noonframe-clip-' + String(c.n).padStart(2, '0') + '.mp4'; }
const dlUrl = (c) => (c.video ? c.video + (c.video.includes('?') ? '&' : '?') + 'download=' + encodeURIComponent(fileName(c)) : '');
async function download(ns) {
  if (!C.job) return;
  if (!fresh()) { await loadJob(C.job.id); if (!fresh()) { toast(t('js.err')); return; } }
  const list = C.job.clips.filter((c) => ns.includes(c.n) && c.video && !c.locked);
  if (list.length > 1) toast(t('cl.dl.many'));
  list.forEach((c, i) => setTimeout(() => {
    const a = el('a', { href: dlUrl(c), download: fileName(c), rel: 'noopener', hidden: true });
    document.body.append(a);
    a.click();
    a.remove();
  }, i * 900));
  step('clip_dl', C.job.id);
}

// ------------------------------------------------------------ clic, selettori, campi
async function paste() {
  try {
    const s = await navigator.clipboard.readText();
    const f = $('#cl');
    if (f && s) { f.value = s.trim(); onLink(f.value, true); }
  } catch (e) { const f = $('#cl'); if (f) f.focus(); }
}
function retry(id) {
  const j = C.jobs.find((x) => x.id === id);
  const f = $('#cl');
  if (!j || !f) return;
  f.value = j.url;
  onLink(j.url, true);
  f.scrollIntoView({ block: 'center', behavior: RM() ? 'auto' : 'smooth' });
  f.focus({ preventScroll: true });
}
export function click(x, d) {
  switch (d.act) {
    case 'cl-paste': paste(); return true;
    case 'cl-go': go(); return true;
    case 'cl-login': step('clip_login'); openAuth('sign', '#clip'); return true;
    case 'cl-top': openPlans({ tab: 'packs', pack: C.est ? (packFor(C.est.cost - (balance() || 0)) || {}).id : undefined }); return true;
    case 'cl-pwtry': step('pw_trial_click'); step('pw_pick_' + (d.plan || 'starter')); openPlans({ tab: 'plans', pick: d.plan }); return true;
    case 'cl-pwpack': step('pw_pack_click'); openPlans({ tab: 'packs', pack: d.pick }); return true;
    case 'cl-pwall': step('pw_plans'); openPlans({ tab: 'plans' }); return true;
    case 'cl-pnew': addStyle(); return true;
    case 'cl-pdel': {
      const s = styles();
      if (s.list.length < 2) return true;
      s.list = s.list.filter((p) => p.id !== s.cur);
      s.cur = s.list[0].id;
      saveStyles();
      paintStyle(`[data-cpre="${s.cur}"]`);
      paintFrames();
      return true;
    }
    case 'cl-hook': {
      const p = curStyle();
      if (p) { p.o.hook.on = !p.o.hook.on; saveStyles(); paintStyle('[data-act="cl-hook"]'); }
      return true;
    }
    case 'cl-cancel': cancel(d.id); return true;
    case 'cl-del': askRemove(d.id); return true;
    case 'cl-retry': retry(d.id); return true;
    case 'cl-reload': loadJobs(); return true;
    case 'cl-rejob': if (C.sel) loadJob(C.sel); return true;
    case 'cl-dlall': if (C.job) download(C.job.clips.map((c) => c.n)); return true;
    case 'cl-open': if (d.id) { select(d.id, true); API.go('clip'); } return true;
    default: break;
  }
  if (S.r !== 'clip') return false;
  if (d.cpre) { const s = styles(); if (s.list.some((p) => p.id === d.cpre)) { s.cur = d.cpre; saveStyles(); paintStyle(`[data-cpre="${d.cpre}"]`); paintFrames(); } return true; }
  if (d.csub) {
    const p = curStyle();
    if (p && ROWS[1].opts.includes(d.csub)) { p.o.subs.style = d.csub; saveStyles(); document.querySelectorAll('[data-csub]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.csub === d.csub))); paintFrames(); }
    return true;
  }
  if (d.cpj) { select(d.cpj); return true; }
  if (d.ccard != null) { if (d.locked) openPlans({ tab: 'plans' }); else viewer(Number(d.ccard)); return true; }
  return false;
}
export function seg(name, v) {
  if (name === 'cstyle') {
    const s = styles();
    const mode = v === 'mine' ? 'mine' : 'auto';
    // il selettore scivola, poi sotto compaiono (o spariscono) le scelte del tuo stile
    setTimeout(() => {
      if (mode === 'mine' && !s.list.length) { addStyle(); return; }
      s.mode = mode;
      saveStyles();
      paintStyle(`[data-seg="cstyle"] [data-v="${mode}"]`);
      paintFrames();
    }, RM() ? 0 : 220);
    return true;
  }
  if (name.startsWith('c:')) {
    const p = curStyle(), r = ROWS.find((x) => x.id === name.slice(2));
    if (p && r && r.opts.includes(v)) { r.set(p.o, v); saveStyles(); paintFrames(); }
    return true;
  }
  return false;
}
export function input(x) {
  if (x.id === 'cl') { onLink(x.value, false); return true; }
  if (x.id === 'ca') { C.ask = x.value.slice(0, ASK_MAX); return true; }
  if (x.id === 'cpn') {
    const p = curStyle();
    if (p) { p.name = x.value.slice(0, 30); saveStyles(); const b = document.querySelector(`[data-cpre="${p.id}"]`); if (b) b.textContent = styleName(p); }
    return true;
  }
  return false;
}
export function change() { return false; }

async function go() {
  if (!signedIn()) { openAuth('sign', '#clip'); return; }
  const url = C.link.url;
  if (!url || C.busy) { const f = $('#cl'); if (f) f.focus(); return; }
  if (runJob()) { toast(t('cl.e.one')); return; }
  C.busy = true;
  C.goErr = '';
  update();
  try {
    const r = await fn('webclip', { op: 'start', url, lang: '', opts: runOpts() }, { auth: true });
    if (num(r.balance) != null) C.balance = num(r.balance);
    step('clip_start');
    const id = String(r.job || '');
    if (/^[0-9a-f-]{36}$/i.test(id)) {
      C.sel = id;
      C.job = null;
      putJob({ id, url, platform: C.est ? C.est.platform : '', status: 'queued', stage: 'queued', progress: 0, message: '', title: C.est ? C.est.title : '',
        duration: C.est ? C.est.duration : 0, credits: C.est ? C.est.cost : 0, refunded: false, error: '', clips: [], expired: false, created_at: new Date().toISOString(), finished_at: '' });
      listChanged();
    }
    // sul telefono l'avanzamento sta sotto i comandi: ci si porta lì
    if (phone()) { const h = $('#clr'); if (h) h.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' }); }
    refresh();
    loadJobs();
  } catch (e) {
    if (e.auth) { openAuth('login', '#clip'); return; }
    if (e.code === 'trial_out') C.paid = false;
    else if (e.code === 'credits') { C.goErr = t('cl.e.nocredits'); if (C.est) C.est.enough = false; }
    else { C.goErr = errMsg(e); if (e.code === 'busy' && e.status === 409) loadJobs(); }
  } finally {
    C.busy = false;
    update();
  }
}

async function cancel(id) {
  if (!id || C.cancelling) return;
  C.cancelling = id;
  update();
  try {
    await fn('webclip', { op: 'cancel', job: id }, { auth: true });
    refresh();
  } catch (e) {
    if (!e.auth) toast(errMsg(e));
  }
  C.cancelling = '';
  await loadJobs();
}
