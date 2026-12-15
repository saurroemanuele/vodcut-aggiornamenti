// NoonFrame Studio · Home: Novità scritte dal pannello admin, "Cosa creiamo oggi?" (porta testo, file o link allo strumento giusto),
// il riquadro con i 4 video di HappyWan che ruotano, la scheda dell'offerta che cambia con chi guarda. Video solo quando si vedono.
import { t, $, $$, nfmt, eur, reducedMotion, saveData, el, on, LANG } from './core.js';
import { D, bestOffer, isPaid, upsell, upBig, salePlans, planOf } from './data.js';
import { pub } from './session.js';

const SLIDE_MS = 5040;
let active = true;              // la Home è la vista aperta
let cur = 0, slideT = 0;
// dove portano i comandi del campo: li decide app.js (Crea video con la frase, lo strumento con i file, Clip con il link)
let NAV = { prompt() {}, files() {}, tool() {}, link() {} };

const still = () => reducedMotion() || saveData();

export function initHome(nav) {
  if (nav) NAV = nav;
  lazyVideos();
  hero();
  panels();
  composer();
  hoverVideos();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stopSlides(); pauseAll(); } else if (active) { resumeVisible(); startSlides(); }
  });
}

export function setHomeActive(v) {
  active = v;
  if (v) { resumeVisible(); startSlides(); } else { stopSlides(); pauseAll(); }
}

// ------------------------------------------------------------ video delle novità: partono quando si vedono, si fermano quando escono
const seen = new Set();
let io = null;
function lazyVideos() {
  if (!('IntersectionObserver' in window)) return;
  io = new IntersectionObserver((list) => {
    for (const e of list) {
      const v = e.target;
      if (e.isIntersecting) { seen.add(v); if (active && !document.hidden) play(v); } else { seen.delete(v); v.pause(); }
    }
  }, { rootMargin: '120px 0px', threshold: 0.15 });
  $$('video.lv').forEach((v) => io.observe(v));
}
function load(v) {
  if (v.dataset.src && !v.getAttribute('src')) { v.src = v.dataset.src; v.load(); }
}
function play(v) {
  if (still()) return;          // poco movimento o risparmio dati: resta l'immagine
  load(v);
  v.muted = true;
  const p = v.play();
  if (p && p.catch) p.catch(() => { /* il browser non vuole: resta l'immagine */ });
}
function pauseAll() { $$('.home video').forEach((v) => { if (!v.paused) v.pause(); }); }
function resumeVisible() {
  seen.forEach((v) => play(v));
  const hv = heroVideos()[cur];
  if (hv && heroSeen) play(hv);
}

// idee da provare: il video parte quando ci passi sopra (con "meno movimento" o "risparmio dati" resta l'immagine)
function hoverVideos() {
  const box = $('.home');
  if (!box) return;
  box.addEventListener('pointerover', (e) => {
    const c = e.target.closest('[data-vid]');
    if (!c || c.querySelector('video') || still()) return;
    const v = el('video', { src: '/studio/media/' + c.dataset.vid + '.mp4', playsinline: true, loop: true, autoplay: true, 'aria-hidden': 'true', tabindex: '-1' });
    v.muted = true;
    c.querySelector('img').after(v);
    c.addEventListener('pointerleave', () => v.remove(), { once: true });
  });
}

// ------------------------------------------------------------ Novità: le schede le decide il pannello admin (Studio › Pannelli)
// public.studio_panels_get risponde con i pannelli accesi, già nella lingua della pagina: una modifica nel pannello si vede alla
// prossima apertura, senza ripubblicare il sito. Senza risposta restano le schede della pagina (il contest resta nascosto).
// I pannelli "solo team" (oggi il contest, finché non c'è la decisione sul regolamento) arrivano solo agli account del team.
const PANELS_KEY = 'nf.studio.panels.' + LANG;
const KIND_COLOR = { contest: '#FFC94D', creators: '#FF5A5F', discord: '#B9A2FF', annuncio: '#B9A2FF' };
const okLink = (u) => typeof u === 'string' && (/^https:\/\/[^\s<>"']+$/i.test(u) || /^mailto:[^\s<>"']+$/i.test(u));
function panels() {
  const box = $('#news');
  if (!box) return;
  // quello che la pagina ha di suo: serve per tornare indietro quando un pannello non ha un link
  $$('.nc[data-panel]', box).forEach(keepDefaults);
  // l'ultima risposta (solo i pannelli per tutti), così una scheda spenta non compare per un attimo
  try { const c = JSON.parse(localStorage.getItem(PANELS_KEY) || 'null'); if (Array.isArray(c)) applyPanels(c); } catch (e) { /* niente */ }
  loadPanels();
  on('session', loadPanels);   // entrato o uscito: i pannelli "solo team" cambiano
}
async function loadPanels() {
  const list = await pub('studio_panels_get', { p_lang: LANG });
  if (!Array.isArray(list)) return;
  try { localStorage.setItem(PANELS_KEY, JSON.stringify(list.filter((p) => p && !p.test))); } catch (e) { /* spazio pieno: pazienza */ }
  applyPanels(list);
}
function keepDefaults(a) {
  a.dataset.dh = a.getAttribute('href') || '#';
  a.dataset.da = a.dataset.act || '';
  a.dataset.dt = a.getAttribute('target') || '';
}
function applyPanels(list) {
  const box = $('#news'), tpl = $('#nc-tpl');
  list = list.filter((p) => p && typeof p.id === 'string' && p.text && typeof p.text === 'object');
  const want = new Set(list.map((p) => p.id));
  $$('.nc[data-panel]', box).forEach((a) => { if (!want.has(a.dataset.panel)) { if (a.classList.contains('nc-gen')) a.remove(); else a.hidden = true; } });
  const cards = [];
  for (const p of list) {
    let a = $$('.nc[data-panel]', box).find((x) => x.dataset.panel === p.id);
    if (!a) {
      if (!tpl) continue;
      a = tpl.content.firstElementChild.cloneNode(true);
      a.dataset.panel = p.id;
      a.style.setProperty('--nc', KIND_COLOR[p.kind] || KIND_COLOR.annuncio);
      keepDefaults(a);
    }
    fillPanel(a, p);
    a.hidden = false;
    cards.push(a);
  }
  // stesso ordine del pannello; si sposta solo quello che non è già al suo posto (un video spostato si ferma)
  let ref = tpl || null;
  for (let i = cards.length - 1; i >= 0; i--) {
    const a = cards[i];
    if (a.parentNode !== box || nextShown(a) !== ref) {
      box.insertBefore(a, ref);
      $$('video.lv', a).forEach((v) => { if (io) io.observe(v); if (seen.has(v) && active && !document.hidden) play(v); });
    }
    ref = a;
  }
  box.hidden = !cards.length;
  paintRow();
}
function nextShown(a) {
  let n = a.nextElementSibling;
  while (n && n.hidden && n.tagName !== 'TEMPLATE') n = n.nextElementSibling;
  return n;
}
function fillPanel(a, p) {
  const T = p.text;
  $$('[data-pf]', a).forEach((x) => {
    const v = typeof T[x.dataset.pf] === 'string' ? T[x.dataset.pf] : '';
    x.textContent = v;
    x.hidden = !v;
    // etichetta: se il testo manca sparisce tutto il riquadro, non solo la scritta
    const wrap = x.closest('.nc-chip');
    if (wrap && wrap !== x) wrap.hidden = !v;
  });
  const date = $('.nc-date', a);
  if (date) date.hidden = !$$('[data-pf]', date).some((x) => !x.hidden);
  const link = okLink(p.link) ? p.link : '';
  if (link) {
    a.setAttribute('href', link);
    delete a.dataset.act;
    const ext = /^https:/i.test(link) && !link.startsWith(location.origin + '/');
    if (ext) { a.target = '_blank'; a.rel = 'noopener'; } else { a.removeAttribute('target'); a.removeAttribute('rel'); }
  } else {
    a.setAttribute('href', a.dataset.dh || '#');
    if (a.dataset.da) a.dataset.act = a.dataset.da; else delete a.dataset.act;
    if (a.dataset.dt) { a.target = a.dataset.dt; a.rel = 'noopener'; } else { a.removeAttribute('target'); a.removeAttribute('rel'); }
  }
  // "Solo team": il pannello lo vede solo chi è nel team (ambiente di prova), mai gli utenti
  let tag = $('.nc-team', a);
  if (p.test && !tag) { tag = el('span', { class: 'nc-team' }, t('news.team')); $('.nc-m', a).append(tag); }
  if (tag) tag.hidden = !p.test;
}
// quante schede si vedono nella riga (pannelli + offerta): decide le colonne
function paintRow() {
  const row = $('.nrow');
  if (!row) return;
  const n = $$('.nrow .nc').filter((x) => !x.hidden && !x.closest('[hidden]')).length;
  row.dataset.n = String(Math.min(n, 4));
  const sec = row.closest('.hsec');
  if (sec) sec.hidden = !n;
}

// ------------------------------------------------------------ "Cosa creiamo oggi?": schede, frase, file, link
function composer() {
  const box = $('#cbox');
  if (!box) return;
  const tabs = $$('.ct', box);
  const pick = (k, focus) => {
    tabs.forEach((b) => {
      const sel = b.dataset.ct === k;
      b.classList.toggle('on', sel);
      b.setAttribute('aria-selected', String(sel));
      b.tabIndex = sel ? 0 : -1;
      if (sel && focus) b.focus();
    });
    $$('.cp', box).forEach((p) => { p.hidden = p.dataset.cp !== k; });
  };
  tabs.forEach((b) => b.addEventListener('click', () => pick(b.dataset.ct)));
  $('.ctabs', box).addEventListener('keydown', (e) => {
    const i = tabs.findIndex((b) => b.classList.contains('on'));
    let n = -1;
    if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = tabs.length - 1;
    if (n < 0) return;
    e.preventDefault();
    pick(tabs[n].dataset.ct, true);
  });
  const ta = $('#c-p'), url = $('#c-url');
  let last = 0;
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-c]');
    if (!b) return;
    const c = b.dataset.c;
    if (c === 'go') NAV.prompt(ta.value.trim());
    else if (c === 'clip') NAV.link(url.value.trim());
    else if (c === 'files') NAV.tool(b.dataset.tool);
    else if (c === 'idea') {
      // una delle idee di Crea video (tr.ex.1–8), mai la stessa due volte di fila
      let n = last;
      while (n === last) n = 1 + Math.floor(Math.random() * 8);
      last = n;
      ta.value = t('tr.ex.' + n);
      ta.focus();
    }
  });
  ta.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); NAV.prompt(ta.value.trim()); } });
  url.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); NAV.link(url.value.trim()); } });
  // file trascinati sul riquadro: si apre lo strumento e i file partono lì (accesso, regole e prezzo li gestisce lo strumento)
  $$('.c-drop', box).forEach((z) => {
    z.addEventListener('dragover', (e) => { e.preventDefault(); z.classList.add('over'); });
    z.addEventListener('dragleave', (e) => { if (!z.contains(e.relatedTarget)) z.classList.remove('over'); });
    z.addEventListener('drop', (e) => {
      e.preventDefault();
      z.classList.remove('over');
      const fl = Array.from((e.dataTransfer && e.dataTransfer.files) || []);
      if (fl.length) NAV.files(z.dataset.tool, fl); else NAV.tool(z.dataset.tool);
    });
  });
}

// ------------------------------------------------------------ in evidenza: 4 video di HappyWan
const heroVideos = () => $$('#hero-track video');
let heroSeen = false;
function hero() {
  const track = $('#hero-track');
  if (!track) return;
  // solo quando il riquadro si vede: niente download di video che nessuno guarda
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((list) => {
      heroSeen = list.some((e) => e.isIntersecting);
      if (heroSeen && active && !document.hidden) { play(heroVideos()[cur]); startSlides(); } else { stopSlides(); heroVideos().forEach((v) => v.pause()); }
    }, { threshold: 0.2 }).observe(track);
  }
  $$('.hd[data-slide]').forEach((b) => b.addEventListener('click', () => { go(Number(b.dataset.slide)); startSlides(); }));
}
function startSlides() {
  stopSlides();
  if (still() || !heroSeen) return;
  slideT = setInterval(() => go((cur + 1) % heroVideos().length), SLIDE_MS);
}
function stopSlides() { clearInterval(slideT); slideT = 0; }

function go(n) {
  if (n === cur) return;
  const slides = $$('#hero-track .hs'), vids = heroVideos(), dots = $$('.hd[data-slide]');
  const prev = vids[cur];
  cur = n;
  slides.forEach((s, i) => s.classList.toggle('on', i === n));
  dots.forEach((d, i) => { d.classList.toggle('on', i === n); d.setAttribute('aria-current', i === n ? 'true' : 'false'); });
  const v = vids[n];
  if (v) { try { v.currentTime = 0; } catch (e) { /* non ancora caricato */ } play(v); }
  // il prossimo si prepara in anticipo, così il cambio non resta nero
  const next = vids[(n + 1) % vids.length];
  if (next && !still()) { next.preload = 'auto'; load(next); }
  setTimeout(() => prev && prev !== v && prev.pause(), 700);
}

// ------------------------------------------------------------ scheda dell'offerta (in fondo alle Novità e nella barra laterale): cambia con chi guarda.
// Ospite o senza abbonamento: lo sconto sul primo mese se c'è, altrimenti il piano più piccolo. Abbonato: il piano sopra il suo,
// o la ricarica che conviene se ha già il più grande (agli abbonati si propone sempre qualcosa). Prezzi solo dal catalogo vero.
export function paintOc() {
  const o = bestOffer(), paid = isPaid(), u = upsell(), big = upBig(u);
  let k = '', ti = '', s = '', cta = '', act = 'plans', pick = '';
  const wait = !!D.user && !D.acct && !D.err;   // mentre arrivano piano e crediti niente proposta sbagliata
  if (wait) { /* niente */ } else if (!paid) {
    if (o) {
      const p = planOf(o.plan);
      if (p) { k = '−' + o.pct + '%'; ti = t('oc.first', { p: p.name, price: eur(o.price) }); s = t('oc.then', { price: eur(o.fullPrice) }); cta = t('promo.plans'); }
    }
    if (!ti) {
      const sp = salePlans()[0];
      if (sp) { ti = t('oc.plan', { p: sp.name, price: eur(sp.price) }); s = sp.monthly ? t('oc.credits', { n: nfmt(sp.monthly) }) : ''; cta = t('promo.plans'); }
    }
  } else if (u && u.kind === 'plan') {
    k = big;
    ti = t('nav.up', { p: u.plan.name });
    s = big ? t('oc.upc', { a: nfmt(u.to), b: nfmt(u.from) }) : t('promo.sub_up', { p: u.plan.name });
    cta = t('nav.up', { p: u.plan.name });
    act = 'up';
  } else if (u) {
    k = big;
    ti = t('pop.topup');
    s = t('promo.sub_pack', { price: eur(u.price) });
    cta = t('pop.topup');
    act = 'topup';
    pick = u.id;
  }
  const set = (key, v) => $$(`[data-oc="${key}"]`).forEach((x) => { x.textContent = v; x.hidden = !v; });
  set('k', k); set('t', ti); set('s', s); set('cta', cta);
  $$('[data-oc-go]').forEach((x) => { x.dataset.act = act; if (pick) x.dataset.pick = pick; else delete x.dataset.pick; });
  $$('[data-oc-box]').forEach((x) => { x.hidden = !ti; });
  paintRow();
}
