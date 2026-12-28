# Beinteile und Stiefel aus dem Generator

Obergrenze 1000 Tripo-Credits. Ein Satz (HD v3.5, 2K-Textur) = 40, auch Fehlversuche zählen. Verbraucht: **520**.

## Kreditbuch

| Nr. | Satz | Versuch | Stücke von links | Credits | Summe | Ergebnis |
|---|---|---|---|---|---|---|
| 1 | set_be_a_1 | 1 | bark, rampart, eel, –, crypt | 40 | 40 | drei eingebaut; court verfehlt, crypt schlechter als der Bauplan |
| 2 | set_sf_a_1 | 1 | bark, rampart, courier, mourner, coral | 40 | 80 | vier eingebaut; bark schlechter als der Bauplan |
| 3 | set_be_b_1 | 1 | banner, shell, kiln, court, crypt | 40 | 120 | verworfen: wieder lang, dazu untereinander verwachsen |
| 4 | set_sf_b_1 | 1 | kiln, banner, shell, tyrant, noon | 40 | 160 | alle fünf eingebaut |
| 5 | set_sf_c_1 | 1 | mercenary, smith, crypt, rimeguard, hull | 40 | 200 | alle fünf eingebaut |
| 6 | set_sf_d_1 | 1 | shutter, gravewalker, black_sun, millrun, ash_chain | 40 | 240 | shutter und ash_chain eingebaut |
| 7 | set_sf_e_1 | 1 | gravediggers, delver, stag, eel, goad | 40 | 280 | vier eingebaut, delver verfehlt |
| 8 | set_sf_f_1 | 1 | crescent, drover, apprentice, raven, dunes | 40 | 320 | alle fünf eingebaut |
| 9 | set_sf_g_1 | 1 | livery, hare_leap, sledge_runners, white_trail, half_dark | 40 | 360 | vier eingebaut, sledge_runners verfehlt |
| 10 | set_sf_h_1 | 1 | endless_road, felt_soles, fernwitch, leaf, court | 40 | 400 | vier eingebaut, felt_soles beim Bauplan |
| 11 | set_sf_i_1 | 1 | kelp, tinder, cinder, prism, vigil | 40 | 440 | alle fünf eingebaut |
| 12 | set_sf_j_1 | 1 | merchant, patchwork, iceweave, sailcloth, star_steps, quietfolk | 40 | 480 | fünf eingebaut, sailcloth verfehlt |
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

- **Beine (3):** Stammschienen, Quaderschienen, Aalhauthosen.
- **Stiefel (43 von 51):** alle außer den unten genannten.

Beim Bauplan:

| Stück | Grund |
|---|---|
| Wurzelstiefel | Blattbüschel zerfällt in Splitter |
| Grubenstiefel | Vorlage zeigt keine Kerzen, dafür ein fremdes Relief |
| Schlittenkufen | aus der Kufe wurde ein Rad an der Ferse |
| Bootsschuhe | Fellkragen und Stacheln statt Segeltuch |
| Filzsohlen | Moos sitzt als Büschel auf der Spitze |
| Grabgänger, Schwarze Sonne, Mahlgang | Schädel, Sonne und Mühlstein verziehen sich am Schienbein und sind schlechter zu erkennen als bisher |
| Gruftschienen, Amtsrock | zwei Versuche ohne brauchbares Ergebnis |

## Taugt der Weg?

- **Stiefel: ja.** Der ganze Schuh gehört zum Stück, vorher blieb der des Körpers sichtbar. Die Zeichen im Gepäck gewinnen deutlich.
- **Beinteile: offen.** Fünf Stücke in einer Reihe füllen ein quadratisches Bild, darum wird jedes lang und schmal, egal was der Text verlangt. set_be_c_1 stellt sechs Stücke in zwei Reihen zu je drei; der Umwandler trennt sie mit `piece` und `level`. Überzeugt er, folgen die übrigen Beinteile so (36 Stücke, etwa sechs Sätze, 240 Credits). Sonst bleiben die Beinteile bei den Bauplänen.

## Geprüft

- `tests/figures.sitz.datei.test.ts` misst alle eingetragenen Dateien an allen vier Helden, seit heute in beiden Netzstufen. Die gröbere (mittlere und niedrige Qualität) zeigte an neun Stiefeln Körperstellen, die feine nicht; die neun haben jetzt mehr Dreiecke (700/440/180).
- Verlangte Tests und Typprüfung grün, mit im Arbeitsordner erzeugter Tabelle und Umrissen.
- Bilder im Stand: Schatten und Wächter mit allen Stiefeln, Seelenrufer mit acht. Danach sind einzelne Stücke noch einmal umgewandelt und nur teilweise neu angesehen worden.
- Bilder im Lauf: Schatten mit acht Stiefeln, Seelenrufer mit vier. Ausweichen und Knien mit Quaderschienen und Torstiefeln an allen vier Helden.
- Nicht einzeln angesehen: die neuen Stiefel an der Arkanistin (dort schauen nur die Spitzen unter dem Rock hervor).

Offen: Beim Seelenrufer kommt der hintere Fuß im Lauf durch den Umhang. Beim Wächter schneidet breiter Beinschutz im Lauf die blaue Bahn an; die Schwäche ist von den Bauplänen bekannt (`ausruestung-sitz.md`).

## Änderungen an gemeinsamen Dateien

- `tools/modelle/huelse.ts` (neu), dazu die Angabe `sleeve` in `angaben.ts` und `umwandler.ts`: bringt eine Röhre auf das Nennmaß von Schenkel oder Schienbein. `cut` schneidet Enden ab, `half` für hinten offene Schalen, `crown` für Kristalle, Hörner und Federn über dem Rand, `relief` dämpft Zier. Schräg stehende Stiefel richtet es aus, Absätze stellt es platt auf den Boden.
- `tools/modelle/satz.mjs`: `"nearest": true` im Satz ordnet übrige Texturfarben dem Stoff der ähnlichsten genannten Farbe zu.
- `src/render/figures/gear/frames.ts`, `wear.ts`: Stiefel aus einer Datei decken den Schuh des Körpers ganz ab; große Flächen aus Dateien schneiden nicht mehr als Sehne durchs Bein. Baupläne sitzen unverändert.
- `src/ui/icons/ware.ts`: Beinteile stehen als Hose mit Gürtel im Gepäck, Stiefel aus der Datei samt Schuh.
- `tools/modelle/umriss.ts`: Stiefel schräg gezeichnet.
- `tests/figures.sitz.kit.ts`: Netzstufe wählbar.
