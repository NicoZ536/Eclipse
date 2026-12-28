# Objekte O3: Magie, Asche, Frost, Wüste, Nebelmeer

Zweig `claude/objekte-gebiete`, Obergrenze 1200 Credits. Auftrag: `objekte-auftrag.md`.

## Bestellungen

Geliefert: set_ge_a_1 bis set_ge_l_1. Offen:

(folgt)

## Kassenbuch

| Satz | Eingebaut | Beim Bauplan geblieben | Credits |
|---|---|---|---|
| set_ge_a_1 | lantern/0–2, torch/1+2 | – | 40 |
| set_ge_b_1 | rune_stone/0–2, monolith/0+1 | – | 40 |
| set_ge_c_1 | brazier/0–2, torch/0, fire_bowl/0+1 | – | 40 |
| set_ge_d_1 | chain_pillar/0+1, monolith/2 | chain_pillar/2 (Ring und Ketten gehen beim Vereinfachen verloren) | 40 |
| set_ge_e_1 | – | crystal_blue, crystal_violet, obsidian (Bauplan hat klarere Facetten und breitere Gruppen) | 40 |
| set_ge_g_1 | mooring/1, buoy/0+1 | mooring/0 (Tauwerk zerfällt), net_rack/1 (Netz zersplittert) | 40 |
| set_ge_h_1 | firewood/1+2, coal_heap/0+1 | firewood/0 (Vorlage viel zu lang) | 40 |
| set_ge_i_1 | brass_lamp/0–2, blind_mirror/0–2 | – | 40 |
| set_ge_k_1 | figurehead/2, anchor/0 | figurehead/0+1 (Gesicht und Flossen unklarer als im Bauplan) | 40 |
| set_ge_l_1 | ore_cart/0–2, glass_orbs/1 | glass_orbs/0 (Vorlage hat ein Brett zu wenig) | 40 |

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
