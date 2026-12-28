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
