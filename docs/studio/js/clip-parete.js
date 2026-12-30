// NoonFrame Studio · Clipping, i riquadri 9:16 coi template: sotto la copertina del video scelto, oppure una clip nostra che gira, sopra lo stile
// disegnato da cliplook.js con le stesse regole del motore: quello che si vede è quello che esce.
// Ogni riquadro ha un <canvas data-cpv="fonte:id">: la fonte (source) dice cosa disegnare. Si disegnano solo quelli in vista.
import { t, $$, cdn } from './core.js';
import { esc, ic } from './ui.js';
import { apSet } from './kit.js';
import { view, shown, font, fonts, hookStyle, drawText, drawSubs, tile, fitTile } from './cliplook.js';
import * as K from './clip-core.js';

const { C } = K;
const DIR = '/studio/media/clip/';
// clip nostre (video e copertina con lo stesso nome): g webcam e gioco, p una persona, f video intero, h i pezzi del video dell'apertura (clip-esempio.js)
const OURS = { gaming: 'g1', intervista: 'p1', classico: 'p8', karaoke: 'g2', riquadro: 'p6', neon: 'p3', impatto: 'g3', titolo: 'p5', morbido: 'p7', pulito: 'p2', verde: 'g4', fumetto: 'g5', bolla: 'p9', cinema: 'p4' };
const AUTO = { podcast: 'p4', gaming: 'g4' };           // l'editor aperto da «Automatico», e il suo campione
// «Automatico» guarda il video e sceglie lo stile: la sua scheda è l'unica con quattro clip diverse, ognuna con lo stile che le darebbe, anche quando sotto
// le altre c'è la copertina del video. È una ripresa sola (a.mp4) divisa in quattro: queste clip, lontane dalle schede che gli stanno accanto e sotto
const FOUR = ['g4', 'p4', 'p7', 'g5'];
const MINE = ['g5', 'g2', 'g3', 'p9', 'p5', 'p7'];   // i miei stili: tre da gioco, tre a tutto schermo
const BY_MODE = { gaming: ['g4', 'g1', 'g3', 'g2', 'g5'], podcast: ['p4', 'p1', 'p2', 'p9', 'p6', 'p3', 'p5', 'p7', 'p8'], fit: ['f3', 'f1', 'f2', 'f5', 'f4'] };
const KIND = { g: 'gaming', p: 'podcast', f: 'fit', h: 'podcast' };
// il posto nella parete decide la clip. Quando le schede per riga sono quante le clip (cols, l'ultima misura della parete) ogni riga parte più avanti:
// la stessa clip non si trova mai accanto né sotto
let cols = 0;
export const rowShift = () => cols % 5 === 0 && cols > 0;
const turn = (l, i) => l[(i + (l.length === 5 && rowShift() ? Math.floor(i / 5) * 2 : 0)) % l.length];
const place = (id) => { const at = allIds().indexOf(id); return at < 0 ? idx(id) : at; };
// il posto nell'elenco
const idx = (id) => { const my = K.mineOf(id); return my ? K.ST.list.indexOf(my) : Math.max(0, K.TPLS().indexOf(id)); };

// ------------------------------------------------------------ cosa c'è scritto nelle prove
const HOOKS = ['cl2.s.p1', 'cl2.s.p2', 'cl2.s.p3', 'cl2.s.p4'];      // sopra la copertina di un video senza un titolo che si legga
const split = (k) => t(k).split(/\s+/).filter(Boolean);
export const sampleWords = (kind) => split(kind === 'gaming' ? 'cl2.s.wg' : 'cl2.s.wp');
// il nome di un file senza spazi («live-del-12-dicembre») si legge meglio con gli spazi
const spaced = (s) => { const x = String(s || '').replace(/\.[a-z0-9]{2,4}$/i, '').trim(); return /\s/.test(x) ? x : x.replace(/[-_.]+/g, ' ').trim(); };
// il titolo di prova viene dal titolo del video, senza simboli né parentesi, e senza canale e puntata («Episodio 12») se resta una frase
const clean = (s) => spaced(s).replace(/_+/g, ' ').replace(/\([^)]*\)|\[[^\]]*\]/g, ' ').replace(/https?:\S+|#\S+/g, ' ')
  .replace(/[^\p{L}\p{N}\p{P}\s€$£%+|]/gu, ' ').replace(/\s+/g, ' ').trim();
const keep = (s, sep, by) => {
  const all = s.split(sep).map((p) => p.trim()).filter(Boolean), who = String(by || '').trim().toLowerCase();
  const good = all.filter((p) => !/^(?:\S+\s+)?\S?\d+$/.test(p) && p.toLowerCase() !== who);
  return good.some((p) => p.length > 13) ? good : [all.join(' ')];
};
const longest = (a) => a.reduce((x, y) => (y.length > x.length ? y : x), '');
// nei giochi tutta la frase più lunga; per l'apertura la parte che si legge meglio, tagliata a parola intera
const longTitle = (s, by) => keep(longest(keep(clean(s), /\s*\|\s*|\s[·•–—]\s/, by)), /\s-\s/, by).join(' - ');
export function shortTitle(s, max = 30, by = '') {
  const a = keep(clean(s), /\s*\|\s*|\s[·•–—-]\s|:\s/, by), near = (p) => Math.abs(p.length - 24);
  let x = a.filter((p) => p.length > 13).sort((p, q) => near(p) - near(q))[0] || a[0];
  const end = (s) => s.replace(/[\s,;:–—-]+$/, '');
  if (x.length <= max) return end(x);
  x = end(x.slice(0, max + 1).replace(/\s+\S*$/, ''));
  while (/\s\S+\s/.test(x) && HANG.test(x)) x = end(x.replace(/\s+\S+$/, ''));
  return x;
}
// parole che in fondo a una frase tagliata la lasciano a metà: quelle corte minuscole (articoli, preposizioni) e queste
const HANG = /\s(?:[\p{Ll}’']{1,3}|\S+’|senza|come|quando|perché|della|dello|delle|degli|dalla|dalle|nella|nelle|sulla|sulle|questo|questa|that|with|without|from|into|when|what|this|your|than|dans|pour|avec|sans|mais|comme|quand|oder|aber|ohne|nicht|eine|einen|einem|einer|wenn|para|como|quando|cuando|pero|sobre|entre|uma|pela|pelo)$/u;
// il nome dato da un telefono o da un programma («IMG_1234», «2026-12-24 18-30») non è un titolo: ci vogliono due parole vere e nessuna data
const isTitle = (s) => (s.match(/\p{L}{3,}/gu) || []).length > 1 && !/\d{4}[-_. ]?\d{2}[-_. ]?\d{2}/.test(s);

// ------------------------------------------------------------ una scena: immagine, tipo di video e scritte
// un fotogramma del video scelto nel primo passo (niente se ancora non c'è): mai la miniatura, che quasi sempre è una grafica
export const videoOwn = () => (C.est ? { img: K.stillOf(C.file ? '' : C.link.url, C.est.thumb), title: C.est.title, by: C.est.channel, kind: C.est.kind } : null);
// own = copertina del video scelto; mode = formato: nel primo passo quello scelto, nelle altre pagine quello del lavoro o nessuno
export function sceneOf(id, own, mode = C.mode) {
  const look = K.seenLook(id), auto = look.auto, my = K.mineOf(id), game = my ? K.gameStyle(my) : id === 'gaming';
  // una clip già fatta: il fotogramma pulito è già verticale, le scritte sono le sue
  if (own && own.flat) return clipScene(look, own);
  if (own && own.img) {
    const kind = mode !== 'auto' ? mode : own.kind || (game ? 'gaming' : 'podcast');
    const name = isTitle(String(own.title || '')) ? own.title : '', full = longTitle(name, own.by), long = full.length > 14;
    return { look, kind, own: own.img, hook: shortTitle(name, 30, own.by) || t(HOOKS[idx(id) % 4]), title: long ? full : t('cl2.s.gt'), kw: long ? bigWords(full) : split('cl2.s.gk'), words: sampleWords(kind) };
  }
  const list = BY_MODE[mode];
  return ourScene(look, list ? turn(list, place(id)) : auto ? AUTO[own && own.kind === 'gaming' ? 'gaming' : 'podcast'] : my ? MINE[(game ? 0 : 3) + idx(id) % 3] : OURS[id] || 'g1');
}
// la stessa scheda per ogni tipo di video: è quello che si vede aprendo l'editor da lì
export const scenesOf = (id, own, mode) => { const kind = sceneOf(id, own(), mode).kind; return { kind, scene: (k) => sceneOf(id, own(), k === kind ? mode : k) }; };
// uno stile sopra una delle nostre clip, con le frasi di quella clip: titolo (.h), parlato (.w) e per i giochi il titolo lungo, con le parole colorate
// fra asterischi (.t). SPOT: dove sta il centro del titolo quando non è quello solito
const SPOT = { h3: 0.5 };
export function ourScene(look, pic) {
  const at = pic + '.', hook = t('cl2.x.' + at + 'h'), long = pic[0] === 'g' ? t('cl2.x.' + at + 't') : '';
  return { look, kind: KIND[pic[0]], img: pic, hook, title: long.replace(/\*/g, '') || hook, kw: long ? [...long.matchAll(/\*([^*]+)\*/g)].map((m) => m[1]) : bigWords(hook), words: split('cl2.x.' + at + 'w'), spot: SPOT[pic] };
}
export const clipScene = (look, o) => ({ look: K.onClip(look, o.auto), kind: o.kind, own: o.img, flat: true, hook: o.hook || shortTitle(o.title), title: o.title, kw: o.kw || bigWords(o.title), ...K.marks(o), words: o.words && o.words.length ? o.words : sampleWords(o.kind) });
// nel titolo gaming le parole colorate le sceglie il server: finché non si sanno (kw), nella prova si colorano le due più lunghe
const bigWords = (s) => K.cutTitle(s).split(/\s+/).filter((w) => w.length > 4).sort((a, b) => b.length - a.length).slice(0, 2);

const img = (src, cls = '') => `<img class="cp-i ${cls}" src="${esc(src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">`;
// una clip nostra: gira da sola quando si vede (data-ap, kit.js). Sotto c'è la sua copertina, e il video le compare sopra (in fondo al file) solo quando
// ha qualcosa da far vedere: il riquadro non è mai vuoto, e con «meno movimento» resta la copertina
export const film = (n) => `<img class="cp-i" src="${DIR}${n}.jpg" alt="" decoding="async"><video class="cp-i" src="${cdn(`${DIR}${n}.mp4`)}" muted loop playsinline ${go ? 'data-ap' : 'data-apw'} preload="none" tabindex="-1" aria-hidden="true"></video>`;
// prima le scritte, poi i video: finché i caratteri dei template non ci sono (al massimo un secondo e mezzo) sotto le scritte c'è la copertina e i video
// (data-apw) aspettano. ready() si chiama anche dalla Home, a pagina ferma (clip.js): chi arriva da lì trova già tutto
let go = false, wait = null;
export const ready = () => wait || (wait = Promise.race([fonts(), new Promise((ok) => setTimeout(ok, 1500))]).then(() => { go = true; }));
const start = () => $$('video[data-apw]').forEach((v) => { v.removeAttribute('data-apw'); apSet(v, true); });
// le nostre copertine in fila, senza scritte: lo sfondo di un riquadro che non ha una copertina sua
export const strip = () => `<span class="cp-jp" aria-hidden="true">${['p1', 'g1', 'p3', 'g4', 'p5', 'p9', 'g2', 'p4', 'p7'].map((x) => `<img src="${DIR}${x}.jpg" alt="" decoding="async">`).join('')}</span>`;
// quello che sta sotto: le nostre clip sono già verticali; la copertina di un video si ritaglia (webcam e gioco: due ritagli della stessa)
export function under(s, still) {
  if (!s.own) return s.img ? (still ? img(DIR + s.img + '.jpg') : film(s.img)) : '<span class="cp-dots"></span>';
  if (s.flat) return img(s.own);
  if (s.kind === 'gaming') return `<span class="cp-top">${img(s.own)}</span><span class="cp-bot">${img(s.own)}</span>`;
  if (s.kind === 'fit') return `${img(s.own, 'blur')}<span class="cp-mid">${img(s.own)}</span>`;
  return img(s.own);
}
// how: true = ferma; 'film' = segue il tempo del video (le anteprime grandi). Senza: titolo e sottotitoli sempre in vista
export const frame = (key, s, how) => `<span class="cp-fr" data-k="${s.kind}">${under(s, how === true)}<canvas data-cpv="${esc(key)}"${how ? ` data-how="${how === true ? 'still' : how}"` : ''} aria-hidden="true"></canvas></span>`;

const four = (still) => `<span class="cp-fr">${still ? img(DIR + 'a.jpg') : film('a')}<span class="cp-q4" aria-hidden="true">${FOUR.map((p) => `<canvas data-cpv="auto:${p}"${still ? ' data-how="still"' : ''}></canvas>`).join('')}</span></span>`;

// ------------------------------------------------------------ il campione di uno stile, dove una scheda intera sarebbe troppo piccola per capirla: due parole scritte
// col suo titolo (o coi suoi sottotitoli, se il titolo è spento) sopra l'immagine scurita. «Automatico» è diviso fra i due stili fra cui sceglie
export function sample(key, s) {
  const pic = (kind) => (s.own ? s.own : DIR + (kind ? AUTO[kind] : s.img) + '.jpg');
  const one = (kind) => `<span class="cp-sb">${img(pic(kind))}<canvas data-cps="${esc(key)}"${kind ? ` data-kind="${kind}"` : ''} aria-hidden="true"></canvas></span>`;
  return s.look && s.look.auto ? one('gaming') + one('podcast') : one('');
}
function write(cv) {
  const s = getOf(cv.dataset.cps), half = cv.dataset.kind;
  if (!s.look) return;
  const l = shown(s.look, half || s.kind), st = hookStyle(l.hook), title = l.hook.on !== false, [a, b] = t('cs.ex.tile').split(' ');
  const text = half === 'gaming' ? `*${a}*` : half ? `*${b}*` : st.hlColors ? `*${a}*\n*${b}*` : `${a}\n*${b}*`;
  if (title) font(st.font).then(() => tile(cv, (c, w, h, k) => fitTile(c, w, h, 7 * k, 21 * k, (px) => drawText({ ...st, content: text }, px / st.size))));
  else if (l.subs.on !== false) font(l.subs.font).then(() => tile(cv, (c, w, h, k) => { const px = 17 * k, H = px / l.subs.sizeV, m = 7 * k; c.translate(m, 0); drawSubs(c, l.subs, half === 'gaming' ? [a] : half ? [b] : [a, b], half ? 0 : 1, w - m * 2, H, (h / 2 + 0.57 * px) / H, 'none', 1); }));
}

// ------------------------------------------------------------ le schede da scegliere. src = fonte dei disegni, own = copertina del video, cur = scelta,
// custom = sopra quella scelta c'è «Personalizza» (è un pulsante a parte: sta nel suo posto anche quando non si vede)
export function cards(ids, { src, own, cur, still, act = 'cp-tpl', mode = C.mode, custom }) {
  return ids.map((id) => {
    const body = id === 'auto' && K.seenLook(id).auto ? four(still) : frame(src + ':' + id, sceneOf(id, own, mode), still);
    const card = `<button type="button" class="cp-tp" data-act="${act}" data-id="${esc(id)}" aria-pressed="${id === cur}"><span class="cp-sh">${body}<span class="cp-ck" aria-hidden="true">${ic('check', 14, 2.6)}</span></span><span class="cp-nm">${esc(K.tplName(id))}</span></button>`;
    return custom ? `<div class="cp-tw">${card}<button type="button" class="cp-tc" data-act="cp-edit">${esc(t('cl2.custom'))}</button></div>` : card;
  }).join('');
}
export const mark = (root, cur) => $$('.cp-tp', root).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === cur)));
export const allIds = () => ['auto', ...K.mine().map((x) => 's:' + x.id), ...K.TPLS().filter((x) => x !== 'auto')];

// colonne della parete: schede grandi quanto permette la finestra perché se ne vedano due righe intere, scritte comprese (205 px al massimo,
// 230 sugli schermi grandi). n = quante sono, se l'ultima riga resta com'è: con una scheda sola a capo si mette una colonna in più
export function columns(w, n = 0, gap = 14) {
  const want = Math.max(122, Math.min(w > 1300 ? 230 : 205, ((innerHeight - 158) / 2 - 48) * 9 / 16));
  const wide = (c) => (w - gap * (c - 1)) / c, off = (c) => Math.abs(wide(c) - want);
  let best = 1;
  for (let c = 2; wide(c) >= 116; c++) if (off(c) < off(best)) best = c;
  if (n > best && best > 1 && n % best === 1 && wide(best + 1) >= 116) best++;
  return cols = best;
}

// ------------------------------------------------------------ disegni vivi: si accendono dopo aver messo l'html in pagina
const GET = {}, LIVE = new Map();
export const source = (k, fn) => { GET[k] = fn; };
source('auto', (p) => ourScene(K.seenLook('auto'), p));
const getOf = (key) => { const at = key.indexOf(':'), f = GET[key.slice(0, at)]; return (f && f(key.slice(at + 1))) || {}; };
export function mount(root) {
  sweep();
  if (!root) return;
  ready().then(start);
  $$('canvas[data-cps]', root).forEach(write);
  $$('canvas[data-cpv]', root).forEach((cv) => { if (!LIVE.has(cv)) LIVE.set(cv, view(cv, () => getOf(cv.dataset.cpv), { still: cv.dataset.how === 'still', both: !cv.dataset.how })); });
}
// i riquadri tolti dalla pagina smettono di disegnare
export const sweep = () => { for (const [cv, v] of LIVE) if (!cv.isConnected) { v.stop(); LIVE.delete(cv); } };
export const redraw = (k) => { for (const [cv, v] of LIVE) if (cv.dataset.cpv.startsWith(k + ':')) v.redraw(); };
export const viewOf = (key) => { for (const [cv, v] of LIVE) if (cv.dataset.cpv === key) return v; return null; };
export function stopAll() { for (const v of LIVE.values()) v.stop(); LIVE.clear(); }
// copertine di YouTube in 4:3: hanno due strisce nere sopra e sotto, l'immagine si allarga quanto basta a toglierle
document.addEventListener('load', (e) => {
  const x = e.target;
  if (x.tagName === 'IMG' && x.classList.contains('cp-i') && /ytimg/.test(x.src) && x.naturalHeight / x.naturalWidth > 0.7) x.classList.add('bars');
}, true);
// un'immagine che non si carica non lascia l'icona rotta: si vede il fondo della scheda (clip.css). Se era un file nostro il collegamento può essere scaduto
document.addEventListener('error', (e) => {
  const x = e.target;
  if (x.tagName !== 'IMG' || !x.closest('.cp-i, .cp-jp, .cp-om, .cp-tli, .cp-film')) return;
  x.classList.add('no');
  if (x.src.includes('/storage/v1/object/sign/')) K.relink(true);
}, true);
// una clip nostra compare sopra la sua copertina, che è il suo primo fotogramma: il cambio è netto e non si vede, ma solo se il video parte da lì. Se quando il
// browser lo mostra è già andato avanti torna all'inizio (BACK). Quando esce di vista e si ferma torna la copertina, e il video dall'inizio: rientrando non
// c'è mai il vuoto né un salto. Dove il browser non dice quale fotogramma si vede, ci si fida del video che va avanti da un attimo
const SINCE = new WeakMap(), BACK = new WeakMap();
const onFilm = (fn) => (e) => { if (e.target.matches('video.cp-i')) fn(e.target); };
// at = il secondo del video che si sta vedendo. Tornato all'inizio, per mezzo secondo non ci si fida dei fotogrammi di prima
function show(v, at = v.currentTime) {
  if (v.paused || v.classList.contains('on')) return;
  const now = performance.now(), b = BACK.get(v);
  if (at > 0.12 && (!b || now - b < 500)) { if (!b) { BACK.set(v, now); v.currentTime = 0; } return; }
  BACK.delete(v);
  v.classList.add('on');
}
const look = (v) => { if (v.requestVideoFrameCallback) v.requestVideoFrameCallback((_, f) => show(v, f.mediaTime)); };
document.addEventListener('playing', onFilm((v) => { SINCE.set(v, performance.now()); look(v); }), true);
document.addEventListener('timeupdate', onFilm((v) => { if (v.currentTime > 0 && performance.now() - (SINCE.get(v) || 0) > 200) show(v); }), true);
document.addEventListener('seeked', onFilm((v) => { if (BACK.has(v)) { look(v); setTimeout(() => show(v, 0), 120); } }), true);
document.addEventListener('pause', onFilm((v) => {
  const r = v.getBoundingClientRect();
  if (r.bottom <= 0 || r.right <= 0 || r.top >= innerHeight || r.left >= innerWidth) { BACK.delete(v); v.classList.remove('on'); v.currentTime = 0; }
}), true);
