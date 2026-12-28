# Beinteile und Stiefel aus dem Generator

Obergrenze 1000 Tripo-Credits. Ein Satz (HD v3.5, 2K-Textur) = 40, auch Fehlversuche zählen. Verbraucht: **520**.

## Kreditbuch

| Nr. | Satz | Versuch | Stücke von links | Credits | Summe | Ergebnis |
|---|---|---|---|---|---|---|
| 1 | set_be_a_1 | 1 | bark, rampart, eel, –, crypt | 40 | 40 | drei eingebaut; court verfehlt, crypt schlechter als der Bauplan |
| 2 | set_sf_a_1 | 1 | bark, rampart, courier, mourner, coral | 40 | 80 | vier eingebaut; bark schlechter als der Bauplan |
| 3 | set_be_b_1 | 1 | banner, shell, kiln, court, crypt | 40 | 120 | Datei fehlt; neue, gedrungene Beschreibung |
| 4 | set_sf_b_1 | 1 | kiln, banner, shell, tyrant, noon | 40 | 160 | Datei fehlt |
| 5 | set_sf_c_1 | 1 | mercenary, smith, crypt, rimeguard, hull | 40 | 200 | Datei fehlt |
| 6 | set_sf_d_1 | 1 | shutter, gravewalker, black_sun, millrun, ash_chain | 40 | 240 | Datei fehlt |
| 7 | set_sf_e_1 | 1 | gravediggers, delver, stag, eel, goad | 40 | 280 | Datei fehlt |
| 8 | set_sf_f_1 | 1 | crescent, drover, apprentice, raven, dunes | 40 | 320 | Datei fehlt |
| 9 | set_sf_g_1 | 1 | livery, hare_leap, sledge_runners, white_trail, half_dark | 40 | 360 | Datei fehlt |
| 10 | set_sf_h_1 | 1 | endless_road, felt_soles, fernwitch, leaf, court | 40 | 400 | Datei fehlt |
| 11 | set_sf_i_1 | 1 | kelp, tinder, cinder, prism, vigil | 40 | 440 | Datei fehlt |
| 12 | set_sf_j_1 | 1 | merchant, patchwork, iceweave, sailcloth, star_steps, quietfolk | 40 | 480 | Datei fehlt |
| 13 | set_be_c_1 | 1 | Raster 3 × 2: oben tyrant, noon, hull; unten shutter, smith, delver | 40 | 520 | Datei fehlt |

## Für den Modell-Briefkasten 2 (Ordner modelle/)

| Datei | Export-Auftrag |
|---|---|
| set_be_b_1.glb | 01a2bc83-0c56-7081-8ddf-a0e37cb04ee2 |
| set_sf_b_1.glb | 01a2bc84-e0aa-7c78-ba2e-343815c6683c |
| set_sf_c_1.glb | 01a2bc86-aa40-78da-a095-a8730599ce03 |
| set_sf_d_1.glb | 01a2bc89-cb45-7c95-be25-62a4df87aec1 |
| set_sf_e_1.glb | 01a2bc8b-79fb-7cd2-9eb0-0ac59c66fef7 |
| set_sf_f_1.glb | 01a2bc8d-73e6-7ed3-8fb2-56568feaabe2 |
| set_sf_g_1.glb | 01a2bc8f-b3be-794f-ad1f-73ec80c6677e |
| set_sf_h_1.glb | 01a2bc91-6fc3-7b13-b314-9204a681e145 |
| set_sf_i_1.glb | 01a2bc93-1909-704d-98e9-d821c4405aab |
| set_sf_j_1.glb | 01a2bc94-e9b5-7cc0-9c4e-bd1fcf87b36f |
| set_be_c_1.glb | 01a2bc9e-4a64-7ec3-84ea-b48f7f210bd5 |

Bis auf set_be_c_1 sind alle eingetroffen.

## Eingebaut

Beine: Stammschienen, Quaderschienen, Aalhauthosen. Stiefel: Torstiefel, Botenstiefel, Grabgängerschuhe, Lagunenschuhe.

Vorerst beim Bauplan: Gruftschienen (Knochen verzerrt) und Amtsrock (Satz verfehlt), beide in set_be_b_1 neu; Wurzelstiefel (Blattbüschel wird bei 300 Dreiecken zu Splittern, Schuh des Körpers schaut am Knöchel hervor).

## Taugt der Weg?

- **Stiefel: ja.** Der ganze Schuh ist jetzt Teil des Stücks, vorher blieb der Schuh des Körpers sichtbar. Auch die Zeichen im Gepäck gewinnen deutlich.
- **Beinteile: mit Einschränkung.** Der Generator zeichnet lange, unten spitze Schienen, vier- statt eineinhalbmal so hoch wie breit. Auf Oberschenkelmaß gestaucht bleiben glatte Stücke gut, hohe Zier (Knochen) verzerrt. set_be_b_1 verlangt deshalb kurze, weite Ringe. Erst wenn der überzeugt, die übrigen Beinsätze mit diesem Rahmen erzeugen.

## Geprüft

- `tests/figures.sitz.datei.test.ts`: alle sieben Stücke an allen vier Helden ohne Befund. Dazu die verlangten Tests und die Typprüfung, mit im Arbeitsordner erzeugter Tabelle und Umrissen.
- Bilder von allen vier Helden im Stand, fünf Ansichten samt Spielkamera. Beim jeweils ersten Bogen von Wächter, Arkanistin und Seelenrufer fehlte die oberste Zeile (nur vier Trachten).
- Lauf: Bögen von Schatten und Seelenrufer zu den Zeiten 0,15 und 0,45 erzeugt, angesehen wurden Schatten 0,15 und Seelenrufer 0,45, dazu Wächter und Arkanistin zur Zeit 0,3. Rock und Stiefel der Arkanistin gehen sauber mit.
- Ausweichen und Knien (Ruf `downed`) mit den Quaderschienen und Torstiefeln an allen vier Helden: nichts reißt. In der Rolle schien die Sohle des Körperschuhs durch; die Sohle aus der Datei liegt jetzt darunter.
- Offen: Beim Seelenrufer bleiben an der Rückseite des Schienbeins einzelne kleine Stellen des Körperschuhs sichtbar, und das hintere Bein kommt im Lauf wenig durch den Umhang. Beim Wächter schneidet breiter Beinschutz die blaue Bahn an, im Lauf deutlich; die Schwäche ist von den Bauplänen bekannt (`ausruestung-sitz.md`), ein Vergleichsbild alt gegen neu im Lauf fehlt. An seiner Sohle schaut hinten ein kleines Stück des Körperschuhs hervor.

## Änderungen an gemeinsamen Dateien

- `tools/modelle/huelse.ts` (neu), dazu die Angabe `sleeve` in `angaben.ts` und `umwandler.ts`: bringt eine Röhre auf das Nennmaß von Schenkel oder Schienbein; `half` für hinten offene Schalen, `cut` schneidet lange Enden ab, `relief` dämpft Zier.
- `tools/modelle/satz.mjs`: `"nearest": true` im Satz ordnet übrige Texturfarben dem Stoff der ähnlichsten genannten Farbe zu.
- `src/render/figures/gear/frames.ts`, `wear.ts`: Stiefel aus einer Datei decken den Schuh des Körpers ganz ab (`shod`). Baupläne sitzen unverändert.
- `src/ui/icons/ware.ts`: Beinteile stehen als Hose mit Gürtel im Gepäck, Stiefel aus der Datei samt Schuh.
- `tools/modelle/umriss.ts`: Stiefel schräg gezeichnet.

## Weiter

- Alle Stiefelsätze sind erzeugt. Nach dem Eintreffen der Dateien: umwandeln, je Stück ansehen, wo nötig nachbessern.
- Beinsätze set_be_c_1 bis set_be_j_1 (8 Sätze, 320 Credits) sind beschrieben, siehe `items-beine-saetze.md`. Sie warten auf das Ergebnis von set_be_b_1. Damit wären es 800 Credits, 200 blieben für Fehlversuche.
