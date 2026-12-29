// NoonFrame · pagina d'ingresso: quali video girano. Le scene si coprono una con l'altra, quindi non basta sapere che un video è nella finestra: conta
// quanto se ne vede davvero, anche se la scena dopo gli è già passata sopra. Girano i più grandi, sempre muti; gli altri aspettano sulla copertina.
// Un <video> dentro una scena tiene file e copertina in data-src e data-poster (le immagini in data-src): si scaricano solo quando stanno per servire.
// data-src-t e data-poster-t: quelli del telefono. data-da: il secondo da cui comincia; la copertina sta sul riquadro che lo contiene e il film le affiora
// sopra quando ha davvero quel fotogramma (non «#t=» nell'indirizzo: non tutti i Safari aprono un video scritto così).
import { $$, cdn } from '../studio/js/core.js';
import { TEL, still, after } from './base.js';

const MAX = () => (TEL.matches ? 6 : 9);   // quanti insieme
const ALL = new Map();                      // video → {sc: la sua scena, on: è nella finestra, pri: viene prima degli altri, when: si vede adesso?, keep: l'ha chiesto la persona}
let held = false, wait = 0;

const io = new IntersectionObserver((es) => { for (const e of es) { const o = ALL.get(e.target); if (o) o.on = e.isIntersecting; } plan(); }, { threshold: [0, .25, .6] });
const near = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { near.unobserve(e.target); fetchOf(e.target); } }, { rootMargin: '70% 30%' });
function fetchOf(n) {
  const d = n.dataset, p = (TEL.matches && d.posterT) || d.poster;
  if (p) { if (d.da) n.parentNode.style.backgroundImage = `url("${p}")`; else n.poster = p; delete d.poster; delete d.posterT; }
  if (n.tagName !== 'VIDEO') for (const i of $$('img[data-src]', n)) { i.src = i.dataset.src; delete i.dataset.src; }
}

// Safari toglie la copertina appena si chiede di partire, e finché non ha il primo fotogramma il riquadro è nero: intanto la copertina fa da sfondo
const APPLE = /Apple/.test(navigator.vendor || '');
function cover(v) {
  if (!APPLE || !v.poster || v.readyState > 1 || v.dataset.cov) return;
  const c = getComputedStyle(v), was = v.style.objectPosition, show = () => { v.style.objectPosition = was; }, at = () => { if (v.currentTime > 0) { show(); v.removeEventListener('timeupdate', at); } };
  v.dataset.cov = '1';
  v.style.background = `${c.objectPosition} / cover no-repeat url("${v.poster}")`;
  v.style.objectPosition = '-9999px 0';
  if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(show); else v.addEventListener('timeupdate', at);
  setTimeout(() => { if (v.paused) show(); }, 1500);   // non è partito: torna la copertina di prima
}
// il file vero, al momento di partire
export function source(v) {
  const d = v.dataset, u = (TEL.matches && d.srcT) || d.src, da = Number(d.da);
  if (!u) return;
  delete d.src;
  delete d.srcT;
  if (d.da) {
    const up = () => v.classList.add('on');
    if (da) v.addEventListener('loadedmetadata', () => { v.currentTime = da; }, { once: true });
    v.addEventListener('playing', () => (v.requestVideoFrameCallback ? v.requestVideoFrameCallback(up) : up()), { once: true });
  }
  v.src = cdn(u);
}
function play(v) {
  source(v);
  if (!v.paused || v.ended) return;
  v.muted = true;
  cover(v);
  const p = v.play();
  if (p && p.catch) p.catch(() => {});
}

export function plan() { if (!wait) wait = setTimeout(choose, 70); }
function choose() {
  wait = 0;
  const vh = innerHeight, vw = innerWidth, l = [], tops = new Map();
  for (const [v, o] of ALL) {
    if (!v.isConnected) { forget(v); continue; }
    if (!o.on || held || document.hidden || (o.when && !o.when())) continue;
    if (!tops.has(o.sc)) { const n = o.sc && after(o.sc); tops.set(o.sc, n ? n.getBoundingClientRect().top : 1e9); }
    const b = v.getBoundingClientRect(), h = Math.min(b.bottom, vh, tops.get(o.sc)) - Math.max(b.top, 0), w = Math.min(b.right, vw) - Math.max(b.left, 0);
    if (h > 40 && w > 22) l.push([v, h * w + (o.pri || 0) * 1e9]);
  }
  const yes = new Set(still() ? [] : l.sort((a, b) => b[1] - a[1]).slice(0, MAX()).map((x) => x[0]));
  for (const [v, o] of ALL) if (yes.has(v)) play(v); else if (!v.paused && (held || document.hidden || !(o.keep && o.keep()))) v.pause();
}

export function add(v, o = {}) {
  if (ALL.has(v)) return;
  v.muted = v.defaultMuted = true;
  ALL.set(v, { sc: v.closest('.sc'), on: false, ...o });
  io.observe(v);
  near.observe(v);
}
export const watch = (root, o) => { for (const v of $$('video', root)) add(v, o); };
export const watchImg = (n) => near.observe(n);   // un riquadro di immagini in data-src
export function forget(v) { ALL.delete(v); io.unobserve(v); near.unobserve(v); }
// un pezzo che sta per essere sostituito: i suoi video smettono di scaricarsi
export function drop(root) {
  for (const v of $$('video', root)) { forget(v); v.pause(); if (v.getAttribute('src')) { v.removeAttribute('src'); v.load(); } }
}
// con un foglio aperto sopra la pagina stanno tutti fermi
export function hold(on) { held = on; plan(); }
document.addEventListener('visibilitychange', plan);
