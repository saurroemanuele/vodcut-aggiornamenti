// NoonFrame Studio · basi comuni: testi nella lingua della pagina, formati, piccoli aiuti per il DOM, messaggi brevi.
// I testi arrivano dalla pagina (generata da tools/studio/build.py da tools/studio/testi.txt): qui non si scrivono frasi.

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

export const nfmt = (n) => new Intl.NumberFormat(LOCALE).format(Math.round(Number(n) || 0));
export const eur = (n) => new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'EUR' }).format(Number(n) || 0);
export function dfmt(iso, opts) {
  const d = new Date(iso);
  if (!iso || isNaN(d)) return '';
  return new Intl.DateTimeFormat(LOCALE, opts || { day: 'numeric', month: 'long' }).format(d);
}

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

// messaggio breve in basso
let toastT = 0;
export function toast(msg, ms) {
  const box = document.getElementById('toast');
  if (!box || !msg) return;
  box.textContent = msg;
  box.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => box.classList.remove('on'), ms || Math.min(7000, 2400 + msg.length * 40));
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
};
export const svg = (d, size = 18, sw = 1.8) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
