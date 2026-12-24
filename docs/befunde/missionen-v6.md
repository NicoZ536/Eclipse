# Paket V6: Aschelande

Zweig `claude/eclipse-v6-aschelande`. 23 Aufträge, 23 eigene Abschnitte.

## 1. Entwurf
Reihenfolge wie im Spiel. „Rand“ ist das, was man hinter dem Weg sieht; er trennt die Karten auf den ersten Blick am stärksten.

| Auftrag | Ort | Umriss | Rand und Wahrzeichen | Abläufe | Höhepunkt |
|---|---|---|---|---|---|
| ash_couriers | Zollstraße | Haken: lange Straße, dann durchs Tor | Festungsmauer beidseits; Zolltor mit Kran und Schlagbäumen | sleepers, winch, ally | Das große Zolltor geht vor euch auf |
| ash_sled | Garten und Haus von Karhaz | offenes Hufeisen um den Hof | Hausruinen; Allee erstarrter Diener, Rodelhang | clues, runner, falling | Der Schlitten steht wieder oben auf Linns Rodelhang |
| ash_smith | Kettenschmiede | Treppe aus drei eckigen Hallen | Mauern, Gusskanäle; Fallhämmer, Große Esse | lure, levers, duel | Er taucht seine Waffe in die Große Esse, bis sie glüht |
| ash_links | Ende der Sonnenkette | Kette aus Ringen über dem Abgrund | Abgrund; riesige Kettenglieder | winch, quench, falling | Die Kette reißt und wird Glied für Glied dunkel, während ihr lauft |
| ash_fires | Feuerring | Sichel um einen Lavasee | Lava innen, Fels außen; drei Hochöfen | levers, quench, duel | Mit jedem Feuer erlischt ein Drittel des Rings |
| ash_karhaz | Damm zum Krater | gerade Prachtstraße auf den Krater zu | Lavasee; Statuen, drei Tore, Feste | Boss | Vier Bilder am Damm zeigen, wie er die Sonne ankettete |
| ash_wells | Brunnenstraße | Straße mit rechten Knicken | Häuser, von denen nur Dächer aus der Asche ragen | clues, winch, nest | Wasser schießt hoch und füllt die alte Rinne |
| ash_glass | Glasschlucht | enger Blitz | schwarzer Fels voller Obsidian | sleepers, falling, runner | Die große Glaswand zerspringt |
| ash_signal | Feuerfelsen | Bogen auf eine Felsnase | Abgrund an drei Seiten; Meiler, Feuerschale | sleepers, runner, guard | Laternen kommen den Hang herauf: die Familie mit Hund |
| ash_pay | Erzbahn | schnurgerade Schräge | Halden, Viadukt über den Abgrund; Gleise und Loren | levers, ore_cart, lure | Eine volle Lore durchbricht die Sperre |
| ash_glaziers | Glasbläserdorf | Traube um einen runden Platz | Hütten; Kuppelofen, bunte Glaskugeln | ally, clues, lure | Der Ofen wird geöffnet, alle Kugeln leuchten |
| ash_siblings | Bauernhof | Felder in Kehren wie gepflügt | Zäune, verkohlter Obstgarten; Schornstein | sleepers, runner, nest | Rauch aus dem alten Schornstein zeigt den Heimweg |
| ash_blessing | Urnenberg | drei lange Terrassen übereinander | Fels; Treppen, Urnenreihen, Kapelle | sleepers, clues, ally | Die Kerzen am ganzen Berg gehen an |
| ash_dark | Ascheschlund | enger Ring | großes Loch in der Mitte | nest, falling, duel | Der Schlund schließt sich mit jedem Riss ein Stück |
| ash_arsenal | Kaserne | U aus geraden Höfen | hohe Mauern; Exerzierplatz, Banner | levers, duel, nest | Die letzten Soldaten kommen ohne Schwerter |
| ash_vents | Ascheschlote | Blasen aus runden Kratern | Schlote, Schlucht vor dem Ende | falling, lure, bridge | Der letzte Schlot fällt über die Schlucht und wird zur Brücke |
| ash_urns | Urnenhöhle | gewundene Höhle | nur Fels; Knochenaltäre, Kerzen | clues, nest, ally | Die Seelen fliegen als Lichter voraus |
| ash_tusk | Knochenschlucht | breite Wellen | Fels; Rippen, zerschlagene Karren | falling, lure, bridge | Rostzahn rennt eine Mauer ein und öffnet den Weg |
| ash_caller | Glutinseln | Inseln mit Trittsteinen | nur Lava; Rauchaltäre | nest, clues, duel | Drei Rufer im Rauch, nur einer wirft einen Schatten |
| ash_giant | Tagebau | eckige Schnecke in die Tiefe | Stufen aus Fels; Kräne, Loren | ore_cart, falling, duel | Er zerbricht, und aus ihm fällt Erz |
| ash_hammer | Gasse der Meister | eckiger Mäander | Stadtmauern dicht an dicht; Werkhöfe | clues, levers, guard | Der Hammer steckt im Amboss und klingt beim Herausziehen |
| cit_beast | Gerippe des Urtiers | gerades Rückgrat | Asche und Fels; Rippen, Schädel als Tor | sleepers, lure, duel | Der letzte Kampf findet im Schädel statt |
| cit_coal | Kohlehalden | Haken mit Knick zurück | schwarze Halden; Kohleturm | falling, runner, lure | Der Kohleturm kippt und begräbt die Angreifer |

Eigene Abläufe des Gebiets: `ore_cart` (volle Lore anstoßen, sie überrollt alles auf dem Gleis) und `quench` (Glühendes erst abschrecken, dann zerschlagen).

**Auf Ähnlichkeit geprüft.** Drei Paare lagen im ersten Entwurf zu nah beieinander und sind geändert:
- Krater und Feuerring waren beide Bögen um Lava. Der Krater ist jetzt eine gerade Straße.
- Feuerfelsen und Tagebau waren beide Schnecken. Der Feuerfelsen ist jetzt eine Felsnase über dem Abgrund.
- Glasschlucht und Urnenberg sind beide Zickzack. Die Schlucht ist eng und spitz, der Berg hat lange, breite Terrassen mit Treppen.

In keiner Auftragsart kommt dieselbe Folge von Abläufen zweimal vor.
