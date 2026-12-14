// NoonFrame Studio · Home: video che si caricano solo quando servono, i 4 video di HappyWan che ruotano col glitch, linguetta in basso,
// schede "Novità" scritte dal pannello admin.
import { t, $, $$, nfmt, eur, reducedMotion, saveData, el, on, LANG } from './core.js';
import { D, bestOffer, isPaid, upsell, upBig, salePlans } from './data.js';
import { pub } from './session.js';

const SLIDE_MS = 5040;          // 12 battiti da 420 ms, come nel prototipo
let active = true;              // la Home è la vista aperta
let cur = 0, slideT = 0;

const still = () => reducedMotion() || saveData();

export function initHome() {
  lazyVideos();
  hero();
  panels();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stopSlides(); pauseAll(); } else if (active) { resumeVisible(); startSlides(); }
  });
}

export function setHomeActive(on) {
  active = on;
  if (on) { resumeVisible(); startSlides(); } else { stopSlides(); pauseAll(); }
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
function pauseAll() { $$('video').forEach((v) => { if (!v.paused) v.pause(); }); }
function resumeVisible() {
  seen.forEach((v) => play(v));
  const hv = heroVideos()[cur];
  if (hv && heroSeen) play(hv);
}

// ------------------------------------------------------------ Novità: le schede le decide il pannello admin (Studio › Pannelli speciali)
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
      a.style.setProperty('--hc', KIND_COLOR[p.kind] || KIND_COLOR.annuncio);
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
      $$('video.lv', a).forEach((v) => { if (seen.has(v) && active && !document.hidden) play(v); });
    }
    ref = a;
  }
  box.hidden = !cards.length;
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
    // etichetta e bottone: se il testo manca sparisce tutto il riquadro, non solo la scritta
    const wrap = x.closest('.b3, .chip-gold, .chip-pink-l, .chip-dark');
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
  glitch();
}

// stesso glitch del prototipo: scatti brevi su video, barre colorate e titolo
function glitch() {
  if (reducedMotion()) return;
  const st = (k) => k.map((f) => ({ ...f, easing: 'steps(1,end)' }));
  const r = (n) => Math.round((Math.random() * 2 - 1) * n);
  const tr = $('#hero-track'), g = $('#hero-glitch'), tx = $('#hero-text');
  tr && tr.animate(st([
    { transform: 'translateX(-5px)', filter: 'saturate(1.4) hue-rotate(12deg)' },
    { transform: 'translateX(4px)', filter: 'saturate(1.2)' },
    { transform: 'translateX(-2px)', filter: 'none' },
    { transform: 'none', filter: 'none' },
  ]), { duration: 240 });
  if (g) {
    g.animate(st([{ opacity: 0.28 }, { opacity: 0.14 }, { opacity: 0 }, { opacity: 0 }]), { duration: 240 });
    $$('[data-gbar]', g).forEach((b) => b.animate(st([0, 1].map(() => ({ transform: `translateX(${r(8)}%) scaleY(.4)` })).concat([{ transform: 'none' }])), { duration: 240 }));
  }
  tx && tx.animate(st([
    { transform: `translateX(${r(3)}px)`, filter: 'drop-shadow(-2px 0 0 rgba(255,40,150,.6)) drop-shadow(2px 0 0 rgba(0,229,255,.6))' },
    { transform: 'none', filter: 'none' },
  ]), { duration: 160 });
}

// ------------------------------------------------------------ linguetta sotto il video (Pannello): cambia con chi guarda.
// Il saldo dei crediti non sta qui (si vede dal menu del profilo): qui c'è solo la proposta.
export function paintTab() {
  const o = bestOffer();
  const set = (k, v) => $$(`[data-o="${k}"]`).forEach((x) => { x.textContent = v; });
  const cta = $('[data-o="tcta"]');
  const go = (text, a, pick) => { cta.textContent = text; cta.dataset.act = a; if (pick) cta.dataset.pick = pick; else delete cta.dataset.pick; };
  const tab = cta.closest('.tab');
  if (tab) tab.classList.toggle('wait', !!D.user && !D.acct && !D.err);
  const u = upsell(), big = upBig(u);
  if (!D.user) {
    set('tkick', t('tab.free_kick'));
    set('tl1', t('tab.guest'));
    set('tl2', t('tab.free_l2'));
    go(t('tab.guest'), 'signup');
  } else if (!isPaid() && o) {
    set('tkick', '−' + o.pct + '%');
    set('tl1', t('tab.free'));
    set('tl2', t(D.offers.filter((x) => x.kind === 'plan').length > 1 ? 'offer.all' : 'offer.first'));
    go(t('tab.free.cta', { n: o.pct }), 'plans');
  } else if (u && u.kind === 'plan') {
    // il piano sopra il tuo: ×2,5 · Crediti con Ultimate · 8.000 al mese invece di 3.200
    set('tkick', big);
    set('tl1', big ? t('tab.up', { p: u.plan.name }) : t('nav.up', { p: u.plan.name }));
    set('tl2', big ? t('tab.up_l2', { a: nfmt(u.to), b: nfmt(u.from) }) : t('promo.sub_up', { p: u.plan.name }));
    go(t('nav.up', { p: u.plan.name }), 'up');
  } else if (u) {
    // piano più grande: la ricarica che conviene di più
    set('tkick', big);
    set('tl1', t('tab.credits'));
    set('tl2', t('promo.sub_pack', { price: eur(u.price) }));
    go(t('pop.topup'), 'topup', u.id);
  } else {
    // senza abbonamento e senza sconti: quanti crediti al mese dà il piano più piccolo
    const sp = salePlans()[0];
    set('tkick', sp && sp.monthly ? nfmt(sp.monthly) : '');
    set('tl1', sp && sp.monthly ? t('up.month') : t('tab.free'));
    set('tl2', sp && sp.monthly ? t('tab.free_l2b', { p: sp.name, price: eur(sp.price) }) : t('tab.more'));
    go(t('promo.plans'), 'plans');
  }
  // il timer nella linguetta solo per chi vede lo sconto
  $$('[data-o="ttimer"]').forEach((x) => { x.hidden = !(D.user && !isPaid() && o && o.endsAt); });
}
