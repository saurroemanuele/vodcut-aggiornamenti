// NoonFrame Studio · avvio: ritorno da Google, viste (Home e Il tuo account), azioni dei pulsanti.
import { t, $, $$, on, toast } from './core.js';
import { intake, signedIn, logout, user } from './session.js';
import { D, refresh, syncUser, refreshIfMissing, forgetProfile, upPlan, isTopPlan } from './data.js';
import { initNav, setNav, setSub, paintNav, paintOffer, closeStrip, avatarClick, closePop, openSearch, toggleMenu, closeMenus, setHomeView } from './nav.js';
import { initHome, setHomeActive, paintOc } from './home.js';
import { initModals, openAuth, openPlans, drawPlans, closeModal, copyLink } from './modals.js';
import { paintAccount, openPortal, forgetSub } from './account.js';
import { openEdit, pickCover, removeCover, forgetCover } from './profile.js';
import { initTr, showTr, hideTr, paintTr, resetTr, trTitle, TOOLS, hashOf, useIdea, usePrompt, handoff } from './trasforma.js';
import { initClip, showClip, hideClip, paintClip, resetClip, clipTitle, useLink } from './clip.js';
import { askOnOpen, resetFeedback } from './feedback.js';
import { startOnboarding, resetOnboarding } from './onboarding-studio.js';

const root = document.documentElement;
const HOME_TITLE = document.title;

// ------------------------------------------------------------ ritorno da Google (prima di tutto il resto)
const back = intake();
let hello = back && back.ok;
if (back && back.err) setTimeout(() => toast(t('auth.fail')), 400);

function setIn() { root.classList.toggle('in', signedIn()); }
setIn();

// ------------------------------------------------------------ viste
// #account = il tuo profilo; #video = Crea video; #trasforma, #muovi, #sostituisci, #modifica = gli strumenti di Trasforma; #clip = Clip dai tuoi video;
// #foto = Crea foto; #audio, #voce, #musica, #suoni = gli strumenti dell'audio
let view = '', tool = '';
function route() {
  const h = location.hash;
  if (h === '#plans') {
    history.replaceState(null, '', location.pathname + location.search);
    show('home');
    if (signedIn()) openPlans();
    return;
  }
  const k = h.slice(1);
  if (h === '#video') { show('trasforma', 'crea'); return; }
  if (h === '#clip') { show('clip'); return; }
  if (h === '#audio') { show('trasforma', 'voce'); return; }
  if (h === '#trasforma' || TOOLS[k]) { show('trasforma', TOOLS[k] ? k : 'muovi'); return; }
  show(h === '#account' ? 'account' : 'home');
}
// voce della barra accesa per ogni strumento (sotto Trasforma e sotto Audio c'è anche la voce dello strumento)
const navOf = (tl) => (tl === 'crea' ? 'video' : tl === 'foto' ? 'foto' : TOOLS[tl] && TOOLS[tl].tab === 'audio' ? 'audio' : 'tr');
function show(v, tl) {
  const nt = v === 'trasforma' ? tl || '' : '';
  if (v === view && nt === tool) return;
  const first = !view;
  view = v;
  tool = nt;
  $$('.view').forEach((x) => { x.hidden = x.dataset.view !== v; });
  setNav(v === 'home' ? 'home' : v === 'trasforma' ? navOf(tool) : v === 'clip' ? 'clip' : v === 'account' ? 'account' : '');
  setSub(v === 'trasforma' && tool !== 'crea' ? tool : '');
  setHomeView(v === 'home');
  setHomeActive(v === 'home');
  closeMenus();
  closePop();
  if (v === 'trasforma') showTr(tool); else hideTr();
  if (v === 'clip') showClip(); else hideClip();
  document.title = v === 'account' ? t('pop.profile') + ' · NoonFrame' : v === 'trasforma' ? trTitle() + ' · NoonFrame' : v === 'clip' ? clipTitle() + ' · NoonFrame' : HOME_TITLE;
  if (v === 'account') { forgetSub(); paintAccount(); }
  if (!first) {
    scrollTo({ top: 0 });
    const m = $('#main');
    m && m.focus({ preventScroll: true });
  }
}
function goView(v, tl) {
  const want = v === 'account' ? '#account' : v === 'trasforma' ? hashOf(tl) : v === 'clip' ? '#clip' : '';
  if (location.hash !== want) history.pushState(null, '', location.pathname + location.search + want);
  show(v, tl);
}

// ------------------------------------------------------------ azioni (data-act su pulsanti e link)
function act(a, elx, ev) {
  switch (a) {
    case 'home': goView('home'); break;
    case 'video': closeModal(); goView('trasforma', 'crea'); break;
    case 'trasforma': closeModal(); goView('trasforma', 'muovi'); break;
    case 'clip': closeModal(); goView('clip'); break;
    case 'tr-muovi': case 'tr-sostituisci': case 'tr-modifica': case 'tr-foto': case 'tr-voce': case 'tr-musica': case 'tr-suoni': closeModal(); goView('trasforma', a.slice(3)); break;
    case 'audio': closeModal(); goView('trasforma', 'voce'); break;
    case 'account': closeModal(); goView('account'); break;
    case 'plans': closePop(); openPlans(); break;
    // il piano da proporre (anche agli abbonati: quello sopra il loro); chi ha già il più grande va alle ricariche
    case 'pro': case 'up': {
      closePop();
      const up = upPlan();
      openPlans(up ? { tab: 'plans', pick: up.id } : isTopPlan() ? { tab: 'packs' } : null);
      break;
    }
    case 'topup': closePop(); openPlans({ tab: 'packs', pack: elx && elx.dataset.pick }); break;
    case 'login': openAuth('login'); break;
    case 'signup': openAuth('sign'); break;
    case 'login-account': openAuth('login', '#account'); break;
    case 'soon': toast(t('js.soon')); break;
    case 'menu': if (elx && elx.dataset.menu) toggleMenu(elx.dataset.menu, elx); break;
    case 'search': openSearch(); break;
    case 'avatar': avatarClick(ev); break;
    case 'strip-x': closeStrip(); break;
    case 'copylink': copyLink(); break;
    case 'portal': openPortal(elx); break;
    case 'pedit': openEdit(); break;
    case 'cover': pickCover(); break;
    case 'cover-x': removeCover(); break;
    case 'reload': D.ready = false; paintAccount(); refresh(); break;
    case 'idea': closeModal(); useIdea(Number(elx && elx.dataset.i)); break;
    case 'news': goView('home'); setTimeout(() => { const n = $('#news'); n && n.scrollIntoView({ behavior: 'smooth' }); }, 60); break;
    case 'logout':
      closePop();
      logout();
      toast(t('auth.bye'));
      break;
    default: break;
  }
}
document.addEventListener('click', (e) => {
  const x = e.target.closest('[data-act]');
  if (!x || x.disabled) return;
  if (x.tagName === 'A' && (x.getAttribute('href') || '').startsWith('#')) e.preventDefault();
  act(x.dataset.act, x, e);
});

// ------------------------------------------------------------ disegno dopo ogni aggiornamento dei dati
function paint() {
  setIn();
  paintNav();
  paintOffer();
  paintOc();
  paintAccount();
  paintTr();
  paintClip();
  drawPlans();
}
on('data', () => {
  paint();
  if (hello && D.user) {
    hello = false;
    const u = user() || {};
    const name = (u.name || '').split(' ')[0] || (u.email || '').split('@')[0];
    if (name) toast(t('auth.hello', { name }));
  }
  // riquadro del voto all'apertura: solo per chi è entrato e ha già generato (lo decide il database; ?feedback=demo anche da ospite)
  askOnOpen();
});
// accesso o uscita (anche da un'altra scheda, o sessione scaduta)
on('session', () => {
  syncUser();
  if (!D.user) { D.acct = null; D.offers = []; }
  setIn();
  forgetSub();
  forgetCover();
  forgetProfile();
  resetFeedback();
  resetOnboarding();
  resetTr();
  resetClip();
  syncUser();
  paint();
  refresh();
  // onboarding a domande: chiede al database se tocca a questa persona (una volta per persona a ogni apertura di Studio)
  startOnboarding();
});

// ------------------------------------------------------------ avvio
initNav(act);
initHome({
  prompt: (txt) => usePrompt(txt),
  tool: (tl) => goView('trasforma', tl),
  files: (tl, files) => handoff(tl, files),
  link: (u) => { goView('clip'); setTimeout(() => useLink(u), 60); },
});
initModals();
initTr((tl) => goView('trasforma', tl));
initClip();
addEventListener('popstate', route);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshIfMissing(); });
addEventListener('online', refreshIfMissing);
addEventListener('hashchange', route);
route();
paint();
refresh();
startOnboarding();
requestAnimationFrame(() => root.classList.remove('boot'));
