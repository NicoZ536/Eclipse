# Objekte O1: Natur und Hintergrund

Zweig `claude/objekte-natur`, Obergrenze 1200 Credits (30 Erzeugungen).

## Buch

| Nr. | Name | Credits | Summe | Inhalt | Stand |
|---|---|---|---|---|---|
| 1 | set_na_a_1 | 40 | 40 | Probesatz Fels | zu hoch und schmal; verbreitert für rock_large/1 und /3 eingebaut |
| 2 | na_broad_1 | 40 | 80 | Laubbaum | als tree_twisted/1 eingebaut; für bt_broad (790 Dreiecke) zu glatt |
| 3 | na_pine_1 | 40 | 120 | Tanne mit fünf großen Stufen: bt_pine/0+2 | bestellt |
| 4 | na_broad_2 | 40 | 160 | Laubbaum mit gezacktem Saum: bt_broad | bestellt |
| 5 | set_na_b_1 | 40 | 200 | niedrige Felsen: rock/0–3, rock_large/2 | bestellt |
| 6 | na_dead_1 | 40 | 240 | toter Baum: tree_dead, bt_bare, charred_tree | bestellt |
| 7 | na_giant_1 | 40 | 280 | Riesenbaum: tree_giant | bestellt |
| 8 | na_apple_1 | 40 | 320 | Apfelbaum: apple_tree | bestellt |
| 9 | set_na_h_1 | 40 | 360 | stump, roots | bestellt |

Ohne neue Credits aus vorhandenen Vorlagen: tree_pine/1+2 (tree_pine_1), tree_twisted/2 (tree_twisted_1).

Vorerst beim Bauplan, weil er in der Spielansicht gleich gut oder besser ist: bt_pine (warten auf na_pine_1), bt_broad (warten auf na_broad_2).

## Bestellungen

Geliefert und verarbeitet: set_na_a_1, na_broad_1.

Offen (Bestellung 2):

- na_pine_1.glb = 01a2bccb-e4e0-7efa-bda8-e00596146a9f
- na_broad_2.glb = 01a2bccd-e3b2-76b0-8a03-ca4259d1117e
- set_na_b_1.glb = 01a2bccf-20a7-7f0e-8ccd-36606d1df32f
- na_dead_1.glb = 01a2bcd0-7899-7c07-ac1a-f3c57a512305
- na_giant_1.glb = 01a2bcd2-74c3-7bcb-b7a6-6ad783eb0019
- na_apple_1.glb = 01a2bcd4-41a9-7dc6-86f7-f1f2df29b3c8
- set_na_h_1.glb = 01a2bcd5-80e9-70c4-b432-a987690da2e9

## Änderungen an gemeinsamen Dateien

- `src/render/imported/build.ts`: Laub (`leafA`, `leafB`) bekommt dieselbe Aufhellung und denselben dunkelsten Tonwert wie im Bauplan der Bäume. Ohne das standen Tannen im Schatten fast schwarz da. Wirkt auch auf tree_pine/0 und tree_twisted/0.
- `tools/modelle/vorbild.ts`: Der Umwandler kennt jetzt auch die Randkulissen (`bt_…`, `bw_…`).
- `tools/modelle/rand.mjs` (neu): Spielbilder dicht vor den Kartenrändern, mit Zeichenlast.

- `tools/modelle/laubsaum.ts` (neu), Angabe `fringe` in `angaben.ts` und `umwandler.ts`: hängende Blattspitzen an den Flanken des Laubs, je ein Dreieck. Beispiel: `"triangles": [1500, 900, 440], "fringe": {"size": 0.45, "count": 520, "gap": 0.5}`.
- `src/render/imported/build.ts`: `leafA` hellt nach oben zu `leafB` auf, wie im Bauplan. Kronen darum als `leafA` angeben, nicht als `leafB`, sonst wird das Laub gelblich und der Schatten graubraun.

## Erkenntnisse

- Laub nur in der Spielansicht abnehmen (`szene.mjs`, `rand.mjs`), neben dem Bauplan. In der Vorschau sahen Kronen ohne Spitzen gut aus, im Spiel wie Felsen.
- Unter rund 1200 Dreiecken schlägt der Bauplan bei Bäumen bisher jedes Modell aus einer fein gegliederten Vorlage.

- Requisiten zeichnet das Spiel aus der **nahen** Liste der Datei und vergröbert sie selbst (`geo/stages.ts`). Für die Last zählt darum die erste Zahl in `triangles`; sie soll beim bisherigen Modell liegen.
- Felsen: ein einziger Bereich `rock` über alles, `specks` 400. Farbflecken halten sonst Punkte fest (1609 statt 458 Dreiecke), Moos legt das Spiel selbst auf.
- Laub unter 800 Dreiecken braucht in der Vorlage grobe Zacken am Saum, glatte Kissen sehen in der Spielansicht wie Steine aus.
- Im Satz werden Felsen zu Säulen: „twice as wide as tall“ verlangen.
- bc_* und bt_pine haben je Gebiet eigene Fassungen (Basalt, Schneelast, Sand); bc_* bleibt beim Bauplan. bf_* bleibt wegen der Dunstfarbe.

## Beobachtungen vor Beginn

- Randkulissen sind sehr sparsam (bt_broad 790, bt_pine 550–620, bf_* 370–530, bc_scree 320, bl_* 135–285 Dreiecke). Die Probestücke müssen zeigen, ob ein Modell aus dem Generator bei dieser Zahl noch besser aussieht als der Bauplan.
- be_edge und be_chunk laufen nach unten in Dunst aus, bl_seam leuchtet, bs_lily liegt im Wasser, bt_thicket hat je Gebiet einen anderen Bauplan: Diese bleiben voraussichtlich beim Bauplan.

## Vorbereitete Beschreibungen

Stilsatz am Ende jeder Beschreibung: „Stylized hand-painted look with chunky simplified shapes, large clean flat colour areas and a strong readable silhouette, like a hand-coloured old engraving.“ Sätze beginnen mit dem Rahmen aus `docs/NEUGESTALTUNG.md`.

- **na_pine_1** (bt_pine, tree_pine/1): A single very broad old fir tree, a wide cone as wide as three quarters of its height, six thick closed tiers of drooping boughs like stacked heavy skirts, each tier a solid closed volume with a coarse zigzag hem, short thick trunk with root flare, slightly bent tip. Dark olive green, lighter olive on the hems, grey-brown bark.
- **na_pine_2** (tree_pine/2, bt_pine): A single leaning wind-bent spruce, five uneven thick closed tiers, one side longer than the other, one bare broken bough stub low on the trunk, trunk visible at the foot.
- **na_twist_1** (tree_twisted/1): A single ancient twisted tree with a thick corkscrew trunk, wide root flare, four flat broad umbrella-shaped solid closed foliage cushions at different heights on bent limbs, crown much wider than tall.
- **na_twist_2** (tree_twisted/2): A single gnarled tree whose trunk forks into two arching limbs, five solid closed foliage domes in steps, the highest in the middle.
- **na_giant_1** (tree_giant): A single colossal ancient tree, enormously thick ribbed trunk with great buttress roots, very broad crown of eight solid closed foliage cushions, crown as wide as the tree is tall.
- **na_dead_1** (tree_dead, bt_bare): A single dead leafless tree, thick twisted trunk with strong root flare, five thick tapering claw-like limbs spreading wide to all sides, few short branch forks, no thin twigs.
- **na_dead_2** (tree_dead, bt_bare): A single dead leaning tree, trunk splits low into two thick arms, one broken off short, thick tapering branches, no thin twigs.
- **na_apple_1** (apple_tree, bm_orchard): A single short broad apple tree, stout forked trunk, wide rounded crown of five solid closed foliage volumes, a few large golden apples on the crown.
- **na_palm_1** (bd_palm): A single leaning date palm with a thick ringed trunk and nine broad solid drooping fronds, a cluster of dates under the crown.
- **set_na_b** (bd_needle, bl_stack): five wind-carved sandstone and basalt spires.
- **set_na_c** (bc_wall): three broad cliff wall sections of vertical basalt columns, flat back.
- **set_na_d/e** (bw_seg, bw_post): ruined ashlar wall sections with battlements, window, banner; low broken wall sections.
- **set_na_f** (bh_column, bh_heap), **set_na_g** (bd_sunken), **set_na_h** (stump, log, roots), **set_na_i** (coral, mushroom_glow), **set_na_j** (driftwood, giant_clam, shells).
