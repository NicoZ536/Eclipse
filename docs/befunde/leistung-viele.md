# Leistung bei vielen Figuren (24.12.)

Stand: abgezweigt von `origin/main` 7b8228ff (Fassung 40). Kein iPhone war beteiligt. Gemessen sind Rechenzeit im Hauptfaden, Aufrufe an die Grafik, Dreiecke, Müll und Zuwachs auf dem Entwicklungsrechner. Zeichenaufrufe werden gezählt, nicht ausgeführt. Grafikzeit, Wärme und Safaris Müllabfuhr zeigt nur das Gerät (`?messen`).

## Kurz
- Die Last ist breit verteilt, es gibt keinen einzelnen Bremser. Im Gefecht zu viert braucht ein Bild im Mittel rund 5 ms Rechenzeit, dazu 2,5 ms Malen und Stil im Browser; in der vollen Zuflucht rund 3,5 ms.
- **Ein Leck gefunden und behoben:** Tasche und Heldenfenster blieben nach jedem Öffnen samt Zuhörern im Speicher.
- **Aufrufe gesenkt:** im Gefecht knapp ein Fünftel weniger Zeichenaufrufe und ein Sechstel weniger Übergaben an die Grafik, Bild für Bild gleich. Die eigene Rechenzeit sinkt dadurch kaum messbar; der Gewinn liegt beim Grafiktreiber, und den sieht hier niemand.
- **Nach dem Kampf wie davor:** Ein Test verlangt es jetzt, und er besteht.

## 1. Ausgangslage
Gefecht zu viert gegen 22 am echten Dienst (`node e2e/perf.mjs --szenen koop --drossel 1 --jedes 1 --sek 20 --vorlauf 12 --quer`), Zuflucht mit 15 Besuchern und dem eigenen Helden (dieselben Besucher wie `e2e/besucher.mjs`). Mittel aus drei bzw. zwei Läufen.

| je Bild | Gefecht zu viert | Zuflucht zu 16 |
|---|---|---|
| Rechenzeit p50 / p95 / p99 in ms | 5,2 / 7,0 / 8,7 | 3,5 / 4,7 / 5,6 |
| davon Bild (Haltung, Stoff, Effekte, Zeichnen) | 4,8 | 2,8 |
| Anzeige | 0,92 | 0,32 |
| Ton | 0,40 | 0,15 |
| Simulation, Vorhersage | 0,25 | 0,08 |
| Empfang (außerhalb des Bildes, je Nachricht) | 0,06, 41 Nachrichten je Sekunde | – |
| Browser: Malen / Stil / Umbruch | 1,8 / 0,73 / 0,14 | 0,68 / 0,38 / 0,02 |
| Zeichenaufrufe | 101 bis 118 | 68 |
| Dreiecke in Tausend | 214 bis 240 | 177 |
| Übergaben von Werten an die Grafik | 770 | 374 |
| Müll in MB je Sekunde, längste Sammelpause in ms | 15, 7 bis 11 | 10, 5 |

Anteile an der Rechenzeit nach dem Profil:

| | Gefecht zu viert | Zuflucht zu 16 |
|---|---|---|
| three.js (Listen, Zustände, Werte) | 28 % | 28 % |
| Figuren, darin Stoff | 22 %, 9 % | 34 %, 17 % |
| Browser (Grafikaufrufe, Leinwand) | 17 % | 11 % |
| Anzeige | 10 % | 10 % |
| Ton | 5 % | 4 % |
| Effekte | 5 % | 1 % |
| Netz | 2 % | – |
| Müllabfuhr | 1,5 % | 1,4 % |

Was sich beim Suchen als harmlos erwies:
- **Haltung und Stoff** brauchen für 30 Figuren in Bewegung zusammen 0,40 ms je Bild. Daran ist nichts geändert, was die Bewegung betrifft; die Knochen kommen zahlengleich heraus.
- **Teure Bilder** (die langsamsten 3 %) sind nicht teuer durch eine Sache: Es fallen Ereignisse, Sammelpause und Zeichnen zusammen.
- **Die Minikarte** schien 0,6 ms je Bild zu kosten. Das waren Bildpunkte, die hier der Hauptprozessor malt, auf dem Gerät die Grafikeinheit. Als eigene verschobene Ebene wurde es sogar teurer; verworfen.
- **Ebenen:** Bildschirmfüllend sind nur Hintergrund und Spielbild.

## 2. Gesenkt
| | vorher | jetzt |
|---|---|---|
| Schatten von 22 Gegnern aus 4 Arten | 22 Aufrufe | 4 |
| Zeichenaufrufe im selben Gefecht, sekundenweise mit und ohne Rudelschatten | 118 und 93 (zwei Gefechte) | 98 und 75 |
| Übergaben je Zeichenaufruf (nur Listen, ohne Rudelschatten) | 7,1 | 6,3 |
| Übergaben im Gefecht, beides zusammen (Mittel aus drei Läufen) | 726 | 612 |
| Übergaben in der Zuflucht | 374 | 340 |
| Rechenzeit des Bildes im selben Gefecht, p50 in ms | 5,1 und 4,2 | 5,0 und 4,1 |

- **Rudelschatten** (`src/render/figures/core/herd.ts`): Gleiche Gegner werfen ihren Schatten in einem Aufruf. Die Lagen gehen vor dem Durchgang hinüber, der Durchgang selbst bleibt ununterbrochen. In der Zuflucht bringt es nichts, dort trägt jeder etwas anderes.
- **Listen** (`src/render/core/uniformLists.ts`): Three.js schickt Farbsätze, Schattenmatrix und Lichtfenster bei jeder Figur neu, auch wenn sich nichts geändert hat. Jetzt gehen gleiche Zahlen nur einmal hinüber.
- **Müll:** Stoff, der auf Robenbahnen aufliegt, und die Auswahl der Gesten legen je Bild nichts mehr an: 99 -> 81 KB je Bild für 30 Figuren.

**Bildvergleich** gegen Fassung 40 (`src/render/dev/vergleich.mjs`): 28 Szenen in sechs Gebieten auf Mittel, dazu Kampf und Boss in zwei Gebieten auf Hoch. Größte Abweichung 0. Beim ersten Versuch fehlten einem Teil der Gegner die Schatten; gefunden hat es dieser Vergleich, seitdem steht ein Test davor.

## 3. Kommt nach dem Kampf alles zurück?
`tests/render.recover.test.ts`:
- Vier Helden kämpfen dreimal gegen 24 Gegner. Zwanzig Sekunden nach jedem Kampf müssen Szenenknoten, gezeichnete Netze und Exemplare, Lichter, Lichtblitze, Trefferstopps, Zonen, Geschosse und Schadenszahlen genau so sein wie davor.
- Takt und Regler zusammen auf 120 Hz: fünf Kämpfe zu 40 s mit 24 und mit 45 ms je Bild. Zehn Sekunden danach gelten wieder derselbe Takt, dieselbe Schärfe und dieselbe Stufe.
- Geschlossene Fenster stehen auf keiner Warteliste mehr.

Gegenprobe: Mit eingebauten Fehlern (Figuren bleiben, Trefferstopps laufen nicht ab, Blitze oder Zahlen verschwinden nicht) schlägt der Test an.

Im echten Spiel (`node e2e/nachkampf.mjs --kampf 60 --gegner 24 --tempo 3`), dieselbe Stelle davor und danach:

| | davor | im Kampf | danach |
|---|---|---|---|
| Rechenzeit je Bild in ms | 1,10 | 3,70 | 1,10 |
| Figuren / Zeichnen / Oberfläche | 0,1 / 0,5 / 0,1 | 0,9 / 1,1 / 0,4 | 0,1 / 0,5 / 0,1 |
| Zeichenaufrufe | 31 | 70 | 33 |
| Szenenobjekte, davon sichtbar | 122, 39 | 210, 128 | 125, 41 |
| Texturen, Programme | 41, 76 | 42, 76 | 42, 76 |

Zwei Aufrufe und drei Szenenobjekte mehr als davor: Woher sie kommen, ist nicht einzeln nachgesehen; vor den Änderungen waren es ebenfalls 31 und 33 (`meldung-i.md`).

## 4. Das Leck
Jedes Öffnen von Tasche oder Heldenfenster ließ das ganze Fenster zurück: rund 380 Knoten, dazu 50 Zuhörer (Tasche) oder 16 (Held). Die Bühne mit dem Helden meldete sich für ihr Standbild an und wurde nur gestrichen, wenn ein neues Bild ankam (`src/ui/panels/hero/still.ts`). Jetzt steht sie nur auf der Liste, solange sie wirklich wartet. Alle fünfzehn Fenster sind einzeln geprüft, keines wächst mehr.

Sechs Runden Expedition und Zuflucht, jedes Mal einmal durch zehn Fenster (`node e2e/dauerlauf.mjs --min 24 --kurz 1.5 --tempo 6 --horde 20`), gezählt in der Zuflucht nach erzwungener Müllabfuhr:

| | vorher | jetzt |
|---|---|---|
| Zuhörer | 325, 402, 492, 585, 678, 769 | 274, 273, 275, 274, 275, 273, 274 |
| JS-Speicher in MB | 47 -> 58 | 48 -> 58, zuletzt gleich |
| Netze auf der Grafikkarte | 91 -> 96 | 92 -> 97 |

Der JS-Speicher füllt sich in beiden Fassungen ähnlich, vor allem mit Vorräten (Klänge, Modelle, Funde), und steht ab der fünften Runde. Der vorherige Lauf wurde nach sechs Besuchen beendet.

Ob dieses Leck das frühere „wird langsamer und erholt sich nicht“ erklärt, ist nicht belegt: Es kostet Speicher, nicht Rechenzeit je Bild. Der Bildtakt nach Überlast war schon früher behoben (`meldung-i.md`, Abschnitt 2).

**20 Minuten in Echtzeit** (`node e2e/dauerlauf.mjs --min 20 --horde 20`), davon 15 Minuten ununterbrochen gegen 20 Gegner: JS-Speicher 58 -> 61 MB, Rechenfelder 206 -> 207 MB, Rechenzeit p50 schwankt ohne Richtung zwischen 4,0 und 6,1 ms.

## 5. Was noch ginge
- Flammen, Schilde und Eis sind je Figur ein eigener Aufruf, im Gefecht rund 9. Zusammengefasst änderte sich die Reihenfolge durchscheinender Flächen, das Bild wäre nicht mehr gleich.
- Die Figuren selbst (25 Aufrufe) hängen an Farben je Figur. Der Umbau wäre groß.
- Auf dem Gerät zuerst messen: `?messen`, 15 bis 20 Minuten mit einem wilden Kampf.

## 6. Messen
`e2e/perf.mjs` kann jetzt mehr: Zeichenaufrufe, Dreiecke und Übergaben je Bild; `--anzeige` zeigt, wer wie oft in die Oberfläche schreibt; `--dazu "js"` schaltet vor der Messung etwas ab, `--danach "js"` fragt danach etwas ab; mit `--profil` liegen die Bildzeiten auf derselben Uhr daneben.
