// NoonFrame Studio · colonna di destra degli strumenti (Video, Immagini, Voce, Musica, SFX, Copia movimento, Sostituisci, Modifica), nel
// linguaggio della Home: in cima la scheda grande col miglior esempio, sotto gli altri in un riquadro con la linea di luce. I tuoi lavori vengono
// prima: pochi stanno accanto alla scheda grande, tanti prendono tutta la larghezza, sempre a righe piene (fit). Stile in css/strumenti.css, tutto
// sotto .stg. Il Clipping ha la sua pagina (clip.js) e non passa da qui.
import { t, $, $$, nfmt } from './core.js';
import { esc, ic, vid, M, RM, phone, hold } from './ui.js';
import { signedIn } from './session.js';
import { D } from './data.js';
import { V, TRANS, jobsRec } from './work.js';
import { failMsg } from './gen.js';
import { TOOL_IC, items, thumb, since, when, arOf, stateTxt, apSet } from './kit.js';

const AUD = ['voce', 'musica', 'sfx'];
// una frase fra virgolette, quelle di ogni lingua («», “”, „“)
const say = (s) => esc(t('s.q', { q: s }));

// ------------------------------------------------------------ esempi
// k = la frase da usare, n = titolo grosso, v = video nostro, i = foto nostra. Il primo è la scheda grande, quelli con `top` le stanno accanto. Solo
// file nostri e veri, fatti coi modelli di Studio; ogni video sta in una sola di queste pagine. Nelle scene grandi il soggetto sta a destra e a
// sinistra è buio, dove va il titolo. Voce, Musica e SFX non hanno un audio da far sentire: la scheda grande è una scena a cui darlo, nelle righe c'è solo la frase
// (niente play e niente onda, che sembrerebbero un risultato)
const EX = {
  crea: [{ k: 's.ex.crea.4', n: 's.xn.mente', v: 'ex-mente', x: 35 }, { k: 's.ex.crea.5', n: 's.xn.drago', v: 'ex-drago', x: 62 }, { k: 's.ex.crea.6', n: 's.xn.lama', v: 'ex-lama', x: 82 },
    { k: 's.ex.crea.7', n: 's.xn.tram', v: 'ex-tram' }, { k: 's.ex.crea.1', n: 's.xn.anime', v: 'vt-anime' }, { k: 's.ex.crea.8', n: 's.xn.aura', v: 'ex-aura', x: 74 }, { k: 's.ex.crea.9', n: 's.xn.volo', v: 'ex-volo' }],
  foto: [{ k: 's.ex.foto.8', n: 's.xn.tempesta', i: 'ex-fulmini', x: 92 }, { k: 's.ex.foto.10', n: 's.xn.fiamma', i: 'ex-fiamma', y: 0, top: 1 }, { k: 's.ex.foto.9', n: 's.xn.oro', i: 'ex-oro', y: 10, top: 1 },
    { k: 's.ex.foto.11', n: 's.xn.treno', i: 'ex-treno', x: 88 }, { k: 's.ex.foto.12', n: 's.xn.tetti', i: 'nb-spadaccina', y: 42 }, { k: 's.ex.foto.4', n: 's.xn.gatto', i: 'nb-gatto', x: 24 }, { k: 's.ex.foto.1', n: 's.xn.prodotto', i: 'nb-profumo' }],
  voce: [{ k: 's.ex.voce.4', n: 's.xn.voce', v: 'mu-voce', x: 74 }, { k: 's.ex.voce.1' }, { k: 's.ex.voce.2' }, { k: 's.ex.voce.3' }],
  musica: [{ k: 's.ex.musica.2', n: 's.xn.musica', v: 'mu-musica', x: 84 }, { k: 's.ex.musica.3' }, { k: 's.ex.musica.1' }, { k: 's.ex.musica.4' }],
  sfx: [{ k: 's.ex.sfx.5', n: 's.xn.sfx', v: 'ex-fulmine', x: 80, y: 14 }, { k: 's.ex.sfx.4' }, { k: 's.ex.sfx.2' }, { k: 's.ex.sfx.1' }, { k: 's.ex.sfx.3' }],
};
export const ideaOf = (r, i) => (EX[r] && EX[r][i] ? t(EX[r][i].k) : '');
const useK = (r) => (r === 'voce' ? 's.ex.text' : 's.ex.prompt');

// titolo bianco con l'ultima parola blu, come nella Home (una parola sola col trattino si divide lì: Cyberpunk-Jagd)
function two(s) {
  const at = s.lastIndexOf(' ') + 1 || s.lastIndexOf('-') + 1;
  return at ? `${esc(s.slice(0, at))}<i>${esc(s.slice(at))}</i>` : esc(s);
}
const brush = (s) => `<span class="brl" data-rv aria-hidden="true"><span class="brl-p"></span><span class="brl-t">${esc(s)}</span></span>`;
// i video partono quando ci si arriva (data-ap, kit.js) e prima si vede la copertina: niente autoplay e niente scaricati in anticipo, sul telefono
// questa colonna sta sotto i comandi
const mov = (n, o) => vid(n, true, o).replace('autoplay preload="auto"', 'preload="none"');
// x, y = il punto da tenere in vista quando la scheda taglia ai lati o sopra e sotto (percentuale, 50 = al centro)
const media = (x) => { const m = x.v ? mov(x.v) : `<img class="bg" src="${M}${x.i}.jpg" alt="" loading="lazy">`; return x.x == null && x.y == null ? m : m.replace(/^<\w+/, `$& style="object-position:${x.x ?? 50}% ${x.y ?? 50}%"`); };

function heroEx(r) {
  const x = EX[r][0], use = t(useK(r));
  return `<button type="button" class="mxi hro" data-widea="0" aria-label="${esc(`${use}: ${t(x.k)}`)}"><span class="mxc"><span class="mx-ov"></span>${media(x)}<span class="mx-tx">${brush(t('home.brfeat'))}<span class="d">${two(t(x.n))}</span><span class="hro-p">${say(t(x.k))}</span><span class="hro-b">${esc(use)}${ic('arrow', 14, 2)}</span></span></span></button>`;
}
// le altre schede hanno solo il titolo grosso, come nella Home: «Usa la frase» sta già scritto su quella grande, qui basta la freccia
function card(r, x, i, cls = '') {
  return `<button type="button" class="mxi ${cls}" data-widea="${i}" aria-label="${esc(`${t(useK(r))}: ${t(x.k)}`)}"><span class="mxc"><span class="mx-ov"></span>${media(x)}<span class="mx-tx"><span class="d">${two(t(x.n))}</span></span><span class="xg-u" aria-hidden="true">${ic('arrow', 18, 2)}</span></span></button>`;
}
// onda dei tuoi audio: solo un disegno, sempre uguale per lo stesso file. Voce = parole e pause, musica = battute, SFX = un colpo che si spegne
function waveSvg(r, seed, n = 46) {
  let x = 7, d = '';
  for (const c of String(seed)) x = (x * 31 + c.charCodeAt(0)) % 233280;
  const rnd = () => { x = (x * 9301 + 49297) % 233280; return x / 233280; };
  const peak = 0.12 + rnd() * 0.16, beat = 5 + Math.floor(rnd() * 3), ph = rnd() * 6;
  for (let i = 0; i < n; i++) {
    const p = i / (n - 1), a = rnd();
    let h;
    if (r === 'voce') h = Math.max(0, Math.sin(p * 21 + ph) + 0.55) * (0.35 + a * 0.65) * 0.72;
    else if (r === 'musica') h = (i % beat === 0 ? 0.95 : 0.34 + a * 0.4) * (0.55 + 0.45 * Math.sin(p * Math.PI));
    else h = p < peak ? Math.pow(p / peak, 2) * (0.5 + a * 0.5) : Math.exp(-(p - peak) * 4.4) * (0.45 + a * 0.6);
    const y = Math.max(1, Math.min(17, h * 17)).toFixed(1);
    d += `M${i * 6 + 3} ${(20 - y).toFixed(1)}v${(y * 2).toFixed(1)}`;
  }
  return `<svg class="wv" viewBox="0 0 ${n * 6} 40" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="${d}"/></svg>`;
}
function row(r, x, i) {
  const use = t(useK(r));
  return `<button type="button" class="trk" data-widea="${i}" aria-label="${esc(`${use}: ${t(x.k)}`)}"><span class="trk-i" aria-hidden="true">${ic(TOOL_IC[r], 19, 1.6)}</span><span class="trk-t"><b>${esc(t(x.k))}</b></span><span class="trk-u" aria-hidden="true"><span>${esc(use)}</span>${ic('arrow', 18, 2)}</span></button>`;
}

// ------------------------------------------------------------ Copia movimento, Sostituisci, Modifica: il prima e dopo vero in grande e «Come funziona»
// Coppie vere fatte coi modelli di Studio. Copia movimento: i due video a tempo, uno accanto all'altro, con la foto in mezzo. Sostituisci e
// Modifica: gli stessi fotogrammi, con la tendina che scorre da sola (il video di sopra si muove al contrario del suo riquadro: solo transform).
// `nolab` = video con la scritta «Generato con AI» in basso a sinistra: resta fuori dall'inquadratura come nella Home (mrecast)
const cut = (a, b, cls = '') => `<span class="cut ${cls}" data-sync aria-hidden="true">${mov(a)}<span class="cut-b">${mov(b)}</span></span>`;
const TR = {
  muovi: {
    h: 'tr.motion.h', b: 's.how.ba',
    top: () => `<span class="mvs" data-sync aria-hidden="true">${mov('mv-break')}${mov('mv-robot-balla')}</span><span class="hro-f" aria-hidden="true"><img src="${M}mv-robot.jpg" alt="">${ic('arrow', 15, 2)}</span>`,
    how: [{ v: 'mv-ballo', d: 'tr.slot.motion.video', s: 'tr.g.motion.2.s' }, { i: 'mv-cavaliere', d: 'tr.slot.motion.image', s: 'tr.g.motion.1.s' }, { v: 'mv-cavaliere-balla', y: 12, s: 'tr.g.motion.3.s' }],
  },
  sostituisci: {
    h: 'tr.recast.h', b: 's.how.ba',
    top: () => cut('sw-vicolo', 'sw-androide', 'nolab'),
    how: [{ v: 'sw-diner', d: 'tr.slot.recast.video', s: 'tr.g.recast.1.s' }, { i: 'sw-re', y: 14, d: 'tr.slot.recast.refs', s: 'tr.g.recast.2.s' }, { v: 'sw-re-diner', nolab: 1, s: 'tr.g.recast.3.s' }],
  },
  modifica: {
    h: 'tr.v2v.h', b: 's.how.ba', p: 's.how.moto',
    top: () => cut('ed-moto', 'ed-hover', 'up'),
    how: [{ v: 'gk-giorno', d: 'tr.slot.v2v.video', s: 'tr.g.v2v.1.s' }, { ask: ['gk-giorno', 'gk-notte'], p: 's.how.v2v', d: 'tr.prompt.req', s: 'tr.g.v2v.2.s' }, { v: 'gk-notte', s: 'tr.g.v2v.3.s' }],
  },
};
function heroTr(r) {
  const x = TR[r];
  return `<figure class="mxi hro ba"><span class="mxc"><span class="mx-ov"></span>${x.top()}<figcaption class="mx-tx">${brush(t(x.b))}<span class="d">${two(t(x.h))}</span>${x.p ? `<span class="hro-p">${say(t(x.p))}</span>` : ''}</figcaption></span></figure>`;
}
// Modifica, secondo passo: la casella di Studio (la barra della Home) sopra la scena che cambia. È un disegno: chi usa il lettore di schermo trova la
// frase una volta sola, sotto il titolo. Ogni lettera ha già il suo posto e si accende soltanto, così scrivendo le righe non si spostano
const wrtHtml = (x) => `${cut(...x.ask, 'wrt')}<span class="wrt-b" aria-hidden="true"><span class="wrt-t"><span class="on"></span>${[...t(x.p)].map((c) => `<span class="on">${c === '-' ? '-\u2060' : esc(c)}</span>`).join('')}</span><span class="wrt-g">${ic('arrow', 17, 2)}</span></span>`;
// i tre passi si leggono come una somma: il video + la foto (o la frase) = il risultato, col titolo blu
function howHtml(r) {
  const c = (x, i) => `<li class="hwr-c${i === 2 ? ' res' : ''}"><span class="mxc${x.nolab ? ' nolab' : ''}"><span class="mx-ov"></span>${x.ask ? wrtHtml(x) : media(x)}<span class="mx-tx"><span class="d">${i === 2 ? `<i>${esc(t('s.result'))}</i>` : esc(t(x.d))}</span><span class="hwr-s">${esc(t(x.s))}</span>${x.ask ? `<span class="sr">${say(t(x.p))}</span>` : ''}</span></span></li>`;
  return `<section class="hbox xb" aria-labelledby="xh"><div class="sh"><h2 id="xh">${esc(t('tr.g.t'))}</h2></div><ol class="hwr" data-sync>${TR[r].how.map(c).join('')}</ol></section>`;
}

// La scena segue il tempo del video di giorno, senza timer: resta a tempo con le schede accanto e si ferma con lui. In un giro (5 s) la frase si
// scrive, il pulsante si accende un attimo e la notte entra da sinistra. Finché il video non gira, o con «meno movimento», resta come la disegna
// strumenti.css: frase intera e notte a metà
const WRT = { out: 0.35, w0: 0.5, w1: 2, go: 2.2, n0: 2.4, n1: 3.5 };   // secondi
const wrts = new WeakSet();
function wrtRun(v) {
  if (wrts.has(v) || RM()) return;
  wrts.add(v);
  const c = v.closest('.mxc'), b = $('.cut-b', c), nv = $('video', b), tx = $('.wrt-t', c), go = $('.wrt-g', c), ls = [...tx.children], N = ls.length - 1;
  const part = (s, a, z) => Math.max(0, Math.min(1, (s - a) / (z - a)));
  let n = N, p = 0.5, o = 1;
  const tick = () => {
    if (v.paused || !v.isConnected) { wrts.delete(v); return; }
    const s = v.currentTime, o2 = part(s, 0, WRT.out) < 1 ? 1 - part(s, 0, WRT.out) : 1;   // il giro nuovo comincia sciogliendo quello di prima
    if (o2 !== o) { o = o2; b.style.opacity = tx.style.opacity = o; }
    if (s >= WRT.out) {
      const x = part(s, WRT.n0, WRT.n1), p2 = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2, n2 = Math.round(part(s, WRT.w0, WRT.w1) * N);
      if (p2 !== p) { p = p2; b.style.transform = `translateX(${(p - 1) * 100}%)`; nv.style.transform = `translateX(${(1 - p) * 100}%)`; b.classList.toggle('end', p === 0 || p === 1); }
      if (n2 !== n) { n = n2; ls.forEach((l, i) => { l.classList.toggle('on', i <= n); l.classList.toggle('at', i === n); }); }
    }
    tx.classList.toggle('w', s >= WRT.out && s < WRT.go);
    go.classList.toggle('on', s >= WRT.go && s < WRT.go + 0.2);
    requestAnimationFrame(tick);
  };
  tick();
}
document.addEventListener('playing', (e) => { if (e.target instanceof HTMLVideoElement && e.target.parentElement.classList.contains('wrt')) wrtRun(e.target); }, true);

// ------------------------------------------------------------ i tuoi lavori
const RES_K = { foto: 'tr.res.image', voce: 'tr.res.audio', musica: 'tr.res.audio', sfx: 'tr.res.audio' };
const LIB_F = { crea: 'video', foto: 'foto', voce: 'audio', musica: 'audio', sfx: 'audio' };
const MAX = 12, LIVE = 3;   // schede al massimo; video che girano da soli (gli altri partono col mouse, come nella Libreria)
const mine = (r) => (signedIn() ? items().filter((w) => w.tool === r && w.src !== 'clip') : []);
const isBad = (w) => w.state === 'bad';
const ended = (w) => (w.raw || {}).status === 'cancelled' || (w.raw || {}).error === 'cancelled';
// cosa cambia l'aspetto di una scheda: se è uguale la scheda resta dov'è (i video che girano non ripartono da capo)
const sig = (w) => [w.id, w.state, w.title, w.url || '', w.dur || '', (w.raw || {}).status || ''].join('|');
// il testo intero: a tagliarlo ci pensa la scheda, quanto serve (w.title è già accorciato per le liste strette); quello di un lavoro non riuscito il
// server lo toglie, resta 24 ore in questo browser. Senza una frase (Copia movimento) il modello: il nome dello strumento, uguale su tutte le
// schede della sua pagina, non direbbe niente
const full = (w) => String((w.raw || {}).prompt || (isBad(w) && (jobsRec()[(w.raw || {}).id] || {}).prompt) || '').trim().replace(/\s+/g, ' ').slice(0, 200) || w.model || w.title;
// due pezzi: se non ci stanno, a cedere è il primo (negli audio si accorcia il modello, nelle schede strette cade la durata) e la data resta intera
const meta = (a, b) => `${a && b ? `<span>${esc(a)}</span><span> · </span>` : ''}${b || `<span>${esc(a)}</span>`}`;
const day = (w) => `<span data-when="${esc(w.created)}">${esc(when(w.created))}</span>`;   // si aggiorna da sola (kit.js)
// in corso: «In coda · 37 s», nello stesso posto di durata e data. Nella scheda resta solo il giro sottile: col testo al centro, in quelle piccole
// (telefono, tedesco) finiva sopra il titolo
const runTxt = (w) => meta(['queued', 'new'].includes((w.raw || {}).status) ? t('tr.job.queued') : stateTxt(w), since(w.created) && `<span class="num" data-since="${esc(w.created)}">${esc(since(w.created))}</span>`);
const RUN = '<span class="wc-g" aria-hidden="true"><span class="wc-sp"></span></span><i class="wc-bar" aria-hidden="true"></i>';
// il file di un video arriva quando la scheda si vede (data-src, vedi fit): quelle nascoste non scaricano niente
function work(w) {
  const a = arOf(w).toFixed(4), run = w.state === 'run';
  const m = run ? RUN : w.kind === 'video' && w.url ? `<video data-src="${esc(w.url)}#t=0.1" muted loop playsinline preload="metadata" aria-hidden="true" tabindex="-1"></video>` : thumb(w);
  return `<button type="button" class="wk hv${run ? ' run' : ''}" data-ar="${a}" data-sel="${esc(w.id)}">${m}<span class="wk-t"><b>${esc(full(w))}</b><small>${run ? runTxt(w) : meta(w.kind === 'image' ? '' : w.dur, day(w))}</small></span></button>`;
}
// un tuo audio è una riga da lettore: qui il tasto play è vero (si apre a schermo intero e parte)
function track(r, w) {
  if (isBad(w)) return failRow(w);
  const run = w.state === 'run', sub = run ? runTxt(w) : meta(w.model, day(w));
  return `<button type="button" class="trk my${run ? ' run' : ''}" data-sel="${esc(w.id)}"><span class="trk-i" aria-hidden="true">${run ? '<span class="wc-sp"></span>' : ic('play', 17, 1.7)}</span><span class="trk-t"><b>${esc(full(w))}</b><small>${sub}</small></span>${run ? '' : waveSvg(r, w.id)}${w.dur ? `<span class="trk-d num">${esc(w.dur)}</span>` : ''}${run ? '<i class="wc-bar" aria-hidden="true"></i>' : ''}</button>`;
}
// non riuscito o annullato: una riga bassa, mai una scheda (non c'è niente da vedere). Il motivo si legge tutto, poi i crediti restituiti e quando
function failRow(w) {
  const j = w.raw || {}, stop = ended(w), del = esc(t('tr.del'));
  const why = stop ? esc(stateTxt(w)) : `<span class="sr">${esc(stateTxt(w))}. </span>${esc(failMsg(j))}`;
  return `<div class="trkw"><button type="button" class="trk my bad${stop ? ' stop' : ''}" data-sel="${esc(w.id)}"><span class="trk-i" aria-hidden="true">${ic(stop ? 'stopc' : 'alert', 19, 1.7)}</span><span class="trk-t"><b>${esc(full(w))}</b><span class="trk-w">${why}</span></span><small class="trk-m">${j.refunded ? `<span>${esc(t('s.refunded'))}</span>` : ''}${day(w)}</small></button><button type="button" class="wc-del" data-act="w-hide" data-id="${esc(j.id)}" aria-label="${del}" title="${del}">${ic('trash', 16, 1.7)}</button></div>`;
}
const nodeOf = (h) => { const x = document.createElement('template'); x.innerHTML = h; return x.content.firstElementChild; };
const SIG = new WeakMap();
const NEW = new Set();   // lavori partiti da qui e già mostrati
let live = null;   // la colonna già a schermo: se i lavori arrivano dopo, il loro riquadro entra con una dissolvenza
// un lavoro partito adesso si deve vedere: la colonna torna su. Sul telefono, dove i comandi stanno sopra, la tastiera si chiude e la pagina scende
// ai lavori: prima dopo «Genera» non cambiava niente e veniva da premere di nuovo
function toTop(w) {
  const j = w.raw || {}, bd = $('#bd'), behavior = RM() ? 'auto' : 'smooth';
  if (w.state !== 'run' || NEW.has(j.id) || Date.now() - ((jobsRec()[j.id] || {}).at || 0) > 5000) return;
  NEW.add(j.id);
  if (!phone()) { if (bd && bd.scrollTop > 0) bd.scrollTo({ top: 0, behavior }); return; }
  const a = document.activeElement;
  if (a && a.matches('textarea, input')) a.blur();
  setTimeout(() => { const x = $('#tpw'); if (x) x.scrollIntoView({ block: 'start', behavior }); }, 60);
}
const boxHtml = (r) => `<section class="hbox wks${live && live.contains($('#tpw')) ? ' in' : ''}" aria-labelledby="res-h"><div class="sh"><h2 id="res-h">${esc(t(RES_K[r] || 'tr.res'))}<span class="num"></span></h2><a href="#libreria/${LIB_F[r] || 'trasforma'}">${esc(t('nav.library'))}</a></div><div class="${AUD.includes(r) ? 'trks' : 'wkg'}"></div><a class="wks-all" href="#libreria/${LIB_F[r] || 'trasforma'}" hidden>${esc(t('s.seeall'))}${ic('arrow', 15, 2)}</a></section>`;

// Chi rientra (pagina ricaricata, link): la Libreria arriva dopo la pagina e i tuoi lavori spingevano giù la scheda grande. Al loro posto ci sono
// subito schede grigie con le forme dell'ultima volta (solo quante e di che formato, in questo browser): quando arrivano quelle vere niente si sposta
const SHP = 'nf.st.wks';
function shapes() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(SHP) || 'null'); } catch (e) { /* niente memoria: si sposta, come la prima volta */ }
  return o && o.u === D.user.id && o.t && typeof o.t === 'object' ? o : { u: D.user.id, t: {} };
}
const loading = () => signedIn() && !!D.user && V.lib !== 'err' && (V.libFor !== D.user.id || V.jobsFor !== D.user.id);
function ghost(r, b, f) {
  if (b.firstChild || f.firstChild) return !!$('.sk', b) || !!$('.sk', f);
  // a = i lavori (formato delle schede; altezza delle righe audio), b = quelli non riusciti (altezza)
  const o = shapes().t[r] || {}, l = (x, n) => (Array.isArray(x) ? x.slice(0, n).map((v) => Number(v) || 0) : []), a = l(o.a, MAX), bad = l(o.b, 2);
  if (!a.length && !bad.length) return false;
  const line = (h) => `<span class="trk sk" style="height:${Math.min(200, h || 68)}px" aria-hidden="true"></span>`;
  f.innerHTML = bad.map(line).join('');
  if (a.length) {
    b.innerHTML = boxHtml(r);
    b.firstElementChild.dataset.n = Number(o.n) || a.length;
    $('.trks, .wkg', b).innerHTML = a.map((x) => (AUD.includes(r) ? line(x) : `<span class="wk sk" data-ar="${x || 1}" aria-hidden="true"></span>`)).join('');
  }
  fit();
  return true;
}
function keep(r, o) {
  if (!signedIn() || !D.user || loading() || V.lib === 'err') return;
  const s = shapes();
  if (JSON.stringify(s.t[r] || null) === JSON.stringify(o)) return;
  if (o) s.t[r] = o; else delete s.t[r];
  try { localStorage.setItem(SHP, JSON.stringify(s)); } catch (e) { /* niente memoria */ }
}

export function paint(r) {
  const b = $('#tpw'), f = $('#tpb');
  if (!b || (loading() && !V.open.length && ghost(r, b, f))) return;
  const au = AUD.includes(r), all = mine(r), good = au ? all : all.filter((w) => !isBad(w)), list = good.slice(0, MAX), fresh = [];
  // Video e immagini non riusciti: al massimo due righe sotto i lavori, gli altri nella Libreria. Appena successo sta in cima: è quello che stavi
  // aspettando. Negli audio sono già righe e restano in ordine con le altre
  const fs = au ? [] : all.filter(isBad).slice(0, 2), key = fs.map(sig).join('~');
  if (f.dataset.k !== key || $('.sk', f)) {
    const late = live && live.contains(f) && !$('.sk', f);
    f.dataset.k = key; f.innerHTML = fs.map(failRow).join('');
    if (late) for (const c of f.children) c.classList.add('in');
  }
  f.classList.toggle('hot', !!fs[0] && fs[0] === all[0] && !ended(fs[0]) && Date.now() - Date.parse(fs[0].created) < 6e5);
  if (!list.length) b.replaceChildren();
  else {
    if (!b.firstChild) b.innerHTML = boxHtml(r);
    b.firstElementChild.dataset.n = good.length;
    $('#res-h .num', b).textContent = nfmt(good.length);
    const g = $('.trks, .wkg', b), old = new Map([...g.children].map((c) => [SIG.get(c) || c, c])), want = new Set(list.map(sig)), first = !g.firstElementChild, back = hold(g);
    // le schede superate se ne vanno prima: le altre restano ferme dove sono, e chi ci sta sopra con la tastiera non perde il posto
    for (const [s, c] of old) if (!want.has(s)) { c.remove(); old.delete(s); }
    let at = g.firstElementChild, k = 0;
    for (const w of list) {
      const s = sig(w);
      let c = old.get(s);
      if (c) old.delete(s); else {
        c = nodeOf(au ? track(r, w) : work(w));
        SIG.set(c, s);
        if (!first) c.classList.add('in');
        if (w.state === 'run') fresh.push(w);
      }
      if (c === at) at = at.nextElementSibling; else g.insertBefore(c, at);
      const v = au ? null : $('video', c);
      if (v) apSet(v, k++ < LIVE);
    }
    back(true);
  }
  fit();
  const hs = (g) => (g ? [...g.children].map((c) => c.offsetHeight) : []);
  keep(r, list.length || fs.length ? { n: good.length, a: au ? hs($('.trks', b)) : list.map((w) => +arOf(w).toFixed(4)), b: hs(f) } : null);
  fresh.forEach(toTop);
}

// ------------------------------------------------------------ righe piene, senza buchi
// Le schede tengono il loro formato e ogni riga arriva al bordo. Si provano le divisioni possibili e si tiene quella con le altezze più vicine a
// quella giusta; se i lavori sono troppi per le righe che ci stanno, i più vecchi restano nella Libreria («Vedi tutto»). Pochi lavori (o molto
// stretti) non riempirebbero una riga: allora il riquadro è largo quanto serve e la scheda grande gli sta accanto, alta uguale
const GAP = 12;
function rowsOf(ar, W, H, maxR) {
  const n = ar.length, sum = [0], INF = 1e9;
  for (const a of ar) sum.push(sum[sum.length - 1] + a);
  // meglio una riga alta che una schiacciata; sotto i 100 px di larghezza il titolo di una scheda non si legge più
  const cost = (i, j) => { const h = (W - GAP * (j - i - 1)) / (sum[j] - sum[i]), x = Math.log(h / H); return x * x * (x > 0 ? 1 : 2.4) + (Math.min(...ar.slice(i, j)) * h < 100 ? 1 : 0); };
  let f = new Array(n + 1).fill(INF), best = { c: INF, cuts: [n], n };
  f[0] = 0;
  const back = [];
  for (let r = 1; r <= maxR; r++) {
    const g = new Array(n + 1).fill(INF), from = [];
    for (let j = 1; j <= n; j++) for (let i = r - 1; i < j; i++) { const c = f[i] + cost(i, j); if (c < g[j]) { g[j] = c; from[j] = i; } }
    back[r] = from;
    for (let k = r < maxR ? n : r; k <= n; k++) {   // fuori ne resta qualcuno solo quando le righe sono già tutte
      const c = g[k] / r + 0.035 * (n - k);   // lasciarne fuori costa poco, schiacciare le righe di più
      if (c < best.c) { const cuts = []; for (let j = k, q = r; q > 0; q--) { cuts.unshift(j); j = back[q][j]; } best = { c, cuts, n: k }; }
    }
    f = g;
  }
  return best;
}
export function fit() {
  const st = $('.stg'), tp = st && $('#tpw', st), box = tp && tp.firstElementChild, W = st ? st.clientWidth : 0;
  if (!W) return;
  const side = box ? fitBox(st, tp, box, W) : false;
  st.classList.toggle('side', side);
  if (!side) tp.style.flex = '';
  $$('.trk.my b', st).forEach(clipTxt);
}
// mette le misure e dice se il riquadro sta accanto alla scheda grande
function fitBox(st, tp, box, W) {
  const cs = [...$('.trks, .wkg', box).children], more = $('.wks-all', box), n = Number(box.dataset.n) || 0;
  const seen = (k) => { more.hidden = n <= k; cs.forEach((c, i) => { if (i >= k) c.hidden = true; }); };   // «Vedi tutto» solo se ne resta fuori qualcuno
  if (!cs.length) return false;
  if ($('.trks', box)) { const k = Math.min(cs.length, W >= 900 ? MAX : 8); cs.forEach((c) => { c.hidden = false; }); seen(k); return false; }
  const ar = cs.map((c) => Number(c.dataset.ar) || 1), one = cs.length === 1, hero = $('.hro', st);
  const css = getComputedStyle(box), px = parseFloat(css.paddingLeft) + parseFloat(css.paddingRight), py = $('.wkg', box).offsetTop + parseFloat(css.paddingBottom);
  const put = (c, w, h) => {
    c.style.width = `${Math.floor(w * 100) / 100}px`; c.style.height = `${Math.round(h)}px`; c.hidden = false;
    const v = $('video[data-src]', c);
    if (v) { v.src = v.dataset.src; v.removeAttribute('data-src'); }
  };
  // accanto alla scheda grande
  const hc = hero.offsetHeight - py, wide = ar.reduce((s, a) => s + a, 0) * hc + GAP * (cs.length - 1), need = Math.max(wide, one ? Math.min(hc * 0.78, 232) : 0) + px;
  if (W >= 480 && W - need - 14 >= Math.max(232, W * 0.25)) {
    tp.style.flex = `0 0 ${Math.ceil(need)}px`;
    cs.forEach((c, i) => put(c, one ? need - px : ar[i] * hc, hc));
    seen(cs.length);
    return true;
  }
  // a tutta larghezza: con tanti lavori le righe sono una in più e un po' più basse. Nelle colonne strette i formati estremi si accorciano un po'
  // (un 9:16 non diventa una striscia), nella larga restano quelli veri. Un lavoro solo in una colonna stretta si vede quasi intero (l'altezza
  // viene dalla larghezza: sul telefono la barra del browser che va e viene non la cambia)
  const w = W - px, big = w >= 900, mid = w >= 560, many = cs.length > 6;
  const H = big ? (many ? 232 : 284) : mid ? (many ? 204 : 244) : w >= 400 ? (many ? 178 : 200) : w >= 300 ? (many ? 162 : 184) : 150;
  const top = one && !mid ? Math.min(w * 1.32, 440) : Math.min(H * (big ? 1.5 : 1.4), innerHeight * 0.6);
  const lo = big ? 0.56 : mid ? 0.64 : w >= 300 ? 0.72 : 0.86, hi = big ? 2.4 : w >= 400 || one ? 1.9 : 1.35, ra = ar.map((a) => Math.max(lo, Math.min(hi, a)));
  const b = rowsOf(ra, w, H, (big ? 2 : 3) + (many ? 1 : 0));
  let i = 0;
  for (const j of b.cuts) {
    const free = w - GAP * (j - i - 1), s = ra.slice(i, j).reduce((x, a) => x + a, 0), h = Math.min(top, free / s);
    for (; i < j; i++) put(cs[i], (ra[i] / s) * free - 0.02, h);
  }
  seen(i);
  return false;
}
// il testo di un audio che non ci sta finisce a parola intera, senza il punto prima dei puntini («aspettava.…»). Tutto intero col mouse, aprendolo e
// per chi usa il lettore di schermo
function clipTxt(b) {
  const s = b.dataset.s || (b.dataset.s = b.textContent), over = () => b.scrollHeight > b.clientHeight + 1 || b.scrollWidth > b.clientWidth + 1;
  if (b.firstElementChild) { b.textContent = s; b.removeAttribute('title'); }
  if (!over()) return;
  b.innerHTML = `<span aria-hidden="true"></span><span class="sr">${esc(s)}</span>`;
  const ws = s.split(' '), put = (n) => { b.firstElementChild.textContent = `${ws.slice(0, n).join(' ').replace(/[\s.,;:!?…«»“”"–-]+$/, '')}…`; };
  let a = 1, z = ws.length - 1;
  while (a < z) { const m = (a + z + 1) >> 1; put(m); if (over()) z = m - 1; else a = m; }
  put(Math.max(1, a));
  b.title = s;
}
let ro = null, last = '';
export function mount() {
  if (ro) { ro.disconnect(); ro = null; }
  const st = $('.stg');
  if (!st) return;
  const go = () => { const k = `${st.clientWidth}x${innerHeight}`; if (k !== last) { last = k; fit(); } };
  last = '';
  live = st;
  go();
  if (typeof ResizeObserver === 'function') { ro = new ResizeObserver(() => requestAnimationFrame(go)); ro.observe(st); }   // al fotogramma dopo: fit cambia l'altezza di ciò che si osserva
}
addEventListener('resize', () => { if ($('.stg')) { last = ''; fit(); } });
if (document.fonts) document.fonts.ready.then(() => fit());   // i testi tagliati si misurano col carattere vero

// ------------------------------------------------------------ la colonna intera (i lavori li mette paint, appena la pagina è al suo posto)
export function right(r) {
  const tr = TRANS.includes(r), ex = EX[r] || [], pic = (x, i) => ({ x, i });
  const all = ex.map(pic).slice(1), top = all.filter((o) => o.x.top), rest = all.filter((o) => !o.x.top);
  const box = tr ? howHtml(r)
    : `<section class="hbox xb" aria-labelledby="xh"><div class="sh"><h2 id="xh">${esc(t('s.ex.t'))}</h2></div>${AUD.includes(r) ? `<div class="trks">${rest.map((o) => row(r, o.x, o.i)).join('')}</div>` : `<div class="xg">${rest.map((o) => card(r, o.x, o.i)).join('')}</div>`}</section>`;
  return `<div class="stg t-${r}"><div class="stg-top"><div id="tpw"></div><div id="tpb"></div>${tr ? heroTr(r) : heroEx(r)}${top.map((o) => card(r, o.x, o.i, 'tall')).join('')}</div>${box}</div>`;
}
