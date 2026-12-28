# Objekte O3: Magie, Asche, Frost, Wüste, Nebelmeer

Zweig `claude/objekte-gebiete`, Obergrenze 1200 Credits. Auftrag: `objekte-auftrag.md`.

## Bestellungen

Geliefert: set_ge_a_1 bis set_ge_l_1. Offen:

- set_ge_m_1.glb = 01a2bd04-a9bd-70c7-9eb0-0a4aa5c4be3f
- set_ge_n_1.glb = 01a2bd07-0154-7bdd-9ad2-1df3210151f0
- ge_stilt_hut_1.glb = 01a2bd09-3d4c-74a7-8397-57fe802da073
- set_ge_o_1.glb = 01a2bd0b-b7bc-7ee4-8db3-b45923e6a188
- set_ge_q_1.glb = 01a2bd0e-1723-7752-9fee-51f40fcd557f
- ge_ship_stern_1.glb = 01a2bd10-8bcc-7d9e-ac03-625a59a84b95
- set_ge_t_1.glb = 01a2bd12-e227-7459-9a26-fcc03924a465
- set_ge_u_1.glb = 01a2bd23-8923-7aea-9fef-33135e097934
- ge_forge_ruin_1.glb = 01a2bd25-d4dd-7dc8-937c-fff256d51107
- set_ge_x_1.glb = 01a2bd28-42e9-7dd5-9f14-596a321e9de5
- set_ge_y_1.glb = 01a2bd29-cd65-772d-902b-836e18c095bf

## Kassenbuch

| Satz | Eingebaut | Beim Bauplan geblieben | Credits |
|---|---|---|---|
| set_ge_a_1 | lantern/0–2, torch/1+2 | – | 40 |
| set_ge_b_1 | rune_stone/0–2, monolith/0+1 | – | 40 |
| set_ge_c_1 | brazier/0–2, torch/0, fire_bowl/0+1 | – | 40 |
| set_ge_d_1 | chain_pillar/0+1, monolith/2 | chain_pillar/2 (Ring und Ketten gehen beim Vereinfachen verloren) | 40 |
| set_ge_e_1 | – | crystal_blue, crystal_violet, obsidian (Bauplan hat klarere Facetten und breitere Gruppen) | 40 |
| set_ge_g_1 | mooring/1, buoy/1 | buoy/0 (Glockengestell steht neben dem Fass), mooring/0 (Tauwerk zerfällt), net_rack/1 (Netz zersplittert) | 40 |
| set_ge_h_1 | firewood/1+2, coal_heap/0+1 | firewood/0 (Vorlage viel zu lang) | 40 |
| set_ge_i_1 | brass_lamp/0–2, blind_mirror/0–2 | – | 40 |
| set_ge_k_1 | figurehead/2, anchor/0 | figurehead/0+1 (Gesicht und Flossen unklarer als im Bauplan) | 40 |
| set_ge_l_1 | ore_cart/0–2, glass_orbs/1 | glass_orbs/0 (Vorlage hat ein Brett zu wenig) | 40 |
| set_ge_m_1 | bestellt: frozen_traveler/0–2 | | 40 |
| set_ge_n_1 | bestellt: sea_stack, wind_stone | | 40 |
| ge_stilt_hut_1 | bestellt: stilt_hut/0–2 | | 40 |
| set_ge_o_1 | bestellt: boat_wreck/0–2 | | 40 |
| set_ge_q_1 | bestellt: chimney/0+1, glass_kiln/0+1 | | 40 |
| ge_ship_stern_1 | bestellt: ship_stern/0+1 | | 40 |
| set_ge_t_1 | bestellt: dune_tent, sail_tent, smoke_hut | | 40 |
| set_ge_u_1 | bestellt: giant_skull, roof_buried, buried_colossus/0+1 | | 40 |
| ge_forge_ruin_1 | bestellt: forge_ruin/0+1 | | 40 |
| set_ge_x_1 | bestellt: sledge, child_bed, frozen_fountain | | 40 |
| set_ge_y_1 | bestellt: crane, telescope, trip_hammer, drafting_table | | 40 |

Summe: 840 von 1200.

## Änderungen an gemeinsamen Dateien

- Neue Angaben `live` und `motions` für Requisiten (`tools/modelle/angaben.ts`, `umwandler.ts`, `src/render/imported/format.ts`, `build.ts`, `src/render/props/imported.ts`, beschrieben in `NEUGESTALTUNG.md`): `live` behält vom Bauplan genau die Teile, die sich bewegen oder leuchten (Flammen, Rauch, Funken, Schwebendes), an unveränderter Stelle; `motions` lässt Teile der Modelldatei pendeln, schweben oder Licht wandern.
- Weitere Angaben: `grow` (zu kleine Teile um einen festen Punkt vergrößern), `twin` (Schauseite nach hinten spiegeln), `panel` (glatte Schautafel, auf der die Runen des Bauplans liegen).
- `szene.mjs` schaltet auch Wüste, Kette, Nebelmeer, Unterstadt und Morgenland frei.
- Leuchtendes vom Stoff `warm` flackert wie im Baukasten mit dem Feuerschein.

## Noch zu erzeugen (Auswahl nach Größe im Bild)

lighthouse, bell_tower, giant_ribs, mast mit ship_rib, lava_vent.
