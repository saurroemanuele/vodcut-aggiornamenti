// NoonFrame Studio · Il tuo profilo: copertina, chi sei, crediti e piano, i tuoi lavori. Solo dati veri.
// Modifica del profilo e copertina: profile.js. Gestione dell'abbonamento: il portale di Stripe.
import { t, $, el, nfmt, dfmt, toast, ICON, svg, LANG } from './core.js';
import { fn, since } from './session.js';
import { D, isPaid, planLabel, planOf, refresh, loadProfile, retrying, upPlan } from './data.js';
import { avIn, dots } from './nav.js';
import { COVER, loadCover } from './profile.js';

let sub = null, subFor = '', subBusy = false;
let joined = '', joinedFor = '', joinedBusy = false;
let tab = 'all';
const ic = (d, size) => el('span', { class: 'pi-ic', html: svg(d, size || 18) });
const LONG = { day: 'numeric', month: 'long', year: 'numeric' };

// il piano su Stripe (rinnovo o disdetta): si chiede solo quando la vista è aperta
async function loadSub() {
  if (!D.user || subBusy || subFor === D.user.id) return;
  subBusy = true;
  try {
    const r = await fn('pay', { op: 'status' }, { auth: true });
    sub = r && r.sub ? r.sub : null;
  } catch (e) {
    sub = null;   // senza questo dato la scheda del piano usa solo il saldo
  }
  subFor = D.user ? D.user.id : '';
  subBusy = false;
  paintAccount();
}
export function forgetSub() { sub = null; subFor = ''; }

// da quando sei su NoonFrame: una volta sola; se non arriva, la riga non si mostra
async function loadJoined() {
  if (!D.user || joinedBusy || joinedFor === D.user.id) return;
  joinedBusy = true;
  try { joined = await since(); } catch (e) { joined = ''; }
  joinedFor = D.user ? D.user.id : '';
  joinedBusy = false;
  paintAccount();
}

export function paintAccount() {
  const box = $('#acc');
  if (!box || box.closest('.view').hidden) return;
  if (!D.user) { box.replaceChildren(need()); return; }
  loadJoined();
  loadProfile();
  loadCover();
  if (D.acct) loadSub();
  const had = document.activeElement && document.activeElement.closest && document.activeElement.closest('.wk-tab');
  box.replaceChildren(
    el('button', { class: 'prof-back', type: 'button', 'data-act': 'home' }, ic(ICON.back, 16), t('prof.back')),
    cover(),
    el('div', { class: 'prof-body' },
      el('aside', { class: 'prof-side' }, ...side()),
      el('div', { class: 'prof-main' }, wallet(), works())));
  if (had) { const b = $('.wk-tab[aria-selected="true"]', box); b && b.focus(); }
  watchCover($('.prof-cover', box));
}

// il nome sulla copertina si vede sempre tutto: si rimpicciolisce finché sta nello spazio libero
// (senza la foto e il tasto della copertina), anche quando cambia la finestra o arriva il font
let coverObs = null;
function watchCover(c) {
  if (coverObs) coverObs.disconnect();
  const w = c && $('.pc-word', c);
  if (!w) return;
  const fit = () => {
    const box = w.parentNode, W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return;
    w.style.fontSize = '100px';
    const r = w.getBoundingClientRect();
    if (!r.width || !r.height) return;
    w.style.fontSize = Math.max(12, Math.floor(100 * Math.min(W / r.width, H / r.height) * 0.97)) + 'px';
  };
  fit();
  if (window.ResizeObserver) { coverObs = new ResizeObserver(fit); coverObs.observe(c); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
}

function need() {
  return el('div', { class: 'acc-need' },
    el('h1', { class: 'acc-h1', text: t('acc.need') }),
    el('p', { class: 'auth-s', text: t('acc.need_s') }),
    el('button', { class: 'b-google', type: 'button', 'data-act': 'login-account', html: GOOGLE }, el('span', { text: t('auth.google') })));
}

// copertina: la tua foto se l'hai caricata, altrimenti l'Aurora con il tuo nome in grande
function cover() {
  const mine = COVER.for === D.user.id ? COVER.src : '';
  const first = (D.user.name || '').split(/\s+/)[0] || '';
  const ready = COVER.for === D.user.id && COVER.state === 'ok';
  const acts = el('div', { class: 'pc-acts' },
    el('button', { class: 'pc-add', type: 'button', 'data-act': COVER.state === 'missing' ? 'soon' : 'cover', disabled: !ready && COVER.state !== 'missing' },
      ic(ICON.image, 16), mine ? t('prof.cover_change') : t('prof.cover')),
    mine ? el('button', { class: 'pc-add pc-x', type: 'button', 'data-act': 'cover-x', 'aria-label': t('prof.cover_remove'), title: t('prof.cover_remove'), html: svg(ICON.trash, 16) }) : null);
  if (mine) {
    return el('div', { class: 'prof-cover has-img' },
      el('span', { class: 'pc-img', 'aria-hidden': 'true', style: { backgroundImage: 'url("' + mine + '")' } }), acts);
  }
  return el('div', { class: 'prof-cover' },
    el('span', { class: 'aur', 'aria-hidden': 'true' }, ...['aur-bg', 'aur-a', 'aur-b', 'aur-c', 'aur-ln', 'aur-top'].map((c) => el('span', { class: c }))),
    first ? el('span', { class: 'pc-fit', 'aria-hidden': 'true' }, el('span', { class: 'pc-word', text: first })) : null,
    acts);
}

// colonna a sinistra: foto, nome, piano, da quando ci sei
function side() {
  const u = D.user, a = D.acct, paid = isPaid();
  return [
    el('div', { class: 'prof-av' },
      el('span', { class: 'prof-ring' }, avIn(u)),
      a ? el('span', { class: 'prof-badge' + (paid ? ' paid' : ''), text: paid ? planLabel() : t('acc.free') }) : null),
    el('h1', { class: 'prof-n', text: u.name || u.email }),
    u.username ? el('p', { class: 'prof-u', text: '@' + u.username }) : null,
    u.name ? el('p', { class: 'prof-e', text: u.email }) : null,
    el('button', { class: 'b3 b3-dk prof-edit', type: 'button', 'data-act': 'pedit' }, ic(ICON.pen, 16), t('prof.edit')),
    el('ul', { class: 'prof-meta' },
      joined ? el('li', {}, ic(ICON.cal, 17), t('prof.since', { d: dfmt(joined, { month: 'long', year: 'numeric' }) })) : null,
      el('li', {}, el('span', { class: 'pi-ic', html: GOOGLE_S }), t('acc.google'))),
    el('button', { class: 'prof-out', type: 'button', 'data-act': 'logout' }, ic(ICON.out, 16), t('acc.logout')),
  ];
}

// crediti e piano in una scheda sola
function wallet() {
  const a = D.acct;
  if (!a) {
    if (D.ready && D.err && !retrying()) {
      return el('div', { class: 'pw-msg' }, D.err.net && !navigator.onLine ? t('js.offline') : t('acc.err'),
        el('button', { class: 'b-glass', type: 'button', 'data-act': 'reload' }, t('pay.retry')));
    }
    const sk = (w, h) => el('div', { class: 'skel', style: { width: w, height: h } });
    return el('section', { class: 'card wallet', 'aria-busy': 'true', 'aria-label': t('acc.loading') },
      el('div', { class: 'wl-cr' }, sk('30%', '14px'), sk('55%', '54px')),
      el('div', { class: 'wl-pl' }, sk('30%', '14px'), sk('45%', '34px')));
  }
  const paid = isPaid();
  const p = paid ? planOf(a.plan) : null;
  const up = paid ? upPlan() : null;
  const per = p && p.monthly ? p.monthly : 0;
  const split = [];
  if (a.monthly > 0 || paid) split.push(el('span', {}, t('acc.monthly'), el('b', { text: nfmt(a.monthly) })));
  if (a.extra > 0 || paid) split.push(el('span', {}, t('acc.extra'), el('b', { text: nfmt(a.extra) })));
  const cr = el('div', { class: 'wl-cr' },
    el('span', { class: 'c-lbl', text: t('tab.credits') }),
    el('span', { class: 'wl-n', text: nfmt(a.balance) }),
    per ? dots(a.monthly, per, 40) : null,
    split.length ? el('div', { class: 'cr-split' }, split) : null,
    el('p', { class: 'c-note', text: paid && a.nextGrant ? t('tab.renew', { d: dfmt(a.nextGrant, LONG) }) : t('tab.more') }),
    el('div', { class: 'c-acts' }, el('button', { class: 'b3 b3-dk', type: 'button', 'data-act': 'topup' }, ic(ICON.coins, 16), t('pop.topup'))));
  let note = t('acc.free_s');
  if (paid) {
    const s = sub && sub.plan === a.plan ? sub : null;
    const kind = s && s.period === 'year' ? t('acc.yearly') : s ? t('acc.monthly_plan') : '';
    // disdetto: finisce a fine periodo; altrimenti è attivo fino al rinnovo
    const date = s && s.endsAt ? t('acc.ends', { d: dfmt(s.endsAt, LONG) }) : a.planUntil ? t('acc.until', { d: dfmt(a.planUntil, LONG) }) : '';
    note = [kind, date].filter(Boolean).join(' · ');
  }
  const pl = el('div', { class: 'wl-pl' },
    el('span', { class: 'c-lbl', text: t('acc.plan') }),
    el('span', { class: 'wl-plan', text: paid ? planLabel() : t('acc.free') }),
    per ? el('p', { class: 'c-note', text: t('pay.credits', { n: nfmt(per) }) }) : null,
    note ? el('p', { class: 'c-note', text: note }) : null,
    // con un abbonamento: il piano sopra il tuo (se c'è) e la gestione; senza: la scelta del piano
    el('div', { class: 'c-acts' }, paid
      ? [up ? el('button', { class: 'b3 b3-ac', type: 'button', 'data-act': 'up' }, t('nav.up', { p: up.name })) : null,
        el('button', { class: 'b3 b3-dk', type: 'button', 'data-act': 'portal' }, t('acc.manage'))]
      : el('button', { class: 'b3 b3-ac', type: 'button', 'data-act': 'plans' }, t('acc.choose'))));
  return el('section', { class: 'card wallet', 'aria-label': t('foot.plans') }, cr, pl);
}

// i tuoi lavori: le schede per tipo; per ora sono tutte vuote, con l'invito a creare
function works() {
  const names = { all: t('prof.tab.all'), video: t('nav.video'), image: t('nav.images'), audio: t('nav.audio'), clip: t('nav.clip') };
  const tabs = el('div', { class: 'wk-tabs', role: 'tablist', 'aria-label': t('prof.works') },
    Object.entries(names).map(([k, label]) => el('button', {
      class: 'wk-tab', type: 'button', role: 'tab', 'aria-selected': String(k === tab),
      onclick: () => { if (tab !== k) { tab = k; paintAccount(); } },
    }, label)));
  return el('section', { class: 'works' },
    el('div', { class: 'wk-bar' }, tabs,
      el('button', { class: 'b3 b3-ac wk-new', type: 'button', 'data-act': 'home' }, ic(ICON.plus, 16), t('menu.create'))),
    el('div', { class: 'wk-empty', role: 'tabpanel' },
      el('div', { class: 'wk-fan', 'aria-hidden': 'true' },
        ['hw-drago', 'm-medusa', 'hw-samurai'].map((n) => el('img', { src: '/studio/media/' + n + '.jpg', alt: '', loading: 'lazy', decoding: 'async' }))),
      el('h2', { text: t('prof.empty.' + tab) }),
      el('p', { text: t('prof.empty_s') }),
      el('button', { class: 'b3 b3-ac', type: 'button', 'data-act': 'home' }, t('prof.create'))));
}

// gestione dell'abbonamento: il portale di Stripe (o Lemon Squeezy) in una scheda nuova.
// Quando torni su questa scheda, piano e crediti si rileggono (disdetta, cambio di piano, carta nuova).
let portalOut = false;
export async function openPortal(btn) {
  if (btn) btn.disabled = true;
  // la scheda si apre subito (dopo l'attesa il browser la bloccherebbe), poi si porta all'indirizzo vero
  const w = window.open('', '_blank');
  try {
    const r = await fn('pay', { op: 'portal' }, { auth: true });
    const url = r && r.url;
    if (!url || !/^https:\/\/(billing\.stripe\.com|[a-z0-9-]+\.lemonsqueezy\.com|app\.lemonsqueezy\.com)\//.test(url)) throw new Error('portal');
    portalOut = true;
    if (w) { w.opener = null; w.location.href = url; } else location.href = url;
  } catch (e) {
    if (w) w.close();
    // il messaggio della funzione pay è in italiano: nelle altre lingue la frase nostra
    toast(e.net || !navigator.onLine ? t('js.offline') : LANG === 'it' && e.msg ? e.msg : t('acc.portal_err'));
  }
  if (btn) btn.disabled = false;
}
function backFromPortal() {
  if (!portalOut || document.visibilityState !== 'visible') return;
  portalOut = false;
  forgetSub();
  refresh();
}
document.addEventListener('visibilitychange', backFromPortal);
addEventListener('focus', backFromPortal);

const GOOGLE = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';
const GOOGLE_S = GOOGLE.replace(/width="20" height="20"/, 'width="13" height="13"');
