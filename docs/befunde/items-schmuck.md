# Schmuck aus dem Generator

Amulette (62) und Ringe (59) bekommen Modelle aus dem 3D-Generator. Obergrenze: 1050 Credits, ein Satz kostet 40.

## Wo Schmuck gezeichnet wird

| Ort | Quelle heute | mit Modelldatei |
|---|---|---|
| Zeichen im Gepäck, in der Gegenstandsansicht, beim Schmied, am Markt | `ui/icons/ware.ts` aus dem Bauplan (`looks/jewels.ts`), bei Einzelstücken und Sätzen dazu `wareStudies.ts` | Umrisse des Modells (`looks/outlines/jewels.json`) |
| einfarbiges Taschenzeichen (Meldungen, Ergebnis) | `ui/icons/gear.ts` aus dem Bauplan | unverändert Bauplan |
| Beute am Boden | `render/fx/loot.ts` → `lootGear.ts` | `groundMesh` aus der Datei, Farben aus der Farbtafel des Stücks |
| Held | gar nicht: Schmuck ist an der Figur nicht zu sehen | – |
| erste Stücke (`j_amulet_life_1` … `j_ring_flow_3`, 18 Stück) | von Hand gezeichnet in `ui/panels/wares/draw.ts`, am Boden das Modell der Art | – |

Schwebende Beigaben (Noten, Splitter, Funken) sind Flächen aus `wareStudies.ts` und liegen nur im Zeichen über dem Bauplan. Mit einer Modelldatei fallen sie bisher ganz weg.

Die 18 ersten Stücke haben keinen Bauplan (`look`), also auch keine Farbtafel; ihre Zeichen sind Handarbeit. Zu ersetzen sind damit 53 Amulette und 50 Ringe mit Bauplan.

## Buch

| Satz | Versuch | Credits | Stücke von links nach rechts | Export | Stand |
|---|---|---|---|---|---|
| set_am_a_1 | 1 | 40 | acorn, thorncollar, fang, stagheart, firefly | 01a2bc63-d426-7cf1-8e1e-dbb90a53f6a0 | eingebaut, geprüft |
| set_ri_a_1 | 1 | 40 | root, bramble, hunter, stagseal, dew | 01a2bc66-0b78-7801-957e-bbe58f3446f3 | eingebaut, geprüft |

Verbraucht: 80 von 1050.

## Ergebnis der Probesätze

Besser als der Bauplan, auch in kleiner Zelle, in der Gegenstandsansicht und am Boden; Amulette wie Ringe. Was dabei zu lernen war:

- Ringe kommen mit dem Aufsatz nach vorn und dem Loch zur Seite. `rotate: [0, 38…60, 0]` je Ring zeigt Reif und Aufsatz zugleich; flache Siegel um 38°, Kristalle um 50°, Perlen um 60°.
- `specks: 8` für allen Schmuck: Sonst halten die vielen Farbkanten einer Kordel alle Dreiecke fest, und der Aufsatz verschwindet beim Vereinfachen.
- Holz als eigene Farbe (`"#8a5c3c"` statt `wood`): In der Farbtafel des Waldes sehen Holz und Messing gleich aus.
- Kein Kettenbogen: Die dicke Öse genügt, und der Anhänger füllt das Zeichen.

## Für den Briefkasten

Bitte in „Modell-Briefkasten 2“, Ordner `modelle/`:

- `set_am_a_1.glb = 01a2bc63-d426-7cf1-8e1e-dbb90a53f6a0`
- `set_ri_a_1.glb = 01a2bc66-0b78-7801-957e-bbe58f3446f3`

## Plan der weiteren Sätze

Erst nach der Prüfung der Probesätze erzeugen. Mit den beiden Probesätzen 21 Sätze zu höchstens fünf Stücken, zusammen 840 Credits; es bleiben 210 für Fehlversuche. Jeder Satz mischt Formen, damit keine zwei Stücke verwachsen oder einander gleichen.

| Satz | Stücke |
|---|---|
| set_am_b | citykey, oathcoin, mourning, guardorder, shellcoin |
| set_am_c | tidetear, pearlstring, oracleeye, frozen_tear, drowned_prayers |
| set_am_d | emberglass, chainlink, coalheart, princeseal, tyrants_chain |
| set_am_e | noonstar, darkmoon, prismcage, heartshard, back_to_back |
| set_am_f | compass, scent, fairlady, collier, empty_locket |
| set_am_g | nail, plumb, skullcharm, ravenclaw, gravecoin |
| set_am_h | snowdrop, windkey, scarab, amber, whistle |
| set_am_i | appleblossom, pocketwatch, lullaby, cellarkey, lastcandle |
| set_am_j | clapper, harpoon, nesrin_lens, key_ring |
| set_am_k | ash_chain, endless_road, sledge_ride, summer_garden |
| set_ri_b | citizen, judge, widow, kings, pearl |
| set_ri_c | eel, drowned, oracle, link, ember |
| set_ri_d | slag, tyrant, corona, umbra, prism |
| set_ri_e | vigil, trader, dancer, gambler, envoy |
| set_ri_f | rivet, weld, bone, thief, gravedigger |
| set_ri_g | rime, lamplight, burnglass, knot, fleet |
| set_ri_h | wheat, button, digger, toll, wager |
| set_ri_i | last_coal, two_shadows, hammer_beat, coast_fires, key_bunch |
| set_ri_j | kings_gate, drowned_prayers, half_dark, endless_road, lampwrights |

Schwebende Beigaben, die beim Modell im Zeichen bleiben sollen: frozen_tear (Splitter), lullaby (Noten, Flocke), clapper (Klangringe, Stroh), harpoon (Leine, Eis), nesrin_lens (Lichtkegel), drowned_prayers (Wellen, Tropfen), sledge_ride (Flocke), summer_garden (Leiter, Blüte), last_coal und coast_fires (Flammen, Welle), hammer_beat (Funken), key_bunch, lampwrights und two_shadows (Sterne). Dafür braucht `wareStudies.ts` eine eigene Angabe, denn heute lässt `ware.ts` bei einer Modelldatei die ganze Handarbeit weg.
