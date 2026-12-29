// NoonFrame Studio · finestre: accesso con Google e foglio di pagamento (i piani e le ricariche stanno in paywall.js).
import { t, $, $$, el, nfmt, toast, errText, LANG, on, CFG, cdn } from './core.js';
import { stepIn, stepOut } from './ui.js';
import { IN_APP, login, fn, user, preview, framed, sessionLost } from './session.js';
import { D, refresh, planLabel, offSum, offHours, subNow } from './data.js';
import { dropBuy } from './paywall.js';
import { carry } from './arrivo.js';

// ------------------------------------------------------------ apri e chiudi (con il fuoco che torna dove era)
let lastFocus = null;
export function openModal(id) {
  const m = $('#' + id);
  if (!m) return null;
  lastFocus = document.activeElement;
  m.hidden = false;
  m.classList.remove('out');
  document.documentElement.classList.add('noscroll');
  // se il fuoco va sul contenitore (tabindex -1) la finestra resta in cima: più alta dello schermo, il browser la farebbe scorrere
  setTimeout(() => { const f = $('[data-focus]', m) || $('button:not([data-close]), a', m); f && f.focus({ preventScroll: f.tabIndex < 0 }); }, 30);
  // i piani hanno un passo loro nella cronologia; l'editor degli stili chiede conferma e torna indietro da sé
  if (id !== 'plans' && !(id === 'trm' && /^#clip\/stili\/./.test(location.hash))) stepIn();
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
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });   // la pagina è rimasta dov'era: in Safari chi tocca un pulsante mette a fuoco tutta la pagina, e ridandole il fuoco scenderebbe da sola
  stepOut();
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
    if ($('#pop.open')) return;   // una tendina aperta sopra la finestra: Esc e Tab sono suoi (studio.js)
    if (e.key === 'Tab') { const top = $('.co-bg:not(.out)') || $('.modal:not([hidden])'); if (top) trapTab(e, top); return; }   // il foglio di pagamento sta sopra tutto
    const m = $('.modal:not([hidden])');
    if (!m) return;
    // Esc col video a schermo intero esce solo dallo schermo intero (il riquadro resta aperto)
    if (e.key === 'Escape') { e.preventDefault(); if (document.fullscreenElement && m.contains(document.fullscreenElement)) { document.exitFullscreen().catch(() => {}); return; } closeModal(m.id); }
  });
  const g = $('#google');
  g && g.addEventListener('click', () => go(g));
  const cp = $('#inapp button');   // dentro Instagram e simili, dove Google non fa entrare
  cp && cp.addEventListener('click', copyLink);
}
// Tab gira dentro la finestra: contano solo i comandi che si vedono e si raggiungono davvero, e da fuori si rientra
function trapTab(e, m) {
  const f = $$('a[href], button:not([disabled]), input, select, textarea, iframe, [tabindex]', m).filter((x) => x.tabIndex >= 0 && x.offsetParent && getComputedStyle(x).visibility === 'visible');
  if (!f.length) return;
  const at = document.activeElement, end = e.shiftKey ? f[0] : f[f.length - 1], past = end.compareDocumentPosition(at) & (e.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING);
  if (at === end || past || !m.contains(at)) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); }
}

// ------------------------------------------------------------ accesso con Google
// say [in chiaro, sotto]: chi arriva da «Continua» di un piano ritrova qui la sua scelta, al posto dei vantaggi (con 'login' era già entrato e la sessione è
// scaduta). onGo: si è premuto Google
let authRoute = '', authGo = null;
export function openAuth(mode, route, { say, onGo } = {}) {
  authRoute = route || '';
  authGo = onGo || null;
  const m = openModal('auth');
  if (!m) return;
  const login = mode === 'login', back = login && (!!say || sessionLost());   // back: la sessione è scaduta e si riprende da qui
  $('.auth', m).classList.toggle('login', login);
  $('[data-o="auth-t"]', m).textContent = t(login ? 'auth.login.t' : 'auth.sign.t');
  $('[data-o="auth-s"]', m).textContent = t(back ? 'auth.back.s' : say ? 'auth.buy.s' : login ? 'auth.login.s' : 'auth.sign.s');
  const buy = $('#auth-buy', m);
  buy.hidden = !say;
  if (say) { $('b', buy).textContent = say[0]; $('span', buy).textContent = say[1]; }
  // vantaggi veri e basta: crediti di benvenuto e sconto si vedono solo se il listino pubblico li manda
  const perk = (k, txt) => { const x = $(`[data-perk="${k}"]`, m); x.hidden = !txt; $('.pk-t', x).textContent = txt || ''; };
  const o = say ? null : offSum(), oh = offHours();
  perk('credits', D.welcome && !say ? t('auth.perk.credits', { n: nfmt(D.welcome) }) : '');
  perk('offer', o && oh ? t('auth.perk.hours', { n: o.pct, h: oh.hours }) : o ? t(!o.once ? 'auth.perk.off' : o.same ? 'auth.perk.offer' : 'auth.perk.offerup', { n: o.pct }) : '');
  // dentro TikTok e Instagram Google non fa entrare: il pulsante grande copia il link, quello di Google resta sotto, più piccolo
  $('#inapp', m).hidden = !IN_APP;
  $('.auth', m).classList.toggle('dentro', IN_APP);
  const g = $('#google', m);
  g.disabled = false;
  $('[data-o="google"]', g).textContent = t('auth.google');
  g.setAttribute('data-focus', '');
  // il video dell'accesso: parte ogni volta dal logo, anche sul telefono; fermo con «meno movimento» o risparmio dati
  const v = $('.auth-media video', m), net = navigator.connection;
  if (v && !matchMedia('(prefers-reduced-motion: reduce)').matches && !(net && net.saveData)) {
    if (!v.getAttribute('src')) v.src = cdn(v.dataset.src); else v.currentTime = 0;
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
  (authGo || dropBuy)();
  btn.disabled = true;
  $('[data-o="google"]', btn).textContent = t('auth.wait');
  login(authRoute);
  // se il browser blocca il cambio di pagina, il pulsante torna usabile
  setTimeout(() => { if (document.visibilityState === 'visible') { btn.disabled = false; $('[data-o="google"]', btn).textContent = t('auth.google'); } }, 8000);
}
export async function copyLink() {
  // serve per aprire Studio in un altro browser: col codice del creator, che là non è salvato, e con quello che è già scritto (arrivo.js)
  const c = window.NFConsenso, u = (c ? c.codice.porta(location.href, true) : location.href).split('#')[0] + carry();
  try { await navigator.clipboard.writeText(u); toast(t('auth.copied')); }
  catch (e) { prompt('', u); }
}

// ------------------------------------------------------------ piani e ricariche: la finestra la disegna paywall.js, con gli stessi pezzi della pagina #piani
export { openPlans, drawPlans } from './paywall.js';

// ------------------------------------------------------------ pagamento dentro la pagina (stesso foglio della pagina clip: paga.html)
const PAY_PAGE = '/paga.html?v=11';
const hashOf = (o) => Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(String(v))).join('&');
// gli errori di un pagamento che non è partito: il server li scrive in italiano (solo quello delle vendite non ancora aperte arriva nella lingua giusta)
export const paySay = (e) => ({ sales_soon: e.msg, blocked: t('prof.blocked'), payments_soon: t('pay.soon'), stripe_error: t('pay.down'), internal: t('pay.down'), rate: t('pl.rate') }[e.code] || errText(e));
// con questi il foglio aperto non serve più: riprovare da lì darebbe sempre la stessa risposta
const DEAD = ['has_plan', 'same_plan', 'other_provider', 'price_changed', 'bad_item', 'busy', 'sales_soon', 'blocked'];

// onPaid: il pagamento è fatto, anche se il server non l'ha ancora registrato. Risponde {pending, payUrl} (la banca vuole una conferma: si guarda per
// prima), {changed, plan, credits} (cambio di piano fatto), {paid, credited} (foglio chiuso) oppure null
export async function payInPage(item, info, onPaid) {
  // anteprima nel pannello admin, con l'account vero, o pagina dentro un'altra: i pagamenti non partono (si fanno da Studio in una scheda)
  if (preview() || framed()) { toast(t('pv.pay')); return null; }
  // versione di prova (sottodominio di test, solo per il team): i pagamenti non partono
  if (CFG.prova) { toast(t('pv.test.pay')); return null; }
  let r;
  try { r = await fn('pay', { op: 'buy', item, lang: LANG, ui: 'elements' }, { auth: true }); }
  catch (e) { if (e.code !== 'no_inapp') throw e; r = await fn('pay', { op: 'buy', item, lang: LANG }, { auth: true }); }
  if (r.pending) return { pending: true, payUrl: /^https:\/\/(invoice|pay)\.stripe\.com\//.test(r.payUrl) ? r.payUrl : '' };
  if (r.changed) return { changed: true, plan: r.plan, credits: r.credits };
  if (r.url && /^https:\/\/(checkout\.stripe\.com|[a-z0-9-]+\.lemonsqueezy\.com)\//.test(r.url)) { location.href = r.url; return { redirect: true }; }
  const cs = String(r.clientSecret || ''), pk = String(r.pk || '');
  if (!/^cs_(live|test)_[A-Za-z0-9]+_secret_[A-Za-z0-9_%.~-]{8,512}$/.test(cs) || !/^pk_(live|test)_\w+$/.test(pk)) throw Object.assign(new Error('pay'), { code: 'pay' });
  const end = await paySheet(item, info, { cs, pk, test: !!r.test, mock: !!r.mock }, onPaid);
  if (!end.again) return end;
  // il foglio era scaduto (se n'è aperto un altro altrove): se ne fa uno nuovo, col passo nella cronologia di quello di prima
  try { return await payInPage(item, info, onPaid); } catch (e) { unhold(); throw e; }
}

// Indietro (il tasto o il gesto del telefono) chiude il foglio, non la pagina che c'è sotto: il foglio ha un passo suo nella cronologia
let held = false;
const hold = () => { held = true; if (!(history.state && history.state.nfpay)) try { history.pushState({ ...history.state, nfpay: 1 }, ''); } catch (e) { /* si torna indietro come prima */ } };
const unhold = () => { if (held && history.state && history.state.nfpay) history.back(); held = false; };

// l'abbonamento è nato altrove (un'altra scheda, il telefono) mentre qui il foglio era aperto e fermo: si chiude e si dice, perché pagandolo ne nascerebbe
// un secondo. say: la frase, per chi lo sa prima che si veda nell'account
let idle = null;
export const dropSheet = (say) => { if (idle) idle(say); };
on('data', () => dropSheet());
// un abbonamento si paga da un foglio solo, l'ultimo aperto: quelli rimasti nelle altre schede lo sanno da qui, senza aspettare che Stripe li rifiuti
const SHEET = 'nf.pl.sheet';

function paySheet(item, info, k, onPaid) {
  const u = user() || {}, plan = info.kind !== 'pack', was = subNow(), had = D.acct ? D.acct.balance : 0;
  const base = { lang: LANG, theme: 'dark', kind: info.kind || item.kind, name: info.name, det: info.det, price: info.price, full: info.full, months: info.months,
    period: item.period, plan: info.plan, email: u.email, app: 'studio', clip: !plan && !was ? '1' : '', test: k.test ? '1' : '', mock: k.mock ? '1' : '' };
  const src = PAY_PAGE + '#' + hashOf({ ...base, cs: k.cs, pk: k.pk, po: location.origin, embed: '1' });
  return new Promise((resolve, reject) => {
    // pp: può aver pagato e non lo si sa ancora (la finestra di PayPal aperta, la rete caduta a metà). run: il tentativo con PayPal in corso, così la risposta di uno annullato non fa niente
    let busy = false, paid = false, closed = false, polling = false, credited = false, pp = false, run = 0, pwin = null;
    const frame = el('iframe', { class: 'co-frame', src, title: t('pay.sheet'), allow: 'payment *', referrerpolicy: 'no-referrer' });
    const wait = el('div', { class: 'co-wait' }, el('span', { class: 'spin' }));
    const edge = el('span', { class: 'sr', tabindex: '0', 'aria-hidden': 'true' });   // Maiusc+Tab dal primo comando del foglio: si resta nel foglio, non si va dietro il velo
    edge.addEventListener('focus', () => frame.focus());
    const sheet = el('div', { class: 'co-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('pay.sheet') }, wait, edge, frame);
    const bgd = el('div', { class: 'co-bg' }, sheet);
    const send = (ev, data) => { try { frame.contentWindow.postMessage({ nf: 'pay', ev, ...(data || {}) }, location.origin); } catch (e) { /* niente */ } };
    const drop = (w) => { try { if (w) w.close(); } catch (e) { /* niente */ } };
    const close = (end, err) => {
      if (closed) return;
      closed = true;
      idle = null;
      removeEventListener('message', onMsg); removeEventListener('keydown', onKey, true); removeEventListener('popstate', onBack); removeEventListener('storage', onStore);
      bgd.classList.add('out'); setTimeout(() => bgd.remove(), 180);
      if (!$('.modal:not([hidden])')) document.documentElement.classList.remove('noscroll');
      if (!(end && end.again)) unhold();
      if (paid && !credited) toast(t('pay.got'));
      if (err) reject(err); else resolve(end || { paid, credited });
    };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); if (!busy) close(); } };   // mentre si paga Esc non chiude niente, nemmeno la finestra sotto
    const onBack = () => { if (busy) hold(); else close(); };
    const onStore = (e) => { if (e.key === SHEET && plan && !busy && !paid && !pp) send('old'); };
    const settled = () => { if (paid) return; paid = true; if (onPaid) onPaid(); };
    // dopo il pagamento si guarda l'account finché il server non conferma (al massimo 5 minuti), anche a foglio chiuso. Per un abbonamento conta che ci sia
    // quello nuovo, per una ricarica che arrivino i suoi crediti: il saldo intanto può cambiare per altro (una generazione che parte, o non riesce)
    const poll = () => {
      if (polling) return;
      polling = true;
      const t0 = Date.now();
      let last = had;
      const tick = async () => {
        if (credited || (closed && !paid && !pp)) return;
        await refresh();
        const now = D.acct ? D.acct.balance : last, up = now - last, sub = subNow();
        last = now;
        if (plan ? sub && sub !== was : up >= info.credits || (paid && up > 0)) {
          const got = plan ? Math.max(0, now - had) : up;
          credited = true;
          settled();
          drop(pwin);
          send('credited', { got, balance: now });
          if (closed) toast(plan ? t('pay.plan_on', { p: planLabel() }) : t('pay.plus', { n: nfmt(got) }));
          return;
        }
        if (Date.now() - t0 < 5 * 60 * 1000) setTimeout(tick, 2500); else polling = false;
      };
      setTimeout(tick, 1500);
    };
    // PayPal porta su un'altra pagina: si apre in una finestra a parte e il foglio aspetta. La finestra si apre subito, vuota (dopo l'attesa il browser la
    // bloccherebbe), poi si porta all'indirizzo vero. Se qualcosa non va lo dice il foglio, che sta sopra a tutto: un avviso della pagina non si vedrebbe
    async function openPaypal() {
      const my = ++run, w = window.open('', 'nfpaypal' + Date.now(), 'width=520,height=760');
      if (!w) { send('paypal_fail', { why: 'blocked' }); return; }
      pwin = w;
      let p = null, bad = null;
      try { p = await fn('pay', { op: 'buy', item, lang: LANG, ui: 'elements', method: 'paypal' }, { auth: true }); } catch (e) { bad = e; }
      if (my !== run || closed) { drop(w); return; }
      if (bad && (bad.auth || DEAD.includes(bad.code))) { drop(w); close(null, bad); return; }
      if (!p || !p.clientSecret) { drop(w); send('paypal_fail', { say: bad && bad.code ? paySay(bad) : '' }); return; }
      if (w.closed) { send('paypal_fail', { why: 'closed' }); return; }
      w.location.replace(PAY_PAGE + '#' + hashOf({ ...base, cs: p.clientSecret, pk: p.pk, method: 'paypal' }));
      pp = true; poll();
    }
    const onMsg = (e) => {
      if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data || e.data.nf !== 'pay') return;
      const ev = e.data.ev;
      if (ev === 'ready') { wait.remove(); if (!closed) frame.focus(); }   // chi usa la tastiera si trova già dentro il foglio
      else if (ev === 'busy') busy = !!e.data.on;
      else if (ev === 'close') close();
      else if (ev === 'again') close({ again: true });
      else if (ev === 'done') { settled(); poll(); }
      else if (ev === 'check') { pp = !!e.data.on; if (pp) poll(); }   // la rete è caduta mentre si pagava: può aver pagato, quindi si guarda l'account come con PayPal
      else if (ev === 'paypal') openPaypal();
      else if (ev === 'paypal_cancel') { run++; pp = false; drop(pwin); }
    };
    if (plan) idle = (say) => { if (busy || paid || pp || (!say && (!subNow() || subNow() === was))) return; close(); toast(say || t('pay.plan_on', { p: planLabel() })); };
    addEventListener('message', onMsg);
    addEventListener('keydown', onKey, true);
    addEventListener('popstate', onBack);
    addEventListener('storage', onStore);
    if (plan) try { localStorage.setItem(SHEET, String(Date.now())); } catch (e) { /* senza memoria lo dice Stripe */ }
    hold();
    bgd.addEventListener('click', (e) => { if (e.target === bgd && !busy) close(); });
    // la pagina di pagamento non risponde: lo si dice invece di restare sulla rotellina
    setTimeout(() => {
      if (!wait.isConnected || closed) return;
      wait.replaceChildren(el('b', { text: t('pay.fail') }), el('span', { text: t('pay.fail_d') }),
        el('button', { class: 'b-glass', type: 'button', onclick: () => close() }, t('a11y.close')));
    }, 20000);
    document.body.append(bgd);
    document.documentElement.classList.add('noscroll');
  });
}
