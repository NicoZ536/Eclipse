# Objekte O1: Natur und Hintergrund

Zweig `claude/objekte-natur`, Obergrenze 1200 Credits (30 Erzeugungen).

## Buch

| Nr. | Name | Credits | Summe | Inhalt | Stand |
|---|---|---|---|---|---|
| 1 | set_na_a_1 | 40 | 40 | Probesatz Fels | zu hoch und schmal; verbreitert für rock_large/1 und /3 eingebaut |
| 2 | na_broad_1 | 40 | 80 | Laubbaum | als tree_twisted/1 eingebaut; für bt_broad (790 Dreiecke) zu glatt |
| 3 | na_pine_1 | 40 | 120 | Tanne: bt_pine | bei 550–620 Dreiecken schlechter als der Bauplan, nicht eingebaut |
| 4 | na_broad_2 | 40 | 160 | Laubbaum: bt_broad | nicht gebraucht, bt_broad ist im Bauplan verbessert |
| 5 | set_na_b_1 | 40 | 200 | niedrige Felsen: rock/0–3, rock_large/2 | eingebaut |
| 6 | na_dead_1 | 40 | 240 | toter Baum: tree_dead/0–2 | eingebaut |
| 7 | na_giant_1 | 40 | 280 | Riesenbaum: tree_giant/0+1 | eingebaut |
| 8 | na_apple_1 | 40 | 320 | Apfelbaum | flach wie eine Kulisse, verworfen |
| 9 | set_na_h_1 | 40 | 360 | stump/0+1 eingebaut; roots/0 zerfällt, driftwood/2 wirkt wie ein Holzstapel | teilweise eingebaut |
| 10 | set_na_c_1 | 40 | 400 | Wüstentürme: bd_needle/0–3 | eingebaut |
| 11 | na_apple_2 | 40 | 440 | Apfelbaum, rundum: apple_tree/0–2 | eingebaut |
| 12 | set_na_d_1 | 40 | 480 | Tempelreste: bh_column/0+1 | eingebaut; Trommel und Steinstapel zu klein für bh_column/3 und bh_heap |
| 13 | set_na_e_1 | 40 | 520 | coral, giant_clam, shells | verwachsen, Muscheln hochkant; nicht verwendbar |
| 14 | na_log_1 | 40 | 560 | log/0+1 | eingebaut |
| 15 | na_palm_1 | 40 | 600 | bd_palm | bei 640 Dreiecken schlechter als der Bauplan, nicht eingebaut |
| 16 | set_na_i_1 | 40 | 640 | coral/0–2 | bestellt |
| 17 | na_clam_1 | 40 | 680 | giant_clam/0+1 | bestellt |
| 18 | na_roots_1 | 40 | 720 | roots/0–2 | bestellt |

Ohne neue Credits aus vorhandenen Vorlagen: tree_pine/1+2 (tree_pine_1), tree_twisted/2 (tree_twisted_1).

Im Bauplan verbessert statt ersetzt (`borders/forest.ts`): bt_broad und bf_broad haben jetzt kleinere, klar abgesetzte Laubballen, oben hell und unten dunkel; bf_pine und bf_broad mischen einen Dunst ein, der zur Hälfte aus dem Laubton des Gebiets kommt, statt reinem Violettgrau. bt_pine bleibt unverändert beim Bauplan. charred_tree aus na_dead_1 versucht (mit `live: ["shine"]`): Die Glut des Bauplans schwebt neben dem neuen Stamm, bleibt beim Bauplan.

## Bestellungen

Geliefert und verarbeitet: Bestellung 1 und 2 (set_na_a_1, na_broad_1, na_pine_1, na_broad_2, set_na_b_1, na_dead_1, na_giant_1, na_apple_1, set_na_h_1).

Bestellung 3 (set_na_c_1, na_apple_2, set_na_d_1, set_na_e_1, na_log_1, na_palm_1) ist geliefert und verarbeitet.

Offen (Bestellung 4):

- set_na_i_1.glb = 01a2bd39-3eef-78f2-b21d-742fd4474879
- na_clam_1.glb = 01a2bd3b-607c-7129-a642-54a90e8b7ef7
- na_roots_1.glb = 01a2bd3c-d541-7dcf-bc78-69ce8976fbb6

## Änderungen an gemeinsamen Dateien

- `src/render/imported/build.ts`: Laub (`leafA`, `leafB`) bekommt dieselbe Aufhellung und denselben dunkelsten Tonwert wie im Bauplan der Bäume. Ohne das standen Tannen im Schatten fast schwarz da. Wirkt auch auf tree_pine/0 und tree_twisted/0.
- `tools/modelle/vorbild.ts`: Der Umwandler kennt jetzt auch die Randkulissen (`bt_…`, `bw_…`).
- `tools/modelle/rand.mjs` (neu): Spielbilder dicht vor den Kartenrändern, mit Zeichenlast.

- `tools/modelle/laubsaum.ts` (neu), Angabe `fringe` in `angaben.ts` und `umwandler.ts`: hängende Blattspitzen an den Flanken des Laubs, je ein Dreieck. Beispiel: `"triangles": [1500, 900, 440], "fringe": {"size": 0.45, "count": 520, "gap": 0.5}`.
- `src/render/imported/build.ts`: `leafA` hellt nach oben zu `leafB` auf, wie im Bauplan. Kronen darum als `leafA` angeben, nicht als `leafB`, sonst wird das Laub gelblich und der Schatten graubraun.

- Laub zeichnet das Weltmaterial jetzt eigens (`SURF.foliage` in `geo/Geo.ts`, `leafInk` in `core/world.ts`): kurze, gebogene Tuschestriche in Büscheln statt Strichlage, zwei Laubtöne in Gruppen, grüne statt violettgraue Schattenlasur. Fest am Objekt, keine weiteren Zeichenaufrufe. Gilt für `Kit.leaf` und für `leafA`/`leafB` aus Modelldateien; Schnee, Sand, Fell und Mehl bleiben `SURF.leaf`.
- `tools/modelle/laubsaum.ts`: Blattspitzen höchstens 0,36 m lang (`LONGEST`), gleich wie groß der Baum ist.
- `tools/modelle/splitter.ts`, `withoutLooseTwigs`: Kleine Inseln aus Holz, Rinde oder Laub, die beim Vereinfachen frei schweben würden, fallen bei Bäumen weg (bei tree_dead waren es Zweigstücke bis 0,56 m neben dem Baum).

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
