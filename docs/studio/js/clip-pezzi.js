// NoonFrame Studio · Clipping, i pezzi in comune fra le pagine del percorso: scrittura solo di quello che cambia, testata del pannello,
// riquadro del video, disegni del formato, stato di un lavoro, scaricare e eliminare
import { t, $, el, nfmt, toast, svg } from './core.js';
import { esc, ic, viewY } from './ui.js';
import { confirmBox, closeModal, openAuth } from './modals.js';
import * as K from './clip-core.js';

export const API = {};      // go, notify, refocus… li mette clip.js all'avvio
export const LOCK_IC = 'M7.5 11V8a4.5 4.5 0 0 1 9 0v3M5.5 11h13v9.5h-13z';
export const lock = (s = 22) => svg(LOCK_IC, s, 2);

// scrive un pezzo di pagina solo se è cambiato: video, disegni e campi degli altri pezzi restano dove sono. Il fuoco resta sullo stesso comando
const attr = (k, v) => `[data-${k}="${CSS.escape(v)}"]`;
function nameOf(f) {
  if (f.id) return '#' + CSS.escape(f.id);
  const d = f.dataset, s = f.closest('[data-seg]');
  if (s && d.v != null) return attr('seg', s.dataset.seg) + ' ' + attr('v', d.v);
  if (d.dd) return attr('dd', d.dd);
  if (d.act) return attr('act', d.act) + ['id', 'v', 'n', 'h', 'i'].map((k) => (d[k] == null ? '' : attr(k, d[k]))).join('');
  return f.getAttribute('href') ? `a[href="${CSS.escape(f.getAttribute('href'))}"]` : '';
}
export function put(sel, html, after) {
  const b = typeof sel === 'string' ? $(sel) : sel;
  if (!b || b.cpHtml === html) return false;
  const f = document.activeElement !== b && b.contains(document.activeElement) ? document.activeElement : null, key = f && nameOf(f);
  const pos = f && f.selectionStart != null ? [f.selectionStart, f.selectionEnd] : null;
  b.cpHtml = html;
  b.innerHTML = html;
  if (f) {
    const n = key && b.querySelector(key);
    if (n && !n.disabled) { n.focus({ preventScroll: true }); if (pos && n.setSelectionRange) try { n.setSelectionRange(...pos); } catch (e) { /* campo senza selezione */ } }
    queueMicrotask(land);
  }
  if (after) after(b);
  return true;
}
// il comando di prima non c'è più, o adesso è spento: il fuoco va al titolo della pagina, così col tasto Tab si continua da lì e non dall'inizio del sito
export function land() {
  const a = document.activeElement;
  if (a && a !== document.body && !a.disabled && a.getClientRects().length) return;      // un comando appena nascosto tiene il fuoco ancora per un attimo
  const h = [$('#tph'), $('#cpr h2')].find((x) => x && x.getClientRects().length);
  if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}

// testata del pannello: titolo e una riga; nelle pagine interne la freccia per tornare, nello stesso posto del titolo
export const head = (title, sub, backTo, backLabel) => `<div class="tp-tt${backTo ? ' cp-hb' : ''}">${backTo ? `<a class="cp-bk" href="${esc(backTo)}" aria-label="${esc(backLabel)}">${ic('chevl', 17, 2)}</a>` : ''}<div><h1 id="tph" tabindex="-1"${title.length > 24 ? ` title="${esc(title)}"` : ''}>${title ? esc(title) : '<span class="sk" aria-hidden="true"></span>'}</h1>${sub ? `<small>${esc(sub)}</small>` : backTo ? '' : '<small>&nbsp;</small>'}</div></div>`;

// telefono: la freccia per tornare ai video, in cima alla pagina (sul computer è nella testata del pannello)
export const up = () => `<a class="cp-up" href="#clip">${ic('chevl', 16, 2)}<span>${esc(t('cl2.allv'))}</span></a>`;

// il video di partenza: copertina a tutto riquadro, titolo e dati sopra il velo. Stessa misura in ogni stato
export function videoBlock({ img, platform, title, meta, btn, p, busy, cls = '' }) {
  return `<div class="cp-vb full ${cls}">${img ? `<img class="cp-i" src="${esc(img)}" alt="" decoding="async" referrerpolicy="no-referrer">` : `<span class="cp-vb0" aria-hidden="true">${K.platLogo(platform, 30)}</span>`}
    ${btn || ''}<span class="cp-vt">${title ? `<b>${esc(title)}</b>` : ''}<small class="num">${busy ? '<span class="cl-sp" aria-hidden="true"></span>' : ''}${meta}</small></span>${p == null ? '' : `<i class="cp-vp" style="--p:${Math.round(p * 1000) / 10}%"></i>`}</div>`;
}

// formato delle clip: quattro disegni a linea, tutti della stessa misura
const FR = '<rect x="1" y="1" width="26" height="46" rx="5"/>';
const DRAW = {
  auto: FR + '<path d="M20.2 21.2a6.4 6.4 0 0 0-11.6-1.6M7.8 26.8a6.4 6.4 0 0 0 11.6 1.6"/><path d="M8.2 16.4v3.4h3.4M19.8 31.6v-3.4h-3.4"/>',
  podcast: FR + '<circle cx="14" cy="19" r="4.6"/><path d="M5.4 38.5c.9-6.2 4.3-9.4 8.6-9.4s7.7 3.2 8.6 9.4"/>',
  gaming: FR + '<path d="M1 19h26"/><circle cx="14" cy="8.4" r="2.6"/><path d="M8.6 18.6c.6-3.4 2.7-5.1 5.4-5.1s4.8 1.7 5.4 5.1"/><path d="M9.6 30.4v5.2M7 33h5.2"/><circle cx="18.6" cy="33" r="1.9"/>',
  fit: FR + '<rect x="1" y="16.4" width="26" height="15.2"/><path d="M12 21.2v5.6l4.8-2.8z"/>',
};
DRAW.split = DRAW.gaming; DRAW.full = DRAW.podcast;
export const draw = (k) => `<svg width="28" height="48" viewBox="0 0 28 48" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${DRAW[k]}</svg>`;
export const MODE_KEYS = { auto: 'auto', podcast: 'full', gaming: 'split', fit: 'fit' };
export const modeName = (m) => t('cl2.o.' + (MODE_KEYS[m] || m || 'auto'));
const shortName = (m) => { const k = MODE_KEYS[m] || m; return k === 'split' || k === 'fit' ? t('cl2.os.' + k) : modeName(m); };   // sulla scheda, sempre su una riga
export function formats(list, cur, act, off) {
  return `<div class="cp-fo${off ? ' off' : ''}" role="group" aria-label="${esc(t('cl2.fmt'))}">${list.map((k) => `<button type="button" class="cp-fc" data-act="${act}" data-v="${k}" aria-pressed="${k === cur}" aria-label="${esc(modeName(k))}" title="${esc(modeName(k))}" ${off ? 'disabled' : ''}>${draw(k)}<span>${esc(shortName(k))}</span></button>`).join('')}</div>`;
}
// un titolo in due colori: le parole fra asterischi sono blu
export const duo = (s) => esc(s).replace(/\*([^*]+)\*/, '<i>$1</i>');
export const langName = (l) => (l ? t('cl2.lang.' + l) : t('cl.p.auto'));
// un pulsante che cambia scritta senza cambiare misura: le due (html) stanno nello stesso posto e se ne vede una
export const either = (a, b, on) => `<span class="cp-2l"><span${on ? ' class="no" aria-hidden="true"' : ''}>${a}</span><span${on ? '' : ' class="no" aria-hidden="true"'}>${b}</span></span>`;
export { dayHour } from './core.js';

// ------------------------------------------------------------ stato e dati di un lavoro
export const clipsN = (n) => (n === 1 ? t('cl.n.clip1') : t('cl.n.clips', { n }));
export function stateOf(j) {
  if (K.isRun(j)) return t('cl.st.run') + ' · ' + Math.round(j.progress * 100) + '%';
  if (j.status === 'done') return j.expired ? t('cl.st.gone') : clipsN(j.clips.length);
  return j.status === 'cancelled' ? t('cl.st.cancel') : t('cl.st.failed');
}
// fase vera, con la clip che si sta montando quando il server lo dice
export function phaseOf(j, sep = ' · ') {
  if (j.status === 'queued') return t('cl.step.queue');
  const s = K.STEPS[K.stageOf(j)] || 'dl', m = s === 'make' && j.message.match(/\((\d{1,2})\s*\/\s*(\d{1,2})\)/);
  return t('cl.step.' + (s === 'dl' && j.platform === 'file' ? 'file' : s)) + (m ? `${sep}${m[1]}/${m[2]}` : '');
}
export const etaTxt = (s) => (s == null || s <= 0 ? '' : s < 90 ? t('cl2.eta.s') : t('cl2.eta', { m: Math.round(s / 60) }));

// quanto costa una modifica, detto accanto al pulsante. left = quante gratis restano per quella clip
export const priceTxt = (cost, left) => (cost > 0 ? t('cl2.ed.cost', { n: nfmt(cost) }) : left > 1 ? t('cl2.ed.free', { n: left }) : left === 1 ? t('cl2.ed.free1') : t('cl2.ed.gratis'));
// il pulsante principale del piede: sempre la stessa misura, col giro mentre lavora
export const mainBtn = (act, label, dis, busy, icon = '', cls = '') => `<span class="gw"><button type="button" class="go${busy ? ' busy' : ''}${cls}" data-act="${act}" ${dis ? 'disabled' : ''}><span class="gl">${busy ? '' : icon}${esc(label)}</span></button></span>`;
// interruttore con la sua scritta
export const toggle = (act, label, on, off) => `<button type="button" class="tgl" role="switch" data-act="${act}" aria-checked="${!!on}" ${off ? 'disabled' : ''}><span class="tgl-l">${esc(label)}</span><span class="sw"></span></button>`;
export async function copyText(s) {
  try { await navigator.clipboard.writeText(s); toast(t('s.copied')); } catch (e) { toast(t('js.err')); }
}

// la clip da aprire già col foglio delle modifiche (la matita sotto una clip del progetto, dal telefono): la legge la pagina della clip
export const next = { sheet: '' };

// il foglio delle modifiche del telefono sta sopra la tastiera: --cpkb è quanto spazio prende, cp-kb dice che è aperta
let keys = false;
function lift() {
  const h = Math.max(0, Math.round(innerHeight - viewY().bottom));
  const was = document.body.classList.contains('cp-kb');
  document.body.style.setProperty('--cpkb', h + 'px');
  document.body.classList.toggle('cp-kb', h > 120);
  // col foglio più basso la parola che si sta correggendo resta in vista
  if (!was && h > 120) { const b = $('#cpwl .cp-wd.on'); if (b) b.scrollIntoView({ block: 'center' }); }
}
export function followKeys(on) {
  const v = window.visualViewport;
  if (!v || on === keys) return;
  keys = on;
  for (const k of ['resize', 'scroll']) v[on ? 'addEventListener' : 'removeEventListener'](k, lift);
  if (on) lift(); else { document.body.style.removeProperty('--cpkb'); document.body.classList.remove('cp-kb'); }
}

// telefono: con un foglio aperto il gesto «indietro» chiude il foglio, non la pagina. fn = chi lo chiude, niente = l'ha già chiuso un pulsante
let down = null, at = '';
const ours = () => !!(history.state && history.state.cpSheet);
export function backCloses(fn) {
  if (fn) { down = fn; at = location.hash; if (!ours()) history.pushState({ cpSheet: 1 }, ''); } else { down = null; if (ours()) history.back(); }
}
addEventListener('popstate', () => {
  if (ours()) { if (!down) history.back(); }   // il passo di un foglio che non c'è più, perché intanto si era andati altrove: lo si salta
  else if (down && location.hash === at) { const f = down; down = null; f(); }
});

// ------------------------------------------------------------ scaricare: il file si chiama come la clip
export function fileName(c, i) {
  const x = (c.name || c.hook).replace(/[\\/:*?"<>|\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().replace(/^\.+|\.+$/g, '');
  // per simboli interi, e senza quelli arrivati già a metà: con mezza emoji nel nome lo scarico non parte
  const l = Array.from(x).filter((s) => s.length > 1 || s < '\ud800' || s > '\udfff'), y = l.length > 60 ? l.slice(0, 61).join('').replace(/\s+\S*$/, '') : l.join('');
  return (y || t('cl2.dl.name', { n: i || c.n })) + '.mp4';
}
export async function download(id, ns) {
  let j = K.jobOf(id);
  if (!j) return;
  if (!K.fresh(j)) { await K.loadJob(id); j = K.jobOf(id); if (!K.fresh(j)) { toast(t('js.err')); return; } }
  const all = K.sorted(j), list = all.filter((c) => ns.includes(c.n) && c.video && !c.locked), used = new Set();
  if (list.length > 1) toast(t('cl.dl.many'));
  list.forEach((c, i) => {
    // due clip con lo stesso titolo: la seconda prende il numero
    let name = fileName(c, all.indexOf(c) + 1);
    if (used.has(name)) name = name.replace(/\.mp4$/, ` ${all.indexOf(c) + 1}.mp4`);
    used.add(name);
    setTimeout(() => {
      const a = el('a', { href: c.video + (c.video.includes('?') ? '&' : '?') + 'download=' + encodeURIComponent(name), download: name, rel: 'noopener', hidden: true });
      document.body.append(a);
      a.click();
      a.remove();
    }, i * 900);
  });
  if (list.length) K.step('clip_dl', id);
}

// ------------------------------------------------------------ eliminare un progetto: le clip si cancellano subito dal server
export function askRemove(id, then) {
  const j = K.jobOf(id);
  if (!j || K.isRun(j)) return;
  confirmBox({ title: t('cl.del.q'), text: t('cl.del.s'), ok: t('tr.del.ok'), danger: true, onOk: async () => {
    try {
      await K.remove(id);
      closeModal('trm');
      toast(t('s.del.done'));
      if (then) then();
    } catch (e) { if (e.auth) { closeModal('trm'); openAuth('login', location.hash); } else toast(e.code === 'busy' ? t('cl2.ed.busy') : K.errMsg(e)); throw e; }
  } });
}
