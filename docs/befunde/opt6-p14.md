# Optimierung, Runde 6, P14: Was P11 bis P13 übrig ließen

@OFFEN@ Umsetzung und Bildvergleich fertig, Abschlussprüfung läuft.

Ausgangsstand für alle Vergleiche: `33f7cb96` (Fassung 92). **Auf einem echten iPhone ist nichts geprüft.** Alle Zahlen sind gezählte Arbeit, keine Zeiten.

## 1. Kurzfassung
- **Gefecht: 13 % weniger Rechenarbeit und 14 % weniger Texturzugriffe** im ganzen Bild. Ruhiger Wald: 8 und 9 %, Film „Die Laterne“: 7 und 9 %.
- **Ohne Wasser, Sichtfenster und Himmel im Bild bringt P14 fast nichts:** 0 bis 2 % der Rechenarbeit, 4 bis 6 % der Zugriffe (Frostkrone, Wüste, Boss der Aschelande). Dort bestimmen Boden und Schlussbild die Kosten, und P12 hat sie weitgehend ausgeschöpft.
- **Der größte Posten stand in keiner Liste:** Unter Wasser und hinter Dingen mit offenem Sichtfenster wurde der teure Boden erst gerechnet und dann überdeckt. Eine andere Zeichenreihenfolge lässt ihn dort weg, ohne neuen Zeichenzustand.
- **Bild:** auf dem iPhone-Maß in 20 Szenen höchstens 5 von 1,7 Millionen Punkten je Bild um mehr als 8 von 255 anders, in 21 Filmen und in neun WebKit-Szenen keiner. **Eine gewollte Ausnahme:** Im dichten Wald verdeckten Bäume den Helden manchmal ganz, jetzt geht das Sichtfenster dort auf (Abschnitt 5).
- **0 neue Zeichenzustände**, Vorrat wie zuvor höchstens 95 von 96. Alle Ladegrenzen halten unverändert.
- **Preis:** Die genauere Wahl der Sichtfenster kostet auf dem Hauptfaden rund 0,1 ms je Bild im Gefecht, gemessen im Prüfrechner.

## 2. Befund
**Wer ist der „Stoff mit `discard`, 168 Befehle“?** Keine zerfallenden Figuren, wie P13 vermutete, sondern Bäume und andere hohe Dinge mit offenem Sichtfenster. Der zweite Stoff (61) ist das Wasser: Es verwirft nur seinen gezackten Ufersaum.

**Verwarf jedes betroffene Ding wirklich etwas?** Nein. Im Gefecht standen sechs Dinge im Fensterstoff, nur zwei blendeten einen Bildpunkt aus. Die Auswahl rechnete mit Kugeln, die der Wind auf Meter aufblähte.

**Was `discard` auf dem iPhone kostet**
1. Alles, was schon darunter gezeichnet ist, muss der Chip rechnen, bevor so ein Ding kommt [1]. Die Flächenzählung kannte das nicht und ist berichtigt.
2. **`discard` beendet den Shader dort nicht.** ANGLE übersetzt es für Metal in `metal::discard_fragment()` ohne Rücksprung [2], danach kann der Shader weiterlaufen [4]. Steht ein `return` unmittelbar dahinter, streicht ANGLE es als unerreichbar [3]. Manches frühe Ende aus P12 und P13 war auf dem Gerät also womöglich keines. Ob der Chip den Rest ganz verworfener Punkte von selbst auslässt, sagt keine Quelle.

**Texturzugriffe** (neu aufgeteilt mit `--lese`): Im Wald laufen 25 je Bildpunkt des Bildes. Zehn davon liest allein die Kontur aus dem Szenenbild, acht der Boden. Wirklich doppelt gelesen wurde wenig.

## 3. Änderungen
| | Änderung | Wo | Wirkung |
|---|---|---|---|
| 1 | **Wasser und offene Sichtfenster vor dem Boden zeichnen**, aber nach allem, was sie verdeckt | `environment/types.ts`, `liquids.ts` | Boden im Gefecht −29 %, im Wald −17 % Gewicht |
| 2 | **Fensterstoff nur für Dinge, die wirklich ausblenden:** Dreiecke statt Kugeln, Wind nachgerechnet | `sightReach.ts`, `sightCut.ts` | Gefecht 6 → 4 Dinge, dichter Wald 16 → 8 bis 11 |
| 3 | **Diese Dinge zeichnen von vorn nach hinten**, Hinteres scheitert dann an der Tiefe | `frontFirst.ts` | 164 → 119 Schritte im Gefecht |
| 4 | Schlussbild: Farbe und Entfernung desselben Bildpunkts in einem Zugriff | `post.ts` | 13 → 12 Zugriffe, nur bei voller Schärfe |
| 5 | Boden: Randabstand nicht zweimal lesen (Gebiete mit dunklem Rand); Verwerfung entfällt an gebauten Kanten | `ground.ts`, `world.ts` | Wüste −1 Zugriff je Bodenpunkt |
| 6 | Wasser: außerhalb des Saums gleich zu Beginn Schluss, Lampenstriche nur im Lampenlicht | `liquids.ts` | 705 → 505 Schritte je Punkt, dafür etwas mehr Fläche |
| 7 | Himmel der Filme: Striche nur, wo Tusche steht; feine Wolken nur nahe einer Wolke; Strahlen, Scheibe und Sterne nur in ihrer Nähe | `film/sky.ts` | 1795 → 1485 Schritte je Punkt (−17 %) |
| 8 | Frühes Ende, das auch unter Metal eines ist: `if(x) discard; if(x) return;` | Nebel, Zonen, Warnflächen, Kuppel, Abdrücke, Teilchen, Lichter und Wasser der Filme, Auflösen der Figuren | rund 1 % mehr Ersparnis, wenn Metal weiterrechnet |

Zu 8: Wo danach Ableitungen folgen, endet der Shader erst zwei Bildpunkte weiter draußen oder in Flächen, die ohnehin leer sind. Ein Test verbietet `discard; return`.

## 4. Vorher und nachher
iPhone quer, Mittel, 1917 × 884, ein Augenblick je Szene. Gewichtete Rechenschritte und Texturzugriffe je Bildpunkt des Bildes, Szene und Schlussbild zusammen.

| Szene | Rechenschritte | | Zugriffe | |
|---|---|---|---|---|
| Gefecht zu viert, 22 Gegner | 1635 → 1423 | −13 % | 26,9 → 23,2 | −14 % |
| Wald, ruhig | 1177 → 1087 | −8 % | 25,0 → 22,7 | −9 % |
| Film „Die Laterne“ | 1508 → 1398 | −7 % | 11,5 → 10,5 | −9 % |
| Boss Wald | 1360 → 1305 | −4 % | 25,8 → 24,0 | −7 % |
| Zuflucht | 1029 → 1004 | −2 % | 25,6 → 24,2 | −5 % |
| Heiligtum | 1071 → 1048 | −2 % | 25,2 → 23,9 | −5 % |
| Wald bei Nacht | 1138 → 1126 | −1 % | 23,3 → 22,2 | −4 % |
| Frostkrone | 956 → 953 | 0 % | 24,6 → 23,4 | −5 % |
| Wüste am Leuchtturm | 1246 → 1246 | 0 % | 28,3 → 26,6 | −6 % |
| Boss Aschelande | 1528 → 1528 | 0 % | 26,0 → 25,0 | −4 % |

In Gruppen zu 8 × 4 Punkten gerechnet sind die Anteile gleich oder einen Punkt kleiner. Rechnet Metal nach `discard` weiter (`--metall`), sind es im Gefecht −14 %, im Wald −9 %, im Film −8 %.

Wo es herkommt, Schritte je Bildpunkt des Bildes:

| | Gefecht | Wald |
|---|---|---|
| Boden | 596 → 425 | 500 → 417 |
| Dinge mit Sichtfenster | 158 → 119 | – |
| Wasser | 96 → 84 | 69 → 62 |

**Die Zahlen sind nicht mit P12 und P13 vergleichbar:** Der Zähler erfasst jetzt auch Deckendes, das nach einem Ding mit `discard` kommt, und lässt Dinge mit `discard` einander in Zeichenreihenfolge verdecken. Die Spalte „vorher“ ist mit dem neuen Zähler aufgenommen.

## 5. Bildvergleich
| Kern | Umfang | Punkte über 8 von 255 |
|---|---|---|
| Chromium, iPhone, Mittel | 20 Szenen: alle elf Gebiete, fünf Bosse, Gefecht, Lauf, Nacht, Film | 18 Szenen ohne, Nebelmeer 1, Gefecht 5 (größter 22) |
| Chromium, 852 × 393 | 21 Filme zu je vier Zeitpunkten | keiner, größte Abweichung 1 |
| Chromium, 852 × 393 | sterbende Gegner, 9 Augenblicke | höchstens 2 je Bild |
| Chromium, 1920 × 1080, Hoch | Wald, Gefecht, Boss Wald, Heiligtum, Film | Gefecht 6 (größter 67, ein Punkt im Linienmuster eines Fensters), sonst keiner |
| WebKit, 852 × 355 | Wald, Gefecht, Boss Wald und Zitadelle, Heiligtum, Nebelmeer, Wüste, Zuflucht, Film | keiner, größte Abweichung 2 |
| WebKit, 852 × 393 | vier Filme zu zwei Zeitpunkten | keiner, größte Abweichung 1 |

Die Stellen mit den größten Abweichungen habe ich zwölffach vergrößert nebeneinander angesehen: einzelne Punkte an Kanten, kein Unterschied zu erkennen.

**Gewollte Änderung: Sichtfenster im dichten Wald.** Für aufgeschnittene Dinge gibt es 16 Plätze. Im Lauf quer durch den Wald belegten sie auch Bäume, die nichts ausblendeten. Für den Baum direkt vor dem Helden war dann keiner mehr frei, und er verschwand hinter der Krone (drei von 14 Bildern, bis gut 6 % der Punkte). Gegenprobe: Der alte Stand mit 40 statt 16 Plätzen zeigt dasselbe Bild wie der neue, über alle 14 Bilder höchstens 3 Punkte je Bild über 8. Die neue Auswahl lässt also nichts weg, was ausblendet. WebKit zeigt dieselben drei Bilder.

**Nicht geprüft:** Hochformat, und Bewegung nur als Folge einzelner Bilder.

## 6. Zustände, Prozessor, Titel
- `e2e/zustaende.mjs`, neu nach dem Ladebild: Wald 0, Nebelmeer nach Kontextverlust 0, Anfangsfilm und erste Mission 0. Vorrat höchstens 95 von 96.
- Sichtfenster auf dem Hauptfaden (Chromium im Prüfrechner, 220 und 310 Bilder): Gefecht im Mittel 0,16 → 0,26 ms, Lauf durch dichten Wald 0,29 → 0,73 ms. Eine erste Fassung brauchte 0,46 und 1,02 ms. Dafür entfallen Zeichenaufrufe für unnötig aufgeschnittene Dinge.
- Titel: unter 1500 kB, die neuen Teile (`sightReach.ts`, `frontFirst.ts`) liegen im nachgeladenen Teil der Welt. Keine Grenze geändert.

## 7. Verworfen
| Idee | Grund |
|---|---|
| Zweite Verwerfung des Bodens aus einer eigenen Textur (ein Zugriff statt zwei) | Spart geschätzt 2 % aller Zugriffe. Dafür müsste beim Laden ein Bild von der Grafikkarte zurückgelesen werden, dazu 0,7 MB mehr Speicher. Nicht gebaut |
| Muster glatter Flächen nicht lesen | Gebaut und gezählt: Im Film und im Wald trägt fast jede Fläche ein Muster, gespart wurde nichts |
| Kontur: Nachbarn zuerst grob und gefiltert vorprüfen | Verwandt mit dem verworfenen Weg aus P12. Auf ruhiger Fläche 8 statt 12 Zugriffe, an Kanten 16; lohnt erst, wenn deutlich mehr als die Hälfte ruhig ist. Nicht gebaut |
| Kontur: Nachbarn aus Ableitungen der Vierergruppe | Hängt daran, ob der Chip feine oder grobe Ableitungen liefert; die Norm lässt beides zu |
| Lichtschleier enger schneiden | Ihr Umriss ist nirgends sicher leer, er hängt am Rauschen. Was P13 als leer zählte, liegt unter einer Helligkeitsstufe; im dunklen Bild summiert es sich trotzdem sichtbar. Der Shader ist mit rund 100 Schritten schon kurz |
| Wasser ohne `discard` als zweiter Stoff für die offene Fläche | Ein Zustand mehr, frei ist einer. Die Reihenfolge holt den größten Teil ohne ihn |
| Nur den betroffenen Teil eines Baums in den Fensterstoff geben | Der Rest bräuchte einen Stoff ohne Stapel, den es nicht gibt: ein Zustand mehr |

## 8. Offen, nur am iPhone zu klären
1. Wie viele Millisekunden das bringt, mit `?messen` am selben Ort wie in `iphone-messung-1.md`. Am ehesten sichtbar im Wald am Wasser und im Kampf unter Bäumen.
2. Wie der Chip Flächen mit `discard` wirklich einreiht. Gezählt ist nach Apples Beschreibung, dass Verdecktes darunter gerechnet wird. Nach der Zählung kostet die neue Reihenfolge in keiner der zehn Szenen spürbar mehr.
3. Ob es dauerhaft kühl bleibt. **In Gebieten ohne Wasser ist von P14 kaum etwas zu erwarten.** Reicht es dort nicht, bleiben nur Eingriffe, die man sehen kann: weniger Schattenpunkte, geringere Schärfe oder eine einfachere Schraffur.

## 9. Werkzeug
- `e2e/bildlast.mjs … --lese`: Texturzugriffe nach Anweisungen, Auswertung mit `bildlast/shader.mjs <ordner> [szene] --lese 30`. `--metall`: zählt, als liefe der Shader nach `discard` weiter.
- Der Zähler der Flächen rechnet Deckendes dort an, wo etwas mit `discard` oder Durchscheinendes darüberkommt, und am Ende den Rest.
- `e2e/webkit-filme.mjs` arbeitet ohne festen Zufall. Zwei Läufe desselben Standes weichen darum voneinander ab; für Vergleiche zweier Stände taugt es nicht.

## 10. Prüfstand
Auf dem Endstand, mit `3770a43` aus dem gemeinsamen Zweig eingemischt:
- Typprüfung und Bau (Spiel und Editor) sauber.
- Volle Testreihe: 621 Dateien und 14 356 Tests bestanden, 1 Datei und 8 Tests übersprungen (schon vorher so angelegt).
- Nach der letzten Änderung am Spiel wiederholt: Bildfolge Wald und sterbende Gegner, Stufe Hoch, WebKit mit Wald, Gefecht, Boss Wald und Nebelmeer. Die übrigen Bildvergleiche und die Zählungen liefen kurz davor; danach wurde nur die Fensterwahl schneller gerechnet.
- Neue Tests: `render.sightreach` (übersieht kein Ding, das ausblendet, gegen die Formeln der Shader gerechnet), `render.frontfirst`, `render.verwerfen` (frühes Ende, Reihenfolge).
- **Ein bestehender Test hat eine andere Zahl:** `render.sightcut` prüft das Vorsieben auf genau den Rand, den der Code benutzt; der ist jetzt 0,31 statt 0,4. Ab 0,3 ändert die Ausdünnung keinen Bildpunkt mehr, das hält der neue Test fest. `render.frame` übergibt zusätzlich die Kamera. Keine Grenze wurde gelockert.

## 11. Quellen
1. Apple: [Harness Apple GPUs with Metal, WWDC20](https://developer.apple.com/videos/play/wwdc2020/10602/) und [Optimize Metal Performance for Apple silicon Macs, WWDC20](https://developer.apple.com/videos/play/wwdc2020/10632/), übernommen aus P11 und P13
2. ANGLE in WebKit: [EmitMetal.cpp](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/compiler/translator/msl/EmitMetal.cpp), Zweig `EOpKill`
3. ANGLE in WebKit: [PruneNoOps.cpp](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/compiler/translator/tree_ops/PruneNoOps.cpp), `visitBranch`
4. Apple: [Metal Shading Language Specification](https://developer.apple.com/metal/Metal-Shading-Language-Specification.pdf), übernommen aus P13
