// NoonFrame Studio · stile delle clip: titolo d'apertura, sottotitoli e nome del canale disegnati con le stesse regole del motore,
// così l'anteprima è la clip che esce. Gemello di web/text.js (drawText, drawBadge), web/clipstyle.js (stili pronti, sottotitoli, entrate) e
// clip_sub_style in server.py dell'app: se cambi un lato, cambia anche l'altro.
// Qui non ci sono frasi: i testi di esempio e i nomi arrivano da chi chiama.

const FONT_DIR = '/studio/fonts/clip/', LOGO_DIR = '/studio/media/canali/';
const RM = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const clone = (x) => JSON.parse(JSON.stringify(x));

/* ---------------------------------------------------------------- caratteri: gli stessi file dell'app, ridotti. Si scaricano solo quando servono */
// Safari prima del 16 non ha roundRect: lo stesso rettangolo, disegnato con gli archi
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
  const k = Math.max(0, Math.min(Array.isArray(r) ? r[0] : r || 0, w / 2, h / 2));
  this.moveTo(x + k, y);
  this.arcTo(x + w, y, x + w, y + h, k);
  this.arcTo(x + w, y + h, x, y + h, k);
  this.arcTo(x, y + h, x, y, k);
  this.arcTo(x, y, x + w, y, k);
  this.closePath();
};
export const FONTS = {
  Montserrat: [[800, 'montserrat-800'], [900, 'montserrat-900']],
  Poppins: [[700, 'poppins-700']],
  Inter: [[700, 'inter-700'], [800, 'inter-800']],
  Rubik: [[800, 'rubik-800']],
  Anton: [[400, 'anton-400']],
  'Bebas Neue': [[400, 'bebas-400']],
  Oswald: [[700, 'oswald-700']],
  'Barlow Condensed': [[700, 'barlow-700']],
  'Archivo Black': [[400, 'archivoblack-400']],
  'Lilita One': [[400, 'lilita-400']],
  'Titan One': [[400, 'titan-400']],
  'Luckiest Guy': [[400, 'luckiest-400']],
  Bangers: [[400, 'bangers-400']],
  Fredoka: [[700, 'fredoka-700']],
};
export const fam = (name) => (FONTS[name] ? 'NF ' + name : name);
const waits = new Map(), ready = new Set(), AGAIN = [600, 2000, 5000, 12000];
// un carattere che non arriva si richiede ancora: con un tentativo solo le anteprime restavano senza scritte finché la pagina non si ridisegnava
function load(name, w, file, n = 0) {
  const x = new FontFace(fam(name), `url(${FONT_DIR}${file}.woff2) format("woff2")`, { weight: String(w) });
  return x.load().then(() => document.fonts.add(x), (e) => {
    if (n >= AGAIN.length) throw e;
    return new Promise((ok) => setTimeout(ok, AGAIN[n])).then(() => load(name, w, file, n + 1));
  });
}
export function font(name) {
  const f = FONTS[name];
  if (!f) return Promise.resolve(true);
  if (!waits.has(name)) waits.set(name, Promise.all(f.map(([w, file]) => load(name, w, file))).then(() => { ready.add(name); return true; }, () => { waits.delete(name); return false; }));
  return waits.get(name);
}
export const fontOk = (name) => !FONTS[name] || ready.has(name);

/* ---------------------------------------------------------------- stili pronti del motore */
const HOOK = { font: 'Montserrat', weight: 900, size: 0.056, color: '#FFFFFF', bold: true, upper: true, align: 'center', stroke: true,
  strokeColor: '#000000', strokeW: 0.1, shadow: true, crisp: true, hlColor: '#FFD60A', lineH: 1.06, v: 2 };
export const HOOKS = {
  classico: {},
  verde: { hlColor: '#3DDC84' },
  box: { color: '#111111', stroke: false, shadow: false, box: true, boxColor: '#FFFFFF', boxOp: 100, boxR: 0.22, hlColor: '#FF3B30' },
  neon: { hlColor: '#FF4FD8', bloom: '#FF4FD8', bloomK: 0.4 },
  pulito: { font: 'Poppins', weight: 800, stroke: false, shadow: true, hlColor: '#3DDC84' },
  impatto: { font: 'Anton', weight: 400, upper: true, strokeW: 0.12, hlColor: '#FF5A1F' },
  titolo: { font: 'Bebas Neue', weight: 400, upper: true, strokeW: 0.08, hlColor: '#FFD60A', size: 0.066 },
  morbido: { font: 'Rubik', weight: 800, upper: false, stroke: false, box: true, boxColor: '#111114', boxOp: 86, boxR: 0.3, hlColor: '#6CB2FF', shadow: false },
  intervista: { font: 'Inter', weight: 700, upper: false, color: '#111111', stroke: false, shadow: false, box: true, boxColor: '#FFFFFF', boxOp: 100, boxR: 0.28, hlColor: '#111111', size: 0.04 },
  gaming: { font: 'Montserrat', weight: 800, upper: true, color: '#FFFFFF', stroke: true, strokeColor: '#000000', strokeW: 0.11, shadow: true, crisp: true,
    hlColor: '#FF3131', hlColors: ['#FF3131', '#3EE06B', '#FFE135'], size: 0.034, lineH: 1.14 },
};
export const SUBS = {
  classico: { font: 'Montserrat', color: '#FFFFFF', hiColor: '#FFD60A', upper: true, stroke: true, strokeColor: '#000000', strokeW: 0.1, box: false, shadow: true, sizeV: 0.05 },
  karaoke: { font: 'Poppins', color: '#FFFFFF', hiColor: '#3DDC84', upper: false, stroke: true, strokeColor: '#000000', strokeW: 0.09, box: false, shadow: true, sizeV: 0.048 },
  riquadro: { font: 'Inter', color: '#FFFFFF', hiColor: '#FFD60A', upper: false, stroke: false, box: true, boxColor: '#000000', boxOp: 72, shadow: false, sizeV: 0.042 },
  impatto: { font: 'Anton', color: '#FFFFFF', hiColor: '#FF5A1F', upper: true, stroke: true, strokeColor: '#000000', strokeW: 0.12, box: false, shadow: true, sizeV: 0.056 },
  pulito: { font: 'Inter', color: '#FFFFFF', hiColor: '#6CB2FF', upper: false, stroke: false, box: false, shadow: true, sizeV: 0.044 },
  titolo: { font: 'Bebas Neue', color: '#FFFFFF', hiColor: '#FFD60A', upper: true, stroke: true, strokeColor: '#000000', strokeW: 0.08, box: false, shadow: true, sizeV: 0.06 },
  intervista: { font: 'Inter', color: '#FFFFFF', hiColor: '#FFFFFF', hiOn: false, upper: false, stroke: false, box: false, shadow: true, sizeV: 0.044, words: 'due', effect: 'none', pos: 'centro' },
  gaming: { font: 'Montserrat', color: '#FFFFFF', hiColor: '#FFD60A', hiOn: true, upper: true, stroke: true, strokeColor: '#000000', strokeW: 0.12, box: false, shadow: true, sizeV: 0.04, words: 'tre', effect: 'pop', pos: 'auto' },
};
const BASE_SUBS = { hiOn: true, words: 'tre', effect: 'pop', pos: 'auto' };
export const BADGE = { on: false, platform: 'twitch', handle: '', label: '', style: 'pill', accent: '', size: 0.032, x: 0.05, y: 0.05, anim: 'slideL', when: 'always', dur: 4, opacity: 100, spot: 'auto' };

/* ---------------------------------------------------------------- template: titolo e sottotitoli già abbinati */
export const TEMPLATES = {
  gaming: { hook: { preset: 'gaming', anim: 'none' }, subs: { preset: 'gaming' } },
  intervista: { hook: { preset: 'intervista', anim: 'pop' }, subs: { preset: 'intervista', pos: 'auto' } },
  classico: { hook: { preset: 'classico', anim: 'pop' }, subs: { preset: 'classico' } },
  karaoke: { hook: { preset: 'verde', anim: 'pop' }, subs: { preset: 'karaoke' } },
  riquadro: { hook: { preset: 'box', anim: 'pop' }, subs: { preset: 'riquadro' } },
  neon: { hook: { preset: 'neon', anim: 'zoom' }, subs: { preset: 'classico', hiColor: '#FF4FD8' } },
  impatto: { hook: { preset: 'impatto', anim: 'slam' }, subs: { preset: 'impatto', effect: 'slam' } },
  titolo: { hook: { preset: 'titolo', anim: 'rise' }, subs: { preset: 'titolo' } },
  morbido: { hook: { preset: 'morbido', anim: 'rise' }, subs: { preset: 'pulito', font: 'Rubik', box: true, boxColor: '#111114', boxOp: 86, shadow: false, effect: 'fade' } },
  pulito: { hook: { preset: 'pulito', anim: 'rise' }, subs: { preset: 'pulito', effect: 'rise' } },
  verde: { hook: { preset: 'verde', anim: 'pop' }, subs: { preset: 'classico', hiColor: '#3DDC84' } },
  // fatti coi caratteri dell'app, senza stili nuovi nel motore
  fumetto: { hook: { preset: 'impatto', font: 'Bangers', weight: 400, strokeW: 0.14, hlColor: '#FFD60A', size: 0.062, anim: 'tilt' }, subs: { preset: 'impatto', font: 'Bangers', hiColor: '#FFD60A', effect: 'bounce' } },
  bolla: { hook: { preset: 'box', font: 'Fredoka', weight: 700, upper: false, hlColor: '#2F6BFF', anim: 'pop' }, subs: { preset: 'riquadro', font: 'Fredoka', color: '#111114', hiColor: '#2F6BFF', boxColor: '#FFFFFF', boxOp: 100 } },
  cinema: { hook: { preset: 'pulito', font: 'Oswald', weight: 700, hlColor: '#FFFFFF', size: 0.05, anim: 'rise' }, subs: { preset: 'pulito', font: 'Oswald', upper: true, hiOn: false, sizeV: 0.036, words: 'frase', effect: 'fade' } },
};
export const TPL = Object.keys(TEMPLATES);
export const HOOK_ANIMS = ['pop', 'slam', 'rise', 'zoom', 'tilt', 'none'];
export const SUB_FX = ['pop', 'bounce', 'fade', 'rise', 'slam', 'none'];
export const SUB_WORDS = ['parola', 'due', 'tre', 'frase'];
export const SUB_POS = ['auto', 'centro', 'basso'];

// lo stile completo di un template, pronto da mandare al server. «auto» = gaming o intervista secondo il video, lo decide il motore
export function lookOf(id) {
  const auto = id === 'auto' || !TEMPLATES[id], x = TEMPLATES[auto ? 'classico' : id];
  return { id: auto ? 'auto' : id, auto, hook: { on: true, ...x.hook }, subs: { on: true, ...BASE_SUBS, ...SUBS[x.subs.preset], ...x.subs }, badge: { ...BADGE } };
}
// quello che si vede davvero: con lo stile automatico, quello del tipo di video
export function shown(look, kind) {
  if (!look || !look.auto) return look || lookOf('classico');
  const x = lookOf(kind === 'gaming' ? 'gaming' : 'intervista'), on = (k) => !look[k] || look[k].on !== false;
  return { ...x, hook: { ...x.hook, on: on('hook') }, subs: { ...x.subs, on: on('subs') }, badge: look.badge || x.badge };
}
const HOOK_KEYS = ['font', 'color', 'hlColor', 'stroke', 'box', 'boxColor', 'size', 'strokeColor', 'strokeW', 'boxOp', 'upper', 'shadow', 'weight'];
export function hookStyle(u) {
  const own = {};
  for (const k of HOOK_KEYS) if (u && u[k] !== undefined && u[k] !== null && u[k] !== '') own[k] = u[k];
  const s = { ...HOOK, ...(HOOKS[u && u.preset] || HOOKS.classico), ...own };
  if (own.hlColor) delete s.hlColors;
  return s;
}

// i caratteri di tutti i template insieme: pesano un terzo di una clip, ma chiesti mentre i video scaricano restano in coda dietro di loro
export const fonts = () => Promise.all([...new Set(TPL.flatMap((id) => { const l = lookOf(id); return [hookStyle(l.hook).font, l.subs.font]; }))].map(font));

/* ---------------------------------------------------------------- testo del titolo: a capo e parola colorata come fa il motore */
export function hookContent(txt) {
  const w = String(txt || '').trim().split(/\s+/).filter(Boolean), n = w.length;
  if (!n) return '';
  // due righe quando è lunga (si legge meglio sul telefono)
  const k = n > 2 && w.join(' ').length > 16 ? Math.ceil((n - 1) / 2) : n;
  // la parola colorata è l'ultima vera: faccine e segni in fondo (CITTA 🔥) restano senza colore. Con una parola sola niente colore
  let i = n - 1;
  while (i > 0 && !/[\p{L}\p{N}]/u.test(w[i])) i--;
  if (i) w[i] = '*' + w[i] + '*';
  return [w.slice(0, k), w.slice(k)].filter((r) => r.length).map((r) => r.join(' ')).join('\n');
}
// titolo da gaming: tutto il titolo della clip su due righe lunghe uguali, le parole chiave colorate
export function hookTitle(title, kw = [], max = 72) {
  let t = String(title || '').replace(/\s+/g, ' ').trim();
  if (!t) return '';
  const cut = t.length >= 70 && !/[.!?…"»)]$/.test(t);
  if (cut || t.length > max) t = t.slice(0, Math.min(t.length, max)).replace(/\s+\S*$/, '').replace(/[\s,;:–-]+$/, '') + '…';
  const words = t.split(' '), norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
  const keys = (kw || []).map((k) => String(k).split(/\s+/).map(norm).filter(Boolean)).filter((k) => k.length);
  const hit = new Array(words.length).fill(false);
  for (const k of keys) {
    for (let i = 0; i + k.length <= words.length; i++) {
      if (k.every((w, j) => norm(words[i + j]) === w)) { for (let j = 0; j < k.length; j++) hit[i + j] = true; break; }
    }
  }
  let split = words.length;
  if (t.length > 22 && words.length > 2) {
    let best = null;
    for (let i = 1; i < words.length; i++) {
      const d = Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length);
      if (!best || d < best[0]) best = [d, i];
    }
    split = best[1];
  }
  const line = (from, to) => {
    const out = [];
    for (let i = from; i < to; i++) {
      if (hit[i] && (i === from || !hit[i - 1])) {
        let j = i;
        while (j + 1 < to && hit[j + 1]) j++;
        const seg = words.slice(i, j + 1).join(' '), m = seg.match(/^([("“«]*)(.*?)([.,;:!?…")”»]*)$/u);
        out.push((m[1] || '') + '*' + (m[2] || seg) + '*' + (m[3] || ''));
        i = j;
      } else out.push(words[i]);
    }
    return out.join(' ');
  };
  return split < words.length ? line(0, split) + '\n' + line(split, words.length) : line(0, words.length);
}

/* ---------------------------------------------------------------- disegno (web/text.js) */
const TEXT = { content: '', font: 'Arial', size: 0.08, color: '#FFFFFF', bold: true, italic: false, upper: false, align: 'center', stroke: false, strokeColor: '#000000',
  strokeW: 0.08, box: false, boxColor: '#000000', boxOp: 80, boxR: 0.25, shadow: true, lineH: 1.15 };
function hexA(hex, a) {
  let x = (hex || '#000').replace('#', '');
  if (x.length === 3) x = x.split('').map((c) => c + c).join('');
  return `rgba(${parseInt(x.slice(0, 2), 16)},${parseInt(x.slice(2, 4), 16)},${parseInt(x.slice(4, 6), 16)},${a})`;
}
function runsOf(line) {
  const out = [], re = /\*([^*]+)\*/g;
  let last = 0, m;
  while ((m = re.exec(line))) {
    if (m.index > last) out.push({ s: line.slice(last, m.index), hl: false });
    out.push({ s: m[1], hl: true });
    last = m.index + m[0].length;
  }
  if (last < line.length || !out.length) out.push({ s: line.slice(last), hl: false });
  return out;
}
// Gli accenti delle maiuscole (PERCHÉ, È, CITTÀ) salgono oltre la riga, e in certi caratteri col contorno coprono la lettera che hanno sopra: quella
// riga scende di quanto basta. Torna di quanto scende ogni riga; se nessun accento tocca niente sono tutti zeri. Gemella in web/text.js del motore
const EMOJI = /[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200d\ufe0f]/u;
function dropsOf(m, texts, left, lh, edge) {
  const out = texts.map(() => 0), size = (c) => m.measureText(c);
  const cells = (i) => { let x = left(i); return [...texts[i].normalize('NFC')].map((c) => { const a = x; x += size(c).width; return [c, a, x]; }); };
  for (let i = 1; i < texts.length; i++) {
    let d = 0, over = null;
    for (const [c, a, b] of cells(i)) {
      const bare = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (!bare || bare === c.normalize('NFD')) continue;
      const top = size(c).actualBoundingBoxAscent || 0, up = top - (size(bare).actualBoundingBoxAscent || 0);
      over = over || cells(i - 1).filter(([o]) => o.trim() && !EMOJI.test(o));
      for (const [o, oa, ob] of over) if (ob > a - edge && oa < b + edge) d = Math.max(d, Math.min(up, (size(o).actualBoundingBoxDescent || 0) + top + edge - lh));
    }
    out[i] = out[i - 1] + d;
  }
  return out;
}
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

export function drawText(t0, H) {
  const t = { ...TEXT, ...t0 }, px = Math.max(8, Math.round(t.size * H));
  const f = `${t.italic ? 'italic ' : ''}${t.weight || (t.bold ? '700' : '400')} ${px}px "${fam(t.font)}", Arial, sans-serif`;
  const cols = Array.isArray(t.hlColors) ? t.hlColors.filter(Boolean) : [], useHl = !!(t.hlColor || cols.length);
  const lines = String(t.content || ' ').split('\n').map((l) => { const u = t.upper ? l.toUpperCase() : l; return useHl ? runsOf(u) : [{ s: u, hl: false }]; });
  let n = 0;
  lines.forEach((runs) => runs.forEach((r) => { if (r.hl) r.k = n++; }));
  const m = canvas(1, 1).getContext('2d');
  m.font = f;
  const wOf = (s) => m.measureText(s || '').width;
  lines.forEach((runs) => runs.forEach((r) => { r.w = wOf(r.s); }));
  const widths = lines.map((runs) => Math.max(runs.reduce((a, r) => a + r.w, 0), wOf(' ')));
  const lh = px * t.lineH, sw = t.stroke ? t.strokeW * px : 0;
  const pad = Math.ceil((t.box ? 0.35 * px : 0) + sw + (t.shadow ? 0.08 * px : 0) + 2);
  m.textBaseline = 'middle';
  const drop = dropsOf(m, lines.map((runs) => runs.map((r) => r.s).join('')), (i) => -widths[i] / 2, lh, Math.max(sw, 0.06 * px));
  const tw = Math.max(...widths, 1), th = lh * lines.length + drop[lines.length - 1];
  let exT = 0, exB = 0, exX = 0;
  lines.forEach((runs, i) => {
    const s = runs.map((r) => r.s).join('');
    if (!s.trim()) return;
    const mm = m.measureText(s);
    if (i === 0) exT = Math.max(0, (mm.actualBoundingBoxAscent || 0) - lh / 2);
    if (i === lines.length - 1) exB = Math.max(0, (mm.actualBoundingBoxDescent || 0) - lh / 2);
    exX = Math.max(exX, (mm.actualBoundingBoxRight || 0) - mm.width, mm.actualBoundingBoxLeft || 0);
  });
  exT = Math.ceil(exT); exB = Math.ceil(exB); exX = Math.ceil(Math.max(0, exX));
  const c = canvas(Math.ceil(tw + pad * 2 + exX * 2), Math.ceil(th + pad * 2 + exT + exB)), g = c.getContext('2d');
  g.font = f; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.miterLimit = 2;
  if (t.box) {
    g.fillStyle = hexA(t.boxColor, (t.boxOp ?? 80) / 100);
    g.beginPath(); g.roundRect(0.5, 0.5, c.width - 1, c.height - 1, Math.min(c.height / 2, t.boxR * px)); g.fill();
  }
  const xAt = (i) => (c.width - widths[i]) / 2, yAt = (i) => pad + exT + lh * i + drop[i] + lh / 2;
  lines.forEach((runs, i) => {
    let x = xAt(i);
    for (const r of runs) {
      if (r.s) {
        if (t.shadow) {
          if (t.crisp) { g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowOffsetX = 0; g.shadowOffsetY = Math.max(1, 0.045 * px); g.shadowBlur = 0; }
          else { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowOffsetX = g.shadowOffsetY = Math.max(1, 0.04 * px); g.shadowBlur = 0.06 * px; }
        }
        if (sw > 0) { g.strokeStyle = t.strokeColor; g.lineWidth = sw * 2; g.strokeText(r.s, x, yAt(i)); g.shadowColor = 'transparent'; }
        g.fillStyle = r.hl && cols.length ? cols[r.k % cols.length] : r.hl && t.hlColor ? t.hlColor : t.color;
        g.fillText(r.s, x, yAt(i));
        g.shadowColor = 'transparent';
      }
      x += r.w;
    }
  });
  return c;
}

/* ---------------------------------------------------------------- nome del canale */
export const PLATFORMS = {
  twitch: ['Twitch', '#9146FF'], youtube: ['YouTube', '#FF0033'], kick: ['Kick', '#53FC18'], tiktok: ['TikTok', '#111114'], instagram: ['Instagram', '#E1306C'], x: ['X', '#111114'],
};
export const BADGE_STYLES = ['pill', 'solid', 'outline', 'minimal', 'tag', 'image'];
const FILES = { kick: ['kick-free', 'kick-on'], twitch: ['twitch-free', 'twitch-on'], youtube: ['youtube-free', 'youtube-on'], tiktok: ['tiktok-free', 'tiktok-free'],
  instagram: ['instagram-free', 'instagram-on'], x: ['x-on', 'x-on'] };
const logos = new Map();
function logo(pid, on) {
  const f = FILES[pid] && FILES[pid][on ? 1 : 0];
  if (!f) return null;
  if (!logos.has(f)) { const im = new Image(); im.onload = im.onerror = () => { for (const v of VIEWS) v.dirty(); }; im.src = LOGO_DIR + f + '.webp'; logos.set(f, im); }
  const im = logos.get(f);
  return im.complete && im.naturalWidth ? im : null;
}
// col fondo pieno il logo è quello in negativo
const inBox = (b) => b.style === 'pill' || b.style === 'solid' || b.style === 'tag';
// nell'anteprima il nome del canale entra insieme al suo logo: mentre arriva niente cerchio vuoto, e se non si trova il nome si vede lo stesso
const logoOk = (b) => { const on = inBox(b); logo(b.platform, on); const im = FILES[b.platform] && logos.get(FILES[b.platform][on ? 1 : 0]); return !im || im.complete; };
const luma = (hex) => { const x = (hex || '#000').replace('#', ''), n = (i) => parseInt(x.slice(i, i + 2), 16) / 255; return 0.2126 * n(0) + 0.7152 * n(2) + 0.0722 * n(4); };
export function drawBadge(b, H) {
  const p = PLATFORMS[b.platform] || PLATFORMS.twitch, accent = b.accent || p[1], onAccent = luma(accent) > 0.6 ? '#0B0B0D' : '#FFFFFF';
  const px = Math.max(8, Math.round((b.size || 0.032) * H)), sh = Math.ceil(px * 0.18);
  const shade = (g) => { g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = px * 0.22; g.shadowOffsetY = px * 0.06; };
  if (b.style === 'image') {
    const im = logo(b.platform, false), ih = Math.round(px * 2.2), iw = im ? Math.max(1, Math.round(ih * im.naturalWidth / im.naturalHeight)) : ih;
    const c0 = canvas(iw + sh * 2, ih + sh * 2), g0 = c0.getContext('2d');
    if (im) { shade(g0); g0.drawImage(im, sh, sh, iw, ih); }
    return c0;
  }
  const ff = `"${fam('Inter')}", Arial, sans-serif`, fMain = `800 ${px}px ${ff}`, lpx = Math.round(px * 0.5), fLab = `700 ${lpx}px ${ff}`;
  const handle = String(b.handle || '') || ' ', label = String(b.label || '').toUpperCase();
  const m = canvas(1, 1).getContext('2d');
  m.font = fMain;
  const hw = m.measureText(handle).width;
  m.font = fLab;
  if ('letterSpacing' in m) m.letterSpacing = '1px';
  const lw = label ? m.measureText(label).width + label.length : 0, two = !!label;
  const inner = two ? px * 1.02 + lpx * 1.25 : px * 1.2, Hh = Math.round(inner + px * 0.62);
  const boxed = inBox(b), im = logo(b.platform, boxed), la = im ? im.naturalWidth / im.naturalHeight : 1;
  const icH = b.style === 'minimal' ? Hh * 0.86 : b.style === 'tag' ? Hh : Hh - px * 0.24, icW = la > 1.6 ? icH * Math.min(2.1, 0.7 + la * 0.42) : icH;
  const icX = b.style === 'tag' || b.style === 'minimal' ? 0 : (Hh - icH) / 2, txX = icX + icW + px * 0.42;
  const W = Math.ceil(txX + Math.max(hw, lw) + (b.style === 'minimal' ? px * 0.1 : px * 0.62));
  const c = canvas(W + sh * 2, Hh + sh * 2), g = c.getContext('2d');
  g.translate(sh, sh);
  const off = () => { g.shadowColor = 'transparent'; g.shadowBlur = 0; g.shadowOffsetY = 0; };
  let tx = '#FFFFFF', lab = 'rgba(255,255,255,.62)', icBg = accent;
  shade(g);
  if (b.style === 'pill' || b.style === 'tag') { g.fillStyle = 'rgba(14,14,18,.92)'; g.beginPath(); g.roundRect(0, 0, W, Hh, b.style === 'tag' ? px * 0.16 : Hh / 2); g.fill(); }
  else if (b.style === 'solid') {
    g.fillStyle = accent; g.beginPath(); g.roundRect(0, 0, W, Hh, Hh / 2); g.fill();
    tx = onAccent; lab = onAccent === '#FFFFFF' ? 'rgba(255,255,255,.75)' : 'rgba(11,11,13,.62)'; icBg = onAccent === '#FFFFFF' ? 'rgba(255,255,255,.16)' : 'rgba(11,11,13,.12)';
  } else if (b.style === 'outline') {
    g.fillStyle = 'rgba(14,14,18,.86)'; g.beginPath(); g.roundRect(0, 0, W, Hh, Hh / 2); g.fill(); off();
    g.strokeStyle = accent === '#111114' ? '#FFFFFF' : accent; g.lineWidth = Math.max(2, px * 0.09); g.beginPath(); g.roundRect(g.lineWidth / 2, g.lineWidth / 2, W - g.lineWidth, Hh - g.lineWidth, Hh / 2); g.stroke();
  }
  off();
  const icY = (Hh - icH) / 2;
  if (boxed) {
    g.fillStyle = icBg; g.beginPath();
    if (b.style === 'tag') g.roundRect(0, 0, icW, Hh, [px * 0.16, 0, 0, px * 0.16]); else g.roundRect(icX, icY, icW, icH, icH / 2);
    g.fill();
  }
  if (im) {
    if (b.style === 'minimal') shade(g);
    const fill = boxed ? (la > 1.6 ? 0.74 : b.platform === 'tiktok' ? 1 : 0.56) : b.style === 'outline' ? (la > 1.6 ? 0.8 : 0.66) : (la > 1.6 ? 0.96 : 0.84);
    const k = Math.min(icW * fill / im.naturalWidth, icH * (la > 1.6 ? 0.9 : fill) / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
    g.drawImage(im, icX + (icW - w) / 2, icY + (icH - h) / 2, w, h);
    off();
  }
  if (b.style === 'minimal') shade(g);
  g.textBaseline = 'middle';
  if (two) {
    const top = Hh / 2 - inner / 2;
    g.font = fLab; if ('letterSpacing' in g) g.letterSpacing = '1px';
    g.fillStyle = b.style === 'minimal' ? 'rgba(255,255,255,.8)' : lab; g.fillText(label, txX, top + lpx * 0.62);
    if ('letterSpacing' in g) g.letterSpacing = '0px';
    g.font = fMain; g.fillStyle = tx; g.fillText(handle, txX, top + lpx * 1.25 + px * 0.54);
  } else { g.font = fMain; g.fillStyle = tx; g.fillText(handle, txX, Hh / 2 + px * 0.04); }
  return c;
}

/* ---------------------------------------------------------------- entrate */
const cubic = (p) => 1 - (1 - p) ** 3, back = (p) => 1 + 2.70158 * (p - 1) ** 3 + 1.70158 * (p - 1) ** 2;
function bounce(p) {
  const n = 7.5625, d = 2.75;
  if (p < 1 / d) return n * p * p;
  if (p < 2 / d) { p -= 1.5 / d; return n * p * p + 0.75; }
  if (p < 2.5 / d) { p -= 2.25 / d; return n * p * p + 0.9375; }
  p -= 2.625 / d; return n * p * p + 0.984375;
}
function edge(type, p, b) {
  p = clamp(p, 0, 1);
  const e = cubic(p), s = { k: 1, dx: 0, dy: 0, rot: 0, a: 1 };
  if (type === 'fade') s.a = p;
  else if (type === 'pop') { s.k = Math.max(0.01, 0.3 + 0.7 * back(p)); s.a = Math.min(1, p * 3); }
  else if (type === 'zoom') { s.k = 1.5 - 0.5 * e; s.a = e; }
  else if (type === 'slideL') s.dx = -(b.x + b.w + 0.02) * (1 - e);
  else if (type === 'slideR') s.dx = (1 - b.x + 0.02) * (1 - e);
  else if (type === 'drop') s.dy = -(b.y + b.h + 0.02) * (1 - bounce(p));
  else if (type === 'slam') { s.k = 1 + 1.4 * (1 - e); s.a = Math.min(1, p * 2.5); }
  else if (type === 'rise') { s.dy = 0.06 * (1 - e); s.a = e; }
  else if (type === 'tilt') { const x = back(p); s.rot = -14 * (1 - x); s.k = Math.max(0.01, 0.6 + 0.4 * x); s.a = Math.min(1, p * 2.5); }
  return s;
}
function place(g, img, b, anim, p, W, H, op = 1) {
  const s = anim && anim !== 'none' ? edge(anim, p, b) : { k: 1, dx: 0, dy: 0, rot: 0, a: 1 };
  if (s.a <= 0.001) return;
  g.save();
  g.globalAlpha = s.a * op;
  g.translate((b.x + b.w / 2 + s.dx) * W, (b.y + b.h / 2 + s.dy) * H);
  if (s.rot) g.rotate(s.rot * Math.PI / 180);
  g.scale(s.k, s.k);
  g.drawImage(img, -b.w * W / 2, -b.h * H / 2, b.w * W, b.h * H);
  g.restore();
}
// i sottotitoli come nel video: la parola detta colorata
export function drawSubs(g, s, words, cur, W, H, yBottom, fx, p) {
  const px = Math.round((s.sizeV || 0.05) * H), weight = /Anton|Bebas|Bangers|Luckiest|Lilita/.test(s.font || '') ? 400 : 800;
  g.save();
  g.font = `${weight} ${px}px "${fam(s.font || 'Montserrat')}", Arial, sans-serif`;
  g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.miterLimit = 2;
  const ws = words.map((w) => (s.upper ? w.toUpperCase() : w)), sp = g.measureText(' ').width, widths = ws.map((w) => g.measureText(w).width);
  const tot = widths.reduce((a, b) => a + b, 0) + sp * (ws.length - 1), q = clamp(p, 0, 1), fit = Math.min(1, 0.94 * W / tot);
  let k = 1, a = 1, dy = 0;
  if (fx === 'pop') k = 0.82 + 0.18 * Math.min(1, q / 0.85);
  else if (fx === 'bounce') k = q < 0.55 ? 0.62 + 0.5 * (q / 0.55) : 1.12 - 0.12 * ((q - 0.55) / 0.45);
  else if (fx === 'fade') a = q;
  else if (fx === 'rise') { dy = 0.028 * H * (1 - cubic(q)); a = Math.min(1, q * 1.4); }
  else if (fx === 'slam') { k = 1.5 - 0.5 * cubic(q); a = q; }
  const base = yBottom * H - px * 0.22 + dy;
  g.translate(W / 2, base - px * 0.35);
  g.scale(k * fit, k * fit);
  g.translate(-W / 2, -(base - px * 0.35));
  g.globalAlpha = a;
  if (s.box) {
    const pad = px * 0.22;
    g.fillStyle = hexA(s.boxColor || '#000000', (s.boxOp ?? 70) / 100);
    g.beginPath(); g.roundRect(W / 2 - tot / 2 - pad, base - px * 0.92 - pad * 0.4, tot + pad * 2, px * 1.18 + pad * 0.8, px * 0.12); g.fill();
  }
  let x = W / 2 - tot / 2;
  ws.forEach((w, i) => {
    if (s.shadow) { g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowOffsetY = Math.max(1, px * 0.05); g.shadowBlur = px * 0.06; }
    if (s.stroke) { g.strokeStyle = s.strokeColor || '#000'; g.lineWidth = (s.strokeW ?? 0.1) * px * 2; g.strokeText(w, x, base); g.shadowColor = 'transparent'; }
    g.fillStyle = s.hiOn !== false && i === cur ? s.hiColor || '#FFD60A' : s.color || '#FFFFFF';
    g.fillText(w, x, base);
    g.shadowColor = 'transparent';
    x += widths[i] + sp;
  });
  g.restore();
}
// i gruppi del motore (SUB_WORDS in server.py, subtitle_chunks in engine/render.py): lettere al massimo e parole al massimo (0 = quante ne entrano)
const GRUPPI = { parola: [9, 1], due: [16, 2], tre: [22, 3], poche: [14, 0], frase: [24, 0] };
/** words: le parole, o l'elenco del server [[inizio, durata, parola], …]: coi tempi si va a capo anche dove chi parla si ferma */
export function chunks(words, mode) {
  const [lettere, quante] = GRUPPI[mode] || GRUPPI.tre, out = [];
  let g = [], n = 0, da = 0, fine = 0;
  for (const x of words) {
    const [t, d, w] = Array.isArray(x) ? x : [0, 0, x];
    if (g.length && (n + w.length > lettere || (quante && g.length >= quante) || t - fine > 0.7 || t + d - da > 3.5 || /[.!?…]["”»')]*$/.test(g[g.length - 1]))) { out.push(g); g = []; n = 0; }
    if (!g.length) da = t;
    g.push(w); n += w.length + 1; fine = t + d;
  }
  if (g.length) out.push(g);
  return out;
}

/* ---------------------------------------------------------------- anteprima viva in un riquadro 9:16 trasparente (sotto ci va il video o la copertina) */
const LATE = 0.8;       // quanto si aspetta un carattere prima di scrivere con quello del dispositivo (secondi)
const T_HOOK = 2.4, WORD = 0.34, PAUSE = 0.5;      // titolo, poi i sottotitoli al ritmo del parlato; tutte le anteprime vanno insieme
// o.still = ferma; o.both = titolo e sottotitoli insieme, uno sopra l'altro: nelle schede da scegliere lo stile si capisce a ogni istante.
// Senza, si va come nel video: i sottotitoli aspettano che il titolo se ne vada
const VIEWS = new Set();
let raf = 0;
const io = typeof IntersectionObserver === 'function'
  ? new IntersectionObserver((es) => { for (const e of es) for (const v of VIEWS) if (v.cv === e.target) v.seen = e.isIntersecting; run(); }, { rootMargin: '80px' }) : null;
const ro = typeof ResizeObserver === 'function' ? new ResizeObserver((es) => { for (const e of es) for (const v of VIEWS) if (v.cv === e.target) v.size(); }) : null;
function run() { if (!raf && !document.hidden && [...VIEWS].some((v) => v.seen && v.live())) raf = requestAnimationFrame(tick); }
function tick(now) {
  raf = 0;
  for (const v of VIEWS) {
    if (!v.seen) continue;
    if (!v.cv.isConnected) v.stop();
    // un riquadro che non si riesce a disegnare non ferma tutti gli altri
    else if (v.live()) try { v.frame(now / 1000); } catch (e) { v.bad = (v.bad || 0) + 1; if (v.bad > 5) v.stop(); }
  }
  run();
}
document.addEventListener('visibilitychange', run);

// le scritte non scendono sotto gli 8 px: un'anteprima piccola si disegna a parte, alta così, e poi si rimpicciolisce. Le proporzioni restano quelle della clip
const MIN_H = 400;
// dove comincia un titolo alto h, con la regola del motore (hookSpot in web/clips.js): il centro su spot, senza coprire le fasce di avoid ([inizio, fine] i visi,
// [inizio, fine, peso] il resto) e mai sotto l'82% dello schermo, dove i social mettono descrizione e pulsanti
function titleTop(spot, avoid, h) {
  const hi = Math.max(0.06, 0.82 - h), at = (y) => clamp(y, 0.06, hi), want = spot - h / 2;
  const bands = avoid.map(([a, b, k = 1]) => [a - 0.012, b + 0.012, k]);
  let best = null;
  for (const y of [at(want), ...bands.flatMap(([a, b]) => [at(b), at(a - h)])]) {
    const sc = bands.reduce((s, [a, b, k]) => s + Math.max(0, Math.min(b, y + h) - Math.max(a, y)) * k, 0) * 25 + Math.abs(y - want);
    if (!best || sc < best[0] - 1e-9 || (Math.abs(sc - best[0]) < 1e-9 && y < best[1])) best = [sc, y];
  }
  return best[1];
}
// dove va il nome del canale largo w e alto h: dove l'ha messo chi fa lo stile o, in automatico, in uno dei quattro posti del motore (BADGE_AUTO in web/clips.js):
// in alto a sinistra, oppure in quello che dice il server per questa clip (chan), così non finisce mai su un viso
const BADGE_AUTO = [[0.05, 0.05], [-0.05, 0.05], [null, 0.05], [0.05, 0.74]];
export function badgeAt(b, w, h, chan) {
  const [x, y] = b.spot === 'auto' ? BADGE_AUTO[chan] || BADGE_AUTO[0] : [b.x, b.y];
  return { x: clamp(x === null ? (1 - w) / 2 : x < 0 ? 1 - w + x : x, 0, Math.max(0, 1 - w)), y: clamp(b.spot === 'auto' && y > 0.5 ? y - h : y, 0, Math.max(0, 1 - h)), w, h };
}
// get() → { look, kind: 'gaming'|'podcast'|'fit', hook: testo, title: titolo intero, kw: [parole chiave], words: [parole] o [[inizio, durata, parola]],
//           cam: dove finisce la webcam, top: dove comincia il titolo (con la webcam sopra, in parti dello schermo),
//           spot, avoid: dove sta bene il centro del titolo e le fasce da non coprire, subY, subMax: linea e misura massima dei sottotitoli in automatico,
//           chan: quale posto ha il nome del canale in automatico (vedi badgeAt) }
// (da cam in poi li dice il server, per una clip già fatta)
export function view(cv, get, o = {}) {
  const out = cv.getContext('2d');
  let g = out, big = null, at = '', D = null, hookIm = null, hookKey = '', badgeIm = null, badgeKey = '', last = '', t0 = 0, held = false, due = true;
  const v = {
    cv, seen: !io,
    dirty() { hookKey = badgeKey = last = ''; due = true; run(); },
    // coperta da altro (il video sopra l'anteprima): si disegna solo quando cambia qualcosa
    hold(on) { held = on; run(); },
    live: () => !held || due,
    size() {
      const k = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * k), h = Math.round(cv.clientHeight * k);
      if (!w || !h || at === w + 'x' + h) return;
      at = w + 'x' + h;
      cv.width = w; cv.height = h;
      out.imageSmoothingQuality = 'high';
      big = h < MIN_H ? canvas(Math.round(w * MIN_H / h), MIN_H) : null;
      g = big ? big.getContext('2d') : out;
      v.dirty();
    },
    // riparte dal titolo (per esempio quando si sceglie questo template)
    restart() { t0 = performance.now() / 1000; last = ''; due = true; run(); },
    redraw() { D = null; v.dirty(); },
    stop() { VIEWS.delete(v); if (io) io.unobserve(cv); if (ro) ro.unobserve(cv); },
    frame(now) {
      due = false;
      const { width: W, height: H } = big || cv;
      if (!W || !H) return;
      if (!D) { D = get() || {}; const l = shown(D.look, D.kind); D.l = l; font(l.subs.font).then(v.dirty); font(hookStyle(l.hook).font).then(v.dirty); if (l.badge && l.badge.on) { logoOk(l.badge); font('Inter').then(v.dirty); } }
      const l = D.l, s = l.subs, st = hookStyle(l.hook), gaming = D.kind === 'gaming';
      // un carattere in ritardo non lascia il riquadro senza scritte: dopo un attimo si usa quello del dispositivo, e quando arriva il suo si ridisegna
      if (!fontOk(s.font) || !fontOk(st.font)) { D.from = D.from || now; if (now - D.from < LATE) return; }
      const hasH = l.hook.on !== false && !!(D.hook || D.title), hasS = s.on !== false, cs = chunks(D.words || [], s.words);
      const still = o.still || RM(), both = still || (o.both && hasH), talk = hasS ? (D.words || []).length * WORD : 1.6;
      const cyc = (both ? talk * 2 : (hasH ? T_HOOK : 0) + talk) + PAUSE;      // insieme: due giri di parole per ogni entrata del titolo
      const t = still ? (hasH ? 1.2 : 0.6) : (now - t0) % cyc, inH = hasH && (both || t < T_HOOK);
      let ci = -1, wi = -1, into = 1;
      if (hasS && (!inH || both)) {
        let x = still ? 0.2 : both ? (t < talk ? t : t - talk) : t - (hasH ? T_HOOK : 0);
        for (let i = 0; i < cs.length; i++) { const d = cs[i].length * WORD; if (x < d) { ci = i; wi = Math.min(cs[i].length - 1, Math.floor(x / WORD)); into = still ? 1 : x / 0.17; break; } x -= d; }
        if (ci < 0 && cs.length) { ci = cs.length - 1; wi = cs[ci].length - 1; }      // finito il parlato l'ultima riga resta fino al giro dopo: un'anteprima non è mai vuota
      }
      const pH = still ? 1 : t / 0.35, bd = l.badge && l.badge.on && logoOk(l.badge) ? l.badge : null, pB = still ? 1 : (t - 0.25) / 0.55;
      const key = [inH && Math.min(1, pH).toFixed(3), ci, wi, Math.min(1, into).toFixed(3), bd && clamp(pB, 0, 1).toFixed(3), W, H].join('|');
      if (key === last && hookKey) return;
      last = key;
      g.clearRect(0, 0, W, H);
      let bb = null;
      if (bd) {
        const k = JSON.stringify(bd) + H;
        if (k !== badgeKey) { badgeKey = k; badgeIm = drawBadge(bd, H); }
        bb = badgeAt(bd, badgeIm.width / W, badgeIm.height / H, D.chan);
      }
      // il titolo dove lo mette il motore: sotto la webcam nel gaming, sul petto con una persona a tutto schermo, in mezzo se sono due, sotto il video intero
      const spec = { ...st, content: l.hook.preset === 'gaming' && D.title ? hookTitle(D.title, D.kw) : hookContent(D.hook || D.title) }, k2 = JSON.stringify(spec) + H;
      if (k2 !== hookKey) { hookKey = k2; hookIm = hasH ? drawText(spec, H) : null; }
      let hb = null;
      if (hookIm) {
        const w = Math.min(l.hook.preset === 'gaming' ? 0.84 : 0.9, hookIm.width / W), h = w * (hookIm.height / hookIm.width) * W / H;
        // un nome del canale a schermo insieme al titolo non finisce sotto: nel gaming il titolo gli va sotto o sopra, altrove è una fascia da non coprire
        // (lì solo se l'hai messo a mano: in automatico è lui che si sposta)
        const near = bb && !['middle', 'end'].includes(bd.when) ? bb : null;
        let y;
        if (gaming && !D.spot) {
          y = D.top || (D.cam || 0.4) + 0.035;
          if (near && y < near.y + near.h + 0.01 && y + h > near.y - 0.01) y = near.y + near.h / 2 < 0.5 ? near.y + near.h + 0.015 : Math.max(0.02, near.y - h - 0.015);
          y = clamp(y, 0.02, 0.98 - h);
        } else y = titleTop(D.spot || (D.kind === 'fit' ? 0.74 : 0.77), [...(D.avoid || []), ...(near && bd.spot !== 'auto' ? [[near.y, near.y + near.h]] : [])], h);
        hb = { x: (1 - w) / 2, y, w, h };
      }
      // i sottotitoli: dove si è scelto, oppure in automatico dove li vuole l'inquadratura (e lì con più persone non sono mai più grandi di subMax)
      const free = s.pos !== 'centro' && s.pos !== 'basso', size = Math.min(s.sizeV || 0.05, (free && D.subMax) || 1);
      let y = s.pos === 'centro' ? 0.62 : free && D.subY ? D.subY : free && gaming ? Math.min(0.86, (D.cam || 0.4) + size * 1.25 + 0.012) : 0.8;
      if (both && hb) y = hb.y > 0.5 ? Math.max(0.2, hb.y - 0.03) : Math.max(y, hb.y + hb.h + size * 1.4);     // insieme: uno sopra l'altro
      // i sottotitoli girano intorno al nome del canale (badge_guard in engine/render.py): sopra se è in basso, sotto se è in alto
      if (bb && y - size * 1.3 < bb.y + bb.h && y > bb.y) y = bb.y + bb.h / 2 > 0.5 ? bb.y - 0.012 : Math.min(0.92, bb.y + bb.h + 0.012 + size * 1.3);
      if (hookIm && inH) place(g, hookIm, hb, l.hook.anim, pH, W, H);
      if (ci >= 0) drawSubs(g, { ...s, sizeV: size }, cs[ci], wi, W, H, y, still ? 'none' : s.effect, into);
      if (bb) place(g, badgeIm, bb, bd.anim, pB, W, H, clamp((bd.opacity ?? 100) / 100, 0.1, 1));
      if (big) { out.clearRect(0, 0, cv.width, cv.height); out.drawImage(big, 0, 0, cv.width, cv.height); }
    },
  };
  VIEWS.add(v);
  if (io) io.observe(cv);
  if (ro) ro.observe(cv); else v.size();
  v.size();
  run();
  return v;
}
export const copy = clone;

/* ---------------------------------------------------------------- un disegno solo in un riquadro piccolo (modelli dell'editor, campione del template) */
export function tile(cv, fn) {
  const k = Math.min(2, devicePixelRatio || 1), w = Math.round(cv.clientWidth * k), h = Math.round(cv.clientHeight * k);
  if (!w || !h) return;
  cv.width = w; cv.height = h;
  fn(cv.getContext('2d'), w, h, k);
}
// il disegno si rifà alla misura giusta finché ci sta, così resta nitido
export function fitTile(g, w, h, m, px, draw) {
  let im = draw(px);
  const z = Math.min(1, (w - m * 2) / im.width, (h - m * 2) / im.height);
  if (z < 1) im = draw(px * z);
  g.drawImage(im, Math.round((w - im.width) / 2), Math.round((h - im.height) / 2));
}
