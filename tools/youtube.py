"""I link di YouTube funzionano sul sito (pagina clip)? Per ora no: solo dall'app per computer.

Finché SITO è False le pagine lo dicono e non promettono YouTube dove non va, e la pagina clip ferma il link senza
chiedere al server: aprirlo dal pannello non basta. Quando dal pannello YouTube si apre a tutti si mette True, si
rifanno le pagine e tornano i testi di prima (in Studio torna anche il logo nel Clipping):
  python tools/clip_page.py && python tools/agenti.py
  python tools/studio/build.py && python tools/studio/build.py --anteprima
  python tools/landing/build.py --aggiorna --live
"""
SITO = False
