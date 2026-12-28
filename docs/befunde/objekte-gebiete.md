# Objekte O3: Magie, Asche, Frost, Wüste, Nebelmeer

Zweig `claude/objekte-gebiete`, Obergrenze 1200 Credits. Auftrag: `objekte-auftrag.md`.

## Stand

Alle 21 bezahlten Vorlagen sind umgewandelt und angesehen. Aus der ersten Runde (a bis l) stehen 17 Spielarten im Spiel (die Spalte „Eingebaut“ im Kassenbuch nennt noch alle 37, siehe Nachprüfung), aus der zweiten Runde (m bis y) keine: Neben dem Bauplan, aus der Spielkamera und in den Karten war keine davon klar schöner. Es gibt keine offenen Bestellungen.

Belege, links der Bauplan, rechts das Generatormodell: `objekte-gebiete-runde1.jpg` (30 der 37 Spielarten) und `objekte-gebiete-runde2.jpg` (10 Spielarten).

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
| set_ge_m_1 | – | frozen_traveler/0–2: Gestalt im Spiel ein dunkler Block, der Plan hat Gesicht, Farbe und helle Kristalle | 40 |
| set_ge_n_1 | – | sea_stack/0–3: kantige Kuppen mit dunklem Loch, Moosrand und Schnee fehlen; wind_stone/0–3: Sonnenauge und Band („hier ist Schatten“) fehlen, Schaft schmaler als der Stoßkörper | 40 |
| ge_stilt_hut_1 | – | stilt_hut/0–2: Dach reißt beim Vereinfachen, Planken und Steg des Plans klarer | 40 |
| set_ge_o_1 | – | boat_wreck/0–2: Spanten, Schnee und Eiszapfen fehlen, /2 ist kein Wrack mehr | 40 |
| set_ge_q_1 | – | chimney/0+1: Feuerloch und Ziegellagen fehlen; glass_kiln/0+1: Glutöffnungen ausgefranst | 40 |
| ge_ship_stern_1 | – | ship_stern/0+1: Fenster und Galerie verloren | 40 |
| set_ge_t_1 | – | dune_tent/0–2: Streifen verschwimmen in der Spielansicht; sail_tent/0+1: Trommel statt Segelzelt; smoke_hut/0+1: unruhiges Dach | 40 |
| set_ge_u_1 | – | giant_skull/0: Augenhöhlen und Breite fehlen; roof_buried/0+1: steht statt zu versinken; buried_colossus/0+1: Krone, Lichtschale und Sandwehen fehlen, Handgelenk offen | 40 |
| ge_forge_ruin_1 | – | forge_ruin/0+1: gemauerte Quader, Kette und Amboss des Plans fehlen | 40 |
| set_ge_x_1 | – | sledge (Vorlage hat Räder), child_bed/0+1 (Schnee und Leinen fehlen), frozen_fountain/0+1 (Eisbögen brechen ab) | 40 |
| set_ge_y_1 | – | crane/0+1 (gleichwertig, nicht besser), telescope/0, trip_hammer (falsche Form), drafting_table/0+1 (Lampe und Zeichenbrett fehlen) | 40 |

Summe: 840 von 1200, 360 bleiben unverbraucht.

## Änderungen an gemeinsamen Dateien

- Neue Angaben `live` und `motions` für Requisiten (`tools/modelle/angaben.ts`, `umwandler.ts`, `src/render/imported/format.ts`, `build.ts`, `src/render/props/imported.ts`, beschrieben in `NEUGESTALTUNG.md`): `live` behält vom Bauplan genau die Teile, die sich bewegen oder leuchten (Flammen, Rauch, Funken, Schwebendes), an unveränderter Stelle; `motions` lässt Teile der Modelldatei pendeln, schweben oder Licht wandern.
- Weitere Angaben: `grow` (zu kleine Teile um einen festen Punkt vergrößern), `twin` (Schauseite nach hinten spiegeln), `panel` (glatte Schautafel, auf der die Runen des Bauplans liegen).
- `szene.mjs` schaltet auch Wüste, Kette, Nebelmeer, Unterstadt und Morgenland frei.
- Leuchtendes vom Stoff `warm` flackert wie im Baukasten mit dem Feuerschein.

## Nachprüfung der ersten Runde

Alle 37 Spielarten noch einmal neben ihrem Bauplan, gleiche Ansicht und gleiches Gebiet. Das hätte vor dem Einbau geschehen müssen. Im Spiel stehen noch die 17 oberen.

- Klar schöner (6): ore_cart/0+2, coal_heap/0, figurehead/2, anchor/0, buoy/1.
- Gleichwertig (11): torch/0+1, brazier/1, lantern/1, rune_stone/0–2, monolith/0–2, coal_heap/1.
- Schwächer als der Bauplan (20), auf Entscheid des Leads zurückgesetzt.
  - lantern/0+2: Dächer unklar, Steinfuß fehlt
  - torch/2, brazier/0+2, fire_bowl/0+1: Ständer, Korb und Kohlen verschwommen
  - chain_pillar/0+1: Hörner zerfallen
  - mooring/1, firewood/1+2: Schnee und klare Scheite fehlen
  - brass_lamp/0–2: türkise Gläser fehlen
  - blind_mirror/0–2: Sandfuß ist eine Messingscheibe
  - ore_cart/1: steht aufrecht statt umgekippt
  - glass_orbs/1: Kiste flach und fleckig

## Nicht erzeugt

lighthouse, bell_tower, giant_ribs, mast mit ship_rib, lava_vent. Diese Pläne leben von dünnen Teilen, Leuchten und klaren Bauteilen. Genau daran sind die elf Vorlagen der zweiten Runde gescheitert: Mit den erlaubten Dreiecken bleibt vom Generatormodell weniger übrig, als der Plan schon zeigt. 200 Credits dafür sind nach diesem Ergebnis nicht gerechtfertigt.

## Baupläne verfeinert, erste Gruppe

Vorher und nachher aus dem Spiel, vierfach vergrößert: `objekte-gebiete-plan1.jpg` (Laterne 0 und 2, Fackel 2, Feuerholz 1, Poller 0 und 1; jeweils links vorher). In der Spielansicht hat ein Meter rund 40 Bildpunkte: Sichtbar ist nur, was mindestens 8 bis 10 cm misst.

| Spielart | Änderung | Dreiecke |
|---|---|---|
| lantern/0, /2 | zweistufiges Dach mit Traufzapfen, zugespitzter Pfahl, Zierbogen, Schelle mit Nieten | 677 → 809, 978 → 1204 |
| torch/2 | Schaft aus drei Trommeln, Eisenband, abgeschlagene Sockelecken | 915 → 1117 |
| mooring/0, /1 | Querbolzen mit Köpfen | 941 → 1005, 843 → 907 |
| firewood/1 | Eisenreif um den Hackklotz | 824 → 890 |
| firewood/2 | dickere Bünde, im Spiel kaum zu sehen | unverändert |

Versucht und verworfen: brazier/0+2 und fire_bowl/0+1 (Niete, Fugen, Asche: Das Feuer überdeckt alles, im Spiel kein Unterschied), firewood/0 (Risse und vorstehende Scheite machen die klaren Schnittflächen unruhig), Holzrisse und Seilschlag am Poller.

Die Laternenkörper aus `magicKit.ts` werden auch in `sea.ts` und `environment/objects/models2.ts` verwendet; dort haben sie dasselbe neue Dach. Neu ist `src/render/props/wear.ts` (Risse, Nieten, Bruchecken). Umrisstabelle neu erzeugt, Stoßkörper unverändert. torch/0+1, lantern/1 und brazier/1 kommen weiter aus dem Generator.
