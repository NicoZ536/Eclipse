# Karten am Wasser: Versunkenes Heiligtum und Nebelmeer (K3)

Zweig `claude/karten-wasser`. Auftrag: `karten-auftrag.md`. Maßstab ist die Spielansicht auf dem iPhone quer (852 × 393).

## Was vorher auffiel (alle 48 Auftragskarten, jeder Raum in Spielansicht)
1. Die Räume waren gut gedacht, aber am Rand eingerichtet: Bei 12–17 m Halbmesser zeigt das Handy nur 13 m zur Seite, 9 m nach hinten und 7 m nach vorn. Zu sehen war vor allem leeres Pflaster.
2. Kanten am Wasser waren ausgefranst: Der Boden verwirft jede Grenze um bis zu 1,3 m. Für Sand ist das richtig, für Kai, Steg und Deck falsch.
3. Fast alles Wasser im Raum war flach und begehbar. Es gab keine Tiefe, keine Engstelle und keinen Damm.
4. Im Nebelmeer zog sich die Platte der Flut als goldene Zickzacklinie durchs offene Wasser.

## Gemeinsame Mittel (nur `sanctum` und `mistsea`, sonst bleibt alles gleich)
| Was | Wo |
|---|---|
| Kaimauer am tiefen Wasser, Deckbalken mit Pfählen an Holz, flache Schwelle um Becken im Pflaster, Randbohle an Holz auf Land | neu: `render/environment/borders/quay.ts`, eingehängt in `borders.ts`, `borders/water.ts` |
| Wasserlinie und Holzkante ohne Verwerfung | `render/environment/ground.ts` (`builtEdges`, `crisp`) |
| Rand der Flutplatte taucht unter | `render/environment/liquids.ts` (`tideSheet`) |
| Bildmaße, gemauerte Becken, Moos in Fugen | `gen/regions/sanctum_own.ts` (`view`, `pane`, `basin`, `mossy`) |

Alle Stücke liegen auf der Linie, an der man ohnehin anstößt; die Schwellen im Raum sind höchstens 8 cm hoch. Keine neuen Materialien.

## Fertige Karten

### `sanctum_sluices` Auf der Schleusentreppe
Vom Hafenbecken Kammer um Kammer den Hang hinauf, immer geradeaus im Bild; zwischen den Kammern Bögen mit Ketten.
| Raum | Der Ort in einem Satz | Kampf |
|---|---|---|
| Unterwasser der Schleuse | Alter Hafen mit zwei Becken, Kahn und Lastkran | Start, ruhig |
| Vorbecken | Links das volle Becken, rechts ein zerbrochener Kahn im Flachen | Damm in der Mitte |
| Erste Kammer | Zwei Wasserräder drehen sich in ihren Becken und heben das Tor | Ziel zwischen Becken und Wand |
| Wehr der Fischer | Vier Becken, dazwischen nur Bretter | Kreuz aus Stegen, kein Ausweichen zur Seite |
| Zweite Kammer | Überflutete Säulen und die Pegelsäule | Flut im Takt, Podeste |
| Oberes Wehr | Rast am Becken mit Zelt und Geländer | Lager |
| Großes Schleusentor | Zwei Riesenräder in ihren Becken, dahinter Ketten | breite Bühne, die Welle kommt von hinten |
| Hütte des Wärters | Pfahlhaus mit eigenem Anleger | Schatz |

![Schleusentreppe vorher und nachher](karten-wasser-schleusen.jpg)

Bot allein, vorher → nachher (Startwerte 1 und 2): 7,4 → 6,9 min und 4,7 → 4,3 min; längste Strecke ohne Ereignis 66 → 33 m und 54 → 46 m. Je Spielansicht 27–35 Zeichenaufrufe und höchstens 171.000 Dreiecke (vorher 26–32 und 140.000).

## Prüfungen der Etappe 1
`tsc`, `world.overlap` samt `quests.a–c`, `world.colliders`, `world.paths`, `world.ways`, `world.boxes`, `world.same`, `world.sea`, `world.generator`, `world.quests`, `world.quests.dress`, `core.exact`, `render.environment`, `render.visible`, `laden`, `missions.shape`, `missions.sanctum`, `chapter.sea.legs`: grün. `karten-gleich.mjs --start 7`: 314 Karten, 0 verschieden.

## Entscheidungen
- Tiefes Wasser in Kampfräumen weicht den Laufwegen und der Mitte immer aus (`block` achtet auf die Wege), Wege werden also nicht länger.
- Die Kanten gelten vorerst nur in meinen Gebieten. Schalter: `BUILT` in `borders/quay.ts`; andere Gebiete mit Kais oder Stegen können sich dort eintragen.

## Wünsche und Hinweise an den Lead
- **Größengrenzen:** `worldParts` stand vor meiner Arbeit bei 378,1 von 380 kB, der Kartenhelfer bei 412,3 von 430 kB. Sechs Sessions teilen sich also 18 kB. Vorschlag: GLSL-Kommentare beim Bauen entfernen und im Helfer weglassen, was Karten nicht brauchen.
- **Wahrzeichen (nicht erzeugt):** ein echtes Schleusentor (zwei hohe Flügel aus Holz und Eisen in Steinpfosten, 8 m breit), bisher aus Rädern und Kettenpfeilern gebaut.
