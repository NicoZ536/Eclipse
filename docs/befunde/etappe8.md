# Etappe 8 · Das Land im Morgen – Abschlussbericht

Stand: gebaut und geprüft, Schalter `ON.morning` in `src/data/stages.ts` steht auf `false`. Ausgeschaltet kommt nichts davon im Spiel vor.
Arbeitsblatt: `../MORGENLAND.md`. Effekte: `../MORGENLAND-EFFEKTE.md`.

## Was gebaut ist
| Teil | Inhalt |
|---|---|
| Gebiet | zwei Grundrisse, 64 Raumbausteine, Level 26 (mit Kapiteln 30), Zugang nach dem Herz der Eclipse |
| Regel Licht | Tücher und Läden öffnen; helle Plätze bleiben, heilen Helden, schwächen Verlorene und legen sie zur Ruhe; die Sonne steigt mit (`src/sim/world/light.ts`) |
| Gegner | Tuchgänger, Ladenträger, Nachtfalter, Kerzenlöscher, Glockendiener, Vogelscheuche |
| Bosse | Mechthild, die Weberin (Zwischenboss, zwei Phasen) und Albrecht, der Haushofmeister (drei Phasen) |
| Ereignisse | acht, eines davon stellt Linns Laterne im Wintergarten ab |
| Geschichte | Gespräche aller Bewohner, Wendel mit seinem Schaf Montag als neuer Bewohner, sieben Seiten Haushaltsbuch, ein Bild am Feuer, neun Ziele |
| Beute | 41 Stücke: 12 Waffen, 8 Nebenhände, zwei Rüstungsfamilien, Schmuck, drei Einzelstücke mit Wirkung, Set „Der Sommergarten“ |
| Danach | alte Gebiete „Am frühen Morgen“: am Portal wählbar, Gegner aus dem Tal, Level höchstens zwei unter den Helden, Morgenaufgabe (ruhen lassen, Tücher, vor der Sonne beim Boss) |

## Geprüft
- **Tests:** ganze Suite mit Schalter aus grün. Mit Schalter an lief sie ebenfalls ganz durch; dabei fielen zwei echte Lücken auf (Klangvorrat der Diener im Bosskampf, zu wenig Laternen am Weg). Beide sind
  behoben, und die betroffenen Tests sind danach auch mit Schalter an grün. Der Rest waren fest eingetragene Gebietszahlen.
- **Karten:** 90 Startwerte je Lauf, einmal 400: alles erreichbar, Räume dicht, jeder Kampfraum im Mittel zu mindestens 60 % hell zu machen.
- **Bosse mit einem bis vier Spielern** (Bots, Level 26, je drei Startwerte): Mechthild etwa 51 bis 106 s, Albrecht etwa 118 bis 242 s. Ganz ohne Licht dauert Albrecht zu zweit 206 bis 298 s (17 von 18 Kämpfen gewonnen).
- **Früher Morgen:** Bots spielen alle fünf alten Gebiete bis zum Sieg. Wer im Kampf Licht macht, legt 21 bis 50 Verlorene zur Ruhe (verlangt: 14), wer erst danach öffnet, 0 bis 7.
- **Browser**, echte Touch-Oberfläche, Portal bis Ergebnis, Bilder angesehen, keine Fehler:

| Lauf | Zeichenaufrufe (Spitze) | Dreiecke (Spitze) |
|---|---|---|
| Land im Morgen, quer | 97 und 93 | 170.000 und 166.000 |
| Land im Morgen, hoch | 93 | 143.000 |
| Valtheris am frühen Morgen, hoch | 91 | 140.000 |
| zum Vergleich: Frostkrone, quer | 75 | 192.000 |

  Ziel des Projekts sind höchstens 150 Aufrufe und 250.000 Dreiecke auf Mittel.
- **Laden:** Aufbau der Szene im Entwicklungsmodus 5,5 bis 5,9 s, Frostkrone 5,9 bis 6,3 s (Software-Grafik, nur im Vergleich aussagekräftig). Eine Karte rechnet sich in rund 95 ms, wie dort.
- **Paketgröße:** alle Skripte zusammen gepackt 3.826 statt 3.580 KB (+246 KB).
- **Spielstände:** Die vorhandenen Lade- und Reparaturtests sind mit Schalter aus und an grün; neue Felder sind freiwillig.

## Nebenbei behoben
- Begleiter sagten auch nach der Frostkrone „Wir haben den Splitter“. Nebengebiete haben jetzt eigene Sätze.
- Die Zuflucht zählte den Boss der Frostkrone als Kapitel mit (Folge der Zusammenführung).

## Offen
- **Eigene Klänge** fehlen, vorhandene Dateien springen ein. Liste: `../INHALTE.md`, Abschnitt 6, E8.
- **Echtes iPhone** und echte Grafikkarte: nicht gemessen.
- **Anschluss:** Solange E4 bis E7 fehlen, hängt das Gebiet am Herz der Eclipse. Sobald E7 fertig ist, gehören deren Schalter in `MORNING_READY` und deren Boss in `REGION_GATE`.
- **Gemeinsames Spiel im Browser** habe ich mit dieser Etappe nicht eigens gespielt. Netzfelder und Raumserver prüfen Tests, auch den Aufbruch am frühen Morgen zu zweit.
- Wendel hat wie die acht Geretteten kein eigenes Bildnis.

## Einschalten
`ON.morning = true` in `src/data/stages.ts`. Danach einmal die ganze Suite und einen Browserlauf: `node e2e/gebiet.mjs <ordner> --region morningland --level 26`, für alte Gebiete `--region woods --early --level 28`.
