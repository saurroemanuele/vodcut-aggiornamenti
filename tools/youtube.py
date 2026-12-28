"""I link di YouTube funzionano sul sito (pagina clip)? Per ora no: solo dall'app per computer.

Finché SITO è False le pagine lo dicono e non promettono YouTube dove non va, e la pagina clip ferma il link senza
chiedere al server: aprirlo dal pannello non basta. Quando dal pannello YouTube si apre a tutti si mette True, si
rifanno le pagine e tornano i testi di prima (in Studio torna anche il logo nel Clipping):
  python3 tools/clip_page.py && python3 tools/landing2.py --live && python3 tools/agenti.py
  python3 tools/studio/build.py && python3 tools/studio/build.py --anteprima
"""
SITO = False
