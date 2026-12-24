# Leuchtturm – Effekte und Zonen

Was die Simulation der Etappe 4 meldet und wie es aussehen soll. Aufbau wie `JAGDBRETT-EFFEKTE.md`. Stil: `GRAFIKSTIL.md`; **Rot nur an Angriffen**. Tag `mark` heißt immer: keine Gefahr, kein Rot.
Namen und Maße hier sind endgültig. Licht ist in dieser Etappe warmes Gold mit türkisem Rand; Lichtbahnen als Angriff zeigen bis `arm` die rote Warnfläche und danach das Licht.

## Turm, Strahl, Schatten
Quelle: `sim/world/beam.ts`. Zustand `state.run.beam = { x, z, a, w, held }`; beim Mitspieler läuft `a` jeden Frame von selbst mit.

| Export | Bedeutung |
|---|---|
| `beamHalf(d)` | halbe Breite `3 + 0,04 · d` m; `d` = Meter vor dem Turm, **längs der Achse** gemessen. Der Streifen ist also ein Trapez mit geraden Kanten |
| `BEAM_SWEEP` 16 s, `BEAM_MARGIN` 12° | Dauer eines Wegs, Rand über die Karte hinaus |
| `beamArc(map, {x, z})` | `{ mid, half }`: Bogen, über den er pendelt. Am Rand kehrt `w` das Vorzeichen um, ohne Sprung in `a` |
| `SHADE_LEN` 9 m, `WALL_SHADE` 4 m | Schattenlänge hinter Steinen (so breit wie der Stein, `collide` der Requisite oder `data.r`) und hinter Wänden |
| `isLit`, `isShaded`, `inBeam` | dieselbe Rechnung wie im Spiel, nur lesend |
| `held > 0` | Er steht still (Kurbel oder Boss): darf heller und ruhiger sein |

**Dinge (`Interactable`)**
| kind | Zustände |
|---|---|
| `crank` | 0 bereit, 1 ruht oder der Strahl ist unterwegs |
| `wind_stone` | 0 heil, 2 zerbrochen. `data.r` Radius, `data.hits` 0…2 = Risse. **In der Bossarena stehen die vier Steine als Interactable, nicht als Requisite**, damit sie zerbrechen können; fehlen sie, stellt der Kampf sie selbst auf. Heile und angeschlagene haben einen Körper mit Halbmesser `data.r` (`syncLoose` in `sim/colliders.ts`, auch für Geschosse und Wegsuche), zerbrochene nicht. Sie kommen nach einer Weile wieder (`stone_rise`, state zurück auf 0) |
| `stand_mirror` | `rot` = Wurfrichtung. Drei am Rand der Bossarena; fehlen sie, stellt der Kampf sie auf. Ein Zug dreht um 22,5°, immer in dieselbe Richtung (`rot` wächst); nach zwei bis vier Zügen zeigt er genau auf die Mitte |

**fx**: `crank_turn`, `mirror_turn` (`dir` = neue Richtung), `stone_crack`, `stone_break` (r = Steinradius), `stone_rise` (r, der Stein schiebt sich aus dem Sand, etwa 1 s)

## Gegner
Quelle: `sim/ai/light/<id>.ts`. Zustand `dazzled` = geblendet (Hand vor den Augen, goldene Funken am Kopf).

**Fähigkeiten (Clip in Klammern)**
| Gegner | Kennungen |
|---|---|
| `dune_walker` | `dw_staff` Stockhieb (attack1) · `dw_crook` Stock von oben (attack2; im Licht schlägt er daneben) · `dw_shade` Augen zuhalten (guard, 1,5 s, harmlos) |
| `sand_jackal` | `sj_bite` Biss (attack1) · `sj_leap` Sprung aus dem Dunkeln (leap, 5,6 m) · `sj_howl` Heulen (roar) |
| `glass_beetle` | `gb_pincer` Zangenbiss (attack1) · `gb_rush` Panzerstoß (dash, 4,5 m) · `gb_prism` Licht brechen (cast, 1 s) |
| `mirror_bearer` | `mi_spear` Speerstoß (thrust) · `mi_flash` Mit dem Spiegel blenden (cast, 1 s). Hält sonst den Spiegel hoch: `guarding`, Clip guard |
| `lamp_moth` | `lm_dust` Flügelstaub (cast) · `lm_dive` Sturzflug (dash, 6 m). Im Licht `empower` und `haste`: Flügelaugen leuchten |
| `oil_carrier` | `oc_throw` Öl werfen (throw) · `oc_ladle` Schöpfkelle (attack1) |
| `tomb_guard` | `tg_scythe` Weite Sichel (sweep) · `tg_slam` Sichel in den Boden (slam) · `tg_wake` Erwachen (roar). `fortify` = steht starr im Dunkeln: Augen aus, Sand rieselt; ohne `fortify` = wach, Augen und Fugen leuchten |

**Zonen (`look`)**
| look | Form | Bedeutung |
|---|---|---|
| `prism_ray` | drei Rechtecke 11 × 1,3 m ab dem Käfer (Mitte zum Ziel, Seiten ±0,6 rad), `arm` 1 s, `life` 0,35 s, Tag `light` | Angriff: gebrochenes Licht, je Bahn ein Farbstich des Regenbogens |
| `shell_open` | Kreis 1,1 m, folgt dem Käfer, 4 s, `mark` | Panzer steht offen, er nimmt mehr Schaden: Glasflügel hochgeklappt, weicher Kern. Rest = `1 − t / life` |
| `mirror_glare` | Rechteck 9 × 2,4 m ab dem Träger, `arm` 1 s, `life` 0,3 s, Tag `light` | Angriff: Spiegel wirft das Turmlicht als Bahn nach vorn; blendet Helden |
| `moth_dust` | Kreis 2,2 m, `arm` 0,7 s, `life` 3 s | Angriff: glitzernder Staub, schadet wenig und macht langsam. Im Licht zwei Wolken |
| `oil_splash` | Kreis 1,9 m, `arm` 0,9 s | Angriff: Öl klatscht auf |
| `oil_puddle` | Kreis 2,2 m, 14 s, `mark` | Lache: dunkel, schillernd, macht langsam. Trocknet nicht von selbst sichtbar, verblasst in der letzten Sekunde |
| `oil_fire` | Kreis 2,2 m, `arm` 0,9 s, `life` 5 s | Angriff: Die Lache brennt, weil Licht oder Feuer sie berührt hat. Bis `arm` züngelt es am Rand, danach Flammen. Verbrennt auch Gegner |
| `wake_ring` | Ring 0,5–5 m, `arm` 1 s | Angriff: Beim Erwachen sprengt der Gruftwächter den Sand von sich |
| `grave_crack` | Kreise 1 m nacheinander, drei Reihen | Angriff: Quader brechen vor der Sichel aus dem Boden |

**fx**
| fx | Lage | Bedeutung |
|---|---|---|
| `jackal_howl` | Schakal, r 9 | Geheul, das Rudel wird schneller |
| `glass_clink` | am Käfer, `dir`, höchstens alle 0,25 s | Treffer prallt vom geschlossenen Glas ab: heller Splitterfunke, wenig Schaden |
| `prism_catch` | am Käfer, r 1,2 | Der Strahl fängt sich im Glas, es glüht auf (Beginn von `gb_prism`) |
| `mirror_ping` | vor dem Spiegel, `dir` = neue Flugrichtung | Geschoss prallt ab und fliegt zurück |
| `oil_ignite` | Mitte der Lache, r 2,2 | Funke springt über |
| `scythe_slam` | r 2,6, vor dem Wächter | Einschlag der Sichel |
| `tomb_wake` | Wächter, r 3 | Sand fällt ab, Augen gehen an |
| `tomb_sleep` | Wächter, r 2 | er wird wieder starr |

## Kasimir, der Kettenführer (`chain_marshal`)
Quelle: `data/bosses/chain_marshal.ts`, `sim/ai/bosses/chain_marshal.ts`. Wechsel bei halbem Leben.

**Fähigkeiten**: `ka_chain` Kettenhieb (sweep) · `ka_thrust` Kettenstoß (thrust, 7,5 m) · `ka_grab` Kettengriff (throw) · `ka_stomp` Aufstampfen (slam, r 3,4) · `ka_call` Soldaten rufen (roar) · nur mit Gefäß (Phase 1): `ka_jar` Licht aus dem Gefäß (channel, 1,1 s + 2,6 s), `ka_drops` Licht verschütten (castGround) · nur Phase 2: `ka_links` Scherben zusammenketten (castGround)

| look | Form | Bedeutung |
|---|---|---|
| `jar_glow` | Kreis 1,6 m, folgt Kasimir, dauerhaft in Phase 1, `mark` | Füllstand des Gefäßes am linken Arm: `progress` 0…1. Ab 0,6 zittert es und sprüht. Steht er im Turmlicht, steigt es; bei 1 platzt es |
| `jar_beam` | Rechteck 12 × 1,4 m ab Kasimir, `rot` und Länge jeden Tick neu, `arm` 1,1 s, `life` 2,6 s, Tag `light` | Angriff: kleiner Strahl, schwenkt langsam (0,5 rad/s) hinterher und endet am ersten Windstein |
| `light_drop` | Kreis 1,9 m, `arm` 1–1,5 s | Angriff: verschüttetes Licht klatscht auf |
| `jar_shard` | Kreis 0,7 m, fünf Stück, ab Phase 2 dauerhaft, `mark` | große Scherbe steckt im Sand und glimmt. `progress` 1, solange sie Teil der nächsten Kette ist |
| `shard_line` | Rechteck Länge × 1,3 m von Scherbe zu Scherbe, nacheinander, `arm` ab 1,1 s je +0,35 s | Angriff: Lichtkette spannt sich zwischen den Scherben. Zwischen den Bahnen ist Platz |

Geschoss: `link_hook` halbfertiges Kettenglied als Greifer, Kette bis zu Kasimirs linker Hand (`ownerId`), 15 m/s; Einschlag `impact_link_hook`.

| fx | Lage | Bedeutung |
|---|---|---|
| `link_haul` | Kasimir → Held (`x2`, `z2`) | Kette zieht heran, etwa 0,4 s |
| `jar_spill` | Kasimir → Ziel, je Tropfen | Licht fliegt im Bogen |
| `jar_fill` | an Kasimir, r 1,6, alle 0,5 s | Turmlicht strömt ins Gefäß |
| `jar_burst` | an Kasimir, r 4 | **Regelprobe:** überfüllt, es platzt; 5 s verwundbar (`stagger`). Danach ist es für 16 s leer (`jar_glow.progress` 0) |
| `jar_shatter` | an Kasimir, r 6 | Phasenwechsel: Das Gefäß zerspringt endgültig, fünf Scherben fliegen (`jar_shard`) |
| `marshal_stomp` | r 3,4 | Stampfen, Kettenglieder springen |
| `marshal_call` | an Kasimir, r 5 | Befehl, danach erscheinen Soldaten |

## Nesrin, die Lichtwärterin (`light_keeper`)
Quelle: `data/bosses/light_keeper.ts`, `sim/ai/bosses/light_keeper.ts`. Drei Phasen (68 %, 36 %). `mood.arena` 0 / 1 / 2.

**Fähigkeiten**: `lk_hook` Langer Haken (sweep) · `lk_slam` Haken aufstoßen (slam) · `lk_rays` Licht aus den Spiegeln (castUp) · `lk_discs` Spiegel werfen (throw) · `lk_spots` Linsen richten (castGround) · ab Phase 2 `lk_moths` Motten rufen (summon) · nur Phase 2 `lk_turn` Den Turm drehen (channel, 1,4 s + etwa 5,5 s, sie steht in der Mitte) · nur Phase 3 `lk_dawn` Alles Licht auf einmal (channel, 3,6 s)

**Ablauf der drei Phasen**
1. Der große Strahl ruht neben der Arena. Vier Windsteine geben Schutz vor ihren Bahnen.
2. Etwa alle 9 s geht sie zur Mitte und dreht: Der große Strahl zieht einmal quer durch die Arena. Er reißt jeden Stein an, den er trifft (`stone_crack`), beim dritten Mal zerbricht er. Wer im Licht steht, wird einmal getroffen und geblendet. Rollen hilft.
3. Die Linse ist offen, die ganze Arena liegt im Licht. Nur in den wandernden Schatten kühlt man ab.

**Regelprobe:** Ein Standspiegel, den das große Licht trifft, wirft 6 s lang einen Strahl (`mirror_ray`). Treffen zwei davon Nesrin zugleich, ist sie 6 s geblendet. Danach stößt sie die Spiegel weg (neue Richtung).

| look | Form | Bedeutung |
|---|---|---|
| `wreath_ray` | Rechtecke bis 16 × 1,5 m ab Nesrin, 3 (Phase 1) bis 5 (Phase 3), `arm` 1,1 s, zweite Salve +0,8 s, `life` 0,35 s, Tag `light` | Angriff: Bahn aus einem Spiegel ihres Kranzes. Endet am ersten Windstein |
| `disc_flash` | Kreis 1,9 m, `arm` 0,7 s | Angriff: geworfener Spiegel steckt im Boden und blitzt auf |
| `lens_spot` | Kreis 2 m, `arm` 1,1–1,9 s | Angriff: gebündeltes Licht brennt einen Fleck in den Boden, nacheinander |
| `hook_ring` | Ring 4,4–6,2 m, `arm` 0,85 s | Angriff: Sandwelle nach `lk_slam` (ab Phase 2) |
| `tower_sweep` | Kreis 1,8 m, folgt Nesrin, solange sie dreht, `mark` | Anzeige: Sie kurbelt am Turm. `progress` = Weg des Strahls durch die Arena |
| `mirror_ray` | Rechteck Länge × 2 m ab einem Standspiegel, 6 s (Phase 3: durchgehend, solange die Linse offen ist), `mark`, `team: 'heroes'` | geworfenes Licht der Helden: hell, freundlich, kein Rot. `progress` 1 = es trifft Nesrin |
| `open_lens` | Kreis Arenaradius + 2 m, dauerhaft in Phase 3, Tags `mark`, `global`, `light` | die ganze Arena ist hell. `progress` 0…1 = Helligkeit (0 kurz, solange Nesrin geblendet ist) |
| `mirror_shade` | Kreis 2,7 m, drei bis vier Stück, wandern, Tags `mark`, `shade` | **sicher:** kühler türkisblauer Schatten eines Spiegels, deutlich begrenzt. Vor `lk_dawn` bleiben sie stehen und wachsen auf 3,4 m |
| `dawn_flash` | Kreis Arenaradius + 2 m, `arm` 3,6 s, Tag `global` | Angriff: Alles außerhalb der Schatten wird getroffen. Füllt sich, die Schatten bleiben frei |

Geschoss: `mirror_disc` runder Messingspiegel, dreht sich, 11 m/s, Fächer aus 3; Einschlag `impact_mirror_disc`, danach `disc_flash`.

| fx | Lage | Bedeutung |
|---|---|---|
| `keeper_slam` | r 3, vor ihr | Haken schlägt auf |
| `tower_turn` | Nesrin → Turm (`x2`, `z2`) | Sie hakt ein, oben dreht sich die Linse |
| `tower_glare` | am Helden, r 1 | Der große Strahl trifft jemanden |
| `mirror_catch` | am Standspiegel, `dir` | Er fängt das große Licht |
| `keeper_dazzled` | an Nesrin, r 4 | **Regelprobe:** zwei Strahlen treffen sie, 6 s verwundbar |
| `mirror_knock` | am Standspiegel, `dir` = neue Richtung | Sie stößt ihn mit dem Haken weg |
| `lens_open` | Turm, r 8 | Beginn von Phase 3 |
| `dawn_burst` | Arenamitte, r Arenaradius | Alles wird weiß; `lk_dawn` löst aus |
| `moths_come` | an Nesrin, r 4 | Motten kommen aus dem Dunkeln |
| `blindfold_off` | an Nesrin, r 2 | **Ende:** Sie nimmt die Binde ab. Clip `death` = Binde lösen, auf die Stufen setzen. Ihr Körper **bleibt sitzen** (`fallen: true`, `deadT` hält bei 0,9 s an): kein Auflösen, kein Umfallen |

## Handspiegel (`sp_mirror`)
| look | Form | Bedeutung |
|---|---|---|
| `hand_mirror` | Rechteck 12 × 2 m ab dem Helden, dreht mit ihm (`rot` jeden Tick), 4 s, `team: 'heroes'`, Tag `light` | Lichtbahn der Helden: gold mit türkisem Rand. Gegner darin sind geblendet |

fx: `mirror_raise` am Helden, `dir`, r 1 (Spiegel blitzt auf) · `mirror_strike` am Gegner, r 1 (er taumelt, einmal je Gegner)
