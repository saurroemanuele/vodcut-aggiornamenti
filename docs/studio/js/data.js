// NoonFrame Studio · dati veri dell'account e del listino.
// Ospite: listino pubblico (funzione pay, op catalog: solo piani e ricariche, niente offerte).
// Con l'accesso: funzione ai, op catalog (saldo, piano e listino con le offerte valide per te).
// Niente numeri inventati: se un dato non c'è, la pagina non lo mostra.
import { LANG, emit } from './core.js';
import { fn, signedIn, user } from './session.js';

export const D = {
  user: null,     // {id, email, name, avatar}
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

export function syncUser() { D.user = signedIn() ? user() : null; }
syncUser();

let seq = 0;
export async function refresh() {
  const my = ++seq;
  syncUser();
  try {
    if (D.user) {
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
  } catch (e) {
    if (my !== seq) return;
    if (e.auth) { D.user = null; D.acct = null; D.offers = []; }
    D.err = e;
  }
  D.ready = true;
  emit('data', D);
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

// offerta da mostrare in alto: la più forte tra quelle sui piani (sconto in %)
export function bestOffer() {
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
  const o = D.offers.find((x) => x.kind === 'plan' && x.plan === id && x.fullPrice && x.price < x.fullPrice);
  return o ? { ...o, pct: Math.round((1 - o.price / o.fullPrice) * 100) } : null;
}

// anello intorno all'avatar: quanti crediti del mese restano (con un piano), altrimenti pieno se hai crediti
export function creditRing() {
  if (!D.acct) return 0;
  const p = planOf(D.acct.plan);
  if (isPaid() && p && p.monthly) return Math.max(0, Math.min(100, Math.round((D.acct.monthly / p.monthly) * 100)));
  return D.acct.balance > 0 ? 100 : 0;
}
