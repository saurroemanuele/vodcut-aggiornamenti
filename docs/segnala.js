// Pagina pubblica «Segnala un contenuto» di NoonFrame Studio (segnala.html, en/report.html; 17 dic 2026).
// Chi vede un contenuto fatto con Studio che usa la sua immagine o la sua voce senza permesso, o che non va bene, lo segnala qui.
// Una sola chiamata: public.submit_gen_takedown (migrazione 20261217220000_studio_protezioni del repo VODcut), con la chiave pubblica.
// Il server controlla tutto di nuovo, limita gli invii, manda la ricevuta e avvisa il team; la risposta arriva entro 24 ore.
// Niente file allegati, niente dati in più di quelli che servono. Testi solo con textContent.
// Le segnalazioni su un minore in un contesto sessuale («minors», migrazione 20261218000000) vanno anche senza nome ed email (DSA, art. 16).
if (window.top !== window.self) { document.documentElement.style.display = 'none'; try { window.top.location = window.location.href; } catch (e) { /* */ } }

(function () {
  'use strict';
  var EN = document.documentElement.lang === 'en';
  var URL_RPC = 'https://jhoidpugjjvvkjccyrxg.supabase.co/rest/v1/rpc/submit_gen_takedown';
  var KEY = 'sb_publishable_vam6nGEE5qCrRCXknhoWqQ_GvrpnvzR';   // chiave pubblica: da sola non apre nessun dato
  var NF = /^NF-[A-HJ-NP-Z2-9]{10}$/;
  var T = EN ? {
    td_bad: 'Something is wrong with the form. Reload the page and try again.',
    td_rate: 'Too many reports from this connection. Try again in an hour.',
    td_name: 'Write your name.',
    td_email: 'Check your email address.',
    td_relation: 'Tell us who you are.',
    td_code: 'The code is NF- followed by 10 characters. If you don’t have it, leave the field empty.',
    td_where: 'Tell us where you saw the content (a link or a short description), or write the NF code.',
    td_where_long: '“Where” can be up to 500 characters.',
    td_what: 'Tell us a bit more (at least 10 characters).',
    td_what_long: 'Up to 2,000 characters.',
    td_agree: 'Tick the confirmation to send the report.',
    td_rate_mail: 'This email has already sent 3 reports today. To add something, write to business@noonframe.com.',
    net: 'Connection failed. Try again in a moment.',
    busy: 'Sending…',
    done: 'Report sent',
    doneP: 'Your report code is {c}. We sent you a confirmation by email (check spam if you don’t see it). We will look at it within 24 hours.',
    doneM: 'Your report code is {c}. We are looking at it right away. Without an email we can’t reply to you: to add something, write to business@noonframe.com and include the code.',
  } : {
    td_bad: 'Qualcosa non va nel modulo. Ricarica la pagina e riprova.',
    td_rate: 'Troppe segnalazioni da questa connessione. Riprova tra un’ora.',
    td_name: 'Scrivi il tuo nome.',
    td_email: 'Controlla l’indirizzo email.',
    td_relation: 'Dicci chi sei.',
    td_code: 'Il codice è NF- seguito da 10 caratteri. Se non ce l’hai, lascia il campo vuoto.',
    td_where: 'Scrivi dove hai visto il contenuto (un link o una breve descrizione), oppure il codice NF.',
    td_where_long: '«Dove» può avere al massimo 500 caratteri.',
    td_what: 'Raccontaci qualcosa in più (almeno 10 caratteri).',
    td_what_long: 'Al massimo 2.000 caratteri.',
    td_agree: 'Spunta la conferma per mandare la segnalazione.',
    td_rate_mail: 'Da questa email sono già arrivate 3 segnalazioni oggi. Per aggiungere qualcosa scrivi a business@noonframe.com.',
    net: 'Connessione non riuscita. Riprova tra poco.',
    busy: 'Invio…',
    done: 'Segnalazione mandata',
    doneP: 'Il codice della segnalazione è {c}. Ti abbiamo mandato una conferma per email (se non la vedi, guarda nello spam). La guardiamo entro 24 ore.',
    doneM: 'Il codice della segnalazione è {c}. La guardiamo subito. Senza email non possiamo risponderti: per aggiungere qualcosa scrivi a business@noonframe.com indicando il codice.',
  };
  var FIELD = { td_name: 'name', td_email: 'email', td_relation: 'rel-0', td_code: 'code', td_where: 'where', td_where_long: 'where', td_what: 'what', td_what_long: 'what', td_agree: 'agree' };

  function $(id) { return document.getElementById(id); }
  function clean(s) { return String(s || '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim(); }
  function code(s) { return String(s || '').toUpperCase().replace(/\s/g, ''); }

  function check(v) {
    // nell'ordine in cui i campi stanno nella pagina
    if (v.code && !NF.test(v.code)) return 'td_code';
    if (!v.where && !v.code) return 'td_where';
    if (v.where.length > 500) return 'td_where_long';
    if (v.what.length < 10) return 'td_what';
    if (v.what.length > 2000) return 'td_what_long';
    if (!v.relation) return 'td_relation';
    // su un minore nome ed email si possono lasciare vuoti; se ci sono, si controllano
    if ((!v.name && !v.minors) || v.name.length > 120) return 'td_name';
    if ((v.email || !v.minors) && (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email) || v.email.length > 254)) return 'td_email';
    if (!v.agree) return 'td_agree';
    return '';
  }

  document.addEventListener('DOMContentLoaded', function () {
    var form = $('form'), msg = $('msg'), send = $('send');
    // ?code=NF-… dal link di un file: si mette nel campo e si toglie dall'indirizzo
    var q = new URLSearchParams(location.search), qc = code(q.get('code'));
    if (NF.test(qc)) $('code').value = qc;
    if (q.has('code')) { try { history.replaceState(null, '', location.pathname); } catch (e) { /* */ } }

    // l'errore si scrive sotto il suo campo; quelli che non riguardano un campo solo, sotto il pulsante
    function wipe() {
      form.querySelectorAll('.fe').forEach(function (n) { n.remove(); });
      form.querySelectorAll('[aria-invalid]').forEach(function (n) {
        n.removeAttribute('aria-invalid');
        var d = (n.getAttribute('aria-describedby') || '').replace(/ ?\bfe\b/, '');
        if (d) n.setAttribute('aria-describedby', d); else n.removeAttribute('aria-describedby');
      });
      if (/err/.test(msg.className)) { msg.textContent = ''; msg.className = 'msg'; }
    }
    function err(k) {
      wipe();
      var f = $(FIELD[k] || ''), p;
      msg.textContent = f ? '' : (T[k] || T.td_bad);
      msg.className = f ? 'msg' : 'msg err';
      if (!f) return;
      p = document.createElement('p'); p.className = 'fe'; p.id = 'fe'; p.textContent = T[k] || T.td_bad;
      f.closest('.f').append(p);
      f.setAttribute('aria-invalid', 'true');
      f.setAttribute('aria-describedby', ((f.getAttribute('aria-describedby') || '') + ' fe').trim());
      f.focus({ preventScroll: true });
      f.closest('.f').scrollIntoView({ block: 'nearest' });   // si vedono sia il campo sia la frase
    }
    form.addEventListener('input', wipe);
    function minor() {
      var on = $('minors').checked;
      $('name').required = !on; $('email').required = !on;
      form.querySelectorAll('.if-minor').forEach(function (n) { n.hidden = !on; });
      form.querySelectorAll('.no-minor').forEach(function (n) { n.hidden = on; });
    }
    $('minors').addEventListener('change', minor);
    minor();
    // il nome a puntini in fondo, lo stesso di Studio: se non si carica, la pagina va lo stesso
    import('/studio/js/nome.js').then(function (m) { m.dots($('word'))(); }).catch(function () { /* */ });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var r = form.querySelector('input[name=rel]:checked');
      var v = {
        name: clean($('name').value).replace(/\s+/g, ' '), email: clean($('email').value).toLowerCase(), relation: r ? r.value : '',
        where: clean($('where').value), code: code($('code').value), what: clean($('what').value), agree: $('agree').checked, minors: $('minors').checked,
      };
      var bad = check(v);
      if (bad) { err(bad); return; }
      wipe(); send.disabled = true; msg.className = 'msg'; msg.textContent = T.busy;
      fetch(URL_RPC, {
        method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ p: { lang: EN ? 'en' : 'it', name: v.name || null, email: v.email || null, relation: v.relation, where: v.where || null, code: v.code || null, what: v.what, agree: true, minors: v.minors } }),
      }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (j) { return { ok: res.ok, j: j || {} }; });
      }).then(function (o) {
        if (o.ok && o.j.ok && /^SEG-[A-Z0-9]{6}$/.test(String(o.j.code || ''))) {
          $('h').textContent = T.done;
          // il codice tutto su una riga (niente a capo al trattino)
          var parts = (v.email ? T.doneP : T.doneM).split('{c}'), b = document.createElement('span');
          b.className = 'code'; b.textContent = o.j.code;
          $('lead').replaceChildren(parts[0], b, parts[1] || '');
          form.hidden = true; msg.textContent = ''; msg.className = 'msg';
          document.body.classList.add('sent'); if (!v.email) document.body.classList.add('nomail');
          window.scrollTo(0, 0);
          $('h').focus({ preventScroll: true });
          return;
        }
        send.disabled = false;
        var k = String(o.j.message || '');
        err(/^td_[a-z_]+$/.test(k) ? k : 'td_bad');
      }).catch(function () { send.disabled = false; msg.className = 'msg err'; msg.textContent = T.net; });
    });
  });
})();
