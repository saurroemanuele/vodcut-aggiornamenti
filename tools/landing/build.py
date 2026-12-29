#!/usr/bin/env python3
"""La pagina d'ingresso di noonframe.com, nelle 6 lingue e già piena.

    python tools/landing/build.py              anteprima in docs/anteprima/landing/ (solo su questo computer: git non la prende)
    python tools/landing/build.py --live       le pagine vere: docs/index.html, docs/<lingua>/index.html e docs/sitemap.xml
    python tools/landing/build.py --check      solo i controlli, non scrive niente
    python tools/landing/build.py --aggiorna   prima rilegge dal server modelli, vetrina, novità e listino (tools/landing/dati.json); vale con le altre

Quello che cambia da solo (modelli nuovi, tutti i modelli, piani, novità) lo disegna un file solo, docs/landing/pezzi.js: qui, per scriverlo già
nella pagina (Google lo legge e niente salta mentre si carica), e nel browser, quando la risposta fresca del server è diversa. Le regole per leggere
quello che si decide dal pannello sono le stesse di Studio (docs/studio/js/vetrina.js).

La pagina è tools/landing/page.html: {{t:chiave}} = testo tradotto, {{h:chiave}} = titolo con la parte blu fra *asterischi*, {{b:nome}} = blocco fatto
qui sotto, {{z:nome}} = pezzo di pezzi.js, {{v:nome}} = valore. I testi suoi stanno in tools/landing/testi.txt (chiavi lp.*), gli altri sono quelli di
Studio (tools/studio/testi.txt). Se un controllo non passa, il generatore si ferma e non scrive niente.

Quando cambia il listino (prezzi, sconti) la pagina si rifà con --aggiorna --live e si pubblica: i prezzi sono già scritti dentro. Con --live il
generatore si ferma se la fotografia dei dati ha più di 24 ore o se uno sconto che c'è scritto è già finito.
"""
import base64
import concurrent.futures
import datetime
import hashlib
import html
import importlib.util
import json
import pathlib
import re
import subprocess
import sys
import urllib.request

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
DOCS = ROOT / "docs"
sys.path.insert(0, str(ROOT / "tools"))
import consenso   # finestra dei cookie (tools/consenso.py)
import legali     # indirizzi delle pagine legali nelle 6 lingue (tools/legali.py)
import youtube    # YouTube funziona sul sito? (tools/youtube.py)
_spec = importlib.util.spec_from_file_location("studio_build", ROOT / "tools" / "studio" / "build.py")
ST = importlib.util.module_from_spec(_spec)   # lingue, testi, icone e regole: le stesse di Studio
_spec.loader.exec_module(ST)

LIVE = "--live" in sys.argv
CHECK = "--check" in sys.argv
LANGS, SITE, SB, KEY, ERR = ST.LANGS, ST.SITE, ST.SB, ST.SB_KEY, ST.ERR
DATI = HERE / "dati.json"
SUONI = json.loads((HERE / "trailer.json").read_text(encoding="utf-8"))   # il trailer della scena dei suoni: le onde e le parole con i loro secondi
# i moduli di Studio che servono anche qui: gli stessi file con la stessa impronta, così passando a Studio sono già nel browser
SHARED = ("cdn", "core", "ui", "session", "data", "conti", "vetrina", "clip-link", "pacco", "nome", "cliplook", "cursore")
FREE_WORDS = ST.FREE_WORDS | {"Twitch", "Kick", "Drive", "ChatGPT", "VS", "Code", "Instagram", "Windows", "Mac", "xattr", "cr", "Applications", "app", "open", "amp", "Creator"}
# presentazione per i motori di ricerca e per chi condivide il link
OG = {l: f"/landing/og-{l}.jpg" for l in LANGS}
VERIFY = "ARsuTk6v1O_ER9c3LhR758GaG5tOuTTTrLrspeQR910"
DISCORD, INSTAGRAM, MAIL = "https://discord.gg/5cQvNEBfee", "https://www.instagram.com/noonframe.tool/", "business@noonframe.com"
APP = "https://github.com/saurroemanuele/vodcut-aggiornamenti/releases/latest/download/"   # l'app di prima, per chi la usa già


def path_of(lang: str) -> str:
    return "/" if lang == "it" else f"/{lang}/"


def here_of(lang: str) -> str:
    """Dove sta la pagina generata: nel sito, o nell'anteprima."""
    return path_of(lang) if LIVE else "/anteprima/landing" + path_of(lang)


def mark(f: pathlib.Path) -> str:
    # sul file con a capo LF, come lo salva git e lo serve GitHub Pages
    return hashlib.sha256(f.read_bytes().replace(b"\r\n", b"\n")).hexdigest()[:10]


def sha(s: str) -> str:
    return "'sha256-" + base64.b64encode(hashlib.sha256(s.encode("utf-8")).digest()).decode() + "'"


def js_json(x) -> str:
    return json.dumps(x, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")


# ------------------------------------------------------------------ testi: quelli di Studio più i suoi
def load_texts() -> dict:
    S, L = ST.load_texts(), ST.load_texts(HERE / "testi.txt")
    for k in L["it"]:
        if not k.startswith("lp."):
            ERR.append(f"tools/landing/testi.txt: {k} non comincia con lp.")
        if k in S["it"]:
            ERR.append(f"tools/landing/testi.txt: {k} c'è già in tools/studio/testi.txt")
    return {l: {**S[l], **L[l]} for l in LANGS}


# ------------------------------------------------------------------ dati del server, letti con la chiave pubblica come fa la pagina
def ask(path: str, body: dict):
    req = urllib.request.Request(SB + path, data=json.dumps(body).encode(), method="POST",
                                 headers={"apikey": KEY, "Content-Type": "application/json", "User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=40) as r:
        return json.loads(r.read().decode("utf-8"))


def refresh_data():
    """dati.json: la fotografia dei dati del momento. Solo cose pubbliche, le stesse che il sito manda a chiunque lo apra."""
    rpc = lambda n, b: ask(f"/rest/v1/rpc/{n}", b)
    jobs = {("modelli", ""): lambda: ask("/functions/v1/gen", {"op": "models"})["models"], ("strumenti", ""): lambda: rpc("studio_tools_get", {})}
    for l in LANGS:
        jobs[("vetrina", l)] = lambda l=l: rpc("studio_showcase_get", {"p_lang": l})
        jobs[("pannelli", l)] = lambda l=l: rpc("studio_panels_get", {"p_lang": l})
        jobs[("listino", l)] = lambda l=l: ask("/functions/v1/pay", {"op": "catalog", "lang": l})
    with concurrent.futures.ThreadPoolExecutor(6) as ex:
        got = dict(zip(jobs, ex.map(lambda f: f(), jobs.values())))
    ms = node({"riduci": got[("modelli", "")], "cfg": {"lang": "it", "sb": SB}})["modelli"]
    if len(ms) < 20 or not all(got[("listino", l)].get("plans") for l in LANGS):
        sys.exit("il server non ha mandato tutto: tengo la fotografia di prima")
    out = {"quando": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"), "modelli": ms, "strumenti": got[("strumenti", "")],
           "lingue": {l: {k: got[(k, l)] for k in ("vetrina", "pannelli", "listino")} for l in LANGS}}
    DATI.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
    print("aggiornato", DATI.relative_to(ROOT), f"({len(ms)} modelli)")


def node(x: dict) -> dict:
    r = subprocess.run(["node", str(HERE / "prepara.mjs")], input=json.dumps(x, ensure_ascii=False), capture_output=True, text=True, encoding="utf-8")
    if r.returncode or not r.stdout:
        sys.exit("prepara.mjs non ha funzionato:\n" + r.stderr[-3000:])
    if r.stderr.strip():
        ERR.append("prepara.mjs: " + r.stderr.strip()[:600])
    return json.loads(r.stdout)


# ------------------------------------------------------------------ stile e script con l'impronta (come in Studio)
def assets() -> tuple[str, str]:
    own = sorted((DOCS / "landing").glob("*.js"))
    imap = js_json({"imports": {**{f"/studio/js/{n}.js": f"/studio/js/{n}.js?v={mark(DOCS / 'studio' / 'js' / (n + '.js'))}" for n in SHARED},
                                **{f"/landing/{f.name}": f"/landing/{f.name}?v={mark(f)}" for f in own}}})
    tags = (f'<link rel="stylesheet" href="/landing/landing.css?v={mark(DOCS / "landing" / "landing.css")}">\n'
            + f'<script type="importmap">{imap}</script>\n'
            + "".join(f'<link rel="modulepreload" href="{u}">\n' for u in json.loads(imap)["imports"].values() if "/landing.js" not in u)
            + consenso.tag(auto=True) + "\n"
            + f'<script type="module" src="/landing/landing.js?v={mark(DOCS / "landing" / "landing.js")}"></script>')
    return tags, imap


# In testa, prima di tutto: chi è già entrato vede subito «Apri Studio» e non «Accedi», e chi non resta su questa pagina parte senza aspettare che si disegni.
#   ?via=CODICE   il link di un creator: conta il clic (la funzione affiliate riceve solo il codice, e solo se le statistiche non sono spente) e porta a
#                 Studio, nella lingua di chi apre, col codice nell'indirizzo. ?ref=CODICE invece resta qui
#   lingua        solo da noonframe.com senza lingua: quella scelta l'ultima volta, se no quella del browser. Mai per i motori di ricerca e per chi
#                 fa l'anteprima di un link: devono trovare la pagina che hanno chiesto
def head_js() -> str:
    # il primo pezzo ricorda l'ultimo tocco sulla barra finché landing.js non è pronto: lui lo rifà. Se intanto si torna a scrivere, non vale più
    return ("(function(d,w){function no(){if(w.nfTocco)w.nfTocco.removeAttribute('aria-busy');w.nfTocco=null}"
            "d.addEventListener('click',function(e){var b=!w.nfPronta&&e.target.closest&&e.target.closest('#barra button');if(b){e.preventDefault();no();w.nfTocco=b;b.setAttribute('aria-busy','true')}},true);"
            "d.addEventListener('input',function(){if(!w.nfPronta)no()},true)})(document,window);"
            "(function(){try{if((JSON.parse(localStorage.getItem('nf.sess'))||{}).rt)document.documentElement.classList.add('in')}catch(e){}"
            "if(window.top!==window.self)return;"
            "var L=" + js_json(LANGS) + ",q=new URLSearchParams(location.search),w='',i,c=(q.get('via')||'').trim().toUpperCase(),"
            "b=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'']).map(function(x){return String(x).slice(0,2).toLowerCase()});"
            "function p(l){return l==='it'?'/':'/'+l+'/'}"
            "function go(u){window.NF_VIA=true;location.replace(u)}"
            "for(i=0;i<b.length&&!w;i++)if(L.indexOf(b[i])>=0)w=b[i];w=w||'en';"
            "if(/^[A-Z0-9]{3,20}$/.test(c)){if(location.hostname==='noonframe.com'&&" + consenso.CONTA + ")"
            "try{fetch(" + json.dumps(SB + "/functions/v1/affiliate?n=1&c=") + "+c,{keepalive:true,credentials:'omit'}).catch(function(){})}catch(e){}"
            "go(p(w)+'studio/?ref='+c);return}"
            + ("if(location.pathname!=='/'||/bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|lighthouse|pagespeed|google-inspection|googleother|google-read-aloud/i.test(navigator.userAgent))return;"
               "try{var s=localStorage.getItem('nuvora.lang');if(L.indexOf(s)>=0)w=s}catch(e){}"
               "if(w!=='it')go(p(w)+location.search+location.hash)" if LIVE else "")
            + "})()")


# ------------------------------------------------------------------ una lingua
class Page:
    def __init__(self, lang: str, T: dict, Z: dict):
        self.lang, self.T, self.Z, self.used = lang, T[lang], Z, set()
        it = lang == "it"
        self.links = {"privacy": legali.via("privacy", lang), "terms": legali.via("termini", lang), "report": legali.via("segnala", lang),
                      "withdraw": legali.via("recesso", lang), "agents": "/agenti.html" if it else "/en/agents.html",
                      "studio": ST.path_of(lang), "discord": DISCORD, "instagram": INSTAGRAM, "contact": "mailto:" + MAIL, "win": APP + "Noonframe-Setup.exe", "mac": APP + "NoonFrame-Mac.zip"}

    def raw(self, key: str) -> str:
        if key not in self.T:
            ERR.append(f"[{self.lang}] chiave che non esiste: {key}")
            return key
        self.used.add(key)
        return self.T[key]

    def t(self, key: str) -> str:
        return html.escape(self.raw(key), quote=True)

    def h(self, key: str) -> str:
        """Titolo con la parte blu fra *asterischi*; | = a capo."""
        s = html.escape(self.raw(key), quote=False)
        if s.count("*") % 2:
            ERR.append(f"{key} [{self.lang}]: asterischi spaiati")
        # dopo un trattino (sous-titres) il titolo non va a capo: U+2060 lo tiene unito
        return re.sub(r"(?<=\w)-(?=\w)", "-\u2060", re.sub(r"\*([^*]+)\*", r"<i>\1</i>", s)).replace("|", "<br>")

    # ---- per i motori di ricerca e per chi condivide il link
    def meta(self) -> str:
        l, url, x = self.lang, SITE + path_of(self.lang), []
        x.append(f'<title>{self.t("lp.meta.t")}</title>\n<meta name="description" content="{self.t("lp.meta.d")}">')
        if not LIVE:
            x.append('<meta name="robots" content="noindex, nofollow">')
        x.append(f'<link rel="canonical" href="{url}">')
        x += [f'<link rel="alternate" hreflang="{k}" href="{SITE}{path_of(k)}">' for k in LANGS] + [f'<link rel="alternate" hreflang="x-default" href="{SITE}{path_of("en")}">']
        og = {"og:type": "website", "og:site_name": "NoonFrame", "og:title": self.raw("lp.meta.t"), "og:description": self.raw("lp.meta.d"), "og:url": url,
              "og:image": SITE + OG[l], "og:image:width": "1200", "og:image:height": "630", "og:image:alt": self.raw("lp.meta.alt"), "og:locale": ST.LOCALES[l]}
        x += [f'<meta property="{k}" content="{html.escape(v, quote=True)}">' for k, v in og.items()]
        x += [f'<meta property="og:locale:alternate" content="{ST.LOCALES[k]}">' for k in LANGS if k != l]
        x.append('<meta name="twitter:card" content="summary_large_image">')
        if l == "it":
            x.append(f'<meta name="google-site-verification" content="{VERIFY}">')
        return "\n".join(x)

    def faq(self) -> list:
        """Domande e risposte: le chiavi stanno in fila in lp.faq (it), le frasi sono quelle dell'Assistenza di Studio (hc.*) o sue (lp.f.*)."""
        out = []
        for k in FAQ:
            p = f"lp.f.{k}" if f"lp.f.{k}.q" in self.T else f"hc.{k}"
            out.append((self.raw(p + ".q"), self.raw(p + ".a")))
        return out

    def ld(self) -> str:
        url, org = SITE + path_of(self.lang), {"@type": "Organization", "@id": SITE + "/#org", "name": "NoonFrame", "url": SITE + "/", "logo": SITE + "/logo.png", "email": MAIL, "sameAs": [DISCORD, INSTAGRAM]}
        loc = ST.LOCALES[self.lang].replace("_", "-")
        g = [org, {"@type": "WebSite", "@id": SITE + "/#site", "name": "NoonFrame", "url": SITE + "/", "inLanguage": loc, "publisher": {"@id": SITE + "/#org"}},
             {"@type": "WebApplication", "name": "NoonFrame", "url": SITE + ST.path_of(self.lang), "applicationCategory": "MultimediaApplication", "operatingSystem": "Web", "browserRequirements": "HTML5",
              "description": self.raw("lp.meta.d"), "inLanguage": loc, "image": SITE + OG[self.lang], "publisher": {"@id": SITE + "/#org"}},
             {"@type": "FAQPage", "@id": url + "#domande", "inLanguage": loc, "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in self.faq()]}]
        return '<script type="application/ld+json">' + js_json({"@context": "https://schema.org", "@graph": g}) + "</script>"

    def faq_html(self) -> str:
        return "".join(f'<details class="fq" name="fq"{"" if i else " open"}><summary><span>{html.escape(q)}</span></summary><div class="fq-a"><p>{html.escape(a)}</p></div></details>' for i, (q, a) in enumerate(self.faq()))

    # ---- quello che serve agli script: solo i testi che usano davvero
    def texts(self, keys: set) -> str:
        return js_json({k: self.T[k] for k in sorted(keys)})

    def config(self) -> str:
        cfg = {"sb": SB, "key": KEY, "lang": self.lang, "path": path_of(self.lang), "links": self.links, "langs": {l: here_of(l) for l in LANGS}, "langNames": ST.LANG_NAMES, "yt": youtube.SITO}
        if not LIVE:
            cfg["prova"] = True   # nell'anteprima le visite non si contano
        return js_json(cfg)


FAQ = ["cosa", "gratis", "lavoro", "clip", "lunghezza", "disdetta"]


# ------------------------------------------------------------------ controlli
def js_keys(T: dict) -> set:
    """I testi che gli script della pagina possono chiedere: ogni stringa fra apici che è una chiave, e quelle composte ('lp.k.' + x)."""
    keys, it = set(), T["it"]
    files = sorted((DOCS / "landing").glob("*.js")) + [DOCS / "studio" / "js" / f"{n}.js" for n in SHARED]
    for f in files:
        src = f.read_text(encoding="utf-8")
        for a, k in re.findall(r"(\bt\(\s*)?['\"`]([a-z][a-z0-9]{0,5}\.[\w.]*)['\"`$]", src):
            if k.endswith(".") and a:
                group = [x for x in it if x.startswith(k)]
                if not group:
                    ERR.append(f"{f.name}: nessun testo inizia con '{k}'")
                keys.update(group)
            elif k in it:
                keys.add(k)
            elif a:
                ERR.append(f"{f.name}: t('{k}') non esiste")
    return keys


def check_imports():
    """Ogni nome che uno script della pagina importa c'è davvero nel file da cui arriva: cambiando un modulo di Studio la landing non si rompe in silenzio."""
    seen = {}
    def exports(f: pathlib.Path) -> set:
        if f not in seen:
            src = f.read_text(encoding="utf-8")
            out = set(re.findall(r"^export (?:async )?(?:function\*?|class) ([\w$]+)", src, flags=re.M))
            for d in re.findall(r"^export (?:const|let|var) (.+)", src, flags=re.M):
                out.update(re.findall(r"(?:^|, )([\w$]+) = ", d) + re.findall(r"^([\w$]+)", d))
            for d in re.findall(r"^export \{([^}]+)\}", src, flags=re.M):
                out.update(x.split(" as ")[-1].strip() for x in d.split(",") if x.strip())
            seen[f] = out
        return seen[f]
    for f in sorted((DOCS / "landing").glob("*.js")):
        for names, path in re.findall(r"^import \{([^}]+)\} from '([^']+)'", f.read_text(encoding="utf-8"), flags=re.M):
            src = (f.parent / path).resolve()
            if not src.is_file():
                ERR.append(f"{f.name}: importa {path}, che non c'è")
                continue
            for n in names.split(","):
                n = n.split(" as ")[0].strip()
                if n and n not in exports(src):
                    ERR.append(f"{f.name}: {path} non ha più «{n}»")
            if src.parent.name == "js" and src.stem not in SHARED:
                ERR.append(f"{f.name}: {path} non è fra i file di Studio della landing (SHARED)")


def check_data(dati: dict):
    """Prima di pubblicare: i prezzi e gli sconti scritti nella pagina sono quelli di adesso, e i film della vetrina hanno la loro copia leggera."""
    now, at = datetime.datetime.now(datetime.timezone.utc), lambda s: datetime.datetime.fromisoformat(re.sub(r"Z$", "+00:00", s))
    if now - at(dati["quando"]) > datetime.timedelta(hours=24):
        ERR.append(f"la fotografia dei dati è del {dati['quando']}: rifai con --aggiorna")
    for o in dati["lingue"]["it"]["listino"].get("offers") or []:
        end = o.get("endsAt")
        if end and at(end) <= now:
            ERR.append(f"lo sconto scritto nella pagina è finito il {end}: rifai con --aggiorna")
        elif end and at(end) - now < datetime.timedelta(days=3):
            print(f"ATTENZIONE: nella pagina c'è uno sconto che finisce il {end}: da rifare quel giorno con --aggiorna --live")
    # i video della vetrina arrivano dal pannello anche da 14 MB: qui entrano quando c'è la copia leggera con la copertina (shows in dati.js)
    lite = set(re.findall(r"'([0-9a-f]{8})'", (re.search(r"const LITE = \[([^\]]*)\]", (DOCS / "studio" / "js" / "vetrina.js").read_text(encoding="utf-8")) or [""])[0]))
    known = {m["id"] for m in dati["modelli"]}
    for x in dati["lingue"]["it"]["vetrina"]:
        i = re.search(r"/([0-9a-f]{8})\.mp4", str(x.get("cover") or ""))
        if not i or x.get("model") not in known or x.get("mode") != "t2v":
            continue
        if i.group(1) not in lite or not all((DOCS / "studio" / "media" / "vetrina" / (i.group(1) + e)).is_file() for e in (".mp4", ".jpg")):
            print(f"ATTENZIONE: il film di {x.get('model')} non entra nella prima scena finché non ha la copia leggera {i.group(1)}.mp4 e .jpg in docs/studio/media/vetrina (e in LITE di vetrina.js)")


def studio_open() -> bool:
    """Studio si trova su Google? Lo dicono le sei pagine già generate, non il modello."""
    hid = {l: "noindex" in (DOCS / ST.path_of(l).strip("/") / "index.html").read_text(encoding="utf-8")[:6000] for l in LANGS}
    if len(set(hid.values())) > 1:
        ERR.append("Studio è nascosto a Google solo in alcune lingue: rifai tools/studio/build.py")
    return not any(hid.values())


def check_template(tpl: str):
    body = re.sub(r"<script\b.*?</script>|<style\b.*?</style>|<!--.*?-->", " ", tpl, flags=re.S)
    body = re.sub(r"\{\{[^}]+\}\}", " ", body)
    for w in re.findall(r"[A-Za-zÀ-ÿ’']{2,}", re.sub(r"<[^>]+>", " ", body)):
        if w not in FREE_WORDS:
            ERR.append(f"page.html: testo non tradotto «{w}» (usa {{{{t:chiave}}}})")
    for a in re.findall(r'(?:aria-label|title|placeholder|alt)="([^"{]+)"', tpl):
        if a not in FREE_WORDS and re.search(r"[A-Za-zÀ-ÿ]{2,}", a):
            ERR.append(f"page.html: attributo non tradotto «{a}»")


def check_page(lang: str, out: str):
    """La pagina finita: niente segnaposto rimasti, ogni file che nomina c'è, un solo h1, le ancore dei link vecchi."""
    for x in re.findall(r"\{\{[^}]*\}\}", out):
        ERR.append(f"[{lang}] segnaposto rimasto: {x}")
    for u in set(re.findall(r'(?:src|href|poster)(?:-t)?="(/[^"#?]*)', out)) | {OG[lang]}:
        f = DOCS / u.strip("/")
        if u.startswith("/anteprima/landing") or (LIVE and u in [path_of(l) for l in LANGS]):
            continue
        if not (f.is_file() or (f / "index.html").is_file()):
            ERR.append(f"[{lang}] manca il file {u}")
    if out.count("<h1") != 1:
        ERR.append(f"[{lang}] i titoli h1 sono {out.count('<h1')}, ne serve uno")
    for i in ("domande", "download", "scarica-m"):
        if f'id="{i}"' not in out:
            ERR.append(f"[{lang}] manca id=\"{i}\": ci arrivano link già mandati")
    ids = re.findall(r'\bid="([^"]+)"', out)
    for i in sorted({x for x in ids if ids.count(x) > 1}):
        ERR.append(f"[{lang}] id doppio: {i}")


# ------------------------------------------------------------------ la pagina
def render(lang: str, T: dict, tpl: str, tags: str, imap: str, keys: set, z: dict) -> str:
    P, hj = Page(lang, T, z["pezzi"]), head_js()
    csp = ("default-src 'self'; script-src 'self' " + sha(imap) + " " + sha(hj) + "; style-src 'self' 'unsafe-inline'; img-src 'self' data: " + SB
           + "; media-src 'self' " + SB + "; font-src 'self'; connect-src " + SB + "; object-src 'none'; base-uri 'self'; form-action 'none'")
    blocks = {"meta": P.meta, "ld": P.ld, "faq": P.faq_html, "assets": lambda: tags, "head_js": lambda: f"<script>{hj}</script>",
              "csp": lambda: f'<meta http-equiv="Content-Security-Policy" content="{csp}">', "loghi": lambda: LOGHI}
    values = {"lang": lang, "lang_name": ST.LANG_NAMES[lang], "home": here_of(lang), "anno": str(datetime.date.today().year), **P.links}

    def sub(m: re.Match) -> str:
        kind, name = m.group(1), m.group(2)
        if kind == "t":
            return P.t(name)
        if kind == "h":
            return P.h(name)
        box = {"b": blocks, "v": values, "z": P.Z}[kind]
        if name not in box:
            ERR.append(f"page.html: {kind}:{name} non esiste")
            return ""
        return blocks[name]() if kind == "b" else html.escape(values[name], quote=True) if kind == "v" else P.Z[name]

    out = re.sub(r"\{\{(t|h|b|v|z):([\w.@-]+)\}\}", sub, tpl)
    out = out.replace("{{texts}}", P.texts(keys)).replace("{{config}}", P.config()).replace("{{dati}}", js_json(z["dati"]))
    out = out.replace("{{suoni}}", js_json({**{k: SUONI[k] for k in ("d", "fine", "m", "s")}, **SUONI["lingue"][lang]}))
    check_page(lang, out)
    return out


def loghi() -> str:
    """I loghi dei modelli e degli assistenti, a una tinta: gli stessi simboli della pagina di Studio."""
    src = (ROOT / "tools" / "studio" / "page.html").read_text(encoding="utf-8")
    sy = re.findall(r'<symbol id="(?:ml|lg)-[\w-]+".*?</symbol>', src, flags=re.S)
    if len(sy) < 20:
        ERR.append("tools/studio/page.html: non trovo i loghi dei modelli")
    return '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">' + "".join(sy) + "</svg>"


LOGHI = loghi()


def sitemap() -> str:
    day = datetime.date.today().isoformat()
    def group(paths: dict, mine: bool = False) -> str:   # la data solo per le pagine che fa questo generatore: delle altre non sa quando sono cambiate
        alt = "".join(f'\n    <xhtml:link rel="alternate" hreflang="{l}" href="{SITE}{p}"/>' for l, p in paths.items()) + f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{SITE}{paths["en"]}"/>'
        return "".join(f"  <url>\n    <loc>{SITE}{p}</loc>" + (f"\n    <lastmod>{day}</lastmod>" if mine else "") + f"{alt}\n  </url>\n" for p in paths.values())
    out = group({l: path_of(l) for l in LANGS}, True)
    if studio_open():   # Studio solo quando è aperto ai motori di ricerca
        out += group({l: ST.path_of(l) for l in LANGS})
    for it, en in (("/clip.html", "/en/clip.html"), ("/agenti.html", "/en/agents.html")):
        out += group({"it": it, "en": en})
    for p in legali.PAGINE:
        out += group({l: legali.via(p, l) for l in LANGS})
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<!-- generata da tools/landing/build.py: non modificarla a mano -->\n'
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + out + "</urlset>\n")


def main():
    if "--aggiorna" in sys.argv:
        refresh_data()
    T, tpl, dati = load_texts(), (HERE / "page.html").read_text(encoding="utf-8"), json.loads(DATI.read_text(encoding="utf-8"))
    check_template(tpl)
    check_imports()
    keys = js_keys(T)
    if LIVE:
        check_data(dati)
        print("Studio aperto a Google" if studio_open() else "Studio nascosto a Google (noindex)")
    tags, imap = assets()
    stop()
    def one(lang: str) -> dict:
        x = {"modelli": dati["modelli"], "strumenti": dati["strumenti"], **dati["lingue"][lang]}
        return node({"texts": T[lang], "cfg": json.loads(Page(lang, T, {}).config()), "dati": x})
    with concurrent.futures.ThreadPoolExecutor(6) as ex:
        Z = dict(zip(LANGS, ex.map(one, LANGS)))
    pages = {l: render(l, T, tpl, tags, imap, keys, Z[l]) for l in LANGS}
    stop()
    if CHECK:
        print(f"Controlli passati: {len(LANGS)} lingue, {len(keys)} testi per gli script.")
        return
    for l, out in pages.items():
        dest = DOCS / here_of(l).strip("/") / "index.html"
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(out, encoding="utf-8", newline="\n")
        print("scritto", dest.relative_to(ROOT), f"{len(out.encode()) // 1024} KB")
    if LIVE:
        (DOCS / "sitemap.xml").write_text(sitemap(), encoding="utf-8", newline="\n")
        print("scritto docs/sitemap.xml")


def stop():
    if ERR:
        for e in dict.fromkeys(ERR):
            print("ERRORE:", e)
        print(f"\n{len(ERR)} errori: non ho scritto niente.")
        sys.exit(1)


if __name__ == "__main__":
    main()
