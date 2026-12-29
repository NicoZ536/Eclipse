# Bewegungen der elf Hauptleute (Paket A5)

Grundlage: `docs/befunde/animationen-auftrag.md`. Überarbeitet sind je Figur Auftritt, Stand, Gang, alle Fähigkeiten, Phasenwechsel, Taumeln und Tod. Zeiten, Reichweiten, Warnflächen und Treffer der Simulation sind unverändert.

## Ergebnis in Zahlen

Gemessen mit `tools/modelle/schwung.mjs` (nur Phase 1, aus dem Stand), 65 Handlungen, vorher = `0840b95e`.

| | vorher | nachher |
| --- | --- | --- |
| Handlungen, in denen ein Fuß mehr als 5 cm gleitet | 49 | 9 |
| Fußgleiten, Median | 15 cm | 2 cm |
| Hüfte erreicht ihr Höchsttempo mindestens 40 ms vor der Waffe | 3 | 29 |
| Ausschwingen in der Erholung: Richtungswechsel der Brust, Mittel | 1,4 | 2,2 |
| dasselbe für den Kopf | 2,0 | 3,0 |
| Restbewegung nach dem Ende der Handlung, Median (Spalte „Ausklang“) | 0,21 | 0,12 |
| größter Ruck, Median | 35 rad/s | 34 rad/s |
| vom Werkzeug als auffällig gemeldet | 64 | 54 |

Zur Einordnung: Das Werkzeug meldet weiterhin die meisten Handlungen, meist mit „Hüfte führt nicht“ oder „kein Ausklang“. Bei gut der Hälfte der Handlungen führt die Hüfte also weiterhin nicht messbar: zum Teil gewollt (Schüsse, Rufe, Sprünge, Hannos Fechtweise), zum Teil bleibt dort Luft nach oben. „Kein Ausklang“ misst die Bewegung in den 0,3 s **nach** dem Ende der Handlung. Früher lief dort noch ein guter Teil der Rückkehr in den Stand, jetzt ist die Figur vorher ausgeschwungen. Deshalb habe ich zusätzlich mit einer nicht eingecheckten Hilfsmessung gezählt, wie oft Brust und Kopf in der Erholung die Richtung wechseln. Der größte Ruck ist im Mittel nicht kleiner geworden.

## Rechenzeit

`tests/figures.bench.ts`, 30 gleiche Figuren, Mikrosekunden je Figur und Bild, bester Lauf von vier, Alt und Neu abwechselnd gemessen.

| Figur | Phase 1 vorher | nachher | Phase 2 vorher | nachher |
| --- | --- | --- | --- | --- |
| Alma | 24,1 | 24,3 | 24,0 | 24,3 |
| Bodo | 29,6 | 29,4 | 29,8 | 29,6 |
| Selma | 40,1 | 40,3 | 39,7 | 40,7 |
| Hanno | 26,0 | 26,2 | 26,9 | 27,2 |
| Ottmar | 16,9 | 16,7 | 17,4 | 17,8 |
| Rurik | 35,0 | 34,0 | 34,1 | 33,4 |
| Gerlind | 35,4 | 36,3 | 36,3 | 36,7 |
| Baldur | 31,0 | 31,3 | 30,8 | 30,0 |
| Tjark | 23,8 | 23,3 | 23,6 | 22,9 |
| Imke | 30,5 | 31,1 | 30,1 | 30,7 |
| Veit | 26,1 | 26,9 | 26,4 | 26,9 |

Einzelne Läufe schwanken um einige Prozent; Unterschiede bis 3 % sind mit dieser Messung nicht zu trennen. Zwei Ausreißer habe ich behoben und nachgemessen: Selma lag zuerst 7 % höher (jetzt feste Listen statt neuer in jedem Bild, `captains_b_watcher.ts`), Ottmar in Phase 2 9 % höher (seine Hände lagen im neuen Stand zu nah am Bauch, das Herausdrücken kostete Zeit). Der eingecheckte Messstand lief so nicht mehr, weil die Hauptleute inzwischen nachgeladen werden; gemessen wurde mit einer nicht eingecheckten Abwandlung, die die Pakete vorher lädt und die Bossphase setzt.

## Gemeinsames Werkzeug

`src/render/figures/models/captains_force.ts` macht aus geschriebenen Haltungen einen Schlag mit Masse: Vorsprung von Füßen, Hüfte, Bauch und Brust vor der Waffe, weiterkriechende Spannung, abhebende Schritte statt Gleiten, Ausschwingen in abklingenden Wellen, dazu `flow` für die Szenen (Hüfte beginnt, Kopf und freie Hand kommen zuletzt). Alles wird beim Bau der Figur einmal gebacken.

Ergänzungen in gemeinsamen Dateien, alle ohne Wirkung auf andere Figuren:

- `anim/pose.ts`: `ClipOpt.post`, ein Nachbearbeitungsschritt beim Backen.
- `figure.ts`: Gibt es eine Bewegung `<fähigkeit>@2`, wird sie ab der zweiten Bossphase benutzt.
- `models/life_kit.ts`: `Life.late` für eine andere Haltung in Stand und Gang ab Phase 2; `@2`-Fassungen erben die Überlagerungen ihrer Grundfassung.

**Paketaufteilung.** Mit den neuen Bewegungen wuchs das Paket `hunts` auf 89,8 kB. Die Grenze von 85 kB blieb unangetastet. Stattdessen liegen Alma, Bodo, Selma, Hanno (mit Bildern) und Ottmar jetzt im eigenen Nachladepaket `posse`: `hunts` hat 46,7 kB, `posse` 33,1 kB, dazu kommen gemeinsam genutzte Bausteine. Beide laden nur, wenn das Jagdbrett offen ist (`stage.ts`). Dort laden wie bisher beide zusammen; die gesamte Ladung der Etappe ist also nicht kleiner geworden.

## Die Figuren

Messwerte je Handlung: Vorsprung der Hüfte vor der Waffe in ms (negativ = Hüfte später) · Fußgleiten in cm · Richtungswechsel von Brust/Kopf beim Ausschwingen.

### Alma (`cap_powder`)

**Idee.** Die Fässer auf ihrem Rücken wiegen mehr als sie: Jeder Stoß zieht sie zurück, sie rudert und fängt sich einen Schritt weiter hinten. Sie ist flink und schadenfroh, darum kommt zuerst die Glut, dann der Spaß: anpusten, Ohren zu, kichernd weghüpfen.

**Neu.** Zündstab mit Anpusten und Sprung, Fasswurf mit Ohrenzuhalten, Knallfrösche wie Würfel geschüttelt, Fußtritt mit schmerzendem Zeh. Zweite Phase: Satz mit gestrecktem Stab (`ap_poke@2`), Tanz mit dem Fass vor dem Wurf (`ap_barrel@2`), hüpfender Stand.

| Handlung | vorher | nachher |
| --- | --- | --- |
| `ap_poke` | 0 · 24 · 0/1 | 125 · 1 · 3/3 |
| `ap_barrel` | 0 · 27 · 1/1 | 100 · 3 · 2/3 |
| `ap_crackers` | -8 · 29 · 1/1 | 58 · 1 · 2/4 |
| `ap_fuse` | -8 · 6 · 0/1 | 125 · 1 · 0/2 |
| `ap_hop` | -58 · 19 · 3/1 | -58 · 19 · 3/3 |
| `ap_roll` | -8 · 28 · 1/2 | 0 · 9 · 1/3 |

Im laufenden Spiel angesehen: Fasswurf, Knallfrösche, Rückwärtssprung; Phasenwechsel; in Phase 2 Fasswurf mit Tanz und Rollfass.

![Alma vorher und nachher](animationen-A5-alma.jpg)

### Bodo (`cap_chainer`)

**Idee.** Er hat jahrelang gezogen: Jede Bewegung beginnt mit einem Schritt gegen die Last, dann erst kommt die Kette nach. Sie ist schwerer als seine Arme und schleppt ihn nach dem Schlag weiter.

**Neu.** Kettenschwung mit Gegenschritt, kreisende Hüfte unter den Doppelketten, Einholen in zwei Rückwärtsschritten, Stampfen aus dem Standbein auf die Ferse, stampfender Lauf mit Auslaufen. Zweite Phase ohne Joch: ganze Drehung mit den Ketten (`kn_swing@2`), aufgerichteter, offener Stand.

| Handlung | vorher | nachher |
| --- | --- | --- |
| `kn_swing` | -17 · 6 · 2/2 | 167 · 0 · 3/4 |
| `kn_lash` | -675 · 19 · 5/7 | -583 · 2 · 5/5 |
| `kn_shackle` | -8 · 21 · 0/1 | 50 · 1 · 1/2 |
| `kn_haul` | 0 · 22 · 1/3 | 142 · 1 · 3/3 |
| `kn_charge` | 0 · 8 · 2/3 | -983 · 1 · 4/3 |
| `kn_stomp` | -8 · 25 · 3/1 | 17 · 1 · 1/3 |

Im laufenden Spiel angesehen: Kettenschwung, Stampfen, Zusammenketten; Phasenwechsel; in Phase 2 Doppelketten und Zusammenketten.

![Bodo vorher und nachher](animationen-A5-bodo.jpg)

### Selma (`cap_watcher`)

**Idee.** Sparsam und ruhig: Sie kniet sich ein, stellt am Fernrohr nach, atmet aus und wird still. Der Rückschlag geht durch die Schulter in den ganzen Oberkörper; Nähe hasst sie und beantwortet sie mit dem Kolben.

**Neu.** Zielen in vier Schritten, Nachladen mit einem Ruck, Fächer mit Rückstoß je Bolzen, Kolbenstoß wie mit einem Ladestock, Korbruf mit hochgeschleudertem Arm und weitem Zeigebogen. Zweite Phase: weiterer Fächer (`tw_volley@2`), Kolben aus der ganzen Drehung (`tw_butt@2`), geduckt sichernder Stand.

| Handlung | vorher | nachher |
| --- | --- | --- |
| `tw_aim` | -25 · 10 · 1/3 | 0 · 1 · 3/3 |
| `tw_snap` | 50 · 15 · 1/3 | 0 · 2 · 1/3 |
| `tw_volley` | -8 · 5 · 1/3 | 8 · 5 · 3/5 |
| `tw_butt` | -8 · 20 · 0/1 | 92 · 1 · 0/1 |
| `tw_shift` | 0 · 9 · 1/1 | 17 · 9 · 1/1 |
| `tw_baskets` | -142 · 0 · 1/1 | 0 · 2 · 0/1 |

Im laufenden Spiel angesehen: Zielen, Fächer, Stellungswechsel; Phasenwechsel; in Phase 2 Fächer und Korbruf.

![Selma vorher und nachher](animationen-A5-selma.jpg)

### Hanno (`cap_twins`)

**Idee.** Fechtschule und Bühne: Der Arm führt, das hintere Bein schiebt erst danach, und jeder Hieb endet in einer Pose für sein Publikum. Die Spiegelbilder sind nicht wach und bleiben steif.

**Neu.** Gruß und Binden vor dem Ausfall, echte Finte (halb vor, zurück, umtreten, stoßen), tiefe Verneigung mit Rückstich, Scherbenwurf aus dem Schritt. Keine eigenen Fassungen für die zweite Phase, siehe „Absichtlich so“.

| Handlung | vorher | nachher |
| --- | --- | --- |
| `ha_lunge` | -8 · 6 · 1/1 | 17 · 1 · 1/1 |
| `ha_bow` | -17 · 23 · 2/3 | 8 · 2 · 2/3 |
| `ha_shards` | 0 · 50 · 0/2 | 150 · 1 · 0/2 |
| `ha_split` | 0 · 2 · 0/1 | 0 · 2 · 0/0 |
| `ha_feint` | -8 · 16 · 1/1 | 8 · 1 · 1/1 |
| `ha_swap` | -117 · 15 · 4/4 | -117 · 3 · 4/4 |

Im laufenden Spiel angesehen: Ausfall, Dreiteilung, Finte mit beiden Bildern; Phasenwechsel; in Phase 2 Verneigung und Ausfall.

![Hanno vorher und nachher](animationen-A5-hanno.jpg)

### Ottmar (`cap_quarter`)

**Idee.** Alles kommt aus dem Bauch: Er geht voraus und kommt zuletzt zur Ruhe. Schlüsselbund und Kelle hängen an ihm wie an einem Kreisel.

**Neu.** Schlüssel pendeln erst zur falschen Seite und reißen ihn dann herum, Kelle mit Vorkosten, Kramen im Pelz mit ertapptem Blick, Bauchplatscher mit zwei Armschwüngen, Schwindel nach dem Rollen. Zweite Phase: Kreisel aus Pelz (`ot_keys@2`), stampfender, frierender Stand.

| Handlung | vorher | nachher |
| --- | --- | --- |
| `ot_keys` | -8 · 4 · 1/2 | 117 · 1 · 3/4 |
| `ot_ladle` | 0 · 14 · 1/1 | 125 · 2 · 3/3 |
| `ot_belly` | -67 · 64 · 3/1 | -58 · 64 · 3/3 |
| `ot_stores` | 0 · 13 · 1/1 | 117 · 1 · 1/2 |
| `ot_tumble` | 533 · 36 · 2/2 | 0 · 37 · 3/4 |
| `ot_dress` | 0 · 2 · 1/1 | 0 · 1 · 1/1 |

Im laufenden Spiel angesehen: Schlüssel, Kelle, Vorräte; Phasenwechsel; in Phase 2 Vorräte (danach wurde nur sein Stand in Phase 2 noch einmal verändert).

![Ottmar vorher und nachher](animationen-A5-ottmar.jpg)

### Rurik (`cap_houndmaster`)

**Idee.** Er bewegt sich geduckt wie seine Hunde und hält die Linke mit dem Beißärmel vor. Die Peitsche knallt nicht im Schlag, sondern im Zurückzupfen.

**Neu.** Peitschenhieb mit Kraftkette und Zupfen, „Fass!“ mit Schenkelklatschen und Zeigen aus dem ganzen Leib, Leinenwurf, Lauf in Sätzen wie ein Hund. Zweite Phase: Drehung vor dem Knall (`rk_leash@2`), tieferer Stand mit ruckendem Kopf.

| Handlung | vorher | nachher |
| --- | --- | --- |
| `rk_leash` | 0 · 3 · 1/1 | 0 · 3 · 2/2 |
| `rk_three` | 8 · 4 · 3/4 | 42 · 3 · 3/4 |
| `rk_whistle` | -17 · 1 · 2/3 | -17 · 1 · 4/3 |
| `rk_fetch` | -8 · 45 · 1/1 | 117 · 0 · 2/1 |
| `rk_snare` | 0 · 49 · 0/1 | 117 · 1 · 1/2 |
| `rk_run` | 933 · 24 · 1/2 | -17 · 23 · 4/4 |

Im laufenden Spiel angesehen: Pfiff, „Fass!“, Leinenschlag; Phasenwechsel; in Phase 2 Peitschenknall und Leinenschlag.

![Rurik vorher und nachher](animationen-A5-rurik.jpg)

### Gerlind (`cap_banner`)

**Idee.** Mit der Fahne schreitet sie wie auf dem Platz: Hacken zusammen, Kinn hoch, Gruß. Mit dem Säbel ficht sie gelernt, den linken Arm im Rücken; ohne Helm vergisst sie beides.

**Neu.** Gruß vor jeder Fahnenbewegung, Stoß mit der Spitze voraus auf das Ziel, voller Fahnenkreis, Einrammen aus dem Sprung, zwei Hiebe über Kreuz. Zweite Phase: Stoß aus der Hocke (`gl_pole@2`), bodentiefes Mähen (`gl_wave@2`), beidhändige Drehung (`gl_sabre@2`), vorgebeugter Stand ohne Gruß.

| Handlung | vorher | nachher |
| --- | --- | --- |
| `gl_pole` | 0 · 20 · 2/1 | 150 · 1 · 1/3 |
| `gl_wave` | -42 · 38 · 1/1 | -433 · 4 · 2/2 |
| `gl_plant` | -8 · 4 · 2/2 | 58 · 4 · 2/3 |
| `gl_sabre` | -8 · 30 · 1/2 | 25 · 4 · 1/4 |
| `gl_pennant` | -8 · 51 · 0/1 | 117 · 0 · 0/1 |
| `gl_vault` | -17 · 11 · 6/8 | 892 · 4 · 6/6 |

Im laufenden Spiel angesehen: Einrammen, Säbel neben der gesteckten Fahne, Fahnenkreis; Phasenwechsel; in Phase 2 Säbel und Stabsprung.

![Gerlind vorher und nachher](animationen-A5-gerlind.jpg)

### Baldur (`cap_shield`)

**Idee.** Das Tor wiegt so viel wie er: Er schleift, stemmt und wirft sich dahinter, und die Masse nimmt ihn mit. Danach braucht er Zeit.

**Neu.** Stoß mit Nachschritt, Tor heben in zwei Zügen (der erste Hub reicht nur bis zum Knie), Herumreißen wie ein Hammerwerfer, Brett mit dem Fuß losgerissen, stampfender Lauf mit Aufprall am eigenen Tor. Zweite Phase: Schaufeln von unten (`bd_bash@2`), Brett aus der Drehung (`bd_planks@2`), Schulterschub, schnaufender Stand.

| Handlung | vorher | nachher |
| --- | --- | --- |
| `bd_bash` | -8 · 50 · 1/1 | 25 · 0 · 3/5 |
| `bd_gate` | -8 · 9 · 3/3 | 242 · 2 · 5/5 |
| `bd_ram` | -8 · 8 · 2/1 | 192 · 11 · 5/6 |
| `bd_shove` | -50 · 12 · 2/2 | -100 · 1 · 4/5 |
| `bd_swing` | -8 · 25 · 2/2 | 25 · 2 · 2/2 |
| `bd_planks` | -8 · 5 · 0/1 | 133 · 1 · 1/2 |

Im laufenden Spiel angesehen: Rammen, Herumreißen, Taumeln; Phasenwechsel; in Phase 2 Torschub und Tor zuschlagen.

![Baldur vorher und nachher](animationen-A5-baldur.jpg)

### Tjark (`cap_drummer`)

**Idee.** Der Bauch führt, die Arme sind kurz und schnell, und er zählt sich ein: Erst auf drei kommt der Schlag. Zwischen den Angriffen trommelt er weiter.

**Neu.** Zwei Hiebe auf dem Takt, fliegender Bauchstoß, Wurf mit Dirigieren, Gleichschritt mit hohen Knien. Zweite Phase: Drehung um die Trommel (`tj_mallet@2`), Kegeln aus der Kniebeuge (`tj_throw@2`), schunkelnder Stand.

| Handlung | vorher | nachher |
| --- | --- | --- |
| `tj_mallet` | -17 · 19 · 2/2 | 8 · 2 · 3/4 |
| `tj_belly` | -17 · 14 · 2/1 | 8 · 3 · 6/5 |
| `tj_roll` | 8 · 0 · 1/3 | 8 · 0 · 1/3 |
| `tj_throw` | 0 · 7 · 1/2 | 125 · 4 · 2/2 |
| `tj_march` | -242 · 14 · 0/1 | 0 · 4 · 1/3 |

Im laufenden Spiel angesehen: zwei Hiebe, Trommelwirbel; Phasenwechsel; in Phase 2 Hiebe mit Drehung und Gleichschritt.

![Tjark vorher und nachher](animationen-A5-tjark.jpg)

### Imke (`cap_ferryman`)

**Idee.** Sie steht breit wie auf dem Floß und verlagert vor allem anderen das Gewicht, als schwankte der Boden. Gestoßen wird aus den Beinen, gezogen mit dem Rücken.

**Neu.** Stakstoß mit früh liegender Spitze, Fegen aus dem Seegang, Einholen in Zügen, Bugwelle über die Schulter, Rutschen mit ruderndem Arm und Fangen. Zweite Phase: einhändiger Stoß mit dem Anker als Gegengewicht (`im_pole@2`), ganzer Kreis in der Hocke (`im_sweep@2`), schwankender Stand ohne Umhang.

| Handlung | vorher | nachher |
| --- | --- | --- |
| `im_pole` | 0 · 16 · 1/1 | 150 · 1 · 1/4 |
| `im_sweep` | 25 · 3 · 2/2 | 67 · 3 · 2/3 |
| `im_anchor` | 0 · 36 · 2/3 | 200 · 0 · 2/3 |
| `im_haul` | -17 · 37 · 0/1 | 42 · 3 · 2/2 |
| `im_glide` | -100 · 15 · 4/4 | -1050 · 6 · 3/6 |
| `im_tide` | -8 · 3 · 0/1 | 108 · 3 · 2/3 |

Im laufenden Spiel angesehen: Ankerwurf, Rutschen, Taumeln; Phasenwechsel; in Phase 2 Ankerwurf und Rutschen.

![Imke vorher und nachher](animationen-A5-imke.jpg)

### Veit (`cap_surgeon`)

**Idee.** Sparsame, genaue Gesten: Er misst ab, bevor er schneidet, und macht keinen Schritt zu viel. Nur die Säge führt er mit aller Kraft; überdosiert zuckt er.

**Neu.** Abmessen vor dem Schnitt, Säge mit Aufstemmen und drei Zügen, Spritzen gegen das Licht geprüft, Ätherflasche aus der vollen Drehung, Medizin wie auf einem Ball verteilt. Zweite Phase: Skalpell und Säge im Wechsel (`vt_scalpel@2`), zuckender, schiefer Stand.

| Handlung | vorher | nachher |
| --- | --- | --- |
| `vt_scalpel` | 0 · 30 · 1/3 | 8 · 4 · 2/3 |
| `vt_saw` | -17 · 5 · 3/9 | -25 · 1 · 6/8 |
| `vt_syringe` | 0 · 49 · 1/1 | 108 · 2 · 1/2 |
| `vt_ether` | 0 · 41 · 1/0 | 0 · 5 · 1/2 |
| `vt_flasks` | 0 · 1 · 0/1 | 0 · 0 · 1/1 |
| `vt_step` | -42 · 5 · 1/1 | -42 · 5 · 1/1 |

Im laufenden Spiel angesehen: Medizin, Säge, Spritzen; Phasenwechsel; in Phase 2 Satz zurück und Spritzen (dabei meist außerhalb des Bildes).

![Veit vorher und nachher](animationen-A5-veit.jpg)

## Zweiter Durchgang: die fünf schwächsten Bewegungen

Ausgewählt nach einer Durchsicht aller 65 Fähigkeiten in Phase 2 aus der Spielkamera, in 1/60-Sekunden-Schritten um den Treffer.

1. **Baldur, Torschub (`bd_shove`):** Von vorn war nur ein stehendes Tor zu sehen. Jetzt steht er mit der linken Schulter dahinter, der rechte Arm schwingt frei nach hinten, der Leib ist neben dem Holz lesbar. Dabei behoben: Das Tor kippte beim Bremsen flach, und der vordere Fuß stach hindurch.
2. **Baldur, Rammen (`bd_ram`):** hebt das Tor vor dem Lauf an und lehnt sich zurück; im Lauf arbeiten Schultern und Tor doppelt so stark gegeneinander.
3. **Tjark, Bauchstoß (`tj_belly`):** hebt mit beiden Füßen ab, die Arme stehen wie Flügel ab, dann landet alles auf einmal.
4. **Veit, Ätherflasche (`vt_ether`):** Ausholen und Durchschwung aus voller Drehung, die Säge schwingt als Gegengewicht.
5. **Selma, Korbruf (`tw_baskets`):** geht in die Knie, schleudert den Arm nach oben und weist weit im Bogen.

## Geprüft

- Vergrößert angesehen: alle Fähigkeiten von vorn, die Schläge zusätzlich von hinten in engen Schritten, alle in Phase 2 aus der Spielkamera; Auftritt, Phasenwechsel, Taumeln und Tod sowie Stand und Gang in beiden Phasen von vorn und von hinten.
- Dabei gefunden und behoben: Beim Taumeln stieß Selmas Armbrust in den Boden, sprang von einer Seite zur anderen und stach durch den Mantel. Das war schon vor dieser Arbeit so. Sie hält sie jetzt schützend vor sich.
- Im laufenden Spiel: echte Karte, echte Regeln, vom Gegnerverstand ausgelöste Angriffe, die Uhr in festen Schritten. Der Held war unverwundbar und wurde in Reichweite gehalten, der Hauptmann mit wenig Leben in die zweite Phase gebracht. Der Weg vom Jagdbrett zum Versteck ist dabei nicht mitgelaufen.
- `npx tsc --noEmit` sauber; `tests/figures`, `tests/render.motion`, `tests/modelle.spannung`, `tests/laden`, `tests/render.stage`, `tests/render.herd` und `tests/world.parts` bestanden. Kein Test und keine Grenze wurde geändert.

## Absichtlich so

- **Hanno hat keine eigenen Fassungen für die zweite Phase.** Seine Spiegelbilder spielen dieselben Bewegungen; jede Abweichung verriete den Echten. Bei ihm führt der Arm und nicht die Hüfte, deshalb meldet das Messwerkzeug bei ihm fast immer „Hüfte führt nicht“.
- **Selmas Zielen steht rund eine Viertelsekunde still**, bevor der Schuss fällt.
- **Fußgleiten an Stellen ohne Bodenhaftung:** Bauchplatscher und Rollen bei Ottmar, Almas Rückwärtssprung, die Läufe von Rurik und Baldur, die das Werkzeug auf der Stelle misst.

## Offen

- Nicht im laufenden Spiel gesehen: die Fähigkeiten, die oben je Figur fehlen, außerdem Gang und Tod. Diese kenne ich nur aus dem Prüfstand.
- Auftritt, Phasenwechsel, Taumeln und Tod sind im Ablauf dieselben Szenen wie vorher. Neu sind Reihenfolge der Glieder und Schritte; neue Haltungen haben dort nur Baldurs Phasenwechsel und Selmas Taumeln. Der Unterschied ist entsprechend kleiner als bei den Angriffen.
- Nicht auf einem echten Telefon angesehen.
