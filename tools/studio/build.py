#!/usr/bin/env python3
"""NoonFrame Studio: genera la pagina nelle 6 lingue e controlla i testi.

    python tools/studio/build.py          controlla e rigenera docs/studio/ e docs/<lingua>/studio/
    python tools/studio/build.py --check  solo i controlli, non scrive niente

I testi stanno tutti in tools/studio/testi.txt (una riga per testo, le 6 lingue affiancate).
La pagina e' tools/studio/page.html: {{t:chiave}} = testo tradotto, {{b:nome}} = blocco generato qui sotto,
{{v:nome}} = valore (percorsi, lingua). Gli script e lo stile stanno in docs/studio/js e docs/studio/css.
Se un controllo non passa, il generatore si ferma e non scrive niente.
"""
import base64
import hashlib
import html
import json
import pathlib
import re
import sys
import urllib.parse

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DOCS = ROOT / "docs"
STUDIO = DOCS / "studio"
LANGS = ["it", "en", "fr", "de", "pt", "es"]
LANG_NAMES = {"it": "Italiano", "en": "English", "fr": "Français", "de": "Deutsch", "pt": "Português", "es": "Español"}
LOCALES = {"it": "it_IT", "en": "en_GB", "fr": "fr_FR", "de": "de_DE", "pt": "pt_BR", "es": "es_ES"}
SITE = "https://noonframe.com"
SB = "https://jhoidpugjjvvkjccyrxg.supabase.co"
SB_KEY = "sb_publishable_vam6nGEE5qCrRCXknhoWqQ_GvrpnvzR"   # chiave pubblica (sta gia' nel sito e nell'app)
# parole che possono stare nella pagina senza traduzione (nomi propri e simboli)
FREE_WORDS = {"NoonFrame", "HappyWan", "Seedance", "Nano", "Banana", "MCP", "Claude", "ChatGPT", "Cursor", "Veo", "Lite", "Fast",
              "Kling", "Wan", "Flux", "dev", "schnell", "Discord", "Google", "NEW", "K", "noonframe"}
ERR: list[str] = []
WARN: list[str] = []


def path_of(lang: str) -> str:
    return "/studio/" if lang == "it" else f"/{lang}/studio/"


# ------------------------------------------------------------------ testi
def load_texts():
    rows: dict[str, list[str]] = {}
    same_ok: set[str] = set()
    for n, line in enumerate((HERE / "testi.txt").read_text(encoding="utf-8").splitlines(), 1):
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
    """Tipografia di ogni lingua: in francese lo spazio fisso prima di : ; ! ? e %, in tedesco e spagnolo prima di %."""
    if lang == "fr":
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
NAV = [("home", "nav.home"), ("video", "nav.video"), ("images", "nav.images"), ("audio", "nav.audio"), ("clip", "nav.clip"), ("studio", "nav.studio"), ("mcp", "nav.mcp")]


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
            "privacy": "/privacy.html" if it else "/en/privacy.html",
            "terms": "/termini.html" if it else "/en/terms.html",
            "download": "/#download" if it else "/en/#download",
            "discord": "https://discord.gg/5cQvNEBfee",
            "contact": "mailto:business@noonframe.com",
            "help": "/#domande" if it else "/en/#domande",   # domande frequenti della landing, finché non c'è un centro assistenza
        }
        self.links["ugc"] = "mailto:business@noonframe.com?subject=" + urllib.parse.quote(self.raw("news.ugc.mail"))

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
        if a.startswith("tr-") or a in ("trasforma", "video", "clip"):
            return f'href="#{a[3:] if a.startswith("tr-") else a}" data-act="{a}"'
        if a.startswith("@"):
            href = self.links[a[1:]]
            ext = href.startswith("http")
            return f'href="{html.escape(href)}"' + (' target="_blank" rel="noopener"' if ext else "")
        return f'href="#" data-act="{a}"'

    # ------------------------------------------------------------ barra in alto
    def nav_desktop(self) -> str:
        out = []
        for i, k in NAV:
            menu = "" if i == "home" else f' data-menu="{i}"'
            if i == "clip":
                out.append(f'<a class="ni" data-nav="{i}"{menu} {self.act("clip")}>{self.t(k)}</a>')
            elif i == "home":
                out.append(f'<a class="ni" data-nav="home" href="#" data-act="home">{self.t(k)}</a>')
            else:
                a = "menu" if i == "mcp" else "video" if i == "video" else "soon"
                out.append(f'<button class="ni" type="button" data-nav="{i}"{menu} data-act="{a}" aria-haspopup="true" aria-expanded="false">{self.t(k)}</button>')
        return "".join(out)

    def nav_narrow(self) -> str:
        out = []
        for i, k in NAV:
            ic = svg(IC[i], 21, 1.6)
            if i == "clip":
                out.append(f'<a class="nb" data-nav="{i}" {self.act("clip")} aria-label="{self.t(k)}">{ic}</a>')
            elif i == "mcp":
                out.append(f'<a class="nb" data-nav="{i}" {self.act("@agents")} aria-label="{self.t(k)}">{ic}</a>')
            else:
                a = "home" if i == "home" else "video" if i == "video" else "soon"
                out.append(f'<a class="nb" data-nav="{i}" href="#" data-act="{a}" aria-label="{self.t(k)}">{ic}</a>')
        return "".join(out)

    # ------------------------------------------------------------ menu a tendina (come nel prototipo)
    def menus(self) -> str:
        M = {
            "video": (940, [("mode.text", "m-tokyo"), ("mode.photo", "m-montagne"), ("mode.firstlast", "m-onde"), ("mode.avatar", "m-ritratto")], [
                ("menu.modes", [("mode.text", "text", None, "video"), ("mode.photo", "video"), ("mode.firstlast", "video"), ("mode.refs", "video"),
                                ("mode.video", "video"), ("mode.extend", "video"), ("mode.avatar", "avatar")]),
                ("menu.models", [("model.auto", "bars")] + [(f"={n}", "bars", tag) for n, tag in
                                                            [("Veo 3.1 Lite", "tag.fast"), ("Veo 3.1 Fast", "tag.balanced"), ("Kling 3.0", "tag.balanced"),
                                                             ("Wan 3.0", "tag.balanced"), ("Seedance 2.5", "tag.top"), ("Veo 3.1", "tag.top")]]),
                ("menu.transform", [("tr.motion.t|tr.motion.h", "move", "tr.new", "tr-muovi"), ("tr.recast.t|tr.recast.h", "swap", "tr.new", "tr-sostituisci"),
                                    ("tr.v2v.t|tr.v2v.h", "wand", "tr.new", "tr-modifica")])]),
            "images": (760, [("card.drops", "m-gocce"), ("card.product", "m-scarpa"), ("card.astronaut", "m-astronauta"), ("card.jellyfish", "m-medusa")], [
                ("menu.functions", [("mode.text|img.text.h", "text"), ("img.edit", "images"), ("img.vars", "projects"), ("img.bg", "images"),
                                    ("img.expand", "upscale"), ("img.upscale", "upscale"), ("img.animate", "video")]),
                ("menu.models", [("=Nano Banana 3", "bars"), ("=Flux dev", "bars"), ("=Flux schnell", "bars", "tag.fast")])]),
            "audio": (500, [], [
                ("menu.create", [("au.tts", "audio"), ("au.clone", "audio"), ("au.music", "audio"), ("au.sfx", "audio")]),
                ("menu.transform", [("au.dub", "text"), ("au.change", "audio")])]),
            "clip": (500, [], [
                ("menu.from", [("clip.link", "clip", None, "clip"), ("clip.file", "upscale"), ("clip.live", "live")]),
                ("menu.boost", [("clip.hook", "text"), ("clip.broll", "images"), ("clip.dub", "audio")])]),
            "studio": (520, [], [("menu.editor", [("st.open", "studio"), ("st.new", "projects")])]),
            "mcp": (520, [], [
                ("menu.connect", [("=Claude|mcp.claude.h", "mcp", None, "@agents"), ("=ChatGPT|mcp.chatgpt.h", "mcp", None, "@agents"),
                                  ("=Cursor|mcp.cursor.h", "mcp", None, "@agents"), ("mcp.other", "mcp", None, "@agents")]),
                ("menu.resources", [("mcp.guide", "text", None, "@agents"), ("mcp.keys", "projects")])]),
        }
        out = []
        for mid, (w, cards, cols) in M.items():
            h = [f'<div class="menu" id="menu-{mid}" data-for="{mid}" data-w="{w}" role="menu">']
            if cards:
                h.append(f'<div class="m-cards" style="grid-template-columns:repeat({len(cards)},minmax(0,1fr))">')
                for key, img in cards:
                    h.append(f'<a class="m-card" href="#" data-act="soon" role="menuitem"><span class="m-img" data-bg="/studio/media/{img}.jpg"></span>'
                             f'<span class="m-ct">{self.t(key)}</span></a>')
                h.append('</div><div class="m-sep"></div>')
            h.append('<div class="m-cols">')
            for title, rows in cols:
                h.append(f'<div class="m-col"><div class="m-ttl">{self.t(title)}</div>')
                for row in rows:
                    key, ico = row[0], row[1]
                    tag = row[2] if len(row) > 2 else None
                    target = row[3] if len(row) > 3 else "soon"
                    name_k, _, hint_k = key.partition("|")
                    name = html.escape(name_k[1:]) if name_k.startswith("=") else self.t(name_k)
                    if not hint_k and not name_k.startswith("=") and name_k + ".h" in self.T:
                        hint_k = name_k + ".h"
                    hint = f'<span class="m-h">{self.t(hint_k)}</span>' if hint_k else ""
                    tg = f'<span class="m-tag">{self.t(tag)}</span>' if tag else ""
                    h.append(f'<a class="m-row" role="menuitem" {self.act(target)}>{svg(IC[ico], 16, 1.8, "m-ic")}'
                             f'<span class="m-tx"><span class="m-n">{name}</span>{hint}</span>{tg}</a>')
                h.append("</div>")
            h.append("</div></div>")
            out.append("".join(h))
        return "".join(out)

    # ------------------------------------------------------------ ricerca (indice nella pagina, niente server)
    def search_index(self) -> str:
        items = [
            ("nav.video", "srch.tool", "video"), ("nav.images", "srch.tool", "soon"), ("nav.audio", "srch.tool", "soon"), ("=Clipping", "srch.tool", "clip"),
            ("=HappyWan", "srch.vmodel", "video"), ("=Seedance 2.5", "srch.vmodel", "soon"), ("=Veo 3.1", "srch.vmodel", "soon"),
            ("=Kling 3.0", "srch.vmodel", "soon"), ("=Nano Banana 3", "srch.imodel", "soon"), ("=Flux dev", "srch.imodel", "soon"),
            ("tr.motion.t", "srch.tool", "tr-muovi"), ("tr.recast.t", "srch.tool", "tr-sostituisci"), ("tr.v2v.t", "srch.tool", "tr-modifica"),
            ("nav.studio", "srch.editor", "soon"), ("nav.mcp", "srch.mcp", "@agents"), ("srch.contest", "srch.news", "news"),
            ("srch.projects", "srch.projects.k", "soon"), ("nav.library", "srch.library.k", "soon"), ("acc.title", "srch.account.k", "account"),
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
        arrow = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
        contest = (
            f'<a class="nc" style="--nc:#FFC94D" {self.act("soon")} data-sec="news">'
            '<span class="nc-m" style="background:#050505">'
            '<video class="lv" muted playsinline loop preload="none" poster="/studio/media/contest.jpg" data-src="/studio/media/contest.mp4"></video>'
            '<span class="nc-shade ct"></span>'
            f'<span class="chip-gold"><i></i><span>{self.t("news.contest.chip")}</span></span>'
            f'<span class="nc-date"><span>{self.t("news.contest.until")}</span><b>{self.t("news.contest.date")}</b></span>'
            '<span class="nc-foot"><span class="hl3">'
            f'<span class="hl-s">{self.t("news.contest.l1")}</span><span class="hl-gold">{self.t("news.contest.big")}</span>'
            f'<span class="hl-w">{self.t("news.contest.l3")}</span></span>'
            f'<span class="b3 b3-gold">{self.btn("news.contest.cta")}</span></span></span>'
            f'<span class="nc-t">{self.t("news.contest.title")}</span></a>')
        ugc = (
            f'<a class="nc" style="--nc:#FF5A5F" {self.act("@ugc")}>'
            '<span class="nc-m" style="background:#141414 url(/studio/media/creator.jpg) 50% 50%/cover no-repeat">'
            '<video class="lv" muted playsinline loop preload="none" poster="/studio/media/creator.jpg" data-src="/studio/media/creator.mp4"></video>'
            '<span class="nc-shade ugc"></span>'
            f'<span class="chip-pink-l"><i></i><span>{self.t("news.ugc.chip")}</span></span>'
            '<span class="nc-foot"><span class="hl2">'
            f'<span class="hl-w2">{self.t("news.ugc.l1")}</span><span class="hl-ac">{self.t("news.ugc.l2")}</span></span>'
            f'<span class="b3 b3-ac">{self.btn("news.ugc.cta")}</span></span></span>'
            f'<span class="nc-t">{self.t("news.ugc.title")}</span></a>')
        discord = (
            f'<a class="nc" style="--nc:#B9A2FF;--hc:#B9A2FF" {self.act("@discord")}>'
            '<span class="nc-m" style="background:#141414 url(/studio/media/n-discord.jpg) 50% 50%/cover no-repeat">'
            '<video class="lv" muted playsinline loop preload="none" poster="/studio/media/n-discord.jpg" data-src="/studio/media/n-discord.mp4"></video>'
            '<span class="nc-shade hl"></span>'
            f'<span class="chip-dark"><i></i><span>{self.t("news.discord.chip")}</span></span>'
            '<span class="nc-foot"><span class="hl3">'
            f'<span class="hl-s">{self.t("news.discord.l1")}</span><span class="hl-c">Discord</span>'
            f'<span class="hl-w hl-sm">{self.t("news.discord.l3")}</span></span>'
            f'<span class="b3 b3-c"><span>{self.btn("news.discord.cta")}</span>{arrow}</span></span></span>'
            f'<span class="nc-t">{self.t("news.discord.title")}</span></a>')
        return contest + ugc + discord

    # ------------------------------------------------------------ strumenti (6 schede)
    def tiles(self) -> str:
        T = [
            ("=Seedance 2.5", "tile.seedance", "=4K", "seedance.svg", 20, "soon", "b4k"),
            ("=HappyWan", "tile.happywan", "", "wan.png", 22, "video", ""),
            ("=Clipping", "tile.clipping", "tile.clipping.badge", "clipping.svg", 22, "clip", ""),
            ("tile.editor.t", "tile.editor", "", "mark.svg", 24, "soon", ""),
            ("=Nano Banana 3", "tile.nano", "tile.nano.badge", "nanobanana-mono.svg", 22, "soon", ""),
            ("=MCP", "tile.mcp", "=Claude · ChatGPT", "mcp.svg", 20, "@agents", ""),
        ]
        out = []
        for title, sub, badge, logo, ls, a, bcls in T:
            tt = html.escape(title[1:]) if title.startswith("=") else self.t(title)
            bd = ""
            if badge:
                bt = html.escape(badge[1:]) if badge.startswith("=") else self.t(badge)
                bd = f'<span class="tl-b {bcls}">{bt}</span>'
            out.append(f'<a class="tl" {self.act(a)}><span class="tl-i"><img src="/studio/brand/{logo}" alt="" width="{ls}" height="{ls}" loading="lazy"></span>{bd}'
                       f'<span class="tl-tx"><span class="tl-t">{tt}</span><span class="tl-s">{self.t(sub)}</span></span></a>')
        return "".join(out)

    # ------------------------------------------------------------ in evidenza: 4 video di HappyWan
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
        models_v = ["Veo 3.1 Lite", "Veo 3.1 Fast", "Kling 3.0", "Wan 3.0", "Seedance 2.5", "Veo 3.1"]
        cols = [
            ("nav.video", [("model.auto", "soon")] + [("=" + m, "soon") for m in models_v]),
            ("nav.images", [("=Nano Banana 3", "soon"), ("=Flux dev", "soon"), ("=Flux schnell", "soon")]),
            ("foot.tools", [("tr.motion.t", "tr-muovi"), ("tr.recast.t", "tr-sostituisci"), ("tr.v2v.t", "tr-modifica"),
                            ("foot.t2v", "video"), ("foot.i2v", "soon"), ("mode.avatar", "soon"), ("foot.camera", "soon"), ("foot.upscale", "soon"), ("foot.subs", "soon")]),
            ("foot.clips", [("foot.twitch", "clip"), ("foot.youtube", "clip"), ("foot.kick", "clip")]),
            ("foot.brand", [("foot.plans", "plans"), ("srch.projects", "soon"), ("acc.title|u", "account"), ("nav.login|g", "login"), ("foot.logout|u", "logout")]),
            ("foot.legal", [("foot.privacy", "@privacy"), ("foot.terms", "@terms"), ("foot.contact", "@contact")]),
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
        return s.replace("{privacy}", f'<a href="{self.links["privacy"]}" target="_blank" rel="noopener">{self.t("auth.privacy")}</a>')

    def config(self) -> str:
        cfg = {"sb": SB, "key": SB_KEY, "lang": self.lang, "path": path_of(self.lang), "links": self.links,
               "langs": {l: path_of(l) for l in LANGS}, "langNames": LANG_NAMES}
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
        return hashlib.sha256(f.read_bytes()).hexdigest()[:10]
    js = sorted((STUDIO / "js").glob("*.js"))
    imap = json.dumps({"imports": {f"/studio/js/{f.name}": f"/studio/js/{f.name}?v={v(f)}" for f in js}}, separators=(",", ":"))
    csp = "'sha256-" + base64.b64encode(hashlib.sha256(imap.encode("utf-8")).digest()).decode() + "'"
    tags = (f'<link rel="stylesheet" href="/studio/css/studio.css?v={v(STUDIO / "css" / "studio.css")}">\n'
            f'<script type="importmap">{imap}</script>\n'
            f'<script type="module" src="/studio/js/app.js?v={v(STUDIO / "js" / "app.js")}"></script>')
    return tags, csp


ASSETS = assets()


# ------------------------------------------------------------------ pagina
def render(lang: str, T: dict, tpl: str) -> tuple[str, set]:
    P = Page(lang, T)
    blocks = {"nav_desktop": P.nav_desktop, "nav_narrow": P.nav_narrow, "menus": P.menus, "search": P.search_index, "news": P.news,
              "tiles": P.tiles, "hero_slides": P.hero_slides, "hero_dash": P.hero_dash, "footer": P.footer,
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
        for s in re.findall(r"""(?:textContent|innerText|placeholder|title)\s*=\s*['"]([^'"]{3,})['"]""", src):
            if re.search(r"[A-Za-zÀ-ÿ]{3,}", s):
                ERR.append(f"{f.name}: testo scritto a mano «{s}» (usa t())")
        used.update(re.findall(r"""['"]((?:tab|acc|pay|auth|offer|promo|js|nav|foot|tr|cl)\.[\w.]+)['"]""", src))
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
    for lang, out in pages.items():
        dest = DOCS / path_of(lang).strip("/") / "index.html"
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(out, encoding="utf-8", newline="\n")
        print("scritto", dest.relative_to(ROOT))
    print(f"Fatto: {len(T['it'])} testi in {len(LANGS)} lingue.")


if __name__ == "__main__":
    main()
