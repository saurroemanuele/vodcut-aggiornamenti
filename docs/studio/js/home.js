// NoonFrame Studio · Home: video che si caricano solo quando servono, i 4 video di HappyWan che ruotano col glitch, linguetta in basso.
import { t, $, $$, nfmt, dfmt, reducedMotion, saveData } from './core.js';
import { D, bestOffer, isPaid } from './data.js';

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

// ------------------------------------------------------------ linguetta sotto il video (Pannello): cambia con chi guarda
export function paintTab() {
  const o = bestOffer();
  const set = (k, v) => $$(`[data-o="${k}"]`).forEach((x) => { x.textContent = v; });
  const cta = $('[data-o="tcta"]');
  if (!D.user) {
    set('tkick', t('tab.free_kick'));
    set('tl1', t('tab.guest'));
    set('tl2', t('tab.free_l2'));
    cta.textContent = t('tab.guest');
    cta.dataset.act = 'signup';
  } else if (!isPaid() && o) {
    set('tkick', '−' + o.pct + '%');
    set('tl1', t('tab.free'));
    set('tl2', t(D.offers.filter((x) => x.kind === 'plan').length > 1 ? 'offer.all' : 'offer.first'));
    cta.textContent = t('tab.free.cta', { n: o.pct });
    cta.dataset.act = 'plans';
  } else {
    const a = D.acct;
    set('tkick', a ? nfmt(a.balance) : '');
    set('tl1', t('tab.credits'));
    set('tl2', a && isPaid() && a.nextGrant ? t('tab.renew', { d: dfmt(a.nextGrant) }) : (a && !isPaid() ? t('tab.more') : ''));
    // con un abbonamento: i crediti che hai e la ricarica (il piano più grande lo propone la scheda sopra)
    cta.textContent = isPaid() ? t('pop.topup') : t('promo.plans');
    cta.dataset.act = isPaid() ? 'topup' : 'plans';
  }
  // il timer nella linguetta solo per chi vede lo sconto
  $$('[data-o="ttimer"]').forEach((x) => { x.hidden = !(D.user && !isPaid() && o && o.endsAt); });
}
