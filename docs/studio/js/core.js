// NoonFrame Studio · basi comuni: testi nella lingua della pagina, formati, piccoli aiuti per il DOM, messaggi brevi.
// I testi arrivano dalla pagina (generata da tools/studio/build.py da tools/studio/testi.txt): qui non si scrivono frasi.
import { CDN, FILES } from './cdn.js';

const read = (id) => { try { return JSON.parse(document.getElementById(id).textContent || 'null'); } catch (e) { return null; } };
const T = read('nf-t') || {};
export const CFG = read('nf-cfg') || {};
export const SEARCH = read('nf-search') || [];
export const LANG = CFG.lang || document.documentElement.lang || 'it';
export const LOCALE = { it: 'it-IT', en: 'en-GB', fr: 'fr-FR', de: 'de-DE', pt: 'pt-BR', es: 'es-ES' }[LANG] || 'it-IT';

// t(chiave, { n: 3 }) -> testo con i segnaposto riempiti
export function t(key, vars) {
  let s = T[key];
  if (s == null) { console.warn('testo mancante', key); s = key; }
  if (vars) for (const k of Object.keys(vars)) s = s.split('{' + k + '}').join(String(vars[k]));
  return s;
}

// c'è un testo con questa chiave? (per i testi facoltativi, come la frase sotto il nome di un modello)
export const hasT = (key) => T[key] != null;

// un solo modo di scrivere i numeri in tutto Studio: le migliaia si separano anche a quattro cifre (3.200), come nei prezzi.
// Dove il browser non conosce «always» lo legge come «sì»: nessun errore, al massimo 3200 in spagnolo e portoghese
const NF = new Intl.NumberFormat(LOCALE, { useGrouping: 'always' }), EF = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'EUR', useGrouping: 'always' });
export const nfmt = (n) => NF.format(Math.round(Number(n) || 0));
export const eur = (n) => EF.format(Number(n) || 0);
// quanto manca a una scadenza: 5:42:10. Le scritte con data-left (il momento, in millisecondi) vanno avanti da sole, un secondo alla volta
const leftOf = (end) => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)), p = (n) => String(n).padStart(2, '0'); return `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; };
const tick = () => { for (const e of document.querySelectorAll('[data-left]')) { const s = leftOf(Number(e.dataset.left)); if (e.textContent !== s) e.textContent = s; } };
setInterval(tick, 1000);
// il numero si scrive appena il pezzo è nella pagina: nell'html resta vuoto, così due disegni uguali restano uguali
export const leftHtml = (end) => { queueMicrotask(tick); requestAnimationFrame(tick); return `<b class="num" data-left="${Number(end) || 0}"></b>`; };
export function dfmt(iso, opts) {
  const d = new Date(iso);
  if (!iso || isNaN(d)) return '';
  return new Intl.DateTimeFormat(LOCALE, opts || { day: 'numeric', month: 'long' }).format(d);
}
// giorno e ora come si dicono: «27 dicembre alle 5.01»
export const dayHour = (x) => { const h = dfmt(x, { hour: 'numeric', minute: '2-digit' }); return t('cl2.when', { d: dfmt(x, { day: 'numeric', month: 'long' }), h: LANG === 'it' ? h.replace(/^0(?=\d)/, '').replace(':', '.') : h }); };

// i video nostri stanno anche nel deposito pubblico di Supabase (tools/media.py), che regge più visite di GitHub Pages: cdn('/studio/media/x.mp4') dà
// l'indirizzo di là, o quello di qui se di là non c'è. Se di là non risponde, lo stesso video si prende da qui
export const cdn = (u) => (CDN && FILES[u] ? CDN + FILES[u] + u.slice(u.lastIndexOf('/')) : u);
export function home(v) {
  const s = (CDN && v.tagName === 'VIDEO' && v.getAttribute('src')) || '', h = s.slice(CDN.length, CDN.length + 8), run = !v.paused;
  const u = s && s.startsWith(CDN) && Object.keys(FILES).find((k) => FILES[k] === h);
  if (!u) return;
  v.src = u + (s.includes('#') ? s.slice(s.indexOf('#')) : '');
  if (run) v.play().catch(() => {});
}
if (CDN) document.addEventListener('error', (e) => home(e.target), true);

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

// el('div', { class: 'x', text: 'ciao', onclick }, figli...) : niente innerHTML con dati che arrivano da fuori
export function el(tag, props, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k === 'text') n.textContent = v;
    else if (k === 'html') n.innerHTML = v;   // solo per icone scritte qui, mai per dati
    else if (k.startsWith('on') && typeof v === 'function') n.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(n.style, v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) n.append(c.nodeType ? c : document.createTextNode(String(c)));
  return n;
}

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const saveData = () => !!(navigator.connection && navigator.connection.saveData);

// eventi tra i pezzi della pagina
const bus = new EventTarget();
export const on = (ev, fn) => bus.addEventListener(ev, (e) => fn(e.detail));
export const emit = (ev, detail) => bus.dispatchEvent(new CustomEvent(ev, { detail }));

// avviso breve: solo per confermare un'azione appena fatta (copiato, salvato, cancellato) o dire cosa non è andato.
// Gli avvisi dei lavori (pronti, non riusciti) stanno solo nella campanella (studio.js, notify). toast(frase) o toast(frase, ms, { text })
let toastT = 0;
export function toast(msg, ms, o) {
  const box = document.getElementById('toast');
  if (!box || !msg) return;
  const x = o || {};
  const dur = ms || Math.min(7000, 2600 + (String(msg).length + String(x.text || '').length) * 35);
  box.classList.remove('on');
  void box.offsetWidth;
  // solo testo: una riga (e una seconda più chiara, se c'è); niente icona né barra del tempo
  const b = document.createElement('b'); b.textContent = msg;
  const parts = [b];
  if (x.text) { const s = document.createElement('small'); s.textContent = x.text; parts.push(s); }
  box.replaceChildren(...parts);
  // nelle pagine degli strumenti sta sotto il risultato, non a metà finestra: lì copriva mezzo «Genera». Con i piani o un'altra finestra aperta torna al centro; una che si sta chiudendo (.out) non conta: molti avvisi partono proprio lì
  const r = innerWidth > 760 && !document.querySelector('.modal:not([hidden]):not(.out), .win.open, .co-bg:not(.out)') && document.querySelector('.tp-r'), w = r ? r.getBoundingClientRect() : null;
  box.style.left = w && w.width > 200 ? `${Math.round(w.left + w.width / 2)}px` : '';
  box.style.maxWidth = w && w.width > 200 ? `${Math.min(480, Math.round(w.width - 24))}px` : '';
  box.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => box.classList.remove('on'), dur);
}

// errore del server -> frase per l'utente. I messaggi delle funzioni sono in italiano: nelle altre lingue si usa una frase nostra
export function errText(e) {
  if (!navigator.onLine) return t('js.offline');
  if (e && e.msg && LANG === 'it') return e.msg;
  return t('js.err');
}

// icone usate dagli script (tracciati del prototipo)
export const ICON = {
  user: 'M12 12.2a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4zM4.8 19.6a7.2 7.2 0 0 1 14.4 0',
  card: 'M3.5 7.5A2 2 0 0 1 5.5 5.5h13a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2zM3.5 10h17M7 15h4',
  out: 'M14 5h4.5A1.5 1.5 0 0 1 20 6.5v11a1.5 1.5 0 0 1-1.5 1.5H14M10 16l-4-4 4-4M6 12h9',
  mcp: 'M9 3.5v4.5M15 3.5v4.5M6.5 8h11v3.2a5.5 5.5 0 0 1-11 0zM12 16.7V21',
  clip: 'M12 13.6a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2zM8.2 15.8a5.4 5.4 0 0 1 0-7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6M5.4 18.6a9.3 9.3 0 0 1 0-13.2M18.6 5.4a9.3 9.3 0 0 1 0 13.2',
  pc: 'M4 5.5h16v10H4zM9 19h6M12 15.5V19',
  globe: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM3.5 12h17M12 3.5c2.4 2.4 3.5 5.2 3.5 8.5s-1.1 6.1-3.5 8.5c-2.4-2.4-3.5-5.2-3.5-8.5s1.1-6.1 3.5-8.5z',
  plus: 'M12 5v14M5 12h14',
  coins: 'M9.5 15a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11zM15.4 9.1a5.5 5.5 0 1 1-6.3 6.3M9.5 7.5v4',
  gear: 'M4 7h9M17 7h3M15 4.8v4.4M4 17h3M11 17h9M9 14.8v4.4',
  help: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM9.6 9.6a2.5 2.5 0 0 1 4.9.7c0 1.7-2.5 2-2.5 3.7M12 17h.01',
  info: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 11v5.5M12 7.8h.01',
  chevR: 'M9.5 6l6 6-6 6',
  chevD: 'M6 9.5l6 6 6-6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  pen: 'M4.5 19.5h4l10.3-10.3a2.8 2.8 0 0 0-4-4L4.5 15.5zM13.5 6.5l4 4',
  cal: 'M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4',
  image: 'M4.5 5.5h15v13h-15zM4.5 15.5l4.5-4.5 4 4 2.5-2.5 4 4M15 9.5h.01',
  back: 'M14.5 6l-6 6 6 6',
  trash: 'M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.9 12.2h9.2L17.5 7M10.3 10.8v5M13.7 10.8v5',
};
// logo di Discord (pieno, non a tratto)
export const DISCORD = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52.07.07 0 0 0-.08.04c-.21.38-.44.87-.61 1.25a18.27 18.27 0 0 0-5.49 0 12.6 12.6 0 0 0-.62-1.25.08.08 0 0 0-.08-.04 19.74 19.74 0 0 0-4.88 1.52.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06c0 .02.01.04.03.06a19.9 19.9 0 0 0 5.99 3.03.08.08 0 0 0 .08-.03c.46-.63.87-1.3 1.23-1.99a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.89.08.08 0 0 1-.01-.13l.37-.29a.07.07 0 0 1 .08-.01c3.93 1.79 8.18 1.79 12.06 0a.07.07 0 0 1 .08.01l.37.29a.08.08 0 0 1-.01.13c-.6.35-1.22.65-1.87.89a.08.08 0 0 0-.04.11c.36.7.77 1.36 1.22 1.99a.08.08 0 0 0 .09.03 19.84 19.84 0 0 0 6-3.03.08.08 0 0 0 .03-.06c.5-5.18-.84-9.67-3.55-13.66a.06.06 0 0 0-.03-.03zM8.02 15.33c-1.18 0-2.16-1.09-2.16-2.42s.96-2.42 2.16-2.42c1.21 0 2.18 1.1 2.16 2.42 0 1.33-.96 2.42-2.16 2.42zm7.97 0c-1.18 0-2.15-1.09-2.15-2.42s.95-2.42 2.15-2.42c1.21 0 2.18 1.1 2.16 2.42 0 1.33-.95 2.42-2.16 2.42z"/></svg>';
export const svg = (d, size = 18, sw = 1.8) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
