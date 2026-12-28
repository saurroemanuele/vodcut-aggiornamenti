// NoonFrame Studio · avvio (proposta 36): ritorno da Google, guscio dello Studio, dati e sessione.
// Le pagine le disegna studio.js; qui si tiene solo quello che succede quando arrivano i dati o cambia l'account.
import { t, on, toast } from './core.js';
import { intake, signedIn } from './session.js';
import { D, refresh, syncUser, refreshIfMissing, forgetProfile } from './data.js';
import { initModals, drawPlans } from './modals.js';
import { resumeBuy, plansLook } from './paywall.js';
import { forgetCover } from './profile.js';
import * as W from './work.js';
import { resetClip } from './clip.js';
import { askOnOpen, resetFeedback } from './feedback.js';
import { startOnboarding, resetOnboarding, coverForOnboarding } from './onboarding-studio.js';
import { initStudio, render, onData } from './studio.js';

const root = document.documentElement;

// ------------------------------------------------------------ ritorno da Google (prima di tutto il resto)
const back = intake();
if (back && back.err) setTimeout(() => toast(t('auth.fail')), 400);
// data.js legge l'account quando si carica, cioè prima di intake(): appena tornati da Google la sessione è nuova e la prima pagina
// partiva da ospite (Libreria e Recenti vuoti finché non si ricaricava). Si rilegge qui, prima di disegnare qualsiasi cosa.
syncUser();

function setIn() { root.classList.toggle('in', signedIn()); }
setIn();
// appena entrato con Google: la pagina resta coperta finché non si sa se tocca all'onboarding (mai la Home per un attimo)
coverForOnboarding(!!(back && back.ok));

// ------------------------------------------------------------ dati arrivati: si ridisegna solo quello che li mostra
on('data', () => {
  setIn();
  onData();
  drawPlans();
  // riquadro del voto all'apertura: solo per chi è entrato e ha già generato (lo decide il database; ?feedback=demo anche da ospite)
  askOnOpen();
});
// accesso o uscita (anche da un'altra scheda, o sessione scaduta): niente dati dell'account di prima
on('session', () => {
  syncUser();
  if (!D.user) { D.acct = null; D.offers = []; }
  setIn();
  forgetCover();
  forgetProfile();
  resetFeedback();
  resetOnboarding();
  W.reset();
  resetClip();
  render(false);
  refresh();
  // onboarding a domande: chiede al database se tocca a questa persona (una volta per persona a ogni apertura di Studio)
  startOnboarding();
});

// ------------------------------------------------------------ avvio
initModals();
initStudio();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') refreshIfMissing(plansLook()); });
addEventListener('online', () => refreshIfMissing());
refresh();
// chi ha scelto un piano da ospite ed è appena entrato: dopo le domande di benvenuto, se ci sono, si riapre il pagamento
resumeBuy(!!(back && back.ok), startOnboarding());
requestAnimationFrame(() => root.classList.remove('boot'));
