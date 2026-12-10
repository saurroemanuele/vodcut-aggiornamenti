// NoonFrame Studio · finestre: accesso con Google, piani (semplice: prezzi e offerte cambieranno), foglio di pagamento.
import { t, $, $$, el, eur, nfmt, toast, errText, LANG } from './core.js';
import { IN_APP, login, fn, user } from './session.js';
import { D, isPaid, offerForPlan, refresh, planOf, bestOffer } from './data.js';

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
    m.hidden = true;
    m.classList.remove('out');
    if (!$('.modal:not([hidden])')) document.documentElement.classList.remove('noscroll');
    const v = $('video', m);
    if (v) v.pause();
  }, 160);
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}
export function initModals() {
  document.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeModal(e.target.closest('.modal').id); });
  document.addEventListener('keydown', (e) => {
    const m = $('.modal:not([hidden])');
    if (!m) return;
    if (e.key === 'Escape') { e.preventDefault(); closeModal(m.id); }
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

// ------------------------------------------------------------ piani
let period = 'month', chosen = '';
export function openPlans() {
  if (!D.user) { openAuth('sign', '#plans'); return; }
  const m = openModal('plans');
  if (!m) return;
  drawPlans();
  if (!D.ready || !D.plans.length) refresh();
}
export function drawPlans() {
  const body = $('#pw-body');
  if (!body || $('#plans').hidden) return;
  if (!D.ready) { body.replaceChildren(el('div', { class: 'acc-wait' }, el('span', { class: 'spin' }), t('pay.loading'))); return; }
  if (D.err && !D.plans.length) {
    body.replaceChildren(el('div', { class: 'pw-msg' }, t('pay.error'), el('button', { class: 'b-glass', type: 'button', onclick: () => { D.ready = false; drawPlans(); refresh(); } }, t('pay.retry'))));
    return;
  }
  if (isPaid()) {
    body.replaceChildren(el('div', { class: 'pw-msg' }, t('pay.has_plan'), el('button', { class: 'b-glass', type: 'button', 'data-act': 'account' }, t('nav.account'))));
    return;
  }
  const plans = D.plans;
  if (!plans.length) { body.replaceChildren(el('div', { class: 'pw-msg' }, t('pay.empty'))); return; }
  const yearly = plans.some((p) => p.priceYear);
  if (!yearly) period = 'month';
  if (!plans.find((p) => p.id === chosen)) chosen = (plans.find((p) => offerForPlan(p.id)) || plans.find((p) => p.id === 'pro') || plans[0]).id;

  const kids = [];
  if (yearly) {
    const seg = el('div', { class: 'seg', role: 'group' },
      el('button', { type: 'button', 'aria-pressed': String(period === 'month'), onclick: () => { period = 'month'; drawPlans(); } }, t('pay.month')),
      el('button', { type: 'button', 'aria-pressed': String(period === 'year'), onclick: () => { period = 'year'; drawPlans(); } }, t('pay.year')));
    kids.push(seg);
  }
  const list = el('div', { class: 'rows', role: 'radiogroup', 'aria-label': t('acc.plan') });
  for (const p of plans) {
    const off = period === 'month' ? offerForPlan(p.id) : null;
    const yp = period === 'year' && p.priceYear;
    const priceNow = off ? off.price : yp ? p.priceYear : p.price;
    const on = p.id === chosen;
    list.append(el('button', {
      class: 'po', type: 'button', role: 'radio', 'aria-checked': String(on),
      onclick: () => { chosen = p.id; drawPlans(); },
    },
    el('span', { class: 'po-r' }),
    el('span', { class: 'po-m' },
      el('span', { class: 'po-n' }, p.name, off ? el('small', { text: '−' + off.pct + '%' }) : p.id === 'pro' ? el('small', { text: t('pay.popular') }) : null),
      p.monthly ? el('span', { class: 'po-s', text: t('pay.credits', { n: nfmt(p.monthly) }) }) : null,
      p.tagline ? el('span', { class: 'po-s', text: p.tagline }) : null),
    el('span', { class: 'po-p' },
      el('b', { text: eur(priceNow) }),
      off ? el('s', { text: eur(p.price) }) : null,
      el('span', { text: off ? t('pay.first') : t(yp ? 'pay.per_year' : 'pay.per_month') }))));
  }
  kids.push(list);
  const p = planOf(chosen);
  const off = period === 'month' ? offerForPlan(chosen) : null;
  const price = off ? off.price : period === 'year' && p.priceYear ? p.priceYear : p.price;
  const goBtn = el('button', { class: 'pw-go', type: 'button' }, t('pay.cta', { p: p.name, price: eur(price) }));
  goBtn.addEventListener('click', async () => {
    goBtn.disabled = true;
    const item = off ? { kind: 'offer', id: off.id, period: 'month' } : { kind: 'plan', id: p.id, period };
    const info = {
      kind: off ? 'plan_offer' : 'plan', name: 'NoonFrame ' + p.name, plan: p.name,
      det: p.monthly ? t('pay.credits', { n: nfmt(p.monthly) }) : '', price: eur(price), full: off ? eur(p.price) : '',
    };
    try {
      const r = await payInPage(item, info);
      if (r && r.changed) { closeModal('plans'); toast(t('pay.plan_on', { p: p.name })); refresh(); }
      else if (r && (r.paid || r.credited)) closeModal('plans');
    } catch (e) {
      if (e.auth) openAuth('login', '#plans');
      else toast(e.code === 'has_plan' ? t('pay.has_plan') : errText(e));
    }
    if (goBtn.isConnected) goBtn.disabled = false;
  });
  kids.push(goBtn, el('p', { class: 'pw-note', text: t('pay.cancel') }));
  body.replaceChildren(...kids);
}

// ------------------------------------------------------------ pagamento dentro la pagina (stesso foglio della pagina clip: paga.html)
const PAY_PAGE = '/paga.html?v=7';
const hashOf = (o) => Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(String(v))).join('&');

async function payInPage(item, info) {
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
