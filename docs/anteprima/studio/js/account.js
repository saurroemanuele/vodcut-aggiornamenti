// NoonFrame Studio · gestione dell'abbonamento: il portale di Stripe in una scheda nuova; al ritorno si rileggono saldo e piano.
// openPortal(btn, 'sub_card') porta dritto alla pagina della carta; se il server non la conosce ancora si apre il portale intero.
import { t, toast, LANG } from './core.js';
import { fn } from './session.js';
import { refresh } from './data.js';

let portalOut = false;
export async function openPortal(btn, op = 'portal') {
  if (btn) btn.disabled = true;
  // la scheda si apre subito (dopo l'attesa il browser la bloccherebbe), poi si porta all'indirizzo vero
  const w = window.open('', '_blank');
  try {
    const ask = (o) => fn('pay', { op: o, lang: LANG }, { auth: true });
    const r = await ask(op).catch((e) => { if (op === 'portal' || e.auth || e.net) throw e; return ask('portal'); });
    const url = r && r.url;
    if (!url || !/^https:\/\/billing\.stripe\.com\//.test(url)) throw new Error('portal');
    portalOut = true;
    if (w) { w.opener = null; w.location.href = url; } else location.href = url;
  } catch (e) {
    if (w) w.close();
    // il messaggio della funzione pay è in italiano: nelle altre lingue la frase nostra
    toast(e.net || !navigator.onLine ? t('js.offline') : LANG === 'it' && e.msg ? e.msg : t('acc.portal_err'));
  }
  if (btn) btn.disabled = false;
}
function backFromPortal() {
  if (!portalOut || document.visibilityState !== 'visible') return;
  portalOut = false;
  refresh();
}
document.addEventListener('visibilitychange', backFromPortal);
addEventListener('focus', backFromPortal);
