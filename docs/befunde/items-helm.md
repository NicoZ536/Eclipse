# Helme, Schultern und Rückenteile aus dem 3D-Generator

Auftrag: Zierden aller Helme mit eigenem Aussehen sowie Schulter- und Rückenteile (`id#shoulder`, `id#back`) als Modelle. Obergrenze 900 Credits.

## Buch über die Credits

| Satz | Stücke von links nach rechts | Credits | Summe | Stand |
|---|---|---|---|---|
| set_he_a_1 (Probesatz) | a_helm_stag, a_helm_rampart, a_helm_drover, a_helm_shell, a_helm_cinder | 40 | 40 | eingebaut, an allen vier Helden geprüft (Stand, Lauf, Spielkamera) |
| set_he_b_1 | a_helm_bark, a_helm_banner, a_helm_coral, a_helm_rimeguard, a_helm_prism, a_helm_fernwitch | 40 | 80 | erzeugt, wartet auf Ablage |
| set_he_c_1 | a_helm_kiln, a_helm_goad, a_helm_tyrant, a_helm_crypt, a_helm_raven, a_helm_crescent | 40 | 120 | erzeugt, wartet auf Ablage |
| set_sr_a_1 | Schultern: a_chest_bark, a_chest_stag, a_chest_fernwitch, a_chest_leaf, s_summer_garden_chest, s_sledge_ride_chest | 40 | 160 | erzeugt, wartet auf Ablage |
| set_he_d_1 | a_helm_courier, a_helm_mercenary, a_helm_eel, a_helm_noon, a_helm_vigil, a_helm_tinder | 40 | 200 | erzeugt, wartet auf Ablage |
| set_he_e_1 | a_helm_dunes, a_helm_sailcloth, u_straw_hat, u_crier_hat, a_helm_delver, a_helm_merchant | 40 | 240 | erzeugt, wartet auf Ablage |
| set_he_f_1 | a_helm_court, a_helm_smith, a_helm_hull, a_helm_shutter, a_helm_livery, u_snuffer | 40 | 280 | erzeugt, wartet auf Ablage |
| set_he_g_1 | a_helm_mourner, a_helm_leaf, a_helm_kelp, a_helm_iceweave, a_helm_apprentice, a_helm_patchwork | 40 | 320 | erzeugt, wartet auf Ablage |
| set_he_h_1 | a_helm_quietfolk, s_sledge_ride_helm, s_summer_garden_helm, s_lampwrights_helm, u_last_daylight, u_judges_hood | 40 | 360 | erzeugt, wartet auf Ablage |
| set_he_i_1 | u_white_antlers, u_ashen_wreath, u_flood_crown, u_open_eye, u_deep_voice, s_kings_gate_helm | 40 | 400 | erzeugt, wartet auf Ablage |
| set_he_j_1 | s_half_dark_helm, s_white_trail_helm, s_drowned_prayers_helm, s_back_to_back_helm, s_lampwrights_chest#shoulder, a_chest_drover#shoulder | 40 | 440 | erzeugt, wartet auf Ablage |
| set_ru_a_1 | Rücken: a_chest_stag, a_chest_fernwitch, a_chest_banner, a_chest_coral, a_chest_court, a_chest_kiln | 40 | 480 | erzeugt, wartet auf Ablage |

## Ausfuhren, die im Briefkasten 2 fehlen

- `set_he_b_1.glb = 01a2bc7d-d8e1-7689-a98c-cbb77600ca5d`
- `set_he_c_1.glb = 01a2bc7f-cc34-7946-b1b9-9b9ad5b23f46`
- `set_sr_a_1.glb = 01a2bc81-b18a-7792-87fb-21fed04d5b69`
- `set_he_d_1.glb = 01a2bc85-11ff-76c0-835b-e443c50aa7d0`
- `set_he_e_1.glb = 01a2bc8d-0dcc-78b0-8fac-a8ae395f2ab0`
- `set_he_f_1.glb = 01a2bc8d-33f2-7c67-b009-ea00f84468a6`
- `set_he_g_1.glb = 01a2bc8d-5a23-763c-a326-18d6bbd7a6a3`
- `set_he_h_1.glb = 01a2bc8d-8034-7f08-a11c-f3015fc20224`
- `set_he_i_1.glb = 01a2bc8d-a665-78d0-875c-ba708cd308cf`
- `set_he_j_1.glb = 01a2bc8d-cca4-7e0f-a367-fa59f0c9e9e2`
- `set_ru_a_1.glb = 01a2bc8d-f383-734b-9d19-fbcee4152606`

## Sitzt ein eingelesenes Teil wie der Bauplan?

Ja, bei gleicher Form. Jede eigene Form von Helm, Schulter (linke Seite) und Rücken wurde in ein fertiges Netz verwandelt und über `drawItem`, `Sculpt.mold` und `BodyFit` angelegt, an allen vier Helden (Rücken ohne Wächter, dort sitzt der Strahlenkranz):

- Kein Teil steht lose ab, nirgends schaut der Körper unter Umschließendem hervor (Grenzen wie in `tests/figures.sitz`).
- Der Kasten des angelegten Teils weicht höchstens 1,5 cm von dem des Bauplans ab.

Der Probesatz bestätigt es mit echten Netzen. `tests/figures.sitz.*` sind damit grün.

## Änderungen an gemeinsamen Dateien

- **`gear/wear.ts`, `imported/build.ts`:** Zierden an Kopf und Schulter aus einer Datei zeichnen keine eigene Umrisshülle mehr. Eine Datei ist ein einziges Netz; ihre grobe Hülle stand in der Spielansicht schwarz neben Zinken und Zacken (vor allem am Wächter). Beim Bauplan fiel sie weg, weil dort jeder Zacken ein eigenes dünnes Teil ist. Brust, Hand, Bein und Fuß sind unverändert; zeigt sich dort dasselbe, genügt die Bedingung in `fit`.
- **`tools/modelle/satz.mjs`:** Vorgaben in `tones` gelten auch für Texturfarben, die nach einer Größenänderung um ein, zwei Stufen abweichen. Vorher gewann dann still die Automatik.

## Was die Modelle einhalten müssen

- **Reif oder Hutöffnung auf Nennmaß:** Was am Schädel anliegt, braucht im Rahmen etwa 0,127 m halbe Breite und 0,143 m halbe Tiefe. Kreisrunde Reife also mit `stretch` in der Tiefe um rund 1,13 ziehen.
- **Zusammenhängend:** Am Boden erscheint nur die Datei, ohne Kopf. Geweih und Hörner sitzen deshalb auf einem Reif.
- **Zeichen im Gepäck:** Kopf und Kapuze ergänzt `trace` aus dem Bauplan, die Datei darf nur die Zierde enthalten.
- **Kein Kopf in der Vorlage:** „empty and hollow, nobody wears it“ verlangen, „head, face, mannequin“ ausschließen.
