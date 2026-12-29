// NoonFrame Studio · accesso con Google e sessione.
// La sessione è la stessa della pagina clip e di collega.html (localStorage "nf.sess" = {at, rt, exp}):
// chi è già entrato da una di quelle pagine qui è già dentro, e viceversa.
import { CFG, emit } from './core.js';

const SB = CFG.sb, KEY = CFG.key, CK = window.NFConsenso;   // la scelta sui cookie (docs/consenso.js)
const SESS = 'nf.sess', ASKED = 'nf.login', ROUTE = 'nf.studio.route';

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* modalità privata: resta in memoria */ } },
  raw(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) { /* niente */ } },
};

// l'account è stato appena eliminato da questa scheda: nel browser non resta niente di suo, tranne la scelta sui cookie. Si pulisce anche alla ripartenza,
// prima che qualcuno legga: chiudendosi, la pagina di prima può avere riscritto le bozze
const GONE = 'nf-erased';
function wipe() {
  for (const get of [() => localStorage, () => sessionStorage]) {
    try { const m = get(); Object.keys(m).forEach((k) => { if (/^nf[.-]/.test(k) && k !== 'nf.consenso') m.removeItem(k); }); } catch (e) { /* senza memoria non c'è niente da togliere */ }
  }
}
export const erased = (() => { try { if (!sessionStorage.getItem(GONE)) return false; } catch (e) { return false; } wipe(); return true; })();

let S = valid(store.get(SESS));
function valid(s) { return s && typeof s.at === 'string' && typeof s.rt === 'string' && Number(s.exp) > 0 ? s : null; }
// nell'anteprima del pannello admin la sessione è solo in memoria: niente localStorage
function save(s) { S = s; if (!PV) store.set(SESS, s); }
// la sessione è finita da sola (scaduta, o chiusa da un altro dispositivo) e chi c'era è ancora qui: non è una persona nuova, deve solo rientrare
let LOST = false;
export const sessionLost = () => LOST && !S;
function drop() { LOST = true; save(null); emit('session', null); }

// ---- anteprima nel pannello admin (admin.saurroemanuele.com › Studio › Anteprima)
// Solo quando questa pagina è la cornice diretta del pannello: il pannello manda il token di accesso del suo account Google
// (dura al massimo un'ora e lo rinnova lui), così Studio si vede come lo vede chi è entrato. Il token resta solo in memoria:
// mai in localStorage, mai nei log, mai rinnovato o chiuso da qui (il refresh token non arriva: la sessione del pannello resta sua).
// Si accettano messaggi solo da quell'origine e solo dalla finestra che contiene la pagina; si risponde solo a quell'origine.
const ADMIN = 'https://admin.saurroemanuele.com';
const FRAMED = (() => { try { return window.parent !== window && window.top === window.parent; } catch (e) { return false; } })();
let PV = false;       // true quando il pannello ha risposto: da lì la sessione arriva solo da lui
let pvWait = null;    // chi aspetta un token nuovo
let pvAsked = 0;      // ultima richiesta di un token nuovo al pannello
const JWT = /^[\w-]{10,}\.[\w-]{10,}\.[\w-]{10,}$/;
const subOf = (at) => { try { return JSON.parse(atob(at.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || ''; } catch (e) { return ''; } };
export const preview = () => PV;
// la pagina è dentro una cornice (per esempio l'anteprima del pannello, anche prima che il pannello risponda)
export const framed = () => FRAMED;
function askPanel(type) { try { window.parent.postMessage({ type }, ADMIN); } catch (e) { /* niente */ } }
if (FRAMED) {
  addEventListener('message', (e) => {
    if (e.origin !== ADMIN || e.source !== window.parent) return;
    const d = e.data;
    if (!d || typeof d !== 'object' || d.type !== 'nf-preview') return;
    const at = typeof d.at === 'string' && JWT.test(d.at) ? d.at : null;
    const exp = Number(d.exp) > Date.now() / 1000 ? Number(d.exp) : Date.now() / 1000 + 300;
    const before = S ? subOf(S.at) : '';
    if (!PV) { PV = true; S = null; }
    S = at ? { at, rt: '', exp, pv: true } : null;
    if (pvWait) { pvWait(S ? S.at : null); pvWait = null; }
    const now = S ? subOf(S.at) : '';
    if (before !== now) emit('session', S ? 'in' : null);
  });
  askPanel('nf-preview-ready');
}

// Google e i browser dentro le app (Instagram, TikTok…) non vanno d'accordo: lì l'accesso si blocca
export const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Bytedance|Snapchat|LinkedInApp|\bLine\//i.test(navigator.userAgent || '');

// ---- ritorno da Google: i token arrivano nell'indirizzo dopo il #
// Si accettano solo se l'accesso l'ha chiesto questo browser da meno di 15 minuti:
// un link preparato da altri con i suoi token non ti fa entrare nel suo account.
export function intake() {
  const h = location.hash;
  if (!h || h.length < 10 || !/(access_token|error)=/.test(h)) return null;
  const p = new URLSearchParams(h.slice(1));
  const asked = Number(store.raw(ASKED) || 0);
  const route = store.raw(ROUTE) || '';
  store.del(ASKED); store.del(ROUTE);
  const fresh = asked && Date.now() - asked < 15 * 60000;
  let res = null;
  if (p.get('access_token') && fresh) {
    save({ at: p.get('access_token'), rt: p.get('refresh_token') || '', exp: Date.now() / 1000 + Number(p.get('expires_in') || 3600) });
    res = { ok: true };
  } else if (p.get('error') && fresh) {
    res = { err: true };
  }
  // via i token dall'indirizzo (e dalla cronologia), si torna dove eri
  history.replaceState(null, '', location.pathname + location.search + (/^#[\w-]{1,30}(\/[\w-]{1,40}){0,2}$/.test(route) ? route : ''));
  return res;
}

export function login(route) {
  // nell'anteprima del pannello Google non si apre (la cornice non può): entra con l'account del pannello
  if (PV) { askPanel('nf-preview-login'); return; }
  try {
    localStorage.setItem(ASKED, String(Date.now()));
    if (route) localStorage.setItem(ROUTE, route); else localStorage.removeItem(ROUTE);
  } catch (e) { /* senza localStorage il ritorno non viene accettato: lo diciamo dopo */ }
  location.href = SB + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(backTo());
}

// indirizzo di ritorno da Google: la pagina, più il link del creator (?ref=nome) e la prova dell'onboarding (?onboarding=…), così
// attraversano l'accesso senza salvare niente sul dispositivo. Il codice che non è né salvato né nell'indirizzo ce l'ha in memoria consenso.js.
// Solo valori controllati; il resto dell'indirizzo si perde come prima.
// Supabase accetta il ritorno perché è sullo stesso dominio del sito (Site URL https://noonframe.com), con o senza parametri.
function backTo() {
  const q = new URL(CK ? CK.codice.porta(location.href) : location.href).searchParams, keep = new URLSearchParams();
  const ref = (q.get('ref') || '').trim().toLowerCase();
  if (/^[a-z0-9_]{1,24}$/.test(ref)) keep.set('ref', ref);
  const ob = (q.get('onboarding') || '').trim();
  if (/^(demo|[a-z][a-z0-9_]{0,23}(:[A-D])?)$/.test(ob)) keep.set('onboarding', ob);
  const s = keep.toString();
  return location.origin + location.pathname + (s ? '?' + s : '');
}

export async function logout() {
  const at = S && S.at;
  LOST = false;
  save(null);
  emit('session', null);
  // anteprima: si esce solo qui (vista da visitatore), la sessione del pannello non si chiude mai da Studio
  if (PV) { askPanel('nf-preview-out'); return; }
  if (!at) return;
  // chiude la sessione anche sul server; se non risponde pazienza, qui sei già fuori
  try {
    await fetch(SB + '/auth/v1/logout?scope=local', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + at }, keepalive: true });
  } catch (e) { /* niente */ }
}

export const signedIn = () => !!S;

// «Elimina account» (funzione «account», la stessa della pagina clip): chiude l'abbonamento, cancella clip, file, crediti e profilo; finito, si toglie
// tutto anche da questo browser e la pagina riparte da capo. Se la risposta non è un sì (persa per strada, server lento) si chiede al server se
// l'account c'è ancora: si dice «eliminato» solo quando è vero, e «non ci siamo riusciti» solo quando c'è ancora
async function there(at) {
  const r = await fetch(SB + '/auth/v1/user', { headers: { apikey: KEY, Authorization: 'Bearer ' + at } });
  if (r.ok) return true;
  const j = await r.json().catch(() => ({}));
  return j.error_code !== 'user_not_found' && j.code !== 'user_not_found';
}
let erasing = null;
export const erase = () => erasing || (erasing = eraseNow().finally(() => { erasing = null; }));
async function eraseNow() {
  const at = await token();
  if (!at) throw Object.assign(new Error('auth'), { auth: true });
  try {
    await fn('account', { op: 'delete', confirm: 'ELIMINA' }, { auth: true });
  } catch (e) {
    if (await there(at).catch(() => true)) throw e;
  }
  LOST = false;
  save(null);
  wipe();
  try { sessionStorage.setItem(GONE, '1'); location.replace(location.pathname); await new Promise((ok) => setTimeout(ok, 6000)); sessionStorage.removeItem(GONE); } catch (e) { /* senza memoria si resta su questa pagina */ }
  emit('session', null);   // qui si arriva solo se la pagina non è ripartita
}

// token valido (lo rinnova da solo un minuto e mezzo prima che scada)
let refreshing = null;
export function token() {
  if (!S) return Promise.resolve(null);
  if (S.exp - 90 > Date.now() / 1000) return Promise.resolve(S.at);
  if (S.pv) {
    // anteprima: il token nuovo lo manda il pannello (negli ultimi 90 secondi si chiede, alla scadenza si aspetta al massimo 4 secondi)
    if (S.exp > Date.now() / 1000 + 5) { if (Date.now() - pvAsked > 20000) { pvAsked = Date.now(); askPanel('nf-preview-ready'); } return Promise.resolve(S.at); }
    return new Promise((res) => {
      pvWait = res;
      askPanel('nf-preview-ready');
      setTimeout(() => { if (pvWait === res) { pvWait = null; res(S && S.exp > Date.now() / 1000 ? S.at : null); } }, 4000);
    });
  }
  if (refreshing) return refreshing;
  const rt = S.rt;
  refreshing = fetch(SB + '/auth/v1/token?grant_type=refresh_token', {
    method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: rt }),
  }).then(async (r) => {
    if (r.ok) {
      const j = await r.json();
      save({ at: j.access_token, rt: j.refresh_token, exp: Date.now() / 1000 + Number(j.expires_in || 3600) });
      return S.at;
    }
    // un'altra scheda può averlo già rinnovato: in quel caso il refresh vecchio non vale più, ma la sessione nuova sì
    const other = valid(store.get(SESS));
    if (other && other.rt !== rt) { S = other; return S.at; }
    if (r.status >= 400 && r.status < 500) { drop(); return null; }
    throw new Error('refresh');
  }).catch((e) => {
    // rete o server giù: la sessione resta, si riprova alla prossima chiamata
    throw Object.assign(e instanceof Error ? e : new Error('refresh'), { net: true });
  }).finally(() => { refreshing = null; });
  return refreshing;
}

// chi è entrato: dal token di accesso (nome e foto li manda Google)
export function user() {
  if (!S) return null;
  try {
    const b = S.at.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b + '==='.slice((b.length + 3) % 4));
    const p = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))));
    const m = p.user_metadata || {};
    const pic = String(m.avatar_url || m.picture || '');
    return {
      id: p.sub || '',
      email: p.email || m.email || '',
      name: String(m.full_name || m.name || '').trim(),
      // solo foto https di Google (le altre la pagina non le carica comunque)
      avatar: /^https:\/\/lh\d\.googleusercontent\.com\//.test(pic) ? pic : '',
    };
  } catch (e) { return null; }
}

// data di iscrizione (per "Su NoonFrame da…"): la dà Supabase Auth, non sta nel token
let me = null;
export async function since() {
  const u = user();
  if (!u) return '';
  if (me && me.id === u.id) return me.at;
  const at = await token();
  if (!at) return '';
  const r = await fetch(SB + '/auth/v1/user', { headers: { apikey: KEY, Authorization: 'Bearer ' + at } });
  if (!r.ok) throw Object.assign(new Error('user'), { status: r.status });
  const j = await r.json();
  me = { id: u.id, at: typeof j.created_at === 'string' ? j.created_at : '' };
  return me.at;
}

// ---- funzioni del database con l'accesso dell'utente (le stesse dell'app per computer: app_profile, app_set_profile…)
// Ognuna lavora solo sull'account di chi chiama (auth.uid() nel database).
export async function rpc(name, body) {
  const at = await token();
  if (!at) throw Object.assign(new Error('auth'), { auth: true });
  let r;
  try {
    r = await fetch(SB + '/rest/v1/rpc/' + name, {
      method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + at, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}),
    });
  } catch (e) {
    throw Object.assign(new Error('net'), { net: true });
  }
  const j = await r.json().catch(() => null);
  if (!r.ok) {
    // missing: la funzione nel database non c'è ancora (per esempio la copertina prima della migrazione)
    throw Object.assign(new Error('rpc'), { status: r.status, code: (j && j.code) || '', msg: String((j && j.message) || ''),
      auth: r.status === 401, missing: r.status === 404 || (j && j.code === 'PGRST202') });
  }
  return j;
}

// ---- funzioni pubbliche del database (anche da ospite), per esempio studio_panels_get (le schede "Novità" scritte dal pannello admin).
// Con l'accesso manda anche il token: la funzione sa chi è nel team (i pannelli "solo team"). Errori: null, e chi chiama tiene quello che ha.
export const pub = (name, body) => pubTry(name, body).catch(() => null);
// la stessa chiamata per chi deve sapere cosa non è andato (il modulo dei creator): lancia {net} senza rete, {status, msg} con la
// risposta del server (msg = il testo di raise exception)
export async function pubTry(name, body) {
  const headers = { apikey: KEY, 'Content-Type': 'application/json' };
  try { const at = await token(); if (at) headers.Authorization = 'Bearer ' + at; } catch (e) { /* senza token: da ospite */ }
  let r;
  try { r = await fetch(SB + '/rest/v1/rpc/' + name, { method: 'POST', headers, body: JSON.stringify(body || {}) }); } catch (e) { throw Object.assign(new Error('net'), { net: true }); }
  const j = await r.json().catch(() => null);
  if (!r.ok) throw Object.assign(new Error('rpc'), { status: r.status, msg: String((j && j.message) || '') });
  return j;
}

// ---- chiamate alle funzioni di Supabase
// auth: true = serve l'accesso (senza, errore {auth:true}); false = anche da ospite
export async function fn(name, body, opts) {
  const o = opts || {};
  const headers = { apikey: KEY, 'Content-Type': 'application/json' };
  if (o.auth) {
    const at = await token();
    if (!at) throw Object.assign(new Error('auth'), { auth: true });
    headers.Authorization = 'Bearer ' + at;
  }
  let r;
  try {
    r = await fetch(SB + '/functions/v1/' + name, { method: 'POST', headers, body: JSON.stringify(body || {}) });
  } catch (e) {
    throw Object.assign(new Error('net'), { net: true });
  }
  // un «sì» arrivato a metà vale come nessuna risposta: chi ha chiamato rifà la stessa domanda (o guarda com'è andata) e non fa pagare due volte
  const j = await r.json().catch(() => { if (r.ok) throw Object.assign(new Error('net'), { net: true, lost: true }); return {}; });
  if (r.status === 401 && o.auth) { drop(); throw Object.assign(new Error('auth'), { auth: true }); }
  if (!r.ok || j.error) {
    const er = j.error;
    const code = (er && typeof er === 'object' ? er.code : null) || j.code || (typeof er === 'string' ? er : '') || 'http';
    const msg = (er && typeof er === 'object' ? er.message : null) || j.msg || j.message || '';
    // data: il resto della risposta (per esempio i crediti che servono o gli avvisi da confermare)
    throw Object.assign(new Error(code), { status: r.status, code, msg, data: j });
  }
  return j;
}

// ---- statistiche anonime del percorso (le stesse della pagina clip): niente cookie, niente dati personali.
// Non si conta chi le ha spente nella finestra dei cookie o chiede di non essere tracciato (lo sa consenso.js, che gira prima dei moduli; se
// manca non si conta), né l'anteprima del pannello, né la versione di prova sul sottodominio di test. Chi lascia segni nf.step.* lo chiede qui.
export const counts = () => !!CK && CK.puo('statistiche') && !FRAMED && !CFG.prova;
export function hit(k, d) {
  if (!counts()) return;
  try {
    const q = new URLSearchParams(location.search);
    const body = JSON.stringify({ k, d: d || '', p: location.pathname, l: CFG.lang || 'it', r: document.referrer,
      us: q.get('utm_source') || q.get('ref'), um: q.get('utm_medium'), uc: q.get('utm_campaign'), w: innerWidth });
    const url = SB + '/functions/v1/site-hit';
    if (!(navigator.sendBeacon && navigator.sendBeacon(url, body))) fetch(url, { method: 'POST', body, keepalive: true, mode: 'no-cors' }).catch(() => {});
  } catch (e) { /* le statistiche non devono mai rompere la pagina */ }
}

// accesso o uscita da un'altra scheda: la pagina si aggiorna da sola
addEventListener('storage', (e) => {
  if (PV) return;
  if (e.key !== SESS && e.key !== null) return;
  const was = !!S;
  S = valid(store.get(SESS));
  if (was !== !!S) emit('session', S ? 'in' : null);
});
