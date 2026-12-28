# Objekte O5: Interaktionen und bewegte Dinge

Zweig `claude/objekte-interaktion`, Obergrenze 700 Credits.

## Buchführung

| Satz | Credits | Inhalt | Stand |
|---|---|---|---|
| `set_ia_a_1` | 40 | Truhenkästen und Deckel einzeln | verworfen: zu würfelig, schief, Deckel als ganze Kiste |
| `set_ia_b_1` | 40 | Krug, Kiste, Fass, Scherben, Bretterhaufen | Krug und Scherben eingebaut |
| `set_ia_a_2` | 40 | zwei lange, geschlossene Truhen zum Teilen am Gurt | bestellt |
| `set_ia_c_1` | 40 | Sockel und Teile der Rohstoffe | bestellt |
| `set_ia_e_1` | 40 | drei Schreine | bestellt |
| `set_ia_f_1` | 40 | Feuerschale, Sockel, Spiegelständer, Glutring, Wintersilberfels | bestellt |
| `set_ia_g_1` | 40 | Pferd, Frosch, Eicheln, Äpfel | bestellt |

Summe: 280 von 700.

## Eingebaut

`i_break/0` (Krug), `i_break_x/0` (Scherben).

## Beim Bauplan geblieben, mit Grund

- `i_break/1`, `i_break/2` und ihre Trümmer: Kiste und Fass aus dem Generator verlieren bei gleicher Dreieckszahl Fugen, Leisten und Reifen und sind in der Spielansicht schlechter zu erkennen.
- `s_boat` samt Rudern, Leck und Laterne: vier Ausbaustufen, Dollen, Bänke und Wasserstand hängen auf den Zentimeter zusammen.
- `i_stall`: Dachbahn weht, Flaschen und Laterne leuchten, Kisten- und Bretterformen gewinnen nichts.
- `i_portal`, `i_portal_ring`, `i_plate*`, `i_seal_*`: Runen und Leuchtfugen tragen das Bild und wandern im Takt des Zustands.
- `i_door_*`, `i_shutter_*`, `i_wagon*`, `i_cage`, `i_lever*`, `k_*`: dünne oder kantige Teile mit festen Drehpunkten.

## Werkzeug und gemeinsame Dateien

- `tools/modelle/dinge.mjs`: stellt benutzbare Dinge in jedem Zustand im echten Spiel nebeneinander, `--alt` zeigt die Baupläne zum Vergleich.
- `src/render/props/index.ts`, `blends`: Der Bauplan steuert zu einem Generatormodell Leuchtendes, Funken und die Farbe der Seltenheit bei.
- `src/render/props/imported.ts`: Auch `r_`, `h_`, `s_`, `u_`, `k_` werden vor dem Aufstellen geladen, aber nur, was im Gebiet vorkommt.
- `tools/modelle/vorbild.ts` kennt die benutzbaren Dinge; `row` in den Angaben trennt Sätze mit zwei Reihen.

## Bestellungen

- set_ia_a_2.glb = 01a2bcbf-821b-7b40-8bd2-dea03ac28035
- set_ia_c_1.glb = 01a2bcc4-1814-7bab-a4cb-6f64651a4018
- set_ia_e_1.glb = 01a2bcc5-a123-7b17-9390-8672d5e66ba3
- set_ia_f_1.glb = 01a2bcc7-74fc-7421-b99e-c2c63e0bd9c9
- set_ia_g_1.glb = 01a2bcc8-4fc7-7c17-ba01-b8b930469a1e
