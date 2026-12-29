// NoonFrame · pagina d'ingresso: quello che usano tutte le scene.
import { $$, reducedMotion, saveData } from '../studio/js/core.js';

export const TEL = matchMedia('(max-width: 900px)');                   // telefono e tavolette in piedi: un'altra impaginazione (landing.css)
export const FINE = matchMedia('(hover: hover) and (pointer: fine)');  // col dito un campo non prende il fuoco da solo: aprirebbe la tastiera
export const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const dpr = () => Math.min(2, devicePixelRatio || 1);
// con «meno movimento», col «risparmio dati» o quando la persona ferma i video i film restano sulla copertina e niente cambia da solo
let stop = false;
export const halt = () => (stop = !stop);
export const still = () => stop || reducedMotion() || saveData();
// le scene, nell'ordine in cui si coprono. Una scena può mancare (le Novità, se dal pannello non ce n'è nessuna)
export const scenes = () => $$('main > .sc').filter((s) => !s.hidden);
export const after = (s) => { let n = s.nextElementSibling; while (n && (n.hidden || !n.classList.contains('sc'))) n = n.nextElementSibling; return n; };

// ------------------------------------------------------------ un orologio solo per quello che si muove da script
// Ogni funzione registrata riceve (secondi, secondi passati dall'ultima volta) e torna vero finché ha qualcosa da far vedere. Quando nessuna ne ha
// l'orologio si ferma, e riparte con wake()
const BEATS = new Set();
let raf = 0, last = 0;
function tick(now) {
  raf = 0;
  const dt = Math.min(.1, (now - last) / 1000);
  last = now;
  let go = false;
  for (const f of BEATS) try { if (f(now / 1000, dt)) go = true; } catch (e) { BEATS.delete(f); console.error(e); }   // una scena che si rompe non ferma le altre
  if (go) wake();
}
export function wake() { if (!raf && !document.hidden) raf = requestAnimationFrame(tick); }
export function beat(f) { BEATS.add(f); wake(); }
document.addEventListener('visibilitychange', wake);
