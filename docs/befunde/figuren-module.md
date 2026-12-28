# Figuren aus starren Einzelteilen

Stand 28.12. Frage: Verziehen sich Platten, Ärmel und Schultern weniger, wenn das Modell in Teile zerlegt und jedes Teil starr an seinen Knochen gesetzt wird?

## Ergebnis

**Ja, aber nur an der Schulter.** Dort dreht der Arm so weit, dass weiche Gewichte Platten und Brust mitziehen. Überall sonst sieht weich gleich gut oder besser aus. **13 Figuren sind an beiden Schultern zerlegt**, alle übrigen bleiben weich.

| Figur | Was besser ist |
|---|---|
| `colossus` | Schulterblöcke bleiben Steine, die Brust zieht sich nicht mehr zu den Armen (größter Gewinn) |
| `tomb_guard` | Schulterblöcke behalten Form und Kanten, auch von hinten |
| `guardian` | Brustharnisch riss bei erhobenem Arm in helle Zacken auf. Spiel- und Nahdatei |
| `ash_tyrant` | Schulterplatten mit Dornen bleiben ganz |
| `fallen_guardian` | Schulterstücke stehen bei erhobenem Arm, statt in die Brust zu schmelzen |
| `mill_warden` | Schulterplatten verschwanden vorher in der Brust, der gelbe Ärmel ist wieder zu sehen |
| `wall_captain` | Brustplatte bleibt glatt, Schulterstücke behalten ihre Goldkante |
| `sol_shield` | Harnisch bleibt glatt |
| `sol_pike` | helle Risse unter dem Arm sind weg |
| `sol_hook` | Brust mit Wappen verzieht sich nicht mehr |
| `sol_sapper` | Holzscheite auf dem Rücken knicken bei erhobenen Armen nicht mehr ab |
| `cursed_knight` | Schulterstücke bleiben Platten |
| `c_guardian` | Pelzkragen bleibt liegen, statt mit den Armen hochzufahren. Spiel- und Nahdatei |

`npc_brannoc`, die vierte Probefigur: **nein.** Ganz zerlegt reißt die Schürze auf, nur am Metallarm ist kein Gewinn zu sehen.

Ganz zerlegt, wie ursprünglich gedacht, war keine der vier Probefiguren am besten:

- **Knie:** Beim Beugen klafft der Schnitt vorn auf, und die Kappe wird sichtbar.
- **Hüfte:** Der Schnitt läuft durch Schurz, Rock oder Beintaschen.
- **Ellbogen und Handgelenk:** beim Gruftwächter kein Unterschied, beim Koloss gröber als vorher. Beim Wächter wirkte der Ellbogen klobiger.

## Nachbesserungen nach der ersten Durchsicht

1. **Gelenkflächen sahen aus wie Löcher.** Kappen nehmen jetzt die häufigste Farbe und die mittlere Helligkeit der Haut ringsum samt Strichelung an. Bei Stein ist die Fläche gebrochen. Beim Koloss und beim Gruftwächter waren außerdem die Schultern und Flanken der Vorlage selbst fast schwarz; sie sind aufgehellt.
2. **Goldene Zacken und Splitter an der Schulter des Wächters.** Farbstreifen am Schnitt, die schmaler als 2 cm oder kleiner als 6 cm² sind, gehen in der Nachbarfarbe auf.
3. **Helden mit Rüstung.** Der Wächter ist mit drei Sätzen aus Schulter- und Bruststück bei erhobenem Arm angesehen. Die Stücke gehen mit dem Arm, die Brust bleibt frei.

Beim Ausrollen kamen drei Fehler dazu, die behoben sind:

- **Abgerissener Oberarm** (`cursed_knight` im Todessturz, im Ansatz `sol_hook`): Der Schnitt war bis zum Ellbogen gerutscht. Beide haben jetzt `"pull": 0.25`. `zerlegen.mjs` nennt nun, wie weit unten am Glied ein Schnitt liegt, und warnt ab 65 %.
- **Schwebende Krümel** (`sol_sapper`): Lose Kleinstücke folgen jetzt dem Teil, das sie berühren.
- **Verzogene Haut am Schnitt** (`ash_tyrant`, `mill_warden`, `sol_sapper`): Haut, die kaum am Rumpf hing, bekam dessen winzige Restgewichte hochgerechnet und dehnte sich mehr als vorher. Sie erbt jetzt die Gewichte ihrer Nachbarn. Das hat auch die ersten drei Figuren noch einmal verbessert.

## Bilder

Je Paar oben alt, unten neu, gleicher Zeitpunkt und gleiche Fassung der Bewegung.

### Ausgerollte Figuren, Arme gehoben

![Zehn Figuren schräg von vorn](figuren-module/ausgerollt-vorn.jpg)
![Zehn Figuren schräg von hinten](figuren-module/ausgerollt-hinten.jpg)

### Koloss und Gruftwächter

![Koloss in allen Abläufen](figuren-module/koloss-ablaeufe.jpg)
![Gruftwächter in allen Abläufen](figuren-module/gruftwaechter-ablaeufe.jpg)

### Wächter

![Wächter in allen Abläufen, von hinten](figuren-module/waechter-ablaeufe.jpg)

Nahansicht bei erhobenem Arm, oben alt, unten neu (der Zeitpunkt weicht hier leicht ab):

![Schulter des Wächters von nah](figuren-module/waechter-nah.jpg)

Drei Sätze aus Helm, Schulter- und Bruststück:

![Wächter mit drei Trachten](figuren-module/waechter-ausruestung.jpg)

Gegenprobe, warum die Beine weich bleiben: Zerlegt (unten) steht am Knie die dunkle Kappe hervor.

![Wächter mit zerlegtem Knie](figuren-module/waechter-knie-zerlegt.jpg)

### Brannoc

Ganz zerlegt (unten) reißt die Schürze an der Hüfte auf:

![Brannoc ganz zerlegt](figuren-module/brannoc-ganz-zerlegt.jpg)

## Messwerte

`node tools/modelle/entspannen.mjs <name> --messen` über alle Haltungen des Spiels, vor und nach dem Zerlegen. Gezählt sind Kanten, die sich weiter dehnen als erlaubt; die Summe schließt Stellen ein, die nichts mit der Schulter zu tun haben.

| Datei | Kanten | längste | Summe | Dreiecke nah / Spielansicht / fern |
|---|---|---|---|---|
| `data/colossus` | 493 → 221 | 31 → 19 cm | 12,1 → 3,3 m | 6.799 → 6.987 / 2.599 → 2.685 / 1.697 → 1.753 |
| `data/tomb_guard` | 306 → 158 | 19 → 14 cm | 3,0 → 1,2 m | 6.239 → 6.249 / 2.599 → 2.713 / 1.999 → 2.085 |
| `data/guardian` | 393 → 171 | 14 → 14 cm | 3,2 → 1,2 m | 7.048 → 7.284 / 3.848 → 4.020 / 2.148 → 2.240 |
| `close/guardian` | 475 → 290 | 8 → 8 cm | 1,7 → 1,0 m | 26.046 → 26.474 / 1.478 → 1.534 / 1.182 → 1.222 |
| `data/ash_tyrant` | 745 → 600 | 24 → 23 cm | 12,2 → 10,8 m | 7.691 → 7.831 / 3.794 → 3.878 / 2.099 → 2.155 |
| `data/fallen_guardian` | 330 → 160 | 19 → 13 cm | 4,7 → 2,3 m | 8.192 → 8.372 / 3.900 → 4.020 / 2.196 → 2.286 |
| `data/mill_warden` | 467 → 325 | 26 → 26 cm | 9,6 → 7,1 m | 6.985 → 7.143 / 3.597 → 3.693 / 2.459 → 2.547 |
| `data/wall_captain` | 572 → 349 | 16 → 13 cm | 6,7 → 4,2 m | 5.478 → 5.642 / 3.596 → 3.738 / 2.000 → 2.084 |
| `data/sol_shield` | 825 → 478 | 22 → 27 cm | 20,3 → 13,9 m | 5.521 → 5.748 / 2.592 → 2.710 / 1.698 → 1.768 |
| `data/sol_pike` | 704 → 424 | 22 → 17 cm | 7,6 → 3,3 m | 5.192 → 5.410 / 2.600 → 2.712 / 1.700 → 1.774 |
| `data/sol_hook` | 550 → 296 | 20 → 12 cm | 6,9 → 2,6 m | 4.929 → 5.106 / 2.589 → 2.685 / 1.690 → 1.758 |
| `data/sol_sapper` | 601 → 363 | 24 → 26 cm | 8,9 → 6,0 m | 4.939 → 5.151 / 2.574 → 2.686 / 1.691 → 1.763 |
| `data/cursed_knight` | 161 → 39 | 9 → 6 cm | 1,1 → 0,2 m | 5.898 → 6.054 / 3.298 → 3.418 / 1.900 → 1.980 |
| `data/c_guardian` | 459 → 162 | 15 → 12 cm | 4,0 → 0,9 m | 6.996 → 7.174 / 3.599 → 3.707 / 1.997 → 2.081 |
| `close/c_guardian` | 1101 → 518 | 20 → 5 cm | 6,3 → 2,2 m | 25.995 → 26.379 / 1.200 → 1.244 / 665 → 697 |

Die Haltungen enthalten Zufall. Dieselbe Datei schwankte in zwei Läufen um bis zu 30 % (`ash_tyrant` 8,4 und 10,8 m). Kleine Unterschiede in der Tabelle sagen deshalb nichts.

- Höchstens 5 % mehr Dreiecke je Stufe, weiterhin ein Netz und kein zusätzlicher Zeichenaufruf.
- **Offene Kanten:** bei zehn Figuren keine neuen. `sol_shield` (5 bis 7 je Stufe), `sol_sapper` (8) und `sol_hook` (2, beide nur in der feinsten) haben am Schnitt welche dazubekommen; diese drei Vorlagen sind dort schon von Haus aus offen. In keinem der Bilder ist ein Loch zu sehen.
- **Ruhehaltung:** Jede Fläche bleibt, wo sie war. Koloss und Gruftwächter geben in der feinsten Stufe einige Dreiecke auf glatten Flächen ab, damit sie unter den 7.000 für Gegner bleiben. Im Bild ist kein Unterschied zu sehen.

## So funktioniert es

- **Angabe:** `"modular": true` in `angaben/<name>.json` schneidet beide Schultern. Feinangaben je Gelenk und Seite stehen in `docs/NEUGESTALTUNG.md`.
- **Aufruf:** `node tools/modelle/zerlegen.mjs <name>`, immer als letzter Schritt nach Händen und Entspannen. Gearbeitet wird an der fertigen `.bin`. **Rohmodelle sind für weitere Figuren nicht nötig**, und nachträgliche Farb- und Handkorrekturen bleiben erhalten.
- **Schnitt:** Die vorhandenen Gewichte sagen, was zu welchem Teil gehört. Dazwischen sucht ein kleinster Schnitt den kürzesten Weg durch Kehlen und Farbkanten. Die gröberen Stufen folgen dem Schnitt der feinsten.
- **Kappen:** Beide Seiten werden um den Drehpunkt gewölbt geschlossen und gegen bis zu 22 Drehungen aus dem Spiel geprüft, damit nichts durch das Nachbarteil stößt.
- **`teile.ts`** ließ sich nicht wiederverwenden: Es wählt Teile über Kästen am Rohmodell und lässt die Ränder offen.
- **Spielcode:** Punkte am Schnitt teilen sich ihre Schattierung (`format.ts`, `build.ts`), sonst sähe man die Naht. `src/render/figures/anim` ist unverändert.
- **Ausrüstung:** Getragene Schulterstücke mischten Arm- und Brustknochen und wären auf dem zerlegten Körper bis 5,7 cm gerutscht. An zerlegten Schultern liegen sie jetzt nur noch am Arm an (`gear/shell.ts`) und rutschen 0,14 cm, vorher 0,9 bis 1,4 cm.
- **Nahansicht:** Der Umriss kommt dort aus einer gröberen Stufe. Dreiecke am Schnitt bleiben darin weg, sonst ragten sie als schwarze Flächen aus der Schulter.
- **Werkzeuge:** `altneu.mjs` stellt zwei Stände untereinander, `schultern.mjs` misst die Dehnung an der Schulter für alle Figuren.

## Alle übrigen: weich lassen

Grundlage: Messung der Schulterdehnung an allen Zweibeinern, danach Bilder der Figuren mit Platten, Stein oder Holz.

- **Leicht besser, aber mit neuem Makel:** `glacier` (helle Scherbe unter der Achsel bei erhobenem Arm), `belfry_warden` und `sol_drum` (neue offene Kanten bei kleinem Gewinn).
- **Kein Unterschied zu sehen:** `forge_warden`, `cap_shield`, `chain_marshal`, `soul_eater`, `cap_quarter`, `cap_chainer`, `scarecrow`, `boat_warden`, `cap_ferryman`, `ember_fiend`, `mirror_bearer`, `crown_archer`.
- **Schlechter:** `councilman` (Ärmel löst sich von der Robe), `chain_smith` und `anchor_hauler` (Stufe in nackter Haut).
- **Nicht im Bild geprüft:** `eclipse_acolyte`.
- **Stoff, Robe, Fell:** `snow_lurker`, `mist_witch`, `fog_ringer`, `cloth_weaver`, `warmth_thief`, `snow_warden`, `bath_warden`, `wreck_bosun`, `tide_priest`, `chain_father`, `kiln_warden`, `oil_carrier`, `lodge_warden`, `rime_walker`, `sol_medic`, `sol_crossbow`, `bell_bearer`, `net_master`, `high_priest`, `raven_hunter`, `archive_warden`, `drowned_oracle`, `ash_shaman`, `lure_fisher`, `boat_warden`, `fog_singer`, `twin_image`, `dune_walker`, `town_crier`, `beam_carrier`, `frost_weaver`, `cap_twins`, `scarecrow`, `cap_drummer`, `tunnel_digger`, `shutter_guard`.
- **Bewohner, Begleiter und Filmfiguren:** alle `npc_*` außer Brannoc (siehe oben), `c_healer`, `c_hunter`, `c_arcanist`, `film_*`. Kuschel und Gizmo wurden nicht angefasst.
- **Dehnung an der Schulter unter etwa 1 m, nichts zu gewinnen:** `wreck_sailor`, `light_keeper`, `bell_footman`, `cap_surgeon`, `chain_master`, `crown_archer`, `fleet_captain`, `cap_ferryman`, `frost_nurse`, `ember_fiend`, `cap_watcher`, `drowned`, `shade`, `cap_powder`, `chain_daughter`, `candle_snuffer`, `wall_listener`, `cap_houndmaster`, `house_steward`, `soulcaller`, `arcanist`, `veil_walker`, `shadow_hunter`, `shadeling`, `cap_banner`, `lost`, `cellar_dweller`, `ruin_archer`, `eclipse_heart`.
- **Tiere ohne Arme:** `cave_bat`, `ice_hound`, `thorn_beast`, `war_hound`, `creek_eel`, `glass_beetle`, `hollow_stag`, `shell_crab`, `lamp_moth`, `night_moth`, `sand_jackal`, `storm_gull`, `npc_mule`.

`snow_lurker` (27,8 m) und `mist_witch` (18,9 m) dehnen sich an der Schulter am stärksten von allen. Zerlegen ist dort der falsche Weg. Ein Blick auf ihre Gewichte oder darauf, wie hoch sie die Arme heben, lohnt sich.

## Offen

- **Wer eine dieser Figuren neu umwandelt oder entspannt, muss sie danach neu zerlegen** (`zerlegen.mjs <name>`, immer zuletzt). Vor allem `guardian` und `c_guardian`, falls die Helden noch geändert werden. Ein Test meldet, wenn Angabe und Datei nicht zusammenpassen.
- **`mill_warden` hat in der Fernstufe keine Beine**, nur einen Block bis zum Boden. Das war schon vorher so. Der Schnitt sitzt dort rechts etwas tief, das Werkzeug warnt deshalb.

## Geprüft und nicht geprüft

- **Tests:** alle 2.020 aus `figures`, `modelle`, `film`, `bosses` und `laden` bestanden, darunter `griff`, `umkehr`, `sitz` und `lod`; `tsc` ohne Fehler. Neu ist `tests/modelle.zerlegen.test.ts` (15 Prüfungen).
- **Bilder auf dem Endstand:** Hieb 1, schwerer Hieb, Arme hoch und Tod bei allen zehn später ausgerollten Figuren von vorn und hinten. Laufen und Hieb 2 sind bei ihnen nur vor der letzten Korrektur der Gewichte angesehen, Laufen von vorn nur bei `sol_hook` und `cursed_knight`.
- **Probefiguren auf dem Endstand:** `colossus` und `tomb_guard` nur von vorn und ohne Hieb 2, `guardian` von vorn und hinten.
- **Fernstufe im Bild:** `colossus`, `mill_warden`, `fallen_guardian`, `sol_shield`, `wall_captain`. Die anderen acht sind dort nur gemessen.
- **Rüstung im Bild:** nur am Wächter. Die drei anderen Helden sind nicht zerlegt.
- **Im laufenden Spiel:** nur ein Standbild im Wald, darauf stehen `guardian` und `c_guardian` richtig da. Kämpfe sind dort nicht geprüft.
