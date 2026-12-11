// NoonFrame Studio · dati veri dell'account e del listino.
// Ospite: listino pubblico (funzione pay, op catalog: solo piani e ricariche, niente offerte).
// Con l'accesso: funzione ai, op catalog (saldo, piano e listino con le offerte valide per te).
// Niente numeri inventati: se un dato non c'è, la pagina non lo mostra.
import { LANG, emit, nfmt, xfmt } from './core.js';
import { fn, rpc, signedIn, user } from './session.js';

export const D = {
  user: null,     // {id, email, name, avatar, username}: nome e foto del profilo NoonFrame se ci sono, altrimenti quelli di Google
  prof: null,     // profilo NoonFrame (app_profile): nome, nome utente, foto caricata
  acct: null,     // saldo e piano (solo con l'accesso)
  plans: [],      // [{id, name, price, priceYear, monthly, tagline, perks}]
  packs: [],
  offers: [],     // solo con l'accesso
  welcome: 0,     // crediti di benvenuto: solo se il listino pubblico li manda (oggi no)
  ready: false,   // prima risposta arrivata (o fallita)
  err: null,
};

const num = (v) => (v == null || v === '' || isNaN(Number(v)) ? null : Number(v));
const arr = (v) => (Array.isArray(v) ? v : []);
const txt = (v) => (typeof v === 'string' ? v : '');
// listino pubblico: italiano oppure inglese (le altre lingue arrivano solo dal listino con l'accesso)
const pick = (it, en) => (LANG === 'it' ? it : (en != null && en !== '' ? en : it));

function plansFromPublic(list) {
  return arr(list).map((p) => ({
    id: txt(p.id), name: txt(p.name), price: num(p.price_eur), priceYear: num(p.price_year_eur), monthly: num(p.monthly),
    tagline: txt(pick(p.tagline, p.tagline_en)), perks: arr(pick(p.perks, p.perks_en)).filter((x) => typeof x === 'string'),
  })).filter((p) => p.id && p.price != null);
}
function plansFromCatalog(list) {
  return arr(list).map((p) => ({
    id: txt(p.id), name: txt(p.name), price: num(p.price), priceYear: num(p.priceYear), monthly: num(p.monthly),
    tagline: txt(p.tagline), perks: arr(p.perks).filter((x) => typeof x === 'string'),
  })).filter((p) => p.id && p.price != null);
}
function packsFrom(list, pub) {
  return arr(list).map((p) => ({
    id: txt(p.id), name: txt(p.name), price: num(pub ? p.price_eur : p.price), credits: num(p.credits),
    tagline: txt(pub ? pick(p.tagline, p.tagline_en) : p.tagline),
  })).filter((p) => p.id && p.price != null);
}
function offersFrom(list) {
  return arr(list).map((o) => ({
    id: txt(o.id), kind: txt(o.kind), title: txt(o.title), subtitle: txt(o.subtitle), badge: txt(o.badge),
    credits: num(o.credits), price: num(o.price), plan: txt(o.plan), months: num(o.months), fullPrice: num(o.fullPrice),
    endsAt: txt(o.endsAt),
  })).filter((o) => o.id && o.price != null && (!o.endsAt || new Date(o.endsAt) > new Date()));
}

export function syncUser() {
  const u = signedIn() ? user() : null;
  if (!u) D.prof = null;
  else if (D.prof && D.prof.for === u.id) {
    if (D.prof.name) u.name = D.prof.name;
    if (D.prof.photo) u.avatar = D.prof.photo;
    u.username = D.prof.username;
  }
  D.user = u;
}
syncUser();

// profilo NoonFrame: lo stesso dell'app per computer (nome scelto, nome utente, foto caricata)
const B64 = /^[A-Za-z0-9+/]+={0,2}$/;
export function setProf(p) {
  const u = signedIn() ? user() : null;
  if (!u || !p || typeof p !== 'object') return;
  const a = p.avatar || {};
  const photo = a.data && /^image\/(jpeg|png|webp)$/.test(a.mime) && B64.test(a.data) ? 'data:' + a.mime + ';base64,' + a.data : '';
  D.prof = { for: u.id, name: txt(p.name).trim(), username: txt(p.username), photo, next: txt(p.username_next_change), since: txt(p.created_at) };
  syncUser();
}
// si chiede una volta; se non arriva (rete, sessione da rinnovare) si riprova da soli, senza raffiche.
// Chi aspetta il profilo (la finestra Modifica profilo) riceve la stessa richiesta in corso.
let profP = null, profFor = '', profFails = 0, profT = 0;
export function loadProfile(force) {
  const u = D.user;
  if (!u) return Promise.resolve(null);
  if (profP && profFor === u.id) return profP;
  if (!force && D.prof && D.prof.for === u.id) return Promise.resolve(D.prof);
  if (!force && profT) return Promise.resolve(null);   // un nuovo tentativo è già in programma
  clearTimeout(profT); profT = 0;
  profFor = u.id;
  profP = (async () => {
    let ok = false;
    try {
      const p = await rpc('app_profile');
      if (D.user && D.user.id === u.id) { setProf(p); ok = true; }
    } catch (e) {
      // senza profilo restano nome e foto di Google; riprova dopo 2, 5, 10, 20 secondi
      if (!e.auth && profFails < 4 && D.user && D.user.id === u.id) {
        const wait = [2000, 5000, 10000, 20000][profFails++];
        profT = setTimeout(() => { profT = 0; loadProfile(true); }, wait);
      }
    }
    if (ok) profFails = 0;
    profP = null;
    if (D.user && D.user.id === u.id) emit('data', D);
    return ok ? D.prof : null;
  })();
  return profP;
}
export function forgetProfile() { clearTimeout(profT); profT = 0; profFails = 0; profP = null; profFor = ''; D.prof = null; }

let seq = 0, tries = 0, retryT = 0;
export async function refresh() {
  const my = ++seq;
  syncUser();
  try {
    if (D.user) {
      loadProfile();
      const j = await fn('ai', { op: 'catalog', lang: LANG }, { auth: true });
      if (my !== seq) return;
      D.acct = {
        balance: num(j.balance) || 0, monthly: num(j.monthly) || 0, extra: num(j.extra) || 0,
        plan: txt(j.plan) || 'free', planName: txt(j.planName), planUntil: txt(j.planUntil), nextGrant: txt(j.nextGrant), premium: !!j.premium,
      };
      const c = j.catalog || {};
      D.plans = plansFromCatalog(c.plans);
      D.packs = packsFrom(c.packs, false);
      D.offers = offersFrom(c.offers);
    } else {
      D.acct = null;
      D.offers = [];
      const j = await fn('pay', { op: 'catalog' });
      if (my !== seq) return;
      D.plans = plansFromPublic(j.plans);
      D.packs = packsFrom(j.packs, true);
      D.welcome = num(j.welcome_credits) || 0;
      D.offers = offersFrom(j.offers);
    }
    D.err = null;
    tries = 0;
  } catch (e) {
    if (my !== seq) return;
    if (e.auth) { D.user = null; D.acct = null; D.offers = []; }
    D.err = e;
    // rete lenta o server che non risponde: altri tentativi da soli (3, 6, 12, 24 secondi), poi resta il tasto Riprova
    if (!e.auth && tries < 4) {
      clearTimeout(retryT);
      retryT = setTimeout(() => { retryT = 0; refresh(); }, 3000 * 2 ** tries++);
    }
  }
  D.ready = true;
  emit('data', D);
}
export const retrying = () => !!retryT;
// tornando sulla pagina (altra scheda, telefono riacceso) si riprova subito se mancava qualcosa
export function refreshIfMissing() {
  if (D.err || (signedIn() && !D.acct)) { clearTimeout(retryT); retryT = 0; tries = 0; refresh(); }
  else if (D.user && !(D.prof && D.prof.for === D.user.id)) loadProfile(true);
}

// attesa dopo un pagamento: i crediti arrivano dal webhook di Stripe, di solito in pochi secondi
export async function waitForChange(maxMs) {
  const before = D.acct ? D.acct.balance + '|' + D.acct.plan : '';
  const end = Date.now() + (maxMs || 300000);
  let wait = 2000;
  while (Date.now() < end) {
    await new Promise((r) => setTimeout(r, wait));
    wait = Math.min(8000, wait + 1000);
    await refresh();
    const now = D.acct ? D.acct.balance + '|' + D.acct.plan : '';
    if (now && now !== before) return true;
  }
  return false;
}

// ---- cose calcolate per la pagina
export const isPaid = () => !!(D.acct && D.acct.plan && D.acct.plan !== 'free');
export const planOf = (id) => D.plans.find((p) => p.id === id) || null;
export function planLabel() {
  if (!D.acct) return '';
  if (!isPaid()) return '';
  return D.acct.planName || (planOf(D.acct.plan) || {}).name || D.acct.plan;
}

// piani in vendita (niente Gratis), dal più economico
export const salePlans = () => D.plans.filter((p) => p.price > 0).sort((a, b) => a.price - b.price);
// il piano da proporre: senza abbonamento Pro (il più scelto), con un abbonamento quello sopra il tuo.
// null se hai già il più grande: allora si propongono le ricariche
export function upPlan() {
  const list = salePlans();
  if (!list.length) return null;
  if (!isPaid()) return list.find((p) => p.id === 'pro') || list[0];
  const mine = planOf(D.acct.plan);
  return mine ? list.find((p) => p.price > mine.price) || null : null;
}
export const isTopPlan = () => isPaid() && !upPlan();

// la ricarica da proporre: un'offerta sulle ricariche se c'è, altrimenti quella in cui il credito costa meno.
// id come nella finestra delle ricariche ('o:' offerta, 'p:' ricarica)
export function bestPack() {
  const o = D.offers.find((x) => x.kind === 'pack' && x.credits > 0 && x.price > 0);
  if (o) return { id: 'o:' + o.id, credits: o.credits, price: o.price };
  const ks = D.packs.filter((k) => k.credits > 0 && k.price > 0);
  if (!ks.length) return null;
  const k = ks.reduce((b, x) => (x.price / x.credits < b.price / b.credits ? x : b));
  return { id: 'p:' + k.id, credits: k.credits, price: k.price };
}
// cosa proporre a chi ha già un piano: il piano sopra il suo, con i crediti al mese di prima e di dopo,
// oppure (col piano più grande) la ricarica che conviene di più
export function upsell() {
  if (!isPaid()) return null;
  const up = upPlan();
  if (up) {
    const mine = planOf(D.acct.plan);
    const from = (mine && mine.monthly) || 0, to = up.monthly || 0;
    return { kind: 'plan', plan: up, from, to: to > from ? to : 0 };
  }
  const k = bestPack();
  return k ? { kind: 'pack', ...k } : null;
}
// il numero grande della proposta: ×2,5 (o +800 se la differenza è piccola) per il piano, +900 per la ricarica
export function upBig(u) {
  if (!u) return '';
  if (u.kind === 'pack') return '+' + nfmt(u.credits);
  if (!u.to || !u.from) return '';
  return u.to / u.from >= 1.5 ? xfmt(u.to / u.from) : '+' + nfmt(u.to - u.from);
}

// offerta da mostrare in alto: la più forte tra quelle sui piani (sconto in %).
// Gli sconti sui piani valgono solo per chi non ha un abbonamento (il server rifiuta gli altri): agli abbonati niente.
export function bestOffer() {
  if (isPaid()) return null;
  let best = null;
  for (const o of D.offers) {
    if (o.kind !== 'plan' || !o.fullPrice || !(o.price < o.fullPrice)) continue;
    const pct = Math.round((1 - o.price / o.fullPrice) * 100);
    if (pct < 1) continue;
    if (!best || pct > best.pct) best = { ...o, pct };
  }
  return best;
}
export function offerForPlan(id) {
  if (isPaid()) return null;
  const o = D.offers.find((x) => x.kind === 'plan' && x.plan === id && x.fullPrice && x.price < x.fullPrice);
  return o ? { ...o, pct: Math.round((1 - o.price / o.fullPrice) * 100) } : null;
}
