// NoonFrame Studio · Clipping: da dove parte una clip. Il controllo del link di un video, uguale in Studio (clip-core.js) e nella pagina d'ingresso
// del sito (docs/landing), e i loghi delle piattaforme. Qui non si chiede niente al server.
import { CFG } from './core.js';
import { ic } from './ui.js';

export const PLAT = { youtube: 'YouTube', twitch: 'Twitch', kick: 'Kick', drive: 'Drive' };
// da dove si parte: YouTube si nomina solo quando sul sito funziona (tools/youtube.py)
export const SOURCES = ['youtube', 'twitch', 'kick', 'drive'].filter((p) => p !== 'youtube' || CFG.yt);
export const BAD = CFG.yt ? 'cl.e.link' : 'cl.e.link0';
// loghi veri delle piattaforme, a una tinta (Simple Icons, CC0): niente tessere colorate
const PLAT_D = {
  youtube: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
  twitch: 'M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z',
  kick: 'M1.333 0h8v5.333H12V2.667h2.667V0h8v8H20v2.667h-2.667v2.666H20V16h2.667v8h-8v-2.667H12v-2.666H9.333V24h-8Z',
  drive: 'M12.01 1.485c-2.082 0-3.754.02-3.743.047.01.02 1.708 3.001 3.774 6.62l3.76 6.574h3.76c2.081 0 3.753-.02 3.742-.047-.005-.02-1.708-3.001-3.775-6.62l-3.76-6.574zm-4.76 1.73a789.828 789.861 0 0 0-3.63 6.319L0 15.868l1.89 3.298 1.885 3.297 3.62-6.335 3.618-6.33-1.88-3.287C8.1 4.704 7.255 3.22 7.25 3.214zm2.259 12.653-.203.348c-.114.198-.96 1.672-1.88 3.287a423.93 423.948 0 0 1-1.698 2.97c-.01.026 3.24.042 7.222.042h7.244l1.796-3.157c.992-1.734 1.85-3.23 1.906-3.323l.104-.167h-7.249z',
};
export const platLogo = (p, s = 16) => (PLAT_D[p] ? `<svg class="plg" width="${s}" height="${s}" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${PLAT_D[p]}"/></svg>` : p === 'file' ? ic('clip', s, 1.5) : ic('link', s));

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
    if (/^\/(a\/[^/]+\/)?drive\/(u\/\d+\/)?(mobile\/)?folders\//.test(p) || (/^\/(embedded)?folderview$/.test(p) && u.searchParams.get('id'))) return { err: 'cl.e.cartella' };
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
