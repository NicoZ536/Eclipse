# Figuren aus starren Einzelteilen: Probe an vier Figuren

Stand 28.12. Frage: Verziehen sich Platten, Ärmel und Schultern weniger, wenn das Modell in Teile zerlegt und jedes Teil starr an seinen Knochen gesetzt wird?

## Ergebnis

**Ja, aber nur an der Schulter.** Dort dreht der Arm so weit, dass weiche Gewichte Platten und Brust mitziehen. Überall sonst sieht weich gleich gut oder besser aus.

| Figur | Urteil | Eingebaut |
|---|---|---|
| `colossus` | **besser**, größter Gewinn: Schulterblöcke bleiben Steine, die Brust zieht sich nicht mehr zu den Armen | ja, beide Schultern |
| `tomb_guard` | **besser**: Schulterblöcke behalten Form und Kanten, auch von hinten | ja, beide Schultern |
| `guardian` | **besser** bei erhobenem Arm (Brustharnisch riss in helle Zacken auf), sonst gleich | ja, beide Schultern, Spiel- und Nahdatei |
| `npc_brannoc` | ganz zerlegt **schlechter** (Schürze reißt auf), nur am Metallarm **gleich** | nein |

Ganz zerlegt, wie ursprünglich gedacht, war keine der vier Figuren am besten:

- **Knie:** Beim Beugen klafft der Schnitt vorn auf, und die Kappe wird sichtbar.
- **Hüfte:** Der Schnitt läuft durch Schurz, Rock oder Beintaschen.
- **Ellbogen und Handgelenk:** beim Gruftwächter kein Unterschied, beim Koloss gröber als vorher. Beim Wächter wirkte der Ellbogen klobiger.

## Bilder

Je Paar oben alt, unten neu, gleicher Zeitpunkt und gleiche Fassung der Bewegung.

### Koloss

![Koloss aus vier Richtungen](figuren-module/koloss-vier-richtungen.jpg)
![Koloss in allen Abläufen](figuren-module/koloss-ablaeufe.jpg)

### Gruftwächter

![Gruftwächter aus vier Richtungen](figuren-module/gruftwaechter-vier-richtungen.jpg)
![Gruftwächter in allen Abläufen](figuren-module/gruftwaechter-ablaeufe.jpg)

### Wächter

Nahansicht bei erhobenem Arm, links alt, rechts neu:

![Schulter des Wächters von nah](figuren-module/waechter-nah.jpg)
![Wächter aus vier Richtungen](figuren-module/waechter-vier-richtungen.jpg)
![Wächter in allen Abläufen](figuren-module/waechter-ablaeufe.jpg)
![Wächter mit Helm, Brust- und Beinstück](figuren-module/waechter-ausruestung.jpg)

Gegenprobe, warum die Beine weich bleiben: Zerlegt (unten) steht am Knie die dunkle Kappe hervor.

![Wächter mit zerlegtem Knie](figuren-module/waechter-knie-zerlegt.jpg)

### Brannoc

Ganz zerlegt (unten) reißt die Schürze an der Hüfte auf:

![Brannoc ganz zerlegt](figuren-module/brannoc-ganz-zerlegt.jpg)

Nur der Metallarm zerlegt, kein Gewinn zu sehen:

![Brannoc mit zerlegtem Metallarm](figuren-module/brannoc-metallarm.jpg)

## Messwerte

`node tools/modelle/entspannen.mjs <name> --messen` über alle Haltungen des Spiels, bezogen auf die Dateien vor und nach dem Zerlegen. Gezählt sind Kanten, die sich weiter dehnen als erlaubt.

| Datei | Kanten | längste | Summe | Dreiecke nah / Spielansicht / fern |
|---|---|---|---|---|
| `data/colossus` | 493 → 261 | 31 → 20 cm | 12,1 → 5,0 m | 6.799 → 6.945 / 2.599 → 2.657 / 1.697 → 1.743 |
| `data/tomb_guard` | 306 → 183 | 19 → 18 cm | 3,0 → 2,1 m | 6.239 → 6.249 / 2.599 → 2.691 / 1.999 → 2.077 |
| `data/guardian` | 394 → 218 | 14 → 14 cm | 3,1 → 2,2 m | 7.000 → 7.172 / 3.800 → 3.932 / 2.100 → 2.200 |
| `close/guardian` | 472 → 349 | 8 → 8 cm | 1,7 → 1,7 m | 25.998 → 26.310 (gröbere Listen nur für den Umriss) |

- Höchstens 5 % mehr Dreiecke, weiterhin ein Netz und kein zusätzlicher Zeichenaufruf.
- Kein neues Loch: In allen Stufen gibt es so viele offene Kanten wie vorher (Wächter 0, Koloss und Gruftwächter je 3 aus der Vorlage).
- Ruhehaltung: Beim Wächter bleibt jede Fläche, wo sie war. Koloss und Gruftwächter geben in der feinsten Stufe einige Dreiecke auf glatten Flächen ab, damit sie unter den 7.000 für Gegner bleiben. Im Bild ist kein Unterschied zu sehen.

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

## Empfehlung für die übrigen Figuren

Grundlage: Messung der Schulterdehnung an allen Zweibeinern, dazu eine Bildprobe an zwölf Figuren (erhobene Arme und schwerer Hieb, nur schräg von vorn). Nichts davon ist eingebaut.

![Probe: vier Gewinner, unten zwei Fälle, die schlechter werden](figuren-module/probe-weitere.jpg)

### Modular an den Schultern (8, in der Probe besser)

| Figur | Dehnung an der Schulter | Anmerkung |
|---|---|---|
| `ash_tyrant` | 4,6 m | Schulterplatten mit Dornen bleiben ganz. Datei 145,9 von erlaubten 150 kB |
| `fallen_guardian` | 1,6 m | deutlich besser bei erhobenem Arm |
| `mill_warden` | 4,5 m | Schulterplatten verschwanden vorher in der Brust |
| `sol_shield` | 8,9 m | Harnisch bleibt glatt |
| `wall_captain` | 2,8 m | Brustplatte bleibt glatt |
| `sol_pike` | 3,3 m | helle Risse unter dem Arm weg |
| `glacier` | 7,1 m | brauner Riss an der Achsel weg, sonst ähnlich |
| `belfry_warden` | 1,1 m | kleiner Gewinn |

### Nur Platten starr (Kandidaten, nicht im Bild geprüft)

`cap_quarter`, `cap_chainer`, `sol_sapper`, `sol_hook`, `sol_crossbow`, `mirror_bearer`, `cursed_knight`, `eclipse_acolyte`, `soul_eater`, `sol_drum`, `forge_warden`, `chain_marshal`, `cap_shield`, `npc_brannoc` (Metallarm).

Diese Figuren tragen einzelne harte Teile auf Stoff oder Leder. Einen Weg, der nur eine Platte versteift und den Stoff darunter weich lässt, gibt es noch nicht. Er lohnt erst, wenn jemand an einer dieser Figuren einen Fehler sieht: Die meisten dehnen sich an der Schulter um weniger als 2 m.

### So lassen (alle übrigen)

- **In der Probe schlechter:** `councilman` (Ärmel löst sich von der Robe), `chain_smith` und `anchor_hauler` (Stufe in nackter Haut). `c_guardian`: etwa gleich, der Pelzkragen wird klobig.
- **Stoff, Robe, Fell:** `snow_lurker`, `mist_witch`, `fog_ringer`, `cloth_weaver`, `warmth_thief`, `snow_warden`, `bath_warden`, `wreck_bosun`, `tide_priest`, `chain_father`, `kiln_warden`, `oil_carrier`, `lodge_warden`, `bell_bearer`, `net_master`, `high_priest`, `raven_hunter`, `archive_warden`, `drowned_oracle`, `ash_shaman`, `lure_fisher`, `boat_warden`, `fog_singer`, `twin_image`, `dune_walker`, `town_crier`, `beam_carrier`, `frost_weaver`, `cap_twins`, `scarecrow`, `cap_drummer`, `tunnel_digger`, `shutter_guard`.
- **Bewohner, Begleiter und Filmfiguren:** alle `npc_*` außer Brannoc (siehe oben), `c_healer`, `c_hunter`, `c_arcanist`, `film_*`. Kuschel und Gizmo wurden nicht angefasst.
- **Dehnung an der Schulter unter etwa 1 m, nichts zu gewinnen:** `wreck_sailor`, `light_keeper`, `sol_medic`, `bell_footman`, `cap_surgeon`, `chain_master`, `crown_archer`, `fleet_captain`, `cap_ferryman`, `frost_nurse`, `ember_fiend`, `cap_watcher`, `drowned`, `rime_walker`, `shade`, `cap_powder`, `chain_daughter`, `candle_snuffer`, `wall_listener`, `cap_houndmaster`, `house_steward`, `soulcaller`, `arcanist`, `veil_walker`, `shadow_hunter`, `shadeling`, `cap_banner`, `lost`, `cellar_dweller`, `ruin_archer`, `eclipse_heart`.
- **Tiere ohne Arme:** `cave_bat`, `ice_hound`, `thorn_beast`, `war_hound`, `creek_eel`, `glass_beetle`, `hollow_stag`, `shell_crab`, `lamp_moth`, `night_moth`, `sand_jackal`, `storm_gull`, `npc_mule`.

`snow_lurker` (27,8 m) und `mist_witch` (18,9 m) dehnen sich an der Schulter am stärksten von allen. Zerlegen ist dort der falsche Weg. Ein Blick auf ihre Gewichte oder darauf, wie hoch sie die Arme heben, lohnt sich.

### Aufwand

Je Figur eine Zeile in den Angaben und 10 bis 40 Sekunden Rechenzeit, dazu das Durchsehen der Bilder aus vier Richtungen und bei Helden der Nahansicht. Das Ansehen ist der eigentliche Aufwand: Die Messung unterscheidet nicht zwischen Robe und Platte. Gegner mit Waffe brauchen meist `most`, damit sie unter 7.000 Dreiecken bleiben.

## Geprüft und nicht geprüft

PRUEFUNG
