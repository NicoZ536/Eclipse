# Sitz der Ausrüstung an den neuen Heldenkörpern (Fassung 69)

Auftrag: Jedes Stück jedes Platzes soll an allen vier Helden sauber sitzen, in Ruhe und in Bewegung, nah und in der Spielkamera. Die Lösung muss für Baupläne und für Modelldateien gleich gelten.

**Ergebnis:** Getragenes legt sich jetzt an die gemessene Oberfläche des Körpers und folgt denselben Knochen wie die Haut darunter. Nichts mehr hängt an festen Maßen des alten Bauplankörpers. Der Aufbau einer voll ausgerüsteten Figur dauert dafür länger (siehe Messwerte).

![vorher und nachher: Tracht „Bollwerk“ an allen vier Helden, Nahnetz und Spielkamera](ausruestung-sitz.jpg)

## Ursache

Die Baupläne der Stücke sind für ein Nennmaß gezeichnet, das zum alten Bauplankörper passte. Seit Fassung 67 kommt der Körper aus einer Modelldatei und ist je Held anders breit, geneigt und bekleidet. Die Ansätze (Versatz und Größe je Klasse) blieben die alten. Außerdem folgte ein Stück starr einem oder zwei Knochen, die Haut darunter aber bis zu vier.

## Lösung

| Baustein | Aufgabe |
|---|---|
| `gear/shell.ts` | vermisst je Glied die Körperdatei: 48 Winkel × 1,5 cm Höhe → Halbmesser und Knochengewichte; einmal je Körperdatei, in Schritten |
| `gear/frames.ts` | kennt das Nennmaß; versetzt jeden Punkt so, dass sein Abstand vom Nennmaß zum Abstand von der gemessenen Haut wird, und übernimmt deren Gewichte |
| `Sculpt.mold` | sammelt ein Stück, während es gezeichnet wird, teilt zu lange Kanten nur dort, wo sie sonst in den Körper schnitten, und lässt verdeckte Flächen weg |
| `gear/wear.ts` | wenige Angaben je Held, die sich nicht messen lassen (`BUILDS`): Schädelmitte, Größe der Stücke, Rocksaum, Platz für Umhang |

- **Weit Abstehendes** (Geweih, Krempe, Dorn) folgt einer weich gemittelten Hülle und verzieht sich nicht.
- **Starre Stücke** (Laterne, Buch, Maske, Schild auf dem Rücken) rücken so weit heraus, bis kein Punkt mehr im Körper steckt.
- **Röcke:** Stiefel bleiben darunter. Bei der Arkanistin schwingen sie mit dem Stoff, weil die Schuhe ihrer Körperdatei an beiden Beinen hängen.
- **Modelldateien** (`IMPORTED.items`, auch `#shoulder`, `#back`, `#side`) gehen denselben Weg, denn `draw()` läuft innerhalb von `mold`. Sie müssen nur im Nennmaß gebaut sein (Kopf von `data/items/looks/armor.ts`). Ein neuer Körper braucht keine Anpassung der Stücke.
- **Ohne Körperdatei** gilt unverändert der alte Weg.

Einige Baupläne waren selbst fehlerhaft und sind berichtigt: Augenbinde (Halbmesser 0), Mitra, Schweißerhelm, Widderhörner, Scherben, Webschleier, Scherbenflügel, Geschirr. An den Modellen der Helden weichen eigene Bahnen und Runen dem Beinschutz und der schwebenden Nebenhand aus.

## Messwerte

Aufbau einer Figur mit allen Plätzen, Median aus 14 Trachten in ms, vorher → nachher, gleicher Rechner nacheinander:

| Held | Stufe 0,95 | Stufe 0,78 | Dreiecke Spielansicht, Median | Höchstwert |
|---|---|---|---|---|
| Wächter | 54 → 74 | 46 → 61 | 8.415 → 9.403 | 9.414 → 10.916 |
| Schatten | 64 → 78 | 45 → 57 | 9.726 → 10.074 | 11.459 → 12.810 |
| Arkanistin | 77 → 94 | 61 → 71 | 10.141 → 9.700 | 12.188 → 12.159 |
| Seelenrufer | 78 → 95 | 55 → 64 | 10.994 → 10.694 | 13.287 → 13.852 |

- **Das sind 14 bis 20 ms mehr je Aufbau (22 bis 37 %) bei Stufe 0,95.** Dazu kommt einmal je Körper das Vermessen mit etwa 100 bis 200 ms. Beides läuft im Spiel in Schritten, verteilt auf mehrere Bilder. Auf einem Telefon ist es nicht gemessen.
- Über 14.000 Dreiecke kommt keine Figur: Schwere Trachten bekommen notfalls ein gröberes Netz der Spielansicht (`MOST` in `figures/imported.ts`).
- Das volle Netz für Nahaufnahmen wächst im Höchstwert von 14.900–20.800 auf 17.900–23.100 Dreiecke.

Verrutschen gegen die Haut in Bewegung, Median / 95 % der Punkte in cm:

| Platz | Wächter | Schatten | Arkanistin | Seelenrufer |
|---|---|---|---|---|
| Helm | 0,0 / 0,0 | 0,0 / 0,1 | 0,0 / 0,0 | 0,0 / 0,3 |
| Brust | 0,1 / 0,6 | 0,1 / 0,4 | 0,0 / 0,3 | 0,1 / 0,6 |
| Schulter | 0,1 / 1,0 | 0,1 / 1,6 | 0,1 / 1,8 | 0,1 / 1,1 |
| Hand | 0,1 / 0,7 | 0,0 / 1,0 | 0,1 / 1,0 | 0,1 / 0,6 |
| Bein | 0,1 / 1,0 | 0,0 / 0,7 | 0,2 / 1,1 | 0,2 / 1,1 |
| Fuß | 0,0 / 0,4 | 0,0 / 0,3 | 0,3 / 2,0 | 0,0 / 0,3 |

## Geprüft

- **Test** `tests/figures.sitz.*`: jede eigene Form jedes Rüstungsplatzes an jedem Helden. Kein Teil steht lose vom Körper ab, der Körper schaut unter Umschließendem auf höchstens 2 % der Fläche hervor, kein Stiefel kommt durch den Rock (dort ersetzt das die beiden ersten Prüfungen), jeder Punkt hängt an einem Knochen. Dazu Bewegung (Stehen, Laufen, Rolle, Angriff, Jubel) mit vier Trachten, die Dreiecksgrenze und eine Probe, dass ein Stück als Modelldatei genauso sitzt.
- **Bilder** mit `tools/bilder/tracht.mjs`: alle 57 Trachten je Held (jedes Stück mit eigener Gestalt, Stufen 0–5 reihum) im Stand, aus fünf Ansichten samt Spielkamera. Nach dem Einmischen der entspannten Hautgewichte alle noch einmal als Übersicht (schräg und Spielkamera), dazu je drei Trachten in Laufen, Rolle, Angriff und Jubel, Nahaufnahmen vor allem an den Beinen. Waffen und Nebenhand sind nur an diesen Bildern geprüft, nicht im Messtest.
- `tests/figures*`, `tests/modelle*`, `tests/render*`, `tests/app.gear*`, `tests/laden.test.ts`: grün.

## Nebenbei

`tests/render.leaks.test.ts` („Beute am Boden“) war schon im Ausgangsstand rot: Seit Stücke der Wälder Modelldateien haben, wartet die Beute auf Dateien, die der Test nie lud. Er lädt sie jetzt vorab, geprüft wird dasselbe wie zuvor.

Der Stand der Leitung mit den entspannten Hautgewichten (47d0911) ist eingemischt. **Werden Gewichte oder Körper erneut geändert, zeigt `npx vitest run tests/figures.sitz` in rund 20 Sekunden, ob noch alles sitzt.**

## Offen

- **Wächter, vordere Bahn:** Breiter Beinschutz (z. B. Bollwerk) schneidet beim vorgestellten Bein die Kante der blauen Bahn an. Mehr Abstand half nicht, dafür müsste die Bahn schmaler werden oder dem Bein ausweichen.
- **Wächter, Rückenstücke** werden weiterhin nicht gezeichnet, dort sitzt der Strahlenkranz.
- **Seelenrufer:** Einzelne Spitzen von Ärmeln, Schultern und Beinschutz kommen im Stand als kleine Flecken durch den Umhang, sichtbar von hinten in der Nähe.
- **Arkanistin:** Stiefel sind unter dem bodenlangen Kleid fast nur an den Spitzen zu sehen.
- **Echte Rüstungsmodelle aus dem Generator** gibt es noch nicht; geprüft ist der Weg mit einem nachgebauten Netz.
- **Patchnotes** für Fassung 69 sind nicht geschrieben.
