# Optimierung, Runde 5, P12: Rechenarbeit je Bildpunkt

@OFFEN@ Umsetzung steht, Abschlussprüfung läuft.

Ausgangsstand für alle Vergleiche: `7a0481a` (Fassung 91). **Auf einem echten iPhone ist nichts geprüft.** Alle Zahlen sind gezählte Arbeit, keine Zeiten.

## 1. Kurzfassung
- **Rechenarbeit im ganzen Bild: @GESAMT@.** Gezählt ist, was je Bildpunkt wirklich läuft, nach Rechenschritten gewichtet (Abschnitt 2).
- **Das Schlussbild war der teuerste einzelne Shader** und stand bisher in keiner Zählung: rund ein Drittel der Arbeit an jedem Bildpunkt. Es braucht jetzt in ruhigen Szenen weniger als die Hälfte.
- **Das Bild ist gleich.** @BILD@
- **Kein neuer Zeichenzustand, keine neue Shaderfassung, keine neue Textur.**
- **Berichtigung zu P11:** Die Bodenzonen sind nicht die Hauptlast im Kampf. Von rund 17 000 Befehlen laufen je Punkt etwa 250 bis 280. Sie machen im Gefecht rund 5 % der gewichteten Arbeit aus.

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

@TABELLE@

@SHADER@

Die Texturzugriffe sind unverändert (Boden 13 bis 18, Schlussbild 13 je Punkt). Über alle Zweige gezählt wachsen Boden und Welt leicht (1513 → 1599, 1102 → 1112): Die Schranken kommen dazu, durchlaufen wird weniger.

## 5. Bildvergleich
@VERGLEICH@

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
@PRUEF@

## 10. Quellen
1. Apple: [Advanced Metal Shader Optimization, WWDC16](https://developer.apple.com/videos/play/wwdc2016/606/)
2. Apple: [Optimize Metal apps and games with GPU counters, WWDC20](https://developer.apple.com/videos/play/wwdc2020/10603/)
3. Apple: [Learn performance best practices for Metal shaders](https://developer.apple.com/videos/play/tech-talks/111373/)
4. ANGLE in WebKit: [DisplayMtl.mm](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/libANGLE/renderer/metal/DisplayMtl.mm), [mtl_utils.mm](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/libANGLE/renderer/metal/mtl_utils.mm), [ProgramPrelude.cpp](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/ThirdParty/ANGLE/src/compiler/translator/msl/ProgramPrelude.cpp)
5. Apple: [Explore GPU advancements in M3 and A17 Pro](https://developer.apple.com/videos/play/tech-talks/111375/) (Register werden dort laufend vergeben)
6. Three.js in `node_modules`: `lights_fragment_begin`, `lights_lambert_pars_fragment`, `shadowmap_pars_fragment`, `tonemapping_pars_fragment`
