"""Caratteri delle clip per l'anteprima di Studio: gli stessi file dell'app, ridotti alle lettere latine e in woff2.

    python tools/studio/caratteri_clip.py <cartella dei .ttf dell'app>

Servono fonttools e brotli (solo su questo computer, il sito non li usa). Licenze: SIL OFL 1.1 e Apache 2.0 (Luckiest Guy)."""
import os
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'docs', 'studio', 'fonts', 'clip')
# nome nel sito, file dell'app, peso (None = il file ha un peso solo)
FACES = [('montserrat-800', 'Montserrat', 800), ('montserrat-900', 'Montserrat', 900), ('poppins-700', 'Poppins-Bold', None),
         ('inter-700', 'Inter', 700), ('inter-800', 'Inter', 800), ('rubik-800', 'Rubik', 800), ('anton-400', 'Anton-Regular', None),
         ('bebas-400', 'BebasNeue-Regular', None), ('bangers-400', 'Bangers-Regular', None), ('luckiest-400', 'LuckiestGuy-Regular', None),
         ('lilita-400', 'LilitaOne-Regular', None), ('oswald-700', 'Oswald', 700), ('archivoblack-400', 'ArchivoBlack-Regular', None),
         ('titan-400', 'TitanOne-Regular', None), ('barlow-700', 'BarlowCondensed-Bold', None), ('fredoka-700', 'Fredoka', 700)]
UNI = [*range(0x20, 0x7F), *range(0xA0, 0x180), 0x218, 0x219, 0x21A, 0x21B, 0x2010, 0x2011, 0x2013, 0x2014, 0x2018, 0x2019, 0x201A, 0x201C, 0x201D, 0x201E,
       0x2022, 0x2026, 0x2039, 0x203A, 0x20AC, 0x2122, 0x2212, 0xD7]


def main(src):
    os.makedirs(OUT, exist_ok=True)
    tot = 0
    for name, file, w in FACES:
        f = TTFont(os.path.join(src, file + '.ttf'))
        if w and 'fvar' in f:
            # Inter si stringe da solo quando è grande (asse opsz): nel video le scritte sono grandi, quindi il massimo
            axes = {a.axisTag: (w if a.axisTag == 'wght' else a.maxValue if a.axisTag == 'opsz' else a.defaultValue) for a in f['fvar'].axes}
            f = instancer.instantiateVariableFont(f, axes)
        o = subset.Options()
        o.flavor, o.layout_features, o.hinting, o.desubroutinize = 'woff2', ['kern', 'liga', 'mark', 'mkmk', 'ccmp', 'locl'], False, True
        s = subset.Subsetter(o)
        s.populate(unicodes=UNI)
        s.subset(f)
        p = os.path.join(OUT, name + '.woff2')
        subset.save_font(f, p, o)
        tot += os.path.getsize(p)
        print(f'{name:18} {os.path.getsize(p) / 1024:6.1f} KB')
    print(f'in tutto {tot / 1024:.0f} KB')


if __name__ == '__main__':
    main(sys.argv[1])
