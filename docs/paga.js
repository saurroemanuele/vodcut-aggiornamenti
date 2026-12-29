// NoonFrame · pagamento sicuro. Il modulo della carta e' Stripe (Elements con Checkout Sessions): i dati della carta
// vanno direttamente a Stripe, mai a NoonFrame. I crediti li aggiunge solo il server, quando Stripe conferma il pagamento.
// Si apre nel foglio di pagamento dell'app (embed=1, solo carta), in una finestra a parte per PayPal (method=paypal)
// o da sola. I dati arrivano dopo il # (non vanno a nessun server): cs, pk, lang, theme, kind, name, det, price, period,
// email, po (indirizzo dell'app che apre il foglio), app (studio: testi, misure e stati di Studio), full (prezzo pieno di un piano in offerta), months
// (per quanti mesi vale l'offerta: niente = il primo, 0 = per sempre), test, mock (prove senza Stripe, con le carte di prova).
// Studio risponde con: credited (piano o crediti arrivati: got, balance), paypal_fail (la finestra di PayPal non si e' aperta: why 'blocked' o 'closed',
// say la frase), old (questo foglio non vale piu': ne e' stato aperto un altro).
(function () {
  'use strict';
  var T = {
    it: { payment: 'Pagamento', total_today: 'Totale oggi', have_code: 'Hai un codice sconto?', code_ph: 'Codice sconto', apply: 'Applica', code_bad: 'Questo codice non esiste o è scaduto', code_off: 'Il prezzo è già scontato: i codici non si sommano.',
      by_stripe: 'Pagamento gestito da Stripe', no_card_data: 'I dati della carta non passano dai server di NoonFrame.', or_card: 'oppure paga con la carta',
      terms: 'Accetto i Termini d\'uso. Chiedo di avere subito i crediti e so che, una volta usati, perdo il diritto di recesso di 14 giorni, che si esercita qui.', terms_link: 'Termini d\'uso', wd_link: 'si esercita qui',
      pay_x: 'Paga {p}', renews_auto: 'Si rinnova da solo · disdici quando vuoi', one_time: 'Pagamento una tantum', sub_monthly: 'Abbonamento mensile', sub_yearly: 'Abbonamento annuale', topup: 'Ricarica',
      renews: 'Poi {p} ogni mese dal {date}. Disdici quando vuoi da Account: resta attivo fino a fine periodo.', renews_y: 'Poi {p} ogni anno dal {date}. Disdici quando vuoi da Account: resta attivo fino a fine periodo.',
      every: 'Paghi una volta l\'anno, crediti ogni mese.', welcome_studio: 'L\'abbonamento è attivo. I crediti arrivano ogni mese e valgono per video, immagini, audio e clip.', added_studio: 'Puoi usarli subito per video, immagini, audio e clip. Non scadono.', added_clip: 'Puoi usarli subito per le clip. Non scadono.', back_studio: 'Torna a Studio',
      close: 'Chiudi', got_pay: 'Pagamento ricevuto', soon: 'Di solito bastano pochi secondi. Puoi anche chiudere: va avanti da solo.', activating: 'Stiamo attivando il piano…', old: 'Questo foglio è scaduto', old_t: 'Ne hai aperto un altro, oppure è passato troppo tempo. Qui non hai pagato niente.', old_go: 'Riaprilo',
      err_pp_block: 'Il browser ha bloccato la finestra di PayPal', err_pp_block_t: 'Consenti le finestre a comparsa per questo sito e riprova, oppure paga con la carta.', err_pp_open: 'PayPal non si è aperto', err_pp_open_t: 'Riprova tra poco, oppure paga con la carta: non ti abbiamo addebitato niente.', renews_n: '{p} al mese per {n} mesi, poi {f} ogni mese.',
      vat_incl: 'Prezzi IVA inclusa', vat_of: 'di cui IVA {r}%', offer: 'Offerta', discount: 'Codice {code}', processing: 'Pagamento in corso…', to_paypal: 'Ti porto su PayPal…', adding: 'Sto aggiungendo i crediti…', dont_close: 'Non chiudere NoonFrame',
      bank_title: 'Conferma il pagamento', bank_sub: 'Verifica della tua banca · 3D Secure', bank_text: 'Ti abbiamo mandato una notifica nell\'app della banca. Approva il pagamento di {p} a NoonFrame.', other_method: 'Annulla e scegli un altro metodo',
      welcome: 'Benvenuto in {plan}!', welcome_text: 'L\'abbonamento è attivo. L\'assistente AI e le Clip veloci senza logo sono già sbloccati.', added: 'Crediti aggiunti', added_text: 'Puoi usarli subito per l\'AI e le Clip veloci. Non scadono.',
      got: '+{g} crediti · ora ne hai {n}', back_edit: 'Torna a montare',
      paypal_wait: 'Completa il pagamento nella finestra di PayPal', paypal_wait_t: 'Appena PayPal conferma, i crediti arrivano da soli.',
      err_declined: 'La carta è stata rifiutata', err_declined_t: 'La banca non ha autorizzato il pagamento. Prova un\'altra carta o un altro metodo: non ti abbiamo addebitato niente.',
      err_funds: 'Fondi insufficienti', err_funds_t: 'Sulla carta non c\'è abbastanza credito. Prova un\'altra carta o un altro metodo.',
      err_3ds_no: 'La banca ha rifiutato il pagamento', err_3ds_no_t: 'Non ti abbiamo addebitato niente. Prova un altro metodo o contatta la banca.',
      err_3ds_time: 'La banca non ha confermato in tempo', err_3ds_time_t: 'Il pagamento è stato annullato e non ti è stato addebitato niente. Riprova o usa un altro metodo.',
      err_check: 'Controlla i dati della carta', err_check_t: 'Numero, scadenza e codice di sicurezza devono essere completi.', err_terms: 'Accetta i Termini d\'uso', err_terms_t: 'Spunta la casella qui sopra prima di pagare.',
      err_load: 'Il pagamento non si è aperto', err_load_t: 'Chiudi e riprova tra un attimo: non ti abbiamo addebitato niente.', err_expired: 'Il pagamento è scaduto', err_expired_t: 'Chiudi e riprova: non ti abbiamo addebitato niente.', err_pp: 'PayPal non ha confermato il pagamento', err_pp_t: 'Non ti abbiamo addebitato niente. Riprova con PayPal, oppure chiudi questa finestra e paga con la carta.', checking: 'Controllo il pagamento…', err_again: 'Il pagamento non è partito', err_again_t: 'Non ti abbiamo addebitato niente. Controlla la connessione e i dati della carta, poi riprova.', err_unsure: 'Non è arrivata la conferma', err_unsure_t: 'Può essere caduta la connessione. Se il pagamento è passato lo vedi qui tra poco; altrimenti riprova: non paghi due volte.', unsure: 'Non pagare di nuovo: appena sappiamo com\'è andata te lo diciamo qui.',
      copy_details: 'Copia i dettagli per il supporto', copied: 'Copiato', test: 'Prova', card_number: 'Numero della carta', expiry: 'Scadenza', cvc: 'Codice di sicurezza', name_on_card: 'Nome sulla carta', zip: 'CAP',
      test_cards: 'Carte di prova: 4242 va a buon fine, 3184 chiede la banca, 0002 rifiutata, 9995 fondi insufficienti. Codice NOON20.' },
    en: { payment: 'Payment', total_today: 'Total today', have_code: 'Have a discount code?', code_ph: 'Discount code', apply: 'Apply', code_bad: 'This code doesn\'t exist or has expired', code_off: 'This price is already discounted: codes can\'t be combined.',
      by_stripe: 'Payment handled by Stripe', no_card_data: 'Card details never touch NoonFrame\'s servers.', or_card: 'or pay by card',
      terms: 'I accept the Terms of use. I want the credits right away and understand that once used I lose the 14-day right of withdrawal, which I can exercise here.', terms_link: 'Terms of use', wd_link: 'exercise here',
      pay_x: 'Pay {p}', renews_auto: 'Renews automatically · cancel anytime', one_time: 'One-time payment', sub_monthly: 'Monthly subscription', sub_yearly: 'Yearly subscription', topup: 'Top-up',
      renews: 'Then {p} every month from {date}. Cancel anytime in Account: it stays active until the end of the period.', renews_y: 'Then {p} every year from {date}. Cancel anytime in Account: it stays active until the end of the period.',
      every: 'Pay once a year, get credits every month.', welcome_studio: 'Your subscription is active. Credits arrive every month and work for videos, images, audio and clips.', added_studio: 'Use them right away for videos, images, audio and clips. They never expire.', added_clip: 'Use them right away for clips. They never expire.', back_studio: 'Back to Studio',
      close: 'Close', got_pay: 'Payment received', soon: 'It usually takes a few seconds. You can close this: it carries on by itself.', activating: 'Activating your plan…', old: 'This checkout has expired', old_t: 'You opened another one, or too much time has passed. You haven\'t paid anything here.', old_go: 'Reopen it',
      err_pp_block: 'Your browser blocked the PayPal window', err_pp_block_t: 'Allow pop-ups for this site and try again, or pay by card.', err_pp_open: 'PayPal didn\'t open', err_pp_open_t: 'Try again in a moment, or pay by card: you haven\'t been charged.', renews_n: '{p} a month for {n} months, then {f} every month.',
      vat_incl: 'Prices include VAT', vat_of: 'incl. {r}% VAT', offer: 'Offer', discount: 'Code {code}', processing: 'Processing payment…', to_paypal: 'Taking you to PayPal…', adding: 'Adding your credits…', dont_close: 'Don\'t close NoonFrame',
      bank_title: 'Confirm the payment', bank_sub: 'Your bank\'s check · 3D Secure', bank_text: 'We sent a notification to your bank app. Approve the {p} payment to NoonFrame.', other_method: 'Cancel and choose another method',
      welcome: 'Welcome to {plan}!', welcome_text: 'Your subscription is active. The AI assistant and logo-free Quick clips are unlocked.', added: 'Credits added', added_text: 'Use them right away for AI and Quick clips. They never expire.',
      got: '+{g} credits · you now have {n}', back_edit: 'Back to editing',
      paypal_wait: 'Finish paying in the PayPal window', paypal_wait_t: 'As soon as PayPal confirms, your credits arrive on their own.',
      err_declined: 'Your card was declined', err_declined_t: 'Your bank didn\'t authorise the payment. Try another card or method: you haven\'t been charged.',
      err_funds: 'Insufficient funds', err_funds_t: 'There isn\'t enough credit on the card. Try another card or method.',
      err_3ds_no: 'Your bank rejected the payment', err_3ds_no_t: 'You haven\'t been charged. Try another method or contact your bank.',
      err_3ds_time: 'Your bank didn\'t confirm in time', err_3ds_time_t: 'The payment was cancelled and you haven\'t been charged. Try again or use another method.',
      err_check: 'Check your card details', err_check_t: 'Number, expiry and security code must be complete.', err_terms: 'Accept the Terms of use', err_terms_t: 'Tick the box above before paying.',
      err_load: 'The payment didn\'t open', err_load_t: 'Close and try again in a moment: you haven\'t been charged.', err_expired: 'The payment has expired', err_expired_t: 'Close and try again: you haven\'t been charged.', err_pp: 'PayPal didn\'t confirm the payment', err_pp_t: 'You haven\'t been charged. Try PayPal again, or close this window and pay by card.', checking: 'Checking the payment…', err_again: 'The payment didn\'t go through', err_again_t: 'You haven\'t been charged. Check your connection and card details, then try again.', err_unsure: 'We didn\'t get a confirmation', err_unsure_t: 'The connection may have dropped. If the payment went through you\'ll see it here shortly; otherwise try again: you won\'t pay twice.', unsure: 'Don\'t pay again: we\'ll tell you here as soon as we know how it went.',
      copy_details: 'Copy details for support', copied: 'Copied', test: 'Test', card_number: 'Card number', expiry: 'Expiry', cvc: 'Security code', name_on_card: 'Name on card', zip: 'Postal code',
      test_cards: 'Test cards: 4242 succeeds, 3184 asks your bank, 0002 declined, 9995 insufficient funds. Code NOON20.' },
    fr: { payment: 'Paiement', total_today: 'Total aujourd\'hui', have_code: 'Tu as un code promo ?', code_ph: 'Code promo', apply: 'Appliquer', code_bad: 'Ce code n\'existe pas ou a expiré', code_off: 'Ce prix est déjà remisé : les codes ne se cumulent pas.',
      by_stripe: 'Paiement géré par Stripe', no_card_data: 'Les données de carte ne passent pas par les serveurs de NoonFrame.', or_card: 'ou paie par carte',
      terms: 'J\'accepte les Conditions d\'utilisation. Je demande les crédits tout de suite et je sais qu\'une fois utilisés, je perds le droit de rétractation de 14 jours, qui s\'exerce ici.', terms_link: 'Conditions d\'utilisation', wd_link: 's\'exerce ici',
      pay_x: 'Payer {p}', renews_auto: 'Renouvellement automatique · résilie quand tu veux', one_time: 'Paiement unique', sub_monthly: 'Abonnement mensuel', sub_yearly: 'Abonnement annuel', topup: 'Recharge',
      renews: 'Puis {p} chaque mois à partir du {date}. Résilie quand tu veux dans Compte : il reste actif jusqu\'à la fin de la période.', renews_y: 'Puis {p} chaque année à partir du {date}. Résilie quand tu veux dans Compte : il reste actif jusqu\'à la fin de la période.',
      every: 'Paiement une fois par an, crédits chaque mois.', welcome_studio: 'L\'abonnement est actif. Les crédits arrivent chaque mois et servent pour les vidéos, les images, l\'audio et les clips.', added_studio: 'Utilise-les tout de suite pour des vidéos, des images, de l\'audio et des clips. Ils n\'expirent pas.', added_clip: 'Utilise-les tout de suite pour des clips. Ils n\'expirent pas.', back_studio: 'Retour à Studio',
      close: 'Fermer', got_pay: 'Paiement reçu', soon: 'Quelques secondes suffisent en général. Tu peux fermer : ça continue tout seul.', activating: 'On active ton offre…', old: 'Ce paiement a expiré', old_t: 'Tu en as ouvert un autre, ou trop de temps a passé. Tu n\'as rien payé ici.', old_go: 'Le rouvrir',
      err_pp_block: 'Ton navigateur a bloqué la fenêtre PayPal', err_pp_block_t: 'Autorise les fenêtres pop-up pour ce site et réessaie, ou paie par carte.', err_pp_open: 'PayPal ne s\'est pas ouvert', err_pp_open_t: 'Réessaie dans un instant ou paie par carte : rien n\'a été débité.', renews_n: '{p} par mois pendant {n} mois, puis {f} chaque mois.',
      vat_incl: 'Prix TTC', vat_of: 'dont TVA {r} %', offer: 'Offre', discount: 'Code {code}', processing: 'Paiement en cours…', to_paypal: 'Je t\'emmène sur PayPal…', adding: 'J\'ajoute tes crédits…', dont_close: 'Ne ferme pas NoonFrame',
      bank_title: 'Confirme le paiement', bank_sub: 'Vérification de ta banque · 3D Secure', bank_text: 'Nous avons envoyé une notification dans l\'app de ta banque. Approuve le paiement de {p} à NoonFrame.', other_method: 'Annuler et choisir un autre moyen',
      welcome: 'Bienvenue dans {plan} !', welcome_text: 'L\'abonnement est actif. L\'assistant IA et les Clips rapides sans logo sont débloqués.', added: 'Crédits ajoutés', added_text: 'Utilise-les tout de suite pour l\'IA et les Clips rapides. Ils n\'expirent pas.',
      got: '+{g} crédits · tu en as maintenant {n}', back_edit: 'Retour au montage',
      paypal_wait: 'Termine le paiement dans la fenêtre PayPal', paypal_wait_t: 'Dès que PayPal confirme, les crédits arrivent tout seuls.',
      err_declined: 'Ta carte a été refusée', err_declined_t: 'Ta banque n\'a pas autorisé le paiement. Essaie une autre carte ou un autre moyen : rien n\'a été débité.',
      err_funds: 'Fonds insuffisants', err_funds_t: 'Le solde de la carte est insuffisant. Essaie une autre carte ou un autre moyen.',
      err_3ds_no: 'Ta banque a refusé le paiement', err_3ds_no_t: 'Rien n\'a été débité. Essaie un autre moyen ou contacte ta banque.',
      err_3ds_time: 'Ta banque n\'a pas confirmé à temps', err_3ds_time_t: 'Le paiement a été annulé et rien n\'a été débité. Réessaie ou utilise un autre moyen.',
      err_check: 'Vérifie les données de la carte', err_check_t: 'Numéro, date d\'expiration et code de sécurité doivent être complets.', err_terms: 'Accepte les Conditions d\'utilisation', err_terms_t: 'Coche la case ci-dessus avant de payer.',
      err_load: 'Le paiement ne s\'est pas ouvert', err_load_t: 'Ferme et réessaie dans un instant : rien n\'a été débité.', err_expired: 'Le paiement a expiré', err_expired_t: 'Ferme et réessaie : rien n\'a été débité.', err_pp: 'PayPal n\'a pas confirmé le paiement', err_pp_t: 'Rien n\'a été débité. Réessaie avec PayPal, ou ferme cette fenêtre et paie par carte.', checking: 'Je vérifie le paiement…', err_again: 'Le paiement n\'a pas abouti', err_again_t: 'Rien n\'a été débité. Vérifie ta connexion et les données de la carte, puis réessaie.', err_unsure: 'Pas de confirmation reçue', err_unsure_t: 'La connexion a peut-être été coupée. Si le paiement est passé, tu le verras ici dans un instant ; sinon, réessaie : tu ne paieras pas deux fois.', unsure: 'Ne paie pas une deuxième fois : dès qu\'on sait ce qu\'il en est, on te le dit ici.',
      copy_details: 'Copier les détails pour le support', copied: 'Copié', test: 'Test', card_number: 'Numéro de carte', expiry: 'Expiration', cvc: 'Code de sécurité', name_on_card: 'Nom sur la carte', zip: 'Code postal',
      test_cards: 'Cartes de test : 4242 réussit, 3184 demande la banque, 0002 refusée, 9995 fonds insuffisants. Code NOON20.' },
    de: { payment: 'Zahlung', total_today: 'Heute fällig', have_code: 'Hast du einen Rabattcode?', code_ph: 'Rabattcode', apply: 'Anwenden', code_bad: 'Dieser Code existiert nicht oder ist abgelaufen', code_off: 'Dieser Preis ist schon reduziert: Codes lassen sich nicht kombinieren.',
      by_stripe: 'Zahlung über Stripe', no_card_data: 'Kartendaten laufen nie über die Server von NoonFrame.', or_card: 'oder mit Karte zahlen',
      terms: 'Ich akzeptiere die Nutzungsbedingungen. Ich möchte die Credits sofort und weiß, dass ich nach der Nutzung mein 14-tägiges Widerrufsrecht verliere, das ich hier ausüben kann.', terms_link: 'Nutzungsbedingungen', wd_link: 'hier ausüben',
      pay_x: '{p} bezahlen', renews_auto: 'Verlängert sich automatisch · jederzeit kündbar', one_time: 'Einmalzahlung', sub_monthly: 'Monatsabo', sub_yearly: 'Jahresabo', topup: 'Aufladung',
      renews: 'Danach {p} monatlich ab {date}. Jederzeit unter Konto kündbar: bleibt bis zum Ende des Zeitraums aktiv.', renews_y: 'Danach {p} jährlich ab {date}. Jederzeit unter Konto kündbar: bleibt bis zum Ende des Zeitraums aktiv.',
      every: 'Einmal im Jahr zahlen, jeden Monat Credits.', welcome_studio: 'Dein Abo ist aktiv. Die Credits kommen jeden Monat und gelten für Videos, Bilder, Audio und Clips.', added_studio: 'Sofort nutzbar für Videos, Bilder, Audio und Clips. Sie verfallen nicht.', added_clip: 'Sofort nutzbar für Clips. Sie verfallen nicht.', back_studio: 'Zurück zu Studio',
      close: 'Schließen', got_pay: 'Zahlung erhalten', soon: 'Meist dauert es nur ein paar Sekunden. Du kannst schließen: Es läuft von allein weiter.', activating: 'Dein Plan wird aktiviert…', old: 'Diese Zahlung ist abgelaufen', old_t: 'Du hast eine andere geöffnet oder es ist zu viel Zeit vergangen. Hier hast du nichts bezahlt.', old_go: 'Neu öffnen',
      err_pp_block: 'Dein Browser hat das PayPal-Fenster blockiert', err_pp_block_t: 'Erlaube Pop-ups für diese Website und versuch es noch einmal oder zahl mit Karte.', err_pp_open: 'PayPal hat sich nicht geöffnet', err_pp_open_t: 'Versuch es gleich noch einmal oder zahl mit Karte: Dir wurde nichts berechnet.', renews_n: '{p} monatlich für {n} Monate, danach {f} monatlich.',
      vat_incl: 'Preise inkl. MwSt.', vat_of: 'inkl. {r} % MwSt.', offer: 'Angebot', discount: 'Code {code}', processing: 'Zahlung läuft…', to_paypal: 'Weiter zu PayPal…', adding: 'Credits werden hinzugefügt…', dont_close: 'NoonFrame nicht schließen',
      bank_title: 'Zahlung bestätigen', bank_sub: 'Prüfung deiner Bank · 3D Secure', bank_text: 'Wir haben eine Mitteilung an deine Banking-App geschickt. Bestätige die Zahlung von {p} an NoonFrame.', other_method: 'Abbrechen und andere Methode wählen',
      welcome: 'Willkommen bei {plan}!', welcome_text: 'Dein Abo ist aktiv. KI-Assistent und Schnelle Clips ohne Logo sind freigeschaltet.', added: 'Credits hinzugefügt', added_text: 'Sofort nutzbar für KI und Schnelle Clips. Sie verfallen nicht.',
      got: '+{g} Credits · du hast jetzt {n}', back_edit: 'Zurück zum Schneiden',
      paypal_wait: 'Schließ die Zahlung im PayPal-Fenster ab', paypal_wait_t: 'Sobald PayPal bestätigt, kommen die Credits von selbst.',
      err_declined: 'Deine Karte wurde abgelehnt', err_declined_t: 'Deine Bank hat die Zahlung nicht freigegeben. Versuch eine andere Karte oder Methode: Dir wurde nichts berechnet.',
      err_funds: 'Unzureichende Deckung', err_funds_t: 'Auf der Karte ist nicht genug Guthaben. Versuch eine andere Karte oder Methode.',
      err_3ds_no: 'Deine Bank hat die Zahlung abgelehnt', err_3ds_no_t: 'Dir wurde nichts berechnet. Versuch eine andere Methode oder kontaktiere deine Bank.',
      err_3ds_time: 'Deine Bank hat nicht rechtzeitig bestätigt', err_3ds_time_t: 'Die Zahlung wurde abgebrochen, dir wurde nichts berechnet. Versuch es erneut oder nutze eine andere Methode.',
      err_check: 'Prüf deine Kartendaten', err_check_t: 'Nummer, Ablaufdatum und Prüfnummer müssen vollständig sein.', err_terms: 'Akzeptiere die Nutzungsbedingungen', err_terms_t: 'Hak das Kästchen oben an, bevor du zahlst.',
      err_load: 'Die Zahlung hat sich nicht geöffnet', err_load_t: 'Schließ und versuch es gleich noch einmal: Dir wurde nichts berechnet.', err_expired: 'Die Zahlung ist abgelaufen', err_expired_t: 'Schließ und versuch es erneut: Dir wurde nichts berechnet.', err_pp: 'PayPal hat die Zahlung nicht bestätigt', err_pp_t: 'Dir wurde nichts berechnet. Versuch es noch einmal mit PayPal oder schließ dieses Fenster und zahl mit Karte.', checking: 'Zahlung wird geprüft…', err_again: 'Die Zahlung ging nicht durch', err_again_t: 'Dir wurde nichts berechnet. Prüf deine Verbindung und die Kartendaten und versuch es noch einmal.', err_unsure: 'Keine Bestätigung erhalten', err_unsure_t: 'Vielleicht ist die Verbindung abgebrochen. Wenn die Zahlung durchgegangen ist, siehst du es gleich hier; sonst versuch es noch einmal: Du zahlst nicht doppelt.', unsure: 'Zahl nicht noch einmal: Sobald wir wissen, wie es ausgegangen ist, steht es hier.',
      copy_details: 'Details für den Support kopieren', copied: 'Kopiert', test: 'Test', card_number: 'Kartennummer', expiry: 'Ablaufdatum', cvc: 'Prüfnummer', name_on_card: 'Name auf der Karte', zip: 'PLZ',
      test_cards: 'Testkarten: 4242 klappt, 3184 fragt die Bank, 0002 abgelehnt, 9995 keine Deckung. Code NOON20.' },
    pt: { payment: 'Pagamento', total_today: 'Total hoje', have_code: 'Tem um código de desconto?', code_ph: 'Código de desconto', apply: 'Aplicar', code_bad: 'Este código não existe ou expirou', code_off: 'Este preço já tem desconto: os códigos não se acumulam.',
      by_stripe: 'Pagamento processado pela Stripe', no_card_data: 'Os dados do cartão não passam pelos servidores da NoonFrame.', or_card: 'ou pague com cartão',
      terms: 'Aceito os Termos de uso. Peço os créditos agora e sei que, depois de usados, perco o direito de arrependimento (retratação) de 14 dias, que se exerce aqui.', terms_link: 'Termos de uso', wd_link: 'se exerce aqui',
      pay_x: 'Pagar {p}', renews_auto: 'Renova automaticamente · cancele quando quiser', one_time: 'Pagamento único', sub_monthly: 'Assinatura mensal', sub_yearly: 'Assinatura anual', topup: 'Recarga',
      renews: 'Depois {p} por mês a partir de {date}. Cancele quando quiser em Conta: fica ativa até o fim do período.', renews_y: 'Depois {p} por ano a partir de {date}. Cancele quando quiser em Conta: fica ativa até o fim do período.',
      every: 'Pague uma vez por ano, créditos todo mês.', welcome_studio: 'A assinatura está ativa. Os créditos chegam todo mês e valem para vídeos, imagens, áudio e clipes.', added_studio: 'Você já pode usá-los em vídeos, imagens, áudio e clipes. Eles não expiram.', added_clip: 'Você já pode usá-los em clipes. Eles não expiram.', back_studio: 'Voltar ao Studio',
      close: 'Fechar', got_pay: 'Pagamento recebido', soon: 'Normalmente leva poucos segundos. Pode fechar: continua sozinho.', activating: 'Ativando seu plano…', old: 'Este pagamento expirou', old_t: 'Você abriu outro ou passou tempo demais. Aqui você não pagou nada.', old_go: 'Reabrir',
      err_pp_block: 'Seu navegador bloqueou a janela do PayPal', err_pp_block_t: 'Permita pop-ups para este site e tente de novo, ou pague com cartão.', err_pp_open: 'O PayPal não abriu', err_pp_open_t: 'Tente de novo daqui a pouco ou pague com cartão: nada foi cobrado.', renews_n: '{p} por mês durante {n} meses, depois {f} por mês.',
      vat_incl: 'Preços com impostos incluídos', vat_of: 'inclui {r}% de impostos', offer: 'Oferta', discount: 'Código {code}', processing: 'Processando o pagamento…', to_paypal: 'Levando você para o PayPal…', adding: 'Adicionando os créditos…', dont_close: 'Não feche o NoonFrame',
      bank_title: 'Confirme o pagamento', bank_sub: 'Verificação do seu banco · 3D Secure', bank_text: 'Enviamos uma notificação para o app do seu banco. Aprove o pagamento de {p} para a NoonFrame.', other_method: 'Cancelar e escolher outro método',
      welcome: 'Boas-vindas ao {plan}!', welcome_text: 'A assinatura está ativa. O assistente de IA e os Clips rápidos sem logo já estão liberados.', added: 'Créditos adicionados', added_text: 'Você já pode usá-los na IA e nos Clips rápidos. Eles não expiram.',
      got: '+{g} créditos · agora você tem {n}', back_edit: 'Voltar a editar',
      paypal_wait: 'Conclua o pagamento na janela do PayPal', paypal_wait_t: 'Assim que o PayPal confirmar, os créditos chegam sozinhos.',
      err_declined: 'O cartão foi recusado', err_declined_t: 'O banco não autorizou o pagamento. Tente outro cartão ou método: nada foi cobrado.',
      err_funds: 'Saldo insuficiente', err_funds_t: 'O cartão não tem saldo suficiente. Tente outro cartão ou método.',
      err_3ds_no: 'O banco recusou o pagamento', err_3ds_no_t: 'Nada foi cobrado. Tente outro método ou fale com o seu banco.',
      err_3ds_time: 'O banco não confirmou a tempo', err_3ds_time_t: 'O pagamento foi cancelado e nada foi cobrado. Tente de novo ou use outro método.',
      err_check: 'Confira os dados do cartão', err_check_t: 'Número, validade e código de segurança precisam estar completos.', err_terms: 'Aceite os Termos de uso', err_terms_t: 'Marque a caixa acima antes de pagar.',
      err_load: 'O pagamento não abriu', err_load_t: 'Feche e tente de novo daqui a pouco: nada foi cobrado.', err_expired: 'O pagamento expirou', err_expired_t: 'Feche e tente de novo: nada foi cobrado.', err_pp: 'O PayPal não confirmou o pagamento', err_pp_t: 'Nada foi cobrado. Tente de novo com o PayPal ou feche esta janela e pague com cartão.', checking: 'Verificando o pagamento…', err_again: 'O pagamento não foi concluído', err_again_t: 'Nada foi cobrado. Confira a conexão e os dados do cartão e tente de novo.', err_unsure: 'Não recebemos a confirmação', err_unsure_t: 'A conexão pode ter caído. Se o pagamento foi concluído, você verá aqui em instantes; se não, tente de novo: você não paga duas vezes.', unsure: 'Não pague de novo: assim que soubermos o resultado, avisamos aqui.',
      copy_details: 'Copiar os detalhes para o suporte', copied: 'Copiado', test: 'Teste', card_number: 'Número do cartão', expiry: 'Validade', cvc: 'Código de segurança', name_on_card: 'Nome no cartão', zip: 'CEP',
      test_cards: 'Cartões de teste: 4242 aprovado, 3184 pede o banco, 0002 recusado, 9995 saldo insuficiente. Código NOON20.' },
    es: { payment: 'Pago', total_today: 'Total hoy', have_code: '¿Tienes un código de descuento?', code_ph: 'Código de descuento', apply: 'Aplicar', code_bad: 'Este código no existe o ha caducado', code_off: 'Este precio ya tiene descuento: los códigos no se acumulan.',
      by_stripe: 'Pago gestionado por Stripe', no_card_data: 'Los datos de la tarjeta no pasan por los servidores de NoonFrame.', or_card: 'o paga con tarjeta',
      terms: 'Acepto los Términos de uso. Pido los créditos ya y sé que, una vez usados, pierdo el derecho de desistimiento de 14 días, que se ejerce aquí.', terms_link: 'Términos de uso', wd_link: 'se ejerce aquí',
      pay_x: 'Pagar {p}', renews_auto: 'Se renueva solo · cancela cuando quieras', one_time: 'Pago único', sub_monthly: 'Suscripción mensual', sub_yearly: 'Suscripción anual', topup: 'Recarga',
      renews: 'Después {p} cada mes desde el {date}. Cancela cuando quieras en Cuenta: sigue activo hasta el final del periodo.', renews_y: 'Después {p} cada año desde el {date}. Cancela cuando quieras en Cuenta: sigue activo hasta el final del periodo.',
      every: 'Pagas una vez al año, créditos cada mes.', welcome_studio: 'La suscripción está activa. Los créditos llegan cada mes y sirven para vídeos, imágenes, audio y clips.', added_studio: 'Puedes usarlos ya para vídeos, imágenes, audio y clips. No caducan.', added_clip: 'Puedes usarlos ya para clips. No caducan.', back_studio: 'Volver a Studio',
      close: 'Cerrar', got_pay: 'Pago recibido', soon: 'Suele tardar unos segundos. Puedes cerrar: sigue solo.', activating: 'Activando tu plan…', old: 'Este pago ha caducado', old_t: 'Has abierto otro o ha pasado demasiado tiempo. Aquí no has pagado nada.', old_go: 'Volver a abrirlo',
      err_pp_block: 'Tu navegador ha bloqueado la ventana de PayPal', err_pp_block_t: 'Permite las ventanas emergentes en este sitio y vuelve a intentarlo, o paga con tarjeta.', err_pp_open: 'PayPal no se ha abierto', err_pp_open_t: 'Vuelve a intentarlo en un momento o paga con tarjeta: no te hemos cobrado nada.', renews_n: '{p} al mes durante {n} meses, después {f} cada mes.',
      vat_incl: 'Precios con IVA incluido', vat_of: 'IVA {r} % incluido', offer: 'Oferta', discount: 'Código {code}', processing: 'Procesando el pago…', to_paypal: 'Te llevo a PayPal…', adding: 'Añadiendo los créditos…', dont_close: 'No cierres NoonFrame',
      bank_title: 'Confirma el pago', bank_sub: 'Verificación de tu banco · 3D Secure', bank_text: 'Te hemos enviado una notificación a la app del banco. Aprueba el pago de {p} a NoonFrame.', other_method: 'Cancelar y elegir otro método',
      welcome: '¡Bienvenido a {plan}!', welcome_text: 'La suscripción está activa. El asistente de IA y los Clips rápidos sin logo ya están desbloqueados.', added: 'Créditos añadidos', added_text: 'Puedes usarlos ya para la IA y los Clips rápidos. No caducan.',
      got: '+{g} créditos · ahora tienes {n}', back_edit: 'Volver a editar',
      paypal_wait: 'Termina el pago en la ventana de PayPal', paypal_wait_t: 'En cuanto PayPal confirme, los créditos llegan solos.',
      err_declined: 'Tu tarjeta ha sido rechazada', err_declined_t: 'Tu banco no ha autorizado el pago. Prueba otra tarjeta u otro método: no te hemos cobrado nada.',
      err_funds: 'Fondos insuficientes', err_funds_t: 'La tarjeta no tiene saldo suficiente. Prueba otra tarjeta u otro método.',
      err_3ds_no: 'Tu banco ha rechazado el pago', err_3ds_no_t: 'No te hemos cobrado nada. Prueba otro método o contacta con tu banco.',
      err_3ds_time: 'Tu banco no ha confirmado a tiempo', err_3ds_time_t: 'El pago se ha cancelado y no te hemos cobrado nada. Vuelve a intentarlo o usa otro método.',
      err_check: 'Revisa los datos de la tarjeta', err_check_t: 'Número, caducidad y código de seguridad deben estar completos.', err_terms: 'Acepta los Términos de uso', err_terms_t: 'Marca la casilla de arriba antes de pagar.',
      err_load: 'El pago no se ha abierto', err_load_t: 'Cierra y vuelve a intentarlo en un momento: no te hemos cobrado nada.', err_expired: 'El pago ha caducado', err_expired_t: 'Cierra y vuelve a intentarlo: no te hemos cobrado nada.', err_pp: 'PayPal no ha confirmado el pago', err_pp_t: 'No te hemos cobrado nada. Vuelve a intentarlo con PayPal o cierra esta ventana y paga con tarjeta.', checking: 'Comprobando el pago…', err_again: 'El pago no se ha completado', err_again_t: 'No te hemos cobrado nada. Revisa la conexión y los datos de la tarjeta y vuelve a intentarlo.', err_unsure: 'No ha llegado la confirmación', err_unsure_t: 'Puede que se haya cortado la conexión. Si el pago se ha completado, lo verás aquí enseguida; si no, inténtalo de nuevo: no pagarás dos veces.', unsure: 'No pagues otra vez: en cuanto sepamos cómo ha ido, te lo decimos aquí.',
      copy_details: 'Copiar los detalles para soporte', copied: 'Copiado', test: 'Prueba', card_number: 'Número de tarjeta', expiry: 'Caducidad', cvc: 'Código de seguridad', name_on_card: 'Nombre en la tarjeta', zip: 'Código postal',
      test_cards: 'Tarjetas de prueba: 4242 funciona, 3184 pide el banco, 0002 rechazada, 9995 fondos insuficientes. Código NOON20.' },
  };
  function legal(it, other) { return LANG === 'it' ? it : LANG + '/' + other; }   // le pagine legali ci sono in tutte e 6 le lingue (tools/legali.py)

  // ---------------------------------------------------------------- parametri (dopo il #; dopo il ritorno da PayPal: ?esito=ok)
  var P = {};
  (location.hash || '').slice(1).split('&').forEach(function (kv) {
    var i = kv.indexOf('=');
    if (i > 0) { try { P[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1)); } catch (e) { /* parametro rotto: si ignora */ } }
  });
  var Q = new URLSearchParams(location.search);
  var back = Q.get('esito') === 'ok';
  if (back) { try { var keep = JSON.parse(sessionStorage.getItem('nf-pay') || '{}'); Object.keys(keep).forEach(function (k) { if (!(k in P)) P[k] = keep[k]; }); } catch (e) { /* */ } }
  var LANG = T[P.lang] ? P.lang : ((navigator.language || 'it').slice(0, 2) in T ? (navigator.language || 'it').slice(0, 2) : 'it');
  var L = T[LANG];
  var t = function (k, v) { var s = L[k] || T.it[k] || k; if (v) Object.keys(v).forEach(function (x) { s = s.split('{' + x + '}').join(v[x]); }); return s; };
  var LOCALE = { it: 'it-IT', en: 'en-GB', fr: 'fr-FR', de: 'de-DE', pt: 'pt-BR', es: 'es-ES' }[LANG];
  // dentro un riquadro: dell'app (indirizzo locale) o della pagina delle clip su noonframe.com
  var embed = P.embed === '1' && (/^http:\/\/(127\.0\.0\.1|localhost):\d{2,5}$/.test(P.po || '') || P.po === 'https://noonframe.com');
  var paypalWin = P.method === 'paypal';
  // pagamento finto (prove senza Stripe): solo dall'app o dal sito che girano in locale, mai da un link su noonframe.com
  var mock = P.mock === '1' && /^http:\/\/(127\.0\.0\.1|localhost):\d{2,5}$/.test(P.po || '');
  var isPlan = P.kind === 'plan' || P.kind === 'plan_offer';
  var yearly = P.period === 'year';
  document.documentElement.lang = LANG;
  document.title = 'NoonFrame · ' + T[LANG].payment;
  document.documentElement.dataset.theme = P.theme === 'light' ? 'light' : 'dark';
  if (P.app === 'studio') document.documentElement.dataset.app = 'studio';
  if (!embed) document.body.classList.add('top');

  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  // verso l'app che ha aperto il foglio (solo lei, e solo dall'indirizzo locale dell'app)
  var tell = function (ev, data) {
    if (!embed) return;
    var m = { nf: 'pay', ev: ev };
    if (data) Object.keys(data).forEach(function (k) { m[k] = data[k]; });
    try { parent.postMessage(m, P.po); } catch (e) { /* */ }
  };

  // ---------------------------------------------------------------- testi della pagina
  document.querySelectorAll('[data-t]').forEach(function (e) { e.textContent = t(e.dataset.t); });
  document.querySelectorAll('[data-tp]').forEach(function (e) { e.placeholder = t(e.dataset.tp); });
  $('x').setAttribute('aria-label', t('close'));
  (function terms() {   // la frase con i suoi due link: i Termini e la pagina del recesso (va detto prima di pagare: Codice del consumo, art. 49)
    var s = t('terms'), box = $('termst');
    [[t('terms_link'), legal('termini.html', 'terms.html')], [t('wd_link'), legal('recesso.html', 'withdraw.html')]].forEach(function (x) {
      var i = s.indexOf(x[0]), a = el('a', null, x[0]);
      a.href = 'https://noonframe.com/' + x[1];
      a.target = '_blank'; a.rel = 'noopener';
      box.appendChild(document.createTextNode(i < 0 ? s + ' ' : s.slice(0, i))); box.appendChild(a);
      s = i < 0 ? '' : s.slice(i + x[0].length);
    });
    box.appendChild(document.createTextNode(s));
  })();

  // ---------------------------------------------------------------- riepilogo (prima dai dati dell'app, poi da Stripe)
  $('kind').textContent = isPlan ? t(yearly ? 'sub_yearly' : 'sub_monthly') : t('topup');
  $('name').textContent = P.name || 'NoonFrame';
  $('det').textContent = P.det || '';
  $('kind').hidden = !isPlan && (P.det || '').indexOf(t('topup')) === 0;   // «Ricarica · non scadono» lo dice gia'
  $('test').hidden = !(P.test === '1' || mock);
  $('payn').textContent = isPlan ? t('renews_auto') : t('one_time');
  // il primo rinnovo, sempre con l'anno. Dal 31 gennaio un mese dopo e' il 28 febbraio, come fa Stripe
  var nextDate = function () {
    var n = new Date(), d = new Date(n.getFullYear(), n.getMonth() + (yearly ? 12 : 1) + 1, 0);
    d.setDate(Math.min(n.getDate(), d.getDate()));
    return d.toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' }).replace(/ /g, '\u00A0');
  };
  function summary(s) {
    // s: { item, items:[{name, amount}], discount:[{label, amount}], tax:[{label}], total, next }
    var rows = $('rows');
    rows.textContent = '';
    (s.items || []).forEach(function (it) { var r = el('div', 'pg-row'); r.appendChild(el('span', null, it.name)); r.appendChild(el('b', null, it.amount)); rows.appendChild(r); });
    (s.discount || []).forEach(function (d) { var r = el('div', 'pg-row ok'); r.appendChild(el('span', null, d.label)); r.appendChild(el('b', null, '−' + d.amount)); rows.appendChild(r); });
    (s.tax && s.tax.length ? s.tax : [{ label: t('vat_incl') }]).forEach(function (x) { var r = el('div', 'pg-row'); r.appendChild(el('span', null, x.label)); if (x.amount) r.appendChild(el('b', null, x.amount)); rows.appendChild(r); });
    // un prezzo solo e' gia' il totale: sul telefono la riga doppia non si mostra, e l'IVA va accanto al totale
    rows.classList.toggle('una', (s.items || []).length < 2 && (!(s.discount || []).length || !!$('codeoff')));
    $('totv').textContent = (s.tax && s.tax.length ? s.tax : [{ label: t('vat_incl') }]).map(function (x) { return x.label + (x.amount ? ' ' + x.amount : ''); }).join(' · ');
    $('total').textContent = s.total || '';
    $('payt').textContent = t('pay_x', { p: s.total || '' });
    var rn = $('renew');
    rn.hidden = !isPlan;
    rn.textContent = '';
    if (isPlan && yearly) rn.appendChild(el('b', null, t('every')));
    // offerta di piu' mesi: il prossimo pagamento e' ancora scontato, quindi si dice per quanto e quale prezzo viene dopo
    if (isPlan) rn.appendChild(document.createTextNode(P.months > 1 && P.full ? t('renews_n', { p: s.total || '', n: P.months, f: P.full }) + ' ' + t('renews').replace(/^.*?\. /, '')
      : t(yearly ? 'renews_y' : 'renews', { p: s.next || s.total || '', date: nextDate() })));
  }
  // quanto costa dopo: con un'offerta sul primo mese il prezzo pieno, altrimenti lo stesso di oggi. Con Stripe lo sostituisce il rinnovo vero della sessione
  var later = P.months === '0' ? '' : P.full || '';
  summary({ items: [{ name: P.name || '', amount: P.price || '' }], total: P.price || '', next: later });

  // ---------------------------------------------------------------- stati: in corso, banca, fatto, errore
  var busy = false;
  function shut() { if (embed) tell('close'); else try { window.close(); } catch (e) { /* */ } }
  function setBusy(on) { busy = on; $('x').disabled = on; $('pay').disabled = on; $('pay').classList.toggle('on', on); tell('busy', { on: on }); }
  // «Paga» risponde appena si lascia il dito. Chi viene dal campo della carta fa chiudere la tastiera (o sparire un avviso di Stripe) proprio mentre tocca: la
  // pagina si sposta e il browser il clic non lo manda. Il puntatore tenuto dal pulsante arriva lo stesso; il clic resta per la tastiera
  function onPay(go) {
    var b = $('pay'), at = null, own = false;   // own: questo tocco lo decide il pointerup, il suo clic non conta
    var run = function () { if (!busy && !b.disabled) go(); };
    b.addEventListener('pointerdown', function (e) { if (e.button > 0 || b.disabled) return; at = { id: e.pointerId, x: e.clientX, y: e.clientY }; b.classList.add('giu'); own = false; try { b.setPointerCapture(e.pointerId); own = true; } catch (x) { /* resta il clic */ } });
    b.addEventListener('pointerup', function (e) { var a = at; at = null; b.classList.remove('giu'); if (own && a && a.id === e.pointerId && Math.abs(e.clientX - a.x) < 24 && Math.abs(e.clientY - a.y) < 24) run(); });
    b.addEventListener('pointercancel', function () { at = null; b.classList.remove('giu'); });
    b.addEventListener('click', function (e) { if (own && e.detail) { own = false; return; } run(); });
  }
  // un fotogramma: lo stato «in corso» si deve vedere prima che Stripe tenga occupata la pagina
  function shown() { return new Promise(function (ok) { requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(ok, 0); }); }); setTimeout(ok, 120); }); }
  var state = $('state'), under = document.querySelectorAll('.pg-l, .pg-r');
  // quello che sta sotto non si tocca e non si raggiunge col tasto Tab finche' c'e' uno stato sopra
  function covered(on) { under.forEach(function (n) { n.inert = on; }); }
  function showState(nodes) { covered(true); state.textContent = ''; nodes.forEach(function (n) { if (n) state.appendChild(n); }); state.hidden = false; }
  function hideState() { covered(false); state.hidden = true; state.textContent = ''; }
  function spinning(title, sub) { showState([el('div', 'pg-spin'), el('p', 'big', title), sub ? el('p', 'muted', sub) : null]); }
  // sul telefono il piede con «Paga» resta fermo in basso: quello che si porta in vista (un errore, il campo del codice) si ferma sopra, non dietro
  function above() {
    var foot = document.querySelector('.pg-f');
    document.querySelector('.pg').style.scrollPaddingBottom = (getComputedStyle(foot).position === 'sticky' ? foot.offsetHeight : 0) + 24 + 'px';
  }
  addEventListener('resize', above);
  var errInfo = '';
  // say: la frase, se chi ha aperto il foglio la sa gia'
  function fail(key, info, say) {
    hideState(); setBusy(false);
    if (key === 'load' || key === 'expired') { $('pay').disabled = true; tell('ready'); }   // qui non si paga piu': «Paga» si spegne, e chi ha aperto il foglio toglie la sua attesa perche' l'errore si veda
    if (key === 'terms') {   // la casella e' accanto a Paga: la si evidenzia invece del riquadro d'errore
      var l = $('termsl'); l.classList.remove('need'); void l.offsetWidth; l.classList.add('need');
      $('terms').setAttribute('aria-invalid', 'true'); $('terms').focus(); return;
    }
    $('errt').textContent = t('err_' + key); $('errx').textContent = say || t('err_' + key + '_t');
    errInfo = info || ''; $('copy').hidden = !errInfo; $('copy').textContent = t('copy_details');
    $('err').hidden = false;
    above(); $('err').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function clearErr() { $('err').hidden = true; }
  $('terms').addEventListener('change', function () { $('termsl').classList.remove('need'); $('terms').removeAttribute('aria-invalid'); });
  $('copy').addEventListener('click', function () {
    var b = $('copy');
    (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(errInfo) : Promise.reject()).then(function () { b.textContent = t('copied'); }, function () { b.textContent = errInfo; });
  });
  var gotLine = null, head = null, text = null, st = P.app === 'studio' ? '_studio' : '';
  // il foglio non vale piu': ne e' stato aperto un altro (Stripe tiene buono solo l'ultimo) o e' passato troppo tempo. Studio ne apre uno nuovo
  function old() {
    if (!st || !embed) return fail('expired');
    setBusy(false); $('pay').disabled = true;
    var h = el('h3', null, t('old')), b = el('button', 'btn', t('old_go')), x = el('button', 'linkish', t('close'));
    h.tabIndex = -1;
    b.addEventListener('click', function () { tell('again'); });
    x.addEventListener('click', shut);
    showState([h, el('p', null, t('old_t')), b, x]);
    tell('ready'); h.focus();   // chi ascolta la pagina sente subito cos'e' successo
  }
  function welcome() {
    head.textContent = isPlan ? t('welcome', { plan: P.plan || P.name || 'NoonFrame' }) : t('added');
    text.textContent = t(isPlan ? (st ? 'welcome_studio' : 'welcome_text') : st ? (P.clip === '1' ? 'added_clip' : 'added_studio') : 'added_text');
  }
  // pagato. In Studio «e' attivo» si dice solo quando il server lo conferma (credited): prima c'e' solo il pagamento
  function done() {
    setBusy(false);
    var c = el('div', 'pg-check');
    c.innerHTML = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    head = el('h3'); text = el('p'); gotLine = el('p', 'big', t(st && isPlan ? 'activating' : 'adding'));
    if (st) { head.textContent = t('got_pay'); text.textContent = t('soon'); } else welcome();
    var btn = el('button', 'btn', t(st ? 'back_studio' : 'back_edit'));
    btn.addEventListener('click', shut);
    showState([c, head, text, gotLine, embed || !back ? btn : null]);
    if (st) { head.tabIndex = -1; head.focus(); }
    tell('done', { kind: P.kind || '' });
    try { sessionStorage.removeItem('nf-pay'); } catch (e) { /* */ }
  }
  // l'app dice quanti crediti sono arrivati (dal server, dopo la conferma di Stripe)
  window.addEventListener('message', function (e) {
    if (!embed || e.origin !== P.po || !e.data || e.data.nf !== 'pay') return;
    if (e.data.ev === 'paid' && !gotLine) done();   // pagato nella finestra di PayPal
    if (e.data.ev === 'credited' && !gotLine) done();
    if (e.data.ev === 'paypal_fail') { if (e.data.why === 'closed') hideState(); else fail(e.data.why === 'blocked' ? 'pp_block' : 'pp_open', '', e.data.say); }
    if (e.data.ev === 'old' && !busy && !gotLine) old();
    if (e.data.ev === 'credited' && gotLine) {
      welcome();
      var fmt = function (n) { return Number(n || 0).toLocaleString(LOCALE, { useGrouping: 'always' }); };
      gotLine.textContent = e.data.got > 0 ? t('got', { g: fmt(e.data.got), n: fmt(e.data.balance) }) : '';
    }
  });
  $('x').addEventListener('click', function () { if (!busy) shut(); });
  // Esc chiude anche quando il fuoco è qui dentro: la pagina che contiene il foglio non lo sente
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && embed && !busy) tell('close'); });

  // ---------------------------------------------------------------- codice sconto
  $('codeq').addEventListener('click', function () { $('code').hidden = false; $('codeq').hidden = true; above(); $('codein').focus(); });
  // sulle ricariche e sui piani già in offerta Stripe non accetta codici: il campo direbbe «non esiste» anche a un codice buono
  var noCode = function () {
    if ($('codeoff')) return;
    var p = el('p', 'pg-renew', t('code_off'));
    p.id = 'codeoff'; $('codeq').after(p);
    $('codeq').hidden = $('code').hidden = true;
  };
  if (P.kind === 'plan_offer') noCode(); else if (P.kind !== 'plan') $('codeq').hidden = true;
  var applyCode = null;   // (codice) => Promise<boolean>
  $('codego').addEventListener('click', function () {
    var v = $('codein').value.trim();
    if (!v || !applyCode) return;
    $('codego').disabled = true; $('codeerr').hidden = true;
    applyCode(v).then(function (ok) { $('codego').disabled = false; $('codeerr').hidden = ok; if (ok) $('codein').value = ''; else $('codeerr').scrollIntoView({ block: 'nearest' }); });
  });
  $('codein').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('codego').click(); });

  // ---------------------------------------------------------------- PayPal: nel foglio dell'app si apre la sua finestra
  if (embed && !paypalWin) {
    $('paypal').hidden = false;
    $('paypal').addEventListener('click', function () {
      clearErr();
      if (!$('terms').checked) return fail('terms');
      tell('paypal');
      // il link nasce dove c'era il pulsante di PayPal: un secondo tocco dato per fretta non deve annullare subito
      var cancel = el('button', 'linkish', t('other_method')), since = Date.now();
      cancel.addEventListener('click', function () { if (Date.now() - since < 700) return; hideState(); tell('paypal_cancel'); });
      showState([el('div', 'pg-spin'), el('p', 'big', t('paypal_wait')), el('p', 'muted', t('paypal_wait_t')), cancel]);
    });
  }
  $('or').hidden = $('paypal').hidden;   // "oppure paga con la carta" solo se sopra c'e' un altro modo di pagare

  // chiavi pubbliche dell'account Stripe di NoonFrame: con un'altra chiave la pagina non parte, cosi' nessuno puo' usare
  // noonframe.com/paga.html per farsi pagare su un suo account Stripe. Lista vuota = controllo spento
  var NF_PK = [];
  if (!mock && P.pk && NF_PK.length && NF_PK.indexOf(P.pk) < 0) { fail('load', 'pk'); return; }

  // ritorno da PayPal (o da un'altra pagina della banca): Stripe riporta qui anche quando il pagamento NON e' andato
  // (annullato o rifiutato su PayPal). Prima si chiede a Stripe lo stato vero: completato = fatto; se no lo si dice e si
  // puo' riprovare (senza ripartire da solo verso PayPal). Pagine aperte prima di questa versione (senza i dati): come prima
  var recheck = back && !!P.cs && !!P.pk;
  if (back && !recheck) { done(); return; }
  if (recheck) spinning(t('checking'), t('unsure'));
  if (!P.cs && !mock) { fail('load'); return; }

  // ---------------------------------------------------------------- prove senza Stripe (mock=1): le carte di prova del mockup
  if (mock && paypalWin) { spinning(t('to_paypal'), t('dont_close')); return setTimeout(done, 1800); }   // prova: PayPal finto
  if (mock) return mockPay();

  // ---------------------------------------------------------------- Stripe
  (function load() {
    var s = document.createElement('script');
    s.src = 'https://js.stripe.com/endive/stripe.js';
    s.onload = function () { start().catch(function (e) { fail('load', String(e && e.message || e)); }); };
    s.onerror = function () { s.remove(); if (recheck) setTimeout(load, 3000); else fail('load', 'stripe.js'); };   // di ritorno da PayPal si riprova: puo' aver gia' pagato
    document.head.appendChild(s);
  })();

  var FONT = P.app === 'studio' ? ['Geist', 'studio/fonts/geist.woff2', '100 900'] : ['Manrope', 'fonts/manrope.ttf', '200 800'];
  function appearance() {
    var cs = getComputedStyle(document.documentElement), v = function (n) { return cs.getPropertyValue(n).trim(); };
    var light = document.documentElement.dataset.theme === 'light';
    return {
      theme: light ? 'stripe' : 'night',
      variables: { colorPrimary: v('--ac'), colorBackground: light ? '#FFFFFF' : '#17191F', colorText: v('--tx'), colorDanger: v('--err'), fontFamily: FONT[0] + ', system-ui, sans-serif', borderRadius: '11px', spacingUnit: '4px' },
      rules: { '.Input': { border: '1.5px solid ' + v('--gline'), padding: '12px' }, '.Label': { fontSize: '12px', fontWeight: '600', color: v('--t2') } },
    };
  }
  async function start() {
    /* global Stripe */
    var stripe = Stripe(P.pk, { locale: LOCALE }), wait = function (ms) { return new Promise(function (go) { setTimeout(go, ms); }); };
    var fontUrl = new URL(FONT[1], location.href).href;
    var checkout = stripe.initCheckoutElementsSdk({ clientSecret: P.cs, elementsOptions: { appearance: appearance(), fonts: [{ family: FONT[0], src: 'url(' + fontUrl + ')', weight: FONT[2] }] } });
    var lr = await (recheck ? Promise.race([checkout.loadActions(), wait(12000)]) : checkout.loadActions()) || {};   // di ritorno da PayPal non si aspetta per sempre: si richiede (sure)
    var ended = function (m) { return /session|checkout/i.test(m) && /expir|no longer|not active|inactive/i.test(m); };
    // com'e' andata davvero, chiesto a Stripe da capo: 'complete', 'expired', 'open', oppure '' se non risponde in tempo o non si capisce. In inglese, per
    // leggere anche una risposta che e' solo una frase. Dopo un '' si riparte da una copia nuova: quella nata senza rete puo' restare muta per sempre
    var asker = null;
    var truth = async function (ms) {
      var how = '';
      try {
        asker = asker || Stripe(P.pk, { locale: 'en' });
        var r = await Promise.race([asker.initCheckoutElementsSdk({ clientSecret: P.cs }).loadActions(), wait(ms)]), x = r && r.type === 'success' ? r.actions.getSession() : null;
        var m = String((r && r.error && r.error.message) || ''), no = /expir/i.test(m), yes = /complet|succe|paid/i.test(m);
        how = x && x.status && x.status.type ? x.status.type : no === yes ? '' : no ? 'expired' : 'complete';
      } catch (e) { /* non risponde */ }
      if (!how) asker = null;
      return how;
    };
    // la rete e' caduta mentre si pagava, o l'errore non e' della banca: il pagamento puo' essere passato lo stesso. Prima di dire «non ti abbiamo addebitato
    // niente» lo si chiede a Stripe, finche' non risponde. «Paga» intanto resta coperto, e Studio guarda se il piano o i crediti arrivano
    var sure = async function (info) {
      setBusy(false); tell('check', { on: true });
      var x = el('button', 'linkish', t('close')), how = '';
      x.addEventListener('click', shut);
      showState([el('div', 'pg-spin'), el('p', 'big', t('checking')), el('p', 'muted', t('unsure')), x]);
      // un «open» solo non basta: la richiesta puo' essere arrivata e la banca sta ancora rispondendo. Al terzo vuol dire che non e' partito niente.
      // Se la rete c'e' e dopo 40 secondi non si sa ancora, si puo' riprovare: un foglio si paga una volta sola
      for (var n = 3, open = 0, t0 = Date.now(); !gotLine; n = Math.min(n + 1, 6)) {
        how = await truth(n * 3000 - 3000);
        if (how === 'open' ? ++open > 2 : how) break;
        if (navigator.onLine === false) t0 = Date.now(); else if (!how && Date.now() - t0 > 40000) break;
        await wait(how ? 2500 : n * 1000);
      }
      if (gotLine) return;   // intanto l'ha detto il server
      if (how === 'complete') return done();
      if (how === 'expired') { tell('check', { on: false }); return old(); }
      fail(!how ? 'unsure' : paypalWin ? 'pp' : 'again', info);
    };
    if (lr.type !== 'success') {
      var why = String((lr.error && lr.error.message) || 'loadActions');
      if (recheck) { await sure(why); $('pay').disabled = true; return; }
      return ended(why) ? old() : fail('load', why);
    }
    var actions = lr.actions;
    if (recheck) {
      var s0 = actions.getSession(), st0 = s0 && s0.status && s0.status.type;
      if (st0 !== 'complete' && st0 !== 'expired') { hideState(); fail('pp', [st0 || 'open', s0 && s0.id].filter(Boolean).join(' · ')); }
    }
    var paint = function (ss) {
      if (!ss) return;
      if (ss.status && ss.status.type === 'expired') return old();
      if (ss.status && ss.status.type === 'complete') return done();
      var items = (ss.lineItems || []).map(function (li) { return { name: ss.lineItems.length === 1 && (P.kind === 'pack' || P.plan) && P.name || li.name, amount: (li.subtotal || li.total || {}).amount }; });
      var disc = (ss.discountAmounts || []).map(function (d) { return { label: d.promotionCode ? t('discount', { code: d.promotionCode }) : t('offer'), amount: d.amount }; });
      var tax = (ss.taxAmounts || []).filter(function (x) { return x.inclusive; }).map(function (x) { return { label: x.percentage ? t('vat_of', { r: x.percentage }) : x.displayName, amount: x.amount }; });
      var next = ss.recurring && ss.recurring.dueNext && ss.recurring.dueNext.total ? ss.recurring.dueNext.total.amount : '';
      if ((ss.discountAmounts || []).some(function (d) { return !d.promotionCode; })) noCode();   // sconto di un'offerta: l'app non lo dice quando apre il foglio
      summary({ items: items, discount: disc, tax: tax, total: ss.total && ss.total.total ? ss.total.total.amount : P.price, next: next || later });
    };
    paint(actions.getSession());
    checkout.on('change', paint);
    applyCode = function (code) { return actions.applyPromotionCode(code).then(function (r) { return !(r && r.type === 'error'); }, function () { return false; }); };
    var pe = checkout.createPaymentElement({ layout: 'tabs' });
    pe.mount('#pe');
    pe.on('ready', function () { $('pay').disabled = false; above(); tell('ready'); });
    var pay = async function () {
      clearErr();
      if (!paypalWin && !$('terms').checked) return fail('terms');
      var ss = actions.getSession();
      setBusy(true);
      // l'ultima cifra appena scritta ci mette un attimo ad arrivare da Stripe: prima di dire che manca qualcosa si aspetta un momento
      for (var n = 0; !paypalWin && ss && ss.canConfirm === false; n++) {
        if (n > 11) return fail('check');
        await wait(60);
        ss = actions.getSession();
      }
      spinning(paypalWin ? t('to_paypal') : t('processing'), t('dont_close'));
      // PayPal (finestra a parte) va sulla sua pagina; la carta resta qui (3D Secure compreso, lo mostra Stripe)
      // al ritorno da PayPal servono anche la sessione e la chiave pubblica, per chiedere a Stripe com'e' andata
      if (paypalWin) { try { sessionStorage.setItem('nf-pay', JSON.stringify({ lang: P.lang, theme: P.theme, kind: P.kind, name: P.name, plan: P.plan, period: P.period, email: P.email, app: P.app, cs: P.cs, pk: P.pk, method: P.method })); } catch (e) { /* */ } }
      await shown();
      var r = await actions.confirm(paypalWin ? {} : { redirect: 'if_required' });
      if (!r || r.type !== 'error') return done();
      // il no della banca arriva come paymentFailed, col motivo dentro: quello si puo' dire. Per ogni altro errore prima si chiede a Stripe com'e' andata
      var e = r.error || {}, code = String(e.code || ''), dc = String((e.paymentFailed && e.paymentFailed.declineCode) || e.declineCode || e.decline_code || ''), info = [code, dc, ss && ss.id].filter(Boolean).join(' · ');
      if (!dc && !/paymentFailed|declin|authentication|incomplete|invalid|incorrect|validation/.test(code)) return sure(info || String(e.message || ''));
      var key = dc === 'insufficient_funds' ? 'funds' : /authentication/.test(code + ' ' + dc) ? '3ds_no' : (/incomplete|invalid|incorrect|validation/.test(code) && !/declin/.test(code)) || /(incorrect|invalid)_(number|cvc|zip|expiry)/.test(dc) ? 'check' : 'declined';
      fail(paypalWin ? 'pp' : key, info);
    };
    var go = function () { pay().catch(function (e) { return sure(String(e && e.message || e)); }); };
    onPay(go);
    // finestra di PayPal: i Termini li hai gia' accettati nel foglio, si va subito su PayPal
    if (paypalWin && !recheck) pe.on('ready', go);
  }

  // ---------------------------------------------------------------- modalita' prova senza Stripe
  function mockPay() {
    // il prezzo arriva scritto («1.049,90 €», «€1,049.90»): i decimali sono le ultime due cifre dopo l'ultimo segno, gli altri segni sono le migliaia
    var x = String(P.price || '').replace(/[^\d.,]/g, ''), dec = /[.,](\d{2})$/.exec(x);
    var box = $('mockpe'), price = Number((dec ? x.slice(0, -3) : x).replace(/[.,]/g, '') + (dec ? '.' + dec[1] : '')) || 9.99, off = 0;
    var money = function (n) { return n.toLocaleString(LOCALE, { style: 'currency', currency: 'EUR', useGrouping: 'always' }); };
    var paint = function () {
      var tot = Math.round(price * (1 - off) * 100) / 100;
      summary({ items: [{ name: P.name || '', amount: money(price) }], discount: off ? [{ label: t('discount', { code: 'NOON20' }), amount: money(price - tot) }] : [], total: money(tot), next: later });
    };
    $('pe').hidden = true; box.hidden = false;
    var field = function (key, ph, wide, id) {
      var l = el('label', wide ? 'w' : null, t(key)), i = el('input');
      i.placeholder = ph; i.id = id; i.inputMode = 'numeric'; l.appendChild(i); box.appendChild(l); return i;
    };
    var num = field('card_number', '1234 1234 1234 1234', true, 'mnum');
    field('expiry', { en: 'MM / YY', de: 'MM / JJ' }[LANG] || 'MM / AA', false, 'mexp'); field('cvc', 'CVC', false, 'mcvc');
    box.appendChild(el('p', 'hint', t('test_cards')));
    applyCode = function (code) { return new Promise(function (res) { setTimeout(function () { var ok = code.toUpperCase() === 'NOON20'; if (ok) { off = 0.2; paint(); } res(ok); }, 400); }); };
    paint();
    $('pay').disabled = false;
    tell('ready');
    onPay(function () {
      clearErr();
      if (!$('terms').checked) return fail('terms');
      var n = num.value.replace(/\D/g, '');
      if (n.length < 15 || !/^\d{2}\s*\/\s*\d{2}$/.test($('mexp').value.trim()) || $('mcvc').value.trim().length < 3) return fail('check');
      setBusy(true);
      spinning(t('processing'), t('dont_close'));
      var end = n.slice(-4);
      setTimeout(function () {
        if (end === '0002') return fail('declined', 'card_declined · generic_decline · mock');
        if (end === '9995') return fail('funds', 'card_declined · insufficient_funds · mock');
        if (end === '3184') {
          var bank = el('div', 'pg-bank');
          bank.appendChild(el('p', 'big', t('bank_title'))); bank.appendChild(el('p', 'muted', t('bank_sub'))); bank.appendChild(el('p', null, t('bank_text', { p: $('total').textContent })));
          showState([bank]);
          return setTimeout(done, 2200);
        }
        done();
      }, 900);
    });
  }
})();
