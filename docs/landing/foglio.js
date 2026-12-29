// NoonFrame · pagina d'ingresso: il foglio dell'app per computer di prima, solo per chi la usa già. Si apre dalla riga in fondo alle domande e dai link
// vecchi (/#download nelle email, #scarica-m nella pagina clip): chi li ha in mano trova ancora i file. È una <dialog>: Esc, fuoco e lettori di
// schermo li gestisce il browser.
import { $, t } from '../studio/js/core.js';
import { backShuts, stepIn, stepOut } from '../studio/js/ui.js';
import { hit } from '../studio/js/session.js';
import { hold } from './video.js';

const OLD = ['#download', '#scarica-m'];
let W = null;

function open() {
  if (!W || W.open) return;
  W.dataset.out = '';
  W.showModal();
  $('h2', W).focus({ preventScroll: true });   // si comincia dal titolo: la croce accesa subito sembrerebbe un errore
  hold(true);
  if (OLD.includes(location.hash)) history.replaceState(history.state, '', location.pathname + location.search);
  stepIn();
}
// si chiude quando ha finito di andare via (data-out="1" fa partire il movimento nello stile)
function close() {
  if (!W || !W.open || W.dataset.out === '1') return;
  W.dataset.out = '1';
  const end = () => { W.dataset.out = ''; W.close(); };
  const a = W.getAnimations ? W.getAnimations().filter((x) => x.playState === 'running') : [];
  if (a.length) Promise.allSettled(a.map((x) => x.finished)).then(end); else setTimeout(end, 200);
}
export function init() {
  W = $('#download');
  if (!W || !W.showModal) return;
  W.addEventListener('close', () => { hold(false); stepOut(); });
  backShuts([() => W.open && W.dataset.out !== '1', close]);
  W.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  W.addEventListener('click', (e) => {
    if (e.target === W || e.target.closest('[data-x]')) { close(); return; }
    const d = e.target.closest('[data-dl]');
    if (d) hit('dl', d.dataset.dl);
    if (!e.target.closest('[data-copy]')) return;
    const c = $('code', W), n = $('[data-say]', W), pick = () => getSelection().selectAllChildren(c);
    const done = () => { n.textContent = t('s.copied'); setTimeout(() => { n.textContent = ''; }, 2400); };
    if (navigator.clipboard) navigator.clipboard.writeText(c.textContent).then(done, pick); else pick();
  });
  document.addEventListener('click', (e) => { if (e.target.closest('[data-app]')) { e.preventDefault(); open(); } });
  const look = () => { if (OLD.includes(location.hash)) open(); };
  addEventListener('hashchange', look);
  look();
}
