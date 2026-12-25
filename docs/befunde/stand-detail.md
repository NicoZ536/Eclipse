# Detail nach Bildgröße (Fassung 49)

Auftrag: Alles in der Welt soll weniger Dreiecke haben, je weiter die Kamera weg ist, und mehr, je näher sie ist, ohne dass man es sieht.

**Ergebnis:** Die Regel gilt jetzt für alle Arten, bei denen sie etwas bewirkt. Sichtbar besser wird die Nähe und die gewöhnliche Spielansicht am Handy. Die Dreieckszahl sinkt nur in den schwersten Bildern, und nur um 1 bis 4 %. In ruhigen Bildern steigt sie, weil dort bisher zu viel fehlte.

## Bestand vorher

Woods, Raum 3, quer (852×393), Zoom 1,4: 150.188 Dreiecke, 44 Aufrufe.

| Art | Dreiecke | Stufen bisher | jetzt |
|---|---|---|---|
| Requisiten und Ränder | 92.800 | eine Fassung, 9 cm Raster, ohne Unterseiten | drei, gleitend |
| Schatten der Requisiten | 23.100 | eigenes grobes Netz | unverändert, siehe unten |
| Bewuchs | 10.300 | keine | Halme: zwei, gleitend |
| benutzbare Dinge, Tore | 5.600, Schatten 5.600 | keine, immer voll | drei, gleitend; Schatten voll |
| Figuren (Held, Begleiter, Kater, Bewohner; Waffen und Rüstung stecken im Netz) | 4.200 | drei Netze, harter Wechsel | drei Netze, überblendet |
| Boden | 3.200, Schatten 2.200 | keine | keine, siehe unten |
| Beute am Boden | 90 bis 1.440 je Stück | keine | drei, gleitend |
| Effektmodelle, Wetter, Ringe | rund 1.400, im Gefecht 18.000 | keine | keine, siehe unten |

## Wie es arbeitet

Ein Modell hat eine Punktliste und drei Dreieckslisten. Jeder Punkt kennt seinen Ort in den gröberen Stufen, der Vertexschritt schiebt ihn mit dem Abstand stufenlos dorthin. Erst wenn die Form genau die gröbere ist, wird die kürzere Liste gezeichnet. Ein Überblenden mit doppeltem Zeichnen entfällt, hochgeladen wird beim Wechsel nur die Auswahlliste.

Die Grenzen folgen der Messung: Eine Rasterzelle erscheint höchstens 2 Bildpunkte groß (Spielansicht) oder 2,6 (Ferne), im Mittel rückt ein Punkt damit unter einen Bildpunkt.

## Abweichung vom Auftrag: Spielansicht feiner als bisher

Vorgesehen war, das heutige Netz in der Spielansicht zu behalten. Der Bildvergleich zeigte aber, dass es dort zu grob war: Mit 9 cm Raster fehlten am Handy Wurzeln, Blattspitzen und die Tupfen der Leuchtpilze. Jetzt sind es 4,5 cm. Kisten, Fässer und Truhen waren schon vorher voll gezeichnet.

Oben volle Feinheit, Mitte alter Stand, unten jetzt; Woods r3 am Handy, Zoom 1, zweifach vergrößert, die fünf Stellen mit dem größten Unterschied:

![voll, alt, jetzt](stand-detail.jpg)

Alter und neuer Stand gegen volle Feinheit, aus zwei getrennten Läufen mit festem Zufall, Figuren ausgenommen:

| Ort, handy, Zoom 1 | alt sichtbar | jetzt sichtbar |
|---|---|---|
| Woods r3 | 0,052 % | 0,015 % |
| Unterstadt r1 | 0,0025 % | 0,0007 % |

## Sieht man es?

Vergleich am selben Standort im selben Augenblick, volle Feinheit gegen gewählte Stufe. „Sichtbar“ ist, was um mehr als 40 von 255 Stufen abweicht und auch einen Bildpunkt weiter kein Gegenstück hat. „Wechsel“ ist derselbe Anteil für den Augenblick, in dem die Liste umschaltet.

| Ort | Gerät, Zoom | sichtbar | Wechsel |
|---|---|---|---|
| Woods r3, jetzt, ohne Figuren | handy, 1 | 0,014 % | 0,001 % |
| Woods r3 | quer, 1 / 1,4 | 0,051 / 0,090 % | unter 0,001 % |
| Woods, 14 Beutestücke | quer, 1 / 1,4 | 0,056 / 0,092 % | 0,002 / 0,001 % |
| Zuflucht r5 | handy, 0,7 / 1,4 | 0,014 / 0,074 % | 0 / 0,020 % |
| Zuflucht, Nahaufnahme Kater | quer / handy | 0,060 / 0,005 % | 0,003 / 0 % |
| Frostkrone r3 | quer, 1 / 1,4 | 0,028 / 0,083 % | unter 0,001 % |
| Frostkrone r1 | handy, 1 / 1,4 | 0,008 / 0,008 % | 0,002 / 0,001 % |
| Aschelande r1, Boss | PC hoch, 1 und 1,4 | höchstens 0,011 % | höchstens 0,0001 % |

- **Zoomfahrt** (acht Folgebilder, quer): Von Bild zu Bild ändern sich mit Stufen 31,8 bis 32,1 % der Punkte, in voller Feinheit 32,1 bis 32,5 %. Es springt nichts.
- **Angesehen:** Woods hoch und quer, Beute, beide Fassungen der Nahaufnahme quer, Film „Laterne“. Unterschiede finde ich nur im verstärkten Differenzbild, bei Grashalmen und Kistenkanten.
- **Film:** Die Bäume am Weg behalten jetzt ihre Unterseiten (Kamera nahe am Boden, +1.300 Dreiecke). Ihre festen Entfernungsstufen bleiben: Voll hätte eine Einstellung 266.000 Dreiecke. Ein Bildvergleich in Prozent ist im Film nicht aussagekräftig, weil sich die Figuren in jedem Lauf etwas anders bewegen.

## Figuren

Held, Begleiter, Bewohner, Gegner und Boss genau an die Grenze gestellt, beide Netze bei stehender Zeit verglichen. „Auf einmal“ ist der Anteil der Punkte im Umriss, die sich beim harten Wechsel um mehr als 40 von 255 ändern; „überblendet“ der größte Wert je Bild bei 60 Bildern.

| Figur, Woods bzw. Zuflucht | Grenze | auf einmal | überblendet je Bild |
|---|---|---|---|
| Wächter (Held), handy | Zoom 1,16 | 16,7 % | 1,9 % |
| Arkanistin (Begleiter), handy | Zoom 1,07 | 10,2 % | 1,1 % |
| Verlorener (Gegner), handy | Zoom 1,74 | 9,0 % | 1,1 % |
| Bewohner, handy | Zoom 1,07 | 11,8 % | 1,1 % |
| Hirsch (Boss), handy | Zoom 2,33 | 2,2 % | 0,2 % |
| Wächter, PC hoch, zur Ferne | Zoom 2,05 | 16,9 % | 2,1 % |
| Wächter, PC hoch, zum vollen Netz | Zoom 0,40 | 14,4 % | 1,6 % |

Der Umriss blieb fast gleich, aber die Schattierung sprang, und am Handy lag die Grenze mitten im gewöhnlichen Zoom. Der Wechsel war also zu sehen. Jetzt stehen beide Netze eine Viertelsekunde gerastert übereinander, jeder Bildpunkt gehört genau einem (`figures/core/blend.ts`). Höchstens zwei Figuren blenden zugleich, das sind zwei Aufrufe mehr; die übrigen behalten so lange ihr Netz. Beim Heranlaufen gilt dieselbe Grenze, denn gewählt wird nach Größe im Bild.

Je Figur links altes Netz, Mitte der Überblendung, rechts neues Netz:

![Netzwechsel der Figuren](stand-detail-figuren.jpg)

Der Hirsch stand beim Messen im dunklen Auftritt; bei hellem Licht dürfte sein Wert höher liegen. Kater sind nicht einzeln gemessen, sie nutzen dieselbe Überblendung.

## Kosten vorher und nachher

Größter Wert über Start, bis zu vier Räume und Arena; in Klammern das Mittel.

| Gebiet, Gerät | Zoom 0,7 | Zoom 1 | Zoom 1,4 |
|---|---|---|---|
| Woods quer, vorher | 81.646 (63.434) | 110.741 (97.128) | 166.258 (146.090) |
| nachher | 88.609 (69.326) | 117.996 (103.988) | 162.783 (145.326) |
| Zuflucht quer, vorher | 129.200 (97.463) | 180.679 (129.834) | 233.755 (178.865) |
| nachher | 142.476 (108.975) | 193.633 (141.841) | 227.365 (180.142) |
| Unterstadt quer, vorher | 90.860 (61.251) | 114.081 (95.858) | 159.308 (137.349) |
| nachher | 108.434 (70.642) | 133.425 (110.628) | 162.594 (141.081) |
| Frostkrone hoch, vorher | 59.777 (40.508) | 79.645 (61.791) | 106.951 (93.919) |
| nachher | 63.430 (42.588) | 83.697 (63.714) | 110.823 (95.192) |
| Woods PC hoch, vorher | 116.508 (89.654) | 159.695 (139.596) | 240.650 (214.248) |
| nachher | 118.371 (90.705) | 160.462 (140.861) | 240.144 (213.156) |

| Schwere Bilder, quer | vorher | nachher |
|---|---|---|
| Woods zu viert, Boss, Zoom 1,2 | 255.855 | 246.313 |
| Woods zu viert, Gedränge, Zoom 1,2 | 242.970 | 241.350 |
| Nahaufnahme Kater | 144.204 | 163.528 |

Frostkrone, quer, Fassung 48 gegen den zusammengeführten Stand; Höchstwert, in Klammern das Mittel:

| | Zoom 1, vorher | nachher | Zoom 1,4, vorher | nachher |
|---|---|---|---|---|
| ruhig, größter Raum | 113.513 (98.729) | 121.922 (102.180) | 169.200 (147.791) | 161.323 (143.421) |
| Gedränge zu viert | 226.439 (207.101) | 225.353 (211.512) | 261.554 (252.233) | 266.411 (248.780) |
| Boss zu viert im Schneesturm | 258.151 (233.943) | 246.170 (225.330) | 285.733 (256.206) | 267.607 (244.993) |

- **Zeichenaufrufe:** höchstens 98, zwei mehr als vorher, solange Figuren überblenden.
- **Grenze 250.000:** Im Mittel, so zählt `WORKPACKAGES.md`, halten alle gemessenen Bilder sie jetzt ein; Fassung 48 lag bei Zoom 1,4 in beiden Kämpfen darüber. **Einzelne Bilder** liegen zu viert bei weitestem Zoom weiter darüber, bis 267.607. Im Gedränge ist der Höchstwert nicht gesunken; Läufe streuen dort um rund 5.000.
- **Gemessen vor der Überblendung** und vor dem endgültigen Kampffaktor sind die Zeilen zu Woods, Zuflucht und Unterstadt.
- **Netze der Szene:** +6 bis +9 MB (Woods quer 27,9 → 36,8, Zuflucht 16,4 → 24,4), je einmal im Arbeitsspeicher und auf der Grafikkarte. Das ist der Preis dafür, dass beim Wechsel nichts nachgeladen wird.
- **Bauzeit** der Stufen für ein Gebiet: 1,1 s statt 0,9 s (Woods, 276 Modelle), im Helfer und nicht auf dem Hauptfaden.
- **Rechenzeit der Umgebung** im Lauf mit Zoom: Mitte 0,1 ms, 95 % unter 0,4 ms, wie vorher.
- **Andere Stufen:** Niedrig rastert jetzt mit 8 statt 11 cm, Hoch bekommt erstmals gröbere Stufen für die Ferne. Niedrig ist nicht eigens gemessen.

## Wo es wenig bringt

- **Dreiecke sparen insgesamt:** Die Kamera hält fast immer denselben Abstand; vom unteren zum oberen Bildrand ist es nur das 1,6-Fache. Gegenüber voller Feinheit fallen je nach Bild 3 bis 14 % weg. Die frühere Messung (4 %) stimmt also in der Größenordnung.
- **Boden:** Kein Dreieck ist kleiner als zwei Bildpunkte. Gröber sähe man, feiner bringt nichts.
- **Schatten der Requisiten:** Das Netz ist schon gröber als die fernste Stufe. Weiter vereinfacht änderte sich der Umriss am Boden.
- **Effektmodelle:** kurzlebig, klein und in festen Vorräten; ihre Dreiecke steigen nur mit der Zahl der Angriffe.

## Offen

- **Schwerste Bilder zu viert:** Figuren samt Schatten stellen dort rund 120.000 Dreiecke, die Schatten der Requisiten 33.000, die Umrisse in den Sichtfenstern 22.000. Nur dort ließen sich die letzten 18.000 holen; beides ändert Schatten oder Zeichnung und braucht eine Entscheidung.
- **Bewohner im Hintergrund** und Bosse außer dem Hirsch sind nicht einzeln gemessen.
- **Echtes iPhone:** Alles ist im Softwarerenderer gezählt. Bildrate und Wärme auf dem Gerät sind nicht gemessen.

Nachmessen: `src/render/dev/stufen.mjs` (Bildvergleich), `src/render/dev/zeichenlast.mjs` (Dreiecke je Gruppe). `src/render/dev/figurenwechsel.mjs` (Netzwechsel der Figuren). Tests: `tests/render.detail.test.ts`, `tests/figures.stages.test.ts`.
