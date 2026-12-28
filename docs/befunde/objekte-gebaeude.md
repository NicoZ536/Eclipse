# Objekte O4: Gebäude, Heimatbasis, Morgenland, Innenräume

Zweig `claude/objekte-gebaeude`. Auftrag: `docs/befunde/objekte-auftrag.md`.

## Häufigkeit (Mittel je Karte, Startwerte 1 und 2)

`flower_bed` 122, `wheat` 75, `chain_link` 32, `greenhouse_wall` 20, `straw_mat` 22, `fur_rug` 18, `candle_wall` 9, `haystack` und `farmhouse` je 8 bis 9, `garden_bench` und `prop_beam` je 8, `chalk_wall` 7, `cloth_line` 6, `dug_earth` 5 bis 6; alles Übrige unter 5 oder nur in den Orten hinter vereisten Türen. Die sechs Gebäude und der Altar stehen je einmal in der Zuflucht.

## Verbrauch (Obergrenze 1200)

| Nr. | Name | Inhalt | Credits | Ergebnis |
|---|---|---|---|---|
| 1 | `hb_smithy_b_1` | Schmiede, Stufen 2 und 3 (Probe: zwei Stufen je Modell) | 40 | verworfen: zerfiel in Esse, Schuppen und Haus; zusammengesetzt im Spiel klar schlechter als der Bauplan |
| 2 | `set_hb_morgen_a_1` | `haystack/0–2`, `beehive/0–1` (Probe: Satz) | 40 | `beehive/0–1` übernommen; `haystack/0–2` bleiben Bauplan |
| 3 | `hb_portal_b_1` | Portal, Stufe 3 (einzelnes Gebäude) | 40 | verworfen: Ring schöner, aber ohne Runen und Zeichnung; der Bauplan wirkt reicher |
| 4 | `set_hb_beet_a_1` | `flower_bed/0–2` | 40 | übernommen |
| 5 | `hb_farm_1` | `farmhouse` | 40 | verworfen: Die Schindeln gehen beim Vereinfachen verloren, von oben sieht man vor allem das Dach |
| 6 | `set_hb_meiler_a_1` | `charcoal_kiln/0–1`, `bellows`, `flour_sacks/0` | 40 | `charcoal_kiln/0–1` übernommen; `flour_sacks/0` und `bellows` bleiben Bauplan |
| 7 | `set_hb_eisen_a_1` | `chain_link/0`, `drop_hammer/1`, `bell_frame/1`, `millstone/1`, `chain_link/2` | 40 | `bell_frame/1` übernommen; Mühlsteine, Kettenglieder und Amboss bleiben Bauplan |
| 8 | `hb_heilig_b_1` | Heiligtum, Stufe 2 (einzelnes Gebäude) | 40 | verworfen, auch die einzelne Statue (siehe Spielvergleich) |
| 9 | `set_hb_garten_a_1` | `garden_bench/0–2`, `sundial/0–1` | 40 | verworfen: Bänke ohne Lehne, Sonnenuhren zu schmal |
| 10 | `set_hb_innen_a_1` | `dug_earth/0–2`, `book_pile/0`, `book_pile/2` | 40 | verworfen: Erdhaufen fehlen, Schriftrollen werden zu Zacken, Bücher bräuchten viel mehr Dreiecke als der Bauplan |
| 11 | `set_hb_innen_b_1` | `bath_tub/0`, `millstone/0`, `bell_frame/0`, `bellows` | 40 | verworfen: Mühle und Blasebalg falsch, Zuber nicht schöner, dem Glockenstuhl fehlen Rad und Seil |

Summe: 440.

Keine Bestellung offen.

## Erkenntnisse aus den Probesätzen

- Zwei Gebäude in einem Modell zerfallen in Einzelteile. `build` setzt sie nach dem Bauplan zusammen.
- Mauerwerk und Schindeln des Generators verlieren beim Vereinfachen ihre Fugen. Im Spielbild war die Schmiede des Bauplans deutlich klarer. Dasselbe zeigten einzeln erzeugte Gebäude (Portal, Heiligtum, Bauernhaus).
- Auch die Mischung überzeugte nicht: Mit der Statue im Heiligtum als einzigem neuen Teil war das Bild im Spiel schwächer als vorher.
- Der Generator gewinnt bei weichen, massigen Dingen (Blüten, Stroh, Kohle, gewölbtes Erz). Bei Mauerwerk, Dächern, Holzgestellen und allem mit Schrift oder Zeichen gewinnt der Bauplan.
- Die Vorschau urteilt zu günstig. Entscheidend ist das Spielbild am echten Platz.
- Baupläne aus Morgenland, Frost, Kellern und Wüste hellen ihre Flächen auf. Ohne die neue Angabe `light` stehen übernommene Modelle dort viel zu dunkel. Das betrifft auch die anderen Sessions.
- `szene.mjs` schaltete nur sechs Gebiete frei und blieb in den übrigen hängen; jetzt sind alle offen.

## Spielvergleich, links Bauplan, rechts Modell

Gleiche Karte, gleicher Platz, Spielkamera, Startwert 1.

| Stück | Ort | Urteil |
|---|---|---|
| `flower_bed/0–2` | Morgenland | **Modell**, deutlich: Vorher dunkle Kästen, jetzt erkennt man die Blüten |
| `beehive/0–1` | Morgenland | **Modell**, deutlich: golden statt fast schwarz |
| `charcoal_kiln/0` | Köhlerhütte, vereist | **Modell**: Steinkranz und geschichtete Erde statt glatter Kuppel, mit Schnee |
| `charcoal_kiln/1` | Köhlerhütte, vereist | **Modell**: als Kohlehaufen lesbar, mit Schnee |
| `bell_frame/1` | Glockenturm, vereist | **Modell**: sofort als Glocke erkennbar, mit Schnee |
| `haystack/2` | Morgenland | gleichwertig, zurück zum Bauplan |
| `flour_sacks/0` | Mühle, Morgenland | gleichwertig, zurück zum Bauplan |
| `millstone/1` | Mühle, vereist | schwächer: zu schmal, Rillen fehlen; zurück zum Bauplan |
| `b_sanctuary/1–3` | Zuflucht | schwächer: Statue fleckig oder zu dunkel, die helle Priesterin des Bauplans trägt die Nische; zurück zum Bauplan |

In der Kettenschmiede steht keines der eingebauten Stücke.

## Beim Bauplan geblieben

- Alle Gebäude der Zuflucht samt `path_altar`, dazu `farmhouse`: siehe Erkenntnisse.
- `hall_*`: 2 m breite Wandstücke, die lückenlos aneinanderstoßen, mit angebauter Tuschemasse bis zum Bildrand.
- `straw_mat`, `fur_rug`, `plinth`, `hammer_pad`, `millstone/2`: flache Bodenstücke, deren Zeichnung das Aussehen macht.
- `chalk_wall`, `candle_wall`: Kreidezeichen und Flammen müssen lesbar bleiben.
- `wheat`, `cloth_line`, `bell_rope`, `swing`: dünne Teile, die im Wind schwingen.
- Nach Versuch verworfen: `haystack`, `flour_sacks/0`, `millstone/0–1`, `bellows`, `chain_link`, `drop_hammer/1`, `bell_frame/0`, `garden_bench`, `sundial`, `dug_earth`, `book_pile`, `bath_tub/0`.
- Nicht versucht, weil Mauerwerk, Gestell oder Regal: `greenhouse_wall`, `sun_gate`, `loom`, `long_table`, `cellar_door`, `prop_beam`, `bunk`, `gearwork`, `pelt_rack`, `hearth`, `archive_shelf`, `lectern`, `bath_stove`, `pipes`, `drop_hammer/0`, `cold_forge/0–1`, `flour_sacks/1–2`, `bath_tub/1`.

## Änderungen an gemeinsamen Dateien

- Neue Angabe `snow`: Schnee auf allem, was nach oben zeigt, nur in der vereisten Fassung (`src/render/props/imported.ts`, `index.ts`, `format.ts`; Test `tests/modelle.schnee.test.ts`).
- Neue Angabe `build`: setzt eine Requisite aus Teilen einer oder mehrerer GLB zusammen (`tools/modelle/bausteine.ts`, neu).
- Neue Angabe `light`: `relight` und `soften` des Baukastens für übernommene Modelle (`format.ts`, `build.ts`, `src/render/props/imported.ts`).
- Behält eine Requisite feste Teile (`keep` mit Kasten, ohne `what`), backt der Bauplan jetzt ihre Verdeckung mit (`Geo.shaded`), sonst wirkten sie flach. Keines meiner Modelle nutzt das noch.
- Neue Angabe `keep` für Requisiten: Teile des Bauplans bleiben neben dem neuen Modell stehen, ausgewählt nach Leuchten (`"what": "glow"`), Bewegung (`"what": "move"`) oder Kasten (`box`), bei Bedarf mit `shift` verschoben. Damit behalten die Gebäude Feuer, Rauch, Blasebalg, Portalwirbel und das Sinnbild am Eingang an genau derselben Stelle. Größe und Grundfläche misst der Umwandler dann nur am Rest. Dateien: `src/render/imported/keep.ts` (neu), `format.ts`, `src/render/props/imported.ts`, `src/render/props/index.ts`, `tools/modelle/angaben.ts`, `umwandler.ts`, `vorbild.ts`; Test `tests/modelle.bauplan.test.ts`. Modelle ohne `keep` verhalten sich wie bisher.

## Stand

Acht Modelle eingebaut, 440 von 1200 Credits verbraucht, 760 bleiben frei.
