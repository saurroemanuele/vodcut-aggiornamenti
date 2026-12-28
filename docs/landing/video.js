// NoonFrame · pagina d'ingresso: i video girano quando si vedono e si fermano fuori dallo schermo, sempre muti. Stesse regole di Studio (data-ap in
// kit.js), senza portarsi dietro il resto. Ogni <video data-ap> può avere il suo file in data-src: allora si scarica solo quando sta per servire.
// Con «meno movimento» o «risparmio dati» resta la copertina.
import { reducedMotion, saveData, $$ } from '../studio/js/core.js';

const APPLE = /Apple/.test(navigator.vendor || '');
export const still = () => reducedMotion() || saveData();
const seen = new Set();   // quelli a schermo adesso
let held = false;

// Safari toglie la copertina appena si chiede di partire, e finché non ha il primo fotogramma il riquadro è nero: intanto fa da sfondo
function cover(v) {
  if (!APPLE || !v.poster || v.readyState > 1 || v.dataset.cov) return;
  const c = getComputedStyle(v), show = () => { v.style.objectPosition = ''; }, at = () => { if (v.currentTime > 0) { show(); v.removeEventListener('timeupdate', at); } };
  v.dataset.cov = '1';
  v.style.background = `${c.objectPosition} / ${c.objectFit === 'contain' ? 'contain' : 'cover'} no-repeat url("${v.poster}")`;
  v.style.objectPosition = '-9999px 0';
  if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(show); else v.addEventListener('timeupdate', at);
}
export function play(v) {
  if (still() || held) return;
  if (!v.getAttribute('src') && v.dataset.src) v.src = v.dataset.src;
  if (!v.paused) return;
  v.muted = true;
  v.preload = 'auto';
  cover(v);
  const p = v.play();
  if (p && p.catch) p.catch(() => { if (v.dataset.cov) v.style.objectPosition = ''; });
}
const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver((es) => {
  for (const e of es) {
    const v = e.target;
    if (!v.isConnected) { io.unobserve(v); seen.delete(v); continue; }
    if (e.isIntersecting) { seen.add(v); play(v); } else { seen.delete(v); if (!v.paused) v.pause(); }
  }
}, { rootMargin: '120px 80px' }) : null;

// i video di un pezzo di pagina appena scritto
export function watch(root = document) { for (const v of $$('video[data-ap]', root)) if (io) io.observe(v); else play(v); }
// un pezzo che sta per essere sostituito: i suoi video smettono di scaricarsi
export function drop(root) {
  for (const v of $$('video', root)) {
    if (io) io.unobserve(v);
    seen.delete(v);
    v.pause();
    if (v.getAttribute('src')) { v.removeAttribute('src'); v.load(); }
  }
}
// con un foglio aperto sopra la pagina stanno fermi quelli sotto
export function hold(on) { held = on; for (const v of seen) if (on) v.pause(); else play(v); }
// tornando sulla scheda, i browser che li hanno fermati li fanno ripartire
document.addEventListener('visibilitychange', () => { if (!document.hidden) for (const v of seen) play(v); });
