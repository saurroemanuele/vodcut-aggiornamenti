// NoonFrame Studio · barra delle impostazioni (25 dic 2026): animazioni brevi e fluide, numeri che salgono e scendono. Qui dentro:
// - il riepilogo «16:9 · 5 s · 720p» della barra della Home, che apre un pannello di vetro con Formato a tessere, Durata a cursore
//   (scatta solo sui valori del modello), Qualità a segmenti, gli interruttori del modello e «Risultati» 1 o 2 (Video e Immagini);
// - gli stessi Formato e Durata nella colonna delle pagine Video e Immagini;
// - i numeri che scorrono cifra per cifra quando cambiano;
// - la maniglia nell'angolo in alto a destra della barra della Home: larghezza e altezza (ricordate, doppio clic: misura normale);
// - «Altre impostazioni» con «Pubblico» e «Proteggi la copia» (contratto «condivisi»: public.studio_share_get, spento = niente).
// tools.js chiama solo sumBtn, moreBtn, grip, colCtl, runsCol: tutto il resto sta qui.
import { t, $, $$, on, CFG } from './core.js';
import { esc, ic, RM, phone, onEmptyTap, backShuts, stepIn, stepOut } from './ui.js';
import { pub } from './session.js';
import * as W from './work.js';
import { seg as segHtml, glideAll } from './kit.js';
import { prMax, low, tiny, roof, folded } from './dock.js';

let API = {};
const KEYS = ['aspect_ratio', 'duration', 'resolution'];
const EASE = 'cubic-bezier(.22,.8,.3,1)';
const SLIDERS = '<svg class="i" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M15 4.8v4.4M4 17h3M11 17h9M9 14.8v4.4"/></svg>';
const LOCK = '<svg class="i" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 10.5h11v9h-11zM8.8 10.5V8a3.2 3.2 0 0 1 6.4 0v2.5"/></svg>';

const pOf = (tool, k) => W.paramList(tool).find((p) => p.k === k && !p.bool);
const lab = (k) => API.pLab(k) || k;
const val = (tool, k, v) => API.vLab(tool, k, v);
// posto e misura dei comandi non dipendono dal modello scelto (W.frame): some = almeno un modello dello strumento lascia scegliere
const some = (p) => !!p && (p.n > 1 || p.all.length > 1);
const bools = (tool) => W.frame(tool).filter((p) => p.bool && API.pLab(p.k));
const tri = (s) => String(s).split(':').map(Number);
export const offWhy = (p) => (p.only ? t('s.only', { model: p.only.name }) : t('s.off'));
const offTxt = (p) => (p.off ? `<span class="off-t">${esc(offWhy(p))}</span>` : '');

// ------------------------------------------------------------ avvio
export function init(api) {
  API = api;
  loadShare();
  restoreH();
  document.addEventListener('click', onClick);
  onEmptyTap((x) => { if (OPEN && POP && !POP.contains(x) && !x.closest('[data-bar]')) close(false); });
  backShuts([() => !!OPEN, () => close(true)]);
  document.addEventListener('keydown', onKey, true);
  document.addEventListener('pointerdown', onDown);
  document.addEventListener('dblclick', (e) => { if (e.target.closest && e.target.closest('.bgrip')) resetH(true); });
  document.addEventListener('scroll', () => {
    if (!OPEN) return;
    const b = $('[data-bar][aria-expanded="true"]');
    if (b && Math.abs(b.getBoundingClientRect().top - OPEN.y) <= 2) return;
    if (b && b.closest('.home-q')) placePop(); else close();   // la barra della Home resta ferma: se si sposta (tastiera del telefono) il pannello la segue
  }, true);
  let winW = innerWidth;
  addEventListener('resize', () => {   // cambia solo l'altezza (tastiera nei browser dentro le app Android): il pannello della barra la segue
    const b = OPEN && innerWidth === winW && $('[data-bar][aria-expanded="true"]');
    winW = innerWidth;
    if (b && b.closest('.home-q')) placePop(); else if (OPEN) close();
  });
  addEventListener('hashchange', () => { if (OPEN) close(); });
  on('work', (e) => onWork(e || {}));
  new MutationObserver(onMut).observe(document.body, { childList: true, subtree: true });
  onMut();
}

// «Pubblico» e «Proteggi la copia»: solo se il server li accende (default_public lo decide il pannello admin)
async function loadShare() {
  const r = await pub('studio_share_get', {});
  const x = Array.isArray(r) ? r[0] : r;
  if (!x || x.on !== true) return;
  W.SH.on = true;
  W.SH.def = x.default_public === true;
  const tool = API.cur();
  if (API.isTool(tool)) API.paintFoot(tool);
}

// ------------------------------------------------------------ riepilogo nella barra della Home
// Il riepilogo si ridisegna anche due volte di fila (scelta, poi preventivo): lo scorrimento in corso è ricordato per chiave
// (RL) e il disegno nuovo riparte dal punto in cui era arrivato, così non si interrompe e non salta
const LAST = {}, RL = {}, ROLL_MS = 420;
let ROLLQ = false;
const nowMs = () => performance.now();
function arShape(v, max) {
  const [a, b] = tri(v);
  if (!(a > 0 && b > 0)) return '';
  const w = a >= b ? max : Math.max(5, Math.round(max * a / b)), h = a >= b ? Math.max(5, Math.round(max * b / a)) : max;
  return { w, h };
}
function piece(tool, k, txt, vals) {
  const key = tool + ':' + k, prev = LAST[key];
  LAST[key] = txt;
  if (prev != null && prev !== txt && !RM()) {
    const ia = vals ? vals.indexOf(prev) : -1, ib = vals ? vals.indexOf(txt) : -1;
    RL[key] = { from: prev, to: txt, dir: ia >= 0 && ib >= 0 ? Math.sign(ib - ia) || 1 : 1, t: nowMs() };
  }
  const r = RL[key];
  if (!r || r.to !== txt || nowMs() - r.t > ROLL_MS) return `<span class="rl num" data-k="${esc(k)}" data-roll="${esc(key)}">${esc(txt)}</span>`;
  ROLLQ = true;
  return `<span class="rl num" data-k="${esc(k)}" data-roll="${esc(key)}" data-from="${esc(r.from)}" data-dir="${r.dir}" data-rt="${r.t}">${esc(txt)}</span>`;
}
export function sumBtn(tool) {
  const P = W.params(tool), fr = W.model(tool) ? W.frame(tool) : [], ps = KEYS.map((k) => fr.find((p) => p.k === k && !p.bool)).filter(Boolean);
  if (!ps.length && !W.runsOn(tool)) return '';
  const bits = [], words = [];
  let shape = '';
  for (const p of ps) {
    // quello che il modello decide da solo resta al suo posto: «Auto»
    const txt = p.off ? t('s.auto') : val(tool, p.k, P[p.k]);
    words.push(txt);
    if (p.k === 'aspect_ratio') {
      const s = p.off ? '' : arShape(P[p.k], 12), key = tool + ':ar', prev = LAST[key];
      LAST[key] = s;
      if (s && prev && (prev.w !== s.w || prev.h !== s.h) && !RM()) RL[key] = { from: prev, to: s, t: nowMs() };
      const r = RL[key], mv = s && r && r.to === s && nowMs() - r.t < ROLL_MS;
      if (mv) ROLLQ = true;
      shape = `<span class="bs-w">${s ? `<span class="bs-ar" style="width:${s.w}px;height:${s.h}px"${mv ? ` data-arfrom="${r.from.w},${r.from.h}" data-rt="${r.t}"` : ''}></span>` : ''}</span>`;
    }
    bits.push(piece(tool, p.k, txt, p.values.map((v) => val(tool, p.k, v))));
  }
  const n = W.runs(tool);
  if (n === 2) { bits.push(piece(tool, 'runs', '2')); words.push(t('rs.n2')); } else LAST[tool + ':runs'] = '';
  const live = ps.some(some) || W.runsOn(tool) || bools(tool).length;
  // il posto del «2» c'è sempre: scegliendo due risultati non si sposta niente
  const inner = shape + bits.join('<i class="bs-sep" aria-hidden="true"></i>') + (W.runsOn(tool) && n !== 2 ? '<span class="bs-2" aria-hidden="true"></span>' : '');
  const aria = esc(t('s.bar.sum', { v: words.join(', ') }));
  if (!live) return `<span class="dd one bsum" aria-label="${aria}">${inner}</span>`;
  const open = !!(OPEN && OPEN.mode === 'sum' && OPEN.tool === tool);
  return `<button type="button" class="dd bsum" data-bar="sum" data-btool="${esc(tool)}" aria-haspopup="dialog" aria-expanded="${open}" aria-label="${aria}" title="${esc(t('s.bar.set'))}">${inner}${ic('chev', 13, 2)}</button>`;
}
export function moreBtn(tool) {
  if (!W.SH.on || !API.isTool(tool)) return '';
  const open = !!(OPEN && OPEN.mode === 'more' && OPEN.tool === tool);
  return `<button type="button" class="bmore" data-bar="more" data-btool="${esc(tool)}" aria-haspopup="dialog" aria-expanded="${open}" aria-label="${esc(t('sh.more'))}" title="${esc(t('sh.more'))}">${SLIDERS}</button>`;
}

// ------------------------------------------------------------ pezzi comuni a pannello e colonna
// Formato: sempre le tessere di tutti i modelli; una misura che il modello scelto non fa resta al suo posto, spenta
function tiles(tool, p, cur) {
  const has = p.values.map(String), all = p.all && p.all.length ? p.all : has;
  return `<div class="bp-ar" role="radiogroup" aria-label="${esc(lab(p.k))}" data-btool="${esc(tool)}" style="--n:${all.length}">${all.map((v) => {
    const s = arShape(v, 18), on = v === String(cur), no = !has.includes(v);
    return `<button type="button" role="radio" aria-checked="${on}" tabindex="${on ? 0 : -1}" data-bar-ar="${esc(v)}"${no ? ` disabled title="${esc(t('s.off'))}"` : ''}><span class="bs-ar" style="width:${s.w}px;height:${s.h}px"></span><span class="num">${esc(val(tool, p.k, v))}</span></button>`;
  }).join('')}</div>`;
}
// Qualità: tessere tutte uguali, tante colonne quante ne ha al massimo un modello, anche quando ce n'è una sola
function quals(tool, p, cur) {
  const vs = p.values.length ? p.values.map(String) : [''], n = Math.max(vs.length, p.n || 0, 1);
  return `<div class="bp-ar bp-q" role="radiogroup" aria-label="${esc(lab(p.k))}" data-btool="${esc(tool)}" style="--n:${n}">${vs.map((v) => {
    const on = !v || v === String(cur);
    return `<button type="button" role="radio" aria-checked="${on}" tabindex="${on ? 0 : -1}" data-bar-q="${esc(v)}"${v ? '' : ' disabled'}><span class="num">${esc(v ? val(tool, p.k, v) : t('s.auto'))}</span></button>`;
  }).join('')}</div>`;
}
// interruttore: se il modello scelto non ce l'ha resta spento al suo posto e lo dice accanto al nome
export function toggle(p, v) {
  return `<button type="button" class="tgl" role="switch" data-tgl="${esc(p.k)}" aria-checked="${!p.off && !!v}"${p.off ? ' disabled' : ''}><span class="tgl-l">${esc(lab(p.k))}</span>${offTxt(p)}<span class="sw"></span></button>`;
}
function slider(tool, p, cur, id) {
  const vals = p.values, i = Math.max(0, vals.findIndex((v) => String(v) === String(cur))), n = vals.length;
  // una durata sola, o decisa dal modello: stesso ingombro, linea ferma
  if (n < 2) return `<div class="bp-h"><span class="bp-l">${esc(lab(p.k))}</span><b class="bp-v num">${esc(n ? val(tool, p.k, vals[0]) : t('s.auto'))}</b></div><div class="bsl one" aria-hidden="true"><span class="bsl-tr"></span></div><div class="bsl-lb num" aria-hidden="true"><span>&nbsp;</span></div>`;
  const ticks = vals.map((v, j) => `<i style="left:calc(${j / (n - 1)} * (100% - 18px) + 9px)"></i>`).join('');
  return `<div class="bp-h"><span class="bp-l" id="${id}">${esc(lab(p.k))}</span><b class="bp-v num" data-bsv="${esc(tool)}:${esc(p.k)}">${esc(val(tool, p.k, vals[i]))}</b></div>
    <div class="bsl" role="slider" tabindex="0" aria-labelledby="${id}" aria-valuemin="${esc(vals[0])}" aria-valuemax="${esc(vals[n - 1])}" aria-valuenow="${esc(vals[i])}" aria-valuetext="${esc(val(tool, p.k, vals[i]))}" data-bsl="${esc(tool)}:${esc(p.k)}" style="--p:${i / (n - 1)}">
      <span class="bsl-tr"></span><span class="bsl-fi"></span><span class="bsl-tk">${ticks}</span><span class="bsl-th"></span></div>
    <div class="bsl-lb num"><span>${esc(val(tool, p.k, vals[0]))}</span><span>${esc(val(tool, p.k, vals[n - 1]))}</span></div>`;
}
function runsSeg(tool) {
  const free = W.runsFree(), n = W.runs(tool);
  const s = segHtml('rs:' + tool, ['1', '2'], String(n), ['1', '2']).replace('data-v="2" ', free ? 'data-v="2" ' : 'data-v="2" disabled ');
  return `<div class="bp-h"><span class="bp-l">${esc(t('rs.l'))}</span></div>${s}${free ? '' : `<p class="bp-d">${esc(t('rs.busy'))}</p>`}`;
}

// colonna delle pagine Video e Immagini: Formato e Qualità a tessere, Durata a cursore, sempre con le stesse misure
export function colCtl(tool, p, P) {
  if (!W.runsOn(tool) || p.bool) return '';
  const head = `<div class="pl">${esc(lab(p.k))}${p.k === 'aspect_ratio' ? offTxt(p) : ''}</div>`;
  if (p.k === 'aspect_ratio') return `<div class="ps">${head}${tiles(tool, p, P[p.k])}</div>`;
  if (p.k === 'duration') return `<div class="ps bp-col">${slider(tool, p, P[p.k], 'bsl-c-' + tool)}</div>`;
  if (p.k === 'resolution') return `<div class="ps">${head}${quals(tool, p, P[p.k])}</div>`;
  return '';
}
export function runsCol(tool) {
  if (!W.runsOn(tool) || !W.model(tool)) return '';
  return `<div class="ps bp-col" id="bruns">${runsSeg(tool)}</div>`;
}

// ------------------------------------------------------------ il pannello di vetro (uno solo, sopra tutto)
let POP = null, OPEN = null;
function pop() {
  if (POP) return POP;
  POP = document.createElement('div');
  POP.id = 'bpop';
  POP.className = 'bpop';
  POP.setAttribute('role', 'dialog');
  POP.tabIndex = -1;
  POP.hidden = true;
  document.body.appendChild(POP);
  return POP;
}
function sumPanel(tool) {
  const P = W.params(tool), out = [], fr = W.frame(tool), of = (k) => fr.find((p) => p.k === k && !p.bool && some(p));
  const ar = of('aspect_ratio'), du = of('duration'), rs = of('resolution');
  if (ar) out.push(`<div class="bp-s"><div class="bp-h"><span class="bp-l">${esc(lab('aspect_ratio'))}</span>${offTxt(ar)}</div>${tiles(tool, ar, P.aspect_ratio)}</div>`);
  if (du) out.push(`<div class="bp-s">${slider(tool, du, P.duration, 'bsl-p')}</div>`);
  if (rs) out.push(`<div class="bp-s"><div class="bp-h"><span class="bp-l">${esc(lab('resolution'))}</span></div>${quals(tool, rs, P.resolution)}</div>`);
  const bs = bools(tool);
  if (bs.length) out.push(`<div class="bp-s bp-tg">${bs.map((p) => toggle(p, P[p.k])).join('')}</div>`);
  if (W.runsOn(tool)) out.push(`<div class="bp-s" id="bruns-p">${runsSeg(tool)}</div>`);
  // sul telefono l'icona di «Altre impostazioni» non ci sta accanto al riepilogo: Pubblico e Proteggi la copia stanno qui
  if (phone() && W.SH.on && API.isTool(tool)) out.push(`<div class="bp-more">${morePanel(tool)}</div>`);
  return out.join('');
}
const PUB_K = { video: 'v', image: 'i', audio: 'a' };
function kindOfTool(tool) {
  if (tool === 'foto') return 'image';
  return ['voce', 'musica', 'sfx'].includes(tool) ? 'audio' : 'video';
}
function morePanel(tool) {
  const sh = W.share(tool), lock = W.usesFiles(tool), pubOn = !!sh.public && !lock;
  const terms = CFG.links && CFG.links.terms ? ` <a href="${esc(CFG.links.terms)}" target="_blank" rel="noopener">${esc(t('auth.terms'))}</a>` : '';
  return `<div class="bp-s bp-sh"><button type="button" class="tgl" role="switch" data-bsh="public" aria-checked="${pubOn}" aria-describedby="bsh-pd"${lock ? ' disabled' : ''}>${esc(t('sh.pub'))}<span class="sw"></span></button>
      <p class="bp-d" id="bsh-pd">${esc(t('sh.pub.' + PUB_K[kindOfTool(tool)]))}${terms}</p>${lock ? `<p class="bp-d bp-lk">${LOCK}${esc(t('sh.lock'))}</p>` : ''}</div>
    <div class="bp-s bp-sh"><button type="button" class="tgl" role="switch" data-bsh="protect" aria-checked="${!!sh.protect}" aria-describedby="bsh-xd">${esc(t('sh.prot'))}<span class="sw"></span></button>
      <p class="bp-d" id="bsh-xd">${esc(t('sh.prot.s'))}</p></div>`;
}
function fill() {
  const p = pop(), { tool, mode } = OPEN;
  p.innerHTML = `<div class="bp-in">${mode === 'more' ? morePanel(tool) : sumPanel(tool)}</div>`;
  p.setAttribute('aria-label', mode === 'more' ? t('sh.more') : t('s.bar.set'));
  p.classList.toggle('more', mode === 'more');
}
function place(trig) {
  const p = pop(), r = trig.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
  const w = phone() ? vw - 16 : Math.min(OPEN.mode === 'more' ? 330 : 380, vw - 16);
  p.style.width = w + 'px';
  const h = p.offsetHeight;
  const end = roof(trig, h, 10), up = end - h >= 8 || r.bottom + h + 10 > vh;
  const top = up ? Math.max(8, end - h) : r.bottom + 10;
  const left = phone() ? 8 : Math.max(8, Math.min(OPEN.mode === 'more' ? r.right - w : r.left, vw - w - 8));
  p.style.left = left + 'px';
  p.style.top = top + 'px';
  p.style.transformOrigin = `${Math.round(Math.max(0, Math.min(w, r.left + r.width / 2 - left)))}px ${up ? '100%' : '0'}`;
  p.dataset.up = up ? '1' : '0';
}
export function placePop() {
  const b = OPEN && $('[data-bar][aria-expanded="true"]');
  if (b) { place(b); OPEN.y = b.getBoundingClientRect().top; }
}
function open(trig, mode, byKey) {
  const tool = trig.dataset.btool;
  if (!tool || !API.isTool(tool)) return;
  OPEN = { tool, mode, model: (W.model(tool) || {}).id || '', y: trig.getBoundingClientRect().top };
  fill();
  const p = pop();
  p.hidden = false;
  place(trig);
  trig.setAttribute('aria-expanded', 'true');
  stepIn();
  glideAll();
  if (!RM()) p.animate([{ opacity: 0, transform: `translateY(${p.dataset.up === '1' ? 6 : -6}px) scale(.98)` }, { opacity: 1, transform: 'none' }], { duration: 190, easing: EASE });
  const first = byKey ? p.querySelector('[aria-checked="true"][role="radio"], .bsl, button:not([disabled]), a') : null;
  (first || p).focus({ preventScroll: true });
}
function close(refocus) {
  if (!OPEN || !POP) return;
  const { mode } = OPEN;
  OPEN = null;
  $$('[data-bar][aria-expanded="true"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  const p = POP;
  const done = () => { if (!OPEN) { p.hidden = true; p.innerHTML = ''; } };
  if (RM()) done();
  else p.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateY(${p.dataset.up === '1' ? 4 : -4}px) scale(.98)` }], { duration: 120, easing: 'ease-in' }).onfinish = done;
  if (refocus) { const b = $(`[data-bar="${mode}"]`); if (b) b.focus({ preventScroll: true }); }
  stepOut();
}

// ------------------------------------------------------------ scelte
function setVal(tool, k, v, from) {
  const p = pOf(tool, k);
  if (!p) return;
  const nv = p.values.find((x) => String(x) === String(v));
  if (nv === undefined || String(W.params(tool)[k]) === String(nv)) return;
  const old = W.params(tool)[k];
  W.setParam(tool, k, nv);
  const vals = p.values.map((x) => String(x));
  const dir = Math.sign(vals.indexOf(String(nv)) - vals.indexOf(String(old))) || 1;
  // stesso valore anche negli altri posti che lo mostrano (pannello aperto e colonna)
  for (const b of $$(`[data-bsv="${tool}:${k}"]`)) roll(b, val(tool, k, old), val(tool, k, nv), dir);
  for (const s of $$(`[data-bsl="${tool}:${k}"]`)) if (s !== from) putSlider(s, vals.indexOf(String(nv)), true);
  const at = k === 'aspect_ratio' ? 'barAr' : k === 'resolution' ? 'barQ' : '';
  if (at) for (const b of $$(`.bp-ar[data-btool="${tool}"] button`)) {
    if (b.dataset[at] === undefined) continue;
    const on = b.dataset[at] === String(nv);
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on ? 0 : -1;
  }
}
function putSlider(s, i, glideTo) {
  const tool = s.dataset.bsl.split(':')[0], k = s.dataset.bsl.split(':')[1], p = pOf(tool, k);
  if (!p) return;
  const n = p.values.length, v = p.values[i];
  s.classList.toggle('drag', !glideTo);
  s.style.setProperty('--p', String(i / (n - 1)));
  s.setAttribute('aria-valuenow', String(v));
  s.setAttribute('aria-valuetext', val(tool, k, v));
}
function sliderAt(s, x) {
  const tool = s.dataset.bsl.split(':')[0], k = s.dataset.bsl.split(':')[1], p = pOf(tool, k);
  const r = s.getBoundingClientRect(), n = p.values.length;
  const f = Math.max(0, Math.min(1, (x - r.left - 9) / Math.max(1, r.width - 18)));
  return { f, i: Math.round(f * (n - 1)), tool, k, p };
}
function onDown(e) {
  const s = e.target.closest && e.target.closest('[data-bsl]');
  if (s && e.button === 0) {
    e.preventDefault();
    s.focus({ preventScroll: true });
    s.setPointerCapture(e.pointerId);
    const go = (ev, end) => {
      const a = sliderAt(s, ev.clientX);
      if (!a.p) return;
      if (end) putSlider(s, a.i, true);
      else { s.classList.add('drag'); s.style.setProperty('--p', String(a.f)); }
      setVal(a.tool, a.k, a.p.values[a.i], s);
      if (!end) { s.setAttribute('aria-valuenow', String(a.p.values[a.i])); s.setAttribute('aria-valuetext', val(a.tool, a.k, a.p.values[a.i])); }
    };
    go(e, false);
    const mv = (ev) => go(ev, false);
    const up = (ev) => { s.removeEventListener('pointermove', mv); s.removeEventListener('pointerup', up); s.removeEventListener('pointercancel', up); go(ev, true); };
    s.addEventListener('pointermove', mv);
    s.addEventListener('pointerup', up);
    s.addEventListener('pointercancel', up);
    return;
  }
  const g = e.target.closest && e.target.closest('.bgrip');
  if (g && e.button === 0) dragGrip(e, g);
}
function onClick(e) {
  const tg = e.target;
  if (!tg.closest) return;
  const b = tg.closest('[data-bar]');
  if (b) {
    const mode = b.dataset.bar;
    if (OPEN && OPEN.mode === mode && OPEN.tool === b.dataset.btool) close(false);
    else { if (OPEN) close(false); open(b, mode, e.detail === 0); }
    return;
  }
  const a = tg.closest('[data-bar-ar], [data-bar-q]');
  if (a) {
    const box = a.closest('[data-btool]'), q = a.dataset.barQ;
    if (box && !a.disabled) setVal(box.dataset.btool, q === undefined ? 'aspect_ratio' : 'resolution', q === undefined ? a.dataset.barAr : q);
    return;
  }
  const sh = tg.closest('[data-bsh]');
  if (sh && OPEN && !sh.disabled) {
    const s = W.share(OPEN.tool), k = sh.dataset.bsh === 'protect' ? 'protect' : 'public';
    if (k === 'public') W.setPublic(OPEN.tool, !s.public); else s[k] = !s[k];
    sh.setAttribute('aria-checked', String(s[k]));
    W.saveSoon();
    API.paintFoot(OPEN.tool);
    return;
  }
  const r = tg.closest('[data-seg^="rs:"] button[data-v]');
  if (r && !r.disabled) { W.setRuns(r.closest('[data-seg]').dataset.seg.slice(3), r.dataset.v); return; }
  if (OPEN && POP && !POP.contains(tg)) close(false);
}
const NAV = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'];
function onKey(e) {
  const tg = e.target;
  // la maniglia della barra della Home
  if (tg.classList && tg.classList.contains('bgrip')) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) { e.preventDefault(); e.stopPropagation(); keyGrip(e.key); return; }
    if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); resetH(true); return; }
  }
  const s = tg.closest && tg.closest('[data-bsl]');
  if (s && NAV.includes(e.key)) {
    e.preventDefault(); e.stopPropagation();
    const [tool, k] = s.dataset.bsl.split(':'), p = pOf(tool, k);
    if (!p) return;
    const n = p.values.length, i = p.values.findIndex((v) => String(v) === String(W.params(tool)[k]));
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : Math.max(0, Math.min(n - 1, i + ({ ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -2, PageUp: 2 }[e.key] || 0)));
    putSlider(s, j, true);
    setVal(tool, k, p.values[j], s);
    return;
  }
  const a = tg.closest && tg.closest('[data-bar-ar], [data-bar-q]');
  if (a && NAV.slice(0, 6).includes(e.key)) {
    e.preventDefault(); e.stopPropagation();
    const list = $$('button:not([disabled])', a.parentElement), i = list.indexOf(a);
    const j = e.key === 'Home' ? 0 : e.key === 'End' ? list.length - 1 : (i + (e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1) + list.length) % list.length;
    list[j].focus({ preventScroll: true });
    list[j].click();
    return;
  }
  if (!OPEN || !POP) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true); return; }
  if (e.key === 'Tab') {
    const f = $$('button:not([disabled]):not([tabindex="-1"]), a[href], [tabindex="0"]', POP).filter((x) => x.offsetParent);
    if (!f.length) return;
    const i = f.indexOf(document.activeElement);
    e.preventDefault();
    f[i < 0 ? (e.shiftKey ? f.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus({ preventScroll: true });
    return;
  }
  // dentro al pannello le cifre non cambiano pagina (in Studio 1-9 apre gli strumenti)
  if (POP.contains(tg) && /^[0-9]$/.test(e.key)) e.stopPropagation();
}
function onWork(e) {
  if (OPEN && e.tool === OPEN.tool && (e.part === 'models' || e.part === 'form' || e.part === 'slots')) {
    if (((W.model(OPEN.tool) || {}).id || '') !== OPEN.model) close(false);
  }
  if (e.part === 'models' && OPEN) close(false);
  // un lavoro partito o finito cambia «Risultati» (con un lavoro in corso il 2 si spegne) e il costo accanto a Genera
  if (e.part === 'list' || e.part === 'go') {
    const tool = API.cur();
    if (e.part === 'list' && W.runsOn(tool) && W.form(tool).n === 2) API.paintFoot(tool);
    for (const id of ['bruns', 'bruns-p']) {
      const box = document.getElementById(id);
      if (!box) continue;
      const tl = id === 'bruns' ? tool : OPEN && OPEN.tool;
      if (!tl || !W.runsOn(tl)) continue;
      const sig = String(W.runsFree());
      if (box.dataset.sig === undefined) box.dataset.sig = sig;
      if (box.dataset.sig !== sig) { box.dataset.sig = sig; box.innerHTML = runsSeg(tl); glideAll(); }
    }
  }
}

// ------------------------------------------------------------ numeri che scorrono cifra per cifra
const DIG = /^(\D*?)(\d+)(\D*)$/;
function roll(el, from, to, dir, past = 0) {
  if (!el) return;
  el.textContent = to;
  if (RM() || from === to || !el.animate) return;
  const tok = (el._rt = (el._rt || 0) + 1);
  const a = DIG.exec(from || ''), b = DIG.exec(to);
  const slot = (nw, old, d0, grow) => {
    const delay = d0 - past;
    const s = document.createElement('span');
    s.className = 'rs';
    const n = document.createElement('span');
    n.className = 'rn';
    n.textContent = nw;
    s.appendChild(n);
    const anims = [];
    if (nw) anims.push(n.animate([{ transform: `translateY(${dir * 100}%)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 280, delay, easing: EASE, fill: 'backwards' }));
    if (old) {
      const o = document.createElement('span');
      o.className = 'ro';
      o.textContent = old;
      s.appendChild(o);
      anims.push(o.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${-dir * 100}%)`, opacity: 0 }], { duration: 280, delay, easing: EASE, fill: 'forwards' }));
    }
    s._grow = grow;
    if (grow) s.classList.add("g");
    return { s, anims };
  };
  const parts = [], all = [];
  el.textContent = '';
  if (a && b && a[1] === b[1] && a[3] === b[3]) {
    const A = a[2], B = b[2], L = Math.max(A.length, B.length);
    el.append(b[1]);
    for (let j = 0; j < L; j++) {
      const r = L - 1 - j, od = A[A.length - 1 - r] || '', nd = B[B.length - 1 - r] || '';
      if (od === nd) { el.append(nd); continue; }
      const x = slot(nd, od, r * 30, !od ? 1 : !nd ? -1 : 0);
      el.appendChild(x.s); parts.push(x.s); all.push(...x.anims);
    }
    el.append(b[3]);
  } else {
    const x = slot(to, from, 0, 0);
    el.appendChild(x.s); parts.push(x.s); all.push(...x.anims);
  }
  // una cifra in più o in meno: la sua casella si allarga o si stringe con lo scorrimento
  for (const s of parts) {
    if (!s._grow) continue;
    const w = s._grow > 0 ? s.offsetWidth : s.querySelector('.ro').offsetWidth;
    all.push(s.animate([{ width: (s._grow > 0 ? 0 : w) + 'px' }, { width: (s._grow > 0 ? w : 0) + 'px' }], { duration: 280, delay: -past, easing: EASE, fill: 'forwards' }));
  }
  Promise.all(all.map((x) => x.finished.catch(() => null))).then(() => { if (el._rt === tok) el.textContent = to; });
}
// il riepilogo si ridisegna da tools.js: qui si fanno partire gli scorrimenti segnati e si sistema la casella del testo
const SEEN = new WeakSet();
function onMut() {
  const ta = document.getElementById('pr');
  if (ta && !SEEN.has(ta)) { SEEN.add(ta); fitPr(ta); }
  else if (ta && !rowRaf) rowRaf = requestAnimationFrame(fitRow);   // modello, prezzo o avviso cambiati: i comandi restano su una riga
  if (!ROLLQ) return;
  ROLLQ = false;
  const now = nowMs();
  for (const el of $$('[data-from]')) {
    const from = el.dataset.from, dir = Number(el.dataset.dir) || 1, past = Math.max(0, now - Number(el.dataset.rt || now));
    el.removeAttribute('data-from');
    roll(el, from, el.textContent, dir, past);
  }
  for (const el of $$('[data-arfrom]')) {
    const [w, h] = el.dataset.arfrom.split(','), past = Math.max(0, now - Number(el.dataset.rt || now));
    el.removeAttribute('data-arfrom');
    if (el.animate) el.animate([{ width: w + 'px', height: h + 'px' }, { width: el.style.width, height: el.style.height }], { duration: 240, delay: -past, easing: EASE });
  }
}

// ------------------------------------------------------------ maniglia nell'angolo in alto a destra: barra più larga o stretta, più alta o bassa
// La barra resta sempre al centro esatto della pagina, senza contare le icone a sinistra: si stringe dai due lati e l'angolo segue il
// puntatore. In altezza cresce verso l'alto, perché il suo fondo è fermo in basso (dock.js)
// Più stretta di così no: modello, impostazioni, avviso e Genera devono restare su una riga sola. Quanto serve si misura (NEED), perché
// cambia con lingua, modello e prezzo; se poi serve di più (modello dal nome lungo, prezzo comparso) la barra si allarga da sola quanto
// basta e, appena può, torna alla misura scelta
const HK = 'nf.bar.h2', WK = 'nf.bar.w', MIN = 44, MINW = 460, AIR = 36;   // AIR = respiro tra comandi e Genera alla misura minima
let H = 0, W0 = 0, NEED = MINW, rowRaf = 0;   // 0 = misura normale (altezza del testo, larghezza piena)
const mid = (a, x, b) => Math.max(a, Math.min(b, x));
const barOf = (ta) => ta.closest('.cmp');
const boxOf = (c) => c.closest('.cmpw');   // icone e barra insieme
const RAIL = 42;   // icone a sinistra (32) più lo spazio (10), come in studio.css: a destra resta lo stesso vuoto, se la barra è abbastanza stretta
const colW = (c) => c.closest('.home-q').clientWidth;
const fullW = (c) => colW(c) - RAIL;
const frame = (c, w) => ({ maxWidth: w + 2 * RAIL + 'px', paddingRight: mid(0, fullW(c) - w, RAIL) + 'px' });
export function grip() {
  return `<button type="button" class="bgrip" aria-label="${esc(t('s.bar.grip'))}" title="${esc(t('s.bar.grip.t'))}"><span></span></button>`;
}
function keep(k, v) { try { if (v) localStorage.setItem(k, String(v)); else localStorage.removeItem(k); } catch (e) { /* niente */ } }
function restoreH() {
  let h = 0, w = 0;
  try { h = Number(localStorage.getItem(HK)) || 0; w = Number(localStorage.getItem(WK)) || 0; localStorage.removeItem('nf.bar.h'); } catch (e) { /* niente */ }
  if (h >= MIN) applyH(h);
  if (w >= MINW) applyW(w);
}
function applyVar(name, v) {
  const r = document.documentElement;
  r.classList.toggle(name, !!v);
  if (v) r.style.setProperty('--' + name, v + 'px'); else r.style.removeProperty('--' + name);
}
// H è l'altezza scelta; quella usata non supera mai lo spazio che c'è adesso (finestra più bassa, tastiera aperta)
function applyH(h) { H = Math.round(h); applyVar('nf-prh', H && Math.min(H, prMax($('#pr')))); }
function applyW(w) { W0 = Math.round(w); applyVar('nf-prw', W0 && Math.max(W0, NEED)); }
// larghezza che serve ai comandi per stare su una riga (sul computer non si stringono: studio.css)
function needW(c) {
  const f = $('.cmp-f', c), q = f && $('.cmp-q', f), g = f && $('.gw', f);
  if (!q || !g) return MINW;
  const s = getComputedStyle(f), gap = parseFloat(s.columnGap) || 0;
  return Math.ceil(parseFloat(s.paddingLeft) + parseFloat(s.paddingRight) + q.offsetWidth + g.offsetWidth + 2 * gap + ($('.tp-n', f) ? 130 + gap : 0));
}
// se è la colonna a essere più stretta di quello che serve: prima via il nome del modello, poi la scritta di Genera
export function fitRow() {
  rowRaf = 0;
  const c = $('.home-q .cmp');
  if (!c) return;
  fitCtl(c);
  fitTip(c);
}
// il consiglio sulle foto: la frase intera se ci sta (una riga sul telefono, due sul computer), poi senza la domanda, poi solo il nome e «Inserisci»
function fitTip(c) {
  const n = $('.tp-n.tip', c), x = n && $('.tip-t', n);
  if (!x || !$('.tip-r', x)) return;
  const over = () => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 2;
  n.classList.remove('s1', 's2');
  if (over()) n.classList.add('s1');
  if (over()) n.classList.add('s2');
}
function fitCtl(c) {
  c.classList.remove('sq1', 'sq2');
  c.classList.toggle('bnat', !phone());   // bnat = misure naturali: quelle che contano per la larghezza minima
  if (phone() || folded()) return;
  const full = fullW(c);
  let n = needW(c);
  if (n > full) { c.classList.add('sq1'); n = needW(c); }
  if (n > full) { c.classList.add('sq2'); n = needW(c); }
  NEED = Math.min(full, n + AIR);
  if (W0) applyW(W0);
  // quando c'è posto modello e impostazioni hanno un posto e una misura fissi: cambiando modello non si sposta niente
  if (c.classList.contains('sq1')) return;
  c.classList.remove('bnat');
  if (needW(c) > (W0 ? Math.min(full, Math.max(W0, NEED)) : full)) c.classList.add('bnat');
}
// righe a riposo: una sul telefono e due sul computer; tre quando la barra si apre (due se la finestra è molto bassa)
export function fitPr(ta) {
  if (!ta) return;
  if (H) applyH(H);
  ta.rows = H || tiny() || (phone() && folded()) ? 1 : low() && innerHeight >= 380 ? 3 : 2;
  fitRow();
  API.grow(ta);
}
const saveSize = () => { keep(HK, H); keep(WK, W0); };
// larghezza chiesta: vicino al bordo la barra torna piena e segue la finestra
const setW = (c, w) => { const f = fullW(c); applyW(w >= f - 10 ? 0 : Math.max(Math.min(NEED, f), w)); };
export function smooth(ta, fn) {
  const c = barOf(ta), h0 = ta.offsetHeight, w0 = c.offsetWidth;
  if (ta.getAnimations) for (const a of [...ta.getAnimations(), ...boxOf(c).getAnimations()]) a.cancel();   // la misura d'arrivo si prende ferma
  fn();
  const h1 = ta.offsetHeight, w1 = c.offsetWidth, o = { duration: 200, easing: EASE };
  if (RM() || !ta.animate) return;
  if (h0 !== h1) ta.animate([{ height: h0 + 'px', minHeight: 0 }, { height: h1 + 'px', minHeight: 0 }], o);
  if (w0 !== w1) boxOf(c).animate([frame(c, w0), frame(c, w1)], o);
}
function resetH(anim) {
  const ta = $('#pr');
  const go = () => { applyH(0); applyW(0); saveSize(); fitPr(ta); };
  if (ta && anim) smooth(ta, go); else go();
}
function keyGrip(key) {
  const ta = $('#pr');
  if (!ta) return;
  const c = barOf(ta);
  smooth(ta, () => {
    if (key === 'ArrowUp' || key === 'ArrowDown') applyH(mid(MIN, (H || ta.offsetHeight) + (key === 'ArrowUp' ? 16 : -16), prMax(ta)));
    else if (!phone() && !low()) setW(c, Math.min(W0 ? Math.max(W0, NEED) : Infinity, fullW(c)) + (key === 'ArrowRight' ? 24 : -24));
    fitPr(ta);
  });
  saveSize();
}
function dragGrip(e, g) {
  const ta = $('#pr');
  if (!ta) return;
  e.preventDefault();
  g.focus({ preventScroll: true });
  g.setPointerCapture(e.pointerId);
  g.classList.add('on');
  const c = barOf(ta), x0 = e.clientX, y0 = e.clientY, h0 = ta.offsetHeight, col = colW(c), r0 = c.getBoundingClientRect().right - c.closest('.home-q').getBoundingClientRect().left, wide = !phone() && !low();   // finestre basse: solo l'altezza
  let mh = false, mw = false;   // una direzione parte solo dopo 4 px: allargando non si fissa per sbaglio anche l'altezza
  const mv = (ev) => {
    const dx = ev.clientX - x0, dy = y0 - ev.clientY;
    mh = mh || Math.abs(dy) > 4;
    mw = mw || (wide && Math.abs(dx) > 4);
    if (!mh && !mw) return;
    // finché tocca il bordo della colonna si muove solo il lato destro, poi la barra è centrata e si stringe del doppio
    if (mw) { const r = r0 + dx; setW(c, r > col - RAIL ? r - RAIL : 2 * r - col); }
    if (mh) applyH(mid(MIN, h0 + dy, prMax(ta)));
    fitPr(ta);
  };
  const up = () => {
    g.classList.remove('on');
    g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
    if (mh || mw) saveSize();
  };
  g.addEventListener('pointermove', mv);
  g.addEventListener('pointerup', up);
  g.addEventListener('pointercancel', up);
}
