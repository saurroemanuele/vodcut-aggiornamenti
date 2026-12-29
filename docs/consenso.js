// NoonFrame · finestra dei cookie, una sola per tutto il sito: Studio, landing, pagina clip (nelle altre pagine si apre dal link «Cookie»).
// Qui si decide che cosa si può salvare e contare; chi lo fa davvero chiede a NFConsenso.puo() ogni volta.
// - Necessari: accesso, sicurezza, lingua, preferenze. Sempre attivi.
// - Statistiche anonime (site-hit e i segni nf.step.*): legittimo interesse, contano finché la persona non le spegne.
// - Inviti dei creator (nf.aff): sul dispositivo solo col consenso. Senza, il codice vale per questa visita: resta in memoria e
//   nell'indirizzo (?ref=CODICE) e passa alle altre pagine coi link. Quello scritto a mano si ricorda: l'ha chiesto la persona.
// Con Global Privacy Control o Do Not Track le due voci restano spente e la finestra non esce da sola.
// Si carica con data-auto dove la finestra deve uscire da sola, prima degli script che la usano. A ogni scelta parte l'evento «nf-consenso»
// su document; NFConsenso.attesa è vero finché la finestra aspetta una risposta. Se cambiano le voci si alza V e si chiede di nuovo a tutti.
(function () {
  'use strict';
  if (window.NFConsenso) return;
  const V = 1, SEI_MESI = 184 * 864e5, KEY = 'nf.consenso';
  const AFF = 'nf.aff', UN_MESE = 30 * 864e5, CODICE = /^[A-Z0-9]{3,20}$/, SEGNI = /^nf\.(step\.|pwtrial$)/;
  const root = document.documentElement, tag = document.currentScript;
  const CORNICE = (() => { try { return window.top !== window.self; } catch (e) { return true; } })();
  const GPC = !!navigator.globalPrivacyControl || navigator.doNotTrack === '1';
  const mem = {   // senza localStorage (browser chiusi, modalità privata) vale quello che c'è in pagina
    get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* resta in pagina */ } },
    del(k) { try { localStorage.removeItem(k); } catch (e) { /* idem */ } },
  };

  // ------------------------------------------------------------ la scelta
  let scelta = letta(), aspetta = false;
  function letta() {
    const x = mem.get(KEY);
    return x && Number(x.at) > 0 ? { v: x.v, at: Number(x.at), statistiche: x.statistiche === true, creator: x.creator === true } : null;
  }
  const vale = () => !!scelta && scelta.v === V && Date.now() - scelta.at < SEI_MESI;
  function puo(k) {
    if (GPC) return k === 'necessari';
    if (k === 'statistiche') return !scelta || scelta.statistiche;   // un no scaduto resta un no finché non si risponde di nuovo (la stessa regola sta in tools/consenso.py, CONTA)
    if (k === 'creator') return vale() && scelta.creator;
    return k === 'necessari';
  }
  // ancora: vale già, ma se la finestra era lì ad aspettare la risposta arriva quando si chiude
  function scegli(statistiche, creator, ancora) {
    if (!GPC) { scelta = { v: V, at: Date.now(), statistiche, creator }; mem.set(KEY, scelta); }
    segui(ancora);
  }
  // quello che c'è nel browser segue la scelta: si tolgono i segni delle statistiche e il codice del creator, oppure il codice si salva
  function segui(ancora) {
    if (!ancora) aspetta = false;
    if (!puo('statistiche')) {
      try { Object.keys(sessionStorage).forEach((k) => { if (SEGNI.test(k)) sessionStorage.removeItem(k); }); } catch (e) { /* niente da togliere */ }
    }
    const x = CORNICE ? null : codice.leggi();
    if (x) codice.scrivi(x);
    if (!aspetta) document.dispatchEvent(new CustomEvent('nf-consenso', { detail: { statistiche: puo('statistiche'), creator: puo('creator') } }));
  }

  // ------------------------------------------------------------ il codice del creator: {c, at} più quello che ci aggiunge chi lo passa al server
  let aff = null;
  const buono = (x) => !!x && CODICE.test(x.c) && Date.now() - x.at < UN_MESE;
  const salvato = () => { const x = mem.get(AFF); return buono(x) ? x : null; };
  function indirizzo() {
    if (CORNICE) return '';
    try {
      const q = new URLSearchParams(location.search), c = (q.get('via') || q.get('ref') || '').trim().toUpperCase();
      return CODICE.test(c) ? c : '';
    } catch (e) { return ''; }
  }
  const codice = {
    leggi() {
      const x = salvato(), c = x || aff ? '' : indirizzo();
      if (x) aff = x; else if (c) aff = { c, at: Date.now() };
      return buono(aff) ? aff : null;
    },
    salvato: () => !!salvato(),
    scrivi(x) {
      aff = x || null;
      if (aff && (aff.typed || puo('creator'))) mem.set(AFF, aff); else mem.del(AFF);
    },
    // un indirizzo del sito col codice in fondo, per chi cambia pagina da uno script: quando non è salvato, o sempre se si va in un altro browser
    porta(u, sempre) {
      const x = codice.leggi();
      if (!x || x.ok === false || (salvato() && !sempre)) return u;
      try {
        const a = new URL(u, location.href);
        if (a.origin !== location.origin || a.searchParams.has('ref')) return u;
        a.searchParams.set('ref', x.c);
        return a.href;
      } catch (e) { return u; }
    },
  };
  if (!CORNICE) {
    // gli appunti per tornare da Google (dentro può esserci il codice) valgono 15 minuti: chi non è tornato non se li tiene
    const g = Number(mem.get('nf.login')) || 0;
    if (g && Date.now() - g > 9e5) ['nf.login', 'nf.back', 'nf.studio.route'].forEach(mem.del);
    const c = indirizzo(), x = salvato();
    if (c && !(x && x.c === c)) codice.scrivi({ c, at: Date.now() });
    else if (x && !x.typed && !puo('creator')) {   // salvato prima che ci fosse la scelta: passa nell'indirizzo, e vale finché dura la visita
      codice.scrivi(x);
      if (!c) try { history.replaceState(history.state, '', codice.porta(location.href)); } catch (e) { /* resta in memoria */ }
    } else if (!x) mem.del(AFF);                   // scaduto
    // i link verso le altre pagine del sito portano il codice con sé
    const accompagna = (e) => {
      const a = e.target && e.target.closest && e.target.closest('a[href]');
      if (!a || a.origin !== location.origin || a.hasAttribute('download') || !/(\/|\.html)$/.test(a.pathname)) return;
      if (a.pathname === location.pathname && (a.hash || a.search === location.search)) return;
      const u = codice.porta(a.href);
      if (u !== a.href) a.href = u;
    };
    ['click', 'auxclick', 'contextmenu'].forEach((k) => document.addEventListener(k, accompagna, true));
  }

  // ------------------------------------------------------------ testi
  const T = {
    it: {
      t: 'Cookie, in due parole',
      p: 'Solo strumenti nostri: quelli che fanno funzionare il sito, statistiche anonime e il codice del creator che ti ha invitato. Niente pubblicità né tracciamento di altre aziende. Se chiudi, non accetti niente.',
      no: 'Rifiuta tutto', si: 'Accetta tutto', per: 'Personalizza', inf: 'Informativa', x: 'Chiudi senza accettare', ch: 'Chiudi',
      d: 'Decidi tu', ok: 'Salva', sa: 'Sempre attivi',
      a1: 'Necessari', a2: 'Accesso, sicurezza, pagamenti con Stripe, lingua e preferenze.',
      b1: 'Statistiche anonime', b2: 'Quante visite e quali pagine, senza cookie e senza sapere chi sei.',
      c1: 'Inviti dei creator', c2: 'Ricorda per 30 giorni il codice di chi ti ha invitato, se ti iscrivi più avanti.',
      g: 'Il tuo browser chiede di non essere seguito, quindi qui resta tutto spento.', gk: 'Ho capito',
    },
    en: {
      t: 'Cookies, in short',
      p: 'Only our own tools: the ones that make the site work, anonymous statistics and the code of the creator who invited you. No ads, no tracking by other companies. If you close this, you accept nothing.',
      no: 'Reject all', si: 'Accept all', per: 'Customize', inf: 'Privacy policy', x: 'Close without accepting', ch: 'Close',
      d: 'You decide', ok: 'Save', sa: 'Always on',
      a1: 'Necessary', a2: 'Sign-in, security, payments with Stripe, language and preferences.',
      b1: 'Anonymous statistics', b2: 'How many visits and which pages, with no cookies and without knowing who you are.',
      c1: 'Creator invites', c2: 'Remembers the code of whoever invited you for 30 days, in case you sign up later.',
      g: 'Your browser asks not to be tracked, so everything here stays off.', gk: 'Got it',
    },
    fr: {
      t: 'Les cookies, en bref',
      p: 'Uniquement nos outils : ceux qui font marcher le site, des statistiques anonymes et le code du créateur qui t’envoie. Pas de pub, pas de suivi par d’autres entreprises. Si tu fermes, tu n’acceptes rien.',
      no: 'Tout refuser', si: 'Tout accepter', per: 'Personnaliser', inf: 'Confidentialité', x: 'Fermer sans accepter', ch: 'Fermer',
      d: 'À toi de choisir', ok: 'Enregistrer', sa: 'Toujours actifs',
      a1: 'Nécessaires', a2: 'Connexion, sécurité, paiements avec Stripe, langue et préférences.',
      b1: 'Statistiques anonymes', b2: 'Combien de visites et quelles pages, sans cookies et sans savoir qui tu es.',
      c1: 'Invitations des créateurs', c2: 'Garde pendant 30 jours le code de la personne qui t’envoie, si tu t’inscris plus tard.',
      g: 'Ton navigateur demande à ne pas être suivi : ici, tout reste désactivé.', gk: 'Compris',
    },
    de: {
      t: 'Cookies, kurz gesagt',
      p: 'Nur eigene Tools: was die Seite zum Laufen braucht, anonyme Statistiken und der Code des Creators, der dich eingeladen hat. Keine Werbung, kein Tracking durch andere Unternehmen. Wenn du schließt, akzeptierst du nichts.',
      no: 'Alle ablehnen', si: 'Alle akzeptieren', per: 'Anpassen', inf: 'Datenschutz', x: 'Schließen, ohne zu akzeptieren', ch: 'Schließen',
      d: 'Du entscheidest', ok: 'Speichern', sa: 'Immer aktiv',
      a1: 'Notwendige', a2: 'Anmeldung, Sicherheit, Zahlungen mit Stripe, Sprache und Einstellungen.',
      b1: 'Anonyme Statistiken', b2: 'Wie viele Besuche und welche Seiten, ohne Cookies und ohne zu wissen, wer du bist.',
      c1: 'Creator-Einladungen', c2: 'Merkt sich 30 Tage lang den Code der Person, die dich eingeladen hat, falls du dich später registrierst.',
      g: 'Dein Browser möchte nicht getrackt werden, deshalb bleibt hier alles aus.', gk: 'Verstanden',
    },
    pt: {
      t: 'Cookies, em poucas palavras',
      p: 'Só ferramentas nossas: as que fazem o site funcionar, estatísticas anônimas e o código do criador que convidou você. Nada de publicidade nem de rastreamento por outras empresas. Se você fechar, não aceita nada.',
      no: 'Recusar tudo', si: 'Aceitar tudo', per: 'Personalizar', inf: 'Privacidade', x: 'Fechar sem aceitar', ch: 'Fechar',
      d: 'Você decide', ok: 'Salvar', sa: 'Sempre ativos',
      a1: 'Necessários', a2: 'Login, segurança, pagamentos com Stripe, idioma e preferências.',
      b1: 'Estatísticas anônimas', b2: 'Quantas visitas e quais páginas, sem cookies e sem saber quem você é.',
      c1: 'Convites de criadores', c2: 'Guarda por 30 dias o código de quem convidou você, caso se cadastre mais tarde.',
      g: 'Seu navegador pede para não ser rastreado, então aqui fica tudo desligado.', gk: 'Entendi',
    },
    es: {
      t: 'Las cookies, en dos palabras',
      p: 'Solo herramientas nuestras: las que hacen funcionar la web, estadísticas anónimas y el código del creador que te ha invitado. Nada de publicidad ni de seguimiento por otras empresas. Si cierras, no aceptas nada.',
      no: 'Rechazar todo', si: 'Aceptar todo', per: 'Personalizar', inf: 'Privacidad', x: 'Cerrar sin aceptar', ch: 'Cerrar',
      d: 'Tú decides', ok: 'Guardar', sa: 'Siempre activas',
      a1: 'Necesarias', a2: 'Acceso, seguridad, pagos con Stripe, idioma y preferencias.',
      b1: 'Estadísticas anónimas', b2: 'Cuántas visitas y qué páginas, sin cookies y sin saber quién eres.',
      c1: 'Invitaciones de creadores', c2: 'Guarda durante 30 días el código de quien te ha invitado, por si te registras más tarde.',
      g: 'Tu navegador pide que no te sigan, así que aquí queda todo apagado.', gk: 'Entendido',
    },
  };
  const LANG = (root.lang || 'en').slice(0, 2).toLowerCase(), L = T[LANG] || T.en;
  const LEGGI = (/^(noonframe\.com|localhost|[\d.]+)$/.test(location.hostname) ? '' : 'https://noonframe.com') + (LANG === 'it' ? '' : '/' + (T[LANG] ? LANG : 'en')) + '/privacy.html';

  // ------------------------------------------------------------ stile: dentro la finestra (shadow DOM), così nessuna pagina lo cambia e lei non cambia le pagine
  const FONT = '@font-face{font-family:"NF Titoli";src:url(/studio/fonts/host-grotesk.woff2) format("woff2");font-weight:300 800;font-display:swap}';
  const CSS = `
:host{all:initial;position:fixed;z-index:44;left:var(--nf-sx,auto);right:var(--nf-dx,20px);margin:0 auto;bottom:calc(var(--nf-dock,6px) + 14px);width:var(--nf-largo,400px);max-width:var(--nf-max,calc(100vw - 40px));container-type:inline-size}
:host(.su){z-index:120}
*{box-sizing:border-box}
.f{--c:#0E121B;--l:rgba(255,255,255,.1);--i:#F3F6FB;--m:#A9B4C7;--b:rgba(255,255,255,.08);--h:rgba(255,255,255,.13);--o:#8CC4FF;--s:rgba(255,255,255,.2);
 position:relative;max-height:calc(100vh - var(--nf-dock,6px) - 34px);max-height:calc(100dvh - var(--nf-dock,6px) - 34px);overflow:auto;overflow:hidden auto;overscroll-behavior:contain;
 padding:20px 20px 8px;border:1px solid var(--l);border-radius:18px;background:var(--c);color:var(--m);box-shadow:0 28px 64px -20px rgba(0,0,0,.75);
 font:400 14px/1.5 Geist,Manrope,system-ui,-apple-system,"Segoe UI",sans-serif;text-align:left;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%;-webkit-tap-highlight-color:transparent;
 opacity:0;transform:translateY(12px);transition:opacity .18s ease,transform .26s cubic-bezier(.22,.8,.24,1)}
.f.c{--c:#fff;--l:rgba(12,20,40,.12);--i:#0B1220;--m:#4B566B;--b:rgba(12,20,40,.055);--h:rgba(12,20,40,.095);--o:#2F6BFF;--s:rgba(12,20,40,.24);box-shadow:0 28px 64px -22px rgba(15,25,50,.38)}
:host(.on) .f{opacity:1;transform:none}
.f:focus{outline:none}
h2,p{margin:0}
h2{padding-right:36px;font:700 19px/1.25 "NF Titoli",Geist,Manrope,system-ui,sans-serif;letter-spacing:-.025em;color:var(--i)}
.p{margin-top:8px;text-wrap:pretty}
button,a{font:inherit;color:inherit;letter-spacing:inherit;cursor:pointer}
button{margin:0;padding:0;border:0;background:none;-webkit-appearance:none;appearance:none}
button:focus-visible,a:focus-visible{outline:2px solid var(--o);outline-offset:2px}
.x{position:absolute;top:11px;right:11px;display:grid;place-items:center;width:40px;height:40px;border-radius:12px;transition:background-color .15s,color .15s}
.r{display:flex;gap:10px;margin-top:16px}
.b{flex:1 1 0;min-width:0;height:48px;padding:0 8px;border-radius:12px;background:var(--b);box-shadow:inset 0 0 0 1px var(--l);color:var(--i);font-size:15px;font-weight:600;text-align:center;white-space:nowrap;transition:background-color .15s}
.b.u{background:#2F6BFF;box-shadow:none;color:#fff}
.z{display:flex;justify-content:space-between;gap:4px 12px;margin-top:4px;font-size:13px;font-weight:500;white-space:nowrap}
.z>*{display:inline-flex;align-items:center;min-height:40px;text-decoration:none;border-radius:8px;transition:color .15s}
.v{margin:8px 0 0;padding:0;list-style:none}
.v li{display:flex;align-items:center;gap:16px;padding:12px 0}
.v li+li{border-top:1px solid var(--l)}
.v label,.v .q{flex:1;min-width:0;font-size:13px;line-height:1.45}
.v b{display:block;font-size:14.5px;font-weight:600;line-height:1.4;color:var(--i)}
.v em{flex:none;font-style:normal;font-size:12.5px}
.w{flex:none;display:grid;place-items:center;width:44px;height:44px;margin:-6px 0;border-radius:12px}
.w i{position:relative;width:44px;height:26px;border-radius:13px;background:var(--s);transition:background-color .18s}
.w i::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.35);transition:transform .2s cubic-bezier(.22,.8,.24,1)}
.w[aria-checked=true] i{background:#2F6BFF}
.w[aria-checked=true] i::after{transform:translateX(18px)}
.w:disabled{cursor:default;opacity:.5}
label{cursor:pointer}
.g label{cursor:default}
@media (hover:hover){.x:hover{background:var(--b);color:var(--i)}.b:hover{background:var(--h)}.b.u:hover{background:#4279FF}.z>*:hover{color:var(--i)}}
@media (min-width:761px) and (min-height:561px){
 @container (min-width:600px){
  .f:not(.pr){display:grid;grid-template:auto 1fr/1fr minmax(0,300px);column-gap:28px;padding:18px 20px 12px}
  .f:not(.pr) .a{grid-area:1/2/3/3;padding-top:30px}
  .f:not(.pr) .r{margin-top:0}
  .f:not(.pr) .x{top:6px;right:8px;width:36px;height:36px}
  .f:not(.pr) .b{height:44px}
 }
}
@media (max-width:760px),(max-height:560px){
 :host{left:0;right:0;bottom:0;width:auto;max-width:none}
 .f{max-height:calc(100vh - 20px);max-height:calc(100dvh - 20px);padding:22px max(20px,env(safe-area-inset-right)) calc(6px + env(safe-area-inset-bottom)) max(20px,env(safe-area-inset-left));border-width:1px 0 0;border-radius:22px 22px 0 0;box-shadow:0 -20px 60px -10px rgba(0,0,0,.6);opacity:1;transform:translateY(100%);transition:transform .34s cubic-bezier(.22,.8,.24,1)}
 .f.c{box-shadow:0 -20px 60px -16px rgba(15,25,50,.3)}
 h2{font-size:20px}
 .x{top:13px;right:max(12px,env(safe-area-inset-right))}
 .z{font-size:13.5px}
 .z>*{min-height:44px}
}
@media (max-width:350px){.b{font-size:14px;padding:0 4px}.z{font-size:12.5px;column-gap:8px}}
@media (max-height:560px) and (min-width:600px){
 .f{padding-top:16px;padding-bottom:calc(10px + env(safe-area-inset-bottom))}
 .f:not(.pr){display:grid;grid-template:auto 1fr/1fr minmax(0,320px);column-gap:32px;padding-right:max(68px,calc(56px + env(safe-area-inset-right)))}
 .f:not(.pr) .a{grid-area:1/2/3/3}
 .r{margin-top:0}
 .v{display:grid;grid-template-columns:repeat(3,1fr);column-gap:28px;margin:4px 0}
 .v li{align-items:flex-start;padding:8px 0}
 .v li+li{border:0}
 .w{margin:-8px 0}
 .pr .a{display:flex;flex-direction:row-reverse;align-items:center;justify-content:space-between;gap:24px}
 .pr .r{flex:0 1 260px}
 .pr .z{gap:24px;margin:0}
}
@media (prefers-reduced-motion:reduce){.f,.f *,.f *::after{transition:none!important}}
@media print{:host{display:none}}`;

  // ------------------------------------------------------------ la finestra
  const CROCE = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  let host = null, box = null, prefs = false, da = null, spia = null, girata = 0;
  const chiaro = () => { const e = document.querySelector('[data-theme]'); return e ? e.getAttribute('data-theme') === 'light' : /light/.test(getComputedStyle(root).colorScheme || ''); };
  const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const voce = (k, on, nome, dice) => `<li><label for="${k}"><b id="${k}n">${nome}</b><span id="${k}d">${dice}</span></label><button type="button" class="w" id="${k}" role="switch" aria-checked="${on}" aria-labelledby="${k}n" aria-describedby="${k}d"${GPC ? ' disabled' : ''}><i></i></button></li>`;
  function contenuto() {
    const x = `<button type="button" class="x" data-a="x" aria-label="${prefs && (GPC || vale()) ? L.ch : L.x}">${CROCE}</button>`;
    const inf = `<a href="${LEGGI}#cookie"${location.pathname === LEGGI ? '' : ' target="_blank" rel="noopener"'}>${L.inf}</a>`;
    if (!prefs) {
      return `<h2 id="t">${L.t}</h2>${x}<p class="p">${L.p}</p>
        <div class="a"><div class="r"><button type="button" class="b" data-a="no">${L.no}</button><button type="button" class="b" data-a="si">${L.si}</button></div>
        <div class="z"><button type="button" data-a="per">${L.per}</button>${inf}</div></div>`;
    }
    return `<h2 id="t">${L.d}</h2>${x}${GPC ? `<p class="p">${L.g}</p>` : ''}
      <ul class="v${GPC ? ' g' : ''}"><li><span class="q"><b>${L.a1}</b>${L.a2}</span><em>${L.sa}</em></li>${voce('s', puo('statistiche'), L.b1, L.b2)}${voce('c', puo('creator'), L.c1, L.c2)}</ul>
      <div class="a"><div class="r"><button type="button" class="b u" data-a="${GPC ? 'x' : 'ok'}">${GPC ? L.gk : L.ok}</button></div>
      <div class="z">${GPC ? '' : `<button type="button" data-a="no">${L.no}</button><button type="button" data-a="si">${L.si}</button>`}${inf}</div></div>`;
  }
  function riempi() { box.classList.toggle('pr', prefs); box.innerHTML = contenuto(); }
  const acceso = (k) => box.querySelector('#' + k).getAttribute('aria-checked') === 'true';
  function tocca(e) {
    const b = e.target.closest('button');
    if (!b || e.currentTarget !== box) return;   // mentre se ne va non risponde più: il secondo tocco su «Salva» spegnerebbe una voce
    if (b.classList.contains('w')) {
      const on = b.getAttribute('aria-checked') !== 'true';
      b.setAttribute('aria-checked', String(on));
      // spegnere vale subito, anche se non si è ancora scelto niente; accendere con «Salva»
      if (!on && b.id === 's') scegli(false, vale() && scelta.creator, true);
      else if (!on && vale()) scegli(scelta.statistiche, false, true);
      return;
    }
    const a = b.dataset.a;
    if (a === 'per') { cambia(); return; }
    if (e.detail && Date.now() - girata < 400) return;   // il secondo tocco di un doppio tocco su «Personalizza» cadrebbe su «Rifiuta tutto»
    if (a === 'no') scegli(false, false);
    else if (a === 'si') scegli(true, true);
    else if (a === 'ok') scegli(acceso('s'), acceso('c'));
    else if (a === 'x' && !GPC && (aspetta || !vale())) scegli(false, false);   // la X senza aver scelto è un no
    chiudi();
  }
  function tasti(e) {
    if (e.currentTarget !== host || (e.key !== 'Escape' && e.key !== 'Tab')) return;
    e.stopPropagation();   // sotto può esserci l'accesso aperto, che con Esc si chiude e con Tab si riprende il fuoco
    if (e.key === 'Escape') { e.preventDefault(); box.querySelector('.x').click(); }
  }
  // dalle due risposte alle voci: la finestra cresce senza saltare
  function cambia() {
    const h = box.offsetHeight;
    prefs = true;
    girata = Date.now();
    riempi();
    box.scrollTop = 0;
    box.focus({ preventScroll: true });
    if (!calmo() && box.animate) box.animate([{ height: h + 'px', overflow: 'hidden' }, { height: box.offsetHeight + 'px', overflow: 'hidden' }], { duration: 220, easing: 'cubic-bezier(.22,.8,.24,1)' });
  }
  function tema() { if (box) box.classList.toggle('c', chiaro()); }
  function mostra(pref) {
    if (host) { if (pref && !prefs) cambia(); return; }
    prefs = pref;
    if (!document.getElementById('nf-consenso-f')) { const s = document.createElement('style'); s.id = 'nf-consenso-f'; s.textContent = FONT; document.head.appendChild(s); }
    host = document.createElement('div');
    host.id = 'nf-consenso';
    host.setAttribute('data-nosnippet', '');   // il testo della finestra non finisce nelle anteprime dei motori di ricerca
    host.attachShadow({ mode: 'open' }).innerHTML = `<style>${CSS}</style><section class="f" role="region" aria-labelledby="t" tabindex="-1"></section>`;
    box = host.shadowRoot.querySelector('.f');
    riempi();
    box.addEventListener('click', tocca);
    host.addEventListener('keydown', tasti);
    tema();
    const t = document.querySelector('[data-theme]');
    if (t && !spia) { spia = new MutationObserver(tema); spia.observe(t, { attributes: true, attributeFilter: ['data-theme'] }); }
    document.body.insertBefore(host, document.body.firstChild);   // per prima: col Tab ci si arriva subito
    void box.offsetHeight;
    host.classList.add('on');
  }
  function chiudi() {
    if (!host) return;
    const h = host, torna = document.activeElement === h;
    h.classList.remove('on');
    host = box = null;
    setTimeout(() => h.remove(), calmo() ? 0 : 340);
    if (torna && da && da.isConnected && da.offsetParent !== null) da.focus({ preventScroll: true });
    da = null;
  }
  // dal link «Cookie»: subito le voci, con le scelte di adesso, sopra a tutto
  function apri(e) {
    da = e && e.focus ? e : null;
    mostra(true);
    host.classList.add('su');
    box.focus({ preventScroll: true });
  }
  document.addEventListener('click', (e) => {
    const a = e.target && e.target.closest && e.target.closest('[data-cookie]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;   // in un'altra scheda si apre l'informativa, dove porta il link
    e.preventDefault();
    apri(a);
  }, true);

  // ------------------------------------------------------------ scelta fatta in un'altra scheda, o pagina ripresa dalla cronologia
  function risincronizza() {
    const prima = JSON.stringify(scelta);
    scelta = letta();
    if (JSON.stringify(scelta) === prima) return;
    segui();
    if (vale()) chiudi();
  }
  addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) risincronizza(); });
  addEventListener('pageshow', (e) => { if (e.persisted) risincronizza(); });

  // ------------------------------------------------------------ da sola, una volta, poco dopo il caricamento
  aspetta = !!tag && tag.hasAttribute('data-auto') && !GPC && !CORNICE && !vale();
  // finché la pagina è coperta dalle domande del primo accesso (onboarding-studio.js: html.ob-wait, poi html.nfob-open) non si vedrebbe: esce dopo
  const esce = () => setTimeout(() => { if (!aspetta || host) return; if (/\b(ob-wait|nfob-open)\b/.test(root.className)) esce(); else mostra(false); }, 800);
  if (aspetta) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', esce); else esce(); }

  window.NFConsenso = {
    get scelta() { return vale() ? { statistiche: scelta.statistiche, creator: scelta.creator, at: scelta.at } : null; },
    get attesa() { return aspetta; },
    puo, apri, codice,
    ferma() { aspetta = false; },   // la pagina sta portando altrove: la finestra la mostra quella che arriva
  };
})();
