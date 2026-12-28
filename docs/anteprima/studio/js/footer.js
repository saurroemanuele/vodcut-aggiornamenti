// NoonFrame Studio · piede uguale in tutte le pagine. È un nodo solo, fatto una volta e rimesso in fondo a ogni ridisegno: non riparte e non lampeggia.
// Sopra i link. Sotto il nome, largo quanto la pagina: pieno in alto, scendendo si scioglie in puntini, e tre strisce blu ne ripetono il fondo come fotogrammi.
import { t, CFG, $, $$ } from './core.js';
import { esc, ic, DSC, cookieA, RM } from './ui.js';
import { S, navTitle } from './kit.js';

const L = CFG.links || {};

// ------------------------------------------------------------ i link
const link = (h, n, at = '') => `<a href="${esc(h)}"${/^(#|mailto:)/.test(h) ? '' : ' target="_blank" rel="noopener"'}${at}>${n}</a>`;
const go = (r) => link('#' + r, `<span>${esc(navTitle(r))}</span>`);
const row = (k, l, cls = '') => `<div class="ft-i${cls}" role="group" aria-label="${esc(k)}">${l.join('')}</div>`;
const links = () => row(t('sb.g.new'), ['crea', 'foto', 'voce', 'musica', 'sfx'].map(go), ' tl') + row(t('sb.g.video'), ['clip', 'muovi', 'sostituisci', 'modifica'].map(go), ' tl')
  + row(t('foot.brand'), [...['piani', 'mcp', 'assistenza'].map(go), link(L.contact, `<span>${esc(t('foot.contact'))}</span>`)]);
const social = () => `<span class="ft-s">${[['Instagram', L.instagram, ic('s-ig', 20, 1.6)], ['Discord', L.discord, DSC(20)]].map(([n, u, i]) => link(u, i, ` aria-label="${n}" title="${n}"`)).join('')}</span>`;
function lang() {
  const n = (CFG.langNames || {})[CFG.lang] || CFG.lang;
  return `<button type="button" class="ft-l" data-dd="lang" aria-haspopup="listbox" aria-expanded="false" aria-label="${esc(`${t('s.lang')}: ${n}`)}">${ic('globe', 17, 1.6)}<span>${esc(n)}</span></button>`;
}
const legal = () => `<span class="ft-c">${esc(t('foot.copy', { y: new Date().getFullYear() }))}</span><span class="ft-lg">${link(L.terms, esc(t('foot.terms')))}${link(L.privacy, esc(t('foot.privacy')))}${cookieA()}${link(L.report, esc(t('foot.report')))}</span>`;
const html = () => `<div class="ft-t"><nav aria-label="${esc(t('foot.nav'))}">${links()}</nav><div class="ft-e">${legal()}<span class="ft-x">${social()}${lang()}</span></div></div><div class="ft-w" aria-hidden="true"><canvas></canvas></div>`;

// ------------------------------------------------------------ il nome a puntini
// Le lettere (Host Grotesk 800, 1000 unità per em, y verso l'alto) coi bordi delle loro aste, in x e in y: sulla griglia cadono sempre su una colonna
// o una riga intera, così i puntini delle aste sono sempre interi e in fila
const GL = {
  N: ['M47 0V700H187L504 225V700H644V0H504L187 473V0Z', [47, 187, 504, 644], [0, 700]],
  o: ['M288 -12Q213 -12 152 21Q92 54 56 113Q21 172 21 248Q21 325 56 384Q92 442 153 475Q214 508 288 508Q363 508 424 475Q484 442 520 384Q555 325 555 248Q555 172 520 113Q484 54 424 21Q363 -12 288 -12ZM288 109Q322 109 350 124Q378 140 394 171Q411 202 411 248Q411 294 394 325Q377 356 350 372Q322 387 288 387Q255 387 227 371Q199 356 182 325Q165 294 165 248Q165 202 182 171Q198 140 226 124Q254 109 288 109Z', [21, 165, 411, 555], [0, 109, 387, 496]],
  n: ['M36 0V496H176V423Q200 462 242 485Q283 508 339 508Q433 508 483 448Q533 389 533 277V0H393V264Q393 325 368 358Q344 390 291 390Q241 390 208 354Q176 319 176 256V0Z', [36, 176, 393, 533], [0, 390, 496]],
  F: ['M47 0V700H506V587H187V406H442V296H187V0Z', [47, 187, 442, 506], [0, 296, 406, 587, 700]],
  r: ['M36 0V496H176V421Q196 458 226 480Q256 501 294 501H355V377H280Q243 377 220 358Q197 339 186 302Q176 264 176 210V0Z', [36, 176, 355], [0, 377, 496]],
  a: ['M209 -12Q154 -12 114 8Q74 28 52 62Q31 96 31 137Q31 214 86 256Q142 299 232 299Q275 299 306 293Q336 287 355 281V305Q355 354 326 376Q298 398 254 398Q224 398 200 386Q176 374 169 342H38Q44 395 74 432Q103 469 150 488Q197 508 254 508Q366 508 430 456Q495 403 495 305V202Q495 164 500 146Q504 127 514 122Q524 117 540 117H544V0H513Q459 0 423 14Q387 27 370 66Q344 32 303 10Q262 -12 209 -12ZM242 94Q271 94 292 106Q312 119 326 142Q340 164 347 192Q327 198 300 204Q274 209 247 209Q216 209 194 194Q172 178 172 149Q172 125 191 110Q210 94 242 94Z', [31, 172, 355, 495, 544], [0, 94, 209, 299, 398, 496]],
  m: ['M36 0V496H176V437Q200 470 238 489Q277 508 327 508Q383 508 424 486Q464 464 488 422Q516 462 561 485Q606 508 661 508Q760 508 812 448Q863 389 863 277V0H724V264Q724 325 701 358Q678 390 628 390Q579 390 550 354Q520 319 520 256V0H381V264Q381 325 357 358Q333 390 283 390Q235 390 206 354Q176 319 176 256V0Z', [36, 176, 381, 520, 724, 863], [0, 390, 496]],
  e: ['M282 -12Q205 -12 146 20Q87 53 54 110Q21 168 21 243Q21 320 54 380Q86 440 145 474Q204 508 282 508Q356 508 413 476Q470 444 502 388Q534 333 534 262Q534 252 534 240Q534 227 532 214H121V298H392Q389 342 358 368Q328 395 283 395Q249 395 220 380Q192 365 176 334Q159 304 159 257V228Q159 190 174 162Q190 133 218 118Q245 102 281 102Q316 102 340 118Q364 133 377 158H520Q506 110 472 72Q439 33 390 10Q342 -12 282 -12Z', [21, 159, 392, 534], [0, 102, 214, 298, 395, 496]],
};
// quanto vuoto c'è prima di ogni lettera, in unità (sul telefono almeno una colonna); la r sta sotto il braccio alto della F, quindi conta da quello corto
const WORD = [['N'], ['o', 23], ['o', 23], ['n', 23], ['F', 38], ['r', 41, 2], ['a', 23], ['m', 23], ['e', 23]];
// i contorni come spezzate, una volta sola
const POLY = {};
const poly = (g) => POLY[g] ||= (() => {
  const out = []; let l, x = 0, y = 0;
  for (const [, c, a] of GL[g][0].matchAll(/([MHVLQZ])([^MHVLQZ]*)/g)) {
    const v = a.trim().split(/\s+/).map(Number);
    if (c === 'M') { l = []; out.push(l); [x, y] = v; } else if (c === 'H') x = v[0]; else if (c === 'V') y = v[0]; else if (c === 'L') [x, y] = v;
    if (c === 'Q') { const [a1, b1, a2, b2] = v; for (let i = 1; i < 8; i++) { const u = i / 8, w = 1 - u; l.push([w * w * x + 2 * u * w * a1 + u * u * a2, w * w * y + 2 * u * w * b1 + u * u * b2]); } x = a2; y = b2; }
    if (c !== 'Z') l.push([x, y]);
  }
  return out;
})();
// da unità a caselle: tratti dritti fra un bordo e l'altro, ogni bordo su una riga della griglia
const steps = (k, s) => { const o = [0]; for (let i = 1; i < k.length; i++) o.push(o[i - 1] + Math.max(1, Math.round((k[i] - k[i - 1]) * s))); return o; };
const warp = (k, o, s) => (v) => { if (v <= k[0]) return o[0] + (v - k[0]) * s; for (let i = 1; i < k.length; i++) if (v <= k[i]) return o[i - 1] + ((v - k[i - 1]) / (k[i] - k[i - 1])) * (o[i] - o[i - 1]); return o[k.length - 1] + (v - k[k.length - 1]) * s; };
// le lettere con n righe di puntini per una maiuscola, attaccate: da quale colonna parte ognuna, e quante colonne in tutto. Il vuoto fra l'una e l'altra si aggiunge in pixel
function lay(n) {
  let end = [0], gap = 0;
  const s = n / 700, l = WORD.map(([g, v, from = end.length - 1]) => { const w = steps(GL[g][1], s), at = end[from]; gap += v ? Math.max(1, v * s) : 0; end = w.map((x) => x + at); return { g, at, w, gap }; });
  return { n, l, cols: end[end.length - 1], gap };
}
// quanta parte di ogni casella è dentro la lettera (0–1), senza leggere pixel: quattro linee per riga, contando in che verso le attraversa il contorno
function cover(P, w, n) {
  const m = Array.from({ length: n }, () => new Float32Array(w));
  for (let q = 0; q < n * 4; q++) {
    const y = (q + .5) / 4, xs = [], row = m[q >> 2];
    for (const l of P) for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length]; if ((a[1] <= y) !== (b[1] <= y)) xs.push([a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), a[1] <= y ? 1 : -1]); }
    xs.sort((a, b) => a[0] - b[0]);
    let from = 0, turn = 0;
    for (const [v, s] of xs) { if (!turn) from = v; turn += s; if (!turn) for (let c = Math.max(0, Math.floor(from)); c < Math.min(w, v); c++) row[c] += Math.max(0, Math.min(c + 1, v) - Math.max(c, from)) / 4; }
  }
  return m;
}
const mix = (a, b, u) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * u)).join(' ')})`;
// Il disegno per una larghezza di W pixel veri: ogni casella è di p pixel interi, così i puntini sono tutti uguali; i pixel che avanzano vanno fra le lettere
function build(W, d) {
  const px = Math.max(2.7, Math.min(7.6, 1.35 + (W / d) * .0043)), n0 = (.1414 * W) / d / px;
  let B = null;
  for (let n = Math.max(12, Math.round(n0) - 4); n <= n0 + 4; n++) {
    const l = lay(n), p = Math.floor(W / (l.cols + l.gap * .85)), cost = p < 2 ? 9 : Math.abs(W - p * (l.cols + l.gap)) / W + Math.abs(n - n0) * .006;
    if (!B || cost < B.cost) B = { ...l, p, cost };
  }
  const { n, l, p, cols, gap: all } = B, s = n / 700, out = new Path2D(), cells = Array.from({ length: n }, () => []);
  l.forEach(({ g, at, w, gap }) => {
    const [, kx, ky] = GL[g], fx = warp(kx, w, s), oy = [0]; for (let j = 1; j < ky.length; j++) oy.push(Math.round(ky[j] * s));
    const fy = warp(ky, oy, s), P = poly(g).map((c) => c.map(([x, y]) => [fx(x), n - fy(y)])), x0 = at * p + Math.round(((W - p * cols) * gap) / all);
    for (const c of P) { c.forEach(([x, y], j) => out[j ? 'lineTo' : 'moveTo'](x0 + x * p, y * p)); out.closePath(); }
    cover(P, w[w.length - 1], n).forEach((r, j) => r.forEach((v, c) => v > .02 && cells[j].push(x0 + (c + .5) * p, v)));
  });
  // le righe da disegnare: il nome, poi le strisce col suo fondo. r: raggio dei puntini, in caselle (sopra .71 non resta vuoto, sotto .5 non si toccano)
  const rows = [], gap = 2, bits = [n, ...[.27, .14, .07].map((h) => Math.max(1, Math.round(n * h)))], tot = bits.reduce((a, b) => a + b + gap, -gap);
  let y = 0;
  bits.forEach((h, b) => { for (let j = n - h; j < n; j++, y++) { const u = Math.max(0, ((y + .5) / n - .2) / .8), v = (y - n - gap) / (tot - 1 - n - gap); rows.push({ y: (y + .5) * p, c: cells[j], r: b ? .4 - .15 * v : u ? .74 - .33 * u ** .9 : .8, k: b ? mix([148, 192, 255], [47, 107, 255], v) : '#F3F6FB' }); } y += gap; });
  return { W, d, p, n, cols, rows, out, H: tot * p };
}

// si accende una volta sola, quando arriva in vista; col mouse i puntini vicini si ingrossano. Fermo, non disegna niente
function dots(ft) {
  const w = $('.ft-w', ft), c = $('canvas', w), x = c.getContext('2d'), still = RM() || !('IntersectionObserver' in window);
  let G = null, raf = 0, t0 = still ? -1e5 : 0, k = 0, on = false, mx = 0, my = 0, tx = 0, ty = 0, last = 0;
  const paint = (now) => {
    const { p, rows, out, W, H } = G, R = 110 * G.d, half = (r) => rows.forEach((o) => {
      if (o.r > .5 !== r) return;
      const near = k > .01 && Math.abs(o.y - my) < R;
      x.fillStyle = o.k; x.beginPath();
      for (let i = 0; i < o.c.length; i += 2) {
        const cx = o.c[i], v = o.c[i + 1];
        if (!r && v < .2) continue;
        let q = r ? o.r : o.r * Math.sqrt(v);
        if (near && q < .72) { const e = 1 - Math.hypot(cx - mx, o.y - my) / R; if (e > 0) q += ((r ? .74 : .5) - q) * e * e * (3 - 2 * e) * k; }
        if (t0 > -1e5) { const e = Math.max(0, Math.min(1, (now - t0 - (cx / W) * 420 - (o.y / H) * 240) / 320)); if (!e) continue; q *= 1 - (1 - e) ** 3; }
        q *= p; x.moveTo(cx + q, o.y); x.arc(cx, o.y, q, 0, 7);
      }
      x.fill();
    });
    x.clearRect(0, 0, W, H);
    if (!t0) return;
    x.save(); x.clip(out); half(true); x.restore(); half(false);
  };
  const step = (now) => {
    raf = 0;
    if (t0 > 0 && now - t0 > 1000) t0 = -1e5;
    const f = 1 - .002 ** (Math.min(50, last ? now - last : 16) / 1000); last = now;
    k += ((on ? 1 : 0) - k) * f; if (k < .01 && !on) k = 0;
    mx += (tx - mx) * f; my += (ty - my) * f;
    paint(now);
    if (t0 > 0 || (k && (k < .99 || !on || Math.hypot(tx - mx, ty - my) > .5))) raf = requestAnimationFrame(step); else last = 0;
  };
  const kick = () => { if (!raf && G) raf = requestAnimationFrame(step); };
  const size = () => {
    const d = Math.min(4, devicePixelRatio || 1), W = Math.floor(w.getBoundingClientRect().width * d + .01);
    if (W < 120 || (G && G.W === W && G.d === d)) return;
    G = build(W, d); c.width = W; c.height = G.H; c.style.width = `${W / d}px`; c.style.height = `${G.H / d}px`;
    paint(performance.now());
  };
  if ('ResizeObserver' in window) new ResizeObserver(size).observe(w);
  addEventListener('resize', size);
  c.addEventListener('contextrestored', () => G && paint(performance.now()));
  if (!still) new IntersectionObserver((l, o) => { if (l.some((e) => e.isIntersecting)) { o.disconnect(); t0 = performance.now(); kick(); } }, { threshold: .2 }).observe(c);
  if (!RM()) {
    const at = (e) => { const b = c.getBoundingClientRect(); tx = (e.clientX - b.left) * G.d; ty = (e.clientY - b.top) * G.d; };
    w.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse' || !G) return; at(e); if (!on && k < .05) { mx = tx; my = ty; } on = true; kick(); });
    w.addEventListener('pointerleave', () => { on = false; kick(); });
  }
  return size;
}

// ------------------------------------------------------------ il nodo, e dove va in ogni pagina
let FT = null, fit = null;
export function mountFoot() {
  if (!FT) { FT = document.createElement('footer'); FT.className = 'ft'; FT.innerHTML = html(); fit = dots(FT); }
  $$('[aria-current]', FT).forEach((a) => a.removeAttribute('aria-current'));
  $$(`nav a[href="#${S.r}"]`, FT).forEach((a) => a.setAttribute('aria-current', 'page'));
  ($('#cv > .tpg') || $('#cv')).append(FT);
  fit();
}
