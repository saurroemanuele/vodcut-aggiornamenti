"""Genera la pagina delle clip dal web: docs/clip.html (italiano) e docs/en/clip.html (inglese).
python3 tools/clip_page.py"""
import base64
import hashlib
import json
import os

import consenso
import youtube

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

T = {
    "it": {
        "lang": "it", "title": "Clip AI dalla tua live, anche dal telefono | NoonFrame",
        "desc": "Incolla il link della live di Twitch, Kick o YouTube: l'AI trova i momenti migliori e ti dà clip verticali pronte per TikTok, Reels e Shorts.",
        "home": "./", "other": "en/clip.html", "otherLabel": "EN", "privacy": "privacy.html", "terms": "termini.html", "withdraw": "recesso.html", "dl": "./#download",
        "h1": "Clip veloci",
        "sub": "Da una live o da un video lungo alle clip verticali, pronte da pubblicare",
        "ph": "Incolla un link: le clip arrivano da sole", "go": "Crea le clip",
        "note": "Dal browser con una ricarica o un piano · Gratis nell’app",
        "kickB": "Nuovo", "kick": "Dalla live alle clip in pochi minuti, senza installare niente",
        "how1": "Incolla il link", "how1d": "Un video di YouTube o Google Drive, o il VOD di una live, anche di ore.",
        "how2": "L'AI sceglie", "how2d": "I momenti più forti, con un punteggio per piattaforma.",
        "how3": "Scarica e pubblica", "how3d": "Clip verticali con sottotitoli, in pochi minuti.",
        "navLabel": "Navigazione",
        "navHome": "Home",
        "navProj": "Progetti",
        "navStyle": "Preset",
        "navStyleSub": "Automatico",
        "keepT": "I video restano 7 giorni",
        "keepD": "Sul web i progetti si cancellano da soli. Nell'app li tieni per sempre.",
        "appBtn": "Scarica l'app",
        "mAccount": "Impostazioni account",
        "mPlans": "Crediti e piani",
        "mTheme": "Tema",
        "mDark": "Scuro",
        "mLight": "Chiaro",
        "mLang": "Lingua",
        "mApp": "Scarica l'app",
        "mOut": "Esci",
        "projT": "Progetti",
        "projD": "Le live che hai trasformato in clip dal browser. Restano 7 giorni.",
        "styleT": "Stile delle clip",
        "styleD": "Come appaiono le clip: lo stile automatico di NoonFrame oppure il tuo. Vale per le prossime clip.",
    },
    "en": {
        "lang": "en", "title": "AI clips from your stream, even from your phone | NoonFrame",
        "desc": "Paste your Twitch, Kick or YouTube stream link: AI finds the best moments and gives you vertical clips ready for TikTok, Reels and Shorts.",
        "home": "./", "other": "../clip.html", "otherLabel": "IT", "privacy": "privacy.html", "terms": "terms.html", "withdraw": "withdraw.html", "dl": "./#download",
        "h1": "Quick clips",
        "sub": "From a stream or a long video to vertical clips, ready to post",
        "ph": "Paste a link: the clips show up on their own", "go": "Create clips",
        "note": "In the browser with a top-up or a plan · Free in the app",
        "kickB": "New", "kick": "From stream to clips in minutes, nothing to install",
        "how1": "Paste the link", "how1d": "A YouTube or Google Drive video, or a stream VOD, even hours long.",
        "how2": "AI picks", "how2d": "The strongest moments, scored for each platform.",
        "how3": "Download and post", "how3d": "Vertical clips with captions, in minutes.",
        "navLabel": "Navigation",
        "navHome": "Home",
        "navProj": "Projects",
        "navStyle": "Presets",
        "navStyleSub": "Automatic",
        "keepT": "Videos stay for 7 days",
        "keepD": "On the web, projects delete themselves. In the app you keep them forever.",
        "appBtn": "Get the app",
        "mAccount": "Account settings",
        "mPlans": "Credits and plans",
        "mTheme": "Theme",
        "mDark": "Dark",
        "mLight": "Light",
        "mLang": "Language",
        "mApp": "Get the app",
        "mOut": "Sign out",
        "projT": "Projects",
        "projD": "Streams you turned into clips in the browser. They stay for 7 days.",
        "styleT": "Clip style",
        "styleD": "How your clips look: NoonFrame's automatic style or your own. It applies to your next clips.",
    },
}

# testi usati dal codice della pagina
JS = {
    "it": {
        "login": "Accedi con Google", "logout": "Esci", "credits": "crediti", "badLink": "Questo link non va bene: usa un video di YouTube o Google Drive, twitch.tv/videos/… o kick.com/canale/videos/….", "gdFolder": "Questo è il link di una cartella di Google Drive: apri il video e copia il suo link (Condividi → Copia link).", "twChan": "Questo è il link del canale: su Twitch apri la live finita (nella sezione Video) e copia il link della replica, tipo twitch.tv/videos/….", "twClip": "Questa è una clip di Twitch: serve il link della live intera, tipo twitch.tv/videos/….", "kickChan": "Questo è il link del canale: su Kick apri la live finita tra i video del canale e copia il suo link, tipo kick.com/canale/videos/….", "kickClip": "Questa è una clip di Kick: serve il link della live intera, tipo kick.com/canale/videos/….", "checking": "Leggo il video…", "estT": "Userà {c} crediti", "estHave": "Ne hai {b}", "estGo": "Crea le clip", "estChange": "Cambia link", "estShort": "Non hai abbastanza crediti per questo video.", "hours": "h",
        "loginFirst": "Accedi con Google per continuare: la tua live parte subito dopo.",
        "inApp": "Google non permette l'accesso dentro l'app che stai usando. Tocca ⋯ in alto e scegli \"Apri nel browser\" (Safari o Chrome). Il link è già copiato: puoi anche incollarlo nel browser.",
        "stages": {"queued": "In coda", "start": "Preparo il lavoro", "download": "Scarico il video", "prepare": "Analizzo il video", "clips": "Trascrivo e scelgo i momenti", "render": "Monto le clip", "upload": "Quasi pronto", "done": "Pronte"},
        "steps": ["Scarico", "Trascrivo", "Scelgo i momenti", "Monto le clip"],
        "working": "Sto lavorando sul tuo video", "leave": "Puoi chiudere la pagina: ti mandiamo un'email quando le clip sono pronte.",
        "cancel": "Annulla", "cancelled": "Annullato: i crediti ti sono stati restituiti.", "ready": "clip pronte", "readyOne": "clip pronta",
        "from": "Dalla live", "download": "Scarica", "best": "Ottima per", "why": "Perché funziona", "score": "punteggio",
        "again": "Fai le clip di un'altra live", "failed": "Non è andata", "retry": "Riprova",
        "history": "Le tue live", "open": "Apri", "statusDone": "Pronte", "statusRun": "In corso", "statusFail": "Non riuscita", "statusCancel": "Annullata",
        "editT": "Vuoi ritoccarle e spendere meno?", "editD": "Con NoonFrame sul computer cambi sottotitoli, tagli, zoom e grafica di ogni clip. E le clip costano molto meno: trascrizione e montaggio li fa gratis il tuo PC.",
        "editDesk": "Scarica NoonFrame", "editMob": "Mandami il link per il PC", "editSent": "Fatto: ti abbiamo mandato il link via email, aprilo dal computer.",
        "noCredits": "Hai finito i crediti: ricarica per continuare.",
        "cg": {"viral": "su 100 di viralità", "pfh": "Dove funziona meglio", "pfnote": "Stima dell'AI su cosa piace di solito su ogni piattaforma: provala dove ha il punteggio più alto.", "dur": "Durata", "inLive": "Nel video", "hook": "Scritta d'apertura", "edit": "Modifica", "extend": "Allunga", "extendTip": "Aggiungi il contesto prima o il finale dopo, prendendolo dal video", "dl": "Scarica", "prev": "Clip precedente", "next": "Clip successiva", "close": "Chiudi", "since": "da {t}", "open": "Apri la clip", "noEdit": "Le clip si modificano per 3 giorni da quando sono pronte"},
        "cv": {"lockT": "{f} clip gratis, le altre {n} ti aspettano", "lockD": "Le clip gratis hanno il watermark NoonFrame. Sblocca tutte le {t} clip, senza watermark, con un piano o una ricarica.", "lockGo": "Sblocca tutte le clip", "lockCard": "Sblocca", "lockAria": "Clip bloccata: sbloccala", "nxT": "La tua prossima live", "nxD": "Ti restano {b} crediti, circa {m} di video. Un altro video come questo ne usa {c}.", "nxLow": "Ti restano {b} crediti: non bastano per un altro video come questo, che ne usa {c}.", "nxPlan": "Con {p} hai {n} crediti ogni mese, circa {h} di video, e le clip dal web sempre attive, per {e} al mese.", "nxGo": "Vedi i piani", "left": "Restano {n} posti", "leftOne": "Resta 1 solo posto", "offGoPlan": "Abbonati a {p} al mese", "offGoFirst": "Abbonati: {p} il primo mese", "trialOut": "Le clip online sono comprese nei piani. Con un abbonamento partono subito, senza watermark.", "peekOut": "Le clip online sono comprese nei piani. Con un abbonamento partono subito, senza watermark.", "pwPrem": "Le clip online sono per i Premium", "pwDisc": "Sconto sul primo mese su tutti i piani", "pwFirst": "il primo mese", "pwMo": "al mese", "pwVal": "Con {p} fai circa {h} di video in clip ogni mese, senza watermark.", "pwH": "{n} ore", "pwH1": "1 ora", "pwTrial": "Prova {p} a {e} il primo mese", "pwTrialN": "Prova {p} a {e} al mese", "pwThen": "Poi {e}/mese, disdici quando vuoi", "pwThenN": "Per {n} mesi, poi {e}/mese, disdici quando vuoi", "pwSub": "Abbonati a {p} · {e}/mese", "pwAny": "Disdici quando vuoi", "pwPack": "Oppure sblocca solo questo video · {e}", "pwAll": "Vedi tutti gli abbonamenti", "pwPcLink": "Mandami il link per il PC", "pwDlFree": "Scarica NoonFrame gratis", "pwSent": "Link inviato a {e}", "peekPw": "Le clip online sono riservate ai Premium: accedi per sbloccarle, oppure falle gratis con NoonFrame sul computer.", "trialLong": "La prova gratis vale per video fino a 1 ora: scegli un video più corto. Con un abbonamento usi video fino a 6 ore, sempre attivi.", "free": "Gratis con i crediti di benvenuto", "peekCost": "Userà {c} crediti", "peekFree": "Appena entri hai 120 crediti gratis: questo video ne usa {c}.", "peekPaid": "Il primo video gratis vale fino a 30 minuti e questo dura di più: prova con un video più corto, oppure entra e ricarica. Con un abbonamento usi video fino a 6 ore, sempre attivi.", "peekGo": "Crea le clip gratis", "peekGoPaid": "Accedi e continua", "peekLogin": "Ti serve solo l'accesso con Google: poi le clip partono subito.", "proofW": "{n} clip create questa settimana", "proofT": "{n} clip create finora", "mail": "Ti mandiamo un'email a {e} appena sono pronte: puoi chiudere la pagina.", "tipsT": "Mentre aspetti", "tips": ["Pubblica per prime le clip con il punteggio più alto.", "Meglio 1 o 2 clip al giorno per una settimana che 10 tutte insieme.", "Rispondi ai commenti nella prima ora: le piattaforme lo premiano."], "dcT": "Entra nella community su Discord", "dcD": "Altri creator condividono le clip che funzionano: consigli, aiuto e novità in anteprima.", "dcGo": "Entra su Discord", "offEnds": "Scade tra {t}", "offGo": "Prendi l'offerta · {p}", "offCr": "{c} crediti a {p}", "offAll": "Vedi tutti i piani", "saved": "Circa {h} di lavoro risparmiato", "savedD": "Il tempo per guardare il video, trovare i momenti e montare {n} clip a mano.", "upT": "Ti piacciono? Falle ogni settimana", "upD": "Con {p} hai {c} crediti al mese, circa {h} di video, e le clip dal web sempre attive. Disdici quando vuoi.", "upGo": "Vedi i piani", "upNo": "Non ora", "refT": "Invita un amico", "refD": "Quando un amico che inviti crea le sue prime clip, ricevete {c} crediti a testa.", "refCopy": "Copia link", "refCopied": "Link copiato", "refShare": "Condividi", "refStat": "Invitati: {n} · Premi ricevuti: {r}", "refMax": "Vale per {m} amici al massimo.", "refShareT": "Prova NoonFrame: clip virali dai tuoi video con l'AI. Con questo link riceviamo 60 crediti in più a testa.", "refOk": "Invito registrato: quando crei le tue prime clip ricevete 60 crediti in più a testa."},
        "pf": {"title": "Il tuo profilo", "since": "Su NoonFrame da {d}", "credits": "Crediti", "clips": "Clip create", "hours": "Video trasformato", "plan": "Piano", "free": "Gratis", "renews": "Si rinnova il {d}", "ends": "Attivo fino al {d}", "monthly": "{n} crediti al mese", "topup": "Ricarica crediti", "manage": "Gestisci abbonamento", "upgrade": "Scegli un piano", "reports": "Le tue segnalazioni", "noReports": "Non hai ancora mandato segnalazioni o idee.", "newFb": "Manda un feedback", "reply": "Risposta del team", "app": "Scarica l'app per computer", "appD": "Editor completo, grafica e clip direttamente sul tuo computer", "discord": "Entra nella community su Discord", "discordD": "Aiuto, consigli e anteprime delle novità", "logout": "Esci", "del": "Elimina account", "delT": "Eliminare l'account?", "delP": "Cancelliamo il tuo account, le clip, le segnalazioni e i crediti che ti restano. Non si può annullare.", "delCr": "Perdi {n} crediti.", "delSub": "Il tuo abbonamento lo chiudiamo subito: non ti addebitiamo più niente.", "delGo": "Elimina per sempre", "delNo": "Annulla", "delWait": "Elimino l'account…", "delOk": "Account eliminato. Grazie di aver provato NoonFrame.", "close": "Chiudi", "load": "Carico il profilo…", "st": {"nuova": "Ricevuta", "approvata": "Presa in carico", "in_lavorazione": "In lavorazione", "in_beta": "In prova", "fatta": "Risolta", "chiusa": "Chiusa", "rifiutata": "Chiusa"}, "kinds": {"bug": "Problema", "idea": "Idea"}, "inVer": "nella versione {v}"},
        "fb": {"btn": "Feedback", "title": "Aiutaci a migliorare NoonFrame", "lead": "Lo leggiamo tutti, davvero. Ti rispondiamo qui, nel tuo profilo, e per email.", "kinds": {"bug": ["Qualcosa non va", "Un errore, una clip sbagliata, un pulsante che non risponde"], "idea": ["Idea o modifica", "Una funzione che vorresti, qualcosa da cambiare o migliorare"]}, "ph": {"bug": "Cosa è successo? Cosa stavi facendo e cosa ti aspettavi?", "idea": "Cosa vorresti? Più dettagli ci dai, prima lo costruiamo"}, "shot": "Aggiungi uno screenshot", "shotOk": "Screenshot allegato", "shotRm": "Togli", "job": "Allega il lavoro che hai aperto", "send": "Manda", "sending": "Invio…", "ok": "Ricevuto, grazie!", "okD": "Trovi la tua segnalazione nel profilo: lì vedi a che punto è e le nostre risposte.", "see": "Vedi nel profilo", "again": "Mandane un'altra", "short": "Scrivi qualche parola in più.", "login": "Accedi con Google per mandarci un feedback: così possiamo risponderti."},
        "buy": {"btn": "Ricarica", "t": "Crediti NoonFrame", "lead": "Sul sito un minuto di video usa 4 crediti; nell'app sul computer molti meno. Scegli come averli.", "have": "Hai {b}", "packs": "Ricarica", "manage": "Gestisci abbonamento", "planNow": "Piano {p}", "mine": "Il tuo piano", "change": "Passa a questo", "changed": "Piano cambiato: la differenza la calcola Stripe, i crediti arrivano in pochi secondi.", "hasSub": "Hai già un abbonamento: per cambiarlo o disdirlo apri la sua pagina.", "billedYear": "{p} all'anno, pagati una volta", "perMoN": "{n} crediti al mese", "once": "Pagamento singolo", "never": "I crediti non scadono", "best": "Conviene di più", "packsD": "Paghi una volta, i crediti non scadono.", "plans": "Abbonamento", "plansD": "Crediti nuovi ogni mese, disdici quando vuoi.", "month": "Mensile", "year": "Annuale", "save": "risparmi {p}%", "perMonth": "/mese", "perYear": "/anno", "credits": "crediti", "perMo": "crediti al mese", "go": "Compra", "sub": "Abbonati", "wait": "Apro il pagamento…", "ok": "Pagamento riuscito: i crediti arrivano in pochi secondi.", "ko": "Pagamento annullato: non ti è stato addebitato nulla.", "secure": "Pagamento sicuro con Stripe · carta, Apple Pay, Google Pay · codici sconto nella pagina di pagamento", "close": "Chiudi", "load": "Carico i prezzi…", "loadErr": "Prezzi non disponibili: riprova tra poco.", "minutes": "≈ {h} di video in clip", "popular": "Consigliato", "guar": "Rimborso completo entro 14 giorni dal pagamento, se non hai usato nemmeno un credito di quel pagamento."},
        "costNote": "Incolla il link: poi scegli sottotitoli e titolo. Costo: {m} crediti per ogni minuto di video, hai {b} crediti.",
        "expire": "Le clip restano disponibili per 7 giorni.", "err": "Qualcosa non ha funzionato: riprova tra poco.",
        "ed": {"edited": "Modificata", "btn": "Modifica", "t": "Modifica la clip", "lay": "Impaginazione", "lays": {"auto": ["Automatica", "Come l'ha scelta l'AI"], "split": ["Webcam + gioco", "Webcam sopra, gioco sotto"], "full": ["Tutto schermo", "Persona o gioco a tutto schermo"], "fit": ["Intero", "Sfondo sfocato sopra e sotto"]},
               "title": "Titolo d'apertura", "noTitle": "Senza titolo", "subs": "Sottotitoli", "noSubs": "Nessuno", "keep": "Come ora", "trim": "Inizio e fine", "start": "Inizio", "end": "Fine",
               "earlier": "prima", "later": "dopo", "len": "Durata: {d}", "free": "Modifiche gratis rimaste per questa clip: {n}", "paid": "Questa modifica costa {c} crediti",
               "save": "Rifai la clip", "cancel": "Annulla", "working": "Rifaccio la clip", "done": "Clip aggiornata", "same": "Non hai cambiato niente", "until": "Puoi modificare le clip fino al {d}"},
        "setT": "Come le vuoi", "stepsT": ["Video", "Stile", "Clip"], "back": "Cambia video", "autoNote": "L'impaginazione la sceglie l'AI clip per clip: webcam sopra e gioco sotto quando giochi, persona a tutto schermo quando parli.", "kindT": "Che video è?", "kindAuto": "Automatico", "kindAutoPod": "Sembra un podcast", "kindAutoGame": "Sembra gaming", "kindAutoNo": "Lo capisce l'AI",
        "kinds": {"podcast": ["Podcast · intervista", "Persona a tutto schermo"], "gaming": ["Gaming con webcam", "Webcam sopra, gioco sotto"], "fit": ["Video intero", "Sfondo sfocato sopra e sotto"]},
        "subsT": "Sottotitoli", "subStyles": {"classico": "Classico", "verde": "Verde", "riquadro": "Riquadro", "pulito": "Pulito", "impatto": "Impatto"},
        "posT": "Posizione", "pos": {"auto": "Automatica", "centro": "Al centro", "basso": "In basso"},
        "wordsT": "Parole per volta", "words": {"parola": "Una", "poche": "Poche", "frase": "Frase"},
        "hookT": "Titolo d'apertura", "hookOn": "Scritta grande nei primi secondi", "hookStyles": {"classico": "Classico", "verde": "Verde", "box": "Riquadro", "neon": "Neon", "pulito": "Pulito", "impatto": "Impatto"},
        "promptT": "Cosa cercare", "promptPh": "Facoltativo. Es. momenti divertenti, opinioni forti, consigli pratici", "subSample": "CHE DOVREBBE", "hookSample": "NON CI CREDO",
        "min": "min", "credUsed": "{n} crediti usati", "expired": "Le clip di questa live sono scadute (restano 7 giorni). Rifalle quando vuoi.",
        "v2": {"appW": "app gratis per computer", "noNet": "Connessione assente o troppo lenta. Controlla la rete e riprova.", "peekPay": "Si sblocca da {p}, oppure gratis sul computer.", "sbOff": "Clip dal web con {p}, {e} il primo mese. Gratis sul computer.", "sbPlan": "Clip dal web con {p}, {e} al mese. Gratis sul computer.", "sbTry": "Prova {p} · {e}", "signin": "Accedi", "signup": "Registrati", "styleBtn": "Il mio stile", "styAuto": "Stile automatico", "styAutoC": "Automatico", "styNew": "Crea il tuo", "styPop": "Stile delle clip", "styManage": "Gestisci", "styFoot": "Momenti, tagli e zoom li sceglie sempre NoonFrame. Lo stile decide solo come appaiono le clip.", "styAutoD": "Ci pensa NoonFrame: sottotitoli gialli in stile Classico e titolo d'apertura. Va bene per quasi tutti i video.", "styNewBtn": "Crea il tuo stile", "styMineD": "Le modifiche si salvano da sole e valgono per le prossime clip, su questo dispositivo.", "styDel": "Elimina il mio stile", "webPrice": "Dal browser: da {p}, oppure con un piano · Gratis nell'app", "free": "Gratis", "hrs": "≈ {n} ore", "hr1": "≈ 1 ora", "mins": "≈ {n} min", "ofLive": "di live", "ofLiveMo": "di live al mese", "sbUp": "Passa a {p}", "sbTop": "Ricarica", "sbHrs": "{h} di live dal web", "recent": "Recenti", "nClips": "{n} clip", "newLink": "Nuovo link", "dlAll": "Scarica tutte", "sorted": "Ordinate per punteggio: quanto la clip può funzionare da sola", "expIn": "Scade tra {n} giorni", "expTom": "Scade domani", "expToday": "Scade oggi", "delIn": "Si cancella tra {n} giorni", "delTom": "Si cancella domani", "delToday": "Si cancella oggi", "projEmpty": "Qui trovi le live che trasformi in clip. Incolla il primo link dalla Home.", "projGo": "Vai alla Home", "projIn": "Accedi per vedere i tuoi progetti.", "stepDone": "fatto", "upFile": "File caricato", "untitled": "Video senza titolo", "plansT": "Crediti e piani", "offTag": "Primo mese scontato", "offAllD": "Sconto sul primo mese su tutti i piani. Poi prezzo normale, disdici quando vuoi.", "plansD": "Sul web trovare le clip costa circa {n} crediti per ogni ora di live. Nell'app sul computer costa molto meno.", "meT": "Il tuo piano", "meFree": "Con un piano hai crediti nuovi ogni mese", "meNext": "Crediti nuovi ogni mese", "subsT": "Abbonamenti", "subsD": "Crediti nuovi ogni mese. Disdici quando vuoi.", "monthly": "Mensile", "yearly": "Annuale", "freeMo": "{n} mesi gratis", "crMo": "{n} crediti al mese", "billM": "Fatturato ogni mese", "billY": "{p} fatturati ogni anno", "firstMo": "il primo mese, poi {p}", "goTo": "Passa a {p}", "current": "Piano attuale", "popular": "Consigliato", "mine": "Il tuo piano", "packsT": "Ricarica crediti", "packsD": "Una tantum, senza abbonamento. I crediti ricaricati non scadono.", "packCr": "{n} crediti · non scadono", "per100": "{p} ogni 100", "best": "Il migliore", "conv": "Conviene", "rule": "1 ora di live ≈ {n} crediti", "secure": "Pagamento sicuro con Stripe", "vat": "Prezzi IVA inclusa", "anytime": "Disdici quando vuoi", "manage": "Gestisci abbonamento", "perMo": "/mese", "pay": "Pagamento", "payFail": "Il pagamento non si è aperto", "payFailD": "Controlla la connessione e riprova: non ti abbiamo addebitato niente.", "close": "Chiudi", "payGot": "Pagamento ricevuto: i crediti arrivano tra qualche secondo", "planOn": "Piano attivo: {p}", "plusCr": "+{n} crediti", "paypalNo": "PayPal non è disponibile: paga con la carta", "payNo": "Pagamento non avviato: riprova"},
    },
    "en": {
        "login": "Sign in with Google", "logout": "Sign out", "credits": "credits", "badLink": "This link won't work: use a YouTube or Google Drive video, twitch.tv/videos/… or kick.com/channel/videos/….", "gdFolder": "This is a Google Drive folder link: open the video and copy its link (Share → Copy link).", "twChan": "This is the channel link: on Twitch open the finished stream (in the Videos section) and copy the replay link, like twitch.tv/videos/….", "twClip": "This is a Twitch clip: we need the link to the whole stream, like twitch.tv/videos/….", "kickChan": "This is the channel link: on Kick open the finished stream among the channel's videos and copy its link, like kick.com/channel/videos/….", "kickClip": "This is a Kick clip: we need the link to the whole stream, like kick.com/channel/videos/….", "checking": "Reading the video…", "estT": "Will use {c} credits", "estHave": "You have {b}", "estGo": "Create clips", "estChange": "Change link", "estShort": "You don't have enough credits for this video.", "hours": "h",
        "loginFirst": "Sign in with Google to continue: your stream starts right after.",
        "inApp": "Google doesn't allow sign-in inside the app you're using. Tap ⋯ at the top and choose \"Open in browser\" (Safari or Chrome). The link is already copied: you can also paste it in your browser.",
        "stages": {"queued": "Queued", "start": "Getting ready", "download": "Downloading the video", "prepare": "Analyzing the video", "clips": "Transcribing and picking moments", "render": "Editing the clips", "upload": "Almost done", "done": "Ready"},
        "steps": ["Download", "Transcribe", "Pick moments", "Edit clips"],
        "working": "Working on your video", "leave": "You can close this page: we'll email you when your clips are ready.",
        "cancel": "Cancel", "cancelled": "Cancelled: your credits have been refunded.", "ready": "clips ready", "readyOne": "clip ready",
        "from": "From", "download": "Download", "best": "Great for", "why": "Why it works", "score": "score",
        "again": "Clip another stream", "failed": "That didn't work", "retry": "Try again",
        "history": "Your streams", "open": "Open", "statusDone": "Ready", "statusRun": "In progress", "statusFail": "Failed", "statusCancel": "Cancelled",
        "editT": "Want to tweak them and spend less?", "editD": "With NoonFrame on your computer you can change captions, cuts, zooms and graphics of every clip. And clips cost much less: your PC does transcription and editing for free.",
        "editDesk": "Download NoonFrame", "editMob": "Email me the PC link", "editSent": "Done: we emailed you the link, open it on your computer.",
        "noCredits": "You're out of credits: top up to continue.",
        "cg": {"viral": "out of 100 virality", "pfh": "Where it works best", "pfnote": "AI estimate of what usually performs on each platform: post it where it scores highest.", "dur": "Length", "inLive": "In the video", "hook": "Opening title", "edit": "Edit", "extend": "Extend", "extendTip": "Add context before or the ending after, taken from the video", "dl": "Download", "prev": "Previous clip", "next": "Next clip", "close": "Close", "since": "at {t}", "open": "Open clip", "noEdit": "Clips can be edited for 3 days after they're ready"},
        "cv": {"lockT": "{f} free clips, {n} more waiting for you", "lockD": "Free clips carry the NoonFrame watermark. Unlock all {t} clips, without watermark, with a plan or a top-up.", "lockGo": "Unlock every clip", "lockCard": "Unlock", "lockAria": "Locked clip: unlock it", "nxT": "Your next stream", "nxD": "You have {b} credits left, about {m} of video. Another video like this one uses {c}.", "nxLow": "You have {b} credits left: not enough for another video like this one, which uses {c}.", "nxPlan": "With {p} you get {n} credits every month, about {h} of video, and web clips always on, for {e} a month.", "nxGo": "See plans", "left": "{n} spots left", "leftOne": "Only 1 spot left", "offGoPlan": "Subscribe for {p} a month", "offGoFirst": "Subscribe: {p} for the first month", "trialOut": "Online clips are included in the plans. With a subscription they start right away, with no watermark.", "peekOut": "Online clips are included in the plans. With a subscription they start right away, with no watermark.", "pwPrem": "Online clips are for Premium", "pwDisc": "First-month discount on every plan", "pwFirst": "first month", "pwMo": "a month", "pwVal": "With {p} you turn about {h} of video into clips every month, no watermark.", "pwH": "{n} hours", "pwH1": "1 hour", "pwTrial": "Try {p} for {e} the first month", "pwTrialN": "Try {p} for {e} a month", "pwThen": "Then {e}/month, cancel anytime", "pwThenN": "For {n} months, then {e}/month, cancel anytime", "pwSub": "Subscribe to {p} · {e}/month", "pwAny": "Cancel anytime", "pwPack": "Or unlock just this video · {e}", "pwAll": "See all plans", "pwPcLink": "Email me the link for my PC", "pwDlFree": "Download NoonFrame for free", "pwSent": "Link sent to {e}", "peekPw": "Online clips are reserved for Premium: sign in to unlock them, or make them for free with NoonFrame on your computer.", "trialLong": "The free trial covers videos up to 1 hour: pick a shorter video. With a subscription you can use videos up to 6 hours, always on.", "free": "Free with your welcome credits", "peekCost": "Will use {c} credits", "peekFree": "You get 120 free credits when you sign in: this video uses {c}.", "peekPaid": "The free first video covers up to 30 minutes and this one is longer: try a shorter video, or sign in and top up. With a subscription you can use videos up to 6 hours, always on.", "peekGo": "Create clips for free", "peekGoPaid": "Sign in and continue", "peekLogin": "Just sign in with Google: your clips start right after.", "proofW": "{n} clips made this week", "proofT": "{n} clips made so far", "mail": "We'll email {e} as soon as they're ready: you can close this page.", "tipsT": "While you wait", "tips": ["Post the clips with the highest score first.", "1 or 2 clips a day for a week beats 10 at once.", "Reply to comments in the first hour: platforms reward it."], "dcT": "Join the Discord community", "dcD": "Other creators share the clips that work: tips, help and early looks at new features.", "dcGo": "Join Discord", "offEnds": "Ends in {t}", "offGo": "Get the offer · {p}", "offCr": "{c} credits for {p}", "offAll": "See all plans", "saved": "About {h} of work saved", "savedD": "The time to watch the video, find the moments and edit {n} clips by hand.", "upT": "Like them? Make them every week", "upD": "With {p} you get {c} credits a month, about {h} of video, and web clips always on. Cancel anytime.", "upGo": "See plans", "upNo": "Not now", "refT": "Invite a friend", "refD": "When a friend you invite makes their first clips, you both get {c} credits.", "refCopy": "Copy link", "refCopied": "Link copied", "refShare": "Share", "refStat": "Invited: {n} · Rewards earned: {r}", "refMax": "Up to {m} friends.", "refShareT": "Try NoonFrame: viral clips from your videos with AI. With this link we both get 60 extra credits.", "refOk": "Invite saved: when you make your first clips you both get 60 extra credits."},
        "pf": {"title": "Your profile", "since": "On NoonFrame since {d}", "credits": "Credits", "clips": "Clips made", "hours": "Video turned into clips", "plan": "Plan", "free": "Free", "renews": "Renews on {d}", "ends": "Active until {d}", "monthly": "{n} credits a month", "topup": "Top up credits", "manage": "Manage subscription", "upgrade": "Choose a plan", "reports": "Your feedback", "noReports": "You haven't sent any reports or ideas yet.", "newFb": "Send feedback", "reply": "Reply from the team", "app": "Get the desktop app", "appD": "Full editor, design and clips right on your computer", "discord": "Join the Discord community", "discordD": "Help, tips and early looks at new features", "logout": "Sign out", "del": "Delete account", "delT": "Delete your account?", "delP": "We delete your account, your clips, your feedback and any credits you have left. This can't be undone.", "delCr": "You lose {n} credits.", "delSub": "We cancel your subscription right away: you won't be charged again.", "delGo": "Delete forever", "delNo": "Cancel", "delWait": "Deleting your account…", "delOk": "Account deleted. Thanks for trying NoonFrame.", "close": "Close", "load": "Loading your profile…", "st": {"nuova": "Received", "approvata": "Accepted", "in_lavorazione": "In progress", "in_beta": "In testing", "fatta": "Fixed", "chiusa": "Closed", "rifiutata": "Closed"}, "kinds": {"bug": "Problem", "idea": "Idea"}, "inVer": "in version {v}"},
        "fb": {"btn": "Feedback", "title": "Help us make NoonFrame better", "lead": "We read every message. We'll reply here, in your profile, and by email.", "kinds": {"bug": ["Something's wrong", "An error, a wrong clip, a button that doesn't respond"], "idea": ["Idea or change", "A feature you'd like, something to change or improve"]}, "ph": {"bug": "What happened? What were you doing and what did you expect?", "idea": "What would you like? The more detail, the sooner we build it"}, "shot": "Add a screenshot", "shotOk": "Screenshot attached", "shotRm": "Remove", "job": "Attach the job you have open", "send": "Send", "sending": "Sending…", "ok": "Got it, thanks!", "okD": "You'll find it in your profile, with its status and our replies.", "see": "See in profile", "again": "Send another", "short": "Write a few more words.", "login": "Sign in with Google to send feedback, so we can reply to you."},
        "buy": {"btn": "Top up", "t": "NoonFrame credits", "lead": "On the web one minute of video uses 4 credits; in the desktop app far fewer. Choose how to get them.", "have": "You have {b}", "packs": "Top-up", "manage": "Manage subscription", "planNow": "{p} plan", "mine": "Your plan", "change": "Switch to this", "changed": "Plan changed: Stripe works out the difference, credits arrive in a few seconds.", "hasSub": "You already have a subscription: open its page to change or cancel it.", "billedYear": "{p} a year, billed once", "perMoN": "{n} credits a month", "once": "One-time payment", "never": "Credits never expire", "best": "Best value", "packsD": "Pay once, credits never expire.", "plans": "Subscription", "plansD": "Fresh credits every month, cancel anytime.", "month": "Monthly", "year": "Yearly", "save": "save {p}%", "perMonth": "/mo", "perYear": "/yr", "credits": "credits", "perMo": "credits per month", "go": "Buy", "sub": "Subscribe", "wait": "Opening checkout…", "ok": "Payment complete: your credits arrive in a few seconds.", "ko": "Payment cancelled: you haven't been charged.", "secure": "Secure payment with Stripe · card, Apple Pay, Google Pay · discount codes on the payment page", "close": "Close", "load": "Loading prices…", "loadErr": "Prices unavailable: try again shortly.", "minutes": "≈ {h} of video into clips", "popular": "Recommended", "guar": "Full refund within 14 days of payment, if you haven't used any of its credits."},
        "costNote": "Paste the link, then pick captions and title. Cost: {m} credits per minute of video, you have {b} credits.",
        "expire": "Clips stay available for 7 days.", "err": "Something went wrong: try again shortly.",
        "ed": {"edited": "Edited", "btn": "Edit", "t": "Edit clip", "lay": "Layout", "lays": {"auto": ["Automatic", "As the AI picked it"], "split": ["Webcam + game", "Webcam on top, game below"], "full": ["Full screen", "Person or game full screen"], "fit": ["Whole video", "Blurred background above and below"]},
               "title": "Opening title", "noTitle": "No title", "subs": "Captions", "noSubs": "None", "keep": "As now", "trim": "Start and end", "start": "Start", "end": "End",
               "earlier": "earlier", "later": "later", "len": "Length: {d}", "free": "Free edits left for this clip: {n}", "paid": "This edit costs {c} credits",
               "save": "Remake clip", "cancel": "Cancel", "working": "Remaking the clip", "done": "Clip updated", "same": "You didn't change anything", "until": "You can edit clips until {d}"},
        "setT": "How you want them", "stepsT": ["Video", "Style", "Clips"], "back": "Change video", "autoNote": "The AI picks the layout clip by clip: webcam on top and game below when you play, person full screen when you talk.", "kindT": "What kind of video?", "kindAuto": "Automatic", "kindAutoPod": "Looks like a podcast", "kindAutoGame": "Looks like gaming", "kindAutoNo": "The AI decides",
        "kinds": {"podcast": ["Podcast · interview", "Person full screen"], "gaming": ["Gaming with webcam", "Webcam on top, game below"], "fit": ["Whole video", "Blurred background above and below"]},
        "subsT": "Captions", "subStyles": {"classico": "Classic", "verde": "Green", "riquadro": "Box", "pulito": "Clean", "impatto": "Impact"},
        "posT": "Position", "pos": {"auto": "Automatic", "centro": "Middle", "basso": "Bottom"},
        "wordsT": "Words at a time", "words": {"parola": "One", "poche": "A few", "frase": "Sentence"},
        "hookT": "Opening title", "hookOn": "Big text in the first seconds", "hookStyles": {"classico": "Classic", "verde": "Green", "box": "Box", "neon": "Neon", "pulito": "Clean", "impatto": "Impact"},
        "promptT": "What to look for", "promptPh": "Optional. E.g. funny moments, strong opinions, practical tips", "subSample": "WHAT SHOULD", "hookSample": "I CAN'T BELIEVE IT",
        "min": "min", "credUsed": "{n} credits used", "expired": "The clips from this stream have expired (they stay for 7 days). You can make them again anytime.",
        "v2": {"appW": "free desktop app", "noNet": "No connection, or it's too slow. Check it and try again.", "peekPay": "Unlock it from {p}, or free on your computer.", "sbOff": "Web clips with {p}, {e} for the first month. Free on your computer.", "sbPlan": "Web clips with {p}, {e} a month. Free on your computer.", "sbTry": "Try {p} · {e}", "signin": "Log in", "signup": "Sign up", "styleBtn": "My style", "styAuto": "Automatic style", "styAutoC": "Automatic", "styNew": "Create yours", "styPop": "Clip style", "styManage": "Manage", "styFoot": "NoonFrame always picks the moments, cuts and zooms. The style only decides how your clips look.", "styAutoD": "NoonFrame takes care of it: yellow Classic captions and an opening title. It works for almost every video.", "styNewBtn": "Create your style", "styMineD": "Changes save on their own and apply to your next clips on this device.", "styDel": "Delete my style", "webPrice": "In the browser: from {p}, or with a plan · Free in the app", "free": "Free", "hrs": "≈ {n} hours", "hr1": "≈ 1 hour", "mins": "≈ {n} min", "ofLive": "of streams", "ofLiveMo": "of streams a month", "sbUp": "Switch to {p}", "sbTop": "Top up", "sbHrs": "{h} of streams on the web", "recent": "Recent", "nClips": "{n} clips", "newLink": "New link", "dlAll": "Download all", "sorted": "Sorted by score: how well the clip can work on its own", "expIn": "Expires in {n} days", "expTom": "Expires tomorrow", "expToday": "Expires today", "delIn": "Deletes in {n} days", "delTom": "Deletes tomorrow", "delToday": "Deletes today", "projEmpty": "Streams you turn into clips show up here. Paste your first link on Home.", "projGo": "Go to Home", "projIn": "Sign in to see your projects.", "stepDone": "done", "upFile": "Uploaded file", "untitled": "Untitled video", "plansT": "Credits and plans", "offTag": "First month off", "offAllD": "First-month discount on every plan. Then regular price, cancel anytime.", "plansD": "On the web, finding clips costs about {n} credits per hour of stream. In the desktop app it costs much less.", "meT": "Your plan", "meFree": "With a plan you get fresh credits every month", "meNext": "Fresh credits every month", "subsT": "Subscriptions", "subsD": "Fresh credits every month. Cancel anytime.", "monthly": "Monthly", "yearly": "Yearly", "freeMo": "{n} months free", "crMo": "{n} credits a month", "billM": "Billed monthly", "billY": "{p} billed yearly", "firstMo": "for the first month, then {p}", "goTo": "Switch to {p}", "current": "Current plan", "popular": "Recommended", "mine": "Your plan", "packsT": "Top up credits", "packsD": "One-time, no subscription. Top-up credits never expire.", "packCr": "{n} credits · never expire", "per100": "{p} per 100", "best": "Best value", "conv": "Good deal", "rule": "1 stream hour ≈ {n} credits", "secure": "Secure payment with Stripe", "vat": "Prices include VAT", "anytime": "Cancel anytime", "manage": "Manage subscription", "perMo": "/mo", "pay": "Payment", "payFail": "The payment didn't open", "payFailD": "Check your connection and try again: you haven't been charged.", "close": "Close", "payGot": "Payment received: your credits arrive in a few seconds", "planOn": "Plan active: {p}", "plusCr": "+{n} credits", "paypalNo": "PayPal isn't available: pay by card", "payNo": "Payment didn't start: try again"},
    },
}

PAGE = r"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://jhoidpugjjvvkjccyrxg.supabase.co https://lh3.googleusercontent.com https://*.ytimg.com https://static-cdn.jtvnw.net https://images.kick.com; media-src https://jhoidpugjjvvkjccyrxg.supabase.co; font-src 'self'; connect-src https://jhoidpugjjvvkjccyrxg.supabase.co; object-src 'none'; base-uri 'self'; form-action 'none'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="https://noonframe.com/{canon}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="https://noonframe.com/shots/og.png">
<meta name="theme-color" content="#050A1C">
<link rel="icon" href="{root}favicon.png">
<script src="/noonframe-logo.js" defer></script>
<link rel="preload" href="{consensoSrc}" as="script">
<style>
@font-face { font-family: "Inter"; font-style: normal; font-display: swap; font-weight: 100 900; src: url({root}fonts/inter-latin-wght-normal.woff2) format("woff2"); }
:root { --ink-0:#050A1C; --ink-1:#0A1430; --ink-2:#0F1C40; --blue:#1E6BFF; --blue-hi:#4C8DFF; --sky:#8CC2FF; --fg:#F2F6FF; --fg-2:#A6B4D4; --fg-3:#6C7DA6;
  --line:rgba(160,190,255,.10); --line-2:rgba(160,190,255,.18); --score:#22C55E; --hook:#FFD60A; --err:#F87171;
  --body:"Inter",-apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif; }
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body { margin: 0; min-height: 100vh; background: var(--ink-0); color: var(--fg); font: 16px/1.55 var(--body); -webkit-font-smoothing: antialiased; overflow-x: hidden; }
body::before { content: ""; position: fixed; inset: 0; z-index: -1; pointer-events: none;
  background: radial-gradient(60% 50% at 50% -6%, rgba(30,107,255,.42), transparent 70%), radial-gradient(40% 35% at 85% 20%, rgba(76,141,255,.10), transparent 70%), radial-gradient(45% 40% at 10% 85%, rgba(76,141,255,.07), transparent 70%); }
a { color: inherit; }
:focus-visible { outline: 2px solid var(--blue-hi); outline-offset: 3px; border-radius: 6px; }
.wrap { width: min(1080px, 100% - 32px); margin-inline: auto; }
main.wrap { width: min(980px, 100% - 32px); }
.btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 48px; padding: 0 20px; border-radius: 13px; font: 600 15.5px/1 var(--body);
  text-decoration: none; border: 0; cursor: pointer; transition: background .2s, transform .15s, opacity .2s; white-space: nowrap; color: var(--fg); }
.btn:active { transform: translateY(1px); }
.btn:disabled { opacity: .55; cursor: default; }
.btn svg { width: 18px; height: 18px; flex: none; }
.btn-primary { background: var(--blue); color: #fff; box-shadow: inset 0 1px 0 rgba(255,255,255,.22), 0 10px 30px -12px rgba(30,107,255,.95); }
.btn-primary:hover:not(:disabled) { background: var(--blue-hi); }
.btn-ghost { background: rgba(255,255,255,.06); box-shadow: inset 0 0 0 1px var(--line-2); }
.btn-ghost:hover { background: rgba(255,255,255,.1); }
.btn-sm { height: 36px; padding: 0 13px; border-radius: 10px; font-size: 14px; }
.btn-white { background: #fff; color: #0A1638; }
.link { background: none; border: 0; padding: 0; color: var(--fg-2); font: inherit; font-size: 14px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }

header { position: sticky; top: 0; z-index: 10; background: rgba(5,10,28,.72); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); border-bottom: 1px solid var(--line); }
header .wrap { display: flex; align-items: center; gap: 12px; height: 60px; }
.brand { display: inline-flex; align-items: center; gap: 9px; font-weight: 650; font-size: 16px; letter-spacing: -.02em; text-decoration: none; }
.brand img { width: 26px; height: 26px; }
.grow { flex: 1; }
.langs { display: inline-flex; gap: 2px; padding: 3px; border-radius: 9px; background: rgba(255,255,255,.05); font-size: 12px; font-weight: 600; }
.lang { padding: 4px 8px; border-radius: 7px; color: var(--fg-3); text-decoration: none; }
.lang.on { background: rgba(255,255,255,.1); color: var(--fg); }
.lang:not(.on):hover { color: var(--fg); }
.who { display: inline-flex; align-items: center; gap: 8px; font-size: 13.5px; color: var(--fg-2); }
.cred { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 11px; border-radius: 999px; background: rgba(255,255,255,.06); box-shadow: inset 0 0 0 1px var(--line-2);
  font-weight: 600; color: var(--fg); font-variant-numeric: tabular-nums; font-size: 13.5px; }
.cred i { width: 8px; height: 8px; border-radius: 50%; background: var(--hook); box-shadow: 0 0 10px rgba(255,214,10,.7); }
.avatar { width: 30px; height: 30px; border-radius: 50%; object-fit: cover; background: var(--ink-2); }

.hero { padding: 54px 0 10px; text-align: center; }
h1 { margin: 0 auto; max-width: 15ch; font-size: clamp(36px, 7.2vw, 64px); line-height: 1.02; font-weight: 650; letter-spacing: -.05em; text-wrap: balance;
  background: linear-gradient(180deg, #fff 35%, #A9C2F5); -webkit-background-clip: text; background-clip: text; color: transparent; padding-bottom: .05em; }
.sub { max-width: 560px; margin: 18px auto 0; font-size: clamp(16px, 2vw, 18.5px); color: var(--fg-2); text-wrap: pretty; }

.ask { max-width: 620px; margin: 30px auto 0; padding: 8px; border-radius: 20px; background: rgba(10,20,48,.75); box-shadow: inset 0 0 0 1px var(--line-2), 0 30px 80px -40px rgba(30,107,255,.8);
  display: flex; gap: 8px; }
.ask input { flex: 1; min-width: 0; height: 52px; padding: 0 16px; border: 0; border-radius: 14px; background: rgba(255,255,255,.05); color: var(--fg); font: 16px var(--body); }
.ask input::placeholder { color: var(--fg-3); }
.ask input:focus { outline: none; box-shadow: inset 0 0 0 2px var(--blue-hi); }
.ask .btn { height: 52px; border-radius: 14px; }
.hint { margin: 12px auto 0; font-size: 13.5px; color: var(--fg-3); min-height: 1.4em; }
.hint.err { color: var(--err); }
.hint.err a { color: var(--fg); font-weight: 600; text-decoration: underline; text-underline-offset: 3px; }
.plats { display: flex; justify-content: center; gap: 18px; margin-top: 18px; color: var(--fg-3); font-size: 13px; }
.plats span { display: inline-flex; align-items: center; gap: 6px; }
.plats svg { width: 16px; height: 16px; }

.how { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 46px 0 0; }
.how div { padding: 18px; border-radius: 16px; background: rgba(255,255,255,.03); box-shadow: inset 0 0 0 1px var(--line); }
.how b { display: block; font-size: 15.5px; letter-spacing: -.01em; }
.how b em { font-style: normal; color: var(--sky); margin-right: 6px; font-variant-numeric: tabular-nums; }
.how p { margin: 4px 0 0; font-size: 14px; color: var(--fg-2); }
.kick { display: inline-flex; align-items: center; gap: 10px; margin: 0 0 22px; padding: 4px 14px 4px 4px; border-radius: 999px; background: rgba(255,255,255,.05); box-shadow: inset 0 0 0 1px var(--line-2); font-size: 13px; color: var(--fg-2); max-width: 100%; }
.kick b { padding: 3px 9px; border-radius: 999px; background: var(--blue); color: #fff; font-size: 12px; font-weight: 600; flex: none; }
.kick span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.reels { display: flex; justify-content: center; align-items: center; gap: 2%; margin: 44px auto 0; max-width: 820px; perspective: 1200px; }
.reels figure { position: relative; margin: 0; width: 17%; flex: none; transition: transform .4s cubic-bezier(.2,.8,.2,1); }
.reels img { display: block; width: 100%; height: auto; aspect-ratio: 9 / 16; border-radius: 14px; box-shadow: 0 0 0 1px rgba(160,190,255,.18), 0 30px 60px -24px rgba(0,0,0,.9); background: var(--ink-2); }
.reels figure:nth-child(1) { transform: translateY(6%) rotate(-5deg); } .reels figure:nth-child(5) { transform: translateY(6%) rotate(5deg); }
.reels figure:nth-child(2) { transform: translateY(-2%) rotate(-2deg); } .reels figure:nth-child(4) { transform: translateY(-2%) rotate(2deg); }
.reels figure.mid { width: 20%; transform: translateY(-8%); z-index: 1; }
.reels figure.mid img { box-shadow: 0 0 0 1px rgba(140,194,255,.45), 0 40px 80px -24px rgba(30,107,255,.75); }
.reels figure span { position: absolute; top: 8px; left: 8px; padding: 3px 7px; border-radius: 8px; background: rgba(5,10,28,.78); color: var(--score); font: 700 12px/1 var(--body); font-variant-numeric: tabular-nums; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); box-shadow: inset 0 0 0 1px rgba(34,197,94,.35); }
@media (hover: hover) { .reels:hover figure.mid { transform: translateY(-11%) scale(1.03); } }
.how div { text-align: left; display: grid; grid-template-columns: auto 1fr; column-gap: 12px; align-items: start; }
.how div i { grid-row: span 2; width: 38px; height: 38px; border-radius: 11px; display: grid; place-items: center; background: rgba(30,107,255,.14); color: var(--sky); box-shadow: inset 0 0 0 1px rgba(76,141,255,.25); }
.how div i svg { width: 19px; height: 19px; }
.hero.step2 > .kick, .hero.step2 > .reels { display: none; }
@media (max-width: 640px) { .reels { gap: 3%; margin-top: 34px; } .reels figure { width: 28%; } .reels figure.mid { width: 33%; } .reels figure:nth-child(1), .reels figure:nth-child(5) { display: none; } .kick { font-size: 12px; } }
@media (max-width: 480px) { header:has(#who:not(.hide)) .brand .bt, header:has(#who:not(.hide)) .langs { display: none; } }
@media (max-width: 420px) { .brand .bt { display: none; } .fbk { width: 46px; height: 46px; padding: 0; justify-content: center; } .fbk span { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); } }
@media (prefers-reduced-motion: reduce) { .reels figure { transition: none; } }

.est { max-width: 620px; margin: 16px auto 0; padding: 12px; border-radius: 18px; background: rgba(10,20,48,.8); box-shadow: inset 0 0 0 1px var(--line-2); display: grid; grid-template-columns: 132px 1fr; gap: 14px; text-align: left; align-items: center; }
.est img, .est .ph { width: 132px; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 11px; background: var(--ink-2); }
.est h3 { margin: 0; font-size: 15.5px; line-height: 1.3; letter-spacing: -.01em; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.est .meta { margin: 3px 0 0; font-size: 13px; color: var(--fg-3); }
.est .cost { margin: 8px 0 0; font-size: 14px; color: var(--fg-2); }
.est .cost b { color: var(--hook); font-variant-numeric: tabular-nums; }
.est .acts { grid-column: 1 / -1; display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.est .acts .btn { flex: 1; min-width: 180px; }
.hero.step2 > h1, .hero.step2 > .sub, .hero.step2 > .ask, .hero.step2 > .plats, .hero.step2 > .how, .hero.step2 > .hint { display: none; }
.hero.step2 .est { margin-top: 6px; }
.stp { grid-column: 1 / -1; display: flex; align-items: center; gap: 10px; font-size: 13px; color: var(--fg-3); }
.stp ol { display: flex; gap: 6px; list-style: none; margin: 0; padding: 0; flex: 1; }
.stp li { display: flex; align-items: center; gap: 6px; }
.stp li + li::before { content: ""; width: 18px; height: 1px; background: var(--line-2); margin-right: 2px; }
.stp li i { font-style: normal; width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; font-size: 11.5px; font-weight: 700; background: rgba(255,255,255,.06); color: var(--fg-3); }
.stp li.ok i { background: var(--score); color: #04130A; }
.stp li.on { color: var(--fg); font-weight: 600; }
.stp li.on i { background: var(--blue); color: #fff; }
.note { margin: 0; font-size: 12.5px; color: var(--fg-3); line-height: 1.45; }
.set { grid-column: 1 / -1; border-top: 1px solid var(--line); padding-top: 14px; display: grid; gap: 16px; }
.set h4 { margin: 0 0 8px; font-size: 13px; font-weight: 600; color: var(--fg-2); }
.kinds { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.kind { appearance: none; border: 0; cursor: pointer; text-align: left; padding: 10px; border-radius: 13px; background: rgba(255,255,255,.03); box-shadow: inset 0 0 0 1px var(--line-2); color: var(--fg); font: inherit; display: grid; gap: 8px; align-content: start; }
.kind[aria-checked="true"] { background: rgba(30,107,255,.14); box-shadow: inset 0 0 0 2px var(--blue-hi); }
.kind b { font-size: 13px; line-height: 1.25; font-weight: 600; }
.kind small { font-size: 11.5px; line-height: 1.3; color: var(--fg-3); }
.ph9 { position: relative; width: 30px; height: 52px; border-radius: 6px; background: #13224A; box-shadow: inset 0 0 0 1.5px rgba(160,190,255,.35); overflow: hidden; }
.ph9 i, .ph9 u { position: absolute; display: block; }
.ph9.podcast i { left: 50%; top: 13px; width: 11px; height: 11px; margin-left: -5.5px; border-radius: 50%; background: var(--sky); }
.ph9.podcast u { left: 50%; bottom: -6px; width: 24px; height: 22px; margin-left: -12px; border-radius: 12px 12px 0 0; background: var(--sky); }
.ph9.gaming i { left: 0; right: 0; top: 0; height: 40%; background: rgba(140,194,255,.55); }
.ph9.gaming u { left: 0; right: 0; bottom: 0; height: 60%; background: repeating-linear-gradient(135deg, #2A4C9A 0 5px, #1E3A7A 5px 10px); }
.ph9.fit i { left: 0; right: 0; top: 0; bottom: 0; background: rgba(140,194,255,.18); filter: blur(1px); }
.ph9.fit u { left: 0; right: 0; top: 50%; height: 14px; margin-top: -7px; background: var(--sky); }
.ph9.auto { display: grid; place-items: center; color: var(--hook); }
.ph9.auto svg { width: 16px; height: 16px; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chip { appearance: none; border: 0; cursor: pointer; padding: 8px 11px; border-radius: 11px; background: #0B1638; box-shadow: inset 0 0 0 1px var(--line-2); color: var(--fg); font: inherit; display: grid; gap: 4px; justify-items: center; min-width: 88px; }
.chip[aria-checked="true"] { box-shadow: inset 0 0 0 2px var(--blue-hi); background: rgba(30,107,255,.14); }
.chip small { font-size: 11.5px; color: var(--fg-3); }
.chip { overflow: hidden; }
.smp { font-weight: 900; font-size: 13px; letter-spacing: .01em; color: #fff; text-shadow: 0 0 2px #000, 0 1px 2px #000; white-space: nowrap; }
.smp em { font-style: normal; }
.smp.box { background: rgba(0,0,0,.7); padding: 1px 5px; border-radius: 4px; text-shadow: none; }
.smp.hbox { background: #fff; color: #111; padding: 1px 6px; border-radius: 6px; text-shadow: none; }
.smp.low { text-transform: none; font-weight: 800; }
.segs { display: flex; flex-wrap: wrap; gap: 14px 22px; }
.seg { display: inline-flex; padding: 3px; border-radius: 11px; background: #0B1638; box-shadow: inset 0 0 0 1px var(--line-2); gap: 2px; }
.seg button { appearance: none; border: 0; cursor: pointer; padding: 7px 12px; border-radius: 8px; background: none; color: var(--fg-2); font: inherit; font-size: 13.5px; }
.seg button[aria-pressed="true"] { background: var(--blue); color: #fff; }
.tog { display: flex; align-items: center; gap: 10px; font-size: 14px; color: var(--fg-2); cursor: pointer; margin-bottom: 10px; }
.tog input { width: 18px; height: 18px; accent-color: var(--blue); }
.hooks.off { opacity: .4; pointer-events: none; }
.set input.q { width: 100%; height: 44px; border-radius: 12px; border: 0; padding: 0 13px; background: #0B1638; box-shadow: inset 0 0 0 1px var(--line-2); color: var(--fg); font: inherit; font-size: 14.5px; }
.set input.q::placeholder { color: var(--fg-3); }
.set :focus-visible { outline: 2px solid var(--sky); outline-offset: 2px; }
.est .warn { grid-column: 1 / -1; margin: 0; font-size: 14px; color: var(--err); }
.est.pwon { align-items: start; scroll-margin-top: 76px; }
.est.pwon .cost { display: none; }
.est.pwon > img, .est.pwon > .ph, .est.pwon > div:not(.pw):not(.stp) { display: none; }
.pw { overflow: hidden; }
.pwhero { position: relative; margin: -18px -16px 16px; aspect-ratio: 16 / 10; overflow: hidden; background: var(--ink-2); }
.est .pwhero img { position: absolute; left: -8%; top: -8%; width: 116%; height: 116%; max-width: none; aspect-ratio: auto; border-radius: 0; object-fit: cover; filter: blur(14px) saturate(1.2) brightness(.75); }
.pwhero::after { content: ""; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(5,10,28,.15) 0%, rgba(5,10,28,.35) 55%, rgba(8,18,52,.95) 100%); }
.pwlock { position: absolute; z-index: 1; left: 50%; top: 42%; transform: translate(-50%, -50%); width: 62px; height: 62px; border-radius: 50%; display: grid; place-items: center; background: rgba(255,255,255,.14); box-shadow: inset 0 0 0 1px rgba(255,255,255,.3), 0 10px 30px rgba(0,0,0,.35); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); color: #fff; }
.pwlock svg { width: 28px; height: 28px; }
.pwcap { position: absolute; z-index: 1; left: 16px; right: 16px; bottom: 12px; text-align: left; display: flex; flex-direction: column; gap: 3px; }
.pwcap b { font-size: 15.5px; line-height: 1.3; color: #fff; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; text-shadow: 0 1px 8px rgba(0,0,0,.5); }
.pwcap span { font-size: 12.5px; color: rgba(255,255,255,.75); }
.pw { grid-column: 1 / -1; display: flex; flex-direction: column; align-items: stretch; text-align: center; padding: 18px 16px 6px; margin: 2px -2px 0; border-radius: 16px; background: linear-gradient(180deg, rgba(30,107,255,.16), rgba(30,107,255,.04)); box-shadow: inset 0 0 0 1px rgba(76,141,255,.35); }
.pw h4 { margin: 2px 0 0; font-size: 20px; line-height: 1.25; letter-spacing: -.02em; color: var(--fg); }
.pw > p { margin: 8px 0 0; font-size: 14px; line-height: 1.5; color: var(--fg-2); }
.pw .btn { width: 100%; margin-top: 16px; }
.pw .btn-white { margin-top: 14px; }
.pw .ok { margin: 14px 0 0; font-size: 14px; color: #5BE0A7; }
.pw .pwback { margin: 14px auto 6px; font-size: 13.5px; color: var(--fg-3); }
/* gerarchia: l'abbonamento grande, la ricarica come link, l'app gratis in grigio in fondo */
.pw .pwval { margin: 8px auto 0; max-width: 380px; font-size: 14.5px; line-height: 1.45; color: var(--fg-2); }
.pw .pwmain { height: auto; min-height: 56px; padding: 14px 18px; font-size: 17px; line-height: 1.2; border-radius: 15px; }
.pw .pwthen { margin: 8px 0 0; font-size: 13px; color: var(--fg-3); min-height: 1em; }
/* sconto sul primo mese su piu' piani: una scheda per piano, quella scelta va nel pulsante */
.pwpl { margin: 16px 0 0; }
.offl { font-variant-numeric: tabular-nums; font-weight: 650; color: #3DC978; white-space: nowrap; }
.pw .pwoffl { margin: -4px 0 10px; font-size: 12.5px; }
.pw .pwdisc { display: inline-flex; margin: 0 0 10px; padding: 4px 11px; border-radius: 99px; background: rgba(61,201,120,.14); box-shadow: inset 0 0 0 1px rgba(61,201,120,.4); color: #3DC978; font-size: 12.5px; font-weight: 700; }
.pwts { display: grid; grid-template-columns: repeat(auto-fit, minmax(0, 1fr)); gap: 8px; }
.pwt { display: flex; flex-direction: column; align-items: center; gap: 2px; min-width: 0; padding: 11px 4px 10px; border-radius: 14px; border: 1.5px solid var(--line-2); background: rgba(var(--fg-rgb),.03); color: var(--fg); font-family: var(--body); cursor: pointer; transition: border-color .15s, background .15s; }
.pwt b { font-size: 13.5px; font-weight: 700; }
.pwt .pwt-p { font-size: 19px; font-weight: 800; letter-spacing: -.02em; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pwt .pwt-f { display: inline-flex; align-items: center; gap: 5px; font-size: 11.5px; color: var(--fg-3); white-space: nowrap; }
.pwt em { padding: 1px 6px; border-radius: 8px; background: rgba(61,201,120,.16); color: #3DC978; font-size: 10.5px; font-weight: 800; font-style: normal; }
.pwt small { font-size: 11px; color: var(--fg-3); }
.pwt.on { border-color: var(--pc, var(--blue)); background: var(--pt, rgba(30,107,255,.12)); box-shadow: 0 10px 26px -14px var(--pgl, transparent); }
.pwt.on b { color: var(--pc, var(--fg)); }
.pw .pwpack { margin: 18px auto 0; font-size: 14.5px; color: var(--fg); }
.pw .pwall { margin: 12px auto 0; font-size: 13px; color: var(--fg-3); }
.pwsep { height: 1px; margin: 20px 0 0; background: var(--line-2); }
.pw .pwfree { margin: 14px auto 0; font-size: 13px; color: var(--fg-3); text-decoration: none; }
.pw .pwfree:hover { color: var(--fg-2); }
@media (min-width: 760px) {
  .pwhero { aspect-ratio: auto; height: 220px; }
  .pw .btn, .pwsep, .pwpl { width: 100%; max-width: 380px; align-self: center; }
}
.panel { margin: 30px auto 0; max-width: 620px; padding: 24px; border-radius: 22px; background: rgba(10,20,48,.8); box-shadow: inset 0 0 0 1px var(--line-2); }
.panel h2 { margin: 0; font-size: 21px; letter-spacing: -.02em; line-height: 1.25; }
.panel .src { margin: 6px 0 0; font-size: 13.5px; color: var(--fg-3); word-break: break-all; }
.bar { position: relative; height: 8px; margin: 20px 0 10px; border-radius: 99px; background: rgba(255,255,255,.07); overflow: hidden; }
.bar i { position: absolute; inset: 0 auto 0 0; border-radius: inherit; background: linear-gradient(90deg, var(--blue), var(--sky)); transition: width .8s cubic-bezier(.2,.7,.2,1); }
.bar i::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, rgba(255,255,255,.35), transparent); animation: shine 1.6s infinite; }
@keyframes shine { from { transform: translateX(-100%); } to { transform: translateX(100%); } }
.stage { display: flex; justify-content: space-between; font-size: 14px; color: var(--fg-2); font-variant-numeric: tabular-nums; }
.steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-top: 18px; }
.steps span { font-size: 12px; color: var(--fg-3); padding-top: 8px; border-top: 2px solid rgba(255,255,255,.08); }
.steps span.on { color: var(--fg); border-color: var(--blue-hi); }
.steps span.ok { color: var(--fg-2); border-color: var(--score); }
.leave { margin: 18px 0 0; font-size: 14px; color: var(--fg-2); }
.panel .row { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 18px; align-items: center; }
.msg-err { color: var(--err); font-size: 15px; margin: 10px 0 0; }

.done-h { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; margin: 36px 0 14px; flex-wrap: wrap; }
.done-h h2 { margin: 0; font-size: clamp(24px, 4vw, 32px); letter-spacing: -.035em; line-height: 1.1; }
.done-h h2 span { color: var(--score); font-variant-numeric: tabular-nums; }
.done-h p { margin: 6px 0 0; font-size: 14px; color: var(--fg-3); }
.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 16px; }
/* galleria delle clip, come nell'app */
html.noscroll { overflow: hidden; }
.cg-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 24px 18px; }
.cg-card { display: flex; flex-direction: column; gap: 10px; outline: none; border-radius: 16px; cursor: pointer; }
.cg-pv { position: relative; aspect-ratio: 9 / 16; border-radius: 16px; overflow: hidden; background: #000; box-shadow: inset 0 0 0 1px var(--line-2); transition: transform .18s, box-shadow .18s; }
.cg-pv img, .cg-pv .cg-vid { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.cg-nopv { position: absolute; inset: 0; background: linear-gradient(160deg, #0F1C40, #050A1C); }
.cg-card:hover .cg-pv { transform: translateY(-2px); box-shadow: 0 14px 34px -10px rgba(0,0,0,.7), inset 0 0 0 1px rgba(140,194,255,.35); }
.cg-card:focus-visible .cg-pv { box-shadow: 0 0 0 2px var(--blue-hi); }
.cg-playi { position: absolute; left: 50%; top: 50%; width: 52px; height: 52px; margin: -26px 0 0 -26px; border-radius: 50%; display: grid; place-items: center; background: rgba(255,255,255,.9); color: #0A1638; box-shadow: 0 10px 30px rgba(0,0,0,.45); opacity: 0; transform: scale(.9); transition: opacity .18s, transform .18s; }
.cg-playi svg { width: 20px; height: 20px; margin-left: 3px; }
.cg-card:hover .cg-playi { opacity: 1; transform: scale(1); }
.cg-card:hover .cg-vid ~ .cg-playi, .cg-pv:has(.cg-vid) .cg-playi { opacity: 0; }
@media (hover: none) { .cg-playi { opacity: .92; transform: scale(1); width: 44px; height: 44px; margin: -22px 0 0 -22px; } }
.cg-card.lock .cg-pv img { filter: blur(9px) brightness(.55); transform: scale(1.1); }
.cg-lock { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; color: #fff; text-align: center; }
.cg-lock svg { width: 30px; height: 30px; opacity: .95; }
.cg-lock b { padding: 7px 14px; border-radius: 999px; background: var(--blue); font-size: 13px; font-weight: 700; box-shadow: 0 8px 22px -8px rgba(30,107,255,.9); }
.cg-card.lock:hover .cg-lock b { background: var(--blue-hi); }
.lockbox { display: flex; align-items: center; justify-content: space-between; gap: 16px 22px; flex-wrap: wrap; margin: 18px 0 22px; padding: 18px 20px; border-radius: 18px; background: linear-gradient(120deg, rgba(30,107,255,.22), rgba(30,107,255,.06)); box-shadow: inset 0 0 0 1px rgba(76,141,255,.45); }
.lockbox h3 { margin: 0 0 4px; font-size: 17px; }
.lockbox p { margin: 0; color: var(--fg-2); font-size: 14px; line-height: 1.5; max-width: 560px; }
.bguar { display: flex; gap: 8px; align-items: flex-start; margin: 14px 2px 0; color: var(--fg-2); font-size: 13px; line-height: 1.5; }
.bguar svg { width: 16px; height: 16px; flex: none; margin-top: 2px; color: #3DDC84; }
.bproof { margin: 6px 2px 0; color: var(--fg-3); font-size: 12.5px; }
.cg-badge { position: absolute; top: 10px; left: 10px; padding: 4px 9px; border-radius: 8px; background: rgba(5,10,28,.78); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); font-size: 11.5px; font-weight: 700; color: var(--fg); }
.cg-pf { position: absolute; bottom: 10px; left: 10px; padding: 4px 9px; border-radius: 8px; background: rgba(5,10,28,.78); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); font-size: 11.5px; font-weight: 700; color: var(--sky); }
.cg-time { position: absolute; bottom: 10px; right: 10px; display: grid; justify-items: end; gap: 1px; padding: 4px 8px; border-radius: 8px; background: rgba(5,10,28,.78); backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); font-size: 11px; color: var(--fg-2); line-height: 1.2; font-variant-numeric: tabular-nums; }
.cg-time b { color: var(--fg); font-size: 12px; }
.cg-meta { display: flex; flex-direction: column; gap: 6px; padding: 0 2px; }
.cg-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.cg-score { font-size: 30px; font-weight: 800; letter-spacing: -.03em; line-height: 1; font-variant-numeric: tabular-nums; }
.cg-acts { display: flex; gap: 2px; }
.cg-ib { width: 36px; height: 36px; border-radius: 10px; border: 0; background: none; color: var(--fg-2); display: grid; place-items: center; cursor: pointer; text-decoration: none; }
.cg-ib:hover:not(:disabled) { background: rgba(255,255,255,.08); color: var(--fg); }
.cg-ib:disabled { opacity: .4; cursor: default; }
.cg-ib svg { width: 18px; height: 18px; }
.cg-name { margin: 0; font-size: 14.5px; line-height: 1.3; letter-spacing: -.01em; }
.cg-why { margin: 0; font-size: 12.5px; line-height: 1.45; color: var(--fg-2); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
/* finestra della clip */
.cg-modal-bg { position: fixed; inset: 0; z-index: 55; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(2,6,18,.82); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
.cg-modal { position: relative; display: flex; align-items: stretch; gap: 28px; padding: 22px 60px; max-width: min(1040px, 100%); max-height: 100%; }
.cg-mstage { height: min(82vh, 780px); aspect-ratio: 9 / 16; border-radius: 18px; overflow: hidden; background: #000; box-shadow: 0 30px 80px -20px rgba(0,0,0,.8), 0 0 0 1px rgba(160,190,255,.14); flex-shrink: 0; }
.cg-mvid { width: 100%; height: 100%; display: block; background: #000; object-fit: contain; }
.cg-mnone { position: relative; width: 100%; height: 100%; display: grid; place-items: center; }
.cg-mnone img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; filter: brightness(.45); }
.cg-mnone span { position: relative; color: var(--fg-2); }
.cg-minfo { width: 340px; display: flex; flex-direction: column; gap: 12px; padding: 12px 0; overflow: auto; }
.cg-mscore { display: flex; align-items: baseline; gap: 8px; }
.cg-mscore b { font-size: 54px; font-weight: 800; letter-spacing: -.04em; line-height: 1; font-variant-numeric: tabular-nums; }
.cg-mscore span { color: var(--fg-3); font-size: 14px; }
.cg-mscore em { margin-left: auto; font-style: normal; font-size: 12.5px; color: var(--fg-3); font-variant-numeric: tabular-nums; }
.cg-minfo h2 { margin: 0; font-size: 21px; line-height: 1.25; letter-spacing: -.015em; }
.cg-mwhy { margin: 0; color: var(--fg-2); line-height: 1.5; font-size: 15px; }
.cg-pfbox { display: flex; flex-direction: column; gap: 8px; padding: 13px 14px; border-radius: 14px; background: rgba(10,20,48,.9); box-shadow: inset 0 0 0 1px var(--line-2); }
.cg-pfh { font-size: 12.5px; font-weight: 700; color: var(--fg-2); }
.cg-pfrow { display: grid; grid-template-columns: 58px 1fr 28px; align-items: center; gap: 10px; font-size: 13px; color: var(--fg-2); }
.cg-pfrow b { text-align: right; font-variant-numeric: tabular-nums; color: var(--fg); }
.cg-pfbar { height: 6px; border-radius: 3px; background: rgba(255,255,255,.08); overflow: hidden; }
.cg-pfbar > div { height: 100%; border-radius: 3px; background: var(--fg-3); }
.cg-pfrow.best { color: var(--fg); font-weight: 700; }
.cg-pfrow.best .cg-pfbar > div { background: var(--blue); }
.cg-pfwhy { margin: 2px 0 0; font-size: 13px; line-height: 1.45; color: var(--fg-2); }
.cg-pfnote { margin: 0; font-size: 11.5px; color: var(--fg-3); line-height: 1.4; }
.cg-mfacts { display: grid; grid-template-columns: auto 1fr; gap: 6px 16px; margin: 2px 0 0; font-size: 13px; }
.cg-mfacts dt { color: var(--fg-3); }
.cg-mfacts dd { margin: 0; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.cg-mbtns { display: flex; gap: 8px; margin-top: auto; flex-wrap: wrap; padding-top: 6px; }
.cg-mbtns .btn { height: 44px; padding: 0 14px; font-size: 14.5px; gap: 7px; }
.cg-mbtns .btn svg { width: 16px; height: 16px; }
.cg-mx { position: absolute; top: 4px; right: 4px; width: 40px; height: 40px; border-radius: 50%; border: 0; background: rgba(255,255,255,.08); color: var(--fg); display: grid; place-items: center; cursor: pointer; z-index: 2; }
.cg-mx svg, .cg-mnav svg { width: 18px; height: 18px; }
.cg-mnav { position: absolute; top: 50%; transform: translateY(-50%); width: 44px; height: 44px; border-radius: 50%; border: 0; background: rgba(255,255,255,.08); color: var(--fg); display: grid; place-items: center; cursor: pointer; }
.cg-mx:hover, .cg-mnav:hover { background: rgba(255,255,255,.16); }
.cg-mnav.l { left: 4px; } .cg-mnav.r { right: 4px; }
@media (max-width: 860px) {
  .cg-modal-bg { padding: 0; align-items: stretch; }
  .cg-modal { flex-direction: column; gap: 14px; padding: 56px 16px 20px; width: 100%; max-width: none; overflow: auto; }
  .cg-mstage { height: auto; width: min(100%, calc(62vh * 9 / 16)); align-self: center; }
  .cg-minfo { width: auto; overflow: visible; padding: 0; }
  .cg-mscore b { font-size: 44px; }
  .cg-mx { top: 10px; right: 12px; }
  .cg-mnav { top: calc(56px + 31vh); }
  .cg-mnav.l { left: 8px; } .cg-mnav.r { right: 8px; }
  .cg-mbtns .btn { flex: 1; }
}
@media (max-width: 640px) { .cg-grid { grid-template-columns: 1fr 1fr; gap: 18px 12px; } .cg-score { font-size: 24px; } .cg-ib { width: 32px; height: 32px; } .cg-why { -webkit-line-clamp: 2; } }
@media (prefers-reduced-motion: reduce) { .cg-pv, .cg-playi { transition: none; } }
.clip { display: flex; flex-direction: column; border-radius: 18px; overflow: hidden; background: rgba(10,20,48,.85); box-shadow: inset 0 0 0 1px var(--line-2); }
.vid { position: relative; aspect-ratio: 9 / 16; background: #000; }
.vid video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: contain; background: #000; }
/* a schermo intero la clip resta verticale (barre nere ai lati), mai tagliata per riempire lo schermo */
.vid video:fullscreen { object-fit: contain !important; width: 100%; height: 100%; }
.vid video:-webkit-full-screen { object-fit: contain !important; width: 100%; height: 100%; }
.play { position: absolute; inset: 0; z-index: 1; display: grid; place-items: center; border: 0; padding: 0; background: linear-gradient(180deg, transparent 55%, rgba(5,10,28,.55)); cursor: pointer; }
.play span { width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; background: rgba(255,255,255,.92); box-shadow: 0 10px 30px rgba(0,0,0,.45); transition: transform .15s; }
.play:hover span { transform: scale(1.06); }
.play svg { width: 22px; height: 22px; margin-left: 3px; fill: #0A1638; }
.badge { position: absolute; top: 10px; left: 10px; z-index: 2; display: inline-flex; align-items: baseline; gap: 4px; padding: 5px 9px; border-radius: 10px;
  background: rgba(5,10,28,.78); backdrop-filter: blur(8px); font-weight: 700; font-size: 17px; color: var(--score); font-variant-numeric: tabular-nums; pointer-events: none; }
.badge small { font-size: 11px; font-weight: 600; color: var(--fg-2); }
.clip .body { padding: 14px 14px 16px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
.clip h3 { margin: 0; font-size: 15.5px; line-height: 1.3; letter-spacing: -.01em; }
.pf { display: inline-flex; align-self: flex-start; align-items: center; gap: 6px; font-size: 12.5px; color: var(--fg-2); padding: 4px 9px; border-radius: 999px; background: rgba(255,255,255,.06); }
.pf b { color: var(--fg); }
.clip details { font-size: 13.5px; color: var(--fg-2); }
.clip summary { cursor: pointer; color: var(--fg-3); font-size: 13px; }
.clip details p { margin: 6px 0 0; }
.clip .btn { margin-top: auto; height: 42px; font-size: 14.5px; }

.cacts { display: flex; gap: 8px; margin-top: auto; }
.cacts .btn-primary { flex: 1; }
.cacts .btn-ed { flex: none; height: 42px; padding: 0 12px; border-radius: 12px; font-size: 14px; }
.vbusy { position: absolute; inset: 0; z-index: 3; display: grid; place-content: center; justify-items: center; gap: 10px; padding: 14px; text-align: center; background: rgba(5,10,28,.82); backdrop-filter: blur(4px); font-size: 13.5px; color: var(--fg-2); }
.vbusy b { color: var(--fg); font-size: 14.5px; }
.spin { width: 28px; height: 28px; border-radius: 50%; border: 3px solid rgba(255,255,255,.12); border-top-color: var(--sky); animation: rot .9s linear infinite; }
@keyframes rot { to { transform: rotate(360deg); } }
.cerr { margin: 0; font-size: 13px; color: var(--err); }
.edlg { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 16px; background: rgba(2,6,18,.72); backdrop-filter: blur(6px); }
.edlg .ebox { width: min(620px, 100%); max-height: calc(100dvh - 32px); overflow: auto; border-radius: 22px; background: #0A1430; box-shadow: inset 0 0 0 1px var(--line-2), 0 40px 80px -30px #000; padding: 20px; display: grid; gap: 16px; }
.edlg h2 { margin: 0; font-size: 19px; letter-spacing: -.02em; }
.edlg h4 { margin: 0 0 8px; font-size: 13px; font-weight: 600; color: var(--fg-2); }
.edlg .kinds { grid-template-columns: repeat(4, 1fr); }
.edlg input.q { width: 100%; height: 44px; border-radius: 12px; border: 0; padding: 0 13px; background: #0B1638; box-shadow: inset 0 0 0 1px var(--line-2); color: var(--fg); font: inherit; font-size: 15px; }
.edlg input.q:disabled { opacity: .4; }
.trims { display: flex; flex-wrap: wrap; gap: 12px 22px; align-items: center; }
.trim { display: flex; align-items: center; gap: 8px; font-size: 14px; color: var(--fg-2); }
.trim b { min-width: 74px; text-align: center; color: var(--fg); font-variant-numeric: tabular-nums; }
.trim button { appearance: none; border: 0; cursor: pointer; width: 38px; height: 34px; border-radius: 10px; background: #0B1638; box-shadow: inset 0 0 0 1px var(--line-2); color: var(--fg); font: inherit; font-size: 13px; }
.edlg .foot { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; position: sticky; bottom: -20px; margin: 0 -20px -20px; padding: 14px 20px 20px; background: #0A1430; border-top: 1px solid var(--line); }
.edlg .foot small { flex: 1 1 100%; font-size: 13px; color: var(--fg-3); }
.edlg .foot .btn-primary { flex: 1; }
.edlg .foot .btn { height: 46px; }
.edlg :focus-visible { outline: 2px solid var(--sky); outline-offset: 2px; }
.topup { height: 32px; padding: 0 12px; font-size: 13.5px; }
.avbtn { position: relative; width: 34px; height: 34px; padding: 0; border: 0; border-radius: 50%; background: linear-gradient(140deg, #4C8DFF, #1E6BFF); color: #fff; cursor: pointer; display: grid; place-items: center; flex: none; box-shadow: 0 0 0 2px rgba(255,255,255,.08); transition: box-shadow .15s; }
.avbtn:hover { box-shadow: 0 0 0 2px rgba(140,194,255,.55); }
.avbtn .avatar { position: absolute; inset: 0; width: 100%; height: 100%; }
.avi { font: 700 14px/1 var(--body); }
/* feedback: sempre a portata di pollice */
.fbk { position: fixed; right: 18px; bottom: calc(18px + env(safe-area-inset-bottom)); z-index: 30; display: inline-flex; align-items: center; gap: 8px; height: 44px; padding: 0 16px 0 13px; border: 0; border-radius: 999px;
  background: rgba(15,28,64,.92); color: var(--fg); font: 600 14px/1 var(--body); cursor: pointer; backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
  box-shadow: inset 0 0 0 1px var(--line-2), 0 14px 34px -12px rgba(0,0,0,.8); transition: transform .15s, background .15s; }
.fbk:hover { background: rgba(30,107,255,.95); transform: translateY(-1px); }
.fbk svg { width: 18px; height: 18px; }
.edlg .bx { position: absolute; top: 14px; right: 14px; width: 34px; height: 34px; border-radius: 50%; border: 0; background: rgba(255,255,255,.06); color: var(--fg-2); display: grid; place-items: center; cursor: pointer; z-index: 2; }
.edlg .bx:hover { background: rgba(255,255,255,.12); color: var(--fg); }
.edlg .bx svg { width: 15px; height: 15px; }
/* profilo */
.pdlg .ebox, .fdlg .ebox { width: min(560px, 100%); padding: 0; gap: 0; position: relative; }
.phead { display: flex; gap: 16px; align-items: center; padding: 26px 24px 20px; background: radial-gradient(90% 140% at 0% 0%, rgba(30,107,255,.28), transparent 60%); border-bottom: 1px solid var(--line); }
.pav { position: relative; width: 64px; height: 64px; border-radius: 50%; flex: none; display: grid; place-items: center; overflow: hidden; background: linear-gradient(140deg, #4C8DFF, #1E6BFF); box-shadow: 0 0 0 3px rgba(255,255,255,.08); }
.pav img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.pav b { font-size: 26px; }
.pwho { min-width: 0; padding-right: 30px; }
.pwho h2 { margin: 0; font-size: 21px; letter-spacing: -.02em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pwho p { margin: 2px 0 0; color: var(--fg-2); font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pwho .psince { color: var(--fg-3); font-size: 12.5px; }
.pbody { padding: 18px 24px 22px; display: grid; gap: 16px; }
.pstats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.pstats div { display: grid; gap: 2px; padding: 12px; border-radius: 14px; background: #0B1638; box-shadow: inset 0 0 0 1px var(--line); }
.pstats b { font-size: 22px; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
.pstats span { font-size: 12px; color: var(--fg-3); }
.pplan { display: flex; gap: 12px; align-items: center; justify-content: space-between; flex-wrap: wrap; padding: 14px 16px; border-radius: 16px; background: linear-gradient(120deg, rgba(30,107,255,.16), rgba(30,107,255,.03)); box-shadow: inset 0 0 0 1px rgba(76,141,255,.3); }
.pplan > div:first-child { display: grid; gap: 1px; }
.pplan .muted { font-size: 12px; color: var(--fg-3); }
.pplan b { font-size: 17px; }
.pplan small { font-size: 12.5px; color: var(--fg-2); }
.pplan-a { display: flex; gap: 8px; flex-wrap: wrap; }
.prep-h { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; margin-bottom: 8px; }
.prep h3 { margin: 0; font-size: 15px; }
.prep ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; max-height: 300px; overflow: auto; }
.prep li { padding: 12px 14px; border-radius: 14px; background: #0B1638; box-shadow: inset 0 0 0 1px var(--line); }
.prep li p { margin: 6px 0 0; font-size: 14px; color: var(--fg-2); white-space: pre-wrap; overflow-wrap: anywhere; }
.prep-t { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; font-size: 12px; }
.prep-t time { margin-left: auto; color: var(--fg-3); }
.rk { padding: 2px 8px; border-radius: 99px; font-weight: 650; background: rgba(255,255,255,.08); color: var(--fg-2); }
.rk.bug { background: rgba(248,113,113,.14); color: #FCA5A5; } .rk.idea { background: rgba(140,194,255,.14); color: var(--sky); }
.rst { padding: 2px 8px; border-radius: 99px; background: rgba(255,214,10,.12); color: var(--hook); font-weight: 600; }
.rst.fatta { background: rgba(34,197,94,.14); color: #5BE0A7; } .rst.chiusa, .rst.rifiutata { background: rgba(255,255,255,.07); color: var(--fg-3); }
.prep-r { margin-top: 10px; padding: 10px 12px; border-radius: 12px; background: rgba(30,107,255,.12); border-left: 3px solid var(--blue-hi); }
.prep-r b { font-size: 12px; color: var(--sky); }
.prep-r p { margin: 4px 0 0 !important; color: var(--fg) !important; }
.pempty { margin: 0; font-size: 14px; color: var(--fg-3); }
.plinks { display: grid; gap: 8px; }
.plinks a { display: grid; gap: 2px; padding: 12px 14px; border-radius: 14px; text-decoration: none; background: rgba(255,255,255,.04); box-shadow: inset 0 0 0 1px var(--line); transition: background .15s; }
.plinks a:hover { background: rgba(255,255,255,.08); }
.plinks b { font-size: 14.5px; } .plinks span { font-size: 12.5px; color: var(--fg-3); }
.plogout { justify-self: start; color: var(--fg-3); }
.pfoot { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.pdel { color: var(--fg-3); font-size: 13px; }
.pdel:hover, .pdel:focus-visible { color: #FF8A8A; }
.pdelbox { display: grid; gap: 12px; padding: 4px 0 2px; }
.pdelbox h3 { margin: 0; font-size: 19px; letter-spacing: -.01em; }
.pdelbox p { margin: 0; font-size: 14.5px; line-height: 1.55; color: var(--fg-2); }
.pdel-a { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
.pdelbox [hidden] { display: none !important; }
.pdelgo { background: #E5484D; color: #fff; border: 0; }
.pdelgo:hover { background: #D93D42; }
.pdelgo:disabled { opacity: .7; cursor: default; }
/* feedback */
.fhead { padding: 26px 24px 16px; background: radial-gradient(90% 140% at 0% 0%, rgba(30,107,255,.24), transparent 60%); border-bottom: 1px solid var(--line); }
.fhead h2 { margin: 0; padding-right: 36px; font-size: 21px; letter-spacing: -.02em; }
.fhead p { margin: 6px 0 0; color: var(--fg-2); font-size: 14px; }
.fbody { padding: 18px 24px 22px; display: grid; gap: 12px; }
.fkinds { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.fkind { display: grid; gap: 3px; text-align: left; padding: 12px 14px; border: 0; border-radius: 14px; background: #0B1638; color: var(--fg); font: inherit; cursor: pointer; box-shadow: inset 0 0 0 1px var(--line-2); }
.fkind b { font-size: 14.5px; } .fkind span { font-size: 12.5px; color: var(--fg-3); line-height: 1.4; }
.fkind[aria-checked="true"] { box-shadow: inset 0 0 0 2px var(--blue-hi); background: rgba(30,107,255,.12); }
.fkind.bug[aria-checked="true"] { box-shadow: inset 0 0 0 2px #F87171; background: rgba(248,113,113,.10); }
.fbody textarea { width: 100%; min-height: 130px; resize: vertical; border: 0; border-radius: 14px; padding: 12px 14px; background: #0B1638; color: var(--fg); font: 15px/1.5 var(--body); box-shadow: inset 0 0 0 1px var(--line-2); }
.fbody textarea:focus { outline: none; box-shadow: inset 0 0 0 2px var(--blue-hi); }
.fextra { display: flex; gap: 10px 16px; flex-wrap: wrap; align-items: center; font-size: 13.5px; color: var(--fg-2); }
.fshot { display: inline-flex; align-items: center; gap: 8px; cursor: pointer; color: var(--sky); }
.fshot img { width: 34px; height: 34px; object-fit: cover; border-radius: 8px; }
.fjob { margin: 0; }
.fmsg { margin: 0; min-height: 0; font-size: 13.5px; } .fmsg.err { color: var(--err); }
.fact { display: flex; gap: 8px; flex-wrap: wrap; }
.fact .btn-primary { flex: 1; }
.fok { display: grid; justify-items: center; text-align: center; gap: 8px; padding: 10px 0 4px; }
.fok-i { width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; background: rgba(34,197,94,.16); color: #5BE0A7; }
.fok-i svg { width: 28px; height: 28px; }
.fok h3 { margin: 4px 0 0; font-size: 20px; } .fok p { margin: 0; color: var(--fg-2); font-size: 14px; max-width: 40ch; }
.fok .fact { width: 100%; margin-top: 8px; }
@media (max-width: 640px) { .fbk { right: 12px; bottom: calc(12px + env(safe-area-inset-bottom)); height: 42px; padding: 0 14px 0 12px; } .fkinds { grid-template-columns: 1fr; } .pstats b { font-size: 19px; } .phead { padding: 22px 18px 16px; } .pbody, .fbody { padding: 16px 18px 18px; } .fhead { padding: 22px 18px 14px; } }
@media (prefers-reduced-motion: reduce) { .fbk { transition: none; } }
.bdlg .ebox { width: min(760px, 100%); padding: 0; gap: 0; position: relative; }
.bx { position: absolute; top: 14px; right: 14px; width: 34px; height: 34px; border-radius: 50%; border: 0; background: rgba(255,255,255,.06); color: var(--fg-2); display: grid; place-items: center; cursor: pointer; z-index: 2; }
.bx:hover { background: rgba(255,255,255,.12); color: var(--fg); }
.bx svg { width: 15px; height: 15px; }
.bhero { padding: 26px 24px 18px; display: grid; gap: 6px; background: radial-gradient(80% 120% at 0% 0%, rgba(30,107,255,.22), transparent 60%); border-bottom: 1px solid var(--line); }
.bhero h2 { margin: 0; font-size: 22px; letter-spacing: -.02em; }
.bhero p { margin: 0; color: var(--fg-2); font-size: 14px; }
.bbal { display: inline-flex; align-items: center; gap: 8px; margin-top: 6px; width: max-content; padding: 6px 12px 6px 8px; border-radius: 99px; background: rgba(255,255,255,.06); font-size: 13.5px; color: var(--fg-2); }
.bbal b { color: var(--fg); font-variant-numeric: tabular-nums; }
.bbal i { width: 18px; height: 18px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #FFE680, #F5B300 70%); box-shadow: 0 0 10px rgba(255,214,10,.35); }
.bbal .pl { padding-left: 8px; margin-left: 2px; border-left: 1px solid var(--line-2); }
.bbody { padding: 18px 24px 22px; display: grid; gap: 16px; }
.btabs { display: grid; grid-template-columns: 1fr 1fr; padding: 4px; gap: 4px; border-radius: 13px; background: #0B1638; box-shadow: inset 0 0 0 1px var(--line); }
.btabs button { height: 40px; border: 0; border-radius: 10px; background: none; color: var(--fg-2); font: 600 14.5px/1 var(--body); cursor: pointer; }
.btabs button[aria-selected="true"] { background: rgba(255,255,255,.09); color: var(--fg); box-shadow: 0 1px 2px rgba(0,0,0,.35); }
.bper { display: flex; justify-content: center; }
.bper .seg em { font-style: normal; font-size: 11.5px; font-weight: 700; color: #052A1C; background: var(--score); border-radius: 99px; padding: 1px 7px; margin-left: 6px; }
.bitems { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
.bitem { position: relative; display: flex; flex-direction: column; gap: 6px; padding: 18px 16px 16px; border-radius: 18px; background: #0B1638; box-shadow: inset 0 0 0 1px var(--line-2); }
.bitem.pop { background: linear-gradient(180deg, rgba(30,107,255,.16), rgba(30,107,255,.03) 55%), #0B1638; box-shadow: inset 0 0 0 1.5px var(--blue-hi), 0 20px 40px -24px rgba(30,107,255,.8); }
.bitem.hl { box-shadow: inset 0 0 0 2px var(--sky); }
.bitem .nm { font-weight: 650; font-size: 15px; display: flex; align-items: center; gap: 8px; }
.bitem .pr { font-size: 30px; font-weight: 750; letter-spacing: -.035em; line-height: 1.1; font-variant-numeric: tabular-nums; }
.bitem .pr small { font-size: 13.5px; font-weight: 500; letter-spacing: 0; color: var(--fg-3); margin-left: 3px; }
.bitem .bsub { margin-top: -2px; font-size: 12.5px; color: var(--fg-3); min-height: 17px; }
.bitem .cr { display: flex; align-items: center; gap: 7px; margin-top: 6px; font-size: 14px; font-weight: 600; color: var(--fg); }
.bitem .cr i { width: 14px; height: 14px; border-radius: 50%; flex: none; background: radial-gradient(circle at 35% 30%, #FFE680, #F5B300 70%); }
.bitem ul { list-style: none; margin: 4px 0 0; padding: 0; display: grid; gap: 5px; color: var(--fg-2); font-size: 13px; }
.bitem li { display: flex; gap: 7px; align-items: flex-start; }
.bitem li::before { content: ""; flex: none; width: 13px; height: 13px; margin-top: 2px; background: var(--score); -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7'/%3E%3C/svg%3E") center / contain no-repeat; mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7'/%3E%3C/svg%3E") center / contain no-repeat; }
.bitem .btn { margin-top: auto; width: 100%; height: 44px; font-size: 15px; }
.bitem .gap { flex: 1; min-height: 12px; }
.bitem .tag { position: absolute; top: -10px; left: 16px; background: var(--blue); color: #fff; font-size: 11.5px; font-weight: 650; padding: 3px 9px; border-radius: 99px; }
.bitem .mine { font-size: 11px; font-weight: 650; padding: 2px 8px; border-radius: 99px; background: rgba(34,197,94,.16); color: #5BE0A7; }
.bmsg { margin: 0; padding: 11px 14px; border-radius: 12px; background: rgba(255,214,10,.08); color: var(--hook); font-size: 14px; display: flex; gap: 10px; align-items: center; justify-content: space-between; flex-wrap: wrap; }
.bmsg.err { background: rgba(248,113,113,.1); color: var(--err); }
.bfoot { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: space-between; padding: 14px 24px 18px; border-top: 1px solid var(--line); color: var(--fg-3); font-size: 12.5px; }
.bfoot span { display: inline-flex; gap: 8px; align-items: center; }
.bfoot svg { width: 14px; height: 14px; flex: none; }
.bsecure { margin: 0; color: var(--fg-3); font-size: 12.5px; }
@media (max-width: 640px) { .bitem { padding: 16px 14px 14px; } .bitem ul { display: none; } .bitems { gap: 14px; } .bhero { padding: 22px 18px 16px; } .bbody { padding: 16px 18px 18px; } .bfoot { padding: 12px 18px 16px; } .bitem .pr { font-size: 27px; } }
.edit { margin: 28px 0 0; padding: 24px; border-radius: 22px; display: grid; grid-template-columns: 1fr auto; gap: 18px; align-items: center;
  background: linear-gradient(135deg, #1E6BFF, #3B4FD8); box-shadow: 0 30px 70px -35px rgba(30,107,255,.9); }
.edit h3 { margin: 0; font-size: 21px; letter-spacing: -.02em; }
.edit p { margin: 6px 0 0; font-size: 15px; color: rgba(255,255,255,.85); max-width: 52ch; }
.edit .ok { grid-column: 1 / -1; margin: 0; font-size: 14px; color: #fff; }

.hist { margin: 44px 0 0; }
.hist h2 { font-size: 15px; color: var(--fg-3); font-weight: 600; margin: 0 0 10px; }
.hist ul { list-style: none; margin: 0; padding: 0; border-top: 1px solid var(--line); }
.hist li { display: flex; align-items: center; gap: 12px; padding: 12px 0; border-bottom: 1px solid var(--line); font-size: 14.5px; }
.hist li .t { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.hist li .s { font-size: 12.5px; color: var(--fg-3); }
.hist li .s.done { color: var(--score); }
.hist li .s.failed { color: var(--err); }

footer { margin: 70px 0 0; padding: 26px 0 40px; border-top: 1px solid var(--line); font-size: 13px; color: var(--fg-3); }
footer .wrap { display: flex; gap: 16px; flex-wrap: wrap; }
footer a { color: var(--fg-3); }
/* conversione: prova senza accesso, contatore, offerta, attesa, invito */
.proof { display: flex; justify-content: center; align-items: center; gap: 9px; margin: 14px 0 0; font-size: 13.5px; color: var(--fg-2); }
.proof i { width: 8px; height: 8px; border-radius: 50%; background: var(--score); box-shadow: 0 0 0 4px rgba(61,220,132,.16); animation: pulse 2.4s ease-in-out infinite; }
.proof b { color: var(--fg); font-variant-numeric: tabular-nums; }
@keyframes pulse { 50% { box-shadow: 0 0 0 7px rgba(61,220,132,0); } }
.est .freeb { display: inline-flex; align-items: center; gap: 6px; margin-top: 8px; padding: 4px 10px; border-radius: 99px; background: rgba(61,220,132,.14); color: #5BE0A7; font-size: 13px; font-weight: 650; }
.est .freeb svg { width: 14px; height: 14px; }
.est .pk { grid-column: 1 / -1; margin: 0; font-size: 13.5px; color: var(--fg-2); }
.offer { grid-column: 1 / -1; position: relative; display: grid; grid-template-columns: 1fr auto; gap: 6px 16px; align-items: center; padding: 16px 18px; border-radius: 16px; text-align: left;
  background: linear-gradient(120deg, rgba(255,214,10,.16), rgba(255,159,67,.06)); box-shadow: inset 0 0 0 1.5px rgba(255,214,10,.45); }
.offer .ob { justify-self: start; padding: 2px 9px; border-radius: 99px; background: var(--hook); color: #1A1300; font-size: 12px; font-weight: 750; }
.offer h4 { margin: 0; font-size: 16px; letter-spacing: -.01em; color: var(--fg); }
.offer p { margin: 0; font-size: 13.5px; color: var(--fg-2); }
.offer .oc { font-variant-numeric: tabular-nums; color: var(--hook); font-weight: 600; }
.offer .btn { grid-column: 2; grid-row: 1 / span 4; height: 46px; white-space: nowrap; background: var(--hook); color: #1A1300; }
.offer .btn:hover { filter: brightness(1.08); }
.bbody .offer { margin: 0; }
.waitx { display: grid; gap: 12px; margin-top: 20px; }
.mailn { display: flex; gap: 10px; align-items: flex-start; margin: 18px 0 0; padding: 12px 14px; border-radius: 14px; background: rgba(30,107,255,.1); font-size: 14px; color: var(--fg-2); }
.mailn svg { width: 18px; height: 18px; flex: none; margin-top: 2px; color: var(--sky); }
.mailn b { color: var(--fg); font-weight: 600; overflow-wrap: anywhere; }
.tips { padding: 14px 16px; border-radius: 14px; background: rgba(255,255,255,.035); box-shadow: inset 0 0 0 1px var(--line); }
.tips h3 { margin: 0 0 8px; font-size: 14px; color: var(--fg); }
.tips ul { margin: 0; padding-left: 18px; display: grid; gap: 5px; font-size: 13.5px; color: var(--fg-2); }
.dcard { display: flex; gap: 14px; align-items: center; padding: 14px 16px; border-radius: 14px; text-decoration: none; background: linear-gradient(120deg, rgba(88,101,242,.26), rgba(88,101,242,.06)); box-shadow: inset 0 0 0 1px rgba(124,134,255,.4); }
.dcard svg { width: 30px; height: 30px; flex: none; color: #A5ADFF; }
.dcard div { flex: 1; display: grid; gap: 2px; }
.dcard b { font-size: 14.5px; color: var(--fg); } .dcard span { font-size: 12.5px; color: var(--fg-2); }
.dcard em { font-style: normal; flex: none; padding: 8px 12px; border-radius: 10px; background: #5865F2; color: #fff; font-size: 13px; font-weight: 650; }
.saved { display: inline-flex; align-items: center; gap: 8px; margin-top: 8px; padding: 5px 12px 5px 8px; border-radius: 99px; background: rgba(61,220,132,.12); color: #5BE0A7; font-size: 13.5px; font-weight: 600; }
.saved svg { width: 16px; height: 16px; }
.upsell { position: fixed; left: 50%; bottom: calc(80px + env(safe-area-inset-bottom)); z-index: 45; width: min(440px, calc(100% - 32px)); transform: translateX(-50%); padding: 18px 18px 16px; border-radius: 18px;
  background: #0E1B45; box-shadow: inset 0 0 0 1px rgba(76,141,255,.45), 0 30px 60px -20px #000; display: grid; gap: 8px; animation: upin .28s ease-out; }
.upsell h3 { margin: 0; padding-right: 30px; font-size: 16.5px; letter-spacing: -.01em; }
.upsell p { margin: 0; font-size: 14px; color: var(--fg-2); }
.upsell .ua { display: flex; gap: 8px; margin-top: 6px; } .upsell .ua .btn-primary { flex: 1; }
.upsell .bx { top: 10px; right: 10px; width: 30px; height: 30px; }
@keyframes upin { from { opacity: 0; transform: translate(-50%, 12px); } }
.pref { padding: 14px 16px; border-radius: 16px; background: linear-gradient(120deg, rgba(61,220,132,.13), rgba(61,220,132,.02)); box-shadow: inset 0 0 0 1px rgba(61,220,132,.32); display: grid; gap: 8px; }
.pref h3 { margin: 0; font-size: 15px; } .pref p { margin: 0; font-size: 13.5px; color: var(--fg-2); }
.pref .rl { display: flex; gap: 8px; flex-wrap: wrap; }
.pref input { flex: 1 1 200px; min-width: 0; height: 40px; border: 0; border-radius: 11px; padding: 0 12px; background: #0B1638; color: var(--fg); font: 13.5px var(--body); box-shadow: inset 0 0 0 1px var(--line-2); }
.pref small { font-size: 12px; color: var(--fg-3); }
@media (max-width: 640px) { .offer { grid-template-columns: 1fr; } .offer .btn { grid-column: 1; grid-row: auto; width: 100%; margin-top: 6px; } .dcard em { display: none; } }
@media (prefers-reduced-motion: reduce) { .proof i, .upsell { animation: none; } }
.nxbox { display: grid; gap: 14px; margin: 18px 0 22px; padding: 18px 20px; border-radius: 18px; background: linear-gradient(120deg, rgba(30,107,255,.16), rgba(30,107,255,.04)); box-shadow: inset 0 0 0 1px rgba(76,141,255,.32); }
.nx-h h3 { margin: 0; font-size: 17px; letter-spacing: -.01em; }
.nx-h p { margin: 4px 0 0; font-size: 14.5px; color: var(--fg-2); }
.nx-plan { display: flex; gap: 12px 18px; align-items: center; justify-content: space-between; flex-wrap: wrap; }
.nx-plan p { margin: 0; flex: 1 1 260px; font-size: 14.5px; color: var(--fg); }
.nx-plan .btn { height: 44px; }
.nxbox .offer { margin: 0; }
.hide { display: none !important; }

@media (max-width: 640px) {
  .hero { padding-top: 34px; }
  .ask { flex-direction: column; padding: 8px; }
  .ask .btn { width: 100%; }
  .ask input { flex: none; }
  .est { grid-template-columns: 104px 1fr; gap: 12px; }
  .est img, .est .ph { width: 104px; }
  .kinds { grid-template-columns: repeat(2, 1fr); }
  .chip { min-width: 0; flex: 1 1 40%; padding: 8px 6px; }
  .smp { font-size: 12px; }
  .how { grid-template-columns: 1fr; gap: 8px; margin-top: 34px; }
  .grid { grid-template-columns: repeat(2, 1fr); gap: 10px; }
  .clip .body { padding: 11px 11px 13px; }
  .clip h3 { font-size: 14px; }
  .clip details { display: none; }
  .edit { grid-template-columns: 1fr; padding: 20px; }
  .edlg { padding: 0; place-items: end stretch; }
  .edlg .ebox { border-radius: 22px 22px 0 0; max-height: 92dvh; }
  .edlg .kinds { grid-template-columns: repeat(2, 1fr); }
  .cacts { flex-direction: column; }
  .cacts .btn-primary { flex: none; }
  .cacts .btn-ed { width: 100%; }
  .edit .btn { width: 100%; }
  .who .mail { display: none; }
  .panel { padding: 20px; }
}
@media (prefers-reduced-motion: reduce) { .bar i, .bar i::after { transition: none; animation: none; } }
/* ---- grafica v2 (come il tool, senza l'editor): barra a sinistra, profilo in alto a destra, tema scuro e chiaro */
@font-face { font-family: "Manrope"; font-style: normal; font-display: swap; font-weight: 200 800; src: url({root}fonts/manrope.ttf) format("truetype"); }
:root { --body: "Manrope", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  --ink-0: #0A0C11; --ink-1: #12151C; --ink-2: #1A1E27; --fg: #F2F4F8; --fg-2: #A3AAB8; --fg-3: #7E8694; --blue: #2F7BFF; --blue-hi: #4A8BFF; --sky: #6CB2FF;
  --line: rgba(255,255,255,.08); --line-2: rgba(255,255,255,.12); --card: rgba(255,255,255,.045); --field: rgba(255,255,255,.05); --pop: #13161D;
  --glass: rgba(255,255,255,.055); --gline: rgba(255,255,255,.11); --side: rgba(19,22,30,.62); --fg-rgb: 255,255,255; --amb: rgba(31,107,255,.26); color-scheme: dark; }
:root[data-theme="light"] { --ink-0: #E6EAF2; --ink-1: #F4F6FA; --ink-2: #FFFFFF; --fg: #111318; --fg-2: #5E6675; --fg-3: #5B6372; --blue: #1F6BFF; --blue-hi: #3B82F6; --sky: #1F6BFF;
  --line: rgba(17,19,24,.08); --line-2: rgba(17,19,24,.12); --card: rgba(255,255,255,.62); --field: #FFFFFF; --pop: #FFFFFF; --glass: rgba(255,255,255,.6); --gline: rgba(17,19,24,.09);
  --side: rgba(255,255,255,.58); --fg-rgb: 17,19,24; --amb: rgba(31,107,255,.16); --score: #16A34A; --hook: #B26A00; --err: #D4342C; color-scheme: light; }
body { font-family: var(--body); background: var(--ink-0); }
body::before { background: radial-gradient(55% 45% at 30% -10%, var(--amb), transparent 70%), radial-gradient(40% 40% at 100% 0%, rgba(110,130,190,.12), transparent 70%); }
.grow { flex: 1; }
.app { display: grid; grid-template-columns: 248px minmax(0, 1fr); gap: 12px; min-height: 100vh; padding: 12px; }
.sb { position: sticky; top: 12px; height: calc(100vh - 24px); display: flex; flex-direction: column; gap: 8px; padding: 18px 14px 14px; border-radius: 20px; overflow: auto; scrollbar-width: none;
  background: linear-gradient(180deg, rgba(31,107,255,.14), rgba(31,107,255,0) 38%), var(--side); border: 1px solid var(--gline); backdrop-filter: blur(28px) saturate(1.4); -webkit-backdrop-filter: blur(28px) saturate(1.4); box-shadow: inset 0 1px 0 rgba(var(--fg-rgb),.06); }
nf-logo:not(:defined) { display: inline-block; flex: none; width: 26px; height: 26px; }
.tb-brand nf-logo:not(:defined) { width: 24px; height: 24px; }
.sb-brand { display: flex; align-items: center; gap: 9px; padding: 2px 6px 14px; font-weight: 700; font-size: 15px; letter-spacing: -.01em; text-decoration: none; color: var(--fg); }
.sb-brand em, .tb-brand em { font-style: normal; font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 99px; background: rgba(var(--fg-rgb),.1); color: var(--fg-2); }
.sb-nav { display: grid; gap: 4px; }
.nv { display: flex; align-items: center; gap: 12px; height: 40px; padding: 0 12px; border: 0; border-radius: 12px; background: none; color: var(--fg-2); font: 500 14.5px var(--body); cursor: pointer; text-align: left; }
.nv svg { width: 17px; height: 17px; flex: none; }
.nv span { flex: 1; }
.nv em { font-style: normal; font-size: 12px; color: var(--fg-3); font-variant-numeric: tabular-nums; }
.nv:hover { background: rgba(var(--fg-rgb),.05); color: var(--fg); }
.nv.on { background: rgba(var(--fg-rgb),.1); color: var(--fg); font-weight: 700; }
.sb-cred { display: grid; gap: 8px; padding: 14px; border-radius: 16px; background: rgba(31,107,255,.1); border: 1px solid rgba(76,141,255,.35); }
.sb-cred .r { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 13px; color: var(--fg-2); font-variant-numeric: tabular-nums; }
.sb-cred .r b { color: var(--fg); font-size: 14px; }
.sb-cred small { font-size: 12px; color: var(--fg-3); }
.bar2 { height: 4px; border-radius: 2px; background: rgba(var(--fg-rgb),.12); overflow: hidden; }
.bar2 i { display: block; height: 100%; border-radius: 2px; background: var(--blue); }
.sb-cred .btn { width: 100%; height: 36px; }
.sb-keep { display: grid; gap: 6px; padding: 14px; border-radius: 16px; background: rgba(var(--fg-rgb),.04); border: 1px solid var(--line); }
.sb-keep b { display: flex; align-items: center; gap: 8px; font-size: 13.5px; }
.sb-keep b svg { width: 15px; height: 15px; color: var(--fg-2); flex: none; }
.sb-keep p { margin: 0; font-size: 12.5px; line-height: 1.45; color: var(--fg-2); }
.sb-keep .btn { width: 100%; margin-top: 6px; height: 36px; }
.sb-legal { display: flex; align-items: center; gap: 9px; padding: 4px 6px 0; font-size: 11.5px; }
.sb-legal a { color: var(--fg-3); text-decoration: none; }
.sb-legal a:hover { color: var(--fg); }
.sb-legal .langs { margin-left: auto; }
.sb-wd { padding: 0 6px; font-size: 11.5px; color: var(--fg-2); text-decoration: none; }   /* recedere dal contratto: la legge lo vuole ben visibile */
.sb-wd:hover { color: var(--fg); }
.langs { background: rgba(var(--fg-rgb),.06); }
.lang.on { background: rgba(var(--fg-rgb),.12); }
.top { position: fixed; top: 22px; right: 28px; z-index: 40; display: flex; align-items: center; gap: 10px; background: none; border-bottom: 0; backdrop-filter: none; -webkit-backdrop-filter: none; }
.tb-brand { display: none; }
.mn { min-width: 0; padding: 40px 28px 64px; }
.view { width: min(1120px, 100%); margin: 0 auto; }
.vh { margin: 6px 0 22px; }
.vh h2 { margin: 0; font-size: 26px; letter-spacing: -.03em; }
.vh p { margin: 6px 0 0; font-size: 14px; color: var(--fg-2); max-width: 64ch; }
.vh .yt-no, .pl-sh .yt-no { color: var(--fg); }
/* profilo in alto a destra: anello dei crediti, menu al passaggio del mouse (al tocco sul telefono) */
.who { position: relative; display: inline-flex; }
.avbtn { position: relative; width: 42px; height: 42px; background: linear-gradient(140deg, #4C8DFF, #1E6BFF); box-shadow: none; }
.avbtn .ring { position: absolute; inset: -4px; width: 50px; height: 50px; transform: rotate(-90deg); pointer-events: none; }
.avbtn .ring circle { fill: none; stroke: rgba(var(--fg-rgb),.14); stroke-width: 2.5; }
.avbtn .ring #ringv { stroke: var(--blue); stroke-linecap: round; transition: stroke-dasharray .6s; }
.avbtn .avatar { border-radius: 50%; }
.pm { position: absolute; right: 0; top: calc(100% + 12px); width: 290px; padding: 8px; border-radius: 18px; background: var(--pop); border: 1px solid var(--gline); box-shadow: 0 24px 50px -10px rgba(0,0,0,.45);
  display: none; gap: 2px; z-index: 45; color: var(--fg); }
.pm::before { content: ""; position: absolute; left: 0; right: 0; top: -14px; height: 14px; }
.pm.open { display: grid; }
@media (hover: hover) and (min-width: 760px) { .who:hover .pm { display: grid; } }
.pm-h { display: grid; gap: 1px; padding: 8px 10px 10px; }
.pm-h b { font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pm-h span { font-size: 12px; color: var(--fg-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pm-cr { display: flex; align-items: center; gap: 8px; margin: 0 2px 6px; padding: 10px; border-radius: 12px; background: rgba(var(--fg-rgb),.05); font-size: 12px; color: var(--fg-3); }
.pm-cr .cred { height: 26px; cursor: pointer; }
.pm-cr .link { margin-left: auto; font-size: 12.5px; color: var(--sky); text-decoration: none; font-weight: 700; }
.pm [role=menuitem] { display: flex; align-items: center; gap: 10px; width: 100%; height: 38px; padding: 0 10px; border: 0; border-radius: 10px; background: none; color: var(--fg); font: 500 13.5px var(--body); text-decoration: none; cursor: pointer; text-align: left; }
.pm [role=menuitem]:hover, .pm [role=menuitem]:focus-visible { background: rgba(var(--fg-rgb),.07); }
.pm svg { width: 16px; height: 16px; flex: none; color: var(--fg-2); }
.pm-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; height: 40px; padding: 0 6px 0 10px; font-size: 13.5px; }
.pm-row > span:first-child { display: flex; align-items: center; gap: 10px; }
.seg2 { display: inline-flex; padding: 2px; border-radius: 9px; background: rgba(var(--fg-rgb),.07); }
.seg2 button { border: 0; background: none; color: var(--fg-2); font: 600 12px var(--body); padding: 5px 10px; border-radius: 7px; cursor: pointer; }
.seg2 button.on { background: var(--ink-2); color: var(--fg); box-shadow: 0 1px 3px rgba(0,0,0,.2); }
.pm-legal { display: flex; gap: 14px; padding: 8px 10px 4px; margin-top: 4px; border-top: 1px solid var(--line); font-size: 11.5px; }
.pm-legal a { color: var(--fg-3); text-decoration: none; }
/* Privacy, Termini e Cookie in fondo alla pagina: solo sul telefono, dove la barra laterale non c'è */
.mn-legal { display: none; }
/* Home: Clip veloci */
.hero { padding: 36px 0 0; }
.hero h1 { max-width: none; font-size: 26px; line-height: 1.15; font-weight: 700; letter-spacing: -.025em; background: none; color: var(--fg); -webkit-text-fill-color: currentColor; padding: 0; }
.hero .sub { margin-top: 8px; font-size: 14.5px; }
.ask { max-width: 720px; margin: 26px auto 0; padding: 6px 6px 6px 18px; border-radius: 999px; align-items: center; background: var(--glass); border: 1px solid var(--gline); box-shadow: 0 30px 60px -40px rgba(31,107,255,.65); backdrop-filter: blur(20px); -webkit-backdrop-filter: blur(20px); }
.ask:focus-within { border-color: rgba(76,141,255,.6); }
.ask-i { width: 18px; height: 18px; flex: none; color: var(--fg-3); }
.ask input { height: 46px; padding: 0 8px; border-radius: 0; background: none; }
.ask input:focus { box-shadow: none; }
.ask .btn { height: 46px; padding: 0 22px; border-radius: 999px; }
.btn { font-family: var(--body); border-radius: 12px; }
.btn-primary { background: var(--blue); }
.btn-ghost { background: rgba(var(--fg-rgb),.06); }
.btn-ghost:hover { background: rgba(var(--fg-rgb),.1); }
.est, .panel, .edlg .ebox, .bdlg .ebox { background: var(--pop); box-shadow: inset 0 0 0 1px var(--gline), 0 30px 70px -36px rgba(0,0,0,.6); }
.est { max-width: 720px; }
.kind, .chip, .seg, .btabs, .trim button, .fkind, .pref input, .edlg input.q, .set input.q, .fbody textarea { background: var(--field); }
.kind[aria-checked="true"], .chip[aria-checked="true"] { background: rgba(31,107,255,.14); }
.chip .smp { color: #fff; }
.chip .smp.hbox { color: #111; }
.chip { background: #1B2233; }
:root[data-theme="light"] .chip { background: #2A3245; color: #fff; }
:root[data-theme="light"] .chip small { color: rgba(255,255,255,.7); }
.stp li i { background: rgba(var(--fg-rgb),.08); }
.pstats div, .prep li { background: var(--field); }
.plinks a { background: rgba(var(--fg-rgb),.04); }
.edlg { background: rgba(6,8,12,.55); }
:root[data-theme="light"] .edlg { background: rgba(230,234,242,.6); }
.edlg .foot { background: var(--pop); }
.cred { background: rgba(var(--fg-rgb),.06); }
/* Recenti e Progetti: schede delle live con la scadenza */
.hist { margin-top: 52px; }
.hist h2 { text-align: center; font-size: 15px; color: var(--fg); font-weight: 700; margin: 0 0 16px; }
.hist h2 em { font-style: normal; font-weight: 500; color: var(--fg-3); margin-left: 6px; }
.jgrid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 22px 18px; }
.hist .jgrid { max-width: 840px; margin: 0 auto; }
.jcard { display: grid; gap: 8px; text-decoration: none; color: inherit; text-align: center; border-radius: 16px; }
.jthumb { position: relative; aspect-ratio: 16 / 9; border-radius: 14px; overflow: hidden; background: linear-gradient(160deg, #1B2A4A, #2B1B4A); box-shadow: inset 0 0 0 1px var(--line-2); transition: transform .18s, box-shadow .18s; }
.jthumb img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
a.jcard:hover .jthumb { transform: translateY(-2px); box-shadow: 0 14px 30px -12px rgba(0,0,0,.55), inset 0 0 0 1px rgba(140,194,255,.35); }
.jthumb em { position: absolute; padding: 4px 8px; border-radius: 8px; background: rgba(5,10,28,.78); color: #fff; font: 700 11.5px/1.2 var(--body); font-style: normal; backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
.jthumb .exp { top: 8px; right: 8px; }
.jthumb .exp.soon { color: #FFD60A; }
.jthumb .jst { left: 8px; bottom: 8px; color: var(--sky); }
.jthumb .jst.failed, .jthumb .jst.cancelled { color: #FCA5A5; }
.jcard b { font-size: 14px; line-height: 1.3; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.jcard .m { font-size: 12px; color: var(--fg-3); }
#plist .jcard { text-align: left; }
.pempty2 { display: grid; justify-items: center; gap: 12px; padding: 50px 20px; text-align: center; color: var(--fg-2); border-radius: 18px; border: 1px dashed var(--line-2); }
/* analisi in corso */
.panel { max-width: 680px; margin: 20px auto 0; padding: 20px; border-radius: 22px; }
.rh { display: flex; gap: 14px; align-items: center; }
.rh img { width: 132px; aspect-ratio: 16 / 9; object-fit: cover; border-radius: 10px; flex: none; background: var(--ink-2); }
.rh small { display: block; font-size: 11.5px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; color: var(--sky); }
.rh h2 { margin: 2px 0 0; font-size: 18px; line-height: 1.3; overflow-wrap: anywhere; }
.steps2 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-top: 18px; }
.steps2 > div { display: grid; gap: 7px; font-size: 12.5px; color: var(--fg-3); }
.steps2 i { position: relative; display: block; height: 4px; border-radius: 2px; background: rgba(var(--fg-rgb),.1); overflow: hidden; }
.steps2 .ok i { background: var(--score); }
.steps2 .on i::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, var(--blue), transparent); animation: shine 1.4s infinite; }
.steps2 .on { color: var(--fg); font-weight: 600; }
.steps2 .ok { color: var(--fg-2); }
.steps2 em { font-style: normal; color: var(--fg-3); font-weight: 500; }
.panel .stage { margin-top: 14px; align-items: center; }
/* clip pronte */
.dh { display: flex; align-items: center; gap: 12px 16px; flex-wrap: wrap; margin: 4px 0 18px; padding-right: 64px; }
.crumb { display: flex; align-items: center; gap: 8px; min-width: 0; flex: 1 1 320px; font-size: 22px; font-weight: 700; letter-spacing: -.025em; }
.crumb button { padding: 0; border: 0; background: none; color: var(--fg-3); font: inherit; cursor: pointer; }
.crumb button:hover { color: var(--fg); }
.crumb svg { width: 16px; height: 16px; color: var(--fg-3); flex: none; }
.crumb .t { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dh .acts { display: flex; gap: 8px; }
.dh .btn { height: 40px; border-radius: 999px; }
.dh .btn svg { width: 16px; height: 16px; }
.lcard { display: flex; align-items: center; gap: 14px; margin-bottom: 18px; padding: 12px 16px; border-radius: 16px; background: var(--card); border: 1px solid var(--gline); }
.lcard img, .lcard .ph { width: 96px; aspect-ratio: 16 / 9; border-radius: 8px; object-fit: cover; flex: none; background: linear-gradient(160deg, #1B2A4A, #2B1B4A); }
.lcard .x { flex: 1; min-width: 0; display: grid; gap: 2px; }
.lcard b { font-size: 14.5px; }
.lcard small { font-size: 12.5px; color: var(--fg-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.lcard .exp { display: inline-flex; align-items: center; gap: 6px; flex: none; font-size: 12.5px; font-weight: 600; color: #E8B931; }
.lcard .exp svg { width: 14px; height: 14px; }
.cnt { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin: 6px 0 12px; font-size: 12.5px; color: var(--fg-3); }
.cnt b { font-size: 14px; color: var(--fg); }
.cg-grid { grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); }
.saved { margin: 0 0 14px; }
.edit { background: linear-gradient(135deg, #1E6BFF, #3B4FD8); color: #fff; }
/* Preset */
.scard { padding: 20px; border-radius: 20px; background: var(--card); border: 1px solid var(--gline); max-width: 820px; }
.scard .set { border-top: 0; padding-top: 0; }
/* Crediti e piani: prezzi veri dal catalogo, ore di live al costo del web, un colore per piano */
.t-g { --pc: #4BE3A3; --pg: linear-gradient(135deg, #9AF7D1, #2AD49A 55%, #12B5A6); --pt: rgba(52,211,153,.14); --pb: rgba(52,211,153,.34); --pgl: rgba(16,185,129,.55); --pf: linear-gradient(90deg, #6BF0B8, #22CC90); --pft: #052E1F; }
.t-b { --pc: #6CB2FF; --pg: linear-gradient(135deg, #8CC4FF, #3D86FF 55%, #2FD3FF); --pt: rgba(74,139,255,.18); --pb: rgba(74,139,255,.4); --pgl: rgba(47,123,255,.7); --pf: linear-gradient(90deg, #4A8BFF, #1F6BFF); --pft: #fff; }
.t-v { --pc: #C7A2FF; --pg: linear-gradient(135deg, #DCC2FF, #A57BFF 50%, #F27BC9); --pt: rgba(155,107,255,.17); --pb: rgba(155,107,255,.4); --pgl: rgba(139,92,246,.6); --pf: linear-gradient(90deg, #A47BFF, #E05AA6); --pft: #fff; }
:root[data-theme="light"] .t-g { --pc: #0C9F6A; --pg: linear-gradient(135deg, #12B981, #047857); --pt: rgba(16,185,129,.1); --pb: rgba(16,185,129,.45); --pgl: rgba(16,185,129,.35); }
:root[data-theme="light"] .t-b { --pc: #1F6BFF; --pg: linear-gradient(135deg, #3B82F6, #1F4FD8); --pt: rgba(31,107,255,.08); --pb: rgba(31,107,255,.42); --pgl: rgba(31,107,255,.35); }
:root[data-theme="light"] .t-v { --pc: #7C4DFF; --pg: linear-gradient(135deg, #8B5CF6, #DB2777); --pt: rgba(139,92,246,.1); --pb: rgba(139,92,246,.45); --pgl: rgba(139,92,246,.35); }
.pl { display: grid; gap: 22px; padding-right: 64px; }
.pl .vh { margin-bottom: 0; }
.pl-me { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; padding: 16px 18px; border-radius: 16px; background: var(--card); border: 1px solid var(--gline); }
.pl-me-l { flex: 1; min-width: 200px; display: grid; gap: 3px; }
.pl-me-l > span { font-size: 12px; color: var(--fg-2); }
.pl-me-l > b { font-size: 17px; }
.pl-me-l > small { font-size: 12px; color: var(--fg-3); }
.pl-me-r { flex: 1; min-width: 220px; display: grid; gap: 8px; }
.pl-me-row { display: flex; justify-content: space-between; gap: 10px; font-size: 12.5px; color: var(--fg-3); }
.pl-me-row b { font-size: 13px; color: var(--fg); }
.pl-me-bar { height: 5px; border-radius: 3px; background: rgba(var(--fg-rgb),.12); overflow: hidden; }
.pl-me-bar i { display: block; height: 100%; border-radius: 3px; background: var(--pf, var(--blue)); }
.pl-sh { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: -8px; scroll-margin-top: 78px; }
.pl-sh h3 { margin: 0; font-size: 15px; }
.pl-sh p { margin: 4px 0 0; font-size: 12.5px; color: var(--fg-2); }
.pl-per { display: flex; padding: 3px; border-radius: 19px; background: rgba(var(--fg-rgb),.05); border: 1px solid var(--gline); }
.pl-per button { display: flex; align-items: center; gap: 6px; height: 30px; padding: 0 14px; border: 0; border-radius: 15px; background: none; color: var(--fg-2); font: 600 12.5px var(--body); cursor: pointer; }
.pl-per button.on { background: rgba(var(--fg-rgb),.12); color: var(--fg); }
:root[data-theme="light"] .pl-per button.on { background: #fff; box-shadow: inset 0 0 0 1px rgba(17,19,24,.1); }
.pl-per em, .pl-ptag em, .pl-price em, .pl-sh em.pl-tag { display: inline-flex; align-items: center; height: 18px; padding: 0 7px; border-radius: 9px; background: rgba(61,201,120,.16); color: #3DC978; font: 800 10.5px var(--body); font-style: normal; white-space: nowrap; }
.pl-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
.pl-card { position: relative; display: flex; flex-direction: column; gap: 14px; padding: 22px 20px 20px; border-radius: 20px; border: 1.5px solid transparent;
  background: radial-gradient(130% 70% at 50% 0%, var(--pt, transparent), transparent 75%) padding-box, linear-gradient(var(--card), var(--card)) padding-box, linear-gradient(var(--ink-1), var(--ink-1)) padding-box, linear-gradient(var(--pb, var(--gline)), var(--pb, var(--gline))) border-box; }
.pl-card.hl { background: radial-gradient(130% 70% at 50% 0%, var(--pt, transparent), transparent 75%) padding-box, radial-gradient(130% 70% at 50% 0%, var(--pt, transparent), transparent 75%) padding-box, linear-gradient(var(--card), var(--card)) padding-box, linear-gradient(var(--ink-1), var(--ink-1)) padding-box, var(--pg) border-box;
  box-shadow: 0 24px 60px -24px var(--pgl, rgba(47,123,255,.7)); }
.pl-top { display: flex; align-items: center; gap: 8px; min-height: 22px; }
.pl-name { font-size: 15px; font-weight: 700; }
.pl-badge { display: inline-flex; align-items: center; height: 20px; padding: 0 8px; border-radius: 10px; background: rgba(var(--fg-rgb),.1); font-size: 10.5px; font-weight: 700; white-space: nowrap; }
.pl-badge.main { background: var(--pf, var(--blue)); color: var(--pft, #fff); }
.pl-hrs { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
.pl-hrs b { font-size: 34px; font-weight: 800; letter-spacing: -.04em; line-height: 1; white-space: nowrap; background: var(--pg, linear-gradient(var(--fg), var(--fg))); -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; }
.pl-hrs span { font-size: 13px; font-weight: 600; color: var(--fg-2); }
.pl-crl { margin-top: 6px; font-size: 12px; color: var(--fg-3); }
.pl-div { display: block; height: 1px; background: var(--gline); }
.pl-price { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.pl-price b { font-size: 22px; font-weight: 700; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
.pl-price span, .pl-price s { font-size: 12.5px; color: var(--fg-3); }
.pl-bill { margin-top: 4px; min-height: 15px; font-size: 11.5px; color: var(--fg-3); }
.pl-perks { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; flex: 1; align-content: start; }
.pl-perks li { display: flex; align-items: flex-start; gap: 8px; font-size: 12.5px; line-height: 1.4; color: var(--fg-2); }
.pl-perks svg { width: 13px; height: 13px; flex: none; margin-top: 2px; color: var(--pc, var(--blue)); }
.pl-btn { height: 42px; border: 1px solid var(--pb, var(--gline)); border-radius: 21px; background: var(--pt, rgba(var(--fg-rgb),.08)); color: var(--fg); font: 700 13.5px var(--body); cursor: pointer; }
.pl-btn:hover:not(:disabled) { filter: brightness(1.12); }
.pl-btn.main { background: var(--pf, var(--blue)); border-color: transparent; color: var(--pft, #fff); box-shadow: 0 12px 28px -12px var(--pgl, transparent); }
.pl-btn.mine { background: transparent; color: var(--fg-3); cursor: default; }
.pl-btn:disabled:not(.mine) { opacity: .55; cursor: default; }
.pl-pgrid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
.pl-pack { display: flex; flex-direction: column; gap: 6px; padding: 16px; border-radius: 16px; background: var(--card); border: 1px solid var(--gline); color: var(--fg); font-family: var(--body); text-align: left; cursor: pointer; transition: border-color .15s; }
.pl-pack:hover:not(:disabled) { border-color: var(--blue); }
.pl-pack:disabled { opacity: .55; cursor: default; }
.pl-ptag { display: flex; align-items: center; min-height: 18px; }
.pl-phrs { display: flex; align-items: baseline; gap: 6px; flex-wrap: wrap; }
.pl-phrs b { font-size: 20px; font-weight: 800; letter-spacing: -.03em; white-space: nowrap; }
.pl-phrs span { font-size: 12px; font-weight: 600; color: var(--fg-2); }
.pl-pcr { font-size: 12px; color: var(--fg-3); }
.pl-pfoot { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; margin-top: 6px; }
.pl-pfoot b { font-size: 16px; font-variant-numeric: tabular-nums; }
.pl-pfoot small { font-size: 11.5px; color: var(--fg-3); }
.pl-foot { display: flex; align-items: center; gap: 8px 18px; flex-wrap: wrap; font-size: 11.5px; color: var(--fg-3); }
.pl-foot > span { display: inline-flex; align-items: center; gap: 6px; }
.pl-foot svg { width: 12px; height: 12px; }
.pl-foot .link { margin-left: auto; font-size: 12.5px; }
.pl .offer { margin: 0; }
.pl-sh h3 { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.pl .bguar { margin: 0; }
/* pagamento dentro la pagina: il modulo di Stripe sta in paga.html (stesso sito), in un riquadro */
.co-bg { position: fixed; inset: 0; z-index: 95; display: flex; align-items: center; justify-content: center; padding: 20px; background: rgba(6,8,12,.55); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); }
.co-bg.out { opacity: 0; transition: opacity .16s ease; }
.co-sheet { position: relative; width: min(860px, 100%); height: min(720px, 100%); border-radius: 22px; border: 1px solid var(--gline); background: var(--pop); box-shadow: 0 30px 80px rgba(0,0,0,.45); overflow: hidden; }
.co-frame { width: 100%; height: 100%; border: 0; display: block; background: transparent; }
.co-wait { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; padding: 30px; text-align: center; background: var(--pop); color: var(--fg-2); font-size: 13.5px; }
.co-wait b { color: var(--fg); font-size: 15px; }
.co-wait .spin { width: 28px; height: 28px; }
/* il lettore delle clip resta scuro anche nel tema chiaro */
.cg-modal-bg { --fg: #F2F4F8; --fg-2: #A3AAB8; --fg-3: #7E8694; --line: rgba(255,255,255,.08); --line-2: rgba(255,255,255,.12); --fg-rgb: 255,255,255; color: var(--fg); }
.cg-pfbox { background: rgba(255,255,255,.05); }
.tabbar { display: none; }
@media (max-width: 1100px) { .app { grid-template-columns: 220px minmax(0, 1fr); } .mn { padding: 40px 18px 60px; } }
/* telefono: barra in basso, testata in vetro, fogli dal basso */
@media (max-width: 759px) {
  .app { display: block; padding: 0; }
  .sb { display: none; }
  .mn-legal { display: flex; flex-wrap: wrap; justify-content: center; gap: 0 4px; margin-top: 40px; font-size: 13px; }
  .mn-legal a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 10px; color: var(--fg-3); text-decoration: none; }
  .mn-legal a:last-child { color: var(--fg-2); }
  .top { left: 12px; right: 12px; top: calc(8px + env(safe-area-inset-top)); height: 54px; padding: 0 7px 0 14px; border-radius: 999px; background: var(--side); border: 1px solid var(--gline); backdrop-filter: blur(24px) saturate(1.4); -webkit-backdrop-filter: blur(24px) saturate(1.4); }
  .tb-brand { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 15px; text-decoration: none; color: var(--fg); }
  .avbtn { width: 38px; height: 38px; }
  .avbtn .ring { inset: -4px; width: 46px; height: 46px; }
  .pm { position: fixed; top: calc(70px + env(safe-area-inset-top)); right: 12px; width: min(310px, calc(100vw - 24px)); }
  .mn { padding: calc(84px + env(safe-area-inset-top)) 16px calc(112px + env(safe-area-inset-bottom)); }
  .tabbar { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; position: fixed; left: 12px; right: 12px; bottom: calc(12px + env(safe-area-inset-bottom)); z-index: 40; padding: 6px; border-radius: 22px;
    background: var(--side); border: 1px solid var(--gline); backdrop-filter: blur(24px) saturate(1.4); -webkit-backdrop-filter: blur(24px) saturate(1.4); box-shadow: 0 18px 40px -16px rgba(0,0,0,.5); }
  .tabbar button { height: 50px; display: grid; place-items: center; align-content: center; gap: 3px; border: 0; border-radius: 16px; background: none; color: var(--fg-3); font: 600 11px var(--body); cursor: pointer; }
  .tabbar svg { width: 20px; height: 20px; }
  .tabbar button.on { color: var(--fg); background: rgba(var(--fg-rgb),.08); }
  .hero { padding-top: 6px; text-align: left; }
  .hero h1 { font-size: 28px; }
  .hero .sub { margin-left: 0; }
  .plats { justify-content: flex-start; }
  .proof { justify-content: flex-start; }
  .ask { flex-direction: row; flex-wrap: wrap; gap: 8px; padding: 8px 8px 8px 16px; border-radius: 22px; }
  .ask input { flex: 1 1 calc(100% - 34px); min-width: 0; }
  .ask .btn { width: 100%; height: 48px; }
  .hint { text-align: left; }
  .hist { margin-top: 36px; }
  .hist h2 { text-align: left; }
  .jgrid { grid-template-columns: 1fr 1fr; gap: 16px 12px; }
  .jcard { text-align: left; }
  .vh h2 { font-size: 24px; }
  .dh { padding-right: 0; }
  .crumb { flex-basis: 100%; font-size: 19px; }
  .dh .acts { width: 100%; }
  .dh .acts .btn { flex: 1; }
  .lcard { flex-wrap: wrap; }
  .lcard .exp { width: 100%; }
  .steps2 { grid-template-columns: 1fr 1fr; }
  .cg-grid { grid-template-columns: 1fr 1fr; gap: 18px 12px; }
  .pm .langs { display: inline-flex !important; }
  .rh img { width: 104px; }
  .pl { padding-right: 0; }
  .pl-grid, .pl-pgrid { grid-template-columns: 1fr; }
  .co-bg { padding: 0; align-items: flex-end; }
  .co-sheet { width: 100%; height: 92dvh; border-radius: 24px 24px 0 0; }
  .upsell { bottom: calc(96px + env(safe-area-inset-bottom)); }
}
@media (prefers-reduced-motion: reduce) { .steps2 .on i::after, .avbtn .ring #ringv { animation: none; transition: none; } }

/* come il mockup: Accedi + Registrati, lo stile dentro la barra del link, riga del prezzo sotto */
.ask { position: relative; }
.lin { height: 38px; padding: 0 12px; border: 0; border-radius: 999px; background: none; color: var(--fg); font: 700 13.5px var(--body); cursor: pointer; }
.lin:hover { background: rgba(var(--fg-rgb),.07); }
.top .btn-sm { height: 38px; padding: 0 16px; border-radius: 999px; }
.sty { display: inline-flex; align-items: center; gap: 8px; flex: none; height: 46px; padding: 0 12px; margin-right: 2px; border: 0; border-left: 1px solid var(--line-2); background: none; color: var(--fg); font: 700 13.5px var(--body); cursor: pointer; white-space: nowrap; }
.sty > svg { width: 14px; height: 14px; color: var(--fg-3); }
.sty-s { position: relative; width: 18px; height: 26px; flex: none; border-radius: 5px; background: linear-gradient(160deg, #3A4A6E, #151B2B); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); overflow: hidden; }
.sty-s::after { content: ""; position: absolute; left: 3px; right: 3px; bottom: 6px; height: 3px; border-radius: 2px; background: var(--c, #FFD60A); }
.stym { position: absolute; right: 150px; top: calc(100% + 8px); z-index: 25; width: 310px; padding: 8px; border-radius: 16px; background: var(--pop); border: 1px solid var(--gline); box-shadow: 0 24px 50px -12px rgba(0,0,0,.45); display: none; gap: 2px; text-align: left; }
.stym.open { display: grid; }
.stym-h { padding: 6px 10px; font-size: 12px; font-weight: 700; color: var(--fg-3); }
.stym button { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 42px; padding: 6px 10px; border: 0; border-radius: 10px; background: none; color: var(--fg); font: 600 13.5px var(--body); cursor: pointer; text-align: left; }
.stym button:hover, .stym button:focus-visible { background: rgba(var(--fg-rgb),.07); }
.stym button > span:nth-child(2) { flex: 1; }
.stym button svg { width: 15px; height: 15px; flex: none; color: var(--blue); }
.stym-p { display: inline-flex; align-items: center; justify-content: center; width: 116px; height: 30px; flex: none; border-radius: 8px; background: #1B2233; }
.stym [data-all] { margin-top: 4px; border-top: 1px solid var(--line); border-radius: 0 0 10px 10px; color: var(--fg-2); }
.hero .plats, .hero .proof { display: none !important; }
@media (max-width: 759px) {
  .ask .sty { flex: 1 1 calc(50% - 4px); justify-content: center; height: 48px; margin: 0; border-left: 0; border-radius: 999px; background: rgba(var(--fg-rgb),.08); }
  .ask .btn { flex: 1 1 calc(50% - 4px); width: auto; }
  .stym { left: 0; right: auto; width: min(340px, calc(100vw - 32px)); }
  .top .lin { padding: 0 10px; }
  .hero h1 { margin-left: 0; margin-right: 0; }
  #v-home:has(> #hist.hide) > .hero:not(.hide) { min-height: calc(100dvh - 210px - env(safe-area-inset-top) - env(safe-area-inset-bottom)); display: flex; flex-direction: column; justify-content: center; }
}
/* stile delle clip: automatico o il mio, a schede 9:16 disegnate */
.ask { z-index: 30; } /* il menu dello stile sopra le live recenti */
.sty-s.auto { display: grid; place-items: center; border-radius: 50%; width: 22px; height: 22px; background: linear-gradient(140deg, #4C8DFF, #8B5CF6); color: #fff; box-shadow: none; }
.sty-s.auto::after { display: none; }
.sty-s.auto svg { width: 12px; height: 12px; }
#styl { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.stym { width: 344px; padding: 14px; gap: 12px; }
.stym-h { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 0 2px; font-size: 14px; color: var(--fg); }
.stym .stym-m { width: auto; min-height: 0; padding: 4px 6px; margin: -4px -6px; border: 0; border-radius: 8px; font: 600 13px var(--body); color: var(--fg-2); }
.stym .stc-b svg { width: 11px; height: 11px; color: inherit; }
.stym .stc.new .stc-t > i svg { width: 18px; height: 18px; color: inherit; }
.stym .stym-m:hover { color: var(--fg); background: none; }
.stym-f { margin: 0; padding: 10px 2px 0; border-top: 1px solid var(--line); font-size: 12.5px; line-height: 1.45; color: var(--fg-3); }
.stc-row { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
.stym .stc, .stc { display: grid; gap: 7px; width: auto; min-height: 0; padding: 0; border: 0; background: none; color: var(--fg-2); font: 700 13px var(--body); text-align: center; cursor: pointer; }
.stym .stc:hover, .stym .stc:focus-visible { background: none; }
.stc[aria-checked="true"] { color: var(--fg); }
.stc:focus-visible { outline: none; }
.stc:focus-visible .stc-t { box-shadow: 0 0 0 2px var(--sky); }
.stc-t { position: relative; display: block; aspect-ratio: 9 / 16; border-radius: 12px; overflow: hidden; transition: transform .15s, box-shadow .15s;
  background: radial-gradient(circle at 26% 16%, rgba(255,79,216,.45), transparent 32%), radial-gradient(circle at 78% 30%, rgba(76,141,255,.55), transparent 38%), radial-gradient(circle at 50% 70%, rgba(139,92,246,.35), transparent 45%), linear-gradient(180deg, #0B1230 0%, #191451 58%, #0A0F24 100%);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.12); }
.stc-t::before { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 40%; background: linear-gradient(180deg, #202A5C, #0A0F24); clip-path: polygon(0 34%, 16% 14%, 32% 30%, 52% 0, 70% 24%, 86% 8%, 100% 26%, 100% 100%, 0 100%); }
.stc:hover .stc-t { transform: translateY(-2px); }
.stc[aria-checked="true"] .stc-t { box-shadow: 0 0 0 2px var(--blue), 0 8px 24px -10px rgba(31,107,255,.8); }
.stc-h, .stc-s { position: absolute; left: 4px; right: 4px; z-index: 1; text-align: center; line-height: 1.25; }
.stc-h { top: 20%; } .stc-s { top: 60%; }
.stc-t .smp { font-size: 9px; white-space: normal; }
.stc-t .smp.box, .stc-t .smp.hbox { padding: 1px 4px; border-radius: 4px; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.stc-b { position: absolute; top: 6px; left: 6px; z-index: 1; display: grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: linear-gradient(140deg, #4C8DFF, #8B5CF6); color: #fff; font-style: normal; }
.stc-b svg { width: 11px; height: 11px; }
.stc.new .stc-t { display: grid; place-items: center; background: rgba(var(--fg-rgb),.04); box-shadow: inset 0 0 0 1.5px rgba(var(--fg-rgb),.22); }
.stc.new .stc-t::before { display: none; }
.stc.new .stc-t > i { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; background: var(--blue); color: #fff; }
.stc.new .stc-t > i svg { width: 18px; height: 18px; }
.stc.new:hover .stc-t { box-shadow: inset 0 0 0 1.5px var(--blue); }
.set .stc-row, #slist > .stc-row { max-width: 372px; }
#slist { display: grid; gap: 16px; align-content: start; }
#slist > .st-d { margin: 0; max-width: 560px; font-size: 14px; line-height: 1.5; color: var(--fg-2); }
#slist > .btn { justify-self: start; }
#slist > .set { border-top: 1px solid var(--line); }
.st-del { justify-self: start; padding: 4px 0; border: 0; background: none; color: var(--fg-3); font: 600 13px var(--body); cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
.st-del:hover { color: #FF6B6B; }
@media (max-width: 759px) {
  .ask .sty { flex: 0 1 auto; min-width: 0; gap: 6px; padding: 0 12px 0 8px; }
  .ask .btn { flex: 1 1 0; min-width: 0; padding: 0 14px; white-space: nowrap; }
  .stym { left: 0; right: 0; width: auto; scroll-margin-bottom: calc(104px + env(safe-area-inset-bottom)); }
  /* spazio sotto il menu, così la pagina scorre oltre la barra in basso */
  .stym::after { content: ""; position: absolute; left: 0; top: 100%; width: 1px; height: calc(104px + env(safe-area-inset-bottom)); }
}
@media (max-width: 370px) {
  .ask .sty > svg { display: none; } .ask .sty { padding-right: 12px; }
  .top { gap: 4px; padding-left: 12px; } .top .lin { padding: 0 8px; } .top .btn-sm { padding: 0 14px; }
}
@media (max-width: 340px) { .tb-brand span { display: none; } }
</style>
</head>
<body>
<div class="app">
<aside class="sb">
  <a class="sb-brand" href="{home}"><nf-logo size="26" effect="clip"></nf-logo><span>NoonFrame</span><em>Web</em></a>
  <nav class="sb-nav" aria-label="{navLabel}">
    <button class="nv on" type="button" data-view="home" aria-current="page"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z"/></svg><span>{navHome}</span></button>
    <button class="nv" type="button" data-view="projects"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg><span>{navProj}</span><em id="nprj"></em></button>
    <button class="nv" type="button" data-view="style"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg><span>{navStyle}</span><em id="navsty">{navStyleSub}</em></button>
  </nav>
  <span class="grow"></span>
  <div class="sb-cred hide" id="sbcred"></div>
  <div class="sb-keep"><b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>{keepT}</b><p>{keepD}</p><a class="btn btn-ghost btn-sm" href="{dl}">{appBtn}</a></div>
  <div class="sb-legal"><a href="{privacy}">Privacy</a><a href="{terms}">{termsLabel}</a><a href="{privacy}#cookie" data-cookie title="{cookieTitle}">{cookieLabel}</a><span class="langs">{langsHtml}</span></div>
  <a class="sb-wd" href="{withdraw}">{withdrawLabel}</a>
</aside>

<header class="top">
  <a class="tb-brand" href="{home}"><nf-logo size="24" effect="clip"></nf-logo><span>NoonFrame</span></a>
  <span class="grow"></span>
  <button class="lin hide" id="in2" type="button"></button>
  <button class="btn btn-primary btn-sm hide" id="in" type="button"></button>
  <span class="who hide" id="who">
    <button class="avbtn" id="me" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="pm"><svg class="ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20.5"/><circle id="ringv" cx="22" cy="22" r="20.5" pathLength="100" stroke-dasharray="0 100"/></svg><img class="avatar hide" id="av" alt=""><span class="avi" id="avi" aria-hidden="true"></span></button>
    <div class="pm" id="pm" role="menu">
      <div class="pm-h"><b id="pmname"></b><span id="pmmail"></span></div>
      <div class="pm-cr"><span class="cred"><i></i><span id="bal">0</span></span><span id="pmhrs"></span><button type="button" class="link" id="topup"></button></div>
      <button type="button" role="menuitem" data-act="account"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/></svg>{mAccount}</button>
      <button type="button" role="menuitem" data-act="plans"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M14.5 9.5c-.5-1-1.4-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.1 0-2-.5-2.5-1.5M12 6.5V8M12 16v1.5"/></svg>{mPlans}</button>
      <div class="pm-row"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>{mTheme}</span><span class="seg2"><button type="button" data-theme-set="dark">{mDark}</button><button type="button" data-theme-set="light">{mLight}</button></span></div>
      <div class="pm-row"><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.4 3.5 5.2 3.5 8.5s-1.2 6.1-3.5 8.5c-2.3-2.4-3.5-5.2-3.5-8.5s1.2-6.1 3.5-8.5z"/></svg>{mLang}</span><span class="langs">{langsHtml}</span></div>
      <a role="menuitem" href="{dl}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="4.5" width="17" height="11.5" rx="2"/><path d="M8.5 20h7M12 16v4"/></svg>{mApp}</a>
      <button type="button" role="menuitem" id="fbk"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.8 7L4 20l1.1-4.6A8 8 0 1 1 21 12z"/></svg><span id="fbkl"></span></button>
      <button type="button" role="menuitem" data-act="logout"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h4.5A1.5 1.5 0 0 1 20 5.5v13a1.5 1.5 0 0 1-1.5 1.5H14M10 16l-4-4 4-4M6 12h10"/></svg>{mOut}</button>
      <div class="pm-legal"><a href="{privacy}">Privacy</a><a href="{terms}">{termsLabel}</a><a href="{privacy}#cookie" data-cookie title="{cookieTitle}">{cookieLabel}</a></div>
    </div>
  </span>
</header>

<main class="mn">
  <section class="view" id="v-home">
    <section class="hero" id="hero">
      <h1>{h1}</h1>
      <p class="sub">{sub}</p>
      <form class="ask" id="ask" novalidate>
        <svg class="ask-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>
        <input id="url" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="{ph}" aria-label="{ph}">
        <button class="sty" id="sty" type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="stym"><span class="sty-s" id="stys" aria-hidden="true"></span><span id="styl"></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg></button>
        <div class="stym" id="stym" role="menu"></div>
        <button class="btn btn-primary" id="go" type="submit"><span>{go}</span></button>
      </form>
      <div class="est hide" id="est" aria-live="polite"></div>
      <p class="hint" id="hint" role="status">{note}</p>
      <div class="plats" aria-hidden="true">
        <span><svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 2 2.5 6v14h5v3h3l3-3h4L22 15.5V2H4zm16 12.5-3 3h-5l-3 3v-3H5V4h15v10.5zM16 7h2v6h-2V7zm-5 0h2v6h-2V7z"/></svg>Twitch</span>
        <span><svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h6v4h2V5h2V3h8v6h-2v2h-2v2h2v2h2v6h-8v-2h-2v-2H9v4H3V3z"/></svg>Kick</span>
        <span><svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8zM9.7 15V9l5.8 3-5.8 3z"/></svg>YouTube</span>
        <span><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7.71 3.5 1.15 15l3.43 6 6.55-11.5L7.71 3.5zM9.73 15 6.3 21h13.12l3.43-6H9.73zm12.55-1L15.42 2H8.58l6.85 12h6.85z"/></svg>Google Drive</span>
      </div>
      <p class="proof hide" id="proof"><i aria-hidden="true"></i><span id="proofn"></span></p>
    </section>
    <section id="run" class="panel hide" aria-live="polite"></section>
    <section id="done" class="hide"></section>
    <section id="hist" class="hist hide"></section>
  </section>
  <section class="view hide" id="v-projects"><div class="vh"><h2>{projT}</h2><p>{projD}</p></div><div id="plist"></div></section>
  <section class="view hide" id="v-style"><div class="vh"><h2>{styleT}</h2><p>{styleD}</p></div><div id="slist" class="scard"></div></section>
  <section class="view hide" id="v-plans"></section>
  <div class="mn-legal"><a href="{privacy}">Privacy</a><a href="{terms}">{termsLabel}</a><a href="{privacy}#cookie" data-cookie title="{cookieTitle}">{cookieLabel}</a><a href="{withdraw}">{withdrawLabel}</a></div>
</main>

<nav class="tabbar" aria-label="{navLabel}">
  <button type="button" data-view="home"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z"/></svg><span>{navHome}</span></button>
  <button type="button" data-view="projects"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/></svg><span>{navProj}</span></button>
  <button type="button" data-view="style"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg><span>{navStyle}</span></button>
</nav>
</div>

{consenso}
<script>
// la pagina non si apre dentro altri siti (niente click rubati sul tasto che usa i crediti)
if (window.top !== window.self) { document.documentElement.style.display = 'none'; try { window.top.location = window.location.href; } catch (e) {} }
const L = {js};
// messaggi del server (in italiano): sulla pagina inglese diventano inglesi; un errore italiano sconosciuto diventa quello generico
function tx(s, fb) {
  if (!s) return s;
  const k = String(s).trim().replace(/[.\s]+$/, '').replace(/\u2019/g, "'");
  if (L.qui && L.qui[k]) return L.qui[k];
  if (!L.srv || !Object.keys(L.srv).length) return s;
  if (L.srv[k]) return L.srv[k];
  let m = k.match(/^Preparo le clip \((\d+)\/(\d+)\)$/); if (m) return 'Preparing the clips (' + m[1] + '/' + m[2] + ')';
  m = k.match(/^Questo video dura pi\u00f9 di quanto sapevamo: il costo adesso \u00e8 di (\d+) crediti invece di (\d+)/); if (m) return 'This video is longer than we knew: it now costs ' + m[1] + ' credits instead of ' + m[2] + '. Check it and start again';
  m = k.match(/^Questo video dura (\d+) minut[oi]: servono (\d+) crediti e ne hai (\d+)/); if (m) return 'This video is ' + m[1] + (m[1] === '1' ? ' minute' : ' minutes') + ' long: it needs ' + m[2] + ' credits and you have ' + m[3] + '. Top up and try again';
  m = k.match(/^Le clip si possono cambiare per (\d+) giorni/); if (m) return 'Clips can be changed for ' + m[1] + ' days: make the clips again';
  if (/^Pagamento non avviato/.test(k)) return L.srv['Pagamento non avviato: riprova'];
  return /\b(non|riprova|sono|della|delle|questo|questa|ancora|ricarica|crediti|di|da|del|gli|una|uno|clip non)\b|[\u00e0\u00e8\u00e9\u00ec\u00f2\u00f9]|[a-z]' /i.test(k) ? (fb == null ? L.err : fb) : s;
}
const SB = 'https://jhoidpugjjvvkjccyrxg.supabase.co';
const KEY = 'sb_publishable_vam6nGEE5qCrRCXknhoWqQ_GvrpnvzR';
const FN = SB + '/functions/v1/webclip';
const DLFN = SB + '/functions/v1/download-link';
const LINKS = [/^https:\/\/(www\.|m\.)?twitch\.tv\/videos\/\d{5,14}(\?\S*)?$/, /^https:\/\/(www\.)?kick\.com\/[A-Za-z0-9_\-]{2,30}\/videos\/[0-9a-fA-F\-]{8,40}(\?\S*)?$/,
  /^https:\/\/(www\.|m\.)?youtube\.com\/(watch\?v=|live\/)[\w\-]{11}([&?]\S*)?$/, /^https:\/\/youtu\.be\/[\w\-]{11}(\?\S*)?$/,
  /^https:\/\/drive\.google\.com\/file\/d\/[A-Za-z0-9_\-]{20,}\/view(\?resourcekey=[A-Za-z0-9_\-]{1,80})?$/];
// i link incollati come capita (senza https, con /video/ o /v/, dal player, con testo intorno) diventano quello giusto
function normLink(raw) {
  // come lo sistemerebbe il browser: barra rovesciata al posto di "/", "https:/" o "ttps://", spazi invisibili
  let s = String(raw || '').replace(/[​-‏⁠﻿]/g, '').trim().replace(/\\/g, '/');
  const inText = s.match(/(?:^|[^A-Za-z])(h?t?tps?:?\/{1,3}[^\s<>"']+)/i); if (inText) s = inText[1];
  const sch = s.match(/^([A-Za-z]{3,7})(:?\/*|:)/);
  if (sch && sch[2] && /^(https?|htps?|ttps?|htttps?|hhttps?|httsp|htpps|httpss|hhtps)$/i.test(sch[1])) s = 'https://' + s.slice(sch[0].length).replace(/^\/+/, '');
  if (!/^https?:\/\//i.test(s) && /^(www\.|m\.|music\.)?(twitch\.tv|player\.twitch\.tv|clips\.twitch\.tv|kick\.com|youtube\.com|youtu\.be|drive\.google\.com|docs\.google\.com)\//i.test(s)) s = 'https://' + s;
  let u; try { u = new URL(s.replace(/^http:/i, 'https:')); } catch (e) { return { url: String(raw || '').trim() }; }
  const h = u.hostname.toLowerCase().replace(/^(www|m|mobile)\./, ''), p = u.pathname.replace(/\/+$/, '');
  if (h === 'twitch.tv' || h === 'player.twitch.tv') {
    const id = (p.match(/^\/(?:\w{2,30}\/)?(?:videos?|v)\/(\d{5,14})$/) || [])[1] || (h === 'player.twitch.tv' && ((u.searchParams.get('video') || '').replace(/^v/, '').match(/^\d{5,14}$/) || [])[0]);
    if (id) return { url: 'https://www.twitch.tv/videos/' + id };
    if (/\/clip\//.test(p)) return { err: 'twClip' };
    if (h === 'twitch.tv' && /^\/\w{2,30}(\/(videos|about|schedule))?$/.test(p)) return { err: 'twChan' };
  }
  if (h === 'clips.twitch.tv') return { err: 'twClip' };
  if (h === 'kick.com') {
    const m = p.match(/^\/([A-Za-z0-9_\-]{2,30})\/videos\/([0-9a-fA-F\-]{8,40})$/);
    if (m) return { url: 'https://kick.com/' + m[1] + '/videos/' + m[2] };
    if (/\/clips?\//.test(p) || u.searchParams.get('clip')) return { err: 'kickClip' };
    if (/^\/[A-Za-z0-9_\-]{2,30}(\/videos)?$/.test(p)) return { err: 'kickChan' };
  }
  if (h === 'youtube.com' || h === 'music.youtube.com') {
    const v = u.searchParams.get('v'), m = p.match(/^\/(?:live|shorts|embed)\/([\w\-]{11})$/);
    const id = (v && /^[\w\-]{11}$/.test(v) ? v : null) || (m && m[1]);
    if (id) return { url: 'https://www.youtube.com/watch?v=' + id };
  }
  if (h === 'youtu.be') { const m = p.match(/^\/([\w\-]{11})$/); if (m) return { url: 'https://www.youtube.com/watch?v=' + m[1] }; }
  // Google Drive: il link del file (condiviso con chiunque abbia il link), sempre nella forma /file/d/<id>/view
  if (h === 'drive.google.com' || h === 'docs.google.com' || h === 'drive.usercontent.google.com') {
    if (/^\/(a\/[^/]+\/)?drive\/(u\/\d+\/)?(mobile\/)?folders\//.test(p) || (/^\/(embedded)?folderview$/.test(p) && u.searchParams.get('id'))) return { err: 'gdFolder' };
    const rk = /^[A-Za-z0-9_\-]{1,80}$/.test(u.searchParams.get('resourcekey') || '') ? u.searchParams.get('resourcekey') : '';
    let id = (p.match(/^(?:\/a\/[^/]+)?\/file(?:\/u\/\d+)?\/d\/([A-Za-z0-9_\-]{20,})(?:\/|$)/) || [])[1] || '';
    if (!id && /^\/(a\/[^/]+\/)?(open|uc|download)$/.test(p) && /^[A-Za-z0-9_\-]{20,}$/.test(u.searchParams.get('id') || '')) id = u.searchParams.get('id');
    if (id) return { url: 'https://drive.google.com/file/d/' + id + '/view' + (rk ? '?resourcekey=' + rk : '') };
  }
  return { url: s };
}
// legge il campo e lo sistema: restituisce il link buono, oppure null (e mostra cosa non va)
function readLink(show) {
  const f = $('url'), n = normLink(f.value);
  if (n.err) { if (show) setHint(L[n.err], true); return null; }
  const ok = LINKS.some((rx) => rx.test(n.url));
  if (ok && n.url !== f.value.trim()) f.value = n.url;
  if (ok && $('hint').classList.contains('err')) setHint(costNote());   // il link ora va bene: via l'avviso di prima
  return ok ? n.url : null;
}
const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '');
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const once = { get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { v == null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) {} } };

// ---- accesso con Google (lo stesso account dell'app)
let S = store.get('nf.sess');
function fromHash() {
  if (!location.hash || location.hash.length < 10) return;
  const p = new URLSearchParams(location.hash.slice(1));
  let asked = 0, back = '';
  try { asked = Number(localStorage.getItem('nf.login') || 0); back = localStorage.getItem('nf.back') || ''; localStorage.removeItem('nf.login'); localStorage.removeItem('nf.back'); } catch (e) {}
  // accetta un accesso solo se l'ha chiesto questa scheda da poco (un link preparato da altri non ti fa entrare nel suo account)
  if (p.get('access_token') && asked && Date.now() - asked < 15 * 60000) {
    S = { at: p.get('access_token'), rt: p.get('refresh_token'), exp: Date.now() / 1000 + Number(p.get('expires_in') || 3600) };
    store.set('nf.sess', S);
  }
  if (p.get('error_description')) setHint(p.get('error_description'), true);
  // si torna sempre sull'indirizzo ufficiale della pagina: qui si rimettono i parametri che c'erano (es. ?job=)
  history.replaceState(null, '', location.pathname + (location.search || (/^\?[\w=&%.-]{0,200}$/.test(back) ? back : '')));
}
// oltre questo tempo una lettura si lascia perdere (il server si ferma a 50 secondi); i lavori e i pagamenti non si interrompono mai
const stopAt = (ms) => (ms && window.AbortSignal && AbortSignal.timeout ? AbortSignal.timeout(ms) : undefined);
const noNet = () => Object.assign(new Error(V.noNet), { net: true });
async function token() {
  if (!S) return null;
  if (S.exp - 90 > Date.now() / 1000) return S.at;
  let r;
  try { r = await fetch(SB + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh_token: S.rt }), signal: stopAt(20000) }); }
  catch (e) { throw noNet(); }          // la rete che cade un attimo non fa uscire
  if (r.status >= 500 || r.status === 429) throw noNet();
  try {
    if (!r.ok) throw new Error('refresh');
    const j = await r.json();
    S = { at: j.access_token, rt: j.refresh_token, exp: Date.now() / 1000 + Number(j.expires_in || 3600) };
    store.set('nf.sess', S);
    return S.at;
  } catch (e) { S = null; store.set('nf.sess', null); return null; }
}
// i parametri da ritrovare dopo: quelli che ci sono, più il codice del creator quando non è salvato
const backQ = (altrove) => { try { return new URL(window.NFConsenso ? NFConsenso.codice.porta(location.href, altrove) : location.href).search; } catch (e) { return location.search; } };
const HOME = 'https://noonframe.com/{canon}';     // l'indirizzo esatto autorizzato per il ritorno da Google (noonframe.com/clip senza .html non lo e')
const IN_APP = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Bytedance|Snapchat|LinkedInApp|\bLine\//i.test(navigator.userAgent || '');
function login() {
  if (IN_APP) {
    // dentro Instagram, TikTok & co. Google blocca l'accesso: si apre la pagina nel browser vero
    const here = HOME + backQ(true);   // là il codice salvato qui non c'è
    if (/Android/i.test(navigator.userAgent || '')) { location.href = 'intent://' + here.replace(/^https:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(here) + ';end'; }
    try { navigator.clipboard.writeText(here).catch(() => {}); } catch (e) {}
    setHint(L.inApp, true);
    return;
  }
  step('clip_login');
  try { localStorage.setItem('nf.login', String(Date.now())); localStorage.setItem('nf.back', backQ()); } catch (e) {}
  location.href = SB + '/auth/v1/authorize?provider=google&redirect_to=' + encodeURIComponent(HOME);
}
function logout() { S = null; store.set('nf.sess', null); location.href = location.pathname; }
function me() {
  try { const p = JSON.parse(atob(S.at.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); const um = p.user_metadata || {}; return { email: p.email || '', pic: um.avatar_url || um.picture || '', name: um.full_name || um.name || '' }; } catch (e) { return { email: '', pic: '', name: '' }; }
}

async function call(op, body) {
  const t = await token();
  if (!t) { showSignedOut(); throw new Error('auth'); }
  let r;
  try { r = await fetch(FN, { method: 'POST', headers: { Authorization: 'Bearer ' + t, apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ op }, body || {})), signal: stopAt(op === 'estimate' ? 70000 : 0) }); }
  catch (e) { throw noNet(); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) { S = null; store.set('nf.sess', null); showSignedOut(); throw new Error('auth'); }
  if (!r.ok) { const x = new Error(tx(j.error) || L.err); x.code = j.code; throw x; }
  return j;
}

// ---- interfaccia
// in un errore «app gratis per computer» (YouTube bloccato) porta all'app; dal telefono, con l'accesso fatto, arriva il link per email
function setHint(t, err) {
  const h = $('hint'), w = L.v2.appW, i = err ? String(t).indexOf(w) : -1;
  h.classList.toggle('err', !!err);
  if (i < 0) { h.textContent = t; return; }
  const a = document.createElement('a');
  a.href = innerWidth < 640 ? './#scarica-m' : '{dl}'; a.textContent = w;      // la home stretta non ha il pulsante per scaricare
  a.onclick = (ev) => { step('yt_app'); if (mobile && S && me().email) { ev.preventDefault(); mailPc(a); } };
  h.replaceChildren(t.slice(0, i), a, t.slice(i + w.length));
  step('yt_block');
}
async function mailPc(a) {
  if (a.dataset.on) return;
  a.dataset.on = '1';
  try {
    const r = await fetch(DLFN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: me().email, lang: LANG, marketing: false, source: 'clip-youtube', website: '' }) });
    if (!r.ok) throw new Error();
    if (a.isConnected) setHint(L.cv.pwSent.replace('{e}', me().email));
  } catch (e) { delete a.dataset.on; toast(L.err); }
}
function showSignedOut() { $('who').classList.add('hide'); $('in').classList.remove('hide'); $('in2').classList.remove('hide'); $('sbcred').classList.add('hide'); }
function showSignedIn(b) {
  $('in').classList.add('hide'); $('in2').classList.add('hide'); $('who').classList.remove('hide');
  const m = me(); $('bal').textContent = b == null ? '…' : nfmt(b); $('bal').parentNode.title = L.credits;
  $('pmname').textContent = m.name || (m.email || '').split('@')[0]; $('pmmail').textContent = m.email;
  if (b != null) { bal = b; paintSide(); loadPlan(); }
  $('avi').textContent = ((m.name || m.email || '?').trim()[0] || '?').toUpperCase();
  if (m.pic) { $('av').onload = () => { $('av').classList.remove('hide'); $('avi').classList.add('hide'); }; $('av').onerror = () => { $('av').classList.add('hide'); $('avi').classList.remove('hide'); }; $('av').src = m.pic; $('av').alt = ''; }
}
$('in').textContent = L.v2.signup; $('in2').textContent = L.v2.signin;
$('in').onclick = login; $('in2').onclick = login;
$('me').setAttribute('aria-label', L.pf.title);
$('fbkl').textContent = L.fb.btn; $('fbk').onclick = () => { closeMenu(); openFeedback(); };
$('topup').textContent = L.buy.btn; $('topup').onclick = () => { closeMenu(); openBuy(null); };
$('bal').parentNode.onclick = () => { closeMenu(); openBuy(null); };

// ---- grafica v2, come il tool senza l'editor: viste (Home, Progetti, Preset, Crediti e piani), menu del profilo, tema
const V = L.v2, LOC = LANG_OF();
function LANG_OF() { return document.documentElement.lang === 'en' ? 'en' : 'it'; }
const VIEWS = ['home', 'projects', 'style', 'plans'];
let view = 'home';
function setView(v, o) {
  if (!VIEWS.includes(v)) v = 'home';
  view = v;
  VIEWS.forEach((k) => $('v-' + k).classList.toggle('hide', k !== v));
  document.querySelectorAll('[data-view]').forEach((b) => { const on = b.dataset.view === v; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  closeMenu();
  if (v === 'projects') paintProjects();
  if (v === 'style') paintStyle();
  if (v === 'plans') renderPlans(o && o.want);
  try { window.scrollTo({ top: 0 }); } catch (e) {}
}
// Home dalla barra: si torna al campo del link (un lavoro aperto si ritrova in Recenti e in Progetti)
function goHome() {
  clearTimeout(timer); current = null;
  if (new URLSearchParams(location.search).get('job')) history.replaceState(null, '', location.pathname);
  setView('home'); showAsk(); if (S) loadHist();
}
document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => (b.dataset.view === 'home' ? goHome() : setView(b.dataset.view))));
// apre un lavoro senza ricaricare la pagina (i link ?job= restano validi)
function openJob(id) { setView('home'); history.replaceState(null, '', '?job=' + id); current = null; clearTimeout(timer); poll(id); }
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-job]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  e.preventDefault(); openJob(a.dataset.job);
});

// menu del profilo: al passaggio del mouse (CSS) o al tocco/clic
const pm = $('pm');
function closeMenu() { pm.classList.remove('open'); $('me').setAttribute('aria-expanded', 'false'); }
$('me').onclick = (e) => { e.stopPropagation(); const o = !pm.classList.contains('open'); pm.classList.toggle('open', o); $('me').setAttribute('aria-expanded', String(o)); };
document.addEventListener('click', (e) => { if (!e.target.closest('#who')) closeMenu(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
pm.addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  closeMenu();
  if (b.dataset.act === 'account') openProfile();
  else if (b.dataset.act === 'plans') openBuy(null);
  else if (b.dataset.act === 'logout') logout();
});

// tema scuro/chiaro: stessa chiave e stesso evento del tool
function applyTheme(t) {
  if (t) { try { localStorage.setItem('nf-theme', t); } catch (e) {} try { window.dispatchEvent(new CustomEvent('nf-theme', { detail: t })); } catch (e) {} }
  let v = null; try { v = localStorage.getItem('nf-theme'); } catch (e) {}
  if (v !== 'light' && v !== 'dark') v = 'dark';   // scura di base: chiara solo se la sceglie dal menu
  document.documentElement.dataset.theme = v;
  document.querySelectorAll('[data-theme-set]').forEach((b) => b.classList.toggle('on', b.dataset.themeSet === v));
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = v === 'light' ? '#E6EAF2' : '#0A0C11';
}
applyTheme();
addEventListener('storage', (e) => { if (e.key === 'nf-theme') applyTheme(); });
document.querySelectorAll('[data-theme-set]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); applyTheme(b.dataset.themeSet); }));

// ore di live che stanno nei crediti, al costo del web (perHour arriva dal server)
function liveHrs(cr) {
  const x = (Number(cr) || 0) / Math.max(1, perHour);
  if (!(x * 60 >= 5)) return '';
  if (x < 1) return V.mins.replace('{n}', Math.floor(x * 60 / 5) * 5);
  const n = x >= 10 ? Math.floor(x) : Math.floor(x * 2) / 2;
  return n === 1 ? V.hr1 : V.hrs.replace('{n}', Number.isInteger(n) ? n.toLocaleString(LOC) : String(n).replace('.', LOC === 'en' ? '.' : ','));
}
const nfmt = (n) => Number(n || 0).toLocaleString(LOC);
const topPlan = (plans) => (plans || []).find((p) => p.id === 'pro') || (plans || [])[Math.floor((plans || []).length / 2)] || null;
const TONE = { starter: 't-g', pro: 't-b', ultimate: 't-v' };
const tone = (plans, p) => TONE[p.id] || ['t-g', 't-b', 't-v'][Math.max(0, (plans || []).indexOf(p)) % 3];
// piano dell'utente (per la barra a sinistra e la pagina dei piani)
let PLAN = null, PLANID = 'free', TOP = null, planP = null;
let PAID = null;   // ha mai pagato (ricarica o piano): sul web le clip sono solo per chi ha pagato
function loadPlan(force) {
  if (!S) return Promise.resolve();
  if (planP && !force) return planP;
  planP = Promise.all([payCall({ op: 'status' }).catch(() => ({})), catalog().catch(() => null)]).then(([st, cat]) => {
    const sub = st && st.sub;
    PLANID = sub ? sub.plan : 'free';
    PLAN = sub ? ((cat && cat.plans) || []).find((p) => p.id === sub.plan) || { id: sub.plan, name: sub.plan, monthly: 0 } : null;
    TOP = cat ? topPlan(cat.plans) : null;
    paintSide();
  });
  return planP;
}
// riquadro dei crediti nella barra a sinistra e anello intorno alla foto
let sideOff = false;   // l'offerta del primo mese per il riquadro si chiede una volta
function paintSide() {
  const box = $('sbcred');
  if (!S || bal == null) { box.classList.add('hide'); return; }
  const b = Number(bal) || 0, frac = Math.max(0, Math.min(1, PLAN && PLAN.monthly ? b / PLAN.monthly : b / Math.max(b, perHour)));
  // chi non ha mai pagato: come nel paywall si propone l'abbonamento (l'offerta del primo mese, se c'e'), non la ricarica
  const lock = PAID === false && !PLAN, hrs = lock ? '' : liveHrs(b);
  const cheap = ((CAT && CAT.plans) || []).slice().sort((x, y) => x.price_eur - y.price_eur)[0];
  const po = lock && PLANOFF && ((CAT && CAT.plans) || []).find((x) => x.id === PLANOFF.plan), sp = po || cheap;
  if (lock && !PLANOFF && !sideOff) { sideOff = true; getOffer(0).then(() => { if (PLANOFF) paintSide(); }); }
  box.innerHTML = '<div class="r"><b>' + esc(PLAN ? PLAN.name : V.free) + '</b><span>' + nfmt(b) + ' ' + esc(L.credits) + '</span></div>'
    + '<div class="bar2"><i style="width:' + (frac * 100).toFixed(1) + '%"></i></div>'
    + (lock && sp ? '<small>' + esc((po ? V.sbOff : V.sbPlan).replace('{p}', sp.name).replace('{e}', eur(po ? PLANOFF.price : sp.price_eur))) + '</small>' : hrs ? '<small>' + esc(V.sbHrs.replace('{h}', hrs)) + '</small>' : '')
    + '<button class="btn btn-primary btn-sm" type="button" id="sbup">' + esc(lock && sp ? V.sbTry.replace('{p}', sp.name).replace('{e}', eur(po ? PLANOFF.price : sp.price_eur)) : PLAN || !TOP ? V.sbTop : V.sbUp.replace('{p}', TOP.name)) + '</button>';
  box.classList.remove('hide');
  $('sbup').onclick = () => openBuy(PLAN ? { kind: 'pack', id: '' } : null);
  $('ringv').setAttribute('stroke-dasharray', (frac * 100).toFixed(1) + ' 100');
  $('pmhrs').textContent = hrs;
}

// lo stile dentro la barra del link: "Stile automatico" finché l'utente non crea il suo (ricordato su questo dispositivo)
const SPARK = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7z"/></svg>';
function paintSty() {
  const sw = $('stys'), mine = STY === 'mine';
  sw.className = 'sty-s' + (mine ? '' : ' auto'); sw.innerHTML = mine ? '' : SPARK;
  if (mine) sw.style.setProperty('--c', (SUB_LOOK[OPTS.subs.style] || SUB_LOOK.classico)[1]);
  $('styl').textContent = mine ? V.styleBtn : V.styAuto;
  $('navsty').textContent = mine ? V.styleBtn : V.styAutoC;
}
const stym = $('stym');
function closeSty() { stym.classList.remove('open'); $('sty').setAttribute('aria-expanded', 'false'); }
$('sty').onclick = (e) => {
  e.stopPropagation();
  if (stym.classList.contains('open')) { closeSty(); return; }
  stym.innerHTML = '<div class="stym-h"><b>' + esc(V.styPop) + '</b><button type="button" class="stym-m" data-all>' + esc(V.styManage) + '</button></div>'
    + styCards(true) + '<p class="stym-f">' + esc(V.styFoot) + '</p>';
  stym.classList.add('open'); $('sty').setAttribute('aria-expanded', 'true');
  // sul telefono il menu non deve restare sotto la barra in basso
  try { stym.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (err) {}
};
stym.addEventListener('click', (e) => {
  e.stopPropagation();
  const b = e.target.closest('button'); if (!b) return;
  closeSty();
  if (b.dataset.sk) pickSty(b.dataset.sk);
  else if (b.hasAttribute('data-all')) setView('style');
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('#sty') && !e.target.closest('#stym')) closeSty();
  // le schede dello stile nella stima e in Preset
  const c = e.target.closest('[data-sk]');
  if (c && !c.closest('#stym')) pickSty(c.dataset.sk);
});

let current = null, timer = null, perHour = 30;
const stageIdx = { queued: 0, start: 0, download: 0, prepare: 1, clips: 2, render: 3, upload: 3, done: 4 };

function renderRun(j) {
  const el = $('run');
  el.classList.remove('hide');
  $('done').classList.add('hide');
  if (j.status === 'failed' || j.status === 'cancelled') {
    el.innerHTML = '<h2>' + esc(j.status === 'cancelled' ? L.cancel : L.failed) + '</h2><p class="src">' + esc(j.title || srcOf(j)) + '</p>'
      + '<p class="msg-err">' + esc(j.status === 'cancelled' ? L.cancelled : tx(j.errorCode === 'ours' && !j.refunded ? 'Qualcosa non ha funzionato da parte nostra: riprova tra poco.' : j.error) || L.err) + '</p>'
      + '<div class="row"><button class="btn btn-primary" id="retry" type="button">' + esc(noYt(j) ? V.altLink : L.retry) + '</button></div>';
    $('retry').onclick = () => { $('url').value = isUp(j) || noYt(j) ? '' : j.url; showAsk(); $('url').focus(); };
    return;
  }
  const p = Math.round((j.progress || 0) * 100), si = stageIdx[j.stage] ?? 0;
  el.innerHTML = '<div class="rh">' + (j.thumbnail ? '<img src="' + esc(j.thumbnail) + '" alt="" referrerpolicy="no-referrer">' : '')
    + '<div><small>' + esc(pfName(j)) + '</small><h2>' + esc(j.title || L.working) + '</h2><p class="src">' + esc(j.title ? L.working : srcOf(j)) + '</p></div></div>'
    + '<div class="steps2">' + L.steps.map((s, i) => '<div class="' + (i < si ? 'ok' : i === si ? 'on' : '') + '"><i></i><span>' + esc(s) + (i < si ? ' <em>' + esc(V.stepDone) + '</em>' : '') + '</span></div>').join('') + '</div>'
    + '<div class="stage"><span>' + esc(L.stages[j.stage] || tx(j.message, '') || L.stages.queued) + '</span><span>' + p + '%</span></div>'
    + (me().email ? '<p class="mailn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg><span>' + esc(L.cv.mail).replace('{e}', '<b>' + esc(me().email) + '</b>') + '</span></p>' : '<p class="leave">' + esc(L.leave) + '</p>')
    + '<div class="row"><button class="link" id="cancel" type="button">' + esc(L.cancel) + '</button>'
    + (j.credits ? '<span class="src" style="margin:0">' + esc(L.credUsed.replace('{n}', j.credits)) + '</span>' : '') + '</div>'
    + '<div class="waitx"><div class="tips"><h3>' + esc(L.cv.tipsT) + '</h3><ul>' + L.cv.tips.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul></div>'
    + '<a class="dcard" href="' + DISCORD + '" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.5 5.3A17 17 0 0 0 15.3 4l-.5 1.1a15.7 15.7 0 0 0-5.6 0L8.7 4a17 17 0 0 0-4.2 1.3C1.8 9.3 1.1 13.2 1.4 17a17 17 0 0 0 5.2 2.6l1.1-1.8c-.6-.2-1.2-.5-1.7-.8l.4-.3a12.2 12.2 0 0 0 11.2 0l.4.3c-.5.3-1.1.6-1.7.8l1.1 1.8a17 17 0 0 0 5.2-2.6c.4-4.4-.7-8.3-3.1-11.7zM8.5 14.7c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.8 2.1-1.9 2.1zm7 0c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1-.8 2.1-1.9 2.1z"/></svg><div><b>' + esc(L.cv.dcT) + '</b><span>' + esc(L.cv.dcD) + '</span></div><em>' + esc(L.cv.dcGo) + '</em></a></div>';
  $('cancel').onclick = async () => { try { await call('cancel', { job: j.id }); poll(j.id, true); } catch (e) {} };
}

function bestPf(pf) {
  if (!pf) return null;
  const names = { tiktok: 'TikTok', reels: 'Reels', shorts: 'Shorts' };
  let k = null; for (const x of Object.keys(names)) if (pf[x] != null && (k == null || pf[x] > pf[k])) k = x;
  return k ? names[k] : null;
}
function fileName(c, j) { return ('noonframe-clip-' + String(c.n).padStart(2, '0')) + '.mp4'; }

const EDIT_FROM = Date.parse('2026-10-09T18:10:00Z');   // i lavori fatti prima non hanno la copia sul server per le modifiche
const canEdit = (j) => !!(j.editUntil && new Date(j.editUntil).getTime() > Date.now() && Date.parse(j.created_at || 0) > EDIT_FROM);
const scoreColor = (v) => (v == null ? 'var(--fg-3)' : v >= 90 ? '#3DDC84' : v >= 75 ? '#A3E635' : v >= 60 ? '#FFD60A' : '#FF9F43');
const mmss = (t) => { t = Math.max(0, Math.round(t || 0)); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
const hms = (t) => { t = Math.max(0, Math.round(t || 0)); const hh = Math.floor(t / 3600); return (hh ? hh + ':' : '') + String(Math.floor(t / 60) % 60).padStart(hh ? 2 : 1, '0') + ':' + String(t % 60).padStart(2, '0'); };
const PF_NAME = { tiktok: 'TikTok', reels: 'Reels', shorts: 'Shorts' };
function bestPfKey(pf) {
  if (!pf) return null;
  const e = Object.entries(pf).filter(([k, v]) => PF_NAME[k] && v != null).sort((x, y) => y[1] - x[1]);
  return e.length && e[0][1] - (e[1] ? e[1][1] : 0) >= 3 ? e[0][0] : null;   // quasi pari: nessuna piattaforma in evidenza (come nell'app)
}
const dlUrl = (c, j) => (c.video ? c.video + (c.video.includes('?') ? '&' : '?') + 'download=' + encodeURIComponent(fileName(c, j)) : '');
const ICO = {
  dl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>',
  cut: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12"/></svg>',
  ext: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>',
  l: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 6-6 6 6 6"/></svg>',
  r: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  tick: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>' };
// un video caricato da Studio non ha un link
const isUp = (j) => j.platform === 'file' || /^file:/.test(String(j.url || ''));
const isYt = (u) => { try { return /(^|\.)(youtube\.com|youtu\.be)$/.test(new URL(String(u || '')).hostname); } catch (e) { return false; } };
const noYt = (j) => !!V.ytNo && (j.platform ? j.platform === 'youtube' : isYt(j.url));
const srcOf = (j) => isUp(j) ? V.upFile : String(j.url || '');
// piattaforma della live (dal server o dal link)
function pfName(j) {
  const p = String(j.platform || '') || ((String(j.url || '').match(/twitch|kick|youtu|drive/i) || [''])[0]).toLowerCase();
  return { twitch: 'Twitch', kick: 'Kick', youtube: 'YouTube', youtu: 'YouTube', drive: 'Google Drive', file: V.upFile }[p] || '';
}
// quando si cancella un lavoro sul web: 7 giorni dalla fine (o dalla creazione)
function expDays(j) {
  if (j.status !== 'done') return null;
  const base = Date.parse(j.finished_at || j.created_at || '');
  const t0 = Date.parse(j.expiresAt || '') || (base ? base + 7 * 864e5 : 0);
  if (!t0) return null;
  const d = Math.ceil((t0 - Date.now()) / 864e5);
  return d < 0 ? null : d;
}
function expTxt(j, long) {
  const d = expDays(j);
  if (d == null) return '';
  return d <= 0 ? (long ? V.delToday : V.expToday) : d === 1 ? (long ? V.delTom : V.expTom) : (long ? V.delIn : V.expIn).replace('{n}', d);
}
// scheda di una live (Recenti e Progetti)
function jobCard(j) {
  const poster = j.thumbnail || ((j.clips || []).find((c) => c.poster && !c.locked) || (j.clips || []).find((c) => c.poster) || {}).poster || '';
  const exp = expTxt(j), dd = expDays(j), soon = dd != null && dd <= 1;
  const stt = { running: L.statusRun, queued: L.statusRun, failed: L.statusFail, cancelled: L.statusCancel }[j.status];
  const can = j.status === 'done' || j.status === 'running' || j.status === 'queued';
  const meta = [pfName(j), j.duration ? hms(j.duration) : '', j.status === 'done' ? V.nClips.replace('{n}', (j.clips || []).length) : ''].filter(Boolean).join(' · ');
  return (can ? '<a class="jcard" href="?job=' + esc(j.id) + '" data-job="' + esc(j.id) + '">' : '<div class="jcard">')
    + '<span class="jthumb">' + (poster ? '<img src="' + esc(poster) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '')
    + (exp ? '<em class="exp' + (soon ? ' soon' : '') + '">' + esc(exp) + '</em>' : '') + (stt ? '<em class="jst ' + esc(j.status) + '">' + esc(stt) + '</em>' : '') + '</span>'
    + '<b>' + esc(j.title || V.untitled) + '</b><span class="m">' + esc(meta) + '</span>' + (can ? '</a>' : '</div>');
}
function pfBoxHtml(c) {
  if (!c.pf) return '';
  const best = bestPfKey(c.pf), G = L.cg;
  return '<div class="cg-pfbox"><div class="cg-pfh">' + esc(G.pfh) + '</div>'
    + Object.keys(PF_NAME).map((k) => '<div class="cg-pfrow' + (best === k ? ' best' : '') + '"><span>' + PF_NAME[k] + '</span><div class="cg-pfbar"><div style="width:' + Math.max(0, Math.min(100, +c.pf[k] || 0)) + '%"></div></div><b>' + (c.pf[k] ?? '–') + '</b></div>').join('')
    + (c.pfWhy ? '<p class="cg-pfwhy">' + esc(c.pfWhy) + '</p>' : '') + '<p class="cg-pfnote">' + esc(G.pfnote) + '</p></div>';
}
function renderDone(j) {
  const busy = (c) => !!(j.editing && j.editing.n === c.n);
  const G = L.cg, edit = canEdit(j);
  $('run').classList.add('hide');
  const el = $('done');
  el.classList.remove('hide');
  const n = j.clips.length;
  // ordinate per punteggio, come nella galleria dell'app
  const list = j.clips.slice().sort((x, y) => (y.score ?? -1) - (x.score ?? -1) || x.a - y.a);
  // in prova: le clip oltre quelle gratis sono bloccate (si vedono, si sbloccano comprando)
  const open = list.filter((c) => !c.locked), nLock = list.length - open.length;
  const unlock = () => { step('clip_unlock'); openBuy(null); };
  const exp = expTxt(j, true), dlOk = open.filter((c) => dlUrl(c, j));
  el.innerHTML = '<div class="dh"><div class="crumb"><button type="button" id="toproj">' + esc($('v-projects').querySelector('h2').textContent) + '</button>' + ICO.r + '<span class="t">' + esc(j.title || V.untitled) + '</span></div>'
    + '<div class="acts"><button class="btn btn-ghost btn-sm" id="again" type="button">' + ICO.plus + esc(V.newLink) + '</button>'
    + (dlOk.length > 1 ? '<button class="btn btn-primary btn-sm" id="dlall" type="button">' + ICO.dl + esc(V.dlAll) + '</button>' : '') + '</div></div>'
    + '<div class="lcard">' + (j.thumbnail ? '<img src="' + esc(j.thumbnail) + '" alt="" referrerpolicy="no-referrer">' : '<span class="ph"></span>')
    + '<div class="x"><b>' + esc(L.from + (j.duration ? ' · ' + hms(j.duration) : '')) + '</b><small>' + esc([pfName(j), j.credits ? L.credUsed.replace('{n}', j.credits) : ''].filter(Boolean).join(' · ')) + '</small></div>'
    + (exp ? '<span class="exp">' + ICO.clock + esc(exp) + '</span>' : '') + '</div>'
    + (n ? '<span class="saved" title="' + esc(L.cv.savedD.replace('{n}', n)) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2.5M9 2h6"/></svg>' + esc(L.cv.saved.replace('{h}', fmtH((Number(j.duration) || 0) / 60 + n * 10))) + '</span>' : '')
    + (nLock ? '<div class="lockbox"><div><h3>' + esc(L.cv.lockT.replace('{f}', open.length).replace('{n}', nLock)) + '</h3><p>' + esc(L.cv.lockD.replace('{t}', list.length)) + '</p></div>'
      + '<button class="btn btn-primary" type="button" id="unlockall">' + ICO.lock + esc(L.cv.lockGo) + '</button></div>' : '')
    + '<div class="nxbox hide" id="nxbox"></div>'
    + '<div class="cnt"><b>' + esc(V.nClips.replace('{n}', n)) + '</b><span>' + esc(V.sorted) + '</span></div>'
    + '<div class="cg-grid">' + list.map((c, i) => {
      const pf = bestPfKey(c.pf), dl = c.locked ? null : dlUrl(c, j), b = busy(c);
      if (c.locked) {
        return '<article class="cg-card lock" tabindex="0" data-lock="1" aria-label="' + esc(L.cv.lockAria + ': ' + (c.name || ('Clip ' + c.n))) + '">'
          + '<div class="cg-pv">' + (c.poster ? '<img src="' + esc(c.poster) + '" alt="" loading="lazy">' : '<span class="cg-nopv"></span>')
          + '<span class="cg-lock">' + ICO.lock + '<b>' + esc(L.cv.lockCard) + '</b></span>'
          + '<span class="cg-time"><b>' + mmss(c.dur) + '</b><span>' + esc(G.since.replace('{t}', hms(c.a))) + '</span></span></div>'
          + '<div class="cg-meta"><div class="cg-row"><b class="cg-score" style="color:' + scoreColor(c.score) + '">' + (c.score != null ? Math.round(c.score) : '–') + '</b></div>'
          + '<h3 class="cg-name">' + esc(c.name || ('Clip ' + c.n)) + '</h3>' + (c.why ? '<p class="cg-why">' + esc(c.why) + '</p>' : '') + '</div></article>';
      }
      return '<article class="cg-card" tabindex="0" data-i="' + open.indexOf(c) + '" aria-label="' + esc(G.open + ': ' + (c.name || ('Clip ' + c.n))) + '">'
        + '<div class="cg-pv">' + (c.poster ? '<img src="' + esc(c.poster) + '" alt="" loading="lazy">' : '<span class="cg-nopv"></span>')
        + '<span class="cg-playi" aria-hidden="true">' + ICO.play + '</span>'
        + (c.v ? '<span class="cg-badge">' + esc(L.ed.edited || 'Modificata') + '</span>' : '')
        + (pf ? '<span class="cg-pf">' + PF_NAME[pf] + '</span>' : '')
        + '<span class="cg-time"><b>' + mmss(c.dur) + '</b><span>' + esc(G.since.replace('{t}', hms(c.a))) + '</span></span>'
        + (b ? '<div class="vbusy" role="status"><span class="spin"></span><b>' + esc(L.ed.working) + '</b><span>' + esc(tx(j.editing.message, '') || '') + ' · ' + Math.round((j.editing.progress || 0) * 100) + '%</span></div>' : '') + '</div>'
        + '<div class="cg-meta"><div class="cg-row"><b class="cg-score" style="color:' + scoreColor(c.score) + '">' + (c.score != null ? Math.round(c.score) : '–') + '</b><div class="cg-acts">'
        + (dl && !b ? '<a class="cg-ib" href="' + esc(dl) + '" aria-label="' + esc(G.dl) + '" title="' + esc(G.dl) + '" data-stop>' + ICO.dl + '</a>' : '')
        + (edit && !c.locked ? '<button class="cg-ib" type="button" data-ed="' + c.n + '" aria-label="' + esc(G.edit) + '" title="' + esc(G.edit) + '" data-stop' + (j.editing ? ' disabled' : '') + '>' + ICO.cut + '</button>' : '')
        + '</div></div><h3 class="cg-name">' + esc(c.name || ('Clip ' + c.n)) + '</h3>'
        + (c.why ? '<p class="cg-why">' + esc(c.why) + '</p>' : '')
        + (j.editErr && j.editErr.n === c.n ? '<p class="cerr">' + esc(tx(j.editErr.error)) + '</p>' : '') + '</div></article>';
    }).join('') + '</div>'
    + '<aside class="edit"><div><h3>' + esc(L.editT) + '</h3><p>' + esc(L.editD) + '</p></div>'
    + (mobile ? '<button class="btn btn-white" id="sendpc" type="button">' + esc(L.editMob) + '</button>' : '<a class="btn btn-white" href="{dl}">' + esc(L.editDesk) + '</a>')
    + '<p class="ok hide" id="sentok">' + esc(L.editSent) + '</p></aside>';
  $('again').onclick = () => { $('url').value = ''; goHome(); $('url').focus(); };
  $('toproj').onclick = () => setView('projects');
  // tutte le clip una dopo l'altra (il browser chiede il permesso la prima volta)
  const da = $('dlall');
  if (da) da.onclick = () => {
    da.disabled = true;
    dlOk.forEach((c, i) => setTimeout(() => { const a = document.createElement('a'); a.href = dlUrl(c, j); a.download = fileName(c, j); document.body.append(a); a.click(); a.remove(); if (i === dlOk.length - 1) { da.disabled = false; maybeUpsell(); } }, i * 900));
  };
  el.querySelectorAll('[data-stop]').forEach((x) => x.addEventListener('click', (e) => e.stopPropagation()));
  el.querySelectorAll('a.cg-ib').forEach((x) => x.addEventListener('click', () => maybeUpsell()));
  el.querySelectorAll('[data-ed]').forEach((x) => x.addEventListener('click', () => openEdit(j, j.clips.find((c) => c.n === Number(x.dataset.ed)))));
  const ua = $('unlockall'); if (ua) ua.onclick = unlock;
  el.querySelectorAll('.cg-card.lock').forEach((card) => {
    card.addEventListener('click', unlock);
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); unlock(); } });
  });
  el.querySelectorAll('.cg-card:not(.lock)').forEach((card) => {
    const c = open[+card.dataset.i];
    card.addEventListener('click', () => openPlayer(j, open, +card.dataset.i));
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); card.click(); } });
    // anteprima muta al passaggio del mouse (solo con il mouse, come nell'app)
    if (!mobile && c.video && !busy(c)) {
      const pv = card.querySelector('.cg-pv'); let v = null;
      pv.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; if (!v) { v = document.createElement('video'); v.className = 'cg-vid'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.src = c.video; pv.append(v); } try { v.currentTime = 0; } catch (x) {} v.play().catch(() => {}); });
      pv.addEventListener('pointerleave', () => { if (v) v.pause(); });
    }
  });
  if (!nLock) nextBox(j);   // con le clip bloccate basta il riquadro "Sblocca": niente secondo invito a comprare
  const sp = $('sendpc');
  if (sp) sp.onclick = async () => {
    sp.disabled = true;
    try {
      const r = await fetch(DLFN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: me().email, lang: LANG, marketing: false, source: 'clip-web', website: '' }) });
      if (!r.ok) throw new Error();
      $('sentok').classList.remove('hide'); sp.classList.add('hide');
    } catch (e) { sp.disabled = false; }
  };
}

// finestra della clip: guardarla con l'audio, punteggio, motivo e dove funziona meglio (identica all'app)
function openPlayer(j, list, idx) {
  if (document.querySelector('.cg-modal-bg')) return;
  const G = L.cg;
  const bg = document.createElement('div');
  bg.className = 'cg-modal-bg';
  const prev = document.activeElement;
  const close = () => { const v = bg.querySelector('video'); if (v) v.pause(); bg.remove(); removeEventListener('keydown', key); document.documentElement.classList.remove('noscroll'); try { prev && prev.focus(); } catch (e) {} };
  const key = (e) => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight' && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) go(1); else if (e.key === 'ArrowLeft' && !/INPUT|TEXTAREA/.test((e.target || {}).tagName || '')) go(-1); };
  const go = (d) => { if (list.length < 2) return; idx = (idx + d + list.length) % list.length; draw(); };
  function draw() {
    const x = list[idx], busy = !!(j.editing && j.editing.n === x.n), edit = canEdit(j) && !j.editing, dl = dlUrl(x, j);
    bg.innerHTML = '<div class="cg-modal" role="dialog" aria-modal="true" aria-label="' + esc(x.name || ('Clip ' + x.n)) + '">'
      + '<button class="cg-mx" type="button" data-x aria-label="' + esc(G.close) + '">' + ICO.x + '</button>'
      + (list.length > 1 ? '<button class="cg-mnav l" type="button" data-go="-1" aria-label="' + esc(G.prev) + '">' + ICO.l + '</button>' : '')
      + '<div class="cg-mstage">' + (x.video && !busy ? '<video class="cg-mvid" src="' + esc(x.video) + '"' + (x.poster ? ' poster="' + esc(x.poster) + '"' : '') + ' controls autoplay playsinline></video>'
        : '<div class="cg-mnone">' + (x.poster ? '<img src="' + esc(x.poster) + '" alt="">' : '') + '<span>' + esc(busy ? L.ed.working : L.err) + '</span></div>') + '</div>'
      + '<div class="cg-minfo">'
      + '<div class="cg-mscore"><b style="color:' + scoreColor(x.score) + '">' + (x.score != null ? Math.round(x.score) : '–') + '</b><span>' + esc(G.viral) + '</span>' + (list.length > 1 ? '<em>' + (idx + 1) + ' / ' + list.length + '</em>' : '') + '</div>'
      + '<h2>' + esc(x.name || ('Clip ' + x.n)) + '</h2>'
      + (x.why ? '<p class="cg-mwhy">' + esc(x.why) + '</p>' : '')
      + pfBoxHtml(x)
      + '<dl class="cg-mfacts"><dt>' + esc(G.dur) + '</dt><dd>' + mmss(x.dur) + '</dd><dt>' + esc(G.inLive) + '</dt><dd>' + hms(x.a) + ' – ' + hms(x.b) + '</dd>'
      + (x.hook ? '<dt>' + esc(G.hook) + '</dt><dd>' + esc(x.hook) + '</dd>' : '') + '</dl>'
      + '<div class="cg-mbtns">'
      + (edit ? '<button class="btn btn-primary" type="button" data-act="edit">' + ICO.cut + esc(G.edit) + '</button><button class="btn btn-ghost" type="button" data-act="ext" title="' + esc(G.extendTip) + '">' + ICO.ext + esc(G.extend) + '</button>' : '')
      + (dl && !busy ? '<a class="btn ' + (edit ? 'btn-ghost' : 'btn-primary') + '" href="' + esc(dl) + '">' + ICO.dl + esc(G.dl) + '</a>' : '') + '</div>'
      + (!canEdit(j) ? '<p class="cg-pfnote">' + esc(G.noEdit) + '</p>' : '')
      + '</div>'
      + (list.length > 1 ? '<button class="cg-mnav r" type="button" data-go="1" aria-label="' + esc(G.next) + '">' + ICO.r + '</button>' : '') + '</div>';
    bg.querySelector('[data-x]').onclick = close;
    bg.querySelectorAll('[data-go]').forEach((b) => b.onclick = () => go(+b.dataset.go));
    bg.querySelectorAll('.cg-mbtns a').forEach((a) => a.addEventListener('click', () => maybeUpsell()));
    const eb = bg.querySelector('[data-act=edit]'); if (eb) eb.onclick = () => { close(); openEdit(j, x); };
    const xb = bg.querySelector('[data-act=ext]'); if (xb) xb.onclick = () => { close(); openEdit(j, x); setTimeout(() => { const t = document.querySelector('.edlg .trims'); if (t) { t.scrollIntoView({ block: 'center', behavior: 'smooth' }); const f = t.querySelector('button'); if (f) f.focus({ preventScroll: true }); } }, 80); };
    // sul telefono si passa da una clip all'altra scorrendo di lato sul video
    const st = bg.querySelector('.cg-mstage'); let sx = null;
    st.addEventListener('touchstart', (e) => { sx = e.touches[0].clientX; }, { passive: true });
    st.addEventListener('touchend', (e) => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1); }, { passive: true });
    const f = bg.querySelector('.cg-mx'); try { f.focus({ preventScroll: true }); } catch (e) {}
  }
  bg.addEventListener('pointerdown', (e) => { if (e.target === bg) close(); });
  document.body.append(bg); document.documentElement.classList.add('noscroll'); addEventListener('keydown', key); draw();
}

function showAsk() { $('hero').classList.remove('hide', 'step2'); $('est').classList.add('hide'); $('run').classList.add('hide'); $('done').classList.add('hide'); if (!ytStop(normLink($('url').value).url)) setHint(costNote()); }
let bal = null;
// senza accesso: "Dal browser: da 2,99 €…" con la ricarica piu' piccola del catalogo (il "pass" del mockup)
function minPack(cost) {
  const ps = ((CAT && CAT.packs) || []).slice().sort((a, b) => a.price_eur - b.price_eur);
  return cost ? ps.find((x) => Number(x.credits) >= cost) || null : ps[0] || null;
}
function webPrice() {
  const p = CAT && (CAT.packs || []).slice().sort((a, b) => a.price_eur - b.price_eur)[0];
  return p ? L.v2.webPrice.replace('{p}', eur(p.price_eur)) : '{note}';
}
function costNote() { return S && PAID !== false ? L.costNote.replace('{n}', perHour).replace('{m}', String(Math.round(perHour / 6) / 10).replace('.', LANG === 'en' ? '.' : ',')).replace('{b}', bal == null ? '…' : bal) : webPrice(); }

let editKey = null;   // modifica in corso gia' disegnata (lavoro:clip)
async function poll(id, now) {
  clearTimeout(timer);
  try {
    const r = await call('status', { job: id });
    bal = r.balance; showSignedIn(bal);
    current = r.job;
    if (current.status === 'done' && current.expired) { showAsk(); $('url').value = isUp(current) || noYt(current) ? '' : current.url; setHint(noYt(current) ? V.ytExp : L.expired); loadHist(); return; }
    if (current.status === 'done') {
      $('hero').classList.add('hide');
      step('clip_done', current.id);
      const was = editingN; editingN = current.editing ? current.editing.n : null;
      // durante una modifica si aggiorna solo la barra della clip che si sta rifacendo: niente pagina ridisegnata ogni 4 secondi
      const busyEl = current.editing && editKey === id + ':' + current.editing.n ? document.querySelector('.vbusy span:last-child') : null;
      if (busyEl) busyEl.textContent = (tx(current.editing.message, '') || '') + ' · ' + Math.round((current.editing.progress || 0) * 100) + '%';
      else if (!(document.querySelector('.edlg'))) { renderDone(current); editKey = current.editing ? id + ':' + current.editing.n : null; }
      if (current.editing) { timer = setTimeout(() => poll(id), 4000); return; }
      editKey = null;
      if (was != null && !current.editErr) toast(L.ed.done);
      loadHist(); return;
    }
    $('hero').classList.add('hide');
    renderRun(current);
    if (current.status === 'queued' || current.status === 'running') timer = setTimeout(() => poll(id), 4000);
    else loadHist();
  } catch (e) {
    if (e.message === 'auth') return;
    if (e.net) timer = setTimeout(() => poll(id), 6000);
    else { showAsk(); setHint(e.message, true); }
  }
}

let editingN = null;
function toast(t) { const d = document.createElement('div'); d.className = 'hint'; d.setAttribute('role', 'status'); d.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:60;background:#13224A;color:#F2F6FF;padding:10px 16px;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.4)'; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2600); }
// ---- ricariche e abbonamenti (pagamento su Stripe; i crediti arrivano solo dal webhook firmato)
const PAYFN = SB + '/functions/v1/pay';
const LANG = document.documentElement.lang === 'en' ? 'en' : 'it';
let CAT = null;
async function payCall(body) {
  const t = await token();
  if (!t) { login(); throw new Error('auth'); }
  let r;
  try { r = await fetch(PAYFN, { method: 'POST', headers: { Authorization: 'Bearer ' + t, apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }
  catch (e) { throw noNet(); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) { S = null; store.set('nf.sess', null); showSignedOut(); login(); throw new Error('auth'); }
  if (!r.ok) { const x = new Error(tx(j.error && j.error.message) || L.err); x.code = j.code || (j.error && j.error.code); throw x; }
  return j;
}
async function catalog() {
  if (CAT) return CAT;
  const r = await fetch(PAYFN, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'catalog' }), signal: stopAt(20000) }).catch(() => { throw new Error(L.buy.loadErr); });
  if (!r.ok) throw new Error(L.buy.loadErr);
  CAT = await r.json();
  return CAT;
}
const eur = (v) => new Intl.NumberFormat(LANG === 'en' ? 'en-IE' : 'it-IT', { style: 'currency', currency: 'EUR' }).format(Number(v || 0));
// ---- conversione (prova senza accesso, contatore, offerta, invito) e statistiche anonime del percorso
const PUBFN = SB + '/functions/v1/webclip-pub';
const HITFN = SB + '/functions/v1/site-hit';
const CV = L.cv;
// visite anonime per il pannello (niente cookie, niente dati personali); chi le ha spente nella finestra dei cookie (consenso.js) o chiede di non
// essere tracciato non viene contato, e nel browser non restano segni
const counts = () => !!(window.NFConsenso && NFConsenso.puo('statistiche'));
function hit(k, d) {
  if (!counts()) return;
  try {
    const q = new URLSearchParams(location.search);
    const b = JSON.stringify({ k, d: d || '', p: location.pathname, l: LANG, r: document.referrer, us: q.get('utm_source'), um: q.get('utm_medium'), uc: q.get('utm_campaign'), w: innerWidth });
    if (!(navigator.sendBeacon && navigator.sendBeacon(HITFN, b))) fetch(HITFN, { method: 'POST', body: b, keepalive: true, mode: 'no-cors' }).catch(() => {});
  } catch (e) { /* le statistiche non devono mai rompere la pagina */ }
}
// un passo del percorso conta una volta per scheda (o per lavoro)
function step(d, key) { const k = 'nf.step.' + d + (key ? '.' + key : ''); if (!counts() || once.get(k)) return; once.set(k, '1'); hit('tab', d); }
async function pub(op, body, auth) {
  const h = { apikey: KEY, 'Content-Type': 'application/json' };
  if (auth) { const t = await token(); if (!t) throw new Error('auth'); h.Authorization = 'Bearer ' + t; }
  let r;
  try { r = await fetch(PUBFN, { method: 'POST', headers: h, body: JSON.stringify(Object.assign({ op }, body || {})), signal: stopAt(op === 'peek' ? 70000 : 0) }); }
  catch (e) { throw noNet(); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const x = new Error(tx(j.error) || L.err); x.code = j.code; throw x; }
  return j;
}
const fmtH = (min) => { min = Math.max(1, Math.round(min)); return min >= 60 ? (Math.round(min / 6) / 10).toString().replace('.', LANG === 'en' ? '.' : ',') + ' h' : min + ' min'; };
const leftTxt = (ms) => { const t = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, x = t % 60; return (h ? h + 'h ' : '') + String(m).padStart(h ? 2 : 1, '0') + 'm ' + String(x).padStart(2, '0') + 's'; };
let PROOF = '';   // "N clip create questa settimana": anche vicino al pulsante di pagamento
async function loadProof() {
  try {
    const r = await pub('stats');
    // il numero si mostra solo quando dice qualcosa (sotto le 30 clip meglio niente)
    const w = Number(r.week) || 0, t = Number(r.total) || 0, n = w >= 30 ? w : t >= 30 ? t : 0;
    if (!n) return;
    const txt = (w >= 30 ? CV.proofW : CV.proofT).split('{n}');
    PROOF = txt.join(n.toLocaleString(LANG === 'en' ? 'en' : 'it'));
    $('proofn').innerHTML = esc(txt[0]) + '<b>' + n.toLocaleString(LANG === 'en' ? 'en' : 'it') + '</b>' + esc(txt[1] || '');
    $('proof').classList.remove('hide');
  } catch (e) {}
}
// prova senza accesso: si vede il video, quanto costa e che e' gratis; l'accesso con Google solo quando si crea
let peekFor = null;
// con YouTube spento sul sito (youtube.py) il link si ferma qui, prima di chiedere al server: di un video che non si può usare non si mostra nessun prezzo
function ytStop(url) {
  if (!noYt({ url })) return false;
  peekFor = estFor = null; $('hero').classList.remove('step2'); $('est').classList.add('hide'); $('go').disabled = false; setHint(V.ytStop, true);
  return true;
}
async function peek(url) {
  const box = $('est'), b = $('go');
  if (peekFor === url && !box.classList.contains('hide')) return;
  step('clip_paste');
  if (ytStop(url)) return;
  peekFor = url; box.classList.add('hide'); setHint(L.checking); b.disabled = true;
  try {
    const r = await pub('peek', { url });
    await catalog().catch(() => null);
    if (peekFor !== url) return;            // anche mentre arrivava il listino può essere entrato un altro link
    const pk = minPack(r.cost);
    box.innerHTML = (r.thumbnail ? '<img src="' + esc(r.thumbnail) + '" alt="" referrerpolicy="no-referrer">' : '<span class="ph"></span>')
      + '<div><h3>' + esc(r.title || url) + '</h3><p class="meta">' + esc([r.channel, fmtDur(r.duration)].filter(Boolean).join(' · ')) + '</p>'
      + '<p class="cost"><b>' + esc(CV.peekCost.replace('{c}', r.cost)) + '</b></p></div>'
      // sul web le clip non sono mai gratis: si dice subito quanto serve per questo video (gratis nell'app)
      + '<p class="pk">' + esc(pk ? V.peekPay.replace('{p}', eur(pk.price_eur)) : CV.peekPw) + '</p>'
      + '<div class="acts"><button class="btn btn-primary" id="peekgo" type="button">' + esc(CV.peekGoPaid) + '</button><button class="link" id="estno" type="button">' + esc(L.estChange) + '</button></div>';
    box.classList.remove('hide'); setHint('');
    $('peekgo').onclick = () => { once.set('nf.pending', url); step('clip_login'); setHint(L.loginFirst); login(); };
    $('estno').onclick = () => { box.classList.add('hide'); peekFor = null; setHint(webPrice()); $('url').select(); };
  } catch (e) {
    if (peekFor !== url) return;
    peekFor = null;
    // se la lettura non riesce si entra comunque: la stima vera la fa la pagina dopo l'accesso
    if (e.code === 'rate' || e.code === 'down' || e.code === 'off') { once.set('nf.pending', url); setHint(L.loginFirst); setTimeout(login, 900); }
    else setHint(e.message, true);
  } finally { b.disabled = false; }
}
// offerta della prima ricarica (24 ore, si apre quando i crediti non bastano)
// PLANOFF: l'offerta su un piano in primo piano; PLANOFFS: una per piano (es. lo sconto sul primo mese di tutti i piani)
let OFF = null, PLANOFF = null, PLANOFFS = [], offAt = 0;
const offLive = (o) => !!(o && o.endsAt && Date.parse(o.endsAt) > Date.now() && o.left !== 0);
const planOff = (pid) => PLANOFFS.find((o) => o.plan === pid && offLive(o)) || null;
// lo sconto delle prime ore: il conto parte la prima volta che una persona entra (una volta sola, lo tiene il server). Le offerte si chiedono dopo
let hoursP = null, hoursFor = '';
function startHours() {
  const m = S ? me().email : '';
  if (!m) return Promise.resolve();
  if (!hoursP || hoursFor !== m) { hoursFor = m; hoursP = Promise.race([rpc('first_hours_open').catch(() => {}), new Promise((k) => setTimeout(k, 4000))]); }
  return hoursP;
}
// quanto manca allo sconto su tutti i piani, solo quando scade davvero presto
const offLeft = () => { const e = Math.min(...PLANOFFS.filter(offLive).map((o) => Date.parse(o.endsAt))); return e - Date.now() < 3 * 86400000 ? ' <span class="offl" data-offleft="' + e + '">' + esc(CV.offEnds.replace('{t}', leftTxt(e - Date.now()))) + '</span>' : ''; };
setInterval(() => {
  const el = document.querySelector('[data-offleft]'); if (!el) return;
  const ms = Number(el.dataset.offleft) - Date.now();
  if (ms > 0) { document.querySelectorAll('[data-offleft]').forEach((x) => { x.textContent = CV.offEnds.replace('{t}', leftTxt(ms)); }); return; }
  // finito con la pagina aperta: si ridisegna coi prezzi pieni
  document.querySelectorAll('[data-offleft]').forEach((x) => x.remove());
  PLANOFFS = PLANOFFS.filter(offLive); if (!offLive(PLANOFF)) PLANOFF = null;
  paintSide();
  if (view === 'plans') paintPlans(); else if (estFor) { const u = estFor; estFor = null; estimate(u); }
}, 1000);
async function getOffer(need, want) {
  if (!want && Date.now() - offAt < 60000 && (OFF || !need)) return OFF;
  try {
    await startHours();
    const r = await pub('offer', { need: need || 0, lang: LANG, ...(want ? { want } : {}) }, true);
    OFF = r.offer && r.offer.endsAt && Date.parse(r.offer.endsAt) > Date.now() ? r.offer : null;
    PLANOFF = offLive(r.planOffer) ? r.planOffer : null;
    // la funzione vecchia manda solo planOffer
    PLANOFFS = (Array.isArray(r.planOffers) ? r.planOffers : [r.planOffer]).filter(offLive);
    offAt = Date.now();
  } catch (e) { OFF = null; PLANOFF = null; PLANOFFS = []; }
  return OFF;
}
// offerta su un abbonamento (es. Fondatori): prezzo scontato per i primi mesi, posti contati
function planOfferHtml(o) {
  const left = o.left == null ? '' : o.left === 1 ? CV.leftOne : CV.left.replace('{n}', o.left);
  // il conto alla rovescia solo quando l'offerta scade davvero presto (un'offerta fissa, come il primo mese di Starter, non ce l'ha)
  const ms = Date.parse(o.endsAt) - Date.now(), soon = ms < 3 * 86400000;
  return '<div class="offer" data-offer>' + (o.badge && !String(o.title || '').includes(o.badge) ? '<span class="ob">' + esc(o.badge) + '</span>' : '')
    + '<h4>' + esc(o.title || '') + '</h4>' + (o.subtitle ? '<p>' + esc(o.subtitle) + '</p>' : '')
    + (soon || left ? '<p class="oc">' + (soon ? '<span data-left data-end="' + esc(o.endsAt) + '">' + esc(CV.offEnds.replace('{t}', leftTxt(ms))) + '</span>' : '') + (soon && left ? ' · ' : '') + esc(left) + '</p>' : '')
    + '<button class="btn" type="button" data-buy="offer" data-id="' + esc(o.id) + '">' + esc((o.months === 1 ? CV.offGoFirst : CV.offGoPlan).replace('{p}', eur(o.price))) + '</button></div>';
}
function offerHtml(o) {
  return '<div class="offer" data-offer>' + (o.badge && !String(o.title || '').includes(o.badge) ? '<span class="ob">' + esc(o.badge) + '</span>' : '')
    + '<h4>' + esc(o.title || '') + '</h4><p>' + esc(o.subtitle || CV.offCr.replace('{c}', Number(o.credits || 0).toLocaleString(LANG === 'en' ? 'en' : 'it')).replace('{p}', eur(o.price))) + '</p>'
    + '<p class="oc" data-left>' + esc(CV.offEnds.replace('{t}', leftTxt(Date.parse(o.endsAt) - Date.now()))) + '</p>'
    + '<button class="btn" type="button" data-buy="offer" data-id="' + esc(o.id) + '">' + esc(CV.offGo.replace('{p}', eur(o.price))) + '</button></div>';
}
// conto alla rovescia dell'offerta (si ferma da solo quando la scheda sparisce)
function tickOffer(root) {
  const el = root.querySelector('[data-offer] [data-left]'); if (!el) return;
  const end = Date.parse(el.dataset.end || (OFF && OFF.endsAt) || '');
  if (!end) return;
  const t = setInterval(() => { if (!document.body.contains(el)) { clearInterval(t); return; } const ms = end - Date.now(); if (ms <= 0) { clearInterval(t); const c = el.closest('[data-offer]'); if (c) c.remove(); return; } el.textContent = CV.offEnds.replace('{t}', leftTxt(ms)); }, 1000);
}
async function buyOffer(btn, id) {
  btn.disabled = true; const lab = btn.textContent; btn.textContent = L.buy.wait; step('clip_buy');
  try {
    const po = PLANOFFS.find((x) => x.id === id) || (PLANOFF && PLANOFF.id === id ? PLANOFF : null), isPlan = !!po, o = po || OFF;
    const info = isPlan ? { kind: 'plan_offer', name: (o && o.title) || 'NoonFrame', price: eur(o ? o.price : 0), full: o && o.fullPrice ? eur(o.fullPrice) : '' }
      : { kind: 'pack', name: nfmt(o && o.credits) + ' ' + L.buy.credits, price: eur(o ? o.price : 0) };
    const r = await payInPage({ kind: 'offer', id, period: 'month' }, info, () => { loadHist(); if (estFor && view === 'home') estimate(estFor); });
    if (r && r.changed) toast(L.buy.changed);
  } catch (e) { if (e.message !== 'auth') toast(e.message); }
  if (btn.isConnected) { btn.disabled = false; btn.textContent = lab; }
}
// dopo le clip: quanti crediti restano e cosa serve per la prossima live (a chi non ha un abbonamento)
async function nextBox(j) {
  const box = $('nxbox'); if (!box || !S) return;
  try {
    const [st, cat, hs] = await Promise.all([payCall({ op: 'status' }), catalog(), call('status', {}).catch(() => null), getOffer(0)]);
    if (st && st.sub) return;
    if (hs && hs.perHour) perHour = hs.perHour;   // costo vero al minuto (la pagina di un lavoro non lo riceve)
    const p = (cat.plans || [])[0]; if (!p || !document.body.contains(box)) return;
    const b = Number(bal) || 0, c = Number(j.credits) || Math.ceil((Number(j.duration) || 0) / 3600 * perHour);
    const mins = (cr) => fmtH(cr / Math.max(1, perHour) * 60);
    box.innerHTML = '<div class="nx-h"><h3>' + esc(CV.nxT) + '</h3><p>' + esc((c && b < c ? CV.nxLow : CV.nxD).replace('{b}', b).replace('{m}', mins(b)).replace('{c}', c)) + '</p></div>'
      + (PLANOFF ? planOfferHtml(PLANOFF)
        : '<div class="nx-plan"><p>' + esc(CV.nxPlan.replace('{p}', p.name).replace('{n}', Number(p.monthly).toLocaleString(LANG === 'en' ? 'en' : 'it')).replace('{h}', mins(p.monthly)).replace('{e}', eur(p.price_eur))) + '</p>'
          + '<button class="btn btn-primary" type="button" data-nx>' + esc(CV.nxGo) + '</button></div>');
    box.classList.remove('hide');
    const ob = box.querySelector('[data-offer] [data-buy]'); if (ob) ob.onclick = () => buyOffer(ob, PLANOFF.id);
    const nb = box.querySelector('[data-nx]'); if (nb) nb.onclick = () => openBuy({ kind: 'plan', id: p.id, period: 'month' });
    tickOffer(box);
  } catch (e) {}
}
// dopo il primo download, a chi non ha un piano: una proposta, una volta per sessione
async function maybeUpsell() {
  if (once.get('nf.upsell') || document.querySelector('.upsell')) return;
  once.set('nf.upsell', '1');
  try {
    const [st, cat] = await Promise.all([payCall({ op: 'status' }), catalog()]);
    if (st && st.sub) return;
    const p = (cat.plans || [])[0]; if (!p) return;
    await new Promise((r) => setTimeout(r, 1400));   // prima parte il download
    const d = document.createElement('div');
    d.className = 'upsell'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', CV.upT);
    d.innerHTML = '<button class="bx" type="button" data-x aria-label="' + esc(L.pf.close) + '">' + ICO.x + '</button><h3>' + esc(CV.upT) + '</h3><p>'
      + esc(CV.upD.replace('{p}', p.name + ' (' + eur(p.price_eur) + L.buy.perMonth + ')').replace('{c}', Number(p.monthly).toLocaleString(LANG === 'en' ? 'en' : 'it')).replace('{h}', fmtH(p.monthly / Math.max(1, perHour) * 60)))
      + '</p><div class="ua"><button class="btn btn-primary btn-sm" type="button" data-go>' + esc(CV.upGo) + '</button><button class="btn btn-ghost btn-sm" type="button" data-x>' + esc(CV.upNo) + '</button></div>';
    document.body.append(d);
    d.querySelectorAll('[data-x]').forEach((x) => x.onclick = () => d.remove());
    d.querySelector('[data-go]').onclick = () => { d.remove(); openBuy({ kind: 'plan', id: p.id, period: 'month' }); };
    setTimeout(() => { if (document.body.contains(d)) d.remove(); }, 30000);
  } catch (e) {}
}
// link dei creator: ?ref=CODICE lo tiene consenso.js, lo stesso per Studio e landing. Col consenso si ricorda 30 giorni (nf.aff) e l'indirizzo torna
// pulito; senza, resta nell'indirizzo per questa visita e attraversa l'accesso con Google insieme agli altri parametri (login()). Dopo l'accesso si
// passa una volta sola a public.aff_claim, che decide lui se vale. u = l'account per cui è già stato passato.
// Gli inviti tra amici (nf.ref) sono sospesi: un loro codice qui non dà niente, aff_claim non lo conosce
const AFF = window.NFConsenso && NFConsenso.codice;
const uid = () => { try { return JSON.parse(atob(S.at.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || ''; } catch (e) { return ''; } };
function keepRef() {
  store.set('nf.ref', null);
  const q = new URLSearchParams(location.search);
  if (!q.has('ref') || (AFF && AFF.leggi() && !AFF.salvato())) return;
  q.delete('ref'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : ''));
}
async function claimRef() {
  const x = S && AFF ? AFF.leggi() : null, u = x ? uid() : '';
  if (!u || x.u === u) return;
  try { await rpc('aff_claim', { code: x.c }); } catch (e) { if (e.status !== 400) return; }   // senza rete si riprova la prossima volta
  AFF.scrivi({ ...x, u });
}
function refBox(box) {
  rpc('web_ref').then((d) => {
    if (!d || !d.code || !document.body.contains(box)) return;
    const link = 'https://noonframe.com/' + (LANG === 'en' ? 'en/' : '') + 'clip.html?ref=' + encodeURIComponent(d.code);
    box.innerHTML = '<h3>' + esc(CV.refT) + '</h3><p>' + esc(CV.refD.replace('{c}', d.reward || 60)) + '</p>'
      + '<div class="rl"><input readonly value="' + esc(link) + '" aria-label="' + esc(CV.refT) + '"><button class="btn btn-primary btn-sm" type="button" data-copy>' + esc(CV.refCopy) + '</button>'
      + (navigator.share ? '<button class="btn btn-ghost btn-sm" type="button" data-share>' + esc(CV.refShare) + '</button>' : '') + '</div>'
      + '<small>' + esc(CV.refStat.replace('{n}', d.invited || 0).replace('{r}', d.rewarded || 0) + ' · ' + CV.refMax.replace('{m}', d.max || 20)) + '</small>';
    box.classList.remove('hide');
    const inp = box.querySelector('input'), cp = box.querySelector('[data-copy]');
    inp.onfocus = () => inp.select();
    cp.onclick = async () => { try { await navigator.clipboard.writeText(link); } catch (e) { inp.select(); try { document.execCommand('copy'); } catch (x) {} } cp.textContent = CV.refCopied; setTimeout(() => { cp.textContent = CV.refCopy; }, 2000); };
    const sh = box.querySelector('[data-share]'); if (sh) sh.onclick = () => navigator.share({ title: 'NoonFrame', text: CV.refShareT, url: link }).catch(() => {});
  }).catch(() => {});
}
// ---- funzioni del database con l'accesso dell'utente (profilo, feedback)
async function rpc(fn, body) {
  const t = await token();
  if (!t) { showSignedOut(); throw new Error('auth'); }
  let r;
  try { r = await fetch(SB + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { Authorization: 'Bearer ' + t, apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }); }
  catch (e) { throw noNet(); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401) { S = null; store.set('nf.sess', null); showSignedOut(); throw new Error('auth'); }
  if (!r.ok) throw Object.assign(new Error(j && j.message && !/^auth$/.test(j.message) ? tx(j.message) : L.err), { status: r.status });
  return j;
}
const DISCORD = 'https://discord.gg/5cQvNEBfee';
const fmtDay = (iso) => { try { return new Date(iso).toLocaleDateString(LANG === 'en' ? 'en-GB' : 'it-IT', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return ''; } };
function dialog(cls, label, html) {
  const dlg = document.createElement('div');
  dlg.className = 'edlg ' + cls;
  dlg.innerHTML = '<div class="ebox" role="dialog" aria-modal="true" aria-label="' + esc(label) + '"><button class="bx" type="button" data-close aria-label="' + esc(L.pf.close) + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' + html + '</div>';
  document.body.append(dlg);
  const prev = document.activeElement;
  const close = () => { dlg.remove(); document.removeEventListener('keydown', onKey); try { prev && prev.focus(); } catch (e) {} };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) close(); });
  setTimeout(() => { const f = dlg.querySelector('[data-focus]') || dlg.querySelector('.bx'); try { f.focus(); } catch (e) {} }, 30);
  return { dlg, close };
}
// eliminare l'account: conferma nello stesso pannello, poi abbonamento chiuso, clip e dati cancellati (funzione "account")
function askDelete(body, w, sub, close) {
  const P = L.pf, cr = Number(w && w.balance || 0);
  const prev = Array.from(body.childNodes);
  const box = document.createElement('div');
  box.className = 'pdelbox'; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-labelledby', 'pdelt');
  box.innerHTML = '<h3 id="pdelt">' + esc(P.delT) + '</h3><p>' + esc(P.delP) + (cr > 0 ? ' ' + esc(P.delCr.replace('{n}', cr.toLocaleString(LANG === 'en' ? 'en' : 'it'))) : '') + '</p>'
    + (sub && !sub.ends ? '<p>' + esc(P.delSub) + '</p>' : '')
    + '<p class="bmsg err" id="pdelerr" hidden></p><div class="pdel-a"><button class="btn btn-sm pdelgo" type="button" id="pdelgo">' + esc(P.delGo) + '</button><button class="btn btn-ghost btn-sm" type="button" id="pdelno">' + esc(P.delNo) + '</button></div>';
  body.replaceChildren(box);
  const go = box.querySelector('#pdelgo'), no = box.querySelector('#pdelno'), err = box.querySelector('#pdelerr');
  no.focus();
  no.onclick = () => { body.replaceChildren(...prev); const d = body.querySelector('#pdel'); if (d) d.focus(); };
  go.onclick = async () => {
    go.disabled = true; no.disabled = true; go.textContent = P.delWait; err.hidden = true;
    try {
      const t = await token();
      if (!t) throw new Error('auth');
      const r = await fetch(SB + '/functions/v1/account', { method: 'POST', headers: { Authorization: 'Bearer ' + t, apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ op: 'delete', confirm: 'ELIMINA' }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(tx(j.error) || L.err);
      S = null; store.set('nf.sess', null); close(); showSignedOut(); toast(P.delOk); setTimeout(() => { location.href = location.pathname; }, 2700);
    } catch (e) {
      err.textContent = e.message === 'auth' ? L.err : (e.message || L.err); err.hidden = false;
      go.disabled = false; no.disabled = false; go.textContent = P.delGo;
    }
  };
}
function openProfile() {
  if (!S) { login(); return; }
  if (document.querySelector('.pdlg')) return;
  const P = L.pf, m = me();
  const { dlg, close } = dialog('pdlg', P.title, '<div class="phead"><span class="pav">' + (m.pic ? '<img src="' + esc(m.pic) + '" alt="" referrerpolicy="no-referrer">' : '') + '<b>' + esc(((m.name || m.email || '?').trim()[0] || '?').toUpperCase()) + '</b></span>'
    + '<div class="pwho"><h2>' + esc(m.name || m.email.split('@')[0]) + '</h2><p>' + esc(m.email) + '</p><p class="psince" id="psince"></p></div></div><div class="pbody" id="pbody"><p class="bsecure">' + esc(P.load) + '</p></div>');
  const img = dlg.querySelector('.pav img'); if (img) { img.onload = () => dlg.querySelector('.pav b').classList.add('hide'); img.onerror = () => img.remove(); }
  const body = dlg.querySelector('#pbody');
  rpc('web_profile').then((d) => {
    const w = d.wallet || { balance: bal || 0, plan: 'free' }, sub = d.sub, c = d.clips || {};
    if (d.since) dlg.querySelector('#psince').textContent = P.since.replace('{d}', fmtDay(d.since));
    bal = w.balance; showSignedIn(bal);
    const hrs = (c.minutes || 0) >= 60 ? (Math.round((c.minutes || 0) / 6) / 10).toString().replace('.', LANG === 'en' ? '.' : ',') + ' h' : (c.minutes || 0) + ' min';
    const paid = w.plan && w.plan !== 'free';
    const planLine = sub ? (sub.ends ? P.ends.replace('{d}', fmtDay(sub.ends)) : sub.renews ? P.renews.replace('{d}', fmtDay(sub.renews)) : '') : '';
    const st = (r) => '<span class="rst ' + esc(r.status) + '">' + esc(P.st[r.status] || r.status) + (r.status === 'fatta' && r.version && r.version !== 'web' ? ' · ' + esc(P.inVer.replace('{v}', r.version)) : '') + '</span>';
    body.innerHTML = '<div class="pstats"><div><b>' + Number(w.balance || 0).toLocaleString(LANG === 'en' ? 'en' : 'it') + '</b><span>' + esc(P.credits) + '</span></div><div><b>' + (c.clips || 0) + '</b><span>' + esc(P.clips) + '</span></div><div><b>' + esc(hrs) + '</b><span>' + esc(P.hours) + '</span></div></div>'
      + '<div class="pplan"><div><span class="muted">' + esc(P.plan) + '</span><b>' + esc(paid ? (d.planName || w.plan) : P.free) + '</b>' + (planLine ? '<small>' + esc(planLine) + '</small>' : '') + '</div>'
      + '<div class="pplan-a"><button class="btn btn-primary btn-sm" type="button" id="ptop">' + esc(paid ? P.topup : P.upgrade) + '</button>' + (sub ? '<button class="btn btn-ghost btn-sm" type="button" id="pman">' + esc(P.manage) + '</button>' : '') + '</div></div>'
      + '<section class="prep"><div class="prep-h"><h3>' + esc(P.reports) + '</h3><button class="link" type="button" id="pfb">' + esc(P.newFb) + '</button></div>'
      + ((d.reports || []).length ? '<ul>' + d.reports.map((r) => '<li><div class="prep-t"><span class="rk ' + esc(r.kind) + '">' + esc(P.kinds[r.kind] || r.kind) + '</span>' + st(r) + '<time>' + esc(fmtDay(r.at)) + '</time></div><p>' + esc(r.text) + '</p>'
          + (r.replies || []).map((x) => '<div class="prep-r"><b>' + esc(P.reply) + '</b><p>' + esc(x.body) + '</p></div>').join('') + '</li>').join('') + '</ul>'
        : '<p class="muted pempty">' + esc(P.noReports) + '</p>') + '</section>'
      + '<nav class="plinks"><a href="' + DISCORD + '" target="_blank" rel="noopener noreferrer"><b>' + esc(P.discord) + '</b><span>' + esc(P.discordD) + '</span></a>'
      + (mobile ? '' : '<a href="{dl}"><b>' + esc(P.app) + '</b><span>' + esc(P.appD) + '</span></a>') + '</nav>'
      + '<div class="pfoot"><button class="link plogout" type="button" id="pout">' + esc(P.logout) + '</button><button class="link pdel" type="button" id="pdel">' + esc(P.del) + '</button></div>';
    body.querySelector('#pdel').onclick = () => askDelete(body, w, sub, close);
    body.querySelector('#ptop').onclick = () => { close(); openBuy(paid ? { kind: 'pack', id: '' } : null); };
    const pm = body.querySelector('#pman'); if (pm) pm.onclick = async () => { pm.disabled = true; try { const r = await payCall({ op: 'portal' }); if (r.url && /^https:\/\/(billing\.stripe\.com|[a-z0-9-]+\.lemonsqueezy\.com)\//.test(r.url)) { location.href = r.url; return; } } catch (e) { if (e.message !== 'auth') toast(e.message); } pm.disabled = false; };
    body.querySelector('#pfb').onclick = () => { close(); openFeedback(); };
    body.querySelector('#pout').onclick = logout;
  }).catch((e) => { if (e.message === 'auth') { close(); return; } body.innerHTML = '<p class="bmsg err">' + esc(e.message) + '</p><button class="link plogout" type="button" id="pout">' + esc(P.logout) + '</button>'; body.querySelector('#pout').onclick = logout; });
}
// immagine allegata: ridotta nel browser (lato lungo 1600 px, JPEG) prima di mandarla
function shrinkImage(file) {
  return new Promise((res, rej) => {
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type) || file.size > 25e6) { rej(new Error('img')); return; }
    const fr = new FileReader();
    fr.onerror = () => rej(new Error('img'));
    fr.onload = () => { const im = new Image();
      im.onload = () => { const k = Math.min(1, 1600 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', 0.82)); };
      im.onerror = () => rej(new Error('img')); im.src = fr.result; };
    fr.readAsDataURL(file);
  });
}
function openFeedback(kind) {
  if (!S) { setHint(L.fb.login); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {} setTimeout(login, 900); return; }
  if (document.querySelector('.fdlg')) return;
  const F = L.fb;
  let k = kind === 'bug' ? 'bug' : 'idea', shot = null;
  const job = new URLSearchParams(location.search).get('job');
  const { dlg, close } = dialog('fdlg', F.title, '<div class="fhead"><h2>' + esc(F.title) + '</h2><p>' + esc(F.lead) + '</p></div><div class="fbody" id="fbody"></div>');
  const body = dlg.querySelector('#fbody');
  const form = () => {
    body.innerHTML = '<div class="fkinds" role="radiogroup">' + Object.entries(F.kinds).map(([id, [t, d]]) => '<button type="button" role="radio" class="fkind ' + id + '" data-k="' + id + '" aria-checked="' + (k === id) + '"><b>' + esc(t) + '</b><span>' + esc(d) + '</span></button>').join('') + '</div>'
      + '<textarea id="ftext" maxlength="4000" rows="5" data-focus placeholder="' + esc(F.ph[k]) + '" aria-label="' + esc(F.title) + '"></textarea>'
      + '<div class="fextra"><label class="fshot"><input type="file" accept="image/png,image/jpeg,image/webp" id="ffile" hidden><span id="fshotl">' + esc(F.shot) + '</span></label>'
      + (job && /^[0-9a-f-]{36}$/i.test(job) ? '<label class="tog fjob"><input type="checkbox" id="fjob" checked> ' + esc(F.job) + '</label>' : '') + '</div>'
      + '<p class="fmsg" id="fmsg" role="status"></p><div class="fact"><button class="btn btn-primary" type="button" id="fsend">' + esc(F.send) + '</button></div>';
    const ta = body.querySelector('#ftext');
    try { const draft = once.get('nf.fbdraft'); if (draft) ta.value = draft; } catch (e) {}
    ta.addEventListener('input', () => once.set('nf.fbdraft', ta.value));
    body.querySelectorAll('[data-k]').forEach((b) => b.onclick = () => { k = b.dataset.k; body.querySelectorAll('[data-k]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); ta.placeholder = F.ph[k]; ta.focus(); });
    const fl = body.querySelector('#ffile'), lbl = body.querySelector('#fshotl');
    const paintShot = () => { lbl.innerHTML = shot ? '<img src="' + shot + '" alt=""> ' + esc(F.shotOk) + ' · <u>' + esc(F.shotRm) + '</u>' : esc(F.shot); };
    fl.onchange = async () => { const f = fl.files && fl.files[0]; fl.value = ''; if (!f) return; try { shot = await shrinkImage(f); } catch (e) { shot = null; } paintShot(); };
    lbl.parentNode.addEventListener('click', (e) => { if (shot && e.target.tagName === 'U') { e.preventDefault(); shot = null; paintShot(); } });
    paintShot();
    const send = body.querySelector('#fsend'), msg = body.querySelector('#fmsg');
    send.onclick = async () => {
      const tx = ta.value.trim();
      if (tx.length < 3) { msg.textContent = F.short; msg.className = 'fmsg err'; ta.focus(); return; }
      send.disabled = true; send.textContent = F.sending; msg.textContent = ''; msg.className = 'fmsg';
      const jb = body.querySelector('#fjob');
      try {
        await rpc('web_feedback', { p: { kind: k, text: tx, image: shot, job: jb && jb.checked ? job : null, screen: job ? 'clip-web-job' : 'clip-web', ua: navigator.userAgent, lang: LANG, w: innerWidth, h: innerHeight,
          os: (/(Android|iPhone|iPad|Windows|Mac OS X|Linux)/.exec(navigator.userAgent) || ['web'])[0] } });
        once.set('nf.fbdraft', null);
        body.innerHTML = '<div class="fok"><span class="fok-i"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg></span><h3>' + esc(F.ok) + '</h3><p>' + esc(F.okD) + '</p>'
          + '<div class="fact"><button class="btn btn-primary" type="button" id="fsee">' + esc(F.see) + '</button><button class="btn btn-ghost" type="button" id="fagain">' + esc(F.again) + '</button></div></div>';
        body.querySelector('#fsee').onclick = () => { close(); openProfile(); };
        body.querySelector('#fagain').onclick = () => { shot = null; form(); };
      } catch (e) {
        if (e.message === 'auth') { close(); return; }
        msg.textContent = e.message; msg.className = 'fmsg err'; send.disabled = false; send.textContent = F.send;
      }
    };
  };
  form();
}

// ---- Crediti e piani (pagina, stile del tool): prezzi veri dal catalogo, ore di live al costo del web, un colore per piano.
// Si paga dentro la pagina (modulo di Stripe in paga.html); i crediti arrivano solo dal webhook firmato, come prima.
function openBuy(want) {
  if (!S) { login(); return; }
  setView('plans', { want });
}
let PS = null;   // stato della pagina dei piani
async function renderPlans(want) {
  const el = $('v-plans'), B = L.buy;
  el.innerHTML = '<div class="pl"><div class="vh"><h2>' + esc(V.plansT) + '</h2></div><p class="bsecure">' + esc(B.load) + '</p></div>';
  PS = { want: want || null, period: want && want.period === 'year' ? 'year' : 'month', sub: null, note: null, off: null };
  try {
    const [, st, hs, o] = await Promise.all([catalog(), payCall({ op: 'status' }).catch(() => ({})), call('status', {}).catch(() => null), getOffer(0, want && want.kind === 'offer' ? want.id : null)]);
    if (hs) { perHour = hs.perHour || perHour; showSignedIn(hs.balance); }
    PS.sub = (st && st.sub) || null; PS.off = o;
  } catch (e) {
    if (e.message === 'auth') return;
    el.querySelector('.bsecure').outerHTML = '<p class="bmsg err">' + esc(e.message || B.loadErr) + '</p>';
    return;
  }
  paintPlans();
}
function paintPlans() {
  const el = $('v-plans'), B = L.buy, c = CAT || { plans: [], packs: [] };
  if (!PS || view !== 'plans') return;
  const plans = c.plans || [], packs = c.packs || [], sub = PS.sub, mineId = sub ? sub.plan : 'free', mine = plans.find((p) => p.id === mineId);
  const top = topPlan(plans), hasYear = plans.some((p) => p.price_year_eur), yearly = hasYear && PS.period === 'year';
  const fm = Math.max(0, ...plans.map((p) => (p.price_year_eur && p.price_eur ? Math.round(12 - p.price_year_eur / p.price_eur) : 0)));
  const save = Math.max(0, ...plans.map((p) => (p.price_year_eur && p.price_eur ? Math.round((1 - p.price_year_eur / (p.price_eur * 12)) * 100) : 0)));
  const perks = (x) => (LANG === 'en' ? x.perks_en : x.perks) || [];
  const hero = (cr, cls, label) => { const h = liveHrs(cr); return '<div class="' + cls + '"><b>' + esc(h || nfmt(cr)) + '</b><span>' + esc(h ? label : B.credits) + '</span></div>'; };
  const b = Number(bal) || 0, frac = Math.max(0, Math.min(1, mine && mine.monthly ? b / mine.monthly : b / Math.max(b, perHour)));
  let h = '<div class="pl ' + (mine ? tone(plans, mine) : '') + '"><div class="vh"><h2>' + esc(V.plansT) + '</h2><p>' + esc(V.plansD.replace('{n}', nfmt(perHour))) + '</p>' + (V.ytNo ? '<p class="yt-no">' + esc(V.ytNo) + '</p>' : '') + '</div>';
  if (PS.note) h += '<div class="bmsg' + (PS.note.err ? ' err' : '') + '" role="status"><span>' + esc(PS.note.t) + '</span>' + (PS.note.portal ? '<button class="btn btn-ghost btn-sm" type="button" data-portal>' + esc(B.manage) + '</button>' : '') + '</div>';
  // sconto su piu' piani: niente riquadro in cima, lo dice l'intestazione degli abbonamenti e i prezzi sono nelle schede
  // (se il link di un'email chiede un'offerta precisa, si mostra quella)
  const allOff = PLANOFFS.length > 1 && !(PS.want && PS.want.kind === 'offer') && !sub;
  if (!allOff) { if (PLANOFF) h += planOfferHtml(PLANOFF); else if (PS.off) h += offerHtml(PS.off); }
  // il tuo piano e i crediti che hai
  h += '<div class="pl-me"><div class="pl-me-l"><span>' + esc(V.meT) + '</span><b>' + esc(mine ? mine.name : V.free) + '</b><small>' + esc(mine ? V.meNext : V.meFree) + '</small></div>'
    + '<div class="pl-me-r"><div class="pl-me-row"><b>' + nfmt(b) + ' ' + esc(B.credits) + '</b><span>' + esc(liveHrs(b) ? liveHrs(b) + ' ' + V.ofLive : '') + '</span></div><div class="pl-me-bar"><i style="width:' + (frac * 100).toFixed(1) + '%"></i></div></div></div>';
  // abbonamenti
  if (plans.length) {
    const offNow = allOff && !yearly;   // con l'annuale lo sconto sul primo mese non vale
    h += '<div class="pl-sh"><div><h3>' + esc(V.subsT) + (offNow ? '<em class="pl-tag">' + esc(V.offTag) + '</em>' : '') + '</h3><p>' + esc(offNow ? V.offAllD : V.subsD) + (offNow ? offLeft() : '') + '</p></div>'
      + (hasYear ? '<div class="pl-per" role="tablist"><button type="button" role="tab" data-per="month" class="' + (yearly ? '' : 'on') + '" aria-selected="' + !yearly + '">' + esc(V.monthly) + '</button>'
        + '<button type="button" role="tab" data-per="year" class="' + (yearly ? 'on' : '') + '" aria-selected="' + yearly + '">' + esc(V.yearly) + (fm >= 2 ? '<em>' + esc(V.freeMo.replace('{n}', fm)) + '</em>' : save ? '<em>−' + save + '%</em>' : '') + '</button></div>' : '') + '</div>';
    h += '<div class="pl-grid">' + plans.map((p) => {
      const isMine = p.id === mineId && (!sub || (sub.period || 'month') === (yearly ? 'year' : 'month')), hl = !isMine && top && p.id === top.id;
      const y = yearly && p.price_year_eur, po = !yearly && !sub ? planOff(p.id) : null;
      const price = y ? Math.round(p.price_year_eur / 12 * 100 + 1e-6) / 100 : po ? po.price : p.price_eur;
      return '<div class="pl-card ' + tone(plans, p) + (isMine ? ' mine' : hl ? ' hl' : '') + '">'
        + '<div class="pl-top"><b class="pl-name">' + esc(p.name) + '</b>' + (isMine ? '<span class="pl-badge">' + esc(V.mine) + '</span>' : hl ? '<span class="pl-badge main">' + esc(V.popular) + '</span>' : '') + '</div>'
        + '<div>' + hero(p.monthly, 'pl-hrs', V.ofLiveMo) + (liveHrs(p.monthly) ? '<div class="pl-crl">' + esc(V.crMo.replace('{n}', nfmt(p.monthly))) + '</div>' : '') + '</div>'
        + '<i class="pl-div"></i>'
        + '<div><div class="pl-price"><b>' + esc(eur(price)) + '</b><span>' + esc(V.perMo) + '</span>' + (y || po ? '<s>' + esc(eur(p.price_eur)) + '</s>' : '') + (po && po.badge ? '<em>' + esc(po.badge) + '</em>' : '') + '</div>'
        + '<div class="pl-bill">' + esc(y ? V.billY.replace('{p}', eur(p.price_year_eur)) : po ? V.firstMo.replace('{p}', eur(p.price_eur) + V.perMo) : V.billM) + '</div></div>'
        + '<ul class="pl-perks">' + perks(p).slice(0, 4).map((k) => '<li>' + ICO.tick + '<span>' + esc(k) + '</span></li>').join('') + '</ul>'
        + (isMine ? '<button class="pl-btn mine" type="button" disabled>' + esc(V.current) + '</button>'
          : '<button class="pl-btn' + (hl ? ' main' : '') + '" type="button" data-buy="' + (po ? 'offer' : 'plan') + '" data-id="' + esc(po ? po.id : p.id) + '" data-plan="' + esc(p.id) + '">' + esc(sub ? B.change : V.goTo.replace('{p}', p.name)) + '</button>')
        + '</div>';
    }).join('') + '</div>';
  }
  // ricariche: la scheda intera e' il pulsante
  if (packs.length) {
    const per100 = (k) => (k.price_eur / Math.max(1, k.credits)) * 100;
    const best = packs.reduce((a, k) => (!a || per100(k) < per100(a) ? k : a), null);
    h += '<div class="pl-sh"><div><h3>' + esc(V.packsT) + '</h3><p>' + esc(V.packsD) + '</p>' + (V.ytNo ? '<p class="yt-no">' + esc(V.ytNo) + '</p>' : '') + '</div></div><div class="pl-pgrid">'
      + packs.map((k, i) => {
        const tag = best && k.id === best.id ? V.best : i === 1 && packs.length > 2 ? V.conv : '';
        return '<button class="pl-pack" type="button" data-buy="pack" data-id="' + esc(k.id) + '"><span class="pl-ptag">' + (tag ? '<em>' + esc(tag) + '</em>' : '') + '</span>'
          + hero(k.credits, 'pl-phrs', V.ofLive) + '<span class="pl-pcr">' + esc(V.packCr.replace('{n}', nfmt(k.credits))) + '</span>'
          + '<span class="pl-pfoot"><b>' + esc(eur(k.price_eur)) + '</b><small>' + esc(V.per100.replace('{p}', eur(per100(k)))) + '</small></span></button>';
      }).join('') + '</div>';
  }
  h += '<p class="bguar">' + ICO.tick + '<span>' + esc(B.guar) + '</span></p>'
    + '<div class="pl-foot"><span>' + ICO.clock + esc(V.rule.replace('{n}', nfmt(perHour))) + '</span><span>' + ICO.lock + esc(V.secure) + '</span><span>' + esc(V.vat) + '</span><span>' + esc(V.anytime) + '</span>'
    + (sub ? '<button class="link" type="button" data-portal>' + esc(V.manage) + '</button>' : '') + '</div></div>';
  el.innerHTML = h;
  tickOffer(el);
  el.querySelectorAll('[data-per]').forEach((x) => x.onclick = () => { PS.period = x.dataset.per; paintPlans(); });
  el.querySelectorAll('[data-portal]').forEach((x) => x.onclick = () => portal(x));
  el.querySelectorAll('[data-buy]').forEach((x) => x.onclick = () => {
    const kind = x.dataset.buy, id = x.dataset.id;
    if (x.closest('[data-offer]')) { buyOffer(x, id); return; }
    const p = plans.find((q) => q.id === (x.dataset.plan || id)), k = packs.find((q) => q.id === id);
    const period = kind === 'plan' && yearly ? 'year' : 'month', po = kind === 'offer' ? PLANOFFS.find((o) => o.id === id) || PLANOFF : null;
    const info = kind === 'pack' && k ? { kind: 'pack', name: nfmt(k.credits) + ' ' + B.credits, det: V.packCr.replace('{n}', nfmt(k.credits)), price: eur(k.price_eur) }
      : kind === 'offer' && po ? { kind: 'plan_offer', name: 'NoonFrame ' + (p ? p.name : ''), plan: p ? p.name : '', det: V.crMo.replace('{n}', nfmt(p ? p.monthly : 0)), price: eur(po.price), full: p ? eur(p.price_eur) : '' }
      : { kind: 'plan', name: 'NoonFrame ' + (p ? p.name : ''), plan: p ? p.name : '', det: V.crMo.replace('{n}', nfmt(p ? p.monthly : 0)), price: eur(period === 'year' ? p.price_year_eur : p.price_eur) };
    buyItem({ kind, id, period }, info, x);
  });
  const f = el.querySelector('.pl-card.hl [data-buy]'); if (f && PS.want) try { f.focus({ preventScroll: true }); } catch (e) {}
  if (PS.want && PS.want.kind === 'pack') { const pk = el.querySelector('.pl-pgrid'), pt = pk && pk.previousElementSibling; if (pk) { if (pk.offsetHeight + 2 * (pt.offsetHeight + 78) > innerHeight) pt.scrollIntoView({ block: 'start' }); else pk.scrollIntoView({ block: 'center' }); } PS.want = null; }
}
// pagina sicura dell'abbonamento (Stripe o Lemon Squeezy): carta, fatture, disdetta
async function portal(btn) {
  if (btn) btn.disabled = true;
  try { const r = await payCall({ op: 'portal' }); if (r.url && /^https:\/\/(billing\.stripe\.com|[a-z0-9-]+\.lemonsqueezy\.com)\//.test(r.url)) { location.href = r.url; return; } }
  catch (e) { if (e.message !== 'auth' && PS) { PS.note = { t: e.message, err: true }; paintPlans(); } }
  if (btn) btn.disabled = false;
}
async function buyItem(item, info, btn) {
  const all = $('v-plans').querySelectorAll('[data-buy]');
  all.forEach((x) => { x.disabled = true; });
  step('clip_buy');
  try {
    const r = await payInPage(item, info, () => { loadPlan(true); if (view === 'plans') renderPlans(null); });
    if (r && r.changed) { PS.note = { t: L.buy.changed }; setTimeout(loadHist, 3000); loadPlan(true); paintPlans(); return; }
  } catch (e) {
    if (e.message === 'auth') return;
    // ha gia' un abbonamento fatto altrove: si gestisce dalla pagina dell'abbonamento
    PS.note = e.code === 'other_provider' || e.code === 'has_plan' || e.code === 'same_plan' ? { t: e.code === 'same_plan' ? e.message : L.buy.hasSub, portal: true } : { t: e.message, err: e.code !== 'sales_soon' };
    paintPlans(); return;
  }
  all.forEach((x) => { if (!x.classList.contains('mine')) x.disabled = false; });
}
// pagamento: prima dentro la pagina (modulo di Stripe), se non e' attivo come prima sulla pagina di Stripe.
// onCredited: quando il server conferma i crediti (anche dopo che il foglio e' stato chiuso)
async function payInPage(item, info, onCredited) {
  let r;
  try { r = await payCall({ op: 'buy', item, lang: LANG, back: 'clip', ui: 'elements' }); }
  catch (e) { if (e.code !== 'no_inapp') throw e; r = await payCall({ op: 'buy', item, lang: LANG, back: 'clip' }); }
  if (r.changed) return { changed: true };
  if (r.url && /^https:\/\/(checkout\.stripe\.com|[a-z0-9-]+\.lemonsqueezy\.com)\//.test(r.url)) { once.set('nf.pending', estFor || ''); location.href = r.url; return { redirect: true }; }
  const cs = String(r.clientSecret || ''), pk = String(r.pk || '');
  if (!/^cs_(live|test)_[A-Za-z0-9]+_secret_[A-Za-z0-9_%.~-]{8,512}$/.test(cs) || !/^pk_(live|test)_\w+$/.test(pk)) throw new Error(V.payNo);
  return paySheet(item, info, { cs, pk, test: !!r.test, mock: !!r.mock }, onCredited);
}
const PAY_PAGE = '{root}paga.html?v=11';
const hashOf = (o) => Object.entries(o).filter(([, v]) => v != null && v !== '').map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(String(v))).join('&');
function paySheet(item, info, k, onCredited) {
  const base = { lang: LANG, theme: document.documentElement.dataset.theme === 'light' ? 'light' : 'dark', kind: info.kind || item.kind, name: info.name, det: info.det, price: info.price, full: info.full,
    period: item.period, plan: info.plan, email: me().email, test: k.test ? '1' : '', mock: k.mock ? '1' : '' };
  const src = PAY_PAGE + '#' + hashOf({ ...base, cs: k.cs, pk: k.pk, po: location.origin, embed: '1' });
  const before = { balance: Number(bal) || 0, plan: PLANID };
  return new Promise((resolve) => {
    let busy = false, paid = false, closed = false, polling = false, credited = false, paypalUsed = false, pwin = null;
    const frame = document.createElement('iframe');
    frame.className = 'co-frame'; frame.src = src; frame.title = V.pay; frame.allow = 'payment *'; frame.referrerPolicy = 'no-referrer';
    const wait = document.createElement('div'); wait.className = 'co-wait'; wait.innerHTML = '<span class="spin"></span>';
    const sheet = document.createElement('div'); sheet.className = 'co-sheet'; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-modal', 'true'); sheet.setAttribute('aria-label', V.pay);
    const bgd = document.createElement('div'); bgd.className = 'co-bg';
    sheet.append(wait, frame); bgd.append(sheet);
    const send = (ev, data) => { try { frame.contentWindow.postMessage({ nf: 'pay', ev, ...(data || {}) }, location.origin); } catch (e) {} };
    const close = () => {
      if (closed) return;
      closed = true;
      removeEventListener('message', onMsg); removeEventListener('keydown', onKey, true);
      bgd.classList.add('out'); setTimeout(() => bgd.remove(), 180);
      document.documentElement.classList.remove('noscroll');
      if (paid && !credited) toast(V.payGot);
      resolve({ paid, credited });
    };
    const onKey = (e) => { if (e.key === 'Escape' && !busy) { e.stopPropagation(); close(); } };
    // dopo il pagamento si guarda il saldo finche' il server non conferma (al massimo 5 minuti), anche a foglio chiuso
    const poll2 = () => {
      if (polling) return;
      polling = true;
      const t0 = Date.now();
      const tick = async () => {
        if (credited || (closed && !paid && !paypalUsed)) return;
        const [hs, st] = await Promise.all([call('status', {}).catch(() => null), payCall({ op: 'status' }).catch(() => null)]);
        const nb = hs ? Number(hs.balance) || 0 : before.balance, np = st ? (st.sub ? st.sub.plan : 'free') : before.plan;
        if (nb !== before.balance || np !== before.plan) {
          const got = Math.max(0, nb - before.balance);
          paid = true; credited = true;
          if (pwin) try { pwin.close(); } catch (e) {}
          send('credited', { got, balance: nb });
          showSignedIn(nb); loadPlan(true);
          if (closed) toast(np !== before.plan ? V.planOn.replace('{p}', (PLAN && PLAN.name) || np) : V.plusCr.replace('{n}', nfmt(got)));
          if (onCredited) onCredited({ got, balance: nb, plan: np });
          return;
        }
        if (Date.now() - t0 < 5 * 60 * 1000) setTimeout(tick, 2500);
      };
      setTimeout(tick, 1500);
    };
    // PayPal porta su un'altra pagina: si apre in una finestra a parte e il foglio aspetta. La finestra si apre subito, al tocco: dopo la risposta del
    // server il browser la bloccherebbe
    async function openPaypal() {
      const w = window.open('', 'nfpaypal' + Date.now(), 'width=520,height=760');
      if (!w) { send('paypal_fail', { why: 'blocked' }); return; }
      pwin = w;
      let p;
      try { p = await payCall({ op: 'buy', item, lang: LANG, back: 'clip', ui: 'elements', method: 'paypal' }); } catch (e) { w.close(); send('paypal_fail'); toast(e.message); return; }
      if (!p.clientSecret) { w.close(); send('paypal_fail'); return; }
      if (w.closed) { send('paypal_fail', { why: 'closed' }); return; }
      w.location.replace(PAY_PAGE + '#' + hashOf({ ...base, cs: p.clientSecret, pk: p.pk, method: 'paypal' }));
      paypalUsed = true; poll2();
    }
    const onMsg = (e) => {
      if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data || e.data.nf !== 'pay') return;
      const ev = e.data.ev;
      if (ev === 'ready') wait.remove();
      else if (ev === 'busy') busy = !!e.data.on;
      else if (ev === 'close') close();
      else if (ev === 'done') { paid = true; poll2(); }
      else if (ev === 'paypal') openPaypal();
      else if (ev === 'paypal_cancel') { if (pwin) try { pwin.close(); } catch (x) {} }
    };
    addEventListener('message', onMsg);
    addEventListener('keydown', onKey, true);
    bgd.addEventListener('click', (e) => { if (e.target === bgd && !busy) close(); });
    // la pagina non risponde: lo si dice invece di restare sullo spinner
    setTimeout(() => {
      if (!wait.isConnected || closed) return;
      wait.innerHTML = '<b>' + esc(V.payFail) + '</b><span>' + esc(V.payFailD) + '</span><button class="btn btn-ghost btn-sm" type="button">' + esc(V.close) + '</button>';
      wait.querySelector('button').onclick = close;
    }, 20000);
    document.body.append(bgd); document.documentElement.classList.add('noscroll');
  });
}
function wantFrom(q) {
  // ?compra=pack-s | plan-pro | plan-pro-year (dalla pagina dei prezzi del sito) | offer-<id> (sconto personale da un'email)
  const o = /^offer-([0-9a-f-]{36})$/.exec(q || '');
  if (o) return { kind: 'offer', id: o[1], period: 'month' };
  const m = /^(pack|plan)-([a-z0-9_]{1,30})(?:-(month|year))?$/.exec(q || '');
  return m ? { kind: m[1], id: m[2], period: m[3] || 'month' } : null;
}

function openEdit(j, c) {
  if (!c || j.editing) return;
  const st = { layout: c.layout || 'auto', hook: c.hook || '', hookOff: !c.hook, subs: null, da: 0, db: 0 };
  const startLay = st.layout, startHook = st.hook, startOff = st.hookOff;
  const fmt = (v) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' s';
  const durOf = () => Math.max(0, Math.round((c.dur || 0) - st.da + st.db));
  const dlg = document.createElement('div');
  dlg.className = 'edlg';
  dlg.innerHTML = '<div class="ebox" role="dialog" aria-modal="true" aria-label="' + esc(L.ed.t) + '">'
    + '<h2>' + esc(L.ed.t) + ' · ' + esc(c.name || ('Clip ' + c.n)) + '</h2>'
    + '<div><h4>' + esc(L.ed.lay) + '</h4><div class="kinds" role="radiogroup">' + Object.entries(L.ed.lays).map(([k, v]) => '<button type="button" class="kind" role="radio" data-lay="' + k + '" aria-checked="' + (st.layout === k) + '"><span class="ph9 ' + ({ auto: 'auto', split: 'gaming', full: 'podcast', fit: 'fit' }[k]) + '">'
      + (k === 'auto' ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7z"/></svg>' : '<i></i><u></u>') + '</span><b>' + esc(v[0]) + '</b><small>' + esc(v[1]) + '</small></button>').join('') + '</div></div>'
    + '<div><h4>' + esc(L.ed.title) + '</h4><input class="q" id="edhook" maxlength="80" value="' + esc(st.hook) + '"' + (st.hookOff ? ' disabled' : '') + '><label class="tog" style="margin:10px 0 0"><input type="checkbox" id="edhookoff"' + (st.hookOff ? ' checked' : '') + '> ' + esc(L.ed.noTitle) + '</label></div>'
    + '<div><h4>' + esc(L.ed.subs) + '</h4><div class="chips" role="radiogroup"><button type="button" class="chip" role="radio" data-es="keep" aria-checked="true"><span class="smp">' + esc(L.ed.keep) + '</span><small>&nbsp;</small></button>'
      + Object.entries(L.subStyles).map(([k, l]) => '<button type="button" class="chip" role="radio" data-es="' + k + '" aria-checked="false">' + sample(L.subSample, SUB_LOOK[k]) + '<small>' + esc(l) + '</small></button>').join('')
      + '<button type="button" class="chip" role="radio" data-es="off" aria-checked="false"><span class="smp low">—</span><small>' + esc(L.ed.noSubs) + '</small></button></div>'
      + '<div class="segs" style="margin-top:12px" id="edpos" hidden><div><h4>' + esc(L.posT) + '</h4><div class="seg" role="group">' + Object.entries(L.pos).map(([k, l]) => '<button type="button" data-ep="' + k + '" aria-pressed="' + (k === 'auto') + '">' + esc(l) + '</button>').join('') + '</div></div></div></div>'
    + '<div><h4>' + esc(L.ed.trim) + '</h4><div class="trims">'
      + '<span class="trim">' + esc(L.ed.start) + ' <button type="button" data-t="da" data-d="-5" aria-label="' + esc(L.ed.start + ' 5 s ' + L.ed.earlier) + '">−5</button><b id="tda">' + fmt(0) + '</b><button type="button" data-t="da" data-d="5" aria-label="' + esc(L.ed.start + ' 5 s ' + L.ed.later) + '">+5</button></span>'
      + '<span class="trim">' + esc(L.ed.end) + ' <button type="button" data-t="db" data-d="-5" aria-label="' + esc(L.ed.end + ' 5 s ' + L.ed.earlier) + '">−5</button><b id="tdb">' + fmt(0) + '</b><button type="button" data-t="db" data-d="5" aria-label="' + esc(L.ed.end + ' 5 s ' + L.ed.later) + '">+5</button></span>'
      + '<small class="trim" id="tlen">' + esc(L.ed.len.replace('{d}', durOf() + ' s')) + '</small></div></div>'
    + '<div class="foot"><small>' + esc(c.editsLeft > 0 ? L.ed.free.replace('{n}', c.editsLeft) : L.ed.paid.replace('{c}', j.editCost || 3)) + '</small>'
      + '<button class="btn btn-ghost" type="button" id="edno">' + esc(L.ed.cancel) + '</button><button class="btn btn-primary" type="button" id="edgo">' + esc(L.ed.save) + '</button></div>'
    + '</div>';
  document.body.append(dlg);
  const box = dlg.querySelector('.ebox');
  const close = () => { dlg.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = (ev) => { if (ev.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  dlg.addEventListener('click', (ev) => { if (ev.target === dlg) close(); });
  box.addEventListener('click', (ev) => {
    const t = ev.target.closest('button'); if (!t) return;
    if (t.dataset.lay) { st.layout = t.dataset.lay; box.querySelectorAll('[data-lay]').forEach((x) => x.setAttribute('aria-checked', String(x === t))); }
    else if (t.dataset.es) {
      box.querySelectorAll('[data-es]').forEach((x) => x.setAttribute('aria-checked', String(x === t)));
      st.subs = t.dataset.es === 'keep' ? null : t.dataset.es === 'off' ? { on: false } : { style: t.dataset.es, pos: (st.subs && st.subs.pos) || 'auto', words: 'poche' };
      box.querySelector('#edpos').hidden = !(st.subs && st.subs.style);
    } else if (t.dataset.ep) { if (st.subs && st.subs.style) st.subs.pos = t.dataset.ep; box.querySelectorAll('[data-ep]').forEach((x) => x.setAttribute('aria-pressed', String(x === t))); }
    else if (t.dataset.t) {
      const k = t.dataset.t, v = st[k] + Number(t.dataset.d);
      if (Math.abs(v) > 30) return;
      const old = st[k]; st[k] = v;
      if (durOf() < 5 || durOf() > 180) { st[k] = old; return; }
      box.querySelector('#t' + k).textContent = fmt(st[k]);
      box.querySelector('#tlen').textContent = L.ed.len.replace('{d}', durOf() + ' s');
    }
  });
  const hk = box.querySelector('#edhook'), off = box.querySelector('#edhookoff');
  hk.addEventListener('input', () => { st.hook = hk.value; });
  off.addEventListener('change', () => { st.hookOff = off.checked; hk.disabled = off.checked; if (!off.checked) hk.focus(); });
  box.querySelector('#edno').onclick = close;
  const go = box.querySelector('#edgo');
  go.onclick = async () => {
    const ch = {};
    if (st.layout !== startLay) ch.layout = st.layout;
    const hookNow = st.hookOff ? '' : st.hook.trim();
    if (st.hookOff !== startOff || (!st.hookOff && hookNow !== startHook.trim())) ch.hook = hookNow;
    if (st.subs) ch.subs = st.subs;
    if (st.da) ch.da = st.da;
    if (st.db) ch.db = st.db;
    if (!Object.keys(ch).length) { toast(L.ed.same); return; }
    go.disabled = true;
    try {
      const r = await call('edit', { job: j.id, n: c.n, changes: ch });
      close();
      current = r.job; bal = r.balance; showSignedIn(bal); editingN = c.n;
      renderDone(current);
      clearTimeout(timer); timer = setTimeout(() => poll(j.id), 3000);
    } catch (e) { go.disabled = false; if (e.message !== 'auth') toast(e.message); }
  };
  (box.querySelector('[data-lay][aria-checked="true"]') || go).focus();
}

// le live dell'utente: Recenti nella Home (senza quella aperta) e tutte in Progetti
let JOBS = null;
async function loadHist() {
  try {
    const r = await call('status', {});
    perHour = r.perHour || perHour; if (typeof r.paid === 'boolean') PAID = r.paid; showSignedIn(r.balance);
    JOBS = (r.jobs || []).filter((j) => !(j.status === 'done' && j.expired));
    $('nprj').textContent = JOBS.length || '';
    const list = JOBS.filter((j) => !current || j.id !== current.id).slice(0, 6);
    const el = $('hist');
    if (view === 'projects') paintProjects();
    if (!list.length) { el.classList.add('hide'); return r; }
    el.innerHTML = '<h2>' + esc(V.recent) + '<em>' + JOBS.length + '</em></h2><div class="jgrid">' + list.map(jobCard).join('') + '</div>';
    el.classList.remove('hide');
    return r;
  } catch (e) { return null; }
}
function paintProjects() {
  const el = $('plist');
  if (!S) { el.innerHTML = '<div class="pempty2"><p>' + esc(V.projIn) + '</p><button class="btn btn-primary btn-sm" type="button" id="pin">' + esc(L.login) + '</button></div>'; $('pin').onclick = login; return; }
  if (JOBS == null) { el.innerHTML = '<p class="hint">…</p>'; loadHist(); return; }
  if (!JOBS.length) { el.innerHTML = '<div class="pempty2"><p>' + esc(V.projEmpty) + '</p><button class="btn btn-primary btn-sm" type="button" id="pgo">' + esc(V.projGo) + '</button></div>'; $('pgo').onclick = goHome; return; }
  el.innerHTML = '<div class="jgrid">' + JOBS.map(jobCard).join('') + '</div>';
}
// Preset: lo stile delle prossime clip (lo stesso delle impostazioni prima di creare), ricordato su questo dispositivo
function paintStyle() {
  const el = $('slist');
  el.innerHTML = styCards(false) + (STY === 'mine'
    ? '<p class="st-d">' + esc(V.styMineD) + '</p>' + settingsHtml(null, true) + '<button type="button" class="st-del" id="stdel">' + esc(V.styDel) + '</button>'
    : '<p class="st-d">' + esc(V.styAutoD) + '</p>' + (MINE ? '' : '<button type="button" class="btn btn-primary btn-sm" data-sk="new">' + esc(V.styNewBtn) + '</button>'));
  bindSettings(el);
  if ($('stdel')) $('stdel').onclick = delSty;
}

function fmtDur(sec) {
  const m = Math.round(sec / 60), h = Math.floor(m / 60);
  return h ? h + ' ' + L.hours + ' ' + String(m % 60).padStart(2, '0') + ' ' + L.min : m + ' ' + L.min;
}
let estFor = null;
// impostazioni come nel tool (ricordate su questo dispositivo)
const DEF_OPTS = { mode: 'auto', subs: { style: 'classico', pos: 'auto', words: 'poche' }, hook: { on: true, style: 'classico' }, prompt: '' };
let OPTS = (() => { const o = store.get('nf.opts') || {}; return { ...DEF_OPTS, ...o, mode: 'auto', subs: { ...DEF_OPTS.subs, ...(o.subs || {}) }, hook: { ...DEF_OPTS.hook, ...(o.hook || {}) }, prompt: '' }; })();
const saveOpts = () => { MINE = true; store.set('nf.opts', { mode: OPTS.mode, subs: OPTS.subs, hook: OPTS.hook }); refreshSty(); };
// lo stile delle clip: automatico (lo sceglie NoonFrame) oppure il mio (creato dall'utente su questo dispositivo)
let MINE = !!store.get('nf.opts');
let STY = MINE && store.get('nf.sty') !== 'auto' ? 'mine' : 'auto';
const runOpts = () => (STY === 'mine' ? OPTS : { ...OPTS, subs: { ...DEF_OPTS.subs }, hook: { ...DEF_OPTS.hook } });
// il pulsante nella barra e le schede aperte (menu, stima, Preset) seguono lo stile e le sue modifiche
function refreshSty() { paintSty(); document.querySelectorAll('.stc-row').forEach((r) => { r.outerHTML = styCards(!!r.closest('#stym')); }); }
function setSty(v) {
  STY = v; store.set('nf.sty', v); refreshSty();
  if (!$('v-style').classList.contains('hide')) paintStyle();
}
function pickSty(k) {
  if (k !== 'new') { setSty(k); return; }
  OPTS.subs = { ...DEF_OPTS.subs }; OPTS.hook = { ...DEF_OPTS.hook }; saveOpts(); setSty('mine'); setView('style');
}
function delSty() { store.set('nf.opts', null); MINE = false; OPTS.subs = { ...DEF_OPTS.subs }; OPTS.hook = { ...DEF_OPTS.hook }; setSty('auto'); }
// anteprima 9:16 disegnata (niente video di altri): titolo d'apertura in alto, sottotitoli sotto
function styThumb(o, badge) {
  return '<span class="stc-t">' + (badge ? '<i class="stc-b">' + SPARK + '</i>' : '')
    + (o.hook.on ? '<span class="stc-h">' + sample(L.hookSample, HOOK_LOOK[o.hook.style] || HOOK_LOOK.classico) + '</span>' : '')
    + '<span class="stc-s">' + sample(L.subSample, SUB_LOOK[o.subs.style] || SUB_LOOK.classico) + '</span></span>';
}
function styCards(menu) {
  const card = (k, name, inner) => '<button type="button" class="stc' + (k === 'new' ? ' new' : '') + '" data-sk="' + k + '" role="'
    + (k === 'new' ? (menu ? 'menuitem' : 'button') : (menu ? 'menuitemradio' : 'radio')) + '"' + (k === 'new' ? '' : ' aria-checked="' + (STY === k) + '"') + '>'
    + inner + '<b>' + esc(name) + '</b></button>';
  return '<div class="stc-row"' + (menu ? '' : ' role="radiogroup" aria-label="' + esc(V.styPop) + '"') + '>'
    + card('auto', V.styAutoC, styThumb(DEF_OPTS, true))
    + (MINE ? card('mine', V.styleBtn, styThumb(OPTS)) : card('new', V.styNew, '<span class="stc-t"><i>' + ICO.plus + '</i></span>'))
    + '</div>';
}
const SUB_LOOK = { classico: ['', '#FFD60A'], verde: ['', '#3DDC84'], riquadro: ['box', '#FFD60A'], pulito: ['low', '#FFFFFF'], impatto: ['', '#FF5A1F'] };
const HOOK_LOOK = { classico: ['', '#FFD60A'], verde: ['', '#3DDC84'], box: ['hbox', '#FF3B30'], neon: ['', '#FF4FD8'], pulito: ['low', '#3DDC84'], impatto: ['', '#FF5A1F'] };
function sample(txt, look) {
  if (look[0] === 'low') txt = txt.charAt(0) + txt.slice(1).toLowerCase();
  const w = txt.split(' '), last = w.pop();
  return '<span class="smp ' + look[0] + '">' + esc(w.join(' ')) + ' <em style="color:' + look[1] + '">' + esc(last) + '</em></span>';
}
function settingsHtml(kind, edit) {
  const auto = kind === 'podcast' ? L.kindAutoPod : kind === 'gaming' ? L.kindAutoGame : L.kindAutoNo;
  const kindBtn = (k, name, sub) => '<button type="button" class="kind" role="radio" data-k="' + k + '" aria-checked="' + (OPTS.mode === k) + '"><span class="ph9 ' + k + '">'
    + (k === 'auto' ? '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.2 6.3L20.5 10l-6.3 2.2L12 18.5l-2.2-6.3L3.5 10l6.3-1.7z"/></svg>' : '<i></i><u></u>') + '</span><b>' + esc(name) + '</b><small>' + esc(sub) + '</small></button>';
  const seg = (key, opts) => '<div class="seg" role="group">' + Object.entries(opts).map(([k, l]) => '<button type="button" data-seg="' + key + '" data-v="' + k + '" aria-pressed="' + (OPTS.subs[key] === k) + '">' + esc(l) + '</button>').join('') + '</div>';
  if (!edit) return '<div class="set" id="set"><div><h4>' + esc(V.styPop) + '</h4>' + styCards(false) + '</div>'
    + '<div><h4>' + esc(L.promptT) + '</h4><input class="q" id="optq" maxlength="200" placeholder="' + esc(L.promptPh) + '" value="' + esc(OPTS.prompt) + '"></div>'
    + '<p class="note">' + esc(L.autoNote) + '</p></div>';
  return '<div class="set" id="set">'
    + '<div><h4>' + esc(L.subsT) + '</h4><div class="chips" role="radiogroup" aria-label="' + esc(L.subsT) + '">'
    + Object.entries(L.subStyles).map(([k, l]) => '<button type="button" class="chip" role="radio" data-sub="' + k + '" aria-checked="' + (OPTS.subs.style === k) + '">' + sample(L.subSample, SUB_LOOK[k]) + '<small>' + esc(l) + '</small></button>').join('')
    + '</div><div class="segs" style="margin-top:12px"><div><h4>' + esc(L.posT) + '</h4>' + seg('pos', L.pos) + '</div><div><h4>' + esc(L.wordsT) + '</h4>' + seg('words', L.words) + '</div></div></div>'
    + '<div><h4>' + esc(L.hookT) + '</h4><label class="tog"><input type="checkbox" id="hookon"' + (OPTS.hook.on ? ' checked' : '') + '> ' + esc(L.hookOn) + '</label>'
    + '<div class="chips hooks' + (OPTS.hook.on ? '' : ' off') + '" role="radiogroup" aria-label="' + esc(L.hookT) + '">'
    + Object.entries(L.hookStyles).map(([k, l]) => '<button type="button" class="chip" role="radio" data-hook="' + k + '" aria-checked="' + (OPTS.hook.style === k) + '">' + sample(L.hookSample, HOOK_LOOK[k]) + '<small>' + esc(l) + '</small></button>').join('')
    + '</div></div>'
    + '</div>';
}
function bindSettings(box) {
  const set = box.querySelector('#set'); if (!set) return;
  set.addEventListener('click', (ev) => {
    const t = ev.target.closest('button'); if (!t) return;
    if (t.dataset.k) { OPTS.mode = t.dataset.k; set.querySelectorAll('.kind').forEach((x) => x.setAttribute('aria-checked', String(x === t))); }
    else if (t.dataset.sub) { OPTS.subs.style = t.dataset.sub; set.querySelectorAll('[data-sub]').forEach((x) => x.setAttribute('aria-checked', String(x === t))); }
    else if (t.dataset.hook) { OPTS.hook.style = t.dataset.hook; set.querySelectorAll('[data-hook]').forEach((x) => x.setAttribute('aria-checked', String(x === t))); }
    else if (t.dataset.seg) { OPTS.subs[t.dataset.seg] = t.dataset.v; set.querySelectorAll('[data-seg="' + t.dataset.seg + '"]').forEach((x) => x.setAttribute('aria-pressed', String(x === t))); }
    else return;
    saveOpts();
  });
  const on = set.querySelector('#hookon');
  if (on) on.addEventListener('change', () => { OPTS.hook.on = on.checked; set.querySelector('.hooks').classList.toggle('off', !on.checked); saveOpts(); });
  const q = set.querySelector('#optq');
  if (q) q.addEventListener('input', () => { OPTS.prompt = q.value.slice(0, 200); });
}
async function startJob(url) {
  const b = $('estgo'); if (b) b.disabled = true;
  if ($('esterr')) $('esterr').remove();
  try {
    const r = await call('start', { url, lang: '', opts: runOpts() });
    history.replaceState(null, '', '?job=' + r.job.id);
    step('clip_start', r.job.id);
    perHour = r.perHour || perHour;
    $('est').classList.add('hide');
    poll(r.job.id);
  } catch (e) {
    if (e.message !== 'auth') estErr(e.code === 'credits' ? L.noCredits : e.message);
    if (e.code === 'credits' || e.code === 'trial_out') openBuy(null);
    if (b) b.disabled = false;
  }
}
// dopo la stima la riga sotto il link e' nascosta (step2): l'errore va nel riquadro, sopra "Crea le clip"
function estErr(t) {
  const a = $('est').querySelector('.acts');
  if (!a || !$('hero').classList.contains('step2')) { setHint(t, true); return; }
  a.insertAdjacentHTML('beforebegin', '<p class="warn" id="esterr" role="alert"></p>');
  $('esterr').textContent = t;
}
// paywall delle clip online: chi non ha mai pagato vede il suo video riconosciuto e lo sblocca con un abbonamento
// (in primo piano l'offerta del primo mese, se c'e'); la ricarica e' un link sotto, l'app gratis per il PC in grigio in fondo
const ICO_OK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>';
function pwHtml(r) {
  const lock = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  return '<div class="pw"><div class="pwhero">' + (r.thumbnail ? '<img src="' + esc(r.thumbnail) + '" alt="" referrerpolicy="no-referrer">' : '') + '<span class="pwlock">' + lock + '</span>'
    + '<div class="pwcap"><b>' + esc(r.title || '') + '</b><span>' + esc([r.channel, fmtDur(r.duration)].filter(Boolean).join(' · ')) + '</span></div></div>'
    + '<h4>' + esc(CV.pwPrem) + '</h4><p class="pwval" id="pwval"></p><div class="pwpl hide" id="pwpl" role="radiogroup" aria-label="' + esc(CV.pwDisc) + '"></div>'
    + '<button class="btn btn-primary pwmain" id="pwbuy" type="button">' + esc(L.buy.wait) + '</button><p class="pwthen" id="pwthen"></p>'
    + '<button class="link pwpack hide" id="pwpack" type="button"></button>'
    + '<button class="link pwall" id="pwplans" type="button">' + esc(CV.pwAll) + '</button>'
    + '<div class="pwsep"></div>'
    + (mobile ? '<button class="link pwfree" id="pwpc" type="button">' + esc(CV.pwPcLink) + '</button>'
      : '<a class="link pwfree" id="pwdl" href="{dl}">' + esc(CV.pwDlFree) + '</a>')
    + '<p class="ok hide" id="pwsent">' + esc(CV.pwSent.replace('{e}', me().email)) + '</p>'
    + '<button class="link pwback" id="estno" type="button">' + esc(L.estChange) + '</button></div>';
}
async function bindPw(box, r) {
  step('pw_view');
  const bb = $('pwbuy'), pkb = $('pwpack');
  $('pwplans').onclick = () => { step('pw_plans'); openBuy(null); };
  const dl = $('pwdl'); if (dl) dl.addEventListener('click', () => step('pw_dl'));
  const pc = $('pwpc');
  if (pc) pc.onclick = async () => {
    pc.disabled = true; step('pw_pclink');
    try {
      const x = await fetch(DLFN, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: me().email, lang: LANG, marketing: false, source: 'clip-paywall', website: '' }) });
      if (!x.ok) throw new Error();
      $('pwsent').classList.remove('hide'); pc.classList.add('hide');
    } catch (e) { pc.disabled = false; toast(L.err); }
  };
  if (r.perHour) perHour = r.perHour;
  const need = Number(r.cost) - Math.max(0, Number(r.balance) || 0);   // crediti che mancano per questo video
  let plans = [], pk = null;
  try {
    const [cat] = await Promise.all([catalog(), getOffer(r.cost)]);
    plans = (cat.plans || []).slice().sort((a, b) => a.price_eur - b.price_eur);
    pk = (cat.packs || []).slice().sort((a, b) => a.price_eur - b.price_eur).find((x) => Number(x.credits) >= need) || null;
  } catch (e) {}
  if (!document.body.contains(bb)) return;
  // l'abbonamento proposto: l'offerta del primo mese se i suoi crediti coprono il video, se no il piano piu' economico che lo copre
  const covers = (p) => !!p && Number(p.monthly) >= need;
  let plan = PLANOFF && covers(plans.find((p) => p.id === PLANOFF.plan)) ? plans.find((p) => p.id === PLANOFF.plan) : plans.find(covers);
  if (!plan) { bb.textContent = CV.pwAll; bb.onclick = () => { step('pw_plans'); openBuy(null); }; $('pwplans').classList.add('hide'); }
  else {
    // sconto su piu' piani: tutti i piani che bastano per il video, col prezzo del primo mese e quello normale barrato; il pulsante segue la scelta
    const ok = plans.filter(covers), box = $('pwpl');
    if (PLANOFFS.length > 1 && ok.length > 1) {
      box.innerHTML = '<p class="pwdisc">' + esc(CV.pwDisc) + '</p>' + (offLeft() ? '<p class="pwoffl">' + offLeft() + '</p>' : '') + '<div class="pwts">' + ok.map((p) => {
        const o = planOff(p.id);
        return '<button type="button" class="pwt ' + tone(plans, p) + '" role="radio" data-pl="' + esc(p.id) + '"><b>' + esc(p.name) + '</b><span class="pwt-p">' + esc(eur(o ? o.price : p.price_eur)) + '</span>'
          + (o ? '<span class="pwt-f"><s>' + esc(eur(p.price_eur)) + '</s>' + (o.badge ? '<em>' + esc(o.badge) + '</em>' : '') + '</span>' : '')
          + '<small>' + esc(o ? CV.pwFirst : CV.pwMo) + '</small></button>';
      }).join('') + '</div>';
      box.classList.remove('hide');
      box.querySelectorAll('[data-pl]').forEach((t) => t.onclick = () => { plan = ok.find((p) => p.id === t.dataset.pl) || plan; step('pw_pick_' + plan.id); paint(); });
    }
    const paint = () => {
      const po = planOff(plan.id), h = Number(plan.monthly) / Math.max(1, perHour), n = h >= 10 ? Math.floor(h) : Math.floor(h * 2) / 2;
      $('pwval').textContent = CV.pwVal.replace('{p}', plan.name).replace('{h}', n === 1 ? CV.pwH1 : CV.pwH.replace('{n}', n.toLocaleString(LOC)));
      const many = po && Number(po.months) > 1;
      bb.textContent = po ? (many ? CV.pwTrialN : CV.pwTrial).replace('{p}', plan.name).replace('{e}', eur(po.price)) : CV.pwSub.replace('{p}', plan.name).replace('{e}', eur(plan.price_eur));
      $('pwthen').textContent = po ? (many ? CV.pwThenN.replace('{n}', po.months) : CV.pwThen).replace('{e}', eur(plan.price_eur)) : CV.pwAny;
      box.querySelectorAll('[data-pl]').forEach((t) => { const on = t.dataset.pl === plan.id; t.classList.toggle('on', on); t.setAttribute('aria-checked', String(on)); });
    };
    paint();
    bb.onclick = async () => {
      const po = planOff(plan.id);
      bb.disabled = true; const lab = bb.textContent; bb.textContent = L.buy.wait; step('pw_trial_click'); step('clip_buy');
      if (counts()) once.set('nf.pwtrial', '1');   // l'abbonamento fatto da qui si conta anche se si torna da Stripe
      const url = estFor, det = V.crMo.replace('{n}', nfmt(plan.monthly));
      try {
        await payInPage(po ? { kind: 'offer', id: po.id, period: 'month' } : { kind: 'plan', id: plan.id, period: 'month' },
          { kind: po ? 'plan_offer' : 'plan', name: 'NoonFrame ' + plan.name, plan: plan.name, det, price: eur(po ? po.price : plan.price_eur), full: po ? eur(plan.price_eur) : '' },
          // abbonamento attivo: si rifà la stima dello stesso video, che ora parte
          (x) => { if (x && x.plan && x.plan !== 'free') { once.set('nf.pwtrial', null); step('pw_trial_paid'); } if (url && estFor === url) { estFor = null; estimate(url); } });
      } catch (e) { if (e.message !== 'auth') toast(e.code === 'has_plan' ? L.buy.hasSub : e.message); }
      if (bb.isConnected) { bb.disabled = false; bb.textContent = lab; }
    };
  }
  // la ricarica che basta per questo video: un link sotto, non un pulsante
  if (!pk) return;
  pkb.textContent = CV.pwPack.replace('{e}', eur(pk.price_eur)); pkb.classList.remove('hide');
  pkb.onclick = async () => {
    pkb.disabled = true; step('pw_pack_click'); step('clip_buy'); once.set('nf.pwtrial', null);
    const url = estFor;
    try {
      await payInPage({ kind: 'pack', id: pk.id, period: 'month' }, { kind: 'pack', name: nfmt(pk.credits) + ' ' + L.buy.credits, det: V.packCr.replace('{n}', nfmt(pk.credits)), price: eur(pk.price_eur) },
        () => { if (url && estFor === url) { estFor = null; estimate(url); } });
    } catch (e) { if (e.message !== 'auth') toast(e.message); }
    if (pkb.isConnected) pkb.disabled = false;
  };
}
async function estimate(url) {
  if (ytStop(url)) return;
  const box = $('est'), b = $('go');
  box.classList.add('hide'); setHint(L.checking); b.disabled = true; estFor = url;
  try {
    const r = await call('estimate', { url });
    if (estFor !== url) return;
    bal = r.balance; PAID = !r.trialOut; showSignedIn(bal);
    const stp = '<div class="stp"><ol>' + L.stepsT.map((t, i) => '<li class="' + (i === 0 ? 'ok' : i === 1 ? 'on' : '') + '"><i>' + (i === 0 ? '✓' : i + 1) + '</i>' + esc(t) + '</li>').join('') + '</ol></div>';
    box.innerHTML = stp + (r.thumbnail ? '<img src="' + esc(r.thumbnail) + '" alt="" referrerpolicy="no-referrer">' : '<span class="ph"></span>')
      + '<div><h3>' + esc(r.title || url) + '</h3><p class="meta">' + esc([r.channel, fmtDur(r.duration)].filter(Boolean).join(' · ')) + '</p>'
      + '<p class="cost"><b>' + esc(L.estT.replace('{c}', r.cost)) + '</b> · ' + esc(L.estHave.replace('{b}', r.balance)) + '</p></div>'
      + (r.enough ? settingsHtml(r.kind) : '')
      + (r.enough ? '<div class="acts"><button class="btn btn-primary" id="estgo" type="button">' + esc(L.estGo) + ' · ' + r.cost + '</button><button class="link" id="estno" type="button">' + esc(L.estChange) + '</button></div>'
        : r.trialOut ? pwHtml(r)
        : '<p class="warn">' + esc(r.trialLong ? L.cv.trialLong : L.estShort) + '</p><div class="acts"><button class="btn btn-primary" id="estbuy" type="button">' + esc(L.buy.btn) + '</button><button class="link" id="estno" type="button">' + esc(L.estChange) + '</button></div>');
    box.classList.remove('hide'); setHint('');
    if (r.enough) { $('hero').classList.add('step2'); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {} }
    bindSettings(box);
    if (!r.enough && r.trialOut) { box.classList.add('pwon'); bindPw(box, r); setTimeout(() => { try { box.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) {} }, 60); } else box.classList.remove('pwon');
    if ($('estgo')) $('estgo').onclick = () => startJob(url);
    if ($('estbuy')) {
      $('estbuy').onclick = () => openBuy(null);
      getOffer(r.cost).then((o) => {
        if (!o || estFor !== url || !document.body.contains($('estbuy'))) return;
        $('estbuy').textContent = L.cv.offAll; $('estbuy').className = 'btn btn-ghost';
        box.querySelector('.acts').insertAdjacentHTML('beforebegin', offerHtml(o));
        const ob = box.querySelector('[data-offer] [data-buy]'); ob.onclick = () => buyOffer(ob, o.id);
        tickOffer(box);
      });
    }
    $('estno').onclick = () => { box.classList.add('hide'); $('hero').classList.remove('step2'); estFor = null; setHint(costNote()); $('url').select(); };
  } catch (e) {
    if (estFor !== url) return;             // nel frattempo c'è un altro link: la risposta vecchia non conta più
    estFor = null;                          // lo stesso link incollato di nuovo si rilegge: l'errore non deve sparire
    if (e.message !== 'auth') setHint(e.message, true);
    else await peek(url);                   // l'accesso non vale più: si legge lo stesso, e da lì si rientra
  } finally { b.disabled = false; }
}

$('ask').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const url = readLink(true);
  if (!url) { const n = normLink($('url').value); if (!n.err && !ytStop(n.url)) setHint(L.badLink, true); $('url').focus(); return; }
  if (!S) { peek(url); return; }
  estimate(url);
});
// incollando un link valido la stima parte da sola
$('url').addEventListener('input', (ev) => {
  // mentre si scrive a mano non si mostrano errori: solo quando si incolla
  const inc = ev.inputType === 'insertFromPaste' || ev.inputType === 'insertReplacementText', url = readLink(inc) || '';
  if (!url && inc && ytStop(normLink($('url').value).url)) return;      // un canale, una playlist, una clip di YouTube
  // lo stesso link di nuovo: se il riquadro c'è già, o sta arrivando, resta com'è
  if (url && url === (S ? estFor : peekFor) && (!$('est').classList.contains('hide') || $('go').disabled)) return;
  $('est').classList.add('hide');
  if (!url) return;
  if (!S) { peek(url); return; }
  step('clip_paste'); estimate(url);
});

(async function boot() {
  fromHash();
  keepRef();
  // dalla landing: ?link=<live> riempie il campo (e si toglie dall'indirizzo); con l'accesso fatto parte la stima, come un invio
  const lk = (new URLSearchParams(location.search).get('link') || '').trim().slice(0, 500);
  if (lk) { $('url').value = lk; const q0 = new URLSearchParams(location.search); q0.delete('link'); history.replaceState(null, '', location.pathname + (q0.toString() ? '?' + q0 : '')); }
  hit('view');
  loadProof();
  const job = new URLSearchParams(location.search).get('job');
  const qs = new URLSearchParams(location.search), paid = qs.get('pagamento'), want = wantFrom(qs.get('compra'));
  // senza accesso: si entra con Google e si torna qui con lo stesso ?compra= (lo ricorda login())
  paintSty();
  if (!S) {
    catalog().then(() => { if (!peekFor && !$('hint').classList.contains('err') && $('est').classList.contains('hide')) setHint(webPrice()); }).catch(() => {});
    showSignedOut(); if (job) setHint(L.loginFirst); if (want) { setHint(L.loginFirst); setTimeout(login, 700); }
    // dalla landing senza accesso: si vede subito il video riconosciuto e quanto costa
    if (lk && !want) { const u = readLink(true); if (u) peek(u); else if (!normLink(lk).err) setHint(L.badLink, true); }
    return;
  }
  if (paid || want) { qs.delete('pagamento'); qs.delete('compra'); history.replaceState(null, '', location.pathname + (qs.toString() ? '?' + qs : '')); }
  showSignedIn(null);
  claimRef();
  if (paid === 'ok') { step('clip_paid'); if (once.get('nf.pwtrial')) { once.set('nf.pwtrial', null); step('pw_trial_paid'); } toast(L.buy.ok); [4000, 10000, 25000].forEach((t) => setTimeout(loadHist, t)); }
  if (paid === 'annullato') toast(L.buy.ko);
  if (want) setTimeout(() => openBuy(want), 300);
  const pending = once.get('nf.pending');
  if (pending) { once.set('nf.pending', null); $('url').value = pending; }
  if (job && /^[0-9a-f-]{36}$/i.test(job)) { poll(job); return; }
  await loadHist();
  if (PAID === false) await catalog().catch(() => null);
  if (!estFor && !$('hint').classList.contains('err')) setHint(costNote());      // un link incollato mentre la pagina finiva di caricarsi ha già la sua risposta
  if (pending || lk) $('ask').requestSubmit();
})();
</script>
</body>
</html>
"""

# messaggi che arrivano dal server (funzioni e worker) in italiano: sulla pagina inglese si mostrano tradotti
SRV_EN = {
    "Le clip dal web si sbloccano con una ricarica o con un piano. Gratis le fai con NoonFrame sul computer.": "Web clips unlock with a top-up or a plan. They're free with NoonFrame on your computer.",
    # webclip / webclip-pub
    "Le clip dal web sono in pausa per qualche ora: riprova piu' tardi, oppure usa l'app NoonFrame sul computer": "Web clips are paused for a few hours: try again later, or use the NoonFrame desktop app",
    "Le clip dal web sono in pausa per qualche ora: riprova piu' tardi": "Web clips are paused for a few hours: try again later",
    "Troppe richieste in poco tempo: aspetta un attimo e riprova": "Too many requests in a short time: wait a moment and try again",
    "Servizio momentaneamente occupato: riprova tra poco": "The service is busy right now: try again shortly",
    "Il lavoro si e' interrotto da parte nostra: i crediti ti sono stati restituiti. Riprova": "The job stopped on our side: your credits have been refunded. Please try again",
    "Non sono riuscito a cambiare la clip: riprova": "I couldn't change the clip: please try again",
    "Non sono riuscito a cambiare la clip: riprova tra poco": "I couldn't change the clip: try again shortly",
    "Accedi con Google per creare le clip": "Sign in with Google to create clips",
    "Account bloccato": "Account blocked",
    "Preparo le clip": "Preparing the clips",
    "Crediti non sufficienti": "Not enough credits",
    "Non hai abbastanza crediti per questo video": "You don't have enough credits for this video",
    "Qualcosa non ha funzionato da parte nostra: i crediti ti sono stati restituiti. Riprova tra poco": "Something went wrong on our side: your credits have been refunded. Try again shortly",
    "Pronte": "Ready",
    "Pronta": "Ready",
    "Incolla il link di un video o di una live su YouTube, Twitch o Kick": "Paste the link of a video or stream on YouTube, Twitch or Kick",
    "Le clip dal web stanno per arrivare: riprova tra poco": "Web clips are almost here: try again shortly",
    "Hai gia' una live in lavorazione: aspetta che finisca": "You already have a video in progress: wait for it to finish",
    "Hai raggiunto il limite di live per oggi: riprova domani": "You've reached today's video limit: try again tomorrow",
    "In questo momento ci sono tante live in lavorazione: riprova tra qualche minuto": "Lots of videos are being processed right now: try again in a few minutes",
    "Non hai abbastanza crediti per creare clip": "You don't have enough credits to create clips",
    "In coda": "Queued",
    "Non riesco a creare il lavoro: riprova": "I couldn't start the job: please try again",
    "Il server delle clip non risponde: riprova tra poco": "The clip server isn't responding: try again shortly",
    "La prova gratis vale per video fino a 1 ora: scegli un video piu' corto, oppure ricarica per usare questo": "The free trial works for videos up to 1 hour: pick a shorter video, or top up to use this one",
    "Le prove gratis di oggi sono finite: torna domani, oppure ricarica per creare le clip subito": "Today's free trials are used up: come back tomorrow, or top up to create clips right away",
    "Non riesco a leggere questo video: riprova tra poco": "I can't read this video: try again shortly",
    "Non riesco a sapere quanto dura questo video: prova con un altro link": "I can't tell how long this video is: try another link",
    "Il video e' troppo corto per trovare delle clip: servono almeno 2 minuti": "The video is too short to find clips: it needs to be at least 2 minutes",
    "Per ora le clip dal web funzionano con video fino a 6 ore. Per quelli piu' lunghi usa l'app NoonFrame sul computer": "For now web clips work with videos up to 6 hours. For longer ones use the NoonFrame desktop app",
    "Per ora le clip dal web funzionano con live fino a 6 ore. Per quelle piu' lunghe usa l'app NoonFrame sul computer": "For now web clips work with streams up to 6 hours. For longer ones use the NoonFrame desktop app",
    "Lavoro non valido": "Invalid job",
    "Lavoro non trovato": "Job not found",
    "Le modifiche stanno per arrivare: riprova tra poco": "Editing is almost here: try again shortly",
    "Queste clip non si possono piu' cambiare": "These clips can no longer be changed",
    "Sto gia' cambiando una clip: aspetta che finisca": "I'm already changing a clip: wait for it to finish",
    "Clip non trovata": "Clip not found",
    "Questa clip e' bloccata: sbloccale tutte con un piano o una ricarica": "This clip is locked: unlock them all with a plan or a top-up",
    "Non hai cambiato niente": "You haven't changed anything",
    "Non hai abbastanza crediti per un'altra modifica": "You don't have enough credits for another edit",
    "Annullato": "Cancelled",
    "Annullato da chi l'ha chiesto": "Cancelled",
    "Lavoro chiuso": "Job closed",
    "Durata della live non valida": "Invalid video length",
    "Qualcosa non ha funzionato: riprova tra poco": "Something went wrong: try again shortly",
    "Richiesta non valida": "Invalid request",
    "Richiesta troppo grande": "Request too large",
    "Operazione sconosciuta": "Unknown operation",
    "Solo POST": "Invalid request",
    # worker
    "Questo link non e' supportato: incolla il link di un video o di una live su YouTube, Twitch o Kick": "This link isn't supported: paste the link of a video or stream on YouTube, Twitch or Kick",
    "Questo link non e' supportato: incolla il link del VOD della live su Twitch, Kick o YouTube": "This link isn't supported: paste the stream VOD link from Twitch, Kick or YouTube",
    # Google Drive (webclip, webclip-pub e il server delle clip)
    "Incolla il link di un video o di una live su YouTube, Twitch, Kick o Google Drive": "Paste the link of a video or stream on YouTube, Twitch, Kick or Google Drive",
    "Questo link non e' supportato: incolla il link di un video o di una live su YouTube, Twitch, Kick o Google Drive": "This link isn't supported: paste the link of a video or stream on YouTube, Twitch, Kick or Google Drive",
    "Non riesco ad aprire questo file di Google Drive: controlla il link e che il file sia condiviso con «Chiunque abbia il link» (in Drive: Condividi → Accesso generale)": "I can't open this Google Drive file: check the link and that the file is shared with «Anyone with the link» (in Drive: Share → General access)",
    "Google Drive ha bloccato i download di questo file per qualche ora perché è stato scaricato troppe volte. Riprova più tardi, oppure usa l'app NoonFrame sul computer": "Google Drive has blocked downloads of this file for a few hours because it was downloaded too many times. Try again later, or use the NoonFrame desktop app",
    "Questo file di Google Drive non è un video: apri il video che vuoi e copia il suo link": "This Google Drive file isn't a video: open the video you want and copy its link",
    "Questo file di Google Drive è troppo grande per le clip dal web: usa l'app NoonFrame sul computer": "This Google Drive file is too big for web clips: use the NoonFrame desktop app",
    "Non riesco a leggere quanto dura questo video di Google Drive: prova con un file MP4, oppure usa l'app NoonFrame sul computer": "I can't read how long this Google Drive video is: try an MP4 file, or use the NoonFrame desktop app",
    "Non riesco a leggere questo video: controlla il link": "I can't read this video: check the link",
    "La live e' ancora in corso: riprova quando e' finita e il video e' disponibile": "The stream is still live: try again once it's over and the video is available",
    "La live e' ancora in corso: riprova quando e' finita e il VOD e' disponibile": "The stream is still live: try again once it's over and the VOD is available",
    "YouTube in questo momento non ci lascia leggere questo video. Riprova tra qualche minuto, oppure usa l'app NoonFrame sul computer": "YouTube won't let us read this video right now. Try again in a few minutes, or use the NoonFrame desktop app",
    "Questa live non e' pubblica (privata o solo per abbonati): rendila visibile a tutti e riprova": "This stream isn't public (private or subscribers only): make it visible to everyone and try again",
    "Non trovo questa live: controlla il link (deve essere il VOD della live, non il canale)": "I can't find this stream: check the link (it must be the stream VOD, not the channel)",
    "Non ho trovato momenti abbastanza forti per una clip: prova con una live piu' lunga o piu' parlata": "I didn't find moments strong enough for a clip: try a longer or more talkative video",
    "Le modifiche per queste clip non sono piu' disponibili: rifai le clip del video": "Edits for these clips are no longer available: make the clips again",
    "La clip deve durare almeno 5 secondi": "A clip must be at least 5 seconds long",
    "La clip puo' durare al massimo 3 minuti": "A clip can be at most 3 minutes long",
    "Riapro la clip": "Opening the clip",
    "Cambio inizio e fine": "Changing start and end",
    "Aggiorno la clip": "Updating the clip",
    "Scrivo il titolo": "Writing the title",
    "Rifaccio il video": "Re-rendering the video",
    "Quasi pronta": "Almost ready",
    "Quasi pronto": "Almost ready",
    "Preparo il lavoro": "Getting ready",
    "Scarico il video": "Downloading the video",
    "Scarico la live": "Downloading the stream",
    "Analizzo il video": "Analyzing the video",
    "Analizzo la live": "Analyzing the stream",
    "Non riesco a scaricare questo video. Controlla il link e riprova": "I can't download this video. Check the link and try again",
    "Non riesco a scaricare questa live. Controlla il link e riprova": "I can't download this stream. Check the link and try again",
    "Trascrivo e cerco i momenti migliori": "Transcribing and picking the best moments",
    "Cerco i momenti migliori": "Picking the best moments",
    "Non sono riuscito a trovare le clip in questo video. Riprova tra poco": "I couldn't find clips in this video. Try again shortly",
    "Scrivo i titoli": "Writing the titles",
    "Rifinisco le clip": "Polishing the clips",
    # YouTube, video caricati e limiti (funzione webclip e server delle clip)
    "Questo video è privato: rendilo pubblico o non in elenco su YouTube, poi riprova": "This video is private: make it public or unlisted on YouTube, then try again",
    "YouTube mostra questo video solo a chi ha confermato l'età, quindi non possiamo leggerlo. Se è tuo, caricalo qui come file": "YouTube only shows this video to people who confirmed their age, so we can't read it. If it's yours, upload it as a file from NoonFrame Studio",
    "Questo video è solo per gli abbonati del canale. Se è tuo, caricalo qui come file": "This video is for channel members only. If it's yours, upload it as a file from NoonFrame Studio",
    "Questo video si compra o si noleggia su YouTube: non possiamo leggerlo": "This video has to be bought or rented on YouTube: we can't read it",
    "Questo video deve ancora uscire: riprova quando è pubblico": "This video hasn't been released yet: try again once it's public",
    "Questo video si vede solo in alcuni Paesi e da qui non riusciamo a leggerlo. Se è tuo, caricalo qui come file": "This video is only available in some countries and we can't read it from here. If it's yours, upload it as a file from NoonFrame Studio",
    "YouTube sta ancora preparando questo video: riprova tra un po'": "YouTube is still processing this video: try again in a while",
    "Non trovo questo video su YouTube: controlla il link": "I can't find this video on YouTube: check the link",
    "Questo video è protetto e non si può usare": "This video is protected and can't be used",
    "La live è ancora in corso: riprova quando è finita": "The stream is still live: try again once it's over",
    "Questo video è musica protetta: non possiamo usarlo": "This video is copyrighted music: we can't use it",
    "Chi ha pubblicato questo video ha chiesto di non farlo scaricare": "The owner of this video asked not to let it be downloaded",
    "Questo video non ha una qualità che possiamo usare": "This video has no quality we can use",
    "Questo video è troppo pesante, oppure è una live ancora in corso: in quel caso riprova quando è finita": "This video is too big, or it's a stream that is still live: if so, try again once it's over",
    "In questo momento non riusciamo a leggere i video di YouTube. Riprova tra qualche minuto": "We can't read YouTube videos right now. Try again in a few minutes",
    "YouTube è molto lento in questo momento. Riprova tra qualche minuto": "YouTube is very slow right now. Try again in a few minutes",
    "YouTube in questo momento è in pausa: intanto puoi caricare il file, o usare un link di Twitch, Kick o Google Drive": "YouTube is paused right now: meanwhile you can use a Twitch, Kick or Google Drive link",
    "YouTube in questo momento è in pausa: riprova domani. Intanto puoi caricare il file, o usare un link di Twitch, Kick o Google Drive": "YouTube is paused right now: try again tomorrow. Meanwhile you can use a Twitch, Kick or Google Drive link",
    "Accedi per vedere quanto costa questo video": "Sign in to see what this video costs",
    "Hai raggiunto il limite di video per oggi: riprova domani": "You've reached today's video limit: try again tomorrow",
    "Qualcosa non ha funzionato da parte nostra: riprova tra poco": "Something went wrong on our side: try again shortly",
    "Per ora le clip si fanno con video fino a 6 ore: se è più lungo, carica un file con solo il pezzo che ti serve": "For now clips are made from videos up to 6 hours: if yours is longer, upload a file with just the part you need from NoonFrame Studio",
    "Sto ancora salvando il progetto: riprova tra un minuto": "I'm still saving the project: try again in a minute",
    "Questo file non c'è più sul nostro server: caricalo di nuovo": "This file is no longer on our server: upload it again",
    "Il video e' ancora in lavorazione: annullalo prima di eliminarlo": "This video is still being processed: cancel it before deleting it",
    "Non sono riuscito a eliminare le clip: riprova tra poco": "I couldn't delete the clips: try again shortly",
    "Preparo il tuo video": "Getting your video ready",
    "Riapro le clip": "Opening the clips",
    "Cambio lo stile": "Changing the style",
    "Le clip online si sbloccano con un piano o con una ricarica": "Online clips unlock with a plan or a top-up",
    "Le clip online sono comprese nei piani. Con un abbonamento partono subito, senza watermark": "Online clips are included in every plan. With a subscription they start right away, with no watermark",
    "Google Drive ha bloccato i download di questo file per qualche ora perché è stato scaricato troppe volte. Riprova più tardi, oppure caricalo qui come file": "Google Drive has blocked downloads of this file for a few hours because it was downloaded too many times. Try again later, or upload it as a file from NoonFrame Studio",
    "Non riesco a leggere quanto dura questo video di Google Drive: prova con un file MP4": "I can't read how long this Google Drive video is: try an MP4 file",
    "Questo file di Google Drive è troppo grande per le clip dal web: prova con una versione più leggera": "This Google Drive file is too big for web clips: try a lighter version",
    "YouTube in questo momento non ci lascia leggere questo video. Riprova tra qualche minuto": "YouTube won't let us read this video right now. Try again in a few minutes",
    "Durata del video non valida": "Invalid video length",
    "Questa modifica non è ancora disponibile: riprova tra poco": "This edit isn't available yet: try again shortly",
    "Non sono riuscito a cambiare tutte le clip: riprova": "I couldn't change all the clips: please try again",
    "Questo stile non va bene: scegline un altro": "This style doesn't work: pick another one",
    "Le parole di questa clip non ci sono": "This clip's words aren't available",
    "Il testo di questa clip è cambiato nel frattempo: riaprila e riprova": "This clip's text has changed in the meantime: open it again and retry",
    "I tuoi stili sono cambiati su un altro dispositivo": "Your styles changed on another device",
    # pagamenti e account
    "Accedi con un account per comprare": "Sign in to buy",
    "Pagamenti momentaneamente non disponibili: riprova tra poco": "Payments are temporarily unavailable: try again shortly",
    "Le ricariche non sono ancora in vendita: riprova tra poco": "Top-ups aren't on sale yet: try again shortly",
    "Pagamento non avviato: riprova": "Payment not started: please try again",
    "I piani si aprono tra pochi giorni: sei in lista, ti avvisiamo per email appena sono disponibili (con un'offerta di lancio)": "Plans open in a few days: you're on the list, we'll email you as soon as they're available (with a launch offer)",
    "Piano non disponibile": "Plan not available",
    "Questo piano non ha il pagamento annuale": "This plan has no yearly billing",
    "Per cambiare piano apri «Gestisci abbonamento»": "To change plan open «Manage subscription»",
    "È già il tuo piano": "This is already your plan",
    "Abbonamento non trovato: riprova": "Subscription not found: please try again",
    "Ricarica non disponibile": "Top-up not available",
    "Offerta scaduta o non disponibile": "Offer expired or not available",
    "Offerta non disponibile": "Offer not available",
    "L'offerta è per chi non ha ancora un abbonamento": "The offer is for people without a subscription",
    "Acquisto non valido": "Invalid purchase",
    "Non hai un abbonamento attivo": "You don't have an active subscription",
    "Pagina dell'abbonamento non disponibile: riprova": "Subscription page not available: please try again",
    "I pagamenti non sono ancora attivi: riprova tra poco": "Payments aren't active yet: try again shortly",
    "Non riesco a chiudere il tuo abbonamento in questo momento: riprova tra poco": "I can't cancel your subscription right now: try again shortly",
    "Non sono riuscito a eliminare l'account: riprova tra poco": "I couldn't delete the account: try again shortly",
    "Conferma l'eliminazione dell'account": "Confirm account deletion",
    "Accedi di nuovo per eliminare l'account": "Sign in again to delete the account",
}


# in italiano: le frasi del server che su questa pagina cambiano (qui non si caricano file)
SRV_QUI = {
    "YouTube mostra questo video solo a chi ha confermato l'età, quindi non possiamo leggerlo. Se è tuo, caricalo qui come file": "YouTube mostra questo video solo a chi ha confermato l'età, quindi non possiamo leggerlo. Se è tuo, caricalo come file da NoonFrame Studio.",
    "Questo video è solo per gli abbonati del canale. Se è tuo, caricalo qui come file": "Questo video è solo per gli abbonati del canale. Se è tuo, caricalo come file da NoonFrame Studio.",
    "Questo video si vede solo in alcuni Paesi e da qui non riusciamo a leggerlo. Se è tuo, caricalo qui come file": "Questo video si vede solo in alcuni Paesi e da qui non riusciamo a leggerlo. Se è tuo, caricalo come file da NoonFrame Studio.",
    "YouTube in questo momento è in pausa: intanto puoi caricare il file, o usare un link di Twitch, Kick o Google Drive": "YouTube in questo momento è in pausa: intanto puoi usare un link di Twitch, Kick o Google Drive.",
    "YouTube in questo momento è in pausa: riprova domani. Intanto puoi caricare il file, o usare un link di Twitch, Kick o Google Drive": "YouTube in questo momento è in pausa: riprova domani. Intanto puoi usare un link di Twitch, Kick o Google Drive.",
    "Per ora le clip si fanno con video fino a 6 ore: se è più lungo, carica un file con solo il pezzo che ti serve": "Per ora le clip si fanno con video fino a 6 ore: se è più lungo, carica un file con solo il pezzo che ti serve da NoonFrame Studio.",
    "Google Drive ha bloccato i download di questo file per qualche ora perché è stato scaricato troppe volte. Riprova più tardi, oppure caricalo qui come file": "Google Drive ha bloccato i download di questo file per qualche ora perché è stato scaricato troppe volte. Riprova più tardi, oppure caricalo come file da NoonFrame Studio.",
}

# ---- finché i link di YouTube non funzionano sul sito (youtube.py): tutte le frasi che cambiano, in un posto solo
if not youtube.SITO:
    # riprovare non serve, l'app e Google Drive sì. Le parole di appW nella frase diventano un link: se le cambi, cambia anche appW
    NO_IT = "Per ora i link di YouTube non funzionano sul sito. Usa l'app gratis per computer, oppure un link di Google Drive."
    NO_EN = "YouTube links don't work on the website for now. Use the free desktop app, or a Google Drive link."
    for k in ("YouTube in questo momento è in pausa: intanto puoi caricare il file, o usare un link di Twitch, Kick o Google Drive",
              "YouTube in questo momento non ci lascia leggere questo video. Riprova tra qualche minuto",
              "YouTube in questo momento non ci lascia leggere questo video. Riprova tra qualche minuto, oppure usa l'app NoonFrame sul computer"):
        assert k in SRV_EN, k
        SRV_QUI[k], SRV_EN[k] = NO_IT, NO_EN
    # chi sceglie un piano prima di incollare il link deve saperlo prima di pagare
    JS["it"]["v2"]["ytNo"], JS["it"]["v2"]["altLink"] = "Per ora i link di YouTube vanno solo nell'app.", "Usa un altro link"
    JS["en"]["v2"]["ytNo"], JS["en"]["v2"]["altLink"] = "For now, YouTube links only work in the app.", "Use another link"
    JS["it"]["v2"]["ytStop"], JS["en"]["v2"]["ytStop"] = NO_IT, NO_EN      # sotto il campo: il link si ferma nella pagina
    JS["it"]["v2"]["ytExp"] = "Le clip di questo video sono scadute (restano 7 giorni). " + JS["it"]["v2"]["ytNo"]      # dal sito non si possono rifare
    JS["en"]["v2"]["ytExp"] = "The clips from this video have expired (they stay for 7 days). " + JS["en"]["v2"]["ytNo"]
    JS["it"]["badLink"] = "Questo link non va bene: usa un video di Google Drive, twitch.tv/videos/… o kick.com/canale/videos/… (YouTube per ora solo dall'app)."
    JS["en"]["badLink"] = "This link won't work: use a Google Drive video, twitch.tv/videos/… or kick.com/channel/videos/… (YouTube only in the desktop app for now)."
    T["it"]["desc"] = "Incolla il link di una live di Twitch o Kick, o di un video su Google Drive: l'AI trova i momenti migliori e ti dà clip verticali pronte per TikTok, Reels e Shorts."
    T["en"]["desc"] = "Paste a Twitch or Kick stream link, or a Google Drive video: AI finds the best moments and gives you vertical clips ready for TikTok, Reels and Shorts."


def build():
    for lg, t in T.items():
        root = "" if lg == "it" else "../"
        html = PAGE
        html = html.replace("{consensoSrc}", consenso.src())
        html = html.replace("{consenso}", consenso.tag(auto=True, attesa=False))   # prima dello script in pagina, che gli chiede che cosa può contare e salvare
        html = html.replace("{js}", json.dumps(dict(JS[lg], srv=(SRV_EN if lg == "en" else {}), qui=(SRV_QUI if lg == "it" else {})), ensure_ascii=False))
        vals = dict(t, root=root, canon=("clip.html" if lg == "it" else "en/clip.html"), otherLang=("en" if lg == "it" else "it"),
                    termsLabel=("Termini" if lg == "it" else "Terms"), withdrawLabel=("Recedi dal contratto qui" if lg == "it" else "Withdraw from contract here"), cookieLabel=("Cookie" if lg == "it" else "Cookies"), cookieTitle=("Rivedi le tue scelte sui cookie" if lg == "it" else "Review your cookie choices"),
                    langsHtml=('<a class="lang on" aria-current="true">IT</a><a class="lang" href="en/clip.html" lang="en">EN</a>' if lg == "it" else '<a class="lang" href="../clip.html" lang="it">IT</a><a class="lang on" aria-current="true">EN</a>'))
        for k, v in vals.items():
            html = html.replace("{" + k + "}", v)
        # CSP: gira solo lo script di questa pagina (impronta sha256) e i file del sito ('self': il logo animato), niente script inseriti da fuori
        a = html.index("<script>") + len("<script>")
        b = html.index("</script>", a)
        digest = base64.b64encode(hashlib.sha256(html[a:b].encode("utf-8")).digest()).decode()
        assert html.count("<script") == 3 and html.count('<script src="/noonframe-logo.js" defer></script>') == 1 and html.count(consenso.tag(auto=True, attesa=False)) == 1
        assert "script-src 'self' 'unsafe-inline'" in html
        html = html.replace("script-src 'self' 'unsafe-inline'", "script-src 'self' 'sha256-" + digest + "'")
        out = os.path.join(ROOT, "docs", "clip.html" if lg == "it" else "en/clip.html")
        with open(out, "w", encoding="utf-8") as f:
            f.write(html)
        print("scritto", out)


if __name__ == "__main__":
    build()
