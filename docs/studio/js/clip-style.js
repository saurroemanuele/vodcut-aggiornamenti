// NoonFrame Studio · Clipping, editor dello stile: titolo d'apertura, sottotitoli e nome del canale, con l'anteprima 9:16 accanto.
//   CS.open({ look, name, sub, kind, scene(kind), onSave(look, name), onCancel() })
//   <section class="tp-l">${CS.left()}</section> · <section class="tp-r">${CS.right()}</section> · CS.mount() · CS.refresh()
// scene(kind) → { hook, title, kw, words, under }: scritte e immagine (html) della pagina da cui si arriva, una per tipo di video. Così a parità di
// stile qui si vede quello che si vedeva lì. Se cambiano (parole lette, copertina arrivata) basta refresh().
// Lo stato resta fra uno smontaggio e l'altro, fino al prossimo open(): la pagina può ridisegnarsi senza perdere le modifiche.
// Regola di tutto il pannello: i comandi si scrivono una volta sola, poi cambiano solo valori, classi e disegni (sync). Così nessuna scelta
// sposta o allarga un comando; quello che non serve resta al suo posto, spento.
// Il disegno è quello di cliplook.js, cioè quello del motore; anche i limiti dei valori sono i suoi (clip_sub_style e _clip_badge).
import { t, $, $$, LOCALE, toast } from './core.js';
import { esc, ic, RM, phone, viewY } from './ui.js';
import { seg as segs, glideAll } from './kit.js';
import { confirmBox, closeModal } from './modals.js';
import { draw as shape } from './clip-pezzi.js';
import { FONTS, HOOKS, SUBS, BADGE, TPL, HOOK_ANIMS, SUB_FX, SUB_WORDS, SUB_POS, PLATFORMS, BADGE_STYLES,
  fam, font, fontOk, lookOf, shown, hookStyle, drawText, drawSubs, drawBadge, badgeAt, view, copy, tile, fitTile as fit } from './cliplook.js';

const GROUPS = ['hook', 'subs', 'badge'], KINDS = ['gaming', 'podcast', 'fit'];
const BASE_SUBS = { hiOn: true, words: 'tre', effect: 'pop', pos: 'auto' };            // come in cliplook.js
const T_HOOK = 2.4, WORD = 0.34, PAUSE = 0.5;                                          // i tempi della sua anteprima
const LOOKS = BADGE_STYLES.filter((x) => x !== 'image'), WHEN = ['always', 'start', 'middle', 'end'];
const B_ANIMS = ['slideL', 'slideR', 'pop', 'drop', 'zoom', 'fade', 'rise'];
const COLORS = [['white', '#FFFFFF'], ['black', '#000000'], ['yellow', '#FFD60A'], ['orange', '#FF5A1F'], ['red', '#FF3B30'], ['pink', '#FF4FD8'], ['sky', '#6CB2FF'], ['green', '#3DDC84']];
const ROLES = { text: ['color', 'color'], hl: ['hlColor', 'hiColor'], stroke: ['strokeColor', 'strokeColor'], box: ['boxColor', 'boxColor'] };
const SEGS = { 'cs-words': 'subs.words', 'cs-pos': 'subs.pos', 'cs-when': 'badge.when' };
// i sei posti pronti del nome del canale: [x, y] del bordo più vicino (r = da destra, b = la base sta al 90%)
const SPOTS = { tl: ['l', 't'], tc: ['c', 't'], tr: ['r', 't'], bl: ['l', 'b'], bc: ['c', 'b'], br: ['r', 'b'] };
const EDGE = 0.05, BASE = 0.9;
// cursori: minimo, massimo, passo, cifre, come si legge
const pct = new Intl.NumberFormat(LOCALE, { style: 'percent' });
const pxs = (v) => String(Math.round(v * 1920)), pc = (v) => pct.format(v), op = (v) => pct.format(v / 100);
const NUM = {
  'hook.size': [0.026, 0.09, 0.001, 3, pxs], 'hook.strokeW': [0.03, 0.2, 0.005, 3, pc], 'hook.boxOp': [20, 100, 1, 0, op],
  'subs.sizeV': [0.028, 0.075, 0.001, 4, pxs], 'subs.strokeW': [0.03, 0.2, 0.005, 3, pc], 'subs.boxOp': [20, 100, 1, 0, op],
  'badge.size': [0.018, 0.07, 0.001, 3, pxs],
};

let S = null;       // lo stile aperto e le scelte dell'editor
let R = null;       // i pezzi in pagina (solo mentre è montato)

/* ---------------------------------------------------------------- valori: solo quelli del contratto, dentro i limiti del motore */
const hex = (v) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v.toUpperCase() : '');
const num = (v, a, b, d) => { const x = v === null || v === '' ? NaN : Number(v); return Number.isFinite(x) ? +Math.max(a, Math.min(b, x)).toFixed(d) : null; };
const NAME = 30;
// una riga sola, senza i segni che non si vedono (arrivano incollando un nome da un social): il server li toglierebbe, e l'anteprima non sarebbe più la clip
const txt = (v, at, max = 40) => { let s = String(v ?? '').replace(/[\u061C\u200B\u200E\u200F\u2028-\u202E\u2060\u2066-\u2069\uFEFF<>]/g, '').replace(/[\s\u0000-\u001F\u007F-\u009F]+/g, ' ').trim(); if (at) s = s.replace(/^@+\s*/, ''); return s.slice(0, max).replace(/[\uD800-\uDBFF]$/, '').trim(); };
const named = (v) => txt(v, false, NAME);
const heavy = (name) => Math.max(...(FONTS[name] || [[800]]).map((x) => x[0]));

// del titolo si tengono solo i valori diversi dal modello pronto: gli altri li mette il motore
function cleanHook(u) {
  const x = u || {}, preset = HOOKS[x.preset] ? x.preset : 'classico', b = hookStyle({ preset });
  const out = { on: x.on !== false, preset, anim: HOOK_ANIMS.includes(x.anim) ? x.anim : 'pop' };
  const put = (k, v) => { if (v !== null && v !== '' && v !== undefined && (v !== b[k] || (k === 'hlColor' && b.hlColors))) out[k] = v; };
  put('font', FONTS[x.font] ? x.font : null);
  for (const k of ['color', 'hlColor', 'strokeColor', 'boxColor']) put(k, hex(x[k]));
  for (const k of ['stroke', 'box', 'upper', 'shadow']) if (typeof x[k] === 'boolean') put(k, x[k]);
  put('size', num(x.size, 0.026, 0.09, 3)); put('strokeW', num(x.strokeW, 0.03, 0.2, 3)); put('boxOp', num(x.boxOp, 20, 100, 0));
  if ([400, 700, 800, 900].includes(x.weight)) put('weight', x.weight);
  return out;
}
function cleanSubs(u) {
  const x = u || {}, preset = SUBS[x.preset] ? x.preset : 'classico', b = { strokeColor: '#000000', strokeW: 0.1, boxColor: '#000000', boxOp: 72, ...BASE_SUBS, ...SUBS[preset] };
  const flag = (k) => (typeof x[k] === 'boolean' ? x[k] : b[k]), col = (k) => hex(x[k]) || b[k], one = (k, of) => (of.includes(x[k]) ? x[k] : b[k]);
  return { on: x.on !== false, preset, font: FONTS[x.font] ? x.font : b.font, color: col('color'), hiColor: col('hiColor'), hiOn: flag('hiOn'), upper: flag('upper'),
    stroke: flag('stroke'), strokeColor: col('strokeColor'), strokeW: num(x.strokeW, 0.02, 0.25, 3) ?? b.strokeW, box: flag('box'), boxColor: col('boxColor'),
    boxOp: num(x.boxOp, 0, 100, 0) ?? b.boxOp, shadow: flag('shadow'), sizeV: num(x.sizeV, 0.024, 0.09, 4) ?? b.sizeV, words: one('words', SUB_WORDS), effect: one('effect', SUB_FX), pos: one('pos', SUB_POS) };
}
function cleanBadge(u) {
  const x = { ...BADGE, ...u }, one = (k, of) => (of.includes(x[k]) ? x[k] : BADGE[k]);
  return { on: x.on === true, platform: PLATFORMS[x.platform] ? x.platform : 'twitch', handle: txt(x.handle, true), label: txt(x.label), style: one('style', LOOKS), accent: hex(x.accent),
    size: num(x.size, 0.018, 0.08, 3) ?? BADGE.size, x: num(x.x, 0, 0.95, 4) ?? EDGE, y: num(x.y, 0, 0.95, 4) ?? EDGE, spot: x.spot === 'auto' ? 'auto' : '',
    anim: one('anim', B_ANIMS), when: one('when', WHEN), dur: num(x.dur, 1, 60, 1) ?? BADGE.dur, opacity: num(x.opacity, 20, 100, 0) ?? BADGE.opacity };
}
function clean(l) {
  const x = l || lookOf('auto'), hook = cleanHook(x.hook), subs = cleanSubs(x.subs), badge = cleanBadge(x.badge);
  if (x.auto !== true && x.id !== 'auto') return { id: TPL.includes(x.id) ? x.id : 'mio', auto: false, hook, subs, badge };
  // in automatico titolo e sottotitoli li sceglie il motore: di loro conta solo acceso o spento
  const a = lookOf('auto');
  return { id: 'auto', auto: true, hook: { ...a.hook, on: hook.on }, subs: { ...a.subs, on: subs.on }, badge };
}

/* ---------------------------------------------------------------- lo stile di adesso */
// quello che si vede: con lo stile automatico titolo e sottotitoli sono quelli del tipo di video, tranne acceso e spento
function eff(kind = S.kind) {
  const l = S.look, x = l.auto ? shown(l, kind) : l;
  const out = { id: l.id, auto: false, hook: { ...x.hook, on: l.hook.on }, subs: { ...cleanSubs(x.subs), on: l.subs.on }, badge: { ...l.badge } };
  if (S.tr) wear(out, S.tr.g, S.tr.f);
  return out;
}
// un carattere nuovo prende anche il suo peso: senza, il motore ingrassa a forza quelli che hanno un peso solo
function wear(l, g, f) {
  l[g].font = f;
  if (g === 'hook') { const b = hookStyle({ preset: l.hook.preset }); l.hook.weight = f === b.font ? b.weight : heavy(f); }
}
// toccando titolo o sottotitoli lo stile diventa tuo: da qui valgono i valori scritti, non più quelli scelti dal motore
function own() {
  const l = S.look;
  if (l.auto) { const x = eff(); l.hook = copy(x.hook); l.subs = copy(x.subs); l.auto = false; }
  l.id = 'mio';
}
function vals() {
  const l = eff(), v = {}, put = (g, o) => { for (const k of Object.keys(o)) v[g + '.' + k] = o[k]; };
  put('hook', { boxColor: '#000000', boxOp: 80, ...hookStyle(l.hook), on: l.hook.on, preset: l.hook.preset, anim: l.hook.anim });
  put('subs', l.subs); put('badge', l.badge);
  return v;
}
const sig = () => JSON.stringify([S.look, S.name]);
export const dirty = () => !!S && sig() !== S.saved;
export function value() {
  if (!S) return null;
  const l = copy(S.look);
  if (!l.badge.handle) l.badge.on = false;         // senza nome il motore non lo disegna: si salva spento
  return { look: l, name: named(S.name) || t('cs.name.new') };
}

// le scritte e l'immagine di ogni tipo di video. Dice quali tipi sono cambiati
function fill() {
  const was = S.sc, pick = (v) => String(v || '').trim();
  S.sc = {};
  for (const k of S.kinds) {
    const x = (S.o.scene && S.o.scene(k)) || {}, title = pick(x.title), hook = pick(x.hook) || title, words = (x.words || []).map((w) => (Array.isArray(w) ? w : pick(w))).filter((w) => w.length), long = title || (hook ? '' : t('cs.ex.title'));
    S.sc[k] = { cam: x.cam, top: x.top, spot: x.spot, avoid: x.avoid, subY: x.subY, subMax: x.subMax, chan: x.chan, hook: hook || t('cs.ex.hook'), title: long, words: words.length ? words : t('cs.ex.words').split(' '), under: x.under || '<span class="cp-dots"></span>',
      // le parole colorate dello stile Gaming: quelle della pagina, altrimenti le due più lunghe del titolo
      kw: x.kw || long.replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).sort((a, b) => b.length - a.length).slice(0, 2) };
  }
  return S.kinds.filter((k) => JSON.stringify(was[k]) !== JSON.stringify(S.sc[k]));
}
export function open(o = {}) {
  const kind = KINDS.includes(o.kind) ? o.kind : 'gaming', look = clean(o.look), name = named(o.name) || t('cs.name.new'), from = JSON.stringify([look, name, kind]);
  // la pagina può ridisegnarsi (finestra che cambia, accesso) e riaprire lo stesso stile: quello che non è ancora salvato resta
  if (S && S.from === from && dirty()) { S.o = o; fill(); if (R) sync(); return; }
  S = { o, from, look, name, kind, kinds: kind === 'fit' ? KINDS : KINDS.slice(0, 2), tab: GROUPS.includes(o.tab) ? o.tab : 'hook',
    role: { hook: 'text', subs: 'text' }, hist: [JSON.stringify(look)], hi: 0, tr: null, fl: '', busy: false, at: '', st: null, sc: {} };
  fill();
  S.saved = sig();
  if (R) sync();
}
export function refresh() {
  if (!S || !R) return;
  const was = S.sc, ch = fill();
  for (const k of ch) if (was[k].under !== S.sc[k].under) $$(`.cp-fr[data-k="${k}"]`, R.st).forEach((x) => { x.innerHTML = S.sc[k].under; });
  if (ch.length) repaint();
}

/* ---------------------------------------------------------------- modifiche */
function set(k, v) {
  const [g, p] = k.split('.'), l = S.look;
  if (g === 'badge') keep(() => { l.badge[p] = v; });
  else if (p === 'on') l[g].on = v;
  else { own(); if (p === 'font') wear(l, g, v); else l[g][p] = v; }
  // quello che si accende si deve vedere: se manca il colore, o è quello del testo, ne prende uno che stacca. E i colori si aprono su di lui
  if (p === 'box' || p === 'stroke') {
    const h = g === 'hook' ? hookStyle(l.hook) : l.subs, c = h[p + 'Color'];
    if (v && (!c || c === h.color)) l[g][p + 'Color'] = h.color === '#000000' ? '#FFFFFF' : '#000000';
    if (v && p === 'box' && !h.boxOp) l[g].boxOp = 80;
    if (v) S.role[g] = p; else if (S.role[g] === p) S.role[g] = 'text';
  }
  if (k === 'subs.hiOn') {
    if (v && l.subs.hiColor === l.subs.color) l.subs.hiColor = l.subs.color === '#FFD60A' ? '#FFFFFF' : '#FFD60A';
    S.role.subs = v ? 'hl' : S.role.subs === 'hl' ? 'text' : S.role.subs;
  }
  S.look = clean(l);
}
// il nome del canale resta attaccato al bordo dove l'hai messo anche se diventa più largo o più alto
function keep(fn) {
  const b = S.look.badge, a = b.spot === 'auto' ? null : boxOf(b), near = (x, y) => Math.abs(x - y) < 0.012;
  const sx = a && near(b.x + a.w, 1 - EDGE) ? 'r' : a && near(b.x + a.w / 2, 0.5) ? 'c' : 'l', sy = a && near(b.y + a.h, BASE) ? 'b' : 't';
  fn();
  if (!a || (sx === 'l' && sy === 't')) return;
  const z = boxOf(S.look.badge), p = spotAt(z, sx, sy);
  if (sx !== 'l') b.x = p.x;
  if (sy === 'b') b.y = p.y;
}
const spotAt = (z, sx, sy) => ({ x: Math.max(0, sx === 'l' ? EDGE : sx === 'c' ? (1 - z.w) / 2 : 1 - EDGE - z.w), y: Math.max(0, sy === 't' ? EDGE : BASE - z.h) });
// quanto è grande il nome del canale, in frazioni del video (disegnato a 1920 come nel motore)
const badgeOf = (l = S.look) => ({ ...l.badge, handle: l.badge.handle || t('cs.handle.ph') });
function boxOf(b) { const im = drawBadge({ ...b, handle: b.handle || t('cs.handle.ph') }, 1920), sh = Math.ceil(Math.round(b.size * 1920) * 0.18); return { w: im.width / 1080, h: im.height / 1920, sx: sh / 1080, sy: sh / 1920 }; }

function commit() {
  const s = JSON.stringify(S.look);
  if (s === S.hist[S.hi]) return;
  S.hist.length = S.hi + 1;
  S.hist.push(s);
  if (S.hist.length > 120) S.hist.shift();
  S.hi = S.hist.length - 1;
  steps();
}
function step(d) {
  const n = S.hi + d;
  if (n < 0 || n >= S.hist.length) return;
  const was = JSON.parse(S.hist[S.hi]), now = JSON.parse(S.hist[n]), g = GROUPS.find((k) => JSON.stringify(was[k]) !== JSON.stringify(now[k]));
  S.hi = n; S.look = now;
  for (const k of ['hook', 'subs']) if (S.role[k] !== 'text') S.role[k] = 'text';
  if (g && g !== S.tab) tab(g);
  steps(); after();
}
// dopo ogni modifica: comandi e anteprima. play = rivedi l'entrata di quello che hai scelto
function after(play) {
  sync();
  if (!R) return;
  if (R.mode !== S.tab) mode(S.tab, !play); else if (play) mode(S.tab); else repaint();
}

/* ---------------------------------------------------------------- pannello (si scrive una volta sola) */
const sw = (k, lab) => `<button type="button" class="cs-sw" role="switch" aria-checked="false" aria-label="${esc(lab)}" data-cs="sw" data-k="${k}"><i></i></button>`;
const rg = (k, lab, tip) => `<span class="cs-rg"${tip ? ` title="${esc(tip)}"` : ''}><input type="range" min="${NUM[k][0]}" max="${NUM[k][1]}" step="${NUM[k][2]}" aria-label="${esc(tip ? lab + ', ' + tip : lab)}" data-cs="rg" data-k="${k}"><output></output></span>`;
const row = (lab, x) => `<div class="cs-row"><span class="cs-lb">${esc(lab)}</span>${x}</div>`;
const half = (k, lab) => `<span class="cs-lb">${esc(lab)}</span>${sw(k, lab)}`;
const line = (g, p, n, lab, tip) => `<div class="cs-row tg"><span class="cs-lb">${esc(lab)}</span>${sw(g + '.' + p, lab)}${rg(g + '.' + n, lab, tip)}</div>`;
const opts = (k, list, name, cols) => `<div class="cs-op" role="group" aria-label="${esc(name)}" data-mv="${cols}" style="--n:${cols}">${list.map(([v, lab]) => `<button type="button" data-cs="opt" data-k="${k}" data-v="${v}" aria-pressed="false">${lab}</button>`).join('')}</div>`;
const tiles = (what, k, ids, lab, cols, name) => `<div class="cs-ts" role="group" aria-label="${esc(name)}" data-mv="${cols}" style="--n:${cols}">${ids.map((v) => `<button type="button" class="cs-t ${what}" data-cs="opt" data-k="${k}" data-v="${v}" aria-pressed="false" aria-label="${esc(lab(v))}" title="${esc(lab(v))}"><canvas aria-hidden="true"></canvas></button>`).join('')}</div>`;
const head = (g, lab) => `<div class="cs-on"><b>${esc(lab)}</b><small data-nm="${g}"></small>${sw(g + '.on', lab)}</div>`;
const swatches = (g) => `<div class="cs-cs" role="group" aria-label="${esc(t('cs.colors'))}" data-mv="9">${g === 'badge' ? `<button type="button" class="cs-c" data-cs="col" data-g="badge" data-v=""><i></i></button>` : ''}${COLORS.map(([n, c]) => `<button type="button" class="cs-c" data-cs="col" data-g="${g}" data-v="${c}" aria-label="${esc(t('cs.n.' + n))}" title="${esc(t('cs.n.' + n))}" style="--c:${c}"><i></i></button>`).join('')}<label class="cs-c pick"><input type="color" data-cs="pick" data-g="${g}" aria-label="${esc(t('cs.pick'))}" title="${esc(t('cs.pick'))}"></label></div>`;
const colors = (g) => `<div class="cs-g">
  <div class="cs-gh"><span class="cs-lb">${esc(g === 'badge' ? t('cs.color') : t('cs.colors'))}</span><input type="text" class="cs-hx" data-cs="hex" data-g="${g}" maxlength="7" spellcheck="false" autocomplete="off" autocapitalize="characters" aria-label="${esc(t('cs.hex'))}"></div>
  ${g === 'badge' ? '' : `<div class="cs-ros" role="group" aria-label="${esc(t('cs.colors'))}" data-mv="4">${Object.keys(ROLES).map((r) => `<button type="button" class="cs-ro" data-cs="role" data-g="${g}" data-v="${r}" aria-pressed="false"><i></i><span>${esc(t('cs.c.' + r))}</span></button>`).join('')}</div>`}
  ${swatches(g)}</div>`;
const AUTO = `<span aria-hidden="true">Auto</span><span class="sr">${esc(t('cs.p.auto'))}</span>`;      // corto uguale in ogni lingua, intero per chi ascolta
// il posto disegnato: un piccolo video 9:16 con il segno dove finisce la scritta
const frame = (x, y, w) => `<svg class="cs-ic" width="12" height="18" viewBox="0 0 12 18" fill="none" aria-hidden="true"><rect x=".6" y=".6" width="10.8" height="16.8" rx="2.6" stroke="currentColor" stroke-width="1.2" opacity=".55"/><rect x="${x}" y="${y}" width="${w}" height="2.6" rx="1.1" fill="currentColor"/></svg>`;
const POS_IC = { auto: frame(2.6, 8.6, 6.8), centro: frame(2.6, 10, 6.8), basso: frame(2.6, 13, 6.8) };
const SPOT_IC = { tl: frame(2.2, 2.4, 4.4), tc: frame(3.8, 2.4, 4.4), tr: frame(5.4, 2.4, 4.4), bl: frame(2.2, 13, 4.4), bc: frame(3.8, 13, 4.4), br: frame(5.4, 13, 4.4) };
const type = (g) => `<div class="cs-g">
  ${row(t('cs.font'), `<button type="button" class="cs-sel" data-cs="font" data-g="${g}" aria-haspopup="listbox" aria-expanded="false" aria-label="${esc(t('cs.font'))}"><span></span>${ic('chev', 13, 2)}</button>`)}
  ${row(t('cs.size'), rg(g + (g === 'subs' ? '.sizeV' : '.size'), t('cs.size')))}
  <div class="cs-row two">${half(g + '.upper', t('cs.upper'))}${half(g + '.shadow', t('cs.shadow'))}</div></div>`;
const edges = (g) => `<div class="cs-g">${line(g, 'stroke', 'strokeW', t('cs.c.stroke'), t('cs.thick'))}${line(g, 'box', 'boxOp', t('cs.c.box'), t('cs.opacity'))}</div>`;
const entry = (g, list) => `<div class="cs-g"><div class="cs-gh"><span class="cs-lb">${esc(t('cs.anim'))}</span></div>${opts(g + (g === 'subs' ? '.effect' : '.anim'), list.map((a) => [a, esc(t('cs.a.' + a))]), t('cs.anim'), 3)}</div>`;
const field = (k, lab, ph) => `<label class="cs-row"><span class="cs-lb">${esc(lab)}</span><input type="text" class="cs-in" data-cs="txt" data-k="${k}" maxlength="40" autocomplete="off" spellcheck="false" placeholder="${esc(ph)}"></label>`;
const set1 = (g, x) => `<fieldset class="cs-fs" data-g="${g}">${x}</fieldset>`;

const PANEL = {
  hook: () => `<div class="cs-g">${head('hook', t('cs.on.hook'))}${tiles('h', 'hook.preset', Object.keys(HOOKS), (v) => t('cs.m.' + v), 5, t('cs.models'))}</div>
    ${set1('hook', type('hook') + colors('hook') + edges('hook') + entry('hook', HOOK_ANIMS))}`,
  subs: () => `<div class="cs-g">${head('subs', t('cs.on.subs'))}${tiles('s', 'subs.preset', Object.keys(SUBS), (v) => t('cs.m.' + v), 4, t('cs.models'))}</div>
    ${set1('subs', type('subs') + colors('subs').replace(/<\/div>$/, `<div class="cs-row end"><span class="cs-lb">${esc(t('cs.hion'))}</span>${sw('subs.hiOn', t('cs.hion'))}</div></div>`) + edges('subs')
      + `<div class="cs-g"><div class="cs-gh"><span class="cs-lb">${esc(t('cs.words'))}</span></div>${segs('cs-words', SUB_WORDS, '', ['1', '2', '3', esc(t('cs.w.phrase'))])}
         <div class="cs-gh"><span class="cs-lb">${esc(t('cs.pos'))}</span></div>${segs('cs-pos', SUB_POS, '', SUB_POS.map((p) => POS_IC[p] + (p === 'auto' ? AUTO : esc(t('cs.p.' + p)))))}</div>`
      + entry('subs', SUB_FX))}`,
  badge: () => `<div class="cs-g">${head('badge', t('cs.on.badge'))}${tiles('p', 'badge.platform', Object.keys(PLATFORMS), (v) => PLATFORMS[v][0], 6, t('cs.plat'))}
      ${field('badge.handle', t('cs.handle'), t('cs.handle.ph'))}</div>
    ${set1('badge', `<div class="cs-g">${field('badge.label', t('cs.label'), '')}${row(t('cs.size'), rg('badge.size', t('cs.size')))}
        <div class="cs-gh"><span class="cs-lb">${esc(t('cs.look'))}</span></div>${tiles('b', 'badge.style', LOOKS, (v) => t('cs.b.' + v), 5, t('cs.look'))}</div>`
      + colors('badge')
      + `<div class="cs-g"><div class="cs-gh"><span class="cs-lb">${esc(t('cs.pos'))}</span><small>${esc(t('cs.drag'))}</small></div>
          <div class="cs-op sp" role="group" aria-label="${esc(t('cs.pos'))}" data-mv="7" style="--n:7"><button type="button" data-cs="spot" data-v="auto" aria-pressed="false" title="${esc(t('cs.p.auto'))}">${AUTO}</button>${Object.keys(SPOTS).map((p) => `<button type="button" data-cs="spot" data-v="${p}" aria-pressed="false" aria-label="${esc(t('cs.x.' + p))}" title="${esc(t('cs.x.' + p))}">${SPOT_IC[p]}</button>`).join('')}</div>
          <div class="cs-gh"><span class="cs-lb">${esc(t('cs.when'))}</span></div>${segs('cs-when', WHEN, '', WHEN.map((w) => `<span class="cs-tl ${w}"><i></i></span>` + esc(t('cs.t.' + w)))).replace('class="seg ', 'class="seg two ')}</div>`)}`,
};

export function left() {
  if (!S) return '';
  const tabs = segs('cs-tab', GROUPS, S.tab, GROUPS.map((g) => `<i class="cs-dot" data-g="${g}"></i>${esc(t('cs.tab.' + g))}`));
  // testata, schede e piede sono quelli delle altre pagine del Clipping: qui il titolo è il nome dello stile, che si scrive lì
  return `<div class="tp-h cs-h"><button type="button" class="cp-bk" data-cs="cancel" aria-label="${esc(t('pay.back'))}">${ic('chevl', 17, 2)}</button>
      <div class="cs-nm"><h1 id="tph" class="sr">${esc(t('cs.title'))}</h1><label class="cs-nf"><input type="text" data-cs="name" maxlength="${NAME}" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="${esc(t('cs.name'))}" placeholder="${esc(t('cs.name'))}">${ic('pen', 16, 1.7)}</label><small>${esc(S.o.sub || t('cs.title'))}</small></div>
      <span class="cs-ud"><button type="button" class="cs-ib" data-cs="undo" aria-label="${esc(t('cs.undo'))}" title="${esc(t('cs.undo'))}">${UNDO}</button><button type="button" class="cs-ib re" data-cs="redo" aria-label="${esc(t('cs.redo'))}" title="${esc(t('cs.redo'))}">${UNDO}</button></span></div>
    <div class="tp-s cs-l"><div class="cp-et">${tabs}</div>
    <div class="cs-b">${GROUPS.map((g) => `<section class="cs-p" data-p="${g}" aria-label="${esc(t('cs.tab.' + g))}"${g === S.tab ? '' : ' hidden'}>${PANEL[g]()}</section>`).join('')}
      <div class="cs-fl" hidden><div class="cs-fh"><b>${esc(t('cs.font'))}</b><button type="button" class="cs-ib" data-cs="fx" aria-label="${esc(t('a11y.close'))}">${ic('x', 15)}</button></div>
        <div class="cs-fo" role="listbox" aria-label="${esc(t('cs.font'))}">${Object.keys(FONTS).map((f) => `<button type="button" role="option" aria-selected="false" tabindex="-1" data-cs="fo" data-v="${esc(f)}" style="font-family:'${esc(fam(f))}',sans-serif;font-weight:${heavy(f)}"><span>${esc(f)}</span>${ic('check', 15, 2)}</button>`).join('')}</div></div></div></div>
    <div class="tp-f cs-f"><span class="gw"><button type="button" class="go" data-cs="save"><span class="gl">${esc(t('cs.save'))}</span></button></span></div>`;
}
const UNDO = '<svg class="i" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.6 5.4 4.8 9.2 8.6 13"/><path d="M5.2 9.2h8.6a5 5 0 0 1 0 10h-3.4"/></svg>';

/* ---------------------------------------------------------------- scena */
export function right() {
  if (!S) return '';
  const bg = (k, on) => `<span class="cp-fr${on ? ' on' : ''}" data-k="${k}" aria-hidden="true">${S.sc[k].under}</span>`;
  return `<div class="cs-r"><div class="cs-st" style="--n:${S.kinds.length}" data-kind="${S.kind}">
      <div class="cs-v">${S.kinds.map((k) => bg(k, k === S.kind)).join('')}<canvas class="cs-a" aria-hidden="true"></canvas><canvas class="cs-a two" aria-hidden="true"></canvas>
        <span class="cs-gd" aria-hidden="true"><i class="l"></i><i class="r"></i><i class="c"></i><i class="t"></i><i class="b"></i></span>
        <button type="button" class="cs-hd" data-cs="hd" aria-label="${esc(t('cs.move'))}" hidden><i></i></button><span class="cs-pr" aria-hidden="true"><i></i></span></div>
      <div class="cs-sd"><div class="cs-ks n${S.kinds.length}" role="group" aria-label="${esc(t('cs.prev'))}">${S.kinds.map((k) => `<button type="button" class="cs-k" data-cs="kind" data-v="${k}" aria-pressed="${k === S.kind}"><span class="cs-mv">${bg(k)}<canvas class="cs-a" aria-hidden="true"></canvas></span>${shape(k)}<span class="cs-kt">${esc(t('cs.k.' + k))}</span></button>`).join('')}</div>
        <button type="button" class="btn cs-play" data-cs="play"><span class="on">${ic('play', 15)}${esc(t('cs.play'))}</span><span class="off">${ic('pause', 15)}${esc(t('cs.stop'))}</span></button></div>
    </div><p class="sr" aria-live="polite"></p></div>`;
}

/* ---------------------------------------------------------------- comandi: valori, acceso e spento, scelto */
const put = (x, k, v) => { if (x.getAttribute(k) !== String(v)) { x.setAttribute(k, v); return true; } return false; };
const off = (x, y) => { if (x.disabled !== y) x.disabled = y; };
const name = (g, v) => (g === 'badge' ? PLATFORMS[v][0] : t('cs.m.' + v));
function sync() {
  if (!R || !R.L) return;
  const L = R.L, v = vals();
  let slide = false;
  for (const g of GROUPS) {
    $(`fieldset[data-g="${g}"]`, L).disabled = !v[g + '.on'];
    $(`.cs-dot[data-g="${g}"]`, L).classList.toggle('on', v[g + '.on']);
    const nm = $(`[data-nm="${g}"]`, L), s = name(g, v[g + (g === 'badge' ? '.platform' : '.preset')]);
    if (nm.textContent !== s) nm.textContent = s;
  }
  for (const x of $$('[data-k]', L)) {
    const k = x.dataset.k, g = k.slice(0, k.indexOf('.')), c = x.dataset.cs;
    if (c === 'sw') put(x, 'aria-checked', v[k]);
    else if (c === 'opt') put(x, 'aria-pressed', String(v[k]) === x.dataset.v);
    else if (c === 'txt') { if (x !== document.activeElement && x.value !== v[k]) x.value = v[k]; }
    else if (c === 'rg') {
      const [a, b, , , f] = NUM[k], n = Math.max(a, Math.min(b, v[k])), s = f(v[k]);
      if (+x.value !== n) x.value = n;
      x.style.setProperty('--p', ((n - a) / (b - a)).toFixed(4));
      if (x.nextSibling.textContent !== s) { x.nextSibling.textContent = s; x.setAttribute('aria-valuetext', s); }
      const no = /strokeW$/.test(k) ? !v[g + '.stroke'] : /boxOp$/.test(k) ? !v[g + '.box'] : false;
      off(x, no); x.parentNode.classList.toggle('no', no);
    }
  }
  for (const s of Object.keys(SEGS)) $$(`[data-seg="${s}"] button`, L).forEach((b) => { slide = put(b, 'aria-pressed', b.dataset.v === v[SEGS[s]]) || slide; });
  $$('[data-seg="cs-tab"] button', L).forEach((b) => { slide = put(b, 'aria-pressed', b.dataset.v === S.tab) || slide; });
  $('[data-k="badge.label"]', L).placeholder = t('cs.label.ph', { p: PLATFORMS[v['badge.platform']][0] });
  for (const g of ['hook', 'subs']) {
    const b = $(`[data-cs="font"][data-g="${g}"]`, L), f = v[g + '.font'], sp = b.firstChild;
    if (sp.textContent !== f) { sp.textContent = f; sp.style.fontFamily = `"${fam(f)}", sans-serif`; sp.style.fontWeight = heavy(f); }
  }
  paintColors(v);
  const at = v['badge.spot'] === 'auto' ? 'auto' : spotOf(S.look.badge);
  $$('[data-cs="spot"]', L).forEach((b) => put(b, 'aria-pressed', b.dataset.v === at));
  $$('[data-mv]', L).forEach(rove);
  const nm = $('[data-cs="name"]', L);
  if (nm !== document.activeElement && nm.value !== S.name) nm.value = S.name;
  steps();
  if (slide) glideAll();
}
function steps() {
  if (!R || !R.L) return;
  off($('[data-cs="undo"]', R.L), S.hi < 1); off($('[data-cs="redo"]', R.L), S.hi >= S.hist.length - 1);
}
// colori: i ruoli a tessera, i campioni e il codice valgono per il ruolo scelto. Un colore che adesso non si vede è spento
function paintColors(v) {
  const L = R.L;
  for (const g of GROUPS) {
    const b = g === 'badge', no = { text: false, hl: g === 'subs' && !v['subs.hiOn'], stroke: !v[g + '.stroke'], box: !v[g + '.box'] };
    if (!b) $$(`[data-cs="role"][data-g="${g}"]`, L).forEach((x) => {
      const r = x.dataset.v, k = ROLES[r][g === 'subs' ? 1 : 0], many = r === 'hl' && g === 'hook' && v['hook.hlColors'];
      put(x, 'aria-pressed', S.role[g] === r); off(x, no[r]);
      x.firstChild.style.background = many ? `linear-gradient(90deg, ${many.map((c, i) => `${c} ${i * 100 / many.length}% ${(i + 1) * 100 / many.length}%`).join(', ')})` : v[g + '.' + k];
    });
    const plain = b && v['badge.style'] === 'minimal', brand = PLATFORMS[v['badge.platform']][1];         // «Minimal» ha solo logo e nome, senza tinta
    const cur = b ? v['badge.accent'] || brand : v[g + '.' + ROLES[S.role[g]][g === 'subs' ? 1 : 0]], three = g === 'hook' && S.role.hook === 'hl' && v['hook.hlColors'];
    const hx = $(`[data-cs="hex"][data-g="${g}"]`, L), pk = $(`[data-cs="pick"][data-g="${g}"]`, L), hit = three ? 'x' : b && !v['badge.accent'] ? '' : cur;
    let found = false;
    $$(`[data-cs="col"][data-g="${g}"]`, L).forEach((x) => {
      const on = x.dataset.v === hit; found = found || on;
      put(x, 'aria-pressed', on); off(x, plain);
      if (b && !x.dataset.v) { x.style.setProperty('--c', brand); const s = t('cs.own', { p: PLATFORMS[v['badge.platform']][0] }); if (x.title !== s) { x.title = s; x.setAttribute('aria-label', s); } }
    });
    if (hx !== document.activeElement && hx.value !== cur) hx.value = cur;
    hx.classList.remove('bad');
    if (pk.value.toUpperCase() !== cur) pk.value = cur.toLowerCase();
    pk.parentNode.classList.toggle('on', !found && !three); pk.parentNode.style.setProperty('--c', cur);
    off(hx, plain); off(pk, plain); hx.closest('.cs-g').classList.toggle('no', plain);
  }
}
function spotOf(b) {
  const z = boxOf(b), near = (p, q) => Math.abs(p - q) < 0.006;
  return Object.keys(SPOTS).find((k) => { const p = spotAt(z, ...SPOTS[k]); return near(p.x, b.x) && near(p.y, b.y); }) || '';
}
// nei gruppi di pulsanti ci si sposta con le frecce: con Tab si passa da un gruppo all'altro
function rove(box) {
  const bs = $$('button', box), on = bs.find((b) => !b.disabled && b.getAttribute('aria-pressed') === 'true') || bs.find((b) => !b.disabled);
  const cur = bs.includes(document.activeElement) ? document.activeElement : on;
  bs.forEach((b) => { const n = b === cur ? 0 : -1; if (b.tabIndex !== n) b.tabIndex = n; });
}

/* ---------------------------------------------------------------- modelli pronti disegnati vivi */
function drawTiles(g) {
  if (!R || !R.L) return;
  const [a, b] = t('cs.ex.tile').split(' '), v = vals();
  $$(`[data-p="${g}"] .cs-t`, R.L).forEach((x) => {
    const id = x.dataset.v, cv = x.firstChild;
    if (x.classList.contains('h')) {
      const st = hookStyle({ preset: id });
      font(st.font).then(() => tile(cv, (c, w, h, k) => fit(c, w, h, 4 * k, 16 * k, (px) => drawText({ ...st, content: st.hlColors ? `*${a}*\n*${b}*` : `${a}\n*${b}*` }, px / st.size))));
    } else if (x.classList.contains('s')) {
      const st = SUBS[id];
      font(st.font).then(() => tile(cv, (c, w, h, k) => { const px = 15 * k, H = px / st.sizeV, m = 7 * k; c.translate(m, 0); drawSubs(c, st, [a, b], 1, w - m * 2, H, (h / 2 + 0.57 * px) / H, 'none', 1); }));
    } else if (x.classList.contains('p')) {
      tile(cv, (c, w, h, k) => logo(id, (im) => { const z = Math.min(26 * k / im.naturalHeight, 34 * k / im.naturalWidth), iw = im.naturalWidth * z, ih = im.naturalHeight * z; c.clearRect(0, 0, w, h); c.drawImage(im, (w - iw) / 2, (h - ih) / 2, iw, ih); }));
    } else font('Inter').then(() => tile(cv, (c, w, h, k) => fit(c, w, h, 2 * k, 12 * k, (px) => drawBadge({ platform: v['badge.platform'], accent: v['badge.accent'], style: id, handle: t('cs.ex.badge'), size: 0.032 }, px / 0.032))));
  });
}
const LOGO = { kick: 'kick-free', twitch: 'twitch-free', youtube: 'youtube-free', tiktok: 'tiktok-free', instagram: 'instagram-free', x: 'x-on' }, logos = {};
function logo(id, fn) {
  const im = logos[id] || (logos[id] = Object.assign(new Image(), { src: '/studio/media/canali/' + LOGO[id] + '.webp' }));
  if (im.complete && im.naturalWidth) fn(im); else im.addEventListener('load', () => fn(im), { once: true });
}

/* ---------------------------------------------------------------- anteprima: sotto il video, sopra titolo e sottotitoli (A) e il nome del canale (B) */
// l'anteprima di cliplook gira sempre da sola: qui il tempo lo diamo noi, così una modifica si vede ferma e la pagina non lavora a vuoto
function stage(cv, get, o) {
  const v = view(cv, get, o), d = v.dirty;
  Object.defineProperty(v, 'seen', { get: () => false, set() { /* niente giro automatico */ } });
  v.dirty = () => { d(); if (R) { R.box = true; if (!R.mine) R.tiles = true; wake(); } };       // non chiesto da noi: è arrivato un carattere o un logo
  return v;
}
const scene = (look, kind) => ({ ...S.sc[kind], look, kind });
function lookA() {
  const l = eff(), m = R ? R.mode : S.tab;
  if (m !== 'play') { l.hook.on = l.hook.on && m !== 'subs'; l.subs.on = l.subs.on && m === 'subs'; }
  l.badge.on = false;
  return l;
}
function lookB() { const l = eff(); l.hook.on = false; l.subs.on = false; l.badge = badgeOf(l); return l; }
const now = () => performance.now() / 1000;
function wake() { if (R && !R.raf) R.raf = requestAnimationFrame(loop); }
function loop() {
  if (!R) return;
  R.raf = 0;
  if (!R.A.cv.isConnected) return;
  if (draw(now() - R.t0) && !document.hidden) wake();
}
// quanto dura la clip di esempio e quando si vede il nome del canale (gli stessi posti del motore, in proporzione)
function total(l) { return (l.hook.on ? T_HOOK : 0) + (l.subs.on ? S.sc[S.kind].words.length * WORD : 1.6) + PAUSE; }
function span(when, T) { const d = T * 0.4; return when === 'always' ? [0, T] : when === 'start' ? [0, d] : when === 'middle' ? [(T - d) / 2, (T + d) / 2] : [T - d - 0.15, T - 0.15]; }
function draw(s) {
  const l = eff(), b = l.badge;
  let more = false, fade = 1;
  if (R.mode === 'play' && !RM()) {
    const T = total(l), x = s % T, [a, z] = span(b.when, T);
    if (R.once && s >= T) { mode(S.tab, true); return true; }
    R.A.frame(x);
    fade = x < a || x > z ? 0 : b.when === 'always' ? 1 : Math.min(1, (z - x) / 0.3);
    if (fade) R.B.frame(Math.min(x - a, 1.5));
    R.bar.style.transform = `scaleX(${(x / T).toFixed(4)})`;
    more = true;
  } else if (R.mode === 'subs') { R.A.frame(s); R.B.frame(1.5); more = l.subs.on && !RM(); }
  else { R.A.frame(Math.min(s, 1.2)); R.B.frame(R.mode === 'badge' ? Math.min(s, 1.5) : 1.5); more = s < 1.5 && !RM(); }
  if (R.B.cv.style.opacity !== String(fade)) R.B.cv.style.opacity = fade;
  for (const m of R.M) m.frame(0);
  if (R.box) { R.box = false; handle(); }
  if (R.tiles) { R.tiles = false; if (S.tab === 'badge') drawTiles('badge'); }
  return more;
}
// mode: la scheda aperta oppure «play» (tutto insieme). still = l'entrata è già finita
function mode(m, still, once) {
  if (!R) return;
  R.mode = m; R.once = !!once; R.t0 = still ? now() - 9 : now();
  R.st.classList.toggle('playing', m === 'play');
  repaint();
}
function repaint() {
  if (!R) return;
  R.mine = true;
  for (const v of [R.A, R.B, ...R.M]) v.redraw();
  R.mine = false; R.box = true; wake();
}

// la maniglia sopra il nome del canale: segue il disegno, al netto del margine dell'ombra
function handle() {
  const h = R.hd, b = badgeOf(), on = b.on;
  h.hidden = !on;
  if (!on) return;
  const z = boxOf(b), at = where(b, z);
  R.bx = { ...z, ...at };
  h.style.cssText = `left:${((at.x + z.w / 2) * 100).toFixed(3)}%;top:${((at.y + z.h / 2) * 100).toFixed(3)}%;width:${((z.w - z.sx * 2) * 100).toFixed(3)}%;height:${((z.h - z.sy * 2) * 100).toFixed(3)}%`;
}
const where = (b, z) => { const { x, y } = badgeAt(b, z.w, z.h, S.sc[S.kind].chan); return { x, y }; };
function move(x, y, soft) {
  const b = S.look.badge, z = R.bx, k = R.V.getBoundingClientRect(), hit = {};
  if (soft) {                      // calamita leggera sui bordi sicuri e sul centro: 7 px
    const near = (v, list, size) => list.find(([, p]) => Math.abs(v - p) * size < 7), a = near(x, [['l', EDGE], ['c', (1 - z.w) / 2], ['r', 1 - EDGE - z.w]], k.width), c = near(y, [['t', EDGE], ['b', BASE - z.h]], k.height);
    if (a) { x = a[1]; hit[a[0]] = 1; }
    if (c) { y = c[1]; hit[c[0]] = 1; }
  }
  b.x = +Math.max(0, Math.min(x, 1 - z.w, 0.95)).toFixed(4); b.y = +Math.max(0, Math.min(y, 1 - z.h, 0.95)).toFixed(4); b.spot = '';
  $$('i', R.gd).forEach((i) => i.classList.toggle('on', !!hit[i.className.replace(' on', '')]));
  R.mine = true; for (const v of [R.B, ...R.M]) v.redraw(); R.mine = false;
}
function say() { const b = S.look.badge; $('[aria-live]', R.st).textContent = t('cs.at', { x: Math.round(b.x * 100), y: Math.round(b.y * 100) }); }
function dragOn(e) {
  if (e.button || !R.bx || R.mode === 'play') return;
  if (S.tab !== 'badge') tab('badge', true);
  const k = R.V.getBoundingClientRect();
  R.drag = { id: e.pointerId, dx: (e.clientX - k.left) / k.width - R.bx.x, dy: (e.clientY - k.top) / k.height - R.bx.y, x: e.clientX, y: e.clientY, on: false };
  R.hd.setPointerCapture(e.pointerId);
}
function dragMove(e) {
  const d = R.drag;
  if (!d || e.pointerId !== d.id) return;
  if (!d.on) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 3) return; d.on = true; R.V.classList.add('drag'); }
  const k = R.V.getBoundingClientRect();
  move((e.clientX - k.left) / k.width - d.dx, (e.clientY - k.top) / k.height - d.dy, true);
}
function dragOff(e) {
  const d = R && R.drag;
  if (!d || (e && e.pointerId !== d.id)) return;
  R.drag = null; R.V.classList.remove('drag');
  if (d.on) { commit(); sync(); say(); }
}
function nudge(e) {
  const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (!d || !R.bx || R.mode === 'play') return;
  e.preventDefault(); e.stopPropagation();
  if (S.tab !== 'badge') tab('badge', true);
  const k = e.shiftKey ? 0.05 : 0.01;
  move(R.bx.x + d[0] * k, R.bx.y + d[1] * k);
  R.bx.x = S.look.badge.x; R.bx.y = S.look.badge.y;
  commit(); sync(); say();
}

/* ---------------------------------------------------------------- caratteri: ogni nome nel suo; i file si scaricano solo aprendo l'elenco */
function fonts(g, back) {
  const L = R.L, box = $('.cs-fl', L), was = S.fl;
  if (!g && !was) return;
  S.fl = g || ''; S.tr = null;
  box.hidden = !g;
  $$('.cs-p', L).forEach((p) => { p.inert = !!g; });
  $$('[data-cs="font"]', L).forEach((b) => put(b, 'aria-expanded', b.dataset.g === g));
  if (!g) { repaint(); if (back) { const b = $(`[data-cs="font"][data-g="${was}"]`, L); b && b.focus(); } return; }
  const cur = vals()[g + '.font'];
  $$('[data-cs="fo"]', L).forEach((b) => {
    const f = b.dataset.v, on = f === cur;
    put(b, 'aria-selected', on); b.tabIndex = on ? 0 : -1;
    if (!fontOk(f)) { b.classList.add('wait'); font(f).then(() => b.classList.remove('wait')); }
    if (on) { b.scrollIntoView({ block: 'nearest' }); b.focus({ preventScroll: true }); }
  });
}
// mentre scorri l'elenco il carattere si prova sull'anteprima, senza ancora sceglierlo
function tryFont(f) {
  if (!S.fl || (S.tr ? S.tr.f : '') === f) return;
  S.tr = f ? { g: S.fl, f } : null;
  if (!R.mode || R.mode === 'play') mode(S.tab, true); else repaint();
}

/* ---------------------------------------------------------------- schede, salva, esci */
function tab(g, still) {
  if (!GROUPS.includes(g)) return;
  fonts('');
  S.tab = g;
  $$('.cs-p', R.L).forEach((p) => { p.hidden = p.dataset.p !== g; });
  sync(); glideAll(); drawTiles(g); mode(g, still);
}
function save() {
  if (!S || S.busy) return;
  const b = S.look.badge;
  if (b.on && !b.handle) {
    if (S.tab !== 'badge') tab('badge', true);
    const x = $('[data-k="badge.handle"]', R.L);
    toast(t('cs.need')); x.focus(); x.scrollIntoView({ block: 'nearest' });
    return;
  }
  const v = value(), was = S.saved, mine = S, fail = () => { mine.saved = was; };
  S.saved = sig();                       // chi salva può cambiare pagina subito: non deve trovare la domanda di uscita
  let r;
  try { r = S.o.onSave ? S.o.onSave(v.look, v.name) : true; } catch (e) { fail(); throw e; }
  if (r === false) fail();
  if (!r || typeof r.then !== 'function') return;
  busy(true);
  r.then((ok) => { if (ok === false) fail(); }, fail).finally(() => { if (S === mine) busy(false); });
}
function busy(on) { S.busy = on; const b = R && R.L && $('[data-cs="save"]', R.L); if (b) { b.classList.toggle('busy', on); put(b, 'aria-busy', on); } }
function ask(go) {
  if (!dirty()) { go(); return; }
  confirmBox({ title: t('cs.leave.t'), text: t('cs.leave.s'), ok: t('cs.leave.ok'), danger: true, onOk: () => { closeModal('trm'); S.saved = sig(); go(); } });
}
// se la pagina ha tolto l'editor senza avvisare, qui ci si smonta da soli
const here = () => { if (R && !R.box0.isConnected) unmount(); return !!(S && R); };
// un link, il pulsante indietro o la ricarica con modifiche non salvate: prima si chiede. L'indirizzo dell'editor torna sopra a quello dove si voleva
// andare (from, lo legge anche la pagina), che resta la voce prima: confermando ci si torna, senza lasciare pagine in mezzo
function onHash(e) {
  if (!here() || !dirty() || location.hash === S.at) return;
  e.stopImmediatePropagation();
  history.pushState({ ...S.st, from: location.hash }, '', S.at || location.pathname + location.search);
  ask(() => history.back());
}
// una volta sola, quando il modulo si carica: sulla finestra vale l'ordine, e così si arriva prima delle rotte di Studio
addEventListener('hashchange', onHash);
// tastiera del telefono: finché si scrive l'editor finisce sopra i tasti, così si vedono ancora il campo e l'anteprima
function onView(e) {
  if (!R) return;
  const g = R.L.parentNode && R.L.closest('.csg'), a = document.activeElement, on = phone() && R.L.contains(a) && a.matches('input[type="text"]');
  if (!g) return;
  const kb = on ? Math.max(0, Math.round(innerHeight - viewY().bottom)) : 0, was = g.classList.contains('cskb');
  if (kb < 60) {
    if (was) { g.classList.remove('cskb'); g.style.removeProperty('--cs-kb'); }
    // nei browser dentro le app è la finestra che si accorcia: l'editor ci sta già, il campo va solo riportato in vista
    if (on && e && e.type === 'resize') a.scrollIntoView({ block: 'nearest' });
    return;
  }
  g.style.setProperty('--cs-kb', kb + 'px');
  g.classList.add('cskb');
  a.scrollIntoView({ block: 'nearest' });
}
const soon = () => setTimeout(() => onView(), 60);      // passando da un campo all'altro la tastiera resta aperta e non avvisa
function onUnload(e) { if (here() && dirty()) { e.preventDefault(); e.returnValue = ''; } }

/* ---------------------------------------------------------------- eventi: arrivano dalla pagina, come per gli altri moduli */
export function click(x, d) {
  const c = d && d.cs;
  if (!c || !S || !R) return false;
  const g = d.g || S.tab;
  if (c === 'sw') { const k = d.k, v = x.getAttribute('aria-checked') !== 'true'; set(k, v); commit(); after(k.endsWith('.on')); }
  else if (c === 'opt') pick(d.k, d.v);
  else if (c === 'role') { S.role[g] = d.v; sync(); }
  else if (c === 'col') { color(g, d.v); commit(); after(); }
  else if (c === 'spot') { spot(d.v); commit(); after(); say(); }
  else if (c === 'font') fonts(S.fl ? '' : g, true);
  else if (c === 'fo') { const to = S.fl; S.tr = null; if (vals()[to + '.font'] !== d.v) set(to + '.font', d.v); fonts('', true); commit(); after(); }
  else if (c === 'fx') fonts('', true);
  else if (c === 'undo') step(-1);
  else if (c === 'redo') step(1);
  else if (c === 'kind') { S.kind = d.v; $('.cs-st', R.st).dataset.kind = d.v; $$('.cs-k', R.st).forEach((b) => put(b, 'aria-pressed', b.dataset.v === d.v)); $$(':scope > .cp-fr', R.V).forEach((x) => x.classList.toggle('on', x.dataset.k === d.v)); after(); }
  else if (c === 'play') mode(R.mode === 'play' ? S.tab : 'play', R.mode === 'play');
  else if (c === 'save') save();
  else if (c === 'cancel') ask(() => { if (S.o.onCancel) S.o.onCancel(); });
  return true;
}
function pick(k, v) {
  if (k === 'hook.preset') { own(); S.look.hook = cleanHook({ on: true, preset: v, anim: S.look.hook.anim }); }
  else if (k === 'subs.preset') { own(); S.look.subs = cleanSubs({ on: true, ...BASE_SUBS, ...SUBS[v], preset: v, pos: S.look.subs.pos }); }
  else {
    if (k === 'badge.platform') { S.look.badge.accent = ''; S.look.badge.on = true; }        // ogni piattaforma parte dal suo colore
    set(k, v);
  }
  // il ruolo scelto fra i colori può non esserci più nel modello nuovo
  const w = vals(), g = k.split('.')[0], r = S.role[g];
  if ((r === 'stroke' && !w[g + '.stroke']) || (r === 'box' && !w[g + '.box']) || (r === 'hl' && w[g + '.hiOn'] === false)) S.role[g] = 'text';
  commit(); after(g !== 'badge');
  if (g === 'badge') drawTiles('badge');
}
function color(g, c) { if (g === 'badge') { set('badge.accent', c); drawTiles('badge'); } else set(g + '.' + ROLES[S.role[g]][g === 'subs' ? 1 : 0], c); }
function spot(p) {
  const b = S.look.badge;
  if (p === 'auto') { b.spot = 'auto'; b.x = EDGE; b.y = EDGE; }
  else { Object.assign(b, spotAt(boxOf(b), ...SPOTS[p]), { spot: '' }); S.look = clean(S.look); }
}
export function seg(n, v) {
  if (!S || !R || !/^cs-/.test(n || '')) return false;
  if (n === 'cs-tab') tab(v);
  else if (SEGS[n]) { set(SEGS[n], v); commit(); if (n === 'cs-when') { sync(); mode('play', false, true); } else after(n !== 'cs-pos'); }
  return true;
}
export function input(x) {
  const d = x && x.dataset, c = d && d.cs;
  if (!c || !S || !R) return false;
  if (c === 'rg') { const n = NUM[d.k]; set(d.k, +Number(x.value).toFixed(n[3])); after(); }
  else if (c === 'pick') { color(d.g, hex(x.value)); after(); }
  else if (c === 'hex') { const v = hex(x.value.trim().replace(/^#?/, '#')); x.classList.toggle('bad', !v); if (v) { color(d.g, v); after(); } }
  else if (c === 'txt') { if (d.k === 'badge.handle' && x.value.trim() && !S.look.badge.on) S.look.badge.on = true; set(d.k, x.value); after(); }
  else if (c === 'name') S.name = named(x.value);
  return true;
}
export function change(x) {
  const c = x && x.dataset && x.dataset.cs;
  if (!c || !S || !R) return false;
  if (c === 'hex') { const s = x.value.trim().replace(/^#?/, '#'), v = hex(/^#[0-9a-f]{3}$/i.test(s) ? s.replace(/[0-9a-f]/gi, '$&$&') : s); if (v) color(x.dataset.g, v); }
  if (c === 'name' && !S.name) S.name = t('cs.name.new');
  commit();
  // il campo si riscrive pulito: spazi, chiocciola o un codice non valido
  const v = vals();
  if (c === 'txt') x.value = v[x.dataset.k]; else if (c === 'name') x.value = S.name;
  else if (c === 'hex') { x.blur(); after(); }
  return true;
}
function onKey(e) {
  if (!here() || $('.modal:not([hidden])')) return;
  const el = e.target, mine = R.L.contains(el) || R.st.contains(el), field = el.matches && el.matches('input:not([type="range"]):not([type="color"]), textarea'), ctrl = (e.ctrlKey || e.metaKey) && !e.altKey, k = (e.key || '').toLowerCase();
  const stop = () => { e.preventDefault(); e.stopPropagation(); };
  if (ctrl && !field && (k === 'z' || k === 'y')) { stop(); step(k === 'y' || e.shiftKey ? 1 : -1); return; }
  if (ctrl && k === 'enter' && mine) { stop(); save(); return; }
  if (!mine) return;
  if (k === 'enter' && el.dataset.cs === 'name') { stop(); save(); return; }
  if (k === 'enter' && field) { stop(); el.blur(); return; }
  if (!field && !ctrl && /^[1-9]$/.test(k)) { e.stopPropagation(); return; }                 // i numeri cambiano strumento: qui no, si perderebbe il posto
  if (S.fl) {
    if (k === 'escape') { stop(); fonts('', true); return; }
    const bs = $$('[data-cs="fo"]', R.L), i = bs.indexOf(el), n = { arrowdown: i + 1, arrowup: i - 1, home: 0, end: bs.length - 1 }[k];
    if (i >= 0 && n !== undefined) { stop(); const b = bs[Math.max(0, Math.min(bs.length - 1, n))]; b.focus(); b.scrollIntoView({ block: 'nearest' }); tryFont(b.dataset.v); }
    return;
  }
  const box = el.closest && el.closest('[data-mv]');
  if (box && el.tagName === 'BUTTON' && /^arrow/.test(k)) {
    const bs = $$('button', box).filter((b) => !b.disabled), i = bs.indexOf(el), all = $$('button', box), cols = +box.dataset.mv;
    const n = k === 'arrowleft' ? bs[i - 1] : k === 'arrowright' ? bs[i + 1] : all[all.indexOf(el) + (k === 'arrowup' ? -cols : cols)];
    stop();
    if (n && !n.disabled) { all.forEach((b) => { b.tabIndex = b === n ? 0 : -1; }); n.focus(); }
  }
}

/* ---------------------------------------------------------------- in pagina */
export function mount() {
  unmount();
  const box0 = $('.cs-l'), L = box0 && box0.parentNode, st = $('.cs-r');
  if (!S || !L || !st) return;
  // le misure del guscio cambiano solo qui: le classi si tolgono smontando
  const wrap = [[L.closest('.tpg'), 'csg'], [L, 'csl'], [st.closest('.tp-r'), 'csr']].filter(([x]) => x);
  wrap.forEach(([x, c]) => x.classList.add(c));
  const V = $('.cs-v', st), hd = $('.cs-hd', st);
  R = { L, box0, st, V, hd, gd: $('.cs-gd', st), bar: $('.cs-pr i', st), wrap, mode: S.tab, t0: now(), raf: 0, M: [], box: true, bx: null, drag: null };
  S.at = location.hash; S.st = history.state; S.fl = ''; S.tr = null;
  const [a, b] = $$(':scope > .cs-a', V);
  R.A = stage(a, () => scene(lookA(), S.kind));
  R.B = stage(b, () => ({ look: lookB(), kind: S.kind, words: [] }));
  R.M = $$('.cs-k', st).map((k) => stage($('canvas', k), () => { const l = eff(k.dataset.v); l.badge = badgeOf(l); return scene(l, k.dataset.v); }, { still: true }));
  hd.addEventListener('pointerdown', dragOn); hd.addEventListener('pointermove', dragMove); hd.addEventListener('pointerup', dragOff); hd.addEventListener('pointercancel', dragOff);
  hd.addEventListener('keydown', nudge);
  const fo = $('.cs-fo', L);
  fo.addEventListener('pointermove', (e) => { const o = e.pointerType === 'mouse' && e.target.closest('[data-cs="fo"]'); if (o) tryFont(o.dataset.v); });
  fo.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') tryFont(''); });
  R.ro = new ResizeObserver(() => drawTiles(S.tab));
  $$('.cs-ts', L).forEach((x) => R.ro.observe(x));
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('visibilitychange', wake);
  addEventListener('beforeunload', onUnload);
  L.addEventListener('focusin', soon); L.addEventListener('focusout', soon);
  if (window.visualViewport) { visualViewport.addEventListener('resize', onView); visualViewport.addEventListener('scroll', onView); }
  font('Inter').then(() => { if (R) { R.box = true; sync(); wake(); } });
  sync(); glideAll(); wake();
}
export function unmount() {
  if (!R) return;
  const r = R;
  R = null;
  cancelAnimationFrame(r.raf);
  [r.A, r.B, ...r.M].forEach((v) => v && v.stop());
  r.ro && r.ro.disconnect();
  r.wrap.forEach(([x, c]) => { x.classList.remove(c, 'cskb'); x.style.removeProperty('--cs-kb'); });
  document.removeEventListener('keydown', onKey, true);
  document.removeEventListener('visibilitychange', wake);
  removeEventListener('beforeunload', onUnload);
  if (window.visualViewport) { visualViewport.removeEventListener('resize', onView); visualViewport.removeEventListener('scroll', onView); }
}
