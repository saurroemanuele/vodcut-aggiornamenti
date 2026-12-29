// NoonFrame Studio · l'account. Gestione dell'abbonamento: il portale di Stripe in una scheda nuova; al ritorno si rileggono saldo e piano.
// openPortal(btn, 'sub_card') porta dritto alla pagina della carta; se il server non la conosce ancora si apre il portale intero.
import { t, $, nfmt, toast, LANG } from './core.js';
import { fn, erase } from './session.js';
import { D, isPaid, refresh } from './data.js';
import { confirmBox, closeModal, openAuth } from './modals.js';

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
// «Elimina account»: la conferma dice cosa si perde, poi fa tutto la funzione «account». gone(): dove si va quando l'account non c'è più
export function askErase(gone) {
  const n = Number((D.acct || {}).balance) || 0;
  confirmBox({
    title: t('acc.del.q'), ok: t('acc.del.ok'), danger: true,
    text: [t('acc.del.s'), n > 0 ? t('acc.del.cr', { n: nfmt(n) }) : '', isPaid() ? t('acc.del.sub') : '', t('acc.del.end')].filter(Boolean).join(' '),
    onOk: async () => {
      const b = $('#trm .dlgc-go');
      b.style.minWidth = b.offsetWidth + 'px';   // cambia la scritta, non la misura
      b.textContent = t('acc.del.wait');
      try {
        await erase();
      } catch (e) {
        b.textContent = t('acc.del.ok');
        if (e.auth) { closeModal('trm'); openAuth('login', '#account'); return; }
        toast(t(e.net || !navigator.onLine ? 'js.offline' : e.code === 'stripe' ? 'acc.del.err_sub' : 'acc.del.err'));
        return;
      }
      closeModal('trm');
      gone();
      toast(t('acc.del.done'));
    },
  });
}
function backFromPortal() {
  if (!portalOut || document.visibilityState !== 'visible') return;
  portalOut = false;
  refresh();
}
document.addEventListener('visibilitychange', backFromPortal);
addEventListener('focus', backFromPortal);
