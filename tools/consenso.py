"""Finestra dei cookie (docs/consenso.js): il tag con l'impronta del file, uguale per tutti i generatori.

Dopo una modifica a docs/consenso.js si rilanciano i generatori che lo importano: legali.py, clip_page.py, agenti.py, landing/build.py --live
e studio/build.py (che l'impronta la calcola da solo, come per gli altri file di Studio).
"""
import hashlib
import os

DOCS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs")
# NFConsenso.puo('statistiche') in una riga, per l'unico script che non puo' aspettare consenso.js: quello in testa alla landing, che porta
# subito altrove chi arriva dal link di un creator. Se cambia la', cambia qui.
CONTA = ("(function(){if(navigator.globalPrivacyControl||navigator.doNotTrack==='1')return false;"
         "try{var x=JSON.parse(localStorage.getItem('nf.consenso')||'null');return !(x&&Number(x.at)>0)||x.statistiche===true}catch(e){return true}})()")


def src() -> str:
    """Indirizzo dello script. L'impronta si fa sul file con a capo LF, come lo salva git (su Windows la copia di lavoro puo' avere CRLF)."""
    with open(os.path.join(DOCS, "consenso.js"), "rb") as f:
        return "/consenso.js?v=" + hashlib.sha256(f.read().replace(b"\r\n", b"\n")).hexdigest()[:10]


def tag(auto: bool = False, attesa: bool = True) -> str:
    """auto: la finestra esce da sola. attesa: si legge dopo la pagina (defer); senza, subito, per gli script in pagina che chiedono a NFConsenso."""
    return f'<script src="{src()}"{" defer" if attesa else ""}{" data-auto" if auto else ""}></script>'
