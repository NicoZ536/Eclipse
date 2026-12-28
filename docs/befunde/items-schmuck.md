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
| set_am_a_1 | 1 | 40 | acorn, thorncollar, fang, stagheart, firefly | 01a2bc63-d426-7cf1-8e1e-dbb90a53f6a0 | wartet auf die Datei |
| set_ri_a_1 | 1 | 40 | root, bramble, hunter, stagseal, dew | 01a2bc66-0b78-7801-957e-bbe58f3446f3 | wartet auf die Datei |

Verbraucht: 80 von 1050.

## Für den Briefkasten

Bitte in „Modell-Briefkasten 2“, Ordner `modelle/`:

- `set_am_a_1.glb = 01a2bc63-d426-7cf1-8e1e-dbb90a53f6a0`
- `set_ri_a_1.glb = 01a2bc66-0b78-7801-957e-bbe58f3446f3`
