// NoonFrame Studio · codice dei creator: arriva dal link o si scrive a mano nella finestra dei piani (modals.js). Il link del creator è
// noonframe.com/?via=CODICE (lo apre la landing, che conta il clic e porta qui con ?ref=CODICE); funziona anche su una pagina di Studio.
// Il codice lo tiene docs/consenso.js, lo stesso per landing e pagina clip: col consenso si ricorda 30 giorni (nf.aff = {c, at}); senza, vale per
// questa visita e resta nell'indirizzo; quello scritto a mano (typed) si ricorda, perché l'ha chiesto la persona. Dopo l'accesso si passa una
// volta sola a public.aff_claim, che decide lui se vale (codice attivo, iscrizione recente). u = l'account per cui è già stato passato, così
// ricaricando la pagina non si ripete; ok = il server l'ha preso. Lo stesso ?ref= lo legge l'onboarding (onboarding-studio.js) col nome del
// creator: qui l'indirizzo non si tocca. Mai nell'anteprima del pannello.
import { CFG, on, emit } from './core.js';
import { signedIn, user, preview, framed, rpc, counts } from './session.js';

const CK = window.NFConsenso, CODE = /^[A-Z0-9]{3,20}$/;
let mem = null, busy = false;   // mem: il codice di questa visita se consenso.js manca
const clean = (s) => { const c = String(s || '').trim().toUpperCase(); return CODE.test(c) ? c : ''; };
const get = () => (CK ? CK.codice.leggi() : mem);
const set = (x) => { if (CK) CK.codice.scrivi(x); else mem = x; };
// via: il codice viene dal link di un creator, aperto qui o sulla landing (che porta qui con ?ref=). Un ?ref= qualsiasi può essere il nome di una
// campagna o di un social: si passa lo stesso dopo l'accesso, ma prima non si promette niente (refCode)
const fromVia = (c) => { try { const u = new URL(document.referrer); return u.origin === location.origin && clean(u.searchParams.get('via')) === c; } catch (e) { return false; } };
function keep() {
  let c = '', q = null;
  try { q = new URLSearchParams(location.search); c = clean(q.get('via') || q.get('ref')); } catch (e) { /* niente */ }
  if (!c) return;
  const x = get(), via = q.has('via') || fromVia(c);   // consenso.js l'ha già letto
  if (!x || x.c !== c) set({ c, at: Date.now(), via }); else if (via && !x.via) set({ ...x, via });
  if (!q.has('via')) return;
  // il clic si conta una volta: dopo, l'indirizzo torna quello con ?ref=, che legge anche l'onboarding
  q.delete('via'); q.set('ref', c);
  try { history.replaceState(history.state, '', location.pathname + '?' + q + location.hash); } catch (e) { /* resta com'è */ }
  if (location.hostname !== 'noonframe.com' || !counts()) return;
  try { fetch(CFG.sb + '/functions/v1/affiliate?n=1&c=' + c, { keepalive: true, credentials: 'omit' }).catch(() => {}); } catch (e) { /* non si conta */ }
}
async function claim() {
  const x = signedIn() && !preview() && !framed() ? get() : null, u = x && user();
  if (!u || !u.id || x.u === u.id || busy) return;
  busy = true;
  try { const r = await rpc('aff_claim', { code: x.c }); set({ ...x, u: u.id, ok: !!r && r.ok === true }); } catch (e) { if (e.status === 400) set({ ...x, u: u.id, ok: false }); }   // senza rete o senza funzione si riprova alla prossima apertura
  busy = false;
  emit('ref');
}

// il codice che conta: per chi è entrato quello che il server ha preso, per chi deve ancora entrare quello del link di un creator o scritto a mano ('' se
// non c'è)
export function refCode() {
  const x = get(), u = user();
  return !x || (u ? !(x.ok && x.u === u.id) : !(x.via || x.typed)) ? '' : x.c;
}
// scritto a mano prima dell'accesso: si passa dopo, e se poi non vale chi l'ha scritto lo viene a sapere (typed)
export function keepRef(s) { const c = clean(s); if (c) set({ c, at: Date.now(), typed: true }); return !!c; }
export function refusedRef() { const x = get(), u = user(); return !!(x && x.typed && u && x.u === u.id && x.ok === false); }
export function forgetRefused() { if (refusedRef()) set({ ...get(), typed: false }); }
// codice scritto a mano: 'ok', 'no' (non esiste, è fermo o l'account non è nuovo) o 'net'
export async function addRef(s) {
  const c = clean(s), u = user();
  if (!c || !u || !u.id) return 'no';
  try {
    const r = await rpc('aff_claim', { code: c });
    if (!r || r.ok !== true) return 'no';
    set({ c, at: Date.now(), typed: true, u: u.id, ok: true });
    return 'ok';
  } catch (e) { return e.status === 400 ? 'no' : 'net'; }
}

export function init() {
  if (framed()) return;
  keep();
  claim();
  on('session', claim);
}
