"""La vecchia pagina delle clip (docs/clip.html e docs/en/clip.html): dal 29 dicembre 2026 è solo un rimando.

Le clip dal web si fanno in Studio. L'indirizzo resta perché ci arrivano ancora email, pagamenti, agenti AI e link salvati: ognuno finisce
nel punto giusto di Studio, chi arriva da un motore di ricerca sulla pagina d'ingresso (che è anche il canonical: così il vecchio
risultato si unisce a quello). La pagina di prima è nella storia di git (tools/clip_page.py fino al commit dc913e3f).

  ?job=<id>            le clip di quel lavoro            #clip/<id>
  ?compra=…            piani, ricariche e offerte        #piani
  ?link=<video>        il Clipping col link già scritto  #da=…   (docs/studio/js/pacco.js e arrivo.js)
  ?pagamento=ok        #clip      ?pagamento=annullato   #piani      ?social=ok   #clip
  niente               chi è già entrato: #clip          gli altri: la pagina d'ingresso
Il resto (?ref=, ?via=, ?utm_…) passa così com'è.

Uso: python tools/clip_page.py
"""
import base64
import hashlib
import json
import os

DOCS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs")
T = {
    "it": {"file": "clip.html", "home": "/", "studio": "/studio/", "go": "Vai a NoonFrame",
           "desc": "Video, immagini e voci con l'AI, e clip verticali dai tuoi video lunghi."},
    "en": {"file": "en/clip.html", "home": "/en/", "studio": "/en/studio/", "go": "Go to NoonFrame",
           "desc": "AI video, images and voices, and vertical clips from your long videos."},
}

JS = """(function () {
  var HOME = {home}, ST = {studio}, q = new URLSearchParams(location.search), h = location.hash, to = '', own = ['job', 'compra', 'link', 'pagamento', 'social'];
  var v = {}, i, s, b, inside = false;
  for (i = 0; i < own.length; i++) { v[own[i]] = (q.get(own[i]) || '').trim(); q.delete(own[i]); }
  try { inside = (localStorage.getItem('nf.sess') || 'null') !== 'null'; } catch (e) {}
  if (/(access_token|error)=/.test(h)) to = h;
  else if (/^[0-9a-f-]{36}$/i.test(v.job)) to = '#clip/' + v.job.toLowerCase();
  else if (v.compra || (v.pagamento && v.pagamento !== 'ok')) to = '#piani';
  else if (v.link) {
    b = new TextEncoder().encode(JSON.stringify({ t: 'clip', v: v.link.slice(0, 600) })); s = '';
    for (i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
    to = '#da=' + btoa(s).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '');
  } else if (v.pagamento || v.social || inside) to = '#clip';
  s = q.toString();
  location.replace((to ? ST : HOME) + (s ? '?' + s : '') + to);
})();"""

PAGE = """<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-{sha}'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; form-action 'none'">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>NoonFrame</title>
<link rel="canonical" href="https://noonframe.com{home}">
<script>{js}</script>
<noscript><meta http-equiv="refresh" content="0; url={home}"></noscript>
<meta name="description" content="{desc}">
<meta property="og:title" content="NoonFrame">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="https://noonframe.com{home}">
<meta property="og:image" content="https://noonframe.com/landing/og-{lang}.jpg">
<meta name="theme-color" content="#07090E">
<link rel="icon" href="/favicon.png">
<style>
html, body { height: 100%; margin: 0; background: #07090E; }
body { display: grid; place-items: center; font: 500 16px/1.5 system-ui, sans-serif; }
a { color: #fff; opacity: 0; animation: su .3s 1.5s forwards; }
@keyframes su { to { opacity: 1; } }
</style>
</head>
<body><a href="{home}">{go}</a></body>
</html>
"""


def build():
    for lang, t in T.items():
        js = JS.replace("{home}", json.dumps(t["home"])).replace("{studio}", json.dumps(t["studio"]))
        sha = base64.b64encode(hashlib.sha256(js.encode("utf-8")).digest()).decode()
        page = PAGE
        for k, v in {**t, "lang": lang, "sha": sha}.items():
            page = page.replace("{" + k + "}", v)
        out = os.path.join(DOCS, t["file"])
        with open(out, "w", encoding="utf-8", newline="\n") as f:
            f.write(page.replace("{js}", js))
        print("scritto", out)


if __name__ == "__main__":
    build()
