// NoonFrame · pagina d'ingresso: la prima scena, la sala. Un film alla volta a tutto schermo, fatto dal modello che si legge nel programma, e la sua
// frase che si scrive da sola nella barra. Finché nessuno tocca niente i modelli nuovi si danno il cambio; poi comanda chi sta davanti: sceglie un
// modello, scrive la sua frase (e la legge in grande al posto del titolo) o passa a Clipping, e sullo schermo c'è il video lungo con le sue clip.
import { t, $, $$, on, reducedMotion, cdn, home } from '../studio/js/core.js';
import { M, esc } from '../studio/js/ui.js';
import { S, tool, mine, setModel, setTool, ghost, tune } from './barra.js';
import { L, rows, progHtml } from './pezzi.js';
import { TEL, still, beat, wake } from './base.js';
import { seen } from './scene.js';
import { add, forget, plan } from './video.js';
import { Wave, cutAt, mount, restart } from './clip.js';

const SALA = $('#sala'), TELA = $('.tela', SALA), PROG = $('.prog', SALA), USC = $('.usc', SALA), T1 = $('#titolo'), T2 = $('#titolo-fine');
const POD = { v: L + 'podcast.mp4', p: L + 'podcast.jpg', po: '50% 60%', pt: '50% 0' };
const EACH = 7;                       // quanto resta un'immagine, in secondi: un video dura quanto dura
// R: le righe del programma, I: quella accesa, EX: l'esempio che copre il film mentre si scrive, asked: la riga toccata adesso
let X = {}, R = [], I = -1, EX = '', kind = '', mode = 'crea', asked = -1, sig = '';

// ------------------------------------------------------------ lo schermo: un film alla volta, con la dissolvenza
let film = null, turn = 0, ready = null, held = 0;
function make(f) {
  const n = document.createElement('video');
  Object.assign(n, { muted: true, defaultMuted: true, playsInline: true, preload: 'auto', tabIndex: -1 });
  n.setAttribute('playsinline', '');
  if (f.p) n.poster = f.p;
  n.addEventListener('error', () => home(n));        // fuori dalla pagina il suo errore non arriva al documento
  n.src = cdn(f.v);
  return n;
}
const gone = (n) => { if (n.tagName === 'VIDEO') { forget(n); n.pause(); n.removeAttribute('src'); n.load(); } n.remove(); };
function show(f, then) {
  const moving = !!f.v && !still(), k = ++turn, was = [...TELA.children];
  if (!moving && f.v && !f.p) {                     // un video senza copertina, con «meno movimento»: resta quello che c'è, o la prima riga che ce l'ha
    const o = was.length ? null : R.find((r) => r.f.p || r.f.i);
    if (o) show(o.f);
    return;
  }
  const n = !moving ? new Image() : ready && ready.f === f ? ready.n : make(f);
  ready = null;
  const next = () => { if (k === turn && then) then(); };
  n.className = 'fl';
  n.style.objectPosition = (TEL.matches && f.pt) || f.po || '';
  if (moving) {
    n.loop = !then;
    n.addEventListener('ended', next);
    const bad = () => setTimeout(() => { if (n.error) next(); }, 5000);   // un film che non arriva non ferma il programma
    n.addEventListener('error', bad);
    if (n.error) bad();
  } else { n.alt = ''; n.src = f.v ? f.p : TEL.matches ? f.it : f.i; }
  TELA.append(n);
  film = n;
  held = 0;
  let up = false;
  const live = () => {
    if (up) return;
    up = true;
    if (k !== turn) { gone(n); return; }
    n.getBoundingClientRect();                       // la trasparenza di partenza si applica prima di quella d'arrivo
    n.classList.add('viva');
    setTimeout(() => was.forEach(gone), reducedMotion() ? 0 : 1100);
  };
  if (moving) { add(n, { pri: 1 }); if (n.readyState > 1) live(); else {
    n.addEventListener('loadeddata', live);
    // senza copertina (un modello appena messo in vetrina) sotto resta il film di prima, finché questo non è pronto
    if (f.p || !was.length) setTimeout(live, was.length ? 900 : 60); else setTimeout(() => { if (!up) next(); }, 8000);
  } } else n.decode().then(live, live);
  plan();
}

// ------------------------------------------------------------ i titoli della prima e dell'ultima scena. Finché non si scrive sono i nostri
function lines(h, a, b) {
  const r1 = $('.r1', h), r2 = $('.r2', h), k = (r1.textContent !== a ? 1 : 0) + (r2.textContent !== b ? 2 : 0), own = h.classList.contains('mio');
  h.classList.remove('mio', 'lungo', 'muta', 'muta1', 'muta2');
  clearTimeout(h.wait);
  if (!k) return;
  const put = () => { r1.textContent = a; r2.textContent = b; h.classList.remove('muta', 'muta1', 'muta2'); };
  if (own || reducedMotion()) { put(); return; }
  h.classList.add(k === 3 ? 'muta' : 'muta' + k);
  h.wait = setTimeout(put, 230);
}
function titles() {
  const clip = S.mode === 'clip', s = clip ? '' : S.text.trim().replace(/\s+/g, ' ');
  if (s) SALA.dataset.esempio = ''; else delete SALA.dataset.esempio;
  if (!s) {
    lines(T1, t(clip ? 'lp.t.clip' : 'lp.t.crea'), t('lp.t.o.' + (clip ? 'clip' : tool())));
    lines(T2, t('lp.e.crea'), t('lp.e.o.' + S.mode));
    return;
  }
  const i = s.lastIndexOf(' ');
  for (const h of [T1, T2]) {
    clearTimeout(h.wait);
    h.classList.remove('muta', 'muta1', 'muta2');
    h.classList.add('mio');
    h.classList.toggle('lungo', s.length > 34);
    $('.r1', h).textContent = i < 0 ? '' : s.slice(0, i);
    $('.r2', h).textContent = i < 0 ? s : s.slice(i + 1);
  }
}

// ------------------------------------------------------------ il programma
let line = null;
const brush = () => {
  const b = Object.assign(document.createElement('span'), { className: 'brl', innerHTML: `<span class="brl-p"></span><span class="brl-t">${esc(t(TEL.matches ? 'home.new' : 'home.brnew'))}</span>` });
  b.dataset.rv = '';
  b.setAttribute('aria-hidden', 'true');
  requestAnimationFrame(() => requestAnimationFrame(() => b.classList.add('rv-in')));
  return b;
};
function light(i) {
  const how = reducedMotion() ? 'instant' : 'smooth';
  line = null;
  $$('.pr', PROG).forEach((b, n) => {
    const yes = n === i, old = $('.brl', b);
    b.setAttribute('aria-pressed', yes);
    if (old) old.remove();
    if (!yes) return;
    line = $('.pr-n b', b);
    line.style.setProperty('--k', 0);
    if (R[i].fresh) b.prepend(brush());
    const p = PROG.getBoundingClientRect(), r = b.getBoundingClientRect();
    if (TEL.matches) PROG.scrollTo({ left: PROG.scrollLeft + r.left - p.left - 16, behavior: how });
    else if (PROG.scrollHeight > PROG.clientHeight + 4) PROG.scrollTo({ top: PROG.scrollTop + r.top - p.top - (p.height - r.height) / 2, behavior: how });
  });
  wake();
}
function fill() {
  kind = S.type;
  R = rows(X, kind);
  sig = JSON.stringify(R);
  PROG.setAttribute('aria-label', t('lp.pr.' + kind));
  PROG.innerHTML = progHtml(R);
  tall();
}
const tall = () => PROG.classList.toggle('lunga', !TEL.matches && PROG.scrollHeight > PROG.clientHeight + 4);
// alla riga i: cambiano il film, la frase nella barra e il modello
function go(i) {
  const r = R[i];
  if (!r) return;
  I = i;
  EX = '';
  light(i);
  tune(r.t, r.m);
  ghost(r.x, r.g);
  show(r.f, R.length > 1 && !S.mine ? () => go((I + 1) % R.length) : null);
}
// il film dopo si prepara mentre gira questo: il cambio arriva già in moto
function ahead() {
  const r = R[(I + 1) % R.length];
  if (S.mine || !r || r === R[I] || (ready && ready.f === r.f)) return;
  if (r.f.v) ready = { f: r.f, n: make(r.f) }; else new Image().src = TEL.matches ? r.f.it : r.f.i;
}

// ------------------------------------------------------------ scrivendo una di queste parole il film di fondo diventa un nostro esempio che ci somiglia
const LIKE = { drago: 'hw-drago', auto: 'hw-auto', samurai: 'hw-samurai', ronin: 'hw-ronin', lama: 'ex-lama', tram: 'ex-tram', fulmine: 'ex-fulmine', volo: 'ex-volo', moto: 'vetrina/2c641d5b', robot: 'vetrina/d4a485ee', eroe: 'vetrina/54de4333', anime: 'vetrina/bc85a1db', aura: 'ex-aura', palco: 'n-discord' };
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
let words = null, wait = 0;
function example() {
  const s = S.text.trim();
  if (S.type !== 'video' || !s || (R[I] && R[I].x.trim() === s)) return '';
  words = words || Object.entries(LIKE).map(([k, f]) => [t('lp.k.' + k).split(',').map((w) => ` ${plain(w.trim())} `), f]);
  const p = ` ${plain(s).replace(/[^\p{L}\p{N}-]+/gu, ' ')} `, m = words.find(([l]) => l.some((w) => p.includes(w)));
  return m ? m[1] : '';
}
function like(x) { EX = x; light(-1); show({ v: `${M}${x}.mp4`, p: `${M}${x}.jpg` }); }
function look() {
  if (S.mode !== 'crea') return;
  const x = example();
  if (x) { if (x !== EX) like(x); } else if (EX && !S.text.trim()) go(I);
}

// ------------------------------------------------------------ quello che è cambiato nella barra, tutto insieme
function sync() {
  const was = mode, back = was !== S.mode || kind !== S.type;
  mode = SALA.dataset.modo = S.mode;
  titles();
  if (mode === 'clip') {
    if (was !== 'clip') { EX = ''; line = null; active = -1; show(POD); wave.size(); wake(); }
    return;
  }
  if (kind !== S.type) fill();
  // la riga del modello scelto. Toccandola il film cambia sempre; scegliendo il modello dal menu, con una frase già scritta, resta quello che c'è
  const i = R.findIndex((r) => r.t === tool() && (!r.m || r.m === (S.m[r.t] || r.m))), x = back ? example() : '';
  if (x) like(x);
  else if (i >= 0 && (back || i === asked || (!S.text.trim() && (i !== I || EX)))) go(i);
  else if (i >= 0) { I = i; light(i); }
  else if (back && R.length) { I = 0; light(-1); ghost(R[0].x, R[0].g); show(R[0].f); }   // non è nel programma: il primo film, senza righe accese
  else light(-1);
  asked = -1;
}
let due = false;
function later() { if (!due) { due = true; queueMicrotask(() => { due = false; sync(); }); } }

// ------------------------------------------------------------ con Clipping: il video lungo comanda, la clip del momento si accende
const wave = new Wave($('.ond-sala')), OUT = $$('.clp', USC);
let active = -1;
function clips(dt) {
  const v = film && film.tagName === 'VIDEO' ? film : null, s = v ? v.currentTime : 1.2, q = cutAt(s);
  wave.draw(s, dt);
  if (q !== active) {
    active = q;
    OUT.forEach((f, i) => {
      const yes = i === q, c = $('video', f);
      f.classList.toggle('on', yes);
      if (yes && c.readyState) c.currentTime = 0;
      if (yes) restart(f);
    });
    plan();
  }
  return !!v;
}

export function resize() { wave.size(); tall(); if (mode === 'crea' && I >= 0 && !EX) light(I); }
// i modelli nuovi arrivati dal pannello
export function update(d) {
  X = d;
  const l = rows(X, S.type), was = R[I];
  if (JSON.stringify(l) === sig) return;
  fill();
  const i = was ? R.findIndex((r) => r.t === was.t && r.m === was.m) : 0;
  if (mode === 'clip' || EX) I = Math.max(0, i);
  else if (i >= 0 && R[i].f.v === was.f.v && R[i].f.i === was.f.i) { I = i; light(i); }
  else if (!S.mine) go(Math.max(0, i));
  else light(-1);
}
export function init(d) {
  X = d;
  OUT.forEach((f, i) => { f.style.setProperty('--i', i); add($('video', f), { when: () => mode === 'clip' && (!TEL.matches || f.classList.contains('on')) }); });
  mount(USC, true);
  PROG.addEventListener('click', (e) => {
    const b = e.target.closest('.pr'), i = b ? Number(b.dataset.i) : -1, r = R[i];
    if (!r || (i === I && !EX && b.getAttribute('aria-pressed') === 'true' && S.mine)) return;
    asked = i;
    if (r.m) setModel(r.m); else { mine(); setTool(r.t); }
  });
  on('barra', (x) => {
    if (x === 'modo' || x === 'tipo' || x === 'modello') later();
    else if (x === 'testo' || x === 'scrive') { titles(); clearTimeout(wait); wait = setTimeout(look, 380); }
    else if (x === 'fuoco') SALA.dataset.luci = 'giu';
    else if (x === 'via') delete SALA.dataset.luci;
    else if (x === 'mio' && film && film.tagName === 'VIDEO') film.loop = true;
  });
  // un orologio per la linea sotto il modello e per le clip
  beat((now, dt) => {
    if (!seen(SALA)) return false;
    if (mode === 'clip') return clips(dt);
    if (!line || !film) return false;
    const video = film.tagName === 'VIDEO', auto = !video && !S.mine && !still() && R.length > 1;
    if (auto) held += dt;
    const k = video ? (film.duration ? film.currentTime / film.duration : 0) : auto ? held / EACH : 1;
    line.style.setProperty('--k', Math.min(1, k).toFixed(3));
    if (k > .45) ahead();
    if (auto && k >= 1) go((I + 1) % R.length);
    return video || auto;
  });
  fill();
  go(0);
  titles();
}
