// NoonFrame · pagina d'ingresso: i dati che cambiano da soli, dalla forma del server a quella che serve per disegnarli (pezzi.js).
// Li usa il browser, quando arrivano le risposte fresche, e tools/landing/prepara.mjs, quando si genera la pagina: stessi dati, stesso disegno.
// Solo funzioni: qui non si chiede e non si salva niente.
import { logoKey, makerOf, mname } from '../studio/js/ui.js';
import { cleanShow, lite, cleanTools, arrange, okLink } from '../studio/js/vetrina.js';
import { costOf } from '../studio/js/conti.js';

// gli strumenti che partono da una frase, coi nomi delle pagine di Studio, e il modo di ognuno nel listino dei modelli
export const TOOLS = ['crea', 'foto', 'voce', 'musica', 'sfx'];
const MODE = { crea: 't2v', foto: 't2i', voce: 'tts', musica: 'music', sfx: 'sfx' };
const arr = (x) => (Array.isArray(x) ? x : []);
const vals = (o) => arr(o && o.values).filter((x) => typeof x === 'string' || typeof x === 'number');

// ------------------------------------------------------------ i modelli (funzione gen, op models)
// quanto costa al minimo, come nelle liste di Studio (fromPrice in work.js): al secondo, a immagine, ogni mille caratteri, al minuto
function from(m, mode) {
  const p = (m.prices || {})[mode] || {}, r = m.rates || {}, num = (l) => l.map(Number).filter((x) => x > 0);
  if (mode === 't2v') {
    const l = Object.values(p).flatMap((row) => Object.entries(row || {}).map(([d, c]) => Number(c) / Number(d))).filter((x) => x > 0 && Number.isFinite(x));
    return l.length ? [Math.ceil(Math.min(...l)), 's'] : null;
  }
  if (mode === 't2i') {
    const l = num([...Object.values(p).flatMap((row) => Object.values(row || {})), ...(r.per_image && typeof r.per_image === 'object' ? Object.values(r.per_image) : [])]);
    return l.length ? [Math.min(...l), 'img'] : null;
  }
  const [k, u] = { tts: ['per_1k_chars', 'k'], music: ['per_min', 'min'], sfx: ['audio_s', 's'] }[mode];
  return r[k] > 0 ? [Number(r[k]), u] : null;
}
// solo quelli che oggi funzionano da una frase, nell'ordine del server: {id, n: nome, t: strumento, c: chi lo fa, l: logo, p: [da, unità], a: formati,
// u: [crediti, secondi, qualità] di un video o di una foto della misura uguale per tutti (docs/studio/js/conti.js), per dire quanti se ne fanno}
export function models(list) {
  const out = [];
  for (const m of arr(list)) {
    if (!m || typeof m.id !== 'string' || typeof m.name !== 'string' || m.soon || !m.ready) continue;
    const t = TOOLS.find((x) => arr(m.modes).includes(MODE[x]) && (m.params || {})[MODE[x]]), p = t && from(m, MODE[t]);
    if (!p) continue;
    const a = vals(m.params[MODE[t]].aspect_ratio), o = { id: m.id.slice(0, 60), n: mname(m.name).slice(0, 60), t, c: makerOf(m).slice(0, 40), l: logoKey(m), p };
    if (a.length > 1) o.a = a;
    const u = t === 'crea' || t === 'foto' ? costOf(m, t === 'crea' ? 'v' : 'f') : null;
    if (u) o.u = [u.c, u.sec, u.res];
    out.push(o);
  }
  return out;
}

// ------------------------------------------------------------ la vetrina: i modelli nuovi, ognuno col suo video (studio_showcase_get e studio_tools_get)
// HappyWan ha una scheda fissa in Studio, le altre le decide il pannello: qui stanno insieme, nell'ordine del pannello e senza quelle nascoste
export function shows(list, tools, ms) {
  const T = cleanTools(tools && typeof tools === 'object' ? tools : {}), by = new Map(arr(ms).map((m) => [m.id, m])), hw = by.get('happywan');
  // un film messo in vetrina da solo pesa anche 14 MB: qui entra quando ha la sua copia leggera (lite). Se quelli pronti sono meno di due valgono tutti
  const all = arr(list).map(cleanShow).filter(Boolean).map(lite).filter((x) => x.video && by.has(x.model)), ready = all.filter((x) => x.lite);
  const l = (ready.length > 1 ? ready : all)
    .map((x) => ({ id: x.model, n: by.get(x.model).n || x.name, prompt: x.prompt, src: x.cover, poster: x.poster, fresh: x.fresh, m: by.get(x.model), vt: true, bk: 'm:' + x.model }));
  if (hw && !T.hide.has('happywan') && !l.some((x) => x.id === 'happywan')) {
    const md = T.media['hw-ronin'];
    l.push({ id: 'happywan', n: hw.n, prompt: '', src: md ? md.src : '/studio/media/hw-ronin.mp4', poster: md ? md.poster || '' : '/studio/media/hw-ronin.jpg', fresh: false, m: hw, hk: 'happywan' });
  }
  return arrange(l, T.order).map((x) => ({ ...x, blue: T.blue[x.bk || x.hk] }));
}

// ------------------------------------------------------------ Novità scritte dal pannello (studio_panels_get): la scheda dei crediti qui non serve, ci sono i piani
export function news(list) {
  return arr(list).filter((p) => p && typeof p === 'object' && p.kind !== 'piano' && !p.test && (!p.ends_at || new Date(p.ends_at) > new Date()))
    .filter((p) => p.text && typeof p.text === 'object' && (okLink(p.link) || p.kind === 'discord' || p.kind === 'creators')).slice(0, 6);
}

// l'impronta di un pezzo disegnato: dal vivo si ridisegna solo quello che è cambiato davvero
export function mark(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
