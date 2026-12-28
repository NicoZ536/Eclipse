# Helme, Schultern und Rückenteile aus dem 3D-Generator

Auftrag: Zierden aller Helme mit eigenem Aussehen sowie Schulter- und Rückenteile (`id#shoulder`, `id#back`) als Modelle. Obergrenze 900 Credits.

## Buch über die Credits

| Satz | Stücke von links nach rechts | Credits | Summe | Stand |
|---|---|---|---|---|
| set_he_a_1 (Probesatz) | a_helm_stag, a_helm_rampart, a_helm_drover, a_helm_shell, a_helm_cinder | 40 | 40 | eingebaut, an allen vier Helden geprüft (Stand, Lauf, Spielkamera) |
| set_he_b_1 | a_helm_bark, a_helm_banner, a_helm_coral, a_helm_rimeguard, a_helm_prism, a_helm_fernwitch | 40 | 80 | erzeugt, wartet auf Ablage |
| set_he_c_1 | a_helm_kiln, a_helm_goad, a_helm_tyrant, a_helm_crypt, a_helm_raven, a_helm_crescent | 40 | 120 | erzeugt, wartet auf Ablage |
| set_sr_a_1 | Schultern: a_chest_bark, a_chest_stag, a_chest_fernwitch, a_chest_leaf, s_summer_garden_chest, s_sledge_ride_chest | 40 | 160 | erzeugt, wartet auf Ablage |

## Ausfuhren, die im Briefkasten 2 fehlen

- `set_he_b_1.glb = 01a2bc7d-d8e1-7689-a98c-cbb77600ca5d`
- `set_he_c_1.glb = 01a2bc7f-cc34-7946-b1b9-9b9ad5b23f46`
- `set_sr_a_1.glb = 01a2bc81-b18a-7792-87fb-21fed04d5b69`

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
