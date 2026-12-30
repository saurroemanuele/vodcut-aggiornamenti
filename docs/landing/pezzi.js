// NoonFrame · pagina d'ingresso: i pezzi che si disegnano dai dati. Un disegno solo, usato due volte: quando si genera la pagina (tools/landing/
// prepara.mjs), così Google li legge e niente salta mentre si carica, e nel browser, se dal pannello admin o dal listino è cambiato qualcosa (vivo.js).
// Solo stringhe: qui non si tocca la pagina e non si chiede niente a nessuno.
import { CFG, t, eur } from '../studio/js/core.js';
import { signedIn } from '../studio/js/session.js';
import { esc, ic, fmt, mlogo, M, I, DSC, cookieA } from '../studio/js/ui.js';
import { SOURCES, PLAT, platLogo } from '../studio/js/clip-link.js';
import { titleHtml, panelLink, panelSrc, extLink } from '../studio/js/vetrina.js';
import { setPublic, salePlans, offerForPlan, offPrice, offHours, offSum, yearMonth, yearGain, clipHour, ytHour, D } from '../studio/js/data.js';
import { shows, news, TOOLS } from './dati.js';

export const L = '/landing/media/';
// il nome di ogni strumento, quello delle pagine di Studio
export const NAME = { crea: 'nav.video', foto: 'nav.images', voce: 'tr.tts.short', musica: 'tr.music.short', sfx: 's.sfx' };

// ------------------------------------------------------------ immagini e suoni nostri
// Sulla pagina si legge in breve quello che si vede (p); nella barra entra la frase intera che l'ha creato davvero, tradotta (lp.v.*, v: il suo nome):
// chi la usa ottiene qualcosa che ci somiglia. Quella della supercar non è stata tenuta, e lì vale la descrizione
export const whole = (v, p) => (v === 'supercar' ? t(p) : t('lp.v.' + v));
// Un modello, un'immagine fatta davvero da lui: se il modello non c'è più, la sua riga non si vede. po: il punto da tenere in vista sul computer
const FOTO = [
  { m: 'nano-banana-3', i: L + 'nano-banana-3', w: 1, v: 'nuvole', p: 'lp.x.nb', po: '50% 30%' },
  { m: 'nano-banana-pro', i: M + 'ex-fulmini', v: 'fulmini', p: 's.ex.foto.8', po: '70% 30%', pt: '74% 40%' },
  { m: 'seedream-55', i: L + 'seedream-55', w: 1, v: 'pioggia', p: 'lp.x.sd', po: '50% 40%' },
  { m: 'flux-31-img', i: L + 'flux-31-img', w: 1, v: 'titano', p: 'lp.x.fx', po: '50% 40%' },
  { m: 'kling-image-4', i: L + 'kling-image-4', w: 1, v: 'campo', p: 'lp.x.kl', po: '50% 40%' },
];
const SUONI = [
  { t: 'voce', v: M + 'mu-voce', p: 's.ex.voce.4', po: '70% 30%', pt: '66% 30%' },
  { t: 'musica', v: M + 'mu-musica', p: 's.ex.musica.2', po: '70% 40%', pt: '70% 40%' },
  { t: 'sfx', v: M + 'ex-fulmine', p: 's.ex.sfx.5', po: '60% 40%', pt: '60% 40%' },
];

// ------------------------------------------------------------ dai dati a quello che si vede
const byId = (d) => new Map((d.modelli || []).map((m) => [m.id, m]));
// il programma della prima scena: {m: modello, t: strumento, html: nome a due colori, f: {v, p} video o {i, it} immagine, x: la frase, g: come si legge
// in breve nella barra, fresh}
export function rows(d, kind) {
  const by = byId(d);
  if (kind === 'foto') {
    return FOTO.filter((o) => by.has(o.m)).map((o) => ({ m: o.m, t: 'foto', html: titleHtml(by.get(o.m).n), x: whole(o.v, o.p), g: t(o.p), f: { i: o.i + (o.w ? '.webp' : '.jpg'), it: o.i + (o.w ? '-t.webp' : '.jpg'), po: o.po, pt: o.pt } }));
  }
  if (kind === 'audio') return SUONI.map((o) => ({ t: o.t, html: esc(t(NAME[o.t])), x: t(o.p), f: { v: o.v + '.mp4', p: o.v + '.jpg', po: o.po, pt: o.pt } }));
  return shows(d.vetrina, d.strumenti, d.modelli).slice(0, 8)
    .map((s) => ({ m: s.id, t: 'crea', html: titleHtml(s.n, s.blue), x: s.prompt || t('lp.x.hw'), f: { v: s.src, p: s.poster }, fresh: s.fresh }));
}
export const progHtml = (l) => l.map((r, i) => `<button type="button" class="pr" data-i="${i}" aria-pressed="false"><span class="pr-n">${r.html}<b></b></span></button>`).join('');

// ------------------------------------------------------------ la parete: video e immagini nostri, ognuno con quello che si vede e il modello che l'ha
// fatto davvero (senza il suo modello una tessera non c'è). [file, modello, chiave della descrizione, larghezza / altezza, 1 = immagine]
const PARETE = [
  [['drago', 'happywan', 's.ex.crea.5', 640 / 360], ['oro', 'nano-banana-pro', 's.ex.foto.9', 452 / 560, 1], ['colosso', 'kling-4', 'lp.x.col', 640 / 360], ['spadaccina', 'nano-banana-pro', 's.ex.foto.12', 1, 1],
    ['anelli', 'flux-31', 'lp.x.anl', 640 / 352], ['campo', 'kling-image-4', 'lp.x.kl', 992 / 560, 1], ['mente', 'happywan', 's.ex.crea.4', 640 / 360]],
  [['lama', 'kling-45', 's.ex.crea.6', 640 / 360], ['nuvole', 'nano-banana-3', 'lp.x.nb', 996 / 560, 1], ['corridoio', 'veo-31-fast', 'lp.x.cor', 640 / 360], ['fiamma', 'nano-banana-pro', 's.ex.foto.10', 700 / 560, 1],
    ['gatto-samurai', 'pixverse-v6', 'lp.x.gat', 640 / 360], ['titano', 'flux-31-img', 'lp.x.fx', 998 / 560, 1], ['aura', 'kling-45', 's.ex.crea.8', 640 / 360]],
  [['fulmini', 'nano-banana-pro', 's.ex.foto.8', 1004 / 560, 1], ['guardiano', 'wan-30', 'lp.x.gua', 360 / 640], ['volo', 'happywan', 's.ex.crea.9', 640 / 360], ['treno', 'nano-banana-pro', 's.ex.foto.11', 1004 / 560, 1],
    ['ali', 'grok-imagine-15', 'lp.x.ali', 360 / 640], ['gatto', 'nano-banana-pro', 's.ex.foto.4', 960 / 536, 1], ['pioggia', 'seedream-55', 'lp.x.sd', 992 / 560, 1], ['supercar', 'happywan', 'lp.x.aut', 840 / 360]],
];
function wall(d, i) {
  const by = byId(d);
  return PARETE[i].filter((x) => by.has(x[1])).map(([f, m, p, r, img], n) => {
    const u = `${L}parete/${f}`, o = by.get(m);
    return `<button type="button" class="te${r < 1 ? ' st' : ''}" data-m="${esc(m)}" data-t="${img ? 'foto' : 'crea'}" data-v="${f}" data-p="${p}" style="--r:${r.toFixed(4)}"${n ? ' tabindex="-1"' : ''}>`
      + (img ? `<img data-src="${u}.webp" alt="">` : `<video data-src="${u}.mp4" data-poster="${u}.jpg" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video>`)
      + `<span class="te-t"><span class="te-p">${esc(t(p))}</span><span class="te-n">${mlogo(o.l)}<span>${esc(o.n)}</span></span></span></button>`;
  }).join('');
}

// ------------------------------------------------------------ le tre tracce del trailer dei suoni, coi modelli che le hanno fatte
const TRACCE = [['voce', 'eleven-v4'], ['musica', 'eleven-music-25'], ['sfx', 'eleven-sfx-3']];
function tracks(d) {
  const by = byId(d);
  return TRACCE.map(([x, m]) => { const o = by.get(m); return `<button type="button" class="trk" data-t="${x}"${o ? ` data-m="${esc(m)}"` : ''}><b>${esc(t(NAME[x]))}</b>${o ? `<span>${esc(o.n)}</span>` : ''}</button>`; }).join('');
}

// ------------------------------------------------------------ tutti i modelli: i fotogrammi accesi sono quelli nuovi, ognuno col suo video
function prov(d) {
  const ms = d.modelli || [], sh = shows(d.vetrina, d.strumenti, ms).slice(0, 10), on = new Set(sh.map((s) => s.id));
  const n = (x) => ms.filter((m) => m.t === x).length;
  const film = (s) => `<button type="button" class="pv film" data-m="${esc(s.id)}" data-t="crea"><video data-src="${esc(s.src)}"${s.poster ? ` data-poster="${esc(s.poster)}"` : ''} muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video>${mlogo(s.m.l)}<span class="pv-n">${titleHtml(s.n, s.blue)}</span></button>`;
  const one = (m) => `<button type="button" class="pv" data-m="${esc(m.id)}" data-t="${m.t}">${mlogo(m.l)}<span class="pv-n">${esc(m.n)}</span></button>`;
  const head = esc(t('lp.mo.t', { n: fmt(ms.length) })).replace(/(\S+)$/, '<i>$1</i>');
  return `<div class="prov-t"><h2 class="xl">${head}</h2><div class="prov-f" role="group" aria-label="${esc(t('lp.mo.solo'))}">${TOOLS.filter(n).map((x) => `<button type="button" data-f="${x}" aria-pressed="false">${esc(t(NAME[x]))} <b>${n(x)}</b></button>`).join('')}</div></div>`
    + `<div class="prov-x"><div class="prov" role="group" aria-label="${esc(t('menu.models'))}"><span class="pv-s" aria-hidden="true"></span>${sh.map(film).join('')}${ms.filter((m) => !on.has(m.id)).map(one).join('')}</div></div>`;
}

// ------------------------------------------------------------ i piani: una scheda ognuno, coi nostri vetri, il prezzo e quanti video ci fai
// il secondo da cui parte ogni video, quello della copertina (gli stessi numeri di Studio, ART in docs/studio/js/paywall.js), e i modelli del conto
const ART = { starter: 2.67, pro: 1.83, ultimate: 0 }, CONTO = ['happywan', 'seedance-26-flash', 'kling-45', 'nano-banana-3'];
const counted = (d) => { const by = byId(d); return CONTO.map((id) => by.get(id)).filter((m) => m && m.u); };
// periodo da cui si parte: l'anno, come in Studio (se il listino lo vende)
export const PER = () => (salePlans().some((p) => p.levels.some((l) => l.priceYear > 0)) ? 'year' : 'month');
// tutto quello che in una scheda cambia col periodo e coi crediti. Le regole dei prezzi sono quelle di Studio (view in paywall.js). A chi è già entrato
// niente sconto del primo mese: se ce l'ha lo sa Studio
export function words(d, p, l, per) {
  const y = per === 'year' && l.priceYear > 0, o = y || signedIn() ? null : offerForPlan(p.id), now = y ? yearMonth(l.priceYear) : o ? offPrice(l, o) : l.price, h = Math.floor(l.credits / clipHour());
  const out = {
    p: eur(now), w: now < l.price ? eur(l.price) : '', u: t(o && o.once ? 'pay.first' : 'pay.per_month'),
    y: y ? `${eur(l.priceYear)} ${t('pay.per_year')}` : !o || o.months === 0 ? t('pl.tot.m') : o.once ? t('pl.tot.off', { p: eur(l.price) }) : t('pl.tot.offn', { n: o.months, p: eur(l.price) }),
    c: t('lp.pi.con', { n: fmt(l.credits) }), n0: fmt(h), w0: t(h === 1 ? 'pl.n.h1' : 'pl.n.h'),
  };
  counted(d).forEach((m, i) => { const n = Math.floor(l.credits / m.u[0]); out[`n${i + 1}`] = fmt(n); out[`w${i + 1}`] = t(m.t === 'foto' ? 'pl.n.f' : n === 1 ? 'pl.n.v1' : 'pl.n.v'); });
  return out;
}
export const buyLink = (p, l, per) => `${CFG.links.studio}#piani/${p.id}/${l.credits}/${per}`;
function plans(d) {
  const per = PER(), ms = counted(d);
  return salePlans().map((p) => {
    const l = p.levels[0], w = words(d, p, l, per), s = (k) => `data-s="${k}">${esc(w[k])}`, g = ART[p.id] == null ? 'pro' : p.id, u = `${M}pl-${g}`, pro = p.id === 'pro', n = p.levels.length;
    const row = (logo, name, size, i) => `<li>${logo}<span class="pz-o">${esc(name)}${size ? ` <small>${esc(size)}</small>` : ''}</span><span class="pz-q"><b ${s('n' + i)}</b> <span ${s('w' + i)}</span></span></li>`;
    return `<article class="pz-c${pro ? ' cons' : ''}" data-p="${esc(p.id)}"><div class="pz-m" aria-hidden="true"><video data-src="${u}.mp4" data-poster="${u}.jpg" data-da="${ART[g]}" muted loop playsinline preload="none" tabindex="-1"></video></div>`
      + `<h3>${esc(p.name)}${pro ? `<span class="brl" data-rv><span class="brl-p" aria-hidden="true"></span><span class="brl-t">${esc(t('pay.rec'))}</span></span>` : ''}</h3>`
      + `<p class="pz-p num"><b ${s('p')}</b><span><span ${s('u')}</span><s aria-hidden="true" ${s('w')}</s></span></p><p class="pz-y num" ${s('y')}</p>`
      + `<div class="pz-l"><span class="pz-e" id="pz-${esc(p.id)}" aria-label="${esc(t('pl.r.cr'))}">${esc(t('tab.credits'))}</span>${n > 1 ? `<div class="pz-n num" role="radiogroup" aria-labelledby="pz-${esc(p.id)}" style="--n:${n}">${p.levels.map((x, i) => `<button type="button" role="radio" data-cr="${x.credits}" aria-checked="${!i}"${i ? ' tabindex="-1"' : ''} style="--k:${i / (n - 1)}"><span>${fmt(x.credits)}</span></button>`).join('')}<span class="pz-tk" aria-hidden="true"><i class="pz-fi"></i>${p.levels.map((x, i) => `<i class="pz-no" style="--k:${i / (n - 1)}"></i>`).join('')}<i class="pz-tw"><i class="pz-th"></i></i></span></div>` : `<div class="pz-n num" style="--n:1"><span>${fmt(l.credits)}</span></div>`}</div>`
      + `<a class="pz-b" href="${esc(buyLink(p, l, per))}">${esc(t('pay.cta', { p: p.name }))}</a>`
      + `<p class="pz-h num" ${s('c')}</p><ul class="pz-r num">${ms.map((m, i) => row(mlogo(m.l), m.n, m.t === 'foto' ? m.u[2] : [`${fmt(m.u[1])} s`, m.u[2]].filter(Boolean).join(' '), i + 1)).join('')}${row(ic('s-clip', 19), t('s.clip'), '', 0)}</ul></article>`;
  }).join('');
}
// ogni quanto si paga. Accanto: i mesi gratis dell'anno e lo sconto del primo mese, se ci sono
function period() {
  if (PER() !== 'year') return '';
  const o = signedIn() ? null : offSum(), h = o && offHours(), b = (v, k, x) => `<button type="button" role="radio" data-per="${v}" aria-checked="${v === 'year'}"${v === 'year' ? '' : ' tabindex="-1"'}>${esc(t(k))}${x ? ` <small>${esc(x)}</small>` : ''}</button>`;
  return b('year', 'pay.year', yearGain(salePlans())) + b('month', 'pay.month', o ? t(h ? 'pl.offh' : !o.once ? 'pl.offx' : o.same ? 'pl.off1' : 'pl.offup', { n: o.pct, h: h && h.hours }) : '');
}
const slot = (key, at, html, vars) => esc(t(key, { ...vars, [at]: '\u0001' })).replace('\u0001', html);
// il prezzo da cui si parte, nella prima schermata: il primo mese scontato se c'è (quante ore dura lo dice il listino), se no il piano più piccolo
function offer() {
  const ps = salePlans(), l = ps.map((p) => { const o = offerForPlan(p.id); return o && o.once && o.price < o.fullPrice ? offPrice(p.levels[0], o) : 0; }).filter(Boolean), h = offHours();
  if (!ps.length) return '';
  const p = l.length ? Math.min(...l) : Math.min(...ps.map((x) => x.levels[0].price));
  return `<span>${slot(l.length ? (h ? 'lp.of.h' : 'lp.of.m') : 'lp.of.p', 'p', `<b class="num">${esc(eur(p))}</b>`, { h: h ? h.hours : 0 })}</span>${ic('arrow', 19)}`;
}
// sotto le schede: come funziona lo sconto a ore, le ricariche per chi vuole solo le clip, IVA e rinnovo (devono stare vicino ai prezzi)
function note() {
  const h = offHours(), pk = D.packs.map((p) => p.price).filter((x) => x > 0), out = [];
  if (h) out.push(`<span class="so">${esc(t('lp.pi.ore', { n: h.hours }))}</span>`);
  if (pk.length) out.push(`<span>${esc(t('lp.pi.ric', { p: eur(Math.min(...pk)) }))}</span>`);
  if (CFG.yt) out.push(`<span>${esc(t('lp.pi.ora', { n: fmt(clipHour()), y: fmt(ytHour()) }))}</span>`);
  out.push(`<span>${esc(t('lp.pi.iva'))}</span>`, `<a href="${esc(CFG.links.studio)}#piani">${esc(t('hc.go.piani'))}</a>`);
  return out.join(' ');
}

// ------------------------------------------------------------ Novità scritte dal pannello: una metà di schermo ognuna. Senza, la scena non c'è
const POINT = { creators: '66% 50%' };
function novita(d) {
  return news(d.pannelli).map((p) => {
    const x = p.text, s = (k) => (typeof x[k] === 'string' ? x[k].trim() : ''), title = s('title') || [s('l1'), s('l3')].filter(Boolean).join(' '), link = panelLink(p), m = panelSrc(p);
    if (!title || !link) return '';
    const url = link[0] === '#' ? CFG.links.studio + link : link, out = extLink(url), at = ` style="object-position:${POINT[p.kind] || '50% 50%'}"`;
    return `<a class="nv" href="${esc(url)}"${out ? ' target="_blank" rel="noopener"' : ''}><span class="nv-m">${m.img ? `<img src="${esc(m.img)}" alt="" loading="lazy" decoding="async"${at}>`
      : `<video data-src="${esc(m.src)}"${m.poster ? ` data-poster="${esc(m.poster)}"` : ''} muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"${at}></video>`}</span><h3>${esc(title)}</h3><span class="frec"><span>${esc(s('cta') || t('tr.open'))}</span>${ic(out ? 'ext' : 'arrow', 22)}</span>${p.kind === 'creators' ? `<span class="fai">${esc(t('lp.es'))}</span>` : ''}</a>`;
  }).join('');
}

// ------------------------------------------------------------ pezzi che non cambiano dal vivo: li scrive solo il generatore
const video = (n, at) => `<video data-src="${M}${n}.mp4" data-poster="${M}${n}.jpg" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"${at ? ` style="object-position:${at}"` : ''}></video>`;
const HOOK = { h1: 'cl2.x.h1.h', h2: 'cl2.x.h2.h', h3: 'cl2.x.h3.h', g1: 'cl2.x.g1.h', p3: 'cl2.x.p3.h', g4: 'cl2.x.g4.h', p5: 'cl2.x.p5.h', g2: 'cl2.x.g2.h', p7: 'cl2.x.p7.h', p6: 'cl2.x.p6.h', g3: 'cl2.x.g3.h' };
const clp = (id) => `<figure class="clp" data-id="${id}">${video('clip/' + id)}<canvas role="img" aria-label="${esc(t(HOOK[id]))}"></canvas></figure>`;
// la prima copertina è già nella pagina: si vede subito, e il film le parte sopra
const tela = (d) => { const r = rows(d, 'video')[0]; return r && r.f.p ? `<img class="fl viva" src="${esc(r.f.p)}" alt="" fetchpriority="high">` : ''; };

// le icone che la pagina scrive da sola: gli stessi disegni di Studio, una volta sola in cima, e <use href="#i-…"> dove servono
const PEN = '<path d="M4.4 6.6h9.4M4.4 12h6M4.4 17.4h3.8"/><path class="f" d="m10.9 16.9 7-7 2.3 2.3-7 7-2.9.6Z"/><path d="m10.9 16.9 7-7a1.63 1.63 0 0 1 2.3 2.3l-7 7-2.9.6Z"/>';
const icons = () => [['crea', PEN], ...['s-clip', 's-video', 's-img', 's-voce', 's-ig', 'arrow', 'chev', 'upload', 'x', 'globe', 'copy'].map((k) => [k, I[k]]), ['play', '<path class="p" d="M8.4 5.6v12.8c0 .5.55.8.97.53l10-6.4a.63.63 0 0 0 0-1.06l-10-6.4a.63.63 0 0 0-.97.53Z"/>'], ['stop', '<rect class="p" x="7" y="7" width="10" height="10" rx="1.8"/>'], ['torna', '<path d="M4 9h10a5.5 5.5 0 0 1 0 11H9"/><path d="M8 5 4 9l4 4"/>']]
  .map(([k, d]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${d}</symbol>`).join('');
const plats = () => SOURCES.map((p) => `<span data-p="${p}">${platLogo(p, 16)}${esc(PLAT[p])}</span>`).join('');
const pickHtml = (m) => (m ? `${mlogo(m.l)}<span class="mod-n">${esc(m.n)}</span>` : '<span class="mod-n"></span>');

// solo quello che serve agli script nella pagina, nella forma in cui arriva dal server: così le risposte fresche ne prendono il posto
const pick = (o, ks) => Object.fromEntries(ks.filter((k) => o[k] != null).map((k) => [k, o[k]]));
const few = (d) => ({
  modelli: (d.modelli || []).map((m) => pick(m, ['id', 'n', 't', 'l', 'p', 'u'])),
  vetrina: (d.vetrina || []).map((x) => pick(x, ['model', 'mode', 'type', 'name', 'cover', 'poster', 'prompt', 'fresh'])),
  strumenti: d.strumenti || {},
  pannelli: (d.pannelli || []).filter((p) => p && p.kind !== 'piano' && !p.test),
  listino: { packs: (d.listino.packs || []).map((p) => pick(p, ['id', 'name', 'credits', 'price_eur'])), plans: (d.listino.plans || []).map((p) => pick(p, ['id', 'name', 'levels', 'monthly', 'price_eur', 'price_year_eur'])),
    offers: (d.listino.offers || []).map((o) => pick(o, ['id', 'kind', 'plan', 'price', 'fullPrice', 'hours', 'months', 'endsAt'])), clip_per_hour: d.listino.clip_per_hour },
});

// i pezzi che possono cambiare dal vivo, coi nomi dei data-z della pagina
export function live(d) {
  setPublic(d.listino || {});
  return { off: offer(), pa1: wall(d, 0), pa2: wall(d, 1), pa3: wall(d, 2), tracce: tracks(d), prov: prov(d), per: period(), piani: plans(d), nota: note(), novita: novita(d) };
}
export function all(d) {
  const z = live(d), r = rows(d, 'video'), by = byId(d);
  return { pezzi: { ...z, icone: icons(), piat: plats(), cookie: cookieA(), dsc: DSC(20), mod: pickHtml(r[0] && by.get(r[0].m)), tela: tela(d), prog: progHtml(r), usc: ['h1', 'h2', 'h3'].map(clp).join(''), fila: ['g1', 'p3', 'g4', 'p5', 'g2', 'p7', 'p6', 'g3'].map(clp).join('') }, dati: few(d) };
}
