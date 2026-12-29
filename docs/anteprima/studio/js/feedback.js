// NoonFrame Studio · riquadro del voto: «Com'è andata la generazione del video?», 5 stelle e la X;
// dopo una stella i motivi da toccare («Cosa non è andato?» per 1–3 stelle, «Cosa ti è piaciuto?» per 4–5), poi
// «Vuoi aggiungere qualcosa? (facoltativo)» e Invia.
// Quando esce e con quali parole lo decide il database (public.web_studio_feedback, op ask; migrazioni 20261217150000_studio_feedback
// e 20261217190000_studio_feedback_test di VODcut): la risposta porta `text` = { q, more, send, thanks, why_low, why_high,
// reasons: [{ id, when: low|high|all, label }] } nella lingua della pagina. Le parole possono cambiare per un test A/B deciso nel
// pannello admin (Feedback › Domande e test): la stessa persona vede sempre lo stesso testo. Senza `text` (server di prima) si usano
// i testi fb.* della pagina e niente motivi.
//   - dopo una generazione riuscita (askAfterGen, chiamata da work.js quando un lavoro finisce);
//   - all'apertura di Studio per chi ha già generato (askOnOpen, chiamata da app.js quando i dati dell'account ci sono).
// Cosa si segna, per misurare bene i test: «seen» quando il riquadro è davvero sullo schermo (con la scheda in primo piano) e il
// dispositivo (pc, tablet, tel); il voto parte subito alla prima stella (così il server sa la prima stella toccata), i cambi dopo
// con una pausa breve e il numero di cambi; i motivi toccati; come si chiude (x, esc, invio). Mai il testo del prompt o altro.
// È la base senza il design finale: struttura e classi (fbk-*) restano, lo stile si cambia in studio.css.
// Prove: ?feedback=demo mostra il riquadro senza chiamare il server (per lavorare sul design; &kind=image|voice|sound|music|clip|general);
// ?feedback=prova lo chiede davvero saltando le regole, ma solo per chi è nel team (per gli altri il server lo ignora);
// con &variant=<numero> il team vede un testo preciso di un test (anche solo proposto).
// Errori: in silenzio. Senza la migrazione, senza rete o con la funzione che non risponde il riquadro semplicemente non esce.
import { t, el, LANG } from './core.js';
import { rpc, signedIn, preview, user } from './session.js';

const KINDS = ['video', 'image', 'voice', 'sound', 'music', 'clip', 'general'];
const STAR = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M12 3.4l2.66 5.4 5.96.87-4.31 4.2 1.02 5.93L12 17l-5.33 2.8 1.02-5.93-4.31-4.2 5.96-.87z"/></svg>';
const Q = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); } })();
const MODE = Q.get('feedback') || '';
const DEMO = MODE === 'demo', FORCE = MODE === 'prova';
const VARIANT = FORCE && /^\d{1,12}$/.test(Q.get('variant') || '') ? Q.get('variant') : undefined;
const OPEN_DELAY = 7000;     // all'apertura: lascia prima guardare la pagina
const GEN_DELAY = 1800;      // dopo una generazione: prima si vede il risultato (e il messaggio «è pronto»)
const MAX_REASONS = 8;       // lo stesso limite del server

let box = null, cur = null, tx = null, rating = 0, changes = 0, firstSent = false, sent = false, busy = false, rateT = 0, openDone = false, openT = 0;
let picked = new Set();

const surface = () => (preview() ? 'panel' : 'web');
// con una finestra aperta o con l'onboarding a domande a schermo intero (onboarding.js, html.nfob-open) il riquadro non esce
const obOpen = () => document.documentElement.classList.contains('nfob-open');
const modalOpen = () => !!document.querySelector('.modal:not([hidden]), .co-bg, #nf-consenso') || obOpen();   // anche quella dei cookie: sta nello stesso angolo
// dove coprirebbe un pulsante il riquadro non si vede e la domanda si fa quando se ne esce: nella pagina dei piani, mentre si cambia una clip o uno
// stile, sul computer accanto a una clip aperta (clip.css), sul telefono nella pagina dei creator (studio.css)
const quiet = () => { const b = document.body, d = b.dataset; return d.r === 'piani' || d.cp === 'stile' || b.classList.contains('cp-ed') || (matchMedia('(min-width: 761px)').matches ? d.cp === 'one' : d.r === 'creator'); };
const whenFree = (fn) => { if (quiet()) addEventListener('hashchange', () => setTimeout(() => whenFree(fn), 1200), { once: true }); else fn(); };
const onceKey = () => { const u = user(); return u ? 'nf-fb-open:' + u.id : ''; };
// computer, tablet o telefono: dal tipo di puntatore e dal lato corto dello schermo (niente user agent)
function device() {
  try {
    const touch = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints || 0) > 1 && !matchMedia('(pointer: fine)').matches;
    if (!touch) return 'pc';
    return Math.min(screen.width, screen.height) < 600 ? 'tel' : 'tablet';
  } catch (e) { return undefined; }
}

// ------------------------------------------------------------ quando chiedere
export function askOnOpen() {
  if (openDone || (!signedIn() && !DEMO)) return;
  openDone = true;
  // una volta per sessione del browser (il server tiene comunque i suoi limiti: 7 giorni tra due richieste all'apertura)
  const k = onceKey();
  try { if (!DEMO && !FORCE && k && sessionStorage.getItem(k)) return; if (k) sessionStorage.setItem(k, '1'); } catch (e) { /* senza sessionStorage decide solo il server */ }
  clearTimeout(openT);
  openT = setTimeout(function tryOpen(again) {
    // la finestra dei cookie aspetta una risposta: il voto viene dopo
    if (window.NFConsenso && window.NFConsenso.attesa) { document.addEventListener('nf-consenso', () => { openT = setTimeout(tryOpen, 4000); }, { once: true }); return; }
    // con una finestra aperta o la scheda in secondo piano si riprova una volta sola, poco dopo
    if (modalOpen() || document.visibilityState !== 'visible') { if (again !== false) openT = setTimeout(() => tryOpen(false), 20000); return; }
    whenFree(() => { if (DEMO) show(demoAsk()); else ask({ trigger: 'open' }); });
  }, DEMO ? 600 : OPEN_DELAY);
}

export function askAfterGen(jobId) {
  if (!jobId || DEMO || !signedIn()) return;
  clearTimeout(openT);   // appena generato: la domanda giusta è questa, non quella dell'apertura
  openDone = true;
  setTimeout(() => { if (!modalOpen()) whenFree(() => ask({ trigger: 'gen_done', job: String(jobId) })); }, GEN_DELAY);
}

// uscita dall'account: il riquadro aperto se ne va (era di un'altra persona)
export function resetFeedback() {
  clearTimeout(openT); openDone = false; close(true);
}

async function ask(p) {
  if (box || busy || !signedIn() || obOpen()) return;
  busy = true;
  try {
    const r = await rpc('web_studio_feedback', { p: { op: 'ask', lang: LANG, surface: surface(), force: FORCE || undefined, variant: VARIANT, ...p } });
    if (r && r.ask && r.id && signedIn() && !obOpen()) show(r);
  } catch (e) { /* in silenzio */ }
  busy = false;
}

// i motivi di prova (solo ?feedback=demo): gli stessi di base del video, nella lingua della pagina
const DEMO_R = [['prompt', 'low'], ['volti', 'low'], ['movimento', 'low'], ['qualita', 'low'], ['lento', 'low'], ['realistico', 'high'], ['prompt_ok', 'high'], ['veloce', 'high']];
function demoAsk() {
  const q = Q.get('kind'), k = KINDS.includes(q) ? q : 'video';
  const reasons = k === 'clip' || k === 'general' ? [] : DEMO_R.map(([id, when]) => ({ id, when, label: t('fb.r.' + id) }));
  return { ask: true, id: null, kind: k, model: 'HappyWan', demo: true, text: { q: t('fb.q.' + k), more: t('fb.more'), send: t('fb.send'), thanks: t('fb.thanks'), why_low: t('fb.why_low'), why_high: t('fb.why_high'), reasons } };
}

// testo del riquadro: quello del server, altrimenti quello della pagina
function words(r, kind) {
  const s = (r && r.text && typeof r.text === 'object') ? r.text : {};
  const pick = (k, fb) => (typeof s[k] === 'string' && s[k].trim() ? s[k] : t(fb));
  const reasons = Array.isArray(s.reasons) ? s.reasons.filter((x) => x && typeof x.id === 'string' && typeof x.label === 'string' && x.label.trim()).slice(0, 12) : [];
  return { q: pick('q', 'fb.q.' + kind), more: pick('more', 'fb.more'), send: pick('send', 'fb.send'), thanks: pick('thanks', 'fb.thanks'),
    why_low: pick('why_low', 'fb.why_low'), why_high: pick('why_high', 'fb.why_high'), reasons };
}

// ------------------------------------------------------------ il riquadro
function show(r) {
  if (box || obOpen()) return;
  cur = r; rating = 0; changes = 0; firstSent = false; sent = false; picked = new Set();
  const kind = KINDS.includes(r.kind) ? r.kind : 'general';
  tx = words(r, kind);
  const stars = el('div', { class: 'fbk-stars', role: 'group', 'aria-label': t('fb.label') });
  for (let n = 1; n <= 5; n++) {
    stars.append(el('button', { class: 'fbk-star', type: 'button', 'data-n': String(n), 'aria-pressed': 'false', 'aria-label': n === 1 ? t('fb.star1') : t('fb.star', { n }),
      html: STAR, onclick: () => pick(n), onmouseenter: () => hover(n), onfocus: () => hover(n) }));
  }
  stars.addEventListener('mouseleave', () => hover(0));
  stars.addEventListener('focusout', (e) => { if (!stars.contains(e.relatedTarget)) hover(0); });
  // col dito il campo è stretto: a vista la frase senza la parentesi finale («facoltativo»), che resta nell'etichetta per i lettori di schermo
  const slim = matchMedia('(max-width: 560px), (pointer: coarse)').matches;
  const ta = el('textarea', { class: 'fbk-ta', id: 'fbk-c', rows: slim ? '1' : '3', maxlength: '1000', placeholder: slim ? tx.more.replace(/\s*[(（][^()（）]*[)）]\s*$/, '') || tx.more : tx.more });
  // Invio manda, Maiuscolo + Invio va a capo
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(ta, 'invio'); } });
  const send = el('button', { class: 'fbk-send', type: 'button', text: tx.send, onclick: () => submit(ta) });
  box = el('section', { class: 'fbk', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'fbk-t', 'data-kind': kind, onkeydown: (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(false, 'esc'); } } },
    el('button', { class: 'fbk-x', type: 'button', 'aria-label': t('a11y.close'), html: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', onclick: () => close(false, 'x') }),
    el('p', { class: 'fbk-t', id: 'fbk-t', text: tx.q }),
    stars,
    tx.reasons.length ? el('div', { class: 'fbk-why', hidden: true },
      el('p', { class: 'fbk-wl', id: 'fbk-wl' }),
      el('div', { class: 'fbk-rs', role: 'group', 'aria-labelledby': 'fbk-wl' })) : null,
    el('div', { class: 'fbk-more', hidden: true },
      el('label', { class: 'fbk-l', for: 'fbk-c', text: tx.more }), ta, send),
    el('p', { class: 'fbk-ok', role: 'status', hidden: true, text: tx.thanks }));
  document.body.append(box);
  requestAnimationFrame(() => { if (!box) return; box.classList.add('on'); seen(); });
}

// il riquadro è davvero sullo schermo: lo si dice al server una volta (se la scheda è in secondo piano, appena torna davanti)
function seen() {
  const r = cur; if (!r || r.demo || !r.id || r.seen) return;
  if (document.visibilityState !== 'visible') {
    const on = () => { if (document.visibilityState === 'visible') { document.removeEventListener('visibilitychange', on); if (cur === r) seen(); } };
    document.addEventListener('visibilitychange', on); return;
  }
  r.seen = true;
  rpc('web_studio_feedback', { p: { op: 'seen', id: r.id, device: device() } }).catch(() => {});
}

function hover(n) {
  if (!box) return;
  box.querySelectorAll('.fbk-star').forEach((b) => b.classList.toggle('hot', Number(b.dataset.n) <= (n || rating)));
}

function pick(n) {
  if (!box || sent) return;
  if (rating && rating !== n) changes = Math.min(changes + 1, 50);
  rating = n;
  box.querySelectorAll('.fbk-star').forEach((b) => { const on = Number(b.dataset.n) <= n; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(Number(b.dataset.n) === n)); });
  hover(n);
  paintReasons();
  const more = box.querySelector('.fbk-more');
  if (more.hidden) { more.hidden = false; box.classList.add('rated'); }
  // la prima stella si salva subito (è quella che conta come «prima stella toccata»), i cambi dopo con una pausa breve
  clearTimeout(rateT);
  if (!firstSent) { firstSent = true; save(rateBody()); }
  else rateT = setTimeout(() => save(rateBody()), 450);
}

// motivi: quelli per 1–3 stelle o per 4–5 (più quelli per tutti); cambiando fascia si tengono solo quelli ancora mostrati
function shownReasons() { const w = rating >= 4 ? 'high' : 'low'; return tx.reasons.filter((x) => (x.when || 'all') === 'all' || x.when === w); }
function paintReasons() {
  const why = box && box.querySelector('.fbk-why'); if (!why) return;
  const list = shownReasons();
  const ids = new Set(list.map((x) => x.id));
  picked = new Set([...picked].filter((id) => ids.has(id)));
  why.hidden = !list.length;
  why.querySelector('.fbk-wl').textContent = rating >= 4 ? tx.why_high : tx.why_low;
  const rs = why.querySelector('.fbk-rs');
  rs.replaceChildren(...list.map((x) => el('button', { class: 'fbk-r', type: 'button', 'aria-pressed': String(picked.has(x.id)), 'data-id': x.id, text: x.label, onclick: (e) => toggle(x.id, e.currentTarget) })));
}
function toggle(id, b) {
  if (sent) return;
  if (picked.has(id)) picked.delete(id); else { if (picked.size >= MAX_REASONS) return; picked.add(id); }
  b.setAttribute('aria-pressed', String(picked.has(id)));
  clearTimeout(rateT);
  rateT = setTimeout(() => save(rateBody()), 600);
}

const rateBody = (extra) => ({ rating, star_changes: changes, ...(tx && tx.reasons.length ? { reasons: [...picked] } : {}), device: device(), ...(extra || {}) });

async function save(o, c = cur) {
  if (!c || c.demo || !c.id) return true;
  try {
    const r = await rpc('web_studio_feedback', { p: { op: 'rate', id: c.id, ...o } });
    return !!(r && r.ok);
  } catch (e) { return false; }
}

async function submit(ta, how) {
  if (!box || !rating || sent) return;
  clearTimeout(rateT);
  const btn = box.querySelector('.fbk-send');
  btn.disabled = true;
  const ok = await save(rateBody({ comment: ta.value.trim().slice(0, 1000), ...(how ? { close_how: how } : {}) }));
  if (!box) return;
  if (!ok) { btn.disabled = false; const m = box.querySelector('.fbk-ok'); m.textContent = t('fb.err'); m.hidden = false; return; }
  sent = true;
  box.classList.add('done');
  box.querySelector('.fbk-more').hidden = true;
  box.querySelector('.fbk-stars').hidden = true;
  const why = box.querySelector('.fbk-why'); if (why) why.hidden = true;
  const m = box.querySelector('.fbk-ok'); m.textContent = tx.thanks; m.hidden = false;
  setTimeout(() => close(true), 1800);
}

// quiet = chiusura senza dire niente al server (inviato, uscita dall'account); how = come l'ha chiuso la persona (x, esc)
function close(quiet, how) {
  if (!box) return;
  const b = box, was = cur;
  box = null; cur = null;
  clearTimeout(rateT);
  // X senza stelle: «non ora» (dopo tre di fila il server fa una pausa); con le stelle il voto è già salvato, si aggiunge come è stato chiuso
  if (!quiet && was && !was.demo && was.id && !rating) rpc('web_studio_feedback', { p: { op: 'dismiss', id: was.id, close_how: how || 'x', device: device() } }).catch(() => {});
  else if (!quiet && was && !was.demo && was.id && rating && !sent) save(rateBody({ close_how: how || 'x' }), was);
  b.classList.remove('on');
  setTimeout(() => b.remove(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220);
}
