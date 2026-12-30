// NoonFrame Studio · dati veri dell'account e del listino.
// Ospite: listino pubblico (funzione pay, op catalog: solo piani e ricariche, niente offerte).
// Con l'accesso: funzione ai, op catalog (saldo, piano e listino con le offerte valide per te).
// Niente numeri inventati: se un dato non c'è, la pagina non lo mostra.
import { LANG, emit, t } from './core.js';
import { fn, rpc, signedIn, user } from './session.js';

export const D = {
  user: null,     // {id, email, name, avatar, username}: nome e foto del profilo NoonFrame se ci sono, altrimenti quelli di Google
  prof: null,     // profilo NoonFrame (app_profile): nome, nome utente, foto caricata
  acct: null,     // saldo e piano (solo con l'accesso)
  plans: [],      // [{id, name, price, priceYear, monthly, tagline, levels: [{credits, price, priceYear}], open}]
  packs: [],
  offers: [],     // offerte e sconti del primo mese (anche per gli ospiti, se il listino pubblico li manda)
  mine: null,     // il tuo abbonamento: {plan, credits, period, price, status, renewsAt, cancelAtEnd}; null se il listino non lo manda
  clipHour: 0,    // crediti per un'ora di video nelle clip, se il listino lo manda (vedi clipHour)
  welcome: 0,     // crediti di benvenuto: solo se il listino pubblico li manda (oggi no)
  ready: false,   // prima risposta arrivata (o fallita)
  err: null,
};

const num = (v) => (v == null || v === '' || isNaN(Number(v)) ? null : Number(v));
const arr = (v) => (Array.isArray(v) ? v : []);
const txt = (v) => (typeof v === 'string' ? v : '');
// listino pubblico: italiano oppure inglese (le altre lingue arrivano solo dal listino con l'accesso)
const pick = (it, en) => (LANG === 'it' ? it : (en != null && en !== '' ? en : it));

// i pacchetti di crediti di un piano, dal più piccolo. Il listino di prima (senza «levels») ne ha uno solo: il piano com'è.
function levelsOf(p, pub) {
  const ls = arr(p.levels).map((x) => ({ credits: num(x.credits), price: num(pub ? x.price_eur : x.price), priceYear: num(pub ? x.price_year_eur : x.priceYear) }))
    .filter((x) => x.credits > 0 && x.price > 0).sort((a, b) => a.credits - b.credits);
  return ls.length ? ls : [{ credits: num(p.monthly), price: num(pub ? p.price_eur : p.price), priceYear: num(pub ? p.price_year_eur : p.priceYear) }];
}
function plansFromPublic(list) {
  return arr(list).map((p) => ({
    id: txt(p.id), name: txt(p.name), price: num(p.price_eur), priceYear: num(p.price_year_eur), monthly: num(p.monthly),
    tagline: txt(Array.isArray(p.levels) ? p.tagline : pick(p.tagline, p.tagline_en)),   // il listino nuovo manda già i testi nella lingua chiesta
    levels: levelsOf(p, true), open: num(p.open),
  })).filter((p) => p.id && p.price != null);
}
function plansFromCatalog(list) {
  return arr(list).map((p) => ({
    id: txt(p.id), name: txt(p.name), price: num(p.price), priceYear: num(p.priceYear), monthly: num(p.monthly),
    tagline: txt(p.tagline), levels: levelsOf(p, false), open: num(p.open),
  })).filter((p) => p.id && p.price != null);
}
function mineFrom(m) {
  if (!m || typeof m !== 'object' || !txt(m.plan)) return null;
  return { plan: txt(m.plan), credits: num(m.credits) || 0, period: m.period === 'year' ? 'year' : 'month', price: num(m.price), status: txt(m.status), renewsAt: m.renewsAt || '', cancelAtEnd: !!m.cancelAtEnd };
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
    endsAt: txt(o.endsAt), hours: num(o.hours) || 0,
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

// lo sconto delle prime ore: il conto parte la prima volta che una persona entra (una volta sola, lo tiene il server). Si chiede insieme al listino;
// se è partito adesso (true) il listino va riletto, perché prima lo sconto non c'era. Poi basta richiederlo ogni tanto
let hoursFor = '', hoursAt = 0;
function startHours() {
  const u = D.user, now = Date.now();
  if (!u || (hoursFor === u.id && now - hoursAt < 600000)) return Promise.resolve(false);
  hoursFor = u.id; hoursAt = now;
  return Promise.race([rpc('first_hours_open').then((r) => !!(r && r.opened), () => { hoursAt = 0; return false; }), new Promise((ok) => setTimeout(ok, 4000, false))]);
}
// quando lo sconto finisce con la pagina aperta, i prezzi tornano pieni da soli
let endT = 0;
function watchEnd() {
  clearTimeout(endT);
  const ms = Math.min(...D.offers.filter((o) => o.endsAt).map((o) => new Date(o.endsAt) - Date.now()));
  if (ms < 864e5) endT = setTimeout(() => { D.offers = D.offers.filter((o) => !o.endsAt || new Date(o.endsAt) > new Date()); emit('data', D); refresh(); }, Math.max(0, ms) + 500);
}

// il listino di chi non è entrato (funzione pay, op catalog). La pagina d'ingresso del sito mostra sempre questo, anche a chi è dentro
export function setPublic(j) {
  D.plans = plansFromPublic(j.plans);
  D.packs = packsFrom(j.packs, true);
  D.welcome = num(j.welcome_credits) || 0;
  D.offers = offersFrom(j.offers);
  D.clipHour = num(j.clip_per_hour) || 0;
}

let seq = 0, tries = 0, retryT = 0, readAt = 0;
export async function refresh() {
  const my = ++seq;
  syncUser();
  try {
    if (D.user) {
      loadProfile();
      const ask = () => fn('ai', { op: 'catalog', lang: LANG }, { auth: true });
      let [j, opened] = await Promise.all([ask(), startHours()]);
      if (opened) j = await ask();
      if (my !== seq) return;
      D.acct = {
        balance: num(j.balance) || 0, monthly: num(j.monthly) || 0, extra: num(j.extra) || 0,
        plan: txt(j.plan) || 'free', planName: txt(j.planName), planUntil: txt(j.planUntil), nextGrant: txt(j.nextGrant), premium: !!j.premium,
      };
      const c = j.catalog || {};
      D.plans = plansFromCatalog(c.plans);
      D.packs = packsFrom(c.packs, false);
      D.offers = offersFrom(c.offers);
      D.mine = mineFrom(c.mine);
      D.clipHour = num(c.clipPerHour) || 0;
    } else {
      D.acct = null;
      D.offers = [];
      D.mine = null;
      const j = await fn('pay', { op: 'catalog', lang: LANG });
      if (my !== seq) return;
      setPublic(j);
    }
    D.err = null;
    tries = 0;
    readAt = Date.now();
    watchEnd();
  } catch (e) {
    if (my !== seq) return;
    if (e.auth) { D.user = null; D.acct = null; D.offers = []; D.mine = null; }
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
// tornando sulla pagina (altra scheda, telefono riacceso) si riprova subito se mancava qualcosa. Con i prezzi davanti (look) si rilegge comunque, al
// massimo una volta ogni 30 secondi: piano e saldo possono essere cambiati da un'altra scheda, dal telefono o dall'app
export function refreshIfMissing(look) {
  if (D.err || (signedIn() && !D.acct)) { clearTimeout(retryT); retryT = 0; tries = 0; refresh(); return; }
  if (D.user && !(D.prof && D.prof.for === D.user.id)) loadProfile(true);
  if (look && Date.now() - readAt > 30000) refresh();
}

// attesa dopo un pagamento: i crediti arrivano dal webhook di Stripe, di solito in pochi secondi.
// Si guarda anche il pacchetto e il periodo: passando dal mensile all'annuale il saldo non cambia.
// until: quando si sa cosa deve arrivare (un cambio di piano) si aspetta quello, non il primo cambio qualsiasi
const stamp = () => (D.acct ? D.acct.balance + '|' + subNow() : '');
export async function waitForChange(maxMs, until) {
  const before = stamp();
  const end = Date.now() + (maxMs || 300000);
  let wait = until ? 1000 : 2000;
  while (Date.now() < end) {
    await new Promise((r) => setTimeout(r, wait));
    wait = Math.min(8000, wait + 1000);
    await refresh();
    if (!D.user) return false;   // uscito, o sessione scaduta: non c'è più niente da aspettare
    const now = stamp();
    if (now && (until ? until() : now !== before)) return true;
  }
  return false;
}

// ---- cose calcolate per la pagina
export const isPaid = () => !!(D.acct && D.acct.plan && D.acct.plan !== 'free');
// l'abbonamento in una parola, per accorgersi quando cambia: piano, pacchetto e periodo ('' senza)
export const subNow = () => (!isPaid() ? '' : D.mine && D.mine.plan === D.acct.plan ? [D.mine.plan, D.mine.credits, D.mine.period].join(':') : D.acct.plan);
export const planOf = (id) => D.plans.find((p) => p.id === id) || null;
export function planLabel() {
  if (!D.acct) return '';
  if (!isPaid()) return '';
  return D.acct.planName || (planOf(D.acct.plan) || {}).name || D.acct.plan;
}

// quanto costa al mese pagando l'anno, arrotondato al centesimo come sul listino
export const yearMonth = (y) => (y > 0 ? Math.round((y / 12) * 100 + 1e-6) / 100 : 0);
// «2 mesi gratis» dell'annuale, contato dal listino nel caso meno buono; se non sono mesi interi si dice la percentuale
export function yearGain(ps) {
  const xs = ps.flatMap((p) => p.levels).filter((l) => l.priceYear > 0).map((l) => 12 - l.priceYear / l.price);
  if (!xs.length) return '';
  const n = Math.min(...xs), k = Math.floor((n / 12) * 100 + 1e-6);
  return n + .02 >= 2 ? t('pl.free', { n: Math.floor(n + .02) }) : k > 0 ? `−${k}%` : '';
}
// piani in vendita (niente Gratis), dal più economico. Conta il pacchetto più piccolo: per il tuo piano il listino manda in «price»
// quello del pacchetto che hai, e un Pro con tanti crediti finirebbe dopo Ultimate
export const salePlans = () => D.plans.filter((p) => p.price > 0).sort((a, b) => (a.levels[0].price || a.price) - (b.levels[0].price || b.price));
// tutti i pacchetti di tutti i piani in fila, dal più piccolo: [{plan, credits, price, priceYear}]
export const allLevels = () => salePlans().flatMap((p) => p.levels.map((l) => ({ ...l, plan: p })));
// il pacchetto che hai (con un piano regalato o col listino di prima, quello del piano); null senza abbonamento
export function myLevel() {
  const p = isPaid() ? planOf(D.acct.plan) : null;
  if (!p) return null;
  const c = D.mine && D.mine.plan === p.id && D.mine.credits > 0 ? D.mine.credits : p.monthly;
  return { ...(p.levels.find((l) => l.credits === c) || { ...p.levels[0], credits: c || p.levels[0].credits }), plan: p };
}
// il pacchetto subito sopra il tuo: più crediti dello stesso piano, poi il piano dopo
export function nextLevel() {
  const m = myLevel();
  if (!m) return null;
  const all = allLevels(), ids = salePlans().map((p) => p.id), at = ids.indexOf(m.plan.id);
  return all.find((l) => l.credits > m.credits && ids.indexOf(l.plan.id) >= at) || null;
}
// il piano da proporre, già col pacchetto giusto (monthly, price e priceYear sono i suoi): senza abbonamento Pro (quello consigliato), con un
// abbonamento il pacchetto subito sopra il tuo (same = lo stesso piano con più crediti). null se hai già il più grande: allora si propongono le ricariche
export function upPlan() {
  if (!isPaid()) { const list = salePlans(); return list.find((p) => p.id === 'pro') || list[0] || null; }
  const n = nextLevel();
  return n ? { ...n.plan, monthly: n.credits, price: n.price, priceYear: n.priceYear, same: n.plan.id === D.acct.plan } : null;
}
export const isTopPlan = () => isPaid() && !upPlan();
// il periodo in cui parlare di prezzi a questa persona: il suo, se ha un abbonamento
export const myPeriod = () => (D.mine ? D.mine.period : '');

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
// lo sconto di un piano, con la percentuale (pct) e se vale solo il primo mese (once: senza un numero di mesi, o con 1; 0 = per sempre).
// Gli sconti sui piani valgono solo per chi non ha un abbonamento (il server rifiuta gli altri): agli abbonati niente
export function offerForPlan(id) {
  if (isPaid()) return null;
  const o = D.offers.find((x) => x.kind === 'plan' && x.plan === id && x.fullPrice && x.price < x.fullPrice);
  return o ? { ...o, pct: Math.round((1 - o.price / o.fullPrice) * 100), once: o.months == null || o.months === 1 } : null;
}
// lo sconto vale anche sui pacchetti più grandi: la stessa percentuale, arrotondata a ,99 come fa il server (offer_level_price e levelOff in pay)
export const cents = (n) => Math.round(n * 100 + 1e-6);
export const offPrice = (l, o) => (cents(l.price) === cents(o.fullPrice) ? o.price : Math.min(l.price, Math.max(0.99, (Math.round((cents(l.price) * o.price) / cents(o.fullPrice)) * 100 - 1) / 100)));
// lo sconto a ore: {ends: quando finisce per te, in millisecondi (0 per chi non è entrato), hours: quante ore dura}. null se non c'è
export function offHours() {
  const o = isPaid() ? null : D.offers.find((x) => x.kind === 'plan' && x.hours > 0);
  return o ? { hours: o.hours, ends: D.user && o.endsAt ? new Date(o.endsAt).getTime() : 0 } : null;
}
// quello che si può dire di tutti gli sconti insieme: il più alto, se ce l'hanno tutti i piani (all), se è uguale su tutti (same) e se vale solo il primo
// mese (once). null senza sconti
export function offSum() {
  const ps = salePlans(), os = ps.map((p) => offerForPlan(p.id)).filter((o) => o && o.pct > 0), top = Math.max(...os.map((o) => o.pct));
  return os.length ? { pct: top, all: os.length === ps.length, same: os.length === ps.length && os.every((o) => o.pct === top), once: os.every((o) => o.once) } : null;
}
// il primo pacchetto che copre quei crediti, partendo dal piano più piccolo; null se non ne basta nessuno
export const levelFor = (need) => allLevels().find((l) => l.credits >= need) || null;

// crediti per un'ora di video nelle clip: quello che dice il server (funzione webclip, che risponde solo a chi è entrato, oppure il listino
// quando lo manderà). Finché non arriva, per esempio a un ospite, vale il prezzo di oggi della pagina delle clip
const CLIP_HOUR = 150;
let clipFn = () => 0;
export const setClipHour = (f) => { clipFn = f; };
export const clipHour = () => Number(clipFn()) || D.clipHour || CLIP_HOUR;
// un'ora di un video di YouTube costa di più, perché scaricarlo si paga (billing_config webclip_yt_credits_per_hour): se cambia là si cambia qui.
// Il prezzo di un video vero lo dice sempre il server
export const ytHour = () => 240;
