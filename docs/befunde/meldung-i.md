# Meldung I an Lead: Leistung über die Zeit (23.12.)

Stand: Zweig `claude/eclipse-i-leistung`, `origin/main` (Fassung 31) ist eingemischt. Kein iPhone war beteiligt: Gemessen sind Rechenzeit, Aufrufe, Pixel im Softwarerenderer und Zuwachs auf dem Entwicklungsrechner.

## 1. Dauerlauf
`node e2e/dauerlauf.mjs`: ein Bot spielt die echte App als iPhone (2,25 Pixel je Punkt, Mittel), Gebiet um Gebiet samt Boss, Ergebnis und Zuflucht. Zeichenaufrufe werden gezählt, nicht ausgeführt.

| In der Zuflucht, nach erzwungener Müllabfuhr | vorher (48 min Echtzeit, 11 Besuche) | jetzt (46 min Echtzeit, 12 Besuche) |
|---|---|---|
| Netze auf der Grafikkarte | 87 -> 190 | 87 -> 95, ab dem zweiten Besuch gleich |
| Rechenfelder in MB | 140 -> 274, bis zuletzt rund 10 je Runde | 136 -> 181, ab dem dritten Besuch gleich |
| JS-Heap in MB, ab dem zweiten Besuch | 43 -> 51 | 43 -> 46 |
| Tonknoten, Empfänger, Texturen | gleich | gleich |

Ein zweiter Lauf mit achtfachem Tempo (13 Besuche) zeigt dasselbe Bild. Rechenzeit je Bild ab Minute 24: 3,3 -> 3,0 ms in der Mitte, 6,2 -> 4,4 ms bei p95, Bilder über 20 ms 29 -> 1. Das ist kein sauberer Vergleich: Beim alten Lauf arbeitete der Rechner nebenher.
Langsam wachsen nur noch Merklisten im Ton (`player.limits`, `zones.looks`), je Klangname oder Fähigkeit höchstens ein Eintrag, zuletzt 250.

Drei Ursachen, alle behoben. Three.js hält ein Netz samt Rechenfeldern fest, bis jemand `dispose` ruft:
- Gegnermodelle früherer Gebiete blieben auf der Grafikkarte (`releaseModels`; gerechnet bleiben sie).
- Nebenmodelle der Requisiten wurden nie freigegeben (`clearPropCache`).
- Die Konturen der Sichtfenster behielten ihr letztes Modell; das Vorwärmen der nächsten Karte lud es erneut hoch (`SightContour.clear`).

Ohne Befund: JS-Heap, Tonknoten, DOM, Empfänger, Texturen, Programme, alte Welten.

## 2. Bildtakt nach Überlast
`tests/render.pace.test.ts` rechnet Takt und Schärfe zusammen gegen dasselbe Gerät ohne den Kampf davor: 30, 60, 80 und 120 Hz, sechs Ruhelasten, sechs Kampflasten, drei Stufen Unruhe, mit und ohne wartendes Skript (1728 Fälle mit `TAKT=1`).

| | vorher | jetzt |
|---|---|---|
| Fälle, die länger als 12 s zur alten Rate brauchten | 148, darunter fast alle schweren Kämpfe auf 120 Hz | nur solche, deren Ruhe selbst zu schwer ist (24 ms je Bild) |
| 120 Hz nach 30 s Kampf mit 25 bis 50 ms je Bild | 23 bis 57 s im halben Takt | höchstens 10 s |

- Ursache: `points` in `pacing.ts` wuchs im Kampf ohne Grenze und lief danach im selben Tempo zurück. Jetzt gedeckelt.
- Überlast galt zudem als Bremse des Systems und zog eine Minute Schonung nach sich. Als Bremse zählt nur noch, was fünf Sekunden auch außerhalb des Kampfs anhält. Stromsparmodus und Wärmedrosselung werden weiter geschont.
- Das erklärt 60 statt 120 Bilder nach dem Kampf. Die gemeldeten 30 Bilder ließen sich im Modell nicht herstellen; dafür braucht es einen Bericht vom Gerät.

## 3. Hänger
Bilder ab 8 ms einzeln über das Profil erklärt (`--erklaere 8`). Im laufenden Spiel sind Bilder über 20 ms selten und fast immer Störungen dieses Rechners: Eine beliebige winzige Funktion steht mehrere Millisekunden. Wiederkehrend sind nur, alle außerhalb meines Bereichs:
- Ankunft in einer Karte: Oberfläche 20 bis 50 ms (`contour.ts`, `drawImage` der Minikarte), Ton 12 bis 23 ms (`Audio.update`: Hall, neue Decks).
- Kampf: 2 bis 6 ms erzwungenes Layout durch `measureSpace` (`space.ts`), vor allem aus `moments.ts`.

## 4. Schlimmster Fall: vier Helden, 18 Gegner, alle Effekte (citadel, Mittel)
- Rechnen samt Simulation 5,5 ms je Bild; größter Posten ist die Müllabfuhr mit 0,9 ms, danach Stoff und Ketten (`chains.ts`) mit zusammen 0,7 ms. `collide` in `chains.ts` legt 164 von 604 KB je Bild an. Vermutlich verpackte Zahlen von V8; ob Safari sie auch anlegt, ist ungeprüft.
- 90 Zeichenaufrufe (26 im Schatten), 244 000 Dreiecke, davon Figuren 84 000.
- Pixellast im Softwarerenderer, größte zuerst: Boden, Welt, Schlussbild, aufgeschnittene Dinge, Figuren, Maske und Linie der Sichtfenster, Leuchthof, Zonen.
- Gesenkt: Maske und Linie der Sichtfenster rechnen nur noch im Rechteck der offenen Fenster. Vor einem nahen Baum 33,7 -> 13,7 ms und 11,4 -> 5,2 ms; steht das Ding ganz im Fenster, bleibt es gleich. Bildvergleich in fünf Gebieten mit Sichtfenster, dazu Kampf und Boss in citadel: größte Abweichung 0.
- Boden, Welt und Schlussbild habe ich nicht angefasst: Ohne sichtbaren Unterschied war dort nichts Sicheres zu holen.
- Ganze App zu viert am lokalen Dienst, 22 Gegner (`e2e/perf.mjs --szenen koop --drossel 1 --jedes 1 --sek 20`, neben anderer Last): Rechenzeit je Bild 5,8 ms in der Mitte, 8,9 ms bei p95, 14,9 ms höchstens. In den 20 s wurden 181 Klänge (23 MB) dekodiert; das gehört zum Ton und ist nicht näher untersucht.

## 5. Messblatt
Adresse mit `?messen` öffnen, `?messen=aus` beendet es. Der Knopf „Bericht kopieren“ genügt für einen Tipp. Gewünscht ist ein Bericht nach 15 bis 20 Minuten Spiel mit mindestens einem wilden Kampf. Darin stehen: Verlauf je Minute mit Bildrate in Kampf und Ruhe, Takt der Anzeige, Hänger mit Grund, Rechenzeit nach Teilen, Netze, DOM und Ton. Ohne den Parameter wird nichts davon geladen.

## 6. Nachtrag: Klang im Kampf und Ankunft
- **Dekodieren im Kampf:** Die 181 Klänge in 20 s waren ein Messfehler. `e2e/perf.mjs --szenen koop` beginnt den Kampf im Augenblick der Ankunft, das Vorladen des Gebiets lief noch. Mit 12 s Weg davor: 0 Klänge in rund 35 s Kampf zu viert, dafür 389 vorher. Es bleiben je 3 s zwei Musikabschnitte neben dem Hauptfaden. Vorabladen je Gebiet und eine feste Obergrenze gibt es schon (`CAPS` und `TOTAL` in `bank.ts`, 38 MiB für Klänge), daran ist nichts geändert.
- **Ankunft** (`node e2e/ankunft.mjs`, je ein Lauf, schwankt um einige ms): längstes Bild der Oberfläche nach dem Ladebild woods 50 -> 19 ms, citadel 30 -> 10 ms. Küstenlinien und Minikarte entstehen als Ladeschritte (`App.draft`), der erste Umbruch hinter dem Ladebild (`View.prepare`). Der Hall baut sein Filternetz in drei Teilen, der Posten je Klang wird gemerkt. Der Ton braucht im ersten Bild weiter 7 bis 22 ms, das liegt noch hinter dem Ladebild; danach höchstens einmal rund 5 ms je eingesetztem Hall.
- Im ersten Bild hinter dem Ladebild entstehen weiter Figuren am Stück: Held 220 ms auf der ersten Karte, Bewohner der Zuflucht rund 230 ms, wenn der Titel nur kurz stand. Das gehört zum Zerlegen des Aufbaus (Session L).

## 7. Nachtrag: Fassung 33 und Auswahl nach Sichtbarkeit
`node src/render/dev/auswahl.mjs` läuft denselben Weg durch ein Gebiet und wechselt zwischen den Bäumen ab, damit fremde Last alle gleich trifft (Median, ms je Bild, laufende Kamera).

| citadel | Fassung 32 | Fassung 33 | jetzt |
|---|---|---|---|
| Dreiecke in Tausend | 97 | 86 | 86 |
| Hochgeladen je Bild in KB | 7,5 | 11,0 | 6,5 |
| Geländekacheln | 0,046 | 0,117 | 0,032 |
| Auswahl zusammen | 0,206 | 0,262 | 0,127 |

- In woods ist der Unterschied klein (Auswahl 0,135 / 0,140 / 0,120). Mit umgekehrter Reihenfolge der Bäume in citadel: Kacheln 0,081 -> 0,037, Auswahl 0,222 -> 0,156, ganzes Bild 0,61 -> 0,59.
- Fassung 33 kostet im ganzen Bild auf ruhigem Rechner nicht mehr als Fassung 32 (woods 0,60 -> 0,57, citadel gleich). Teurer war nur `TileSheet`: Bei jeder Änderung ging die ganze Dreiecksliste neu hinüber, und mit vier Feldern je Kachel ändert sie sich öfter. Jetzt wird erst ab dem ersten geänderten Feld geschrieben und hochgeladen; die Reihenfolge der Dreiecke bleibt gleich. Geändert ist dafür nur `environment/tileSheet.ts`, der Aufbau der Kacheln nicht.

- Geprüft gegen Fassung 33: Bildvergleich auf Mittel in 28 Szenen, auf Hoch und Niedrig je 8 (woods, sanctum), größte Abweichung 0. Testsuite 3324 grün, 4 übersprungen.

**Nach einem wilden Kampf** (`node e2e/nachkampf.mjs`, 60 s gegen 24 Gegner, dieselbe Stelle davor und danach): Bild 1,20 / 3,90 / 1,10 ms (davor, im Kampf, danach), Aufrufe 31 / 87 / 33, Szenenobjekte 117 / 196 / 120. In Echtzeit 45 s: 2,0 / 5,9 / 2,2 ms, Tonknoten 104 / 431 / 107. Es bleibt also keine Last liegen. Was danach noch bremst, wäre der Bildtakt (Abschnitt 2, behoben) oder das Gerät selbst.
**Dauerkämpfe** (`e2e/dauerlauf.mjs --horde 20`, fünf Gebiete): Netze in der Zuflucht gleich bleibend 95, Rechenfelder ab dem zweiten Besuch 164 bis 170 MB.

## Nur auf dem Gerät prüfbar
Tatsächliche Bildrate, Grafikzeit, Wärme und Drosselung, Speichergrenze und Müllabfuhr von Safari, Kopieren in Safari.

## Geprüft
Typprüfung, ganze Testsuite (3187 grün, 4 übersprungen), `e2e/aufloesung.mjs` für `takt` und `solo` (nicht `koop`), `e2e/messblatt.mjs`. Bildvergleich gegen `origin/main` in allen sechs Gebieten, 28 Szenen auf Mittel: größte Abweichung 0. Nachgeholt auf Hoch und Niedrig, vor dem Einmischen von Fassung 32 und gegen Fassung 31: je 28 Szenen, größte Abweichung 0. Nach dem Einmischen von Fassung 32: Testsuite 3287 grün, 4 übersprungen. Die Prüfung `takt` schlug schon auf `main` fehl, weil sie die 7/8-Schärfe im gebremsten Takt nicht kannte, und ist angepasst.
