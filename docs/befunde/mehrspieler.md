# Mehrspieler: Bestandsaufnahme und Umbau (26.12.)

Stand: abgezweigt von `origin/main` 61192e4 (Fassung 62), Zweig `claude/eclipse-u2-mehrspieler`. Kein Telefon war beteiligt; gemessen ist auf dem Entwicklungsrechner mit Softwaregrafik, in echten Chromium-Fenstern am echten Dienst und auf einem Prüfstand ohne Browser (Simulation, Leitung und Vorhersage im selben Takt). Netzprotokoll 4, Spielstand 3 und Datenbankschema 3 sind unverändert.

## Kurz
- **Kamera:** Der eigene Held steht beim Spielen immer in der Bildmitte. Niemand zieht mehr am Ausschnitt.
- **Der schwerste Fund:** Die Vorhersage kannte keine Gegner. Im Nahkampf sprang der eigene Held darum auch bei bester Leitung mehrmals je Sekunde zurück. Behoben.
- **Warnflächen** füllten sich mit dem verspäteten Bild: Wer am Ende der Warnung rollte, war auf dem Server schon getroffen. Behoben.
- **Zu zweit** galten schlechtere Regeln als zu viert: Wer verblutete, sah den Rest der Mission nur noch zu. Behoben.
- **Daten:** 15 % weniger zum Spieler, die Hälfte weniger vom Spieler.

## 1. Kamera
Mitte heißt hier: Mitte des Bildschirms, hoch wie quer, nicht die Mitte zwischen Stick und Tasten. Im Hochformat liegt sie rund 40 Bildpunkte unter der Mitte zwischen Leisten und Tasten, quer rund 70 rechts davon.

**Allein gilt dasselbe wie zu mehreren.** Jederzeit kann jemand dazukommen, und das Bild soll dabei nicht plötzlich anders folgen. Der KI-Begleiter zieht nicht und öffnet den Ausschnitt auch nicht.

| | vorher | jetzt |
|---|---|---|
| Held aus der Mitte, Boss 14 m darüber (852 × 393) | 114 Bildpunkte | 0 |
| Held aus der Mitte, Boss 14 m seitlich | 98 Bildpunkte | 0 |
| im Lauf (5,5 m/s aus dem Stand) | eilt bis 1,6 m voraus | höchstens 6 Bildpunkte, dann 0 |
| bei der Rolle, bei Rückstoß | – | höchstens 14 und 11 Bildpunkte |
| 30, 60 und 120 Bilder je Sekunde | – | gleich auf 2 Bildpunkte |

- Gefährten öffnen den Ausschnitt um höchstens 36 %, der Boss um höchstens 88 % wie bisher. Zurück geht es langsamer als hinaus, damit nichts pumpt.
- **Preis:** Im Hochformat reicht das Bild seitlich 8,6 m weit. Ein Boss, der weiter weg zur Seite steht, ist nicht mehr im Bild, quer kann er unter den Tasten stehen. Dafür hat er jetzt eine Randmarke mit Entfernung. Eine solche Marke gab es für Mitspieler schon; sie pulst jetzt, wenn einer unter 30 % Leben hat.
- Nach dem eigenen Tod gleitet das Bild zum Gefährten und hält ihn genauso mittig. Zwischenszenen, Holzschild und Streicheln sind unverändert.

## 2. Funde nach Schwere

| # | Fund | Stand |
|---|---|---|
| 1 | Eigener Held springt im Nahkampf zurück. Der Vorstoß eines Schlags dreht zum Ziel und endet davor; die Vorhersage kannte kein Ziel und lief daneben. | behoben |
| 2 | Warnflächen am Boden enden beim Gast um Leitung und Bildpuffer zu spät (bei 80 ms über 130 ms). | behoben |
| 3 | Zu zweit bleibt ein Verbluteter bis Laufende tot; ab drei Spielern steht er am nächsten Siegel wieder auf. | behoben |
| 4 | Ein Trödler hält Heimkehr und Beitritt bis zu 180 s auf, und das Portal sagt nicht, warum es nicht reagiert. | behoben |
| 5 | Rollen springen bei schwankender Leitung um bis zu 0,6 m zurück: Ausdauer wurde mit einem veralteten Wert überschrieben. | behoben |
| 6 | Eigene Treffer erscheinen erst nach dem Bildpuffer der anderen (80 bis 126 ms Zugabe). | behoben |
| 7 | Zu zweit bindet der Spott eines Getrennten weiter Gegner, seine unverwundbare Figur zieht Heilung an, Gespräche warten auf ihn. | behoben |
| 8 | Boss außerhalb des Bilds ohne Hinweis (Folge der neuen Kamera). | behoben |
| 9 | Eingaben gehen achtfach über eine Leitung, die nichts verliert; Ereignisse tragen sechzehnstellige Kommazahlen. | behoben |
| 10 | Bei 250 ms bleibt im Nahkampf ein Rest an Korrekturen, weil die Gegner am letzten bekannten Ort angenommen werden. Ihr Tempo weiterzurechnen machte es schlechter (gemessen). | offen |
| 11 | Nach einem Aussetzer von mehr als 250 ms stehen Mitspieler kurz still. Mehr Puffer hieße mehr Rückstand für alle. | offen, bewusst |

**Ohne Befund** (gelesen und mit den vorhandenen Prüfungen abgedeckt, nicht neu mit Menschen gespielt): Beute je Kopf, Schwierigkeit nach Spielerzahl, Zielwahl der Bosse reihum ab drei Spielern, Synergien zwischen Mitspielern, Dazukommen nur bei Ruhe, Verlassen, Abriss und Rückkehr, Schnellchat und Markierung (langer Druck, mittlere Maustaste, Steuerkreuz).

## 3. Messwerte Vorhersage
Prüfstand, zwölf Sekunden Nahkampf gegen sechs Gegner; Summe der Wege, um die der Server den eigenen Helden versetzt:

| Leitung (hin und zurück / Schwankung) | vorher | jetzt |
|---|---|---|
| 0 ms | 32,1 m | 3,5 m |
| 80 / 20 ms | 41,9 m | 2,3 m |
| 150 / 40 ms | 37,2 m | 13,8 m |
| 250 / 60 ms | 49,3 m | 19,3 m |
| nur Laufen und Rollen, 80 bis 250 ms | 4,9 bis 7,2 m | 0 |
| Schlag bis bestätigter Treffer, Mitte, 0 / 80 ms | 150 / 233 ms | 83 / 183 ms |
| Rechenzeit der Sitzung je Bild, 22 Gegner | 0,04 bis 0,05 ms | 0,06 bis 0,07 ms |

Vier echte Browser, 18 Gegner, 80 / 20 ms, acht Sekunden (`node e2e/netzprobe.mjs --zahl 4 --gegner 18 --lagen 80/20/0`):

| | vorher | jetzt |
|---|---|---|
| Korrekturen Wächter / Schattenläufer | 27,7 / 56,9 m | 18,5 / 15,1 m |
| Korrekturen Arkanist / Seelenruferin | 3,0 / 5,1 m | 2,5 / 8,4 m |
| Bilder, in denen der Schattenläufer rückwärts rutscht | 21 | 1 |
| Schlag bis Treffer, Mitte, Wächter | 277 ms | 213 ms |

Die Seelenruferin liegt in diesem einen Lauf höher; Kämpfe verlaufen nie gleich, für Klassen aus der Ferne ist kein Gewinn belegt.

**Aussetzer:** „Paketverlust“ gibt es auf dieser Leitung nicht. Ein verlorenes Paket hält alles Folgende auf, so ist es im Werkzeug nachgestellt.

## 4. Messwerte Leitung und Leistung

| Dauerkampf zu viert, je Client | vorher | jetzt |
|---|---|---|
| zum Spieler, 18 Gegner (Prüfstand) | 49,9 kB/s | 42,4 kB/s |
| zum Spieler, Boss und 17 Gegner (Prüfstand) | 45,2 kB/s | 38,4 kB/s |
| zum Spieler, vier Browser | 50,4 kB/s | 43,1 kB/s |
| vom Spieler, vier Browser | 5,6 kB/s | 2,9 kB/s |
| Serverschritt, Mittel / 99 % | 0,56 / 1,44 ms | 0,54 / 1,30 ms |
| Dienst belegt nach dem Kampf | 245 MiB | 252 MiB |

Der Unterschied beim Serverschritt und beim Speicher liegt im Rauschen; die weiche Grenze ist 448 MiB.

Bild zu viert (`node e2e/perf.mjs --szenen koop --jedes 1 --drossel 1`), Mittel über 12 bis 15 s, je ein Lauf:

| | Zeichenaufrufe | Dreiecke | Rechenzeit p50 / p95 |
|---|---|---|---|
| hoch, 22 Gegner | 104 → 97 | 236.930 → 194.988 | 6,9 / 9,6 → 6,9 / 9,7 ms |
| quer, 22 Gegner | 84 → 89 | 201.217 → 195.158 | 6,3 / 8,8 → 6,8 / 9,8 ms |
| hoch, Boss (`--boss`) | 83 → 79 | 195.428 → 187.828 | 5,8 / 8,4 → 5,8 / 8,2 ms |
| quer, Boss | 93 → 90 | 240.650 → 196.924 | 5,8 / 8,0 → 5,9 / 7,6 ms |

Die Kämpfe laufen jedes Mal anders, einzelne Prozent bedeuten nichts. Alle Werte liegen unter 150 Aufrufen und 250.000 Dreiecken. An Detailstufen oder Effekten ist nichts geändert. Der frühere Höchstwert (267.607, Boss im Schneesturm) ist nicht nachgemessen.

## 5. Geänderte Regeln
- **Gefallen zu zweit:** Wer verblutet, steht mit 40 % Leben wieder auf, sobald ein Siegel fällt, der Boss liegt oder am Feuer gerastet wird. Die Tafel „Gefallen“ sagt es.
- **Warten:** Spielt noch jemand mit, schließt ein Pflichtdialog nach 45 s statt 180 s, ein Segen fällt auf den ersten der Auswahl. Allein und bei einem Getrennten bleibt es bei 180 s. Das Portal zeigt „Warte auf Mira“.
- **Getrennt zu zweit:** wie in der größeren Gruppe, siehe Fund 7. Lebensrückgabe auf einen Getrennten geht an den Rufenden.

- **Gemeinsam weiter:** Bisher löste einer allein einen verschlossenen Kampf oder den Boss aus und zog die anderen hinein; am Portal nahm einer alle mit. Jetzt warten beide auf alle Anwesenden, höchstens 25 s mit sichtbarem Rest.
- **Aufeinander warten:** Solange jemand einen Segen wählt, beginnt kein verschlossener Kampf, kein Boss und kein Hinterhalt, und schlafende Wachen bleiben liegen, höchstens 45 s. Wer wählte, war bisher ungeschützt; jetzt trifft ihn nichts, solange er nichts anderes tut. Alle Regeln und Ausnahmen: `docs/ZUSAMMENSPIEL.md`, „Gemeinsam weiter“.

## 6. Prüfen
`tests/render.camera.test.ts` (Bildschirmlage), `tests/net.fight.test.ts` (Vorhersage, Treffer, Warnflächen, Leitung), `tests/party.pair.test.ts` (Regeln zu zweit), `tests/party.together.test.ts` (gemeinsam weiter und aufeinander warten, zu zweit bis zu viert), `node e2e/netzprobe.mjs` (echte Browser auf schlechter Leitung, Optionen im Dateikopf).

Gelaufen und grün: `node e2e/miteinander.mjs` mit vier Browsern (befreunden, schreiben, mitten im Auftrag dazukommen, gehen und wiederkommen, gemeinsamer Aufbruch, volle Zuflucht zu 16 und zweite Instanz).
