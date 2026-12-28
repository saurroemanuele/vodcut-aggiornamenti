// NoonFrame · pagina d'ingresso: quello che cambia da solo. Modelli nuovi, ordine, titoli e novità li decide il pannello admin, i prezzi il listino.
// La pagina arriva già piena (tools/landing/build.py ci scrive i pezzi di pezzi.js coi dati del momento): qui, a pagina ferma, si rileggono i dati
// e si ridisegna solo il pezzo che è cambiato davvero. Tre letture leggere più il listino, una volta sola: con tante visite insieme il database
// non se ne deve accorgere. L'elenco completo dei modelli pesa di più e si chiede solo quando serve (needModels).
import { LANG, $$ } from '../studio/js/core.js';
import { pub, fn } from '../studio/js/session.js';
import { models, mark } from './dati.js';
import { all } from './pezzi.js';
import { watch, drop } from './video.js';

const box = document.getElementById('nf-dati');
export const X = box ? JSON.parse(box.textContent) : {};   // {modelli, vetrina, strumenti, pannelli, listino}
let told = () => {}, asked = false;

// un pezzo nuovo prende il posto di quello di prima. Chi lo comanda (la fila dei modelli, per esempio) lo sa dall'evento «pezzo»
function swap(n, html, k) {
  drop(n);
  n.innerHTML = html;
  n.dataset.k = k;
  watch(n);
  n.dispatchEvent(new CustomEvent('pezzo', { bubbles: true, detail: n.dataset.z }));
}
function redraw() {
  const o = all(X);
  for (const n of $$('[data-z]')) {
    const html = o.pezzi[n.dataset.z];
    if (html == null) continue;
    const k = mark(html);
    if (k !== n.dataset.k) swap(n, html, k);
  }
  told(o);
}
const ok = (v, f) => (f(v) ? v : null);
export async function refresh() {
  const [v, s, p, l] = await Promise.all([
    pub('studio_showcase_get', { p_lang: LANG }), pub('studio_tools_get', {}), pub('studio_panels_get', { p_lang: LANG }),
    fn('pay', { op: 'catalog', lang: LANG }).catch(() => null),
  ]);
  // quello che non è arrivato resta com'era
  const got = { vetrina: ok(v, Array.isArray), strumenti: ok(s, (x) => x && typeof x === 'object'), pannelli: ok(p, Array.isArray), listino: ok(l, (x) => x && Array.isArray(x.plans) && x.plans.length) };
  for (const k of Object.keys(got)) if (got[k]) X[k] = got[k];
  redraw();
  // nella vetrina c'è un modello che questa pagina non conosce ancora: è appena stato aggiunto
  if (got.vetrina && got.vetrina.some((x) => x && x.mode === 't2v' && !X.modelli.some((m) => m.id === x.model))) needModels();
}
// l'elenco di tutti i modelli, coi prezzi di adesso
export function needModels() {
  if (asked) return;
  asked = true;
  fn('gen', { op: 'models' }).then((r) => { const l = models(r.models); if (l.length) { X.modelli = l; redraw(); } }).catch(() => { asked = false; });
}
// quando la pagina ha finito di caricarsi e nessuno sta facendo niente. cb riceve quello che serve agli altri script (la barra)
export function start(cb) {
  told = cb || told;
  const go = () => (window.requestIdleCallback ? requestIdleCallback(refresh, { timeout: 2500 }) : setTimeout(refresh, 600));
  if (document.readyState === 'complete') go(); else addEventListener('load', go, { once: true });
}
