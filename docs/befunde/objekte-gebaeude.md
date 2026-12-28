# Objekte O4: Gebäude, Heimatbasis, Morgenland, Innenräume

Zweig `claude/objekte-gebaeude`. Auftrag: `docs/befunde/objekte-auftrag.md`.

## Häufigkeit (Mittel je Karte, Startwerte 1 und 2)

`flower_bed` 122, `wheat` 75, `chain_link` 32, `greenhouse_wall` 20, `straw_mat` 22, `fur_rug` 18, `candle_wall` 9, `haystack` und `farmhouse` je 8 bis 9, `garden_bench` und `prop_beam` je 8, `chalk_wall` 7, `cloth_line` 6, `dug_earth` 5 bis 6; alles Übrige unter 5 oder nur in den Orten hinter vereisten Türen. Die sechs Gebäude und der Altar stehen je einmal in der Zuflucht.

## Verbrauch (Obergrenze 1200)

| Nr. | Name | Inhalt | Credits | Ergebnis |
|---|---|---|---|---|
| 1 | `hb_smithy_b_1` | Schmiede, Stufen 2 und 3 (Probe: zwei Stufen je Modell) | 40 | verworfen: zerfiel in Esse, Schuppen und Haus; zusammengesetzt im Spiel klar schlechter als der Bauplan |
| 2 | `set_hb_morgen_a_1` | `haystack/0–2`, `beehive/0–1` (Probe: Satz) | 40 | `beehive/0–1`, `haystack/2` übernommen; `haystack/0–1` bleiben Bauplan |
| 3 | `hb_portal_b_1` | Portal, Stufe 3 (einzelnes Gebäude) | 40 | bestellt |
| 4 | `set_hb_beet_a_1` | `flower_bed/0–2` | 40 | bestellt |
| 5 | `hb_farm_1` | `farmhouse` | 40 | bestellt |
| 6 | `set_hb_meiler_a_1` | `charcoal_kiln/0–1`, `bellows`, `flour_sacks/0` | 40 | bestellt |
| 7 | `set_hb_eisen_a_1` | `chain_link/0`, `drop_hammer/1`, `bell_frame/1`, `millstone/1`, `chain_link/2` | 40 | bestellt |
| 8 | `hb_heilig_b_1` | Heiligtum, Stufe 2 (einzelnes Gebäude) | 40 | bestellt |
| 9 | `set_hb_garten_a_1` | `garden_bench/0–2`, `sundial/0–1` | 40 | bestellt |

Summe: 360.

## Bestellungen

- hb_portal_b_1.glb = 01a2bcee-a9d8-7f35-9942-ae410839ac8f
- set_hb_beet_a_1.glb = 01a2bcf1-69fe-76f5-806c-5f2aaa376fe5
- hb_farm_1.glb = 01a2bcf3-16d5-701f-b006-dbc046c14e25
- set_hb_meiler_a_1.glb = 01a2bcf5-3c75-76b3-9849-ee359c0e3aed
- set_hb_eisen_a_1.glb = 01a2bcf7-a4cf-7361-bccb-a38651b1ad96
- hb_heilig_b_1.glb = 01a2bcfb-62cd-7a9f-a249-563009474bd0
- set_hb_garten_a_1.glb = 01a2bcfd-9f75-7e03-86b3-06aba3a36596

## Erkenntnisse aus den Probesätzen

- Zwei Gebäude in einem Modell zerfallen in Einzelteile. `build` setzt sie nach dem Bauplan zusammen.
- Mauerwerk und Schindeln des Generators verlieren beim Vereinfachen ihre Fugen. Im Spielbild war die Schmiede des Bauplans deutlich klarer. Portal, Heiligtum und Bauernhaus entscheiden, ob einzeln erzeugte Gebäude besser abschneiden; sonst bleiben die Gebäude beim Bauplan.
- Baupläne aus Morgenland, Frost, Kellern und Wüste hellen ihre Flächen auf. Ohne die neue Angabe `light` stehen übernommene Modelle dort viel zu dunkel. Das betrifft auch die anderen Sessions.
- `szene.mjs` schaltete nur sechs Gebiete frei und blieb in den übrigen hängen; jetzt sind alle offen.

## Einteilung (30 Erzeugungen zu 40)

Offen nach dieser Bestellung: `greenhouse_wall`, `sun_gate`, `dug_earth`, `cellar_door`, `pelt_rack`, `hearth` mit `cold_forge/0` und `bath_stove/0`, `archive_shelf` mit `lectern` und `book_pile`, `millstone/0` mit `gearwork` und `drop_hammer/0`. Der Rest ist Reserve für Fehlversuche.

Beim Bauplan bleiben voraussichtlich:

- `hall_*`: 2 m breite Wandstücke, die lückenlos aneinanderstoßen, mit einer angebauten Tuschemasse bis zum Bildrand. Naht und Masse müssen genau stimmen.
- `straw_mat`, `fur_rug`, `plinth`, `hammer_pad`, `millstone/2`: flache Bodenstücke, deren Zeichnung das Aussehen macht.
- `chalk_wall`, `candle_wall`: tragen Kreidezeichen und Flammen, die lesbar bleiben müssen.
- `wheat`, `cloth_line`, `bell_rope`, `swing`: dünne Teile, die im Wind schwingen.

## Änderungen an gemeinsamen Dateien

- Neue Angabe `build`: setzt eine Requisite aus Teilen einer oder mehrerer GLB zusammen (`tools/modelle/bausteine.ts`, neu).
- Neue Angabe `light`: `relight` und `soften` des Baukastens für übernommene Modelle (`format.ts`, `build.ts`, `src/render/props/imported.ts`).
- Neue Angabe `keep` für Requisiten: Teile des Bauplans bleiben neben dem neuen Modell stehen, ausgewählt nach Leuchten (`"what": "glow"`), Bewegung (`"what": "move"`) oder Kasten (`box`), bei Bedarf mit `shift` verschoben. Damit behalten die Gebäude Feuer, Rauch, Blasebalg, Portalwirbel und das Sinnbild am Eingang an genau derselben Stelle. Größe und Grundfläche misst der Umwandler dann nur am Rest. Dateien: `src/render/imported/keep.ts` (neu), `format.ts`, `src/render/props/imported.ts`, `src/render/props/index.ts`, `tools/modelle/angaben.ts`, `umwandler.ts`, `vorbild.ts`; Test `tests/modelle.bauplan.test.ts`. Modelle ohne `keep` verhalten sich wie bisher.
