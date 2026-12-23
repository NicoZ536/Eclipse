# Meldung P an Lead: Sounddesign ohne stumme Stellen (23.12.)

Zweig `claude/eclipse-p-klang`. **Niemand hat etwas angehört.** Alles hier ist gemessen, gerechnet oder im Code abgelesen; ob ein Klang gut klingt, sagt keine der Zahlen. Kein iPhone war beteiligt.

## 1. Bestandsaufnahme
`node tools/audio/abgleich.mjs` liest das Vokabular aus den Registern und Quelltexten der Simulation und schickt jedes Glied einzeln durch die echte Klangregie. Die Liste steht unten.

| | Einträge | ohne Klang vorher | jetzt |
|---|---|---|---|
| Effekte | 156 | 62 | 0, davon 29 mit Grund still |
| Flächen (Zonen) | 93 | 10 | 0, davon 6 mit Grund still |
| Geschosse | 27 | 14 | 0, davon 13 mit Grund still: Der Wurf klingt mit dem Angriff |
| Fähigkeiten von Helden, Gegnern, Bossen, Begleitern | 229 | 0 | 0 |
| Zustände am eigenen Helden | 24 | 15 | 0, davon 5 mit Grund still |
| Einstellungen und Erschütterungen der Filme | 36 | 0 | 0 |

„Vorher“ ist der erste Lauf des Skripts auf diesem Zweig. Ein großer Teil davon war kein Fehler: Viele Effekte sind nur das Trefferbild eines Angriffs, der schon klingt. Diese sind jetzt mit Grund vermerkt. `tests/audio.coverage.test.ts` hält das fest: Kommt ein Effekt ohne Klang dazu, fällt der Test.

**Grenzen des Abgleichs.** Namen findet er über Muster im Quelltext; ein erst zur Laufzeit zusammengesetzter Name entginge ihm. Dass eine Wirkung „nur Zahlen ändert“, liest er am Code ihrer Haken ab. Oberfläche und Gesten sind von Hand geprüft: Alle Schaltflächen haben einen Klang, außer dem Schließen des Update-Hinweises und Antippen neben ein Fenster.

## 2. Geschlossene Lücken
53 Klänge in 55 Dateien, zusammen unter 0,5 MB, allein aus Aufnahmen im Repository gebaut (`tools/audio/ableiten.py`, Rezepte in `ableitungen.json`). Nichts wurde neu erzeugt oder zugekauft.

- **Bosse:** Lücke in der Flut (Zeichen und Dauer), Spiegelbilder, Sog und steigendes Wasser, Schweben des Herzens, verlöschendes Schutzlicht, Ende von Blick und Strahl, Dornenboden.
- **Gegner:** Schild schließt sich, Rufer, Strahl der Akolythen, Felswurf, Anprall an der Wand.
- **Talente, Segen, Fundstücke, Begleiter:** 28 Wirkungen mit eigenem Klang, dazu Sog, Fangeisen und die drei Sterne des dritten Verses.
- **Welt:** Portal zur Heimkehr baut sich auf, im Takt des Bildes. Der Brunnen der ersten Mission klingt nach Wasser, vorher nach Lagerfeuer.
- **Gesten (Fassung 34):** Klinge an den Schild, Dolch in der Hand, Spitze über den Stein, Stab auf den Boden, Glyphe, Gurt beim Anlegen, Hammer und Feder der Bewohner, Stampfen des Tyrannen. Der Klang fällt auf die Berührung und hängt an der Figur.
- **Gepäck:** auf, zu, nehmen, anlegen nach Stoff (Klinge, Schaft, Platte, Stoff, Schmuck), alles anlegen, ablegen, sperren, entsperren. Auch Schmiede und Händler nutzen die Stoffklänge.

## 3. Mischung
| Prüfung | Ziel | Kopfhörer | Handy |
|---|---|---|---|
| Spitze am Ausgang, zwölf Kämpfe | ≤ −1 dBTP | ≤ −3,2 | ≤ −3,0 |
| Gesamtlautheit im Stehen | −18 ± 2 LUFS | −17,5 bis −18,7 | −17,7 bis −18,4 |
| Warnzeichen über allem Übrigen, Median je Szene | ≥ 3 dB | ab 3,3 | ab 5,9 |
| Musik gegen Eigenes und Gefahr bei gleicher Prozentzahl | ± 3 dB | −1,8 bis +2,4 | −2,4 bis +2,4 |
| eigene Treffer stumm | 0 | 0 | 0 |
| einzelne Fassungen am Zielpegel (1093) | ± 1,5 dB | kein Ausreißer | – |
| dekodierter Speicher, teuerster Fall | ≤ 56 MB | 54,4 (vorher 54,6) | – |

- **Musik und Klänge:** Kampfmusik um 0,5 dB angehoben. Neue Prüfung „bei gleicher Prozentzahl“ im Messstand. Die Regler stehen ab Werk weiter auf 70 % Musik und 80 % Klänge; wer das nicht ändert, hört die Musik rund 2,3 dB leiser als bei Gleichstand.
- **Neue Hinweise gegen ihre Umgebung** (`node e2e/audio.mjs hinweise`): Der erste Lauf zeigte, dass die neuen Dauerklänge untergingen (bis −13 dB). Sie sind jetzt 3 bis 6 dB lauter. Unter der Musik bleiben sie trotzdem: Ruf der Lücke −3,2, Sog −4 bis −5, Herz −5,9, Spiegelbilder −6,3 dB. Ob man sie heraushört, entscheidet das Ohr.
- **Vorrang im Kampf, Hallräume je Gebiet, Wechsel der Musik zwischen Ruhe und Kampf** gab es schon. Ich habe sie nachgemessen und nicht geändert: Alle Raumklassen liegen am Soll, kein eigener Treffer fällt aus.
- **Speicher:** Damit das Neue Platz hat, werden 15 vorhandene Klänge mit kleinerer Rate dekodiert. Was dabei wegfällt, liegt mindestens 44 dB unter dem Klang.

## 4. Geprüft
Typprüfung, alle Tests (3355 bestanden, 4 übersprungen wie zuvor), Build. Messstand: Szenen für Kopfhörer und Handy, Pegel, Hinweise, Töne, Speicher. Im laufenden Spiel (`node e2e/audio.neu.mjs`, Chromium ohne Grafikkarte): Gepäck, Geste und Portal klingen, am richtigen Ort und ohne fehlende Datei.
`node e2e/audio.spiel.mjs --ohne-bild sanctum boss` (ein Kampf im Heiligtum, der Hohle Hirsch): 0 von 198 und 0 von 213 Aufträgen stumm oder ersetzt, im Kampf 0 und 12 Klänge dekodiert, nie zwei zugleich, höchstens 43,9 MB, keine Fehler. Das Prüfskript griff noch auf einen alten Namen zu und brach ab; das ist behoben. Die übrigen Gebiete und das Handy sind dort nicht erneut gelaufen.

## 5. Offen
- **Hörprobe durch Menschen**, am iPhone-Lautsprecher und mit Kopfhörern. Zuerst: `portal_build`, `foe_shield_on`, `do_gap` mit `do_gap_loop`, `eh_hover_loop`, `ui_wear_*`, `ge_*`.
- **Die erste Geste einer Art** kann ausfallen, wenn ihre Datei länger als eine halbe Sekunde braucht: Sie liegt aus Speichergründen nicht vorab bereit.
- **Beim Gast im Raum** fehlen die Angaben zu Talenten. Deren Klang lädt dort beim ersten Auslösen, bis dahin vertritt ihn ein allgemeiner.
- Gesten sind über ihre Stelle in den Listen von `stir.ts` und `gestures.ts` zugeordnet. Kommt dort eine dazu, meldet das ein Test.

## 6. Wunschliste für neue Aufnahmen
Abgeleitetes bleibt an seine Quellen gebunden. Hier lohnt sich eine eigene Aufnahme am meisten; trocken, mono, ohne Musik, ohne Worte.

| Klang | Beschreibung | Länge |
|---|---|---|
| Gesang des Herzens (fehlt ganz) | zwei Stimmen, Mann und Frau, auf einem offenen Vokal, eng beieinander und nie ganz rein, wie durch eine Haut gehört; kein Chor, keine Melodie. Drei Fassungen: ruhig, gequält, abreißend | 3–5 s |
| Schweben des Herzens | große feuchte Membran, die sich langsam spannt und nachgibt, darunter träge bewegte Luft; gleichmäßig genug für eine Schleife | 6 s |
| Portal baut sich auf | Steine rücken nacheinander an ihren Platz, jeder schwerer als der vorige, dann schließt sich ein Ring und Luft wird nach innen gezogen. Einrasten bei 1,8 s | 3 s |
| Lücke in der Flut | Wasser weicht zur Seite, ein Streifen Kies wird frei, Tropfen fallen, Luft streicht hindurch; hell und einladend, dazu eine Schleife ohne Tropfen | 1,5 s und 5 s |
| Schild eines Gegners | dünnes Glas wächst über Metall, ein schneller Zug von unten nach oben, am Ende ein dumpfer Schluss; drei Fassungen | 0,7 s |
| Spiegelbild | nasser Finger auf dünnem Glas, sehr leise, trocken, mit kleinen Aussetzern | 4 s |
| Gepäck | echter Lederrucksack: Schnalle, Klappe, Griff hinein; je zwei Fassungen auf und zu | 0,5 s |
| Anlegen | Schwert in die Scheide, Plattenteil mit Riemen, Stoffmantel, Ring über einen Handschuh; je drei Fassungen | 0,5 s |
| Gesten | Klinge zieht langsam über Stein, Knöchel an Holzschild, Dolch dreht sich im Handschuh, Feder auf grobem Papier; je drei Fassungen | 0,3–1 s |
| Aufladung eines Angriffs | Stahl unter Spannung, kurzer Zug nach oben ohne Ausklang; je Klasse eigenes Material (Eisen, Seide, Glas, Atem) | 0,3 s |

## 7. Liste
### Effekt

156 Einträge: 127 klingen, 29 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `aftershock` | data/abilities/guardian | `gu_rift` |
| `ambush_ready` | data/effects/shade | `wk_ready_dark` |
| `arcane_beam` | data/abilities/weapons/arcanist | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) |
| `benediction` | data/effects/soulcaller | `wk_bless` |
| `blade_storm` | data/abilities/shade | `ab_blade_storm` `sh_flurry` |
| `bless` | data/companions | `wk_bless` |
| `blink` | sim/combat/kit, sim/world/orders | `foe_blink` |
| `blood_rite` | data/events/trials | `blood_rite` |
| `boulder` | data/enemies/abilities | `foe_heave` |
| `break_crate` | sim/world/prolog/steps | `break_object` |
| `bulwark` | data/abilities/guardian | `gu_dome` `ab_bulwark` |
| `burning_death` | data/effects/arcanist | `wk_ember_leap` |
| `bursting_husk` | data/effects/boons, data/effects/traits | `ex_small` |
| `chain_break` | data/events/regional | `chain_break` |
| `chain_lightning` | sim/combat/elements, data/synergies … | `ab_chain_lightning` `ar_chain` |
| `challenge` | data/abilities/guardian | `gu_challenge` |
| `charge_ready` | data/effects/procs | `wk_ready` |
| `chest_open` | sim/world/api, sim/world/prolog/things | `chest_burst` |
| `cleanse` | data/events/journeys | `campfire_rest` |
| `companion_step` | sim/ai/companions | `imp_soul` |
| `curse_bind` | data/events/bargains | `curse_bind` |
| `curse_leap` | data/effects/soulcaller | `imp_dark` |
| `cursed_chapter` | data/abilities/weapons/soulcaller | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) |
| `dance_cut` | data/abilities/shade | `sh_flurry` |
| `dance_gather` | data/abilities/shade | still: gehört zur Ansage des Ultimates (cs_shade_ult, ar_nova_in) |
| `dark_bite` | sim/ai/bosses/eclipse_heart | still: nur, wen es trifft, hört es (imp_dark am eigenen Helden) |
| `deathblades` | data/abilities/shade | `sh_flurry` |
| `deathblades_end` | data/abilities/shade | `sh_flurry_end` |
| `earthsplitter` | data/abilities/guardian, data/prolog/foes | `gu_rift` |
| `echo_blade` | data/effects/legendaries, data/effects/traits | `by_sharp` |
| `echo_rest` | data/events/regional | `campfire_rest` |
| `eclipse_beam` | data/enemies/abilities | `foe_beam` |
| `eclipse_burst` | data/bosses/fallen_guardian | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) |
| `eclipse_dusk` | data/bosses/eclipse_heart | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) |
| `eclipse_eye` | data/effects/legendaries | `wk_eye` |
| `eclipse_gather` | data/abilities/arcanist | still: gehört zur Ansage des Ultimates (cs_shade_ult, ar_nova_in) |
| `eclipse_nova` | data/abilities/arcanist, data/bosses/fallen_guardian | `ar_nova_out` |
| `ember_oath` | data/effects/legendaries | `wk_ember_leap` |
| `enrage` | data/elites | still: klingt über den Zustand der Gestärkten (el_frenzy) |
| `epicenter` | data/effects/guardian | `wk_quake` |
| `execution` | data/abilities/shade | `sh_step` `sh_exec` |
| `execution_dash` | data/abilities/shade | still: der Schritt klingt beim Wirken (sh_step) |
| `execution_reset` | data/abilities/shade | `sh_exec_reset` |
| `explosion` | data/bosses/ash_tyrant, data/enemies/abilities | `ex_small` |
| `fg_judgement` | sim/ai/bosses/fallen_guardian | `swing_big` |
| `first_shadow` | data/effects/legendaries | `wk_first_shadow` |
| `flood_burst` | sim/ai/bosses/drowned_oracle | `flood_burst` |
| `forge_slam` | data/bosses/ash_tyrant | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) |
| `forge_strike` | sim/ai/bosses/ash_tyrant | `at_blow` |
| `frost_nova` | data/abilities/arcanist | `ab_frost_nova` |
| `frost_spread` | data/effects/arcanist | `imp_ice` |
| `grave_choir` | data/effects/legendaries | `imp_soul` |
| `harvest` | sim/world/handlers | `harvest_wood` |
| `heart_collapse` | data/bosses/eclipse_heart | `heart_collapse` |
| `heart_fold` | sim/ai/bosses/eclipse_heart, data/bosses/eclipse_heart | `eh_fold_in` |
| `hunger` | data/effects/legendaries | `wk_hunger` |
| `ignition` | data/effects/arcanist | `imp_fire` |
| `iron_answer` | data/effects/boons | `wk_quake` `hit_metal` |
| `iron_charge` | data/abilities/guardian | `gu_charge` |
| `king_shockwave` | data/effects/legendaries | `wk_quake` |
| `lament` | data/abilities/soulcaller | `so_lament` `ab_lament` |
| `lament_round` | data/abilities/soulcaller | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) |
| `last_breath` | data/effects/soulcaller | `wk_choir` |
| `last_ember` | data/effects/boons | `wk_ember_leap` `ex_small` |
| `last_stand` | data/effects/guardian | `revive` |
| `last_watch` | data/effects/legendaries | `revive` |
| `life_return` | data/abilities/soulcaller | `so_life` |
| `light_fades` | sim/ai/bosses/eclipse_heart | `eh_light_fade` |
| `lightning_strike` | data/abilities/arcanist | `lightning_strike` |
| `mark` | data/companions | `co_mark` |
| `markprey` | data/abilities/shade | `sh_mark` |
| `meteor_impact` | data/abilities/arcanist | `ar_star_hit` |
| `mirror_beam` | data/effects/legendaries | `wk_mirror_beam` |
| `mirror_break` | data/events/trials | `mirror_break` |
| `mirror_rise` | sim/ai/bosses/drowned_oracle | `do_fade_in` |
| `mirror_ward` | sim/ai/bosses/drowned_oracle | `ward_deflect` |
| `mist_veil` | data/bosses/hollow_stag | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) |
| `miststep` | data/abilities/shade | `ab_miststep` |
| `night_of_knives` | data/abilities/shade | `sh_clone` `ab_night_of_knives` |
| `oath` | data/events/regional | `shrine` |
| `oath_alone` | data/abilities/guardian | `st_boon` |
| `oath_fury` | data/effects/guardian | `gu_wrath_wave` |
| `oath_link` | data/abilities/guardian | `gu_oath` |
| `pass_through` | data/abilities/weapons/shade | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) |
| `perfect_dodge` | sim/combat/damage | still: klingt zusammen mit dem Verfehlen (pd_in, pd_chime) |
| `plague_burst` | data/effects/shade | `imp_poison` |
| `poison_leap` | data/effects/shade | `imp_poison` |
| `portal_pull` | sim/combat/downed | `portal` |
| `potion` | sim/combat/control | `potion` |
| `prey_claimed` | data/abilities/shade | `sh_claimed` |
| `prism_tear` | data/effects/boons | `imp_arcane` |
| `rally` | data/enemies/abilities | still: klingt über den Zustand der Gestärkten (el_frenzy) |
| `regen` | sim/ai/enemies | `foe_heal` |
| `rest` | sim/world/handlers, sim/world/prolog/things | `campfire_rest` |
| `rift_close` | data/events/trials | `rift_close` |
| `rune_off` | sim/world/puzzles | `rune_off` |
| `rune_on` | sim/world/puzzles | `rune_on` |
| `rune_ring` | data/abilities/weapons/arcanist | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) |
| `scales_tip` | data/events/bargains | `scales_tip` |
| `seal_break` | sim/world/director, sim/world/puzzles | `seal_break` |
| `seal_complete` | sim/ai/bosses/seals | `fg_seal_done` |
| `set_ash_voices` | data/legendaries | `imp_fire` |
| `set_last_oath` | data/legendaries | `wk_bless` |
| `shadow_cut` | data/abilities/shade | `sh_stab` |
| `shadow_echo_leap` | data/effects/legendaries | `wk_shade_leap` |
| `shadow_echo_strike` | data/effects/legendaries | still: steckt im Sprung davor (wk_shade_leap) |
| `shadowstep` | data/bosses/fallen_guardian, data/enemies/abilities | `foe_blink` |
| `shadowstrike` | data/abilities/shade | `sh_step` `sh_stab` |
| `shield` | sim/ai/kit | still: klingt am Zustand: foe_shield_on, sh_gain, co_ward |
| `shield_bash` | data/abilities/guardian | `ab_shield_bash` |
| `shield_break` | sim/ai/bosses/ash_tyrant | still: nennt nur die Ursache; der Sturz danach klingt danach (hs_snared, at_ward_break) |
| `shield_crush` | data/abilities/guardian | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) |
| `shield_gain` | sim/combat/kit | still: klingt am Zustand: foe_shield_on, sh_gain, co_ward |
| `shot_absorbed` | sim/combat/zones | `sh_absorb` |
| `shrine_bless` | sim/world/handlers, sim/world/prolog/steps … | `shrine` |
| `slam` | data/bosses/fallen_guardian, data/bosses/hollow_stag … | `slam` |
| `soul_bind` | data/abilities/soulcaller | `so_bind` |
| `soul_choir` | data/effects/soulcaller | `wk_choir` |
| `soul_drain` | data/events/souls | `blood_rite` |
| `soul_exchange` | data/abilities/soulcaller | `so_exchange` |
| `soul_link` | data/abilities/soulcaller | `so_bind` |
| `soul_release` | data/events/souls, data/events/trials | `soul_release` |
| `soul_return` | data/abilities/soulcaller | `so_exchange` |
| `soul_rise` | data/abilities/soulcaller | `so_army_rise` |
| `soul_wave` | data/abilities/weapons/soulcaller | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) |
| `splash` | data/events/regional | `step_water` |
| `stag_call` | data/bosses/hollow_stag | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) |
| `steam` | data/events/regional | `steam_hiss` |
| `summon_circle` | data/elites | `foe_summon` |
| `summon_fade` | sim/ai/index, sim/ai/bosses/drowned_oracle | `sum_out` |
| `surge_cast` | data/effects/arcanist | `wk_surge` |
| `surge_ready` | data/effects/arcanist | `wk_ready_arc` |
| `taunt` | data/companions | `co_taunt` |
| `thorn_burst` | data/bosses/eclipse_heart | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) |
| `thorn_snare` | data/bosses/hollow_stag | still: nennt nur die Ursache; der Sturz danach klingt danach (hs_snared, at_ward_break) |
| `thorns` | data/effects/guardian | `wk_thorns` |
| `tide_call` | data/bosses/drowned_oracle | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) |
| `tide_step` | sim/ai/bosses/drowned_oracle | `do_fade_in` |
| `totem_slam` | data/abilities/weapons/soulcaller | `slam` |
| `trade` | data/events/merchants | `trade` |
| `unyielding` | data/abilities/guardian | `cs_guardian` `gu_unyielding` |
| `venom_fan` | data/abilities/shade | `sh_fan` |
| `vigil_done` | data/events/journeys | `campfire_rest` |
| `void_sweep` | data/bosses/eclipse_heart | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) |
| `wall_crash` | data/bosses/hollow_stag, data/enemies/abilities | `wall_crash` |
| `wall_crumble` | sim/world/handlers | `wall_crumble` |
| `ward` | data/abilities/specials | `sh_gain` |
| `warding_banner` | data/abilities/guardian | `gu_banner` |
| `water_burst` | data/bosses/drowned_oracle | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) |
| `water_lash` | data/bosses/drowned_oracle | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) |
| `water_wave` | data/enemies/abilities | `flood_burst` |
| `white_heat_nova` | data/bosses/ash_tyrant | `at_white` |
| `wish` | data/events/bargains | `well_drop` |
| `wisp_touch` | data/events/journeys | `soul_release` |
| `wrath_of_oath` | data/abilities/guardian | `ab_wrath_of_oath` |
| `wrath_wave` | data/effects/guardian | `wk_quake` |

### Fläche

93 Einträge: 87 klingen, 6 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `aftershock` | data/abilities/guardian | still: klingt mit dem Nachbeben (fx aftershock, gu_rift) |
| `antler_roots` | data/bosses/hollow_stag | `dg_ground` `boss_hollow_stag_roots` |
| `arrow_rain` | data/enemies/abilities | `dg_ground` `arrow_rain` |
| `ash_meteor` | sim/ai/bosses/ash_tyrant | `dg_ground` `at_meteor_fall` `meteor_impact` |
| `ash_ring` | data/bosses/ash_tyrant | `dg_ground` `imp_fire` |
| `blizzard` | data/abilities/arcanist | `zl_frost` |
| `boulder` | data/enemies/abilities | `dg_ground` `wall_crash` |
| `bulwark` | data/abilities/guardian | `zl_ward` |
| `burning_ground` | data/abilities/arcanist, data/abilities/specials | `zl_fire` |
| `cold_spring` | data/bosses/drowned_oracle | `dg_ground` `imp_ice` `zl_frost` |
| `crystal_mine` | data/abilities/weapons/arcanist | `imp_arcane` |
| `drowning_flood` | sim/ai/bosses/drowned_oracle | `dg_ground` `do_drain` `do_pull_loop` |
| `echo_embers` | data/bosses/eclipse_heart | `dg_ground` `imp_fire` `zl_fire` |
| `echo_flood` | data/bosses/eclipse_heart | `dg_ground` `boss_drowned_oracle_tide` `do_wave_loop` |
| `echo_hammer` | data/bosses/eclipse_heart | `dg_ground` `eh_hammer_fall` `boss_ash_tyrant_hammer` |
| `echo_shockring` | data/bosses/eclipse_heart | `dg_ground` `slam` |
| `echo_stag_lane` | data/bosses/eclipse_heart | `dg_ground` `ab_hs_charge` `imp_soul` |
| `echo_wave` | data/bosses/eclipse_heart | `dg_ground` `fg_slab` |
| `eclipse_burst` | sim/ai/bosses/fallen_guardian | `dg_ground` `eclipse_blast` |
| `eclipse_dark` | sim/ai/bosses/eclipse_heart | `dg_ground` `eh_dark_bite` `boss_open` `eh_dark_loop` |
| `eclipse_ring` | data/bosses/fallen_guardian | `dg_ground` `fg_ring` |
| `eclipse_void` | sim/ai/bosses/fallen_guardian | `dg_ground` `eclipse_blast` `zl_dark` |
| `eclipse_wave` | data/bosses/fallen_guardian | `dg_ground` `fg_blade_run` |
| `ember_burst` | sim/ai/enemies | `dg_ground` `imp_fire` |
| `ember_pool` | data/bosses/ash_tyrant | `dg_ground` `imp_fire` `zl_fire` |
| `fire_burst` | data/companions | `ex_small` |
| `fire_pool` | data/enemies/abilities | `dg_ground` `imp_fire` `zl_fire` |
| `fire_trail` | data/abilities/guardian | `zl_fire` |
| `firebomb` | data/abilities/specials | `ex_small` `imp_fire` |
| `flame_circle` | data/abilities/arcanist | `zl_fire` |
| `flame_mantle` | data/abilities/arcanist | `zl_fire` |
| `fold_exit` | data/bosses/eclipse_heart | `dg_ground` `imp_dark` |
| `fold_scar` | data/bosses/eclipse_heart | `dg_ground` `imp_dark` `zl_dark` |
| `forge_embers` | sim/ai/bosses/ash_tyrant | `dg_ground` `imp_fire` |
| `frost_echo` | data/abilities/arcanist | `ar_frost_echo` |
| `frost_field` | data/companions | `zl_frost` |
| `frost_trail` | data/effects/boons | `zl_frost` |
| `frostflask` | data/abilities/specials | `imp_ice` |
| `gaze_beam` | sim/ai/bosses/drowned_oracle | `dg_ground` `beam_ignite` `beam_out` `zl_beam` |
| `geyser` | data/bosses/drowned_oracle | `dg_ground` `do_gurgle` `boss_drowned_oracle_geyser` |
| `grave_hands` | data/abilities/soulcaller | `so_grasp_tick` |
| `ground_wave` | data/bosses/fallen_guardian | `dg_ground` `fg_slab` |
| `heart_counter_ring` | data/bosses/eclipse_heart | `dg_ground` `eh_nova2` |
| `heart_ring` | data/bosses/eclipse_heart | `dg_ground` `eh_nova2` |
| `hex` | data/enemies/abilities | `dg_ground` `imp_dark` |
| `hoof_ring` | data/bosses/hollow_stag | `dg_ground` `slam` |
| `hunting_fissure` | sim/ai/bosses/ash_tyrant | `dg_ground` `boss_ash_tyrant_fissure` `zl_fire` |
| `ice_burst` | data/elites | `dg_ground` `imp_ice` |
| `ice_ground` | data/abilities/specials | `zl_frost` |
| `judgement_mark` | data/abilities/guardian | `zl_dark` |
| `judgement_pull` | data/abilities/guardian | `wk_pull_loop` |
| `lava_fissure` | data/bosses/ash_tyrant | `dg_ground` `boss_ash_tyrant_fissure` `zl_fire` |
| `lava_flood` | sim/ai/bosses/ash_tyrant | `dg_ground` `boss_ash_tyrant_fissure` `zl_roll` |
| `leap_landing` | data/bosses/ash_tyrant | `dg_ground` `at_leap_fall` `at_land` |
| `life_thread` | data/abilities/soulcaller | still: jeder Puls heilt hörbar (heal) |
| `lightning_strike` | data/elites | `dg_ground` `lightning_strike` |
| `maw` | data/abilities/guardian | `wk_pull_loop` |
| `meteor` | data/abilities/arcanist | `ar_star_hit` |
| `mirror_burst` | sim/ai/bosses/drowned_oracle | `dg_ground` `imp_ice` |
| `oath_ring` | data/abilities/guardian | still: klingt beim Wirken und beim Auslösen (gu_oath, sh_mark, sh_snare_*, so_army_rise) |
| `open_graves` | data/abilities/soulcaller | still: klingt beim Wirken und beim Auslösen (gu_oath, sh_mark, sh_snare_*, so_army_rise) |
| `poison_pool` | data/elites | `dg_ground` `pool_poison` `zl_poison` |
| `prey_mark` | data/abilities/shade | still: klingt beim Wirken und beim Auslösen (gu_oath, sh_mark, sh_snare_*, so_army_rise) |
| `protect_field` | data/companions | `zl_ward` |
| `quake` | data/enemies/abilities | `dg_ground` `slam` |
| `rift` | data/enemies/abilities | `dg_ground` `imp_dark` |
| `safe_bubble` | sim/ai/bosses/drowned_oracle | `dg_ground` `zl_ward` |
| `seal` | sim/ai/bosses/seals | `dg_ground` `seal_appear` `fg_seal_on` |
| `shade_mist` | data/abilities/shade | `zl_dark` |
| `shadow_echo` | data/effects/legendaries | `imp_dark` |
| `shadow_pool` | data/bosses/fallen_guardian | `dg_ground` `imp_dark` `zl_dark` |
| `shadow_snare` | data/abilities/shade | still: klingt beim Wirken und beim Auslösen (gu_oath, sh_mark, sh_snare_*, so_army_rise) |
| `sky_tear` | data/abilities/arcanist | `lightning_strike` |
| `smoke` | data/abilities/specials | `sp_smoke_burst` `zl_dark` |
| `snare` | data/companions | `co_trap_set` `co_trap_snap` |
| `soul_well` | data/abilities/soulcaller | `so_well_tick` `zl_ward` |
| `stone_calm` | data/effects/boons | `sh_gain` |
| `thorn_ring` | data/bosses/hollow_stag | `dg_ground` `hs_ring_grow` `hs_ring_shut` |
| `thorn_trail` | data/bosses/hollow_stag | `dg_ground` `hs_thorn_ripe` `zl_briar` |
| `tidal_wave` | sim/ai/bosses/drowned_oracle | `dg_ground` `do_wave_go` `boss_drowned_oracle_tide` `do_wave_loop` |
| `tide_gap` | sim/ai/bosses/drowned_oracle | `dg_ground` `do_gap` `do_gap_loop` |
| `undertow` | data/bosses/drowned_oracle | `dg_ground` `do_pull_loop` |
| `venom_wake` | data/effects/boons | `zl_poison` |
| `void_beam` | data/bosses/eclipse_heart | `dg_ground` `beam_ignite` `beam_out` `zl_beam` |
| `void_beam_lead` | data/bosses/eclipse_heart | `dg_ground` |
| `void_heart` | data/effects/legendaries | `wk_pull_loop` |
| `void_rift` | data/companions, data/abilities/arcanist | `zl_dark` |
| `void_rift_line` | data/bosses/eclipse_heart | `dg_ground` `eh_rift` |
| `void_thorn` | data/bosses/eclipse_heart | `dg_ground` `imp_dark` |
| `volatile` | data/elites | `dg_fuse` `ex_small` `imp_fire` |
| `wandering_void` | sim/ai/bosses/eclipse_heart | `dg_ground` `imp_dark` `zl_dark` |
| `warding_banner` | data/abilities/guardian | `zl_ward` |
| `wrath_aura` | data/abilities/guardian | `zl_fire` |

### Geschoss

27 Einträge: 14 klingen, 13 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `arcane_bolt` | data/companions, data/abilities/weapons/arcanist | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer |
| `arcane_comet` | data/abilities/arcanist | `ar_missile` |
| `arcane_lance` | data/abilities/weapons/arcanist | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer |
| `arcane_missile` | data/abilities/arcanist | `ar_missile` |
| `arrow` | data/companions, data/enemies/abilities … | `pj_bow` `by_magic` |
| `crystal_charge` | data/abilities/weapons/arcanist | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer |
| `crystal_prism` | data/abilities/weapons/arcanist | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer |
| `cursed_page` | data/abilities/weapons/soulcaller | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer |
| `echo_stag` | data/bosses/eclipse_heart | `by_magic` |
| `echo_tear` | data/bosses/drowned_oracle | `do_tear` `imp_ice` `pj_loop_magic` |
| `eclipse_orb` | data/enemies/abilities | `pj_loop_magic` |
| `fire_bolt` | data/enemies/abilities | `by_magic` |
| `forge_spark` | data/bosses/ash_tyrant | `at_spark` `by_magic` `imp_fire` |
| `heart_orb` | data/bosses/eclipse_heart | `imp_arcane` `pj_loop_magic` |
| `heavy_arrow` | data/companions | still: Schuss eines Begleiters klingt beim Wirken nach Art und Element |
| `lightning_bolt` | data/companions | still: Schuss eines Begleiters klingt beim Wirken nach Art und Element |
| `oracle_tear` | data/bosses/drowned_oracle | `do_tear` `imp_ice` `pj_loop_magic` |
| `rune_spark` | data/abilities/weapons/arcanist | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer |
| `shadow_bolt` | data/enemies/abilities | `by_magic` |
| `shadow_scythe` | data/abilities/weapons/shade | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer |
| `soul_ray` | data/abilities/weapons/soulcaller | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer |
| `soul_spark` | data/abilities/soulcaller | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer |
| `spirit_bolt` | data/companions | still: Schuss eines Begleiters klingt beim Wirken nach Art und Element |
| `thorn` | data/enemies/abilities | `by_sharp` |
| `venom_dagger` | data/abilities/shade | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer |
| `verse_star` | data/effects/boons | `ar_missile` |
| `water_bolt` | data/enemies/abilities | `by_magic` |

### Fähigkeit

229 Einträge: 229 klingen, 0 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `sword_shield_l1` | guardian | `wp_sword_shield` |
| `sword_shield_l2` | guardian | `wp_sword_shield` |
| `sword_shield_l3` | guardian | `wp_sword_shield` |
| `sword_shield_h` | guardian | `swing_big` `gu_eid` |
| `hammer_l1` | guardian | `wp_hammer` |
| `hammer_l2` | guardian | `wp_hammer` |
| `hammer_l3` | guardian | `wp_hammer` |
| `hammer_h` | guardian | `swing_big` `gu_eid` |
| `greatsword_l1` | guardian | `wp_greatsword` |
| `greatsword_l2` | guardian | `wp_greatsword` |
| `greatsword_l3` | guardian | `wp_greatsword` |
| `greatsword_h` | guardian | `swing_big` `gu_eid` |
| `daggers_l1` | shade | `wp_daggers` |
| `daggers_l2` | shade | `wp_daggers` |
| `daggers_l3` | shade | `wp_daggers` |
| `daggers_l4` | shade | `wp_daggers` |
| `daggers_h` | shade | `cs_shade` `sh_stab` |
| `shortsword_l1` | shade | `wp_shortsword` |
| `shortsword_l2` | shade | `wp_shortsword` |
| `shortsword_l3` | shade | `wp_shortsword` |
| `shortsword_h` | shade | `cs_shade` `sh_stab` |
| `shadowblades_l1` | shade | `wp_shadowblades` |
| `shadowblades_l2` | shade | `wp_shadowblades` |
| `shadowblades_l3` | shade | `wp_shadowblades` |
| `shadowblades_l4` | shade | `wp_shadowblades` |
| `shadowblades_h` | shade | `cs_shade` `sh_flurry_end` |
| `staff_l1` | arcanist | `wp_staff` |
| `staff_l2` | arcanist | `wp_staff` |
| `staff_l3` | arcanist | `wp_staff` |
| `staff_h` | arcanist | `cs_arcanist` `ar_prism` |
| `runefocus_l1` | arcanist | `wp_runefocus` |
| `runefocus_l2` | arcanist | `wp_runefocus` |
| `runefocus_l3` | arcanist | `wp_runefocus` |
| `runefocus_l4` | arcanist | `wp_runefocus` |
| `runefocus_h` | arcanist | `cs_arcanist` `ar_prism` |
| `crystal_l1` | arcanist | `wp_crystal2` |
| `crystal_l2` | arcanist | `wp_crystal2` |
| `crystal_l3` | arcanist | `wp_crystal2` |
| `crystal_h` | arcanist | `cs_arcanist` `ar_prism` |
| `soulstaff_l1` | soulcaller | `wp_soulstaff` |
| `soulstaff_l2` | soulcaller | `wp_soulstaff` |
| `soulstaff_l3` | soulcaller | `wp_soulstaff` |
| `soulstaff_h` | soulcaller | `cs_soulcaller` `so_drum` |
| `totem_l1` | soulcaller | `wp_totem` |
| `totem_l2` | soulcaller | `wp_totem` |
| `totem_l3` | soulcaller | `wp_totem` |
| `totem_h` | soulcaller | `cs_soulcaller` `so_drum` |
| `cursedbook_l1` | soulcaller | `wp_cursedbook` |
| `cursedbook_l2` | soulcaller | `wp_cursedbook` |
| `cursedbook_l3` | soulcaller | `wp_cursedbook` |
| `cursedbook_h` | soulcaller | `cs_soulcaller` `so_drum` |
| `basic_light1` | light | `swing_light` |
| `basic_light2` | light | `swing_light` |
| `basic_light3` | light | `swing_light` |
| `basic_heavy` | heavy | `cs_guardian` `swing_big` |
| `shield_bash` | active | `cs_guardian` `ab_shield_bash` |
| `earthsplitter` | active | `cs_guardian` `gu_rift` |
| `unyielding` | active | `cs_guardian` `gu_unyielding` |
| `challenge` | active | `cs_guardian` `gu_challenge` |
| `iron_charge` | active | `cs_guardian` `gu_charge` |
| `warding_banner` | active | `cs_guardian` `gu_banner` |
| `oath_link` | active | `cs_guardian` `gu_oath` |
| `judgement_leap` | active | `cs_guardian` `gu_leap` |
| `bulwark` | ultimate | `cs_guardian_ult` `gu_dome` `ab_bulwark` |
| `wrath_of_oath` | ultimate | `cs_guardian_ult` `ab_wrath_of_oath` |
| `shadowstrike` | shade | `cs_shade` `sh_step` |
| `deathblades` | shade | `cs_shade` |
| `miststep` | shade | `cs_shade` `ab_miststep` |
| `markprey` | shade | `cs_shade` `sh_mark` |
| `venom_fan` | shade | `cs_shade` `sh_fan` |
| `shadow_snare` | shade | `cs_shade` `sh_snare_set` |
| `blade_storm` | shade | `cs_shade` `ab_blade_storm` |
| `execution` | shade | `cs_shade` `sh_step` |
| `dance_of_darkness` | shade | `cs_shade_ult` `ab_dance_of_darkness` |
| `night_of_knives` | shade | `cs_shade_ult` `sh_clone` `ab_night_of_knives` |
| `arcane_missiles` | arcanist | `cs_arcanist` |
| `frost_nova` | arcanist | `cs_arcanist` `ab_frost_nova` |
| `void_rift` | arcanist | `cs_arcanist` `ar_rift_open` `ar_rift_pull` |
| `flame_circle` | arcanist | `cs_arcanist` `ar_ring` |
| `chain_lightning` | arcanist | `cs_arcanist` `ab_chain_lightning` |
| `phase_step` | arcanist | `cs_arcanist` `ar_blink` |
| `sky_tear` | arcanist | `cs_arcanist` `ar_sky` |
| `starfall` | arcanist | `cs_arcanist` `ar_star_fall` |
| `eclipse_nova` | arcanist | `ar_nova_in` |
| `absolute_zero` | arcanist | `cs_arcanist_ult` `ab_absolute_zero` |
| `soul_spark` | soulcaller | `cs_soulcaller` `so_spark` |
| `spirit_guardian` | soulcaller | `cs_soulcaller` `so_guard` |
| `soul_bind` | soulcaller | `cs_soulcaller` `so_bind` |
| `life_return` | soulcaller | `cs_soulcaller` `so_life` |
| `lament` | soulcaller | `cs_soulcaller` `so_lament` `ab_lament` |
| `soul_well` | soulcaller | `cs_soulcaller` `so_well` |
| `grave_grasp` | soulcaller | `cs_soulcaller` `so_grasp` |
| `soul_exchange` | soulcaller | `cs_soulcaller` `so_exchange` |
| `army_of_lost` | soulcaller | `cs_soulcaller_ult` `ab_army_of_lost` |
| `requiem` | soulcaller | `cs_soulcaller_ult` `so_requiem_hit` `ab_requiem` |
| `sp_firebomb` | special | `sp_throw` |
| `sp_smoke` | special | `sp_throw` |
| `sp_ward` | special | `sp_ward_set` |
| `sp_frostflask` | special | `sp_throw` |
| `sp_soulbell` | special | `sp_soulbell_hit` |
| `lost_claw` | lost | `dg_blade` `dg_blade_go` `en_lost_attack` |
| `lost_lunge` | lost | `dg_blade` `dg_blade_go` `en_lost_attack` |
| `sh_slash` | shadow_hunter | `dg_blade` `dg_blade_go` `en_demon_attack` |
| `sh_backstab` | shadow_hunter | `dg_blade` `dg_blade_go` `en_demon_attack` |
| `sh_shadowstep` | shadow_hunter | `en_demon_attack` |
| `ck_cleave` | cursed_knight | `dg_blade` `dg_blade_go` `en_knight_attack` |
| `ck_bash` | cursed_knight | `dg_blade` `dg_blade_go` `en_knight_attack` |
| `ck_judgement` | cursed_knight | `dg_red` `dg_red_go` `en_knight_attack` |
| `mw_bolt` | mist_witch | `dg_magic` `dg_blade_go` `en_caster_attack` |
| `mw_hex` | mist_witch | `dg_magic` `dg_blade_go` `en_caster_attack` |
| `mw_call` | mist_witch | `dg_call` `en_caster_attack` |
| `mw_mist` | mist_witch | `en_caster_attack` |
| `se_bite` | soul_eater | `dg_blade` `dg_blade_go` `en_demon_attack` |
| `se_drain` | soul_eater | `dg_pull` `dg_blade_go` `en_demon_attack` |
| `se_burst` | soul_eater | `dg_pull` `dg_blade_go` `en_demon_attack` |
| `co_sweep` | colossus | `dg_blade` `dg_blade_go` `en_giant_attack` |
| `co_slam` | colossus | `dg_red` `dg_red_go` `en_giant_attack` |
| `co_quake` | colossus | `dg_ground` `dg_blade_go` `en_giant_attack` |
| `co_boulder` | colossus | `dg_shot` `dg_blade_go` `en_giant_attack` |
| `sl_scratch` | shadeling | `dg_blade` `dg_blade_go` `en_demon_attack` |
| `sl_leap` | shadeling | `dg_blade` `dg_blade_go` `en_demon_attack` |
| `tb_bite` | thorn_beast | `dg_blade` `dg_blade_go` `en_beast_attack` |
| `tb_charge` | thorn_beast | `dg_charge` `dg_blade_go` `en_beast_attack` |
| `tb_spikes` | thorn_beast | `dg_shot` `dg_blade_go` `en_beast_attack` |
| `ra_shot` | ruin_archer | `dg_shot` `dg_blade_go` `en_lost_attack` |
| `ra_volley` | ruin_archer | `dg_shot` `dg_blade_go` `en_lost_attack` |
| `ra_kick` | ruin_archer | `dg_blade` `dg_blade_go` `en_lost_attack` |
| `dr_grab` | drowned | `dg_blade` `dg_blade_go` `fa_drowned` |
| `dr_slam` | drowned | `dg_blade` `dg_blade_go` `fa_drowned` |
| `dr_spew` | drowned | `dg_ground` `dg_blade_go` `fa_drowned` |
| `tp_bolt` | tide_priest | `dg_magic` `dg_blade_go` `en_caster_attack` |
| `tp_mend` | tide_priest | `dg_call` `en_caster_attack` |
| `tp_veil` | tide_priest | `dg_call` `en_caster_attack` |
| `tp_wave` | tide_priest | `dg_ground` `dg_blade_go` `en_caster_attack` |
| `ef_slash` | ember_fiend | `dg_blade` `dg_blade_go` `fa_ember` |
| `ef_dash` | ember_fiend | `dg_charge` `dg_blade_go` `fa_ember` |
| `ef_detonate` | ember_fiend | `dg_fuse` `dg_red_go` `fa_ember` |
| `as_embers` | ash_shaman | `dg_magic` `dg_blade_go` `en_caster_attack` |
| `as_pool` | ash_shaman | `en_caster_attack` |
| `as_rally` | ash_shaman | `dg_call` `en_caster_attack` |
| `ea_orb` | eclipse_acolyte | `dg_magic` `dg_blade_go` `en_caster_attack` |
| `ea_beam` | eclipse_acolyte | `dg_beam` `dg_red_go` `en_caster_attack` |
| `ea_blink` | eclipse_acolyte | `en_caster_attack` |
| `ea_rifts` | eclipse_acolyte | `en_caster_attack` |
| `sg_strike` | spirit_guard | `imp_soul` |
| `sg_guard` | spirit_guard | `imp_soul` |
| `ls_dive` | lost_soul | `imp_soul` |
| `sc_flurry` | shadow_clone | `imp_dark` |
| `pl_throw` | enemy | `cs_guardian` `swing_big` |
| `pl_swat` | enemy | `cs_guardian` `swing_big` |
| `pl_shot` | enemy | `cs_guardian` `swing_big` |
| `pl_sweep` | enemy | `cs_guardian` `swing_big` |
| `pl_ram` | enemy | `cs_guardian` `swing_big` |
| `hs_gore` | hollow_stag | `dg_blade` `hs_gore_w` `dg_blade_go` `hs_antler` |
| `hs_toss` | hollow_stag | `dg_blade` `hs_gore_w` `dg_blade_go` `hs_antler` |
| `hs_hoof` | hollow_stag | `dg_ground` `hs_hoof_w` `dg_blade_go` `slam` |
| `hs_kick` | hollow_stag | `dg_blade` `hs_hoof_w` `dg_blade_go` `hs_antler` |
| `hs_bound` | hollow_stag | `dg_charge` `hs_hoof_w` `hs_leap` |
| `hs_charge` | hollow_stag | `dg_charge` `hs_gore_w` `dg_blade_go` `ab_hs_charge` `hs_hooves` |
| `hs_roots` | hollow_stag | `hs_hoof_w` `hs_root_plant` |
| `hs_call` | hollow_stag | `dg_call` `hs_call2` |
| `hs_vanish` | hollow_stag | `hs_vanish_w` `hs_vanish2` |
| `hs_mistrun` | hollow_stag | `dg_charge` `hs_gore_w` `dg_blade_go` `ab_hs_charge` `hs_hooves` |
| `hs_stampede` | hollow_stag | `dg_charge` `hs_gore_w` `dg_blade_go` `ab_hs_charge` `hs_hooves` |
| `at_hammer` | ash_tyrant | `dg_red` `at_lift` `dg_red_go` `at_blow` |
| `at_hammer_chain` | ash_tyrant | `dg_red` `at_lift` `dg_red_go` `at_blow` |
| `at_sweep` | ash_tyrant | `dg_blade` `at_lift` `dg_blade_go` `swing_big` |
| `at_sparks` | ash_tyrant | `dg_shot` `at_lift` `dg_blade_go` `at_spark` |
| `at_fissures` | ash_tyrant | `at_lift` `at_blow` `at_crack` |
| `at_leap` | ash_tyrant | `dg_red` `at_lift` `dg_red_go` `at_leap_up` |
| `at_ashrain` | ash_tyrant | `at_lift` `at_rain_start` |
| `at_call` | ash_tyrant | `dg_call` `at_lift` `boss_ash_tyrant_roar` |
| `at_forge` | ash_tyrant | `at_forge_start` `at_bellows` |
| `at_hunt` | ash_tyrant | `at_lift` `at_blow` `at_crack` |
| `at_flood` | ash_tyrant | `at_lift` `at_flood_go` |
| `eh_lash` | eclipse_heart | `dg_blade` `eh_draw` `dg_blade_go` `eh_lash2` |
| `eh_thorns` | eclipse_heart | `dg_ground` `eh_draw` `dg_blade_go` `eh_lash2` |
| `eh_nova` | eclipse_heart | `eh_draw` `eh_nova2` |
| `eh_spiral` | eclipse_heart | `dg_magic` `eh_draw` `dg_blade_go` `eh_nova2` |
| `eh_rifts` | eclipse_heart | `eh_draw` `eh_rift` |
| `eh_fold` | eclipse_heart | `eh_draw` `eh_fold2` |
| `eh_echo_stag` | eclipse_heart | `dg_charge` `eh_echo` `dg_blade_go` `ab_hs_charge` |
| `eh_echo_guardian` | eclipse_heart | `eh_echo` `ab_fg_wave` |
| `eh_echo_oracle` | eclipse_heart | `eh_echo` |
| `eh_echo_tyrant` | eclipse_heart | `dg_red` `eh_echo` `dg_red_go` |
| `eh_dusk` | eclipse_heart | `eh_dusk_w` `ab_eh_dusk` |
| `eh_beams` | eclipse_heart | `dg_beam` `eh_draw` `dg_red_go` `ab_eh_beams` |
| `eh_sealed` | eclipse_heart | `eh_seal_start` `eh_sealed_loop` |
| `cg_strike` | companion | `cs_guardian` `swing_big` |
| `cg_bash` | companion | `cs_guardian` `swing_big` |
| `cg_crush` | companion | `cs_guardian` `swing_big` |
| `cg_challenge` | companion | `cs_guardian` `swing_big` |
| `cg_ward` | companion | `cs_guardian` `swing_big` |
| `ca_bolt` | companion | `cs_guardian` `swing_big` |
| `ca_frost` | companion | `cs_guardian` `swing_big` |
| `ca_fire` | companion | `cs_guardian` `swing_big` |
| `ca_chain` | companion | `cs_guardian` `swing_big` |
| `ca_rift` | companion | `cs_guardian` `swing_big` |
| `ch_arrow` | companion | `cs_guardian` `swing_big` |
| `ch_mark` | companion | `cs_guardian` `swing_big` |
| `ch_pierce` | companion | `cs_guardian` `swing_big` |
| `ch_trap` | companion | `cs_guardian` `swing_big` |
| `ch_venom` | companion | `cs_guardian` `swing_big` |
| `he_bolt` | companion | `cs_guardian` `swing_big` |
| `he_heal` | companion | `cs_guardian` `swing_big` |
| `he_shield` | companion | `cs_guardian` `swing_big` |
| `he_bless` | companion | `cs_guardian` `swing_big` |
| `he_bind` | companion | `cs_guardian` `swing_big` |
| `fg_cleave` | fallen_guardian | `dg_blade` `fg_draw` `dg_blade_go` `fg_cut` |
| `fg_backswing` | fallen_guardian | `dg_blade` `fg_draw` `dg_blade_go` `fg_cut` |
| `fg_overhead` | fallen_guardian | `dg_red` `fg_draw` `dg_red_go` `fg_ring` |
| `fg_wave` | fallen_guardian | `fg_draw` `ab_fg_wave` |
| `fg_shadowrush` | fallen_guardian | `dg_charge` `fg_draw` `dg_blade_go` `fg_rush` |
| `fg_fade` | fallen_guardian | `fg_fade_out` |
| `fg_pools` | fallen_guardian | `fg_draw` |
| `fg_rings` | fallen_guardian | `dg_red` `fg_draw` `dg_red_go` `fg_ring` |
| `fg_crescent` | fallen_guardian | `dg_magic` `fg_draw` `dg_blade_go` `fg_cut` |
| `fg_judgement` | fallen_guardian | `fg_ring` `wx_gust` `fg_judge_loop` |
| `do_tears` | drowned_oracle | `dg_magic` `do_breath` `dg_blade_go` |
| `do_lash` | drowned_oracle | `dg_blade` `do_breath` `dg_blade_go` `do_whip` |
| `do_geysers` | drowned_oracle | `do_breath` |
| `do_tide` | drowned_oracle | `do_breath` |
| `do_crosstide` | drowned_oracle | `do_breath` |
| `do_undertow` | drowned_oracle | `dg_pull` `do_breath` `dg_red_go` `flood_burst` |
| `do_fade` | drowned_oracle | `do_fade_out` |
| `do_mirrors` | drowned_oracle | `do_breath` `do_mirror_on` |
| `do_drown` | drowned_oracle | `do_drown_up` |
| `do_gaze` | drowned_oracle | `dg_beam` `do_breath` `dg_red_go` |
| `do_echo` | mirror_image | `dg_magic` |

### Zustand an mir

24 Einträge: 19 klingen, 5 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `burn` |  | `imp_fire` |
| `chill` |  | `imp_ice` |
| `freeze` |  | `st_freeze` |
| `shock` |  | `imp_lightning` |
| `wet` |  | `step_water` |
| `weaken` |  | still: bewusst still (docs/SOUNDDESIGN.md, 2.5) |
| `mark` |  | `st_curse` |
| `poison` |  | `imp_poison` |
| `bleed` |  | `bd_light` |
| `stun` |  | `st_stun` |
| `root` |  | `st_root` |
| `slow` |  | still: bewusst still (docs/SOUNDDESIGN.md, 2.5) |
| `silence` |  | `st_silence` |
| `vulnerable` |  | `st_curse` |
| `soulbind` |  | `imp_soul` |
| `taunt` |  | still: bewusst still (docs/SOUNDDESIGN.md, 2.5) |
| `curse` |  | `st_curse` |
| `invisible` |  | `dodge` |
| `invulnerable` |  | still: bewusst still (docs/SOUNDDESIGN.md, 2.5) |
| `haste` |  | `swing_light` |
| `regen` |  | still: bewusst still (docs/SOUNDDESIGN.md, 2.5) |
| `fortify` |  | `st_boon` |
| `empower` |  | `st_boon` |
| `enrage` |  | `st_boon` |

### Zustand am Gegner

24 Einträge: 6 klingen, 18 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `burn` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `chill` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `freeze` |  | `st_freeze` |
| `shock` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `wet` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `weaken` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `mark` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `poison` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `bleed` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `stun` |  | `st_stun` |
| `root` |  | `st_root` |
| `slow` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `silence` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `vulnerable` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `soulbind` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `taunt` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `curse` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `invisible` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `invulnerable` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `haste` |  | `el_frenzy` |
| `regen` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `fortify` |  | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) |
| `empower` |  | `el_frenzy` |
| `enrage` |  | `el_frenzy` |

### Zusammenspiel

15 Einträge: 15 klingen, 0 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `shatter` |  | `sy_core` `imp_ice` |
| `shadowburn` |  | `sy_core` `imp_fire` `imp_dark` |
| `charged_bulwark` |  | `sy_core` `imp_arcane` |
| `collapse` |  | `sy_core` `imp_arcane` |
| `soulstorm` |  | `sy_core` `imp_lightning` `imp_soul` |
| `thunderstorm` |  | `sy_core` `imp_lightning` `imp_ice` |
| `toxic_blast` |  | `sy_core` `imp_fire` `imp_poison` |
| `steam_burst` |  | `sy_core` `steam_hiss` `imp_ice` |
| `overload` |  | `sy_core` `imp_arcane` `imp_lightning` |
| `blood_rite` |  | `sy_core` `imp_soul` |
| `soul_harvest` |  | `sy_core` `imp_soul` `imp_dark` |
| `landslide` |  | `sy_core` |
| `pincer` |  | `sy_core` |
| `firestorm` |  | `sy_core` `imp_fire` |
| `mist_reaping` |  | `sy_core` `imp_dark` |

### Gegenstand der Welt

18 Einträge: 5 klingen, 13 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `chest` |  | `chest_t3` `chest` |
| `exit_portal` |  | `portal` |
| `lever` |  | `lever` |
| `lore` |  | `lore_read` |
| `sealed_gate` |  | `lore_read` |
| `shrine` |  | still: klingt über sein eigenes Ereignis: shrine |
| `cursed_shrine` |  | still: klingt über sein eigenes Ereignis: curse_bind |
| `blood_altar` |  | still: klingt über sein eigenes Ereignis: blood_rite |
| `lost_soul` |  | still: klingt über sein eigenes Ereignis: soul_release |
| `merchant` |  | still: klingt über sein eigenes Ereignis: trade und Begrüßung |
| `event` |  | still: klingt über sein eigenes Ereignis: je Ereignis ein eigenes fx |
| `resource` |  | still: klingt über sein eigenes Ereignis: harvest_* |
| `campfire` |  | still: klingt über sein eigenes Ereignis: campfire_rest |
| `secret_wall` |  | still: klingt über sein eigenes Ereignis: wall_crumble |
| `rune_plate` |  | still: klingt über sein eigenes Ereignis: rune_on |
| `npc` |  | still: klingt über sein eigenes Ereignis: Laut der Person |
| `building` |  | still: klingt über sein eigenes Ereignis: ui_open_* |
| `breakable` |  | still: klingt über sein eigenes Ereignis: break_* |

### Tor

7 Einträge: 6 klingen, 1 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `thorns` |  | `gate_thorns_open` `gate_thorns_close` |
| `portcullis` |  | `gate_portcullis_open` `gate_portcullis_close` |
| `veil` |  | `gate_veil_open` `gate_veil_close` |
| `fire` |  | `gate_fire_open` `gate_fire_close` |
| `hidden` |  | still: meldet sich als wall_crumble |
| `trunk` |  | `gate_thorns_open` `gate_thorns_close` |
| `cross` |  | `gate_thorns_open` `gate_thorns_close` |

### Requisite

14 Einträge: 14 klingen, 0 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `campfire` |  | `em_fire` |
| `brazier` |  | `em_fire` |
| `torch` |  | `em_fire` |
| `candles` |  | `em_fire` |
| `lantern` |  | `em_fire` |
| `crystal_blue` |  | `em_crystal` |
| `crystal_violet` |  | `em_crystal` |
| `eclipse_shard` |  | `em_crystal` |
| `rune_stone` |  | `em_crystal` |
| `obelisk` |  | `em_obelisk` |
| `monolith` |  | `em_obelisk` |
| `chain_pillar` |  | `em_chain` |
| `rift` |  | `em_rift` |
| `lava_vent` |  | `em_vent` |

### Augenblick

11 Einträge: 11 klingen, 0 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `Schild eines Gegners entsteht` | Schildelite, Gezeitenpriester | `foe_shield_on` |
| `Schild eines Gegners zerspringt` |  | `el_shield_pop` |
| `Portal zur Heimkehr baut sich auf` | nach dem Boss | `portal_build` |
| `Spiegelbilder stehen da` | Ertrunkenes Orakel | `do_image_loop` `do_weep` |
| `Herz schwebt` | Herz der Eclipse | `eh_hover_loop` `arena_eh` |
| `Elite kommt in Sicht` |  | `elite_mark` |
| `Held: wenig Leben` |  | `low_hp` |
| `Held: Ausdauer leer` |  | `no_stamina` |
| `Held: Ultimate bereit` |  | `ult_ready` |
| `Held: am Boden` |  | `down_self` `down_loop` |
| `Held: Schild gewonnen` |  | `sh_gain` |

### Film

36 Einträge: 36 klingen, 0 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `kette 1a` | Einstellung | `wx_gust` `foot_grass` `bed_hub` `hub` |
| `kette 1b` | Einstellung | `bed_hub` `hub` |
| `kette 2a` | Einstellung | `wx_gust` `bed_hub` `bed_valtheris` `hub` `sanctum` |
| `kette 2b` | Einstellung | `wx_gust` `bed_valtheris` `sanctum` |
| `kette 3a` | Einstellung | `forge_hammer` `em_fire` `boss_ash_tyrant` |
| `kette 3a: Ruck bei 0.72 s` | Erschütterung | `forge_hammer` |
| `kette 3a: Ruck bei 1.72 s` | Erschütterung | `forge_hammer` |
| `kette 3b` | Einstellung | `forge_hammer` `em_chain` `eclipse_shift` `em_fire` `boss_ash_tyrant` |
| `kette 3b: Ruck bei 0.02 s` | Erschütterung | `em_chain` `eclipse_shift` |
| `kette 3c` | Einstellung | `em_chain` `chain_break` `boss_ash_tyrant` |
| `kette 3c: Ruck bei 1.5 s` | Erschütterung | `chain_break` |
| `kette 3d` | Einstellung | `em_chain` `boss_ash_tyrant` |
| `kette 3d: Ruck bei 1.05 s` | Erschütterung | `em_chain` |
| `kette 3d: Ruck bei 2.2 s` | Erschütterung | `em_chain` |
| `kette 3e` | Einstellung | `em_chain` `slam` `chain_break` `boss_ash_tyrant` |
| `kette 3e: Ruck bei 0.3 s` | Erschütterung | `em_chain` `slam` `chain_break` |
| `kette 4a` | Einstellung | `eclipse_blast` `mirror_break` `seal_break` |
| `kette 4a: Ruck bei 0.05 s` | Erschütterung | `eclipse_blast` `mirror_break` |
| `kette 4b` | Einstellung | `slam` `eclipse_bed` `woods` |
| `kette 4b: Ruck bei 2.1 s` | Erschütterung | `slam` |
| `kette 4b: Ruck bei 3.4 s` | Erschütterung | `slam` |
| `kette 4c` | Einstellung | `wx_gust` `eclipse_bed` `woods` |
| `kette 5a` | Einstellung | `wall_crumble` `so_army_rise` `eclipse_bed` `bed_woods` `woods` |
| `kette 5b` | Einstellung | `so_army_rise` `sig_whisper` `fw_lost` `bed_woods` `woods` |
| `kette 6a` | Einstellung | `hs_breath` `bed_woods` `boss_ash_tyrant` |
| `kette 6b` | Einstellung | `fg_draw` `boss_ash_tyrant` |
| `kette 6c` | Einstellung | `do_breath` `boss_ash_tyrant` |
| `kette 6d` | Einstellung | `at_breath` `slam` `boss_ash_tyrant` |
| `kette 6d: Ruck bei 1.75 s` | Erschütterung | `slam` |
| `kette 7a` | Einstellung | `loot_beam` `sig_whisper` `soul_release` `boss_ash_tyrant` `title` |
| `kette 7b` | Einstellung | `soul_release` `wx_rain_stone` `title` |
| `kette 8` | Einstellung | `wx_thunder_far` `fw_lost` `foot_stone` `step_water` `wx_rain_stone` |
| `laterne L1` | Einstellung | `fw_lost` `sig_whisper` `wx_rain_stone` `woods` |
| `laterne L2` | Einstellung | `loot_beam` `soul_release` `wx_rain_stone` `woods` `title` |
| `laterne L2: Ruck bei 0.5 s` | Erschütterung | `loot_beam` |
| `laterne L3` | Einstellung | `loot_beam` `wx_rain_stone` `title` |

### Wirkung

673 Einträge: 48 klingen, 625 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `g_aura_wrath` |  | `ab_wrath_of_oath` `wk_quake` |
| `g_thorns` | Talent Dornenwall | `wk_thorns` |
| `g_last_stand` | Talent Letzter Stand | `revive` |
| `g_fury` | Talent Eid der Raserei | `gu_wrath_wave` |
| `g_epicenter` | Talent Epizentrum | `wk_quake` |
| `s_prey_crit` | Talent Witterung | `co_mark` |
| `s_rite` | Talent Geteiltes Blut | `blood_rite` |
| `s_leech` | Talent Zehrendes Gift | `heal` |
| `s_spread` | Talent Ansteckung | `imp_poison` |
| `s_plague` | Talent Pesthauch | `imp_poison` |
| `s_kill_step` | Talent Weiter, nur weiter | `sh_step` `sh_stab` |
| `s_mist_rush` | Talent Schwarze Ernte | `ab_miststep` |
| `s_ambush` | Talent Aus dem Nichts | `wk_ready_dark` |
| `a_deathfire` | Talent Letzter Funke | `wk_ember_leap` |
| `a_ignite` | Talent Weltenbrand | `imp_fire` |
| `a_ice_skin` | Talent Eishaut | `sh_gain` |
| `a_surge` | Talent Vierte Wahrheit | `wk_ready_arc` `wk_surge` |
| `c_last_breath` | Talent Letzter Atem | `wk_choir` |
| `c_choir` | Talent Chor der Verlorenen | `wk_choir` |
| `c_covenant` | Talent Bund der Lebenden | `blood_rite` |
| `c_benediction` | Talent Segen der Heimkehr | `wk_bless` |
| `c_contagion` | Talent Wandernder Fluch | `imp_dark` |
| `b_stone_calm` | Segen Steinerne Ruhe | `sh_gain` |
| `b_frost_trail` | Segen Raureifspur | `zl_frost` |
| `b_venom_wake` | Segen Giftiger Abschied | `zl_poison` |
| `b_moon_ward` | Segen Mondschild | `sh_gain` |
| `b_storm_tally` | Segen Zorn der Sechs | `imp_lightning` |
| `b_bursting_husks` | Segen Berstende Hüllen | `ex_small` |
| `b_last_ember` | Segen Die letzte Glut | `wk_ember_leap` `ex_small` |
| `b_iron_answer` | Segen Eiserne Antwort | `wk_quake` `hit_metal` |
| `b_unbowed` | Segen Ungebeugt | `cs_guardian` `gu_unyielding` `gu_challenge` `sh_gain` |
| `b_prism_tear` | Segen Prismenriss | `imp_arcane` |
| `b_third_verse` | Segen Der dritte Vers | `ar_missile` |
| `b_soul_tide` | Segen Überfließende Seele | `sh_gain` |
| `lg_fallen_king` |  | `wk_quake` |
| `lg_thousand_shadows` |  | `imp_dark` `wk_shade_leap` |
| `lg_eclipse_eye` |  | `wk_eye` |
| `lg_storm_crown` |  | `imp_lightning` |
| `lg_mirror_bulwark` |  | `wk_mirror_beam` |
| `lg_blood_moon` |  | `heal` |
| `lg_grave_choir` |  | `imp_soul` |
| `lg_last_watch` |  | `revive` |
| `lg_hunger` |  | `wk_hunger` |
| `lg_echo_blade` |  | `by_sharp` |
| `lg_void_heart` |  | `wk_pull_loop` |
| `lg_first_shadow` |  | `wk_first_shadow` |
| `set_last_oath_4` |  | `wk_bless` |
| `set_ash_voices_4` |  | `imp_fire` |

Dazu 603 Wirkungen, die nur Zahlen ändern, und 22, die Schaden oder einen Zustand am Ziel auslösen und dort als Treffer oder Zustand klingen. Vollständig mit `--alles`.
