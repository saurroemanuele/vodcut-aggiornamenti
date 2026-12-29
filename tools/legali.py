"""Pagine legali del sito: Termini, informativa, «Segnala un contenuto» e recesso, in 6 lingue.

uso: python tools/legali.py            -> rifa' testata, menu della lingua e piede di tutte le pagine, e le pagine in fr, de, pt, es
     python tools/legali.py --frasi    -> scrive tools/legali/frasi.json: le frasi inglesi, in ordine, per chi traduce
     python tools/legali.py --check    -> non scrive niente: dice se manca una traduzione o se una pagina non e' aggiornata

Italiano e inglese si scrivono a mano nelle loro pagine (docs/termini.html e docs/en/terms.html, e cosi' le altre), sempre tutte e due.
Le altre lingue nascono da quella inglese: stessa pagina, con le frasi di tools/legali/<lingua>.json ({"frase inglese": "traduzione"}).
Quando cambia una frase inglese lo script si ferma e dice quali traduzioni mancano: cosi' nessuna lingua resta indietro senza che si veda.
"""
import html
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import consenso  # noqa: E402

DOCS = consenso.DOCS
DATI = os.path.join(os.path.dirname(os.path.abspath(__file__)), "legali")
SITO = "https://noonframe.com"
LINGUE = {"it": "Italiano", "en": "English", "fr": "Français", "de": "Deutsch", "pt": "Português", "es": "Español"}
# pagina: (nome in italiano, nome nelle altre lingue, stili, script)
PAGINE = {
    "termini": ("termini.html", "terms.html", ("segnala.css", "legale.css"), ("legale.js",)),
    "privacy": ("privacy.html", "privacy.html", ("segnala.css", "legale.css"), ("legale.js",)),
    "segnala": ("segnala.html", "report.html", ("segnala.css",), ("segnala.js", "legale.js")),
    "recesso": ("recesso.html", "withdraw.html", ("segnala.css", "recesso.css"), ("recesso.js", "legale.js")),
}
FISSI = {   # testi di testata e piede
    "it": ("Lingua", "Link utili", "Termini", "Privacy", "Cookie", "Rivedi le tue scelte sui cookie", "Contatti", "P.IVA"),
    "en": ("Language", "Useful links", "Terms", "Privacy", "Cookies", "Review your cookie choices", "Contact", "VAT no."),
    "fr": ("Langue", "Liens utiles", "Conditions", "Confidentialité", "Cookies", "Revoir tes choix de cookies", "Contact", "N° TVA"),
    "de": ("Sprache", "Nützliche Links", "Bedingungen", "Datenschutz", "Cookies", "Cookie-Auswahl ändern", "Kontakt", "USt-Nr."),
    "pt": ("Idioma", "Links úteis", "Termos", "Privacidade", "Cookies", "Rever suas escolhas de cookies", "Contato", "IVA"),
    "es": ("Idioma", "Enlaces útiles", "Términos", "Privacidad", "Cookies", "Revisar tu elección de cookies", "Contacto", "IVA"),
}
SOCIAL = '<span class="soc"><a href="https://www.instagram.com/noonframe.tool/" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><rect x="3.4" y="3.4" width="17.2" height="17.2" rx="5.2"/><circle cx="12" cy="12" r="4.1"/><path d="M16.9 7.1h.01" stroke-width="2.2"/></svg></a><a href="https://discord.gg/5cQvNEBfee" target="_blank" rel="noopener noreferrer" aria-label="Discord"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.32 4.37a19.8 19.8 0 0 0-4.89-1.52.07.07 0 0 0-.08.04c-.21.38-.44.87-.61 1.25a18.27 18.27 0 0 0-5.49 0 12.6 12.6 0 0 0-.62-1.25.08.08 0 0 0-.08-.04 19.74 19.74 0 0 0-4.88 1.52.07.07 0 0 0-.03.03C.53 9.05-.32 13.58.1 18.06c0 .02.01.04.03.06a19.9 19.9 0 0 0 5.99 3.03.08.08 0 0 0 .08-.03c.46-.63.87-1.3 1.23-1.99a.08.08 0 0 0-.04-.11 13.1 13.1 0 0 1-1.87-.89.08.08 0 0 1-.01-.13l.37-.29a.07.07 0 0 1 .08-.01c3.93 1.79 8.18 1.79 12.06 0a.07.07 0 0 1 .08.01l.37.29a.08.08 0 0 1-.01.13c-.6.35-1.22.65-1.87.89a.08.08 0 0 0-.04.11c.36.7.77 1.36 1.22 1.99a.08.08 0 0 0 .09.03 19.84 19.84 0 0 0 6-3.03.08.08 0 0 0 .03-.06c.5-5.18-.84-9.67-3.55-13.66a.06.06 0 0 0-.03-.03zM8.02 15.33c-1.18 0-2.16-1.09-2.16-2.42s.96-2.42 2.16-2.42c1.21 0 2.18 1.1 2.16 2.42 0 1.33-.96 2.42-2.16 2.42zm7.97 0c-1.18 0-2.15-1.09-2.15-2.42s.95-2.42 2.15-2.42c1.21 0 2.18 1.1 2.16 2.42 0 1.33-.95 2.42-2.16 2.42z"/></svg></a></span>'
GLOBO = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.6 2.5 3.9 5.4 3.9 8.6s-1.3 6.1-3.9 8.6c-2.6-2.5-3.9-5.4-3.9-8.6S9.4 5.9 12 3.4z"/></svg>'


def via(pagina: str, lang: str) -> str:
    """Indirizzo della pagina in una lingua: /termini.html, /en/terms.html, /fr/terms.html..."""
    it, altre = PAGINE[pagina][:2]
    return "/" + it if lang == "it" else f"/{lang}/{altre}"


def legge(nome: str) -> str:
    with open(os.path.join(DOCS, *nome.strip("/").split("/")), encoding="utf-8", newline="") as f:
        return f.read().replace("\r\n", "\n")


def peso(nome: str) -> str:
    """?v= dal contenuto del file: cambia da solo quando cambia il file."""
    import hashlib
    return hashlib.sha256(legge(nome).encode()).hexdigest()[:8]


# ------------------------------------------------------------------ testata e piede, uguali dappertutto
def testa(pagina: str, lang: str) -> str:
    stili, script = PAGINE[pagina][2:]
    r = [f'<link rel="canonical" href="{SITO}{via(pagina, lang)}">']
    r += [f'<link rel="alternate" hreflang="{x}" href="{SITO}{via(pagina, x)}">' for x in LINGUE]
    r += [f'<link rel="alternate" hreflang="x-default" href="{SITO}{via(pagina, "en")}">',
          '<link rel="icon" href="/favicon.png">',
          '<link rel="preload" href="/studio/fonts/host-grotesk.woff2" as="font" type="font/woff2" crossorigin>']
    r += [f'<link rel="stylesheet" href="/{x}?v={peso(x)}">' for x in stili]
    r += [f'<script src="/{x}?v={peso(x)}"></script>' for x in script] + [consenso.tag()]
    return "\n".join(r)


def cima(pagina: str, lang: str) -> str:
    f = FISSI[lang]
    voci = "".join(f'<a href="{via(pagina, x)}" hreflang="{x}" lang="{x}"{" aria-current=\"true\"" if x == lang else ""}>{n}</a>' for x, n in LINGUE.items())
    casa = "/" if lang == "it" else f"/{lang}/"
    return (f'<header class="top">\n  <a class="brand" href="{casa}"><img src="/studio/media/nf-logo.png" alt="" width="28" height="28"><b>NoonFrame</b></a>\n'
            f'  <details class="lang"><summary aria-label="{f[0]}: {LINGUE[lang]}">{GLOBO}{LINGUE[lang]}</summary><nav aria-label="{f[0]}">{voci}</nav></details>\n</header>')


def piede(pagina: str, lang: str) -> str:
    f, p = FISSI[lang], via("privacy", lang)
    return (f'<footer>\n  <div class="ft">\n    <nav aria-label="{f[1]}"><a href="{via("termini", lang)}">{f[2]}</a><a href="{p}">{f[3]}</a>'
            f'<a href="{p}#cookie" data-cookie title="{f[5]}">{f[4]}</a><a href="mailto:business@noonframe.com">{f[6]}</a></nav>\n    {SOCIAL}\n  </div>\n'
            f'  <p class="copy">© 2026 NoonFrame · {f[7]} 13309520966</p>\n  <div class="word" id="word" aria-hidden="true"><canvas></canvas></div>\n</footer>')


def monta(s: str, pagina: str, lang: str) -> str:
    """Rimette testata, menu della lingua e piede; il resto della pagina non si tocca."""
    a, b = s.index("<!-- comune -->"), s.index("<!-- /comune -->")
    s = s[:a] + "<!-- comune -->\n" + testa(pagina, lang) + "\n" + s[b:]
    s, n = re.subn(r"<header class=\"top\">.*?</header>", lambda _: cima(pagina, lang), s, flags=re.S)
    s, m = re.subn(r"<footer>.*?</footer>", lambda _: piede(pagina, lang), s, flags=re.S)
    assert n == 1 and m == 1, f"{pagina} {lang}: testata o piede non trovati"
    return s


# ------------------------------------------------------------------ frasi da tradurre
# La pagina si taglia a ogni elemento di blocco: fra un taglio e l'altro c'e' una frase, con dentro i suoi <a>, <b>, <code> e <br>.
PEZZO = re.compile(r"<!-- comune -->.*?<!-- /comune -->|<header class=\"top\">.*?</header>|<footer>.*?</footer>|<(script|style|svg|canvas)\b.*?</\1>|<!--.*?-->|<[^>]+>|[^<]+", re.S)
DENTRO = {"a", "b", "i", "strong", "code", "br", "span", "em"}   # tutto il resto taglia
LEGGE = re.compile(r'\b(placeholder|aria-label|title|data-label|alt|content)="([^"]+)"')
PAROLA = re.compile(r"[A-Za-zÀ-ÿ]{2}")
UGUALI = re.compile(r"^(NF-…|NoonFrame|Starter|Pro|Ultimate|Emanuele Saurro.*|[\w.]+@[\w.]+|commissariatodips\.it)$")


def tag_di(x: str) -> str:
    m = re.match(r"</?([a-z0-9]+)", x)
    return m.group(1) if m else ""


def frasi_di(s: str) -> list[tuple[int, int, str]]:
    """Le frasi della pagina con la loro posizione: (inizio, fine, frase)."""
    fuori, fila = [], []

    def nuda(k: str) -> bool:
        x = re.sub(r"<[^>]+>", " ", k).strip()
        return not PAROLA.search(html.unescape(x)) or bool(UGUALI.match(x))

    def chiudi():
        # via dai bordi gli spazi, le icone e i tag che non si aprono e non si chiudono qui dentro
        x = list(fila)
        fila.clear()
        while x:
            aperti, spaiati = [], set()
            for i, (_a, _b, t) in enumerate(x):
                if t[0] != "<" or tag_di(t) == "br" or t.startswith(("<svg", "<canvas", "<!--")):
                    continue
                if t[1] != "/":
                    aperti.append(i)
                elif aperti:
                    aperti.pop()
                else:
                    spaiati.add(i)
            spaiati |= set(aperti)
            via_di = lambda i: i in spaiati or not x[i][2].strip() or x[i][2].startswith(("<svg", "<canvas", "<!--"))  # noqa: E731
            if via_di(0):
                x.pop(0)
            elif via_di(len(x) - 1):
                x.pop()
            else:
                break
        if not x:
            return
        a, b = x[0][0], x[-1][1]
        k = s[a:b]
        a += len(k) - len(k.lstrip())
        b -= len(k) - len(k.rstrip())
        if not nuda(s[a:b]):
            fuori.append((a, b, s[a:b]))

    for m in PEZZO.finditer(s):
        t = m.group(0)
        if t[0] == "<" and not t.startswith(("<!-- comune", "<header class", "<footer", "<script", "<style", "<!--")):
            nome = tag_di(t)
            for q in LEGGE.finditer(t):
                if (q.group(1) != "content" or 'name="description"' in t) and not nuda(q.group(2)) and nome not in DENTRO:
                    chiudi()
                    fuori.append((m.start() + q.start(2), m.start() + q.end(2), q.group(2)))
            if nome in DENTRO or nome in ("svg", "canvas"):
                fila.append((m.start(), m.end(), t))
                continue
        elif t[0] != "<":
            fila.append((m.start(), m.end(), t))
            continue
        chiudi()
    chiudi()
    return sorted(fuori)


def traduci(s: str, D: dict, lang: str, manca: list) -> str:
    """La pagina inglese con le frasi di un'altra lingua."""
    for a, b, k in reversed(frasi_di(s)):
        if k in D:
            v = D[k]
            if lang == "de" and s[a - 1] != '"' and not s[:a].endswith("<title>"):   # «E-Mail» non si spezza al trattino
                v = re.sub(r"E-Mail(?![^<]*>)", '<span class="nb">E-Mail</span>', v)
            s = s[:a] + v + s[b:]
        elif (lang, k) not in manca:
            manca.append((lang, k))
    s = s.replace('<html lang="en">', f'<html lang="{lang}">')
    for p in PAGINE:   # i collegamenti fra le pagine legali restano nella lingua
        s = s.replace(via(p, "en"), via(p, lang))
    return s.replace('href="/en/studio/', f'href="/{lang}/studio/')


def controlla(k: str, v: str) -> str:
    """Stessi tag, stessi link e stessi segnaposto della frase inglese."""
    def ossa(x: str) -> list:
        return sorted(re.findall(r"</?[a-z0-9]+|href=\"[^\"]+\"|\{\w+\}|<code>.*?</code>", x))
    return "" if ossa(k) == ossa(v) else "tag o link diversi"


def main() -> int:
    check, frasi = "--check" in sys.argv, "--frasi" in sys.argv
    err, manca, fatte = [], [], {}
    for p, (it, altre, *_r) in PAGINE.items():
        for lang, nome in (("it", it), ("en", "en/" + altre)):
            fatte[nome] = monta(legge(nome), p, lang)
    if frasi:
        os.makedirs(DATI, exist_ok=True)
        fuori = {p: list(dict.fromkeys(k for _a, _b, k in frasi_di(fatte["en/" + PAGINE[p][1]]))) for p in PAGINE}
        with open(os.path.join(DATI, "frasi.json"), "w", encoding="utf-8", newline="\n") as f:
            json.dump(fuori, f, ensure_ascii=False, indent=1)
        print({p: len(v) for p, v in fuori.items()})
        return 0
    for lang in ("fr", "de", "pt", "es"):
        f = os.path.join(DATI, lang + ".json")
        if not os.path.exists(f):
            err.append(f"manca {f}")
            continue
        with open(f, encoding="utf-8") as h:
            D = json.load(h)
        for k, v in D.items():
            if controlla(k, v):
                err.append(f"[{lang}] {controlla(k, v)}: {k[:90]}")
        for p, (_it, altre, *_r) in PAGINE.items():
            fatte[f"{lang}/{altre}"] = monta(traduci(fatte["en/" + altre], D, lang, manca), p, lang)
    for lang, k in manca[:40]:
        err.append(f"[{lang}] da tradurre: {html.unescape(k)[:120]}")
    if len(manca) > 40:
        err.append(f"... e altre {len(manca) - 40} frasi")
    if err and not check:   # una traduzione che manca lascerebbe la frase inglese in mezzo alla pagina: non si scrive niente
        print("\n".join(err) + "\nNiente scritto: prima vanno sistemate queste frasi.")
        return 1
    for nome, s in fatte.items():
        q = os.path.join(DOCS, *nome.split("/"))
        ora = legge(nome) if os.path.exists(q) else ""
        if check:
            if ora != s:
                err.append(f"da rifare: {nome} (python tools/legali.py)")
        elif ora != s:
            os.makedirs(os.path.dirname(q), exist_ok=True)
            with open(q, "w", encoding="utf-8", newline="\n") as h:
                h.write(s)
            print("scritto", nome)
    print("\n".join(err) or f"A posto: {len(fatte)} pagine.")
    return 1 if err else 0


if __name__ == "__main__":
    sys.exit(main())
