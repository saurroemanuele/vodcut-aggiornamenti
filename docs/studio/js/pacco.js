// NoonFrame Studio · i dati che viaggiano in un link (#da=…): JSON scritto in base64url. Li prepara la pagina d'ingresso del sito (docs/landing)
// e chi copia un link da dentro un'app; li legge arrivo.js, che controlla ogni campo.
export function pack(x) {
  let s = '';
  for (const b of new TextEncoder().encode(JSON.stringify(x))) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function unpack(s) {
  if (!/^[\w-]{4,40000}$/.test(s)) return null;
  try {
    const raw = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    const x = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))));
    return x && typeof x === 'object' && !Array.isArray(x) ? x : null;
  } catch (e) { return null; }   // tagliato o rovinato (una chat che spezza il link): si apre Studio e basta
}
