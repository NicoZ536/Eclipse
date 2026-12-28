# Karten neu: gemeinsamer Auftrag

Letzter Teil der Neugestaltung (nach Figuren, Items, Objekten). Beginnt, sobald der Lead es sagt. Jede Session bekommt Gebiete, siehe Zuständigkeiten.

## Ziel

Jede Karte sieht aus und spielt sich wie ein eigens gebauter Ort, nicht wie eine Fläche mit verteilten Dingen. Der Gesamtstil (`docs/GRAFIKSTIL.md`) bleibt, Geschichte, Aufträge und Wege bleiben gültig.

1. **Orte statt Streuung.** Jeder Raum ist auf einen Blick etwas: Holzfällerlager, eingestürzte Kapelle, Fischmarkt. Er hat ein Wahrzeichen, eine Hauptgruppe und ruhige Fläche dazwischen. Gleiche Räume wiederholen sich in einem Auftrag nicht.
2. **Führung ohne Pfeil.** Wahrzeichen, Licht, Wegbelag und Sichtachsen zeigen, wohin es geht. Vom Start aus ist etwas zu sehen, zu dem man hinwill.
3. **Abwechslung im Weg.** Enge und Weite, Höhe und Senke, Brücke, Durchblick, Abkürzung. Kein langer leerer Gang; auf jedem Bildschirm (30 m) gibt es etwas zu entdecken.
4. **Kampfräume mit Eigenart.** Deckung, Engstelle, Gefahr oder Höhe passen zu den Gegnern des Raums. Mitte frei genug für vier Spieler und einen Boss.
5. **Ränder.** Nie eine glatte Wand oder ein Nichts: Wald, Klippe, Mauer, Wasser, dahinter Ferne.
6. **Boden.** Wege, Pfützen, Laub, Risse, Spuren, Übergänge zwischen Belägen; keine großen einfarbigen Flächen.
7. **Licht und Stimmung.** Jedes Gebiet hat einen eigenen Lichtgedanken; der Weg ist heller als der Rand.
8. **Zuflucht.** Bleibt wiedererkennbar: Feuer, Stationen, Altar, Trainingsplatz und der Platz am Schild behalten Lage und Bedienung. Der Platz am Schild wird nur auf ausdrücklichen Auftrag des Leads geändert.

## Messlatte aus der ersten Abnahme (28.12.)

Neu bauen, nicht aufhübschen. Vorher und nachher müssen sich auf den ersten Blick unterscheiden.

- Raumumrisse wirklich ändern: Einschnitt, Vorsprung, Engstelle, Öffnung statt gleichförmiger Ovale. Merker, Auslöser, Rastpunkte und Dinge zum Benutzen bleiben gültig.
- Keine einfarbige Bodenfläche größer als etwa ein Drittel des Bildes.
- Je Raum ein Wahrzeichen, das in der Spielansicht mindestens ein Fünftel der Bildhöhe einnimmt.
- Helligkeit gestaffelt: Weg am hellsten, Kampfmitte mittel, Rand dunkel.
- Probe: Zwei Räume nebeneinander, und man sieht sofort, welcher welcher ist.
- Aufnahmen mit `e2e/orte.mjs` (K1), rund zwei Sekunden je Bild.

## Feste Regeln

- **Gleiche Karte auf jedem Gerät:** in `src/sim/world` nur `exact` aus `src/core/exact`, `x * x * x` statt `x ** 3`, kein `Math.random`. Prüfen: `tests/core.exact`, `tests/world.same`, `node e2e/karten-gleich.mjs`.
- Kennungen von Aufträgen, Räumen mit Merkern und Marken (`marks`, `start`, `end`) bleiben. Alte Spielstände müssen weiterlaufen.
- Nichts steckt ineinander, nichts Unsichtbares blockiert, nichts Sichtbares lässt sich durchlaufen, wenn es fest aussieht. Prüfen: `tests/world.overlap*`, `world.colliders`, `world.paths`, `world.ways`, `world.boxes`.
- Laufwege nicht verlängern: Die Zeit je Auftrag bleibt in den Grenzen aus `src/data/pace.ts`.
- Kamera 35°, 55° Neigung: Hohes steht hinten oder am Rand; was vor Figuren steht, muss sich freiräumen.
- Leistung: je Spielansicht höchstens 150 Zeichenaufrufe und 250.000 Dreiecke auf `high`, nicht mehr als vorher. Gleiche Modelle bündeln, keine neuen Materialien.
- Titelgröße (`tests/laden.test.ts`) darf nicht wachsen: Karten gehören in die nachgeladenen Teile.
- Tests, die eine alte Anordnung festschreiben, dürfen auf die neue umgestellt werden, aber nie schwächer werden.

## Ablauf je Karte

1. Auftrag und Geschichte lesen (`docs/MISSIONEN.md`, Gebietsdokument, Texte in `src/data`), Karte vorher bildlich festhalten (`node e2e/map.mjs`, `tools/modelle/szene.mjs`, Durchlauf mit `node e2e/auftrag.mjs`).
2. Je Raum einen Satz schreiben: was ist der Ort, was ist das Wahrzeichen, was macht den Kampf besonders. In den Bericht `docs/befunde/karten-<gebiet>.md`.
3. Bauen. Zuerst die vorhandenen neuen Objekte nutzen. Neue Wahrzeichen aus dem Generator nur nach Zuteilung durch den Lead (Creditgrenze).
4. Ansehen: Übersicht, jeder Raum in Spielansicht (852×393 und 1600×900), Laufweg als Bilderreihe. Fehler selbst suchen und beheben.
5. Spielen: Auftrag allein und zu viert mit den Spielrobotern (`tests/world.bot.ts`), Zeiten vergleichen.
6. Vorher/Nachher-Bogen in den Bericht. Was nicht besser ist als vorher, bleibt beim Alten.

## Zuständigkeiten

| Session | Zweig | Gebiete |
|---|---|---|
| K1 | `claude/karten-wald` | `woods`, Anfangsmission (`prolog`), Türen im Wald |
| K2 | `claude/karten-stadt` | `valtheris`, `undercity`, Türen dort |
| K3 | `claude/karten-wasser` | `sanctum`, `mistsea` |
| K4 | `claude/karten-feuer` | `ashlands`, `lightsands`, `morningland` |
| K5 | `claude/karten-hoehe` | `citadel`, `skychain`, `frostcrown` |
| K6 | `claude/karten-zuflucht` | `hub` mit allen Ausbaustufen und Zeiten der Geschichte |

Gemeinsame Dateien (`gen/room.ts`, `gen/layouts.ts`, `environment/*`) nur additiv ändern und im Bericht nennen. Umfassendes sagt der Lead vorher ab. Zweige lösen keine CI aus: tsc und die Tests oben selbst laufen lassen, Endstand am Ende jedes Abschnitts pushen.
