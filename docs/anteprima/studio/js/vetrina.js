// NoonFrame Studio · quello che si decide dal pannello admin, pulito campo per campo: la vetrina dei modelli nuovi, le schede degli Strumenti
// (ordine, nascoste, parti blu dei titoli, grafiche) e le Novità. Solo funzioni, senza pagina e senza memoria: le usano la Home di Studio
// (pages.js) e la pagina d'ingresso del sito (docs/landing/landing.js), che così cambiano insieme quando dal pannello cambia qualcosa.
import { CFG } from './core.js';
import { esc, vid, M } from './ui.js';

// file caricati o fatti dal pannello: solo dal nostro spazio pubblico
export const SB_PUB = String(CFG.sb || '') + '/storage/v1/object/public/';
export const okMedia = (u) => typeof u === 'string' && !!CFG.sb && u.startsWith(SB_PUB);
export const okLink = (u) => typeof u === 'string' && (/^#[a-z0-9-]{2,30}$/.test(u) || /^https:\/\/[^\s<>"']+$/i.test(u) || /^mailto:[^\s<>"']+$/i.test(u));
export const extLink = (u) => /^https:/i.test(u) && !u.startsWith(location.origin + '/');
export const linkAttrs = (u) => `href="${esc(u)}"${extLink(u) ? ' target="_blank" rel="noopener"' : ''}`;

// ------------------------------------------------------------ Novità (public.studio_panels_get)
export const PMEDIA = { discord: 'n-discord', creators: 'creator/copertina', contest: 'contest', annuncio: 'ex-mente' };
export function panelLink(p) {
  if (p.kind === 'creators' && !/^(#|https:)/.test(p.link || '')) return '#creator';   // la pagina del programma (creator.js), mai la mail del pannello
  if (okLink(p.link)) return p.link;
  if (p.kind === 'discord') return CFG.links.discord;
  return '';
}
// il video o la foto della scheda, scelti dal pannello admin: il nome di un file di docs/studio/media oppure un file caricato da lì (bucket trend,
// cartella novita/). Senza, quello di sempre del suo tipo
const NMEDIA = /^[a-z0-9][a-z0-9/-]{0,60}$/, NFILE = /^trend\/(?:novita|strumenti)\/[A-Za-z0-9_/-]{1,300}\.(mp4|jpg|jpeg|png|webp)$/;
const nExt = (u) => (typeof u === 'string' && okMedia(u) ? (NFILE.exec(u.slice(SB_PUB.length)) || [])[1] || '' : '');
// dove sta: {src, poster} un video, {img} una foto
export function panelSrc(p) {
  const e = nExt(p.media);
  if (e === 'mp4') return { src: p.media, poster: nExt(p.poster) && nExt(p.poster) !== 'mp4' ? p.poster : '' };
  if (e) return { img: p.media };
  const n = typeof p.media === 'string' && NMEDIA.test(p.media) ? p.media : PMEDIA[p.kind] || 'ex-mente';
  return { src: `${M}${n}.mp4`, poster: `${M}${n}.jpg` };
}
export function panelMedia(p) {
  const s = panelSrc(p);
  return s.img ? `<img src="${esc(s.img)}" alt="" decoding="async">` : vid('', true, s);
}
// i testi scritti dal pannello valgono per tutte le schede solo col server nuovo (manda anche `media`): prima i creator avevano quelli di Studio
export const byPanel = (p) => 'media' in p;

// ------------------------------------------------------------ vetrina dei modelli nuovi (public.studio_showcase_get)
export function cleanShow(x) {
  if (!x || typeof x !== 'object' || typeof x.model !== 'string' || x.mode !== 't2v') return null;
  const cover = okMedia(x.cover) ? x.cover : '', poster = okMedia(x.poster) ? x.poster : '';
  if (!cover) return null;
  return { id: String(x.id || ''), model: x.model.slice(0, 60), name: typeof x.name === 'string' ? x.name.slice(0, 60) : x.model, prompt: typeof x.prompt === 'string' ? x.prompt.slice(0, 2000) : '',
    cover, poster, video: x.type !== 'image' && /\.(mp4|webm)(\?|$)/i.test(cover), fresh: x.fresh === true };
}
// i video della vetrina arrivano come li ha fatti il modello, anche 14 MB per 5 secondi: di questi nel sito c'è una copia leggera con la sua copertina
// (media/vetrina, stesso nome del file). Quelli nuovi, finché non hanno la copia, si vedono dal loro indirizzo
const LITE = ['bc85a1db', '54de4333', 'd4a485ee', '2c641d5b'];
export function lite(x) {
  const id = (/\/([0-9a-f]{8})\.mp4$/.exec(x.cover) || [])[1];
  return LITE.includes(id) ? { ...x, lite: true, cover: `${M}vetrina/${id}.mp4`, poster: `${M}vetrina/${id}.jpg` } : x;
}

// ------------------------------------------------------------ schede degli Strumenti (public.studio_tools_get)
// Dal pannello (Trend di Studio › Vetrina): le schede fisse nascoste (`hide`, chiavi `hk` di tools() in pages.js), le
// parti blu dei titoli (`blue`: chiave della scheda, o 'm:<modello>' per la vetrina → posizioni delle parti di titleParts), l'ordine delle schede
// (`order`) e se seguire l'onboarding (`adapt`). Le stesse chiavi stanno in FIXED e ORDER_DEF di supabase/functions/trend/vetrina.ts.
// Una scheda nascosta sparisce solo dalla Home: il modello resta acceso nel resto di Studio.
const HKEYS = ['happywan', 'clipping', 'muovi', 'sostituisci', 'modifica-kling', 'modifica-grok', 'mcp'];
const BKEY = /^(happywan|clipping|muovi|sostituisci|modifica-kling|modifica-grok|mcp|m:[a-z0-9][a-z0-9._-]{0,63})$/;
// ordine delle schede, deciso dal pannello: chiavi fisse, 'm:<modello>' per una scheda della vetrina e 'vetrina' = il posto delle schede
// della vetrina non elencate; vuoto = ORDER_DEF. Le prime due schede visibili sono le grandi in alto.
const ORDER_DEF = ['happywan', 'clipping', 'vetrina', 'muovi', 'sostituisci', 'modifica-kling', 'modifica-grok', 'mcp'];
// grafiche delle schede rifatte dal pannello (Trend di Studio › Vetrina › Grafica, `media`): per nome del file di Studio l'indirizzo pubblico
// nel bucket trend, cartella strumenti/, e la copertina. Stessi nomi e stessa regola degli indirizzi di public.studio_tools_get
// (migrazione 20261224040000_studio_strumenti_grafiche); mv-robot e sw-ritratto sono foto, gli altri video. Senza: i file di docs/studio/media.
const MKEYS = ['hw-ronin', 'mcp-ronin', 'mv-break', 'mv-robot-balla', 'mv-robot', 'sw-androide', 'sw-ritratto', 'ed-moto', 'ed-hover', 'gk-giorno', 'gk-notte'];
const MPIC = new Set(['mv-robot', 'sw-ritratto']);
const MURL = /^trend\/strumenti\/(?:[A-Za-z0-9_-]{1,64}\/){1,4}[A-Za-z0-9_-]{1,64}\.(mp4|jpg|jpeg|png|webp)$/;
const mExt = (u) => (typeof u === 'string' && okMedia(u) ? (MURL.exec(u.slice(SB_PUB.length)) || [])[1] || '' : '');
function cleanMedia(m) {
  const out = {};
  if (!m || typeof m !== 'object' || Array.isArray(m)) return out;
  for (const k of MKEYS) {
    const v = m[k];
    if (!v || typeof v !== 'object') continue;
    const e = mExt(v.src);
    if (!e || (MPIC.has(k) ? e === 'mp4' : e !== 'mp4')) continue;
    out[k] = MPIC.has(k) || !mExt(v.poster) || mExt(v.poster) === 'mp4' ? { src: v.src } : { src: v.src, poster: v.poster };
  }
  return out;
}
// quello che manda studio_tools_get, pulito: {hide, blue, order, adapt, media}
export function cleanTools(r) {
  const h = new Set((Array.isArray(r.hide) ? r.hide : []).filter((k) => HKEYS.includes(k)));
  const b = {};
  if (r.blue && typeof r.blue === 'object' && !Array.isArray(r.blue)) {
    for (const [k, a] of Object.entries(r.blue)) if (BKEY.test(k) && Array.isArray(a)) b[k] = a.filter((i) => Number.isInteger(i) && i >= 0 && i < 20);
  }
  const o = [...new Set((Array.isArray(r.order) ? r.order : []).filter((k) => typeof k === 'string' && (k === 'vetrina' || BKEY.test(k))))].slice(0, 40);
  const a = r.adapt === true;
  const md = cleanMedia(r.media);
  return { hide: h, blue: b, order: o, adapt: a, media: md };
}

const catOf = (o) => (o.hk === 'clipping' ? 'clip' : o.hk === 'mcp' ? '' : 'video');
// l'ordine finale delle schede visibili: posto nell'ordine del pannello (una scheda fissa che manca va in fondo, nell'ordine di sempre;
// una scheda della vetrina non elencata va al posto 'vetrina'), poi con l'onboarding prima le categorie scelte
export function arrange(list, order, cats) {
  const ord = order && order.length ? order : ORDER_DEF;
  const at = new Map(ord.map((k, i) => [k, i]));
  const slot = at.has('vetrina') ? at.get('vetrina') : ord.length;
  const out = list.map((o, j) => {
    const k = o.bk || o.hk;
    return { o, j, i: at.has(k) ? at.get(k) : o.vt ? slot : ord.length + 1 };
  }).sort((a, b) => a.i - b.i || a.j - b.j).map((x) => x.o);
  if (!cats || !cats.size) return out;
  const yes = out.filter((o) => cats.has(catOf(o)));
  return yes.length && yes.length < out.length ? [...yes, ...out.filter((o) => !cats.has(catOf(o)))] : out;
}

// titoli bianco e blu. Parti: parole separate da spazi, e una parola attaccata si divide dove ricomincia una maiuscola (HappyWan →
// Happy|Wan). Senza scelta dal pannello è blu l'ultima parte, se ce n'è più d'una. Stessa regola di titleParts in
// supabase/functions/trend/vetrina.ts e in trend.js del pannello.
export function titleParts(s) {
  return String(s).trim().split(/\s+/).filter(Boolean).flatMap((w, i) => w.replace(/([a-z])([A-Z])/g, '$1\n$2').split('\n').map((x, j) => ({ x, sp: i > 0 && j === 0 })));
}
export function titleHtml(s, pick) {
  const ps = titleParts(s), n = ps.length;
  const on = new Set(Array.isArray(pick) ? pick : n > 1 ? [n - 1] : []);
  return ps.map((o, i) => (o.sp ? ' ' : '') + (on.has(i) ? `<i>${esc(o.x)}</i>` : esc(o.x))).join('').replace(/<\/i>( ?)<i>/g, '$1');
}
