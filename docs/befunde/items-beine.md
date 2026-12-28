# Beinteile und Stiefel aus dem Generator

Obergrenze 1000 Tripo-Credits. Ein Satz (HD v3.5, 2K-Textur) = 40, auch Fehlversuche zählen.

## Kreditbuch

| Nr. | Satz | Versuch | Stücke von links | Credits | Summe | Ergebnis |
|---|---|---|---|---|---|---|
| 1 | set_be_a_1 | 1 | bark, rampart, eel, court, crypt | 40 | 40 | erzeugt und exportiert, Datei fehlt noch |
| 2 | set_sf_a_1 | 1 | bark, rampart, courier, mourner, coral | 40 | 80 | erzeugt und exportiert, Datei fehlt noch |

## Export-Dateien für den Modell-Briefkasten 2 (Ordner modelle/)

| Datei | Export-Auftrag |
|---|---|
| set_be_a_1.glb | 01a2bc60-77ee-797e-b1b5-21ad24ea81cf |
| set_sf_a_1.glb | 01a2bc61-db3c-7276-a8f8-26c0ceab6e82 |

## Trockenprobe des Einbauwegs (ohne Generatordateien)

Vier Baupläne (Quaderschienen, Amtsrock, Torstiefel, Holzschuhe) wurden als dichte GLB ausgegeben, auf 600/300/140 Dreiecke umgewandelt und wie eine Generatordatei eingesetzt. Danach wurden alle Probedateien wieder entfernt.

- `tests/figures.sitz.datei.test.ts` misst eingetragene Dateien an Bein und Fuß: alle vier Stücke bestehen an allen vier Helden.
- Bilder: Wächter (Amtsrock, Holzschuhe) im Stand, Schatten (dieselben) an einem Zeitpunkt im Lauf. Rock und Schuh gehen mit dem Bein. Weitere Zeiten, Arkanistin und Seelenrufer im Lauf sind nicht angesehen.
- Mitgelieferte Schuhe legen sich um den Fuß des Körpers.
- Falsche Blickrichtung oder Größe verdirbt den Sitz sofort (Teile schweben bis 10 cm): je Satz zuerst `facing` und `mass` prüfen.
- Ob die Gestalten aus dem Generator selbst sitzen und gefallen, ist damit nicht geklärt. Das zeigen erst die Probesätze.

## Änderungen an gemeinsamen Dateien

- `src/ui/icons/ware.ts`: Ein Beinteil aus einer Datei steht im Gepäck zweimal an der Hose mit Gürtel statt als einzelnes Bein.
- `tools/modelle/umriss.ts`: Stiefel werden für das Zeichen schräg gezeichnet wie im Bauplan.

## Stand

Vorbereitet: 18 weitere Sätze für die übrigen 90 Stücke (`items-beine-saetze.md`), zusammen 720 Credits. Mit den Probesätzen wären es 800, bleiben 200 für Fehlversuche. Erzeugt wird erst, wenn die Probesätze am Helden geprüft sind.
