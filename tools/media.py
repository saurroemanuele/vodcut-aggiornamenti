"""I video nostri nel deposito pubblico di Supabase (bucket «sito»): GitHub Pages regge circa 100 GB al mese, con la vetrina piena di video non bastano.

  python tools/media.py                    quali video ci sono, quanto pesano, che cosa cambia rispetto a docs/studio/js/cdn.js
  python tools/media.py --cartella DIR     prepara DIR con i file da caricare (<impronta>/<nome>.mp4); il comando per caricarli lo scrive in fondo
  python tools/media.py --controlla        chiede ogni file al deposito: ci sono tutti, col peso giusto?
  python tools/media.py --accendi          come --controlla, e se è tutto a posto scrive docs/studio/js/cdn.js
  python tools/media.py --spegni           cdn.js vuoto: si torna a prendere tutto da qui

L'impronta del contenuto sta nell'indirizzo, quindi un file cambiato ha un indirizzo nuovo e quello vecchio resta buono per chi ha la pagina aperta. Un video
nuovo che non è ancora nel deposito si prende da qui finché non si rilancia --accendi. Dopo --accendi o --spegni si rifanno le pagine (studio/build.py e
landing/build.py), perché cambia l'impronta di cdn.js."""
import argparse, concurrent.futures as cf, hashlib, json, pathlib, shutil, sys, urllib.request

DOCS = pathlib.Path(__file__).resolve().parent.parent / "docs"
OUT = DOCS / "studio" / "js" / "cdn.js"
CDN = "https://jhoidpugjjvvkjccyrxg.supabase.co/storage/v1/object/public/sito/"
PROGETTO = "jhoidpugjjvvkjccyrxg"
MIN = 100_000   # sotto non vale la pena


def video():
    """{indirizzo nel sito: (impronta, file)}"""
    out = {}
    for d in (DOCS / "studio" / "media", DOCS / "landing" / "media"):
        for f in sorted(d.rglob("*.mp4")):
            if f.stat().st_size >= MIN:
                out["/" + f.relative_to(DOCS).as_posix()] = (hashlib.sha256(f.read_bytes()).hexdigest()[:8], f)
    return out


def scrivi(files):
    righe = "".join(f"  '{u}': '{h}',\n" for u, h in files.items())
    OUT.write_bytes(("// generato da tools/media.py: i video che stanno anche nel deposito pubblico di Supabase. Vuoto = si prendono tutti da qui\n"
                     f"export const CDN = '{CDN if files else ''}';\nexport const FILES = {{{chr(10) + righe if files else ''}}};\n").encode())
    print("scritto", OUT.relative_to(DOCS.parent), len(files), "video")


def ce(x):
    u, (h, f) = x
    q = urllib.request.Request(f"{CDN}{h}/{f.name}", headers={"Range": "bytes=0-0", "User-Agent": "Mozilla/5.0"})
    try:
        with urllib.request.urlopen(q, timeout=20) as r:
            n, t = int((r.headers.get("Content-Range") or "/0").split("/")[-1]), r.headers.get("Content-Type")
        return "" if n == f.stat().st_size and t == "video/mp4" else f"{u}: di là pesa {n}, qui {f.stat().st_size} ({t})"
    except Exception as e:
        return f"{u}: {e}"


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    a = argparse.ArgumentParser()
    for x in ("controlla", "accendi", "spegni"):
        a.add_argument("--" + x, action="store_true")
    a.add_argument("--cartella")
    a = a.parse_args()
    if a.spegni:
        return scrivi({})
    v, ora = video(), OUT.read_text("utf-8")
    print(f"{len(v)} video, {sum(f.stat().st_size for _, f in v.values()) / 1e6:.0f} MB")
    if a.cartella:
        d = pathlib.Path(a.cartella).resolve()
        if d.exists() and any(d.iterdir()):
            sys.exit(f"{d} non è vuota")
        for h, f in v.values():
            (d / h).mkdir(parents=True, exist_ok=True)
            shutil.copyfile(f, d / h / f.name)
        print(f'pronta {d}\nper caricarla, da dentro quella cartella:\n  npx supabase storage cp -r . ss:///sito/ --remote={PROGETTO} -j 4 --content-type video/mp4 '
              '--cache-control "public, max-age=31536000, immutable"')
    elif a.controlla or a.accendi:
        with cf.ThreadPoolExecutor(8) as p:
            no = [x for x in p.map(ce, v.items()) if x]
        print("\n".join(no) or "ci sono tutti")
        if no:
            sys.exit(f"{len(no)} non vanno: cdn.js resta com'è")
        if a.accendi:
            scrivi({u: h for u, (h, _) in v.items()})
    else:
        nuovi = [u for u, (h, _) in v.items() if f"'{u}': '{h}'" not in ora]
        print("spento: si prendono tutti da qui" if "CDN = ''" in ora else "\n".join(["acceso; da caricare:"] + nuovi) if nuovi else "acceso, aggiornato")


if __name__ == "__main__":
    main()
