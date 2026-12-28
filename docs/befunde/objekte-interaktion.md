# Objekte O5: Interaktionen und bewegte Dinge

Zweig `claude/objekte-interaktion`, Obergrenze 700 Credits.

## Buchführung

| Satz | Credits | Inhalt | Stand |
|---|---|---|---|
| `set_ia_a_1` | 40 | Truhenkästen und Deckel einzeln | verworfen: zu würfelig, schief, Deckel als ganze Kiste |
| `set_ia_b_1` | 40 | Krug, Kiste, Fass, Scherben, Bretterhaufen | Krug und Scherben eingebaut |
| `set_ia_a_2` | 40 | zwei lange, geschlossene Truhen | geteilt und geprüft, nicht übernommen: Goldbänder und Rand des Bauplans sind im Spiel klarer |
| `set_ia_c_1` | 40 | Sockel und Teile der Rohstoffe | Baumstumpf für Mondholz und Morgenbernstein; Muschel zu hoch, Krallen zu schmal, Glocke mit Gesicht |
| `set_ia_e_1` | 40 | drei Schreine | Mondschrein und verfluchter Schrein; Altar siehe `set_ia_h_1` |
| `set_ia_f_1` | 40 | Feuerschale, Sockel, Spiegelständer, Glutring, Wintersilberfels | Schale, Sockel, Glutring |
| `set_ia_g_1` | 40 | Pferd, Frosch, Eicheln, Äpfel | alle vier |
| `set_ia_h_1` | 40 | Muschel, Krallennest, Opferaltar, Glocke neu | Muschel, Altar, Glocke; Krallen zeigen nach außen und sind zu flach |
| `set_ia_j_1` | 40 | Lagerfeuer, Signalfeuer, Kohle, Tunneleingang | nicht übernommen, siehe unten |
| `ia_horse_1` | 40 | Pferd einzeln, Mähne aus wenigen glatten Büscheln | eingebaut |

Summe: 400 von 700.

## Eingebaut

| Kennung | Dreiecke nah/Spiel/fern (bisher) | kB | vom Bauplan dazu |
|---|---|---|---|
| `i_break/0` | 899/460/240 (466) | 9,9 | |
| `i_break_x/0` | 700/348/200 (354) | 8,5 | |
| `i_shrine` | 1699/1000/419 (710) | 27,9 | acht Mondrunen, Hornspitzen |
| `i_cursed` | 2600/1400/480 (1400) | 32,5 | fünf Runen |
| `i_lore_base` | 599/300/180 (189) | 9,3 | Leuchtstrahlen |
| `i_firebowl` | 2200/1500/480 (1819) | 27,8 | Schnee an den Füßen |
| `i_horse` | 4198/2598/700 (1262) | 41,7 | |
| `i_frog` | 900/520/260 (520) | 12,2 | |
| `i_apples` | 1098/796/356 (828) | 16,1 | |
| `h_find/0` | 1498/1100/398 (1150) | 21,6 | |
| `r_emberglass` | 1099/680/320 (686) | 16,3 | Funken |
| `r_moonwood` | 899/450/239 (266) | 14,4 | Seitenwurzeln |
| `r_dawnamber` | 999/559/279 (718) | 16,3 | Bernstein, Steine, Seitenwurzeln |
| `r_tidepearl` | 1700/1300/450 (1370) | 26 | |
| `r_bellbrass_x` | 1100/608/280 (372) | 15,5 | Funken |
| `i_blood` | 1700/960/400 (948) | 24 | Schale, Kerzen, Dolch, goldenes Zeichen |

Mondschrein, Schriftsockel und Mondholz liegen in der Spielansicht über dem bisherigen Modell, weil sie sonst zerfallen; auf einer Karte steht davon höchstens eine Handvoll. Das Pferd liegt über den Vorgaben (Spielansicht, Fernstufe, 41,7 kB), damit Hals und Kruppe rund bleiben; höchstens drei laufen gleichzeitig, nur im Land im Morgen. Seine Angaben stehen direkt in `tools/modelle/angaben/i_horse_0.json`, umgewandelt mit `umwandeln.mjs … --quelle ia_horse_1.glb`.

## Beim Bauplan geblieben, mit Grund

- `i_break/1`, `i_break/2` und ihre Trümmer: Kiste und Fass aus dem Generator verlieren bei gleicher Dreieckszahl Fugen, Leisten und Reifen und sind in der Spielansicht schlechter zu erkennen.
- `i_chest*`: Die sechs Seltenheiten erkennt man an Bändern, Rand und Horn; das Generatormodell ist dort matter.
- `s_signal`: Die dünnen Beine fallen in der Spielansicht weg.
- `u_tunnel`: Pfosten und Leiter fallen zusammen, das Loch ist schlechter zu sehen.
- `h_find/2`: runde Klumpen ohne erkennbare Glut.
- `i_fire`: Der Holzstoß ist dreimal so hoch wie die Flamme erlaubt.
- `r_voidcore`: Die Krallen umschließen den Kern nicht.
- `i_stand_mirror`: Der Bogen aus dem Generator ist so dick, dass die Scheibe hindurchstieße.
- `r_wintersilver`: abgebaut nicht mehr als Rohstoffrest zu erkennen.
- `s_boat` samt Rudern, Leck und Laterne: vier Ausbaustufen, Dollen, Bänke und Wasserstand hängen auf den Zentimeter zusammen.
- `i_stall`: Dachbahn weht, Flaschen und Laterne leuchten, Kisten- und Bretterformen gewinnen nichts.
- `i_portal`, `i_portal_ring`, `i_plate*`, `i_seal_*`: Runen und Leuchtfugen tragen das Bild und wandern im Takt des Zustands.
- `i_door_*`, `i_shutter_*`, `i_wagon*`, `i_cage`, `i_lever*`, `k_*`: dünne oder kantige Teile mit festen Drehpunkten.

## Werkzeug und gemeinsame Dateien

- `tools/modelle/dinge.mjs`: stellt benutzbare Dinge in jedem Zustand im echten Spiel nebeneinander, `--alt` zeigt die Baupläne zum Vergleich.
- `src/render/props/index.ts`, `blends`: Der Bauplan steuert zu einem Generatormodell Leuchtendes, Funken und die Farbe der Seltenheit bei.
- `src/render/props/imported.ts`: Auch `r_`, `h_`, `s_`, `u_`, `k_` werden vor dem Aufstellen geladen, aber nur, was im Gebiet vorkommt.
- `tools/modelle/vorbild.ts` kennt die benutzbaren Dinge; `row` in den Angaben trennt Sätze mit zwei Reihen.

## Prüfungen

Bilder im Wald, in Frostkrone, Aschelanden und im Land im Morgen, dazu jeder Zustand (frisch, benutzt, abgebaut) im Spiel neben dem Bauplan. `tsc`, `tests/modelle*`, `tests/laden.test.ts` und `tests/render.leaks.test.ts` mit erzeugter Tabelle: alle bestanden.

## Letzte Durchsicht

Alle benutzbaren Dinge in ihren Zuständen, die meisten im hellen (Lichtsande) und im dunklen Gebiet (Zitadelle), Gebietsgebundenes im eigenen Gebiet. Frisch und benutzt sind überall zu unterscheiden. Behoben:

- Mondschrein: Die Kristallspitze tauchte beim Schweben in die Wasserfläche; Schale und Hörner sitzen jetzt tiefer.
- Beide Schreine: Erloschen wirkte die Schale hell wie ein Loch zum Boden; sie erlischt jetzt dunkel und leuchtet frisch kräftiger.

Nicht angesehen: Boot, Wagen, Hafentafel, Tunneleingang, Jagdfunde außer den Eicheln (alle unveränderte Baupläne). Flackern wurde nur an Standbildern beurteilt.
