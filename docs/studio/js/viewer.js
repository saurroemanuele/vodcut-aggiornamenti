// NoonFrame Studio · i tuoi risultati a schermo intero: foto, video (parte da solo) e audio, col formato vero.
// A lato la frase, i dati e le azioni (Scarica, Rifai, Segnala, Elimina); frecce e tasti ← → per passare agli altri.
import { t, $, nfmt, dayHour, toast } from './core.js';
import { esc, ic } from './ui.js';
import { openModal, closeModal } from './modals.js';
import { items, navTitle, NAV_IC, wave, arOf } from './kit.js';
import * as W from './work.js';
import { playerHtml, audioHtml, mountPlayer, playerKey } from './player.js';

let LIST = [], CUR = '', FROM = null, AGAIN = () => {};
const box = () => $('#mv-b');
const isOpen = () => { const m = $('#mv'); return !!m && !m.hidden; };
const itemOf = (id) => items().find((x) => x.id === id) || null;
// si apre solo un risultato pronto, con il file (foto, video, audio)
export const canView = (id) => { const w = itemOf(id); return !!(w && w.src === 'asset' && w.state === 'ok' && w.url); };

// in colonna un risultato si vede dal video, non da dove si era arrivati a leggere (chiusa la finestra non scorre: si rifà appena aperta)
const inCima = () => { const m = $('#mv'); m.scrollTop = 0; m.classList.remove('mv-dn'); };

export function initViewer(o) {
  AGAIN = o.again || AGAIN;
  const m = $('#mv');
  if (!m) return;
  m.addEventListener('click', (e) => {
    // chiusura (fondo o X): il fuoco torna sulla scheda da cui si è aperto
    if (e.target.closest('[data-close]')) { e.stopPropagation(); closeView(); return; }
    const b = e.target.closest('[data-mv]');
    if (!b || b.disabled) return;
    e.preventDefault();
    act(b.dataset.mv, b);
  });
  // in colonna (telefono, tablet) scorre tutta la finestra: appena si scende la testata prende un fondo, altrimenti la frase le passa sotto e le scritte si coprono
  m.addEventListener('scroll', () => m.classList.toggle('mv-dn', m.scrollTop > 12), { passive: true });
  // prima degli altri tasti della pagina, solo quando sopra non c'è un'altra finestra (Segnala, Elimina)
  document.addEventListener('keydown', (e) => {
    if (!isOpen() || $('.modal:not([hidden])') !== $('#mv')) return;
    // Esc con il video a schermo intero esce solo dallo schermo intero
    if (e.key === 'Escape' && document.fullscreenElement) { e.preventDefault(); e.stopPropagation(); document.exitFullscreen().catch(() => {}); return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeView(); return; }
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    // spazio, K, M, F per il video; le frecce sulla barra del video spostano il video, non il risultato
    if (playerKey(box(), e)) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
  }, true);
}

// list: gli id da scorrere (nell'ordine della pagina); from: il pulsante da cui si è aperto (il fuoco ci torna)
export function openView(id, list, from) {
  if (!canView(id)) return false;
  LIST = (list && list.length ? list : [id]).filter(canView);
  if (!LIST.includes(id)) LIST.unshift(id);
  FROM = from || document.activeElement;
  CUR = id;
  paint();
  if (!isOpen()) { openModal('mv'); inCima(); }
  return true;
}
export function closeView() {
  if (!isOpen()) return;
  if (document.fullscreenElement && box() && box().contains(document.fullscreenElement)) document.exitFullscreen().catch(() => {});
  closeModal('mv');
  const f = FROM;
  setTimeout(() => { if (f && f.isConnected && f.focus) f.focus({ preventScroll: true }); }, 170);
}
function step(d) {
  const i = LIST.indexOf(CUR) + d;
  if (i < 0 || i >= LIST.length) return;
  CUR = LIST[i];
  paint();
}

function media(w) {
  if (w.kind === 'image') return `<img src="${esc(w.url)}" alt="${esc(w.title)}" decoding="async">`;
  if (w.kind === 'audio') return `<span class="mv-au">${audioHtml(w.url, wave(w.id, 84), { auto: true })}</span>`;
  return playerHtml(w.url);
}
function paint() {
  const b = box(), w = itemOf(CUR);
  if (!b) return;
  if (!w) { closeView(); return; }
  const raw = w.raw || {}, m = W.mById(raw.model), i = LIST.indexOf(CUR), n = LIST.length;
  const size = raw.width && raw.height ? `${raw.width}×${raw.height}` : (raw.params && raw.params.aspect_ratio) || '';
  const rows = [
    ...(m ? [[t('s.model'), m.name]] : []),
    [t('s.col.date'), dayHour(w.created)],
    ...(w.kind !== 'image' && raw.duration ? [[t('s.size'), w.dur]] : []),
    ...(w.kind !== 'audio' && size ? [[t('s.dim'), size]] : []),
    ...(w.credits ? [[t('tab.credits'), nfmt(w.credits)]] : []),
  ];
  const prompt = String(raw.prompt || '').trim();
  const nav = (d, k, icn) => `<button type="button" class="mv-nav ${d}" data-mv="${d}" aria-label="${esc(t(k))}" ${(d === 'prev' ? i <= 0 : i >= n - 1) ? 'disabled' : ''}>${ic(icn, 20, 2)}</button>`;
  b.innerHTML = `<div class="mv-stage" style="--ar:${arOf(w).toFixed(4)}"><div class="mv-bg" data-close></div>
      <div class="mv-media ${w.kind === 'audio' ? 'au' : ''}">${media(w)}</div>
      ${n > 1 ? nav('prev', 's.mv.prev', 'chevl') + nav('next', 's.mv.next', 'chevr') : ''}</div>
    <aside class="mv-side">
      <div class="mv-top"><span class="mv-k">${ic(NAV_IC[w.tool] || 's-video', 15)}${esc(navTitle(w.tool))}${n > 1 ? `<span class="mv-n num">${i + 1} / ${n}</span>` : ''}</span><button type="button" class="mv-x" data-close aria-label="${esc(t('a11y.close'))}">${ic('x', 18, 2)}</button></div>
      <div class="mv-sc">
        ${prompt ? `<p class="mv-t" id="mv-t">${esc(prompt)}</p><button type="button" class="qb mv-cp" data-mv="copy">${ic('copy', 14)}${esc(t('s.copy'))}</button>` : `<p class="mv-t" id="mv-t">${esc(w.title)}</p>`}
        <dl class="mv-dl">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      </div>
      <div class="mv-acts"><button type="button" class="btn pri lg" data-mv="dl">${ic('down', 16, 2)}${esc(t('tr.dl'))}</button><button type="button" class="btn lg" data-mv="again">${ic('retry', 16)}${esc(t('s.again'))}</button>
        <div class="qa"><button type="button" class="qb" data-mv="rep">${ic('flag', 14)}${esc(t('tr.report'))}</button><button type="button" class="qb del" data-mv="del">${ic('trash', 14)}${esc(t('tr.del'))}</button></div></div>
      ${w.kind === 'video' || w.kind === 'image' ? `<p class="mv-note">${ic('info', 13)}${esc(t('s.ai.mark'))}</p>` : ''}
    </aside>`;
  mountPlayer(b);
  // frase più lunga del riquadro: sfuma in fondo finché non è letta tutta, e si scorre anche da tastiera
  const tx = $('.mv-t', b);
  const more = () => { const k = tx.scrollHeight - tx.clientHeight; tx.classList.toggle('more', k - tx.scrollTop > 4); if (k > 4) tx.tabIndex = 0; else tx.removeAttribute('tabindex'); };
  tx.addEventListener('scroll', more, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(more).observe(tx); else more();
  // il video parte da solo; se il browser non lo lascia partire con l'audio, parte senza
  const v = $('video, audio', b);
  if (v && v.play) v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
  inCima();
}

async function act(k, b) {
  const w = itemOf(CUR);
  if (!w) return;
  const id = (w.raw || {}).id;
  if (k === 'prev') step(-1);
  else if (k === 'next') step(1);
  else if (k === 'dl') W.download(id, b);
  else if (k === 'rep') W.openReport(id);
  else if (k === 'copy') { try { await navigator.clipboard.writeText(String((w.raw || {}).prompt || '')); toast(t('s.copied')); } catch (e) { toast(t('js.err')); } }
  else if (k === 'again') { closeView(); AGAIN(w); }
  else if (k === 'del') W.confirmDel(id, viewerSync);
}
// i dati sono cambiati (eliminato qui o da un'altra parte, nuovo risultato): se quello aperto non c'è più si passa
// al successivo (o al precedente, se era l'ultimo); se è sparito un altro si aggiornano solo il numero e le frecce
export function viewerSync() {
  if (!isOpen()) return;
  const i = LIST.indexOf(CUR);
  const was = LIST.length;
  LIST = LIST.filter((x) => x === CUR || canView(x));
  if (canView(CUR)) { if (LIST.length !== was) counter(); return; }
  LIST = LIST.filter((x) => x !== CUR);
  if (!LIST.length) { closeView(); return; }
  CUR = LIST[Math.max(0, Math.min(i, LIST.length - 1))];
  paint();
}
function counter() {
  const b = box(), i = LIST.indexOf(CUR), n = LIST.length;
  if (!b) return;
  const c = $('.mv-n', b);
  if (c) c.textContent = n > 1 ? `${i + 1} / ${n}` : '';
  const pv = $('.mv-nav.prev', b), nx = $('.mv-nav.next', b);
  if (pv) pv.disabled = i <= 0;
  if (nx) nx.disabled = i >= n - 1;
}
