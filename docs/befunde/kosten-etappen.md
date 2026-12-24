# Kosten der neuen Gebiete (Etappen 1 bis 8)

Frage: Bleibt das Spiel auf dem iPhone 15 Pro auch in den neuen Gebieten flüssig, ohne schlechter auszusehen?

**Ergebnis nach der zweiten Runde:** Beim Boss zu viert liegen Frostkrone, Lichtsand und Morgenland bei den Dreiecken unter dem teuersten Hauptgebiet, ebenso in Ruhe. Im Gedränge zu viert liegen einzelne Bilder noch 1 bis 4 % darüber, das Mittel klar darunter. Allein sind es in Frostkrone und Morgenland bis zu 10 %, beim Boss der Frostkrone 17 %. Der Arbeitsspeicher wächst nicht mehr mit jedem besuchten Gebiet.
**Nicht geprüft:** ein echtes iPhone. Gezählt wurde Arbeit, keine Bildrate.

## So wurde gemessen
`VITE_ETAPPEN=alle node src/render/dev/kosten.mjs`, verkleidet als iPhone 15 Pro hochkant (393 × 760, Stufe Mittel), Startwert 7.

- **Ruhig:** jeder Raum der Karte einmal angesehen.
- **Kampf:** echte Simulation mit voller Meute in vier Räumen, allein und zu viert. **Boss:** in seiner Arena.
- Angegeben ist der Höchstwert über alle Bilder.
- **Grenze** ist der höchste Wert eines der fünf Hauptgebiete vor der Änderung.

## Zweite Runde: Dreiecke
Stand mit den neuen Auftragsdingen, gleiche Messung, Höchstwert in Tausend, in Klammern das Mittel. Die Grenze ist dieselbe wie unten.

| Gebiet | ruhig | davon Schatten | Kampf allein | Kampf zu viert | Boss allein | Boss zu viert |
|---|---|---|---|---|---|---|
| **Grenze** | **91** | **30** | **167** | **191** | **125** | **160** |
| Frostkrone | 84 | 29 | **183** (162) | **198** (175) | **146** (119) | 157 (142) |
| Lichtsand | 73 | 20 | 167 (138) | **193** (160) | 99 (94) | 125 (117) |
| Morgenland | 76 | 22 | **184** (135) | **196** (159) | **126** (108) | 143 (134) |
| Himmelskette | 65 | 17 | 126 (79) | 158 (105) | 79 (70) | 113 (103) |
| Nebelmeer | 61 | 14 | 145 (125) | 164 (143) | 85 (76) | 103 (98) |
| Unterstadt | 70 | 21 | 136 (115) | 158 (138) | 79 (71) | 107 (101) |
| Hauptgebiete | 58 bis 82 | 13 bis 24 | 153 bis 165 | 164 bis 187 | 89 bis 113 | 107 bis 147 |

Fett: noch über der Grenze. Zeichenaufrufe zu viert: Frostkrone 98, Lichtsand 108, Morgenland 107 (Grenze 100); Boss zu viert 84, 67 und 87 (Grenze 76). Netze auf der Grafikkarte: Frostkrone 66 MB, sonst 38 bis 63 MB.

**Was dafür geändert wurde**
1. **Verdeckte Flächen** (`geo/hidden.ts`, `props/maskData.ts`): Die Kamera dreht sich nie. Was von oben nie zu sehen ist, etwa Stöße zwischen Mauersteinen, wird nicht mehr gezeichnet. Die Liste rechnet `node src/render/dev/verdeckt.mjs --seeds 1,2` in 15 bis 25 Minuten. Fehlt ein Modell darin, wird es ganz gezeichnet.
2. **Große Gegner** (Vogelscheuche, Grabwächter, Gletscher) standen dauernd im vollen Netz da. Jetzt genügt ihnen das Spielnetz.
3. **Schlanke Schatten** für Eisspitzen, Zapfen, Wurfbrocken und Feuerschalen: gleicher Umriss, 30 bis 60 % weniger Dreiecke. Bis zu 99 Eisspitzen stehen gleichzeitig.
4. **Kontur im Sichtfenster:** Rückseiten geschlossener Körper entfallen, denn vor ihnen liegt immer eine Vorderseite.

**Bildvergleich:** Punkte 1 und 2: 64 und 90 Bilderpaare, je 99,9 % der Bildpunkte weichen um höchstens 1 von 255 ab. Punkte 3 und 4: 48 Paare aus Frostkrone, Lichtsand und Morgenland. Der erste Durchgang zeigte einen Fehler, der Schatten der Feuerschale verdunkelte ihr Inneres; er ist behoben und die vier betroffenen Szenen sind neu verglichen. In Lichtsand und Morgenland ist danach alles gleich. Im Kampf der Frostkrone weichen einzelne Punkte an den Spitzen der Eiszacken ab (0,09 % der Fläche), am Bild nicht zu erkennen.

## Erste Runde: Zeichenaufrufe (vorher → nachher)
| Gebiet | ruhig | Kampf allein | Kampf zu viert | Boss allein | Boss zu viert |
|---|---|---|---|---|---|
| **Grenze** | **65** | **97** | **100** | **67** | **76** |
| Wald | 48 → 35 | 91 → 87 | 100 → 96 | 58 → 58 | 70 → 70 |
| Valtheris | 44 → 35 | 71 → 69 | 87 → 83 | 63 → 63 | 76 → 76 |
| Sanktum | 58 → 33 | 97 → 94 | 94 → 90 | 67 → 67 | 68 → 68 |
| Aschelande | 57 → 41 | 83 → 77 | 95 → 89 | 52 → 52 | 64 → 64 |
| Zitadelle | 65 → 37 | 75 → 75 | 88 → 85 | 48 → 48 | 64 → 64 |
| Frostkrone (E1) | 53 → 32 | 91 → 76 | 111 → 100 | 70 → 65 | 91 → **84** |
| Lichtsand (E4) | 45 → 33 | 88 → 85 | 111 → **109** | 60 → 54 | 76 → 68 |
| Himmelskette (E5) | 54 → 36 | 88 → 68 | 107 → 90 | 70 → 48 | 87 → 62 |
| Nebelmeer (E6) | 62 → 37 | 84 → 79 | 94 → 90 | 57 → 57 | 67 → 67 |
| Unterstadt (E7) | 51 → 32 | 97 → 88 | 109 → 99 | 58 → 50 | 72 → 65 |
| Morgenland (E8) | 62 → 36 | 107 → 92 | 117 → **109** | 86 → **69** | 103 → **82** |

Fett: noch über der Grenze. Im Mittel des Kampfes zu viert liegen die neuen Gebiete bei 65 bis 86 Aufrufen, die Hauptgebiete vorher bei 76 bis 82.

## Erste Runde: Dreiecke in Tausend (vorher → nachher)
| Gebiet | ruhig | davon Schatten | Kampf allein | Kampf zu viert | Boss allein | Boss zu viert |
|---|---|---|---|---|---|---|
| **Grenze** | **91** | **30** | **167** | **191** | **125** | **160** |
| Frostkrone | 96 → 93 | 34 → 34 | 199 → 198 | 215 → 215 | 163 → 163 | 167 → 167 |
| Lichtsand | 89 → 85 | 27 → 23 | 184 → 179 | 216 → 209 | 104 → 105 | 132 → 132 |
| Himmelskette | 65 → 65 | 18 → 18 | 127 → 127 | 159 → 159 | 81 → 81 | 107 → 107 |
| Nebelmeer | 63 → 63 | 15 → 15 | 151 → 151 | 170 → 170 | 84 → 84 | 104 → 104 |
| Unterstadt | 82 → 82 | 30 → 28 | 162 → 160 | 173 → 173 | 82 → 82 | 113 → 113 |
| Morgenland | 81 → 80 | 27 → 27 | 211 → 204 | 212 → 207 | 132 → 131 | 151 → 150 |

## Speicher, Texturen, Lichter
| Gebiet | Netze auf der Grafikkarte (MB) | Texturen (MB) | Lichter auf der Karte |
|---|---|---|---|
| Hauptgebiete | 41 bis 60 | 37 | 83 bis 101 |
| Frostkrone | 63 | 37 | 65 |
| Lichtsand | 44 | 37 | 88 |
| Himmelskette | 36 | 37 | 42 |
| Nebelmeer | 59 | 37 | 41 |
| Unterstadt | 46 | 37 | 72 |
| Morgenland | 53 | 37 | 43 |

- **Echte Lichter:** überall vier Punktlichter und eine Sonne mit Schatten. Alle übrigen Lichter der Karte sind in eine Textur gebacken und kosten nichts extra.
- **Betreten:** Aufbau der Welt am Rechner 1,7 bis 3,9 s in den neuen Gebieten, 2,4 bis 5,1 s in den Hauptgebieten. Das ist die Zeit ohne Helfer und nur zum Vergleich der Gebiete geeignet.

## Rechenzeit
Himmelskette, abwechselnd alt und neu auf demselben Rechner gemessen: Zeichnen 1,1 bis 1,6 ms statt 1,3 bis 1,9 ms, dafür 0,05 bis 0,1 ms mehr für das Sammeln der Teile. Der Rest schwankt stärker als der Unterschied. Der Gewinn auf dem Hauptfaden ist also klein. Was die gesparten Aufrufe im Grafiktreiber des iPhones bringen, lässt sich hier nicht messen.

## Zuflucht, Türen und Jagd (nur nachher gemessen)
| Ort | ruhig | Boss allein | Boss zu viert |
|---|---|---|---|
| Zuflucht mit allen Etappen, Aufrufe | 45 | – | – |
| Archiv | 41 | **74** | **83** |
| die übrigen sieben Türen | 31 bis 34 | 49 bis 55 | 62 bis 67 |
| alle elf Hauptleute | – | 60 | 75 |

Dreiecke: Zuflucht 92 Tausend (Grenze 91), Türen höchstens 138, Hauptleute höchstens 147. Zu Zuflucht und Kampf zu viert arbeitet K, dort ist nichts geändert.

## Speicher nach Gebietswechseln
Zwei Runden durch Zuflucht und alle elf Gebiete, 24 Wechsel, je nach vollständiger Speicherbereinigung:

| | vorher | nachher |
|---|---|---|
| Rechenfelder, Höchststand | 365 MB | 269 MB |
| Rechenfelder, zurück in der Zuflucht | 319 MB | 218 MB |
| Netze auf der Grafikkarte, zurück in der Zuflucht | 18 MB | 18 MB |

- **Kein Leck:** In einem eigenen Lauf über fünf Runden (je Zuflucht und sieben Gebiete) blieben ab der zweiten Runde alle Zahlen der Netze gleich.
- **Ursache des Wachstums:** Gerechnete Figuren blieben für immer liegen, gut 20 MB je Gebiet. Jetzt bleiben höchstens die 72 zuletzt gebrauchten, die gerade niemand trägt; das reicht für alle fünf Hauptgebiete. Die übrigen entstehen beim nächsten Besuch zur Ladezeit neu, wie beim ersten Mal.

Die Tabellen stammen vom Stand vor dem Einmischen von Fassung 42. Danach wurden Himmelskette und Morgenland im Kampf nachgemessen (Aufrufe zu viert 107 → 90 und 118 → 108) und 32 Bilder dieser beiden Gebiete verglichen: alle gleich.

## Was geändert wurde
1. **Gemeinsame Stapel für Interaktionsobjekte** (`environment/objects/stock.ts`): Feuerschalen, Kettenringe, Tücher, Glocken, Truhen und alles Übrige zeichneten jedes Teil und jeden Schatten einzeln. Jetzt sind es höchstens zwei Aufrufe und einer für die Schatten. Gilt auch in den Hauptgebieten, nicht in der Zuflucht.
2. **Kontur im Sichtfenster** (`sightCut.ts`): Der Umriss rechnete bis zu fünfmal das ganze Modell. Jetzt nur noch die Teile, die ins Fenster reichen, und Dinge ohne Berührung bleiben im Stapel.
3. **Geheimwände** werfen denselben groben Schatten wie die Mauern daneben.
4. **Figuren alter Gebiete** werden freigegeben (`releaseModels`).

## Bildvergleich
209 Bilderpaare (Frostkrone, Lichtsand, Himmelskette, Nebelmeer, Unterstadt, Morgenland, Wald, Valtheris; hochkant und quer; Ruhe, Lauf, Zoomfahrt, zwölf Gegenstände je Gebiet, Sichtfenster, Kampf, Boss):

- 207 Paare sind gleich (99,9 % der Bildpunkte ohne jede Abweichung).
- Zwei Bilder der Frostkrone zeigen an der Schattenkante einer Geheimwand Abweichungen auf 0,15 % der Fläche. Angesehen, kein Unterschied zu erkennen: `kosten-etappen.jpg` (links vorher, Mitte nachher, rechts Unterschied dreifach).
- Der alte Stand bekam für den Vergleich eine Zeile dazu: Er kannte die Lage bewegter Tücher erst ein Bild später und öffnete ein Fenster darum versetzt.

## Was offen bleibt
- **Frostkrone, Lichtsand, Morgenland:** Was noch über der Grenze liegt, steht in der Tabelle der zweiten Runde. Es sind die Schatten der Figuren, die Effekte und die Linien der Sichtfenster vor Tüchern und Säulen. Die Frostamme selbst ist mit 16 Tausend Dreiecken so schwer wie die Bosse der Hauptgebiete. Weiter senken ließe es sich nach meinem Stand nur sichtbar, etwa mit weniger Eisspitzen.
- **Archiv:** sieben Aufrufe über der Grenze beim Wärter, wegen der einzeln brennenden Lampen.
- **Verworfen:** gröbere Modelle für Gegenstände (10 % weniger Dreiecke, aber sichtbare Abweichung) und grobe Schatten für sie (dünne Äste verschwinden im Schatten).
- **Echtes Gerät:** Ein Lauf auf dem iPhone 15 Pro steht aus, am ehesten Morgenland und Frostkrone zu viert.

## Tests
- `tests/render.kosten.test.ts`: je Grenze ein Test (Aufrufe, Dreiecke, Schatten, Speicher der Netze, Lichter). Neue Gebiete dürfen bei Aufrufen, Speicher und Lichtern nicht über den Hauptgebieten liegen, bei Dreiecken ebenfalls nicht, bei Schattendreiecken höchstens 30 % darüber (ein Raum der Frostkrone). Gezählt wird dort nur die Umgebung in Ruhe, ohne Figuren.
- `tests/render.stock.test.ts`: Stapel und beschnittene Kontur zeichnen dasselbe wie vorher, Plätze werden zurückgegeben.
- `tests/render.release.test.ts`: Zuletzt gebrauchte Figuren bleiben, ältere gehen.
- `tests/render.schlank.test.ts`: Schlanke Schatten und Konturen ohne Rückseiten zeigen denselben Umriss wie das volle Modell.
