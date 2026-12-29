// Pagina pubblica «Segnala un contenuto» di NoonFrame Studio (segnala.html, <lingua>/report.html; 17 dic 2026).
// Chi vede un contenuto fatto con Studio che usa la sua immagine o la sua voce senza permesso, o che non va bene, lo segnala qui.
// Una sola chiamata: public.submit_gen_takedown (migrazione 20261217220000_studio_protezioni del repo VODcut), con la chiave pubblica.
// Il server controlla tutto di nuovo, limita gli invii, manda la ricevuta e avvisa il team; la risposta arriva entro 24 ore.
// Niente file allegati, niente dati in più di quelli che servono. Testi solo con textContent.
// Le segnalazioni su un minore in un contesto sessuale («minors», migrazione 20261218000000) vanno anche senza nome ed email (DSA, art. 16).
if (window.top !== window.self) { document.documentElement.style.display = 'none'; try { window.top.location = window.location.href; } catch (e) { /* */ } }

(function () {
  'use strict';
  var L = document.documentElement.lang;
  var URL_RPC = 'https://jhoidpugjjvvkjccyrxg.supabase.co/rest/v1/rpc/submit_gen_takedown';
  var KEY = 'sb_publishable_vam6nGEE5qCrRCXknhoWqQ_GvrpnvzR';   // chiave pubblica: da sola non apre nessun dato
  var NF = /^NF-[A-HJ-NP-Z2-9]{10}$/;
  var T = {
    it: {
      td_bad: 'Qualcosa non va nel modulo. Ricarica la pagina e riprova.', td_rate: 'Troppe segnalazioni da questa connessione. Riprova tra un’ora.',
      td_name: 'Scrivi il tuo nome.', td_email: 'Controlla l’indirizzo email.', td_relation: 'Dicci chi sei.',
      td_code: 'Il codice è NF- seguito da 10 caratteri. Se non ce l’hai, lascia il campo vuoto.',
      td_where: 'Scrivi dove hai visto il contenuto (un link o una breve descrizione), oppure il codice NF.', td_where_long: '«Dove» può avere al massimo 500 caratteri.',
      td_what: 'Raccontaci qualcosa in più (almeno 10 caratteri).', td_what_long: 'Al massimo 2.000 caratteri.',
      td_agree: 'Spunta la conferma per mandare la segnalazione.',
      td_rate_mail: 'Da questa email sono già arrivate 3 segnalazioni oggi. Per aggiungere qualcosa scrivi a business@noonframe.com.',
      net: 'Connessione non riuscita. Riprova tra poco.', busy: 'Invio…', done: 'Segnalazione mandata',
      doneP: 'Il codice della segnalazione è {c}. Ti abbiamo mandato una conferma per email (se non la vedi, guarda nello spam). La guardiamo entro 24 ore.',
      doneM: 'Il codice della segnalazione è {c}. La guardiamo subito. Senza email non possiamo risponderti: per aggiungere qualcosa scrivi a business@noonframe.com indicando il codice.',
    },
    en: {
      td_bad: 'Something is wrong with the form. Reload the page and try again.', td_rate: 'Too many reports from this connection. Try again in an hour.',
      td_name: 'Write your name.', td_email: 'Check your email address.', td_relation: 'Tell us who you are.',
      td_code: 'The code is NF- followed by 10 characters. If you don’t have it, leave the field empty.',
      td_where: 'Tell us where you saw the content (a link or a short description), or write the NF code.', td_where_long: '“Where” can be up to 500 characters.',
      td_what: 'Tell us a bit more (at least 10 characters).', td_what_long: 'Up to 2,000 characters.', td_agree: 'Tick the confirmation to send the report.',
      td_rate_mail: 'This email has already sent 3 reports today. To add something, write to business@noonframe.com.', net: 'Connection failed. Try again in a moment.',
      busy: 'Sending…', done: 'Report sent',
      doneP: 'Your report code is {c}. We sent you a confirmation by email (check spam if you don’t see it). We will look at it within 24 hours.',
      doneM: 'Your report code is {c}. We are looking at it right away. Without an email we can’t reply to you: to add something, write to business@noonframe.com and include the code.',
    },
    fr: {
      td_bad: 'Quelque chose ne va pas dans le formulaire. Recharge la page et réessaie.',
      td_rate: 'Trop de signalements depuis cette connexion. Réessaie dans une heure.', td_name: 'Écris ton nom.', td_email: 'Vérifie l’adresse e-mail.',
      td_relation: 'Dis-nous qui tu es.', td_code: 'Le code est NF- suivi de 10 caractères. Si tu ne l’as pas, laisse le champ vide.',
      td_where: 'Écris où tu as vu le contenu (un lien ou une courte description), ou bien le code NF.',
      td_where_long: '«\u00a0Où\u00a0» peut contenir 500 caractères au maximum.', td_what: 'Dis-nous-en un peu plus (au moins 10 caractères).',
      td_what_long: '2\u202f000 caractères au maximum.', td_agree: 'Coche la confirmation pour envoyer le signalement.',
      td_rate_mail: 'Cette adresse e-mail a déjà envoyé 3 signalements aujourd’hui. Pour ajouter quelque chose, écris à business@noonframe.com.',
      net: 'La connexion a échoué. Réessaie dans un instant.', busy: 'Envoi…', done: 'Signalement envoyé',
      doneP: 'Le code du signalement est {c}. Nous t’avons envoyé une confirmation par e-mail, en anglais (si tu ne la vois pas, regarde dans tes spams). Nous examinons ton signalement sous 24 heures.',
      doneM: 'Le code du signalement est {c}. Nous examinons ton signalement tout de suite. Sans e-mail, nous ne pouvons pas te répondre\u00a0: pour ajouter quelque chose, écris à business@noonframe.com en indiquant le code.',
    },
    de: {
      td_bad: 'Mit dem Formular stimmt etwas nicht. Lade die Seite neu und versuch es noch mal.',
      td_rate: 'Zu viele Meldungen von dieser Verbindung. Versuch es in einer Stunde noch mal.', td_name: 'Gib deinen Namen ein.', td_email: 'Prüf deine E-Mail-Adresse.',
      td_relation: 'Sag uns, wer du bist.', td_code: 'Der Code besteht aus NF- und 10 weiteren Zeichen. Wenn du ihn nicht hast, lass das Feld leer.',
      td_where: 'Schreib, wo du den Inhalt gesehen hast (einen Link oder eine kurze Beschreibung), oder gib den NF-Code ein.',
      td_where_long: '„Wo“ darf höchstens 500 Zeichen lang sein.', td_what: 'Erzähl uns etwas mehr (mindestens 10 Zeichen).', td_what_long: 'Höchstens 2.000 Zeichen.',
      td_agree: 'Setz das Häkchen bei der Bestätigung, um die Meldung zu senden.',
      td_rate_mail: 'Von dieser E-Mail-Adresse sind heute schon 3 Meldungen eingegangen. Wenn du etwas ergänzen möchtest, schreib an business@noonframe.com.',
      net: 'Verbindung fehlgeschlagen. Versuch es gleich noch mal.', busy: 'Wird gesendet…', done: 'Meldung gesendet',
      doneP: 'Der Code deiner Meldung ist {c}. Wir haben dir eine Bestätigung auf Englisch per E-Mail geschickt (wenn du sie nicht siehst, schau in den Spam-Ordner). Wir sehen uns die Meldung innerhalb von 24 Stunden an.',
      doneM: 'Der Code deiner Meldung ist {c}. Wir sehen sie uns sofort an. Ohne E-Mail können wir dir nicht antworten: Wenn du etwas ergänzen möchtest, schreib an business@noonframe.com und gib den Code an.',
    },
    pt: {
      td_bad: 'Algo não está certo no formulário. Recarregue a página e tente de novo.', td_rate: 'Muitas denúncias vindas desta conexão. Tente de novo em uma hora.',
      td_name: 'Escreva seu nome.', td_email: 'Confira o endereço de e-mail.', td_relation: 'Diga quem você é.',
      td_code: 'O código é NF- seguido de 10 caracteres. Se você não o tiver, deixe o campo vazio.',
      td_where: 'Escreva onde você viu o conteúdo (um link ou uma breve descrição) ou o código NF.', td_where_long: '“Onde” pode ter no máximo 500 caracteres.',
      td_what: 'Conte um pouco mais (pelo menos 10 caracteres).', td_what_long: 'No máximo 2.000 caracteres.', td_agree: 'Marque a confirmação para enviar a denúncia.',
      td_rate_mail: 'Deste e-mail já chegaram 3 denúncias hoje. Para acrescentar algo, escreva para business@noonframe.com.',
      net: 'A conexão falhou. Tente de novo em instantes.', busy: 'Enviando…', done: 'Denúncia enviada',
      doneP: 'O código da denúncia é {c}. Enviamos uma confirmação por e-mail, em inglês (se não aparecer, olhe no spam). Vamos analisar em até 24 horas.',
      doneM: 'O código da denúncia é {c}. Vamos analisar agora mesmo. Sem um e-mail não podemos responder a você: para acrescentar algo, escreva para business@noonframe.com informando o código.',
    },
    es: {
      td_bad: 'Algo no va bien en el formulario. Recarga la página e inténtalo de nuevo.',
      td_rate: 'Demasiadas denuncias desde esta conexión. Inténtalo de nuevo en una hora.', td_name: 'Escribe tu nombre.', td_email: 'Revisa la dirección de correo.',
      td_relation: 'Dinos quién eres.', td_code: 'El código es NF- seguido de 10 caracteres. Si no lo tienes, deja el campo vacío.',
      td_where: 'Escribe dónde has visto el contenido (un enlace o una breve descripción), o el código NF.',
      td_where_long: '«Dónde» puede tener como máximo 500 caracteres.', td_what: 'Cuéntanos un poco más (al menos 10 caracteres).',
      td_what_long: 'Como máximo 2.000 caracteres.', td_agree: 'Marca la confirmación para enviar la denuncia.',
      td_rate_mail: 'Desde este correo ya han llegado 3 denuncias hoy. Para añadir algo, escribe a business@noonframe.com.',
      net: 'No se ha podido conectar. Inténtalo de nuevo en un momento.', busy: 'Enviando…', done: 'Denuncia enviada',
      doneP: 'El código de la denuncia es {c}. Te hemos enviado una confirmación por correo, en inglés (si no la ves, mira en spam). Revisamos la denuncia en un plazo de 24 horas.',
      doneM: 'El código de la denuncia es {c}. La revisamos de inmediato. Sin un correo no podemos responderte: para añadir algo, escribe a business@noonframe.com e indica el código.',
    },
  }[L];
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
        body: JSON.stringify({ p: { lang: L === 'it' ? 'it' : 'en', name: v.name || null, email: v.email || null, relation: v.relation, where: v.where || null, code: v.code || null, what: v.what, agree: true, minors: v.minors } }),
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
