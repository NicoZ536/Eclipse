# Fassung 59: Hochkant sieht aus wie quer

Meldung: „die grafik im allgemeinen sieht schlechter aus im hochkant modus als im querformat. sieht so aus als würde einfach rangezoomt werden“ (iPhone 15 Pro).

Bogen `fassung59-hochformat.jpg`, oben hochkant: Wald vorher und nachher, Waldboss vorher und nachher, Boss in Valtheris und Zuflucht nachher. Unten quer: Wald, Boss, Zuflucht.

## Ursache
Gemessen mit `node src/render/dev/lagen.mjs`: Wald, gleiche Stelle, gleicher Zeitpunkt, 393 × 852 gegen 852 × 393 bei dreifacher Dichte, als iPhone 15 Pro ausgewiesen.

| | hochkant vorher | quer | hochkant jetzt |
|---|---|---|---|
| Bildziel Niedrig | 472 × 1022 | 1022 × 472 | unverändert |
| Bildziel Mittel (Regelfall) | 884 × 1917 | 1917 × 884 | unverändert |
| Bildziel Hoch | 983 × 2130 | 2130 × 983 | unverändert |
| Bildpunkte je Punkt, Niedrig / Mittel / Hoch | 1,2 / 2,25 / 2,5 | gleich | unverändert |
| Kontur in Bildpunkten, Niedrig / Mittel / Hoch | 1 / **3** / **3** | 1 / 1 / 1 | 1 / 1 / 1 |
| Kameraabstand | 31,5 m | 21 m | 45,5 m |
| Punkte je Meter | **42,9** | 29,7 | 29,7 |
| Held (1,9 m) in Punkten | 49,2 | 34,9 | 33,5 |
| Schattenkarte Mittel | 1024 × 1024 | 1024 × 1024 | 704 × 1488 |
| Schattenpunkt Mittel | 14 × 31 mm | 32 × 28 mm | 26 × 29 mm |

1. **Kontur nach der Bildhöhe.** `Post.setSize` rechnete die Strichstärke aus der Höhe des Bildziels. Gedreht sprang sie auf Mittel und Hoch von 1 auf 3 Bildpunkte. Das hat das Bild am stärksten vergröbert.
2. **Kamera zu nah.** Der Abstand war hochkant bei 1,5-fach gedeckelt, das Bild ist aber 2,17-mal so hoch: Alles war 1,45-mal so groß, während Schraffur und Korn ihre Größe behielten. Die Vermutung aus dem Auftrag stimmt.
3. **Winkelgrößen.** Die gespiegelte schwarze Sonne stand hochkant doppelt so groß im Bild, die Druckwelle lief doppelt so weit, die Vignette dunkelte kaum.

Nicht beteiligt: Zeichenpuffer, Zwischenbilder, Leuchthof, Papierkorn, Pixelobergrenze und Regler. Sie sind in beiden Lagen gleich groß, nur gedreht. Linienabstand der Schraffur, Detailstufen und Bodentexturen messen in Bildpunkten und folgten nur dem zu großen Maßstab.

**Drehen des Geräts:** In der anderen Lage geladen und dann gedreht, gleicht das Bild (Wald, Mittel) in beiden Richtungen Punkt für Punkt dem frisch gestarteten. Der Regler stand dabei fest.

## Geändert
- **Abstand** (`standOff` in `core/size.ts`, `away` in `camera.ts`): Die kurze Bildseite zeigt in beiden Lagen gleich viele Meter. Neigung und Bildwinkel bleiben 55° und 35°. Bei Boss und Gefährten geht sie erst weiter hinaus, wenn der frühere Ausschnitt weiter gewesen wäre, und nie weiter als bisher.
- **Kontur** (`inkWidth` in `post.ts`): Maß ist die kurze Seite. Schwellen und Ausblendtiefe wachsen mit dem Abstand, sonst fehlten hochkant die Innenlinien.
- **Schatten:** Die Karte hat hochkant die Form des Bilds, ohne mehr Bildpunkte als das Quadrat. Sie wechselt nur beim Drehen.
- **Bewuchs:** Er endete 17 m um die Bildmitte. Hochkant sieht man jetzt 22 m weit nach oben, der Kreis streckt sich dorthin.
- **Mitgezogen:** Nebel auf Figuren, Bodenringe, gespiegelte Sonne, Vignette und Druckwelle.
- **Menüs und Filme** bekommen hochkant ebenfalls die feine Kontur, ihre Kameras sind unverändert.
- **Kater und Holzschild:** `kneel`, `low`, `study` und `lean` sind nicht angefasst. Weil die Fahrt am Spielabstand beginnt, startet sie hochkant weiter oben.

## Messwerte
Vier Helden, vier Sekunden Kampf mit allen Effekten, jedes Bild gezeichnet, Mittel, als iPhone 15 Pro (393 × 852 und 852 × 393). Je Mitte / Höchstwert, Dreiecke in Tausend:

| | Aufrufe vorher | Aufrufe jetzt | Aufrufe quer | Dreiecke vorher | Dreiecke jetzt | Dreiecke quer |
|---|---|---|---|---|---|---|
| Wald, Meute | 77 / 85 | 81 / 87 | 82 / 89 | 159 / 174 | 199 / 211 | 213 / 226 |
| Wald, Boss | 65 / 69 | 67 / 72 | 69 / 74 | 134 / 175 | 151 / 194 | 223 / 238 |
| Valtheris, Meute | 80 / 85 | 81 / 86 | 82 / 87 | 177 / 196 | 210 / 225 | 202 / 215 |
| Valtheris, Boss | 65 / 72 | 68 / 75 | 75 / 81 | 125 / 139 | 139 / 155 | 192 / 208 |
| Frostkrone, Meute | 92 / 96 | 98 / 104 | 99 / 109 | 187 / 207 | 217 / 239 | 227 / 243 |
| Frostkrone, Boss | 76 / 82 | 78 / 83 | 71 / 75 | 133 / 141 | 145 / 152 | 202 / 215 |
| Morgenland, Meute | 97 / 109 | 101 / 119 | 100 / 119 | 165 / 191 | 196 / 218 | 198 / 222 |
| Morgenland, Boss | 75 / 79 | 78 / 81 | 81 / 90 | 134 / 163 | 149 / 182 | 196 / 214 |

- Höchstwerte hochkant: 119 Aufrufe und 239.176 Dreiecke, also unter 150 und 250.000. In den übrigen sieben Gebieten ist der Kampf nicht einzeln nachgemessen; Aufrufe, Dreiecke und Schatten der Umgebung vergleicht `tests/render.kosten.test.ts` dort mit dem neuen Abstand.
- Hochkant kostet mehr als vorher, weil mehr Welt zu sehen ist, aber meist weniger als quer. Ausnahmen: die Meute in Valtheris bei den Dreiecken, der Boss der Frostkrone bei den Aufrufen.
- Gezeichnete Bildpunkte: hoch und quer gleich viele.
- **Quer unverändert:** Zuflucht, Wald, Heiligtum und Frostkrone in Ruhe, Lauf, Kampf und Boss (Zuflucht ohne Kampf) gleichen dem alten Stand ohne Abweichung. Nach der letzten Änderung am Bewuchs ist das für den Wald in Ruhe und den Kampf in der Frostkrone wiederholt, wieder ohne Abweichung.
- **PC unverändert:** dieselben Szenen bei 1600 × 900 auf Hoch, ohne Abweichung.

## Geprüft
- Bilder angesehen: Wald, Zuflucht, Heiligtum, Kampf in der Frostkrone, Bosskampf im Wald und in Valtheris, je hoch und quer; dazu Zuflucht, Bosskampf und Titel hochkant mit Anzeige.
- `node e2e/anzeige.mjs`: alle fünf Größen in normaler und großer Schrift ohne Befund.
- Neu: `tests/render.portrait.test.ts` (Maßstab, Strich, Boss, Schattenkarte, Nebel) und zwei Fälle in `tests/render.visible.test.ts`. Kosten- und Detailtest rechnen mit dem neuen Abstand.

## Offen
- **Bildrate nicht auf dem Gerät gemessen.** Hier gibt es keine Grafikkarte; belegt sind nur Aufrufe, Dreiecke und Bildpunkte. Bitte auf dem iPhone 15 Pro mit `?messen` hoch und quer vergleichen.
- Figuren sind hochkant kleiner als gewohnt, nämlich so groß wie quer. Wer es näher mag, stellt in den Einstellungen den Kameraabstand kleiner oder zieht mit zwei Fingern.

## Annahmen
- „Wie quer“ heißt gleicher Maßstab. Ein Zwischenwert hätte die Figuren größer gelassen, aber weiter herangezoomt gewirkt.
- Tablets hochkant ändern sich im Abstand um weniger als 1 %, ihre Kontur wird aber feiner (nach der kurzen Seite).

## Vorschlag Patchnote
> Hochkant ist das Bild jetzt so fein gezeichnet wie quer, und ihr seht mehr von der Umgebung.
