// Disegna i pezzi della pagina d'ingresso che cambiano da soli (docs/landing/pezzi.js) mentre si genera la pagina: così sono già scritti nell'HTML, uguali
// a quelli che il browser ridisegna quando dal pannello cambia qualcosa. Lo chiama tools/landing/build.py, una volta per lingua, con un JSON in ingresso:
//   {texts, cfg, dati}  -> {pezzi: {nome: html}, dati: quelli che servono agli script nella pagina}
//   {riduci: modelli del server, cfg} -> {modelli}
// I moduli di Studio leggono testi e impostazioni dalla pagina: qui la pagina non c'è, e le si dà quello che basta.
import { pathToFileURL } from 'node:url';
import path from 'node:path';

let raw = '';
for await (const c of process.stdin) raw += c;
const IN = JSON.parse(raw), DOCS = path.resolve(path.dirname(process.argv[1]), '..', '..', 'docs');

const nothing = () => {}, json = { 'nf-t': IN.texts || {}, 'nf-cfg': IN.cfg || {} };
const node = () => ({ style: {}, dataset: {}, classList: { add: nothing, remove: nothing, toggle: nothing, contains: () => false }, addEventListener: nothing, setAttribute: nothing, append: nothing, querySelector: () => null, querySelectorAll: () => [] });
const set = (k, v) => Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
const mem = { getItem: () => null, setItem: nothing, removeItem: nothing };
set('window', globalThis);
set('parent', globalThis); set('top', globalThis);
set('document', { ...node(), documentElement: { ...node(), lang: (IN.cfg || {}).lang }, body: node(), getElementById: (id) => (json[id] ? { textContent: JSON.stringify(json[id]) } : null), createElement: node });
set('navigator', { userAgent: '', platform: '', onLine: true, vendor: '' });
set('location', { origin: 'https://noonframe.com', pathname: (IN.cfg || {}).path || '/', search: '', hash: '', href: 'https://noonframe.com/' });
set('history', { state: null, replaceState: nothing, pushState: nothing });
set('localStorage', mem); set('sessionStorage', mem);
set('matchMedia', () => ({ matches: false, addEventListener: nothing }));
set('addEventListener', nothing); set('removeEventListener', nothing);
set('requestAnimationFrame', nothing); set('setInterval', () => 0);
set('innerWidth', 1280); set('innerHeight', 720);

const mod = (n) => import(pathToFileURL(path.join(DOCS, 'landing', n)).href);
const D = await mod('dati.js');
let out;
if (IN.riduci) out = { modelli: D.models(IN.riduci) };
else {
  const P = await mod('pezzi.js');
  out = P.all(IN.dati);
}
process.stdout.write(JSON.stringify(out));
process.exit(0);
