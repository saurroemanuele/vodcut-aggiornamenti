// NoonFrame Studio · quanto costa un video, o una foto, della stessa misura per tutti i modelli: serve a dire quanti se ne fanno coi crediti di un piano.
// Solo funzioni, dai prezzi veri (gen, op models). Le usano i prezzi di Studio (paywall.js) e la pagina d'ingresso del sito (docs/landing/dati.js):
// così dicono sempre gli stessi numeri.
export const SIZE = { v: { mode: 't2v', id: 'happywan', px: 720, sec: 5 }, f: { mode: 't2i', id: 'nano-banana-pro', px: 2048, sec: 1 } };   // id: quello di partenza
export const pxOf = (r) => (/K$/.test(r) ? 1024 : 1) * (parseFloat(r) || 0);   // '2K' e '1080p' si confrontano; 'base' (misura sola) vale 0
// un video (k = 'v') o una foto ('f') con quel modello, alla misura di SIZE o alla più vicina che ha: {c: crediti, sec: secondi, res}. null se non ne fa
export function costOf(m, k) {
  const z = SIZE[k], by = (m && m.ready !== false && !m.soon && m.prices && m.prices[z.mode]) || {}, rs = Object.keys(by).sort((a, b) => pxOf(a) - pxOf(b));
  if (!rs.length) return null;
  const res = rs.find((r) => pxOf(r) >= z.px) || rs[rs.length - 1], sec = Object.keys(by[res]).map(Number).sort((a, b) => Math.abs(a - z.sec) - Math.abs(b - z.sec) || b - a)[0], c = Number(by[res][sec]);
  return c > 0 ? { c, sec, res: pxOf(res) ? res : '' } : null;
}
