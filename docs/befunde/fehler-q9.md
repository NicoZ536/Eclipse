# Passt das Bild zur Handlung? (Paket Q9)

@OFFEN@

Zweig `claude/fehlersuche-q9`, Ausgangsstand `659a2e2` (Fassung 103). Anlass: Ein Käfig schwebte ohne Halt über dem Holzfäller (`winch`, mit Fassung 103 behoben). Gesucht wird dieselbe Fehlerart überall: technisch richtig, aber das Bild passt nicht zu dem, was gerade geschieht.

## Werkzeug

`node e2e/handlung.mjs <ordner> alle|<gebiet>|<auftrag>|<art>|<ablauf>`: Ein Bot spielt jeden Auftrag im echten Spiel durch. Je Ziel entstehen fünf Bilder (an, läuft, Ding des Ablaufs, fertig, danach), dazu Ende, Portal und alle Ziele, wie sie zurückbleiben. Alles auf einem Bogen je Auftrag.
