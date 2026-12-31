# Optimierung, Runde 5, P13: Bodenzonen und Effekte im Kampf

Ausgangsstand für alle Vergleiche: `7a0481a` (Fassung 91). **Auf einem echten iPhone ist nichts geprüft.** Alle Zahlen sind gezählte Arbeit, keine Grafikzeit.

## 1. Kurzfassung
- **Die Effekte rechnen im Kampf 31 bis 37 % weniger:** Bodenzonen, Warnflächen, Ringe, Kuppeln und aufrechte Zeichnungen zusammen im Gefecht 133 → 83 Befehle je Bildpunkt des Bildes, beim Waldboss 129 → 82.
- **Alles Durchscheinende zusammen** sinkt um 12 % (Gefecht) bis 25 % (Boss Aschelande). Den Rest stellen Figuren im Zerfall, Lichtschleier und Nebel; die gehören nicht zu diesem Paket.
- **Die 8553 Befehle aus P11 liefen nie.** Der Zähler rechnete alle 35 Zonenarten mit. Tatsächlich laufen je Bildpunkt einer Bodenzone 242 bis 315 Befehle statt 17 428. Die Bodenzonen sind damit ein Posten unter mehreren, nicht der alles beherrschende. **Ihre Ersparnis allein macht den Kampf kaum auf Dauer flüssig;** das wäre eine Vermutung, die nur das Gerät bestätigen kann.
- **Bild:** kein sichtbarer Unterschied. 2066 Einzelfälle je Stufe, dazu Spielszenen, in Chromium und im Safari-Kern.
- **Vorrat an Zeichenzuständen, Prozessorzeit und Zeichenaufrufe:** unverändert, denn es gibt keinen neuen Stoff und keine Änderung am Ablauf je Bild.

## 2. Befund: Wohin die Befehle gehen
Neu gezählt wird, was wirklich läuft: Aus jedem Shader entsteht eine Fassung, die in jedem durchlaufenen Zweig und je Schleifenrunde mitzählt (`e2e/bildlast/schritte.mjs`, damals auch als Schalter in `bildlast.mjs`; dort zählt seit dem Zusammenführen `--laufend` aus P12, das auch Deckendes und das Schlussbild erfasst). Gezählt wird übersetztes SPIR-V; Metal übersetzt anders, der Vergleich vorher/nachher trägt.

Drei Ursachen:
1. **Alles überall gerechnet.** Jeder Punkt rechnete Rand, Zähne, Füllfront, Aufblitzen und Einschlagkranz mit, auch meterweit davon entfernt. In Schleifen (Blasen, Blitze, Ballen, Arme) lief jede Runde ganz durch, obwohl die meisten den Punkt nicht erreichen.
2. **Leere Fläche.** Im Kampf blieben 10 bis 24 % der Bodenzonenfläche durchsichtig, in den Einzelfällen rund 30 % (die Kuppel 68 %, Anzeigen der Jagd bis 96 %). Ein Teil davon liegt zwischen den Strichen und ist nötig, der Rest war Rand um die Form.
3. **Die Fläche selbst.** Über die Kampfläufe gemittelt liegen rund 210 m² Zonen gleichzeitig: Schutzkreise 144 m², Sog 49 m², in der Aschelande dazu 30 m² Feuer.

## 3. Änderungen
| Änderung | Datei | Wirkung |
|---|---|---|
| Warnflächen rechnen Rand, Füllfront und Aufblitzen nur dort, wo sie hinreichen | `telegraphs.ts` | −42 % (gewöhnlich), −34 % (unblockbar), alle 282 Fälle zahlengleich |
| Zonen: Runden, die den Punkt nicht erreichen, enden sofort; Bänder und Mitten nur in ihrem Ring | `zonesGround.ts` | im Mittel −31 % |
| Einschlag: Kranz nur, solange und wo er läuft | `zonesGround.ts` | im Mittel −41 % |
| Noch nicht aufgewachsene und schon verlöschte Stellen rechnen kein Bild | `zonesGround.ts` | in den Prozenten oben enthalten |
| Farben je Eckpunkt statt je Bildpunkt aus der Tabelle | `zonesGl.ts` | drei Tabellenzugriffe weniger je Punkt |
| Netze enden dort, wo die Zeichnung endet; der Rand richtet sich nach Stil und Bildpunktgröße statt fest 0,3 m | `zonesGround.ts` | bis −11 % Fläche, kleine Flächen am meisten |
| Sieben Anzeigen von Jagd und Wüste bekommen ein Loch in der Mitte | `zonesGround.ts` | −18 bis −46 % Fläche |
| Reichweite und vergebliches Ziel: nur noch ein Saum | `aim.ts` | −35 % Fläche, −30 % Arbeit |
| Kuppel: über dem Schleier Schluss, Linien nur in ihrer Nähe | `zonesUpright.ts` | −47 % |
| Rauchballen, Säule, Staubwand, Schwade, Schneefahne: außerhalb des Umrisses Schluss | `zonesUpright.ts` | −9 bis −22 % |

**Regel dahinter:** Ein Strich ist jenseits von halber Breite plus 1,15 Bildpunkten genau 0. Weggelassen wird nur dort. Stehen im übersprungenen Teil Ableitungen oder Texturen, liegt die Grenze drei Bildpunkte weiter draußen: Wo etwas zu sehen ist, läuft dann immer die ganze Vierergruppe von Bildpunkten mit.

### Je Zonenart
Befehle je gerechnetem Bildpunkt vorher → jetzt, in Klammern die Arbeit einschließlich der kleineren Fläche. Mittel über Formen, Halbmesser und Zeitpunkte (`node e2e/zonenbild.mjs <alterBaum> --nur zahl`).

| Art | Dauerfläche | Einschlag |
|---|---|---|
| Feuer | 283 → 231 (−28 %) | 491 → 333 (−35 %) |
| Frost | 415 → 342 (−21 %) | 563 → 338 (−42 %) |
| Gift | 563 → 381 (−35 %) | 768 → 413 (−47 %) |
| Schatten | 388 → 234 (−42 %) | 576 → 313 (−46 %) |
| Sog | 540 → 300 (−48 %) | 731 → 351 (−53 %) |
| Runen | 387 → 294 (−29 %) | 590 → 361 (−40 %) |
| Sturm | 667 → 434 (−38 %) | 857 → 445 (−49 %) |
| Seelen | 286 → 241 (−16 %) | 488 → 330 (−32 %) |
| Schutzkreis | 177 → 131 (−34 %) | 384 → 270 (−32 %) |
| Heilung | 438 → 304 (−35 %) | 640 → 367 (−44 %) |
| Rauch | 533 → 372 (−30 %) | 706 → 399 (−44 %) |
| Beben | 283 → 233 (−26 %) | 490 → 334 (−34 %) |
| Siegel | 459 → 316 (−36 %) | 694 → 391 (−44 %) |
| Leere | 294 → 253 (−14 %) | 476 → 324 (−32 %) |
| Wasser | 243 → 203 (−26 %) | 437 → 303 (−33 %) |
| Welle | 364 → 303 (−17 %) | 556 → 354 (−36 %) |
| Pfeilregen | 457 → 301 (−34 %) | 662 → 364 (−45 %) |
| Falle | 223 → 185 (−17 %) | 428 → 297 (−31 %) |
| schlicht | 180 → 147 (−27 %) | 387 → 279 (−30 %) |
| Himmel | 468 → 369 (−27 %) | 674 → 409 (−41 %) |
| Finsternis | 246 → 216 (−15 %) | 488 → 333 (−32 %) |
| Lichtkreis | 165 → 134 (−24 %) | 404 → 287 (−32 %) |
| Vorlauf | 170 → 138 (−27 %) | 409 → 289 (−32 %) |
| Schnee | 285 → 222 (−22 %) | 467 → 283 (−42 %) |
| Laternenwärme | 297 → 234 (−29 %) | – |
| Mühle | 134 → 115 (−15 %) | – |
| Archivdunkel | 364 → 280 (−23 %) | – |
| Flut | 505 → 353 (−30 %) | – |
| Eisloch | 377 → 296 (−29 %) | – |
| Netz | 296 → 235 (−28 %) | – |
| Rauch am Boden | 712 → 468 (−40 %) | – |
| Seenebel | 359 → 307 (−23 %) | – |
| Tageslicht | 342 → 277 (−25 %) | – |

Weitere: Jagd und Land im Morgen (27 Bilder) −16 bis −66 %, Wüste (12 Bilder) −21 bis −49 %.

| Übriges | vorher → jetzt | Arbeit |
|---|---|---|
| Warnfläche, gewöhnlich | 412 → 238 | −42 % |
| Warnfläche, unblockbar | 454 → 301 | −34 % |
| Warnfläche über die ganze Arena | 219 → 194 | −12 % |
| Eigene Fläche, rettender Kreis, Schutzschatten | 195, 245, 270 | unverändert |
| Zielanzeige | 104 → 112, Fläche −35 % | −30 % |
| Kuppel | 460 → 242 | −47 % |
| Ringe | 44 bis 110 | unverändert |
| Flamme, Blitz, Strahlen, Wellenwand, Sichel, Blickstrahl | 94 bis 375 | unverändert |

### Je Szene
iPhone quer, Mittel, ein Augenblick je Szene. Befehle je Bildpunkt des ganzen Bildes, die wirklich laufen.

| | Gefecht | Boss Wald | Boss Aschelande | Boss Zitadelle |
|---|---|---|---|---|
| Bodenzonen | 92,8 → 59,9 | 87,2 → 50,3 | 93,4 → 61,5 | 137,6 → 88,8 |
| Warnflächen | 16,9 → 10,4 | 7,4 → 5,2 | 66,5 → 46,4 | 66,3 → 49,6 |
| Kuppeln | 21,6 → 11,6 | 16,2 → 9,8 | 13,0 → 8,4 | 16,9 → 10,3 |
| Aufrechtes | – | 16,3 → 14,9 | 7,9 → 7,6 | 14,3 → 13,1 |
| Ringe | 1,3 | 1,5 | 1,6 | 2,4 |
| **Summe dieses Pakets** | **132,6 → 83,2 (−37 %)** | **128,6 → 81,7 (−36 %)** | **182,4 → 125,5 (−31 %)** | **237,5 → 164,2 (−31 %)** |
| alles Durchscheinende und mit `discard` | 420 → 371 (−12 %) | 193 → 146 (−24 %) | 229 → 173 (−25 %) | 300 → 227 (−24 %) |
| Fläche der Bodenzonen | 0,383 → 0,355 | 0,315 → 0,298 | 0,296 → 0,283 | 0,441 → 0,419 |

## 4. Bildvergleich
**Einzeln** (`e2e/zonenbild.mjs`): alle 35 Zonenarten, 27 Bilder der Jagd und des Morgenlands, 12 der Wüste, Warnflächen, Zielanzeigen, Ringe, Aufrechtes, Kuppel; wachsend, voll, ausklingend, als Einschlag; eben und schräg. Je Stufe 2066 Fälle. Verglichen wird das Bildziel in Gleitkomma, vor dem Mischen und ohne Tonkurve.

| Kern, Stufe | zahlengleich oder gerundet gleich | Punkte über 8 von 255 Stufen, im Mittel | größter Anteil in einem Fall, eben |
|---|---|---|---|
| Chromium, Mittel | 1342 von 2066 | 0,0089 % | 0,31 % |
| Chromium, Hoch | 1342 von 2066 | 0,0062 % | 0,26 % |
| Safari-Kern, beide Stufen | 3540 von 4132 | 0,0007 % | in keinem Fall über der Grenze von 0,4 % |

- Wo das Netz gleich blieb, sind die Werte gleich. Ein engeres Netz verschiebt die gerundeten Ecken um Bruchteile eines Bildpunkts, daraus werden an Kanten ein bis zwei Stufen.
- Auf ebenem Boden verschwinden in keinem Fall mehr als fünf Punkte. Am Hang kippen bis zu 28 einzelne Punkte entlang der Linie, an der der Boden die Fläche schneidet.
- Je zwölf Fälle mit der größten Abweichung lagen vergrößert vor, eine Auswahl davon habe ich fünffach vergrößert angesehen: kein Unterschied zu erkennen.

**Spielszenen** gegen den alten Stand:

| | Punkte über 8 Stufen |
|---|---|
| iPhone, Mittel: Wald ruhig | bildgleich |
| Gefecht und fünf Bosse | 5 bis 166 von 1 694 628 |
| Rechner 1920 × 1080, Hoch: Gefecht, Boss Aschelande | 128 und 272 von 2 073 600 |
| Safari-Kern: Gefecht, Boss Wald | 4 und 3 von 1 339 344 |

**Unterwegs gefunden:** Der Prüfstand rechnete den Bildausschnitt anfangs doppelt ein, dadurch wirkte der Schneerand abgeschnitten. Der Fehler lag im Prüfstand und ist behoben.

**Nicht geprüft:** Bewegung über viele Bilder, nur einzelne Augenblicke zu einer festen Uhrzeit des Shaders; Hochformat.

## 5. Zustände, Prozessor, Titel
- `e2e/zustaende.mjs`: nach dem Ladebild 0 neue Zustände, Vorrat 95 von 96 wie zuvor, 74 Angriffe gezeigt.
- Effekte auf dem Hauptfaden: Safari-Kern 0,39 und 0,43 ms vorher, 0,42 und 0,41 ms jetzt (`hauptfaden.mjs`, je zwei Läufe); Chromium 0,17 → 0,16 ms (`gefecht.mjs`). Beides ist Streuung.
- Müll der Effekte je Bild: 2,2 KB vorher, 1,5 KB jetzt (`muell.mjs`, je ein Lauf von 8 s). Der Kampf verläuft dort jedes Mal anders, der Unterschied ist kein Gewinn; der Programmablauf ist derselbe.
- Prüfungen auf dem Endstand mit eingemischtem gemeinsamem Zweig (`977f22e`): Typprüfung und Bau sauber, volle Testreihe 14 340 bestanden, 8 übersprungen (schon vorher so angelegt). Bildvergleiche und Zählungen liefen kurz vor dem Einmischen; es brachte keine Änderung am Spiel.
- Der Titel wächst nicht, die Effekte werden nachgeladen. Die Grenzen in `tests/laden.test.ts` sind unverändert.
- Neuer Test `tests/render.zonennetz.test.ts`: Das engere Netz reicht über jede Zeichnung hinaus und schneidet innen nur Leeres weg.

## 6. Verworfen
| Idee | Grund |
|---|---|
| Eigener Shader je Zonenart oder je Gebiet | Apple empfiehlt Spezialisieren, aber jeder Stoff kostet Zustände, frei ist einer. Je Punkt läuft ohnehin nur ein Zweig. |
| Muster aus vorab gerechneter Textur | Striche hängen an Bildpunktgröße, Zeit und Halbmesser. Aus einer Textur wären sie weich oder flimmerten; das Rauschen kommt schon aus einer. |
| Gleiche überlappende Zonen in einem Zug | Beim Mischen zählt die Reihenfolge, das Bild änderte sich |
| Verdeckte Zonen weglassen | Alle Zonen sind durchscheinend, keine deckt eine andere ganz |
| `discard` entfernen | Kein Nachteil bei gemischten Flächen ohne Tiefe belegt (Abschnitt 8) |
| Änderungsraten im Sog zusammenfassen | geschätzt 6 % dieser Zonenart, dafür nicht mehr zahlengleich |
| Zustände am Körper (`status.ts`), Ringe, Teilchen | Dort läuft wenig: je Bildpunkt des Bildes höchstens 1,3, 2,4 und 5,9 Befehle in Gefecht und Waldboss (Ringe in allen vier Szenen) |

## 7. Offen, nur am iPhone zu klären
1. Wie viele Millisekunden das ausmacht. Aus Befehlen folgt keine Zeit.
2. Ob der große Shader dort trotz weniger laufender Befehle bremst. Auf dem A17 Pro bestimmt laut Apple der größte Registerbedarf nicht mehr, wie viel gleichzeitig läuft; auf älteren iPhones schon.
3. Ob Metal die Abkürzungen ebenso nutzt, wenn benachbarte Punkte verschiedene Wege gehen.

**Nächste Posten** nach derselben Zählung im Gefecht, je Bildpunkt des Bildes: zerfallende und aufgeschnittene Figuren und Dinge mit `discard` 168, ein weiterer Stoff mit `discard` 61, Lichtschleier 37 (halb leer), Nebel 14. Das Deckende ist in dieser Zählung nicht enthalten.

## 8. Quellen
**Apple**
- [Harness Apple GPUs with Metal, WWDC20](https://developer.apple.com/videos/play/wwdc2020/10602/): Durchscheinendes hebt das Aussortieren verdeckter Flächen auf. Gemischt wird im Shaderkern, eine eigene Mischeinheit gibt es nicht.
- [Delivering Optimized Metal Apps and Games, WWDC19](https://developer.apple.com/videos/play/wwdc2019/606/): Überzeichnen klein halten, nichts Unsichtbares zeichnen.
- [Optimize Metal Performance for Apple silicon Macs, WWDC20](https://developer.apple.com/videos/play/wwdc2020/10632/): Reihenfolge deckend, `discard`, durchscheinend.
- [Optimize GPU renderers with Metal, WWDC23](https://developer.apple.com/videos/play/wwdc2023/10127/): große Sammelshader sind nicht optimal.
- [Explore GPU advancements in M3 and A17 Pro](https://developer.apple.com/videos/play/tech-talks/111375/): Registerbedarf ab A17 Pro.
- [Discover new Metal profiling tools for M3 and A17 Pro](https://developer.apple.com/videos/play/tech-talks/111374/): Verzweigungen kosten, wenn Nachbarn verschiedene Wege gehen.
- [Advanced Metal Shader Optimization, WWDC16](https://developer.apple.com/videos/play/wwdc2016/606/): gleichförmige Verzweigungen sind schnell, dynamisch angesprochene lokale Felder teuer.
- [Metal Shading Language Specification](https://developer.apple.com/metal/Metal-Shading-Language-Specification.pdf): Nach `discard_fragment` kann der Shader weiterlaufen.
- [Metal Feature Set Tables](https://developer.apple.com/metal/Metal-Feature-Set-Tables.pdf): RGBA16Float lässt sich mischen; eine Angabe zur Geschwindigkeit fehlt.

**ANGLE in WebKit** (`main`, 31.12.; welche iOS-Fassung diesen Stand enthält, ist nicht geprüft)
- [EmitMetal.cpp](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/compiler/translator/msl/EmitMetal.cpp): kein `half` für `mediump`, `discard` wird direkt übersetzt
- [EnsureLoopForwardProgress.cpp](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/compiler/translator/tree_ops/EnsureLoopForwardProgress.cpp): Schleifen der Form `for(int i=0;i<K;i++)` bekommen keinen Zusatzzähler; unsere haben diese Form
- [TranslatorMSL.cpp](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/compiler/translator/msl/TranslatorMSL.cpp): dynamische Feldzugriffe werden abgesichert

**Keine Primärquelle gefunden** für zwei Fragen: Kostet `discard` bei bereits gemischten Flächen ohne Tiefe? Wie schnell ist Mischen in RGBA16F gegenüber 8 Bit?
