# Objekte O5: Interaktionen und bewegte Dinge

Zweig `claude/objekte-interaktion`, Obergrenze 700 Credits.

## Buchführung

| Satz | Credits | Inhalt | Stand |
|---|---|---|---|
| `set_ia_a_1` | 40 | Truhenkästen und Deckel einzeln | verworfen: zu würfelig, schief, Deckel als ganze Kiste |
| `set_ia_b_1` | 40 | Krug, Kiste, Fass, Scherben, Bretterhaufen | Krug und Scherben eingebaut |
| `set_ia_a_2` | 40 | zwei lange, geschlossene Truhen | geteilt und geprüft, nicht übernommen: Goldbänder und Rand des Bauplans sind im Spiel klarer |
| `set_ia_c_1` | 40 | Sockel und Teile der Rohstoffe | nichts übernommen: Baumstumpf nur gleichwertig, Muschel zu hoch, Krallen zu schmal, Glocke mit Gesicht |
| `set_ia_e_1` | 40 | drei Schreine | verfluchter Schrein |
| `set_ia_f_1` | 40 | Feuerschale, Sockel, Spiegelständer, Glutring, Wintersilberfels | Feuerschale |
| `set_ia_g_1` | 40 | Pferd, Frosch, Eicheln, Äpfel | alle vier |
| `set_ia_h_1` | 40 | Muschel, Krallennest, Opferaltar, Glocke neu | Muschel, Glocke; Altar nur gleichwertig, Krallen zeigen nach außen und sind zu flach |
| `set_ia_j_1` | 40 | Lagerfeuer, Signalfeuer, Kohle, Tunneleingang | nicht übernommen, siehe unten |
| `ia_horse_1` | 40 | Pferd einzeln, Mähne aus wenigen glatten Büscheln | eingebaut |

Summe: 400 von 700.

## Eingebaut (nach dem Direktvergleich)

Requisiten zeichnet das Spiel aus der nahen Liste, darum zählt die erste Zahl; dazu kommen die Teile des Bauplans.

| Kennung | Dreiecke im Spiel (Bauplan) | vorher | kB | im Vergleich zum Bauplan |
|---|---|---|---|---|
| `i_break/0` | 498 (466) | 899 | 6,7 | Krug: Form und Farbe klarer |
| `i_break_x/0` | 357 (354) | 700 | 5,8 | Scherben erkennbar |
| `i_cursed` | 1402 (1400) | 2652 | 19,7 | Schale leuchtet frei, kräftigere Silhouette |
| `i_firebowl` | 1760 (1819) | 2610 | 19,0 | gleichwertig, etwas sparsamer |
| `i_horse` | 2498 (1262) | 4198 | 27,1 | deutlich besser; höchstens drei zugleich |
| `i_frog` | 520 (520) | 900 | 8,5 | deutlich besser |
| `i_apples` | 800 (828) | 1098 | 13,2 | besser erkennbar |
| `h_find/0` | 1120 (1150) | 1498 | 17,2 | deutlich besser erkennbar |
| `r_tidepearl` | 1300 (1370) | 1700 | 18,9 | Muschel sofort lesbar |
| `r_bellbrass_x` | 558 (372) | 1100 | 9,5 | als Glocke zu erkennen |

Zurück auf den Bauplan nach `duell.mjs`: `i_shrine` (große Sichelhörner und Runen des Bauplans sind klarer, 710 statt 1119 Dreiecke), `i_blood`, `i_lore_base`, `r_emberglass`, `r_moonwood`, `r_dawnamber` (alle gleichwertig, aber mit mehr Dreiecken).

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

`i_horse` entsteht direkt aus `tools/modelle/angaben/i_horse_0.json` mit `umwandeln.mjs … --quelle ia_horse_1.glb`, ohne Satzdatei.

## Durchsicht

Alle benutzbaren Dinge in ihren Zuständen, die meisten in Lichtsanden (hell) und Zitadelle (dunkel), Gebietsgebundenes im eigenen Gebiet. Frisch und benutzt sind überall zu unterscheiden. Die erloschene Schale des verfluchten Schreins wirkte wie ein Loch zum Boden, sie erlischt jetzt dunkel. Nicht angesehen: Boot, Wagen, Hafentafel, Tunneleingang, Jagdfunde außer den Eicheln (unveränderte Baupläne).

## Bewegung

`dinge.mjs --reihe 8` hält die Uhr des Spiels an und stellt sie je Bild 100 ms weiter.

- **Galopp des Lichtpferds:** Die geglättete Sprunghöhe war zu träge, das Pferd glitt dauerhaft rund einen halben Meter über dem Boden. In `kinds.ts` setzt es jetzt im Takt auf, hebt mit der Nase voran ab und kommt vorn herunter. Nur Darstellung, die Simulation ist unverändert.
- **Lichter:** Feuerschale, Lagerfeuer und verfluchter Schrein über sechs Bilder ohne Sprung und ohne flimmernde Flächen.
