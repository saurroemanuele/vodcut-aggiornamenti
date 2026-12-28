// NoonFrame · un video dal computer o dal telefono al server delle clip, a pezzi. Senza dipendenze.
//
//   import { carica } from './carica.js';
//   const video = await carica(file, {
//     begin: (d) => fn('webclip', { op: 'upload_begin', ...d }, { auth: true }),
//     done: (d) => fn('webclip', { op: 'upload_done', ...d }, { auth: true }),
//     onProgress: (s) => { … },
//     signal,
//   });
//   // video è la risposta di upload_done, uguale a quella di estimate: { upload, title, duration, cost, balance, enough… }
//   await fn('webclip', { op: 'start', upload: video.upload, lang, opts }, { auth: true });
//
// Tre pezzi insieme. Se la connessione cade, il telefono cambia rete o il server riparte, riprova da solo e rimanda solo i
// pezzi che mancano. Se si chiude la scheda, scegliendo di nuovo lo stesso file si riparte da dove si era arrivati.
//
// Il campo del file: <input type="file" accept="video/*,.mkv,.flv,.ts,.mts,.m2ts">.
//
// onProgress riceve { fase, p, bytes, size, velocita, restano, fermo, ripreso, upload }:
//   fase       'preparo', 'carico' o 'controllo'
//   p          da 0 a 1: non torna mai indietro
//   velocita   byte al secondo; restano: secondi, null se ancora non si sa
//   fermo      true se la connessione non va (si riprende da soli)
//   ripreso    true se una parte del file era già arrivata
//   upload     id del caricamento. Chi rinuncia davvero: signal.abort() e poi op upload_drop { upload }
//
// Errori: quelli di begin e done escono come sono, col codice della funzione webclip. Quelli di qui sono ErroreCarica, con una
// frase già pronta in italiano e code: empty, moved, net, replaced, server, abort (con name 'AbortError', come fetch).

const MIB = 1048576;
const INSIEME = 3;
const ATTESE = [1, 2, 4, 8, 15, 30];          // secondi prima di riprovare, sempre di più
const AVVIO = 15;                             // secondi in cui si bussa ogni secondo: a riposo il server dei pezzi è spento, e si accende in 3 o 4
const GIRI = 25, GIRI_FUNZIONE = 5;           // tentativi di fila a vuoto prima di arrendersi: circa 10 minuti per i pezzi, mezzo per begin e done
const MUTO = 30, MUTO_MAX = 300;              // secondi di silenzio prima di dare per persa una connessione

const FRASI = {
  empty: 'Questo file è vuoto: scegli un altro video.',
  moved: 'Non riesco più a leggere il file: forse è stato spostato o cambiato. Sceglilo di nuovo.',
  net: 'La connessione non regge: riprova tra poco, si riparte da dove eri arrivato.',
  replaced: 'Questo caricamento non è più valido, forse ne hai iniziato un altro: scegli di nuovo il file.',
  server: 'Qualcosa non ha funzionato: riprova tra poco, si riparte da dove eri arrivato.',
  abort: 'Caricamento annullato.',
};

export class ErroreCarica extends Error {
  constructor(code, causa) {
    super(FRASI[code]);
    this.name = code === 'abort' ? 'AbortError' : 'ErroreCarica';
    this.code = code;
    if (code === 'abort' || code === 'net') this[code] = true;      // come gli errori di Studio
    if (causa) this.cause = causa;
  }
}

// Un no del server dei pezzi, o nessuna risposta (status 0)
class Guasto extends Error {
  constructor(status, code, dopo) {
    super('pezzi: ' + status + ' ' + code);
    Object.assign(this, { status, code, dopo });
  }
}

/** Impronta del file: peso, inizio, metà e fine. Dice al server se è lo stesso file di prima, senza leggerlo tutto. */
export async function impronta(file) {
  if (!globalThis.crypto || !crypto.subtle) return '';
  const da = file.size <= 3 * MIB ? [file] : [0, Math.floor((file.size - MIB) / 2), file.size - MIB].map((a) => file.slice(a, a + MIB));
  const h = await crypto.subtle.digest('SHA-256', await new Blob(['nf1|' + file.size + '|'].concat(da)).arrayBuffer());
  return Array.from(new Uint8Array(h), (x) => x.toString(16).padStart(2, '0')).join('');
}

export async function carica(file, { begin, done, onProgress, signal }) {
  if (!file || !file.size) throw new ErroreCarica('empty');
  const vivi = new Set();                     // richieste in corso
  const volo = new Map();                     // pezzo → byte già partiti
  const sveglie = new Set();                  // attese che finiscono prima se torna la rete
  const rete = navigator.connection;
  const s = { fase: 'preparo', p: 0, bytes: 0, size: file.size, velocita: 0, restano: null, fermo: false, ripreso: false, upload: null };
  let arrivati = 0, moto = 0, giri = 0, detto = 0, campioni = [], tipo = rete && rete.type;
  let limite = 120;                           // secondi per la risposta a un pezzo uscito tutto: dopo il primo si sa quanto è lenta la linea
  let stop = null, cancello = null, blocco = null, finito = false, annulla;
  const annullato = new Promise((ok, ko) => { annulla = ko; });
  annullato.catch(() => {});

  // ---- quello che si racconta alla pagina
  function dillo(cambia) {
    Object.assign(s, cambia);
    const ora = Date.now();
    if (!cambia && ora - detto < 200) return;
    detto = ora;
    let b = arrivati;
    volo.forEach((x) => { b += 0.9 * x; });   // un pezzo conta per intero quando il server dice che c'è, non quando è uscito da qui
    s.bytes = Math.max(s.bytes, Math.min(Math.round(b), file.size));
    s.p = s.bytes / file.size;
    if (s.fase === 'carico') {
      // velocità degli ultimi venti secondi
      if (!campioni.length || ora - campioni[campioni.length - 1].t > 500) campioni.push({ t: ora, b: s.bytes });
      while (campioni.length > 2 && ora - campioni[0].t > 20000) campioni.shift();
      const dt = ora - campioni[0].t;
      s.velocita = dt > 0 && !s.fermo ? Math.round((s.bytes - campioni[0].b) * 1000 / dt) : 0;
      s.restano = dt > 3000 && s.velocita > 0 ? Math.ceil((file.size - s.bytes) / s.velocita) : null;
    } else {
      s.velocita = 0;
      s.restano = null;
    }
    if (onProgress) try { onProgress(Object.assign({}, s)); } catch (e) { console.error(e); }
  }

  // ---- riprovare
  const ferma = () => { vivi.forEach((x) => x.abort()); };
  const sveglia = () => { sveglie.forEach((f) => f()); };
  const pausa = (ms) => new Promise((ok) => {
    const f = () => { clearTimeout(t); sveglie.delete(f); ok(); };
    const t = setTimeout(f, ms);
    sveglie.add(f);
  });
  // rete caduta, server occupato o che si sta accendendo (a riposo è spento, e il primo no non è nemmeno leggibile dal browser)
  const passa = (e) => (e instanceof Guasto ? !e.status || e.status === 408 || e.status === 429 || e.status >= 500 || e.code === 'misura'
    : e.status ? e.status >= 500 && ['', 'http', 'busy', 'down', 'internal'].includes(e.code || '')
      : !!e.net || e.name === 'TypeError' || e.name === 'TimeoutError');
  const arreso = (e) => (e instanceof Guasto ? new ErroreCarica(e.status ? 'server' : 'net', e) : e.status || e.net ? e : new ErroreCarica('net', e));

  const via = () => navigator.onLine === false;

  // dal: da quando si aspetta che il server si accenda. 0: è già acceso
  async function attesa(e, quanti, dal) {
    if (via()) {                              // senza rete si aspetta e basta: non è un tentativo
      dillo({ fermo: true });
      for (let i = 0; i < 30 && via() && !stop; i++) await pausa(1000);       // l'evento online non arriva in tutti i browser
      return;
    }
    const avvio = Date.now() - dal < 1000 * AVVIO;        // questi tentativi non contano
    if (!avvio && ++giri > quanti) throw arreso(e);
    if (giri > (s.fase === 'preparo' && !dal ? 4 : 1)) dillo({ fermo: true });
    await pausa(1000 * Math.max(e.dopo || 0, avvio ? 1 : ATTESE[Math.min(giri, ATTESE.length) - 1]) * (0.8 + 0.4 * Math.random()));
  }

  // Fa una cosa finché non riesce. L'attesa è una per tutti: tre pezzi che cadono insieme sono un tentativo solo.
  // Un no vero ferma anche gli altri pezzi
  async function insisti(fa, quanti, dal = 0) {
    try {
      for (;;) {
        while (cancello) await cancello;
        if (stop) throw stop;
        try {
          const r = await Promise.race([fa(), annullato]);
          giri = 0;
          if (s.fermo && !cancello) { campioni = []; dillo({ fermo: false }); }     // con l'attesa in corso è la risposta a un pezzo di prima
          return r;
        } catch (e) {
          if (stop || !passa(e)) throw e;
          if (!cancello) cancello = Promise.race([attesa(e, quanti, dal), annullato]).finally(() => { cancello = null; });
        }
      }
    } catch (e) {
      if (!stop) { stop = e; ferma(); }
      throw stop;
    }
  }

  // ---- una richiesta al server dei pezzi. XMLHttpRequest perché fetch non dice quanti byte sono partiti
  function chiedi(metodo, url, token, corpo, su) {
    return new Promise((ok, ko) => {
      const x = new XMLHttpRequest();
      let ultimo = Date.now(), guardia = 0, uscito = false;
      const fine = (f, v) => { clearInterval(guardia); vivi.delete(x); f(v); };
      x.open(metodo, url);
      x.setRequestHeader('Authorization', 'Bearer ' + token);
      if (corpo) {
        x.setRequestHeader('Content-Type', 'application/octet-stream');
        x.upload.onprogress = (e) => { ultimo = moto = Date.now(); uscito = e.loaded >= corpo.byteLength; su(e.loaded); };
      }
      x.onload = () => {
        moto = Date.now();
        let j = {};
        try { j = JSON.parse(x.responseText) || {}; } catch (e) { /* non ha risposto il nostro server */ }
        if (x.status === 200 && j.ok) fine(ok, j);
        else if (j.code === 'chiuso') fine(ok, { closed: true });     // il file c'è già tutto
        else fine(ko, new Guasto(x.status === 200 ? 0 : x.status, j.code || '', Number(x.getResponseHeader('Retry-After')) || 0));
      };
      x.onerror = x.onabort = () => fine(ko, new Guasto(0, '', 0));
      // una connessione morta non sempre dà errore. Se non si muove più niente si chiudono tutte, che la rete è la stessa, e si
      // riprova; se si muovono solo gli altri pezzi, questa si chiude dopo il triplo. Un pezzo già uscito tutto ha più tempo: può
      // averlo preso un antivirus, che lo manda piano. E se non basta, la volta dopo ne ha il doppio
      guardia = setInterval(() => {
        const ora = Date.now(), troppo = 1000 * (uscito ? limite : MUTO);
        if (ora - ultimo <= troppo) return;
        if (ora - moto > troppo) {
          if (uscito) limite = Math.min(2 * limite, MUTO_MAX);
          giri += 2;                          // è già costato tempo: vale come tre tentativi
          ferma();
        } else if (ora - ultimo > 3 * troppo) x.abort();
      }, 2000);
      vivi.add(x);
      x.send(corpo || null);
    });
  }

  // ---- i pezzi che mancano, tre alla volta (manca: li ha già detti il server)
  async function manda(p, manca) {
    const su = p.url + '?u=' + p.upload;
    const peso = (n) => Math.min(p.part, file.size - n * p.part);
    if (!manca) {
      // chiederlo sveglia anche il server: i pezzi partono solo quando risponde
      const c = await insisti(() => chiedi('GET', su + (p.resumed ? '&r=1' : ''), p.token), GIRI, Date.now());
      const ci = new Set(c.have);
      manca = c.closed ? [] : Array.from({ length: p.parts }, (_, n) => n).filter((n) => !ci.has(n));
    }
    volo.clear();
    campioni = [];
    arrivati = file.size - manca.reduce((t, n) => t + peso(n), 0);
    dillo({ fase: 'carico', upload: p.upload, ripreso: s.ripreso || (!!p.resumed && arrivati > 0) });
    const coda = manca.slice();
    // il pezzo si legge prima di mandarlo: così un file spostato non sembra un problema di rete, e parte proprio quel pezzo in
    // tutti i browser (WebKit su Windows, con file.slice dentro send, manda sempre l'inizio del file)
    const leggi = (n) => file.slice(n * p.part, n * p.part + peso(n)).arrayBuffer()
      .catch((e) => { throw via() ? new Guasto(0, '', 0) : new ErroreCarica('moved', e); });
    const corsia = async () => {
      while (coda.length) {
        const n = coda.shift();
        await insisti(async () => {
          volo.delete(n);
          const dati = await leggi(n);
          if (stop) throw stop;
          const da = Date.now();
          await chiedi('POST', su + '&n=' + n, p.token, dati, (b) => { volo.set(n, b); dillo(); });
          // il doppio di quanto ci ha messo questo, come se fosse un pezzo intero (l'ultimo è più corto)
          limite = Math.max(MUTO, Math.min(2 * (Date.now() - da) / 1000 * p.part / dati.byteLength, MUTO_MAX));
        }, GIRI);
        volo.delete(n);
        arrivati += peso(n);
        dillo();
      }
    };
    await Promise.allSettled(Array.from({ length: INSIEME }, corsia));
    if (stop) throw stop;
  }

  async function vai() {
    dillo({});
    const fp = await impronta(file).catch((e) => { throw new ErroreCarica('moved', e); });
    for (let permessi = 0; ; permessi++) {
      if (signal && signal.aborted) throw new ErroreCarica('abort');
      const p = await insisti(() => begin({ name: file.name, size: file.size, type: file.type, fp }), GIRI_FUNZIONE);
      if (!p || !p.upload || !p.url || !(p.part > 0)) throw new ErroreCarica('server');
      s.upload = p.upload;
      try {
        for (let volte = 0, manca = p.ready ? [] : null; volte < 6; volte++) {
          if (!manca || manca.length) await manda(p, manca);
          arrivati = file.size;
          dillo({ fase: 'controllo' });
          const r = await insisti(() => done({ upload: p.upload }), GIRI_FUNZIONE);
          if (!Array.isArray(r.missing)) return r;
          manca = r.missing;                  // il server è ripartito prima di salvare qualche pezzo: si rimandano quelli
        }
        throw new ErroreCarica('server');
      } catch (e) {
        if (!(e instanceof Guasto)) throw e;
        // 401: il permesso è scaduto (dura 6 ore). Se ne chiede un altro e si va avanti da dove si era
        if (e.status !== 401 || permessi >= 5) throw new ErroreCarica(e.status === 410 ? 'replaced' : 'server', e);
        stop = null;
      }
    }
  }

  // ---- telefono: schermo acceso finché si carica; tornando sulla pagina o ritrovando la rete non si aspetta
  const acceso = () => {
    if (!navigator.wakeLock || document.visibilityState !== 'visible') return;
    navigator.wakeLock.request('screen').then((b) => { if (finito) b.release(); else blocco = b; }).catch(() => {});
  };
  const vista = () => { if (document.visibilityState === 'visible') { acceso(); sveglia(); } };
  // dal Wi-Fi alla rete mobile: le connessioni di prima sono perse, inutile aspettare che se ne accorgano
  const cambio = () => { if (rete.type !== tipo) { tipo = rete.type; if (tipo !== 'none') ferma(); } };
  const basta = () => { stop = new ErroreCarica('abort'); annulla(stop); ferma(); };

  if (signal) {
    if (signal.aborted) throw new ErroreCarica('abort');
    signal.addEventListener('abort', basta);
  }
  addEventListener('online', sveglia);
  document.addEventListener('visibilitychange', vista);
  if (rete && rete.addEventListener) rete.addEventListener('change', cambio);
  acceso();
  const orologio = setInterval(() => { if (s.fase === 'carico') dillo(); }, 1000);      // anche se non si muove niente
  try {
    return await vai();
  } finally {
    finito = true;
    clearInterval(orologio);
    if (signal) signal.removeEventListener('abort', basta);
    removeEventListener('online', sveglia);
    document.removeEventListener('visibilitychange', vista);
    if (rete && rete.removeEventListener) rete.removeEventListener('change', cambio);
    if (blocco) blocco.release().catch(() => {});
    sveglia();
  }
}
