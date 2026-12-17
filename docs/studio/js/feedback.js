// NoonFrame Studio · riquadro del voto (come Higgsfield): «Com'è andata la generazione del video?», 5 stelle e la X;
// dopo una stella «Vuoi aggiungere qualcosa? (facoltativo)» e Invia.
// Quando esce lo decide il database (public.web_studio_feedback, op ask, migrazione 20261217150000_studio_feedback di VODcut):
//   - dopo una generazione riuscita (askAfterGen, chiamata da trasforma.js quando un lavoro finisce);
//   - all'apertura di Studio per chi ha già generato (askOnOpen, chiamata da app.js quando i dati dell'account ci sono).
// Le regole (ogni quanto, pausa dopo tre X di fila) si cambiano dal pannello admin, sezione Feedback. Il voto parte subito alla
// stella (op rate), il commento con Invia; la X senza stelle è op dismiss. I risultati li leggono il pannello e gli agenti.
// È la base senza il design finale: struttura e classi (fbk-*) restano, lo stile si cambia in studio.css.
// Prove: ?feedback=demo mostra il riquadro senza chiamare il server (per lavorare sul design; &kind=image|voice|sound|music|clip|general);
// ?feedback=prova lo chiede davvero saltando le regole, ma solo per chi è nel team (per gli altri il server lo ignora).
// Errori: in silenzio. Senza la migrazione, senza rete o con la funzione che non risponde il riquadro semplicemente non esce.
import { t, el, LANG } from './core.js';
import { rpc, signedIn, preview, user } from './session.js';

const KINDS = ['video', 'image', 'voice', 'sound', 'music', 'clip', 'general'];
const STAR = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M12 3.4l2.66 5.4 5.96.87-4.31 4.2 1.02 5.93L12 17l-5.33 2.8 1.02-5.93-4.31-4.2 5.96-.87z"/></svg>';
const MODE = (() => { try { return new URLSearchParams(location.search).get('feedback') || ''; } catch (e) { return ''; } })();
const DEMO = MODE === 'demo', FORCE = MODE === 'prova';
const OPEN_DELAY = 7000;     // all'apertura: lascia prima guardare la pagina
const GEN_DELAY = 1800;      // dopo una generazione: prima si vede il risultato (e il messaggio «è pronto»)

let box = null, cur = null, rating = 0, sent = false, busy = false, rateT = 0, openDone = false, openT = 0;

const surface = () => (preview() ? 'panel' : 'web');
const modalOpen = () => !!document.querySelector('.modal:not([hidden])');
const onceKey = () => { const u = user(); return u ? 'nf-fb-open:' + u.id : ''; };

// ------------------------------------------------------------ quando chiedere
export function askOnOpen() {
  if (openDone || (!signedIn() && !DEMO)) return;
  openDone = true;
  // una volta per sessione del browser (il server tiene comunque i suoi limiti: 7 giorni tra due richieste all'apertura)
  const k = onceKey();
  try { if (!DEMO && !FORCE && k && sessionStorage.getItem(k)) return; if (k) sessionStorage.setItem(k, '1'); } catch (e) { /* senza sessionStorage decide solo il server */ }
  clearTimeout(openT);
  openT = setTimeout(function tryOpen(again) {
    // con una finestra aperta o la scheda in secondo piano si riprova una volta sola, poco dopo
    if (modalOpen() || document.visibilityState !== 'visible') { if (again !== false) openT = setTimeout(() => tryOpen(false), 20000); return; }
    if (DEMO) { show(demoAsk()); return; }
    ask({ trigger: 'open' });
  }, DEMO ? 600 : OPEN_DELAY);
}

export function askAfterGen(jobId) {
  if (!jobId || DEMO || !signedIn()) return;
  clearTimeout(openT);   // appena generato: la domanda giusta è questa, non quella dell'apertura
  openDone = true;
  setTimeout(() => { if (!modalOpen()) ask({ trigger: 'gen_done', job: String(jobId) }); }, GEN_DELAY);
}

// uscita dall'account: il riquadro aperto se ne va (era di un'altra persona)
export function resetFeedback() {
  clearTimeout(openT); openDone = false; close(true);
}

async function ask(p) {
  if (box || busy || !signedIn()) return;
  busy = true;
  try {
    const r = await rpc('web_studio_feedback', { p: { op: 'ask', lang: LANG, surface: surface(), force: FORCE || undefined, ...p } });
    if (r && r.ask && r.id && signedIn()) show(r);
  } catch (e) { /* in silenzio */ }
  busy = false;
}

function demoAsk() {
  let k = 'video';
  try { const q = new URLSearchParams(location.search).get('kind'); if (KINDS.includes(q)) k = q; } catch (e) { /* */ }
  return { ask: true, id: null, kind: k, model: 'HappyWan', demo: true };
}

// ------------------------------------------------------------ il riquadro
function show(r) {
  if (box) return;
  cur = r; rating = 0; sent = false;
  const kind = KINDS.includes(r.kind) ? r.kind : 'general';
  const stars = el('div', { class: 'fbk-stars', role: 'group', 'aria-label': t('fb.label') });
  for (let n = 1; n <= 5; n++) {
    stars.append(el('button', { class: 'fbk-star', type: 'button', 'data-n': String(n), 'aria-pressed': 'false', 'aria-label': n === 1 ? t('fb.star1') : t('fb.star', { n }),
      html: STAR, onclick: () => pick(n), onmouseenter: () => hover(n), onfocus: () => hover(n) }));
  }
  stars.addEventListener('mouseleave', () => hover(0));
  stars.addEventListener('focusout', (e) => { if (!stars.contains(e.relatedTarget)) hover(0); });
  const ta = el('textarea', { class: 'fbk-ta', id: 'fbk-c', rows: '3', maxlength: '1000' });
  const send = el('button', { class: 'fbk-send', type: 'button', text: t('fb.send'), onclick: () => submit(ta) });
  box = el('section', { class: 'fbk', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'fbk-t', 'data-kind': kind, onkeydown: (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } } },
    el('button', { class: 'fbk-x', type: 'button', 'aria-label': t('a11y.close'), html: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', onclick: () => close() }),
    el('p', { class: 'fbk-t', id: 'fbk-t', text: t('fb.q.' + kind) }),
    stars,
    el('div', { class: 'fbk-more', hidden: true },
      el('label', { class: 'fbk-l', for: 'fbk-c', text: t('fb.more') }), ta, send),
    el('p', { class: 'fbk-ok', role: 'status', hidden: true, text: t('fb.thanks') }));
  document.body.append(box);
  requestAnimationFrame(() => box && box.classList.add('on'));
}

function hover(n) {
  if (!box) return;
  box.querySelectorAll('.fbk-star').forEach((b) => b.classList.toggle('hot', Number(b.dataset.n) <= (n || rating)));
}

function pick(n) {
  if (!box || sent) return;
  rating = n;
  box.querySelectorAll('.fbk-star').forEach((b) => { const on = Number(b.dataset.n) <= n; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(Number(b.dataset.n) === n)); });
  hover(n);
  const more = box.querySelector('.fbk-more');
  if (more.hidden) { more.hidden = false; box.classList.add('rated'); }
  // il voto si salva subito (anche se poi chiudi senza commento); più clic di fila = una chiamata sola
  clearTimeout(rateT);
  rateT = setTimeout(() => save({ rating }), 450);
}

async function save(o) {
  if (!cur || cur.demo || !cur.id) return true;
  try {
    const r = await rpc('web_studio_feedback', { p: { op: 'rate', id: cur.id, ...o } });
    return !!(r && r.ok);
  } catch (e) { return false; }
}

async function submit(ta) {
  if (!box || !rating || sent) return;
  clearTimeout(rateT);
  const btn = box.querySelector('.fbk-send');
  btn.disabled = true;
  const ok = await save({ rating, comment: ta.value.trim().slice(0, 1000) });
  if (!box) return;
  if (!ok) { btn.disabled = false; const m = box.querySelector('.fbk-ok'); m.textContent = t('fb.err'); m.hidden = false; return; }
  sent = true;
  box.classList.add('done');
  box.querySelector('.fbk-more').hidden = true;
  box.querySelector('.fbk-stars').hidden = true;
  const m = box.querySelector('.fbk-ok'); m.textContent = t('fb.thanks'); m.hidden = false;
  setTimeout(() => close(true), 1800);
}

function close(quiet) {
  if (!box) return;
  const b = box, was = cur;
  box = null; cur = null;
  clearTimeout(rateT);
  // X senza stelle: «non ora» (dopo tre di fila il server fa una pausa); con le stelle il voto è già salvato
  if (!quiet && was && !was.demo && was.id && !rating) rpc('web_studio_feedback', { p: { op: 'dismiss', id: was.id } }).catch(() => {});
  else if (!quiet && was && !was.demo && was.id && rating && !sent) save({ rating });
  b.classList.remove('on');
  setTimeout(() => b.remove(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220);
}
