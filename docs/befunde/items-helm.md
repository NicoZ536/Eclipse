# Helme, Schultern und Rückenteile aus dem 3D-Generator

Auftrag: Zierden aller Helme mit eigenem Aussehen sowie Schulter- und Rückenteile (`id#shoulder`, `id#back`) als Modelle. Obergrenze 900 Credits.

## Buch über die Credits

| Satz | Stücke von links nach rechts | Credits | Summe | Stand |
|---|---|---|---|---|
| set_he_a_1 (Probesatz) | a_helm_stag, a_helm_rampart, a_helm_drover, a_helm_shell, a_helm_cinder | 40 | 40 | eingebaut, an allen vier Helden geprüft (Stand, Lauf, Spielkamera) |
| set_he_b_1 | a_helm_bark, a_helm_banner, a_helm_coral, a_helm_rimeguard, a_helm_prism, a_helm_fernwitch | 40 | 80 | zugeschnitten und eingebaut, Ausnahmen unten |
| set_he_c_1 | a_helm_kiln, a_helm_goad, a_helm_tyrant, a_helm_crypt, a_helm_raven, a_helm_crescent | 40 | 120 | zugeschnitten und eingebaut, Ausnahmen unten |
| set_sr_a_1 | Schultern: a_chest_bark, a_chest_stag, a_chest_fernwitch, a_chest_leaf, s_summer_garden_chest, s_sledge_ride_chest | 40 | 160 | zugeschnitten und eingebaut, Ausnahmen unten |
| set_he_d_1 | a_helm_courier, a_helm_mercenary, a_helm_eel, a_helm_noon, a_helm_vigil, a_helm_tinder | 40 | 200 | zugeschnitten und eingebaut, Ausnahmen unten |
| set_he_e_1 | a_helm_dunes, a_helm_sailcloth, u_straw_hat, u_crier_hat, a_helm_delver, a_helm_merchant | 40 | 240 | zugeschnitten und eingebaut, Ausnahmen unten |
| set_he_f_1 | a_helm_court, a_helm_smith, a_helm_hull, a_helm_shutter, a_helm_livery, u_snuffer | 40 | 280 | zugeschnitten und eingebaut, Ausnahmen unten |
| set_he_g_1 | a_helm_mourner, a_helm_leaf, a_helm_kelp, a_helm_iceweave, a_helm_apprentice, a_helm_patchwork | 40 | 320 | verworfen, Bauplan bleibt |
| set_he_h_1 | a_helm_quietfolk, s_sledge_ride_helm, s_summer_garden_helm, s_lampwrights_helm, u_last_daylight, u_judges_hood | 40 | 360 | zugeschnitten und eingebaut, Ausnahmen unten |
| set_he_i_1 | u_white_antlers, u_ashen_wreath, u_flood_crown, u_open_eye, u_deep_voice, s_kings_gate_helm | 40 | 400 | zugeschnitten und eingebaut, Ausnahmen unten |
| set_he_j_1 | s_half_dark_helm, s_white_trail_helm, s_drowned_prayers_helm, s_back_to_back_helm, s_lampwrights_chest#shoulder, a_chest_drover#shoulder | 40 | 440 | zugeschnitten und eingebaut, Ausnahmen unten |
| set_ru_a_1 | Rücken: a_chest_stag, a_chest_fernwitch, a_chest_banner, a_chest_coral, a_chest_court, a_chest_kiln | 40 | 480 | zugeschnitten und eingebaut, Ausnahmen unten |
| set_sr_b_1 | Schultern: a_chest_rampart, a_chest_mercenary, a_chest_courier, a_chest_banner, a_chest_smith | 40 | 520 | erzeugt, wartet auf Ablage |
| set_he_k_1 | Neu: a_helm_eel, a_helm_vigil, a_helm_goad, a_helm_tyrant, a_helm_raven | 40 | 560 | erzeugt, wartet auf Ablage |
| set_ru_b_1 | Rücken: a_chest_coral, a_chest_court, a_chest_crescent, a_chest_dunes, a_chest_shutter | 40 | 600 | erzeugt, wartet auf Ablage |

## Ausfuhren, die im Briefkasten 2 fehlen

- `set_sr_b_1.glb = 01a2bc9d-3060-735d-ad0a-87041d9fb7e6`
- `set_he_k_1.glb = 01a2bcaa-4c77-7457-89b9-bf17dc2b083a`
- `set_ru_b_1.glb = 01a2bcab-f404-7b9f-afae-e32e40129f4d`

## Sitzt ein eingelesenes Teil wie der Bauplan?

Ja, bei gleicher Form. Jede eigene Form von Helm, Schulter (linke Seite) und Rücken wurde in ein fertiges Netz verwandelt und über `drawItem`, `Sculpt.mold` und `BodyFit` angelegt, an allen vier Helden (Rücken ohne Wächter, dort sitzt der Strahlenkranz):

- Kein Teil steht lose ab, nirgends schaut der Körper unter Umschließendem hervor (Grenzen wie in `tests/figures.sitz`).
- Der Kasten des angelegten Teils weicht höchstens 1,5 cm von dem des Bauplans ab.

Der Probesatz bestätigt es mit echten Netzen. `tests/figures.sitz.*` sind damit grün.

## Änderungen an gemeinsamen Dateien

- **`gear/wear.ts`, `imported/build.ts`:** Zierden an Kopf und Schulter aus einer Datei zeichnen keine eigene Umrisshülle mehr. Eine Datei ist ein einziges Netz; ihre grobe Hülle stand in der Spielansicht schwarz neben Zinken und Zacken (vor allem am Wächter). Beim Bauplan fiel sie weg, weil dort jeder Zacken ein eigenes dünnes Teil ist. Brust, Hand, Bein und Fuß sind unverändert; zeigt sich dort dasselbe, genügt die Bedingung in `fit`.
- **`tools/modelle/angaben.ts`, `stueck.ts`, `umwandler.ts`:** neue Angabe `least`, siehe `docs/NEUGESTALTUNG.md`. Ohne sie ändert sich nichts.
- **`tools/modelle/satz.mjs`:** Vorgaben in `tones` gelten auch für Texturfarben, die nach einer Größenänderung um ein, zwei Stufen abweichen. Vorher gewann dann still die Automatik.

## Was die Modelle einhalten müssen

- **Reif oder Hutöffnung auf Nennmaß:** Was am Schädel anliegt, braucht im Rahmen etwa 0,127 m halbe Breite und 0,143 m halbe Tiefe. Kreisrunde Reife also mit `stretch` in der Tiefe um rund 1,13 ziehen.
- **Zusammenhängend:** Am Boden erscheint nur die Datei, ohne Kopf. Geweih und Hörner sitzen deshalb auf einem Reif.
- **Zeichen im Gepäck:** Kopf und Kapuze ergänzt `trace` aus dem Bauplan, die Datei darf nur die Zierde enthalten.
- **Kein Kopf in der Vorlage:** „empty and hollow, nobody wears it“ verlangen, „head, face, mannequin“ ausschließen.

## Befund: höchstens fünf Stücke je Satz

Alle Sätze mit sechs Stücken sind verunglückt. Der Generator stapelt sie in zwei oder drei Reihen, wiederholt Stücke und lässt andere weg, oder er zieht Reife zu hohen Ovalen und lässt Nachbarn verwachsen. Der Probesatz mit fünf Stücken hatte nichts davon. Ab hier gilt wieder: fünf Stücke, „one single straight row“, und jeder Satz wird angesehen, bevor der nächste entsteht.

Die meisten Stücke sind trotzdem brauchbar, weil der Umwandler sie zuschneidet: `drop` schneidet Nachbarn und den unteren Teil des Reifs ab, die neue Angabe `least` wirft lose Reste weg, `level` wählt die Reihe.

## Stand der Stücke

- **Helme eingebaut (39):** fünf aus dem Probesatz, 34 aus den Sätzen B bis J. Im Stand an allen vier Helden angesehen, im Lauf an Wächter und Schatten.
- **Neu erzeugt, noch einzubauen:** Flossenhaube, Augenreif, Widderhaube, Fürstenhelm, Rabenhaube.
- **Beim Bauplan:** Blätterkapuze, Schutzbrille, Trauerschleier, Tanghaube, Eisschleier, Kopftuch, Augentuch, Apfelblütenkranz, Flutkrone, Südwester (Loch in der Krone am Wächter), Dienerperücke, Hauben von „Weiße Spur“ und „Rücken an Rücken“.
- **Schultern eingebaut (6):** Wurzelharnisch, Hirschlederwams, Nebelgewand, Laubmantel, Sommergarten, Schlittenfahrt.
- **Rücken eingebaut (2):** Köcher, Schlote. Am Seelenrufer verschwinden sie fast ganz im Umhang, beim Bauplan ist es genauso.
