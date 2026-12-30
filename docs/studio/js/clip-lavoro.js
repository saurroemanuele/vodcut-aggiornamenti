// NoonFrame Studio · Clipping, un progetto (#clip/<lavoro>): prima l'avanzamento vero, poi le clip pronte. Da qui si scaricano, si cambia il template a
// tutte (con l'anteprima su ogni clip), si rifà il video o si elimina.
import { t, $, nfmt, toast } from './core.js';
import { esc, ic, RM, phone, tabbed } from './ui.js';
import { signedIn } from './session.js';
import { openAuth, openPlans } from './modals.js';
import { dd } from './kit.js';
import * as K from './clip-core.js';
import * as W from './clip-parete.js';
import * as Z from './clip-pezzi.js';

const { C } = K, { put, API } = Z;
let id = '', tpl = '';            // tpl: template scelto per tutte ('' = non si sta cambiando, '-' = ancora nessuno)
let err = '', poor = false, busy = false;       // errore e attesa di «Applica»; poor: mancano i crediti, e la riga se ne va quando arrivano
let old = '';                     // l'ultima modifica non riuscita già letta su questo progetto
const FROM = {};                  // versioni delle clip quando è partito il cambio per tutte: quelle salite sono già rifatte
export const allFrom = (x) => !!FROM[x];                       // il cambio per tutte l'ha fatto partire questa scheda
export const settled = (x, n) => { if (!n) delete FROM[x]; };
const job = () => K.jobOf(id), cover = (j) => K.wide(K.coverOf(j)), real = (j) => K.stillOf(j.url, K.coverOf(j));
const noTitle = (c) => !c.hook && c.left != null && c.left < 3;      // tolto dalla persona: resta tolto anche con un altro stile
const clipOwn = (j, c) => ({ img: c.base, flat: true, kind: K.kindOf(j, c), auto: c.auto, ...K.marks(c), hook: c.hook, title: K.typedOf(c) || noTitle(c) ? '' : c.name, kw: c.kw });
// come usciranno le clip di questo lavoro: un fotogramma del video (o una nostra immagine) col suo formato e il suo stile
function sceneFor(j) {
  const cov = real(j), look = j.look || K.seenLook('auto');
  return { ...W.sceneOf(look.id === 'mio' ? 'auto' : look.id, cov ? { img: cov, title: j.title, kind: '' } : null, j.mode || 'auto'), look };
}
// lo stile in piccolo accanto al nome: sopra un fotogramma della clip migliore, se c'è
const miniScene = (j) => { const c = K.isOk(j) && best(); return c && c.base ? W.clipScene(K.projLook(j), clipOwn(j, c)) : sceneFor(j); };
const best = () => { const j = job(), l = j ? K.sorted(j).filter((c) => !c.locked) : []; return l.find((c) => c.base) || l[0] || null; };

// ------------------------------------------------------------ che pagina è
function state() {
  if (!signedIn()) return 'guest';
  const j = job();
  if (!j) return C.miss[id] ? 'gone' : C.jobErr[id] ? 'err' : 'load';
  return K.isRun(j) ? 'run' : K.isOk(j) ? 'ok' : 'end';
}
// la pagina di una clip usa lo stesso stato e gli stessi messaggi
export const use = (x) => { id = x; return state(); };
export const boxHtml = () => endHtml(state());
// niente progetto da mostrare (non sei entrato, non c'è più, non si legge): resta solo il messaggio, a tutta pagina
const solo = (s) => ['guest', 'gone', 'err'].includes(s);
export const alone = (s) => { if (solo(s)) document.body.dataset.cpw = '1'; else delete document.body.dataset.cpw; };
// quello che hanno adesso le clip, segnato quando si apre la scelta del template
const inUse = (j) => K.tplOf(K.projLook(j)) || '';
const canAll = () => { const j = job(); return state() === 'ok' && K.can('edit_all') && K.editable(j) && j.clips.some((c) => !c.locked); };

// ------------------------------------------------------------ a sinistra: il progetto, oppure la scelta del template per tutte
// mentre si carica: gli stessi posti, in grigio
const WAIT = `<div class="ps cp-p2" aria-hidden="true"><div class="pl">&nbsp;</div><div class="cp-tr sk"></div></div><div class="ps cp-p3" aria-hidden="true"><div class="cp-dl">${'<div class="cp-wk"><span class="sk"></span></div>'.repeat(4)}</div></div>`;
function left() {
  if (tpl) return `<div class="ps"><div class="cp-pick" id="cppk">${W.cards(W.allIds(), { src: 'r', own: best() ? clipOwn(job(), best()) : null, cur: tpl === '-' ? inUse(job()) : tpl, still: true, act: 'cp-all', mode: 'auto' })}</div></div>`;
  const j = job();
  return `<div class="ps cp-p1"><div class="pl"><span class="cp-k">${esc(t('cl2.video'))}</span></div><div id="cpv">${videoHtml()}</div></div><div id="cpi">${j ? infoHtml(j) : WAIT}</div>`;
}
function videoHtml() {
  const j = job();
  if (!j) return '<div class="cp-vb full sk"></div>';
  return Z.videoBlock({ img: cover(j) || K.picOf(j), platform: j.platform, title: '', meta:      // il titolo è in testa al pannello
    [K.PLAT[j.platform], j.duration ? K.durTxt(j.duration) : ''].filter(Boolean).map(esc).join(' · ') });
}
function infoHtml(j) {
  const look = K.projLook(j), name = K.lookName(look), all = running(j);
  const ui = look ? W.sample('m:look', miniScene(j)) : '';
  const row = name ? `<div class="ps cp-p2"><div class="pl"><span class="cp-k">${esc(t('cl2.tpl'))}</span></div><div class="cp-tr"><span class="cp-trm">${ui}</span><b>${esc(name)}</b>${K.can('edit_all') && K.isOk(j) ? `<button type="button" class="btn" id="cprs" ${allBtn(j)} aria-label="${esc(t(all ? 'cl.cancel' : 'cl2.tpl.chg'))}">${Z.either(esc(t('cl2.change')), esc(t('cl.cancel')), all)}</button>` : ''}</div></div>` : '';
  const rows = [...(j.mode ? [[t('cl2.fmt'), Z.modeName(j.mode)]] : []), ...(j.lang ? [[t('cl2.lang'), Z.langName(j.lang)]] : []),
    ...(j.credits ? [[t('tab.credits'), j.refunded ? t('cl2.back') : nfmt(j.credits)]] : [])];
  // gli altri progetti, per passare da uno all'altro
  const rest = C.jobs.filter((x) => x.id !== id).slice(0, 5);
  const list = rest.length ? `<div class="ps cp-p6"><div class="pl"><span class="cp-k">${esc(t('cl2.others'))}</span></div><div class="cp-ol">${rest.map((x) => { const p = K.small(K.coverOf(x)) || K.picOf(x); return `<a class="cp-o" href="#clip/${x.id}"><span class="cp-om">${K.platLogo(x.platform, 15)}${p ? `<img src="${esc(p)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}</span><span><b>${esc(x.title || t('cl.untitled'))}</b><small>${esc(Z.stateOf(x))}</small></span></a>`; }).join('')}</div></div>` : '';
  return `${row}<div class="ps cp-p3"><dl class="cp-dl">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div>${list}`;
}

// il template si sta cambiando a tutte: lo stesso pulsante che l'ha fatto partire adesso lo ferma (le clip già rifatte restano, i crediti delle altre tornano)
const running = (j) => !!(j.editing && !j.editing.n && K.canStop());
const allBtn = (j) => (running(j) ? `data-act="cp-stop" ${C.stopping === id ? 'disabled' : ''}` : `data-act="cp-restyle" ${canAll() && !j.editing && !tpl ? '' : 'disabled'}`);

// ------------------------------------------------------------ il piede: «Nuovo video», oppure quanto costa cambiare il template
function foot() {
  const j = job();
  if (!tpl || !j) return Z.mainBtn('cp-new', t('cl2.new'), false, false, ic('plus', 16, 2), ' alt');
  const n = redo().length, cost = n ? K.allPrice(j, K.lookToSend(tpl)) : 0;
  if (poor && !K.gap(cost)) { err = ''; poor = false; }
  const say = err || (tpl === '-' ? '' : !n ? t('cl2.all.same') : cost ? Z.priceTxt(cost) : t('cl2.all.free'));
  return `<span class="cp-fr1"><span class="meta${err ? ' need err' : ''}" ${err ? 'role="alert"' : ''}>${esc(say)}&nbsp;</span><button type="button" class="cp-lk" data-act="cp-undo" ${tpl === '-' || busy ? 'disabled' : ''}>${esc(t('cl.cancel'))}</button></span>${applyBtn(n)}`;
}
// le clip che cambiano davvero col template scelto
const redo = () => { const j = job(); return j && tpl && tpl !== '-' ? K.toRedo(j, K.lookToSend(tpl)) : []; };
const applyBtn = (n) => Z.mainBtn('cp-apply', n > 1 ? t('cl2.apply', { n }) : t(n ? 'cl2.apply1' : 'cl2.apply0'), busy || !n, busy);
// scaricarle: tutte, oppure quante se ne possono. Mentre se ne rifà una uscirebbe quella di prima, quindi è spento
const free = (j) => j.clips.filter((c) => !c.locked);
const dlTxt = (j) => { const n = j ? free(j).length : 0; return !j || (n > 1 && n === j.clips.length) ? t('cl.dlall') : n > 1 ? t('cl2.dl.n', { n }) : t('cl.v.dl'); };
const dlOff = (j) => !j || !j.at || !!j.editing || !free(j).some((c) => c.video);
const shut = (j) => !!j && j.clips.some((c) => c.locked);
// telefono: lo scarico resta fermo in basso; con le clip chiuse accanto c'è come aprirle
function bar() {
  const j = job();
  if (tpl || !['ok', 'load'].includes(state())) return '';                // il foglio col template ha il suo pulsante
  const b = Z.mainBtn('cp-dlall', dlTxt(j), dlOff(j), false, ic('down', 16, 2), shut(j) ? ' alt' : '');
  return shut(j) ? `<span class="cp-b2">${b}${Z.mainBtn('cp-lock', t('cl.pw.all'))}</span>` : b;
}

// ------------------------------------------------------------ a destra
function right() { return `<div class="cp" id="cpr"><div id="cpjh"></div><div id="cpjb"></div></div>`; }
// la testata. Sul computer il titolo del video, la freccia e il template stanno già nel pannello accanto: qui quante clip sono e cosa farci.
// Sul telefono il pannello viene dopo le clip, quindi c'è tutto
const waitHead = () => `<header class="cp-dh wait">${phone() ? Z.up() : ''}<div class="cp-dt"><h2 class="d"><span class="sk"></span><span class="sk"></span></h2><p><span class="sk"></span></p></div></header>`;
function headHtml(j) {
  const s = state(), tel = phone(), n = j.clips.length, e = j.editing && !j.editing.n ? j.editing : null, bad = !!j.editErr && !j.editErr.n && !j.editing && (!j.editErr.at || j.editErr.at !== old);
  if (bad) K.sawErr(j);
  const gone = n - free(j).length, more = gone ? t(gone === 1 ? 'cl2.shut1' : 'cl2.shut', { n: gone }) : K.delTxt(j);
  const sub = e ? t('cl2.all.run', { a: e.done || 0, b: e.total || n }) : bad ? K.badTxt(j) : (s === 'run' ? [K.PLAT[j.platform], j.duration ? K.durTxt(j.duration) : ''] : [tel ? Z.clipsN(n) : '', more]).filter(Boolean).join(' · ');
  if (s === 'run' && !tel) return '';
  const lk = shut(j), all = running(j);
  const acts = `${K.can('edit_all') && (tel || !K.lookName(K.projLook(j))) ? `<button type="button" class="btn" id="cprt" ${allBtn(j)}>${Z.either(ic('pen', 15) + esc(t('cl2.tpl.chg')), ic('x', 15, 2) + esc(t('cl.cancel')), all)}</button>` : ''}<button type="button" class="btn${tpl || lk ? '' : ' pri'}" data-act="cp-dlall" ${dlOff(j) ? 'disabled' : ''}>${ic('down', 16, 2)}${esc(dlTxt(j))}</button>${lk ? `<button type="button" class="btn${tpl ? '' : ' pri'}" data-act="cp-lock">${esc(t('cl.pw.all'))}</button>` : ''}${moreBtn()}`;
  const box = s === 'ok' ? `<div class="cp-da">${acts}</div>` : '', txt = `<div class="cp-dt"><h2 class="d">${esc(tel ? j.title || t('cl.untitled') : Z.clipsN(n))}</h2><p${bad ? ' class="bad" role="status"' : ''}>${e ? '<span class="cl-sp" aria-hidden="true"></span>' : ''}${esc(sub)}</p></div>`;
  return `<header class="cp-dh">${tel ? Z.up() + box + txt : txt + box}</header>`;
}

// avanzamento: la copertina grande con percentuale e tempo che manca, accanto come usciranno le clip, sotto le fasi
function runHtml(j) {
  const pct = Math.round(j.progress * 100), si = K.stageOf(j), cov = cover(j);
  const steps = K.STEPS.map((s, i) => `<li data-s="${i < si ? 'done' : i === si ? 'now' : 'next'}" ${i === si ? 'aria-current="step"' : ''}><span class="cp-si" aria-hidden="true">${i < si ? ic('check', 12, 2.8) : ''}</span><span${i === si ? ' id="cpph"' : ''}>${esc(i === si ? Z.phaseOf(j, ' ') : t('cl.step.' + (s === 'dl' && j.platform === 'file' ? 'file' : s)))}</span></li>`).join('');
  return `<div class="cp-run"><div class="cp-rc" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${esc(t('cl.run.t'))}">${cov ? `<img class="cp-i" src="${esc(cov)}" alt="" referrerpolicy="no-referrer">` : `<span class="cp-vb0" aria-hidden="true">${K.platLogo(j.platform, 60)}</span>`}<span class="cp-jv" aria-hidden="true"></span>
      <span class="cp-rt"><b class="d num"><span id="cppc">${pct}</span>%</b><span id="cpeta">${esc(Z.etaTxt(j.eta))}</span></span><i class="cp-vp" id="cpbar" style="--p:${Math.max(1, pct)}%"></i></div>
    <div class="cp-rv" aria-hidden="true">${W.frame('q:run', sceneFor(j), 'film')}</div></div>
    <section class="hbox cp-rs"><ol class="cp-steps">${steps}</ol><div class="cp-rf"><p>${esc(C.fails > 1 ? t('cl2.poll.bad') : t('cl.run.mail'))}</p><button type="button" class="btn" data-act="cp-cancel" ${C.cancelling === id ? 'disabled' : ''}>${esc(t('cl.cancel'))}</button></div></section>`;
}
// la copertina non si ridisegna: cambiano il numero, la fase e il filo
let runKey = '';
const runSig = (j) => [j.id, K.stageOf(j), j.status === 'queued', cover(j), real(j), C.cancelling === id, C.fails > 1, K.can('look')].join('|');
function tick(j) {
  const pct = Math.round(j.progress * 100), n = $('#cppc');
  if (!n) return;
  n.textContent = String(pct);
  $('#cpph').textContent = Z.phaseOf(j, ' ');
  $('#cpbar').style.setProperty('--p', Math.max(1, pct) + '%');
  $('#cpeta').textContent = Z.etaTxt(j.eta);
  const r = $('.cp-rc'); if (r) r.setAttribute('aria-valuenow', String(pct));
}

// non riuscito, annullato, scaduto, sparito
function endHtml(s) {
  const j = job();
  const say = (h, p, btns, img) => `<div class="cp-rc cp-bad">${img ? `<img class="cp-i" src="${esc(img)}" alt="" referrerpolicy="no-referrer">` : W.strip()}<span class="cp-jv" aria-hidden="true"></span><div class="cp-bt"><h2 class="d">${esc(h)}</h2>${p.filter(Boolean).map((x) => `<p>${esc(x)}</p>`).join('')}<div class="cp-da">${btns}</div></div></div>`;
  if (s === 'guest') return say(t('cl2.guest.t'), [], `<button type="button" class="btn pri lg" data-act="cp-in">${esc(t('nav.login'))}</button>`);
  if (s === 'gone') return say(t('cl2.gone.t'), [t('cl2.gone.s')], `<button type="button" class="btn pri lg" data-act="cp-new">${esc(t('cl2.new'))}</button>`);
  if (s === 'err') return say(t('cl.proj.err'), [], `<button type="button" class="btn pri lg" data-act="cp-re">${ic('retry', 15)}${esc(t('pay.retry'))}</button>`);
  const again = j.url && j.errorCode !== 'yt_pause' && K.readLink(j.url).url ? `<button type="button" class="btn pri lg" data-act="cl-retry" data-id="${j.id}">${ic('retry', 15)}${esc(t(j.status === 'done' ? 'cl2.redo' : 'pay.retry'))}</button>` : `<button type="button" class="btn pri lg" data-act="cp-new">${esc(t('cl2.new'))}</button>`;
  const btns = again + `<button type="button" class="btn lg" data-act="cl-del" data-id="${j.id}">${ic('trash', 15)}${esc(t('tr.del'))}</button>`, cov = cover(j), back2 = j.refunded && !K.saysRefund(j) ? t('cl.refunded') : '';
  if (j.status === 'cancelled') return say(t('cl.st.cancel'), [back2], btns, cov);
  if (j.status === 'done') return say(t('cl2.exp.t'), [t('cl2.exp.s')], btns, cov);
  return say(t('cl.failed'), [K.jobErr(j), back2], btns, cov);
}

// ------------------------------------------------------------ le clip pronte
export const busyClip = (j, c, i) => {
  const e = j.editing;
  if (!e || c.locked) return false;
  if (e.n) return e.n === c.n;
  if (e.ns) return e.ns.includes(c.n);
  const f = FROM[j.id];
  return f ? (f[c.n] ?? -1) === c.v : i >= (e.done || 0);
};
function gridHtml(j) {
  const own = tpl && tpl !== '-';
  return `<div class="cp-grid${tpl ? ' pre' : ''}">${K.sorted(j).map((c, i) => cardHtml(j, c, i, own)).join('')}</div>`;
}
// col mouse, passandoci sopra: cosa si può fare e lo scarico. Col dito stanno sempre in vista, nella riga del voto: matita e scarico
function cardHtml(j, c, i, pre) {
  const name = c.name || c.hook || t('cl2.dl.name', { n: i + 1 });
  const aria = t('cl.aria.clip', { n: i + 1, s: c.score == null ? '–' : c.score }) + ' · ' + name;
  const media = pre && !c.locked ? W.frame('a:' + c.n, W.clipScene(K.seenLook(tpl), clipOwn(j, c)))
    : `<span class="cp-fr">${c.poster ? `<img class="cp-i" src="${esc(c.poster)}" alt="" loading="lazy" decoding="async">` : `<span class="${j.at || c.locked ? 'cp-dots' : 'sk'}"></span>`}</span>`;
  const wait = busyClip(j, c, i), can = K.editable(j) && !c.locked, left = can && API.pending(j.id).includes(c.n);
  const top = `<span class="cp-ct" aria-hidden="true">${c.score == null ? '<span></span>' : `<span class="num"><b data-t="${K.scoreTone(c.score)}">${c.score}</b><small>/100</small></span>`}<span class="num">${K.mmss(c.dur)}</span></span>`;
  const over = pre || wait || c.locked ? '' : `<span class="cp-hv${left ? ' on' : ''}" aria-hidden="true">${left ? esc(t('cl2.ed.open')) : can ? esc(t('cl2.edit')) : ''}</span>`;
  const inner = `<span class="cp-sh">${media}${over}<i class="cp-fl" aria-hidden="true"></i>${c.locked ? `<span class="cp-lkd" aria-hidden="true">${Z.lock(24)}</span>` : ''}${wait ? '<span class="cp-wt" aria-hidden="true"><span class="cl-sp"></span></span>' : ''}</span>${top}<span class="cp-cn">${esc(name)}</span>`;
  if (c.locked) return `<div class="cp-c locked"><button type="button" class="cp-ca" data-act="cp-lock" aria-label="${esc(aria + ' · ' + t('cl.locked'))}">${inner}</button></div>`;
  const at = `href="#clip/${j.id}/${c.n}"`, pen = can && !pre ? `<a class="cp-ce" ${at} data-act="cp-pen" data-n="${c.n}" aria-label="${esc(t('cl2.edit') + ' · ' + name)}">${ic('pen', 17, 1.8)}</a>` : '';
  const get = pre ? '' : `<button type="button" class="cp-cd" data-act="cp-dl1" data-n="${c.n}" aria-label="${esc(t('cl.v.dl') + ' · ' + name)}" ${c.video && !wait ? '' : 'disabled'}>${ic('down', 18, 2)}</button>`;
  return `<div class="cp-c" data-n="${c.n}"><a class="cp-ca" ${at} aria-label="${esc(aria + (left ? ' · ' + t('cl2.ed.open') : ''))}">${inner}</a>${pen}${get}</div>`;
}
// il video parte muto quando ci si passa sopra (o tenendo il dito), col filo che scorre
let hot = null;
function play(card) {
  if (hot && hot.card === card) return;
  halt();
  const j = job(), c = j && j.clips.find((x) => String(x.n) === card.dataset.n);
  if (!c || !c.video || tpl || busyClip(j, c, 99) || K.freshen(id)) return;
  const v = document.createElement('video'), sh = $('.cp-fr', card), line = $('.cp-fl', card);
  Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto', src: c.video });
  v.setAttribute('muted', '');
  v.tabIndex = -1;
  v.addEventListener('playing', () => v.classList.add('on'), { once: true });
  sh.append(v);
  let raf = 0;
  const run = () => { if (v.duration) line.style.transform = `scaleX(${v.currentTime / v.duration})`; raf = requestAnimationFrame(run); };
  run();
  v.play().catch(() => {});
  hot = { card, stop() { cancelAnimationFrame(raf); line.style.transform = ''; v.classList.remove('on'); v.pause(); setTimeout(() => { v.removeAttribute('src'); v.load(); v.remove(); }, 180); } };
}
function halt() { if (hot) { hot.stop(); hot = null; } }
let hold = 0, held = false;
function wire(root) {
  if (root.cpWired) return;
  root.cpWired = true;
  const card = (e) => (e.target.closest ? e.target.closest('.cp-c[data-n]') : null);
  root.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && !RM()) { const c = card(e); if (c) play(c); else halt(); } });
  root.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') halt(); });
  root.addEventListener('focusin', (e) => { const c = card(e); if (c && !RM() && tabbed(e.target)) play(c); });
  root.addEventListener('focusout', halt);
  root.addEventListener('pointerdown', (e) => { const c = card(e); held = false; if (e.pointerType === 'mouse' || !c || e.target.closest('.cp-cd, .cp-ce')) return; hold = setTimeout(() => { held = true; play(c); }, 260); });
  for (const k of ['pointerup', 'pointercancel', 'scroll']) root.addEventListener(k, () => { clearTimeout(hold); if (held) halt(); }, { passive: true });
  root.addEventListener('contextmenu', (e) => { if (held) e.preventDefault(); });
  root.addEventListener('click', (e) => { if (held) { e.preventDefault(); e.stopPropagation(); held = false; } }, true);
}

// ------------------------------------------------------------ aggiornamento: solo i pezzi cambiati
// sul telefono il pannello viene dopo le clip e il titolo del video sta già in cima alla pagina
const headOf = () => { const j = job(); return tpl ? Z.head(t('cl2.tpl.chg'), t('cl2.all.sub'), '#clip/' + id, t('a11y.close'))
  : Z.head(phone() ? t('cl2.proj') : j ? j.title || t('cl.untitled') : '', j && j.created_at ? Z.dayHour(j.created_at) : '\u00a0', '#clip', t('cl2.allv')); };
function update() {
  const j = job(), s = state(), box = $('#cpjb');
  if (!box) return;
  K.need(id);
  alone(s);
  if (tpl && s !== 'ok') tpl = '';
  // una clip sola: la sua pagina è già tutto il progetto
  if (s === 'ok' && j.clips.length === 1 && !j.clips[0].locked) { setTimeout(() => { if (C.open && location.hash === '#clip/' + id) API.go('clip/' + id + '/' + j.clips[0].n, true); }, 0); return; }
  put('.tp-h', headOf());
  if (!tpl) { put('#cpv', videoHtml()); put('#cpi', j ? infoHtml(j) : WAIT, () => W.mount($('#cpi'))); }
  put('#cpjh', j && (s === 'ok' || s === 'run') ? headHtml(j) : s === 'load' ? waitHead() : phone() || solo(s) ? Z.up() : '');
  if (s === 'run') {
    const k = runSig(j);
    if (runKey !== k || !$('.cp-run')) { runKey = k; box.cpHtml = null; box.innerHTML = runHtml(j); W.mount(box); } else tick(j);
    return;
  }
  runKey = '';
  if (s === 'ok') put(box, gridHtml(j), () => { fit(); W.mount(box); wire(box); });
  else if (s === 'load') put(box, '<div class="cp-grid">' + '<span class="cp-c"><span class="cp-sh sk"></span><span class="cp-ct"></span><span class="cp-cn"></span></span>'.repeat(6) + '</div>', fit);
  else put(box, endHtml(s));
}
// quante clip per riga: sul telefono due; fino a quattro tutte in fila, alte quanto la finestra; di più, quelle che riempiono la pagina senza una riga di miniature né una clip rimasta sola
function fit() {
  const g = $('.cp-grid');
  if (!g) return;
  const n = g.childElementCount, w = g.clientWidth, h = innerHeight - g.getBoundingClientRect().top - $('#bd').scrollTop - 20;
  const few = !phone() && n < 5, like = Math.max(170, Math.min(232, w / 5.2));
  let best = few && w - 14 * (n - 1) >= 130 * n ? n : 2, cost = 1e9;
  for (let c = 2; !phone() && !few && c <= 8; c++) {
    const cw = (w - 14 * (c - 1)) / c, last = n % c || c, tall = Math.ceil(n / c) * (cw * 16 / 9 + 94);
    if (cw < 130) break;
    const x = (c - last) / c * 1.2 + (last === 1 ? .8 : 0) + Math.abs(cw - like) / 90 + Math.max(0, cw - Math.max(260, like + 40)) / 14 + Math.max(0, 1 - tall / h) * 2.5;
    if (x < cost) { cost = x; best = c; }
  }
  g.style.setProperty('--c', best);
  g.style.setProperty('--w', few ? Math.round(Math.max(210, Math.min(400, (h - 72) * 9 / 16))) + 'px' : '1fr');
}
let y0 = 0;   // telefono: dov'era la pagina
function restyle(on) {
  if (on) y0 = scrollY;
  tpl = on ? '-' : '';
  err = ''; poor = false;
  const b = $('.tp-s');
  b.innerHTML = left();
  b.scrollTop = 0;
  document.body.classList.toggle('cp-ed', !!on);
  if (!on) Z.backCloses(null); else if (phone()) { Z.backCloses(() => restyle(false)); scrollTo(0, 0); }
  W.mount($('#cv'));
  API.paint();
  // si apre su quello che c'è adesso; chiudendo si torna al pulsante da cui si era partiti
  const at = on ? $('#cppk .cp-tp[aria-pressed="true"]') || $('#cppk .cp-tp') : [$('#cprt'), $('#cprs')].find((x) => x && !x.disabled && x.getClientRects().length);
  if (on && at) { const p = $('#cppk'); if (phone()) p.scrollLeft = at.offsetLeft - p.offsetLeft - 16; else if (at.offsetTop + at.offsetHeight > b.scrollTop + b.clientHeight) b.scrollTop = at.offsetTop - (b.clientHeight - at.offsetHeight) / 2; }
  if (at) at.focus({ preventScroll: true });
  if (!on && phone()) { const y = y0, back = () => { if (!tpl) scrollTo(0, y); }; back(); setTimeout(back, 60); }   // con «indietro» la muove anche il browser, subito dopo
}
async function apply() {
  const j = job();
  if (!j || busy || !redo().length) return;
  busy = true;
  err = ''; poor = false;
  API.paint();
  const from = Object.fromEntries(redo().map((c) => [c.n, c.v])), look = K.lookToSend(tpl);
  try {
    FROM[j.id] = from;
    await K.edit(j.id, 0, { look }, K.allPrice(j, look));
    busy = false;
    if (tpl && id === j.id) { y0 = 0; restyle(false); }      // si torna in cima, dove si vede il lavoro. Se nel frattempo si è cambiata pagina, il pannello adesso è di un'altra
  } catch (e) {
    busy = false;
    delete FROM[j.id];
    if (e.auth) openAuth('login', '#clip/' + j.id);
    else if (e.code === 'credits') { err = t('cl2.ed.nocr'); poor = true; openPlans({ tab: 'packs', need: K.gap(K.allPrice(j, look)) || 1 }); } else { err = e.code === 'busy' && e.status === 409 ? t('cl2.ed.busy') : K.errMsg(e); if (e.status === 409) K.loadJob(j.id); }
    API.paint();
  }
}

export const page = {
  open(v) { id = v.id; tpl = ''; err = ''; poor = false; runKey = ''; old = K.seenErr(id); K.need(id, true); },
  head: headOf,
  left, foot, right, bar, fit,
  mount() {
    W.source('r', (x) => W.sceneOf(x, best() ? clipOwn(job(), best()) : null, 'auto'));
    W.source('m', () => { const j = job(); return j && K.projLook(j) ? miniScene(j) : {}; });
    W.source('q', () => { const j = job(); return j ? sceneFor(j) : {}; });
    W.source('a', (n) => { const j = job(), c = j && j.clips.find((x) => x.n === Number(n)); return c ? W.clipScene(K.seenLook(tpl === '-' ? 'auto' : tpl), clipOwn(j, c)) : {}; });
  },
  unmount() { halt(); if (tpl) Z.backCloses(null); tpl = ''; document.body.classList.remove('cp-ed'); delete document.body.dataset.cpw; },
  update,
  key(e) { if (e.key === 'Escape' && tpl && !e.defaultPrevented && !$('.modal:not([hidden])')) { e.preventDefault(); restyle(false); } },
  click(x, d, e) {
    switch (d.act) {
      case 'cp-restyle': if (canAll()) restyle(true); return true;
      case 'cp-all': tpl = d.id; err = ''; poor = false; W.mark($('#cppk'), tpl); API.paint(); W.redraw('a'); return true;
      case 'cp-undo': tpl = '-'; err = ''; poor = false; W.mark($('#cppk'), inUse(job())); API.paint(); return true;      // torna quello che c'è adesso, la scelta resta aperta
      case 'cp-stop': K.stopEdit(id).then((m) => { if (m) toast(m); }); return true;
      case 'cp-pen': Z.next.sheet = id + ':' + d.n; return true;
      case 'cp-apply': apply(); return true;
      case 'cp-dlall': { const j = job(); if (j) Z.download(id, j.clips.map((c) => c.n)); return true; }
      case 'cp-dl1': Z.download(id, [Number(d.n)]); return true;
      case 'cp-lock': openPlans({ tab: 'plans' }); return true;
      case 'cp-in': openAuth('login', '#clip/' + id); return true;
      case 'cp-re': delete C.jobErr[id]; K.loadJob(id); API.paint(); return true;
      case 'cp-cancel': K.cancel(id).then((m) => { if (m) toast(m); }); return true;
      default: break;
    }
    // la freccia in testata, mentre si sceglie il template, torna al progetto senza cambiare pagina
    if (tpl && x.classList && x.classList.contains('cp-bk')) { e.preventDefault(); restyle(false); return true; }
    return false;
  },
};
// «⋯»: rifare le clip dello stesso video, eliminare
export const moreBtn = () => dd('cpmore', `<span class="cp-dot3" aria-hidden="true"><i></i><i></i><i></i></span><span class="sr">${esc(t('cl2.more'))}</span>`, '', 'cp-more');
export const menu = (k) => (k !== 'cpmore' ? null : { t: t('cl2.more'), end: true, cur: () => '', list: () => { const j = job(); return [...(j && j.url && K.readLink(j.url).url ? [{ v: 'redo', l: t('cl2.redo') }] : []), { v: 'del', l: t('tr.del') }]; },
  set: (v) => { if (v === 'redo') API.retry(id); else if (v === 'del') Z.askRemove(id, () => API.go('clip', true)); return false; } });
