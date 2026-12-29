// NoonFrame Studio · l'area di chi è già nel programma Creator: al posto della pagina che invita a candidarsi trova il suo link, i suoi numeri,
// dove vuole essere pagato e gli ultimi movimenti. Tutto da public.aff_me e public.aff_payout_set: di chi ha comprato non arriva mai niente.
// Finché la risposta non c'è la pagina resta quella di tutti (coperta per un attimo, così non cambia sotto gli occhi).
import { t, $, eur, nfmt, dfmt, CFG, LOCALE, toast } from './core.js';
import { esc, ic } from './ui.js';
import { rpc, signedIn, user } from './session.js';

const HOST = 'https://noonframe.com/?via=';
const perc = (n) => new Intl.NumberFormat(LOCALE, { style: 'percent', maximumFractionDigits: 2 }).format(n / 100).replace('\u202f', '\u00a0');
let me = null, who = '', state = '', since = 0;   // state: '' da chiedere, 'wait', 'ok', 'err' (la prossima apertura riprova)
let edit = false, kind = 'paypal', val = {}, err = {}, fail = '', busy = false;

export const mine = () => (signedIn() && user() && who === user().id ? me : null);
export const asking = () => signedIn() && state === 'wait' && Date.now() - since < 900;   // con la rete lenta la pagina si vede comunque
// una richiesta per account; done(true) = è un creator e la pagina va ridisegnata
export async function load(done) {
  const u = signedIn() ? user() : null, id = u ? u.id : '';
  if (id !== who) { me = null; who = id; state = ''; edit = false; val = {}; err = {}; fail = ''; }
  if (!id || state === 'wait' || state === 'ok') return;
  state = 'wait'; since = Date.now();
  let r = null;
  try { r = await rpc('aff_me'); if (who === id) state = 'ok'; } catch (e) { if (who === id) state = e.missing ? 'ok' : 'err'; }
  if (who !== id) return;
  me = r && r.code ? r : null;
  done(!!me);
}
// i numeri si rileggono ogni volta che si torna sulla pagina, senza coprirla
export async function refresh() {
  const id = who;
  if (!mine() || edit || busy) return;
  try { const r = await rpc('aff_me'); if (who === id && !edit && !busy && r && r.code) { me = r; paint(); } } catch (e) { /* restano quelli di prima */ }
}

const money = (c) => eur((Number(c) || 0) / 100);
const link = () => HOST + me.code.toLowerCase();
const num = (k, v, cls = '') => `<div class="crm-n ${cls}"><dt>${esc(t('cr.m.' + k))}</dt><dd class="num">${esc(v)}</dd></div>`;
const MIN = () => new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format((me.min_cents || 0) / 100);

export function areaC() {
  return `<section class="crm-top"><div class="crm-l"><h2>${esc(t('cr.m.t'))}</h2>
        <p class="crm-u">${esc(link().replace('https://', ''))}</p>
        <p class="crm-r">${esc(t('cr.m.rule', { pct: perc(me.pct), months: me.months, disc: perc(me.disc) }))}</p></div>
      <div class="crm-a"><button type="button" class="crp-go" data-crm="link">${ic('copy', 17, 1.9)}${esc(t('cr.m.copy'))}</button><button type="button" class="btn lg crm-c" data-crm="code">${esc(t('cr.m.code'))} <b>${esc(me.code)}</b></button></div>
      ${me.active ? '' : `<p class="crm-off">${esc(t('cr.m.off'))} <a href="mailto:business@noonframe.com">business@noonframe.com</a></p>`}</section>
    <section class="crm-nums" id="crm-n">${numsHtml()}</section>
    <section class="crm-2"><div class="crm-b"><h3>${esc(t('cr.m.pay.t'))}</h3><p class="crm-s">${esc(t('cr.m.pay.p', { min: MIN() }))}</p><div id="crm-p">${payHtml()}</div>
        <a class="crm-rl" href="${esc(CFG.links.terms)}#creator" target="_blank" rel="noopener">${esc(t('cr.m.rules'))}</a></div>
      <div class="crm-b"><h3>${esc(t('cr.m.mv.t'))}</h3><div id="crm-m">${movesHtml()}</div></div></section>`;
}
const numsHtml = () => `<dl class="crm-ns">${num('clicks', nfmt(me.clicks))}${num('signups', nfmt(me.signups))}${num('subs', nfmt(me.subs))}</dl>
    <dl class="crm-ns eu">${num('due', money(me.due_cents), me.due_cents > 0 ? 'on' : '')}${num('wait', money(me.waiting_cents))}${num('paid', money(me.paid_cents))}</dl>`;
function movesHtml() {
  const day = (d) => dfmt(d + 'T12:00:00', { day: 'numeric', month: 'short' });
  const st = (m) => (m.state === 'paid' ? t('cr.m.mv.paid') : m.state === 'wait' ? t('cr.m.mv.wait', { d: day(m.from) }) : t('cr.m.mv.due'));
  if (!me.moves.length) return `<p class="crm-0">${esc(t('cr.m.mv.0'))}</p>`;
  return `<ul class="crm-mv">${me.moves.map((m) => `<li><span><b>${esc(t(m.back ? 'cr.m.mv.back' : 'cr.m.mv.sub'))}</b><small>${esc(day(m.on))} · ${esc(st(m))}</small></span><span class="num${m.back ? ' neg' : ''}">${esc(money(m.cents))}</span></li>`).join('')}</ul>`;
}
const field = (k, label, more) => `<div class="crf-f${err[k] ? ' bad' : ''}"><label class="crf-l" for="crm-${k}">${esc(label)}</label><input class="crf-in" id="crm-${k}" data-crmf="${k}" value="${esc(val[k] || '')}" ${more}${err[k] ? ` aria-invalid="true" aria-describedby="crm-e-${k}"` : ''}><p class="crf-e" id="crm-e-${k}"${err[k] ? '' : ' hidden'}>${esc(err[k] || '')}</p></div>`;
function payHtml() {
  if (me.payout && !edit) return `<div class="crm-w"><b>${esc(me.payout.text)}</b><button type="button" class="btn" data-crm="edit">${esc(t('cl2.change'))}</button></div>`;
  const tab = (k, l) => `<button type="button" data-crm="kind" data-v="${k}" aria-pressed="${kind === k}">${l}</button>`;
  return `<form class="crf crm-f" novalidate autocomplete="off"${busy ? ' aria-busy="true"' : ''}><div class="crm-k" role="group" aria-label="${esc(t('cr.m.pay.t'))}">${tab('paypal', 'PayPal')}${tab('iban', 'IBAN')}</div>
      ${kind === 'paypal' ? field('paypal', t('cr.m.pp'), 'type="email" inputmode="email" autocapitalize="none" spellcheck="false" maxlength="200"')
        : field('holder', t('cr.m.holder'), 'type="text" autocomplete="name" maxlength="100"') + field('iban', 'IBAN', 'type="text" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="48"')}
      <div class="crm-fa"><button type="submit" class="btn pri lg"${busy ? ' aria-disabled="true"' : ''}>${esc(t('prof.save'))}</button>${me.payout ? `<button type="button" class="btn lg" data-crm="no">${esc(t('prof.cancel'))}</button>` : ''}<p class="crf-m" role="status">${esc(fail)}</p></div></form>`;
}
function paint() {
  const a = $('#crm-n'), b = $('#crm-p'), c = $('#crm-m');
  if (!a || !b || !c || !me) return;
  a.innerHTML = numsHtml(); b.innerHTML = payHtml(); c.innerHTML = movesHtml();
}
const paintPay = (focus) => { const b = $('#crm-p'); if (!b) return; b.innerHTML = payHtml(); const f = focus && $(focus, b); if (f) f.focus({ preventScroll: true }); };

async function copy(s) { try { await navigator.clipboard.writeText(s); toast(t('s.copied')); } catch (e) { prompt('', s); } }
// gli stessi controlli del database: IBAN con la cifra di controllo, così un numero sbagliato si vede subito
function ibanOk(s) {
  const v = String(s || '').toUpperCase().replace(/[\s-]/g, '');
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(v) || (v.startsWith('IT') && v.length !== 27)) return false;
  let r = 0;
  for (const c of v.slice(4) + v.slice(0, 4)) { const d = /\d/.test(c) ? c : String(c.charCodeAt(0) - 55); r = Number(String(r) + d) % 97; }
  return r === 1;
}
const MAIL = /^[^@\s,;:<>()"\\]+@(?:[^@\s.,;:<>()"\\]+\.)+[^@\s.,;:<>()"\\]{2,}$/;
async function save() {
  if (busy) return;
  err = {}; fail = '';
  if (kind === 'paypal') { if (!MAIL.test(String(val.paypal || '').trim())) err.paypal = t('cr.e.email'); } else {
    if (!/^[^<>{}@]{2,100}$/.test(String(val.holder || '').trim())) err.holder = t('cr.m.e.holder');
    if (!ibanOk(val.iban)) err.iban = t('cr.m.e.iban');
  }
  if (Object.keys(err).length) { paintPay('[aria-invalid]'); return; }
  busy = true; paintPay();
  try {
    const r = await rpc('aff_payout_set', { p: kind === 'paypal' ? { kind, to: val.paypal } : { kind, to: val.iban, holder: val.holder } });
    if (!r || !r.code) throw new Error('net');
    me = r; edit = false; val = {}; busy = false;
    paint(); toast(t('cr.m.saved'));
    const b = $('[data-crm="edit"]'); if (b) b.focus({ preventScroll: true });
  } catch (e) {
    busy = false;
    const c = (/\bap_([a-z]+)\b/.exec(e.msg || '') || [])[1] || '';
    if (c === 'paypal') err.paypal = t('cr.e.email'); else if (c === 'iban' || c === 'holder') err[c] = t('cr.m.e.' + c); else fail = t(c === 'rate' ? 'cr.m.e.rate' : 'cr.m.e.net');
    paintPay(Object.keys(err).length ? '[aria-invalid]' : '[type="submit"]');
  }
}
// ascoltatori sulla pagina: se ne vanno con lei
export function wire(root) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-crm]');
    if (!b) return;
    const { crm, v } = b.dataset;
    if (crm === 'link') copy(link());
    else if (crm === 'code') copy(me.code);
    else if (crm === 'edit') { edit = true; kind = me.payout.kind; val = {}; err = {}; fail = ''; paintPay('input'); }
    else if (crm === 'no') { edit = false; val = {}; err = {}; fail = ''; paintPay('[data-crm="edit"]'); }
    else if (crm === 'kind' && !busy && v !== kind) { kind = v; err = {}; fail = ''; paintPay(`[data-v="${v}"]`); }
  });
  root.addEventListener('input', (e) => {
    const k = e.target.dataset.crmf;
    if (!k) return;
    val[k] = e.target.value;
    if (err[k]) { delete err[k]; const f = e.target.closest('.crf-f'); f.classList.remove('bad'); $('.crf-e', f).hidden = true; e.target.removeAttribute('aria-invalid'); }
  });
  root.addEventListener('submit', (e) => { if (e.target.closest('.crm-f')) { e.preventDefault(); e.stopPropagation(); save(); } }, true);
}
