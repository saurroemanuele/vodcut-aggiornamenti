// NoonFrame Studio · piani, pacchetti di crediti e ricariche: la pagina #piani e la finestra che si apre quando servono crediti o un piano.
// Sul computer la pagina ha una scheda per piano, allineate riga per riga. Sul telefono e nella finestra c'è la grafica del piano (in alto o di
// fianco) e il foglio: periodo, una riga per piano, crediti e pulsante, con sotto quanto si paga. Sul telefono il resto sta più giù, in righe chiuse.
// Il comando dei crediti è lo stesso ovunque: i numeri e sotto la linea con la maniglia. I numeri vengono sempre dal listino e dai prezzi dei
// modelli: se un dato manca, il suo posto non c'è.
// Cambiando periodo, piano o crediti si riscrivono solo le scritte: i video non ripartono e niente si sposta, perché ogni posto è già largo e
// alto quanto la scritta più lunga che ci può finire (slot). Lo stile sta in css/paywall.css
//
// openPlans(opts) apre la finestra, anche a chi non è ancora entrato: l'accesso si chiede su «Continua». Tutto facoltativo:
//   tab      'plans' | 'packs'    da che parte: abbonamenti o ricariche
//   pick     id del piano         il piano da far trovare scelto
//   credits  numero               il suo pacchetto di crediti al mese (senza, quello di base)
//   per      'month' | 'year'     il periodo. Chi preme un pulsante con scritto un prezzo al mese o del primo mese passa 'month': deve ritrovare quel prezzo
//   pack     'p:<id>' | 'o:<id>'  la ricarica da far trovare scelta (gli id di bestPack, in data.js)
//   need     numero               quanti crediti mancano: si legge in alto e la finestra si apre sulla prima cosa che basta (vedi fit), nella
//                                 scheda di tab se c'è, altrimenti dove conviene. Con pick e credits resta il pacchetto detto, se basta
//   model    {v: id} | {f: id}    il modello di video o di foto con cui fare il conto: chi stava generando ritrova il suo
// Senza opzioni chi ha già il pacchetto più grande trova le ricariche, tutti gli altri i piani.
import { t, $, $$, nfmt, eur, dfmt, leftHtml, toast, errText, on, CFG, LANG, LOCALE } from './core.js';
import { esc, ic, mlogo, M, RM, phone, stepFree, spare } from './ui.js';
import { apHold } from './kit.js';
import { D, isPaid, planOf, salePlans, allLevels, myLevel, upPlan, yearMonth, offerForPlan, offPrice, offSum, offHours, cents, subNow, refresh, waitForChange, clipHour } from './data.js';
import { fn, hit, counts, preview, framed } from './session.js';
import * as G from './gen.js';
import { refCode, addRef, keepRef, refusedRef, forgetRefused } from './ref.js';
import { openPortal } from './account.js';
import { onboardingOpen } from './onboarding-studio.js';
import { openModal, closeModal, openAuth, payInPage, paySay, dropSheet } from './modals.js';

const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });

// ------------------------------------------------------------ la scelta: periodo, piano e crediti
// Resta per la scheda del browser: chi sceglie da ospite, entra con Google e torna, la ritrova. Vale finché l'abbonamento resta quello (sub):
// chi entra e ha già un piano, o l'ha appena cambiato, riparte da quello che gli proponiamo
const KEY = 'nf.pl';
const C = { per: '', plan: '', lv: {}, pack: '', tab: 'plans', need: 0, sub: null, mod: {} };   // mod: i modelli del conto, v per i video e f per le foto
try {
  const s = JSON.parse(sessionStorage.getItem(KEY) || 'null') || {};
  if (s.per === 'month' || s.per === 'year') C.per = s.per;
  if (typeof s.plan === 'string') C.plan = s.plan;
  if (typeof s.sub === 'string') C.sub = s.sub;
  for (const [k, v] of Object.entries(s.lv || {})) if (Number(v) > 0) C.lv[k] = Number(v);
  for (const k of ['v', 'f']) if (typeof (s.mod || {})[k] === 'string') C.mod[k] = s.mod[k];
} catch (e) { /* senza memoria si parte dalla nostra proposta */ }
const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ per: C.per, plan: C.plan, lv: C.lv, sub: C.sub, mod: C.mod })); } catch (e) { /* niente */ } };
const known = () => D.ready && D.plans.length > 0 && !(D.user && !D.acct);   // listino arrivato e, per chi è entrato, anche il suo piano
let WANT = null;   // le opzioni di openPlans, tenute da parte se il listino non è ancora arrivato
function sync() {
  if (!known()) return;
  if (C.sub !== subNow()) { C.sub = subNow(); C.per = C.plan = ''; C.lv = {}; save(); }
  if (WANT) { const o = WANT; WANT = null; aim(o); }
}
let AUTO = null;   // il pacchetto scelto da noi per chi non aveva abbastanza crediti: se non l'ha toccato, alla prossima apertura si ritrova la scelta di prima
function aim(o) {
  if (AUTO && C.plan === AUTO.plan && C.lv[AUTO.plan] === AUTO.credits) { C.plan = AUTO.was; C.lv[AUTO.plan] = AUTO.lv; }
  AUTO = null;
  C.need = o.need > 0 ? Math.ceil(o.need) : 0;
  RF.open = false; RF.err = '';
  if (o.per) C.per = o.per === 'month' ? 'month' : 'year';
  if (o.pick) C.plan = o.pick; else if (isPaid()) C.plan = '';   // si riparte da quello che proponiamo
  if (o.pick) C.lv[o.pick] = o.credits > 0 ? o.credits : 0;   // senza crediti si apre sul pacchetto di base, quello del prezzo sul pulsante premuto
  C.pack = o.pack || '';
  Object.assign(C.mod, o.model);
  C.tab = o.tab === 'packs' || (!o.tab && isPaid() && !upPlan()) ? 'packs' : 'plans';
  // chi apre può aver già detto il pacchetto: se basta resta quello, che è il prezzo scritto sul pulsante premuto
  const f = C.need && !(o.pick && o.credits >= C.need) ? fit(C.need, o.pick, o.tab) : null;
  if (f && f.pack) { C.tab = 'packs'; C.pack = f.pack; }
  if (f && f.credits) { AUTO = { ...f, was: C.plan, lv: C.lv[f.plan] || 0 }; C.tab = 'plans'; C.plan = f.plan; C.lv[f.plan] = f.credits; }
  save();
}
// crediti che mancano: la prima cosa che basta, partendo dal piano di chi guarda. Cambiando pacchetto arrivano subito solo i crediti dei giorni che
// restano al mese: se non bastano, quello che serve è la ricarica più piccola che copre quanto manca
function fit(need, pick, tab) {
  const m = myLevel(), ls = allLevels(), ids = salePlans().map((p) => p.id), ks = packList(), plan = (l) => (l ? { plan: l.plan.id, credits: l.credits } : null);
  const k = ks.filter((x) => x.credits >= need).sort((a, b) => a.price - b.price)[0], most = ks.length ? { pack: ks.reduce((b, x) => (x.credits > b.credits ? x : b)).id } : null;
  if (tab === 'packs') return k ? { pack: k.id } : most;
  if (!m) return plan(ls.slice(Math.max(0, ls.findIndex((l) => l.plan.id === pick))).find((l) => l.credits >= need) || ls[ls.length - 1]);
  const up = ls.filter((l) => l.credits > m.credits && ids.indexOf(l.plan.id) >= ids.indexOf(m.plan.id));
  const days = D.acct.nextGrant ? (new Date(D.acct.nextGrant) - Date.now()) / 864e5 : 0, left = Math.max(0, Math.min(1, days / 30.44)), soon = (l) => Math.floor((l.credits - m.credits) * left);
  const first = late() ? null : up.find((l) => l.credits - m.credits >= need);
  if (first && soon(first) >= need) return plan(first);
  if (k && tab !== 'plans') return { pack: k.id };
  return plan((!late() && up.find((l) => soon(l) >= need)) || first) || (tab === 'plans' ? null : most);
}
// passi per le statistiche, una volta per scheda del browser (come la pagina delle clip)
function step(d) {
  const k = 'nf.step.' + d;
  if (!counts()) return;
  try { if (sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); } catch (e) { /* si conta lo stesso */ }
  hit('tab', d);
}

// ------------------------------------------------------------ il listino
const hasYear = (ps) => ps.some((p) => p.levels.some((l) => l.priceYear > 0));
const big = (p) => p.levels[p.levels.length - 1];
// il tuo abbonamento. Col listino di prima si sa solo il piano: niente periodo, prezzo né data del rinnovo
const own = () => (!isPaid() ? null : D.mine && D.mine.plan === D.acct.plan ? D.mine
  : { plan: D.acct.plan, credits: (planOf(D.acct.plan) || {}).monthly || 0, period: '', price: 0, status: '', renewsAt: '' });
export const late = () => { const m = own(); return !!m && m.status === 'past_due'; };   // l'ultimo pagamento non è riuscito: prima di tutto si sistema la carta
const period = (ps) => (!hasYear(ps) ? 'month' : late() ? own().period || 'month' : C.per || (own() || {}).period || 'year');
// il piano da mettere in evidenza: Pro per chi non ne ha uno, per chi è abbonato quello del pacchetto subito sopra il suo
const star = (ps) => { const up = late() ? null : upPlan(), id = up ? up.id : (own() || {}).plan; return ps.find((p) => p.id === id) || ps[ps.length - 1]; };
const picked = (ps) => (!late() && ps.find((p) => p.id === C.plan)) || star(ps);
const isMine = (p) => !!own() && own().plan === p.id;
// il pulsante della proposta (upPlan) fuori da qui: «Passa a Pro», oppure «Passa a 6.400 crediti» se il piano è lo stesso. Dove «crediti» si legge già
// sopra e il posto è poco (la Home da telefono, il menu dell'account) basta «Passa a 6.400»
export const upLabel = (up, short) => (up.same ? t('pl.to', { n: nfmt(up.monthly) }).replace(short ? ' ' + t('s.cr') : '', '') : t('nav.up', { p: up.name }));
// i pacchetti di un piano. Quello di chi è abbonato può non essere più in vendita (tolto dal pannello): per lui resta in fila, coi suoi numeri
function levels(p) {
  const m = own(), y = !!m && m.period === 'year';
  if (!m || m.plan !== p.id || !(m.credits > 0 && m.price > 0) || p.levels.some((l) => l.credits === m.credits)) return p.levels;
  return [...p.levels, { credits: m.credits, price: y ? yearMonth(m.price) : m.price, priceYear: y ? m.price : 0 }].sort((a, b) => a.credits - b.credits);
}
// il pacchetto scelto; se non si è toccato niente quello base, e sul proprio piano quello dopo il proprio (il proprio, se prima c'è da sistemare
// la carta o da riattivare)
function levelOf(p) {
  const m = own(), ls = levels(p), x = late() ? null : ls.find((l) => l.credits === C.lv[p.id]);
  if (x) return x;
  if (isMine(p)) return (!late() && !m.cancelAtEnd && ls.find((l) => l.credits > m.credits)) || ls.find((l) => l.credits === m.credits) || big(p);
  return ls[0];
}
// quanto dura lo sconto: di solito il primo mese, ma dal pannello si può fare di più mesi (2 o più) o per sempre (0)
const offThen = (l, o) => (o.once ? t('pl.tot.off', { p: eur(l.price) }) : t('pl.tot.offn', { n: o.months, p: eur(l.price) }));

// tutto quello che un piano dice con quel pacchetto e quel periodo, già in html. Serve anche a sapere quali scritte possono finire in ogni posto
const strong = (s, x) => esc(s).replace(esc(x), (m) => `<b>${m}</b>`);
function view(p, l, per) {
  const y = per === 'year' && l.priceYear > 0, o = offerForPlan(p.id), off = y ? null : o, m = own(), mine = isMine(p), same = mine && l.credits === m.credits;
  // quello che hai già costa quanto paghi davvero, non quanto dice il listino di oggi
  const full = same && m.price > 0 && (m.period === 'year') === y ? m.price : y ? l.priceYear : l.price, now = off ? offPrice(l, off) : full, each = y ? yearMonth(now) : now;
  const cut = (y || off) && l.price > each ? eur(l.price) : '', unit = t(off && off.once ? 'pay.first' : 'pay.per_month'), ever = !!off && off.months === 0;
  // il proprio pacchetto: disdetto = si riattiva; dal mensile si passa all'annuale; il più grande di tutti = ricariche; altrimenti è fermo
  const stop = same && m.cancelAtEnd, up = same && !stop && !late() && y && m.period === 'month', top = same && !stop && !up && !late() && !upPlan() && l === big(p);
  const from = m && planOf(m.plan), down = !!from && p.levels[0].credits < from.levels[0].credits;
  // chi ha disdetto legge fino a quando vale; chi paga l'anno e guarda il suo pacchetto al mese ritrova la cifra che paga davvero
  const ends = stop && !late() && m.renewsAt ? t('acc.until', { d: dayOf(m.renewsAt) }) : '', yr = same && !stop && !y && m.period === 'year' && m.price > 0, paid = yr ? m.price : now;
  // quanto si paga: la cifra di oggi col suo periodo, oppure da quando finisce lo sconto (quella di oggi si legge già accanto al piano)
  const sum = strong(`${eur(paid)} ${t(y || yr ? 'pay.per_year' : 'pay.per_month')}`, eur(paid)), then = off && !ever ? strong(offThen(l, off), eur(l.price)) : '';
  // sotto il pulsante ci sono tutte e due: quanto si paga oggi e quanto dopo lo sconto
  const both = then ? strong(t(off.once ? 'pl.pay.off' : 'pl.pay.offn', { a: eur(now), n: off.months, p: eur(l.price) }), eur(now)) : '';
  return {
    p, l, y, off, ever, now, mine, same, down: !!m && l.credits < m.credits, each: eur(each), per: unit,
    m: esc(eur(each)), mm: esc(eur(off && !ever ? l.price : each)), unit: esc(unit), u: esc(t(off && off.once ? 'pl.mo1' : 'pl.mo')), was: cut ? `<s>${esc(cut)}</s>` : '',
    cr: mine && !same && m.credits ? `${nfmt(m.credits)} → ${nfmt(l.credits)}<span class="py-cw"> ${esc(t('s.cr'))}</span>` : esc(t('s.cr.n', { n: nfmt(l.credits) })), tot: ends ? esc(ends) : y || yr ? sum : then || esc(t('pl.tot.m')),
    pay: top ? `<span>${esc(t('pl.packs'))}</span>` : ends ? `<span>${esc(ends)}.</span>` : `<span>${both || sum}.</span> <span>${esc(t('pay.cancel'))}.</span>`,
    kind: !m ? 'buy' : stop ? 'portal' : top ? 'packs' : same && !up ? 'mine' : 'change',
    go: esc(!m ? t('pay.cta', { p: p.name }) : stop ? t('pl.again') : top ? t('pop.topup') : up ? t('pl.toyear') : same ? t(!y && m.period === 'year' ? 'pl.isyear' : 'pay.yours') : mine ? t('pl.to', { n: nfmt(l.credits) }) : t(down ? 'pl.sw' : 'nav.up', { p: p.name })),
  };
}
const all = (ps, k) => ps.flatMap((p) => levels(p).flatMap((l) => ['year', 'month'].map((per) => view(p, l, per)[k])));
// «2 mesi gratis» dell'annuale, contato dal listino nel caso meno buono; se non sono mesi interi si dice la percentuale
function yearGain(ps) {
  const xs = ps.flatMap((p) => p.levels).filter((l) => l.priceYear > 0).map((l) => 12 - l.priceYear / l.price);
  if (!xs.length) return '';
  const n = Math.min(...xs), k = Math.floor((n / 12) * 100 + 1e-6);
  return n + .02 >= 2 ? t('pl.free', { n: Math.floor(n + .02) }) : k > 0 ? `−${k}%` : '';
}
const dayOf = (d) => dfmt(d, { day: 'numeric', month: 'long', year: 'numeric' }).replace(/ /g, '\u00A0');   // sempre con l'anno e mai spezzata su due righe
// «Hai Pro con 4.800 crediti al mese. Si rinnova il 3 novembre 2027 a 439,90 €.» La seconda frase serve anche all'Account
export function renewText() {
  const m = own(), d = m && m.renewsAt && !late() ? dayOf(m.renewsAt) : '';
  return !d ? '' : m.cancelAtEnd ? t('pl.you.e', { d }) : m.price > 0 ? t('pl.you.r', { d, e: eur(m.price) }) : '';
}
function youHtml() {
  const m = own();
  return !m || !m.credits ? '' : [t('pl.you', { p: (planOf(m.plan) || {}).name || m.plan, n: nfmt(m.credits) }), renewText()].filter(Boolean).map((x) => `<span>${esc(x)}</span>`).join(' ');
}

// ------------------------------------------------------------ quanti video, foto e ore di clip ci stanno nei crediti
// Dai prezzi veri dei modelli (gen, op models). Il modello lo sceglie chi guarda, uno per i video e uno per le foto, e vale ovunque: schede, telefono e
// finestra. La misura è la stessa per tutti, o la più vicina che il modello ha: video di 5 secondi a 720p, foto a 2K. Finché i prezzi non arrivano il
// posto resta vuoto, se non arrivano sparisce.
// KNOWN: i modelli più noti, nell'ordine in cui si vedono; i nomi qui servono solo a tenere il posto (.gh), quelli che si leggono arrivano dal catalogo.
// CMP, le righe del confronto: [modello, modo, qualità, secondi]
const KNOWN = { happywan: 'HappyWan', 'kling-4': 'Kling 4.0', 'seedance-26': 'Seedance 2.6', 'veo-31-fast': 'Veo 3.1 Fast', 'nano-banana-pro': 'Nano Banana Pro', 'eleven-v4': 'Eleven v4' };
const CMP = [['happywan', 't2v', '720p', 5], ['kling-4', 't2v', '720p', 5], ['seedance-26', 't2v', '720p', 5], ['nano-banana-pro', 't2i', '2K', 1]];
const SIZE = { v: { mode: 't2v', id: 'happywan', px: 720, sec: 5 }, f: { mode: 't2i', id: 'nano-banana-pro', px: 2048, sec: 1 } };   // id: quello di partenza
let MODELS = null, asking = false, mTry = 0, mT = 0;   // null = in arrivo, vuoto = non arrivato
const UNITS = { v: [], f: [] };
function loadModels() {
  clearTimeout(mT);
  if (asking || (MODELS && MODELS.length)) return;
  asking = true;
  G.models().then((l) => { MODELS = l; }, () => { MODELS = MODELS || []; }).then(() => {
    asking = false;
    for (const k of ['v', 'f']) UNITS[k] = MODELS.map((m) => unitOf(m, k)).filter(Boolean);
    paint();
    // non è arrivato: si richiede da soli dopo 3, 6, 12 e 24 secondi, poi ogni 30, finché i prezzi sono davanti
    if (!MODELS.length) mT = setTimeout(askModels, mTry < 4 ? 3000 * 2 ** mTry++ : 30e3);
  });
}
function askModels() { if (MODELS && !MODELS.length && ($('#plbox') || winOn())) loadModels(); }
// intanto può essere arrivato agli strumenti (tools.js), o è tornata la rete
on('work', (e) => { if (e && e.part === 'models') askModels(); });
addEventListener('online', askModels);
const pxOf = (r) => (/K$/.test(r) ? 1024 : 1) * (parseFloat(r) || 0);   // '2K' e '1080p' si confrontano; 'base' (misura sola) vale 0
function unitOf(m, k) {
  const z = SIZE[k], by = (m && m.ready !== false && !m.soon && m.prices && m.prices[z.mode]) || {}, rs = Object.keys(by).sort((a, b) => pxOf(a) - pxOf(b));
  if (!rs.length) return null;
  const res = rs.find((r) => pxOf(r) >= z.px) || rs[rs.length - 1], sec = Object.keys(by[res]).map(Number).sort((a, b) => Math.abs(a - z.sec) - Math.abs(b - z.sec) || b - a)[0], c = Number(by[res][sec]);
  return c > 0 ? { m, c, sec, res: pxOf(res) ? res : '' } : null;
}
const unit = (k) => UNITS[k].find((x) => x.m.id === C.mod[k]) || UNITS[k].find((x) => x.m.id === SIZE[k].id) || UNITS[k][0] || null;
const costs = () => CMP.map(([id, mode, res, sec]) => {
  const m = (MODELS || []).find((x) => x.id === id && !x.soon && x.ready !== false), q = m && m.prices && m.prices[mode] && m.prices[mode][res], c = q ? Number(q[sec]) : 0;
  return c > 0 ? { m, c, res, sec, video: mode === 't2v' } : null;
}).filter(Boolean);
// video, foto e ore di clip, con la «o» in mezzo: sono alternative, non si sommano (giusta anche in spagnolo: «u 83 horas»)
const LF = typeof Intl.ListFormat === 'function' ? new Intl.ListFormat(LOCALE, { type: 'disjunction' }) : null;
const orOf = (s) => { const x = LF && LF.formatToParts(['-', s]).find((p) => p.type === 'literal'); return x ? x.value.trim() : '/'; };
// nelle caselle strette «oder» non ci sta: si vede una barra, e chi ascolta la pagina sente la parola
const orIn = (s) => { const w = orOf(s); return w.length > 2 ? `<span aria-hidden="true">/</span><span class="sr">${esc(w)}</span>` : esc(w); };
// i conti: [quanti, parola]. Sotto l'ora il tempo da clippare si dice in minuti; dove il posto è poco (small) le ore si scrivono in breve
function sums(credits, small) {
  const n = (c) => Math.floor(credits / c), v = unit('v'), f = unit('f'), h = n(clipHour());
  return { v: v && [n(v.c), n(v.c) === 1 ? 'pl.n.v1' : 'pl.n.v'], f: f && [n(f.c), 'pl.n.f'], h: h ? [h, `pl.n.h${h === 1 ? 1 : ''}${small ? 's' : ''}`] : [n(clipHour() / 60), 'pl.n.min'] };
}
const clipIt = (w) => `${t(w)} ${t('pl.n.clip')}`;   // «ore da clippare»
// nelle schede, in una riga
function manyOf(credits) {
  const s = sums(credits), xs = s.v ? [s.v, s.f, s.h].filter(Boolean) : [];
  return xs.map(([x, w], i) => `${i ? `<i>${esc(orOf(nfmt(x)))}</i>` : ''}<span><b>${nfmt(x)}</b> <small>${esc(xs[i] === s.h ? clipIt(w) : t(w))}</small></span>`).join('');
}
// come sono contati: «Video da 5 s a 720p, foto a 2K, ore del video di partenza.» Sul telefono si resta su una riga: le ore sono spiegate nel confronto
function countOf(solo) {
  const v = unit('v'), f = unit('f');
  if (!v && !solo) return '';
  const s = solo ? t('pl.d.h') : [t('pl.d.v', { s: v.sec, r: v.res }), f && f.res ? t('pl.d.f', { r: f.res }) : '', phone() ? '' : t('pl.d.h')].filter(Boolean).join(', ');
  return esc(`${s[0].toLocaleUpperCase(LOCALE)}${s.slice(1)}.`);
}
// la tendina dei modelli (la apre studio.js): accanto a ognuno quanti se ne fanno coi crediti scelti in quel momento
export function plansDD(key) {
  const k = { 'pl:v': 'v', 'pl:f': 'f' }[key], ps = salePlans();
  if (!k || !ps.length) return null;
  const n = winOn() && C.tab === 'packs' ? packNow(packList()).credits : levelOf(picked(ps)).credits;
  return { t: t('pl.with', { n: nfmt(n) }), unit: t('pl.n.' + k), wide: true, search: true, tall: true,
    list: () => UNITS[k].map((x) => ({ v: x.m.id, l: x.m.name, lg: mlogo(x.m), s: [k === 'v' ? t('tr.st.secs', { n: x.sec }) : '', x.res, t('s.cr.n', { n: nfmt(x.c) })].filter(Boolean).join(' · '), r: nfmt(Math.floor(n / x.c)) })),
    cur: () => (unit(k) || { m: {} }).m.id || '', set: (v) => { C.mod[k] = v; step('pl_m_' + v); save(); paint(); } };
}

// ------------------------------------------------------------ pezzi
const brush = (s) => `<span class="brl" data-rv aria-hidden="true"><span class="brl-p"></span><span class="brl-t">${esc(s)}</span></span>`;
// la grafica di ogni piano e quella delle ricariche: le lastre di vetro del nostro marchio, una in più per ogni passo. La copertina è anche lo sfondo.
// Il numero è il secondo del video in cui le lastre stanno come nella copertina: parte da lì, così quando si muove non fa un salto. Non sta
// nell'indirizzo («#t=»): non tutti i Safari aprono un video scritto così
const ART = { starter: 2.67, pro: 1.83, ultimate: 0, packs: 1.33 };
const cover = (id) => { const g = ART[id] == null ? 'pro' : id, n = `${M}pl-${g}`; return `<div class="py-cv" data-g="${g}" style="background-image:url(${n}.jpg)" aria-hidden="true"><video src="${n}.mp4" data-da="${ART[g]}" poster="${n}.jpg" muted loop playsinline data-ap preload="none" tabindex="-1" aria-hidden="true"></video></div>`; };
document.addEventListener('loadedmetadata', (e) => { const s = Number(e.target.dataset.da); if (s) e.target.currentTime = s; }, true);
// sotto c'è la copertina: il video le compare sopra, sfumando, quando ha davvero un fotogramma. Foto e video non hanno mai lo stesso identico tono
document.addEventListener('playing', ({ target: v }) => { const on = () => v.classList.add('on'); if (v.dataset.da) v.requestVideoFrameCallback ? v.requestVideoFrameCallback(on) : on(); }, true);
// le copertine si scaricano tutte subito: cambiando piano la dissolvenza ha già l'altra pronta
let covers = () => { covers = () => {}; for (const g of Object.keys(ART)) new Image().src = `${M}pl-${g}.jpg`; };
// un posto per una scritta che cambia (html): dentro, invisibili, quelle che ci possono finire. Le cifre sono tutte larghe uguali, quindi di due
// prezzi con la stessa forma ne basta uno
const shapes = (list) => { const m = new Map(); for (const x of list) if (x) m.set(x.replace(/\d/g, '0'), x); return [...m.values()].map((x) => `<span class="sl-g" aria-hidden="true">${x}</span>`).join(''); };
const slot = (id, list) => `<span class="sl"><span data-sl="${esc(id)}"></span>${shapes(list)}</span>`;

// periodo, col vantaggio accanto alla parola. Lo sconto del primo mese si scrive solo dove c'è posto (off: la pagina sul computer); lì si vedono tutti i
// piani insieme, quindi si dice il più alto
function swHtml(ps, off) {
  if (!hasYear(ps) || late()) return '';
  const o = off && offSum(), oh = o && offHours(), b = (v, l, s) => `<button type="button" role="radio" data-pw="per" data-val="${v}"><span>${esc(l)}</span>${s ? ` <small>${esc(s).replace('0:00:00', () => leftHtml(oh.ends))}</small>` : ''}</button>`;
  const y = [t('pay.year'), yearGain(ps)], m = [t('pay.month'), o ? t(oh ? (oh.ends ? 'pl.offl' : 'pl.offh') : !o.once ? 'pl.offx' : o.same ? 'pl.off1' : 'pl.offup', { n: o.pct, h: oh && oh.hours, t: '0:00:00' }) : ''], [a, z] = [y, m].map((x) => long(x.join(' ').trim()));
  return `<div class="py-sw" role="radiogroup" aria-label="${esc(t('pl.per'))}" style="--w:${(a + z).toFixed(1)};--a:${((a + 2.7) / (a + z + 5.4)).toFixed(3)}">${b('year', ...y)}${b('month', ...m)}<i class="py-kn" aria-hidden="true"></i></div>`;
}
// lo sconto a ore nel foglio (telefono e finestra; nella pagina sul computer lo dice il comando del periodo): a chi è entrato quanto manca, agli
// altri quanto dura da quando entrano
function hoursHtml() {
  const o = late() ? null : offHours();
  if (!o) return '';
  const h = o.ends ? esc(t('pl.left', { t: '{t}' })).replace('{t}', leftHtml(o.ends)) : esc(t('pl.hours', { n: o.hours }));
  return `<p class="py-of num">${h}</p>`;
}
// il comando dei crediti: i numeri (gruppo a scelta unica, per la tastiera e per chi ascolta la pagina) e sotto la linea con una tacca per numero e la
// maniglia da trascinare. Con un numero solo resta il numero. xs: [{n: crediti, me: è il tuo}]
const wide = (n) => [...nfmt(n)].reduce((a, c) => a + (/\d/.test(c) ? .62 : .2), 0);   // larghezza del numero in em: decide quanto può essere grande
const long = (s) => [...s].reduce((a, c) => a + (/[\s.,·’il]/.test(c) ? .27 : /[A-Zm€\d]/.test(c) ? .62 : .54), 0);   // lo stesso per la scritta di un pulsante
const costly = (s) => [...s].reduce((a, c) => a + (/[\d€]/.test(c) ? .6 : /[.,]/.test(c) ? .18 : .26), 0);   // e per il prezzo grande delle schede
function dial(id, label, name, xs, room) {
  const n = xs.length, k = (j) => j / (n - 1), num = (x) => `<b class="num">${nfmt(x.n)}</b>`, w = Math.max(...xs.map((x) => wide(x.n)));
  if (n < 2) return `<div class="py-lv" data-lv="${esc(id)}" style="--n:1;--w:${w.toFixed(2)}"><span class="py-lb">${esc(label)}</span><div class="py-ns"><span>${num(xs[0])}</span></div>${room ? '<i class="py-tk no" aria-hidden="true"></i>' : ''}</div>`;
  return `<div class="py-lv" data-lv="${esc(id)}" style="--n:${n};--w:${w.toFixed(2)}"><span class="py-lb" aria-hidden="true">${esc(label)}</span>
    <div class="py-ns" role="radiogroup" aria-label="${esc(name)}">${xs.map((x, j) => `<button type="button" role="radio" data-pw="lv" data-plan="${esc(id)}" data-val="${x.n}" style="--k:${k(j)}">${num(x)}</button>`).join('')}</div>
    <div class="py-tk" aria-hidden="true"><i class="py-fi"></i>${xs.map((x, j) => `<i class="py-no${x.me ? ' mio' : ''}" style="--k:${k(j)}">${x.me ? ic('check', 11, 3.4) : ''}</i>`).join('')}<i class="py-tw"><i class="py-th"></i></i></div></div>`;
}
// i pacchetti di un piano. Se c'è un pagamento da sistemare non si sceglie niente: si vede il proprio, e degli altri piani quello base. Nel foglio
// l'etichetta è una parola sola: «al mese» si legge già accanto ai prezzi
const lvHtml = (p, label) => { const m = own(), ls = late() ? [levelOf(p)] : levels(p); return dial(p.id, label, `${p.name}, ${t('s.cr.month')}`, ls.map((l) => ({ n: l.credits, me: isMine(p) && m.credits === l.credits })), !late() && salePlans().some((x) => x.levels.length > 1)); };
// il pulsante è sempre largo quanto il suo riquadro: la scritta resta al centro, senza posto riservato
const goHtml = (id, plan) => (late() && !plan ? cardBtn() : `<button type="button" class="btn lg blk py-go num" data-pw="go"${plan ? ` data-plan="${esc(plan)}"` : ''}><span data-sl="${esc(id)}.go"></span></button>`);
const cardBtn = () => `<button type="button" class="btn lg blk pri py-go" data-pw="card">${esc(t('pl.card'))}</button>`;
const manage = () => `<button type="button" data-pw="portal">${esc(t('acc.manage'))}</button>`;
// sotto il pulsante, in una riga: quanto si paga e che si disdice quando si vuole. --nt è quanto è lunga, in em: dove è stretto si rimpicciolisce un filo
const payHtml = (ps) => `<p class="py-nt py-nn num" style="--nt:${Math.max(...all(ps, 'pay').map((x) => long(x.replace(/<[^>]+>/g, '')))).toFixed(1)}" data-sl="cur.pay"></p>`;
const alertHtml = (btn) => (!late() ? '' : `<div class="py-al" role="status">${ic('alert', 20, 1.9)}<p><b>${esc(t('pl.fail'))}</b><span>${esc(t('pl.fail.s', { p: (planOf(own().plan) || {}).name || '' }))}</span></p>${btn ? `<button type="button" class="btn pri" data-pw="card">${esc(t('pl.card'))}</button>` : ''}</div>`);
const manyHtml = (id) => `<p class="py-n num" data-many="${esc(id)}"></p>`;
// il conto col suo modello, sul telefono e nella finestra: tre caselle divise da una «o». Le prime due aprono l'elenco dei modelli
const ddAt = (k, cls) => `<button type="button" class="${cls}" data-dd="pl:${k}" aria-haspopup="listbox" aria-expanded="false">`;
// il nome in due pezzi, marca e versione: lo stile accorcia il primo
const nameHtml = (s) => { const i = s.search(/ (?=\S*\d)/), j = i > 0 ? i : s.lastIndexOf(' '); return `<b>${(j > 0 ? [s.slice(0, j), s.slice(j)] : [s]).map((x) => `<span>${esc(x)}</span>`).join('')}</b>`; };
const calcHtml = (id, page) => `<div class="py-cc num" data-calc="${id}" data-ctx="py-${page ? 'page' : id}">${['v', 'f', 'h'].map((k) => `${k === 'v' ? '' : `<i data-c="o${k}"></i>`}${k === 'h' ? '<span class="py-cb">' : ddAt(k, 'py-cb')}<span class="py-cn" data-c="${k}"></span><span class="py-cm">${k === 'h' ? esc(t('pl.n.clip')) : `<span data-m="${k}"></span>${ic('chev', 13, 2.2)}`}</span></${k === 'h' ? 'span' : 'button'}>`).join('')}</div>`;
// senza un abbonamento i crediti di una ricarica valgono per le clip, i video e le foto AI li apre un piano (lo decide il server): nel conto delle
// ricariche restano le ore, e accanto la strada per il resto
const soloClip = () => !isPaid();
const clipHtml = () => `<div class="py-cc num solo" data-calc="pk"><span class="py-cb"><span class="py-cn" data-c="h"></span><span class="py-cm">${esc(t('pl.n.clip'))}</span></span><i></i><button type="button" class="py-cb" data-pw="tab" data-val="plans"><span class="py-cn">${esc(t('pl.k.ai'))}</span> <span class="py-cm"><span>${esc(t('pl.k.plan'))}</span>${ic('arrow', 13, 2.2)}</span></button></div>`;
const packCalc = () => (soloClip() ? clipHtml() : calcHtml('pk'));
// sul computer i modelli si scelgono una volta sola, sopra le schede: vale per tutte
const modHtml = () => `<div class="py-mo" data-ctx="py-mo"><span>${esc(t('pl.calc'))}</span><div>${['v', 'f'].map((k) => `${ddAt(k, 'dd')}<span class="py-mb" data-l="${k}"></span>${ic('chev', 13, 2)}</button>`).join('')}</div></div>`;
// row: accanto alla nota sotto le schede. Lì il posto è già largo quanto la sua scritta più lunga
const refHtml = (row) => { const h = '<div class="py-ref" data-ref></div>'; return isPaid() || framed() || CFG.prova ? '' : row ? `<div class="py-rf"><span class="sl-g" aria-hidden="true">${esc(t('pay.ref.at'))}</span>${h}</div>` : h; };
const SAY = '<p class="sr" aria-live="polite" data-say></p>';   // per chi ascolta la pagina: il prezzo nuovo, detto una volta che la scelta è ferma

// ------------------------------------------------------------ la pagina
let LAST = '';
export function plansC() {
  step('pl_view');
  loadModels();
  covers();
  sync();
  LAST = html();
  queueMicrotask(paint);
  return `<div id="plbox" class="py">${LAST}</div>`;
}
// dati cambiati: si ridisegna solo se cambiano piani, abbonamento o ricariche, altrimenti si riscrivono le scritte
export function refreshPlans() {
  const b = $('#plbox');
  if (!b) return;
  sync();
  const h = html();
  if (h !== LAST) { LAST = h; b.innerHTML = h; }
  paint();
}
matchMedia('(max-width: 760px)').addEventListener('change', () => { refreshPlans(); drawPlans(); });
const titleOf = (tab) => t(tab === 'packs' ? 'pop.topup' : own() ? 'pay.title_up' : 'pay.title'), blue = (s) => esc(s).replace(/\[(.+?)\]/, '<i>$1</i>');
const ttOf = (tab) => `style="--tt:${(long(titleOf(tab)) * 1.02).toFixed(1)}"`;   // quanto è lungo, in em
function html() {
  const ps = salePlans();
  if (!ps.length || (D.user && !D.acct)) return `<div class="py-0">${D.err ? `<h2>${esc(t('pay.error'))}</h2><button type="button" class="btn" data-pw="retry">${esc(t('pay.retry'))}</button>` : `<span class="spin"></span><h2>${esc(t('pay.loading'))}</h2>`}</div>`;
  const you = youHtml();
  // il pulsante resta fermo in fondo allo schermo, ma per la tastiera e per chi ascolta viene subito dopo le scelte
  if (phone()) return `<div class="py-t"><div class="py-1">${stageHtml(ps.map((p) => p.id), `<h2 class="py-tt" ${ttOf()}>${blue(titleOf())}</h2>`)}<div class="py-f">${alertHtml()}${sheetHtml(ps)}${calcHtml('cur', true)}</div></div><div class="py-bar">${goHtml('cur')}${late() ? `<p class="py-nt">${manage()}</p>` : payHtml(ps)}</div>
    <div class="py-r">${you && !late() ? `<p class="py-yo">${you}</p><p class="py-nt py-mg">${manage()}</p>` : ''}
    ${cmpHtml()}${packsHtml()}${faqHtml()}${refHtml()}</div></div>${SAY}`;
  const ls = ps.flatMap(levels);
  return `<header class="py-h"><h2><span>${blue(titleOf())}</span></h2></header>
    <div class="py-top">${alertHtml(true)}${swHtml(ps, true)}${modHtml()}</div>
    <div class="py-gw"><div class="py-g" style="--c:${ps.length};--gp:${(ps.length - 1) * 14}px;--fn:${Math.max(...ps.map((p) => levels(p).length))};--fw:${Math.max(...ls.map((l) => wide(l.credits))).toFixed(2)};--gl:${Math.max(...all(ps, 'go').map(long)).toFixed(1)};--pm:${Math.max(...all(ps, 'each').map(costly)).toFixed(2)};--pu:${(Math.max(...all(ps, 'unit').map(long)) * 1.06).toFixed(2)}">${ps.map((p) => cardHtml(p, ps)).join('')}</div></div>
    <div class="py-un"><div class="py-say">${you && !late() ? `<p class="py-yo">${you}</p>` : ''}<p class="py-ct"><span data-count></span> <span>${esc(t('pay.cancel'))}.</span></p></div>${own() ? manage() : ''}${refHtml(true)}</div>${everyHtml()}${cmpHtml()}${packsHtml()}${faqHtml()}${SAY}`;
}
function cardHtml(p, ps) {
  const s = star(ps) === p, rec = s && !isMine(p);
  return `<article class="py-c${s ? ' rec' : ''}" data-at="${ps.indexOf(p)}" aria-labelledby="py-${esc(p.id)}"><div class="py-bd">${cover(p.id)}</div>
    <div class="py-nm"><h3 id="py-${esc(p.id)}">${rec ? `<span class="sr">${esc(t('pay.rec'))}: </span>` : ''}${esc(p.name)}</h3>${rec ? brush(t('pay.rec')) : ''}</div>
    <p class="py-pr num"><span class="py-m" data-sl="${esc(p.id)}.m"></span><span class="py-sd">${slot(p.id + '.was', all([p], 'was'))}${slot(p.id + '.unit', all([p], 'unit'))}</span></p>
    <p class="py-tot num">${slot(p.id + '.tot', all([p], 'tot'))}</p>${lvHtml(p, t('pl.r.cr'))}${manyHtml(p.id)}${late() ? `<p class="py-me">${isMine(p) ? `${ic('check', 15, 2.4)}${esc(t('pay.yours'))}` : ''}</p>` : goHtml(p.id, p.id)}</article>`;
}

// dove la pagina è stretta (tablet) la scheda in evidenza sta sopra le altre (css, order): deve venire prima anche per la tastiera e per chi ascolta,
// quindi si sposta davvero. Girando il tablet torna al suo posto; chi ha il fuoco lì dentro non lo perde e i suoi video ripartono
const recFirst = new ResizeObserver(([{ target: g }]) => {
  const r = $('.rec', g), rest = [...g.children].filter((x) => x !== r), next = r && (rest[getComputedStyle(r).order === '-1' ? 0 : Number(r.dataset.at)] || null);
  if (!r || r.nextElementSibling === next) return;
  const a = document.activeElement, on = $$('video', r).filter((v) => !v.paused);
  g.insertBefore(r, next);
  if (r.contains(a)) a.focus({ preventScroll: true });
  for (const v of on) v.play().catch(() => {});
});

// ------------------------------------------------------------ vetrina e foglio: la pagina sul telefono e la finestra
// la vetrina ha una grafica per piano (nella finestra anche quella delle ricariche), una sull'altra: cambiando piano sfumano e il resto non si muove
const stageHtml = (ids, front) => `<div class="py-s">${ids.map((id) => `<div class="py-sl" data-st="${esc(id)}" hidden>${cover(id)}</div>`).join('')}${front}</div>`;
// una riga per piano: nome e crediti a sinistra, prezzo a destra. Se c'è un pagamento da sistemare resta solo la propria, ferma
function rowsHtml(ps) {
  const s = star(ps), k = late() ? 'div' : 'button', at = (p) => (late() ? '' : ` type="button" role="radio" data-pw="pick" data-plan="${esc(p.id)}"`);
  return `<div class="py-p"${late() ? '' : ` role="radiogroup" aria-label="${esc(t('acc.plan'))}"`} style="--n:${ps.length}">${ps.map((p) => `<${k}${at(p)}><span class="py-rn"><b>${esc(p.name)}</b>${isMine(p) ? `${ic('check', 15, 2.8)}<span class="sr">${esc(t('pay.yours'))}</span>` : p === s ? `${brush(t('pay.rec'))}<span class="sr">${esc(t('pay.rec'))}</span>` : ''}</span>
    <span class="py-rc num" data-sl="${esc(p.id)}.cr"></span><span class="py-rp num"><b data-sl="${esc(p.id)}.m"></b> <small data-sl="${esc(p.id)}.u"></small></span></${k}>`).join('')}<i class="py-kn" aria-hidden="true"></i></div>`;
}
// lo stesso per le ricariche: quanti crediti e quanto costano. Sotto la quantità, il motivo per sceglierla
const packRows = (ks) => `<div class="py-p" role="radiogroup" aria-label="${esc(t('acc.extra'))}" data-lv="pk" style="--n:${ks.length}">${ks.map((k) => `<button type="button" role="radio" data-pw="pk" data-plan="pk" data-val="${esc(k.id)}" aria-label="${esc([t('s.cr.n', { n: nfmt(k.credits) }), eur(k.price), mark(k, ks)].filter(Boolean).join(', '))}"><span class="py-rn num"><b>${esc(t('s.cr.n', { n: nfmt(k.credits) }))}</b></span>
    ${mark(k, ks) ? `<em class="py-rc">${esc(mark(k, ks))}</em>` : ''}<span class="py-rp num">${k.was ? `<s>${esc(eur(k.was))}</s> ` : ''}<b>${esc(eur(k.price))}</b></span></button>`).join('')}<i class="py-kn" aria-hidden="true"></i></div>`;
// i crediti si scelgono qui solo se almeno un piano ha più pacchetti: altrimenti il numero è già nella riga
const sheetHtml = (ps) => `${swHtml(ps)}${hoursHtml()}${rowsHtml(late() ? [picked(ps)] : ps)}${!late() && ps.some((p) => p.levels.length > 1) ? `<div class="py-ls">${ps.map((p) => lvHtml(p, t('tab.credits'))).join('')}</div>` : ''}`;

// ------------------------------------------------------------ sotto: quello che c'è in ogni piano, il confronto, le ricariche, le domande
// Sul telefono sono righe chiuse, che si aprono una alla volta, e quello che c'è in ogni piano sta dentro il confronto
const part = (cls, id, title, h) => (phone() ? `<details class="${cls} py-d" id="${id}" name="py-d"><summary><h2>${esc(title)}</h2>${ic('plus', 20, 1.8)}</summary>${h}</details>`
  : `<section class="${cls}" id="${id}" aria-labelledby="${id}-h"><h2 id="${id}-h">${esc(title)}</h2>${h}</section>`);
const everyUl = (ks) => `<ul>${ks.map((k) => `<li>${ic('check', 17, 2)}<span>${esc(t(k))}</span></li>`).join('')}</ul>`;
const EVERY = ['pl.k1', 'pl.k2', 'pl.k3', 'pl.k4', 'pl.k5'];
const everyHtml = () => part('py-e', 'pyevery', t('pl.every'), `<div class="py-lg" data-logos></div>${everyUl(EVERY.slice(1))}`);
// i loghi veri dei modelli più noti e quanti sono in tutto (se non arrivano lo dice la prima riga dell'elenco). Si contano quelli che partono da una frase:
// chi non è entrato non riceve gli altri, e lo stesso posto deve dire lo stesso numero a tutti
const TEXT = ['t2v', 't2i', 'tts', 'sfx', 'music'];
function logosHtml() {
  if (!MODELS) return Object.values(KNOWN).map((x) => `<span class="gh"><i class="wm"></i>${esc(x)}</span>`).join('') + `<em class="gh">${esc(t('pl.more', { n: '00' }))}</em>`;
  const ms = MODELS.filter((m) => m && m.ready !== false && !m.soon && (m.modes || []).some((x) => TEXT.includes(x))), xs = Object.keys(KNOWN).map((id) => ms.find((m) => m.id === id)).filter(Boolean);
  return xs.length < 3 ? `<span>${esc(t(EVERY[0]))}</span>` : xs.map((m) => `<span>${mlogo(m)}${esc(m.name)}</span>`).join('') + (ms.length > xs.length ? `<em>${esc(t('pl.more', { n: nfmt(ms.length - xs.length) }))}</em>` : '');
}
// solo quello che cambia da un piano all'altro. Titolo e tabella restano fermi, i pezzi (data-cm) si riscrivono ognuno per sé: quando arrivano i prezzi
// dei modelli si accendono solo le loro righe. In chiaro la colonna del piano scelto (paintIn)
const cmpHtml = () => part('py-cmp', 'pycmp', t('pl.cmp'), `<table class="num"><thead data-cm="top"></thead><tbody data-cm="cr"></tbody><tbody data-cm="mo"></tbody><tbody data-cm="etc"></tbody></table><p class="py-ct">${esc(t('pl.r.n', { s: CMP[0][3], r: CMP[0][2], f: CMP.find((x) => x[1] === 't2i')[2] }))}</p>${phone() ? `<h3>${esc(t('pl.every'))}</h3>${everyUl(EVERY)}` : ''}`);
function cmpParts(ps, vs) {
  const h = clipHour(), row = (icon, name, sub, cells, gh) => `<tr${gh ? ' class="gh"' : ''}><th scope="row"><span class="py-rl">${icon}<span><b>${esc(name)}</b>${sub ? ` <small>${esc(sub)}</small>` : ''}</span></span></th>${cells.map((c, i) => `<td data-i="${i}">${c}</td>`).join('')}</tr>`;
  const n = (c) => ps.map((p) => nfmt(Math.floor(vs[p.id].l.credits / c))), open = ps.map((p) => p.open), sub = (x) => t('s.cr.n', { n: x });
  return {
    top: `<tr><td></td>${ps.map((p, i) => `<th scope="col" data-i="${i}"><b>${esc(p.name)}</b><span>${vs[p.id].mm}<i> ${esc(t('pay.per_month'))}</i></span></th>`).join('')}</tr>`,
    cr: row('', t('pl.r.cr'), '', n(1)),
    mo: MODELS ? costs().map((c) => row(mlogo(c.m), c.m.name, sub(nfmt(c.c)), n(c.c))).join('') : CMP.map(([id]) => row('<i class="wm"></i>', KNOWN[id], sub('000'), ps.map(() => '0'), true)).join(''),
    etc: `${row(`<span class="wm">${ic('s-clip', 18)}</span>`, t('pl.r.h'), t('pl.r.hs', { n: nfmt(h) }), n(h))}${open.every((x) => x > 0) && new Set(open).size > 1 ? row('', t('pl.r.open'), '', open.map(nfmt)) : ''}`,
  };
}
// le ricariche, dalla più piccola. id: 'o:' offerta, 'p:' ricarica. Un'offerta prende il posto della ricarica con gli stessi crediti, che diventa il
// suo prezzo pieno
const packList = () => {
  const ks = D.packs.filter((k) => k.credits > 0 && k.price > 0).map((k) => ({ id: 'p:' + k.id, pack: k.id, credits: k.credits, price: k.price }));
  const os = D.offers.filter((o) => o.kind === 'pack' && o.credits > 0 && o.price > 0).map((o) => ({ id: 'o:' + o.id, offer: o.id, credits: o.credits, price: o.price, tag: o.badge || t('pay.offer'), was: (ks.find((k) => k.credits === o.credits && k.price > o.price) || {}).price }));
  return [...os, ...ks.filter((k) => !os.some((o) => o.credits === k.credits && o.price <= k.price))].sort((a, b) => a.credits - b.credits || a.price - b.price);
};
const per100 = (k) => (k.price / k.credits) * 100;
const bestOf = (ks) => (ks.length > 1 ? ks.reduce((b, k) => (per100(k) < per100(b) ? k : b)) : null);
const mark = (k, ks) => k.tag || (k === bestOf(ks) && !ks.some((x) => x.tag) ? t('pay.best') : '');
function packsHtml() {
  const ks = packList();
  return !ks.length ? '' : part('py-k', 'pypacks', t('acc.extra'), `<p class="py-ks">${esc(t('pl.packs'))}${soloClip() ? ` ${esc(t('pl.packs.clip'))}` : ''}</p>
    <ul style="--n:${ks.length}">${ks.map((k) => `<li><p class="num"><b>${nfmt(k.credits)}</b> ${esc(t('s.cr'))}</p><span class="py-kp num">${esc(eur(k.price))}${k.was ? `<s>${esc(eur(k.was))}</s>` : ''}${mark(k, ks) ? `<em>${esc(mark(k, ks))}</em>` : ''}</span><button type="button" class="btn" data-pw="pack" data-val="${esc(k.id)}" aria-label="${esc(`${t('pop.get')} ${t('s.cr.n', { n: nfmt(k.credits) })}, ${eur(k.price)}`)}">${esc(t('pop.get'))}</button></li>`).join('')}</ul>`);
}
const FAQ = ['hc.annuale', 'hc.scadenza', 'hc.disdetta', 'hc.cambio', 'pl.qp', 'hc.rimborso'];
const faqHtml = () => part('py-q', 'pyfaq', t('pl.faq'), `<div>${FAQ.filter((k) => k !== 'hc.annuale' || hasYear(salePlans())).map((k) => `<details name="py-q"><summary>${esc(t(k + '.q'))}${ic('plus', 18, 1.8)}</summary><p>${esc(t(k + '.a'))}</p></details>`).join('')}</div>`);

// ------------------------------------------------------------ le scritte: qui si vede la scelta
// Se cambiano solo i numeri contano fino al valore giusto (240 ms); se cambiano le parole la scritta entra in dissolvenza. Con «meno movimento»
// o la scheda nascosta cambia e basta. La scritta giusta c'è da subito: il conto parte dal primo fotogramma, quindi un computer lento non mostra il
// prezzo di prima (_o: i numeri ancora sullo schermo, se si cambia di nuovo prima che il conto parta)
const NUM = /\d(?:[\d.,\u00A0\u202F]*\d)?/g, DEC = new Intl.NumberFormat(LOCALE).format(1.5)[1], FM = {};
const numOf = (x) => Number(x.split(DEC).map((s) => s.replace(/\D/g, '')).join('.'));
const fmtOf = (x) => { const d = (x.split(DEC)[1] || '').length; return (FM[d] = FM[d] || new Intl.NumberFormat(LOCALE, { useGrouping: 'always', minimumFractionDigits: d, maximumFractionDigits: d })); };
function put(n, s) {
  if (n._v === s) return;
  const first = n._v == null, gh = !first && n._v.includes('class="gh"'), old = first || gh ? [] : n._o || n.textContent.match(NUM) || [];
  cancelAnimationFrame(n._f);
  n._o = null;
  n._v = s;
  n.innerHTML = s;
  if (first || !s || !n.animate || RM() || document.hidden) return;
  const txt = [];
  for (const w = document.createTreeWalker(n, 4); w.nextNode();) txt.push([w.currentNode, w.currentNode.data]);
  const to = txt.flatMap(([, d]) => d.match(NUM) || []), run = !gh && to.length === old.length ? to.map((x, i) => (x === old[i] ? null : [numOf(old[i]), numOf(x), fmtOf(x)])) : [];
  if (!run.some(Boolean)) { n.animate([{ opacity: .15 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' }); return; }
  const t0 = performance.now(), f = (now) => {
    const k = Math.max(0, Math.min(1, (now - t0) / 240)), e = 1 - (1 - k) ** 3;
    let i = 0;
    n._o = null;
    for (const [x, d] of txt) x.data = k < 1 ? d.replace(NUM, (m) => { const r = run[i++]; return r ? r[2].format(r[0] + (r[1] - r[0]) * e) : m; }) : d;
    if (k < 1) n._f = requestAnimationFrame(f);
  };
  n._o = old;
  n._f = requestAnimationFrame(f);
}
// i nomi dei modelli hanno cifre che non sono conti: cambiano in dissolvenza e basta
function swap(n, s) {
  if (n._v === s) return;
  const first = !n._v;
  n._v = s; n.innerHTML = s;
  if (!first && s && n.animate && !RM() && !document.hidden) n.animate([{ opacity: .15 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
}
const setA = (n, k, v) => { if (n.getAttribute(k) !== String(v)) n.setAttribute(k, v); };
function radios(box, i) {
  const bs = $$('[role="radio"]', box), g = box.closest('.py-lv') || box;
  bs.forEach((b, j) => { setA(b, 'aria-checked', j === i); b.tabIndex = j === i ? 0 : -1; });
  if (bs.length > 1 && !(drag && drag.g === g && drag.on)) g.style.setProperty('--p', Math.max(0, i) / (bs.length - 1));   // mentre si trascina la maniglia segue il dito
}
function paint() {
  const ps = salePlans();
  if (!ps.length) return;
  for (const root of [$('#plbox'), $('#plans').hidden ? null : $('#pw-body')]) if (root) paintIn(root, ps);
}
function paintIn(root, ps) {
  const per = period(ps), cur = picked(ps), vs = {}, ks = packList(), pk = packNow(ks), win = root.id === 'pw-body', wt = paidFor(), hold = (v) => !!wt && v.kind !== 'packs' && v.kind !== 'portal';
  // la prima volta la scelta c'è già, senza vederla scorrere da un comando all'altro (py-raw spegne le transizioni)
  const top = root.firstElementChild, raw = !!top && !top._py;
  if (raw) {
    top._py = true; root.classList.add('py-raw');
    if (!win) { recFirst.disconnect(); for (const g of $$('.py-g', root)) recFirst.observe(g); }
  }
  for (const p of ps) vs[p.id] = view(p, levelOf(p), per);
  vs.cur = vs[cur.id];
  // appena pagato: sul piano comprato, e sul pulsante unico del telefono e della finestra, si legge che sta arrivando
  for (const k of ['cur', ...ps.map((p) => p.id)]) if (hold(vs[k]) && (k === 'cur' || !wt.plan || wt.plan === k)) vs[k] = { ...vs[k], go: esc(t('pl.wait')), still: true };
  if (pk) vs.pk = packView(pk);
  for (const n of $$('[data-sl]', root)) { const [id, k] = n.dataset.sl.split('.'); if (vs[id]) put(n, vs[id][k]); }
  for (const s of $$('.py-sw', root)) radios(s, per === 'year' ? 0 : 1);
  for (const g of $$('.py-p:not([data-lv])', root)) radios(g, ps.indexOf(cur));
  for (const g of $$('[data-lv]', root)) {
    const id = g.dataset.lv, p = ps.find((x) => x.id === id), lv = p && levels(p);
    if (p) {
      $$('[role="radio"]', g).forEach((b, j) => { const x = view(p, lv[j], per); setA(b, 'aria-label', `${t('pay.credits', { n: nfmt(x.l.credits) })}, ${x.each} ${x.per}${x.same ? `, ${t('pay.yours')}` : ''}`); });
      if (g.parentElement.className === 'py-ls') { g.classList.toggle('on', p === cur); g.inert = p !== cur; }   // mentre sfuma via, il tasto Tab non ci entra più
    }
    radios(g, p ? lv.findIndex((l) => l.credits === vs[id].l.credits) : ks.indexOf(pk));
  }
  const uv = unit('v'), none = !!MODELS && !uv;
  for (const n of $$('[data-many]', root)) { n.hidden = none; if (uv) put(n, manyOf(vs[n.dataset.many].l.credits)); }
  for (const g of $$('[data-calc]', root)) {
    const s = sums(g.dataset.calc === 'pk' ? pk.credits : vs[g.dataset.calc].l.credits, true);
    const solo = g.classList.contains('solo');
    g.hidden = none && !solo;
    for (const n of $$('[data-c]', g)) { const k = n.dataset.c, x = s[k.slice(-1)]; if (x && (uv || solo)) put(n, k[1] ? orIn(nfmt(x[0])) : `<b>${nfmt(x[0])}</b> <small>${esc(t(x[1]))}</small>`); }
  }
  // il modello scelto: coi secondi sotto il conto, col logo sul computer
  for (const k of ['v', 'f']) {
    const u = unit(k);
    for (const n of $$(`[data-m="${k}"], [data-l="${k}"]`, root)) {
      n.parentElement.closest('button').disabled = UNITS[k].length < 2;
      if (u) swap(n, `${n.dataset.l ? mlogo(u.m) : ''}${nameHtml(u.m.name)}${!n.dataset.l && k === 'v' ? `<span>, ${esc(t('tr.st.secs', { n: u.sec }))}</span>` : ''}`);
    }
  }
  for (const n of $$('.py-mo', root)) n.hidden = none;
  for (const n of $$('[data-count]', root)) swap(n, countOf(n.dataset.count));
  for (const n of $$('[data-logos]', root)) put(n, logosHtml());
  if (!win) {
    const cm = cmpParts(ps, vs), at = String(ps.indexOf(cur));
    for (const n of $$('[data-cm]', root)) put(n, cm[n.dataset.cm]);
    for (const n of $$('.py-cmp [data-i]', root)) n.classList.toggle('on', n.dataset.i === at);
  }
  for (const b of $$('[data-pw="go"]', root)) {
    const v = vs[b.dataset.plan || 'cur'], still = v.still || v.kind === 'mine';
    b.classList.toggle('pri', !still && (!b.dataset.plan || star(ps) === v.p));
    b.classList.toggle('busy', busy === v.p.id);
    b.classList.toggle('still', still);
    b.disabled = !!busy || still || hold(v);
  }
  for (const b of $$('[data-pw="buyk"], [data-pw="change"], [data-pw="banked"]', root)) { b.classList.toggle('busy', !!busy); b.disabled = !!busy || (!!wt && b.dataset.pw === 'change'); }
  for (const b of $$('.py-k .btn', root)) b.disabled = !!busy;
  for (const b of $$('[role="tab"]', root)) { setA(b, 'aria-selected', b.dataset.val === C.tab); b.tabIndex = b.dataset.val === C.tab ? 0 : -1; }
  for (const n of $$('[data-pn]', root)) n.classList.toggle('on', n.dataset.pn === C.tab);
  for (const n of $$('[data-ref]', root)) refIn(n, !!vs.cur.off);
  stageOn(root, win && C.tab === 'packs' ? 'packs' : cur.id);
  sayIn($('[data-say]', root), win && C.tab === 'packs' ? (pk ? `${t('s.cr.n', { n: nfmt(pk.credits) })}, ${eur(pk.price)}` : '') : [cur.name, t('pay.credits', { n: nfmt(vs.cur.l.credits) }), `${vs.cur.each} ${vs.cur.per}`, plainOf(vs.cur.tot)].join(', '));
  if (raw) { void root.offsetWidth; root.classList.remove('py-raw'); }
}
const plainOf = (h) => { const d = document.createElement('div'); d.innerHTML = h; return d.textContent; };
let sayT = 0;
function sayIn(n, s) {
  if (!n || n._v === s) return;
  const first = n._v == null;
  n._v = s;
  clearTimeout(sayT);
  if (!first) sayT = setTimeout(() => { n.textContent = s; }, 500);
}
// la vetrina cambia col piano: la grafica nuova entra in dissolvenza sopra la vecchia, che poi si spegne (così il suo video si ferma)
function stageOn(root, id) {
  for (const next of $$(`.py-s [data-st="${id}"]`, root)) {
    const was = $('.py-sl.on', next.parentElement);
    if (was === next) continue;
    next.hidden = false;
    if (was) { root.classList.add('py-dry'); void next.offsetWidth; was.classList.remove('on'); setTimeout(() => { if (!was.classList.contains('on')) was.hidden = true; }, 300); }
    next.classList.add('on');
  }
}

// «Consigliato» si dipinge una volta sola: finito il pennello, o cambiata la scelta, resta com'è anche se la pagina si ridisegna. Riaprendo la finestra
// si riparte (openWin)
document.addEventListener('animationend', (e) => { const r = e.animationName === 'brlTx' && e.target.closest('#plbox, #pw-body'); if (r) r.classList.add('py-dry'); });

// ------------------------------------------------------------ il codice di un creator, sotto il pulsante che paga: solo per chi non è abbonato
// Su un primo mese scontato si scrive qui, perché nel foglio di pagamento gli sconti non si sommano: così l'abbonamento conta per lui. A prezzo
// pieno si scrive nel foglio, che dà anche il suo sconto. Chi non è ancora entrato: il codice si ricorda come quello di un link e dopo l'accesso lo
// passa ref.js. Comando, campo e risposta stanno nella stessa riga, alta uguale in ogni stato: il resto non si muove e niente gli va sopra
const RF = { open: false, val: '', err: '', busy: false };
const codeOf = (s) => s.toUpperCase().replace(/[^A-Z0-9]/g, '');   // va bene anche con spazi e trattini
const refOff = (n) => { const b = $('form button', n); if (b) b.disabled = RF.busy || codeOf(RF.val).length < 3; };
function refIn(n, off) {
  const c = refCode(), ask = off && !c, form = ask && RF.open, err = ask && !form ? RF.err || (refusedRef() ? t('pay.ref.no') : '') : '';
  const k = `${form}|${err}|${off}|${c}`;
  if (n._k !== k) {
    n._k = k;
    n.innerHTML = `<div class="py-rs">${form ? `<form data-pf="ref"><input type="text" value="${esc(RF.val)}" placeholder="${esc(t('pay.ref.ph'))}" aria-label="${esc(t('pay.ref.ph'))}" maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done"><button type="submit" class="btn">${esc(t('pay.ref.go'))}</button></form>`
      : err ? `<p class="bad" role="status">${esc(err)}</p><button type="button" data-pw="ref" aria-label="${esc(`${err} ${t('pay.retry')}`)}">${esc(t('pay.retry'))}</button>`
        : ask ? `<button type="button" data-pw="ref">${esc(t('pay.ref.q'))}</button>`
          : `<p role="status"><span>${esc(!off ? t(c ? 'pay.ref.at_c' : 'pay.ref.at', { c }) : t(D.user ? 'pay.ref.ok' : 'pay.ref.keep', { c })).replace(/\? (.+)$/, '?</span> <span>$1')}</span></p>`}</div>`;
  }
  refOff(n);
}
function openRef(b) {
  const root = b.closest('#pw-body, #plbox');
  RF.open = true; RF.err = '';
  forgetRefused();
  paint();
  const x = $('[data-ref] input', root);
  x.focus(); x.select();   // senza fermare lo scorrimento: sul telefono la tastiera non deve coprire il campo
}
async function sendRef(form) {
  const v = codeOf(RF.val), root = form.closest('#pw-body, #plbox');
  if (RF.busy || v.length < 3) return;
  let r = 'ok';
  if (D.user) { RF.busy = true; paint(); r = await addRef(v); RF.busy = false; } else if (!keepRef(v)) r = 'no';
  RF.open = false;
  RF.err = r === 'ok' ? '' : t(r === 'no' ? 'pay.ref.no' : 'pay.ref.net');
  paint();
  if (root) (RF.err ? $('[data-ref] button', root) : $('[data-pw="go"].pri', root) || root).focus({ preventScroll: true });   // il campo non c'è più: si riparte da «Riprova» o dal pulsante che paga
}
on('ref', () => paint());

// ------------------------------------------------------------ la finestra: stessa vetrina e stesso foglio, più le ricariche e la conferma del cambio.
// Sul computer la vetrina sta di fianco e ha anche il conto coi modelli
let stepV = null, busy = '', WIN = '';
// il cambio di cui si aspetta l'esito {v, ok, price, renews}: confermato in banca, oppure partito senza che arrivasse la risposta. Quando risulta lo dice
// drawPlans, anche a finestra chiusa
let hunt = null;
// i prezzi sono davanti e non c'è un foglio o una conferma aperta: tornando sulla scheda il listino si rilegge (app.js)
export const plansLook = () => { const win = !$('#plans').hidden; return (win ? !stepV : !!$('#plbox')) && !busy && !$('.co-bg'); };
const winOn = () => !$('#plans').hidden && !$('#plans').classList.contains('out');
const openWin = () => { if (winOn()) return; WIN = ''; $('#pw-body').classList.remove('py-dry'); openModal('plans'); stepIn(); };
// Indietro (il tasto o il gesto del telefono) chiude la finestra, non la pagina che c'è sotto: come il foglio di pagamento, ha un passo suo nella
// cronologia. Chiudendola in un altro modo il passo si toglie; se intanto si è andati altrove resta lì, e tornandoci sopra lo si salta
const ours = () => !!(history.state && history.state.nfplans);
let popping = false;
// chi apre i piani da un foglio o da una tendina gli lascia il suo passo (ui.js)
const stepIn = () => stepFree(() => {
  if (ours() || !winOn()) return;
  const s = { ...history.state, nfplans: 1 }, take = spare();
  delete s.nfov;
  try { history[take ? 'replaceState' : 'pushState'](s, ''); } catch (e) { /* si torna indietro come prima */ }
});
const stepOut = () => { if (ours() && !popping) { popping = true; history.back(); } };
addEventListener('popstate', () => {
  if (popping) { popping = false; if (winOn()) stepIn(); } else if (!ours()) { if (winOn()) { if ($('#pop.open')) stepIn(); else closeModal('plans'); } } else if (!winOn()) stepOut();
});
export function openPlans(opts) {
  const m = $('#plans');
  WANT = opts || {};
  stepV = null;
  covers();
  sync();
  step('pl_view');
  openWin();
  drawPlans();
  m.scrollTop = 0;
  if (!known()) refresh();
}
// sotto la finestra i video della pagina (sulla Home sono più di dieci) si fermano finché è aperta
new MutationObserver(() => { const shut = $('#plans').hidden; apHold(!shut); if (shut) stepOut(); }).observe($('#plans'), { attributes: true, attributeFilter: ['hidden'] });
export function drawPlans() {
  const body = $('#pw-body');
  if (hunt && D.user && D.acct && hunt.ok()) { const h = hunt; hunt = stepV = null; arrived(h); return; }
  settle();
  if (!body || $('#plans').hidden) return;
  loadModels();
  sync();
  // l'abbonamento è cambiato altrove mentre qui si leggeva la conferma: la cifra di oggi non è più quella, si richiede
  const old = stepV && stepV.item && !busy && D.acct && subNow() !== stepV.was ? stepV : null;
  if (old) stepV = null;
  const s = stepV;
  const h = winHtml();
  if (h !== WIN) { WIN = h; body.innerHTML = h; }
  $('#pw-t').textContent = titleOf(C.tab).replace(/[[\]]/g, '');
  const f = $('.py-f', body), box = f && $('[data-step]', f);
  if (box && box._s !== s) { box._s = s; box.innerHTML = s ? stepHtml(s) : ''; }
  if (f) { f.classList.toggle('step', !!s); $('.py-1', body).toggleAttribute('data-focus', !s); }   // aperta già su un passo: il fuoco va al suo titolo, non alla finestra
  paint();
  if (old) moved(again(old.v));
}
function winHtml() {
  const ps = salePlans(), ks = packList();
  if (!D.ready || (D.user && !D.acct && !D.err)) return `<div class="py-lo" data-focus tabindex="-1"><span class="spin"></span>${esc(t('pay.loading'))}</div>`;
  if (!ps.length || (D.user && !D.acct)) return `<div class="py-lo" data-focus tabindex="-1"><p>${esc(t(D.err ? 'pay.error' : 'pay.empty'))}</p><button type="button" class="btn" data-pw="retry">${esc(t('pay.retry'))}</button></div>`;
  if (!ks.length) C.tab = 'plans';
  const tab = (k, l) => `<button type="button" role="tab" id="pyt-${k}" aria-controls="pyn-${k}" data-pw="tab" data-val="${k}">${esc(l)}</button>`, you = late() ? '' : youHtml();
  const head = C.need ? `<p class="py-st"><b>${esc(t('pl.need', { n: nfmt(C.need) }))}</b></p>` : you ? `<p class="py-st"><span class="py-yo">${you}</span></p>` : '';
  // abbonamenti e ricariche uno sopra l'altro, in tre strisce (scelta, pulsante, il resto): passando da una scheda all'altra il pulsante resta fermo
  const pk = ks.length ? packPane(ks) : null, both = (cls, i, x) => `<div class="py-sk ${cls}">${[['plans', x], ...(pk ? [['packs', pk[i]]] : [])].map(([k, h]) => `<div data-pn="${k}"${i || !pk ? '' : ` id="pyn-${k}" role="tabpanel" aria-labelledby="pyt-${k}"`}>${h}</div>`).join('')}</div>`;
  // il titolo in vista è lo stesso che la finestra dice già a chi ascolta (#pw-t)
  const front = (k, id) => `<div class="py-tt" data-pn="${k}" ${ttOf(k)}><p aria-hidden="true">${blue(titleOf(k))}</p>${phone() ? '' : id === 'pk' ? packCalc() : calcHtml(id)}</div>`;
  const links = `${own() && !late() ? `<p class="py-nt">${manage()}</p>` : ''}<p class="py-lk"><button type="button" data-pw="cmp">${esc(t('pl.cmp'))}</button></p>`;
  return `<div class="py-1" data-focus tabindex="-1">${stageHtml([...ps.map((p) => p.id), ...(pk ? ['packs'] : [])], front('plans', 'cur') + (pk ? front('packs', 'pk') : ''))}<div class="py-f">${ks.length ? `<div class="py-tabs" role="tablist">${tab('plans', t('pay.tab_plans'))}${tab('packs', t('acc.extra'))}</div>` : ''}${head}
    ${both('py-ps', 0, alertHtml() + sheetHtml(ps) + (phone() ? calcHtml('cur') : ''))}${both('py-ft', 1, `${goHtml('cur')}${late() ? `<p class="py-nt">${manage()}</p>` : payHtml(ps)}`)}${both('py-af', 2, links + refHtml())}
    <div class="py-sp" data-step></div>${SAY}</div></div>`;
}
// ricariche nella finestra: le righe e il pulsante stanno nello stesso posto di quelli degli abbonamenti
// già scelta entrando: quella toccata, se mancano crediti la più piccola che li copre (o la più grande, se non ne basta una), se no quella in offerta o la seconda
const packFor = (ks, need) => ks.filter((k) => k.credits >= need).sort((a, b) => a.price - b.price)[0] || [...ks].sort((a, b) => b.credits - a.credits)[0];
const packNow = (ks) => ks.find((k) => k.id === C.pack) || (C.need ? packFor(ks, C.need) : null) || ks.find((k) => k.offer) || ks[Math.min(1, ks.length - 1)];
const packView = (k) => ({ go: esc(t('pay.buy', { n: nfmt(k.credits), price: eur(k.price) })) });
function packPane(ks) {
  const up = late() ? null : own() ? upPlan() : salePlans()[0], top = Math.max(...ks.map((k) => k.credits));
  // se una ricarica non basta si dice quante ne servono. Sul telefono qui c'è anche il conto, come sotto i piani
  return [`<p class="py-ks num">${esc(C.need > top ? t('pl.need.k', { k: Math.ceil(C.need / top), c: t('s.cr.n', { n: nfmt(top) }) }) : t('pl.packs'))}</p>${packRows(ks)}${phone() ? packCalc() : ''}`,
    `<button type="button" class="btn lg blk pri py-go num" data-pw="buyk"><span data-sl="pk.go"></span></button>${phone() ? `<p class="py-nt" data-count="${soloClip() ? 'clip' : ''}"></p>` : ''}`,
    `${up ? `<p class="py-lk"><button type="button" class="num" data-pw="nudge" data-plan="${esc(up.id)}" data-val="${up.monthly}">${esc(t('pay.nudge', { p: up.name, n: nfmt(up.monthly) })).replace(/ (\S+)$/, (_, w) => ` <span>${w}${ic('arrow', 15, 2)}</span>`)}</button></p>` : ''}`];
}
// al posto del foglio: prima di cambiare, quanto si paga oggi; oppure la conferma della banca o la carta da sistemare
function openStep(s) { stepV = s; drawPlans(); $('#plans').scrollTop = 0; refocus('.py-sp h3'); }
function stepHtml(s) {
  const back = `<button type="button" class="btn lg blk" data-pw="back">${esc(t('pay.back'))}</button>`, box = (a, b) => `<div class="py-cf">${a}</div><div class="py-ft">${b}</div>`, h = (x) => `<h3 tabindex="-1" data-focus>${esc(x)}</h3>`;
  const no = `<p class="bad" role="status" data-bad>${esc(s.bad || '')}</p>`;
  if (s.look) return box(`${h(t('pl.look.t'))}<p>${esc(t('pl.look.s'))}</p>${no}`, '<span class="spin"></span>');
  // la banca: la pagina di Stripe si apre dal pulsante (aprirla da soli il browser lo blocca), poi si dice «Ho confermato» e si rilegge il piano
  if (s.bank) return box(`${h(t('pl.bank.t'))}<p>${esc(t('pl.bank.s'))}</p>${no}`, `${s.url ? `<a class="btn lg blk pri" href="${esc(s.url)}" target="_blank" rel="noopener" data-pw="bank">${esc(t('pl.bank.go'))}${ic('ext', 16, 2)}</a>` : `<button type="button" class="btn lg blk pri" data-pw="portal">${esc(t('pl.bank.go'))}</button>`}<button type="button" class="btn lg blk" data-pw="banked">${esc(t('pl.bank.ok'))}</button>`);
  if (s.msg) return box(`${h(s.msg)}${s.sub ? `<p>${esc(s.sub)}</p>` : ''}`, `${s.go ? `<button type="button" class="btn lg blk pri" data-pw="${s.go}">${esc(t(s.go === 'card' ? 'pl.card' : 'acc.manage'))}</button>` : ''}${back}`);
  // prima di cambiare: la cifra di oggi, oppure il credito che resta sui prossimi rinnovi. Se Stripe non l'ha detto (due null) niente cifra
  const v = s.v, price = `${eur(s.price)} ${t(v.y ? 'pay.per_year' : 'pay.per_month')}`, d = s.renews ? dayOf(s.renews) : '', due = s.due;
  const say = [t(due == null ? 'pay.sw_any' : due > 0 ? 'pl.due' : 'pay.sw_free'), d ? t('pl.from', { d, price }) : t('pl.next', { price }), v.down ? t('pl.down') : ''];
  return box(`${h(v.same ? t('pl.toyear') : `${v.p.name}, ${t('pay.credits', { n: nfmt(v.l.credits) })}`)}${due ? `<p class="py-du"><b class="num">${esc(eur(Math.abs(due) / 100))}</b><span>${esc(t(due > 0 ? 'pl.today' : 'pl.cred'))}</span></p>` : ''}
      ${(own() || {}).cancelAtEnd ? `<p><b>${esc(t('pl.undo'))}</b></p>` : ''}<p>${esc(say.filter(Boolean).join(' '))}</p>${no}`,
  `<button type="button" class="btn lg blk pri num" data-pw="change">${esc(due > 0 ? t('pay.sw_pay', { n: eur(due / 100) }) : t('pay.sw_go'))}</button>${back}`);
}

// ------------------------------------------------------------ appena pagato
// Il piano nuovo lo scrive il server quando Stripe glielo dice, di solito in pochi secondi. Fino ad allora qui si vede ancora quello di prima, e un altro
// pagamento farebbe un secondo abbonamento: i pulsanti dei piani restano fermi, anche nelle altre schede e ricaricando la pagina. Il segno vale 5 minuti,
// e solo finché l'abbonamento è ancora quello di prima (was). plan: quello comprato, '' se si è pagato altrove e non si sa quale
const PAID = 'nf.pl.paid', PAID_MS = 5 * 60000;
let justPaid = null, settling = false;
function paidFor() {
  let x = justPaid;
  try { x = JSON.parse(localStorage.getItem(PAID) || 'null') || justPaid; } catch (e) { /* senza memoria vale solo in questa scheda */ }
  return x && D.user && x.u === D.user.id && Date.now() - x.at < PAID_MS && (!D.acct || subNow() === x.was) ? x : null;
}
function paid(plan, was) {
  justPaid = { u: (D.user || {}).id, plan, was, at: Date.now() };
  try { localStorage.setItem(PAID, JSON.stringify(justPaid)); } catch (e) { /* idem */ }
  paint(); settle();
}
async function settle() {
  const x = settling ? null : paidFor();
  if (!x) return;
  settling = true;
  await waitForChange(PAID_MS - (Date.now() - x.at), () => !paidFor());
  settling = false;
  paint();
}
addEventListener('storage', (e) => { if (e.key === PAID && paidFor()) { dropSheet(t('pay.got')); paint(); settle(); } });

// ------------------------------------------------------------ comprare
// mentre si lavora i pulsanti sono spenti e il browser toglie il fuoco: quando si riaccendono torna dov'era, se intanto non è andato altrove
let held = null;
function setBusy(v) {
  if (v && !busy) held = document.activeElement;
  busy = v;
  paint();
  const a = document.activeElement, b = held;
  if (!v) held = null;
  if (!v && b && b.isConnected && b !== document.body && (!a || a === document.body || a.closest('.co-bg'))) b.focus({ preventScroll: true });
}
// seen, alla conferma: il prezzo appena mostrato, in centesimi. Se intanto il listino è cambiato il server si ferma (price_changed) e si vedono i prezzi nuovi.
// I crediti si mandano sempre, anche quelli base: da lì il server capisce che chi chiama conosce i pacchetti (quello di prima non li guarda)
const itemOf = (v) => ({ ...(v.off ? { kind: 'offer', id: v.off.id, period: 'month' } : { kind: 'plan', id: v.p.id, period: v.y ? 'year' : 'month' }), credits: v.l.credits });
const infoOf = (v, price) => ({ kind: v.off ? 'plan_offer' : 'plan', name: 'NoonFrame ' + v.p.name, plan: v.p.name, det: t('pay.credits', { n: nfmt(v.l.credits) }), price: eur(price), full: v.off ? eur(v.l.price) : '', months: v.off ? v.off.months : null });
const nowOf = (id) => { const ps = salePlans(), p = ps.find((x) => x.id === id) || picked(ps); return view(p, levelOf(p), period(ps)); };
// la stessa scelta coi dati di adesso; null se non c'è più
const again = (v) => { const p = planOf(v.p.id), l = p && p.levels.find((x) => x.credits === v.l.credits); return l ? view(p, l, v.y ? 'year' : 'month') : null; };
const onPaid = (v, was) => () => { step('pl_paid'); paid(v.p.id, was); };
function go(id) {
  const v = nowOf(id);
  if (busy) return;
  if (v.kind === 'packs') { showPacks(); return; }
  if (v.kind === 'portal') { openPortal(); return; }
  if (paidFor()) return;
  step('pl_go_' + v.p.id);
  keep(v);
  if (!D.user) askLogin(v); else if (v.kind === 'buy') buy(v); else ask(v);
}
const keep = (v) => { C.plan = v.p.id; C.lv[v.p.id] = v.l.credits; C.per = v.y ? 'year' : 'month'; save(); };
// senza abbonamento: dritti al foglio di pagamento. Prima si rilegge il listino (al massimo due secondi e mezzo): se intanto l'abbonamento è nato altrove
// (un'altra scheda, il telefono, l'app) quello che si paga è un cambio, e va prima confermato. fresh dice la stessa cosa al server: se un abbonamento c'è
// già si ferma (has_plan) e non addebita niente
async function buy(v) {
  setBusy(v.p.id);
  await Promise.race([refresh(), wait(2500)]);
  if (!D.user) { failed({ auth: true }, v); return; }
  const n = again(v), was = subNow();
  if (!n || n.kind !== v.kind || cents(n.now) !== cents(v.now)) { moved(n); return; }
  try { done(await payInPage({ ...itemOf(v), seen: cents(v.now), fresh: true }, infoOf(v, v.now), onPaid(v, was)), v, was); } catch (e) {
    if (e.code === 'has_plan') { await refresh(); moved(again(v), was); return; }
    if (e.code === 'busy') paid('', was);   // ha già pagato in un'altra scheda e il piano non risulta ancora: si aspetta quello
    failed(e, v);
  }
}
// la scelta di prima coi dati di adesso (n) non è più la stessa cosa: se intanto è nato un abbonamento diventa un cambio, con la sua conferma e la cifra di
// oggi; altrimenti si dice cos'è cambiato. was: lo ha detto il server che l'abbonamento c'è, qui può non vedersi ancora
function moved(n, was) {
  if (n && n.kind === 'change') { keep(n); ask(n, true); return; }
  setBusy('');
  const has = was != null && was === subNow();
  if (has) paid('', was);
  toast(t(has ? 'pay.has_plan' : !n ? 'pl.gone' : n.kind === 'buy' ? 'pl.price' : 'pay.same'));
}
// con un abbonamento: prima quanto si paga oggi (lo dice Stripe), poi la conferma
async function ask(v, stop) {
  setBusy(v.p.id);
  let pv;
  try { pv = await fn('pay', { op: 'buy', item: { ...itemOf(v), preview: true }, lang: LANG }, { auth: true }); } catch (e) { failed(e, v); return; }
  // niente abbonamento da cambiare (piano regalato, per esempio): se ne fa uno nuovo nel foglio di pagamento
  if (!pv || !pv.change) { if (stop) failed({ code: 'has_plan' }, v); else buy(v); return; }
  // dal mese all'anno si paga subito tutto l'anno: senza la cifra vera non si fa confermare niente (il server fa lo stesso)
  if (typeof pv.dueCents !== 'number' && own() && own().period && (own().period === 'year') !== v.y) { failed({ code: 'stripe_error' }, v); return; }
  setBusy('');
  const s = { v, was: subNow(), item: { ...itemOf(v), seen: pv.priceCents || cents(v.now) }, due: typeof pv.dueCents === 'number' ? pv.dueCents : null, price: pv.priceCents ? pv.priceCents / 100 : v.now, renews: pv.renewsAt || null };
  show();
  openStep(s);
}
// la conferma e i messaggi stanno nella finestra: chi parte dalla pagina la vede aprirsi lì sopra
function show() { C.tab = 'plans'; C.need = 0; openWin(); }
async function change() {
  const s = stepV, was = subNow();
  if (!s || !s.item || busy || paidFor()) return;
  setBusy(s.v.p.id);
  try { done(await payInPage(s.item, infoOf(s.v, s.price), onPaid(s.v, was)), s.v, was); } catch (e) {
    if (e.code === 'same_plan' && hunt) done({ changed: true }, s.v, was);   // era passato quello di prima, rimasto senza risposta
    else if (unsure(e) || e.code === 'same_plan') check(s);   // per il server il piano è già quello: qui è vecchio l'account, si rilegge
    else failed(e, s.v);
  }
}
// la risposta al cambio non è arrivata (la rete è caduta, il server si è fermato a metà) e la carta può essere già stata addebitata: prima di far riprovare
// si guarda se il piano nuovo risulta. Intanto i pulsanti restano spenti; dopo una dozzina di secondi si può riprovare, ma si continua a guardare
const unsure = (e) => !!e.net || (e.status >= 500 && !['sales_soon', 'payments_soon', 'no_inapp'].includes(e.code));
async function check(s) {
  const h = { ...s, ok: landed({}, s.v) }, look = { v: s.v, look: true }, end = Date.now() + 120000;
  const free = (say) => { setBusy(''); if (stepV === look && !$('#plans').hidden) { openStep({ ...s, bad: say }); return; } if (stepV === look) stepV = null; toast(say); };
  let n = 0;
  hunt = h;
  openStep(look);
  while (hunt === h && Date.now() < end) {
    await wait(n < 8 ? 1500 : 5000);
    await refresh();
    if (hunt !== h || !D.user) break;
    if (!D.err && ++n === 8) free(t('pl.look.no')); else if (n < 8) bad(navigator.onLine ? '' : t('js.offline'));
  }
  const mine = hunt === h;
  if (mine) hunt = null;
  if (n >= 8) return;
  if (!mine) setBusy(''); else if (D.user) free(errText(D.err)); else failed({ auth: true }, s.v);
}
const bad = (s) => { const n = $('[data-bad]'); if (n) n.textContent = s; };
async function buyPack(id) {
  const k = packList().find((x) => x.id === id);
  if (!k || busy) return;
  if (!D.user) { askLogin(k); return; }
  setBusy('pack');
  try {
    done(await payInPage({ ...(k.offer ? { kind: 'offer', id: k.offer } : { kind: 'pack', id: k.pack }), seen: cents(k.price) },
      { kind: 'pack', name: t('pay.n_credits', { n: nfmt(k.credits) }), det: t('pay.pack_det'), price: eur(k.price), credits: k.credits }, () => step('pl_pack_paid')));
  } catch (e) { failed(e, k); }
}
function done(r, v, was) {
  const s = stepV;
  setBusy('');
  if (r && r.pending) { hunt = { ...s, v, ok: landed(r, v) }; show(); openStep({ v, url: r.payUrl, bank: true }); return; }
  if (r && (r.changed || r.paid || r.credited)) {
    C.lv = {}; C.plan = ''; C.need = 0; save();   // la scelta è fatta: da qui si riparte da quello che viene dopo
    hunt = stepV = null;
    if (r.changed) { paid(v.p.id, was); arrived({ ...s, v }); } else closeModal('plans');
    return;
  }
  if (stepV) { stepV = null; drawPlans(); }
}
// il cambio è arrivato quando piano, crediti e periodo sono quelli nuovi
const landed = (r, v) => () => { const m = D.mine, id = r.plan || v.p.id; return m ? m.plan === id && m.credits === (r.credits || v.l.credits) && m.period === (v.y ? 'year' : 'month') : !!D.acct && D.acct.plan === id; };
// il cambio è fatto. Passando solo all'annuale i crediti al mese restano gli stessi: si dice cos'è cambiato, e quando si rinnova
function arrived({ v, price, renews }) {
  step('pl_paid');
  closeModal('plans');
  if (v.same) toast(t('pl.on.y'), 0, { text: renews ? t('pl.you.r', { d: dayOf(renews), e: eur(price) }) : '' });
  else toast(v.mine ? t('pl.on', { n: nfmt(v.l.credits) }) : t('pay.plan_on', { p: v.p.name }));
}
// w: quello che si stava comprando, un piano (view) o una ricarica. Se la sessione è scaduta l'accesso lo ripete, e rientrando si riprende da lì
function failed(e, w) {
  setBusy('');
  if (e.auth) { askLogin(w, 'login'); return; }
  // carta rifiutata, pagamento in sospeso o abbonamento fatto altrove: si sistema dalla pagina di Stripe. Rinnovo in corso o crediti del mese già usati:
  // si dice da quando si può (la data la manda il server, altrimenti è quella dei prossimi crediti)
  const k = e.code, next = dayOf(((e.data || {}).error || {}).next || (D.acct || {}).nextGrant || '');
  const s = k === 'card_declined' ? { msg: t('pl.declined'), go: 'card' } : k === 'past_due' ? { msg: t('pay.past_due'), go: 'card' } : k === 'other_provider' ? { msg: t('pay.other'), go: 'portal' }
    : k === 'renewing' ? { msg: t('pl.renew'), sub: t('pl.renew.s') } : k === 'credits_used' ? { msg: t('pl.used'), sub: next ? t('pl.used.s', { d: next }) : '' } : null;
  if (s) { show(); openStep(s); if (k === 'past_due') refresh(); return; }
  const say = { same_plan: 'pay.same', has_plan: 'pay.has_plan', bad_item: 'pl.gone', price_changed: 'pl.price', busy: 'pl.busy' }[k];
  if (stepV && k !== 'busy' && k !== 'rate') { stepV = null; drawPlans(); }   // chi deve solo riprovare fra poco resta sulla conferma
  toast(say ? t(say) : paySay(e));
  if (say) refresh();   // il listino o il piano sono cambiati nel frattempo
}
function showPacks() {
  const s = $('#pypacks');
  if (!$('#plans').hidden) { C.tab = 'packs'; drawPlans(); refocus('[data-val="packs"][role="tab"]'); } else if (s) { unfold(s); s.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'center' }); }
}
// «Ho confermato»: si rilegge il piano. Quando è cambiato se ne accorge drawPlans, che chiude e lo dice
async function banked() {
  const s = stepV;
  if (!s || busy) return;
  setBusy('bank');
  for (let i = 0; i < 4 && stepV === s && D.user; i++) { await refresh(); if (stepV === s && i < 3) await wait(1500); }
  setBusy('');
  if (stepV !== s) return;
  if (D.user) bad(t('pl.bank.no')); else failed({ auth: true }, s.v);
}

// ------------------------------------------------------------ chi sceglie da ospite: l'accesso ripete la scelta e, tornati da Google, il pagamento si riapre
// da solo. Una volta sola, solo se si è premuto «Continua con Google» da lì, entro un quarto d'ora, con la stessa scelta, e mai a chi ha già un piano o se
// il prezzo è salito (può scendere: lo sconto del primo mese a volte si vede solo da dentro)
const GO = 'nf.pl.go', GO_MS = 15 * 60000;
export function dropBuy() { try { sessionStorage.removeItem(GO); } catch (e) { /* niente */ } }   // si entra da un altro pulsante: niente pagamento
// w: un piano (view) o una ricarica
function askLogin(w, mode) {
  const p = w.l, o = w.off, per = `${eur(w.now)} ${w.y ? t('pay.per_year') : w.per}`;
  const say = !p ? [t('s.cr.n', { n: nfmt(w.credits) }), `${eur(w.price)} ${t('pay.once')}`]
    : [`${w.p.name} · ${t('pay.credits', { n: nfmt(p.credits) })}`, !o || w.ever ? per : o.once ? `${per}, ${t('pl.then', { p: eur(p.price) })}` : `${per} · ${offThen(p, o)}`];
  const g = p ? { k: 'plan', id: w.p.id, cr: p.credits, per: w.y ? 'year' : 'month', now: cents(w.now) } : { k: 'pack', id: w.id, now: cents(w.price) };
  closeModal('plans');
  openAuth(mode || 'sign', '#piani', { say, onGo: () => { try { sessionStorage.setItem(GO, JSON.stringify({ ...g, at: Date.now() })); } catch (e) { /* si ritrova la pagina con la scelta fatta */ } } });
}
export async function resumeBuy(fresh, welcome) {
  let g = null;
  try { g = JSON.parse(sessionStorage.getItem(GO) || 'null'); } catch (e) { /* niente */ }
  dropBuy();
  if (!fresh || !g || !(Date.now() - g.at < GO_MS) || preview() || framed() || CFG.prova) return;
  // prima le domande di benvenuto, se ci sono
  await welcome;
  if (onboardingOpen()) await new Promise((r) => { on('ob-done', r); });
  for (let i = 0; i < 100 && !known(); i++) await wait(200);
  if (!known() || !D.user || busy || paidFor() || $('.modal:not([hidden]), .co-bg')) return;
  sync();
  const k = g.k === 'pack' ? packList().find((x) => x.id === g.id) : null;
  if (isPaid()) {   // ha già un piano: ritrova quello che aveva scelto, se non è un passo indietro, ma il pagamento lo apre lui
    const p = salePlans().find((x) => x.id === g.id), l = p && p.levels.find((x) => x.credits === g.cr), v = l && view(p, l, g.per);
    if (k) openPlans({ tab: 'packs', pack: k.id });
    else if (v && v.kind === 'change' && !v.down) { C.per = g.per; C.plan = p.id; C.lv[p.id] = l.credits; save(); paint(); }
    return;
  }
  if (k) { if (cents(k.price) <= g.now) buyPack(k.id); return; }
  if (!planOf(g.id)) return;
  const v = nowOf(g.id);
  if (v.kind === 'buy' && v.l.credits === g.cr && (v.y ? 'year' : 'month') === g.per && cents(v.now) <= g.now) buy(v);
}

// ------------------------------------------------------------ tocchi, dito e tastiera (nella pagina e nella finestra)
const ACT = {
  per: (d) => { C.per = d.val === 'month' ? 'month' : 'year'; step('pl_' + C.per); save(); paint(); },
  pick: (d) => { C.plan = d.plan; save(); paint(); },
  lv: (d) => { C.lv[d.plan] = Number(d.val); C.plan = d.plan; if (!drag) step('pl_level_' + d.val); save(); paint(); },
  go: (d) => go(d.plan),
  pack: (d) => buyPack(d.val),
  buyk: () => { const k = packNow(packList()); if (k) buyPack(k.id); },
  pk: (d) => { C.pack = d.val; paint(); },
  tab: (d) => { if (!busy) { C.tab = d.val; drawPlans(); refocus(`[role="tab"][data-val="${d.val}"]`); } },
  nudge: (d) => { C.tab = 'plans'; C.plan = d.plan; C.lv[d.plan] = Number(d.val); save(); drawPlans(); refocus('[role="tab"][data-val="plans"]'); },
  cmp: () => toCompare(),
  portal: (d, b) => openPortal(b),
  card: (d, b) => openPortal(b, 'sub_card'),
  change: () => change(),
  back: () => { if (!busy) { stepV = null; drawPlans(); refocus('[data-pw="go"]'); } },
  bank: () => { const s = stepV, a = $('[data-pw="banked"]'), b = $('[data-pw="bank"]'); if (!s) return; a.classList.add('pri'); b.classList.remove('pri'); if (!s.out) { s.out = true; waitForChange(300000, () => !hunt); } },
  banked: () => banked(),
  ref: (d, b) => openRef(b),
  retry: () => { D.ready = false; D.err = null; refreshPlans(); drawPlans(); refresh(); },
};
const refocus = (s) => { const b = $(s, $('#pw-body')); if (b) b.focus({ preventScroll: true }); };
const unfold = (s) => { if (s.tagName === 'DETAILS') s.open = true; };   // sul telefono le sezioni sono righe chiuse
// dalla finestra alla tabella della pagina
function toCompare() {
  closeModal('plans');
  // al posto del passo della finestra. Non con location.replace: Safari tiene lo stato di prima e il passo risulterebbe ancora suo
  if (location.hash !== '#piani') { if (ours()) { history.replaceState(null, '', '#piani'); dispatchEvent(new HashChangeEvent('hashchange')); } else location.hash = '#piani'; }
  let n = 0;
  const f = () => { const s = $('#pycmp'); if (s) { unfold(s); s.scrollIntoView({ behavior: RM() || n ? 'auto' : 'smooth', block: 'start' }); } else if (n++ < 40) setTimeout(f, 60); };
  setTimeout(f, 320);   // la finestra che si chiude ridà il fuoco e lo scorrimento alla pagina, e toglie il suo passo dalla cronologia
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-pw]');
  if (b && !b.disabled && ACT[b.dataset.pw]) ACT[b.dataset.pw](b.dataset, b);
});
document.addEventListener('submit', (e) => { if (e.target.dataset.pf === 'ref') { e.preventDefault(); sendRef(e.target); } });
document.addEventListener('input', (e) => { if (e.target.closest('[data-pf="ref"]')) { RF.val = e.target.value; refOff(e.target.closest('[data-ref]')); } });
// la maniglia segue il dito e si ferma sulla tacca più vicina. Col mouse salta subito sotto il puntatore; col dito si aspetta di capire che non si sta
// scorrendo la pagina (touch-action: pan-y)
let drag = null;
document.addEventListener('pointerdown', (e) => {
  const k = e.target.closest && e.target.closest('.py-tk:not(.no)');
  if (!k || e.button > 0 || busy) return;
  const r = k.getBoundingClientRect(), g = k.closest('.py-lv');
  drag = { g, k, bs: $$('[role="radio"]', g), id: e.pointerId, l: r.left + 11, w: r.width - 22, x: e.clientX, y: e.clientY, on: false };
  if (e.pointerType === 'mouse') { e.preventDefault(); pull(e.clientX); }
});
function pull(x) {
  const d = drag, p = Math.max(0, Math.min(1, (x - d.l) / d.w)), b = d.bs[Math.round(p * (d.bs.length - 1))];
  if (!d.on) { d.on = true; d.g.classList.add('drag'); try { d.k.setPointerCapture(d.id); } catch (e) { /* il puntatore non c'è già più */ } }
  d.g.style.setProperty('--p', p);
  if (b.getAttribute('aria-checked') !== 'true') b.click();
  d.to = b;
}
document.addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (e.pointerType === 'mouse' && !e.buttons) { drop(e); return; }   // il tasto è stato lasciato dove la pagina non sente (fuori dal browser)
  if (!drag.on && (Math.abs(e.clientX - drag.x) < 5 || Math.abs(e.clientY - drag.y) > Math.abs(e.clientX - drag.x))) return;
  pull(e.clientX);
});
function drop(e) {
  const d = drag;
  if (!d || e.pointerId !== d.id) return;
  if (e.type === 'pointerup' && !d.on) pull(e.clientX);   // un tocco sulla linea
  drag = null;
  d.g.classList.remove('drag');
  if (d.to) { d.to.focus({ preventScroll: true }); if (d.to.dataset.pw === 'lv') step('pl_level_' + d.to.dataset.val); }
  paint();
  // lasciata la maniglia, Firefox manda il clic a quello che sta sotto il puntatore: sullo sfondo chiuderebbe la finestra, su un pulsante lo premerebbe
  const no = (x) => { if (!d.k.contains(x.target)) { x.stopPropagation(); x.preventDefault(); } };
  document.addEventListener('click', no, true);
  setTimeout(() => document.removeEventListener('click', no, true), 60);
}
document.addEventListener('pointerup', drop);
document.addEventListener('pointercancel', drop);
// nei gruppi a scelta unica le frecce spostano la scelta, come nei controlli del computer
document.addEventListener('keydown', (e) => {
  const b = e.target.closest && e.target.closest('[role="radio"][data-pw], [role="tab"][data-pw]'), k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, Home: 'a', End: 'z' }[e.key];
  if (!b || !k) return;
  e.preventDefault();
  const xs = $$(b.getAttribute('role') === 'tab' ? '[role="tab"]' : '[role="radio"]', b.parentElement), i = xs.indexOf(b), line = !!b.closest('.py-ns');
  // sulla linea dei crediti agli estremi ci si ferma, negli altri gruppi si ricomincia dal primo
  const n = xs[k === 'a' ? 0 : k === 'z' ? xs.length - 1 : line ? Math.max(0, Math.min(xs.length - 1, i + k)) : (i + k + xs.length) % xs.length];
  n.focus(); n.click();
});
