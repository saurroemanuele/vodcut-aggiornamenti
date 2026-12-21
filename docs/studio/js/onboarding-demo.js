// NoonFrame Studio · dati di prova dell'onboarding (?onboarding=demo): fase «Primo accesso», variante A della configurazione di base
// (tools/onboarding/predefinito.it.json del ramo feature/onboarding di VODcut, proposta 39), nella forma della risposta di
// web_onboarding op get. Si carica solo con ?onboarding=demo: nessuna chiamata al server, niente si salva.
// In più dell'originale c'è l'inglese (tr.en) per provare la regola delle lingue di txt(); le altre lingue cadono sull'inglese.
// Generato da uno script a partire da quel file: se la configurazione di base cambia, va rigenerato.
// I creator hanno nomi d'esempio (Creator 1…5): i nomi veri stanno solo nella configurazione del database (repo pubblico).
const DATA = {
 "show": true,
 "run": null,
 "flow": "primo",
 "version": 0,
 "variant": "A",
 "nome": "",
 "lang": "it",
 "fase": {
  "nome": "Primo accesso",
  "saltabile": true,
  "quando": "primo_accesso"
 },
 "domande": [
  {
   "id": "canale",
   "tipo": "una",
   "titolo": "Come ci hai conosciuto?",
   "saluto": true,
   "mescola": true,
   "scelte": [
    {
     "v": "tiktok",
     "t": "TikTok"
    },
    {
     "v": "instagram",
     "t": "Instagram"
    },
    {
     "v": "youtube",
     "t": "YouTube"
    },
    {
     "v": "google",
     "t": "Google"
    },
    {
     "v": "altro",
     "t": "Altro",
     "altro": "Dove?",
     "fissa": true,
     "tr": {
      "en": {
       "t": [
        "Other",
        "Altro"
       ],
       "altro": [
        "Where?",
        "Dove?"
       ]
      }
     }
    }
   ],
   "vis": {
    "m": "hw-samurai",
    "cap": "Veo 3.1 Fast · 5 s",
    "p": "Un samurai sotto la pioggia al neon di Tokyo sfodera la spada, al rallentatore",
    "tr": {
     "en": {
      "p": [
       "A samurai in Tokyo’s neon rain draws his sword, in slow motion",
       "Un samurai sotto la pioggia al neon di Tokyo sfodera la spada, al rallentatore"
      ]
     }
    }
   },
   "tr": {
    "en": {
     "titolo": [
      "How did you hear about us?",
      "Come ci hai conosciuto?"
     ]
    }
   }
  },
  {
   "id": "creator",
   "tipo": "una",
   "titolo": "Da quale creator?",
   "colonne": 2,
   "mescola": true,
   "titoloSe": {
    "se": {
     "q": "canale",
     "in": [
      "google"
     ]
    },
    "t": "Prima avevi visto un video di uno di loro?"
   },
   "mostra": {
    "q": "canale",
    "in": [
     "tiktok",
     "instagram",
     "youtube",
     "google"
    ]
   },
   "scelte": [
    {
     "v": "creator1",
     "t": "Creator 1"
    },
    {
     "v": "creator2",
     "t": "Creator 2"
    },
    {
     "v": "creator3",
     "t": "Creator 3"
    },
    {
     "v": "creator4",
     "t": "Creator 4"
    },
    {
     "v": "creator5",
     "t": "Creator 5"
    },
    {
     "v": "noonframe",
     "t": "NoonFrame",
     "fissa": true
    },
    {
     "v": "no",
     "t": "No",
     "fissa": true,
     "larga": true,
     "mostra": {
      "q": "canale",
      "in": [
       "google"
      ]
     }
    }
   ],
   "vis": {
    "m": "creator",
    "cap": "Kling 4.0 · 6 s",
    "p": "Un creator registra nella sua stanza tra luci rosa e verdi, la camera si avvicina piano",
    "tr": {
     "en": {
      "p": [
       "A creator records in their room under pink and green lights, the camera slowly moves in",
       "Un creator registra nella sua stanza tra luci rosa e verdi, la camera si avvicina piano"
      ]
     }
    }
   },
   "link": true,
   "tr": {
    "en": {
     "titolo": [
      "Which creator?",
      "Da quale creator?"
     ],
     "titoloSe": [
      "Had you seen a video by one of them?",
      "Prima avevi visto un video di uno di loro?"
     ]
    }
   }
  },
  {
   "id": "ruolo",
   "tipo": "una",
   "titolo": "Cosa fai?",
   "mescola": true,
   "scelte": [
    {
     "v": "creator",
     "t": "Creator"
    },
    {
     "v": "clipper",
     "t": "Clipper o editor",
     "tr": {
      "en": {
       "t": [
        "Clipper or editor",
        "Clipper o editor"
       ]
      }
     }
    },
    {
     "v": "agenzia",
     "t": "Agenzia o azienda",
     "tr": {
      "en": {
       "t": [
        "Agency or company",
        "Agenzia o azienda"
       ]
      }
     }
    },
    {
     "v": "svago",
     "t": "Per divertimento",
     "tr": {
      "en": {
       "t": [
        "Just for fun",
        "Per divertimento"
       ]
      }
     }
    },
    {
     "v": "altro",
     "t": "Altro",
     "altro": "Cosa fai?",
     "fissa": true,
     "tr": {
      "en": {
       "t": [
        "Other",
        "Altro"
       ],
       "altro": [
        "What do you do?",
        "Cosa fai?"
       ]
      }
     }
    }
   ],
   "vis": {
    "m": "contest",
    "cap": "Seedance 2.5 · 5 s",
    "p": "Un trofeo d’oro gira su un palco mentre piovono banconote, luci blu e rosa",
    "tr": {
     "en": {
      "p": [
       "A gold trophy spins on a stage as banknotes rain down, blue and pink lights",
       "Un trofeo d’oro gira su un palco mentre piovono banconote, luci blu e rosa"
      ]
     }
    }
   },
   "tr": {
    "en": {
     "titolo": [
      "What do you do?",
      "Cosa fai?"
     ]
    }
   }
  },
  {
   "id": "follower",
   "tipo": "una",
   "titolo": "Quanti follower hai?",
   "sotto": "In tutto, su tutti i social.",
   "mostra": {
    "q": "ruolo",
    "in": [
     "creator",
     "clipper"
    ]
   },
   "scelte": [
    {
     "v": "0-1k",
     "t": "Meno di 1.000",
     "tr": {
      "en": {
       "t": [
        "Under 1,000",
        "Meno di 1.000"
       ]
      }
     }
    },
    {
     "v": "1k-10k",
     "t": "1.000 – 10.000",
     "tr": {
      "en": {
       "t": [
        "1,000 – 10,000",
        "1.000 – 10.000"
       ]
      }
     }
    },
    {
     "v": "10k-100k",
     "t": "10.000 – 100.000",
     "tr": {
      "en": {
       "t": [
        "10,000 – 100,000",
        "10.000 – 100.000"
       ]
      }
     }
    },
    {
     "v": "100k+",
     "t": "Più di 100.000",
     "tr": {
      "en": {
       "t": [
        "Over 100,000",
        "Più di 100.000"
       ]
      }
     }
    }
   ],
   "vis": {
    "m": "n-discord",
    "cap": "Veo 3.1 Fast · 5 s",
    "p": "Un pubblico con le mani alzate sotto i laser di un concerto, coriandoli nell’aria",
    "tr": {
     "en": {
      "p": [
       "A crowd with raised hands under concert lasers, confetti in the air",
       "Un pubblico con le mani alzate sotto i laser di un concerto, coriandoli nell’aria"
      ]
     }
    }
   },
   "tr": {
    "en": {
     "titolo": [
      "How many followers do you have?",
      "Quanti follower hai?"
     ],
     "sotto": [
      "In total, across all your socials.",
      "In tutto, su tutti i social."
     ]
    }
   }
  },
  {
   "id": "ore",
   "tipo": "una",
   "titolo": "Quanto tempo ti porta via il montaggio ogni settimana?",
   "sotto": "Tagli, sottotitoli e clip compresi.",
   "mostra": {
    "q": "ruolo",
    "in": [
     "creator",
     "clipper",
     "agenzia"
    ]
   },
   "scelte": [
    {
     "v": "0-2",
     "t": "Meno di 2 ore",
     "tr": {
      "en": {
       "t": [
        "Under 2 hours",
        "Meno di 2 ore"
       ]
      }
     }
    },
    {
     "v": "2-5",
     "t": "2 – 5 ore",
     "tr": {
      "en": {
       "t": [
        "2 – 5 hours",
        "2 – 5 ore"
       ]
      }
     }
    },
    {
     "v": "5-10",
     "t": "5 – 10 ore",
     "tr": {
      "en": {
       "t": [
        "5 – 10 hours",
        "5 – 10 ore"
       ]
      }
     }
    },
    {
     "v": "10+",
     "t": "Più di 10 ore",
     "tr": {
      "en": {
       "t": [
        "Over 10 hours",
        "Più di 10 ore"
       ]
      }
     }
    }
   ],
   "vis": {
    "m": "hw-auto",
    "cap": "Seedance 2.5 · 5 s",
    "p": "Un’auto sportiva nera corre nel deserto al tramonto, ripresa dal drone",
    "tr": {
     "en": {
      "p": [
       "A black sports car races through the desert at sunset, filmed by a drone",
       "Un’auto sportiva nera corre nel deserto al tramonto, ripresa dal drone"
      ]
     }
    }
   },
   "tr": {
    "en": {
     "titolo": [
      "How much time does editing take you each week?",
      "Quanto tempo ti porta via il montaggio ogni settimana?"
     ],
     "sotto": [
      "Cuts, captions and clips included.",
      "Tagli, sottotitoli e clip compresi."
     ]
    }
   }
  },
  {
   "id": "tool",
   "tipo": "piu",
   "titolo": "Hai già usato altri tool di video AI?",
   "sotto": "Anche più di uno.",
   "mescola": true,
   "scelte": [
    {
     "v": "higgsfield",
     "t": "Higgsfield"
    },
    {
     "v": "kling",
     "t": "Kling"
    },
    {
     "v": "sora",
     "t": "Sora"
    },
    {
     "v": "altro",
     "t": "Altro",
     "altro": "Quale?",
     "fissa": true,
     "tr": {
      "en": {
       "t": [
        "Other",
        "Altro"
       ],
       "altro": [
        "Which one?",
        "Quale?"
       ]
      }
     }
    },
    {
     "v": "no",
     "t": "No, mai",
     "fissa": true,
     "sola": true,
     "tr": {
      "en": {
       "t": [
        "No, never",
        "No, mai"
       ]
      }
     }
    }
   ],
   "vis": {
    "m": "hw-drago",
    "cap": "HappyWan · 5 s",
    "p": "Un drago di fuoco vola tra i grattacieli di notte, la camera lo segue",
    "tr": {
     "en": {
      "p": [
       "A fire dragon flies between skyscrapers at night, the camera follows it",
       "Un drago di fuoco vola tra i grattacieli di notte, la camera lo segue"
      ]
     }
    }
   },
   "tr": {
    "en": {
     "titolo": [
      "Have you used other AI video tools?",
      "Hai già usato altri tool di video AI?"
     ],
     "sotto": [
      "Pick as many as you like.",
      "Anche più di uno."
     ]
    }
   }
  },
  {
   "id": "dolore",
   "tipo": "una",
   "titolo": "Cosa ti pesa di più dei tool che usi?",
   "sotto": "Scegli la cosa più fastidiosa.",
   "mescola": true,
   "mostra": {
    "q": "tool",
    "in": [
     "higgsfield",
     "kling",
     "sora",
     "altro"
    ]
   },
   "scelte": [
    {
     "v": "abbonamenti",
     "t": "Pago troppi abbonamenti",
     "tr": {
      "en": {
       "t": [
        "I pay for too many subscriptions",
        "Pago troppi abbonamenti"
       ]
      }
     }
    },
    {
     "v": "costo",
     "t": "Costano troppo per quello che fanno",
     "tr": {
      "en": {
       "t": [
        "They cost too much for what they do",
        "Costano troppo per quello che fanno"
       ]
      }
     }
    },
    {
     "v": "risultati",
     "t": "I risultati non sono quelli che volevo",
     "tr": {
      "en": {
       "t": [
        "The results aren’t what I wanted",
        "I risultati non sono quelli che volevo"
       ]
      }
     }
    },
    {
     "v": "tempo",
     "t": "Ci metto troppo tempo",
     "tr": {
      "en": {
       "t": [
        "It takes me too long",
        "Ci metto troppo tempo"
       ]
      }
     }
    },
    {
     "v": "altro",
     "t": "Altro",
     "altro": "Cosa?",
     "fissa": true,
     "tr": {
      "en": {
       "t": [
        "Other",
        "Altro"
       ],
       "altro": [
        "What?",
        "Cosa?"
       ]
      }
     }
    }
   ],
   "vis": {
    "m": "hw-eroe",
    "cap": "Kling 4.0 · 5 s",
    "p": "Un eroe in armatura atterra in mezzo alla strada sollevando la polvere",
    "tr": {
     "en": {
      "p": [
       "An armoured hero lands in the middle of the street, kicking up dust",
       "Un eroe in armatura atterra in mezzo alla strada sollevando la polvere"
      ]
     }
    }
   },
   "tr": {
    "en": {
     "titolo": [
      "What bothers you most about the tools you use?",
      "Cosa ti pesa di più dei tool che usi?"
     ],
     "sotto": [
      "Pick the most annoying one.",
      "Scegli la cosa più fastidiosa."
     ]
    }
   }
  },
  {
   "id": "freno",
   "tipo": "una",
   "titolo": "Cosa ti ha frenato finora?",
   "mescola": true,
   "mostra": {
    "q": "tool",
    "in": [
     "no"
    ]
   },
   "scelte": [
    {
     "v": "costo",
     "t": "Costa troppo",
     "tr": {
      "en": {
       "t": [
        "It costs too much",
        "Costa troppo"
       ]
      }
     }
    },
    {
     "v": "difficile",
     "t": "Sembra complicato",
     "tr": {
      "en": {
       "t": [
        "It looks complicated",
        "Sembra complicato"
       ]
      }
     }
    },
    {
     "v": "partire",
     "t": "Non so da dove partire",
     "tr": {
      "en": {
       "t": [
        "I don’t know where to start",
        "Non so da dove partire"
       ]
      }
     }
    },
    {
     "v": "tempo",
     "t": "Non ho tempo",
     "tr": {
      "en": {
       "t": [
        "I don’t have time",
        "Non ho tempo"
       ]
      }
     }
    },
    {
     "v": "altro",
     "t": "Altro",
     "altro": "Cosa?",
     "fissa": true,
     "tr": {
      "en": {
       "t": [
        "Other",
        "Altro"
       ],
       "altro": [
        "What?",
        "Cosa?"
       ]
      }
     }
    }
   ],
   "vis": {
    "m": "hw-eroe",
    "cap": "Kling 4.0 · 5 s",
    "p": "Un eroe in armatura atterra in mezzo alla strada sollevando la polvere",
    "tr": {
     "en": {
      "p": [
       "An armoured hero lands in the middle of the street, kicking up dust",
       "Un eroe in armatura atterra in mezzo alla strada sollevando la polvere"
      ]
     }
    }
   },
   "tr": {
    "en": {
     "titolo": [
      "What has held you back so far?",
      "Cosa ti ha frenato finora?"
     ]
    }
   }
  },
  {
   "id": "crea",
   "tipo": "piu",
   "titolo": "Cosa vuoi creare?",
   "sotto": "Anche più di uno.",
   "mescola": true,
   "scelte": [
    {
     "v": "video",
     "t": "Video",
     "vis": {
      "m": "hw-eroe",
      "cap": "Video · Kling 4.0 · 5 s",
      "p": "Un eroe in armatura atterra in mezzo alla strada sollevando la polvere",
      "tr": {
       "en": {
        "cap": [
         "Videos · Kling 4.0 · 5 s",
         "Video · Kling 4.0 · 5 s"
        ],
        "p": [
         "An armoured hero lands in the middle of the street, kicking up dust",
         "Un eroe in armatura atterra in mezzo alla strada sollevando la polvere"
        ]
       }
      }
     },
     "tr": {
      "en": {
       "t": [
        "Videos",
        "Video"
       ]
      }
     }
    },
    {
     "v": "foto",
     "t": "Foto",
     "vis": {
      "foto": true,
      "cap": "Foto · Nano Banana Pro",
      "p": "Un ritratto in luce di finestra, meduse nel buio dell’oceano, una scarpa da corsa",
      "tr": {
       "en": {
        "cap": [
         "Photos · Nano Banana Pro",
         "Foto · Nano Banana Pro"
        ],
        "p": [
         "A window-light portrait, jellyfish in the dark ocean, a running shoe",
         "Un ritratto in luce di finestra, meduse nel buio dell’oceano, una scarpa da corsa"
        ]
       }
      }
     },
     "tr": {
      "en": {
       "t": [
        "Photos",
        "Foto"
       ]
      }
     }
    },
    {
     "v": "clip",
     "t": "Clip dai tuoi video",
     "vis": {
      "m": "creator",
      "cap": "Clip dai tuoi video · 9 clip",
      "p": "Dal podcast di 41 minuti, 9 clip verticali con i sottotitoli",
      "tr": {
       "en": {
        "cap": [
         "Clips from your videos · 9 clips",
         "Clip dai tuoi video · 9 clip"
        ],
        "p": [
         "From a 41-minute podcast, 9 vertical clips with captions",
         "Dal podcast di 41 minuti, 9 clip verticali con i sottotitoli"
        ]
       }
      }
     },
     "tr": {
      "en": {
       "t": [
        "Clips from your videos",
        "Clip dai tuoi video"
       ]
      }
     }
    },
    {
     "v": "audio",
     "t": "Voce e musica",
     "vis": {
      "onda": true,
      "cap": "Voce e musica · Eleven Music v2.5 · 30 s",
      "p": "Synthwave lenta per un video di notte in città, senza voce",
      "tr": {
       "en": {
        "cap": [
         "Voice and music · Eleven Music v2.5 · 30 s",
         "Voce e musica · Eleven Music v2.5 · 30 s"
        ],
        "p": [
         "Slow synthwave for a night-time city video, no vocals",
         "Synthwave lenta per un video di notte in città, senza voce"
        ]
       }
      }
     },
     "tr": {
      "en": {
       "t": [
        "Voice and music",
        "Voce e musica"
       ]
      }
     }
    }
   ],
   "vis": {
    "mosaico": true
   },
   "tr": {
    "en": {
     "titolo": [
      "What do you want to create?",
      "Cosa vuoi creare?"
     ],
     "sotto": [
      "Pick as many as you like.",
      "Anche più di uno."
     ]
    }
   }
  }
 ],
 "fine": {
  "titolo": "Il tuo Studio è pronto, {nome}.",
  "base": "Scegli cosa creare e premi Genera.",
  "righe": [
   {
    "se": {
     "q": "dolore",
     "in": [
      "abbonamenti"
     ]
    },
    "t": "Kling, Veo, Seedance e gli altri modelli, in un posto solo.",
    "tr": {
     "en": {
      "t": [
       "Kling, Veo, Seedance and the other models, all in one place.",
       "Kling, Veo, Seedance e gli altri modelli, in un posto solo."
      ]
     }
    }
   },
   {
    "se": {
     "q": "dolore",
     "in": [
      "costo"
     ]
    },
    "t": "Vedi quanti crediti costa ogni video prima di generarlo.",
    "tr": {
     "en": {
      "t": [
       "See how many credits each video costs before you generate it.",
       "Vedi quanti crediti costa ogni video prima di generarlo."
      ]
     }
    }
   },
   {
    "se": {
     "q": "dolore",
     "in": [
      "risultati"
     ]
    },
    "t": "Prova la stessa idea con più modelli e tieni la migliore.",
    "tr": {
     "en": {
      "t": [
       "Try the same idea with several models and keep the best one.",
       "Prova la stessa idea con più modelli e tieni la migliore."
      ]
     }
    }
   },
   {
    "se": {
     "q": "dolore",
     "in": [
      "tempo"
     ]
    },
    "t": "Incolla un link e ricevi le clip verticali già pronte.",
    "tr": {
     "en": {
      "t": [
       "Paste a link and get vertical clips ready to post.",
       "Incolla un link e ricevi le clip verticali già pronte."
      ]
     }
    }
   },
   {
    "se": {
     "q": "freno",
     "in": [
      "costo"
     ]
    },
    "t": "Vedi quanti crediti costa ogni video prima di generarlo.",
    "tr": {
     "en": {
      "t": [
       "See how many credits each video costs before you generate it.",
       "Vedi quanti crediti costa ogni video prima di generarlo."
      ]
     }
    }
   },
   {
    "se": {
     "q": "freno",
     "in": [
      "difficile",
      "partire"
     ]
    },
    "t": "Parti da un esempio pronto e cambia solo quello che vuoi.",
    "tr": {
     "en": {
      "t": [
       "Start from a ready-made example and change only what you want.",
       "Parti da un esempio pronto e cambia solo quello che vuoi."
      ]
     }
    }
   },
   {
    "se": {
     "q": "freno",
     "in": [
      "tempo"
     ]
    },
    "t": "Incolla un link e ricevi le clip verticali già pronte.",
    "tr": {
     "en": {
      "t": [
       "Paste a link and get vertical clips ready to post.",
       "Incolla un link e ricevi le clip verticali già pronte."
      ]
     }
    }
   }
  ],
  "mosaico": "crea",
  "tr": {
   "en": {
    "titolo": [
     "Your Studio is ready, {nome}.",
     "Il tuo Studio è pronto, {nome}."
    ],
    "base": [
     "Pick what to create and press Generate.",
     "Scegli cosa creare e premi Genera."
    ]
   }
  }
 },
 "resume": null
};

export function demoData(nome) {
  const d = JSON.parse(JSON.stringify(DATA));
  d.nome = typeof nome === 'string' ? nome : '';
  return d;
}
