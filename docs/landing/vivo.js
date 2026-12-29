// NoonFrame · pagina d'ingresso: quello che cambia da solo. Modelli nuovi, ordine, titoli e novità li decide il pannello admin, i prezzi il listino.
// La pagina arriva già piena (tools/landing/build.py ci scrive i pezzi di pezzi.js coi dati del momento): qui, a pagina ferma, si rileggono i dati
// e si ridisegna solo il pezzo che è cambiato davvero. Si chiede il minimo e una volta sola, perché con tante visite insieme il database non se ne
// deve accorgere: quattro letture leggere quando la persona si muove (coi prezzi, che si leggono già nella prima schermata), tutti i modelli solo se li guarda.
import { LANG, $, $$ } from '../studio/js/core.js';
import { pub, fn, signedIn } from '../studio/js/session.js';
import { models, mark } from './dati.js';
import { live } from './pezzi.js';
import { watch, drop } from './video.js';

const box = $('#nf-dati');
export const X = box ? JSON.parse(box.textContent) : { modelli: [] };   // {modelli, vetrina, strumenti, pannelli, listino}
let told = () => {}, asked = false;

// un pezzo nuovo prende il posto di quello di prima. Chi lo comanda (i provini, i piani) lo sa dall'evento «pezzo»
function swap(n, html, k) {
  drop(n);
  n.innerHTML = html;
  n.dataset.k = k;
  watch(n);
  n.dispatchEvent(new CustomEvent('pezzo', { bubbles: true, detail: n.dataset.z }));
}
function redraw() {
  const z = live(X);
  for (const n of $$('[data-z]')) {
    const html = z[n.dataset.z], k = mark(html || '');
    if (html != null && k !== n.dataset.k) swap(n, html, k);
  }
  told(X);
}

async function refresh() {
  const [v, s, p] = await Promise.all([pub('studio_showcase_get', { p_lang: LANG }), pub('studio_tools_get', {}), pub('studio_panels_get', { p_lang: LANG })]);
  // quello che non è arrivato resta com'era
  if (Array.isArray(v) && v.length) X.vetrina = v;
  if (s && typeof s === 'object' && !Array.isArray(s)) X.strumenti = s;
  if (Array.isArray(p)) X.pannelli = p;
  redraw();
  // nella vetrina c'è un modello che questa pagina non conosce ancora: è appena stato aggiunto
  if (Array.isArray(v) && v.some((x) => x && x.mode === 't2v' && !X.modelli.some((m) => m.id === x.model))) needModels();
}
// l'elenco di tutti i modelli, coi prezzi di adesso
export function needModels() {
  if (asked) return;
  asked = true;
  fn('gen', { op: 'models' }).then((r) => { const l = models(r.models); if (l.length) { X.modelli = l; redraw(); } }).catch(() => { asked = false; });
}
const prices = () => fn('pay', { op: 'catalog', lang: LANG }).then((l) => { if (l && Array.isArray(l.plans) && l.plans.length) { X.listino = l; redraw(); } }).catch(() => { /* restano i prezzi scritti nella pagina */ });

// al primo gesto; coi prezzi anche dopo un momento, per chi guarda e basta
function soon(f, then) {
  const K = ['pointerdown', 'pointermove', 'keydown', 'scroll'], one = (g) => { let done = false; return () => { if (!done) { done = true; g(); } }; }, a = one(f), b = one(then);
  const go = () => { for (const k of K) removeEventListener(k, go); a(); b(); };
  const arm = () => { for (const k of K) addEventListener(k, go, { passive: true }); setTimeout(b, 4000); };
  if (document.readyState === 'complete') arm(); else addEventListener('load', arm, { once: true });
}
// quando una sezione è a un paio di schermi da qui, una volta sola
function near(n, f) {
  if (n) new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); f(); } }, { rootMargin: '150% 0px' }).observe(n);
}

// cb riceve i dati ogni volta che cambiano: la barra e la prima scena si aggiornano
export function start(cb) {
  told = cb;
  // una novità o uno sconto finiti dopo che la pagina è stata scritta: il pezzo si rifà subito, e il listino si rilegge senza aspettare un gesto
  const past = (l) => (Array.isArray(l) ? l : []).some((x) => { const e = x && (x.ends_at || x.endsAt); return !!e && new Date(e) <= new Date(); });
  const z = live(X), old = past(X.pannelli) ? ['novita'] : [], sale = past((X.listino || {}).offers);
  if (sale) old.push('off', 'per', 'piani', 'nota');
  if (signedIn()) old.push('per', 'piani');   // la pagina è scritta per chi arriva: lo sconto del primo mese, a chi è già entrato, lo dice Studio
  for (const n of $$('[data-z]')) {
    const x = n.dataset.z, k = mark(z[x] || '');
    if (old.includes(x)) swap(n, z[x], k); else n.dataset.k = k;
  }
  // finché nella pagina c'è uno sconto con una data di fine il listino sta per cambiare: si rilegge subito, non al primo gesto
  const dated = ((X.listino || {}).offers || []).some((x) => x && x.endsAt);
  if (dated) prices();
  soon(() => { refresh(); near($('#modelli'), needModels); }, () => { if (!dated) prices(); });
}
