# Paket V6: Aschelande

Zweig `claude/eclipse-v6-aschelande`. 23 Aufträge, 23 eigene Abschnitte.

## 1. Entwurf
Reihenfolge wie im Spiel. „Rand“ ist das, was man hinter dem Weg sieht; er trennt die Karten auf den ersten Blick am stärksten.

| Auftrag | Ort | Umriss | Rand und Wahrzeichen | Abläufe | Höhepunkt |
|---|---|---|---|---|---|
| ash_couriers | Zollstraße | Haken: lange Straße, dann durchs Tor | Festungsmauer beidseits; Zolltor mit Kran und Schlagbäumen | sleepers, ally, winch | Das große Zolltor geht vor euch auf |
| ash_sled | Garten und Haus von Karhaz | offenes Hufeisen um den Hof | Hausruinen; Allee erstarrter Diener, Rodelhang | clues, runner, falling | Der Schlitten steht wieder oben auf Linns Rodelhang |
| ash_smith | Kettenschmiede | Treppe aus drei eckigen Hallen | Mauern, Gusskanäle; Fallhämmer, Große Esse | lure, levers, duel | Er taucht seine Waffe in die Große Esse, bis sie glüht |
| ash_links | Ende der Sonnenkette | Kette aus Ringen über dem Abgrund | Abgrund; riesige Kettenglieder | winch, quench, falling | Die Kette reißt und wird Glied für Glied dunkel, während ihr lauft |
| ash_fires | Feuerring | Sichel um einen Lavasee | Lava innen, Fels außen; drei Hochöfen | levers, quench, duel | Mit jedem Feuer erlischt ein Drittel des Rings |
| ash_karhaz | Damm zum Krater | gerade Prachtstraße auf den Krater zu | Lavasee; Statuen, drei Tore, Feste | Boss | Bilder an drei Toren erzählen, wie er die Sonne ankettete |
| ash_wells | Brunnenstraße | Straße mit rechten Knicken | Häuser, von denen nur Dächer aus der Asche ragen | clues, winch, nest | Wasser schießt hoch und füllt die alte Rinne |
| ash_glass | Glasschlucht | enger Blitz | schwarzer Fels voller Obsidian | sleepers, falling, runner | Die große Glaswand zerspringt und trifft die letzte Welle |
| ash_signal | Feuerfelsen | Bogen auf eine Felsnase | Abgrund an drei Seiten; Meiler, Feuerschale | sleepers, runner, guard | Während der letzten Wellen kommt die Familie den Hang herauf |
| ash_pay | Erzbahn | schnurgerade Schräge | Halden, Viadukt über den Abgrund; Gleise und Loren | levers, lure, ore_cart | Eine volle Lore durchbricht die Sperre |
| ash_glaziers | Glasbläserdorf | Traube um einen runden Platz | Hütten; Kuppelofen, bunte Glaskugeln | ally, clues, lure | Der Ofen wird geöffnet, alle Kugeln leuchten |
| ash_siblings | Bauernhof | Felder in Kehren wie gepflügt | Zäune, verkohlter Obstgarten; Schornstein | sleepers, runner, nest | Rauch aus dem alten Schornstein zeigt den Heimweg |
| ash_blessing | Urnenberg | drei lange Terrassen übereinander | Fels; Treppen, Urnenreihen, Kapelle | sleepers, clues, ally | Die Kerzen am Weg zur Kapelle gehen an |
| ash_dark | Ascheschlund | enger, langer Ring | langer Riss in der Mitte | nest, falling, duel | Mit jedem geschlossenen Riss wird es im Schlund heller |
| ash_arsenal | Kaserne | U aus geraden Höfen | hohe Mauern; Exerzierplatz, Banner | levers, duel, nest | Die letzten Soldaten kommen ohne Schwerter |
| ash_vents | Ascheschlote | Blasen aus runden Kratern | Schlote, Schlucht vor dem Ende | falling, lure, bridge | Der letzte Schlot fällt über die Schlucht und wird zur Brücke |
| ash_urns | Urnenhöhle | gewundene Höhle | nur Fels; Knochenaltäre, Kerzen | clues, nest, ally | Die Seelen fliegen als Lichter voraus |
| ash_tusk | Knochenschlucht | breite Wellen | Fels; Rippen, zerschlagene Karren | falling, bridge, lure | Rostzahn rennt eine Mauer ein und öffnet den Weg |
| ash_caller | Glutinseln | Inseln mit Trittsteinen | nur Lava; Rauchaltäre | clues, falling, duel | Drei Rufer im Rauch, zwei platzen beim ersten Treffer |
| ash_giant | Tagebau | eckige Schnecke in die Tiefe | Stufen aus Fels; Kräne, Loren | ore_cart, falling, duel | Er zerbricht, und aus ihm fällt Erz |
| ash_hammer | Gasse der Meister | eckiger Mäander | Stadtmauern dicht an dicht; Werkhöfe | clues, levers, guard | Der gefundene Hammer klingt auf dem Amboss, alle Gegner taumeln |
| cit_beast | Gerippe des Urtiers | gerades Rückgrat | Asche und Fels; Rippen, Schädel als Tor | sleepers, lure, duel | Der letzte Kampf findet im Schädel statt |
| cit_coal | Kohlehalden | Haken mit Knick zurück | schwarze Halden; Kohleturm | falling, runner, lure | Der Kohleturm kippt seine Ladung auf die letzte Welle |

Eigene Abläufe des Gebiets: `ore_cart` (volle Lore anstoßen, sie überrollt alles auf dem Gleis) und `quench` (Glühendes erst abschrecken, dann zerschlagen).

**Auf Ähnlichkeit geprüft.** Drei Paare lagen im ersten Entwurf zu nah beieinander und sind geändert:
- Krater und Feuerring waren beide Bögen um Lava. Der Krater ist jetzt eine gerade Straße.
- Feuerfelsen und Tagebau waren beide Schnecken. Der Feuerfelsen ist jetzt eine Felsnase über dem Abgrund.
- Glasschlucht und Urnenberg sind beide Zickzack. Die Schlucht ist eng und spitz, der Berg hat lange, breite Terrassen mit Treppen.

In keiner Auftragsart kommt dieselbe Folge von Abläufen zweimal vor.

## 2. Ergebnis
Alle 23 Aufträge spielen auf ihrem eigenen Abschnitt.

![Kartenbogen](missionen-v6-karten.jpg)
![Im Spiel, quer](missionen-v6-spiel.jpg)
![Im Spiel, hoch](missionen-v6-hoch.jpg)

- **Grundrisse:** `gen/sections/ashlands.ts`. Fußwege auf den fertigen Karten 134 bis 232 m, 5 bis 8 Räume, kein Stück Hauptweg doppelt.
- **Gelände und Räume:** `gen/regions/ashlands_kit.ts` (Bausatz) und `ashlands_look1.ts` bis `look3.ts`. Jeder Raum hat einen eigenen Namen und Aufbau, keiner kommt zweimal vor.
- **13 neue Requisiten** in `render/props/ashworks.ts`: Gleis, Lore, Kran, Schlot, Kuppelofen, Glaskugeln, Kohlehalde, Schlagbaum, verschüttetes Dach, Sonnenkettenglied, Schwanzhammer, Riesenschädel, Feuerschale.
- **Zwei eigene Abläufe:** `ore_cart` und `quench` in `data/quests/beats`.
- **Höhepunkte:** `data/quests/moments/ashlands.ts`.
- **Texte:** Warum, Ziel, Meldungen und Schluss sagen, was man auf der neuen Karte tut.

## 3. Geprüft
- Messlatte `tests/missions.shape.test.ts`: alle Abschnitte bestehen. Im eigenen Gebiet lag die größte Deckung zweier Umrisse im Entwurf bei 49 %, erlaubt sind weniger als 60 %.
- `tests/ash.missions.test.ts` (neu): eigene Bausteine, eindeutige Raumnamen, beide Abläufe, ein Höhepunkt je Auftrag.
- Bilder: alle 23 Karten von oben, je drei bis vier Räume aus der Spielkamera, sechs Aufträge im echten Spiel (vier quer, zwei hoch). Zeichenlast in diesen Ansichten höchstens 49 Aufrufe und 103.000 Dreiecke.
- Bot: Jeder Auftrag wurde im Lauf der Arbeit mindestens einmal gewonnen. Ein letzter Durchgang mit einem Startwert (Wächter) endete mit 15 Siegen und 8 Niederlagen, alle im Kampf, keiner blieb stecken.

| Vergleich, gleicher Bot | alter Schauplatz | neue Karte mit Abläufen |
|---|---|---|
| ash_giant, Startwerte 4–9 | 5 von 6 | 6 von 6 |
| ash_caller, Startwerte 4–9 | 4 von 6 | 4 von 6 |
| ash_hammer, Startwerte 1–4 | 2 von 4 | 2 von 4 |
| ash_karhaz, Startwerte 1–4 | 2 von 4 | 3 von 4 |
| ash_dark, Startwerte 4–7 | 0 von 4 | 3 von 4 |

Die Zahlen sind klein und sagen nur, dass nichts deutlich schwerer geworden ist. In fünf Aufträgen (giant, caller, dark, hammer, fires) ist dafür ein Kampfraum zum Rastplatz geworden.

## 4. Offen
- **Spielzeit:** Mit Menschen nicht gemessen. V9 hat alle 23 Aufträge mit dem Bot je zweimal gespielt und umgerechnet: 6,0 bis 13,2 Minuten, 44 von 46 Läufen gewonnen (Tabelle in `missionen-v9.md`). In den Einzelläufen über dem Ziel: signal, dark, urns, pay, blessing, glass, hammer. Darunter: smith, karhaz, caller.
- **Zu mehreren:** Zu zweit hat der Bot acht Aufträge gespielt (couriers, pay, links, fires, vents, giant, signal, urns) und alle gewonnen. Zu dritt und zu viert ist nichts gelaufen.
- **Umzug:** Von einem Höhepunkt zieht nichts mit; er beginnt auf dem Server neu. Ausgang und Lohn hängen nicht davon ab.
- **Bewusste Überschneidungen:** Loren auf Gleisen, sich kreuzende Gleise in ash_pay.

**Gemeinsamer Stand:** V9 enthält jetzt alle Pakete samt der neuesten Fassung von V8 und ist hier eingemischt. Alle Testdateien, die im letzten Lauf der CI rot waren (darunter `render.ahead`, `laden`, `stages.carry`, `world.colliders`), sind auf diesem Stand lokal grün.

## 5. Änderungen außerhalb des eigenen Gebiets
- `generator.ts`, `regions/types.ts`: Ein Gebiet kann je Abschnitt eine eigene Fassung mitbringen (`sections`).
- `quests/moments.ts`: Feld `always`, läuft auch nach dem Erfolg weiter.
- `quests/beatmap.ts` (V2): Das letzte Stück der Bodenspur setzte seinen Bezugspunkt mitten ins Ziel und galt darum als unerreichbar. Jetzt liegt er davor.
- `quests/map.ts`, `quests/dress.ts`: Größe und Umgebung der neuen Zielobjekte.
