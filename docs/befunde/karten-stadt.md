# Karten der Stadt: Valtheris und Unterstadt (K2)

Auftrag: `karten-auftrag.md`. Zweig `claude/karten-stadt`.

## Was vorher störte

In der echten Spielansicht (852×393) sieht man vom Raum rund 14 m nach links und rechts, aber nur 10 m nach hinten und 7 m nach vorn. Die Wahrzeichen standen 13 bis 17 m hinter der Mitte in der Ecke und waren nie im Bild. Übrig blieb eine leere, zufällig gefleckte Bodenfläche. Gras, Erde und Straße hatten in Valtheris fast denselben Beigeton.

## Entscheidungen

| Entscheidung | Grund |
|---|---|
| Rückwand steht quer zur Kamera (`facing`), rund 7 bis 10 m hinter der Mitte | Das Wahrzeichen steht davor im Bild und blickt den Spieler an |
| Wahrzeichen (`*`) werden zuerst gesetzt und nie verworfen; sie weichen Wegen zur Seite aus | Vorher entfielen große Stücke still, wenn ein Ziel oder ein Weg im Weg lag |
| Jeder Raum hat ein eigenes Bodenbild (Teppich, Ring, Straße, Becken, Loch) | Der Boden zeigt, was der Ort ist und wo es weitergeht |
| Deckung auf halber Strecke, vorn nur Niedriges | Kämpfe bekommen Ecken, die Mitte (Radius 4 m und mehr) bleibt frei |
| Bodenfarben in Valtheris getrennt: Gras und Moos salbeigrün, Erde umbra, Asche kühl | Wege heben sich ab, die Führung braucht keinen Pfeil |
| Bögen, Tücher und Laternen über den Wegen (`worldProps`, `along`) | Jeder Gang hat etwas, durch das man hindurchgeht |
| Raumnamen, Kennungen, Ziele und Grundrisse der Wege bleiben | Spielstände, Texte und Laufzeiten bleiben gültig |

## Werkzeug

`gen/regions/valtheris_plan.ts` und `valtheris_draw.ts`: Raumformen (`facing`, `plus`, `at`), Boden und Gelände (`rect`, `disc`, `ring`, `line`, `check`, mit `#` als Füllung) und Requisiten (`row`, `paar`, `*` Wahrzeichen, `^` über dem Weg, `~` ohne Körper). Die Unterstadt nutzt dieselbe Sprache über `spot` in `undercity_kit.ts`.

Gemeinsame Dateien, nur ergänzt: `gen/room.ts` (`LANDMARKS`: Wahrzeichen bleiben stehen), `render/environment/theme.ts` (nur die Farben von `valtheris`).

## Erste Karte: Marktplatz (`valtheris_market`)

| Raum | Ort | Wahrzeichen | Kampf |
|---|---|---|---|
| S Hof der Lastträger | Lieferhof mit halb beladenem Karren | Lagerhaus | Start, kein Kampf |
| A Hof des Glasbläsers | Glühender Ofen, Ware kühlt links und rechts ab | Glasofen | Kristalle und Tische als Deckung |
| B Marktgasse der Tuchmacher | Kreuzung zwischen Ständen, Tuch über der Gasse | Brunnen in der Mitte | Man kämpft um den Brunnen herum |
| C Goldschmiedehof | Sauberer Plattenhof mit versenktem Schatz | Zahnradwerk | Kurbel halten, offene Mitte |
| D Fischhalle | Bänke am überlaufenen Becken | Becken mit Fischgestellen | Ruhiger Nebenraum mit Truhe |
| E Der Marktplatz | Stände im Ring um den Portalstein | Glockenturm | Wellen aus vier Gassen, Stände brechen die Linien |

Vorher links, nachher rechts:

![Marktplatz vorher und nachher](karten-stadt-markt.jpg)

## Alle Karten

58 Auftragskarten sind neu gezeichnet: 42 Karten in der Stadt, 14 Keller und die beiden Jagden (Torwache, Theater). Jeder Raum mit Wahrzeichen und Ort: [karten-stadt-raeume.md](karten-stadt-raeume.md). Oben vorher, unten nachher, jeweils in Laufrichtung:

- [Valtheris, erster Teil](karten-stadt-geschichte.jpg) und [zweiter Teil](karten-stadt-auftraege.jpg)
- [Rückwege, Türen und Jagden in Valtheris](karten-stadt-gaeste.jpg)
- [Unterstadt](karten-stadt-keller.jpg)

### Bewusst nicht neu gebaut

| Ort | Warum |
|---|---|
| Orte hinter den Türen (Archiv, Glockenturm) | Schon eigens gebaut; Regel und Einrichtung hängen an festen Punkten (`data/doors/layout.ts`) |
| Königshof, Osrics Ratssaal, Gasse der Vermauerten Türen, Sternwarte | Fertige Kampfplätze mit eigenem Bodenbild |
| Freie Expeditionen beider Gebiete | Räume sind schon dicht und verschieden; in Valtheris helfen ihnen die getrennten Bodenfarben |

Die Räume vor den beiden Türen haben Boden, Säulen und Schreibzeug bekommen. Die hintere Wand bleibt frei, dort steht die Tür.

### Nach der Durchsicht geändert

- Fast alle Kellereingänge hatten denselben Moosfleck in der Mitte. Jetzt hat jeder einen eigenen Boden.
- Brunnen der Kinder und Brunnen der Soldaten sahen gleich aus. Bei den Soldaten steht nun ein Obelisk im langen Becken.
- Die Grüfte der beiden Ritter sahen gleich aus. Die zweite steht unter Wasser.
- Eintönige Böden aufgeteilt: Hof der Fahnen, Bastion der Hauptfrau, Große Esse, Brückenmarkt, Vorhalle des Palasts.

- **Einschnitte im Raum:** 17 weitere Räume haben jetzt eine Grube, einen eingestürzten Boden oder ein Becken neben der Kampfmitte. Beispiele: Magazin am Bücheraufzug, Hof der Steinmetze, Hof der Neuzugänge, Gebeinhaus, Fallgitter, Halle ohne Dach, Höhle des Balkendiebs, Halle unter dem Geläut. In vier Räumen führt der Laufweg durch die Stelle, dort blieb es beim Boden.

## Spielroboter

Vorher gegen nachher, gleiche Kartennummern, in Menschenminuten umgerechnet.

| Messung | Vorher | Nachher |
|---|---|---|
| Zu viert, alle 58 Karten je einmal, Mittel | 10,7 min | 10,6 min |
| Zu viert, verlorene Läufe davon | 2 (`doors_archive`, `cellar_hatches`) | 3 (dieselben und `hunt_drummer`) |
| `doors_archive` zu viert, 7 Läufe | 2 Siege | 3 Siege |
| `cellar_hatches` zu viert, 7 Läufe | 5 Siege | 5 Siege |
| `hunt_drummer` zu viert, 60 Läufe | 44 Siege | 40 Siege |
| `hunt_shield` allein | 15,6 min (6 Läufe) | 17,3 min (6 Läufe) |
| 7 Keller allein, je 3 Läufe | alle gewonnen | 20 von 21 gewonnen |

- **`hunt_drummer`:** Der erste Verdacht (6 von 9 gegen 11 von 13) hat sich mit 60 Startwerten nicht bestätigt. Dauer (12,6 gegen 12,8 min) und Stürze (3,4 gegen 3,1) liegen dicht beieinander, verloren wird auf beiden Ständen meist auf der Bühne. Die Karte bleibt.
- **`hunt_shield`:** Die Kämpfe je Raum dauern ähnlich lang. Der Roboter kämpft die Mauerstraße jetzt häufiger aus, statt an ihr vorbeizulaufen.
- **`doors_archive`** geht zu viert auch auf dem alten Stand meist verloren. Das liegt nicht an der Karte und gehört in die Balance.
- Die Tabelle stammt von kurz vor dem letzten Feinschliff. Die 17 Karten mit neuen Einschnitten liefen danach noch einmal: zu viert alle 17 gewonnen, allein 16 von 17. Verloren ging `cellar_hinges`; 6 weitere Läufe allein ergaben 6 Siege.
- `hunt_shield` im Endstand, je 3 Läufe: allein 17,3 min, zu viert 14,0 min, alle gewonnen.

## Leistung

Auf `high` am Handy 20 bis 44 Zeichenaufrufe und 67.000 bis 209.000 Dreiecke je Raum, Grenze 150 und 250.000.

## Für den Lead: Dateigröße

`tests/laden.test.ts` erlaubt dem Requisiten-Helfer (`props.worker`) 730 kB. Er enthält den ganzen Kartengenerator, also auch die Zeichnungen aller sechs Karten-Sessions. Dieser Zweig steht mit der eingemischten Fassung bei **729,9 kB** (Kartenhelfer rund 424 von 430). Gespart habe ich schon: Wegbegleiter in einen Baustein (`trail`), kaum sichtbare Kleinteile am vorderen Rand gestrichen.

**Stand nach dem Einmischen von d4042dc6: 730,7 kB, also 0,7 kB über der Grenze.** Der Lead weiß Bescheid; das Nachladen je Gebiet entsteht auf `claude/karten-nachladen`. Bis dahin schlägt `laden.test.ts` auf diesem Zweig an dieser einen Stelle fehl. Die Grenze habe ich nicht verändert.

## Wünsche nach neuen Wahrzeichen

| Wahrzeichen | Wofür | Beschreibung |
|---|---|---|
| Druckerpresse | Druckerei (`valtheris_printers`) | Mannshohe Spindelpresse aus Holz mit Hebel, ein halb gezogener Bogen liegt noch darin |
| Bühnenportal | Theater, `hunt_drummer` | Bogen mit gerafftem, zerschlissenem Vorhang, etwa 6 m breit |
| Richterstuhl | Gericht (`valtheris_court`) | Erhöhtes Pult mit drei hohen Lehnen, die mittlere ist gespalten |
| Trommelkreis | Tjarks Probenraum | Große Kesselpauke auf Gestell, zwei kleinere davor |
| Weinpresse | Weinhof (`valtheris_wine`) | Korbpresse mit Holzschraube und Auffangbecken |
| Fallgitter | Torwache, Tor (`valtheris_gate`) | Halb herabgelassenes Gitter im Mauerrahmen, eine Kette gerissen |
| Taubenturm | `doors_belfry` | Schlanker Turm mit Einfluglöchern und Holzleiter |

