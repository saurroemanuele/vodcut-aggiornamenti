// NoonFrame Studio · Il tuo account: profilo Google, crediti, piano, collegamenti. Solo dati veri.
import { t, $, el, nfmt, dfmt, toast, CFG, ICON, svg } from './core.js';
import { fn } from './session.js';
import { D, isPaid, planLabel, planOf } from './data.js';
import { avIn } from './nav.js';

let sub = null, subFor = '', subBusy = false;

// il piano su Stripe (rinnovo o disdetta): si chiede solo quando la vista è aperta
async function loadSub() {
  if (!D.user || subBusy || subFor === D.user.id) return;
  subBusy = true;
  try {
    const r = await fn('pay', { op: 'status' }, { auth: true });
    sub = r && r.sub ? r.sub : null;
    subFor = D.user ? D.user.id : '';
  } catch (e) {
    sub = null;   // senza questo dato la scheda del piano usa solo il saldo
  }
  subBusy = false;
  paintAccount();
}
export function forgetSub() { sub = null; subFor = ''; }

export function paintAccount() {
  const box = $('#acc');
  if (!box || box.closest('.view').hidden) return;
  if (!D.user) { box.replaceChildren(need()); return; }
  if (!D.acct) {
    if (D.ready && D.err) {
      box.replaceChildren(el('h1', { class: 'acc-h1', text: t('acc.title') }), profile(),
        el('div', { class: 'pw-msg' }, D.err.net && !navigator.onLine ? t('js.offline') : t('acc.err'),
          el('button', { class: 'b-glass', type: 'button', 'data-act': 'reload' }, t('pay.retry'))));
    } else {
      box.replaceChildren(el('h1', { class: 'acc-h1', text: t('acc.title') }), profile(), skeleton());
    }
    return;
  }
  loadSub();
  box.replaceChildren(
    el('h1', { class: 'acc-h1', text: t('acc.title') }),
    profile(),
    el('div', { class: 'acc-grid' }, credits(), plan()),
    links(),
    el('div', { class: 'acc-foot' }, el('button', { class: 'b-glass', type: 'button', 'data-act': 'logout' }, t('acc.logout'))));
}

function need() {
  return el('div', { class: 'acc-need' },
    el('h1', { class: 'acc-h1', text: t('acc.need') }),
    el('p', { class: 'auth-s', text: t('acc.need_s') }),
    el('button', { class: 'b-google', type: 'button', 'data-act': 'login-account', html: GOOGLE }, el('span', { text: t('auth.google') })));
}

function profile() {
  const u = D.user;
  return el('section', { class: 'card who', 'aria-label': t('acc.profile') },
    avIn(u),
    el('div', { class: 'who-t' },
      el('span', { class: 'who-n', text: u.name || u.email }),
      u.name ? el('span', { class: 'who-e', text: u.email }) : null,
      el('span', { class: 'chip-g', html: GOOGLE_S }, t('acc.google'))));
}

function credits() {
  const a = D.acct;
  const split = [];
  if (a.monthly > 0 || isPaid()) split.push(el('span', {}, t('acc.monthly'), el('b', { text: nfmt(a.monthly) })));
  if (a.extra > 0 || isPaid()) split.push(el('span', {}, t('acc.extra'), el('b', { text: nfmt(a.extra) })));
  return el('section', { class: 'card' },
    el('div', { class: 'c-lbl', text: t('tab.credits') }),
    el('span', { class: 'cr-big', text: nfmt(a.balance) }),
    split.length ? el('div', { class: 'cr-split' }, split) : null,
    isPaid() && a.nextGrant ? el('p', { class: 'c-note', text: t('tab.renew', { d: dfmt(a.nextGrant, { day: 'numeric', month: 'long', year: 'numeric' }) }) }) : null,
    !isPaid() ? el('p', { class: 'c-note', text: t('tab.more') }) : null);
}

function plan() {
  const a = D.acct;
  const paid = isPaid();
  const long = { day: 'numeric', month: 'long', year: 'numeric' };
  let note = '';
  if (paid) {
    const s = sub && sub.plan === a.plan ? sub : null;
    const per = s && s.period === 'year' ? t('acc.yearly') : s ? t('acc.monthly_plan') : '';
    // disdetto: finisce a fine periodo; altrimenti si rinnova
    const date = s && s.endsAt ? t('acc.ends', { d: dfmt(s.endsAt, long) }) : a.planUntil ? t('acc.until', { d: dfmt(a.planUntil, long) }) : '';
    note = [per, date].filter(Boolean).join(' · ');
  } else {
    note = t('acc.free_s');
  }
  const p = paid ? planOf(a.plan) : null;
  return el('section', { class: 'card' },
    el('div', { class: 'c-lbl', text: t('acc.plan') }),
    el('span', { class: 'pl-name', text: paid ? planLabel() : t('acc.free') }),
    p && p.monthly ? el('p', { class: 'c-note', text: t('pay.credits', { n: nfmt(p.monthly) }) }) : null,
    note ? el('p', { class: 'c-note', text: note }) : null,
    el('div', { class: 'c-acts' }, paid
      ? el('button', { class: 'b3 b3-dk', type: 'button', 'data-act': 'portal' }, t('acc.manage'))
      : el('button', { class: 'b3 b3-ac', type: 'button', 'data-act': 'plans' }, t('acc.choose'))));
}

function links() {
  const L = CFG.links || {};
  const row = (ic, title, sub2, label, href, ext) => el('div', { class: 'row' },
    el('span', { class: 'row-i', html: svg(ic, 20) }),
    el('span', { class: 'row-t' }, el('b', { text: title }), el('span', { text: sub2 })),
    el('a', { class: 'b-glass', href, ...(ext ? { target: '_blank', rel: 'noopener' } : {}) }, label));
  return el('section', { class: 'rows', 'aria-label': t('acc.more') },
    row(ICON.mcp, t('acc.agents'), t('acc.agents_s'), t('acc.manage_short'), L.connect || '/collega.html'),
    row(ICON.clip, t('acc.webclips'), t('acc.webclips_s'), t('acc.open'), L.clip || '/clip.html'),
    row(ICON.pc, t('acc.app'), t('acc.app_s'), t('acc.download'), L.download || '/#download'));
}

function skeleton() {
  const s = (w, h) => el('div', { class: 'skel', style: { width: w, height: h } });
  return el('div', { class: 'acc-grid', 'aria-busy': 'true', 'aria-label': t('acc.loading') },
    el('div', { class: 'card' }, s('30%', '14px'), el('div', { style: { height: '14px' } }), s('55%', '64px')),
    el('div', { class: 'card' }, s('30%', '14px'), el('div', { style: { height: '14px' } }), s('45%', '40px')));
}

// gestione dell'abbonamento: il portale di Stripe (o Lemon Squeezy) in una scheda nuova
export async function openPortal(btn) {
  if (btn) btn.disabled = true;
  // la scheda si apre subito (dopo l'attesa il browser la bloccherebbe), poi si porta all'indirizzo vero
  const w = window.open('', '_blank');
  try {
    const r = await fn('pay', { op: 'portal' }, { auth: true });
    const url = r && r.url;
    if (!url || !/^https:\/\/(billing\.stripe\.com|[a-z0-9-]+\.lemonsqueezy\.com|app\.lemonsqueezy\.com)\//.test(url)) throw new Error('portal');
    if (w) { w.opener = null; w.location.href = url; } else location.href = url;
  } catch (e) {
    if (w) w.close();
    toast(e.net ? t('js.offline') : t('acc.portal_err'));
  }
  if (btn) btn.disabled = false;
}

const GOOGLE = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';
const GOOGLE_S = GOOGLE.replace(/width="20" height="20"/, 'width="13" height="13"');
