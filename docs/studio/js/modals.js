// NoonFrame Studio · finestre: accesso con Google, piani e ricariche (anche per chi è già abbonato), foglio di pagamento.
import { t, $, $$, el, eur, nfmt, dfmt, toast, errText, svg, ICON, LANG, on, CFG } from './core.js';
import { IN_APP, login, fn, user, preview } from './session.js';
import { D, isPaid, offerForPlan, refresh, planOf, bestOffer, salePlans, upPlan, isTopPlan, waitForChange } from './data.js';

// ------------------------------------------------------------ apri e chiudi (con il fuoco che torna dove era)
let lastFocus = null;
export function openModal(id) {
  const m = $('#' + id);
  if (!m) return null;
  lastFocus = document.activeElement;
  m.hidden = false;
  m.classList.remove('out');
  document.documentElement.classList.add('noscroll');
  setTimeout(() => { const f = $('[data-focus]', m) || $('button:not([data-close]), a', m); f && f.focus(); }, 30);
  return m;
}
export function closeModal(id) {
  const m = id ? $('#' + id) : $('.modal:not([hidden])');
  if (!m || m.hidden) return;
  m.classList.add('out');
  setTimeout(() => {
    if (!m.classList.contains('out')) return;
    m.hidden = true;
    m.classList.remove('out');
    if (!$('.modal:not([hidden])')) document.documentElement.classList.remove('noscroll');
    $$('video, audio', m).forEach((v) => v.pause());
    $$('.dlgc', m).forEach((x) => x.classList.remove('dlgc'));
  }, 160);
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}
// conferma breve (Elimina e simili): titolo, una riga, «Annulla» e il pulsante a destra; il fuoco parte da «Annulla».
// onOk può essere asincrona: mentre lavora i pulsanti restano fermi; se fallisce (lancia) si possono ripremere.
export function confirmBox(o) {
  const m = openModal('trm');
  if (!m) return null;
  const box = $('.trm', m);
  if (box) box.classList.add('dlgc');
  $('#trm-t').textContent = o.title || '';
  $('#trm-s').textContent = o.text || '';
  const no = el('button', { class: 'btn dlgc-no', type: 'button', 'data-close': '', 'data-focus': '' }, t('tr.cancel'));
  const ok = el('button', { class: 'btn dlgc-go' + (o.danger ? ' del' : ''), type: 'button' }, o.ok || t('tr.del.ok'));
  ok.addEventListener('click', async () => {
    ok.disabled = true; no.disabled = true;
    try { await o.onOk(); } catch (e) { /* il messaggio lo mostra chi ha chiesto */ }
    ok.disabled = false; no.disabled = false;
  });
  $('#trm-b').replaceChildren(el('div', { class: 'dlgc-a' }, no, ok));
  return m;
}
export function initModals() {
  document.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(e.target.closest('.modal').id); });
  document.addEventListener('keydown', (e) => {
    const m = $('.modal:not([hidden])');
    if (!m) return;
    // Esc col video a schermo intero esce solo dallo schermo intero (il riquadro resta aperto)
    if (e.key === 'Escape') { e.preventDefault(); if (document.fullscreenElement && m.contains(document.fullscreenElement)) { document.exitFullscreen().catch(() => {}); return; } closeModal(m.id); }
    if (e.key === 'Tab') trapTab(e, m);
  });
  const g = $('#google');
  g && g.addEventListener('click', () => go(g));
}
function trapTab(e, m) {
  const f = $$('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])', m).filter((x) => x.offsetParent);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
}

// ------------------------------------------------------------ accesso con Google
let authRoute = '';
export function openAuth(mode, route) {
  authRoute = route || '';
  const m = openModal('auth');
  if (!m) return;
  const login = mode === 'login';
  $('.auth', m).classList.toggle('login', login);
  $('[data-o="auth-t"]', m).textContent = t(login ? 'auth.login.t' : 'auth.sign.t');
  $('[data-o="auth-s"]', m).textContent = t(login ? 'auth.login.s' : 'auth.sign.s');
  // vantaggi veri e basta: crediti di benvenuto e sconto si vedono solo se il listino pubblico li manda
  const perk = (k, txt) => { const x = $(`[data-perk="${k}"]`, m); x.hidden = !txt; $('.pk-t', x).textContent = txt || ''; };
  const o = bestOffer();
  perk('credits', D.welcome ? t('auth.perk.credits', { n: nfmt(D.welcome) }) : '');
  perk('offer', o ? t('auth.perk.offer', { n: o.pct }) : '');
  $('#inapp', m).hidden = !IN_APP;
  const g = $('#google', m);
  g.disabled = false;
  $('[data-o="google"]', g).textContent = t('auth.google');
  g.setAttribute('data-focus', '');
  const v = $('.auth-media video', m);
  if (v && matchMedia('(min-width: 820px)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (!v.getAttribute('src')) v.src = v.dataset.src;
    const p = v.play();
    p && p.catch && p.catch(() => {});
  }
}
// nell'anteprima del pannello «Continua con Google» entra con l'account del pannello, senza cambiare pagina:
// quando la sessione arriva la finestra si chiude e si va dove si voleva andare, come al ritorno da Google
on('session', (s) => {
  if (s !== 'in' || !preview()) return;
  const m = $('#auth');
  if (!m || m.hidden) return;
  closeModal('auth');
  if (authRoute && authRoute !== location.hash) location.hash = authRoute;
});
function go(btn) {
  btn.disabled = true;
  $('[data-o="google"]', btn).textContent = t('auth.wait');
  login(authRoute);
  // se il browser blocca il cambio di pagina, il pulsante torna usabile
  setTimeout(() => { if (document.visibilityState === 'visible') { btn.disabled = false; $('[data-o="google"]', btn).textContent = t('auth.google'); } }, 8000);
}
export async function copyLink() {
  try { await navigator.clipboard.writeText(location.href.split('#')[0]); toast(t('auth.copied')); }
  catch (e) { prompt('', location.href.split('#')[0]); }
}

// ------------------------------------------------------------ piani e ricariche
// Senza abbonamento: i piani (con gli sconti sul primo mese) e le ricariche.
// Con un abbonamento si vende lo stesso: tutti i piani, il tuo segnato, "Passa a" sugli altri, e le ricariche.
// Il cambio di piano avviene sullo stesso abbonamento e Stripe addebita subito la differenza: prima l'anteprima
// dal server (quanto paghi oggi), poi la conferma. Come nell'app per computer.
let period = 'month', chosen = '', pack = '', tab = 'plans', step = null, busy = false;
// opts: { tab: 'plans' | 'packs', pick: piano da proporre }
export function openPlans(opts) {
  if (!D.user) { openAuth('sign', '#plans'); return; }
  const o = opts || {};
  step = null;
  tab = o.tab || (isTopPlan() ? 'packs' : 'plans');
  if (o.pack) pack = o.pack;     // la ricarica proposta sulla Home arriva già scelta
  if (o.pick) chosen = o.pick;
  else if (isPaid()) chosen = '';   // si riparte dal piano sopra il tuo
  const m = openModal('plans');
  if (!m) return;
  drawPlans();
  if (!D.ready || !D.plans.length) refresh();
}
const packOffers = () => D.offers.filter((o) => o.kind === 'pack' && o.credits > 0 && o.price > 0);
const hasPacks = () => D.packs.some((k) => k.credits > 0) || packOffers().length > 0;

export function drawPlans() {
  const body = $('#pw-body');
  if (!body || $('#plans').hidden) return;
  const paid = isPaid();
  if (!hasPacks() && D.ready) tab = 'plans';
  head(paid);
  if (!D.ready || (D.user && !D.acct && !D.err)) { body.replaceChildren(el('div', { class: 'acc-wait' }, el('span', { class: 'spin' }), t('pay.loading'))); return; }
  if (D.err && (!D.acct || !D.plans.length)) {
    body.replaceChildren(el('div', { class: 'pw-msg' }, t('pay.error'), el('button', { class: 'b-glass', type: 'button', onclick: () => { D.ready = false; drawPlans(); refresh(); } }, t('pay.retry'))));
    return;
  }
  if (step) { body.replaceChildren(...stepView()); return; }
  const kids = [];
  if (hasPacks()) kids.push(tabs());
  kids.push(...(tab === 'packs' ? packsView(paid) : plansView(paid)));
  body.replaceChildren(...kids);
}
function head(paid) {
  const tt = $('#pw-t'), ss = $('#plans .pw-s');
  if (!tt || !ss) return;
  if (tab === 'packs') { tt.textContent = t('pop.topup'); ss.textContent = t('pay.packs_s'); }
  else if (paid) { tt.textContent = t('pay.title_up'); ss.textContent = t('pay.why_up'); }
  else { tt.textContent = t('pay.title'); ss.textContent = t('pay.why'); }
}
function tabs() {
  const b = (k, label) => el('button', {
    class: 'pw-tab', type: 'button', role: 'tab', 'aria-selected': String(tab === k),
    onclick: () => { if (tab !== k && !busy) { tab = k; drawPlans(); } },
  }, label);
  return el('div', { class: 'pw-tabs', role: 'tablist' }, b('plans', t('pay.tab_plans')), b('packs', t('acc.extra')));
}

// abbonamenti: senza piano si sceglie e si paga; con un piano il tuo è segnato e gli altri si cambiano
function plansView(paid) {
  const plans = salePlans();
  if (!plans.length) return [el('div', { class: 'pw-msg' }, t('pay.empty'))];
  const mine = paid ? D.acct.plan : '';
  const yearly = plans.some((p) => p.priceYear);
  if (!yearly) period = 'month';
  if (!(chosen && chosen !== mine && plans.find((p) => p.id === chosen))) {
    const up = upPlan();
    chosen = paid ? (up ? up.id : '') : (plans.find((p) => offerForPlan(p.id)) || plans.find((p) => p.id === 'pro') || plans[0]).id;
  }
  const kids = [];
  if (yearly) {
    kids.push(el('div', { class: 'seg', role: 'group' },
      el('button', { type: 'button', 'aria-pressed': String(period === 'month'), onclick: () => { period = 'month'; drawPlans(); } }, t('pay.month')),
      el('button', { type: 'button', 'aria-pressed': String(period === 'year'), onclick: () => { period = 'year'; drawPlans(); } }, t('pay.year'))));
  }
  const list = el('div', { class: 'rows', role: 'radiogroup', 'aria-label': t('acc.plan') });
  for (const p of plans) {
    const isMine = p.id === mine;
    const off = period === 'month' ? offerForPlan(p.id) : null;
    const yp = period === 'year' && p.priceYear;
    const priceNow = off ? off.price : yp ? p.priceYear : p.price;
    const tag = isMine ? t('pay.yours') : off ? '−' + off.pct + '%' : p.id === 'pro' ? t('pay.popular') : '';
    list.append(el('button', {
      class: 'po' + (isMine ? ' mine' : ''), type: 'button', role: 'radio', 'aria-checked': String(!isMine && p.id === chosen), 'aria-disabled': isMine ? 'true' : null,
      onclick: isMine ? null : () => { if (!busy) { chosen = p.id; drawPlans(); } },
    },
    el('span', { class: 'po-r', html: isMine ? svg(ICON.check, 12, 2.6) : null }),
    el('span', { class: 'po-m' },
      el('span', { class: 'po-n' }, p.name, tag ? el('small', { text: tag }) : null),
      p.monthly ? el('span', { class: 'po-s', text: t('pay.credits', { n: nfmt(p.monthly) }) }) : null,
      p.tagline ? el('span', { class: 'po-s', text: p.tagline }) : null),
    el('span', { class: 'po-p' },
      el('b', { text: eur(priceNow) }),
      off ? el('s', { text: eur(p.price) }) : null,
      el('span', { text: off ? t('pay.first') : t(yp ? 'pay.per_year' : 'pay.per_month') }))));
  }
  kids.push(list);
  const p = plans.find((x) => x.id === chosen);
  if (!p) {
    // hai già il piano più grande: niente da cambiare, si passa alle ricariche
    if (hasPacks()) kids.push(el('button', { class: 'pw-go', type: 'button', onclick: () => { tab = 'packs'; drawPlans(); } }, t('pop.topup')));
  } else {
    const off = period === 'month' ? offerForPlan(p.id) : null;
    const per = period === 'year' && p.priceYear ? 'year' : 'month';
    const price = off ? off.price : per === 'year' ? p.priceYear : p.price;
    kids.push(el('button', {
      class: 'pw-go', type: 'button', disabled: busy || null,
      onclick: () => (paid ? askChange(p, per, price) : buyPlan(p, off, per, price)),
    }, paid ? t('pay.switch', { p: p.name, price: eur(price) }) : t('pay.cta', { p: p.name, price: eur(price) })));
    kids.push(el('p', { class: 'pw-note', text: paid ? t('pay.diff') : t('pay.cancel') }));
  }
  if (paid) kids.push(el('button', { class: 'pw-link', type: 'button', 'data-act': 'portal' }, t('acc.manage')));
  return kids;
}
const planInfo = (p, off, price) => ({
  kind: off ? 'plan_offer' : 'plan', name: 'NoonFrame ' + p.name, plan: p.name,
  det: p.monthly ? t('pay.credits', { n: nfmt(p.monthly) }) : '', price: eur(price), full: off ? eur(p.price) : '',
});
// senza abbonamento: foglio di pagamento
async function buyPlan(p, off, per, price) {
  if (busy) return;
  busy = true; drawPlans();
  const item = off ? { kind: 'offer', id: off.id, period: 'month' } : { kind: 'plan', id: p.id, period: per };
  try {
    const r = await payInPage(item, planInfo(p, off, price));
    busy = false;
    if (r && r.changed) { changed(p); return; }
    if (r && (r.paid || r.credited)) { closeModal('plans'); return; }
  } catch (e) { busy = false; failed(e); return; }
  drawPlans();
}
// con un abbonamento: prima quanto si paga oggi (anteprima di Stripe), poi la conferma
async function askChange(p, per, price) {
  if (busy) return;
  busy = true; drawPlans();
  const item = { kind: 'plan', id: p.id, period: per };
  let pv;
  try { pv = await fn('pay', { op: 'buy', item: { ...item, preview: true }, lang: LANG }, { auth: true }); }
  catch (e) { busy = false; failed(e); return; }
  busy = false;
  // niente abbonamento da cambiare (piano regalato, per esempio): se ne fa uno nuovo nel foglio di pagamento, come sempre
  if (!pv || !pv.change) { buyPlan(p, null, per, price); return; }
  step = { kind: 'change', p, item, per, due: typeof pv.dueCents === 'number' ? pv.dueCents : null,
    price: pv.priceCents ? pv.priceCents / 100 : price, renews: pv.renewsAt || null };
  drawPlans();
}
async function doChange() {
  const s = step;
  if (!s || s.kind !== 'change' || busy) return;
  busy = true; drawPlans();
  try {
    const r = await payInPage(s.item, planInfo(s.p, null, s.price));
    busy = false;
    if (r && r.changed) { step = null; changed(s.p); return; }
    step = null;
    if (r && (r.paid || r.credited)) { closeModal('plans'); return; }
  } catch (e) { busy = false; failed(e); return; }
  drawPlans();
}
// piano cambiato: Stripe l'ha già fatto, il saldo e il piano nuovi arrivano dal webhook in pochi secondi
function changed(p) {
  closeModal('plans');
  toast(t('pay.plan_on', { p: p.name }));
  waitForChange(120000);
}
function failed(e) {
  if (e.auth) { openAuth('login', '#plans'); return; }
  // abbonamento fatto altrove o pagamento in sospeso: si sistema da Gestisci abbonamento
  if (e.code === 'other_provider' || e.code === 'past_due') { step = { kind: 'msg', text: e.code === 'past_due' ? t('pay.past_due') : t('pay.other') }; drawPlans(); return; }
  toast(e.code === 'same_plan' ? t('pay.same') : e.code === 'has_plan' ? t('pay.has_plan') : e.code === 'sales_soon' && e.msg ? e.msg : errText(e));
  drawPlans();
}
function stepView() {
  const s = step;
  const back = el('button', { class: 'pw-back', type: 'button', disabled: busy || null, onclick: () => { step = null; drawPlans(); } },
    el('span', { class: 'pi-ic', html: svg(ICON.back, 16) }), t('pay.back'));
  if (s.kind === 'msg') {
    return [el('div', { class: 'pw-msg' }, s.text, el('button', { class: 'b-glass', type: 'button', 'data-act': 'portal' }, t('acc.manage'))), back];
  }
  const when = s.renews ? dfmt(s.renews, { day: 'numeric', month: 'long' }) : '';
  const price = eur(s.price) + ' ' + (s.per === 'year' ? t('pay.per_year') : t('pay.per_month'));
  const sure = s.due != null && !!when;   // anteprima non riuscita: la conferma senza l'importo esatto
  const text = !sure ? t('pay.sw_any', { price })
    : s.due > 0 ? t('pay.sw_due', { n: eur(s.due / 100), d: when, price })
      : t('pay.sw_free', { d: when, price });
  return [
    el('div', { class: 'pw-conf' }, el('h3', { text: t('pay.sw_t', { p: s.p.name }) }), el('p', { text })),
    el('button', { class: 'pw-go', type: 'button', disabled: busy || null, onclick: doChange },
      sure && s.due > 0 ? t('pay.sw_pay', { n: eur(s.due / 100) }) : t('pay.sw_go')),
    back,
  ];
}

// ricariche: una tantum, per tutti (anche per chi ha già un piano). Le offerte sulle ricariche per prime
function packsView(paid) {
  const offs = packOffers().map((o) => ({ id: 'o:' + o.id, offer: o, credits: o.credits, price: o.price, tag: o.badge || t('pay.offer'), sub: o.title }));
  const packs = D.packs.filter((k) => k.credits > 0 && k.price > 0).map((k) => ({ id: 'p:' + k.id, pack: k, credits: k.credits, price: k.price }));
  const items = offs.concat(packs);
  if (!items.length) return [el('div', { class: 'pw-msg' }, t('pay.empty'))];
  const per100 = (x) => (x.price / x.credits) * 100;
  const best = packs.length > 1 ? packs.reduce((b, x) => (per100(x) < per100(b) ? x : b)) : null;
  if (!items.find((x) => x.id === pack)) pack = (offs[0] || packs[Math.min(1, packs.length - 1)]).id;
  const list = el('div', { class: 'rows', role: 'radiogroup', 'aria-label': t('pop.topup') });
  for (const x of items) {
    const tag = x.tag || (best && x.id === best.id ? t('pay.best') : '');
    list.append(el('button', {
      class: 'po', type: 'button', role: 'radio', 'aria-checked': String(x.id === pack),
      onclick: () => { if (!busy) { pack = x.id; drawPlans(); } },
    },
    el('span', { class: 'po-r' }),
    el('span', { class: 'po-m' },
      el('span', { class: 'po-n' }, t('pay.plus', { n: nfmt(x.credits) }), tag ? el('small', { text: tag }) : null),
      x.sub ? el('span', { class: 'po-s', text: x.sub }) : null,
      el('span', { class: 'po-s', text: t('pay.per100', { p: eur(per100(x)) }) })),
    el('span', { class: 'po-p' }, el('b', { text: eur(x.price) }), el('span', { text: t('pay.once') }))));
  }
  const x = items.find((i) => i.id === pack);
  const kids = [list,
    el('button', { class: 'pw-go', type: 'button', disabled: busy || null, onclick: () => buyPack(x) }, t('pay.buy', { n: nfmt(x.credits), price: eur(x.price) })),
    el('p', { class: 'pw-note', text: t('pay.packs_note') })];
  // un abbonamento conviene di più: lo si ricorda (senza piano il più economico, con un piano quello sopra il tuo)
  const sp = paid ? upPlan() : salePlans()[0];
  if (sp && sp.monthly) {
    kids.push(el('button', { class: 'pw-link pw-up', type: 'button', onclick: () => { if (!busy) { tab = 'plans'; chosen = sp.id; drawPlans(); } } },
      t('pay.nudge', { p: sp.name, n: nfmt(sp.monthly) }), el('span', { class: 'pi-ic', html: svg(ICON.chevR, 14, 2.2) })));
  }
  return kids;
}
async function buyPack(x) {
  if (busy || !x) return;
  busy = true; drawPlans();
  const item = x.offer ? { kind: 'offer', id: x.offer.id } : { kind: 'pack', id: x.pack.id };
  const info = { kind: 'pack', name: t('pay.n_credits', { n: nfmt(x.credits) }), det: t('pay.pack_det'), price: eur(x.price) };
  try {
    const r = await payInPage(item, info);
    busy = false;
    if (r && (r.paid || r.credited)) { closeModal('plans'); return; }
  } catch (e) { busy = false; failed(e); return; }
  drawPlans();
}

// ------------------------------------------------------------ pagamento dentro la pagina (stesso foglio della pagina clip: paga.html)
const PAY_PAGE = '/paga.html?v=7';
const hashOf = (o) => Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(String(v))).join('&');

async function payInPage(item, info) {
  // anteprima nel pannello admin, con l'account vero: i pagamenti non partono (si fanno da Studio in una scheda)
  if (preview()) { toast(t('pv.pay')); return null; }
  // versione di prova (sottodominio di test, solo per il team): i pagamenti non partono
  if (CFG.prova) { toast(t('pv.test.pay')); return null; }
  let r;
  try { r = await fn('pay', { op: 'buy', item, lang: LANG, ui: 'elements' }, { auth: true }); }
  catch (e) { if (e.code !== 'no_inapp') throw e; r = await fn('pay', { op: 'buy', item, lang: LANG }, { auth: true }); }
  if (r.changed) return { changed: true };
  if (r.url && /^https:\/\/(checkout\.stripe\.com|[a-z0-9-]+\.lemonsqueezy\.com)\//.test(r.url)) { location.href = r.url; return { redirect: true }; }
  const cs = String(r.clientSecret || ''), pk = String(r.pk || '');
  if (!/^cs_(live|test)_[A-Za-z0-9]+_secret_[A-Za-z0-9_%.~-]{8,512}$/.test(cs) || !/^pk_(live|test)_\w+$/.test(pk)) throw Object.assign(new Error('pay'), { code: 'pay' });
  return paySheet(item, info, { cs, pk, test: !!r.test, mock: !!r.mock });
}

function paySheet(item, info, k) {
  const u = user() || {};
  const base = { lang: LANG, theme: 'dark', kind: info.kind || item.kind, name: info.name, det: info.det, price: info.price, full: info.full,
    period: item.period, plan: info.plan, email: u.email, test: k.test ? '1' : '', mock: k.mock ? '1' : '' };
  const src = PAY_PAGE + '#' + hashOf({ ...base, cs: k.cs, pk: k.pk, po: location.origin, embed: '1' });
  const before = D.acct ? { balance: D.acct.balance, plan: D.acct.plan } : { balance: 0, plan: 'free' };
  return new Promise((resolve) => {
    let busy = false, paid = false, closed = false, polling = false, credited = false, paypalUsed = false, pwin = null;
    const frame = el('iframe', { class: 'co-frame', src, title: t('pay.sheet'), allow: 'payment *', referrerpolicy: 'no-referrer' });
    const wait = el('div', { class: 'co-wait' }, el('span', { class: 'spin' }));
    const sheet = el('div', { class: 'co-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('pay.sheet') }, wait, frame);
    const bgd = el('div', { class: 'co-bg' }, sheet);
    const send = (ev, data) => { try { frame.contentWindow.postMessage({ nf: 'pay', ev, ...(data || {}) }, location.origin); } catch (e) { /* niente */ } };
    const close = () => {
      if (closed) return;
      closed = true;
      removeEventListener('message', onMsg); removeEventListener('keydown', onKey, true);
      bgd.classList.add('out'); setTimeout(() => bgd.remove(), 180);
      if (!$('.modal:not([hidden])')) document.documentElement.classList.remove('noscroll');
      if (paid && !credited) toast(t('pay.got'));
      resolve({ paid, credited });
    };
    const onKey = (e) => { if (e.key === 'Escape' && !busy) { e.stopPropagation(); close(); } };
    // dopo il pagamento si guarda il saldo finché il server non conferma (al massimo 5 minuti), anche a foglio chiuso
    const poll = () => {
      if (polling) return;
      polling = true;
      const t0 = Date.now();
      const tick = async () => {
        if (credited || (closed && !paid && !paypalUsed)) return;
        await refresh();
        const nb = D.acct ? D.acct.balance : before.balance, np = D.acct ? D.acct.plan : before.plan;
        if (nb !== before.balance || np !== before.plan) {
          const got = Math.max(0, nb - before.balance);
          paid = true; credited = true;
          if (pwin) try { pwin.close(); } catch (e) { /* niente */ }
          send('credited', { got, balance: nb });
          if (closed) toast(np !== before.plan ? t('pay.plan_on', { p: (planOf(np) || {}).name || np }) : t('pay.plus', { n: nfmt(got) }));
          return;
        }
        if (Date.now() - t0 < 5 * 60 * 1000) setTimeout(tick, 2500);
      };
      setTimeout(tick, 1500);
    };
    // PayPal porta su un'altra pagina: si apre in una finestra a parte e il foglio aspetta
    async function openPaypal() {
      let p;
      try { p = await fn('pay', { op: 'buy', item, lang: LANG, ui: 'elements', method: 'paypal' }, { auth: true }); }
      catch (e) { send('paypal_fail'); toast(errText(e)); return; }
      if (!p.clientSecret) { send('paypal_fail'); toast(t('js.err')); return; }
      pwin = window.open(PAY_PAGE + '#' + hashOf({ ...base, cs: p.clientSecret, pk: p.pk, method: 'paypal' }), 'nfpaypal', 'width=520,height=760');
      paypalUsed = true; poll();
    }
    const onMsg = (e) => {
      if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data || e.data.nf !== 'pay') return;
      const ev = e.data.ev;
      if (ev === 'ready') wait.remove();
      else if (ev === 'busy') busy = !!e.data.on;
      else if (ev === 'close') close();
      else if (ev === 'done') { paid = true; poll(); }
      else if (ev === 'paypal') openPaypal();
      else if (ev === 'paypal_cancel') { if (pwin) try { pwin.close(); } catch (x) { /* niente */ } }
    };
    addEventListener('message', onMsg);
    addEventListener('keydown', onKey, true);
    bgd.addEventListener('click', (e) => { if (e.target === bgd && !busy) close(); });
    // la pagina di pagamento non risponde: lo si dice invece di restare sulla rotellina
    setTimeout(() => {
      if (!wait.isConnected || closed) return;
      wait.replaceChildren(el('b', { text: t('pay.fail') }), el('span', { text: t('pay.fail_d') }),
        el('button', { class: 'b-glass', type: 'button', onclick: close }, t('a11y.close')));
    }, 20000);
    document.body.append(bgd);
    document.documentElement.classList.add('noscroll');
  });
}
