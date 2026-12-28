# Objekte O4: Gebäude, Heimatbasis, Morgenland, Innenräume

Zweig `claude/objekte-gebaeude`. Auftrag: `docs/befunde/objekte-auftrag.md`.

## Häufigkeit (Mittel je Karte, Startwerte 1 und 2)

`flower_bed` 122, `wheat` 75, `chain_link` 32, `greenhouse_wall` 20, `straw_mat` 22, `fur_rug` 18, `candle_wall` 9, `haystack` und `farmhouse` je 8 bis 9, `garden_bench` und `prop_beam` je 8, `chalk_wall` 7, `cloth_line` 6, `dug_earth` 5 bis 6; alles Übrige unter 5 oder nur in den Orten hinter vereisten Türen. Die sechs Gebäude und der Altar stehen je einmal in der Zuflucht.

## Verbrauch (Obergrenze 1200)

| Nr. | Name | Inhalt | Credits | Ergebnis |
|---|---|---|---|---|
| 1 | `hb_smithy_b_1` | Schmiede, Stufen 2 und 3 (Probe: zwei Stufen je Modell) | 40 | verworfen: zerfiel in Esse, Schuppen und Haus; zusammengesetzt im Spiel klar schlechter als der Bauplan |
| 2 | `set_hb_morgen_a_1` | `haystack/0–2`, `beehive/0–1` (Probe: Satz) | 40 | `beehive/0–1`, `haystack/2` übernommen; `haystack/0–1` bleiben Bauplan |
| 3 | `hb_portal_b_1` | Portal, Stufe 3 (einzelnes Gebäude) | 40 | verworfen: Ring schöner, aber ohne Runen und Zeichnung; der Bauplan wirkt reicher |
| 4 | `set_hb_beet_a_1` | `flower_bed/0–2` | 40 | übernommen |
| 5 | `hb_farm_1` | `farmhouse` | 40 | verworfen: Die Schindeln gehen beim Vereinfachen verloren, von oben sieht man vor allem das Dach |
| 6 | `set_hb_meiler_a_1` | `charcoal_kiln/0–1`, `bellows`, `flour_sacks/0` | 40 | übernommen außer `bellows` (falsche Form) |
| 7 | `set_hb_eisen_a_1` | `chain_link/0`, `drop_hammer/1`, `bell_frame/1`, `millstone/1`, `chain_link/2` | 40 | `bell_frame/1` und `millstone/1` übernommen, der Rest verworfen (Kettenglieder falsch, Amboss verzerrt) |
| 8 | `hb_heilig_b_1` | Heiligtum, Stufe 2 (einzelnes Gebäude) | 40 | Statue in `b_sanctuary/1–3` übernommen, das Bauwerk bleibt Bauplan |
| 9 | `set_hb_garten_a_1` | `garden_bench/0–2`, `sundial/0–1` | 40 | verworfen: Bänke ohne Lehne, Sonnenuhren zu schmal |
| 10 | `set_hb_innen_a_1` | `dug_earth/0–2`, `book_pile/0`, `book_pile/2` | 40 | bestellt |
| 11 | `set_hb_innen_b_1` | `bath_tub/0`, `millstone/0`, `bell_frame/0`, `bellows` | 40 | bestellt |

Summe: 440.

## Bestellungen

- set_hb_innen_a_1.glb = 01a2bd2f-72b6-7637-8599-eb3fb40eb133
- set_hb_innen_b_1.glb = 01a2bd31-776f-7287-92f7-d335c0d6e914

## Erkenntnisse aus den Probesätzen

- Zwei Gebäude in einem Modell zerfallen in Einzelteile. `build` setzt sie nach dem Bauplan zusammen.
- Mauerwerk und Schindeln des Generators verlieren beim Vereinfachen ihre Fugen. Im Spielbild war die Schmiede des Bauplans deutlich klarer. Dasselbe zeigten einzeln erzeugte Gebäude (Portal, Heiligtum, Bauernhaus).
- Am besten wirkt die Mischung: Der Bauplan behält Mauern, Dächer, Feuer und Sinnbild, nur das Plastische kommt aus dem Generator. So steht jetzt im Heiligtum eine richtige Statue. Weitere ganze Gebäude lohnen sich nicht.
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
- Behält eine Requisite feste Teile (`keep` mit Kasten, ohne `what`), backt der Bauplan jetzt ihre Verdeckung mit (`Geo.shaded`), sonst wirkten sie flach.
- Neue Angabe `keep` für Requisiten: Teile des Bauplans bleiben neben dem neuen Modell stehen, ausgewählt nach Leuchten (`"what": "glow"`), Bewegung (`"what": "move"`) oder Kasten (`box`), bei Bedarf mit `shift` verschoben. Damit behalten die Gebäude Feuer, Rauch, Blasebalg, Portalwirbel und das Sinnbild am Eingang an genau derselben Stelle. Größe und Grundfläche misst der Umwandler dann nur am Rest. Dateien: `src/render/imported/keep.ts` (neu), `format.ts`, `src/render/props/imported.ts`, `src/render/props/index.ts`, `tools/modelle/angaben.ts`, `umwandler.ts`, `vorbild.ts`; Test `tests/modelle.bauplan.test.ts`. Modelle ohne `keep` verhalten sich wie bisher.

## Abnahme

Vorschau in Wald, Frostkrone, Aschelande und im eigenen Gebiet; im Spiel neben dem Bauplan: Heiligtum Stufe 3 (Zuflucht), `flower_bed/0–1` und `haystack/2` (Morgenland). Meiler, Kohlehaufen, Säcke, Glocke, Mühlsteine und Bienenkörbe standen auf den geprüften Karten nicht und sind nur in der Vorschau geprüft. In den vereisten Orten tragen Glocke, Mühlsteine und Meiler keinen Schnee mehr.
