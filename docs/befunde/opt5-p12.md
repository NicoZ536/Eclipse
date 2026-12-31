# Optimierung, Runde 5, P12: Rechenarbeit je Bildpunkt

Ausgangsstand für alle Vergleiche: `7a0481a` (Fassung 91). **Auf einem echten iPhone ist nichts geprüft.** Alle Zahlen sind gezählte Arbeit, keine Zeiten.

## 1. Kurzfassung
- **Rechenarbeit im ganzen Bild: 21 bis 32 % weniger in Spielszenen, 10 % im Film.** Gezählt ist, was je Bildpunkt wirklich läuft, nach Rechenschritten gewichtet (Abschnitt 2).
- **Das Schlussbild war der teuerste einzelne Shader** und stand bisher in keiner Zählung: rund ein Drittel der Arbeit an jedem Bildpunkt. Es braucht jetzt in ruhigen Szenen weniger als die Hälfte.
- **Das Bild ist gleich.** 32 Vergleichsbilder auf Mittel und Hoch: höchstens 0,48 % der Punkte weichen ab, fast immer um 1 von 255. Zusammen sind es 24 Punkte über 8, der größte 29 von 255.
- **Kein neuer Zeichenzustand, keine neue Shaderfassung, keine neue Textur.**
- **Berichtigung zu P11:** Die Bodenzonen sind nicht die Hauptlast im Kampf. Von rund 17 000 Befehlen laufen je Punkt etwa 250 bis 280. Sie machen im Gefecht rund 5 % der gewichteten Arbeit aus, vor P12 gemessen.

## 2. Wohin die Befehle gehen
Neues Werkzeug `e2e/bildlast/laufend.mjs`: Es setzt in jeden Block des übersetzten Shaders einen Zähler. So meldet jeder Bildpunkt, was er durchlaufen hat, statt der Summe über alle Zweige.

```
node e2e/bildlast.mjs auf <ordner> --szenen woods --laufend --nur zahl   # Summen je Shader und das Schlussbild
node e2e/bildlast.mjs auf <ordner> --szenen woods --zeilen --nur zahl    # dazu aufgeteilt nach Anweisungen, rund zwei Minuten
node e2e/bildlast/shader.mjs <ordner> [szene] [--kurz] [--zeilen 60]
```

- **`läuft`**: Befehle in SPIR-V, wie in den früheren Berichten, aber nur die wirklich durchlaufenen.
- **`gewichtet`**: dieselben Befehle, grob in skalare Rechenschritte umgerechnet. Apples Chips rechnen Vektoren komponentenweise [1], und ein `smoothstep` ist kein einzelner Schritt. **Die Gewichte sind geschätzt**, Apple nennt keine. Texturzugriffe stehen in einer eigenen Spalte.
- **`in Gruppen`**: Jeder Punkt zählt so viel wie der teuerste seiner Gruppe aus 8 x 4 Punkten. Bildpunkte rechnen gemeinsam, und eine Gruppe muss alle Wege gehen, die einer von ihr braucht [1]. Die Gruppengröße ist angenommen.
- Nicht enthalten: Eckpunkte, Schattenkarte, Leuchthof und zusätzliche Punkte an Dreieckskanten.

Ausgangsstand, ruhiger Wald:

| Shader | Fläche | alle Zweige | läuft | gewichtet je Punkt | Texturzugriffe | Anteil am ganzen Bild |
|---|---|---|---|---|---|---|
| Boden | 0,55 | 1513 | 738 | 1155 | 14,2 | 39 % |
| Schlussbild | 1,00 | 474 | 384 | 520 | 13 | 32 % |
| Welt (Bäume, Steine, Bauten) | 0,43 | 1102 | 502 bis 530 | 753 bis 811 | 6,3 bis 6,6 | 21 % |
| Wasser | 0,10 | 598 | 438 | 775 | 8 | 5 % |

Innerhalb des Bodens gibt es keinen einzelnen Brennpunkt. Die größten Blöcke: Licht und Nebel rund 16 %, Druckbild (Tonwert, Lasur, Farbe) 14 %, Schraffur und Punktraster 13 %, Mischen der vier Bodenarten 11 %, Schatten 7 %. Darum sind es viele kleine Schritte geworden.

## 3. Was geändert ist
| | Änderung | Wo | Bild |
|---|---|---|---|
| 1 | **Kontur nur, wo eine stehen kann.** Zuerst werden die Sprünge zu den Nachbarn verglichen. Liegen alle unter der Schwelle, entfällt der Rest. Nachbarn werden mit ganzen Zahlen adressiert statt achtmal aus Bildkoordinaten umgerechnet. | `post.ts` | gleich |
| 2 | Vignette entfällt in der Bildmitte, Kontrastkurve zusammengefasst | `post.ts` | Rundung |
| 3 | **Bodenarten mischen nur, wo verschiedene zusammenstoßen.** Sind die vier umliegenden gleich, genügt ein Zugriff ohne Gewichte. | `ground.ts` | gleich |
| 4 | Flachwasser, Siegel der Arena, Fels und Lichtsicheln rechnen nur in ihrer Nähe | `ground.ts` | gleich |
| 5 | Dunkle Punktlichter entfallen vor jeder Rechnung (für alle Punkte gleich) | `lightChunks.ts` | gleich |
| 6 | Lamberts Faktor einmal am Schluss statt je Lampe | `world.ts` | Rundung |
| 7 | Dunst, Lampenflackern, Überstrahlen und Glanz nur, wo sie etwas beitragen | `world.ts` | gleich |
| 8 | Lasur ohne zweite Division je Farbe, Tuschefarbe zusammengefasst | `world.ts` | Rundung |
| 9 | Muster der Sichtfenster nur in ihrer Nähe | `world.ts` | gleich |
| 10 | Wasserlinien ohne Breite entfallen, Uferkarte einmal statt zweimal gelesen | `liquids.ts` | gleich |
| 11 | Figuren: „oben“ aus der Kameramatrix statt je Punkt normiert, Blickrichtung nur für Metall und Lampe | `material.ts` | Rundung |

Alle neuen Verzweigungen sind im Bild zusammenhängend. Muster von wenigen Punkten, etwa einzelne Rasterpunkte, habe ich bewusst nicht verzweigt: Die Zählung würde besser, eine Gruppe rechnete trotzdem beide Wege.

`engraving.ts` und `objects/materials.ts` sind unverändert.

## 4. Vorher und nachher
iPhone quer, Mittel, 1917 x 884. Gewichtete Rechenschritte je Bildpunkt, Szene und Schlussbild zusammen.

| Szene | Szene vorher → nachher | Schlussbild vorher → nachher | zusammen | | in Gruppen |
|---|---|---|---|---|---|
| Wald, ruhig | 1098 → 924 | 520 → 255 | 1618 → 1179 | −27 % | −24 % |
| Wald bei Nacht | 1026 → 880 | 520 → 259 | 1546 → 1139 | −26 % | −23 % |
| Zuflucht | 971 → 786 | 518 → 249 | 1489 → 1035 | −30 % | −27 % |
| Gefecht zu viert, 22 Gegner | 1683 → 1475 | 554 → 298 | 2237 → 1773 | −21 % | −19 % |
| Boss Wald | 1345 → 1181 | 520 → 256 | 1865 → 1437 | −23 % | −20 % |
| Frostkrone | 894 → 721 | 519 → 237 | 1413 → 958 | −32 % | −30 % |
| Heiligtum | 1046 → 837 | 519 → 236 | 1565 → 1073 | −31 % | −29 % |
| Wüste am Leuchtturm | 1162 → 1005 | 519 → 241 | 1681 → 1246 | −26 % | −23 % |
| Film „Die Laterne“ | 1271 → 1232 | 399 → 277 | 1670 → 1509 | −10 % | −7 % |

Im Film sinkt die Arbeit weniger, weil dort der gezeichnete Himmel den größten Einzelposten stellt (1795 Schritte je Punkt auf 35 % des Bildes). Seine Datei gehörte nicht zu diesem Paket.

Je Shader, Schritte je Bildpunkt (läuft in Befehlen / gewichtet):

| Shader | Wald vorher | Wald nachher | Gefecht vorher | Gefecht nachher |
|---|---|---|---|---|
| Boden | 738 / 1155 | 634 / 920 (−20 %) | 797 / 1256 | 714 / 1051 (−16 %) |
| Schlussbild | 384 / 520 | 224 / 255 (−51 %) | 407 / 554 | 252 / 298 (−46 %) |
| Welt, vorne | 530 / 811 | 504 / 729 (−10 %) | 542 / 839 | 526 / 768 (−8 %) |
| Welt, hinten | 502 / 753 | 474 / 668 (−11 %) | 529 / 806 | 511 / 732 (−9 %) |
| Dinge mit offenem Sichtfenster | – | – | 743 / 1172 | 655 / 977 (−17 %) |
| Wasser | 438 / 775 | 405 / 691 (−11 %) | 441 / 780 | 412 / 705 (−10 %) |

Die Texturzugriffe sind unverändert (Boden 13 bis 18, Schlussbild 13 je Punkt). Über alle Zweige gezählt wachsen Boden und Welt leicht (1513 → 1524, 1102 → 1112): Die Schranken kommen dazu, durchlaufen wird weniger.

## 5. Bildvergleich
- **Chromium, iPhone quer, Mittel:** 22 Bilder: alle elf Gebiete, Zuflucht am Morgen und unter der schwarzen Sonne, erste Mission bei Nacht, Lauf durch den Wald, Gefecht, vier Bosse, Film. 0,001 bis 0,43 % der Punkte weichen ab. 15 von 37 Millionen um mehr als 8 von 255, der größte um 28.
- **Chromium, 1920 x 1080, Hoch:** zehn Bilder, 0,002 bis 0,48 %, neun Punkte über 8, der größte 29.
- **Ansehen:** Die Stellen mit den größten Abweichungen habe ich zwölf- bis 24-fach vergrößert nebeneinander angesehen. Es sind einzelne Punkte auf Kanten, an denen eine Schwelle durch Rundung kippt. Keine Kacheln, keine verschobenen Linien.
- **Bewegung:** Der Lauf vergleicht das Bild nach 150 bewegten Bildern. Alle Muster hängen an denselben Größen wie zuvor, es gibt also nichts Neues, das flimmern könnte. Eine Bildfolge habe ich nicht verglichen.
- **WebKit** (`e2e/webkit-szenen.mjs`, 852 x 355, einfache Dichte): 14 Bilder: alle elf Gebiete, Zuflucht, Nacht, Boss Wald. 0,002 bis 0,40 % der Punkte weichen ab, meist um 1 von 255. Ein einziger liegt über 8 (9 von 255). Kein Hinweis des Übersetzers, keine Fehlermeldung. Gefecht, Lauf und Film liefen dort nicht.

**Ein eigener Fehler, nur in WebKit zu sehen und behoben:** In einer Zwischenfassung lasen zwei verschiedene Zweige die Bodentextur. An den Grenzen der Bodenarten hatten benachbarte Punkte dann keine gültige Verkleinerungsstufe, und einzelne standen falsch (Heiligtum: 856 Punkte über 8). Chromium zeigte davon nichts. Jetzt lesen alle Punkte die erste Bodenart gemeinsam, ein Test hält das fest. **Shaderänderungen deshalb immer auch in WebKit vergleichen.**

## 6. Verworfen
Die ersten drei sind gebaut und gemessen, die übrigen nach Prüfung des Quelltexts nicht gebaut.

| Idee | Grund |
|---|---|
| Schattenrand mit drei statt fünf Blicken in die Karte, die übrigen nur bei Uneinigkeit | 194 bis 512 Punkte je Bild kippen deutlich, bis 141 von 255 |
| Dasselbe mit vier Blicken | an dünnen Zweigschatten weiter 38 bis 118 Punkte, bis 106 von 255, für einen Zugriff weniger |
| Entfernung der Nachbarn gefiltert statt genau lesen | 42 bis 48 Punkte je Bild kippten um mehr als 40 von 255; auf dem Gerät hinge es an der Filterrundung |
| Rauschen und Schraffur aus einer Textur | Die Wellen der Striche hängen an allen drei Raumrichtungen. Eine Textur verschöbe die Linien sichtbar, und Texturzugriffe hat der Boden schon viele |
| Heldenlicht und Dunst im Eckpunkt-Shader | Das Bodennetz hat bis zu 4 m Raster, große Mauern noch mehr. Die Lichtkanten wanderten mit den Dreiecken |
| Eigene Fassungen je Bodenart oder Gebiet | Der Vorrat an Zeichenzuständen ist voll (94 bis 95 von 96) |
| Farbkorrektur als Farbwürfel | Rundungsstufen in dunklen Verläufen, gespart würden geschätzt 80 Schritte |
| `mediump` | ANGLE erzeugt für Metal kein `half`, siehe P11; der Quelltext zeigt es weiterhin nur beim Packen |

## 7. Was auf Apples Chips teuer ist
Nur, was in den Quellen steht:
- **Verzweigungen:** Gleichmäßiger Ablauf über eine Gruppe ist schnell; laufen die Punkte auseinander, geht die Gruppe unter Umständen alle Wege [1]. Apples Rechenbeispiel: 40 Takte bei gleichem Weg, 70 bei auseinanderlaufendem [2].
- **Vektoren:** Die Rechenwerke sind skalar [1]. Weniger Komponenten sparen also direkt.
- **Vorzeichen, Betrag, Begrenzen auf 0 bis 1:** fast immer kostenlos, Malnehmen und Zuzählen ist ein Befehl [1].
- **Zahlenarten:** `half` ist billiger als `float`, `float` billiger als ganze Zahlen [1]; 32-Bit-Ganzzahlen und schwierige Funktionen laufen höchstens halb so schnell [2]. Teilen durch veränderliche ganze Zahlen ist sehr langsam [1], das kommt bei uns nicht vor.
- **Schwierige Funktionen:** Apple rät zu Näherungen oder Tabellen [2]. Wie teuer `sin`, `exp` oder eine Division genau sind, sagt keine der Quellen.
- **Felder auf dem Stapel mit veränderlichem Index:** der häufigste Fehler, in Apples Beispiel 30 % Verlust [1]. Boden und Welt haben keine; die Farblisten des Bodens liegen in Uniforms.
- **Fassungen:** Festwerte beim Übersetzen räumen tote Zweige aus [3].
- **ANGLE** übersetzt mit schneller Mathematik (`disableFastMath = false`) [4].
- **Nicht belegt:** Kosten von Ableitungen, von Texturzugriffen mit eigenen Gradienten und davon, ob Metal Ausdrücke aus reinen Uniforms nur einmal rechnet.

## 8. Offen, nur am iPhone zu klären
1. Wie viele Millisekunden das bringt. Mit `?messen` am selben Ort wie in `iphone-messung-1.md`; dort waren es 17 bis 26 ms.
2. Ob Rechnen oder Texturzugriffe bremsen. Die Zugriffe sind gleich geblieben. Bringt P12 am Gerät wenig, liegt dort der nächste Ansatz.
3. Ob es dauerhaft kühl bleibt: 15 bis 20 Minuten spielen.

## 9. Prüfstand
**P12 allein** (Shader-Stand `0207cf1`):
- Volle Testreihe: 617 Dateien und 14 343 Tests bestanden, 1 Datei und 8 Tests übersprungen (schon vorher so angelegt). Kein bestehender Test und keine Grenze wurde geändert.
- Neu: `tests/render.rechenarbeit.test.ts`. Er liest die Schranken aus den Shadertexten und prüft, dass jenseits von ihnen wirklich nichts zu zeichnen wäre.
- Titel weiter unter 1500 kB (`tests/laden.test.ts`). Typprüfung und Bau ohne Fehler.
- `e2e/zustaende.mjs`: nach dem Ladebild 0 neue Zustände für Wald, neues Spiel mit Anfangsfilm, Wald nach Kontextverlust, Nebelmeer und Wüste. Vorrat höchstens 95 von 96, wie zuvor.

**Zusammen mit P13** (Fassung 92 eingemischt):
- Typprüfung, Bau und 169 Tests zu Laden, Shadern, Effekten und Vorwärmen bestanden. Die volle Reihe lief auf diesem Stand hier nicht noch einmal.
- `zustaende.mjs` im Wald: 0 neue Zustände, Vorrat 95.
- Bildvergleich gegen Fassung 91: Wald und Zuflucht genau wie mit P12 allein. In Gefecht und Boss Wald weichen 3,6 und 3,7 % ab, fast alle um höchstens 8 von 255, 20 und 6 Punkte mehr. Das kommt mit den Effektflächen aus P13 dazu; P12 allein lag dort bei 0,04 %.
- Der WebKit-Vergleich und die Zahlen in Abschnitt 4 stammen vom Stand davor.

## 10. Quellen
1. Apple: [Advanced Metal Shader Optimization, WWDC16](https://developer.apple.com/videos/play/wwdc2016/606/)
2. Apple: [Optimize Metal apps and games with GPU counters, WWDC20](https://developer.apple.com/videos/play/wwdc2020/10603/)
3. Apple: [Learn performance best practices for Metal shaders](https://developer.apple.com/videos/play/tech-talks/111373/)
4. ANGLE in WebKit: [DisplayMtl.mm](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/libANGLE/renderer/metal/DisplayMtl.mm), [mtl_utils.mm](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/libANGLE/renderer/metal/mtl_utils.mm), [ProgramPrelude.cpp](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/compiler/translator/msl/ProgramPrelude.cpp)
5. Apple: [Explore GPU advancements in M3 and A17 Pro](https://developer.apple.com/videos/play/tech-talks/111375/) (Register werden dort laufend vergeben)
6. Three.js in `node_modules`: `lights_fragment_begin`, `lights_lambert_pars_fragment`, `shadowmap_pars_fragment`, `tonemapping_pars_fragment`
