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
| set_am_b_1 | 1 | 40 | citykey, oathcoin, mourning, guardorder, shellcoin | 01a2bc86-378d-7199-900b-bda122fa9055 | eingebaut |
| set_ri_b_1 | 1 | 40 | citizen, judge, widow, kings, pearl | 01a2bc87-8d6d-738c-9439-77ac16b7a517 | eingebaut |
| set_am_c_1 | 1 | 40 | tidetear, pearlstring, oracleeye, u_frozen_tear, s_drowned_prayers | 01a2bc88-d4ab-733f-8708-096f49188954 | eingebaut |
| set_ri_c_1 | 1 | 40 | eel, drowned, oracle, link, ember | 01a2bc8a-1d96-78dd-95ad-1ab4d7cf445a | eingebaut |
| set_am_d_1 | 1 | 40 | emberglass, chainlink, coalheart, princeseal, u_tyrants_chain | 01a2bc8b-67b3-7235-99b0-21b8f2d33985 | eingebaut |
| set_ri_d_1 | 1 | 40 | slag, tyrant, corona, umbra, prism | 01a2bc8c-a4bc-7108-af7e-ef1af8ea4bcb | eingebaut |
| set_am_e_1 | 1 | 40 | noonstar, darkmoon, prismcage, heartshard, s_back_to_back | 01a2bc90-2306-7543-a8c5-bdfc5ed65b17 | eingebaut |
| set_ri_e_1 | 1 | 40 | vigil, trader, dancer, gambler, envoy | 01a2bc91-a4a3-73ab-82a5-ed47233dab3a | eingebaut |
| set_am_f_1 | 1 | 40 | compass, scent, fairlady, collier, u_empty_locket | 01a2bc92-fd7a-7ab6-9e8c-128693551ddf | eingebaut |
| set_ri_f_1 | 1 | 40 | rivet, weld, bone, thief, gravedigger | 01a2bc94-e9ab-7e3a-905c-01c981d9b389 | misslungen: Scheiden statt Ringe |
| set_am_g_1 | 1 | 40 | nail, plumb, skullcharm, ravenclaw, gravecoin | 01a2bc96-5212-7475-9545-194de15b6164 | eingebaut |
| set_ri_g_1 | 1 | 40 | rime, lamplight, burnglass, knot, fleet | 01a2bc97-df78-7973-b893-5d246ec6c789 | eingebaut |
| set_am_h_1 | 1 | 40 | snowdrop, windkey, scarab, amber, whistle | 01a2bc99-4868-7c76-8aca-eae56fb9ba82 | eingebaut |
| set_ri_h_1 | 1 | 40 | wheat, button, digger, toll, u_wager | 01a2bc9b-4948-7e70-8bac-818f5483ee4b | eingebaut |
| set_am_i_1 | 1 | 40 | appleblossom, pocketwatch, u_lullaby, cellarkey, lastcandle | 01a2bc9c-b662-7014-acf5-9ea46a1c2138 | eingebaut |
| set_ri_i_1 | 1 | 40 | u_last_coal, u_two_shadows, u_hammer_beat, u_coast_fires, u_key_bunch | 01a2bc9e-2265-7d29-9700-d3674393db94 | eingebaut |
| set_am_j_1 | 1 | 40 | u_clapper, u_harpoon, u_nesrin_lens, u_key_ring | 01a2bc9f-66a4-7914-98b7-a0714a18c549 | eingebaut |
| set_ri_j_1 | 1 | 40 | s_kings_gate, s_drowned_prayers, s_half_dark, s_endless_road, s_lampwrights | 01a2bca1-00db-7a9f-91c0-046a89ea7f45 | eingebaut |
| set_am_k_1 | 1 | 40 | s_ash_chain, s_endless_road, s_sledge_ride, s_summer_garden | 01a2bca2-489a-7bf6-bbdb-f592303063fb | eingebaut |
| set_ri_k_1 | 1 | 40 | j_ring_oracle, j_ring_slag, j_amulet_chainlink, s_drowned_prayers_amulet (Nachbesserung) | 01a2bca9-97c6-7877-be04-5f37a735469e | nur Kette und Herz brauchbar |
| set_am_l_1 | 1 | 40 | nail, windkey, u_clapper, cellarkey, whistle (Nachbesserung) | 01a2bcbf-2feb-7d1d-8739-04978e3d3826 | eingebaut |
| set_ri_l_1 | 1 | 40 | oracle, slag, vigil, rivet (Nachbesserung) | 01a2bcc1-8118-79f6-b75a-eb59888d34d3 | eingebaut |
| set_ri_m_1 | 1 | 40 | weld, bone, thief, gravedigger (Nachbesserung) | 01a2bcc4-bf8f-7bb1-9e10-e8311145ed0f | eingebaut |
| set_ri_n_1 | 1 | 40 | burnglass, trader, button, lamplight, toll (Nachbesserung) | 01a2bce1-3f1b-75a2-87e4-a79bb5ae2040 | drei eingebaut |

Verbraucht: 1040 von 1050.

## Ergebnis der Probesätze

Besser als der Bauplan, auch in kleiner Zelle, in der Gegenstandsansicht und am Boden; Amulette wie Ringe. Was dabei zu lernen war:

- Ringe kommen mit dem Aufsatz nach vorn und dem Loch zur Seite. `rotate: [0, 38…60, 0]` je Ring zeigt Reif und Aufsatz zugleich; flache Siegel um 38°, Kristalle um 50°, Perlen um 60°.
- `specks: 8` für allen Schmuck: Sonst halten die vielen Farbkanten einer Kordel alle Dreiecke fest, und der Aufsatz verschwindet beim Vereinfachen.
- Holz als eigene Farbe (`"#8a5c3c"` statt `wood`): In der Farbtafel des Waldes sehen Holz und Messing gleich aus.
- Breite Reifen verdecken ihr Loch: `band` macht nur den Reif schmaler (`{ "to": 0.5, "width": 0.4 }`), der Aufsatz bleibt.
- `near: true` im Satz: Die Texturfarben schwanken mit Drehung und `specks`; was `tones` nicht nennt, folgt der ähnlichsten genannten Farbe. Ohne das gibt es Flicken.
- Kein Kettenbogen: Die dicke Öse genügt, und der Anhänger füllt das Zeichen. Amulette hängen im Zeichen gerade; schräg stieße die Öse an den Stärker-Pfeil.

Im laufenden Spiel geprüft (852×393): Sätze a bis d im Gepäck, Stichproben in der Gegenstandsansicht und am Boden (Wald, Valtheris).

## Ergebnis: 92 von 103 mit Modell, 11 beim Bauplan

Alle Zeichen lagen am Ende klein nebeneinander (42 Punkte, doppelte Auflösung wie am Handy). Beim Bauplan bleibt, was dort klarer ist: Reif, Loch und Aufsatz müssen sofort zu erkennen sein.

| Stück | Warum der Bauplan |
|---|---|
| Richterring | Auge weggedreht, Loch winzig |
| Diebesring | Maske verliert klein ihre Augen |
| Händlerring | Münzen werden ein Klumpen |
| Glockenring | Glocke steht in der Vorlage auf dem Kopf |
| Flottenring, Gräberring | Anker und Werkzeuge verdecken das Loch |
| Knoten-, Gesandten-, Tänzer-, Reifring | Aufsatz verschwimmt |
| Bootsmannspfeife | Vorlagen zeigen eine Trillerpfeife |

**Noch zu streichen:** `ring_judge`, `ring_fleet`, `ring_digger` und `ring_trader` aus der Zeile `j_` in `src/render/imported/table.ts`, danach ihre Dateien in `src/render/imported/data/` und `tools/modelle/angaben/` löschen. In den Satzdateien stehen sie schon als ausgelassen.

Zum Schluss nachgezogen: Aal-, Glieder-, Perl-, Umbra-, Korona-, Fürsten-, Prismenring, Ring der Nachtwache, Hammertakt, Rabenkralle (Winkel, schmalerer Reif, hellere Töne).

Nebenbei behoben: Umrisse vergaßen weitere Löcher und malten offene zu (`umriss.ts`); Bodenstücke forderten ihre Dateien einzeln nacheinander an, Ersatzformen lagen dadurch lange (`fx/loot.ts`).

Ringe beschreiben: nie „finger“ schreiben, der Generator macht daraus Finger mit Loch oder Scheiden. Am besten wurde „jewelry ring, thick round circular hoop standing upright like a big letter O, its large empty round hole facing the viewer, one oversized ornament on top“ (Sätze m und n): Reif, Loch und Aufsatz stehen dann ohne Drehen richtig.

## Schwebende Beigaben

`wareStudies.ts` unterscheidet: `under` und `over` schweben um das Stück und bleiben auch bei einer Modelldatei; `behind` und `work` sind Arbeit am Stück selbst und entfallen, sobald die Form aus einer Datei kommt.
