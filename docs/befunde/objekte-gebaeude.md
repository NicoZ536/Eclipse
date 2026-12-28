# Objekte O4: Gebäude, Heimatbasis, Morgenland, Innenräume

Zweig `claude/objekte-gebaeude`. Auftrag: `docs/befunde/objekte-auftrag.md`.

## Häufigkeit (Mittel je Karte, Startwerte 1 und 2)

`flower_bed` 122, `wheat` 75, `chain_link` 32, `greenhouse_wall` 20, `straw_mat` 22, `fur_rug` 18, `candle_wall` 9, `haystack` und `farmhouse` je 8 bis 9, `garden_bench` und `prop_beam` je 8, `chalk_wall` 7, `cloth_line` 6, `dug_earth` 5 bis 6; alles Übrige unter 5 oder nur in den Orten hinter vereisten Türen. Die sechs Gebäude und der Altar stehen je einmal in der Zuflucht.

## Verbrauch (Obergrenze 1200)

| Nr. | Name | Inhalt | Credits | Ergebnis |
|---|---|---|---|---|
| 1 | `hb_smithy_b_1` | Schmiede, Stufen 2 und 3 (Probe: zwei Stufen je Modell) | 40 | verworfen: zerfiel in Esse, Schuppen und Haus; zusammengesetzt im Spiel klar schlechter als der Bauplan |
| 2 | `set_hb_morgen_a_1` | `haystack/0–2`, `beehive/0–1` (Probe: Satz) | 40 | `beehive/0–1`, `haystack/2` übernommen; `haystack/0–1` bleiben Bauplan |

Summe: 80.

## Bestellungen

- hb_smithy_b_1.glb = 01a2bcb9-a5d1-79e5-b1f6-3d1d7e0b4dbd
- set_hb_morgen_a_1.glb = 01a2bcbb-16b7-736a-a585-c95d29ff464b

## Einteilung (30 Erzeugungen zu 40)

Gelingen zwei Ausbaustufen in einem Modell, reichen 12 Erzeugungen für die 24 Gebäudestufen. Danach: `farmhouse`, `flower_bed`, `greenhouse_wall`, `garden_bench`, `sun_gate` mit `sundial`, `dug_earth`, `cellar_door`, `pelt_rack`, `hearth` mit `cold_forge/0` und `bath_stove/0`, `charcoal_kiln` mit `bellows` und `flour_sacks`, `archive_shelf` mit `lectern` und `book_pile`, `millstone` mit `gearwork` und `drop_hammer`, `chain_link`, `bell_frame`. Der Rest ist Reserve für Fehlversuche.

Beim Bauplan bleiben voraussichtlich:

- `hall_*`: 2 m breite Wandstücke, die lückenlos aneinanderstoßen, mit einer angebauten Tuschemasse bis zum Bildrand. Naht und Masse müssen genau stimmen.
- `straw_mat`, `fur_rug`, `plinth`, `hammer_pad`, `millstone/2`: flache Bodenstücke, deren Zeichnung das Aussehen macht.
- `chalk_wall`, `candle_wall`: tragen Kreidezeichen und Flammen, die lesbar bleiben müssen.
- `wheat`, `cloth_line`, `bell_rope`, `swing`: dünne Teile, die im Wind schwingen.

## Änderungen an gemeinsamen Dateien

- Neue Angabe `keep` für Requisiten: Teile des Bauplans bleiben neben dem neuen Modell stehen, ausgewählt nach Leuchten (`"what": "glow"`), Bewegung (`"what": "move"`) oder Kasten (`box`), bei Bedarf mit `shift` verschoben. Damit behalten die Gebäude Feuer, Rauch, Blasebalg, Portalwirbel und das Sinnbild am Eingang an genau derselben Stelle. Größe und Grundfläche misst der Umwandler dann nur am Rest. Dateien: `src/render/imported/keep.ts` (neu), `format.ts`, `src/render/props/imported.ts`, `src/render/props/index.ts`, `tools/modelle/angaben.ts`, `umwandler.ts`, `vorbild.ts`; Test `tests/modelle.bauplan.test.ts`. Modelle ohne `keep` verhalten sich wie bisher.
