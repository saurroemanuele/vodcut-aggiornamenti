// NoonFrame · pagina d'ingresso: la barra. Si scrive un'idea e si sceglie il modello, oppure si incolla il link di un video: con un clic si passa
// da una cosa all'altra e quello che era scritto resta. «Genera» e «Crea le clip» portano in Studio con tutto già al suo posto (docs/studio/js/
// arrivo.js): qui non si fa partire e non si paga niente.
// La forma sta in tools/landing/page.html, qui la si trova dai data-*:
//   form[data-bar]  [data-tool]  textarea[data-p]  input[data-v]  [data-vl] (logo della piattaforma)  [data-e] (frase d'errore)
//   button[data-dd="m"] (modello)  button[data-dd="a"] (formato)  [data-when="testo|clip"] (pezzi che servono solo in un caso)
import { CFG, t, $, $$ } from '../studio/js/core.js';
import { esc, ic, mlogo, fmt } from '../studio/js/ui.js';
import { hit } from '../studio/js/session.js';
import { readLink, platLogo } from '../studio/js/clip-link.js';
import { pack } from '../studio/js/pacco.js';
import { openMenu, closeMenu } from './menu.js';
import { TOOLS } from './dati.js';

const PMAX = 5000;                                                     // la frase più lunga che un modello accetta
const FINE = matchMedia('(hover: hover) and (pointer: fine)');         // col dito il campo non prende il fuoco da solo: aprirebbe la tastiera
const PH = { crea: 'tr.ph.t2v', foto: 'tr.ph.t2i', voce: 'tr.ph.tts', musica: 'tr.ph.music', sfx: 'tr.ph.sfx' };
const S = { t: 'crea', m: {}, a: {} };                                 // strumento; modello e formato scelti, uno per strumento
let F = null, P = null, V = null, MS = [], NEW = new Set();

// ------------------------------------------------------------ verso Studio
// il codice di un creator che non è salvato sul dispositivo viaggia nell'indirizzo (docs/consenso.js)
export function studio(h) {
  const u = new URL(CFG.links.studio, location.href), CK = window.NFConsenso;
  u.hash = h;
  return CK ? CK.codice.porta(u.href) : u.href;
}
// chi comincia a scrivere fra poco apre Studio: la pagina si prende prima
let warm = false;
function ready() {
  if (warm) return;
  warm = true;
  document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', href: CFG.links.studio }));
}

// ------------------------------------------------------------ modelli e formati
const of = (tool) => MS.filter((m) => m.t === tool);
const cur = () => of(S.t).find((m) => m.id === S.m[S.t]) || of(S.t)[0] || null;
const ratio = (m) => (m && m.a ? (m.a.includes(S.a[S.t]) ? S.a[S.t] : m.a[0]) : '');
function shape(v) {
  const [a, b] = String(v).split(':').map(Number), k = 13;
  return a > 0 && b > 0 ? `<span class="ar" style="width:${a >= b ? k : Math.max(5, Math.round((k * a) / b))}px;height:${a >= b ? Math.max(5, Math.round((k * b) / a)) : k}px"></span>` : '';
}
export const price = ([n, u]) => t(u === 's' && n === 1 ? 's.p.s1' : 's.p.' + u, { n: fmt(n) });
const line = (m) => ({ v: m.id, html: `${mlogo(m.l)}<span class="mnu-n">${esc(m.n)}</span><span class="mnu-p num">${esc(price(m.p))}</span>` });
function pickModel(b) {
  const l = of(S.t), fresh = l.filter((m) => NEW.has(m.id));
  openMenu(b, {
    title: t('s.model'), wide: true, cur: (cur() || {}).id,
    groups: fresh.length ? [{ t: esc(t('home.new')), l: fresh.map(line) }, { t: esc(t('nav.' + (S.t === 'crea' ? 'video' : 'images'))), l: l.filter((m) => !NEW.has(m.id)).map(line) }] : [{ t: '', l: l.map(line) }],
    pick: (id) => { S.m[S.t] = id; paint(); },
  });
}
function pickRatio(b) {
  const m = cur();
  if (!m || !m.a) return;
  openMenu(b, { title: t('tr.p.aspect_ratio'), cur: ratio(m), groups: [{ t: '', l: m.a.map((v) => ({ v, html: `<span class="ar-w">${shape(v)}</span><span class="mnu-n num">${esc(v)}</span>` })) }], pick: (v) => { S.a[S.t] = v; paint(); } });
}
// i modelli della pagina, e quelli nuovi della vetrina (vanno per primi nel menu)
export function setModels(ms, fresh) {
  MS = ms || [];
  NEW = new Set(fresh || []);
  if (F) paint();
}

// ------------------------------------------------------------ disegno
function paint() {
  const clip = S.t === 'clip', m = clip ? null : cur();
  F.dataset.t = S.t;
  for (const b of $$('[data-tool]', F)) { const on = b.dataset.tool === S.t; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }
  for (const x of $$('[data-when]', F)) { const on = (x.dataset.when === 'clip') === clip; x.classList.toggle('off', !on); x.inert = !on; }
  if (!m) return;
  P.placeholder = t(PH[S.t]);
  const bm = $('[data-dd="m"]', F), ba = $('[data-dd="a"]', F), r = ratio(m);
  if (bm) { bm.innerHTML = `${mlogo(m.l)}<span class="dd-n">${esc(m.n)}</span>${ic('chev', 14, 2)}`; bm.setAttribute('aria-label', `${t('s.model')}: ${m.n}`); }
  if (ba) {
    ba.disabled = !r;
    ba.innerHTML = r ? `<span class="ar-w">${shape(r)}</span><span class="num">${esc(r)}</span>${ic('chev', 14, 2)}` : `<span class="num">${esc(t('s.auto'))}</span>`;
    ba.setAttribute('aria-label', `${t('tr.p.aspect_ratio')}: ${r || t('s.auto')}`);
  }
}
// la frase d'errore ha sempre il suo posto: comparendo non sposta niente
function say(s) { const e = $('[data-e]', F); if (e && e.textContent !== s) e.textContent = s; F.classList.toggle('bad', !!s); V.setAttribute('aria-invalid', !!s); }

export function setTool(x, focus) {
  if (!F || (x !== 'clip' && !TOOLS.includes(x))) return;
  closeMenu();
  S.t = x;
  say('');
  paint();
  if (focus) (x === 'clip' ? V : P).focus({ preventScroll: focus !== 'show' });
}
// un'altra parte della pagina riempie la barra: una frase col suo modello (dalla vetrina), o solo lo strumento
export function fill({ tool, model, text }) {
  if (model) S.m[tool] = model;
  if (text != null) P.value = text;
  setTool(tool, FINE.matches ? 'show' : false);
}

// ------------------------------------------------------------ il link di un video
const platOf = (u) => (/twitch\.tv/.test(u) ? 'twitch' : /kick\.com/.test(u) ? 'kick' : /drive\.google/.test(u) ? 'drive' : /youtu/.test(u) ? 'youtube' : '');
function linkSeen() {
  const r = readLink(V.value), box = $('[data-vl]', F), p = r.url ? platOf(r.url) : '';
  if (box && box.dataset.p !== p) { box.dataset.p = p; box.innerHTML = platLogo(p, 18); }
  if (!V.value.trim() || r.url) say('');
}

function send() {
  if (S.t === 'clip') {
    const r = readLink(V.value);
    if (r.err) { say(t(r.err)); V.focus(); return; }
    hit('tab', 'lp_clip');
    go(r.url ? '#da=' + pack({ t: 'clip', v: r.url }) : '#clip');
    return;
  }
  const m = cur(), p = P.value.trim().slice(0, PMAX);
  hit('tab', 'lp_genera');
  if (!m) { go('#' + S.t); return; }
  if (!p) { go(`#${S.t}/${m.id}`); return; }
  const x = { t: S.t, m: m.id, p, e: 1 };
  if (m.a && m.a.includes(S.a[S.t])) x.a = { aspect_ratio: S.a[S.t] };
  go('#da=' + pack(x));
}
function go(h) { F.classList.add('go'); location.href = studio(h); }

// ------------------------------------------------------------ avvio
export function init(form, ms, fresh) {
  F = form; P = $('[data-p]', F); V = $('[data-v]', F);
  setModels(ms, fresh);
  F.addEventListener('submit', (e) => { e.preventDefault(); if (!F.classList.contains('go')) send(); });
  F.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) { const box = e.target.closest('[data-field]'); if (box && !e.target.closest('textarea, input')) (S.t === 'clip' ? V : P).focus(); return; }
    if (b.dataset.tool) setTool(b.dataset.tool, FINE.matches);
    else if (b.dataset.dd === 'm') pickModel(b);
    else if (b.dataset.dd === 'a') pickRatio(b);
  });
  // le scelte sopra la barra sono un gruppo solo: con le frecce si passa da una all'altra
  F.addEventListener('keydown', (e) => {
    const b = e.target.closest('[data-tool]');
    if (b) {
      const l = $$('[data-tool]', F), i = l.indexOf(b), to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: l.length - 1 }[e.key];
      if (to == null) return;
      e.preventDefault();
      const n = l[(to + l.length) % l.length];
      setTool(n.dataset.tool);
      n.focus();
      return;
    }
    // Invio manda, Maiuscolo + Invio va a capo; mentre si compone una lettera (accenti, tastiere asiatiche) Invio non è un invio
    if (e.target === P && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!F.classList.contains('go')) send(); }
  });
  for (const x of [P, V]) x.addEventListener('focus', ready, { once: true });
  V.addEventListener('input', linkSeen);
  // chi incolla nella frase il link di un video vuole le clip: si passa al Clipping col link già dentro
  P.addEventListener('paste', (e) => {
    const s = ((e.clipboardData && e.clipboardData.getData('text')) || '').trim();
    if (P.value.trim() || !s || /\s/.test(s) || !readLink(s).url) return;
    e.preventDefault();
    V.value = s;
    setTool('clip', true);
    linkSeen();
  });
  addEventListener('pageshow', () => { F.classList.remove('go'); linkSeen(); });   // tornando indietro da Studio la barra è di nuovo pronta
  paint();
}
