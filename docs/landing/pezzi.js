// NoonFrame · pagina d'ingresso: i pezzi che si disegnano dai dati. Un disegno solo, usato due volte: quando si genera la pagina (tools/landing/
// prepara.mjs), così Google li legge e niente salta mentre si carica, e nel browser, se dal pannello admin o dal listino è cambiato qualcosa (vivo.js).
// Solo stringhe: qui non si tocca la pagina e non si chiede niente a nessuno.
import { CFG, LOCALE, t, eur } from '../studio/js/core.js';
import { esc, ic, fmt, mlogo, M, I, DSC, cookieA } from '../studio/js/ui.js';
import { SOURCES, PLAT, platLogo } from '../studio/js/clip-link.js';
import { titleHtml, panelLink, panelSrc, extLink } from '../studio/js/vetrina.js';
import { setPublic, salePlans, offerForPlan, offPrice, clipHour, D } from '../studio/js/data.js';
import { SIZE } from '../studio/js/conti.js';
import { shows, news, TOOLS } from './dati.js';

export const L = '/landing/media/';
// il nome di ogni strumento, quello delle pagine di Studio
export const NAME = { crea: 'nav.video', foto: 'nav.images', voce: 'tr.tts.short', musica: 'tr.music.short', sfx: 's.sfx' };

// ------------------------------------------------------------ immagini e suoni nostri, ognuno con la frase da cui è nato
// Un modello, un'immagine fatta davvero da lui: se il modello non c'è più, la sua riga non si vede. po: il punto da tenere in vista sul computer
const FOTO = [
  { m: 'nano-banana-3', i: L + 'nano-banana-3', w: 1, p: 'lp.x.nb', po: '50% 30%' },
  { m: 'nano-banana-pro', i: M + 'ex-fulmini', p: 's.ex.foto.8', po: '70% 30%', pt: '74% 40%' },
  { m: 'seedream-55', i: L + 'seedream-55', w: 1, p: 'lp.x.sd', po: '50% 40%' },
  { m: 'flux-31-img', i: L + 'flux-31-img', w: 1, p: 'lp.x.fx', po: '50% 40%' },
  { m: 'kling-image-4', i: L + 'kling-image-4', w: 1, p: 'lp.x.kl', po: '50% 40%' },
];
const SUONI = [
  { t: 'voce', v: M + 'mu-voce', p: 's.ex.voce.4', po: '70% 30%', pt: '66% 30%' },
  { t: 'musica', v: M + 'mu-musica', p: 's.ex.musica.2', po: '70% 40%', pt: '70% 40%' },
  { t: 'sfx', v: M + 'ex-fulmine', p: 's.ex.sfx.5', po: '60% 40%', pt: '60% 40%' },
];

// ------------------------------------------------------------ dai dati a quello che si vede
const byId = (d) => new Map((d.modelli || []).map((m) => [m.id, m]));
// il programma della prima scena: {m: modello, t: strumento, html: nome a due colori, f: {v, p} video o {i, it} immagine, x: la frase, fresh}
export function rows(d, kind) {
  const by = byId(d);
  if (kind === 'foto') {
    return FOTO.filter((o) => by.has(o.m)).map((o) => ({ m: o.m, t: 'foto', html: titleHtml(by.get(o.m).n), x: t(o.p), f: { i: o.i + (o.w ? '.webp' : '.jpg'), it: o.i + (o.w ? '-t.webp' : '.jpg'), po: o.po, pt: o.pt } }));
  }
  if (kind === 'audio') return SUONI.map((o) => ({ t: o.t, html: esc(t(NAME[o.t])), x: t(o.p), f: { v: o.v + '.mp4', p: o.v + '.jpg', po: o.po, pt: o.pt } }));
  return shows(d.vetrina, d.strumenti, d.modelli).slice(0, 8)
    .map((s) => ({ m: s.id, t: 'crea', html: titleHtml(s.n, s.blue), x: s.prompt || t('lp.x.hw'), f: { v: s.src, p: s.poster }, fresh: s.fresh }));
}
export const progHtml = (l) => l.map((r, i) => `<button type="button" class="pr" data-i="${i}" aria-pressed="false"><span class="pr-n">${r.html}<b></b></span></button>`).join('');

// quanti se ne fanno coi crediti di un piano, con quel modello alla misura uguale per tutti (conti.js). u = [crediti, secondi, qualità]
export const many = (m, credits) => (m && m.u ? Math.floor(credits / m.u[0]) : 0);
export const sized = (m) => t('lp.pi.mis', { s: fmt(m.u[1]), r: m.u[2] || '' }).replace(/\s+/g, ' ');
export const nVideo = (n) => t(n === 1 ? 'pl.n.v1' : 'pl.n.v');
// il modello da cui parte il conto: quello di Studio
export const first = (d) => byId(d).get(SIZE.v.id) || (d.modelli || []).find((m) => m.t === 'crea' && m.u) || null;

// ------------------------------------------------------------ tutti i modelli: i fotogrammi accesi sono quelli nuovi, ognuno col suo video
function prov(d) {
  const ms = d.modelli || [], sh = shows(d.vetrina, d.strumenti, ms).slice(0, 10), on = new Set(sh.map((s) => s.id));
  const n = (x) => ms.filter((m) => m.t === x).length;
  const film = (s) => `<button type="button" class="pv film" data-m="${esc(s.id)}" data-t="crea"><video data-src="${esc(s.src)}"${s.poster ? ` data-poster="${esc(s.poster)}"` : ''} muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"></video>${mlogo(s.m.l)}<span class="pv-n">${titleHtml(s.n, s.blue)}</span></button>`;
  const one = (m) => `<button type="button" class="pv" data-m="${esc(m.id)}" data-t="${m.t}">${mlogo(m.l)}<span class="pv-n">${esc(m.n)}</span></button>`;
  const head = esc(t('lp.mo.t', { n: fmt(ms.length) })).replace(/(\S+)$/, '<i>$1</i>');
  return `<div class="prov-t"><h2 class="xl">${head}</h2><div class="prov-f" role="group" aria-label="${esc(t('lp.mo.solo'))}">${TOOLS.filter(n).map((x) => `<button type="button" data-f="${x}" aria-pressed="false">${esc(t(NAME[x]))}<b>${n(x)}</b></button>`).join('')}</div></div>`
    + `<div class="prov-x"><div class="prov" role="group" aria-label="${esc(t('menu.models'))}"><span class="pv-s" aria-hidden="true"></span>${sh.map(film).join('')}${ms.filter((m) => !on.has(m.id)).map(one).join('')}</div></div>`;
}

// ------------------------------------------------------------ i piani, misurati in pellicola: la striscia è lunga quanti video ci fai
const slot = (key, at, html, vars) => esc(t(key, { ...vars, [at]: '\u0001' })).replace('\u0001', html);
function plans(d) {
  const l = salePlans().map((p) => ({ p, c: p.levels[0].credits, many: p.levels.length > 1 })), top = Math.max(...l.map((x) => x.c)), m = first(d), hour = clipHour();
  return l.map(({ p, c, many: more }) => {
    const price = `<b>${esc(eur(p.levels[0].price))}</b>`, n = many(m, c);
    return `<a class="pia-r" href="${esc(CFG.links.studio)}#piani" data-cr="${c}" style="--q:${(c / top).toFixed(4)}"><span class="pia-a"><span class="pia-h">${esc(p.name)}</span><span class="pia-p">${more ? slot('lp.pi.da', 'p', price) : price} ${esc(t('pay.per_month'))}</span></span>`
      + `<span class="pia-f" aria-hidden="true"><canvas></canvas></span><span class="pia-v"><span class="pia-n"><b>${fmt(n)}</b> <span>${esc(nVideo(n))}</span></span><span class="pia-o">${esc(t('lp.pi.ore', { n: fmt(Math.floor(c / hour)) }))}</span></span>${ic('arrow', 26)}</a>`;
  }).join('');
}
const list = (l) => (l.length > 1 && Intl.ListFormat ? new Intl.ListFormat(LOCALE, { type: 'disjunction' }).format(l) : l.join(', '));
// sotto i piani: lo sconto del primo mese, se c'è (non per chi è già entrato: il suo lo dice Studio), e le ricariche per chi vuole solo le clip
function note() {
  const o = salePlans().map((p) => [p, offerForPlan(p.id)]).filter(([, x]) => x && x.once && x.price < x.fullPrice), pk = D.packs.map((p) => p.price).filter((x) => x > 0), out = [];
  if (o.length) {
    const l = list(o.map(([p, x]) => eur(offPrice(p.levels[0], x)))), h = Math.min(...o.map(([, x]) => x.hours || 0));
    out.push(`<span class="so">${esc(h > 0 ? t('lp.pi.off', { l, h: fmt(h) }) : t('lp.pi.off0', { l }))} </span>`);
  }
  if (pk.length) out.push(`<span>${esc(t('lp.pi.ric', { p: eur(Math.min(...pk)) }))}</span> `);
  return out.join('') + `<a href="${esc(CFG.links.studio)}#piani">${esc(t('hc.go.piani'))}</a>`;
}

// ------------------------------------------------------------ Novità scritte dal pannello: una metà di schermo ognuna. Senza, la scena non c'è
const POINT = { creators: '66% 50%' };
function novita(d) {
  return news(d.pannelli).map((p) => {
    const x = p.text, s = (k) => (typeof x[k] === 'string' ? x[k].trim() : ''), title = s('title') || [s('l1'), s('l3')].filter(Boolean).join(' '), link = panelLink(p), m = panelSrc(p);
    if (!title || !link) return '';
    const url = link[0] === '#' ? CFG.links.studio + link : link, out = extLink(url), at = ` style="object-position:${POINT[p.kind] || '50% 50%'}"`;
    return `<a class="nv" href="${esc(url)}"${out ? ' target="_blank" rel="noopener"' : ''}><span class="nv-m">${m.img ? `<img src="${esc(m.img)}" alt="" loading="lazy" decoding="async"${at}>`
      : `<video data-src="${esc(m.src)}"${m.poster ? ` data-poster="${esc(m.poster)}"` : ''} muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"${at}></video>`}</span><h3>${esc(title)}</h3><span class="frec"><span>${esc(s('cta') || t('tr.open'))}</span>${ic(out ? 'ext' : 'arrow', 22)}</span></a>`;
  }).join('');
}

// ------------------------------------------------------------ pezzi che non cambiano dal vivo: li scrive solo il generatore
const video = (n, at) => `<video data-src="${M}${n}.mp4" data-poster="${M}${n}.jpg" muted loop playsinline preload="none" tabindex="-1" aria-hidden="true"${at ? ` style="object-position:${at}"` : ''}></video>`;
const HOOK = { h1: 'cl2.x.h1.h', h2: 'cl2.x.h2.h', h3: 'cl2.x.h3.h', g1: 'cl2.x.g1.h', p3: 'cl2.x.p3.h', g4: 'cl2.x.g4.h', p5: 'cl2.x.p5.h', g2: 'cl2.x.g2.h', p7: 'cl2.x.p7.h', p6: 'cl2.x.p6.h', g3: 'cl2.x.g3.h' };
const clp = (id) => `<figure class="clp" data-id="${id}">${video('clip/' + id)}<canvas role="img" aria-label="${esc(t(HOOK[id]))}"></canvas></figure>`;
const RIGA = ['ex-oro', 'ex-fulmini', 'nb-spadaccina', 'nb-gatto', 'ex-fiamma', 'nb-drago', 'ex-treno', 'nb-ritratto', 'nb-astronauta'];
const FES = [['foto'], ['voce', 'mu-voce', '50% 24%'], ['musica', 'mu-musica', '50% 34%'], ['sfx', 'ex-fulmine', '50% 30%']];
const fes = () => FES.map(([x, v, at]) => `<button type="button" class="fes" data-t="${x}"><span class="fes-m">${v ? video(v, at) : `<span class="fes-n">${[...RIGA, ...RIGA].map((i) => `<img data-src="${L}riga/${i}.webp" width="800" height="450" alt="">`).join('')}</span>`}</span><span class="xl">${esc(t(NAME[x]))}</span>${ic('arrow', 34)}</button>`).join('');
// la prima copertina è già nella pagina: si vede subito, e il film le parte sopra
const tela = (d) => { const r = rows(d, 'video')[0]; return r && r.f.p ? `<img class="fl viva" src="${esc(r.f.p)}" alt="" fetchpriority="high">` : ''; };

// le icone che la pagina scrive da sola: gli stessi disegni di Studio, una volta sola in cima, e <use href="#i-…"> dove servono
const PEN = '<path d="M4.4 6.6h9.4M4.4 12h6M4.4 17.4h3.8"/><path class="f" d="m10.9 16.9 7-7 2.3 2.3-7 7-2.9.6Z"/><path d="m10.9 16.9 7-7a1.63 1.63 0 0 1 2.3 2.3l-7 7-2.9.6Z"/>';
const icons = () => [['crea', PEN], ...['s-clip', 's-video', 's-img', 's-voce', 's-ig', 'arrow', 'chev', 'upload', 'x', 'globe', 'copy'].map((k) => [k, I[k]])]
  .map(([k, d]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${d}</symbol>`).join('');
const plats = () => SOURCES.map((p) => `<span data-p="${p}">${platLogo(p, 16)}${p === 'drive' ? 'Google Drive' : esc(PLAT[p])}</span>`).join('');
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
  return { prov: prov(d), piani: plans(d), nota: note(), novita: novita(d) };
}
export function all(d) {
  const z = live(d), r = rows(d, 'video'), m = first(d), by = byId(d);
  return { pezzi: { ...z, icone: icons(), piat: plats(), cookie: cookieA(), dsc: DSC(20), mod: pickHtml(r[0] && by.get(r[0].m)), pmod: pickHtml(m), mis: m ? esc(sized(m)) : '', tela: tela(d), prog: progHtml(r), usc: ['h1', 'h2', 'h3'].map(clp).join(''), fila: ['g1', 'p3', 'g4', 'p5', 'g2', 'p7', 'p6', 'g3'].map(clp).join(''), fes: fes() }, dati: few(d) };
}
