// NoonFrame Studio · l'onboarding a domande dentro Studio (la parte che parla col server). Il disegno sta in onboarding.js, che resta
// autonomo perché il pannello admin ne usa una copia identica per l'anteprima.
// A ogni apertura di Studio, per chi ha fatto l'accesso: public.web_onboarding op get (contratto: tools/onboarding/CONTRATTO.md del
// ramo feature/onboarding di VODcut). Se risponde show, l'onboarding si apre a schermo intero con le domande del database.
// I passi (step) e la fine (done) partono in fila, uno dopo l'altro, senza mai fermare l'interfaccia: se una chiamata non va si va avanti.
// Prove:
//   ?onboarding=demo         fase «Primo accesso», variante A della configurazione di base (onboarding-demo.js): nessuna chiamata al
//                            server, anche da ospite (per il design); &nome=Giulia per il saluto
//   ?onboarding=primo        (o primo:B) chiede quella fase e quella variante con force: il server lo accetta solo da chi è nel team
//   ?ref=giada               link di un creator: nelle domande con link: true la scelta arriva già fatta. Attraversa l'accesso con Google
//                            dentro l'indirizzo di ritorno (session.js, login()): niente salvato sul dispositivo
// Nelle cornici del pannello admin (anteprima di Studio) non si apre, salvo ?onboarding=<fase> (allora surface: 'panel').
// Errori: in silenzio. Senza la migrazione, senza rete o con la funzione che non risponde l'onboarding semplicemente non esce.
import { LANG } from './core.js';
import { rpc, signedIn, user, preview, framed } from './session.js';

const Q = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); } })();
const MODE = (Q.get('onboarding') || '').trim();
const DEMO = MODE === 'demo';
const FORCE = (() => { const m = !DEMO && /^([a-z][a-z0-9_]{0,23})(?::([A-D]))?$/.exec(MODE); return m ? { flow: m[1], variant: m[2] } : null; })();
const REF = (() => { const r = (Q.get('ref') || '').trim().toLowerCase(); return /^[a-z0-9_]{1,24}$/.test(r) ? r : ''; })();
const MEDIA = '/studio/media/';
const GET_WAIT = 8000;    // oltre questo tempo l'onboarding non si apre più (la persona sta già usando Studio): riprende alla prossima entrata
const STEP_WAIT = 8000;   // una chiamata ferma non blocca le successive

let ui = null, run = null, checkedFor = '', busy = false, queue = Promise.resolve();

export const onboardingOpen = () => !!ui;

// computer, tablet o telefono: dal tipo di puntatore e dal lato corto dello schermo (come il riquadro del voto, niente user agent)
function device() {
  try {
    const touch = matchMedia('(pointer: coarse)').matches || ((navigator.maxTouchPoints || 0) > 1 && !matchMedia('(pointer: fine)').matches);
    if (!touch) return 'pc';
    return Math.min(screen.width, screen.height) < 600 ? 'tel' : 'tablet';
  } catch (e) { return 'pc'; }
}
const within = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);

export async function startOnboarding() {
  if (ui || busy) return;
  if (DEMO) {
    if (checkedFor) return;
    checkedFor = 'demo';
    busy = true;
    try {
      const [{ mountOnboarding }, { demoData }] = await Promise.all([import('./onboarding.js'), import('./onboarding-demo.js')]);
      const u = signedIn() ? user() : null;
      const nome = (Q.get('nome') || '').trim().slice(0, 30) || ((u && u.name) || '').split(' ')[0];
      mount(mountOnboarding, demoData(nome), null);
    } catch (e) { /* niente */ }
    busy = false;
    return;
  }
  if (!signedIn()) return;
  // anteprima di Studio nel pannello admin: solo se il team lo chiede con ?onboarding=<fase>
  if ((framed() || preview()) && !(FORCE && preview())) return;
  const u = user();
  const id = u && u.id;
  if (!id || checkedFor === id) return;
  checkedFor = id;
  busy = true;
  try {
    const p = { op: 'get', lang: LANG, device: device(), surface: preview() ? 'panel' : 'web' };
    if (REF) p.ref = REF;
    if (FORCE) { p.force = true; p.flow = FORCE.flow; if (FORCE.variant) p.variant = FORCE.variant; }
    const r = await within(rpc('web_onboarding', { p }), GET_WAIT);
    const still = signedIn() && (user() || {}).id === id;
    if (r && r.show === true && typeof r.run === 'string' && still && !ui) {
      const { mountOnboarding } = await import('./onboarding.js');
      if (signedIn() && (user() || {}).id === id && !ui) mount(mountOnboarding, r, r.run);
    }
  } catch (e) { /* in silenzio */ }
  busy = false;
}

function mount(mountOnboarding, data, runId) {
  run = runId;
  ui = mountOnboarding({
    data, lang: LANG, device: device(), mediaBase: MEDIA, preview: false, ref: REF,
    onStep: (s) => send({ op: 'step', ...s }),
    onDone: (d) => send({ op: 'done', ...(d || {}) }),
    onClose: () => {
      const x = ui;
      ui = null; run = null;
      if (x) x.destroy();
      const m = document.getElementById('main');
      if (m) m.focus({ preventScroll: true });
    },
  });
}

// in fila: l'ordine dei passi arriva giusto al server, e l'interfaccia non aspetta mai
function send(p) {
  if (!run) return;   // demo: niente server
  const body = { p: { ...p, run } };
  queue = queue.then(() => within(rpc('web_onboarding', body), STEP_WAIT)).catch(() => {});
}

// uscita dall'account o cambio di persona: l'onboarding aperto se ne va (era di un'altra persona); alla prossima entrata si richiede
export function resetOnboarding() {
  if (DEMO) return;
  const u = signedIn() ? user() : null;
  if (!u || u.id !== checkedFor) {
    if (ui) { ui.destroy(); ui = null; run = null; }
    checkedFor = '';
  }
}
