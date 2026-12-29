#!/usr/bin/env python3
"""NoonFrame Studio: genera la pagina nelle 6 lingue e controlla i testi.

    python tools/studio/build.py          controlla e rigenera docs/studio/ e docs/<lingua>/studio/
    python tools/studio/build.py --check  solo i controlli, non scrive niente
    python tools/studio/build.py --anteprima  solo la pagina italiana in docs/anteprima/studio/ (per provarla dal pannello admin
                                             senza toccare noonframe.com/studio): script e stile copiati li', video e font da /studio/

I testi stanno tutti in tools/studio/testi.txt (una riga per testo, le 6 lingue affiancate).
La pagina e' tools/studio/page.html: {{t:chiave}} = testo tradotto, {{b:nome}} = blocco generato qui sotto,
{{v:nome}} = valore (percorsi, lingua). Gli script e lo stile stanno in docs/studio/js e docs/studio/css.

Versione di prova su un sottodominio di test (solo per il team, fuori da noonframe.com):
    python tools/studio/build.py --prova=test.noonframe.com --out=CARTELLA
scrive in CARTELLA un sito completo e a parte (le 6 lingue, script, stile, font, video, CNAME, robots.txt che blocca tutto),
da pubblicare con GitHub Pages su quel sottodominio. Nella prova i pagamenti sono spenti, le visite non si contano e i link
a privacy, termini e alle altre pagine portano a noonframe.com. CARTELLA si svuota prima (tranne .git).
Se un controllo non passa, il generatore si ferma e non scrive niente.
"""
import base64
import hashlib
import html
import json
import os
import pathlib
import re
import subprocess
import sys
import urllib.parse

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import legali    # indirizzi delle pagine legali nelle 6 lingue (tools/legali.py)
import youtube   # YouTube funziona sul sito? (tools/youtube.py)
DOCS = ROOT / "docs"
STUDIO = DOCS / "studio"
PREVIEW = "--anteprima" in sys.argv
PROVA = next((a.split("=", 1)[1].strip().lower() for a in sys.argv if a.startswith("--prova=")), "")
PROVA_OUT = next((a.split("=", 1)[1] for a in sys.argv if a.startswith("--out=")), "")
BASE = "/anteprima/studio/" if PREVIEW else "/studio/"   # dove stanno script e stile della pagina generata
BASE_APP = "/studio/app/"   # icone, manifest e codice QR dell'app sul telefono
LANGS = ["it", "en", "fr", "de", "pt", "es"]
LANG_NAMES = {"it": "Italiano", "en": "English", "fr": "Français", "de": "Deutsch", "pt": "Português", "es": "Español"}
LOCALES = {"it": "it_IT", "en": "en_GB", "fr": "fr_FR", "de": "de_DE", "pt": "pt_BR", "es": "es_ES"}
SITE = "https://noonframe.com"
SB = "https://jhoidpugjjvvkjccyrxg.supabase.co"
SB_KEY = "sb_publishable_vam6nGEE5qCrRCXknhoWqQ_GvrpnvzR"   # chiave pubblica (sta gia' nel sito e nell'app)
# parole che possono stare nella pagina senza traduzione (nomi propri e simboli)
FREE_WORDS = {"NoonFrame", "HappyWan", "Seedance", "Nano", "Banana", "MCP", "Claude", "ChatGPT", "Cursor", "Veo", "Lite", "Fast",
              "Kling", "Wan", "Flux", "dev", "schnell", "Discord", "Google", "NEW", "K", "noonframe", "Studio"}
CSS = [STUDIO / "css" / n for n in ("studio.css", "pagine.css", "paywall.css", "strumenti.css", "clip.css", "clip-style.css", "creator.css", "onboarding.css", "footer.css")]   # fogli di stile della pagina, in quest'ordine
ERR: list[str] = []
WARN: list[str] = []


def path_of(lang: str) -> str:
    return "/studio/" if lang == "it" else f"/{lang}/studio/"


# ------------------------------------------------------------------ testi
def load_texts(file: pathlib.Path = HERE / "testi.txt"):   # la pagina d'ingresso (tools/landing) ha un file suo, scritto con le stesse regole
    rows: dict[str, list[str]] = {}
    same_ok: set[str] = set()
    for n, line in enumerate(file.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        if " = " not in line:
            ERR.append(f"testi.txt:{n}: manca ' = '")
            continue
        key, rest = line.split(" = ", 1)
        key = key.strip()
        if key.startswith("!"):
            key = key[1:]
            same_ok.add(key)
        parts = [p.strip() for p in rest.split("|||")]
        if len(parts) != len(LANGS):
            ERR.append(f"testi.txt:{n} ({key}): {len(parts)} lingue invece di {len(LANGS)}")
            continue
        if key in rows:
            ERR.append(f"testi.txt:{n}: chiave doppia {key}")
        rows[key] = parts
    T = {l: {} for l in LANGS}
    for key, parts in rows.items():
        it = parts[0]
        ph = sorted(set(re.findall(r"\{\w+\}", it)))
        for l, v in zip(LANGS, parts):
            if not v:
                ERR.append(f"{key} [{l}]: vuoto")
            if sorted(set(re.findall(r"\{\w+\}", v))) != ph:
                ERR.append(f"{key} [{l}]: segnaposto diversi dall'italiano ({v})")
            if "'" in v:
                ERR.append(f"{key} [{l}]: apostrofo dritto, usa ’ ({v})")
            if re.search(r"Noonframe|VODcut|Nuvora|noonFrame", v):
                ERR.append(f"{key} [{l}]: si scrive NoonFrame ({v})")
            if l != "it" and v == it and key not in same_ok and re.search(r"[A-Za-zÀ-ÿ]{3,}", v):
                ERR.append(f"{key} [{l}]: uguale all'italiano, manca la traduzione? (metti ! davanti alla chiave se va bene così)")
            T[l][key] = typo(l, v)
    return T


def typo(lang: str, s: str) -> str:
    """Tipografia di ogni lingua: in francese lo spazio fisso prima di : ; ! ? e % e dentro le virgolette, in tedesco e spagnolo prima di %."""
    if lang == "fr":
        s = s.replace("« ", "«\u00a0").replace(" »", "\u00a0»")
        s = re.sub(r" ([:;!?%])", " \\1", s)
    if lang in ("de", "es"):
        s = s.replace(" %", " %")
    return s


# ------------------------------------------------------------------ icone (dal prototipo)
IC = {
    "home": "M4.5 11.2 12 4.8l7.5 6.4M6.5 9.8V19h11V9.8M10 19v-5h4v5",
    "video": "M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5zM10 9.2v5.6l4.8-2.8z",
    "images": "M4 7.5A2.5 2.5 0 0 1 6.5 5h11A2.5 2.5 0 0 1 20 7.5v9a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5zM4.5 16l4.5-4.5 3.5 3.5 2.5-2.5 4.5 4.5M15.5 9.2a.9.9 0 1 0 0-.01",
    "audio": "M4 10v4M8 6v12M12 9v6M16 4v16M20 10v4",
    "clip": "M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 4 8.12 15.88M14.47 14.48 20 20M8.12 8.12 12 12",
    "live": "M12 13.6a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2zM8.2 15.8a5.4 5.4 0 0 1 0-7.6M15.8 8.2a5.4 5.4 0 0 1 0 7.6M5.4 18.6a9.3 9.3 0 0 1 0-13.2M18.6 5.4a9.3 9.3 0 0 1 0 13.2",
    "studio": "M4 6.5h16M4 12h9M4 17.5h12M16.5 10v4M19.5 15.5v4",
    "mcp": "M9 3.5v4.5M15 3.5v4.5M6.5 8h11v3.2a5.5 5.5 0 0 1-11 0zM12 16.7V21",
    "avatar": "M12 12.2a3.7 3.7 0 1 0 0-7.4 3.7 3.7 0 0 0 0 7.4zM4.8 19.6a7.2 7.2 0 0 1 14.4 0",
    "upscale": "M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7",
    "projects": "M5 5h5.5v5.5H5zM13.5 5H19v5.5h-5.5zM5 13.5h5.5V19H5zM13.5 13.5H19V19h-5.5z",
    "text": "M5 7h14M5 12h9M5 17h11",
    "bars": "M6 18V9M12 18V5M18 18v-6",
    "move": "M14.5 5.2a1.7 1.7 0 1 0 0-.01M9 21l2.6-5.4 2.9 2.4V21M7.5 12.5 10.5 9h3.7l2.3 3.4 2.5.8M11.6 15.6 10.5 9",
    "swap": "M8.5 10a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6zM3.5 18.5a5 5 0 0 1 10 0M15 6.5h5.5M18 4l2.5 2.5L18 9M20.5 15H15M17.5 12.5 15 15l2.5 2.5",
    "wand": "M4.5 19.5l10-10M13 5.5v-2M18.5 11h2M17 7l1.5-1.5M15.5 13.5l1.4 1.4M9.5 4.5l1.4 1.4",
}
IC["tr"] = IC["wand"]
IC["search"] = "M10.8 17.6a6.8 6.8 0 1 0 0-13.6 6.8 6.8 0 0 0 0 13.6zM20 20l-4.4-4.4"
IC["spark"] = "M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9zM18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"
IC["upload"] = "M12 15.5V4.5M7.5 9 12 4.5 16.5 9M5 15v2.5A2 2 0 0 0 7 19.5h10a2 2 0 0 0 2-2V15"
IC["arrow"] = "M5 12h14M13 6l6 6-6 6"
IC["link"] = "M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1.2 1.2M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1.2-1.2"
# solo quello che funziona davvero (13 dic): niente voci "in arrivo" né modelli che non ci sono
NAV = [("home", "nav.home"), ("video", "tr.t2v.t"), ("tr", "tr.title"), ("foto", "tr.t2i.t"), ("audio", "tr.media.audio"), ("clip", "nav.clip")]
NAV_ACT = {"video": "video", "tr": "trasforma", "foto": "tr-foto", "audio": "audio", "clip": "clip"}


def svg(d: str, size: int = 16, sw: float = 1.8, cls: str = "") -> str:
    c = f' class="{cls}"' if cls else ""
    return (f'<svg{c} width="{size}" height="{size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="{sw}" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="{d}"/></svg>')


LOGO = ('<svg viewBox="12 12 76 76" width="{s}" height="{s}" aria-hidden="true"><rect x="14.25" y="14.25" width="39.5" height="27.5" fill="#fff"/>'
        '<rect x="58.25" y="14.25" width="27.5" height="39.5" fill="#36679B"/><rect x="46.25" y="58.25" width="39.5" height="27.5" fill="#fff"/>'
        '<rect x="14.25" y="46.25" width="27.5" height="39.5" fill="#36679B"/></svg>')


class Page:
    """Una lingua: testi, link e blocchi della pagina."""

    def __init__(self, lang: str, T: dict):
        self.lang, self.T = lang, T[lang]
        self.used: set[str] = set()
        it = lang == "it"
        self.links = {
            "agents": "/agenti.html" if it else "/en/agents.html",
            "connect": "/collega.html",
            "privacy": legali.via("privacy", lang),
            "terms": legali.via("termini", lang),
            "download": "/#download" if it else "/en/#download",
            "discord": "https://discord.gg/5cQvNEBfee",
            "instagram": "https://www.instagram.com/noonframe.tool/",
            "contact": "mailto:business@noonframe.com",
            "report": legali.via("segnala", lang),   # segnalare un contenuto (DSA art. 16): va online insieme a Studio
            "withdraw": legali.via("recesso", lang),   # recedere da un acquisto (Codice del consumo, art. 54-bis)
            "help": "#assistenza",   # Centro assistenza dentro Studio (pages.js, helpC)
        }
        self.links["ugc"] = "mailto:business@noonframe.com?subject=" + urllib.parse.quote(self.raw("news.ugc.mail"))
        if PROVA:   # sul sottodominio di test le altre pagine non ci sono: si va su noonframe.com
            self.links = {k: (SITE + v if v.startswith("/") else v) for k, v in self.links.items()}

    def raw(self, key: str) -> str:
        if key not in self.T:
            ERR.append(f"[{self.lang}] chiave che non esiste: {key}")
            return key
        self.used.add(key)
        return self.T[key]

    def t(self, key: str) -> str:
        return html.escape(self.raw(key), quote=True)

    def btn(self, key: str) -> str:
        v = self.raw(key)
        if v.endswith(".") and not v.endswith("…"):
            ERR.append(f"{key} [{self.lang}]: è un pulsante, niente punto finale")
        return html.escape(v, quote=True)

    # ---- azioni: data-act fa partire una funzione dello script, href porta a una pagina vera
    def act(self, a: str) -> str:
        if a.startswith("tr-") or a in ("trasforma", "video", "clip", "audio"):
            return f'href="#{a[3:] if a.startswith("tr-") else a}" data-act="{a}"'
        if a.startswith("@"):
            href = self.links[a[1:]]
            ext = href.startswith("http")
            return f'href="{html.escape(href)}"' + (' target="_blank" rel="noopener"' if ext else "")
        return f'href="#" data-act="{a}"'

    # ------------------------------------------------------------ barra laterale (computer) e barra in basso (telefono)
    def side_nav(self) -> str:
        def item(i, label, a, nav=None, extra=""):
            n = f' data-nav="{nav}"' if nav else ""
            return f'<a class="sb-i{extra}"{n} {a}>{svg(IC[i], 18, 1.7)}<span>{label}</span></a>'
        out = [item("home", self.t("nav.home"), 'href="#" data-act="home"', "home"),
               item("video", self.t("tr.t2v.t"), self.act("video"), "video"),
               item("tr", self.t("tr.title"), self.act("trasforma"), "tr"),
               '<div class="sb-sub">']
        for tool, k in (("muovi", "tr.motion.t"), ("sostituisci", "tr.recast.t"), ("modifica", "tr.v2v.t")):
            out.append(f'<a class="sb-s" data-sub="{tool}" {self.act("tr-" + tool)}>{self.t(k)}</a>')
        out.append("</div>")
        # foto e audio dal testo (16 dic): Crea foto, poi Audio con Voce, Musica, Effetti sonori
        out.append(item("images", self.t("tr.t2i.t"), self.act("tr-foto"), "foto"))
        out.append(item("audio", self.t("tr.media.audio"), self.act("audio"), "audio"))
        out.append('<div class="sb-sub">')
        for tool, k in (("voce", "tr.tts.t"), ("musica", "tr.music.t"), ("suoni", "tr.sfx.t")):
            out.append(f'<a class="sb-s" data-sub="{tool}" {self.act("tr-" + tool)}>{self.t(k)}</a>')
        out.append("</div>")
        out.append(item("clip", self.t("nav.clip"), self.act("clip"), "clip"))
        out.append(f'<div class="sb-h">{self.t("side.yours")}</div>')
        out.append(item("avatar", self.t("nav.account"), self.act("account"), "account", " u-only"))
        out.append(item("bars", self.t("foot.plans"), 'href="#" data-act="plans"'))
        out.append(item("mcp", self.t("srch.mcp"), self.act("@agents")))
        return "".join(out)

    def tab_nav(self) -> str:
        out = []
        for i, k, a, nav in (("home", "nav.home", 'href="#" data-act="home"', "home"), ("video", "tr.t2v.short", self.act("video"), "video"),
                             ("tr", "tr.title", self.act("trasforma"), "tr"),
                             # foto e audio in una sola voce (con sette voci le etichette non ci stanno): si accende per Foto, Voce, Musica ed Effetti
                             ("images", "tr.media.short", self.act("tr-foto"), "foto audio"), ("clip", "nav.clip", self.act("clip"), "clip")):
            out.append(f'<a class="tb" data-nav="{nav}" {a}>{svg(IC[i], 22, 1.6)}<span>{self.t(k)}</span></a>')
        out.append(f'<a class="tb u-only" data-nav="account" {self.act("account")}>{svg(IC["avatar"], 22, 1.6)}<span>{self.t("nav.me")}</span></a>')
        out.append(f'<a class="tb g-only" href="#" data-act="login">{svg(IC["avatar"], 22, 1.6)}<span>{self.t("nav.login")}</span></a>')
        return "".join(out)

    # ------------------------------------------------------------ "Cosa creiamo oggi?": schede e pannelli
    CTABS = (("crea", "tr.t2v.t"), ("muovi", "tr.motion.short"), ("sostituisci", "tr.recast.short"), ("modifica", "tr.v2v.short"), ("clip", "nav.clip"))

    def ctabs(self) -> str:
        return "".join(f'<button class="ct{" on" if i == 0 else ""}" type="button" role="tab" id="ct-{k}" data-ct="{k}" aria-controls="cp-{k}" '
                       f'aria-selected="{"true" if i == 0 else "false"}" tabindex="{0 if i == 0 else -1}">{self.t(lab)}</button>'
                       for i, (k, lab) in enumerate(self.CTABS))

    def cpanes(self) -> str:
        arrow = svg(IC["arrow"], 16, 2.2)
        out = [f'<div class="cp" id="cp-crea" data-cp="crea" role="tabpanel" aria-labelledby="ct-crea">'
               f'<textarea class="c-ta" id="c-p" rows="4" maxlength="2000" aria-label="{self.t("home.ph")}" placeholder="{self.t("home.ph")}"></textarea>'
               f'<div class="c-row"><button class="c-chip" type="button" data-c="idea">{svg(IC["spark"], 15, 1.7)}<span>{self.t("home.idea")}</span></button>'
               f'<button class="c-go" type="button" data-c="go"><span>{self.btn("home.go")}</span><i>{arrow}</i></button></div></div>']
        for tool, k in (("muovi", "motion"), ("sostituisci", "recast"), ("modifica", "v2v")):
            out.append(f'<div class="cp" id="cp-{tool}" data-cp="{tool}" role="tabpanel" aria-labelledby="ct-{tool}" hidden>'
                       f'<button class="c-drop" type="button" data-c="files" data-tool="{tool}">'
                       f'<span class="c-dic">{svg(IC["upload"], 22, 1.7)}</span><b>{self.t("tr." + k + ".h")}</b><small>{self.t("home.files")}</small>'
                       f'<span class="c-dbtn">{self.btn("home.pick")}</span></button></div>')
        out.append(f'<div class="cp" id="cp-clip" data-cp="clip" role="tabpanel" aria-labelledby="ct-clip" hidden>'
                   f'<div class="c-link"><span class="c-lic">{svg(IC["link"], 18, 1.8)}</span>'
                   f'<input class="c-url" id="c-url" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" '
                   f'aria-label="{self.t("cl.link.ph")}" placeholder="{self.t("cl.link.ph")}"></div>'
                   f'<div class="c-row c-row-r"><button class="c-go" type="button" data-c="clip"><span>{self.btn("home.go")}</span><i>{arrow}</i></button></div></div>')
        return "".join(out)

    # ------------------------------------------------------------ ricerca (indice nella pagina, niente server)
    def search_index(self) -> str:
        items = [
            ("tr.t2v.t", "srch.tool", "video"), ("tr.motion.t", "srch.tool", "tr-muovi"), ("tr.recast.t", "srch.tool", "tr-sostituisci"),
            ("tr.v2v.t", "srch.tool", "tr-modifica"), ("tr.t2i.t", "srch.tool", "tr-foto"), ("tr.tts.t", "srch.tool", "tr-voce"),
            ("tr.music.t", "srch.tool", "tr-musica"), ("tr.sfx.t", "srch.tool", "tr-suoni"),
            ("=Clipping", "srch.tool", "clip"), ("acc.title", "srch.account.k", "account"),
            ("foot.plans", "srch.account.k", "plans"),
        ]
        out = []
        for lab, kind, a in items:
            label = lab[1:] if lab.startswith("=") else self.raw(lab)
            it = {"l": label, "k": self.raw(kind)}
            if a.startswith("@"):
                it["h"] = self.links[a[1:]]
            else:
                it["a"] = a
            out.append(it)
        return json.dumps(out, ensure_ascii=False).replace("</", "<\\/")

    # ------------------------------------------------------------ novità
    def news(self) -> str:
        # Schede "Novità": testi e accensione arrivano dal pannello admin (public.studio_panels_get, pages.js) senza ripubblicare.
        # data-panel = id del pannello, data-pf = campo del testo (chip, title, cta, until, date). Il contest parte nascosto: lo mostra
        # solo la lettura del pannello (oggi solo agli account del team, finché non c'è la decisione sul regolamento, DPR 430/2001).
        # Il pannello admin (god.js, ncCard) disegna la stessa scheda: se cambi questa, cambia anche quella.
        def card(panel, color, a, media, chip, title, cta, extra="", hidden=False):
            h = " hidden" if hidden else ""
            return (f'<a class="nc" style="--nc:{color}" {a} data-panel="{panel}"{h}>'
                    f'<span class="nc-m">{media}<span class="nc-shade"></span>{extra}'
                    f'<span class="nc-in"><span class="nc-tx"><span class="nc-chip"><i></i><span data-pf="chip">{chip}</span></span>'
                    f'<span class="nc-t" data-pf="title">{title}</span></span>'
                    f'<span class="nc-btn" data-pf="cta">{cta}</span></span></span></a>')
        vid = lambda n: f'<video class="lv" muted playsinline loop preload="none" poster="/studio/media/{n}.jpg" data-src="/studio/media/{n}.mp4"></video>'
        date = (f'<span class="nc-date"><span data-pf="until">{self.t("news.contest.until")}</span>'
                f'<b data-pf="date">{self.t("news.contest.date")}</b></span>')
        out = card("contest-gennaio", "#FFC94D", self.act("soon"), vid("contest"), self.t("news.contest.chip"), self.t("news.contest.title"),
                   self.btn("news.contest.cta"), date, hidden=True)
        out += card("creator", "#FF5A5F", self.act("@ugc"), vid("creator"), self.t("news.ugc.chip"), self.t("news.ugc.title"), self.btn("news.ugc.cta"))
        out += card("discord", "#B9A2FF", self.act("@discord"), vid("n-discord"), self.t("news.discord.chip"), self.t("news.discord.title"),
                    self.btn("news.discord.cta"))
        # modello per gli annunci creati dal pannello (stessa scheda, senza video: fondo scuro con la luce del colore)
        out += ('<template id="nc-tpl"><a class="nc nc-gen" style="--nc:#B9A2FF" href="#" data-act="soon">'
                '<span class="nc-m"><span class="nc-shade"></span><span class="nc-in"><span class="nc-tx">'
                '<span class="nc-chip"><i></i><span data-pf="chip"></span></span><span class="nc-t" data-pf="title"></span></span>'
                '<span class="nc-btn" data-pf="cta"></span></span></span></a></template>')
        return out

    # ------------------------------------------------------------ strumenti (5 schede) e idee da provare
    def tools(self) -> str:
        T = [("tr.t2v.t", "home.m.crea", "hw-eroe", "video"), ("tr.motion.t", "home.m.muovi", "m-ritratto", "tr-muovi"),
             ("tr.recast.t", "home.m.sostituisci", "hw-samurai", "tr-sostituisci"), ("tr.v2v.t", "home.m.modifica", "hw-auto", "tr-modifica"),
             ("cl.title", "cl.link.ph", "creator", "clip")]
        return "".join(f'<a class="tool" {self.act(a)}><span class="tool-th"><img src="/studio/media/{img}.jpg" alt="" loading="lazy"></span>'
                       f'<span class="tool-tx"><b>{self.t(k)}</b><small>{self.t(sub)}</small></span></a>' for k, sub, img, a in T)

    def ideas(self) -> str:
        # stesse idee della pagina Crea video (tr.ex.*): un clic apre Crea video con la frase, pronta da modificare
        IDEAS = [(1, "hw-drago", True), (5, "m-medusa", False), (6, "m-astronauta", False), (7, "m-tokyo", False)]
        out = []
        for n, img, mv in IDEAS:
            v = f' data-vid="{img}"' if mv else ""
            out.append(f'<a class="idea" href="#video" data-act="idea" data-i="{n}"><span class="idea-th"{v}><img src="/studio/media/{img}.jpg" alt="" loading="lazy">'
                       f'<span class="idea-use">{self.btn("tr.ex.use")}</span></span><span class="idea-t">{self.t("tr.ex." + str(n))}</span></a>')
        return "".join(out)

    # ------------------------------------------------------------ in evidenza: 4 video di HappyWan nel riquadro accanto al campo
    def hero_slides(self) -> str:
        out = []
        for i, n in enumerate(["hw-drago", "hw-samurai", "hw-auto", "hw-eroe"]):
            pre = "auto" if i == 0 else "none"
            out.append(f'<div class="hs{" on" if i == 0 else ""}"><video muted playsinline preload="{pre}" poster="/studio/media/{n}.jpg" '
                       f'data-src="/studio/media/{n}.mp4"></video></div>')
        return "".join(out)

    def hero_dash(self) -> str:
        return "".join(f'<button type="button" class="hd{" on" if i == 0 else ""}" data-slide="{i}" aria-label="{html.escape(self.raw("hero.slide").replace("{n}", str(i + 1)))}"><span></span></button>'
                       for i in range(4))

    # ------------------------------------------------------------ piè di pagina
    def footer(self) -> str:
        cols = [
            ("foot.tools", [("tr.t2v.t", "video"), ("tr.motion.t", "tr-muovi"), ("tr.recast.t", "tr-sostituisci"), ("tr.v2v.t", "tr-modifica")]),
            ("foot.clips", [("foot.twitch", "clip"), ("foot.youtube", "clip"), ("foot.kick", "clip")]),
            ("foot.brand", [("foot.plans", "plans"), ("acc.title|u", "account"), ("nav.login|g", "login"), ("foot.logout|u", "logout")]),
            ("foot.legal", [("foot.privacy", "@privacy"), ("foot.terms", "@terms"), ("foot.report", "@report"), ("foot.contact", "@contact")]),
        ]
        out = []
        for title, links in cols:
            out.append(f'<div class="fc"><div class="fc-t">{self.t(title)}</div>')
            for key, a in links:
                k, _, who = key.partition("|")
                lab = html.escape(k[1:]) if k.startswith("=") else self.t(k)
                cls = ' class="u-only"' if who == "u" else ' class="g-only"' if who == "g" else ""
                out.append(f'<a{cls} {self.act(a)}>{lab}</a>')
            out.append("</div>")
        return "".join(out)

    def hreflang(self) -> str:
        h = "".join(f'<link rel="alternate" hreflang="{l}" href="{SITE}{path_of(l)}">' for l in LANGS)
        return h + f'<link rel="alternate" hreflang="x-default" href="{SITE}{path_of("en")}">'

    def legal_line(self) -> str:
        s = html.escape(self.raw("auth.legal"))
        s = s.replace("{terms}", f'<a href="{self.links["terms"]}" target="_blank" rel="noopener">{self.t("auth.terms")}</a>')
        s = s.replace("{privacy}", f'<a href="{self.links["privacy"]}" target="_blank" rel="noopener">{self.t("auth.privacy")}</a>')
        return s + f' <a href="{self.links["privacy"]}#cookie" data-cookie title="{self.t("foot.cookie.t")}">{self.t("foot.cookie")}</a>'   # riapre la finestra dei cookie (docs/consenso.js)

    def config(self) -> str:
        cfg = {"sb": SB, "key": SB_KEY, "lang": self.lang, "path": path_of(self.lang), "links": self.links,
               "langs": {l: path_of(l) for l in LANGS}, "langNames": LANG_NAMES, "yt": youtube.SITO}
        if PROVA:
            cfg["prova"] = True
        return json.dumps(cfg, ensure_ascii=False).replace("</", "<\\/")

    def texts(self) -> str:
        return json.dumps(self.T, ensure_ascii=False, sort_keys=True).replace("</", "<\\/")


# ------------------------------------------------------------------ stile e script con l'impronta
def assets() -> tuple[str, str]:
    """Stile e script con l'impronta del contenuto nell'indirizzo (?v=...). GitHub Pages fa tenere i file in cache
    10 minuti: con l'impronta, dopo una modifica il browser prende subito i file nuovi (basta ricaricare la pagina).
    Gli import tra i moduli ('./core.js') passano dalla mappa (importmap), che ha l'impronta di ogni file.
    Restituisce i tag da mettere nella testata e l'hash della mappa per la CSP."""
    def v(f: pathlib.Path) -> str:
        # sul file con a capo LF, come lo salva git e lo serve GitHub Pages (su Windows la copia di lavoro puo' avere CRLF)
        return hashlib.sha256(f.read_bytes().replace(b"\r\n", b"\n")).hexdigest()[:10]
    js = sorted((STUDIO / "js").glob("*.js"))
    imap = json.dumps({"imports": {f"{BASE}js/{f.name}": f"{BASE}js/{f.name}?v={v(f)}" for f in js}}, separators=(",", ":"))
    csp = "'sha256-" + base64.b64encode(hashlib.sha256(imap.encode("utf-8")).digest()).decode() + "'"
    # studio.css, pagine.css (Libreria, Trend, MCP, Account, Assistenza), paywall.css (Piani e la sua finestra), strumenti.css (colonna di destra
    # degli strumenti, stage.js), clip.css (Clipping), clip-style.css (l'editor dello stile delle clip), creator.css (pagina e voce Creator),
    # onboarding.css (l'onboarding a domande: file a parte perché il pannello admin ne usa una copia identica) e footer.css (il piede, footer.js)
    # la finestra dei cookie, una per tutto il sito: prima dei moduli, che le chiedono che cosa possono contare e salvare
    tags = (f'<script src="/consenso.js?v={v(DOCS / "consenso.js")}" defer data-auto></script>\n'
            + "".join(f'<link rel="stylesheet" href="{BASE}css/{f.name}?v={v(f)}">\n' for f in CSS)
            + f'<script type="importmap">{imap}</script>\n'
            + f'<script type="module" src="{BASE}js/app.js?v={v(STUDIO / "js" / "app.js")}"></script>')
    return tags, csp


ASSETS = assets()


# ------------------------------------------------------------------ l'app sul telefono (install.js): un manifest per lingua e l'indirizzo corto
def manifest(lang: str, T: dict) -> str:
    """Studio aggiunto alla schermata Home. L'id e' uguale in tutte le lingue: cambiando lingua resta la stessa app, non se ne installa un'altra."""
    x, p, d = T[lang], path_of(lang), BASE_APP
    icon = lambda n, kind, f: {"src": d + f, "sizes": f"{n}x{n}", "type": "image/png", "purpose": kind}
    go = lambda name, r: {"name": name, "url": f"{p}#{r}"}
    return json.dumps({
        "id": "/studio/", "name": "NoonFrame Studio", "short_name": "NoonFrame", "description": x["meta.desc"], "lang": LOCALES[lang].replace("_", "-"), "dir": "ltr",
        "start_url": p, "scope": "/", "display": "standalone", "background_color": "#05070B", "theme_color": "#05070B",
        "icons": [icon(192, "any", "icona-192.png"), icon(512, "any", "icona-512.png"), icon(512, "maskable", "icona-512-piena.png")],
        "shortcuts": [go(x["nav.video"], "crea"), go(x["nav.images"], "foto"), go(x["s.clip"], "clip"), go(x["nav.library"], "libreria")],
    }, ensure_ascii=False, indent=1) + "\n"


def short_page() -> str:
    """noonframe.com/app, l'indirizzo del codice QR: porta a Studio nella lingua del telefono, con il foglio per installare gia' aperto."""
    js = ('(()=>{const L=' + json.dumps(LANGS, separators=(",", ":")) + ',l=(navigator.languages||[navigator.language]).map(x=>String(x).slice(0,2).toLowerCase())'
          '.find(x=>L.includes(x))||"en";location.replace((l==="it"?"":"/"+l)+"/studio/#app")})()')
    h = base64.b64encode(hashlib.sha256(js.encode("utf-8")).digest()).decode()
    return ('<!DOCTYPE html>\n<!-- generata da tools/studio/build.py: non modificarla a mano -->\n<html lang="it">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width, initial-scale=1">\n<meta name="robots" content="noindex, nofollow">\n'
            f'<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'sha256-{h}\'">\n'
            f'<title>NoonFrame Studio</title>\n<script>{js}</script>\n<noscript><meta http-equiv="refresh" content="0; url=/studio/#app"></noscript>\n</head>\n<body></body>\n</html>\n')


# ------------------------------------------------------------------ pagina
def render(lang: str, T: dict, tpl: str) -> tuple[str, set]:
    P = Page(lang, T)
    blocks = {"side_nav": P.side_nav, "tab_nav": P.tab_nav, "ctabs": P.ctabs, "cpanes": P.cpanes, "search": P.search_index, "news": P.news,
              "tools": P.tools, "ideas": P.ideas, "hero_slides": P.hero_slides, "hero_dash": P.hero_dash, "footer": P.footer,
              "ic_search": lambda: svg(IC["search"], 17, 1.8), "ic_bolt": lambda: '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 2 4 14h7l-1.5 8L19 10h-7z"/></svg>',
              "hreflang": P.hreflang, "legal": P.legal_line, "config": P.config, "logo26": lambda: LOGO.format(s=26),
              "logo40": lambda: LOGO.format(s=40), "assets": lambda: ASSETS[0], "csp_script": lambda: ASSETS[1]}
    values = {"lang": lang, "locale": LOCALES[lang], "canonical": SITE + path_of(lang)}

    def sub(m: re.Match) -> str:
        kind, name = m.group(1), m.group(2)
        if kind == "t":
            return P.t(name)
        if kind == "btn":
            return P.btn(name)
        if kind == "b":
            if name not in blocks:
                ERR.append(f"page.html: blocco sconosciuto {name}")
                return ""
            return blocks[name]()
        if kind == "v":
            return html.escape(values[name])
        if kind == "a":
            return P.act(name)
        ERR.append(f"page.html: segnaposto sconosciuto {kind}:{name}")
        return ""

    out = re.sub(r"\{\{(t|btn|b|v|a):([\w.@-]+)\}\}", sub, tpl)
    # i testi per lo script per ultimi: ci finisce tutto il dizionario della lingua
    out = out.replace("{{texts}}", P.texts())
    return out, P.used


def check_template(tpl: str):
    """Nella pagina non deve restare testo scritto a mano: tutto passa da {{t:...}}."""
    body = re.sub(r"<script\b.*?</script>|<style\b.*?</style>|<!--.*?-->", " ", tpl, flags=re.S)
    body = re.sub(r"\{\{[^}]+\}\}", " ", body)
    text = re.sub(r"<[^>]+>", " ", body)
    for word in re.findall(r"[A-Za-zÀ-ÿ’']{2,}", text):
        if word not in FREE_WORDS:
            ERR.append(f"page.html: testo non tradotto «{word}» (usa {{{{t:chiave}}}})")
    for attr in re.findall(r'(?:aria-label|title|placeholder|alt)="([^"{]+)"', tpl):
        if re.search(r"[A-Za-zÀ-ÿ]{2,}", attr) and attr not in FREE_WORDS:
            ERR.append(f"page.html: attributo non tradotto «{attr}»")


def check_js(T: dict) -> set:
    used = set()
    for f in sorted((STUDIO / "js").glob("*.js")):
        src = f.read_text(encoding="utf-8")
        for k in re.findall(r"""\bt\(\s*['"]([\w.]+)['"]""", src):
            if k.endswith("."):   # t('js.u.' + unita'): vale per tutte le chiavi che iniziano cosi'
                group = [x for x in T["it"] if x.startswith(k)]
                if not group:
                    ERR.append(f"{f.name}: nessun testo inizia con '{k}'")
                used.update(group)
                continue
            used.add(k)
            if k not in T["it"]:
                ERR.append(f"{f.name}: t('{k}') non esiste in testi.txt")
        # niente frasi scritte dentro lo script: i testi visibili passano tutti da t()
        # (negli attributi delle pagine scritte come testo, placeholder="${esc(t(...))}" passa già da t(): si guarda solo il testo fisso)
        for s in re.findall(r"""(?:textContent|innerText|placeholder|title)\s*=\s*['"]([^'"]{3,})['"]""", src):
            if s.startswith("${") or s in FREE_WORDS:
                continue
            if re.search(r"[A-Za-zÀ-ÿ]{3,}", s):
                ERR.append(f"{f.name}: testo scritto a mano «{s}» (usa t())")
        used.update(re.findall(r"""['"]((?:tab|acc|pay|auth|offer|promo|js|nav|foot|tr|cl)\.[\w.]+)['"]""", src))
        # le chiavi dello Studio 36 (s.*) e del Clipping (cl2.*) scritte negli elenchi, fuori da t(): devono esistere anche loro
        for k in re.findall(r"""['"]((?:s|cl2)\.[a-z][\w.]*\w)['"]""", src):
            used.add(k)
            if k not in T["it"]:
                ERR.append(f"{f.name}: '{k}' non esiste in testi.txt")
    return used


def main():
    only_check = "--check" in sys.argv
    T = load_texts()
    tpl = (HERE / "page.html").read_text(encoding="utf-8")
    check_template(tpl)
    used = check_js(T)
    pages = {}
    for lang in LANGS:
        out, u = render(lang, T, tpl)
        used |= u
        pages[lang] = out
    for k in sorted(set(T["it"]) - used):
        WARN.append(f"testo mai usato: {k}")
    for w in WARN:
        print("attenzione:", w)
    if ERR:
        for e in ERR:
            print("ERRORE:", e)
        print(f"\n{len(ERR)} errori: non ho scritto niente.")
        sys.exit(1)
    if only_check:
        print(f"Controlli passati: {len(T['it'])} testi in {len(LANGS)} lingue.")
        return
    if PROVA:
        write_prova(pages, T)
        return
    if PREVIEW:
        box = DOCS / "anteprima" / "studio"
        for sub, files in (("js", sorted((STUDIO / "js").glob("*.js"))), ("css", CSS)):
            (box / sub).mkdir(parents=True, exist_ok=True)
            for f in files:
                (box / sub / f.name).write_bytes(f.read_bytes().replace(b"\r\n", b"\n"))
        (box / "index.html").write_text(pages["it"], encoding="utf-8", newline="\n")
        print("scritto", (box / "index.html").relative_to(ROOT), "(anteprima, solo italiano)")
        return
    for lang, out in pages.items():
        dest = DOCS / path_of(lang).strip("/") / "index.html"
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(out, encoding="utf-8", newline="\n")
        print("scritto", dest.relative_to(ROOT))
    write_app(DOCS, T)
    print(f"Fatto: {len(T['it'])} testi in {len(LANGS)} lingue.")
    check_landing()


def check_landing():
    """La pagina d'ingresso (tools/landing/build.py) usa testi e file di Studio: se qui cambia qualcosa, si controlla subito e si rifà nello stesso commit."""
    r = subprocess.run([sys.executable, str(ROOT / "tools" / "landing" / "build.py"), "--check"], capture_output=True, text=True, encoding="utf-8",
                       env={**os.environ, "PYTHONUTF8": "1", "PYTHONDONTWRITEBYTECODE": "1"})
    if r.returncode:
        print("la pagina d'ingresso non passa i controlli:\n" + (r.stdout + r.stderr)[-3000:])
        sys.exit(1)
    if "/landing/landing.js" in (DOCS / "index.html").read_text(encoding="utf-8"):
        print("Adesso rifai anche la pagina d'ingresso: python tools/landing/build.py --aggiorna --live")


def write_app(docs: pathlib.Path, T: dict):
    for lang in LANGS:
        (docs / "studio" / "app" / f"{lang}.webmanifest").write_text(manifest(lang, T), encoding="utf-8", newline="\n")
    (docs / "app").mkdir(parents=True, exist_ok=True)
    (docs / "app" / "index.html").write_text(short_page(), encoding="utf-8", newline="\n")


def write_prova(pages: dict, T: dict):
    """Sito a parte per il sottodominio di test: stessa struttura di noonframe.com (/studio/, /en/studio/...), nient'altro."""
    import shutil
    if not re.fullmatch(r"[a-z0-9-]+(\.[a-z0-9-]+)*\.noonframe\.com", PROVA):
        sys.exit(f"--prova vuole un sottodominio di noonframe.com, non «{PROVA}»")
    if not PROVA_OUT:
        sys.exit("manca --out=CARTELLA")
    out = pathlib.Path(PROVA_OUT).resolve()
    if out == ROOT or ROOT in out.parents or out in ROOT.parents:
        sys.exit("--out deve stare fuori da questo repo")
    out.mkdir(parents=True, exist_ok=True)
    for f in out.iterdir():   # via tutto quello di prima, tranne la storia git
        if f.name == ".git":
            continue
        shutil.rmtree(f) if f.is_dir() else f.unlink()
    for sub in ("js", "css", "fonts", "media", "brand", "app"):
        for f in sorted((STUDIO / sub).rglob("*")):
            if not f.is_file():
                continue
            dest = out / "studio" / sub / f.relative_to(STUDIO / sub)
            dest.parent.mkdir(parents=True, exist_ok=True)
            b = f.read_bytes()
            dest.write_bytes(b.replace(b"\r\n", b"\n") if f.suffix in (".js", ".css") else b)
    for name in ("favicon.png", "logo.png", "consenso.js"):
        shutil.copyfile(DOCS / name, out / name)
    write_app(out, T)
    for lang, html_ in pages.items():
        dest = out / path_of(lang).strip("/") / "index.html"
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(html_, encoding="utf-8", newline="\n")
    go = ('<!DOCTYPE html><html lang="it"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow">'
          '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'">'
          '<meta http-equiv="refresh" content="0; url=/studio/"><title>NoonFrame Studio</title></head>'
          '<body><a href="/studio/">NoonFrame Studio</a></body></html>\n')
    (out / "index.html").write_text(go, encoding="utf-8", newline="\n")
    (out / "404.html").write_text(go, encoding="utf-8", newline="\n")
    (out / "robots.txt").write_text("User-agent: *\nDisallow: /\n", encoding="utf-8", newline="\n")
    (out / "CNAME").write_text(PROVA + "\n", encoding="utf-8", newline="\n")
    (out / ".nojekyll").write_text("", encoding="utf-8")
    (out / "LEGGIMI.md").write_text(
        f"# NoonFrame Studio · versione di prova\n\nSito generato da `tools/studio/build.py --prova={PROVA}` "
        "(repo del sito, ramo `prova/studio-sottodominio`). Non modificare a mano: si rigenera.\n"
        "Solo per le prove del team: generano solo gli account del team, i pagamenti sono spenti.\n",
        encoding="utf-8", newline="\n")
    n = sum(1 for f in out.rglob("*") if f.is_file() and ".git" not in f.parts)
    print(f"Prova per {PROVA}: {n} file in {out}")


if __name__ == "__main__":
    main()
