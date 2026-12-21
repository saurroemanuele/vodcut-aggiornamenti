// NoonFrame Studio · barra laterale e barra in alto: voce attiva, ricerca, striscia dell'offerta, menu dell'account, timer.
import { t, $, $$, el, nfmt, dfmt, eur, SEARCH, ICON, DISCORD, svg, reducedMotion, CFG, LANG } from './core.js';
import { D, bestOffer, planLabel, planOf, isPaid, refresh, upPlan, isTopPlan, offerForPlan, upsell, upBig } from './data.js';

let ACT = () => {};   // le azioni le decide app.js

export function initNav(act) {
  ACT = act;
  search();
  avatarPop();
  logoSpin();
}

// ------------------------------------------------------------ voce attiva (barra laterale e barra in basso), e lo strumento sotto Trasforma
export function setNav(id) {
  $$('[data-nav]').forEach((b) => {
    const on = !!id && b.dataset.nav.split(' ').includes(id);   // una voce può valere per più pagine ("foto audio")
    b.classList.toggle('on', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
}
export function setSub(tool) {
  $$('[data-sub]').forEach((b) => {
    const on = b.dataset.sub === tool;
    b.classList.toggle('on', on);
    if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
}
// i menu a tendina della vecchia barra non ci sono più: restano i nomi per app.js
export function closeMenus() { closeSearch(true); }
export function toggleMenu() {}

// ------------------------------------------------------------ ricerca (indice scritto nella pagina, niente server)
// Sempre a vista nella barra in alto; Ctrl K (Cmd K sul Mac) ci porta il cursore, Esc lo toglie.
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const MAC = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
let sel = 0, found = [];
function search() {
  const q = $('#q'), res = $('#srch-res'), k = $('.srch-k');
  if (!q || !res) return;
  if (k) k.textContent = MAC ? '⌘ K' : 'Ctrl K';
  const draw = () => {
    const v = norm(q.value.trim());
    found = (v ? SEARCH.filter((it) => norm(it.l + ' ' + it.k).includes(v)) : SEARCH).slice(0, 7);
    sel = 0;
    res.replaceChildren(...(found.length ? found.map((it, i) => el('button', {
      class: 'sr' + (i === 0 ? ' sel' : ''), type: 'button', role: 'option', id: 'sr-' + i, 'aria-selected': i === 0 ? 'true' : 'false',
      onmousedown: (e) => e.preventDefault(), onclick: () => go(it),
    }, el('span', { text: it.l }), el('small', { text: it.k }))) : [el('div', { class: 'sr-none', text: t('nav.no_results') })]));
    res.hidden = false;
    q.setAttribute('aria-expanded', 'true');
    if (found.length) q.setAttribute('aria-activedescendant', 'sr-0'); else q.removeAttribute('aria-activedescendant');
  };
  const mark = () => {
    $$('.sr', res).forEach((b, i) => { b.classList.toggle('sel', i === sel); b.setAttribute('aria-selected', i === sel ? 'true' : 'false'); });
    q.setAttribute('aria-activedescendant', 'sr-' + sel);
  };
  const go = (it) => {
    q.blur();
    closeSearch(true);
    if (it.h) location.href = it.h; else ACT(it.a);
  };
  q.addEventListener('input', draw);
  q.addEventListener('focus', draw);
  q.addEventListener('blur', () => setTimeout(() => closeSearch(false), 120));
  q.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!found.length) return;
      sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length;
      mark();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (found[sel]) go(found[sel]);
    } else if (e.key === 'Escape') {
      q.value = '';
      q.blur();
    }
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); openSearch(); }
  });
}
export function openSearch() {
  const q = $('#q');
  if (!q || !q.offsetParent) return;   // sul telefono la ricerca non c'è
  q.focus();
  q.select();
}
function closeSearch(force) {
  const q = $('#q'), res = $('#srch-res');
  if (!q || !res) return;
  if (!force && document.activeElement === q) return;   // ancora dentro: la chiude il blur
  res.hidden = true;
  q.setAttribute('aria-expanded', 'false');
  q.removeAttribute('aria-activedescendant');
  if (document.activeElement !== q) q.value = '';
}

// ------------------------------------------------------------ logo che gira al passaggio (come nel prototipo)
function logoSpin() {
  const a = $('.side .sb-brand');
  if (!a) return;
  a.addEventListener('mouseenter', () => {
    const s = $('svg', a);
    if (!s || s.__spin || reducedMotion()) return;
    s.__spin = s.animate([{ transform: 'rotate(0deg) scale(1)' }, { transform: 'rotate(130deg) scale(.8)', offset: 0.45 }, { transform: 'rotate(180deg) scale(1)' }],
      { duration: 950, easing: 'cubic-bezier(.2,.8,.2,1)' });
    s.__spin.onfinish = () => { s.__spin = null; };
  });
}

// ------------------------------------------------------------ menu dell'account (avatar in alto a destra)
// Col mouse si apre passandoci sopra e si chiude uscendo; il clic porta al tuo account.
// Senza mouse (tablet) o da tastiera il menu si apre col tocco o con Invio.
const canHover = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
let popT = 0;
function avatarPop() {
  const av = $('.top .avatar'), pop = $('#avpop');
  if (av && pop) {
    const later = () => { clearTimeout(popT); popT = setTimeout(closePop, 180); };
    av.addEventListener('mouseenter', () => { if (!canHover()) return; clearTimeout(popT); openPop(); });
    av.addEventListener('mouseleave', () => { if (canHover()) later(); });
    pop.addEventListener('mouseenter', () => clearTimeout(popT));
    pop.addEventListener('mouseleave', () => { if (canHover()) later(); });
    // i comandi chiudono il menu; il tasto (i) dei crediti e la scelta della lingua no
    pop.addEventListener('click', (e) => { if (e.target.closest('a, button') && !e.target.closest('[data-keep]')) closePop(); });
  }
  document.addEventListener('click', (e) => {
    const p = $('#avpop');
    if (p && !p.hidden && !e.target.closest('#avpop') && !e.target.closest('[data-act="avatar"]')) closePop();
  });
  document.addEventListener('keydown', (e) => {
    const p = $('#avpop');
    if (e.key === 'Escape' && p && !p.hidden) { closePop(); const b = $('.top .avatar'); b && b.focus(); }
  });
}
// clic sull'avatar: col mouse si va al tuo account (il menu è già aperto dal passaggio), altrimenti apre e chiude il menu
export function avatarClick(e) {
  if (canHover() && e && e.detail > 0) { closePop(); ACT('account'); return; }
  togglePop();
}
export function togglePop() {
  const pop = $('#avpop');
  if (!pop) return;
  if (!pop.hidden) { closePop(); return; }
  openPop();
}
function openPop() {
  const pop = $('#avpop');
  if (!pop || !D.user) return;
  clearTimeout(popT);
  if (!pop.hidden) return;
  closeMenus();
  fillPop(pop);
  pop.hidden = false;
  const b = $('.top .avatar');
  b && b.setAttribute('aria-expanded', 'true');
}
// Contenuto del menu, sullo schema di quello di Higgsfield: chi sei, crediti, ricarica, link.
// Aggiungi membri non esiste ancora: al clic avvisa che ci stiamo lavorando.
const DOTS = 34;
const BOLT = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 2 4 14h7l-1.5 8L19 10h-7z"/></svg>';
function fillPop(pop) {
  const u = D.user || {};
  const a = D.acct;
  const paid = isPaid();
  const L = CFG.links || {};
  const ic = (d, size) => el('span', { class: 'pi-ic', html: svg(d, size || 18) });
  const btn = (cls, act, ...kids) => el('button', { class: cls, type: 'button', role: 'menuitem', 'data-act': act }, ...kids);
  const item = (d, label, act, href, ext) => href
    ? el('a', { class: 'pi', href, role: 'menuitem', ...(ext ? { target: '_blank', rel: 'noopener' } : {}) }, d.startsWith('<') ? el('span', { class: 'pi-ic', html: d }) : ic(d), label)
    : btn('pi', act, ic(d), label);

  // chi sei e che piano hai: porta al tuo account
  const head = btn('pop-h', 'account',
    el('span', { class: 'pop-av' }, avIn(u)),
    el('span', { class: 'pop-who' }, el('b', { text: u.name || u.email || '' }),
      a ? el('small', { text: paid ? t('pop.plan', { p: planLabel() }) : t('pop.free') }) : null),
    ic(ICON.chevR, 16));
  const members = btn('pop-mem', 'soon', ic(ICON.plus, 16), t('pop.members'));

  // si vende anche a chi è abbonato: il piano sopra il tuo (senza piano: Pro) e le ricariche
  const up = a ? upPlan() : null;
  const upOff = up ? offerForPlan(up.id) : null;
  const card = el('div', { class: 'pop-card' },
    a ? credits(a, paid) : null,
    up ? btn('pop-row', 'up', el('span', { class: 'pi-ic bolt', html: BOLT }), el('span', { class: 'pr-t', text: t('nav.up', { p: up.name }) }),
      upOff ? el('span', { class: 'pop-pill', text: '−' + upOff.pct + '%' }) : ic(ICON.chevR, 16)) : null,
    btn('pop-row', 'topup', ic(ICON.coins), el('span', { class: 'pr-t', text: t('pop.topup') }), el('span', { class: 'pop-pill', text: t('pop.get') })));

  // lingua: l'elenco si apre qui sotto, e cambiando lingua resti nella stessa pagina (#account resta #account)
  const names = CFG.langNames || {};
  const langs = el('div', { class: 'pop-langs', hidden: true });
  for (const [l, path] of Object.entries(CFG.langs || {})) {
    langs.append(el('a', { class: 'pi', href: path + location.hash, hreflang: l, lang: l, role: 'menuitem', 'aria-current': l === LANG ? 'true' : null },
      el('span', { class: 'pi-ic' }), names[l] || l, l === LANG ? el('span', { class: 'pl-ok', html: svg(ICON.check, 15, 2.2) }) : null));
  }
  const langBtn = el('button', {
    class: 'pi pop-lang', type: 'button', role: 'menuitem', 'data-keep': true, 'aria-expanded': 'false',
    onclick: (e) => { const open = langs.hidden; langs.hidden = !open; e.currentTarget.setAttribute('aria-expanded', String(open)); },
  }, ic(ICON.globe), t('foot.lang'), el('span', { class: 'pl-cur' }, names[LANG] || LANG, ic(ICON.chevD, 14)));

  pop.replaceChildren(head, members, card,
    item(ICON.user, t('pop.profile'), 'account'),
    item(ICON.gear, t('pop.manage'), paid ? 'portal' : 'account'),
    item(ICON.mcp, t('acc.agents'), null, L.connect || '/collega.html'),
    item(ICON.help, t('pop.help'), null, L.help),
    item(DISCORD, t('pop.discord'), null, L.discord, true),
    langBtn, langs,
    el('div', { class: 'pop-sep', role: 'separator' }),
    item(ICON.out, t('acc.logout'), 'logout'));
}

// riquadro dei crediti: totale che ti resta e, con un piano, la barra a pallini dei crediti del mese
function credits(a, paid) {
  const p = planOf(a.plan);
  const per = paid && p && p.monthly ? p.monthly : 0;
  // il tasto (i) spiega cosa misura la barra e quando si rinnova
  let tip = t('pop.tip_free');
  if (per) {
    tip = t('pop.tip_bar', { n: nfmt(Math.max(0, a.monthly || 0)), m: nfmt(per) });
    if (a.nextGrant) tip += ' ' + t('tab.renew', { d: dfmt(a.nextGrant, { day: 'numeric', month: 'long' }) }) + '.';
    if (a.extra > 0) tip += ' ' + t('pop.tip_extra', { x: nfmt(a.extra) });
  }
  const lab = el('span', { class: 'pop-cl' }, t('tab.credits'),
    el('button', { class: 'pop-i', type: 'button', 'data-keep': true, 'aria-label': t('pop.info'), 'aria-describedby': 'pop-tip', html: svg(ICON.info, 15),
      onclick: (e) => e.currentTarget.parentNode.classList.toggle('on') }),
    el('span', { class: 'pop-tipb', id: 'pop-tip', role: 'tooltip', text: tip }));
  // "1.234 rimasti": il numero in evidenza, il resto della frase normale
  const [pre, post] = t('pop.left', { n: '\u0001' }).split('\u0001');
  const left = el('button', { class: 'pop-left', type: 'button', role: 'menuitem', 'data-act': 'topup' },
    pre || null, el('b', { text: nfmt(a.balance) }), post || null, el('span', { class: 'pi-ic', html: svg(ICON.chevR, 14) }));
  return el('div', { class: 'pop-cr' }, el('div', { class: 'pop-ct' }, lab, left), per ? dots(a.monthly, per) : null);
}
// barra a pallini: crediti del mese che restano (m) su quelli che il piano dà ogni mese (per)
export function dots(m, per, n = DOTS) {
  m = Math.max(0, m || 0);
  let on = Math.round(Math.min(1, m / per) * n);
  if (m > 0 && on === 0) on = 1;           // ne resta qualcuno: almeno un pallino acceso
  if (m < per && on === n) on = n - 1;     // non tutti: almeno uno spento
  const d = el('span', { class: 'pop-dots', 'aria-hidden': 'true' });
  for (let i = 0; i < n; i++) d.append(el('i', { class: i < on ? 'on' : null }));
  return d;
}
export function closePop() {
  clearTimeout(popT);
  const pop = $('#avpop');
  if (pop) pop.hidden = true;
  const b = $('.top .avatar');
  b && b.setAttribute('aria-expanded', 'false');
}

// cerchio con la foto (o le iniziali) dell'utente
export function avIn(u) {
  const x = el('span', { class: 'av-in' });
  fillAv(x, u);
  return x;
}
function fillAv(x, u) {
  x.textContent = '';
  x.style.backgroundImage = '';
  if (u && u.avatar) {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.onload = () => { x.style.backgroundImage = `url("${u.avatar}")`; x.textContent = ''; };
    img.src = u.avatar;
  }
  x.textContent = initials(u);
}
function initials(u) {
  const s = (u && (u.name || u.email)) || '';
  const p = s.replace(/@.*/, '').split(/[\s._-]+/).filter(Boolean);
  return ((p[0] || '')[0] || '').toUpperCase() + ((p[1] || '')[0] || '').toUpperCase();
}

// ------------------------------------------------------------ stato della barra dopo ogni aggiornamento dei dati
export function paintNav() {
  const u = D.user;
  $$('.avatar, .sb-av').forEach((b) => {
    const x = $('.av-in', b);
    const who = u ? [u.id, u.name, u.avatar].join('|') : '';
    if (x && u && x.dataset.who !== who) { x.dataset.who = who; fillAv(x, u); }
    if (!b.classList.contains('avatar')) return;
    // niente tooltip del browser (i crediti li mostra il menu): restano per chi usa il lettore di schermo
    b.setAttribute('aria-label', u && D.acct
      ? t('nav.account') + ' · ' + t('acc.credits_tip', { n: nfmt(D.acct.balance), p: isPaid() ? planLabel() : t('acc.free') })
      : t('nav.account'));
  });
  // in fondo alla barra laterale: nome e piano (il piano solo quando i dati sono arrivati)
  $$('[data-me="name"]').forEach((x) => { x.textContent = u ? u.name || u.email || '' : ''; });
  $$('[data-me="plan"]').forEach((x) => { x.textContent = u && D.acct ? (isPaid() ? planLabel() : t('pop.free')) : ''; });
  const pop = $('#avpop');
  if (!u) closePop();
  else if (pop && !pop.hidden) fillPop(pop);   // menu aperto mentre arrivano i dati: si aggiorna
}
export function setHomeView() {}

// ------------------------------------------------------------ striscia dell'offerta e timer
const STRIP_X = 'nf.studio.strip';
export function paintOffer() {
  const o = bestOffer();
  const root = document.documentElement;
  root.classList.toggle('has-offer', !!o);
  let closed = '';
  try { closed = sessionStorage.getItem(STRIP_X) || ''; } catch (e) { /* niente */ }
  root.classList.toggle('has-strip', !!o && closed !== o.id);
  if (o) {
    const kick = '−' + o.pct + '%';
    $$('[data-o="kick"]').forEach((x) => { x.textContent = kick; });
    const all = D.offers.filter((x) => x.kind === 'plan').length > 1;
    $$('[data-o="l2"]').forEach((x) => { x.textContent = t(all ? 'offer.all' : 'offer.first'); });
    $$('[data-o="promo"]').forEach((x) => { x.textContent = t('promo.l2', { n: o.pct }); });
  } else {
    $$('[data-o="kick"],[data-o="pro"],[data-o="l2"],[data-o="promo"]').forEach((x) => { x.textContent = ''; });
  }
  // anche chi è abbonato vede la proposta: il piano sopra il suo (crediti al mese di oggi → di domani, ×2,5),
  // o la ricarica che conviene se ha già il più grande. Stessa forza dell'offerta per chi non paga.
  const paid = isPaid(), up = upPlan(), top = isTopPlan(), u = upsell(), big = upBig(u);
  root.classList.toggle('has-up', !!u);
  $$('[data-o="up-row"]').forEach((x) => x.replaceChildren(...upRow(u)));
  $$('[data-o="promo-up"]').forEach((x) => { x.textContent = !big ? '' : u.kind === 'plan' ? t('promo.l2_up', { x: big }) : t('promo.l2_pack', { n: big }); });
  $$('[data-o="promo-cta"]').forEach((x) => {
    x.textContent = o ? t('promo.cta', { n: o.pct }) : !paid ? t('promo.plans') : up ? t('nav.up', { p: up.name }) : t('pop.topup');
    x.dataset.act = !paid ? 'plans' : up ? 'up' : 'topup';
    if (u && u.kind === 'pack') x.dataset.pick = u.id; else delete x.dataset.pick;
  });
  $$('[data-o="promo-sub"]').forEach((x) => {
    x.textContent = !paid ? t('promo.sub') : up ? t(u && u.to ? 'promo.sub_up2' : 'promo.sub_up', { p: up.name })
      : u ? t('promo.sub_pack', { price: eur(u.price) }) : t('promo.sub_top');
  });
  // tasto in alto: Passa a Pro, Passa a Ultimate per chi ha Pro, Ricarica crediti per chi ha già il piano più grande
  $$('[data-o="pro-l"]').forEach((x) => { x.textContent = top ? t('pop.topup') : up && up.id !== 'pro' ? t('nav.up', { p: up.name }) : t('nav.pro'); });
  // lo sconto accanto è quello del piano scritto sul tasto (non il più forte di tutti)
  const upOff = up ? offerForPlan(up.id) : null;
  $$('[data-o="pro"]').forEach((x) => { x.textContent = upOff ? '−' + upOff.pct + '%' : ''; });
  startTimers(o && o.endsAt ? new Date(o.endsAt).getTime() : 0);
}
// riga sopra il titolo per chi ha un piano: "Crediti al mese  3.200 → 8.000", oppure "Hai Ultimate"
function upRow(u) {
  if (!u) return [];
  if (u.kind === 'pack') return [el('span', { class: 'chip-pk', text: t('up.top', { p: planLabel() }) })];
  if (!u.to || !u.from) return [];
  const tiles = nfmt(u.to).split('').map((c) => (/\d/.test(c) ? el('b', { text: c }) : el('i', { text: c })));
  return [el('span', { class: 'chip-pk', text: t('up.month') }),
    el('span', { class: 'pb-was', text: nfmt(u.from) }),
    el('span', { class: 'pb-arr', 'aria-hidden': 'true', html: svg(ICON.chevR, 14, 2.6) }),
    el('span', { class: 'flip up', 'aria-label': nfmt(u.to) }, ...tiles)];
}
export function closeStrip() {
  const o = bestOffer();
  try { if (o) sessionStorage.setItem(STRIP_X, o.id); } catch (e) { /* niente */ }
  document.documentElement.classList.remove('has-strip');
}

let timerEnd = 0, timerT = 0, last = '';
function startTimers(end) {
  timerEnd = end;
  clearInterval(timerT);
  last = '';
  $$('[data-timer]').forEach((x) => { x.textContent = ''; });
  if (!end) return;
  tick();
  timerT = setInterval(tick, 1000);
}
function parts() {
  const left = Math.max(0, Math.floor((timerEnd - Date.now()) / 1000));
  return { d: Math.floor(left / 86400), h: Math.floor((left % 86400) / 3600), m: Math.floor((left % 3600) / 60), s: left % 60, left };
}
const p2 = (n) => String(n).padStart(2, '0');
function tick() {
  if (document.hidden) return;
  const p = parts();
  if (!p.left) { clearInterval(timerT); setTimeout(refresh, 1500); }
  // con almeno un giorno: giorni, ore, minuti; sotto il giorno: ore, minuti, secondi
  const segs = p.d ? [[p.d, 'd'], [p2(p.h), 'h'], [p2(p.m), 'm']] : [[p2(p.h), 'h'], [p2(p.m), 'm'], [p2(p.s), 's']];
  const key = segs.map((s) => s[0]).join(':');
  if (key === last) return;
  const prev = last.split(':');
  last = key;
  $$('[data-timer]').forEach((box) => drawTimer(box, box.dataset.timer, segs, prev));
}
function drawTimer(box, kind, segs, prev) {
  if (kind === 'units') {
    box.replaceChildren(...segs.map(([v, u]) => el('span', { class: 'tu' }, el('b', { text: String(v) }), el('i', { text: t('js.u.' + u) }))));
    return;
  }
  // flip (riquadro dell'offerta) e clock (linguetta): una cifra per tessera, le tessere che cambiano girano
  const kids = [];
  segs.forEach(([v, u], i) => {
    const digits = String(v).split('');
    const was = String(prev[i] || '').padStart(digits.length, ' ').split('');
    digits.forEach((dg, j) => kids.push(el('b', { class: was[j] !== dg && prev.length > 1 && !reducedMotion() ? 'tick' : null, text: dg })));
    if (segs[0][1] === 'd') kids.push(el('i', { class: 'u', text: t('js.u.' + u) }));
    else if (i < segs.length - 1) kids.push(el('i', { text: ':' }));
  });
  box.replaceChildren(...kids);
}
