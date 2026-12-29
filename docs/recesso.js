// Pagina «Recedi dal contratto» (recesso.html, en/withdraw.html; 29 dic 2026): la funzione di recesso online che dal 19 giugno 2026 deve avere chi vende
// online ai consumatori (direttiva 2011/83/UE, art. 11 bis; Codice del consumo, art. 54-bis). Due passi, come vuole la legge: la dichiarazione, poi il solo
// pulsante «Conferma recesso». Deve funzionare sempre: se i pagamenti di chi è entrato non arrivano si scrive a mano, e ogni errore dice come mandarlo comunque.
// Due chiamate (migrazione 20261229060000_recesso del repo VODcut): withdrawal_purchases, i pagamenti da cui chi è entrato può ancora recedere, e
// submit_withdrawal, che controlla tutto di nuovo, manda la ricevuta per email e avvisa il team. Testi solo con textContent.
if (window.top !== window.self) { document.documentElement.style.display = 'none'; try { window.top.location = window.location.href; } catch (e) { /* */ } }

(function () {
  'use strict';
  var EN = document.documentElement.lang === 'en';
  var SB = 'https://jhoidpugjjvvkjccyrxg.supabase.co';
  var KEY = 'sb_publishable_vam6nGEE5qCrRCXknhoWqQ_GvrpnvzR';   // chiave pubblica: da sola non apre nessun dato
  var MAIL = 'business@noonframe.com';
  var PLAN = { starter: 'Starter', pro: 'Pro', ultimate: 'Ultimate' };
  var T = EN ? {
    rec_bad: 'Something went wrong. Try again, or write to business@noonframe.com: it counts just the same.',
    rec_rate: 'Too many requests from here. Write to business@noonframe.com: it counts just the same.',
    rec_login: 'Your sign-in has expired. Reload the page and try again.',
    rec_item: 'We can’t find this payment any more. Go back and choose “Another purchase”.',
    rec_name: 'Write your name.', rec_email: 'Check your email address.', rec_pick: 'Choose a purchase.', rec_what: 'Choose what you bought.', rec_date: 'Choose the day you paid.',
    net: 'Connection failed. Try again in a moment: it won’t be sent twice.', busy: 'Sending…',
    wait: 'Looking for your payments…', noList: 'We couldn’t load your payments: write it here yourself.', none: 'No payments on this account in the last 14 days. If you made one, write it here.',
    other: 'Another purchase', pack: 'Top-up', packOf: 'Top-up, {n} credits', change: 'Upgrade to {p}', year: '{p}, yearly', used: 'credits already used', sent: 'already sent, {c}',
    buy: 'Purchase', paid: 'Paid on', name: 'Name', mail: 'Email', code: 'Code', at: 'Received on', rome: '{d}, {h}\u00a0(Italian\u00a0time)',
    done: 'Withdrawal received', doneP: 'Your receipt is on its way to {e}. If you don’t see it, check spam.',
  } : {
    rec_bad: 'Qualcosa non va. Riprova, oppure scrivi a business@noonframe.com: vale lo stesso.',
    rec_rate: 'Troppe richieste da qui. Scrivi a business@noonframe.com: vale lo stesso.',
    rec_login: 'L’accesso è scaduto. Ricarica la pagina e riprova.',
    rec_item: 'Non troviamo più questo pagamento. Torna indietro e scegli «Un altro acquisto».',
    rec_name: 'Scrivi il tuo nome.', rec_email: 'Controlla l’indirizzo email.', rec_pick: 'Scegli un acquisto.', rec_what: 'Scegli che cosa hai comprato.', rec_date: 'Scegli il giorno del pagamento.',
    net: 'Connessione non riuscita. Riprova tra poco: non parte due volte.', busy: 'Invio…',
    wait: 'Cerco i tuoi pagamenti…', noList: 'Non riusciamo a leggere i tuoi pagamenti: scrivilo tu qui.', none: 'Negli ultimi 14 giorni non ci sono pagamenti su questo account. Se ne hai fatto uno, scrivilo qui.',
    other: 'Un altro acquisto', pack: 'Ricarica', packOf: 'Ricarica da {n} crediti', change: 'Passaggio a {p}', year: '{p}, annuale', used: 'crediti già usati', sent: 'già mandato, {c}',
    buy: 'Acquisto', paid: 'Pagato il', name: 'Nome', mail: 'Email', code: 'Codice', at: 'Ricevuto il', rome: '{d}, {h}\u00a0(ora\u00a0italiana)',
    done: 'Recesso ricevuto', doneP: 'La ricevuta sta arrivando a {e}. Se non la vedi, guarda nello spam.',
  };
  var FIELD = { rec_name: 'name', rec_email: 'email', rec_pick: 'list', rec_what: 'what', rec_date: 'on' };   // gli errori che si scrivono sotto un campo

  function $(id) { return document.getElementById(id); }
  function fill(s, o) { return s.replace(/\{(\w+)\}/g, function (_, k) { return o[k]; }); }
  function clean(s) { return String(s || '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function el(tag, text, cls) { var n = document.createElement(tag); if (text != null) n.textContent = text; if (cls) n.className = cls; return n; }
  // date e ore sempre in ora italiana, come nella ricevuta
  function day(d) { return new Intl.DateTimeFormat(EN ? 'en-US' : 'it-IT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Rome' }).format(new Date(d)); }
  function hour(d) { return new Intl.DateTimeFormat('it-IT', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'Europe/Rome' }).format(new Date(d)).replace(':', '.'); }
  function uuid() { return crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, function (c) { return (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16); }); }
  function inTime(p, ms) { return Promise.race([p, new Promise(function (_, no) { setTimeout(function () { no(new Error('time')); }, ms); })]); }

  // ---- chi è già entrato nel sito (nf.sess, la sessione di Studio e della pagina clip) non si identifica di nuovo
  function sess() { try { var s = JSON.parse(localStorage.getItem('nf.sess') || 'null'); return s && s.at && s.rt && s.exp > 0 ? s : null; } catch (e) { return null; } }
  function token() {   // null = senza accesso, o con l'accesso scaduto (la sessione non si tocca: ci pensano le altre pagine)
    var s = sess();
    if (!s) return Promise.resolve(null);
    if (s.exp - 90 > Date.now() / 1000) return Promise.resolve(s.at);
    return fetch(SB + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: s.rt }) }).then(function (r) {
      if (r.ok) return r.json().then(function (j) {
        try { localStorage.setItem('nf.sess', JSON.stringify({ at: j.access_token, rt: j.refresh_token, exp: Date.now() / 1000 + Number(j.expires_in || 3600) })); } catch (e) { /* */ }
        return j.access_token;
      });
      var o = sess();   // un'altra scheda può averla già rinnovata
      return o && o.rt !== s.rt ? o.at : null;
    });
  }
  function who(s) {
    try {
      var b = s.at.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'), p = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), function (c) { return c.charCodeAt(0); }))), m = p.user_metadata || {};
      return { name: clean(m.full_name || m.name).slice(0, 80), email: String(p.email || '') };
    } catch (e) { return { name: '', email: '' }; }
  }
  function rpc(fn, body, at) {
    var h = { apikey: KEY, 'Content-Type': 'application/json' };
    if (at) h.Authorization = 'Bearer ' + at;
    return fetch(SB + '/rest/v1/rpc/' + fn, { method: 'POST', headers: h, body: JSON.stringify(body) }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, status: r.status, j: j || {} }; });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var form = $('form'), msg = $('msg'), msg2 = $('msg2'), pick = $('pick'), list = $('list'), hand = $('hand'), ok = $('ok');
    var items = [], loading = false, V = null, shown = 0, busy = false, sent = false;   // V = quello che si manda; shown = quando è uscito il riepilogo

    // ---- messaggi: sotto il campo, oppure sotto il pulsante del passo in cui si è
    function say(n, t, bad) {   // l'indirizzo email si può toccare
      var i = t.indexOf(MAIL), a = el('a', MAIL);
      a.href = 'mailto:' + MAIL;
      n.className = bad ? 'msg err' : 'msg';
      if (i < 0) n.textContent = t; else n.replaceChildren(t.slice(0, i), a, t.slice(i + MAIL.length));
    }
    function wipe() {
      form.querySelectorAll('.fe').forEach(function (n) { n.remove(); });
      form.querySelectorAll('[aria-invalid]').forEach(function (n) {
        n.removeAttribute('aria-invalid');
        var d = (n.getAttribute('aria-describedby') || '').replace(/ ?\bfe\b/, '');
        if (d) n.setAttribute('aria-describedby', d); else n.removeAttribute('aria-describedby');
      });
      say(msg, ''); say(msg2, '');
    }
    function err(k) {
      var f = $(FIELD[k] || ''), p;
      wipe();
      if (!f) { say(V ? msg2 : msg, T[k] || T.rec_bad, true); return; }
      if (k === 'rec_pick') f = f.querySelector('input:enabled');
      p = el('p', T[k], 'fe'); p.id = 'fe';
      f.closest('.f').append(p);
      f.setAttribute('aria-invalid', 'true');
      f.setAttribute('aria-describedby', ((f.getAttribute('aria-describedby') || '') + ' fe').trim());
      f.focus({ preventScroll: true });
      f.closest('.f').scrollIntoView({ block: 'nearest' });
    }

    // ---- i pagamenti
    function label(x) {
      var p = PLAN[x.plan] || clean(x.plan);
      if (x.kind === 'pack') return fill(T.packOf, { n: String(x.credits).replace(/\B(?=(\d{3})+$)/g, EN ? ',' : '.') });
      return x.kind === 'change' ? fill(T.change, { p: p }) : x.period === 'year' ? fill(T.year, { p: p }) : p;
    }
    function row(value, title, sub, eur, off) {
      var l = el('label', null, 'opt'), i = el('input'), s = el('span', title);
      i.type = 'radio'; i.name = 'item'; i.value = value; i.disabled = !!off;
      if (sub) s.append(el('small', sub));
      l.append(i, s);
      if (eur) l.append(el('b', eur));
      return l;
    }
    function chosen() { var r = list.querySelector('input:checked'); return r ? r.value : ''; }
    function toggle() { hand.hidden = !pick.hidden && chosen() !== 'other'; }
    function byHand(why) {   // niente elenco: si scrive a mano, e si dice perché
      loading = false; pick.hidden = true; toggle();
      $('why').hidden = !why; $('why').textContent = why || '';
    }
    function load() {
      var u = who(sess());
      if (!$('name').value) $('name').value = u.name;
      if (!$('email').value) $('email').value = u.email;
      loading = true; pick.hidden = false; list.replaceChildren(el('p', T.wait, 'wait')); toggle();
      inTime(token().then(function (at) { return at ? rpc('withdrawal_purchases', {}, at) : null; }), 8000).then(function (o) {
        if (!o) { byHand(); return; }
        if (!o.ok || !Array.isArray(o.j)) throw new Error('list');
        if (!o.j.length) { byHand(T.none); return; }
        loading = false; items = o.j;
        list.replaceChildren.apply(list, items.map(function (x) {
          var eur = x.cents ? (x.cents / 100).toFixed(2) : '';
          return row(x.item, label(x), day(x.at) + (x.sent ? ' · ' + fill(T.sent, { c: x.sent }) : x.used ? ' · ' + T.used : ''), eur && (EN ? '€' + eur : eur.replace('.', ',') + ' €'), x.sent);
        }).concat(row('other', T.other)));
        var first = list.querySelector('input:enabled:not([value=other])');
        if (first) first.checked = true;
        toggle(); say(msg, '');
      }).catch(function () { byHand(T.noList); });
    }
    // il giorno del pagamento non può essere nel futuro
    $('on').max = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
    if (sess()) load();

    // ---- riepilogo e ricevuta: righe con il nome a sinistra e il valore a destra
    function sum(rows) {
      $('sum').replaceChildren.apply($('sum'), rows.map(function (r) { var d = el('div'); d.append(el('dt', r[0]), el('dd', r[1])); return d; }));
    }
    function rows() { return [[T.buy, V.label], [T.paid, V.day], [T.name, V.p.name], [T.mail, V.p.email]]; }
    function review() {   // dichiarazione completa: si passa al riepilogo
      var it = pick.hidden || chosen() === 'other' ? '' : chosen(), x = items.find(function (i) { return i.item === it; }), w = form.querySelector('input[name=what]:checked'), on = $('on').value;
      var p = { lang: EN ? 'en' : 'it', key: uuid(), name: clean($('name').value), email: clean($('email').value).toLowerCase() };
      if (loading) { say(msg, T.wait); return; }
      // nell'ordine in cui i campi stanno nella pagina
      if (!pick.hidden && !chosen()) { err('rec_pick'); return; }
      if (!x && !w) { err('rec_what'); return; }
      if (!x && (!on || on < $('on').min || on > $('on').max)) { err('rec_date'); return; }
      if (p.name.length < 2) { err('rec_name'); return; }
      if (!/^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/.test(p.email)) { err('rec_email'); return; }
      if (x) p.item = it; else { p.what = w.value; p.on = on; }
      wipe();
      V = { p: p, label: x ? label(x) : PLAN[w.value] || T.pack, day: day(x ? x.at : on) };
      sum(rows());
      $('used').hidden = !(x && x.used);
      $('ask').hidden = true; $('check').hidden = false; shown = Date.now();
      try { history.pushState({ rec: 1 }, ''); } catch (e) { /* */ }   // «indietro» torna alla dichiarazione, non via dalla pagina
      $('check-h').focus({ preventScroll: true });
      up();
    }
    function up() { if (form.getBoundingClientRect().top < 0) form.scrollIntoView(); }   // da telefono si riparte dall'inizio del riquadro
    function edit() {
      if (!V || busy || sent) return;
      wipe(); V = null;
      $('check').hidden = true; $('ask').hidden = false;
      up();
    }
    $('back').addEventListener('click', function () { if (busy) return; if (history.state && history.state.rec) history.back(); else edit(); });
    window.addEventListener('popstate', edit);

    function done(j) {
      sent = true;
      $('h').textContent = T.done;
      $('lead').textContent = fill(T.doneP, { e: V.p.email });
      sum([[T.code, j.code], [T.at, fill(T.rome, { d: day(j.at), h: hour(j.at) })]].concat(rows()));
      wipe();
      document.body.classList.add('sent');
      window.scrollTo(0, 0);
      $('h').focus({ preventScroll: true });
    }
    function send() {   // la chiave resta la stessa: se la risposta si perde, riprovare non manda un secondo recesso
      busy = true; ok.disabled = true; say(msg2, T.busy);
      inTime(token().then(function (at) { return V.p.item && !at ? { j: { message: 'rec_login' } } : rpc('submit_withdrawal', { p: V.p }, at); }), 20000).then(function (o) {
        busy = false; ok.disabled = false;
        if (o.ok && o.j.ok && /^REC-[A-Z0-9]{6}$/.test(String(o.j.code))) { done(o.j); return; }
        var k = o.status === 401 ? 'rec_login' : /^rec_[a-z]+$/.test(String(o.j.message)) ? o.j.message : 'rec_bad';
        if (FIELD[k]) edit();   // il campo da correggere sta nella dichiarazione
        err(k);
      }).catch(function () { busy = false; ok.disabled = false; say(msg2, T.net, true); });
    }

    form.addEventListener('input', wipe);
    list.addEventListener('change', toggle);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy || sent) return;
      if (!V) review();
      else if (Date.now() - shown > 600) send();   // un doppio clic su «Continua» non deve confermare da solo
    });
    // il nome a puntini in fondo, lo stesso di Studio: se non si carica, la pagina va lo stesso
    import('/studio/js/nome.js').then(function (m) { m.dots($('word'))(); }).catch(function () { /* */ });
  });
})();
