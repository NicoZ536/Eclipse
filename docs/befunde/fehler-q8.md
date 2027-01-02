@OFFEN@

# Fehlersuche in Bewegung (Paket Q8)

Zweig `claude/fehlersuche-q8`, Ausgangsstand `7463d3ce` (Fassung 101). In Arbeit. Auf echten Geräten ist nichts geprüft.

## Funde

| Nr. | Wo | Was | Ursache | Korrektur | Nachweis |
|---|---|---|---|---|---|
| 1 | Überall, beim Gehen | Einzelne dunkle Kreuze und kurze Striche blitzten für ein Bild auf, etwa auf Platten, Pilzen, Bretterwänden und an Halmspitzen | Was schmaler ist als ein Bildpunkt (Haarfugen, Spitzen), trifft er mal und mal nicht. Die Tuschekontur machte aus jedem Treffer drei bis fünf dunkle Punkte | Ein einzelner Punkt trägt keine Linie mehr, eine Haarfuge nur ihre eigene (`post.ts`) | `tests/render.rechenarbeit.test.ts` |
| 2 | Wald, Zuflucht, Heiligtum, Aschelande und alle Gebiete mit Nebel, zu Beginn und Ende jedes Kampfes | Laub, Regen, Asche, Glut und Nebelschleier wurden quer durchs Bild gerissen | Der Weg im Wind war Laufzeit mal Windstärke. Steigt diese zu Kampfbeginn, springt er nach zehn Minuten Spielzeit um mehrere hundert Meter | Der Weg wird aufsummiert (`weather.ts`) | `tests/render.wetter.test.ts`, scheiterte vorher |
| 3 | Schrein und verfluchter Schrein beim Benutzen | Die Kugel wirbelte wild: nach zehn Minuten rund 46 und 72 Umdrehungen in gut einer Sekunde | derselbe Rechenfehler beim Drehwinkel | aufsummiert (`objects/kinds.ts`) | `tests/figures.turning.test.ts`, scheiterte vorher |
| 4 | Nebelsängerin, Ertrunkenes Orakel, Rabenjäger, Mechthild, Edda, Albrecht, Herz der Eclipse, Glaskäfer, Hakon, Glockenträger der Unterstadt | Schwaden, Scherben, Rabe, Netz und Glocken sprangen beim Wechsel von Phase oder Clip, Atem und Webrahmen zitterten | dasselbe | gemeinsamer Helfer `figures/anim/turning.ts` | derselbe Test |
