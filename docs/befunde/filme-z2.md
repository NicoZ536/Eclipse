# Filme Z2: `s_joren`, `b_ashlands`, `b_citadel`

Stand: alle drei Filme sind fertig, abgenommen und in `src/film/live.ts` freigeschaltet.

## Fertig

| Film | Einstellungen | Länge | Inhalt |
| --- | --- | --- | --- |
| `s_joren` | 8 | 40,4 s | Maera steigt die große Treppe hinunter, findet Joren, legt ihm den Schal um, sitzt neben ihm. Er geht in Licht über, sie nimmt die Laterne mit. |
| `b_ashlands` | 6 | 31,4 s | Karhaz in Linns Zimmer: der kalte Ofen, der Schlitten, das Fenster, das brennende Land, der offene Vorhang. |
| `b_citadel` | 8 | 49,8 s | Abend am Feuer: Brannoc schleift, Talla verteilt Brot, Reesa sieht zur schwarzen Sonne, Kuschel legt sich zu den Helden, Gizmo auf Tallas Umhang. Am Morgen gehen die Helden durchs Portal, die Kater bleiben bei Reesa am Feuer. |

Alle drei sind länger als im Auftrag veranschlagt, `b_citadel` am deutlichsten (rund 10 s). Der Grund sind die Kater: Hinsetzen und Hinlegen dauern in ihren vorhandenen Bewegungen je 1 bis 3 s, und die wurden nicht beschleunigt.

Neue gemeinsame Bausteine in `src/render/film/cast/`:

- `tread.ts`: gesetzte Schritte. Jeder Fuß bleibt an seinem Ort, bis er sich hebt, auch auf Treppen.
- `palm.ts`: Hände, deren Finger das Ding erreichen, nicht das Gelenk.
- `strip.ts`: dieselbe Figur ohne ein Teil (Waffe, Krone, Umhang).
- `water.ts`, `motes.ts`: Wasserfläche und schwebende Lichtpunkte für `s_joren`.

## Entscheidungen

- **Die Kater und Waffen:** Kuschel und Gizmo sind in drei Einstellungen zu sehen (Feuer, Umhang, Schluss). Dort trägt niemand eine Waffe; die liegen bei Brannoc auf der anderen Seite des Hofs. Seine Einstellung, die Totale und das Portal zeigen die beiden nicht.
- **Nicht verlassen:** Im Schlussbild sitzen sie nebeneinander, Reesa kniet hinter ihnen und streichelt Gizmo. Beide schauen in die Richtung, in die die Helden gegangen sind. Modelle, Farben, Haltungen und Bewegungen sind die vorhandenen, es gibt keinen Laut. Das Holzschild ist nicht im Bild.
- **Talla nimmt den Umhang nicht weg:** Sie fasst ihn an, sieht Gizmo, richtet sich auf und lacht. Abends fehlt ihr der Umhang am Modell, am Morgen trägt sie ihn wieder.
- **Durchsicht des Leads eingearbeitet:** In `b_ashlands` kniet Karhaz jetzt am Ofen, Gesicht und Ofenloch sind im Bild, die Hand liegt an der Türkante. Am Schlitten liegt die Hand auf der Lehne, das Gesicht bleibt sichtbar. Der Vorhang ist ein bewegtes Tuch mit Falten, das beim Ziehen nachschwingt und in der Faust gerafft wird. In `b_citadel` liegt Gizmo beim Untertitel mit Pfoten vorn auf dem Umhang, dafür ist die Einstellung 1 s länger.
- **Kuschel** setzt sich zuerst und wird gestreichelt, dann legt er sich hin. Im Liegen käme die Hand vom Baumstamm aus nicht an ihn heran.
- **`s_joren`** zeigt Schal und Hand, erzählt aber nicht, was `talk_maera_after_oracle` danach sagt.

## Geprüft

- Standbilder alle 0,5 s im Querformat (852×393); Gesichter, Hände und Füße vergrößert, dazu Hochformat (393×852) in Stichproben. Einzelne Bilder in 1600×900 für alle drei.
- `b_citadel` mit allen vier Klassen sowie mit Zweier- und Vierergruppe, je in Stichproben.
- Ruckprüfung über alle Knochen: Es bleiben nur Füße beim Abheben und Aufsetzen übrig.
- Alle drei Filme liefen im echten Spielrahmen (`?debug&film=…`) ohne Skriptfehler durch und kehrten zurück (Stand vor der Durchsicht). Das war ein Rechner ohne Grafikkarte mit etwa 8 Bildern je Sekunde; über flüssigen Lauf auf echten Geräten sagt es nichts.
- `npx tsc --noEmit` ohne Fehler, alle Filmtests grün (116), `tests/laden.test.ts` mit unveränderten Grenzen grün.
- Volle Testreihe vor der Durchsicht: 10 550 bestanden, 8 übersprungen, 3 rot, alle in Figurentests außerhalb dieses Pakets (`fallen_guardian`, `scarecrow/slam`, `house_steward`). Nach dem Einmischen des Hauptstands c7a67303 sind genau diese Dateien grün, ebenso alle 116 Filmtests und `tests/laden.test.ts`. Die ganze Reihe lief danach nicht noch einmal.

Kosten (852×393, Qualität hoch, Vierergruppe). Grenze ist der teuerste Film von vorher:

| Film | Zeichenaufrufe höchstens | Dreiecke höchstens |
| --- | --- | --- |
| `k_citadel` (vorher, Grenze) | 88 | 215 415 |
| `s_joren` | 34 | 167 537 |
| `b_ashlands` | 40 | 78 055 |
| `b_citadel` | 69 | 206 387 |

`b_citadel` lag zuerst mit 241 729 Dreiecken darüber. Die weiteren Gruppenmitglieder und Reesa in der Totale haben seitdem ein gröberes Netz.

## Übernommen und geändert

- Gemergt: `claude/filme-grundlage` (Stand 438352bc), der Hauptstand c7a67303 und der Kater-Bau aus `claude/filme-z1` (2a2f574d). `cats.ts`, `kit.ts` und `cloth.ts` stammen unverändert aus dem späteren Z1-Stand ca31d28a.
- `tests/film.chapters.test.ts` ist angepasst, nicht abgeschwächt: Nach dem Heiligtum folgt jetzt `s_joren` auf `k_sanctum`, das wird mitgeprüft. Der Helfer für Bosskämpfe merkt die Aufbruchfilme als gesehen vor; deren Ablauf prüft `film.late.test.ts`.

## Vorschlag für Reesas Stimme

Es gibt keine Aufnahmen. Wortlaut je Film, höchstens 250 Zeichen; der Lead entscheidet.

- `s_joren`: „Elf Jahre hat Maera ihren Bruder gesucht. Jetzt sitzt sie neben ihm, auf der großen Treppe. Joren hat auf sie gewartet. Mehr hat er nicht gebraucht.“
- `b_ashlands`: „Das war Linns Zimmer. Ihr Vater wollte, dass nie wieder ein Kind friert. Dafür hat er die Sonne angekettet. Und draußen ist alles verbrannt.“
- `b_citadel`: „Heute Abend essen wir noch einmal zusammen. Morgen öffne ich euch das Portal. Kuschel und Gizmo bleiben bei mir. Euer Platz am Feuer bleibt frei.“

## Offen

- Entscheidung über Reesas Stimme.
- Ansehen auf echten Geräten: Bildrate und Ton. Den Ton habe ich nicht gehört, nur nach Drehbuch gesetzt.
- Hochformat in `b_citadel`: In der Totale stehen die äußeren Plätze am Feuer und Brannoc am Rand oder außerhalb des Bilds.
