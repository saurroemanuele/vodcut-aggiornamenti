// NoonFrame Studio · quello che arriva da fuori con un link: la pagina d'ingresso (noonframe.com) o un link copiato.
//   #inizia  #entra        la finestra per iscriversi o per entrare, sopra la Home (chi è già dentro va alla Home e basta)
//   #crea/<modello>        lo strumento col modello già scelto (anche foto, voce, musica e sfx)
//   #da=<dati>             {t: strumento, m: modello, p: frase, a: impostazioni, v: il link del video da cui fare le clip, e: 1 = serve entrare}
// I dati (JSON in base64url) stanno dopo il #, mai nella query: quello che una persona scrive non deve finire nei registri di nessun server.
// Un link riempie e basta: non fa partire niente e non spende niente, «Genera» e «Crea le clip» restano da premere. Può averlo preparato
// chiunque, quindi ogni campo passa da un controllo e il resto si butta.
import { S } from './kit.js';
import { signedIn } from './session.js';
import * as W from './work.js';
import * as K from './clip-core.js';

// W.TEXT_TOOLS si legge al momento e non qui: work.js, modals.js e questo file si importano a vicenda
const isTool = (x) => W.TEXT_TOOLS.includes(x);
const ID = /^[a-z0-9][a-z0-9._-]{0,59}$/, KEY = /^[a-z][a-z_]{0,29}$/;
const PMAX = 5000, VMAX = 600;   // la frase più lunga che un modello accetta, e il link di un video

// ------------------------------------------------------------ dati nel link
export function pack(x) {
  let s = '';
  for (const b of new TextEncoder().encode(JSON.stringify(x))) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unpack(s) {
  if (!/^[\w-]{4,40000}$/.test(s)) return null;
  try {
    const raw = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    const x = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
    return x && typeof x === 'object' && !Array.isArray(x) ? x : null;
  } catch (e) { return null; }   // tagliato o rovinato (una chat che spezza il link): si apre Studio e basta
}
function clean(x) {
  const out = { t: isTool(x.t) || x.t === 'clip' ? x.t : '', m: typeof x.m === 'string' && ID.test(x.m) ? x.m : '', p: '', a: {}, v: '', e: x.e === 1 };
  if (!out.t) return null;
  if (typeof x.p === 'string') out.p = x.p.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, PMAX);
  if (typeof x.v === 'string') out.v = x.v.trim().slice(0, VMAX);
  if (x.a && typeof x.a === 'object') for (const [k, v] of Object.entries(x.a).slice(0, 12)) {
    if (KEY.test(k) && (typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) || (typeof v === 'string' && v.length <= 60))) out.a[k] = v;
  }
  return out;
}

// ------------------------------------------------------------ arrivo
// Legge l'indirizzo, riempie il modulo giusto e lascia l'indirizzo pulito (la frase non resta nella cronologia). Restituisce la finestra
// da aprire per chi non è ancora entrato ('sign', 'login'), se no ''
export function arrive() {
  const h = location.hash.slice(1);
  const to = (r) => history.replaceState(history.state, '', location.pathname + location.search + '#' + r);
  if (h === 'inizia' || h === 'entra') { to('home'); return signedIn() ? '' : h === 'entra' ? 'login' : 'sign'; }
  const mo = h.match(/^([a-z]{3,8})\/([^/]+)$/);
  if (mo && isTool(mo[1])) {
    if (ID.test(mo[2])) W.put(mo[1], { model: mo[2] });
    to(mo[1]);
    return '';
  }
  if (!h.startsWith('da=')) return '';
  const x = unpack(h.slice(3)), d = x && clean(x);
  if (!d) { to('home'); return ''; }
  if (d.t === 'clip') { if (d.v) K.putLink(d.v); } else { W.put(d.t, { model: d.m, params: d.a, prompt: d.p }); S.focusTa = !!d.p; }
  to(d.t);
  return d.e && !signedIn() ? 'sign' : '';
}

// ------------------------------------------------------------ partenza
// Dentro Instagram, TikTok e simili Google non fa entrare: si copia il link e si apre in un altro browser. Il link porta con sé quello che è
// già scritto (frase, modello, impostazioni o video), se no di là si ricomincia da capo
export function carry() {
  const r = location.hash.slice(1).split('/')[0], tool = isTool(r) || r === 'clip' ? r : S.r === 'home' && isTool(S.hk) ? S.hk : '';
  if (tool === 'clip') { const v = K.link(); return v ? '#da=' + pack({ t: 'clip', v, e: 1 }) : '#clip'; }
  if (!tool) return r ? '#' + r : '';
  const f = W.form(tool);
  if (!f.prompt && !f.model) return '#' + tool;
  const x = { t: tool, e: 1 };
  if (f.model) x.m = f.model;
  if (f.prompt) x.p = f.prompt.slice(0, PMAX);
  if (Object.keys(f.params).length) x.a = f.params;
  return '#da=' + pack(x);
}
