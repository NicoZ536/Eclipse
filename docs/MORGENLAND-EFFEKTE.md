# Land im Morgen – Effekte und Zonen

Was die Simulation der Gegner und Bosse meldet und wie es aussehen soll. Quelle: `data/enemies/morningland.ts`, `sim/ai/morning.ts`, `data/bosses/{cloth_weaver,house_steward}.ts`, `sim/ai/bosses/{daylight,cloth_weaver,house_steward}.ts`.
Stil: `GRAFIKSTIL.md`. Rot nur an Angriffen. Zonen mit Tag `mark` tun nicht weh und bleiben ohne Rot. „Angriff“ heißt: Warnfläche, die sich bis `arm` füllt, danach der Einschlag.
Material überall: Leinen (Papierweiß `#efe6d2`, Schatten Taubenblau), Wachs (fast Schwarz mit Pflaumenglanz), altes Holz, Stroh (Weizengold), Messing.

## Woran man den Zustand erkennt (`mem` wird nicht übertragen)
| Figur | Sichtbar an | Bedeutung |
|---|---|---|
| `veil_walker` | `shield > 0` | Er trägt sein Tuch und ist vor Licht geschützt. Bei 0 fällt es (`veil_torn`), danach ohne Tuch zeichnen, für immer |
| `shutter_guard` | `guarding`, Clip `guard` | Laden vorn, Treffer prallen ab. Status `sunstruck`: Laden hängt am Arm herab |
| `night_moth` | Status `sunstruck` | im Licht: flattert hektisch. Schwebt immer in Brusthöhe, `y` bleibt 0 |
| `scarecrow` | Aktion `null` und reglos, bis `scarecrow_wakes` | steht im Feld, wackelt höchstens im Wind; danach Clip `spawn` 1 s: Sie reißt sich vom Pfahl los |
| `cloth_weaver` | Status `sunstruck`, Fähigkeit `me_mend` | im Licht fransen ihre Fäden aus, sie verliert doppelt so schnell Haltung |
| `house_steward` | Zone `black_candles`, `boss.phase`, Aktion `stagger` über 6 s = kniet | siehe dort. Phase 3: hält sich die Augen zu |

## AnimClips je Figur
| Figur | Angriffe (Clip, Ausholen) | sonst |
|---|---|---|
| `veil_walker` | `vk_grasp` Zugreifen (attack1, 0,55 s) · `vk_smother` Unter das Tuch ziehen (slam, 0,95 s) | idle, walk, run, hit, stagger, spawn, death |
| `shutter_guard` | `ld_shove` Laden vorstoßen (thrust, 0,6 s) · `ld_crush` Laden niederschlagen (slam, 1,05 s) | dazu guard |
| `night_moth` | `nm_sting` Rüsselstich (attack1, 0,45 s) · `nm_dive` Sturzflug (leap, 0,65 s) · `nm_dust` Staubiger Vorbeiflug (dash, 0,6 s) | wie oben |
| `candle_snuffer` | `ks_pole` Lange Stange (thrust, 0,75 s) · `ks_smoke` Rauchkugeln (cast, 0,85 s) · `ks_wax` Heißes Wachs (castGround, 0,6 s) · `ks_snuff` Licht löschen (castGround, 2,4 s: Er streckt die Stange langsam zum hellen Platz) | wie oben |
| `bell_footman` | `bf_ring` Zum Dienst läuten (channel, 0,9 s, dann 3 s) · `bf_chime` Schriller Ton (castUp, 0,6 s) · `bf_board` Klingelbrett (attack1, 0,5 s) | wie oben |
| `scarecrow` | `vs_sweep` Balken schwingen (sweep, 1 s) · `vs_slam` Mit beiden Armen (slam, 1,2 s) · `vs_crows` Krähen werfen (throw, 0,95 s) | spawn = Aufwachen |
| `cloth_weaver` | `me_sweep` Vier Arme (sweep, 0,95 s) · `me_flap` Weg von mir (roar, 1 s, Tuch schlägt auf wie Flügel) · `me_shuttle` Weberschiffchen (throw, 0,95 s, dann 0,95 s warten, bis es umkehrt) · `me_lanes` Fadenbahnen (throw, 0,85 s) · `me_threads` Fäden spannen (castGround, 1 s) · `me_shroud` Tuch fallen lassen (castGround, 0,8 s) · `me_mend` Tuch wieder aufhängen (channel, 2,2 s, ungeschützt) · `me_call` Kommt unter mein Tuch (summon, 1,1 s, nur Phase 2) | roar (Auftritt, Phasenwechsel), stagger, death |
| `house_steward` | Phase 1 und 2: `al_sweep` Leuchter schwingen (sweep, 1 s, seltener auch in Phase 3) · `al_thrust` Bitte zurücktreten (thrust, 0,9 s) · `al_rows` Alle in eine Reihe (castGround, 1 s) · `al_close` Licht aussperren (castUp, 1,7 s, ungeschützt) · `al_curfew` Alle Läden zu (castUp, 2 s) · `al_staff` Nach den Dienern rufen (summon, 1,1 s). Immer: `al_slam` Ruhe im Haus (slam, 1,15 s) · `al_wax` Schwarzes Wachs (castUp, 0,85 s). Ab Phase 2: `al_keys` Schlüsselbund werfen (throw, 1 s). Nur Phase 2: `al_curtain` Vorhang an sich reißen (castGround, 0,95 s, hält 1,5 s). Nur Phase 3: `al_blind` Blind um sich schlagen (sweep, 0,9 s, dann 2,1 s lang vier Hiebe bei 0,85 / 1,25 / 1,65 / 2,05 s) · `al_grief` Es war mein Befehl (roar, 1,2 s) | roar, stagger (6 s = knien), death |

## Zonen (`look`)
**Licht und Schatten (alle `mark`)**
| look | Form, Dauer | Bedeutung |
|---|---|---|
| `shade_falling` | Kreis 2,2 m am hellen Platz, `life` 1,75–2,45 s, endet sofort bei Störung | Hier wird gleich zugehängt: dunkler Stoffschatten wächst von außen nach innen, Fortschritt = `t / life`. Muss auf hellem Boden auffallen, deshalb tiefes Pflaume mit flatterndem Rand |
| `shade_cloth` | am Tuch Kreis 1,5 m, am Laden Rechteck 2,4 × 4 m in Blickrichtung `rot`; bleibt, bis jemand wieder öffnet | darübergeworfenes Tuch mit Falten auf dem Boden, Leinen im Schatten. Verschwindet beim Öffnen (dann kommt `cloth_torn` oder `shutter_open`) |
| `black_candles` | Kreis 2 m, folgt Albrecht, dauerhaft | `progress` = wie dunkel der Raum ist: 1 alles dunkel, 0 alles hell, Stufen von einem Achtel. Seine sechs schwarzen Kerzen brennen mit dunkler Flamme, je heller der Raum, desto mehr davon gehen aus. Beim Phasenwechsel kurz weg |

**Gegner**
| look | Form, Dauer | Bedeutung |
|---|---|---|
| `wing_dust` | Kreis 1,5 m, `arm` 0,6 s, dann 2,4 s | Angriff: blasser Flügelstaub sinkt herab und glitzert, schadet alle 0,6 s |
| `wax_pool` | Kreis 2,1 m, `arm` 0,95 s, dann 3,5 s | Angriff: Wachslache, zäh, erstarrt am Ende vom Rand her, schadet und bremst |
| `bell_circle` | Kreis 9 m, folgt dem Diener, 3 s, `mark` | So weit hört man ihn: dünner Messingring, der mit jedem `house_bell` zittert. Endet bei Störung |
| `bell_tone` | Kreis 1,9 m, `arm` 0,9 s | Angriff: Ton staucht sich zusammen und zerspringt, feine Messingringe |
| `straw_drop` | Kreis 1,6 m, `arm` 0,85 / 1,05 s | Angriff: Strohbündel fällt herab, Halme spritzen |

**Mechthild**
| look | Form, Dauer | Bedeutung |
|---|---|---|
| `thread_lane` | Rechteck 14 × 1,7 m ab ihren Füßen, `arm` ab 1 s, je Bahn 0,22 s später | Angriff: Stoffbahn rollt sich ab und schlägt auf |
| `floor_thread` | Rechteck quer durch den Raum, 0,5 m breit, `arm` 0,6 s, dann 7 s, `mark` | gespannter Faden kniehoch über dem Boden. Bremst, tut nicht weh. Im Licht schlaff und ausgefranst: Dort hält er niemanden |
| `thread_snap` | gleiche Lage, 1,1 m breit, `arm` ab 2,4 s, je Faden 0,25 s später | Angriff, Phase 2: Faden wird hochgerissen, peitscht |
| `falling_cloth` | Kreis 2,2 m, `arm` ab 1,1 s | Angriff: Tuch segelt herab und begräbt, wer darunter steht (hält 0,8 s fest) |
| `cloth_gust` | zwei Ringe 5,6–7,2 m und 8,8–10,4 m, `arm` 0,85 / 1,35 s | Angriff, Phase 2: Stoffwelle läuft nach außen |

**Albrecht**
| look | Form, Dauer | Bedeutung |
|---|---|---|
| `wax_run` | Rechtecke 0,8 × 1,8 m nacheinander, eine Reihe, ab Phase 2 drei | Angriff: schwarzes Wachs bricht in Klumpen auf |
| `wax_drop` | Kreis 1,9 m, `arm` ab 1 s | Angriff: großer schwarzer Tropfen fällt, Krone aus Wachs |
| `carpet_run` | sechs Bahnen quer durch die Arena, 34 × 5,3 m, `arm` 1,7 s (1., 3., 5.) und 3,3 s (2., 4., 6.) | Angriff: Läufer mit Bordüre rollt aus und schnalzt hoch |
| `keys_landing` | Kreis 2,6 m, `arm` 1,05 s | Angriff: Schatten des Schlüsselbunds, danach fliegen acht `house_key` hinaus |
| `curtain_pull` | Kreis 10 m, 1,3 s, `mark` | Vorhangstoff strömt auf ihn zu und zieht alle mit. Pflaumenfarben, Fransen zeigen nach innen |
| `curtain_snap` | Kreis 4,6 m, `arm` 1,5 s | Angriff: Der Stoff schnellt um ihn herum auseinander |
| `blind_swing` | Kegel 7 m, 1,5 rad, vier nacheinander, `arm` 0,85 bis 2,05 s | Angriff, Phase 3: Hiebe ins Leere, Wachs fliegt mit |
| `grief_ring` | Ringe ab 5, 8,4 und 11,8 m, je 1,7 m breit, `arm` 0,9 / 1,4 / 1,9 s | Angriff, Phase 3: Welle wie Schnee, der vom Boden aufstäubt, fahlblau |

## Geschosse (`look`, Einschlag `impact_<look>`)
| look | Form | Einschlag |
|---|---|---|
| `smoke_ball` | Rauchkugel, 6,5 m/s, lenkt langsam nach, dunkler Kern, helle Kante | verpufft |
| `crow` | Krähe aus Stroh und Federn, flattert, 9 m/s, lenkt nach | Federn |
| `weaving_shuttle` | armlanges Schiffchen aus Holz mit Metallspitzen, zieht einen Faden zu Mechthild (`ownerId`), 13 m/s, fliegt hindurch, kehrt um | Span und gerissener Faden |
| `house_key` | Schlüssel, überschlägt sich, 8,5 m/s | Funke, Klirren |

## fx
| fx | Lage | Farbe, Dauer, Bedeutung |
|---|---|---|
| `cloth_slam` | r 1,7 vor dem Tuchgänger | Leinen klatscht auf, Staub, 0,4 s |
| `veil_torn` | am Tuchgänger, r 1,3, `dir` nach hinten | Das Tuch reißt ab und fliegt weg, 0,8 s; darunter helle Maske. Danach verwundbar |
| `shutter_slam` | r 4,2, `dir` | Laden schlägt flach auf (Fläche 4,2 × 2,2 m), Splitter, 0,5 s |
| `shutter_lowered` | am Ladenträger, r 1,2, `dir` | Laden sinkt, goldener Lichtsaum am Rand, 0,5 s |
| `moth_flutter` | am Falter, r 1 | Er schreckt aus dem Licht auf, Staub stiebt, 0,5 s |
| `house_bell` | am Glockendiener, r 9, alle 0,75 s | Klingeln schlagen, feiner Messingring läuft nach außen, 0,6 s |
| `scarecrow_wakes` | an der Vogelscheuche, r 2,1 | Pfahl knarrt, Stroh rieselt, Krähe fliegt auf, 1 s |
| `straw_slam` | r 2,9, `dir` | beide Arme schlagen auf, Erde und Stroh, 0,6 s |
| `cloth_flap` | an Mechthild, r 4,4 | Tuch schlägt auf, Windstoß in Stofffarbe, 0,5 s |
| `weave_frays` | an Mechthild, r 2,4, höchstens alle 5 s | Sie tritt ins Licht: Fäden reißen, goldene Fusseln, 0,8 s |
| `candle_slam` | r 3, `dir` | Leuchter schlägt auf, Funken und schwarzes Wachs, 0,6 s |
| `keys_thrown` | Albrecht → Ziel (`x2`, `z2`) | Schlüsselbund fliegt im hohen Bogen, etwa 1 s |
| `steward_kneels` | an Albrecht, r 9 | Alle Plätze sind hell: Licht strömt von allen Seiten auf ihn, 1,2 s, danach kniet er 6 s |
| `grief_burst` | an Albrecht, r 3,6 | fahlblauer Stoß, Schneestaub, 0,6 s |

Aus der Lichtregel (`sim/world/light.ts`) kommen dazu `cloth_torn`, `shutter_open`, `cover_closed` (`x2`/`z2` = wer zuhängt) und `laid_to_rest`. Stirbt ein Boss, gehen alle seine Plätze auf.
