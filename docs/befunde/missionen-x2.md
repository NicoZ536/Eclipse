# Missionen X2: sieben neue freie Aufträge für die Zitadelle

Vertrag: `docs/MISSIONEN.md`. Alle sieben sind so geschrieben, dass sie in jeder Etappe des Kapitels stimmen: Der Vorrat kennt keine feste Etappe, darum nennt keiner den Kettenmeister, den Nordturm oder die Anker.

## Entwurf
| Auftrag | Art | Wer bittet, warum | Ort, Umriss, Umland | Abläufe | Höhepunkt |
|---|---|---|---|---|---|
| cit_blankets | Bergung | Maera: Die Geretteten schlafen auf dem Boden | Schlafsäle der Wache, Kamm, Mauern | sleepers, runner, lure | Nasse Laken fallen von der Leine auf die Angreifer |
| cit_bread | Feuer halten | Brannoc: Seine Suppe reicht nicht mehr für alle | Schlossküche, Gabel, Ruinen | clues, lure, guard | Mit jedem Blech Brot bleiben die Angreifer stehen und schnuppern |
| cit_treasure | Geleit (Corvin) | Corvin: Er will den Leuten im Tal ihre Ringe zurückgeben | Schatzkammer, Schlüssel, Fels | levers, runner, duel | Corvin wirft Gold, und die Verlorenen bücken sich danach |
| cit_bride | Geleit (Braut) | Maera: Eine Seele findet ohne ihren Bräutigam keine Ruhe | Irrgarten, offenes Herz, Hecken | bridge, nest, ally | Gehen die beiden nebeneinander, blüht der Irrgarten auf |
| cit_telescope | Bergung | Ysolde: Sie will beim Sonnenaufgang genau hinsehen | Sternwarte, Sternbild Großer Wagen, Abgrund | winch, clues, falling | Sieben Sterne im Boden verbinden sich zum Großen Wagen |
| cit_novices | Befreiung | Reesa: Drei Novizen wollen nicht mehr um die Nacht beten | Eiskeller, Hantel, Eiswasser | lure, falling, bridge | Die Novizen stoßen einen Eisblock an, der durch die Halle rutscht |
| cit_puppets | Jagd | Talla: Eine Puppe mit ihrem Gesicht stand vor dem Hoftor | Schlosstheater, Haken mit großer Bühne, Mauern | levers, nest, clues | Die falsche Talla reißt sich los und verprügelt ihren Spieler |

**Auf Ähnlichkeit geprüft:** Keine Folge der Abläufe gibt es im Kapitel schon, gleich in welcher Art. Bei den drei Bergungen ist die Last einmal Saatgut, einmal Bettzeug, einmal ein Gerät, und jede beginnt anders. Das zweite Feuer im Kapitel ist ein Ofen, der etwas liefert, statt eines Signals. Höchste Deckung zweier Umrisse im Gebiet 0,37 (Grenze 0,6), zu anderen Gebieten 0,45 (Grenze 0,7).

Bilder: die meisten Räume im Überblick in `missionen-x2-raeume.jpg` (Stand vor den letzten Änderungen an Böden und Betten).

## Geliefert
- Sieben Aufträge im Vorrat des Kapitels (`data/chapters/citadel.ts`), der damit 18 statt 11 freie Aufträge hat. `data/pace.ts` ist unverändert: Ein Durchgang wird erst länger, wenn dort mehr Aufträge je Etappe stehen.
- Sieben Karten (`gen/sections/citadel.ts`), 48 Räume in `gen/regions/citadel_free3.ts` und `citadel_free4.ts`, Zielszenen in `quests/dress.ts`, Höhepunkte in `quests/moments/citadel2.ts`.
- Zwei benannte Gegner: der Kassenwart (Koloss, stürmt geradeaus gegen Pfeiler) und der Puppenspieler (seine Puppen wenden sich gegen ihn).
- Gemeinsame Dateien nur ergänzt: `mark.name` nennt den Schützling eines Geleits („Die Braut“), `keep.waves` die Zahl der Angriffe beim Feuerhalten (Brot: vier statt sechs). Ohne Angabe bleibt alles wie bisher. Die Auftragskarte beschreibt ein eigenes Feuer jetzt mit dessen Zielen.

## Geprüft
- `missions.shape`, `missions.citadel`, `core.exact`, `missions.saves`, `meta.chapters`, `meta.chapters.late`, `chapters.guide`, `world.quests.dress`, `render.fx` sowie die Auftragsteile von `world.overlap` und `world.same`. Drei neue Prüfungen: falsche Talla, Eisblock, vier Angriffe am Ofen.
- `render.fx.test.ts` kennt den Eisblock (`blocks`) jetzt als Requisite. `missions.citadel.test.ts` zählt jetzt 27 statt 20 Aufträge. Keine Prüfung wurde abgeschwächt.
- Der Bot hat jeden Auftrag mit jeder der vier Klassen gewonnen, allein mit Begleiter: 42 von 42 Läufen ohne Sturz, mit der Ausrüstung aus eigens gespielten Laufbahnen bis zur Zitadelle. Sieben weitere Läufe des Wächters mit Grundausrüstung gingen ebenfalls gut aus.

| Auftrag | Mensch im Mittel (min) | Spanne | Läufe |
|---|---|---|---|
| cit_blankets | 9,6 | 8,8–10,5 | 5 |
| cit_bread | 8,8 | 8,2–9,1 | 4 |
| cit_treasure | 8,4 | 7,4–9,0 | 5 |
| cit_bride | 8,5 | 7,7–8,9 | 4 |
| cit_telescope | 10,4 | 9,7–11,1 | 4 |
| cit_novices | 8,9 | 7,9–9,9 | 4 |
| cit_puppets | 7,5 | 6,8–8,0 | 4 |

„Mensch“ ist aus Bot-Minuten umgerechnet (`tests/human.ts`), nicht mit Menschen gemessen. Die Tabelle enthält nur Läufe nach der letzten Änderung am Grundriss der jeweiligen Karte.

## Erfahrungen
- **Böden:** Schnee, Eis, Sand, Platten im Sand und Acker (`GROUND` ab `snow`) entstehen erst, wenn eine spätere Etappe freigegeben ist. Sonst zeichnet das Spiel dort Dielen. Die neuen Karten benutzen darum nur Böden des Grundspiels. Ältere Räume der Zitadelle (Gewächshäuser, Dächer, Turnierplatz) und `ashlands_look2.ts` benutzen solche Böden noch; das ist unverändert.
- **Grundausrüstung verzerrt:** Der Ablauf `nest` dauert mit ihr sechs bis zehn Minuten, auch in den alten Aufträgen, mit Ausrüstung aus einer Laufbahn gut eine.

## Offen
- `cit_telescope` und `cit_blankets` liegen über neun Minuten. Das liegt an der Auftragsart: Auch das Saatgut braucht 11,5 bis 12.
- Beim Laufen findet der Bot bis zu 79 m ohne Ereignis, weil er Funde abseits holt. Im Grundriss sind es höchstens 40 m.
- Im Bild angesehen sind die Höhepunkte von `cit_novices` und `cit_puppets`; die fünf anderen sind nur im Ablauf geprüft. Nicht geprüft sind Kämpfe zu zweit bis viert im Browser und ein echtes Telefon.
- Ein ganzer Durchgang mit mehr Aufträgen je Etappe ist nicht gemessen; das gehört zur Session, die das Tempo einstellt.
