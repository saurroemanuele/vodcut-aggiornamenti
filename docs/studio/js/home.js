// NoonFrame Studio · Home: video che si caricano solo quando servono, i 4 video di HappyWan che ruotano col glitch, linguetta in basso.
import { t, $, $$, nfmt, eur, reducedMotion, saveData } from './core.js';
import { D, bestOffer, isPaid, upsell, upBig, salePlans } from './data.js';

const SLIDE_MS = 5040;          // 12 battiti da 420 ms, come nel prototipo
let active = true;              // la Home è la vista aperta
let cur = 0, slideT = 0;

const still = () => reducedMotion() || saveData();

export function initHome() {
  lazyVideos();
  hero();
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
