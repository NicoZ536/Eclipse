# Helme, Schultern und Rückenteile aus dem 3D-Generator

Auftrag: Zierden aller Helme mit eigenem Aussehen sowie Schulter- und Rückenteile (`id#shoulder`, `id#back`) als Modelle. Obergrenze 900 Credits.

## Buch über die Credits

| Satz | Stücke von links nach rechts | Credits | Summe | Stand |
|---|---|---|---|---|
| set_he_a_1 (Probesatz) | a_helm_stag, a_helm_rampart, a_helm_drover, a_helm_shell, a_helm_cinder | 40 | 40 | erzeugt und exportiert, Datei noch nicht abgelegt; Aussehen ungeprüft |

Ausfuhr, die im Briefkasten fehlt: `set_he_a_1.glb = 01a2bc5f-df5d-793d-b329-92a81b2c56a5` (Modell `01a2bc5f-31dc-78e5-8bb9-195098b7841b`).

## Sitzt ein eingelesenes Teil wie der Bauplan?

Ja, bei gleicher Form. Jede eigene Form von Helm, Schulter (linke Seite) und Rücken wurde in ein fertiges Netz verwandelt und über `drawItem`, `Sculpt.mold` und `BodyFit` angelegt, an allen vier Helden (Rücken ohne Wächter, dort sitzt der Strahlenkranz):

- Kein Teil steht lose ab, nirgends schaut der Körper unter Umschließendem hervor (Grenzen wie in `tests/figures.sitz`).
- Der Kasten des angelegten Teils weicht höchstens 1,5 cm von dem des Bauplans ab.
- Änderungen an `wear.ts`, `shell.ts` oder `frames.ts` sind dafür nicht nötig.

Nicht geprüft: Netze aus dem Generator selbst (dichter, andere Maße), Bewegung und Aussehen. Das zeigt erst der Probesatz.

## Was die Modelle einhalten müssen

- **Reif oder Hutöffnung auf Nennmaß:** Was am Schädel anliegt, braucht im Rahmen etwa 0,127 m halbe Breite und 0,143 m halbe Tiefe. Kreisrunde Reife also mit `stretch` in der Tiefe um rund 1,13 ziehen.
- **Zusammenhängend:** Am Boden erscheint nur die Datei, ohne Kopf. Geweih und Hörner sitzen deshalb auf einem Reif.
- **Zeichen im Gepäck:** Kopf und Kapuze ergänzt `trace` aus dem Bauplan, die Datei darf nur die Zierde enthalten.
- **Kein Kopf in der Vorlage:** „empty and hollow, nobody wears it“ verlangen, „head, face, mannequin“ ausschließen.
