// NoonFrame Studio · Clip dai tuoi video.
// Incolli il link (YouTube, Twitch, Kick, Google Drive), scegli lo stile e il nostro server trova i momenti migliori
// e monta le clip verticali 9:16. Usa la funzione webclip così com'è: estimate, start, status, cancel.
// Le clip del clipping non si modificano (niente Modifica, niente Allunga): si guardano e si scaricano.
// Chi non è entrato vede l'anteprima del video (webclip-pub, peek) e poi accede; chi non ha mai pagato vede il paywall.
import { t, $, el, nfmt, eur, dfmt, toast, svg, ICON, CFG, reducedMotion, saveData } from './core.js';
import { signedIn, fn, hit } from './session.js';
import { D, offerForPlan, planOf, salePlans, refresh } from './data.js';
import { openModal, openAuth, openPlans } from './modals.js';

const KEEP_DAYS = 7;
const URL_TTL = 50 * 60e3;   // i link firmati delle clip valgono un'ora: dopo 50 minuti si chiedono di nuovo
const ASK_MAX = 200;
const DL_IC = 'M12 4.5v11M7.5 11l4.5 4.5 4.5-4.5M5 19.5h14';
const LOCK_IC = 'M7.5 11V8a4.5 4.5 0 0 1 9 0v3M5.5 11h13v9.5h-13z';
const PREV_IC = 'M14.5 6l-6 6 6 6';
const NEXT_IC = 'M9.5 6l6 6-6 6';
const put = (box, ...kids) => box.replaceChildren(...kids.flat().filter((k) => k != null && k !== false));
const ic = (d, size, sw) => el('span', { class: 'pi-ic', html: svg(d, size || 16, sw || 1.9) });
const SB_FILES = new RegExp('^' + String(CFG.sb || 'https://jhoidpugjjvvkjccyrxg.supabase.co').replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '/');
const THUMB = /^https:\/\/(i\.ytimg\.com|i[0-9]\.ytimg\.com|static-cdn\.jtvnw\.net|images\.kick\.com)\//;
const PLAT = { youtube: 'YouTube', twitch: 'Twitch', kick: 'Kick', drive: 'Drive' };
const PF_NAME = { tiktok: 'TikTok', reels: 'Reels', shorts: 'Shorts' };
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
  { id: 'kind', k: 'cl.o.kind', opts: ['auto', 'podcast', 'gaming', 'fit'], lab: (v) => t('cl.k.' + v), get: (o) => o.mode, set: (o, v) => { o.mode = v; } },
  { id: 'subs', k: 'cl.o.subs', opts: ['classico', 'verde', 'riquadro', 'pulito', 'impatto'], lab: (v) => t('cl.s.' + v), get: (o) => o.subs.style, set: (o, v) => { o.subs.style = v; } },
  { id: 'pos', k: 'cl.o.pos', opts: ['auto', 'centro', 'basso'], lab: (v) => t('cl.p.' + v), get: (o) => o.subs.pos, set: (o, v) => { o.subs.pos = v; } },
  { id: 'words', k: 'cl.o.words', opts: ['parola', 'poche', 'frase'], lab: (v) => t('cl.w.' + v), get: (o) => o.subs.words, set: (o, v) => { o.subs.words = v; } },
  { id: 'hook', k: 'cl.o.hook', opts: ['classico', 'verde', 'box', 'neon', 'pulito', 'impatto', 'off'], lab: (v) => t('cl.s.' + v),
    get: (o) => (o.hook.on ? o.hook.style : 'off'), set: (o, v) => { if (v === 'off') o.hook.on = false; else { o.hook.on = true; o.hook.style = v; } } },
];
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
    hook: { on: h.on !== false, style: oneOf(h.style, ROWS[4].opts.filter((v) => v !== 'off'), DEF.hook.style) },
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
  return { list, cur, mode: s.mode === 'mine' && list.length ? 'mine' : 'auto', open: '' };
}
let ST = null;
const styles = () => ST || (ST = loadStyles());
const curStyle = () => { const s = styles(); return s.list.find((x) => x.id === s.cur) || null; };
const saveStyles = () => { const s = styles(); store.set(SK, { list: s.list, cur: s.cur, mode: s.mode }); };
const styleName = (p) => p.name || t('cl.sty.n', { n: styles().list.indexOf(p) + 1 });
function runOpts() {
  const p = styles().mode === 'mine' ? curStyle() : null;
  const o = p ? p.o : DEF;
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
  guide: false,   // "Come funziona" riaperto a mano quando ci sono già video
};
const MEDIA = '/studio/media/';
function loopVid(name, cls) {
  const v = el('video', { class: cls, poster: MEDIA + name + '.jpg', playsinline: true, loop: true, preload: 'none', 'aria-hidden': 'true', tabindex: '-1' });
  v.muted = true;
  if (!reducedMotion() && !saveData()) { v.autoplay = true; v.preload = 'auto'; v.src = MEDIA + name + '.mp4'; }
  return v;
}
let open = false, built = '', mainKey = '';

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
const runJob = () => C.jobs.find(isRun) || null;
const selJob = () => (C.job && C.job.id === C.sel ? C.job : C.jobs.find((j) => j.id === C.sel) || null);
const balance = () => (C.balance != null ? C.balance : D.acct ? D.acct.balance : null);
const sorted = (j) => j.clips.slice().sort((x, y) => (num(y.score) ?? -1) - (num(x.score) ?? -1) || x.a - y.a);
function putJob(j) {
  const i = C.jobs.findIndex((x) => x.id === j.id);
  if (i >= 0) C.jobs[i] = j; else C.jobs.unshift(j);
}

// ------------------------------------------------------------ vista
export function initClip() {
  const box = $('#clw');
  if (box) {
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-cl]');
      if (!b || b.disabled || !box.contains(b)) return;
      e.preventDefault();
      clAct(b.dataset.cl, b);
    });
    box.addEventListener('input', (e) => {
      const x = e.target;
      if (x.id === 'cl-url') onLink(x.value, false);
      else if (x.id === 'cl-ask') C.ask = x.value.slice(0, ASK_MAX);
      else if (x.id === 'cl-pname') { const p = curStyle(); if (p) { p.name = x.value.slice(0, 30); saveStyles(); paintPresets(); } }
    });
    box.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.id === 'cl-url') { e.preventDefault(); onLink(e.target.value, true); } });
    box.addEventListener('paste', (e) => { if (e.target.id === 'cl-url') setTimeout(() => onLink(e.target.value, true), 0); });
  }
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
      if (e.key === 'ArrowLeft') { e.preventDefault(); viewer(C.vi - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); viewer(C.vi + 1); }
    });
  }
  document.addEventListener('visibilitychange', () => {
    if (!open || document.visibilityState !== 'visible') return;
    if (runJob()) { clearTimeout(C.pollT); C.pollT = 0; pollRun(); }
    freshUrls();
  });
}
export function showClip() { open = true; built = ''; paintClip(); }
export function hideClip() { open = false; built = ''; clearTimeout(C.pollT); C.pollT = 0; clearTimeout(C.estT); }
export const clipTitle = () => t('cl.title');
// link incollato nel campo della Home: lo stesso percorso di quando lo incolli qui (controllo, stima, prezzo)
export function useLink(v) {
  const f = $('#cl-url');
  if (!f || !v) return;
  f.value = v;
  onLink(v, true);
  f.focus({ preventScroll: true });
}

// accesso o uscita: niente lavori o saldo di un altro account (link e stili restano: sono di questo dispositivo)
export function resetClip() {
  clearTimeout(C.pollT);
  Object.assign(C, { est: null, estFor: '', estErr: '', estBusy: false, jobs: [], jobsFor: '', jobsState: 'idle', paid: null, balance: null,
    sel: '', job: null, jobAt: 0, jobBusy: '', jobErr: false, busy: false, goErr: '', cancelling: '', pollT: 0, acctSig: '', vi: -1 });
  built = '';
}

export function paintClip() {
  const box = $('#clw');
  if (!open || !box || box.closest('.view').hidden) return;
  const who = D.user ? D.user.id : '';
  if (built !== who + '|') { built = who + '|'; build(box); load(); }
  // dopo un pagamento (saldo o piano cambiati): si rileggono lavori, paywall e stima
  const sig = D.acct ? D.acct.balance + '|' + D.acct.plan : '';
  if (sig !== C.acctSig) {
    const had = C.acctSig;
    C.acctSig = sig;
    if (had && D.user) { C.balance = null; loadJobs(); if (C.link.url) estimate(C.link.url, true); }
  }
  update();
}

function load() {
  const who = D.user ? D.user.id : '';
  if (who && (C.jobsFor !== who || C.jobsState === 'err')) loadJobs();
  else if (who) { schedule(); freshUrls(); }
  if (C.link.url && (C.estFor !== C.link.url || C.estErr)) estimate(C.link.url, true);
}

// ------------------------------------------------------------ costruzione (una volta per vista e account: i campi non si riscrivono mentre scrivi)
function build(box) {
  const url = el('input', { id: 'cl-url', class: 'cl-url', type: 'url', inputmode: 'url', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: t('cl.link.ph'), 'aria-describedby': 'cl-est' });
  url.value = C.raw;
  const ask = el('textarea', { id: 'cl-ask', class: 'cl-ask', rows: '2', maxlength: String(ASK_MAX), placeholder: t('cl.ask.ph'), spellcheck: 'true' });
  ask.value = C.ask;
  const canPaste = !!(navigator.clipboard && navigator.clipboard.readText);
  put(box, el('div', { class: 'vw clw-in' },
    el('aside', { class: 'vw-panel', 'aria-labelledby': 'cl-h' },
      el('div', { class: 'vw-body' },
        el('div', { class: 'as-mcard cl-hero' }, loopVid('creator', 'as-mv'), el('span', { class: 'as-mshade', 'aria-hidden': 'true' }),
          el('h1', { class: 'vw-h', id: 'cl-h' }, t('cl.title')),
          el('b', { class: 'as-mname', 'aria-hidden': 'true' }, t('cl.big')),
          el('span', { class: 'as-mrate' }, t('cl.hero'))),
        el('div', { class: 'cl-box' },
          el('label', { class: 'cl-lab', for: 'cl-url' }, t('cl.link')),
          el('div', { class: 'cl-in' }, url, canPaste ? el('button', { class: 'cl-paste', type: 'button', 'data-cl': 'paste' }, t('cl.paste')) : null),
          el('div', { class: 'cl-est', id: 'cl-est', 'aria-live': 'polite' })),
        el('div', { class: 'vw-tabs cl-stabs', role: 'radiogroup', 'aria-label': t('cl.sty.group'), id: 'cl-stabs' }),
        el('div', { class: 'cl-sty', id: 'cl-sty' }),
        el('button', { class: 'tr-padd', id: 'cl-aadd', type: 'button', 'data-cl': 'ask-open', hidden: !!C.ask.trim() },
          el('span', { class: 'tr-pi', html: svg(ICON.plus, 15, 2.2) }), t('cl.ask'), el('span', { class: 'cl-opt' }, ' · ' + t('cl.opt'))),
        el('div', { class: 'cl-box', id: 'cl-abox', hidden: !C.ask.trim() },
          el('label', { class: 'cl-lab', for: 'cl-ask' }, t('cl.ask'), el('span', { class: 'cl-opt' }, ' · ' + t('cl.opt'))),
          ask)),
      el('div', { class: 'tr-gobar vw-go cl-gobar', id: 'cl-gobar' })),
    el('section', { class: 'vw-res cl-res', id: 'cl-res', 'aria-labelledby': 'cl-res-h' },
      el('div', { class: 'cl-rh', id: 'cl-rh' },
        el('h2', { class: 'tr-h2', id: 'cl-res-h', tabindex: '-1' }, t('cl.proj')),
        el('span', { class: 'cl-keep' }, t('cl.proj.keep')),
        el('button', { class: 'vw-how', id: 'cl-how', type: 'button', 'data-cl': 'guide', 'aria-expanded': 'false', 'aria-controls': 'cl-guide' },
          el('span', { class: 'vw-hi', html: svg(ICON.help, 16, 1.9) }), t('tr.g.t'))),
      el('div', { class: 'tr-guide', id: 'cl-guide', hidden: true }),
      el('div', { class: 'cl-strip', id: 'cl-strip', role: 'list' }),
      el('div', { class: 'cl-main', id: 'cl-main', 'aria-live': 'polite' }))));
  mainKey = '';
  paintStyle();
}

function update() {
  if (!open || !$('#cl-est')) return;
  paintEst();
  paintGo();
  paintStrip();
  paintMain();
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
  const f = $('#cl-url');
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
function paintEst() {
  const box = $('#cl-est');
  const kids = [];
  if (C.estBusy && !C.est) kids.push(el('div', { class: 'cl-reading' }, el('span', { class: 'spin sm' }), el('span', null, t('cl.reading'))));
  else if (C.est) {
    const e = C.est;
    const meta = [e.channel, e.duration ? durTxt(e.duration) : ''].filter(Boolean).join(' · ');
    kids.push(el('div', { class: 'cl-vid' + (C.estBusy ? ' wait' : '') },
      e.thumb ? el('img', { class: 'cl-th', src: e.thumb, alt: '', referrerpolicy: 'no-referrer', loading: 'lazy' }) : platBadge(e.platform, 'cl-th'),
      el('span', { class: 'cl-vt' }, el('b', null, e.title || t('cl.untitled')), meta ? el('span', null, meta) : null)));
  }
  if (C.estErr) kids.push(el('p', { class: 'cl-err', role: 'alert' }, C.estErr));
  put(box, ...kids);
  box.hidden = !kids.length;
  const f = $('#cl-url');
  if (f) f.setAttribute('aria-invalid', C.estErr ? 'true' : 'false');
}
function platBadge(p, cls) {
  const k = PLAT[p] ? p : 'other';
  return el('span', { class: (cls ? cls + ' ' : '') + 'cl-pb', 'data-p': k, 'aria-hidden': 'true' }, PLAT[p] ? PLAT[p].slice(0, 1) : '▶');
}

// ------------------------------------------------------------ stile
function paintStyle() {
  const s = styles();
  const tabs = $('#cl-stabs');
  if (tabs) {
    const tab = (v, label) => el('button', { class: 'vw-tab', type: 'button', role: 'radio', 'aria-checked': s.mode === v ? 'true' : 'false', 'data-cl': 'sty', 'data-v': v }, label);
    put(tabs, tab('auto', t('cl.sty.auto')), tab('mine', t('cl.sty.mine')));
  }
  const box = $('#cl-sty');
  if (!box) return;
  if (s.mode === 'auto') {
    put(box, el('div', { class: 'cl-auto' },
      el('span', { class: 'cl-ath', 'aria-hidden': 'true' }, el('span', { class: 'cl-asub' }, 'NOONFRAME')),
      el('span', { class: 'cl-ad' }, t('cl.sty.autoD'))));
    return;
  }
  const p = curStyle();
  const name = el('input', { id: 'cl-pname', class: 'cl-pname', type: 'text', maxlength: '30', autocomplete: 'off', placeholder: t('cl.sty.name'), 'aria-label': t('cl.sty.name') });
  name.value = p ? p.name : '';
  put(box, 
    el('div', { class: 'cl-pres', id: 'cl-pres' }),
    p ? el('div', { class: 'cl-pedit' }, name) : null,
    el('div', { class: 'cl-rows', id: 'cl-rows' }),
    el('div', { class: 'cl-sfoot' },
      el('span', null, t('cl.sty.foot')),
      p && s.list.length > 1 ? el('button', { class: 'cl-del', type: 'button', 'data-cl': 'pre-del' }, t('cl.sty.del')) : null));
  paintPresets();
  paintRows();
}
function paintPresets() {
  const box = $('#cl-pres');
  if (!box) return;
  const s = styles();
  put(box, ...s.list.map((p) => el('button', { class: 'cl-pre', type: 'button', 'aria-pressed': p.id === s.cur ? 'true' : 'false', 'data-cl': 'pre', 'data-id': p.id }, styleName(p))),
    s.list.length < MAX_STYLES ? el('button', { class: 'cl-pre cl-new', type: 'button', 'data-cl': 'pre-new' }, el('span', { html: svg(ICON.plus, 13, 2.2) }), t('cl.sty.new')) : null);
}
function paintRows() {
  const box = $('#cl-rows');
  const p = curStyle();
  if (!box || !p) return;
  const s = styles();
  put(box, ...ROWS.map((r) => {
    const v = r.get(p.o), isOpen = s.open === r.id;
    return el('div', { class: 'cl-row' + (isOpen ? ' on' : '') },
      el('button', { class: 'cl-rh2', type: 'button', 'data-cl': 'row', 'data-row': r.id, 'aria-expanded': isOpen ? 'true' : 'false', 'aria-controls': 'cl-ro-' + r.id },
        el('span', { class: 'cl-rk' }, t(r.k)), el('b', null, r.lab(v)), el('span', { class: 'cl-chev', html: svg(ICON.chevD, 15, 2) })),
      el('div', { class: 'cl-ro', id: 'cl-ro-' + r.id, role: 'radiogroup', 'aria-label': t(r.k), hidden: !isOpen },
        ...r.opts.map((o) => el('button', { class: 'cl-o', type: 'button', role: 'radio', 'aria-checked': o === v ? 'true' : 'false', 'data-cl': 'opt', 'data-row': r.id, 'data-v': o }, r.lab(o)))));
  }));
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
  paintStyle();
  const f = $('#cl-pname');
  f && f.focus();
}

// ------------------------------------------------------------ pulsante Crea le clip (o il paywall)
function paintGo() {
  const box = $('#cl-gobar');
  if (!box) return;
  const run = runJob(), bal = balance(), est = C.est;
  if (signedIn() && C.paid === false) { put(box, paywall()); box.classList.add('pw-on'); return; }
  box.classList.remove('pw-on');
  let label = t('cl.go'), act = 'go', ok = false, dis = false, wait = false, cost = 0, note = '';
  if (!signedIn()) { label = t('cl.go.login'); act = 'login'; ok = true; note = C.perHour ? t('cl.rule', { n: nfmt(C.perHour) }) : ''; }
  else if (C.busy) { wait = dis = true; }
  else if (run) { label = t('cl.go.one'); dis = true; note = t('cl.n.one'); }
  else if (!C.link.url) { label = C.link.err ? t('cl.go.check') : t('cl.go.paste'); dis = true; note = C.perHour ? t('cl.rule', { n: nfmt(C.perHour) }) : t('cl.n.paste'); }
  else if (C.estBusy && !est) { wait = dis = true; note = t('cl.reading'); }
  else if (!est) { label = t('cl.go.check'); dis = true; }
  else if (!est.enough || (bal != null && bal < est.cost)) { label = t('cl.go.top'); act = 'top'; ok = true; note = t('cl.n.short', { n: nfmt(est.cost), b: nfmt(bal || 0) }); }
  else { ok = true; cost = est.cost; note = est.duration ? durTxt(est.duration) : ''; }
  const b = el('button', { class: 'tr-go cl-go' + (ok ? ' ok' : '') + (wait ? ' wait' : ''), type: 'button', 'data-cl': act, disabled: dis },
    el('span', null, label), cost ? el('span', { class: 'cl-cost' }, el('span', { html: svg(ICON.coins, 16, 2) }), nfmt(cost)) : null);
  put(box, b,
    el('div', { class: 'cl-gos' }, el('span', null, note), signedIn() && bal != null ? el('span', null, t('cl.bal', { n: nfmt(bal) })) : null),
    C.goErr ? el('p', { class: 'tr-goe', role: 'alert' }, C.goErr) : null);
}
// la ricarica più piccola che basta per questo video (offerte comprese); id come nella finestra delle ricariche
function packFor(cost) {
  const list = [
    ...D.offers.filter((o) => o.kind === 'pack' && o.credits > 0 && o.price > 0).map((o) => ({ id: 'o:' + o.id, credits: o.credits, price: o.price })),
    ...D.packs.filter((k) => k.credits > 0 && k.price > 0).map((k) => ({ id: 'p:' + k.id, credits: k.credits, price: k.price })),
  ].filter((x) => !cost || x.credits >= cost).sort((a, b) => a.price - b.price);
  return list[0] || null;
}
function paywall() {
  step('pw_view');
  const plan = planOf('starter') || salePlans()[0] || null;
  const off = plan ? offerForPlan(plan.id) : null;
  const pk = C.est ? packFor(C.est.cost) : null;
  const main = plan
    ? el('button', { class: 'tr-go ok cl-pw-go', type: 'button', 'data-cl': 'pw-try', 'data-plan': plan.id },
      off ? t('cl.pw.try', { p: plan.name, e: eur(off.price) }) : t('cl.pw.sub', { p: plan.name, e: eur(plan.price) }))
    : el('button', { class: 'tr-go ok cl-pw-go', type: 'button', 'data-cl': 'pw-all' }, t('cl.pw.all'));
  return el('div', { class: 'cl-pw' },
    el('b', { class: 'cl-pw-t' }, t('cl.pw.t')),
    off ? el('span', { class: 'cl-pw-off' }, t('cl.pw.off')) : null,
    main,
    pk ? el('button', { class: 'cl-pw-pack', type: 'button', 'data-cl': 'pw-pack', 'data-pick': pk.id }, t('cl.pw.pack', { e: eur(pk.price) })) : null,
    el('div', { class: 'cl-pw-f' },
      el('span', null, off ? t('cl.pw.then', { e: eur(off.fullPrice) }) : plan ? t('cl.pw.anytime') : ''),
      plan ? el('button', { class: 'cl-pw-all', type: 'button', 'data-cl': 'pw-all' }, t('cl.pw.all')) : null));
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
    const pick = runJob() || keep || C.jobs.find((j) => j.status === 'done' && !j.expired && j.clips.length) || C.jobs[0] || null;
    const had = pick && C.job && C.job.id === pick.id ? C.job : null;
    if (!pick) { C.sel = ''; C.job = null; }
    else if (pick.id !== C.sel || !had || had.status !== pick.status) { if (had) C.job = null; select(pick.id, true); }
  } catch (e) {
    if (e.auth) return;
    if (!D.user || D.user.id !== who) return;
    C.jobsState = C.jobs.length ? 'ok' : 'err';
  }
  update();
  schedule();
}
function select(id, quiet) {
  C.sel = id;
  C.jobErr = false;
  const j = C.jobs.find((x) => x.id === id);
  if (!C.job || C.job.id !== id) C.job = null;
  if (j && j.status === 'done' && !j.expired && j.clips.length) loadJob(id);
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
    update();
  }
}
// link firmati scaduti (pagina lasciata aperta): si chiedono di nuovo
function freshUrls() {
  const j = C.job;
  if (j && j.status === 'done' && !j.expired && Date.now() - C.jobAt > URL_TTL) loadJob(j.id);
}
const fresh = () => !!C.job && Date.now() - C.jobAt < URL_TTL;

function schedule() {
  clearTimeout(C.pollT);
  C.pollT = 0;
  if (!open || !D.user || !runJob()) return;
  C.pollT = setTimeout(pollRun, document.hidden ? 15000 : 4000);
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
        if (j.status === 'done') { toast(t('cl.done.toast')); step('clip_done', j.id); }
        refresh();   // crediti nella barra in alto (restituiti se non è andata)
      }
    }
  } catch (e) {
    if (e.auth) return;
  }
  update();
  schedule();
}

function paintStrip() {
  const box = $('#cl-strip');
  if (!box) return;
  const s = box.parentElement;
  const show = signedIn() && C.jobs.length > 0;
  box.hidden = !show;
  s.classList.toggle('has-strip', show);
  if (!show) { put(box); return; }
  put(box, ...C.jobs.map((j) => {
    const dot = isRun(j) ? 'run' : j.status === 'done' && !j.expired ? 'ok' : 'off';
    const n = j.clips.length;
    const st = isRun(j) ? t('cl.st.run') + ' · ' + Math.round(j.progress * 100) + '%'
      : j.status === 'done' ? (j.expired ? t('cl.st.gone') : n === 1 ? t('cl.n.clip1') : t('cl.n.clips', { n }))
      : j.status === 'cancelled' ? t('cl.st.cancel') : t('cl.st.failed');
    return el('button', { class: 'cl-pj', type: 'button', role: 'listitem', 'aria-pressed': j.id === C.sel ? 'true' : 'false', 'data-cl': 'pj', 'data-id': j.id },
      platBadge(j.platform, 'cl-pjb'),
      el('span', { class: 'cl-pjt' }, el('b', null, j.title || t('cl.untitled')), el('span', null, el('i', { class: 'cl-dot', 'data-d': dot }), st)));
  }));
}

// ------------------------------------------------------------ colonna di destra: avanzamento, clip pronte, lavoro non riuscito
function paintMain() {
  const box = $('#cl-main');
  if (!box) return;
  const j = selJob();
  const empty = paintGuide();
  const key = [empty, C.guide, signedIn() ? 'u' : 'g', C.jobsState, C.sel, j ? j.status + j.stage + Math.round(j.progress * 100) + (j.clips.length) + j.expired + j.refunded : '',
    C.job ? C.jobAt : 0, C.jobBusy === C.sel, C.jobErr, C.cancelling].join('|');
  if (key === mainKey) return;
  mainKey = key;
  if (empty) { put(box); return; }
  if (C.jobsState === 'load' || C.jobsState === 'idle') { put(box, el('div', { class: 'cl-skel' }), el('div', { class: 'cl-skel' })); return; }
  if (C.jobsState === 'err') {
    put(box, el('div', { class: 'tr-empty cl-empty' }, el('p', null, t('cl.proj.err')),
      el('button', { class: 'b3 b3-dk', type: 'button', 'data-cl': 'reload' }, t('pay.retry'))));
    return;
  }
  if (!j) { put(box); return; }
  if (isRun(j)) { put(box, progress(j)); return; }
  if (j.status === 'done' && !j.expired && j.clips.length) { put(box, done(j)); return; }
  put(box, ended(j));
}
// "Come funziona": tre passi con immagini vere dello Studio; si vede finché non hai video, poi si riapre col pulsante
function paintGuide() {
  const g = $('#cl-guide'), rh = $('#cl-rh'), how = $('#cl-how');
  const empty = !signedIn() || (C.jobsState === 'ok' && !C.jobs.length);
  if (!g) return empty;
  g.hidden = !(empty || C.guide);
  if (!g.hidden && !g.firstChild) {
    const steps = [['link', 'cl.g.1.t', 'cl.g.1.s'], ['style', 'cl.g.2.t', 'cl.g.2.s'], ['clips', 'cl.g.3.t', 'cl.g.3.s']];
    put(g, el('h2', { class: 'tr-gh' }, t('tr.g.t')),
      el('ol', { class: 'tr-gsteps' }, ...steps.map(([v, tt, sub], i) => el('li', { class: 'tr-gs' },
        el('div', { class: 'tr-gv', 'data-v': v }, guideVis(v), el('span', { class: 'tr-gn', 'aria-hidden': 'true' }, String(i + 1))),
        el('b', { class: 'tr-gt' }, t(tt)), el('span', { class: 'tr-gd' }, t(sub))))));
  }
  if (rh) rh.hidden = empty;
  if (how) how.setAttribute('aria-expanded', C.guide ? 'true' : 'false');
  return empty;
}
function guideVis(v) {
  if (v === 'link') {
    return el('div', { class: 'cl-glink' },
      el('span', { class: 'cl-glu' }, el('span', null, 'youtube.com/watch?v=…'), el('i', { class: 'tr-gcar' })),
      el('span', { class: 'cl-glp' }, ...['youtube', 'twitch', 'kick', 'drive'].map((p) => platBadge(p, 'cl-glb'))));
  }
  if (v === 'style') {
    return el('div', { class: 'cl-gsty' }, el('img', { class: 'tr-gm', src: MEDIA + 'creator.jpg', alt: '', loading: 'lazy', decoding: 'async' }),
      el('span', { class: 'cl-gcap' }, t('cl.g.cap')));
  }
  return el('div', { class: 'cl-gclips' }, ...[['hw-eroe', 93], ['creator', 71], ['hw-samurai', 64]].map(([n, sc]) =>
    el('span', { class: 'cl-gc' }, el('img', { src: MEDIA + n + '.jpg', alt: '', loading: 'lazy', decoding: 'async' }), el('b', { 'data-s': sc >= 80 ? 'hi' : 'mid' }, String(sc)))));
}
function progress(j) {
  const si = j.status === 'queued' ? 0 : STAGE[j.stage] ?? 0;
  const pct = Math.round(j.progress * 100);
  const meta = [j.title, j.duration ? durTxt(j.duration) : ''].filter(Boolean).join(' · ');
  return el('div', { class: 'cl-run' },
    el('div', { class: 'cl-run-h' },
      el('h3', { class: 'cl-big' }, t('cl.run.t')),
      el('p', null, meta ? meta + '. ' + t('cl.run.mail') : t('cl.run.mail'))),
    el('div', { class: 'cl-steps', role: 'list' }, ...STEPS.map((s, i) => {
      const st = i < si ? 'done' : i === si ? 'now' : 'next';
      const label = i === 0 && j.status === 'queued' ? t('cl.step.queue') : t('cl.step.' + s);
      return el('div', { class: 'cl-step', role: 'listitem', 'data-s': st, 'aria-current': st === 'now' ? 'step' : null },
        el('span', { class: 'cl-si' }, st === 'done' ? el('span', { html: svg(ICON.check, 13, 3) }) : st === 'now' ? el('span', { class: 'spin xs' }) : null),
        el('span', { class: 'cl-sl' }, label),
        el('span', { class: 'cl-sr' }, st === 'done' ? t('cl.step.done') : st === 'now' && pct ? pct + '%' : ''));
    })),
    el('div', { class: 'cl-bar', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct), 'aria-label': t('cl.run.t') }, el('i', { style: { width: Math.max(3, pct) + '%' } })),
    el('div', { class: 'cl-run-f' },
      el('button', { class: 'tr-a', type: 'button', 'data-cl': 'cancel', 'data-id': j.id, disabled: C.cancelling === j.id }, t('cl.cancel')),
      el('span', null, t('cl.cancel.n'))));
}
function ended(j) {
  const kids = [];
  if (j.status === 'cancelled') kids.push(el('h3', { class: 'cl-big' }, t('cl.st.cancel')), j.refunded ? el('p', null, t('cl.refunded')) : null);
  else if (j.status === 'done') kids.push(el('h3', { class: 'cl-big' }, t('cl.st.gone')), el('p', null, j.title || t('cl.untitled')));
  else kids.push(el('h3', { class: 'cl-big' }, t('cl.failed')), el('p', null, jobErr(j)), j.refunded && !srvKey(j.error).match(/ours|find/) ? el('p', null, t('cl.refunded')) : null);
  if (j.url && readLink(j.url).url) kids.push(el('button', { class: 'b3 b3-dk', type: 'button', 'data-cl': 'retry', 'data-id': j.id }, t('cl.retry')));
  return el('div', { class: 'cl-end' }, ...kids.filter(Boolean));
}
function done(j) {
  const full = C.job && C.job.id === j.id ? C.job : null;
  const list = sorted(full || j);
  const n = list.length;
  const used = Math.max(0, j.credits || 0);
  const meta = [j.title || t('cl.untitled'), used && !j.refunded ? t('cl.used', { n: nfmt(used) }) : ''].filter(Boolean).join(' · ');
  const head = el('div', { class: 'cl-dh' },
    el('div', { class: 'cl-dt' }, el('b', null, n === 1 ? t('cl.ready1') : t('cl.ready', { n })), el('span', null, meta)),
    el('span', { class: 'cl-chip' }, delTxt(j)),
    el('button', { class: 'tr-a', type: 'button', 'data-cl': 'dlall', disabled: !full || !list.some((c) => c.video && !c.locked) }, ic(DL_IC, 15), t('cl.dlall')));
  const grid = el('div', { class: 'cl-grid' }, ...list.map((c, i) => card(c, i, !!full)));
  const kids = [head, el('p', { class: 'cl-note' }, t('cl.sorted')), grid];
  if (!full && C.jobErr) kids.splice(2, 0, el('div', { class: 'pw-msg' }, el('p', null, t('cl.proj.err')), el('button', { class: 'b3 b3-dk', type: 'button', 'data-cl': 'rejob' }, t('pay.retry'))));
  return el('div', { class: 'cl-done' }, ...kids);
}
function card(c, i, ready) {
  const best = bestPf(c.pf);
  const aria = t('cl.aria.clip', { n: i + 1, s: c.score == null ? '–' : c.score }) + (c.name ? ' · ' + c.name : '');
  return el('button', { class: 'cl-card' + (c.locked ? ' locked' : ''), type: 'button', 'data-cl': c.locked ? 'locked' : 'open', 'data-i': String(i), 'aria-label': c.locked ? aria + ' · ' + t('cl.locked') : aria, disabled: !ready && !c.locked },
    c.poster ? el('img', { class: 'cl-poster', src: c.poster, alt: '', loading: 'lazy', decoding: 'async' }) : el('span', { class: 'cl-poster cl-noposter' }),
    el('span', { class: 'cl-shade', 'aria-hidden': 'true' }),
    c.score != null ? el('span', { class: 'cl-score', 'data-t': scoreTone(c.score), 'aria-hidden': 'true' }, String(c.score)) : null,
    c.locked ? el('span', { class: 'cl-lock', 'aria-hidden': 'true', html: svg(LOCK_IC, 22, 2) }) : null,
    el('span', { class: 'cl-cb', 'aria-hidden': 'true' }, el('span', null, mmss(c.dur)), best ? el('span', null, t('cl.best', { p: PF_NAME[best] })) : null));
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
  const vid = c.video ? el('video', { class: 'clv-v', src: c.video, poster: c.poster || null, controls: true, playsinline: true, preload: 'metadata', 'aria-label': t('cl.v.of', { i: idx + 1, n: list.length }) })
    : el('span', { class: 'clv-v cl-noposter' });
  put(box, 
    el('div', { class: 'clv-stage' },
      el('button', { class: 'clv-nav', type: 'button', 'data-cv': 'prev', 'aria-label': t('cl.v.prev'), disabled: idx === 0, html: svg(PREV_IC, 20, 2.2) }),
      el('div', { class: 'clv-frame' }, vid),
      el('button', { class: 'clv-nav', type: 'button', 'data-cv': 'next', 'aria-label': t('cl.v.next'), disabled: idx === list.length - 1, html: svg(NEXT_IC, 20, 2.2) })),
    el('aside', { class: 'clv-side' },
      el('div', { class: 'clv-top' }, el('span', { id: 'clv-t' }, t('cl.v.of', { i: idx + 1, n: list.length })),
        el('button', { class: 'pw-x clv-x', type: 'button', 'data-close': true, 'aria-label': t('a11y.close') }, '✕')),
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
      el('button', { class: 'tr-go ok clv-dl', type: 'button', 'data-cv': 'dl', 'data-n': String(c.n), disabled: !c.video }, el('span', { html: svg(DL_IC, 18, 2.2) }), t('cl.v.dl')),
      end ? el('span', { class: 'clv-until' }, t('cl.v.until', { d: dfmt(new Date(end).toISOString(), { day: 'numeric', month: 'long' }) })) : null));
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

// ------------------------------------------------------------ azioni
async function clAct(a, b) {
  switch (a) {
    case 'ask-open': {
      const add = $('#cl-aadd'), box = $('#cl-abox');
      if (add) add.hidden = true;
      if (box) box.hidden = false;
      const f = $('#cl-ask');
      f && f.focus();
      break;
    }
    case 'guide': {
      C.guide = !C.guide;
      paintMain();
      if (C.guide) { const g = $('#cl-guide'); g && g.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'nearest' }); }
      break;
    }
    case 'paste': {
      try {
        const s = await navigator.clipboard.readText();
        const f = $('#cl-url');
        if (f && s) { f.value = s.trim(); onLink(f.value, true); }
      } catch (e) { const f = $('#cl-url'); f && f.focus(); }
      break;
    }
    case 'sty': {
      const s = styles();
      s.mode = b.dataset.v === 'mine' ? 'mine' : 'auto';
      if (s.mode === 'mine' && !s.list.length) { addStyle(); return; }
      saveStyles();
      paintStyle();
      break;
    }
    case 'pre': { const s = styles(); s.cur = b.dataset.id; saveStyles(); paintStyle(); break; }
    case 'pre-new': addStyle(); break;
    case 'pre-del': {
      const s = styles();
      if (s.list.length < 2) break;
      s.list = s.list.filter((x) => x.id !== s.cur);
      s.cur = s.list[0].id;
      saveStyles();
      paintStyle();
      break;
    }
    case 'row': { const s = styles(); s.open = s.open === b.dataset.row ? '' : b.dataset.row; paintRows(); break; }
    case 'opt': {
      const p = curStyle(), r = ROWS.find((x) => x.id === b.dataset.row);
      if (!p || !r || !r.opts.includes(b.dataset.v)) break;
      r.set(p.o, b.dataset.v);
      saveStyles();
      paintRows();
      const nb = $('[data-cl="row"][data-row="' + r.id + '"]');
      nb && nb.focus();
      break;
    }
    case 'login': step('clip_login'); openAuth('sign', '#clip'); break;
    case 'go': go(); break;
    case 'top': openPlans({ tab: 'packs', pack: C.est ? (packFor(C.est.cost - (balance() || 0)) || {}).id : undefined }); break;
    case 'pw-try': step('pw_trial_click'); step('pw_pick_' + (b.dataset.plan || 'starter')); openPlans({ tab: 'plans', pick: b.dataset.plan }); break;
    case 'pw-pack': step('pw_pack_click'); openPlans({ tab: 'packs', pack: b.dataset.pick }); break;
    case 'pw-all': step('pw_plans'); openPlans({ tab: 'plans' }); break;
    case 'pj': select(b.dataset.id); break;
    case 'cancel': cancel(b.dataset.id); break;
    case 'retry': {
      const j = C.jobs.find((x) => x.id === b.dataset.id);
      const f = $('#cl-url');
      if (j && f) { f.value = j.url; onLink(j.url, true); f.scrollIntoView({ block: 'center', behavior: 'smooth' }); f.focus({ preventScroll: true }); }
      break;
    }
    case 'open': viewer(Number(b.dataset.i)); break;
    case 'locked': openPlans({ tab: 'plans' }); break;
    case 'dlall': if (C.job) download(C.job.clips.map((c) => c.n)); break;
    case 'reload': loadJobs(); break;
    case 'rejob': if (C.sel) loadJob(C.sel); break;
    default: break;
  }
}

async function go() {
  if (!signedIn()) { openAuth('sign', '#clip'); return; }
  const url = C.link.url;
  if (!url || C.busy) { const f = $('#cl-url'); f && f.focus(); return; }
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
    }
    // sul telefono l'avanzamento sta sotto il pannello: ci si porta lì
    if (matchMedia('(max-width: 999px)').matches) { const h = $('#cl-res-h'); h && h.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
    else toast(t('cl.started'));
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
