# Objekte O3: Magie, Asche, Frost, Wüste, Nebelmeer

Zweig `claude/objekte-gebiete`, Obergrenze 1200 Credits. Auftrag: `objekte-auftrag.md`.

## Bestellungen

Geliefert: set_ge_a_1, set_ge_b_1. Offen:

- set_ge_c_1.glb = 01a2bccf-ef06-764d-9bb9-dd7f9b6b4f9f
- set_ge_d_1.glb = 01a2bcd1-e4a2-7853-8554-fee758a8969b
- set_ge_e_1.glb = 01a2bcd3-c52a-7290-937a-2a272b958e2f
- set_ge_g_1.glb = 01a2bcd4-f322-7d8d-9717-6ebdf4c087ad
- set_ge_h_1.glb = 01a2bcd6-9b43-77f7-89c9-0b06f3bfb582
- set_ge_i_1.glb = 01a2bcd8-6478-7037-98f8-63cd006ca6d3
- set_ge_k_1.glb = 01a2bcd9-8d2b-7587-a1af-924610176434
- set_ge_l_1.glb = 01a2bcda-f05b-7192-ab80-844d801738e8

## Kassenbuch

| Satz | Inhalt | Credits | Stand |
|---|---|---|---|
| set_ge_a_1 | lantern/0, lantern/2, lantern/1, torch/1, torch/2 | 40 | eingebaut |
| set_ge_b_1 | rune_stone/0–2, monolith/0, monolith/1 | 40 | eingebaut |
| set_ge_c_1 | brazier/0–2, torch/0, fire_bowl/0+1 | 40 | bestellt |
| set_ge_d_1 | chain_pillar/0–2, monolith/2 | 40 | bestellt |
| set_ge_e_1 | crystal_blue, crystal_violet, obsidian | 40 | bestellt |
| set_ge_g_1 | mooring/0+1, buoy/0+1, net_rack/1 | 40 | bestellt |
| set_ge_h_1 | firewood/0–2, coal_heap/0+1 | 40 | bestellt |
| set_ge_i_1 | brass_lamp, blind_mirror/0–2 | 40 | bestellt |
| set_ge_k_1 | figurehead/0–2, anchor/0 | 40 | bestellt |
| set_ge_l_1 | ore_cart, glass_orbs/0+1 | 40 | bestellt |

Summe: 400 von 1200.

## Änderungen an gemeinsamen Dateien

- Neue Angaben `live` und `motions` für Requisiten (`tools/modelle/angaben.ts`, `umwandler.ts`, `src/render/imported/format.ts`, `build.ts`, `src/render/props/imported.ts`, beschrieben in `NEUGESTALTUNG.md`): `live` behält vom Bauplan genau die Teile, die sich bewegen oder leuchten (Flammen, Rauch, Funken, Schwebendes), an unveränderter Stelle; `motions` lässt Teile der Modelldatei pendeln, schweben oder Licht wandern.
- Weitere Angaben: `grow` (zu kleine Teile um einen festen Punkt vergrößern), `twin` (Schauseite nach hinten spiegeln), `panel` (glatte Schautafel, auf der die Runen des Bauplans liegen).
- `szene.mjs` schaltet auch Wüste, Kette, Nebelmeer, Unterstadt und Morgenland frei.
- Leuchtendes vom Stoff `warm` flackert wie im Baukasten mit dem Feuerschein.

## Plan der weiteren Sätze (nach Häufigkeit auf den Karten)

| Satz | Inhalt |
|---|---|
| c | brazier/0–2, torch/0, fire_bowl (0 brennt, 1 kalt aus demselben Rohmodell) |
| d | chain_pillar/0–2, monolith/2 |
| e | Kristallgruppen (blau und violett aus denselben drei Formen), obsidian |
| f | ice_spire/0–3 |
| g | mooring/0+1, buoy/0+1, net_rack/1 |
| h | firewood/0–2, coal_heap/0+1 |
| i | brass_lamp/0–2, blind_mirror |
| k | anchor, figurehead/0–2 |
| l | ore_cart/0–2, glass_orbs/0+1 |
| m | frozen_traveler/0–2, child_bed |
| n | mast, ship_rib, net_rack/0, fish_rack |
| o | boat_wreck/0–2, sledge |
| p | sea_stack/0–3, wind_stone, buried_colossus |
| q | chimney, glass_kiln, roof_buried, sun_link |
| einzeln | stilt_hut, ship_stern, bell_tower, smoke_hut, dune_tent, sail_tent, lighthouse, forge_ruin, giant_ribs, frozen_fountain, drafting_table, crane, telescope |
