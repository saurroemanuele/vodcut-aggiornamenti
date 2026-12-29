// NoonFrame · la pagina d'ingresso di noonframe.com: l'avvio. Ogni scena sta nel suo file e non conosce le altre; qui si mettono in fila e si tiene quello
// che non è di nessuna: le misure quando cambia la finestra, la lingua, la finestra dei cookie, i numeri delle visite.
// La pagina la scrive tools/landing/build.py, già piena: anche senza questi script si legge tutto e i link portano in Studio.
import { CFG, LANG, t, $, $$, on } from '../studio/js/core.js';
import { signedIn, hit } from '../studio/js/session.js';
import { esc, goTo } from '../studio/js/ui.js';
import { dots } from '../studio/js/nome.js';
import { shows } from './dati.js';
import { TEL, lim, halt } from './base.js';
import { watch, plan } from './video.js';
import { X, start, needModels } from './vivo.js';
import { openMenu } from './menu.js';
import { mount } from './clip.js';
import { init as sheet } from './foglio.js';
import * as Bar from './barra.js';
import * as Scene from './scene.js';
import * as Sala from './sala.js';
import * as Taglio from './taglio.js';
import * as Esempi from './esempi.js';
import * as Suoni from './suoni.js';
import * as Provini from './provini.js';
import * as Piani from './piani.js';

const ROOT = document.documentElement, MAIN = $('main'), FILA = $('.fila'), ROW = $('.fila-n'), TEXT = document.createRange(), NEWS = $('#novita');
const fresh = () => shows(X.vetrina, X.strumenti, X.modelli).filter((s) => s.fresh).map((s) => s.id);

// ------------------------------------------------------------ le clip in fila. Sul computer scorrono di lato mentre si scende, sul telefono col dito
let wide = 0;   // quanto sporge la fila
function slide(y, vh) {
  if (TEL.matches) { if (ROW.style.transform) ROW.style.transform = ''; return; }
  const p = Scene.span($('#clip'));
  if (!p) return;
  const a = p[0] - vh * .4, b = p[1] - vh * .3;
  if (y > a - vh && y < b + vh) ROW.style.transform = `translate3d(${(-wide * lim((y - a) / (b - a))).toFixed(1)}px,0,0)`;
}

// ------------------------------------------------------------ le misure. Sul telefono l'altezza cambia mentre si scorre (le barre del browser): lì conta
// solo la larghezza
let W = 0, H = 0;
function fit() {
  // … o un cambio grande, che non sono le barre: la finestra di un'app che si apre del tutto, lo schermo diviso. Se si accorcia mentre si scrive è la tastiera
  const grow = innerHeight - H;
  if (innerWidth === W && (TEL.matches ? Math.abs(grow) < 150 || (grow < 0 && (document.activeElement || ROOT).matches('input, textarea')) : !grow)) return;
  W = innerWidth;
  H = innerHeight;
  Scene.pin();
  FILA.tabIndex = TEL.matches ? 0 : -1;
  Provini.layout();
  Taglio.resize();
  Sala.resize();
  Bar.refit();
  Esempi.layout();
  Suoni.resize();
  // le clip partono, e si spengono, subito dopo le parole: quanto è largo il titolo lo decide la lingua
  if (!TEL.matches) {
    TEXT.selectNodeContents($('.fila-t h2'));
    FILA.style.setProperty('--tx', `${Math.ceil(Math.max(TEXT.getBoundingClientRect().right, $('.fila-t .frec').getBoundingClientRect().right))}px`);
  }
  wide = Math.max(0, ROW.offsetWidth - W);
  Scene.measure();
}

// ------------------------------------------------------------ la finestra dei cookie (docs/consenso.js) esce dopo un attimo e sta sopra la barra: finché
// c'è, titolo e programma della prima scena le fanno posto
function cookies() {
  let n = null;
  const set = () => {
    const k = n && n.isConnected ? Math.max(0, Math.round(innerHeight - n.getBoundingClientRect().top)) : 0;
    ROOT.style.setProperty('--ck', `${k}px`);
    ROOT.classList.toggle('ck-alta', TEL.matches && k > innerHeight - 236);   // su uno schermo piccolo prende quasi tutto: il titolo aspetta
    Sala.resize();
  };
  const size = new ResizeObserver(set);
  new MutationObserver(() => {
    const k = $('#nf-consenso');
    if (k === n) return;
    if (n) size.unobserve(n);
    n = k;
    if (n) size.observe(n); else set();
  }).observe(document.body, { childList: true });
}

// ------------------------------------------------------------ la lingua, dal piede. La scelta vale anche per Studio
function language() {
  const b = $('.ft-l');
  b.addEventListener('click', () => openMenu(b, {
    title: t('s.lang'), cur: LANG, groups: [{ t: '', l: Object.keys(CFG.langs).map((l) => ({ v: l, html: `<span class="mnu-n" lang="${l}">${esc(CFG.langNames[l])}</span>` })) }],
    pick: (l) => {
      if (l === LANG) return;
      try { localStorage.setItem('nuvora.lang', l); } catch (e) { /* vale per questa volta */ }
      const CK = window.NFConsenso;
      goTo((CK ? CK.codice.porta(CFG.langs[l]) : CFG.langs[l]) + Bar.carry());
    },
  }));
}

// ------------------------------------------------------------ «Ferma i video», dal piede e dal primo salto: vale per questa visita
function pause() {
  const all = $$('[data-fermo]');
  for (const b of all) b.addEventListener('click', () => {
    const off = halt();
    for (const n of all) n.textContent = t(off ? 'lp.p.via' : 'lp.p.stop');
    ROOT.classList.toggle('fermi', off);
    plan();
    Esempi.layout();
  });
}

function boot() {
  start(() => { Bar.setModels(X.modelli, fresh()); Bar.cost(); Sala.update(X); Piani.update(X); });
  NEWS.hidden = !$('.nv', NEWS);
  Bar.init(X.modelli, fresh());
  Sala.init(X);
  mount(FILA);
  Taglio.init();
  Esempi.init();
  Suoni.init();
  Provini.init();
  Piani.init(X);
  watch(MAIN);
  Scene.each(slide);
  Scene.init();
  fit();
  Bar.bring();

  let wait = 0;
  addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(fit, 140); });
  NEWS.addEventListener('pezzo', () => { NEWS.hidden = !$('.nv', NEWS); Scene.measure(); });
  // col carattere giusto le altezze cambiano di qualche punto: solo allora si va dove dice l'indirizzo
  // chi nel frattempo ha già cominciato a scorrere non viene spostato, e nemmeno chi ricarica o torna da Studio: là lo riporta il browser
  let mine = /^(reload|back_forward)$/.test((performance.getEntriesByType('navigation')[0] || {}).type);
  for (const k of ['wheel', 'touchmove', 'keydown']) addEventListener(k, () => { mine = true; }, { passive: true, once: true });
  document.fonts.ready.then(() => { W = 0; fit(); if (location.hash.length > 1 && !mine) Scene.jump(location.hash.slice(1), false); });
  on('barra', (x) => { if (x === 'menu') needModels(); });
  MAIN.addEventListener('click', (e) => { if (e.target.closest('[data-prova]')) Bar.openBar('clip', true); if (e.target.closest('.off')) Piani.monthly(); });
  dots($('.ft-w'));
  pause();
  language();
  cookies();
  sheet();

  const inside = () => ROOT.classList.toggle('in', signedIn());
  on('session', inside);
  inside();
  hit('view');
  new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); hit('tab', 'lp_piani'); } }, { threshold: .2 }).observe($('#piani'));
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href$="#inizia"]'); if (a) hit('tab', 'lp_inizia'); });

  // con la rete lenta la barra si vede prima che gli script siano pronti: il tocco dato intanto (lo ricorda lo script in testa alla pagina) si rifà adesso
  window.nfPronta = true;
  const early = window.nfTocco;
  if (early) { early.removeAttribute('aria-busy'); early.click(); }
}
// chi arriva dal link di un creator, o da un'altra lingua, sta già andando altrove (lo script in testa alla pagina)
if (!window.NF_VIA) boot();
