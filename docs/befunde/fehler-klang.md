# Fehlersuche: Klang (P10)
**Niemand hat etwas angehört.** Alles hier ist gelesen, gerechnet oder gemessen. Ob ein Klang gefällt und zum Bild passt, muss ein Mensch hören. Kein externer Dienst wurde benutzt; Aufnahmen und Pegel von Kuschel und Gizmo sind unverändert.

„Nachgeprüft“ nennt die erneute Messung durch dieselbe Session. **Den Haken setzt eine andere Session.** „Abschluss“ ist der Commit, mit dem diese Datei kam, „Nachtrag“ der danach.

## Funde
| Nr. | Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|---|
| 1 | Hauptleute, Wärter, Bootsmann (`run.bossId` bleibt leer) | Durchspielen mit Mithörlauf, `lead.ts` | Kampf klang wie ein gewöhnlicher: keine Bossmusik, kein Arenahall, kein Atem, kein Knien | `ad8e691` | erneut gemessen: 108 bis 733 s als Boss geführt; `audio.lead.test.ts` |
| 2 | Fall der 28 kleinen Bosse | ebenso | kein Todeslaut, kein Schlussakkord: Für sie gibt es kein `bossDown` | `ad8e691` | je Sieg genau ein Todeslaut; Test |
| 3 | Vorlauf der Bossklänge | ebenso, Zeit zwischen Planung und erstem Bedarf | Bossaufträge und Jagden 0 s Vorlauf, der erste Ruf konnte ausfallen. Jetzt von Beginn an im Vorrat, ab 45 m bereit; Wärter ab 70 m im Vorrat, ab 24 m bereit | `ad8e691` | Bossruf überall rechtzeitig; Test |
| 4 | Auftragsfremde Gegner (Soldaten u. a.) | Mithörlauf, Spalte „nie geplant“ | Zeichen, Stimmen, Schritte erst beim ersten Bedarf geladen | `ad8e691` | Test |
| 5 | Einzelklänge der Jagden und Türen (`hs_leap`, `hs_wall`, `fg_fade_in`, `do_mirror_off`, `lore_read` …) | ebenso | nie eingeplant | `ad8e691` | Plan gelesen, kein erneuter Mithörlauf |
| 6 | Schritte der Gegner und Bosse aller Etappen | Tabelle gegen Register | viele Figuren ohne Schritt oder mit falschem Gang. Zehn schweben oder fliegen: bewusst still (`AFLOAT`) | `49ae91f` | Test: jede Figur hat Schritte oder steht in `AFLOAT` |
| 7 | Abgleich: Namen, die erst im Lauf entstehen | Mitschnitt von 4932 Simulationstests | 115 Namen kannte der Abgleich nicht (`impact_*`, `syn_*`, Tabellen); jetzt aufgenommen, davon sieben Effekte ohne jeden Klang, siehe die nächsten Zeilen | `b3ad844` | Abgleich: 0 ohne Klang |
| 8 | Pfahlreihe der Soldaten (`stakes_hit`, `stakes_break`) | Abgleich | stumm → Holz, brechend | `b3ad844` | Abgleich |
| 9 | Faden der Sanitäterin (`raise_thread`) | Abgleich | stumm → tiefer Heilton | `b3ad844` | Abgleich |
| 10 | Kältestrahl, Wärmeraub (`frost_beam`, `warmth_drain`) | Abgleich | stumm → hoher und tiefer Zauberton | `b3ad844` | Abgleich |
| 11 | Blutdurst einer Elite (`blood_drain`) | Abgleich | stumm → Heilung am Gegner | `b3ad844` | Abgleich |
| 12 | Aus dem Eisloch klettern (`ice_climb`) | Abgleich | stumm → triefendes Wasser | `b3ad844` | Abgleich |
| 13 | Handglocke im Geleit, Hut des Ausrufers (`hand_bell`, `crier_call`) | Leihgaben gelesen | Klingenschlag des Wächters statt Glocke → `un_chime` | `b3ad844` | Abgleich |
| 14 | Laden herunter (`shutter_lowered`) | ebenso | Holzhacken → Fensterladen | `b3ad844` | Abgleich |
| 15 | Boot abstoßen (`boat_push`), Deck kippt (`deck_tilt`) | ebenso | Schritt im Wasser, Mauerbruch → Riemen, Planken | `b3ad844` | Abgleich |
| 16 | Gesten der neuen Bosse | `gestures.ts` gelesen | nur fünf Bosse galten als Boss (30 m, Bosskanal) | Abschluss | bestehende Gestentests |
| 17 | Fenster schließen, „Zurück“, „Alles klar“, Update-Schild | `e2e/audio.knoepfe.mjs`, Quelltext | Klick und Schließen zugleich, oder gar nichts | `ad8e691` | Knopflauf: 0 stumm |
| 18 | Altar: „Wechseln“; Neuigkeiten: „Alles klar“ | Knopflauf | stumm; doppelt | `b3ad844` | Knopflauf: 0 stumm |
| 19 | Tauschregler im Heiligtum, Blockiert-Aufklapper, Vorräte-Knopf am Handy, Chat | Quelltext, Knopflauf | stumm oder doppelt | `ad8e691` | Knopflauf; Chat nur gelesen |
| 20 | Film `b_citadel` | Bild gegen Tonspur, Messung | außer zwei Schritten stumm: Schleifstein, Schwert, Brot, Tallas Schritte, Kuschels Schnurren, Portal, Aufstieg der Gruppe | `b3ad844` | −22,4 LUFS |
| 21 | Film `n_close` | ebenso | Riemen 0,7 bis 1,2 s neben dem Bild | `b3ad844` | Test: alle 2,5 s mit dem Blatt |
| 22 | Film `b_woods` | ebenso | auffliegende Vögel stumm | `b3ad844` | −23,6 LUFS |
| 23 | Film `h_kater` | ebenso | Ysoldes Feder, die Wurst und die erste Einstellung stumm; Münze unter der Musik | `b3ad844` | −23,3 LUFS |
| 24 | Film `s_joren` | ebenso | Laterne ohne Metall | `b3ad844` | −23,6 LUFS |
| 25 | Film `b_valtheris` | ebenso | anrückende Angreifer ohne Schritte | `b3ad844` | −22,5 LUFS |
| 26 | Film `b_ashlands` | Messung | 2 bis 4 dB leiser als die anderen (−26,8 LUFS) → Musik angehoben | `b3ad844` | −24,9 LUFS |
| 27 | Filme `c_close`, `j_open` | Messung | Wind und Lunte unter der Musik; Handschlag stumm | `b3ad844` | −23,6 und −24,3 LUFS |
| 28 | Film `m_close` | Bild gegen Tonspur | Untertitel „Brannoc pfeift leise“, aber kein Pfeifen; drei Einstellungen nur Musik → `fi_whistle` (gerechnet), Decken, Feder, Lampen | `b3ad844` | −22,3 LUFS |
| 29 | Filme `f_open`, `f_close`, `f_sands` | Messung | einzelne Böen 16 bis 21 dB unter der Musik → angehoben | `b3ad844` | jetzt −10 bis −15 dB |
| 30 | Prüfung der Filme | Abgleich | Musik allein zählte als „klingt“ | `b3ad844` | `audio.film.mix.test.ts`: Geräusch oder Stimme je Einstellung |
| 31 | Hall der Bossarena auf der Kette | Messstand `hall` | bei 4 kHz 16,7 % zu lang (Grenze 10): Feinabgleich fehlte | `b3ad844` | 9,3 % |
| 32 | Messstand: Absenktabelle | Messstand | meldete das bewusst tiefe Absenken beim Streicheln als Fehler; Ausnahme nur für `pet`, bis −18 dB | `b3ad844` | 118 Werte ✓ |
| 33 | Messstand: leichter Treffer | Messstand | sechs Ziehungen streuten um ±0,3 dB über die Grenze; jetzt 40, Grenze unverändert | Abschluss | dreimal +5,8 bis +5,9 dB (Grenze 6) |
| 34 | Vermerk „bewusst stumm“ für Kuschel und Gizmo | gelesen | überholt: Sie haben eigene Aufnahmen | `b3ad844` | Abgleich |
| 35 | Stummschalter am iPhone | `Audio.ts`, Entscheidung des Leads | `navigator.audioSession` war nicht gesetzt, das Verhalten hing vom laufenden Element ab. Jetzt `ambient` vor dem ersten Kontext: Bei stummem Schalter schweigt das Spiel, fremde Musik läuft weiter | Nachtrag | zwei Tests: Entsperren, Hintergrund, Anruf, fehlende oder ablehnende Schnittstelle. Nicht am Gerät |
| 36 | Speicher im teuersten Fall | Messstand `speicher` | 55,8 MB, nur 0,2 MB Reserve. 253 Dateien enden jetzt, wo sie 50 dB unter der Spitze liegen (Schnitt ohne neue Kodierung); 60 Klänge werden mit niedrigerer Rate dekodiert, weil oben nichts Hörbares liegt; was nur draußen vorkommt, liegt in der Basis undekodiert im Vorrat (`tools/audio/kuerzen.py`) | Nachtrag | 53,8 MB, Grenze im Test von 56 auf 54 gesenkt; Pegel aller 1569 Fassungen ±1,5 dB |

## Geprüft und in Ordnung
| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| Lautheit im Kampf: 5 Bosse, 12 Gruppen, allein | Messstand `szenen` (136 Prüfungen) | −17,5 bis −18,9 LUFS, Spitze höchstens −2,9 dBTP, 0 eigene Treffer stumm, 0 Bossangriffe ohne Ansage | – | am Ende der Arbeit erneut; Handy vor den letzten Korrekturen an fünf Filmen |
| Musik gegen Klänge bei gleichem Regler | ebenso, samt Absenkung | −2,5 bis +0,6 dB (Grenze ±3) | – | am Ende der Arbeit erneut; Handy vor den letzten Korrekturen an fünf Filmen |
| Gefahr hebt sich ab | ebenso, Median über 350 Hz | Gefahr 8,1 · jetzt 9,6 · schwer 6,2 · Schaden 9,4 dB | – | am Ende der Arbeit erneut; Handy vor den letzten Korrekturen an fünf Filmen |
| Pegel jeder Fassung | Messstand `pegel` | 1569 Fassungen, 0 Ausreißer über ±1,5 dB | – | am Ende der Arbeit erneut; Handy vor den letzten Korrekturen an fünf Filmen |
| Musikstücke, Schleifen | Messstand `musik` | alle im Ziel | – | am Ende der Arbeit erneut; Handy vor den letzten Korrekturen an fünf Filmen |
| Hinweise | Messstand `hinweise`, PC und Handy | alle über dem Übrigen und auf der richtigen Seite | – | am Ende der Arbeit erneut; Handy vor den letzten Korrekturen an fünf Filmen |
| Alle Filme | Messstand `filme`, PC und Handy | Spitze unter −1 dBTP, keine Lücke über 2,5 s, Stimme überall verständlich | – | am Ende der Arbeit erneut; Handy vor den letzten Korrekturen an fünf Filmen |
| Einstimmen | Messstand `töne` | 110 Töne, höchstens 4 Cent daneben | – | am Ende der Arbeit erneut; Handy vor den letzten Korrekturen an fünf Filmen |
| Speicher | Messstand `speicher`, `audio.start.test.ts` | teuerster Fall 35,3 MiB + 16 MiB = 53,8 MB (Grenze 54). Bis zur alten Grenze von 56 MB bleiben 2,2 MB | – | am Ende der Arbeit erneut; Handy vor den letzten Korrekturen an fünf Filmen |
| Ort und Abstand | `audio.mix`, `audio.logic`, `audio.places`, Mithörlauf über 339 Klänge | 34 m, Wichtiges 60 m; ohne Ort nur Bossruf, Wandlung, Finsternis und Auftragsmeldung, so gewollt | – | am Ende der Arbeit erneut; Handy vor den letzten Korrekturen an fünf Filmen |
| Häufung, Abbruch | `audio.combat`, `audio.fight`, Szenen | 0 vor 80 ms verdrängt; Schleifen haben 2 dB Vorsprung, 0,6 s Blende | – | am Ende der Arbeit erneut; Handy vor den letzten Korrekturen an fünf Filmen |
| Musikübergänge | `audio.score`, `audio.decks`, `audio.run` | Kampf, Bossphasen, Sieg, Halten, Geleit, Dunkle Stunde geprüft | – | am Ende der Arbeit erneut; Handy vor den letzten Korrekturen an fünf Filmen |
| Regler, Stummschalten | `audio.settings`, Knopflauf (Pause, Einstellungen) | jeder Regler wirkt nur auf seinen Teil; Null ist stumm | – | am Ende der Arbeit erneut; Handy vor den letzten Korrekturen an fünf Filmen |
| Entsperren am Handy | Quelltext, `audio.test` | jede Geste entsperrt; Rückkehr, Unterbrechung und stehende Uhr behandelt. Nicht am Gerät geprüft | – | am Ende der Arbeit erneut; Handy vor den letzten Korrekturen an fünf Filmen |
| Schlechtes Netz | `audio.start`, `audio.load` | fehlende Klänge kommen nach, Kampf wartet nicht | – | am Ende der Arbeit erneut; Handy vor den letzten Korrekturen an fünf Filmen |
| Fenster und Knöpfe | `e2e/audio.knoepfe.mjs` | Inventar, Charakter, Schmiede, Archiv, Markt, Heiligtum, Training, Portal, Tafel, Hafen, Altar, Anleitung, Neuigkeiten, Installieren, Freunde, Pause, Einstellungen, Karte: 0 stumm | – | am Ende der Arbeit erneut; Handy vor den letzten Korrekturen an fünf Filmen |

## Nicht prüfbar
- Höreindruck, Lautsprecher und Kopfhörer, Räumlichkeit am Gerät.
- iPhone: Entsperren, Stummschalter, Rückkehr aus einem Anruf. Hier läuft nur Chromium.
- Chat-Fenster: Im Knopflauf ohne Verbindung geht es nicht auf. Seine Knöpfe sind gelesen, nicht gedrückt.

## Für den Lead
- **Stummschalter und Speicher** sind entschieden und umgesetzt, siehe die letzten beiden Funde. Offen bleibt die Probe am iPhone.
- **Dekodierrate der Grundtöne** (`eclipse_bed`, `ak_ton_d`, `ak_puls_d`): Hier fehlt oben etwas mehr als bei den übrigen (bis −30 dB). Bitte beim Anhören darauf achten.
- **Film überspringen** bleibt ohne Klick, die Musik blendet. So belassen.

### Wunschliste
Die Liste in `klang-etappen.md` gilt weiter. Am deutlichsten fehlen:
1. Hunde und Schakale: `howl`, `jackal_howl`, `hound_mourn` leihen sich Laute von Bestie und Hirsch.
2. `shriek` der Horcherin: Schmerzlaut der Zauberer, höher gespielt.
3. `candle_slam`: Kerzenständer auf Stein, heute ein Klingenschlag.
4. Schleifstein: Ein drehender Stein mit Wasser; heute Klinge über Stein (`ge_scrape`).
5. Tallas Lachen in `b_citadel`, Auffliegen kleiner Vögel in `b_woods` (heute Raben).
6. Brannocs Pfeifen (`fi_whistle`): gerechnet, eine Aufnahme klänge menschlicher.
7. Eigene Musik der neuen Bosse und Gebiete.

## Für andere Bereiche
- Keine Funde außerhalb des Klangs. Zehn Testdateien schlugen nur im Mitschnitt fehl, weil er die Simulation vor den Etappenschaltern lädt; normal gestartet sind sie grün.

## Vollständige Prüfliste
Erzeugt mit `node tools/audio/abgleich.mjs --md`: Jeder Eintrag lief einzeln durch die echte Klangregie. „Test“ heißt: `tests/audio.coverage.test.ts` prüft ihn bei jedem Lauf.

### Effekt
529 Einträge: 483 klingen, 46 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `absolute_zero` | Abgleich | klingt: `ab_absolute_zero` `ar_zero_out` | – | Test |
| `aftershock` | Abgleich | klingt: `gu_rift` | – | Test |
| `ambush_ready` | Abgleich | klingt: `wk_ready_dark` | – | Test |
| `ancestor_drum` | Abgleich | klingt: `so_drum` | – | Test |
| `anchor_haul` | Abgleich | klingt: `mb_chain_hit` | – | Test |
| `anchor_throw` | Abgleich | klingt: `mb_hook_throw` | – | Test |
| `anvil_strike` | Abgleich | klingt: `ch_anvil_lo` | – | Test |
| `apple_found` | Abgleich | klingt: `harvest_pearl` `wk_bless` | – | Test |
| `arcane_beam` | Abgleich | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) | – | Test |
| `army_of_lost` | Abgleich | klingt: `ab_army_of_lost` | – | Test |
| `ash_chain` | Abgleich | klingt: `chain_break` `swing_big` | – | Test |
| `bandage_beam` | Abgleich | klingt: `ge_strap` | – | Test |
| `banner_back` | Abgleich | klingt: `ge_strap` | – | Test |
| `banner_fall` | Abgleich | klingt: `cloak_land` | – | Test |
| `banner_plant` | Abgleich | klingt: `gu_banner` | – | Test |
| `banner_sweep` | Abgleich | klingt: `swing_big` | – | Test |
| `barrel_knock` | Abgleich | klingt: `break_barrel` | – | Test |
| `barrel_toss` | Abgleich | klingt: `foe_heave` | – | Test |
| `baton` | Abgleich | klingt: `ge_tap` | – | Test |
| `bell_ring` | Abgleich | klingt: `sea_bell` | – | Test |
| `bell_strike` | Abgleich | klingt: `bell_tower` | – | Test |
| `bell_swing` | Abgleich | klingt: `sea_bell` | – | Test |
| `bell_toll` | Abgleich | klingt: `sea_bell_low` | – | Test |
| `bellows_blow` | Abgleich | klingt: `at_bellows` | – | Test |
| `belly_flop` | Abgleich | klingt: `slam` | – | Test |
| `benediction` | Abgleich | klingt: `wk_bless` | – | Test |
| `black_sun` | Abgleich | klingt: `imp_dark` `bd_low` | – | Test |
| `blade_storm` | Abgleich | klingt: `ab_blade_storm` `sh_flurry` | – | Test |
| `bless` | Abgleich | klingt: `wk_bless` | – | Test |
| `blindfold_off` | Abgleich | klingt: `cloak_land` | – | Test |
| `blink` | Abgleich | klingt: `foe_blink` | – | Test |
| `blizzard` | Abgleich | klingt: `fr_storm` | – | Test |
| `blood_drain` | Abgleich | klingt: `foe_heal` | – | Test |
| `blood_rite` | Abgleich | klingt: `blood_rite` | – | Test |
| `boat_hit` | Abgleich | klingt: `sea_hull` | – | Test |
| `boat_lands` | Abgleich | klingt: `sea_hull` | – | Test |
| `boat_push` | Abgleich | klingt: `sea_oar` | – | Test |
| `boat_sinks` | Abgleich | klingt: `flood_burst` | – | Test |
| `bodo_haul` | Abgleich | klingt: `mb_chain_hit` | – | Test |
| `bolt_loose` | Abgleich | klingt: `ch_bolt` | – | Test |
| `bolt_tight` | Abgleich | klingt: `ch_bolt` | – | Test |
| `borrowed_hour` | Abgleich | klingt: `wk_clock` | – | Test |
| `boulder` | Abgleich | klingt: `foe_heave` | – | Test |
| `bowl_lit` | Abgleich | klingt: `fr_bowl_on` | – | Test |
| `bowl_out` | Abgleich | klingt: `fr_bowl_off` | – | Test |
| `break_barrel` | Abgleich | klingt: `break_barrel` | – | Test |
| `break_crate` | Abgleich | klingt: `break_object` | – | Test |
| `break_urn` | Abgleich | klingt: `break_urn` | – | Test |
| `broadside` | Abgleich | klingt: `ex_small` | – | Test |
| `bucket_throw` | Abgleich | klingt: `step_water` | – | Test |
| `bulwark` | Abgleich | klingt: `gu_dome` `ab_bulwark` | – | Test |
| `burning_death` | Abgleich | klingt: `wk_ember_leap` | – | Test |
| `bursting_husk` | Abgleich | klingt: `ex_small` | – | Test |
| `bw_bucket` | Abgleich | klingt: `swing_big` | – | Test |
| `candle_slam` | Abgleich | klingt: `fg_ring` | – | Test |
| `captain_flee` | Abgleich | klingt: `hs_leap` | – | Test |
| `chain_bind` | Abgleich | klingt: `chain_break` `hit_metal` | – | Test |
| `chain_break` | Abgleich | klingt: `chain_break` | – | Test |
| `chain_haul` | Abgleich | still: Zug an der Kette eines Soldaten: Sein Wurf klingt als Zeichen, der Ruck als Treffer; bei Bodo spannt sich dazu die Kette hörbar (chain_strain) | – | Test |
| `chain_hook` | Abgleich | still: steckt im Wurf des Kettenschmieds (mb_hook_throw) | – | Test |
| `chain_lightning` | Abgleich | klingt: `ab_chain_lightning` `ar_chain` | – | Test |
| `chain_link` | Abgleich | klingt: `chain_break` | – | Test |
| `chain_rattle` | Abgleich | klingt: `ch_rattle` | – | Test |
| `chain_smash` | Abgleich | klingt: `hit_metal` | – | Test |
| `chain_stomp` | Abgleich | klingt: `slam` | – | Test |
| `chain_strain` | Abgleich | klingt: `mb_chain_hit` | – | Test |
| `chain_taut` | Abgleich | klingt: `hit_metal` | – | Test |
| `chain_trip` | Abgleich | klingt: `bd_heavy` | – | Test |
| `chain_yank` | Abgleich | klingt: `ch_yank` | – | Test |
| `chains_open` | Abgleich | klingt: `chain_break` | – | Test |
| `challenge` | Abgleich | klingt: `gu_challenge` | – | Test |
| `charge_ready` | Abgleich | klingt: `wk_ready` | – | Test |
| `chest_open` | Abgleich | klingt: `chest_burst` | – | Test |
| `chime_ring` | Abgleich | klingt: `un_chime` | – | Test |
| `clapper` | Abgleich | klingt: `wk_knell` | – | Test |
| `clapper_slam` | Abgleich | klingt: `bell_knock` | – | Test |
| `clapper_throw` | Abgleich | klingt: `swing_big` | – | Test |
| `cleanse` | Abgleich | klingt: `campfire_rest` | – | Test |
| `clockwork` | Abgleich | klingt: `wk_clock` | – | Test |
| `cloth_flap` | Abgleich | klingt: `swing_big` | – | Test |
| `cloth_slam` | Abgleich | klingt: `cloak_land` | – | Test |
| `cloth_torn` | Abgleich | klingt: `mo_tear` | – | Test |
| `coal_throw` | Abgleich | klingt: `swing_big` | – | Test |
| `coast_band` | Abgleich | klingt: `wk_ember_leap` | – | Test |
| `companion_step` | Abgleich | klingt: `imp_soul` | – | Test |
| `cover_closed` | Abgleich | klingt: `cloak_land` | – | Test |
| `crank_turn` | Abgleich | klingt: `li_crank` | – | Test |
| `crier_call` | Abgleich | klingt: `un_chime` | – | Test |
| `crowd_grab` | Abgleich | klingt: `ambush_hit` | – | Test |
| `curse_bind` | Abgleich | klingt: `curse_bind` | – | Test |
| `curse_leap` | Abgleich | klingt: `imp_dark` | – | Test |
| `cursed_chapter` | Abgleich | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) | – | Test |
| `dance_cut` | Abgleich | klingt: `sh_flurry` | – | Test |
| `dance_finale` | Abgleich | klingt: `sh_flurry_end` | – | Test |
| `dance_gather` | Abgleich | still: gehört zur Ansage des Ultimates (cs_shade_ult, ar_nova_in) | – | Test |
| `dark_bite` | Abgleich | still: nur, wen es trifft, hört es (imp_dark am eigenen Helden) | – | Test |
| `dark_glide` | Abgleich | klingt: `do_glide` | – | Test |
| `dawn_burst` | Abgleich | klingt: `beam_ignite` | – | Test |
| `daylight_sweep` | Abgleich | klingt: `wk_mirror_beam` | – | Test |
| `death_knell` | Abgleich | klingt: `wk_knell` | – | Test |
| `deathblades` | Abgleich | klingt: `sh_flurry` | – | Test |
| `deathblades_end` | Abgleich | klingt: `sh_flurry_end` | – | Test |
| `debt_chain` | Abgleich | klingt: `hit_metal` | – | Test |
| `deck_tilt` | Abgleich | klingt: `sea_hull` | – | Test |
| `dice_lose` | Abgleich | klingt: `dice` | – | Test |
| `dice_win` | Abgleich | klingt: `dice` | – | Test |
| `dirt_burst` | Abgleich | klingt: `un_dig` | – | Test |
| `dirt_spray` | Abgleich | klingt: `harvest_stone` | – | Test |
| `door_slam` | Abgleich | klingt: `un_door` | – | Test |
| `drum_beat` | Abgleich | klingt: `hu_kettle` | – | Test |
| `drum_wave` | Abgleich | klingt: `hu_kettle_low` | – | Test |
| `earthsplitter` | Abgleich | klingt: `gu_rift` | – | Test |
| `ebb_horn` | Abgleich | klingt: `sea_horn_ebb` | – | Test |
| `echo_blade` | Abgleich | klingt: `by_sharp` | – | Test |
| `echo_rest` | Abgleich | klingt: `campfire_rest` | – | Test |
| `eclipse_beam` | Abgleich | klingt: `foe_beam` | – | Test |
| `eclipse_burst` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | Test |
| `eclipse_dusk` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | Test |
| `eclipse_eye` | Abgleich | klingt: `wk_eye` | – | Test |
| `eclipse_gather` | Abgleich | still: gehört zur Ansage des Ultimates (cs_shade_ult, ar_nova_in) | – | Test |
| `eclipse_nova` | Abgleich | klingt: `ar_nova_out` | – | Test |
| `eel_burst` | Abgleich | klingt: `flood_burst` | – | Test |
| `ember_apron` | Abgleich | klingt: `ex_small` `wk_ember_leap` | – | Test |
| `ember_oath` | Abgleich | klingt: `wk_ember_leap` | – | Test |
| `ember_ring` | Abgleich | klingt: `imp_fire` | – | Test |
| `enrage` | Abgleich | still: klingt über den Zustand der Gestärkten (el_frenzy) | – | Test |
| `epicenter` | Abgleich | klingt: `wk_quake` | – | Test |
| `ether_throw` | Abgleich | klingt: `sp_throw` | – | Test |
| `execution` | Abgleich | klingt: `sh_step` `sh_exec` | – | Test |
| `execution_dash` | Abgleich | still: der Schritt klingt beim Wirken (sh_step) | – | Test |
| `execution_reset` | Abgleich | klingt: `sh_exec_reset` | – | Test |
| `explosion` | Abgleich | klingt: `ex_small` | – | Test |
| `ferry_fall` | Abgleich | klingt: `hs_skid` | – | Test |
| `ferryman` | Abgleich | klingt: `so_spark` | – | Test |
| `fg_judgement` | Abgleich | klingt: `swing_big` | – | Test |
| `final_link` | Abgleich | klingt: `chain_break` `wk_ember_leap` | – | Test |
| `fire_stolen` | Abgleich | klingt: `steam_hiss` | – | Test |
| `fireflies` | Abgleich | klingt: `foe_shield_on` | – | Test |
| `first_shadow` | Abgleich | klingt: `wk_first_shadow` | – | Test |
| `fix_spark` | Abgleich | klingt: `ch_anvil_hi` | – | Test |
| `flask_break` | Abgleich | klingt: `break_urn` | – | Test |
| `flask_empty` | Abgleich | klingt: `well_drop` | – | Test |
| `flask_gulp` | Abgleich | klingt: `potion` | – | Test |
| `flask_heal` | Abgleich | klingt: `foe_heal` | – | Test |
| `flask_set` | Abgleich | klingt: `ge_tap` | – | Test |
| `flood_burst` | Abgleich | klingt: `flood_burst` | – | Test |
| `flood_horn` | Abgleich | klingt: `sea_horn_flood` | – | Test |
| `fog_beam` | Abgleich | klingt: `foe_shield_on` | – | Test |
| `fog_step` | Abgleich | klingt: `foe_blink` | – | Test |
| `fold_step` | Abgleich | klingt: `foe_blink` | – | Test |
| `forge_slam` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | Test |
| `forge_strike` | Abgleich | klingt: `at_blow` | – | Test |
| `frost_beam` | Abgleich | klingt: `foe_heal` | – | Test |
| `frost_nova` | Abgleich | klingt: `ab_frost_nova` | – | Test |
| `frost_spread` | Abgleich | klingt: `imp_ice` | – | Test |
| `frozen_tear` | Abgleich | klingt: `ar_frost_echo` | – | Test |
| `fur_off` | Abgleich | klingt: `ge_strap` | – | Test |
| `fur_on` | Abgleich | klingt: `cloak_land` | – | Test |
| `fur_puff` | Abgleich | klingt: `mt_cloth` | – | Test |
| `gabion_break` | Abgleich | klingt: `wall_crumble` | – | Test |
| `gabion_drop` | Abgleich | klingt: `harvest_stone` | – | Test |
| `gabion_hit` | Abgleich | klingt: `wall_crumble` | – | Test |
| `gate_clang` | Abgleich | klingt: `guard_hit` | – | Test |
| `gate_slam` | Abgleich | klingt: `fg_slab` | – | Test |
| `gate_stuck` | Abgleich | klingt: `guard_break` | – | Test |
| `gate_swing` | Abgleich | klingt: `swing_big` | – | Test |
| `glass_clink` | Abgleich | klingt: `guard_hit` | – | Test |
| `grave_choir` | Abgleich | klingt: `imp_soul` | – | Test |
| `grave_grasp` | Abgleich | klingt: `so_grasp` | – | Test |
| `gravediggers` | Abgleich | klingt: `so_army_rise` | – | Test |
| `grief_burst` | Abgleich | klingt: `do_mirror_off` | – | Test |
| `gull_cry` | Abgleich | klingt: `sea_gull` | – | Test |
| `half_dark` | Abgleich | klingt: `wk_first_shadow` | – | Test |
| `hammer_beat` | Abgleich | klingt: `hit_metal` | – | Test |
| `hammer_fall` | Abgleich | klingt: `eh_hammer_fall` | – | Test |
| `hammer_hit` | Abgleich | klingt: `forge_hammer` | – | Test |
| `hand_bell` | Abgleich | klingt: `un_chime` | – | Test |
| `harpoon_haul` | Abgleich | klingt: `sh_stab` `swing_big` | – | Test |
| `harpoon_reel` | Abgleich | klingt: `em_chain` | – | Test |
| `harvest` | Abgleich | klingt: `harvest_wood` | – | Test |
| `heal_beam` | Abgleich | klingt: `wk_bless` | – | Test |
| `heart_collapse` | Abgleich | klingt: `heart_collapse` | – | Test |
| `heart_fold` | Abgleich | klingt: `eh_fold_in` | – | Test |
| `hole_open` | Abgleich | klingt: `wall_crumble` | – | Test |
| `hollow_star` | Abgleich | klingt: `ar_rift_shut` `ar_star_hit` | – | Test |
| `home_bell` | Abgleich | klingt: `bell_tower` | – | Test |
| `hound_mourn` | Abgleich | klingt: `hs_hurt` | – | Test |
| `hound_whistle` | Abgleich | klingt: `hu_whistle` | – | Test |
| `house_bell` | Abgleich | klingt: `mo_bell` | – | Test |
| `howl` | Abgleich | klingt: `en_beast_attack` | – | Test |
| `hull_break` | Abgleich | klingt: `sea_hull` | – | Test |
| `hull_wash` | Abgleich | klingt: `flood_burst` | – | Test |
| `hunger` | Abgleich | klingt: `wk_hunger` | – | Test |
| `ice_break` | Abgleich | klingt: `mirror_break` | – | Test |
| `ice_climb` | Abgleich | klingt: `step_water` | – | Test |
| `ice_plunge` | Abgleich | klingt: `flood_burst` | – | Test |
| `ice_shell` | Abgleich | klingt: `imp_ice` | – | Test |
| `ice_slam` | Abgleich | klingt: `slam` | – | Test |
| `ignition` | Abgleich | klingt: `imp_fire` | – | Test |
| `impact_arcane_bolt` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_arcane_comet` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_arcane_lance` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_arcane_missile` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_arrow` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_bell_note` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_boat_hook` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_boulder` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_caught_net` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_chain_hook` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_crescent` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_crow` | Abgleich | klingt: `swing_light` | – | Test |
| `impact_crystal_charge` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_crystal_prism` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_cursed_page` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_dagger` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_decree` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_echo_stag` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_echo_tear` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_eclipse_orb` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_fire_bolt` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_fog_wisp` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_forge_spark` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_gate_plank` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_harpoon` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_heart_orb` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_heavy_arrow` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_heavy_bolt` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_house_key` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_ice_bolt` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_ice_needle` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_kettle_mallet` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_leash_bolas` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_lightning_bolt` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_link_hook` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_mirror_disc` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_mirror_shard` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_oracle_tear` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_rune_spark` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_shadow_bolt` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_shadow_scythe` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_smith_hammer` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_smoke_ball` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_snowball` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_soul_ray` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_soul_spark` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_sound_wave` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_spirit_bolt` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_syringe` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_thorn` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_tin_bowl` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_venom_dagger` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_verse_star` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_watch_bolt` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_water_bolt` | Abgleich | klingt: `imp_arcane` | – | Test |
| `impact_weaving_shuttle` | Abgleich | klingt: `imp_arcane` | – | Test |
| `iron_answer` | Abgleich | klingt: `wk_quake` `hit_metal` | – | Test |
| `iron_charge` | Abgleich | klingt: `gu_charge` | – | Test |
| `jackal_howl` | Abgleich | klingt: `en_beast_attack` | – | Test |
| `jar_burst` | Abgleich | klingt: `mirror_break` | – | Test |
| `jar_fill` | Abgleich | klingt: `do_mirror_on` | – | Test |
| `jar_shatter` | Abgleich | klingt: `mirror_break` | – | Test |
| `jar_spill` | Abgleich | klingt: `sp_throw` | – | Test |
| `judgement_leap` | Abgleich | klingt: `gu_leap` `gu_land` | – | Test |
| `keeper_dazzled` | Abgleich | klingt: `expose_in` | – | Test |
| `keeper_slam` | Abgleich | klingt: `slam` | – | Test |
| `kettle_beat` | Abgleich | klingt: `hu_kettle` | – | Test |
| `kettle_boom` | Abgleich | klingt: `hu_kettle_low` | – | Test |
| `kettle_broken` | Abgleich | klingt: `expose_in` | – | Test |
| `kettle_hit` | Abgleich | klingt: `pd_chime` | – | Test |
| `kettle_slam` | Abgleich | klingt: `slam` | – | Test |
| `kettle_smoke` | Abgleich | klingt: `steam_hiss` | – | Test |
| `key_lock` | Abgleich | klingt: `co_trap_snap` | – | Test |
| `key_turn` | Abgleich | klingt: `wk_clock` | – | Test |
| `keys_thrown` | Abgleich | klingt: `hu_keys` | – | Test |
| `king_shockwave` | Abgleich | klingt: `wk_quake` | – | Test |
| `kings_gate_stone` | Abgleich | klingt: `mt_rock` | – | Test |
| `kings_promise` | Abgleich | klingt: `gu_challenge` `wk_quake` | – | Test |
| `ladle_slam` | Abgleich | klingt: `slam` | – | Test |
| `ladle_smash` | Abgleich | klingt: `slam` | – | Test |
| `ladle_wave` | Abgleich | klingt: `flood_burst` | – | Test |
| `laid_to_rest` | Abgleich | klingt: `soul_release` | – | Test |
| `lament` | Abgleich | klingt: `so_lament` `ab_lament` | – | Test |
| `lament_round` | Abgleich | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) | – | Test |
| `last_breath` | Abgleich | klingt: `wk_choir` | – | Test |
| `last_ember` | Abgleich | klingt: `wk_ember_leap` `ex_small` | – | Test |
| `last_stand` | Abgleich | klingt: `revive` | – | Test |
| `last_watch` | Abgleich | klingt: `revive` | – | Test |
| `last_word` | Abgleich | klingt: `sh_claimed` | – | Test |
| `leash_crack` | Abgleich | klingt: `do_whip` | – | Test |
| `leash_fan` | Abgleich | klingt: `do_whip` | – | Test |
| `lens_beam` | Abgleich | klingt: `wk_mirror_beam` `imp_fire` | – | Test |
| `lens_open` | Abgleich | klingt: `li_turn` | – | Test |
| `lens_ready` | Abgleich | klingt: `wk_ready` | – | Test |
| `life_return` | Abgleich | klingt: `so_life` | – | Test |
| `light_burn` | Abgleich | klingt: `imp_fire` | – | Test |
| `light_fades` | Abgleich | klingt: `eh_light_fade` | – | Test |
| `light_lane` | Abgleich | klingt: `li_ping` | – | Test |
| `lightning_strike` | Abgleich | klingt: `lightning_strike` | – | Test |
| `link_break` | Abgleich | klingt: `ch_free` | – | Test |
| `link_haul` | Abgleich | klingt: `mb_chain_hit` | – | Test |
| `living_bark` | Abgleich | klingt: `wk_roots` | – | Test |
| `locks_open` | Abgleich | klingt: `chain_break` `wk_bless` | – | Test |
| `lullaby` | Abgleich | klingt: `wk_clock` `wk_bless` `ar_frost_echo` | – | Test |
| `lullaby_note` | Abgleich | klingt: `wk_clock` | – | Test |
| `lure_flare` | Abgleich | klingt: `co_trap_snap` | – | Test |
| `lure_throw` | Abgleich | klingt: `sp_throw` | – | Test |
| `mark` | Abgleich | klingt: `co_mark` | – | Test |
| `markprey` | Abgleich | klingt: `sh_mark` | – | Test |
| `marshal_call` | Abgleich | klingt: `do_whip` | – | Test |
| `marshal_stomp` | Abgleich | klingt: `slam` | – | Test |
| `mend_beam` | Abgleich | klingt: `foe_heal` | – | Test |
| `meteor_impact` | Abgleich | klingt: `ar_star_hit` | – | Test |
| `mill_brake` | Abgleich | klingt: `mill_grind` | – | Test |
| `mill_slam` | Abgleich | klingt: `slam` | – | Test |
| `millrun` | Abgleich | klingt: `wk_quake` | – | Test |
| `millstone_back` | Abgleich | klingt: `foe_heave` | – | Test |
| `millstone_crack` | Abgleich | klingt: `wall_crumble` | – | Test |
| `millstone_throw` | Abgleich | klingt: `foe_heave` | – | Test |
| `mirror_beam` | Abgleich | klingt: `wk_mirror_beam` | – | Test |
| `mirror_break` | Abgleich | klingt: `mirror_break` | – | Test |
| `mirror_catch` | Abgleich | klingt: `li_ping` | – | Test |
| `mirror_crack` | Abgleich | klingt: `mirror_break` | – | Test |
| `mirror_fade` | Abgleich | klingt: `do_mirror_off` | – | Test |
| `mirror_flash` | Abgleich | klingt: `wk_mirror_beam` `wk_clock` | – | Test |
| `mirror_knock` | Abgleich | klingt: `hit_metal` | – | Test |
| `mirror_ping` | Abgleich | klingt: `li_ping` | – | Test |
| `mirror_raise` | Abgleich | klingt: `do_mirror_on` | – | Test |
| `mirror_rise` | Abgleich | klingt: `do_fade_in` | – | Test |
| `mirror_shatter` | Abgleich | klingt: `mirror_break` | – | Test |
| `mirror_split` | Abgleich | klingt: `do_mirror_on` | – | Test |
| `mirror_step` | Abgleich | klingt: `foe_blink` | – | Test |
| `mirror_strike` | Abgleich | klingt: `mirror_break` | – | Test |
| `mirror_turn` | Abgleich | klingt: `li_crank` | – | Test |
| `mirror_ward` | Abgleich | klingt: `ward_deflect` | – | Test |
| `mist_step` | Abgleich | klingt: `foe_blink` | – | Test |
| `mist_veil` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | Test |
| `miststep` | Abgleich | klingt: `ab_miststep` | – | Test |
| `moth_flutter` | Abgleich | klingt: `mt_cloth` | – | Test |
| `moths_come` | Abgleich | klingt: `foe_summon` | – | Test |
| `mud_stuck` | Abgleich | klingt: `do_gurgle` | – | Test |
| `name_lantern` | Abgleich | klingt: `wk_bless` | – | Test |
| `needle_thread` | Abgleich | klingt: `sh_stab` | – | Test |
| `net_catch` | Abgleich | klingt: `co_trap_set` | – | Test |
| `net_throw` | Abgleich | klingt: `swing_light` | – | Test |
| `night_of_knives` | Abgleich | klingt: `sh_clone` `ab_night_of_knives` | – | Test |
| `oak_roots` | Abgleich | klingt: `wk_roots` | – | Test |
| `oath` | Abgleich | klingt: `shrine` | – | Test |
| `oath_alone` | Abgleich | klingt: `st_boon` | – | Test |
| `oath_fury` | Abgleich | klingt: `gu_wrath_wave` | – | Test |
| `oath_link` | Abgleich | klingt: `gu_oath` | – | Test |
| `obelisk_right` | Abgleich | klingt: `rune_on` | – | Test |
| `obelisk_wrong` | Abgleich | klingt: `rune_fail` | – | Test |
| `oil_flare` | Abgleich | klingt: `imp_fire` | – | Test |
| `oil_ignite` | Abgleich | klingt: `imp_fire` | – | Test |
| `one_light` | Abgleich | klingt: `wk_bless` | – | Test |
| `open_eye` | Abgleich | klingt: `wk_ready_arc` | – | Test |
| `open_eye_strike` | Abgleich | klingt: `wk_eye` | – | Test |
| `oven_heart` | Abgleich | klingt: `imp_fire` | – | Test |
| `pass_through` | Abgleich | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) | – | Test |
| `pearl_coat` | Abgleich | klingt: `sh_absorb` `harvest_pearl` | – | Test |
| `pennant_throw` | Abgleich | klingt: `sp_throw` | – | Test |
| `perfect_dodge` | Abgleich | still: klingt zusammen mit dem Verfehlen (pd_in, pd_chime) | – | Test |
| `phase_burst` | Abgleich | klingt: `imp_arcane` | – | Test |
| `plague_burst` | Abgleich | klingt: `imp_poison` | – | Test |
| `poison_leap` | Abgleich | klingt: `imp_poison` | – | Test |
| `portal_pull` | Abgleich | klingt: `portal` | – | Test |
| `potion` | Abgleich | klingt: `potion` | – | Test |
| `powder_backfire` | Abgleich | klingt: `ex_small` | – | Test |
| `powder_blast` | Abgleich | klingt: `ex_small` | – | Test |
| `powder_hop` | Abgleich | klingt: `ex_small` | – | Test |
| `prey_claimed` | Abgleich | klingt: `sh_claimed` | – | Test |
| `prism_catch` | Abgleich | klingt: `by_magic` | – | Test |
| `prism_tear` | Abgleich | klingt: `imp_arcane` | – | Test |
| `pump_open` | Abgleich | klingt: `do_gurgle` | – | Test |
| `quarter_shiver` | Abgleich | klingt: `do_gasp` | – | Test |
| `raise_broken` | Abgleich | klingt: `do_whip` | – | Test |
| `raise_thread` | Abgleich | klingt: `foe_heal` | – | Test |
| `raise_up` | Abgleich | klingt: `revive` | – | Test |
| `rally` | Abgleich | still: klingt über den Zustand der Gestärkten (el_frenzy) | – | Test |
| `raven_step` | Abgleich | klingt: `foe_blink` | – | Test |
| `regen` | Abgleich | klingt: `foe_heal` | – | Test |
| `reload_start` | Abgleich | klingt: `hu_crank` | – | Test |
| `requiem` | Abgleich | klingt: `so_requiem_hit` `ab_requiem` | – | Test |
| `rest` | Abgleich | klingt: `campfire_rest` | – | Test |
| `rift_close` | Abgleich | klingt: `rift_close` | – | Test |
| `rivet_arc` | Abgleich | klingt: `sp_throw` | – | Test |
| `runa_flood` | Abgleich | klingt: `flood_burst` `wk_bless` | – | Test |
| `rune_off` | Abgleich | klingt: `rune_off` | – | Test |
| `rune_on` | Abgleich | klingt: `rune_on` | – | Test |
| `rune_ring` | Abgleich | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) | – | Test |
| `salvage` | Abgleich | klingt: `harvest_pearl` | – | Test |
| `scales_tip` | Abgleich | klingt: `scales_tip` | – | Test |
| `scarecrow_wakes` | Abgleich | klingt: `harvest_wood` | – | Test |
| `scope_glint` | Abgleich | klingt: `by_magic` | – | Test |
| `scythe_slam` | Abgleich | klingt: `slam` | – | Test |
| `sea_back` | Abgleich | klingt: `boss_drowned_oracle_tide` | – | Test |
| `seal_break` | Abgleich | klingt: `seal_break` | – | Test |
| `seal_complete` | Abgleich | klingt: `fg_seal_done` | – | Test |
| `set_ash_voices` | Abgleich | klingt: `imp_fire` | – | Test |
| `set_last_oath` | Abgleich | klingt: `wk_bless` | – | Test |
| `shackle_break` | Abgleich | klingt: `chain_break` | – | Test |
| `shackle_throw` | Abgleich | klingt: `mb_hook_throw` | – | Test |
| `shadow_cut` | Abgleich | klingt: `sh_stab` | – | Test |
| `shadow_echo_leap` | Abgleich | klingt: `wk_shade_leap` | – | Test |
| `shadow_echo_strike` | Abgleich | still: steckt im Sprung davor (wk_shade_leap) | – | Test |
| `shadowstep` | Abgleich | klingt: `foe_blink` | – | Test |
| `shadowstrike` | Abgleich | klingt: `sh_step` `sh_stab` | – | Test |
| `shell_clang` | Abgleich | klingt: `guard_hit` | – | Test |
| `shield` | Abgleich | still: klingt am Zustand: foe_shield_on, sh_gain, co_ward | – | Test |
| `shield_bash` | Abgleich | klingt: `ab_shield_bash` | – | Test |
| `shield_break` | Abgleich | still: nennt nur die Ursache; der Sturz danach klingt danach (hs_snared, at_ward_break) | – | Test |
| `shield_crush` | Abgleich | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) | – | Test |
| `shield_gain` | Abgleich | still: klingt am Zustand: foe_shield_on, sh_gain, co_ward | – | Test |
| `shot_absorbed` | Abgleich | klingt: `sh_absorb` | – | Test |
| `shriek` | Abgleich | klingt: `en_caster_hurt` | – | Test |
| `shrine_bless` | Abgleich | klingt: `shrine` | – | Test |
| `shutter_lowered` | Abgleich | klingt: `mo_shutter` | – | Test |
| `shutter_open` | Abgleich | klingt: `mo_shutter` | – | Test |
| `shutter_slam` | Abgleich | klingt: `mo_shutter` | – | Test |
| `signal_lit` | Abgleich | klingt: `sea_fire` | – | Test |
| `slam` | Abgleich | klingt: `slam` | – | Test |
| `smith_fall` | Abgleich | klingt: `bd_heavy` | – | Test |
| `snare_burst` | Abgleich | klingt: `sh_snare_snap` | – | Test |
| `snare_line` | Abgleich | klingt: `do_whip` | – | Test |
| `snare_snap` | Abgleich | klingt: `mb_snare_snap` | – | Test |
| `snow_burst` | Abgleich | klingt: `fr_snowfall` | – | Test |
| `snow_gust` | Abgleich | still: Böen im laufenden Sturm; den Sturm hört man seit seinem Beginn (blizzard) | – | Test |
| `snow_load` | Abgleich | klingt: `fr_snowfall` | – | Test |
| `snow_plough` | Abgleich | klingt: `wk_quake` `imp_ice` | – | Test |
| `snow_step` | Abgleich | klingt: `foe_blink` | – | Test |
| `snuff_throw` | Abgleich | klingt: `swing_light` | – | Test |
| `song_ends` | Abgleich | klingt: `do_mirror_off` | – | Test |
| `soot_burst` | Abgleich | klingt: `sp_smoke_burst` | – | Test |
| `soul_bind` | Abgleich | klingt: `so_bind` | – | Test |
| `soul_choir` | Abgleich | klingt: `wk_choir` | – | Test |
| `soul_drain` | Abgleich | klingt: `blood_rite` | – | Test |
| `soul_exchange` | Abgleich | klingt: `so_exchange` | – | Test |
| `soul_link` | Abgleich | klingt: `so_bind` | – | Test |
| `soul_release` | Abgleich | klingt: `soul_release` | – | Test |
| `soul_return` | Abgleich | klingt: `so_exchange` | – | Test |
| `soul_rise` | Abgleich | klingt: `so_army_rise` | – | Test |
| `soul_wave` | Abgleich | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) | – | Test |
| `soulbell` | Abgleich | still: klingt beim Wirken (sp_soulbell_hit) | – | Test |
| `spirit_arrival` | Abgleich | klingt: `so_drum` | – | Test |
| `splash` | Abgleich | klingt: `step_water` | – | Test |
| `splinter_hail` | Abgleich | klingt: `break_object` | – | Test |
| `stag_call` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | Test |
| `stakes_break` | Abgleich | klingt: `break_barrel` | – | Test |
| `stakes_hit` | Abgleich | klingt: `break_object` | – | Test |
| `star_steps` | Abgleich | klingt: `ar_blink` | – | Test |
| `steam` | Abgleich | klingt: `steam_hiss` | – | Test |
| `steward_kneels` | Abgleich | klingt: `shrine` | – | Test |
| `stone_break` | Abgleich | klingt: `wall_crumble` | – | Test |
| `stone_crack` | Abgleich | klingt: `wall_crumble` | – | Test |
| `stone_rise` | Abgleich | klingt: `wall_crumble` | – | Test |
| `stores_toss` | Abgleich | klingt: `sp_throw` | – | Test |
| `straw_slam` | Abgleich | klingt: `slam` | – | Test |
| `summon_circle` | Abgleich | klingt: `foe_summon` | – | Test |
| `summon_fade` | Abgleich | klingt: `sum_out` | – | Test |
| `sun_falls` | Abgleich | klingt: `wk_bless` | – | Test |
| `surge_cast` | Abgleich | klingt: `wk_surge` | – | Test |
| `surge_ready` | Abgleich | klingt: `wk_ready_arc` | – | Test |
| `syn_blood_rite` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | Test |
| `syn_charged_bulwark` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | Test |
| `syn_collapse` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | Test |
| `syn_firestorm` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | Test |
| `syn_landslide` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | Test |
| `syn_mist_reaping` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | Test |
| `syn_overload` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | Test |
| `syn_pincer` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | Test |
| `syn_shadowburn` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | Test |
| `syn_shatter` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | Test |
| `syn_soul_harvest` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | Test |
| `syn_soulstorm` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | Test |
| `syn_steam_burst` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | Test |
| `syn_thunderstorm` | Abgleich | klingt: `lightning_strike` | – | Test |
| `syn_toxic_blast` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | Test |
| `taunt` | Abgleich | klingt: `co_taunt` | – | Test |
| `thaw` | Abgleich | klingt: `td_thaw` | – | Test |
| `thorn_burst` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | Test |
| `thorn_snare` | Abgleich | still: nennt nur die Ursache; der Sturz danach klingt danach (hs_snared, at_ward_break) | – | Test |
| `thorns` | Abgleich | klingt: `wk_thorns` | – | Test |
| `thread_pull` | Abgleich | klingt: `swing_big` `sh_stab` | – | Test |
| `tide_call` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | Test |
| `tide_step` | Abgleich | klingt: `do_fade_in` | – | Test |
| `tomb_sleep` | Abgleich | klingt: `wall_crumble` | – | Test |
| `tomb_wake` | Abgleich | klingt: `wall_crumble` | – | Test |
| `totem_slam` | Abgleich | klingt: `slam` | – | Test |
| `tower_glare` | Abgleich | klingt: `beam_ignite` | – | Test |
| `tower_shot` | Abgleich | klingt: `pj_bow` | – | Test |
| `tower_turn` | Abgleich | klingt: `li_turn` | – | Test |
| `track_read` | Abgleich | klingt: `lore_read` | – | Test |
| `trade` | Abgleich | klingt: `trade` | – | Test |
| `trap_bite` | Abgleich | klingt: `co_trap_snap` | – | Test |
| `trap_snap` | Abgleich | klingt: `co_trap_snap` | – | Test |
| `trap_toss` | Abgleich | klingt: `co_trap_set` | – | Test |
| `twin_found` | Abgleich | klingt: `expose_in` | – | Test |
| `two_shadows` | Abgleich | klingt: `wk_ready_dark` | – | Test |
| `tyrants_chain` | Abgleich | klingt: `chain_break` `imp_fire` | – | Test |
| `unwritten_name` | Abgleich | klingt: `wk_names` | – | Test |
| `unyielding` | Abgleich | klingt: `cs_guardian` `gu_unyielding` | – | Test |
| `veil_torn` | Abgleich | klingt: `mo_tear` | – | Test |
| `venom_fan` | Abgleich | klingt: `sh_fan` | – | Test |
| `vigil_done` | Abgleich | klingt: `campfire_rest` | – | Test |
| `void_implosion` | Abgleich | klingt: `ar_rift_shut` | – | Test |
| `void_sweep` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | Test |
| `wager_blow` | Abgleich | klingt: `dice` `wk_ready` | – | Test |
| `wager_ward` | Abgleich | klingt: `dice` `sh_gain` | – | Test |
| `wall_crash` | Abgleich | klingt: `wall_crash` | – | Test |
| `wall_crumble` | Abgleich | klingt: `wall_crumble` | – | Test |
| `ward` | Abgleich | klingt: `sh_gain` | – | Test |
| `ward_beam` | Abgleich | klingt: `co_ward` | – | Test |
| `warden_sinks` | Abgleich | klingt: `flood_burst` | – | Test |
| `warden_slip` | Abgleich | klingt: `hs_skid` | – | Test |
| `warding_banner` | Abgleich | klingt: `gu_banner` | – | Test |
| `warmth_drain` | Abgleich | klingt: `foe_heal` | – | Test |
| `warmth_free` | Abgleich | klingt: `campfire_rest` | – | Test |
| `washed` | Abgleich | klingt: `step_water` | – | Test |
| `water_burst` | Abgleich | klingt: `flood_burst` | – | Test |
| `water_lash` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | Test |
| `water_wave` | Abgleich | klingt: `flood_burst` | – | Test |
| `weave_frays` | Abgleich | klingt: `ge_strap` | – | Test |
| `weld_beam` | Abgleich | klingt: `steam_hiss` | – | Test |
| `white_heat_nova` | Abgleich | klingt: `at_white` | – | Test |
| `white_trail_hoof` | Abgleich | klingt: `hoof_step` `wk_quake` | – | Test |
| `wish` | Abgleich | klingt: `well_drop` | – | Test |
| `wisp_touch` | Abgleich | klingt: `soul_release` | – | Test |
| `wrath_of_oath` | Abgleich | klingt: `ab_wrath_of_oath` | – | Test |
| `wrath_wave` | Abgleich | klingt: `wk_quake` | – | Test |

### Fläche
275 Einträge: 256 klingen, 19 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `aftershock` | Abgleich | still: klingt mit dem Nachbeben (fx aftershock, gu_rift) | – | Test |
| `anchor_drag` | Abgleich | klingt: `dg_ground` `hit_metal` | – | Test |
| `anchor_fall` | Abgleich | klingt: `dg_ground` `at_land` | – | Test |
| `antler_roots` | Abgleich | klingt: `dg_ground` `boss_hollow_stag_roots` | – | Test |
| `arrow_mark` | Abgleich | klingt: `dg_ground` `arrow_rain` | – | Test |
| `arrow_rain` | Abgleich | klingt: `dg_ground` `arrow_rain` | – | Test |
| `arrow_volley` | Abgleich | klingt: `dg_ground` `arrow_rain` | – | Test |
| `ash_meteor` | Abgleich | klingt: `dg_ground` `at_meteor_fall` `meteor_impact` | – | Test |
| `ash_ring` | Abgleich | klingt: `dg_ground` `imp_fire` | – | Test |
| `banner_circle` | Abgleich | klingt: `dg_ground` | – | Test |
| `banner_ring` | Abgleich | klingt: `dg_ground` | – | Test |
| `baptism_burst` | Abgleich | klingt: `dg_ground` `do_gurgle` `boss_drowned_oracle_geyser` | – | Test |
| `baptism_pool` | Abgleich | klingt: `dg_ground` `boss_drowned_oracle_geyser` | – | Test |
| `barrel_ring` | Abgleich | klingt: `dg_ground` | – | Test |
| `barrel_run` | Abgleich | klingt: `dg_ground` `ab_hs_charge` | – | Test |
| `bath_ice` | Abgleich | klingt: `imp_ice` | – | Test |
| `bath_refuge` | Abgleich | still: sicherer Platz, zeigt nur, wo man stehen kann | – | Test |
| `beat_hammer` | Abgleich | klingt: `slam` `hit_metal` | – | Test |
| `bell_circle` | Abgleich | klingt: `dg_ground` | – | Test |
| `bell_frame` | Abgleich | still: keine Fläche, sondern das Gestell der Glocke im Hof; sie klingt als home_bell | – | Test |
| `bell_ring` | Abgleich | klingt: `dg_ground` `fg_ring` | – | Test |
| `bell_toll` | Abgleich | klingt: `bell_tower` | – | Test |
| `bell_tone` | Abgleich | klingt: `dg_ground` `mo_bell` | – | Test |
| `bell_weight` | Abgleich | klingt: `dg_ground` `at_land` | – | Test |
| `belly_landing` | Abgleich | klingt: `dg_ground` | – | Test |
| `black_candles` | Abgleich | klingt: `dg_ground` `mt_cloth` | – | Test |
| `blind_swing` | Abgleich | klingt: `dg_ground` `swing_big` `mt_cloth` | – | Test |
| `blizzard` | Abgleich | klingt: `zl_frost` | – | Test |
| `boarding_rush` | Abgleich | klingt: `dg_ground` `ab_hs_charge` | – | Test |
| `bolt_rack` | Abgleich | klingt: `dg_ground` | – | Test |
| `bow_wave` | Abgleich | klingt: `dg_ground` | – | Test |
| `bucket_wave` | Abgleich | klingt: `dg_ground` `imp_ice` | – | Test |
| `bulwark` | Abgleich | klingt: `zl_ward` | – | Test |
| `burning_ground` | Abgleich | klingt: `zl_fire` | – | Test |
| `caltrops` | Abgleich | klingt: `dg_ground` | – | Test |
| `cane_back` | Abgleich | klingt: `dg_ground` | – | Test |
| `cannon_fall` | Abgleich | klingt: `dg_ground` `ex_small` | – | Test |
| `carpet_run` | Abgleich | klingt: `dg_ground` `swing_big` `mt_cloth` | – | Test |
| `chain_hand` | Abgleich | klingt: `dg_ground` `mb_chain_hit` | – | Test |
| `chain_lash` | Abgleich | klingt: `dg_ground` | – | Test |
| `chain_link` | Abgleich | klingt: `dg_ground` `wall_crash` | – | Test |
| `chain_peg` | Abgleich | klingt: `dg_ground` | – | Test |
| `chain_pull` | Abgleich | still: Zug der Kette: Rasseln und Ruck klingen als Effekt (chain_rattle, chain_yank); der Ring leuchtet nur | – | Test |
| `chain_ring` | Abgleich | klingt: `dg_ground` `hit_metal` | – | Test |
| `chain_roll` | Abgleich | klingt: `dg_ground` `ab_hs_charge` | – | Test |
| `cloth_gust` | Abgleich | klingt: `dg_ground` `swing_big` | – | Test |
| `coal_spill` | Abgleich | klingt: `dg_ground` `imp_fire` | – | Test |
| `coast_fire` | Abgleich | klingt: `zl_fire` | – | Test |
| `cobble_burst` | Abgleich | klingt: `dg_ground` | – | Test |
| `cold_spring` | Abgleich | klingt: `dg_ground` `imp_ice` `zl_frost` | – | Test |
| `cracker` | Abgleich | klingt: `dg_ground` | – | Test |
| `crowd_run` | Abgleich | klingt: `dg_ground` `un_crowd` | – | Test |
| `crystal_mine` | Abgleich | klingt: `imp_arcane` | – | Test |
| `curtain_pull` | Abgleich | klingt: `dg_ground` `do_glide` `mt_cloth` | – | Test |
| `curtain_snap` | Abgleich | klingt: `dg_ground` `swing_big` `mt_cloth` | – | Test |
| `dark_ring` | Abgleich | klingt: `dg_ground` `imp_dark` | – | Test |
| `dawn_flash` | Abgleich | klingt: `dg_ground` `mt_cloth` | – | Test |
| `dawn_lantern` | Abgleich | still: wandert als Lichtkreis mit der Laterne; Entzünden und Verlöschen klingen (bowl_lit, cover_closed) | – | Test |
| `daylight_beam` | Abgleich | klingt: `mo_light` | – | Test |
| `daylight_pool` | Abgleich | klingt: `mo_light` | – | Test |
| `deck_fog` | Abgleich | klingt: `dg_ground` | – | Test |
| `disc_flash` | Abgleich | klingt: `dg_ground` `imp_arcane` `mt_cloth` | – | Test |
| `drop_hammer` | Abgleich | klingt: `at_land` | – | Test |
| `drowning_flood` | Abgleich | klingt: `dg_ground` `do_drain` `do_pull_loop` | – | Test |
| `drum_circle` | Abgleich | klingt: `dg_ground` | – | Test |
| `earth_mound` | Abgleich | klingt: `dg_ground` `un_dig` | – | Test |
| `echo_embers` | Abgleich | klingt: `dg_ground` `imp_fire` `zl_fire` | – | Test |
| `echo_flood` | Abgleich | klingt: `dg_ground` `boss_drowned_oracle_tide` `do_wave_loop` | – | Test |
| `echo_hammer` | Abgleich | klingt: `dg_ground` `eh_hammer_fall` `boss_ash_tyrant_hammer` | – | Test |
| `echo_shockring` | Abgleich | klingt: `dg_ground` `slam` | – | Test |
| `echo_stag_lane` | Abgleich | klingt: `dg_ground` `ab_hs_charge` `imp_soul` | – | Test |
| `echo_wave` | Abgleich | klingt: `dg_ground` `fg_slab` | – | Test |
| `eclipse_burst` | Abgleich | klingt: `dg_ground` `eclipse_blast` | – | Test |
| `eclipse_dark` | Abgleich | klingt: `dg_ground` `eh_dark_bite` `boss_open` `eh_dark_loop` | – | Test |
| `eclipse_ring` | Abgleich | klingt: `dg_ground` `fg_ring` | – | Test |
| `eclipse_void` | Abgleich | klingt: `dg_ground` `eclipse_blast` `zl_dark` | – | Test |
| `eclipse_wave` | Abgleich | klingt: `dg_ground` `fg_blade_run` | – | Test |
| `eel_wake` | Abgleich | klingt: `dg_ground` | – | Test |
| `ember_burst` | Abgleich | klingt: `dg_ground` `imp_fire` | – | Test |
| `ember_pool` | Abgleich | klingt: `dg_ground` `imp_fire` `zl_fire` | – | Test |
| `ether_cloud` | Abgleich | klingt: `dg_ground` | – | Test |
| `fallen_light` | Abgleich | klingt: `dg_ground` | – | Test |
| `falling_cloth` | Abgleich | klingt: `dg_ground` `slam` | – | Test |
| `fetch_mark` | Abgleich | klingt: `dg_ground` | – | Test |
| `field_dressing` | Abgleich | klingt: `ge_strap` | – | Test |
| `fire_burst` | Abgleich | klingt: `ex_small` | – | Test |
| `fire_pool` | Abgleich | klingt: `dg_ground` `imp_fire` `zl_fire` | – | Test |
| `fire_trail` | Abgleich | klingt: `zl_fire` | – | Test |
| `firebomb` | Abgleich | klingt: `ex_small` `imp_fire` | – | Test |
| `fish_net` | Abgleich | klingt: `dg_ground` `slam` | – | Test |
| `flame_circle` | Abgleich | klingt: `zl_fire` | – | Test |
| `flame_mantle` | Abgleich | klingt: `zl_fire` | – | Test |
| `flask_glow` | Abgleich | klingt: `dg_ground` | – | Test |
| `floor_thread` | Abgleich | klingt: `dg_ground` `co_trap_set` | – | Test |
| `fog_hands` | Abgleich | klingt: `dg_ground` | – | Test |
| `fog_song` | Abgleich | klingt: `dg_ground` `wk_pull_loop` | – | Test |
| `fold_exit` | Abgleich | klingt: `dg_ground` `imp_dark` | – | Test |
| `fold_scar` | Abgleich | klingt: `dg_ground` `imp_dark` `zl_dark` | – | Test |
| `forge_embers` | Abgleich | klingt: `dg_ground` `imp_fire` | – | Test |
| `frost_echo` | Abgleich | klingt: `ar_frost_echo` | – | Test |
| `frost_field` | Abgleich | klingt: `zl_frost` | – | Test |
| `frost_thread` | Abgleich | klingt: `dg_ground` `imp_ice` | – | Test |
| `frost_trail` | Abgleich | klingt: `zl_frost` | – | Test |
| `frostflask` | Abgleich | klingt: `imp_ice` | – | Test |
| `fuse_charge` | Abgleich | klingt: `dg_ground` | – | Test |
| `fuse_line` | Abgleich | klingt: `dg_ground` | – | Test |
| `gabion` | Abgleich | klingt: `dg_ground` | – | Test |
| `gavel_fall` | Abgleich | klingt: `dg_ground` `un_gavel` | – | Test |
| `gaze_beam` | Abgleich | klingt: `dg_ground` `beam_ignite` `beam_out` `zl_beam` | – | Test |
| `geyser` | Abgleich | klingt: `dg_ground` `do_gurgle` `boss_drowned_oracle_geyser` | – | Test |
| `glow_plate` | Abgleich | klingt: `dg_ground` `steam_hiss` | – | Test |
| `grave_crack` | Abgleich | klingt: `slam` | – | Test |
| `grave_hands` | Abgleich | klingt: `so_grasp_tick` | – | Test |
| `grief_ring` | Abgleich | klingt: `dg_ground` `imp_ice` `mt_cloth` | – | Test |
| `ground_wave` | Abgleich | klingt: `dg_ground` `fg_slab` | – | Test |
| `hand_mirror` | Abgleich | klingt: `zl_beam` | – | Test |
| `heart_counter_ring` | Abgleich | klingt: `dg_ground` `eh_nova2` | – | Test |
| `heart_ring` | Abgleich | klingt: `dg_ground` `eh_nova2` | – | Test |
| `hex` | Abgleich | klingt: `dg_ground` `imp_dark` | – | Test |
| `hoof_ring` | Abgleich | klingt: `dg_ground` `slam` | – | Test |
| `hook_ring` | Abgleich | klingt: `dg_ground` `at_land` `mt_cloth` | – | Test |
| `hot_chain` | Abgleich | klingt: `dg_ground` `imp_fire` `hit_metal` `zl_fire` | – | Test |
| `hot_wax` | Abgleich | klingt: `dg_ground` `imp_fire` | – | Test |
| `hunting_fissure` | Abgleich | klingt: `dg_ground` `boss_ash_tyrant_fissure` `zl_fire` | – | Test |
| `ice_burst` | Abgleich | klingt: `dg_ground` `imp_ice` | – | Test |
| `ice_crack` | Abgleich | klingt: `dg_ground` `fg_slab` | – | Test |
| `ice_flood` | Abgleich | klingt: `boss_drowned_oracle_tide` | – | Test |
| `ice_ground` | Abgleich | klingt: `zl_frost` | – | Test |
| `ice_hole` | Abgleich | klingt: `fg_slab` | – | Test |
| `ice_spikes` | Abgleich | klingt: `dg_ground` `imp_ice` | – | Test |
| `icicle` | Abgleich | klingt: `dg_ground` `imp_ice` | – | Test |
| `iron_snare` | Abgleich | klingt: `dg_ground` `mb_snare_set` | – | Test |
| `jar_beam` | Abgleich | klingt: `dg_ground` `beam_ignite` `zl_beam` | – | Test |
| `jar_glow` | Abgleich | klingt: `dg_ground` | – | Test |
| `jar_shard` | Abgleich | klingt: `dg_ground` `by_sharp` | – | Test |
| `judgement_mark` | Abgleich | klingt: `zl_dark` | – | Test |
| `judgement_pull` | Abgleich | klingt: `wk_pull_loop` | – | Test |
| `kettle_count` | Abgleich | klingt: `dg_ground` | – | Test |
| `kettle_roll` | Abgleich | klingt: `dg_ground` | – | Test |
| `kettle_wave` | Abgleich | klingt: `dg_ground` | – | Test |
| `keys_landing` | Abgleich | klingt: `dg_ground` `hit_metal` `mt_cloth` | – | Test |
| `lamp_light` | Abgleich | klingt: `em_fire` | – | Test |
| `lantern_ring` | Abgleich | klingt: `dg_ground` `imp_fire` | – | Test |
| `lava_fissure` | Abgleich | klingt: `dg_ground` `boss_ash_tyrant_fissure` `zl_fire` | – | Test |
| `lava_flood` | Abgleich | klingt: `dg_ground` `boss_ash_tyrant_fissure` `zl_roll` | – | Test |
| `leap_landing` | Abgleich | klingt: `dg_ground` `at_leap_fall` `at_land` | – | Test |
| `lens_spot` | Abgleich | klingt: `dg_ground` `imp_fire` `mt_cloth` | – | Test |
| `life_thread` | Abgleich | still: jeder Puls heilt hörbar (heal) | – | Test |
| `light_drop` | Abgleich | klingt: `dg_ground` `imp_fire` | – | Test |
| `lightning_strike` | Abgleich | klingt: `dg_ground` `lightning_strike` | – | Test |
| `linn_lantern` | Abgleich | klingt: `zl_fire` | – | Test |
| `lock_snap` | Abgleich | klingt: `dg_ground` `un_lock` | – | Test |
| `lone_light` | Abgleich | klingt: `dg_ground` | – | Test |
| `lure` | Abgleich | klingt: `dg_ground` | – | Test |
| `lure_snap` | Abgleich | klingt: `dg_ground` `co_trap_snap` | – | Test |
| `march_step` | Abgleich | klingt: `dg_ground` | – | Test |
| `mast_fall` | Abgleich | klingt: `dg_ground` `wall_crash` | – | Test |
| `maw` | Abgleich | klingt: `wk_pull_loop` | – | Test |
| `meteor` | Abgleich | klingt: `ar_star_hit` | – | Test |
| `mill_floor` | Abgleich | still: Teil des Bodens; was dort geschieht, klingt über mill_turn und mill_brake | – | Test |
| `mill_turn` | Abgleich | klingt: `mill_grind` | – | Test |
| `millstone` | Abgleich | klingt: `dg_ground` | – | Test |
| `millstone_drop` | Abgleich | klingt: `dg_ground` `at_land` | – | Test |
| `millstone_path` | Abgleich | klingt: `dg_ground` | – | Test |
| `mirror_ambush` | Abgleich | klingt: `dg_ground` | – | Test |
| `mirror_burst` | Abgleich | klingt: `dg_ground` `imp_ice` | – | Test |
| `mirror_glare` | Abgleich | klingt: `beam_ignite` | – | Test |
| `mirror_ray` | Abgleich | klingt: `dg_ground` `pd_chime` `mt_cloth` | – | Test |
| `mirror_shade` | Abgleich | klingt: `dg_ground` `do_mirror_off` `mt_cloth` | – | Test |
| `moth_dust` | Abgleich | klingt: `imp_poison` `zl_poison` | – | Test |
| `mud_flat` | Abgleich | klingt: `dg_ground` | – | Test |
| `net_row` | Abgleich | klingt: `dg_ground` `slam` | – | Test |
| `oath_ring` | Abgleich | still: klingt beim Wirken und beim Auslösen (gu_oath, sh_mark, sh_snare_*, so_army_rise) | – | Test |
| `oil_fire` | Abgleich | klingt: `imp_fire` `zl_fire` | – | Test |
| `oil_puddle` | Abgleich | klingt: `step_water` | – | Test |
| `oil_splash` | Abgleich | klingt: `imp_poison` | – | Test |
| `open_graves` | Abgleich | still: klingt beim Wirken und beim Auslösen (gu_oath, sh_mark, sh_snare_*, so_army_rise) | – | Test |
| `open_lens` | Abgleich | klingt: `dg_ground` `shrine` `mt_cloth` | – | Test |
| `pennant_drop` | Abgleich | klingt: `dg_ground` | – | Test |
| `plank_burst` | Abgleich | klingt: `dg_ground` `slam` | – | Test |
| `plinth_ice` | Abgleich | klingt: `dg_ground` `imp_ice` | – | Test |
| `poison_pool` | Abgleich | klingt: `dg_ground` `pool_poison` `zl_poison` | – | Test |
| `pounce_landing` | Abgleich | klingt: `dg_ground` `at_land` | – | Test |
| `powder_barrel` | Abgleich | klingt: `dg_ground` | – | Test |
| `prey_mark` | Abgleich | still: klingt beim Wirken und beim Auslösen (gu_oath, sh_mark, sh_snare_*, so_army_rise) | – | Test |
| `prism_ray` | Abgleich | klingt: `beam_ignite` | – | Test |
| `protect_field` | Abgleich | klingt: `zl_ward` | – | Test |
| `quake` | Abgleich | klingt: `dg_ground` `slam` | – | Test |
| `raven_dive` | Abgleich | klingt: `dg_ground` `mb_ravens_dive` | – | Test |
| `reload_crank` | Abgleich | klingt: `dg_ground` `hu_crank` | – | Test |
| `rift` | Abgleich | klingt: `dg_ground` `imp_dark` | – | Test |
| `ring_blow` | Abgleich | klingt: `dg_ground` | – | Test |
| `rivet` | Abgleich | klingt: `dg_ground` | – | Test |
| `rockfall` | Abgleich | klingt: `dg_ground` `slam` | – | Test |
| `roof_slide` | Abgleich | klingt: `dg_ground` `at_land` | – | Test |
| `rust_ring` | Abgleich | klingt: `dg_ground` | – | Test |
| `safe_bubble` | Abgleich | klingt: `dg_ground` `zl_ward` | – | Test |
| `sea_back` | Abgleich | klingt: `do_gurgle` | – | Test |
| `sea_lure` | Abgleich | klingt: `wk_pull_loop` | – | Test |
| `sea_stream` | Abgleich | still: Strömung im offenen Wasser; an Bord klingen Riemen und Wellen (sea.ts, Rowing) | – | Test |
| `seal` | Abgleich | klingt: `dg_ground` `seal_appear` `fg_seal_on` | – | Test |
| `set_trap` | Abgleich | klingt: `co_trap_set` | – | Test |
| `shackle` | Abgleich | klingt: `dg_ground` `hit_metal` | – | Test |
| `shackle_chain` | Abgleich | klingt: `dg_ground` | – | Test |
| `shade_cloth` | Abgleich | still: klingt über sein eigenes Ereignis: cover_closed | – | Test |
| `shade_falling` | Abgleich | klingt: `mt_cloth` | – | Test |
| `shade_mist` | Abgleich | klingt: `zl_dark` | – | Test |
| `shadow_echo` | Abgleich | klingt: `imp_dark` | – | Test |
| `shadow_pool` | Abgleich | klingt: `dg_ground` `imp_dark` `zl_dark` | – | Test |
| `shadow_snare` | Abgleich | still: klingt beim Wirken und beim Auslösen (gu_oath, sh_mark, sh_snare_*, so_army_rise) | – | Test |
| `shard_line` | Abgleich | klingt: `dg_ground` `beam_ignite` | – | Test |
| `shard_wave` | Abgleich | klingt: `dg_ground` | – | Test |
| `shared_light` | Abgleich | klingt: `dg_ground` | – | Test |
| `shell_open` | Abgleich | klingt: `mirror_break` | – | Test |
| `signal_light` | Abgleich | klingt: `dg_ground` | – | Test |
| `sky_tear` | Abgleich | klingt: `lightning_strike` | – | Test |
| `sled_stove` | Abgleich | klingt: `zl_fire` | – | Test |
| `sledge_run` | Abgleich | klingt: `dg_ground` `ab_hs_charge` | – | Test |
| `smoke` | Abgleich | klingt: `sp_smoke_burst` `zl_dark` | – | Test |
| `smoke_fill` | Abgleich | klingt: `sp_smoke_burst` `zl_dark` | – | Test |
| `smoke_trail` | Abgleich | klingt: `dg_ground` | – | Test |
| `snare` | Abgleich | klingt: `co_trap_set` `co_trap_snap` | – | Test |
| `sniper_line` | Abgleich | klingt: `dg_ground` | – | Test |
| `snow_heap` | Abgleich | klingt: `dg_ground` | – | Test |
| `snow_load` | Abgleich | klingt: `dg_ground` `slam` | – | Test |
| `snow_mound` | Abgleich | klingt: `dg_ground` | – | Test |
| `snow_ring` | Abgleich | klingt: `dg_ground` | – | Test |
| `snuff` | Abgleich | klingt: `dg_ground` `imp_dark` | – | Test |
| `soul_well` | Abgleich | klingt: `so_well_tick` `zl_ward` | – | Test |
| `sound_burst` | Abgleich | klingt: `dg_ground` `sea_bell` | – | Test |
| `sound_crack` | Abgleich | klingt: `dg_ground` `fg_slab` | – | Test |
| `sound_lee` | Abgleich | klingt: `dg_ground` `fg_seal_on` | – | Test |
| `sound_ring` | Abgleich | klingt: `dg_ground` `sea_bell` | – | Test |
| `stakes` | Abgleich | klingt: `harvest_wood` | – | Test |
| `stone_calm` | Abgleich | klingt: `sh_gain` | – | Test |
| `stores_drop` | Abgleich | klingt: `dg_ground` | – | Test |
| `straw_drop` | Abgleich | klingt: `dg_ground` `slam` | – | Test |
| `straw_mat` | Abgleich | still: sicherer Platz, zeigt nur, wo man stehen kann | – | Test |
| `sun_patch` | Abgleich | still: klingt beim Entstehen und beim Auslösen (fx sun_falls, thread_pull, apple_found) | – | Test |
| `thorn_ring` | Abgleich | klingt: `dg_ground` `hs_ring_grow` `hs_ring_shut` | – | Test |
| `thorn_trail` | Abgleich | klingt: `dg_ground` `hs_thorn_ripe` `zl_briar` | – | Test |
| `thread_lane` | Abgleich | klingt: `dg_ground` `swing_big` | – | Test |
| `thread_pin` | Abgleich | still: klingt beim Entstehen und beim Auslösen (fx sun_falls, thread_pull, apple_found) | – | Test |
| `thread_snap` | Abgleich | klingt: `dg_ground` `by_sharp` | – | Test |
| `tidal_wave` | Abgleich | klingt: `dg_ground` `do_wave_go` `boss_drowned_oracle_tide` `do_wave_loop` | – | Test |
| `tide` | Abgleich | still: Tor aus Wasser; vorher ruft das Horn (ebb_horn, flood_horn) | – | Test |
| `tide_gap` | Abgleich | klingt: `dg_ground` `do_gap` `do_gap_loop` | – | Test |
| `tide_ring` | Abgleich | klingt: `dg_ground` `boss_drowned_oracle_tide` | – | Test |
| `tower_sweep` | Abgleich | klingt: `dg_ground` `lever` `mt_cloth` | – | Test |
| `trap` | Abgleich | klingt: `slam` | – | Test |
| `trap_shut` | Abgleich | still: klingt beim Zuschnappen (fx trap_snap) | – | Test |
| `true_shadow` | Abgleich | klingt: `dg_ground` | – | Test |
| `undertow` | Abgleich | klingt: `dg_ground` `do_pull_loop` | – | Test |
| `vault_landing` | Abgleich | klingt: `dg_ground` | – | Test |
| `venom_wake` | Abgleich | klingt: `zl_poison` | – | Test |
| `void_beam` | Abgleich | klingt: `dg_ground` `beam_ignite` `beam_out` `zl_beam` | – | Test |
| `void_beam_lead` | Abgleich | klingt: `dg_ground` | – | Test |
| `void_heart` | Abgleich | klingt: `wk_pull_loop` | – | Test |
| `void_rift` | Abgleich | klingt: `zl_dark` | – | Test |
| `void_rift_line` | Abgleich | klingt: `dg_ground` `eh_rift` | – | Test |
| `void_thorn` | Abgleich | klingt: `dg_ground` `imp_dark` | – | Test |
| `volatile` | Abgleich | klingt: `dg_fuse` `ex_small` `imp_fire` | – | Test |
| `wake_ring` | Abgleich | klingt: `at_land` | – | Test |
| `wandering_void` | Abgleich | klingt: `dg_ground` `imp_dark` `zl_dark` | – | Test |
| `warden_sunk` | Abgleich | klingt: `do_gurgle` | – | Test |
| `warding_banner` | Abgleich | klingt: `zl_ward` | – | Test |
| `wax_drop` | Abgleich | klingt: `dg_ground` `imp_poison` `mt_cloth` | – | Test |
| `wax_pool` | Abgleich | klingt: `dg_ground` `imp_poison` | – | Test |
| `wax_run` | Abgleich | klingt: `dg_ground` `imp_poison` `mt_cloth` | – | Test |
| `wet_lane` | Abgleich | klingt: `dg_ground` | – | Test |
| `whirlpool` | Abgleich | klingt: `wk_pull_loop` | – | Test |
| `windfall` | Abgleich | still: klingt beim Entstehen und beim Auslösen (fx sun_falls, thread_pull, apple_found) | – | Test |
| `wing_dust` | Abgleich | klingt: `dg_ground` `sp_smoke_burst` | – | Test |
| `wrath_aura` | Abgleich | klingt: `zl_fire` | – | Test |
| `wreath_ray` | Abgleich | klingt: `dg_ground` `beam_ignite` `mt_cloth` | – | Test |

### Geschoss
56 Einträge: 43 klingen, 13 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `arcane_bolt` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | Test |
| `arcane_comet` | Abgleich | klingt: `ar_missile` | – | Test |
| `arcane_lance` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | Test |
| `arcane_missile` | Abgleich | klingt: `ar_missile` | – | Test |
| `arrow` | Abgleich | klingt: `pj_bow` `by_magic` | – | Test |
| `bell_note` | Abgleich | klingt: `by_magic` | – | Test |
| `boat_hook` | Abgleich | klingt: `by_magic` | – | Test |
| `boulder` | Abgleich | klingt: `by_magic` | – | Test |
| `caught_net` | Abgleich | klingt: `swing_big` | – | Test |
| `chain_hook` | Abgleich | klingt: `mb_hook_throw` `by_magic` `mb_chain_hit` | – | Test |
| `crescent` | Abgleich | klingt: `wk_crescent` | – | Test |
| `crow` | Abgleich | klingt: `by_magic` | – | Test |
| `crystal_charge` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | Test |
| `crystal_prism` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | Test |
| `cursed_page` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | Test |
| `dagger` | Abgleich | klingt: `sp_throw` | – | Test |
| `decree` | Abgleich | klingt: `by_magic` | – | Test |
| `echo_stag` | Abgleich | klingt: `by_magic` | – | Test |
| `echo_tear` | Abgleich | klingt: `do_tear` `imp_ice` `pj_loop_magic` | – | Test |
| `eclipse_orb` | Abgleich | klingt: `pj_loop_magic` | – | Test |
| `fire_bolt` | Abgleich | klingt: `by_magic` | – | Test |
| `fog_wisp` | Abgleich | klingt: `by_magic` | – | Test |
| `forge_spark` | Abgleich | klingt: `at_spark` `by_magic` `imp_fire` | – | Test |
| `gate_plank` | Abgleich | klingt: `swing_big` `by_magic` `break_barrel` | – | Test |
| `harpoon` | Abgleich | klingt: `pj_bow` `by_magic` `slam` | – | Test |
| `heart_orb` | Abgleich | klingt: `imp_arcane` `pj_loop_magic` | – | Test |
| `heavy_arrow` | Abgleich | still: Schuss eines Begleiters klingt beim Wirken nach Art und Element | – | Test |
| `heavy_bolt` | Abgleich | klingt: `pj_bow` `by_magic` `slam` | – | Test |
| `house_key` | Abgleich | klingt: `by_magic` | – | Test |
| `ice_bolt` | Abgleich | klingt: `pj_bow` `by_magic` `imp_ice` | – | Test |
| `ice_needle` | Abgleich | klingt: `by_magic` `imp_ice` | – | Test |
| `kettle_mallet` | Abgleich | klingt: `swing_big` `by_magic` `slam` | – | Test |
| `leash_bolas` | Abgleich | klingt: `do_whip` `by_magic` `co_trap_snap` | – | Test |
| `lightning_bolt` | Abgleich | still: Schuss eines Begleiters klingt beim Wirken nach Art und Element | – | Test |
| `link_hook` | Abgleich | klingt: `by_magic` `hit_metal` | – | Test |
| `mirror_disc` | Abgleich | klingt: `swing_light` `by_magic` `hit_metal` | – | Test |
| `mirror_shard` | Abgleich | klingt: `mirror_break` `by_magic` `imp_ice` | – | Test |
| `oracle_tear` | Abgleich | klingt: `do_tear` `imp_ice` `pj_loop_magic` | – | Test |
| `rune_spark` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | Test |
| `shadow_bolt` | Abgleich | klingt: `by_magic` | – | Test |
| `shadow_scythe` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | Test |
| `smith_hammer` | Abgleich | klingt: `by_magic` | – | Test |
| `smoke_ball` | Abgleich | klingt: `by_magic` | – | Test |
| `snowball` | Abgleich | klingt: `by_magic` `slam` | – | Test |
| `soul_ray` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | Test |
| `soul_spark` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | Test |
| `sound_wave` | Abgleich | klingt: `by_magic` | – | Test |
| `spirit_bolt` | Abgleich | still: Schuss eines Begleiters klingt beim Wirken nach Art und Element | – | Test |
| `syringe` | Abgleich | klingt: `sp_throw` `by_magic` `break_urn` | – | Test |
| `thorn` | Abgleich | klingt: `by_sharp` | – | Test |
| `tin_bowl` | Abgleich | klingt: `by_magic` | – | Test |
| `venom_dagger` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | Test |
| `verse_star` | Abgleich | klingt: `ar_missile` | – | Test |
| `watch_bolt` | Abgleich | klingt: `pj_bow` `by_magic` `slam` | – | Test |
| `water_bolt` | Abgleich | klingt: `by_magic` | – | Test |
| `weaving_shuttle` | Abgleich | klingt: `by_magic` | – | Test |

### Fähigkeit
596 Einträge: 596 klingen, 0 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `sword_shield_l1` | Abgleich | klingt: `wp_sword_shield` | – | Test |
| `sword_shield_l2` | Abgleich | klingt: `wp_sword_shield` | – | Test |
| `sword_shield_l3` | Abgleich | klingt: `wp_sword_shield` | – | Test |
| `sword_shield_h` | Abgleich | klingt: `swing_big` `gu_eid` | – | Test |
| `hammer_l1` | Abgleich | klingt: `wp_hammer` | – | Test |
| `hammer_l2` | Abgleich | klingt: `wp_hammer` | – | Test |
| `hammer_l3` | Abgleich | klingt: `wp_hammer` | – | Test |
| `hammer_h` | Abgleich | klingt: `swing_big` `gu_eid` | – | Test |
| `greatsword_l1` | Abgleich | klingt: `wp_greatsword` | – | Test |
| `greatsword_l2` | Abgleich | klingt: `wp_greatsword` | – | Test |
| `greatsword_l3` | Abgleich | klingt: `wp_greatsword` | – | Test |
| `greatsword_h` | Abgleich | klingt: `swing_big` `gu_eid` | – | Test |
| `daggers_l1` | Abgleich | klingt: `wp_daggers` | – | Test |
| `daggers_l2` | Abgleich | klingt: `wp_daggers` | – | Test |
| `daggers_l3` | Abgleich | klingt: `wp_daggers` | – | Test |
| `daggers_l4` | Abgleich | klingt: `wp_daggers` | – | Test |
| `daggers_h` | Abgleich | klingt: `cs_shade` `sh_stab` | – | Test |
| `shortsword_l1` | Abgleich | klingt: `wp_shortsword` | – | Test |
| `shortsword_l2` | Abgleich | klingt: `wp_shortsword` | – | Test |
| `shortsword_l3` | Abgleich | klingt: `wp_shortsword` | – | Test |
| `shortsword_h` | Abgleich | klingt: `cs_shade` `sh_stab` | – | Test |
| `shadowblades_l1` | Abgleich | klingt: `wp_shadowblades` | – | Test |
| `shadowblades_l2` | Abgleich | klingt: `wp_shadowblades` | – | Test |
| `shadowblades_l3` | Abgleich | klingt: `wp_shadowblades` | – | Test |
| `shadowblades_l4` | Abgleich | klingt: `wp_shadowblades` | – | Test |
| `shadowblades_h` | Abgleich | klingt: `cs_shade` `sh_flurry_end` | – | Test |
| `staff_l1` | Abgleich | klingt: `wp_staff` | – | Test |
| `staff_l2` | Abgleich | klingt: `wp_staff` | – | Test |
| `staff_l3` | Abgleich | klingt: `wp_staff` | – | Test |
| `staff_h` | Abgleich | klingt: `cs_arcanist` `ar_prism` | – | Test |
| `runefocus_l1` | Abgleich | klingt: `wp_runefocus` | – | Test |
| `runefocus_l2` | Abgleich | klingt: `wp_runefocus` | – | Test |
| `runefocus_l3` | Abgleich | klingt: `wp_runefocus` | – | Test |
| `runefocus_l4` | Abgleich | klingt: `wp_runefocus` | – | Test |
| `runefocus_h` | Abgleich | klingt: `cs_arcanist` `ar_prism` | – | Test |
| `crystal_l1` | Abgleich | klingt: `wp_crystal2` | – | Test |
| `crystal_l2` | Abgleich | klingt: `wp_crystal2` | – | Test |
| `crystal_l3` | Abgleich | klingt: `wp_crystal2` | – | Test |
| `crystal_h` | Abgleich | klingt: `cs_arcanist` `ar_prism` | – | Test |
| `soulstaff_l1` | Abgleich | klingt: `wp_soulstaff` | – | Test |
| `soulstaff_l2` | Abgleich | klingt: `wp_soulstaff` | – | Test |
| `soulstaff_l3` | Abgleich | klingt: `wp_soulstaff` | – | Test |
| `soulstaff_h` | Abgleich | klingt: `cs_soulcaller` `so_drum` | – | Test |
| `totem_l1` | Abgleich | klingt: `wp_totem` | – | Test |
| `totem_l2` | Abgleich | klingt: `wp_totem` | – | Test |
| `totem_l3` | Abgleich | klingt: `wp_totem` | – | Test |
| `totem_h` | Abgleich | klingt: `cs_soulcaller` `so_drum` | – | Test |
| `cursedbook_l1` | Abgleich | klingt: `wp_cursedbook` | – | Test |
| `cursedbook_l2` | Abgleich | klingt: `wp_cursedbook` | – | Test |
| `cursedbook_l3` | Abgleich | klingt: `wp_cursedbook` | – | Test |
| `cursedbook_h` | Abgleich | klingt: `cs_soulcaller` `so_drum` | – | Test |
| `basic_light1` | Abgleich | klingt: `swing_light` | – | Test |
| `basic_light2` | Abgleich | klingt: `swing_light` | – | Test |
| `basic_light3` | Abgleich | klingt: `swing_light` | – | Test |
| `basic_heavy` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `shield_bash` | Abgleich | klingt: `cs_guardian` `ab_shield_bash` | – | Test |
| `earthsplitter` | Abgleich | klingt: `cs_guardian` `gu_rift` | – | Test |
| `unyielding` | Abgleich | klingt: `cs_guardian` `gu_unyielding` | – | Test |
| `challenge` | Abgleich | klingt: `cs_guardian` `gu_challenge` | – | Test |
| `iron_charge` | Abgleich | klingt: `cs_guardian` `gu_charge` | – | Test |
| `warding_banner` | Abgleich | klingt: `cs_guardian` `gu_banner` | – | Test |
| `oath_link` | Abgleich | klingt: `cs_guardian` `gu_oath` | – | Test |
| `judgement_leap` | Abgleich | klingt: `cs_guardian` `gu_leap` | – | Test |
| `bulwark` | Abgleich | klingt: `cs_guardian_ult` `gu_dome` `ab_bulwark` | – | Test |
| `wrath_of_oath` | Abgleich | klingt: `cs_guardian_ult` `ab_wrath_of_oath` | – | Test |
| `shadowstrike` | Abgleich | klingt: `cs_shade` `sh_step` | – | Test |
| `deathblades` | Abgleich | klingt: `cs_shade` | – | Test |
| `miststep` | Abgleich | klingt: `cs_shade` `ab_miststep` | – | Test |
| `markprey` | Abgleich | klingt: `cs_shade` `sh_mark` | – | Test |
| `venom_fan` | Abgleich | klingt: `cs_shade` `sh_fan` | – | Test |
| `shadow_snare` | Abgleich | klingt: `cs_shade` `sh_snare_set` | – | Test |
| `blade_storm` | Abgleich | klingt: `cs_shade` `ab_blade_storm` | – | Test |
| `execution` | Abgleich | klingt: `cs_shade` `sh_step` | – | Test |
| `dance_of_darkness` | Abgleich | klingt: `cs_shade_ult` `ab_dance_of_darkness` | – | Test |
| `night_of_knives` | Abgleich | klingt: `cs_shade_ult` `sh_clone` `ab_night_of_knives` | – | Test |
| `arcane_missiles` | Abgleich | klingt: `cs_arcanist` | – | Test |
| `frost_nova` | Abgleich | klingt: `cs_arcanist` `ab_frost_nova` | – | Test |
| `void_rift` | Abgleich | klingt: `cs_arcanist` `ar_rift_open` `ar_rift_pull` | – | Test |
| `flame_circle` | Abgleich | klingt: `cs_arcanist` `ar_ring` | – | Test |
| `chain_lightning` | Abgleich | klingt: `cs_arcanist` `ab_chain_lightning` | – | Test |
| `phase_step` | Abgleich | klingt: `cs_arcanist` `ar_blink` | – | Test |
| `sky_tear` | Abgleich | klingt: `cs_arcanist` `ar_sky` | – | Test |
| `starfall` | Abgleich | klingt: `cs_arcanist` `ar_star_fall` | – | Test |
| `eclipse_nova` | Abgleich | klingt: `ar_nova_in` | – | Test |
| `absolute_zero` | Abgleich | klingt: `cs_arcanist_ult` `ab_absolute_zero` | – | Test |
| `soul_spark` | Abgleich | klingt: `cs_soulcaller` `so_spark` | – | Test |
| `spirit_guardian` | Abgleich | klingt: `cs_soulcaller` `so_guard` | – | Test |
| `soul_bind` | Abgleich | klingt: `cs_soulcaller` `so_bind` | – | Test |
| `life_return` | Abgleich | klingt: `cs_soulcaller` `so_life` | – | Test |
| `lament` | Abgleich | klingt: `cs_soulcaller` `so_lament` `ab_lament` | – | Test |
| `soul_well` | Abgleich | klingt: `cs_soulcaller` `so_well` | – | Test |
| `grave_grasp` | Abgleich | klingt: `cs_soulcaller` `so_grasp` | – | Test |
| `soul_exchange` | Abgleich | klingt: `cs_soulcaller` `so_exchange` | – | Test |
| `army_of_lost` | Abgleich | klingt: `cs_soulcaller_ult` `ab_army_of_lost` | – | Test |
| `requiem` | Abgleich | klingt: `cs_soulcaller_ult` `so_requiem_hit` `ab_requiem` | – | Test |
| `sp_firebomb` | Abgleich | klingt: `sp_throw` | – | Test |
| `sp_smoke` | Abgleich | klingt: `sp_throw` | – | Test |
| `sp_ward` | Abgleich | klingt: `sp_ward_set` | – | Test |
| `sp_frostflask` | Abgleich | klingt: `sp_throw` | – | Test |
| `sp_soulbell` | Abgleich | klingt: `sp_soulbell_hit` | – | Test |
| `sp_lantern` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `sp_mirror` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `lost_claw` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | Test |
| `lost_lunge` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | Test |
| `sh_slash` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_demon_attack` | – | Test |
| `sh_backstab` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_demon_attack` | – | Test |
| `sh_shadowstep` | Abgleich | klingt: `en_demon_attack` | – | Test |
| `ck_cleave` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | Test |
| `ck_bash` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | Test |
| `ck_judgement` | Abgleich | klingt: `dg_red` `dg_red_go` `en_knight_attack` | – | Test |
| `mw_bolt` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_caster_attack` | – | Test |
| `mw_hex` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_caster_attack` | – | Test |
| `mw_call` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | Test |
| `mw_mist` | Abgleich | klingt: `en_caster_attack` | – | Test |
| `se_bite` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_demon_attack` | – | Test |
| `se_drain` | Abgleich | klingt: `dg_pull` `dg_blade_go` `en_demon_attack` | – | Test |
| `se_burst` | Abgleich | klingt: `dg_pull` `dg_blade_go` `en_demon_attack` | – | Test |
| `co_sweep` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_giant_attack` | – | Test |
| `co_slam` | Abgleich | klingt: `dg_red` `dg_red_go` `en_giant_attack` | – | Test |
| `co_quake` | Abgleich | klingt: `dg_ground` `dg_blade_go` `en_giant_attack` | – | Test |
| `co_boulder` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_giant_attack` | – | Test |
| `sl_scratch` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_demon_attack` | – | Test |
| `sl_leap` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_demon_attack` | – | Test |
| `tb_bite` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | Test |
| `tb_charge` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | Test |
| `tb_spikes` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_beast_attack` | – | Test |
| `ra_shot` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_lost_attack` | – | Test |
| `ra_volley` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_lost_attack` | – | Test |
| `ra_kick` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | Test |
| `dr_grab` | Abgleich | klingt: `dg_blade` `dg_blade_go` `fa_drowned` | – | Test |
| `dr_slam` | Abgleich | klingt: `dg_blade` `dg_blade_go` `fa_drowned` | – | Test |
| `dr_spew` | Abgleich | klingt: `dg_ground` `dg_blade_go` `fa_drowned` | – | Test |
| `tp_bolt` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_caster_attack` | – | Test |
| `tp_mend` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | Test |
| `tp_veil` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | Test |
| `tp_wave` | Abgleich | klingt: `dg_ground` `dg_blade_go` `en_caster_attack` | – | Test |
| `ef_slash` | Abgleich | klingt: `dg_blade` `dg_blade_go` `fa_ember` | – | Test |
| `ef_dash` | Abgleich | klingt: `dg_charge` `dg_blade_go` `fa_ember` | – | Test |
| `ef_detonate` | Abgleich | klingt: `dg_fuse` `dg_red_go` `fa_ember` | – | Test |
| `as_embers` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_caster_attack` | – | Test |
| `as_pool` | Abgleich | klingt: `en_caster_attack` | – | Test |
| `as_rally` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | Test |
| `ea_orb` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_caster_attack` | – | Test |
| `ea_beam` | Abgleich | klingt: `dg_beam` `dg_red_go` `en_caster_attack` | – | Test |
| `ea_blink` | Abgleich | klingt: `en_caster_attack` | – | Test |
| `ea_rifts` | Abgleich | klingt: `en_caster_attack` | – | Test |
| `rw_wedge` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | Test |
| `rw_crush` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | Test |
| `ih_bite` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | Test |
| `ih_pounce` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | Test |
| `ih_howl` | Abgleich | klingt: `dg_call` `en_beast_attack` | – | Test |
| `sn_claw` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | Test |
| `sn_dive` | Abgleich | klingt: `en_beast_attack` | – | Test |
| `sn_erupt` | Abgleich | klingt: `dg_red` `dg_red_go` `en_beast_attack` | – | Test |
| `wa_bolt` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_knight_attack` | – | Test |
| `wa_volley` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_knight_attack` | – | Test |
| `wa_icicles` | Abgleich | klingt: `en_knight_attack` | – | Test |
| `wa_butt` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | Test |
| `we_needle` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_caster_attack` | – | Test |
| `we_threads` | Abgleich | klingt: `en_caster_attack` | – | Test |
| `we_shell` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | Test |
| `we_snuff` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | Test |
| `wt_grab` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | Test |
| `wt_sap` | Abgleich | klingt: `dg_pull` `dg_blade_go` `en_lost_attack` | – | Test |
| `wt_flare` | Abgleich | klingt: `dg_pull` `dg_blade_go` `en_lost_attack` | – | Test |
| `gl_sweep` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_giant_attack` | – | Test |
| `gl_slam` | Abgleich | klingt: `dg_red` `dg_red_go` `en_giant_attack` | – | Test |
| `gl_roll` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_giant_attack` | – | Test |
| `pl_throw` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `pl_swat` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `pl_shot` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `pl_sweep` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `pl_ram` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `crawler_spring` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | Test |
| `crawler_lash` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | Test |
| `mender_rivet` | Abgleich | klingt: `en_knight_attack` | – | Test |
| `mender_weld` | Abgleich | klingt: `dg_call` `en_knight_attack` | – | Test |
| `mender_wrench` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | Test |
| `mender_fix` | Abgleich | klingt: `dg_call` `en_knight_attack` | – | Test |
| `vk_grasp` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | Test |
| `vk_smother` | Abgleich | klingt: `dg_red` `dg_red_go` `en_lost_attack` | – | Test |
| `ld_shove` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | Test |
| `ld_crush` | Abgleich | klingt: `dg_red` `dg_red_go` `en_knight_attack` | – | Test |
| `nm_sting` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | Test |
| `nm_dive` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | Test |
| `nm_dust` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | Test |
| `ks_pole` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_caster_attack` | – | Test |
| `ks_smoke` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_caster_attack` | – | Test |
| `ks_wax` | Abgleich | klingt: `en_caster_attack` | – | Test |
| `ks_snuff` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | Test |
| `bf_ring` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | Test |
| `bf_chime` | Abgleich | klingt: `en_caster_attack` | – | Test |
| `bf_board` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_caster_attack` | – | Test |
| `vs_sweep` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_giant_attack` | – | Test |
| `vs_slam` | Abgleich | klingt: `dg_red` `dg_red_go` `en_giant_attack` | – | Test |
| `vs_crows` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_giant_attack` | – | Test |
| `cd_grope` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | Test |
| `cd_clutch` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | Test |
| `wl_poke` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | Test |
| `wl_shriek` | Abgleich | klingt: `dg_call` `en_lost_attack` | – | Test |
| `wl_throw` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_lost_attack` | – | Test |
| `td_pick` | Abgleich | klingt: `dg_red` `dg_red_go` `en_lost_attack` | – | Test |
| `td_shovel` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | Test |
| `td_dive` | Abgleich | klingt: `en_lost_attack` | – | Test |
| `td_erupt` | Abgleich | klingt: `dg_red` `dg_red_go` `en_lost_attack` | – | Test |
| `bb_wave` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_lost_attack` | – | Test |
| `bb_toll` | Abgleich | klingt: `en_lost_attack` | – | Test |
| `bb_yoke` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | Test |
| `cb_bite` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | Test |
| `cb_swoop` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | Test |
| `bc_sweep` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_giant_attack` | – | Test |
| `bc_ram` | Abgleich | klingt: `dg_red` `dg_red_go` `en_giant_attack` | – | Test |
| `bc_hurl` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_giant_attack` | – | Test |
| `pike_thrust` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | Test |
| `pike_lunge` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | Test |
| `pike_shaft` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | Test |
| `shield_shove` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | Test |
| `shield_edge` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | Test |
| `xbow_bolt` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_knight_attack` | – | Test |
| `xbow_reload` | Abgleich | klingt: `en_knight_attack` | – | Test |
| `xbow_kick` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | Test |
| `drum_march` | Abgleich | klingt: `dg_call` `en_knight_attack` | – | Test |
| `drum_boom` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | Test |
| `medic_raise` | Abgleich | klingt: `dg_call` `en_knight_attack` | – | Test |
| `medic_salve` | Abgleich | klingt: `dg_call` `en_knight_attack` | – | Test |
| `medic_knife` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | Test |
| `hook_throw` | Abgleich | klingt: `dg_pull` `dg_blade_go` `en_knight_attack` | – | Test |
| `hook_lash` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | Test |
| `sapper_stakes` | Abgleich | klingt: `en_knight_attack` | – | Test |
| `sapper_spade` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | Test |
| `sapper_hammer` | Abgleich | klingt: `dg_red` `dg_red_go` `en_knight_attack` | – | Test |
| `hound_snap` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | Test |
| `hound_heel` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | Test |
| `ws_slash` | Abgleich | klingt: `dg_blade` `dg_blade_go` `fa_drowned` | – | Test |
| `ws_hook` | Abgleich | klingt: `dg_pull` `dg_blade_go` `fa_drowned` | – | Test |
| `sc_pinch` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | Test |
| `sc_slam` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | Test |
| `sc_scuttle` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | Test |
| `sg_dive` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | Test |
| `sg_cry` | Abgleich | klingt: `dg_call` `en_beast_attack` | – | Test |
| `sg_peck` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | Test |
| `ah_throw` | Abgleich | klingt: `en_giant_attack` | – | Test |
| `ah_drag` | Abgleich | klingt: `dg_pull` `dg_blade_go` `en_giant_attack` | – | Test |
| `ah_sweep` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_giant_attack` | – | Test |
| `ah_slam` | Abgleich | klingt: `dg_red` `dg_red_go` `en_giant_attack` | – | Test |
| `fs_song` | Abgleich | klingt: `dg_pull` `dg_blade_go` `en_caster_attack` | – | Test |
| `fs_wisp` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_caster_attack` | – | Test |
| `fs_veil` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | Test |
| `lf_cast` | Abgleich | klingt: `en_lost_attack` | – | Test |
| `lf_whip` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | Test |
| `lf_slip` | Abgleich | klingt: `en_lost_attack` | – | Test |
| `ee_bite` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | Test |
| `ee_dive` | Abgleich | klingt: `en_beast_attack` | – | Test |
| `ee_burst` | Abgleich | klingt: `dg_red` `dg_red_go` `en_beast_attack` | – | Test |
| `sg_strike` | Abgleich | klingt: `imp_soul` | – | Test |
| `sg_guard` | Abgleich | klingt: `imp_soul` | – | Test |
| `ls_dive` | Abgleich | klingt: `imp_soul` | – | Test |
| `sc_flurry` | Abgleich | klingt: `imp_dark` | – | Test |
| `dw_staff` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | Test |
| `dw_crook` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | Test |
| `dw_shade` | Abgleich | klingt: `en_lost_attack` | – | Test |
| `sj_bite` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | Test |
| `sj_leap` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | Test |
| `sj_howl` | Abgleich | klingt: `dg_call` `en_beast_attack` | – | Test |
| `gb_pincer` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | Test |
| `gb_rush` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | Test |
| `gb_prism` | Abgleich | klingt: `en_beast_attack` | – | Test |
| `mi_spear` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | Test |
| `mi_flash` | Abgleich | klingt: `en_lost_attack` | – | Test |
| `lm_dust` | Abgleich | klingt: `en_beast_attack` | – | Test |
| `lm_dive` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | Test |
| `oc_throw` | Abgleich | klingt: `en_lost_attack` | – | Test |
| `oc_ladle` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | Test |
| `tg_scythe` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_giant_attack` | – | Test |
| `tg_slam` | Abgleich | klingt: `dg_red` `dg_red_go` `en_giant_attack` | – | Test |
| `tg_wake` | Abgleich | klingt: `dg_call` `en_giant_attack` | – | Test |
| `hs_gore` | Abgleich | klingt: `dg_blade` `hs_gore_w` `dg_blade_go` `hs_antler` | – | Test |
| `hs_toss` | Abgleich | klingt: `dg_blade` `hs_gore_w` `dg_blade_go` `hs_antler` | – | Test |
| `hs_hoof` | Abgleich | klingt: `dg_ground` `hs_hoof_w` `dg_blade_go` `slam` | – | Test |
| `hs_kick` | Abgleich | klingt: `dg_blade` `hs_hoof_w` `dg_blade_go` `hs_antler` | – | Test |
| `hs_bound` | Abgleich | klingt: `dg_charge` `hs_hoof_w` `hs_leap` | – | Test |
| `hs_charge` | Abgleich | klingt: `dg_charge` `hs_gore_w` `dg_blade_go` `ab_hs_charge` `hs_hooves` | – | Test |
| `hs_roots` | Abgleich | klingt: `hs_hoof_w` `hs_root_plant` | – | Test |
| `hs_call` | Abgleich | klingt: `dg_call` `hs_call2` | – | Test |
| `hs_vanish` | Abgleich | klingt: `hs_vanish_w` `hs_vanish2` | – | Test |
| `hs_mistrun` | Abgleich | klingt: `dg_charge` `hs_gore_w` `dg_blade_go` `ab_hs_charge` `hs_hooves` | – | Test |
| `hs_stampede` | Abgleich | klingt: `dg_charge` `hs_gore_w` `dg_blade_go` `ab_hs_charge` `hs_hooves` | – | Test |
| `at_hammer` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` `at_blow` | – | Test |
| `at_hammer_chain` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` `at_blow` | – | Test |
| `at_sweep` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `swing_big` | – | Test |
| `at_sparks` | Abgleich | klingt: `dg_shot` `at_lift` `dg_blade_go` `at_spark` | – | Test |
| `at_fissures` | Abgleich | klingt: `at_lift` `at_blow` `at_crack` | – | Test |
| `at_leap` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` `at_leap_up` | – | Test |
| `at_ashrain` | Abgleich | klingt: `at_lift` `at_rain_start` | – | Test |
| `at_call` | Abgleich | klingt: `dg_call` `at_lift` `boss_ash_tyrant_roar` | – | Test |
| `at_forge` | Abgleich | klingt: `at_forge_start` `at_bellows` | – | Test |
| `at_hunt` | Abgleich | klingt: `at_lift` `at_blow` `at_crack` | – | Test |
| `at_flood` | Abgleich | klingt: `at_lift` `at_flood_go` | – | Test |
| `eh_lash` | Abgleich | klingt: `dg_blade` `eh_draw` `dg_blade_go` `eh_lash2` | – | Test |
| `eh_thorns` | Abgleich | klingt: `dg_ground` `eh_draw` `dg_blade_go` `eh_lash2` | – | Test |
| `eh_nova` | Abgleich | klingt: `eh_draw` `eh_nova2` | – | Test |
| `eh_spiral` | Abgleich | klingt: `dg_magic` `eh_draw` `dg_blade_go` `eh_nova2` | – | Test |
| `eh_rifts` | Abgleich | klingt: `eh_draw` `eh_rift` | – | Test |
| `eh_fold` | Abgleich | klingt: `eh_draw` `eh_fold2` | – | Test |
| `eh_echo_stag` | Abgleich | klingt: `dg_charge` `eh_echo` `dg_blade_go` `ab_hs_charge` | – | Test |
| `eh_echo_guardian` | Abgleich | klingt: `eh_echo` `ab_fg_wave` | – | Test |
| `eh_echo_oracle` | Abgleich | klingt: `eh_echo` | – | Test |
| `eh_echo_tyrant` | Abgleich | klingt: `dg_red` `eh_echo` `dg_red_go` | – | Test |
| `eh_dusk` | Abgleich | klingt: `eh_dusk_w` `ab_eh_dusk` | – | Test |
| `eh_beams` | Abgleich | klingt: `dg_beam` `eh_draw` `dg_red_go` `ab_eh_beams` | – | Test |
| `eh_sealed` | Abgleich | klingt: `eh_seal_start` `wx_gust` `eh_sealed_loop` | – | Test |
| `ed_swing` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | Test |
| `ed_staff` | Abgleich | klingt: `dg_red` `do_breath` `dg_red_go` `slam` | – | Test |
| `ed_icicles` | Abgleich | klingt: `do_breath` | – | Test |
| `ed_embers` | Abgleich | klingt: `dg_shot` `do_breath` `dg_blade_go` `at_spark` | – | Test |
| `ed_gather` | Abgleich | klingt: `dg_call` `do_breath` `do_mirror_on` | – | Test |
| `ed_storm` | Abgleich | klingt: `do_breath` `flood_burst` | – | Test |
| `ed_sledge` | Abgleich | klingt: `do_breath` | – | Test |
| `ed_hounds` | Abgleich | klingt: `dg_call` `do_breath` `hs_call2` | – | Test |
| `ed_lullaby` | Abgleich | klingt: `do_drown_up` | – | Test |
| `os_gavel` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `un_gavel` | – | Test |
| `os_keys` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `hu_keys` | – | Test |
| `os_decree` | Abgleich | klingt: `dg_shot` `fg_draw` `dg_blade_go` `swing_light` | – | Test |
| `os_locks` | Abgleich | klingt: `fg_draw` `ge_strap` | – | Test |
| `os_hush` | Abgleich | klingt: `fg_draw` | – | Test |
| `os_crowd` | Abgleich | klingt: `at_lift` `wall_crash` | – | Test |
| `os_witness` | Abgleich | klingt: `dg_call` `fg_draw` `foe_summon` | – | Test |
| `os_shut` | Abgleich | klingt: `at_lift` | – | Test |
| `bw_ladle` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | Test |
| `bw_smash` | Abgleich | klingt: `dg_red` `do_breath` `dg_red_go` `slam` | – | Test |
| `bw_bucket` | Abgleich | klingt: `do_breath` `flood_burst` | – | Test |
| `bw_glaze` | Abgleich | klingt: `do_breath` `swing_big` | – | Test |
| `bw_slide` | Abgleich | klingt: `dg_charge` `do_breath` `dg_red_go` `ab_hs_charge` | – | Test |
| `bw_pump` | Abgleich | klingt: `dg_call` `do_breath` `flood_burst` | – | Test |
| `gu_swing` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `gu_chain` | Abgleich | klingt: `dg_pull` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `gu_slam` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `slam` | – | Test |
| `gu_whirl` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `gu_throw` | Abgleich | klingt: `fg_draw` `swing_big` | – | Test |
| `sm_staff` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | Test |
| `sm_sweep` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | Test |
| `sm_snuff` | Abgleich | klingt: `do_breath` | – | Test |
| `sm_wax` | Abgleich | klingt: `do_breath` `swing_big` | – | Test |
| `sm_glide` | Abgleich | klingt: `do_fade_out` | – | Test |
| `sm_blackout` | Abgleich | klingt: `do_breath` `slam` | – | Test |
| `ap_poke` | Abgleich | klingt: `dg_blade` `do_gasp` `dg_blade_go` `swing_light` | – | Test |
| `ap_barrel` | Abgleich | klingt: `do_gasp` `foe_heave` | – | Test |
| `ap_crackers` | Abgleich | klingt: `do_gasp` `sp_throw` | – | Test |
| `ap_fuse` | Abgleich | klingt: `do_gasp` `steam_hiss` | – | Test |
| `ap_hop` | Abgleich | klingt: `dg_fuse` `do_gasp` `dg_red_go` | – | Test |
| `ap_roll` | Abgleich | klingt: `do_gasp` `foe_heave` | – | Test |
| `kn_swing` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `mb_chain_hit` | – | Test |
| `kn_lash` | Abgleich | klingt: `at_lift` `mb_chain_hit` | – | Test |
| `kn_shackle` | Abgleich | klingt: `dg_pull` `at_lift` `dg_blade_go` | – | Test |
| `kn_haul` | Abgleich | klingt: `dg_pull` `at_lift` `dg_blade_go` | – | Test |
| `kn_charge` | Abgleich | klingt: `dg_charge` `at_lift` `dg_red_go` `ab_hs_charge` | – | Test |
| `kn_stomp` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` | – | Test |
| `tw_aim` | Abgleich | klingt: `dg_shot` `fg_draw` `dg_red_go` | – | Test |
| `tw_snap` | Abgleich | klingt: `dg_shot` `fg_draw` `dg_red_go` | – | Test |
| `tw_volley` | Abgleich | klingt: `dg_shot` `fg_draw` `dg_blade_go` | – | Test |
| `tw_butt` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `tw_shift` | Abgleich | klingt: `at_leap_up` | – | Test |
| `tw_baskets` | Abgleich | klingt: `fg_draw` `foe_heave` | – | Test |
| `ha_lunge` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_light` | – | Test |
| `ha_bow` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `ha_shards` | Abgleich | klingt: `dg_magic` `fg_draw` `dg_blade_go` | – | Test |
| `ha_split` | Abgleich | klingt: `dg_call` `fg_draw` | – | Test |
| `ha_feint` | Abgleich | klingt: `swing_light` | – | Test |
| `ha_swap` | Abgleich | klingt: `dg_magic` `fg_draw` `dg_blade_go` | – | Test |
| `ot_keys` | Abgleich | klingt: `dg_blade` `dg_blade_go` `hu_keys` | – | Test |
| `ot_ladle` | Abgleich | klingt: `dg_red` `dg_red_go` | – | Test |
| `ot_belly` | Abgleich | klingt: `at_leap_up` | – | Test |
| `ot_stores` | Abgleich | klingt: `sp_throw` | – | Test |
| `ot_tumble` | Abgleich | klingt: `dg_charge` `dg_red_go` `hs_skid` | – | Test |
| `ot_dress` | Abgleich | klingt: `cloak_land` | – | Test |
| `rk_leash` | Abgleich | klingt: `dg_blade` `dg_blade_go` | – | Test |
| `rk_three` | Abgleich | klingt: `dg_blade` `dg_blade_go` | – | Test |
| `rk_whistle` | Abgleich | klingt: `dg_call` | – | Test |
| `rk_fetch` | Abgleich | klingt: `dg_call` `en_beast_attack` | – | Test |
| `rk_snare` | Abgleich | klingt: `dg_pull` `dg_blade_go` | – | Test |
| `rk_run` | Abgleich | klingt: `dg_charge` `dg_blade_go` `ab_hs_charge` | – | Test |
| `tj_mallet` | Abgleich | klingt: `dg_blade` `dg_blade_go` `swing_big` | – | Test |
| `tj_belly` | Abgleich | klingt: `dg_charge` `dg_blade_go` `swing_big` | – | Test |
| `tj_roll` | Abgleich | klingt: `so_drum` | – | Test |
| `tj_throw` | Abgleich | klingt: `dg_shot` `dg_blade_go` `swing_big` | – | Test |
| `tj_march` | Abgleich | klingt: `so_drum` | – | Test |
| `im_pole` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | Test |
| `im_sweep` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | Test |
| `im_anchor` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` | – | Test |
| `im_haul` | Abgleich | klingt: `dg_pull` `do_breath` `dg_blade_go` | – | Test |
| `im_glide` | Abgleich | klingt: `dg_charge` `do_breath` `dg_red_go` `hs_skid` | – | Test |
| `im_tide` | Abgleich | klingt: `do_breath` `flood_burst` | – | Test |
| `ka_chain` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `mb_chain_hit` | – | Test |
| `ka_thrust` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `mb_chain_hit` | – | Test |
| `ka_grab` | Abgleich | klingt: `dg_pull` `fg_draw` `dg_blade_go` `mb_hook_throw` | – | Test |
| `ka_stomp` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` | – | Test |
| `ka_call` | Abgleich | klingt: `dg_call` `fg_draw` | – | Test |
| `ka_jar` | Abgleich | klingt: `dg_beam` `fg_draw` `dg_red_go` | – | Test |
| `ka_drops` | Abgleich | klingt: `fg_draw` | – | Test |
| `ka_links` | Abgleich | klingt: `fg_draw` `mb_chain_hit` | – | Test |
| `lk_hook` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | Test |
| `lk_slam` | Abgleich | klingt: `dg_red` `do_breath` `dg_red_go` | – | Test |
| `lk_rays` | Abgleich | klingt: `do_breath` `do_mirror_on` | – | Test |
| `lk_discs` | Abgleich | klingt: `dg_shot` `do_breath` `dg_blade_go` `swing_big` | – | Test |
| `lk_spots` | Abgleich | klingt: `do_breath` `do_mirror_on` | – | Test |
| `lk_moths` | Abgleich | klingt: `dg_call` `do_breath` | – | Test |
| `lk_turn` | Abgleich | klingt: `dg_beam` `do_breath` `dg_red_go` | – | Test |
| `lk_dawn` | Abgleich | klingt: `do_drown_up` | – | Test |
| `fr_swing` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | Test |
| `fr_drop` | Abgleich | klingt: `dg_red` `do_breath` `dg_red_go` `slam` | – | Test |
| `fr_rings` | Abgleich | klingt: `do_breath` | – | Test |
| `fr_notes` | Abgleich | klingt: `dg_magic` `do_breath` `dg_blade_go` `sea_bell` | – | Test |
| `fr_toll` | Abgleich | klingt: `do_breath` | – | Test |
| `fr_echo` | Abgleich | klingt: `do_breath` | – | Test |
| `wb_chop` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `swing_big` | – | Test |
| `wb_split` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` `slam` | – | Test |
| `wb_ram` | Abgleich | klingt: `dg_charge` `at_lift` `dg_red_go` `ab_hs_charge` | – | Test |
| `wb_hail` | Abgleich | klingt: `dg_shot` `at_lift` `dg_red_go` | – | Test |
| `wb_masts` | Abgleich | klingt: `at_lift` `wall_crash` | – | Test |
| `wb_crew` | Abgleich | klingt: `dg_call` `at_lift` `hs_call2` | – | Test |
| `hp_lances` | Abgleich | klingt: `mb_priest_attack` `dg_magic` `dg_blade_go` `do_tear` | – | Test |
| `hp_staff` | Abgleich | klingt: `mb_priest_attack` `dg_blade` `dg_blade_go` `do_whip` | – | Test |
| `hp_basins` | Abgleich | klingt: `mb_priest_attack` `do_gurgle` | – | Test |
| `hp_surge` | Abgleich | klingt: `mb_priest_attack` `do_gurgle` `slam` | – | Test |
| `hp_tide` | Abgleich | klingt: `mb_priest_attack` `do_wave_go` | – | Test |
| `hp_guard` | Abgleich | klingt: `mb_priest_attack` `dg_call` `do_drown_up` | – | Test |
| `cs_hammer` | Abgleich | klingt: `mb_smith_attack` `dg_red` `dg_red_go` `boss_ash_tyrant_hammer` | – | Test |
| `cs_hammer2` | Abgleich | klingt: `mb_smith_attack` `dg_red` `dg_red_go` `boss_ash_tyrant_hammer` | – | Test |
| `cs_back` | Abgleich | klingt: `mb_smith_attack` `dg_blade` `dg_blade_go` `swing_big` | – | Test |
| `cs_hook` | Abgleich | klingt: `mb_smith_attack` `dg_pull` `dg_blade_go` `mb_hook_throw` | – | Test |
| `cs_lay` | Abgleich | klingt: `mb_smith_attack` `chain_break` | – | Test |
| `cs_mend` | Abgleich | klingt: `dg_call` `forge_hammer` `foe_heal` | – | Test |
| `cm_lash` | Abgleich | klingt: `mb_master_attack` `dg_blade` `dg_blade_go` `swing_big` `mb_chain_hit` | – | Test |
| `cm_whirl` | Abgleich | klingt: `mb_master_attack` `dg_blade` `dg_blade_go` `swing_big` `mb_chain_hit` | – | Test |
| `cm_shackle` | Abgleich | klingt: `mb_master_attack` `sp_throw` | – | Test |
| `cm_cage` | Abgleich | klingt: `mb_master_attack` `gate_portcullis_close` | – | Test |
| `cm_clock` | Abgleich | klingt: `mb_master_attack` `chain_break` | – | Test |
| `cm_rain` | Abgleich | klingt: `mb_master_attack` `chain_break` `slam` | – | Test |
| `cg_strike` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `cg_bash` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `cg_crush` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `cg_challenge` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `cg_ward` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `ca_bolt` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `ca_frost` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `ca_fire` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `ca_chain` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `ca_rift` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `ch_arrow` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `ch_mark` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `ch_pierce` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `ch_trap` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `ch_venom` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `he_bolt` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `he_heal` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `he_shield` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `he_bless` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `he_bind` | Abgleich | klingt: `cs_guardian` `swing_big` | – | Test |
| `fg_cleave` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `fg_cut` | – | Test |
| `fg_backswing` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `fg_cut` | – | Test |
| `fg_overhead` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `fg_ring` | – | Test |
| `fg_wave` | Abgleich | klingt: `fg_draw` `ab_fg_wave` | – | Test |
| `fg_shadowrush` | Abgleich | klingt: `dg_charge` `fg_draw` `dg_blade_go` `fg_rush` | – | Test |
| `fg_fade` | Abgleich | klingt: `fg_fade_out` | – | Test |
| `fg_pools` | Abgleich | klingt: `fg_draw` | – | Test |
| `fg_rings` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `fg_ring` | – | Test |
| `fg_crescent` | Abgleich | klingt: `dg_magic` `fg_draw` `dg_blade_go` `fg_cut` | – | Test |
| `fg_judgement` | Abgleich | klingt: `fg_ring` `fg_judge_loop` | – | Test |
| `do_tears` | Abgleich | klingt: `dg_magic` `do_breath` `dg_blade_go` | – | Test |
| `do_lash` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `do_whip` | – | Test |
| `do_geysers` | Abgleich | klingt: `do_breath` | – | Test |
| `do_tide` | Abgleich | klingt: `do_breath` | – | Test |
| `do_crosstide` | Abgleich | klingt: `do_breath` | – | Test |
| `do_undertow` | Abgleich | klingt: `dg_pull` `do_breath` `dg_red_go` `flood_burst` | – | Test |
| `do_fade` | Abgleich | klingt: `do_fade_out` | – | Test |
| `do_mirrors` | Abgleich | klingt: `do_breath` `do_mirror_on` | – | Test |
| `do_drown` | Abgleich | klingt: `do_drown_up` | – | Test |
| `do_gaze` | Abgleich | klingt: `dg_beam` `do_breath` `dg_red_go` | – | Test |
| `do_echo` | Abgleich | klingt: `dg_magic` | – | Test |
| `hv_sweep` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `hv_push` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `hv_plow` | Abgleich | klingt: `dg_charge` `fg_draw` `dg_red_go` `ab_hs_charge` | – | Test |
| `hv_slam` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `slam` | – | Test |
| `hv_load` | Abgleich | klingt: `fg_draw` `swing_big` | – | Test |
| `hv_avalanche` | Abgleich | klingt: `fg_draw` `slam` | – | Test |
| `wz_bell` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `un_chime` | – | Test |
| `wz_staff` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `wz_shout` | Abgleich | klingt: `dg_magic` `dg_blade_go` `un_chime` | – | Test |
| `wz_toll` | Abgleich | klingt: `fg_draw` `un_chime` | – | Test |
| `wz_plaster` | Abgleich | klingt: `fg_draw` `slam` | – | Test |
| `wz_gather` | Abgleich | klingt: `dg_call` `foe_summon` | – | Test |
| `wz_proclaim` | Abgleich | klingt: `un_chime` | – | Test |
| `bo_jab` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `bo_swing` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `bo_harpoon` | Abgleich | klingt: `dg_shot` `fg_draw` `dg_blade_go` | – | Test |
| `bo_stomp` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `slam` | – | Test |
| `bo_rush` | Abgleich | klingt: `dg_charge` `fg_draw` `dg_red_go` `ab_hs_charge` | – | Test |
| `bo_net` | Abgleich | klingt: `fg_draw` `swing_big` | – | Test |
| `sg_lash` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `swing_big` | – | Test |
| `sg_whirl` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `swing_big` | – | Test |
| `sg_crack` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` `slam` | – | Test |
| `sg_drive` | Abgleich | klingt: `dg_charge` `at_lift` `dg_red_go` `ab_hs_charge` | – | Test |
| `sg_beat` | Abgleich | klingt: `at_lift` | – | Test |
| `sg_links` | Abgleich | klingt: `at_lift` `at_blow` | – | Test |
| `kw_poke` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `swing_big` | – | Test |
| `kw_rake` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `swing_big` | – | Test |
| `kw_kettle` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` `at_blow` | – | Test |
| `kw_embers` | Abgleich | klingt: `at_lift` `at_spark` | – | Test |
| `kw_haul` | Abgleich | klingt: `dg_charge` `at_lift` `dg_red_go` `ab_hs_charge` | – | Test |
| `kw_stoke` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` `at_blow` | – | Test |
| `ul_jab` | Abgleich | klingt: `dg_blade` `hs_gore_w` `dg_blade_go` `swing_big` | – | Test |
| `ul_sweep` | Abgleich | klingt: `dg_blade` `hs_gore_w` `dg_blade_go` `swing_big` | – | Test |
| `ul_snare` | Abgleich | klingt: `dg_pull` `hs_gore_w` `dg_blade_go` `swing_big` | – | Test |
| `ul_traps` | Abgleich | klingt: `hs_gore_w` `swing_big` | – | Test |
| `ul_pounce` | Abgleich | klingt: `hs_hoof_w` `hs_leap` | – | Test |
| `ul_back` | Abgleich | klingt: `hs_leap` | – | Test |
| `to_swing` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `to_shove` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `to_slam` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `slam` | – | Test |
| `to_charge` | Abgleich | klingt: `dg_charge` `fg_draw` `dg_red_go` `ab_hs_charge` | – | Test |
| `to_weights` | Abgleich | klingt: `fg_draw` | – | Test |
| `to_toll` | Abgleich | klingt: `dg_call` `fg_draw` `swing_big` | – | Test |
| `gl_pole` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `gl_wave` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` | – | Test |
| `gl_plant` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `slam` | – | Test |
| `gl_sabre` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_light` | – | Test |
| `gl_pennant` | Abgleich | klingt: `fg_draw` | – | Test |
| `gl_vault` | Abgleich | klingt: `fg_draw` `at_leap_up` | – | Test |
| `bd_bash` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `swing_big` | – | Test |
| `bd_gate` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` | – | Test |
| `bd_ram` | Abgleich | klingt: `dg_charge` `at_lift` `dg_red_go` `ab_hs_charge` | – | Test |
| `bd_shove` | Abgleich | klingt: `dg_charge` `at_lift` `dg_red_go` `ab_hs_charge` | – | Test |
| `bd_swing` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` | – | Test |
| `bd_planks` | Abgleich | klingt: `dg_shot` `at_lift` `dg_blade_go` `swing_big` | – | Test |
| `vt_scalpel` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_light` | – | Test |
| `vt_saw` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `swing_big` | – | Test |
| `vt_syringe` | Abgleich | klingt: `dg_shot` `fg_draw` `dg_blade_go` | – | Test |
| `vt_ether` | Abgleich | klingt: `fg_draw` | – | Test |
| `vt_flasks` | Abgleich | klingt: `dg_call` `fg_draw` | – | Test |
| `vt_step` | Abgleich | klingt: `foe_blink` | – | Test |
| `wk_swing` | Abgleich | klingt: `dg_blade` `do_gasp` `dg_blade_go` `swing_big` | – | Test |
| `wk_strike` | Abgleich | klingt: `dg_red` `do_gasp` `dg_red_go` | – | Test |
| `wk_throw` | Abgleich | klingt: `dg_shot` `do_gasp` `dg_blade_go` `foe_heave` | – | Test |
| `wk_dash` | Abgleich | klingt: `dg_charge` `do_gasp` `dg_blade_go` `ab_hs_charge` | – | Test |
| `wk_lanes` | Abgleich | klingt: `do_gasp` | – | Test |
| `wk_tug` | Abgleich | klingt: `dg_pull` `do_gasp` `dg_blade_go` | – | Test |
| `ar_slam` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` | – | Test |
| `ar_sweep` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `swing_big` | – | Test |
| `ar_rings` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` | – | Test |
| `ar_whirl` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `mb_chain_hit` | – | Test |
| `ar_ingots` | Abgleich | klingt: `at_lift` `foe_heave` | – | Test |
| `ar_tug` | Abgleich | klingt: `dg_pull` `dg_blade_go` | – | Test |
| `nm_hook` | Abgleich | klingt: `dg_blade` `dg_blade_go` `swing_big` | – | Test |
| `nm_swing` | Abgleich | klingt: `dg_blade` `dg_blade_go` `swing_big` | – | Test |
| `nm_net` | Abgleich | klingt: `swing_light` | – | Test |
| `nm_drag` | Abgleich | klingt: `dg_charge` `dg_red_go` `hs_skid` | – | Test |
| `nm_rows` | Abgleich | klingt: `mb_chain_hit` | – | Test |
| `fc_saber` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_light` | – | Test |
| `fc_lunge` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `fc_salvo` | Abgleich | klingt: `fg_draw` | – | Test |
| `fc_board` | Abgleich | klingt: `fg_draw` | – | Test |
| `fc_tilt` | Abgleich | klingt: `fg_draw` | – | Test |
| `fc_crew` | Abgleich | klingt: `dg_call` `fg_draw` `hs_call2` | – | Test |
| `fc_fogstep` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `swing_big` | – | Test |
| `me_sweep` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | Test |
| `me_flap` | Abgleich | klingt: `dg_blade` `do_breath` `dg_red_go` | – | Test |
| `me_shuttle` | Abgleich | klingt: `dg_shot` `do_breath` `dg_blade_go` `foe_heave` | – | Test |
| `me_lanes` | Abgleich | klingt: `do_breath` `sp_throw` | – | Test |
| `me_threads` | Abgleich | klingt: `do_breath` | – | Test |
| `me_shroud` | Abgleich | klingt: `do_breath` `sp_throw` | – | Test |
| `me_mend` | Abgleich | klingt: `dg_call` `do_breath` | – | Test |
| `me_call` | Abgleich | klingt: `dg_call` `do_breath` `do_mirror_on` | – | Test |
| `al_sweep` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `al_thrust` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `al_slam` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` | – | Test |
| `al_wax` | Abgleich | klingt: `fg_draw` | – | Test |
| `al_rows` | Abgleich | klingt: `fg_draw` | – | Test |
| `al_close` | Abgleich | klingt: `dg_call` `fg_draw` | – | Test |
| `al_curfew` | Abgleich | klingt: `dg_call` `fg_draw` `mo_bell` | – | Test |
| `al_staff` | Abgleich | klingt: `dg_call` `fg_draw` `mo_bell` | – | Test |
| `al_keys` | Abgleich | klingt: `fg_draw` | – | Test |
| `al_curtain` | Abgleich | klingt: `dg_pull` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `al_blind` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | Test |
| `al_grief` | Abgleich | klingt: `dg_ground` `fg_draw` `dg_red_go` | – | Test |
| `rh_thrust` | Abgleich | klingt: `mb_raven_attack` `dg_blade` `dg_blade_go` `swing_big` | – | Test |
| `rh_hook` | Abgleich | klingt: `mb_raven_attack` `dg_blade` `dg_blade_go` `swing_big` | – | Test |
| `rh_rush` | Abgleich | klingt: `mb_raven_attack` `dg_charge` `dg_red_go` `swing_big` | – | Test |
| `rh_snares` | Abgleich | klingt: `mb_raven_attack` `sp_throw` `hit_metal` | – | Test |
| `rh_ravens` | Abgleich | klingt: `mb_raven_attack` `sig_ravens` `sp_throw` | – | Test |
| `rh_flock` | Abgleich | klingt: `mb_raven_attack` `sig_ravens` | – | Test |
| `wc_thrust` | Abgleich | klingt: `mb_captain_attack` `dg_blade` `dg_blade_go` `swing_big` | – | Test |
| `wc_bash` | Abgleich | klingt: `mb_captain_attack` `dg_blade` `dg_blade_go` `guard_hit` | – | Test |
| `wc_plant` | Abgleich | klingt: `mb_captain_attack` `dg_red` `dg_red_go` `swing_big` | – | Test |
| `wc_salvo` | Abgleich | klingt: `mb_captain_attack` `bow` | – | Test |
| `wc_hunt` | Abgleich | klingt: `mb_captain_attack` `bow` | – | Test |
| `wc_call` | Abgleich | klingt: `mb_captain_attack` `dg_call` `gate_portcullis_open` | – | Test |

### Zustand an mir
34 Einträge: 25 klingen, 9 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `burn` | Abgleich | klingt: `imp_fire` | – | Test |
| `chill` | Abgleich | klingt: `imp_ice` | – | Test |
| `freeze` | Abgleich | klingt: `st_freeze` | – | Test |
| `shock` | Abgleich | klingt: `imp_lightning` | – | Test |
| `wet` | Abgleich | klingt: `step_water` | – | Test |
| `weaken` | Abgleich | still: bewusst still (docs/SOUNDDESIGN.md, 2.5) | – | Test |
| `mark` | Abgleich | klingt: `st_curse` | – | Test |
| `poison` | Abgleich | klingt: `imp_poison` | – | Test |
| `bleed` | Abgleich | klingt: `bd_light` | – | Test |
| `stun` | Abgleich | klingt: `st_stun` | – | Test |
| `root` | Abgleich | klingt: `st_root` | – | Test |
| `slow` | Abgleich | still: bewusst still (docs/SOUNDDESIGN.md, 2.5) | – | Test |
| `silence` | Abgleich | klingt: `st_silence` | – | Test |
| `vulnerable` | Abgleich | klingt: `st_curse` | – | Test |
| `soulbind` | Abgleich | klingt: `imp_soul` | – | Test |
| `taunt` | Abgleich | still: bewusst still (docs/SOUNDDESIGN.md, 2.5) | – | Test |
| `curse` | Abgleich | klingt: `st_curse` | – | Test |
| `invisible` | Abgleich | klingt: `dodge` | – | Test |
| `invulnerable` | Abgleich | still: bewusst still (docs/SOUNDDESIGN.md, 2.5) | – | Test |
| `haste` | Abgleich | klingt: `swing_light` | – | Test |
| `regen` | Abgleich | still: bewusst still (docs/SOUNDDESIGN.md, 2.5) | – | Test |
| `fortify` | Abgleich | klingt: `st_boon` | – | Test |
| `loud` | Abgleich | still: zeigt nur an, was man ohnehin hört: die eigenen Schritte und Hiebe | – | Test |
| `cold` | Abgleich | klingt: `imp_ice` | – | Test |
| `warm` | Abgleich | klingt: `campfire_rest` | – | Test |
| `breathless` | Abgleich | klingt: `no_stamina` | – | Test |
| `heat` | Abgleich | klingt: `imp_fire` | – | Test |
| `dazzled` | Abgleich | klingt: `imp_arcane` | – | Test |
| `aboard` | Abgleich | still: an Bord klingen Riemen und Wellen (sea.ts, Rowing) | – | Test |
| `daylit` | Abgleich | klingt: `campfire_rest` | – | Test |
| `sunstruck` | Abgleich | still: das Bild zeigt es: Licht am Boden, gesenkte Haltung, dunkler Saum | – | Test |
| `shaded` | Abgleich | still: das Bild zeigt es: Licht am Boden, gesenkte Haltung, dunkler Saum | – | Test |
| `empower` | Abgleich | klingt: `st_boon` | – | Test |
| `enrage` | Abgleich | klingt: `st_boon` | – | Test |

### Zustand am Gegner
34 Einträge: 6 klingen, 28 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `burn` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `chill` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `freeze` | Abgleich | klingt: `st_freeze` | – | Test |
| `shock` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `wet` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `weaken` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `mark` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `poison` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `bleed` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `stun` | Abgleich | klingt: `st_stun` | – | Test |
| `root` | Abgleich | klingt: `st_root` | – | Test |
| `slow` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `silence` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `vulnerable` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `soulbind` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `taunt` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `curse` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `invisible` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `invulnerable` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `haste` | Abgleich | klingt: `el_frenzy` | – | Test |
| `regen` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `fortify` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | Test |
| `loud` | Abgleich | still: der Held selbst hört den Zustand, am Gegner zeigt ihn das Bild | – | Test |
| `cold` | Abgleich | still: der Held selbst hört den Zustand, am Gegner zeigt ihn das Bild | – | Test |
| `warm` | Abgleich | still: der Held selbst hört den Zustand, am Gegner zeigt ihn das Bild | – | Test |
| `breathless` | Abgleich | still: der Held selbst hört den Zustand, am Gegner zeigt ihn das Bild | – | Test |
| `heat` | Abgleich | still: der Held selbst hört den Zustand, am Gegner zeigt ihn das Bild | – | Test |
| `dazzled` | Abgleich | still: der Held selbst hört den Zustand, am Gegner zeigt ihn das Bild | – | Test |
| `aboard` | Abgleich | still: an Bord klingen Riemen und Wellen (sea.ts, Rowing) | – | Test |
| `daylit` | Abgleich | still: das Bild zeigt es: Licht am Boden, gesenkte Haltung, dunkler Saum | – | Test |
| `sunstruck` | Abgleich | still: das Bild zeigt es: Licht am Boden, gesenkte Haltung, dunkler Saum | – | Test |
| `shaded` | Abgleich | still: das Bild zeigt es: Licht am Boden, gesenkte Haltung, dunkler Saum | – | Test |
| `empower` | Abgleich | klingt: `el_frenzy` | – | Test |
| `enrage` | Abgleich | klingt: `el_frenzy` | – | Test |

### Zusammenspiel
15 Einträge: 15 klingen, 0 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `shatter` | Abgleich | klingt: `sy_core` `imp_ice` | – | Test |
| `shadowburn` | Abgleich | klingt: `sy_core` `imp_fire` `imp_dark` | – | Test |
| `charged_bulwark` | Abgleich | klingt: `sy_core` `imp_arcane` | – | Test |
| `collapse` | Abgleich | klingt: `sy_core` `imp_arcane` | – | Test |
| `soulstorm` | Abgleich | klingt: `sy_core` `imp_lightning` `imp_soul` | – | Test |
| `thunderstorm` | Abgleich | klingt: `sy_core` `imp_lightning` `imp_ice` | – | Test |
| `toxic_blast` | Abgleich | klingt: `sy_core` `imp_fire` `imp_poison` | – | Test |
| `steam_burst` | Abgleich | klingt: `sy_core` `steam_hiss` `imp_ice` | – | Test |
| `overload` | Abgleich | klingt: `sy_core` `imp_arcane` `imp_lightning` | – | Test |
| `blood_rite` | Abgleich | klingt: `sy_core` `imp_soul` | – | Test |
| `soul_harvest` | Abgleich | klingt: `sy_core` `imp_soul` `imp_dark` | – | Test |
| `landslide` | Abgleich | klingt: `sy_core` | – | Test |
| `pincer` | Abgleich | klingt: `sy_core` | – | Test |
| `firestorm` | Abgleich | klingt: `sy_core` `imp_fire` | – | Test |
| `mist_reaping` | Abgleich | klingt: `sy_core` `imp_dark` | – | Test |

### Gegenstand der Welt
44 Einträge: 12 klingen, 32 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `harbor` | Abgleich | still: öffnet ein Fenster, das selbst klingt | – | Test |
| `beat` | Abgleich | still: klingt über das Ereignis des Ablaufs: crank_turn, rune_on, wall_crumble, ignition | – | Test |
| `boat` | Abgleich | klingt: `lever` | – | Test |
| `landing` | Abgleich | still: klingt über sein eigenes Ereignis: salvage; das Boot klingt beim Ablegen und Anlegen | – | Test |
| `signal_fire` | Abgleich | klingt: `campfire_rest` | – | Test |
| `flotsam` | Abgleich | still: klingt über sein eigenes Ereignis: salvage; das Boot klingt beim Ablegen und Anlegen | – | Test |
| `convoy` | Abgleich | still: klingt über seine eigenen Ereignisse: boat_push beim Anhängen, boat_hit beim Losreißen, boat_lands im Hafen | – | Test |
| `chest` | Abgleich | klingt: `chest_t3` `chest` | – | Test |
| `exit_portal` | Abgleich | klingt: `portal_build` `portal` | – | Test |
| `lever` | Abgleich | klingt: `lever` | – | Test |
| `lore` | Abgleich | klingt: `lore_read` | – | Test |
| `sealed_gate` | Abgleich | klingt: `lore_read` | – | Test |
| `shrine` | Abgleich | still: klingt über sein eigenes Ereignis: shrine | – | Test |
| `cursed_shrine` | Abgleich | still: klingt über sein eigenes Ereignis: curse_bind | – | Test |
| `blood_altar` | Abgleich | still: klingt über sein eigenes Ereignis: blood_rite | – | Test |
| `path_altar` | Abgleich | still: klingt über sein eigenes Ereignis: ui_open_* | – | Test |
| `lost_soul` | Abgleich | still: klingt über sein eigenes Ereignis: soul_release | – | Test |
| `merchant` | Abgleich | still: klingt über sein eigenes Ereignis: trade und Begrüßung | – | Test |
| `event` | Abgleich | still: klingt über sein eigenes Ereignis: je Ereignis ein eigenes fx | – | Test |
| `resource` | Abgleich | still: klingt über sein eigenes Ereignis: harvest_* | – | Test |
| `campfire` | Abgleich | still: klingt über sein eigenes Ereignis: campfire_rest | – | Test |
| `secret_wall` | Abgleich | still: klingt über sein eigenes Ereignis: wall_crumble | – | Test |
| `rune_plate` | Abgleich | still: klingt über sein eigenes Ereignis: rune_on | – | Test |
| `npc` | Abgleich | still: klingt über sein eigenes Ereignis: Laut der Person | – | Test |
| `building` | Abgleich | still: klingt über sein eigenes Ereignis: ui_open_* | – | Test |
| `breakable` | Abgleich | still: klingt über sein eigenes Ereignis: break_* | – | Test |
| `firebowl` | Abgleich | still: klingt über sein eigenes Ereignis: bowl_lit und fire_out | – | Test |
| `crank` | Abgleich | klingt: `lever` | – | Test |
| `stand_mirror` | Abgleich | still: klingt über sein eigenes Ereignis: mirror_turn, stone_crack und stone_break | – | Test |
| `wind_stone` | Abgleich | still: klingt über sein eigenes Ereignis: mirror_turn, stone_crack und stone_break | – | Test |
| `sun_cloth` | Abgleich | still: klingt über sein eigenes Ereignis: cloth_torn, shutter_open, cover_closed | – | Test |
| `sun_shutter` | Abgleich | still: klingt über sein eigenes Ereignis: cloth_torn, shutter_open, cover_closed | – | Test |
| `chime` | Abgleich | still: klingt über sein eigenes Ereignis: chime_ring | – | Test |
| `tunnel` | Abgleich | still: danach lädt das nächste Gebiet mit eigenem Klang | – | Test |
| `ice_door` | Abgleich | still: klingt über sein eigenes Ereignis: ice_break und thaw | – | Test |
| `quest` | Abgleich | still: klingt über sein eigenes Ereignis: shrine_bless, cleanse, chain_break, seal_break | – | Test |
| `hunt_board` | Abgleich | still: klingt über sein eigenes Ereignis: ui_open_* | – | Test |
| `hunt_track` | Abgleich | klingt: `lore_read` | – | Test |
| `hunt_camp` | Abgleich | still: das Zelt steht nur da; was dort liegt, klingt als hunt_find und track_read | – | Test |
| `hunt_find` | Abgleich | klingt: `item` | – | Test |
| `hold_ring` | Abgleich | still: Zug der Kette: Rasseln und Ruck klingen als Effekt (chain_rattle, chain_yank); der Ring leuchtet nur | – | Test |
| `chain_bolt` | Abgleich | klingt: `lever` | – | Test |
| `cat` | Abgleich | still: Kuschel und Gizmo haben eigene Aufnahmen und klingen über cats.ts und film.ts, nicht als Gegenstand | – | Test |
| `keepsake` | Abgleich | klingt: `lore_read` | – | Test |

### Tor
7 Einträge: 6 klingen, 1 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `thorns` | Abgleich | klingt: `gate_thorns_open` `gate_thorns_close` | – | Test |
| `portcullis` | Abgleich | klingt: `gate_portcullis_open` `gate_portcullis_close` | – | Test |
| `veil` | Abgleich | klingt: `gate_veil_open` `gate_veil_close` | – | Test |
| `fire` | Abgleich | klingt: `gate_fire_open` `gate_fire_close` | – | Test |
| `hidden` | Abgleich | still: meldet sich als wall_crumble | – | Test |
| `trunk` | Abgleich | klingt: `gate_thorns_open` `gate_thorns_close` | – | Test |
| `cross` | Abgleich | klingt: `gate_thorns_open` `gate_thorns_close` | – | Test |

### Requisite
14 Einträge: 14 klingen, 0 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `campfire` | Abgleich | klingt: `em_fire` | – | Test |
| `brazier` | Abgleich | klingt: `em_fire` | – | Test |
| `torch` | Abgleich | klingt: `em_fire` | – | Test |
| `candles` | Abgleich | klingt: `em_fire` | – | Test |
| `lantern` | Abgleich | klingt: `em_fire` | – | Test |
| `crystal_blue` | Abgleich | klingt: `em_crystal` | – | Test |
| `crystal_violet` | Abgleich | klingt: `em_crystal` | – | Test |
| `eclipse_shard` | Abgleich | klingt: `em_crystal` | – | Test |
| `rune_stone` | Abgleich | klingt: `em_crystal` | – | Test |
| `obelisk` | Abgleich | klingt: `em_obelisk` | – | Test |
| `monolith` | Abgleich | klingt: `em_obelisk` | – | Test |
| `chain_pillar` | Abgleich | klingt: `em_chain` | – | Test |
| `rift` | Abgleich | klingt: `em_rift` | – | Test |
| `lava_vent` | Abgleich | klingt: `em_vent` | – | Test |

### Augenblick
30 Einträge: 30 klingen, 0 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `Schild eines Gegners entsteht` | Abgleich | klingt: `foe_shield_on` | – | Test |
| `Schild eines Gegners zerspringt` | Abgleich | klingt: `el_shield_pop` | – | Test |
| `Portal zur Heimkehr baut sich auf` | Abgleich | klingt: `portal_build` | – | Test |
| `Spiegelbilder stehen da` | Abgleich | klingt: `do_image_loop` `do_weep` | – | Test |
| `Herz schwebt` | Abgleich | klingt: `eh_hover_loop` `arena_eh` | – | Test |
| `Elite kommt in Sicht` | Abgleich | klingt: `elite_mark` | – | Test |
| `raven_hunter: Auftritt` | Abgleich | klingt: `sig_ravens` `mb_raven_intro` | – | Test |
| `raven_hunter: Wendung` | Abgleich | klingt: `sig_ravens` `foe_blink` `mb_raven_turn` | – | Test |
| `raven_hunter: Fall` | Abgleich | klingt: `elite_death` `sig_ravens` `mb_raven_death` | – | Test |
| `wall_captain: Auftritt` | Abgleich | klingt: `gate_portcullis_close` `guard_hit` `mb_captain_intro` | – | Test |
| `wall_captain: Wendung` | Abgleich | klingt: `guard_break` `bow` `mb_captain_turn` | – | Test |
| `wall_captain: Fall` | Abgleich | klingt: `elite_death` `hit_metal` `mb_captain_death` | – | Test |
| `high_priest: Auftritt` | Abgleich | klingt: `do_drown_up` `mb_priest_intro` | – | Test |
| `high_priest: Wendung` | Abgleich | klingt: `boss_drowned_oracle_geyser` `do_drown_up` `mb_priest_turn` | – | Test |
| `high_priest: Fall` | Abgleich | klingt: `elite_death` `do_drain` `mb_priest_death` | – | Test |
| `chain_smith: Auftritt` | Abgleich | klingt: `forge_hammer` `chain_break` `mb_smith_intro` | – | Test |
| `chain_smith: Wendung` | Abgleich | klingt: `at_white` `forge_hammer` `mb_smith_turn` | – | Test |
| `chain_smith: Fall` | Abgleich | klingt: `elite_death` `chain_break` `mb_smith_death` | – | Test |
| `chain_master: Auftritt` | Abgleich | klingt: `chain_break` `mb_master_intro` | – | Test |
| `chain_master: Wendung` | Abgleich | klingt: `eclipse_blast` `chain_break` `mb_master_turn` | – | Test |
| `chain_master: Fall` | Abgleich | klingt: `elite_death` `chain_break` `mb_master_death` | – | Test |
| `Zweiter Mond geht auf` | Abgleich | klingt: `ar_ring` | – | Test |
| `Jemand betritt die Zuflucht` | Abgleich | klingt: `vi_arrive` | – | Test |
| `Jemand verlässt die Zuflucht` | Abgleich | klingt: `vi_leave` | – | Test |
| `Portal am Ende eines Auftrags` | Abgleich | klingt: `portal_build` | – | Test |
| `Held: wenig Leben` | Abgleich | klingt: `low_hp` | – | Test |
| `Held: Ausdauer leer` | Abgleich | klingt: `no_stamina` | – | Test |
| `Held: Ultimate bereit` | Abgleich | klingt: `ult_ready` | – | Test |
| `Held: am Boden` | Abgleich | klingt: `down_self` `down_loop` | – | Test |
| `Held: Schild gewonnen` | Abgleich | klingt: `sh_gain` | – | Test |

### Auftrag
78 Einträge: 78 klingen, 0 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `light: Teil geschafft` | Abgleich | klingt: `qu_step` | – | Test |
| `light: Spiegel füllt sich` | Abgleich | klingt: `li_ping` | – | Test |
| `light: Spiegel ist voll` | Abgleich | klingt: `campfire_rest` | – | Test |
| `free: Teil geschafft` | Abgleich | klingt: `qu_step` | – | Test |
| `free: Käfig auf` | Abgleich | klingt: `chain_break` | – | Test |
| `pilot: Teil geschafft` | Abgleich | klingt: `qu_step` | – | Test |
| `pilot: Boot angehängt` | Abgleich | klingt: `sea_oar` | – | Test |
| `pilot: Boot reißt sich los` | Abgleich | klingt: `sea_hull` | – | Test |
| `pilot: Boote im Hafen` | Abgleich | klingt: `sea_hull` | – | Test |
| `pilot: Mannschaft versorgt` | Abgleich | klingt: `campfire_rest` | – | Test |
| `bell: Teil geschafft` | Abgleich | klingt: `qu_step` | – | Test |
| `bell: Handglocke nehmen` | Abgleich | klingt: `qu_lift` | – | Test |
| `bell: Handglocke klingt beim Laufen` | Abgleich | klingt: `un_chime` | – | Test |
| `bell: An die Hand genommen` | Abgleich | klingt: `shrine` | – | Test |
| `dawn: Teil geschafft` | Abgleich | klingt: `qu_step` | – | Test |
| `dawn: Tuch fliegt über die Laterne` | Abgleich | klingt: `cloak_land` | – | Test |
| `dawn: Tuch weggerissen` | Abgleich | klingt: `mo_tear` | – | Test |
| `boss: Auftrag erfüllt` | Abgleich | klingt: `seal_break` | – | Test |
| `traces: Teil geschafft` | Abgleich | klingt: `qu_step` | – | Test |
| `traces: Spur gefunden` | Abgleich | klingt: `qu_trace` | – | Test |
| `traces: Licht entzündet` | Abgleich | klingt: `shrine` | – | Test |
| `seals: Teil geschafft` | Abgleich | klingt: `qu_step` | – | Test |
| `seals: Siegel bricht` | Abgleich | klingt: `seal_break` | – | Test |
| `hunt: Teil geschafft` | Abgleich | klingt: `qu_step` | – | Test |
| `hunt: Gejagter entkommt` | Abgleich | klingt: `foe_blink` | – | Test |
| `escort: Teil geschafft` | Abgleich | klingt: `qu_step` | – | Test |
| `escort: Schützling stürzt und ruft` | Abgleich | klingt: `qu_fall` `down_ally` | – | Test |
| `escort: Schützling steht wieder auf` | Abgleich | klingt: `revive` | – | Test |
| `escort: Schützling in Not` | Abgleich | klingt: `maera: hurt` | – | Test |
| `escort: Schützling erleichtert` | Abgleich | klingt: `qu_step` `maera: happy` | – | Test |
| `escort: Schützling geht mit` | Abgleich | klingt: `foot_dirt` | – | Test |
| `hold: Teil geschafft` | Abgleich | klingt: `qu_step` | – | Test |
| `hold: mitnehmen` | Abgleich | klingt: `qu_log` `harvest_wood` | – | Test |
| `hold: entzünden, öffnen` | Abgleich | klingt: `qu_fire_up` `em_fire` | – | Test |
| `hold: steht` | Abgleich | klingt: `em_fire` | – | Test |
| `hold: nachlegen` | Abgleich | klingt: `qu_log` `qu_fire_up` | – | Test |
| `hold: droht auszugehen` | Abgleich | klingt: `qu_fire_up` `steam_hiss` | – | Test |
| `hold: unter Schlägen` | Abgleich | klingt: `imp_fire` | – | Test |
| `hold: fällt aus` | Abgleich | klingt: `qu_fire_out` | – | Test |
| `hold: mitnehmen` | Abgleich | klingt: `harvest_pearl` | – | Test |
| `hold: entzünden, öffnen` | Abgleich | klingt: `portal_build` `em_portal` | – | Test |
| `hold: steht` | Abgleich | klingt: `em_portal` | – | Test |
| `hold: nachlegen` | Abgleich | klingt: `qu_crystal_in` | – | Test |
| `hold: droht auszugehen` | Abgleich | klingt: `portal_build` `rune_fail` | – | Test |
| `hold: unter Schlägen` | Abgleich | klingt: `hit_metal` | – | Test |
| `hold: fällt aus` | Abgleich | klingt: `qu_portal_out` | – | Test |
| `hold: mitnehmen` | Abgleich | klingt: `qu_log` `harvest_wood` | – | Test |
| `hold: entzünden, öffnen` | Abgleich | klingt: `qu_crystal_in` `qu_lock_turn` `em_obelisk` | – | Test |
| `hold: steht` | Abgleich | klingt: `em_obelisk` | – | Test |
| `hold: nachlegen` | Abgleich | klingt: `qu_crystal_in` `qu_fire_up` | – | Test |
| `hold: droht auszugehen` | Abgleich | klingt: `qu_crystal_in` `qu_lock_turn` `rune_fail` | – | Test |
| `hold: unter Schlägen` | Abgleich | klingt: `hit_metal` | – | Test |
| `hold: Tor geht ein Stück auf` | Abgleich | klingt: `qu_lock_turn` | – | Test |
| `hold: fällt aus` | Abgleich | klingt: `rune_fail` `gate_portcullis_close` | – | Test |
| `salvage: Teil geschafft` | Abgleich | klingt: `qu_step` | – | Test |
| `salvage: Last heben` | Abgleich | klingt: `qu_lift` | – | Test |
| `salvage: Last absetzen` | Abgleich | klingt: `qu_drop` | – | Test |
| `salvage: Last auf dem Karren` | Abgleich | klingt: `campfire_rest` | – | Test |
| `salvage: Last tragen` | Abgleich | klingt: `ge_strap` | – | Test |
| `dark: Teil geschafft` | Abgleich | klingt: `qu_step` | – | Test |
| `dark: Riss summt` | Abgleich | klingt: `em_rift` | – | Test |
| `dark: Riss reißt auf` | Abgleich | klingt: `qu_rift_tear` | – | Test |
| `dark: Riss schließt sich` | Abgleich | klingt: `rift_close` | – | Test |
| `dark: Gefahr steigt` | Abgleich | klingt: `eclipse_shift` | – | Test |
| `sled: Teil geschafft` | Abgleich | klingt: `qu_step` | – | Test |
| `sled: Seil nehmen` | Abgleich | klingt: `qu_lift` | – | Test |
| `sled: Schlitten ziehen` | Abgleich | klingt: `ge_strap` | – | Test |
| `sled: Ofen brennt` | Abgleich | klingt: `fr_bowl_on` | – | Test |
| `sled: Ofen geht aus` | Abgleich | klingt: `fr_bowl_off` | – | Test |
| `sled: Sturm zieht auf` | Abgleich | klingt: `fr_storm` | – | Test |
| `sled: Wehe weggeschaufelt` | Abgleich | klingt: `fr_snowfall` | – | Test |
| `door: Teil geschafft` | Abgleich | klingt: `qu_step` | – | Test |
| `door: Ziel erledigt` | Abgleich | klingt: `qu_lift` | – | Test |
| `door: Ziel leuchtet` | Abgleich | klingt: `shrine` | – | Test |
| `captain: Teil geschafft` | Abgleich | klingt: `qu_step` | – | Test |
| `captain: Spur gelesen` | Abgleich | klingt: `lore_read` | – | Test |
| `captain: Hauptmann flieht` | Abgleich | klingt: `hs_leap` | – | Test |
| `captain: Kettenglied` | Abgleich | klingt: `chain_break` | – | Test |

### Oberfläche
65 Einträge: 65 klingen, 0 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `click` | Abgleich | klingt: `ui_tap` | – | Test |
| `hover` | Abgleich | klingt: `hover` | – | Test |
| `open` | Abgleich | klingt: `ui_panel_open` | – | Test |
| `close` | Abgleich | klingt: `ui_panel_close` | – | Test |
| `equip` | Abgleich | klingt: `equip` | – | Test |
| `error` | Abgleich | klingt: `ui_deny` | – | Test |
| `success` | Abgleich | klingt: `ui_confirm` | – | Test |
| `levelup` | Abgleich | klingt: `ui_talent` | – | Test |
| `forge` | Abgleich | klingt: `forge` | – | Test |
| `trade` | Abgleich | klingt: `trade` | – | Test |
| `ui_tab` | Abgleich | klingt: `ui_tab` | – | Test |
| `ui_toggle_on` | Abgleich | klingt: `ui_toggle_on` | – | Test |
| `ui_toggle_off` | Abgleich | klingt: `ui_toggle_off` | – | Test |
| `ui_slide` | Abgleich | klingt: `ui_slide` | – | Test |
| `ui_map_open` | Abgleich | klingt: `ui_map_open` | – | Test |
| `ui_map_close` | Abgleich | klingt: `ui_map_close` | – | Test |
| `ui_open_smithy` | Abgleich | klingt: `ui_open_smithy` | – | Test |
| `ui_open_archive` | Abgleich | klingt: `ui_open_archive` | – | Test |
| `ui_open_sanctuary` | Abgleich | klingt: `ui_open_sanctuary` | – | Test |
| `ui_open_market` | Abgleich | klingt: `ui_open_market` | – | Test |
| `ui_open_training` | Abgleich | klingt: `ui_open_training` | – | Test |
| `ui_open_portal` | Abgleich | klingt: `ui_open_portal` | – | Test |
| `ui_attribute` | Abgleich | klingt: `ui_attribute` | – | Test |
| `ui_ability_learn` | Abgleich | klingt: `ui_ability_learn` | – | Test |
| `ui_vow` | Abgleich | klingt: `ui_vow` | – | Test |
| `ui_enhance` | Abgleich | klingt: `ui_enhance` `ui_temper` | – | Test |
| `ui_reforge` | Abgleich | klingt: `ui_reforge` `ui_temper` | – | Test |
| `ui_craft` | Abgleich | klingt: `ui_craft` `ui_temper` | – | Test |
| `ui_salvage` | Abgleich | klingt: `ui_salvage` | – | Test |
| `ui_coin_pay` | Abgleich | klingt: `ui_coin_pay` | – | Test |
| `ui_potion_slot` | Abgleich | klingt: `ui_potion_slot` | – | Test |
| `ui_dialog_next` | Abgleich | klingt: `ui_dialog_next` | – | Test |
| `ui_join` | Abgleich | klingt: `ui_join` | – | Test |
| `ui_leave` | Abgleich | klingt: `ui_leave` | – | Test |
| `ui_ready` | Abgleich | klingt: `ui_ready` | – | Test |
| `ui_embark` | Abgleich | klingt: `ui_embark` | – | Test |
| `ui_bag_open` | Abgleich | klingt: `ui_bag_open` | – | Test |
| `ui_bag_close` | Abgleich | klingt: `ui_bag_close` | – | Test |
| `ui_pick` | Abgleich | klingt: `ui_pick` | – | Test |
| `ui_wear_blade` | Abgleich | klingt: `ui_wear_blade` | – | Test |
| `ui_wear_shaft` | Abgleich | klingt: `ui_wear_shaft` | – | Test |
| `ui_wear_plate` | Abgleich | klingt: `ui_wear_plate` | – | Test |
| `ui_wear_soft` | Abgleich | klingt: `ui_wear_soft` | – | Test |
| `ui_wear_trinket` | Abgleich | klingt: `ui_wear_trinket` | – | Test |
| `ui_wear_all` | Abgleich | klingt: `ui_wear_all` | – | Test |
| `ui_unwear` | Abgleich | klingt: `ui_unwear` | – | Test |
| `ui_lock` | Abgleich | klingt: `ui_lock` | – | Test |
| `ui_unlock` | Abgleich | klingt: `ui_unlock` | – | Test |
| `build_up` | Abgleich | klingt: `build_up` | – | Test |
| `ui_forge_full` | Abgleich | klingt: `ui_enhance` `ui_temper_full` | – | Test |
| `ui_forge_rare` | Abgleich | klingt: `ui_craft` `ui_temper` `item_rare` | – | Test |
| `ui_forge_epic` | Abgleich | klingt: `ui_craft` `ui_temper` `item_epic` | – | Test |
| `ui_forge_legend` | Abgleich | klingt: `ui_craft` `ui_temper` `legendary` | – | Test |
| `ui_forge_melt` | Abgleich | klingt: `ui_salvage` `steam_hiss` | – | Test |
| `ui_pot_in` | Abgleich | klingt: `ui_pot_in` | – | Test |
| `ui_pot_out` | Abgleich | klingt: `ui_pot_out` | – | Test |
| `ui_map_zoom` | Abgleich | klingt: `ui_map_zoom` | – | Test |
| `ui_map_slip` | Abgleich | klingt: `ui_map_slip` | – | Test |
| `ui_travel` | Abgleich | klingt: `ui_travel` | – | Test |
| `ui_invite` | Abgleich | klingt: `soc_invite` | – | Test |
| `ui_message` | Abgleich | klingt: `soc_message` | – | Test |
| `ui_quick` | Abgleich | klingt: `soc_quick` | – | Test |
| `ui_friend` | Abgleich | klingt: `soc_friend` | – | Test |
| `ui_goal` | Abgleich | klingt: `qu_goal` | – | Test |
| `ui_chapter` | Abgleich | klingt: `qu_chapter` | – | Test |

### Film
154 Einträge: 152 klingen, 2 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `kette 1a` | Abgleich | klingt: `wx_gust` `foot_grass` | – | Test |
| `kette 1b` | Abgleich | still: hier spricht jemand | – | Test |
| `kette 2a` | Abgleich | klingt: `wx_gust` | – | Test |
| `kette 2b` | Abgleich | klingt: `wx_gust` | – | Test |
| `kette 3a` | Abgleich | klingt: `forge_hammer` `em_fire` | – | Test |
| `kette 3a: Ruck bei 0.72 s` | Abgleich | klingt: `forge_hammer` | – | Test |
| `kette 3a: Ruck bei 1.72 s` | Abgleich | klingt: `forge_hammer` | – | Test |
| `kette 3b` | Abgleich | klingt: `forge_hammer` `em_chain` `eclipse_shift` `em_fire` | – | Test |
| `kette 3b: Ruck bei 0.02 s` | Abgleich | klingt: `em_chain` `eclipse_shift` | – | Test |
| `kette 3c` | Abgleich | klingt: `em_chain` `chain_break` | – | Test |
| `kette 3c: Ruck bei 1.5 s` | Abgleich | klingt: `chain_break` | – | Test |
| `kette 3d` | Abgleich | klingt: `em_chain` | – | Test |
| `kette 3d: Ruck bei 1.05 s` | Abgleich | klingt: `em_chain` | – | Test |
| `kette 3d: Ruck bei 2.2 s` | Abgleich | klingt: `em_chain` | – | Test |
| `kette 3e` | Abgleich | klingt: `em_chain` `slam` `chain_break` | – | Test |
| `kette 3e: Ruck bei 0.3 s` | Abgleich | klingt: `em_chain` `slam` `chain_break` | – | Test |
| `kette 4a` | Abgleich | klingt: `eclipse_blast` `mirror_break` `seal_break` | – | Test |
| `kette 4a: Ruck bei 0.05 s` | Abgleich | klingt: `eclipse_blast` `mirror_break` | – | Test |
| `kette 4b` | Abgleich | klingt: `slam` `eclipse_bed` | – | Test |
| `kette 4b: Ruck bei 2.1 s` | Abgleich | klingt: `slam` | – | Test |
| `kette 4b: Ruck bei 3.4 s` | Abgleich | klingt: `slam` | – | Test |
| `kette 4c` | Abgleich | klingt: `wx_gust` `eclipse_bed` | – | Test |
| `kette 5a` | Abgleich | klingt: `wall_crumble` `so_army_rise` `eclipse_bed` | – | Test |
| `kette 5b` | Abgleich | klingt: `so_army_rise` `sig_whisper` `fw_lost` | – | Test |
| `kette 6a` | Abgleich | klingt: `hs_breath` | – | Test |
| `kette 6b` | Abgleich | klingt: `fg_draw` | – | Test |
| `kette 6c` | Abgleich | klingt: `do_breath` | – | Test |
| `kette 6d` | Abgleich | klingt: `at_breath` `slam` | – | Test |
| `kette 6d: Ruck bei 1.75 s` | Abgleich | klingt: `slam` | – | Test |
| `kette 7a` | Abgleich | klingt: `loot_beam` `sig_whisper` `soul_release` | – | Test |
| `kette 7b` | Abgleich | klingt: `soul_release` `wx_rain_stone` | – | Test |
| `kette 8` | Abgleich | klingt: `wx_thunder_far` `fw_lost` `foot_stone` `step_water` `wx_rain_stone` | – | Test |
| `laterne L1` | Abgleich | klingt: `fw_lost` `sig_whisper` `wx_rain_stone` | – | Test |
| `laterne L2` | Abgleich | klingt: `loot_beam` `soul_release` `wx_rain_stone` | – | Test |
| `laterne L2: Ruck bei 0.5 s` | Abgleich | klingt: `loot_beam` | – | Test |
| `laterne L3` | Abgleich | klingt: `loot_beam` `wx_rain_stone` | – | Test |
| `k_woods g1` | Abgleich | klingt: `wx_gust` `loot_beam` `em_fire` | – | Test |
| `k_woods g2` | Abgleich | klingt: `loot_beam` `soul_release` `eclipse_shift` `em_fire` | – | Test |
| `k_woods g2: Ruck bei 1.5 s` | Abgleich | klingt: `soul_release` `eclipse_shift` | – | Test |
| `k_woods g3w` | Abgleich | klingt: `em_fire` | – | Test |
| `k_woods zw` | Abgleich | klingt: `sig_whisper` `loot_beam` `wx_gust` | – | Test |
| `k_valtheris g1` | Abgleich | klingt: `wx_gust` `loot_beam` `em_fire` | – | Test |
| `k_valtheris g2` | Abgleich | klingt: `loot_beam` `soul_release` `eclipse_shift` `em_fire` | – | Test |
| `k_valtheris g2: Ruck bei 1.5 s` | Abgleich | klingt: `soul_release` `eclipse_shift` | – | Test |
| `k_valtheris g3v` | Abgleich | klingt: `fw_lost` `em_fire` | – | Test |
| `k_valtheris zv` | Abgleich | klingt: `do_breath` | – | Test |
| `k_sanctum g1` | Abgleich | klingt: `wx_gust` `loot_beam` `em_fire` | – | Test |
| `k_sanctum g2` | Abgleich | klingt: `loot_beam` `soul_release` `eclipse_shift` `em_fire` | – | Test |
| `k_sanctum g2: Ruck bei 1.5 s` | Abgleich | klingt: `soul_release` `eclipse_shift` | – | Test |
| `k_sanctum g3s` | Abgleich | klingt: `em_fire` | – | Test |
| `k_sanctum zs` | Abgleich | klingt: `at_breath` `slam` | – | Test |
| `k_ashlands g1` | Abgleich | klingt: `wx_gust` `loot_beam` `em_fire` | – | Test |
| `k_ashlands g2` | Abgleich | klingt: `loot_beam` `soul_release` `eclipse_shift` `em_fire` | – | Test |
| `k_ashlands g2: Ruck bei 1.5 s` | Abgleich | klingt: `soul_release` `eclipse_shift` | – | Test |
| `k_ashlands g3a` | Abgleich | klingt: `soul_release` `loot_beam` `em_fire` | – | Test |
| `k_ashlands za` | Abgleich | klingt: `em_chain` `eclipse_shift` `eclipse_bed` | – | Test |
| `k_citadel s1` | Abgleich | klingt: `em_chain` `chain_break` `eclipse_blast` `soul_release` `eclipse_bed` | – | Test |
| `k_citadel s1: Ruck bei 0.6 s` | Abgleich | klingt: `em_chain` | – | Test |
| `k_citadel s1: Ruck bei 2.6 s` | Abgleich | klingt: `chain_break` `eclipse_blast` | – | Test |
| `k_citadel s2` | Abgleich | klingt: `soul_release` | – | Test |
| `k_citadel s3` | Abgleich | klingt: `wx_gust` | – | Test |
| `k_citadel s4` | Abgleich | klingt: `fw_lost` `soul_release` | – | Test |
| `k_citadel s5` | Abgleich | still: hier spricht jemand | – | Test |
| `k_citadel s6` | Abgleich | klingt: `wx_gust` | – | Test |
| `k_citadel s7` | Abgleich | klingt: `wx_gust` | – | Test |
| `f_open s8` | Abgleich | klingt: `wx_gust` | – | Test |
| `f_open p1` | Abgleich | klingt: `wx_gust` `foot_stone` | – | Test |
| `f_open p2` | Abgleich | klingt: `foot_stone` `em_fire` `steam_hiss` `wx_gust` | – | Test |
| `f_open p3` | Abgleich | klingt: `em_fire` `sig_whisper` `wx_gust` | – | Test |
| `f_close p4` | Abgleich | klingt: `wx_gust` `loot_beam` `soul_release` | – | Test |
| `f_close p5` | Abgleich | klingt: `imp_fire` `soul_release` `em_fire` | – | Test |
| `f_close s9` | Abgleich | klingt: `wx_gust` | – | Test |
| `f_sands l1` | Abgleich | klingt: `wx_gust` `lever` `soul_release` | – | Test |
| `f_sands l2` | Abgleich | klingt: `imp_fire` `soul_release` `em_fire` | – | Test |
| `f_sands l3` | Abgleich | klingt: `wx_gust` `loot_beam` | – | Test |
| `u_close u1` | Abgleich | klingt: `lever` `gate_portcullis_open` `loot_beam` `foot_stone` | – | Test |
| `u_close u2` | Abgleich | klingt: `foot_stone` `wx_gust` `soul_release` | – | Test |
| `u_close u3` | Abgleich | klingt: `foot_stone` `soul_release` | – | Test |
| `m_close m1` | Abgleich | klingt: `wx_gust` `loot_beam` | – | Test |
| `m_close m2` | Abgleich | klingt: `soul_release` | – | Test |
| `m_close m3` | Abgleich | klingt: `foot_dirt` `wx_gust` | – | Test |
| `m_close m4` | Abgleich | klingt: `fi_whistle` | – | Test |
| `m_close m5` | Abgleich | klingt: `mt_cloth` `ui_dialog_next` | – | Test |
| `m_close m7` | Abgleich | klingt: `wx_gust` `sc_lightsands_mid` | – | Test |
| `m_close m6` | Abgleich | klingt: `loot_beam` `soul_release` | – | Test |
| `b_ashlands b_ashlands_zimmer` | Abgleich | klingt: `un_door` `foot_wood` `em_fire` | – | Test |
| `b_ashlands b_ashlands_ofen` | Abgleich | klingt: `foot_wood` `un_door` `em_fire` | – | Test |
| `b_ashlands b_ashlands_schlitten` | Abgleich | klingt: `mt_cloth` `foot_wood` `em_fire` | – | Test |
| `b_ashlands b_ashlands_fenster` | Abgleich | klingt: `foot_wood` `em_fire` | – | Test |
| `b_ashlands b_ashlands_land` | Abgleich | klingt: `wx_ember_gust` `wall_crumble` `em_fire` | – | Test |
| `b_ashlands b_ashlands_vorhang` | Abgleich | klingt: `mt_cloth` `em_fire` | – | Test |
| `b_citadel b_citadel_feuer` | Abgleich | klingt: `foot_stone` `ge_scrape` `em_fire` | – | Test |
| `b_citadel b_citadel_schleifstein` | Abgleich | klingt: `ge_scrape` `fg_draw` `em_fire` | – | Test |
| `b_citadel b_citadel_brot` | Abgleich | klingt: `mt_cloth` `ui_wear_soft` `em_fire` | – | Test |
| `b_citadel b_citadel_sonne` | Abgleich | klingt: `wx_gust` `em_fire` | – | Test |
| `b_citadel b_citadel_kuschel` | Abgleich | klingt: `em_fire` `cat_purr_kuschel` | – | Test |
| `b_citadel b_citadel_gizmo` | Abgleich | klingt: `foot_stone` `mt_cloth` `cat_mew_gizmo` `em_fire` | – | Test |
| `b_citadel b_citadel_portal` | Abgleich | klingt: `portal_build` `foot_stone` `portal` `em_portal` | – | Test |
| `b_citadel b_citadel_warten` | Abgleich | klingt: `em_fire` `em_portal` `cat_purr_kuschel` | – | Test |
| `b_valtheris b_valtheris_1` | Abgleich | klingt: `foot_stone` `un_crowd` `bell_tower` `wall_crumble` `em_fire` | – | Test |
| `b_valtheris b_valtheris_2` | Abgleich | klingt: `foot_stone` `em_fire` | – | Test |
| `b_valtheris b_valtheris_3` | Abgleich | klingt: `foot_stone` `gate_portcullis_close` `slam` `knight_step` `fg_slab` `em_fire` | – | Test |
| `b_valtheris b_valtheris_3: Ruck bei 1.3 s` | Abgleich | klingt: `gate_portcullis_close` `slam` `knight_step` `knight_step` `knight_step` `knight_step` | – | Test |
| `b_valtheris b_valtheris_4` | Abgleich | klingt: `knight_step` `gu_oath` `loot_beam` `em_fire` | – | Test |
| `b_valtheris b_valtheris_5` | Abgleich | klingt: `wx_gust` `sig_whisper` `eclipse_shift` `fg_breath` `em_fire` | – | Test |
| `b_woods b_woods_1` | Abgleich | klingt: `hoof_step` `wx_gust` | – | Test |
| `b_woods b_woods_2` | Abgleich | klingt: `hoof_step` `eclipse_shift` `wx_gust` `meteor_impact` `mirror_break` `mb_ravens_dive` `hs_hooves` | – | Test |
| `b_woods b_woods_2: Ruck bei 2.57 s` | Abgleich | klingt: `wx_gust` `meteor_impact` `mirror_break` `mb_ravens_dive` | – | Test |
| `b_woods b_woods_3` | Abgleich | klingt: `foot_grass` `hs_breath` `em_fire` | – | Test |
| `b_woods b_woods_4` | Abgleich | klingt: `foot_grass` `loot_beam` `do_gurgle` `soul_release` `em_fire` | – | Test |
| `b_woods b_woods_5` | Abgleich | klingt: `hs_hurt` `sh_mark` `boss_hollow_stag_roar` `eclipse_blast` `foot_grass` `em_fire` | – | Test |
| `b_woods b_woods_5: Ruck bei 3.05 s` | Abgleich | klingt: `sh_mark` `boss_hollow_stag_roar` `eclipse_blast` | – | Test |
| `h_kater h_kater_1` | Abgleich | klingt: `cat_meow_kuschel` | – | Test |
| `h_kater h_kater_2` | Abgleich | klingt: `cat_meow_kuschel` `ui_coin_pay` `ge_tap` | – | Test |
| `h_kater h_kater_3` | Abgleich | klingt: `ui_dialog_next` `sig_pages` `cat_mew_gizmo` | – | Test |
| `h_kater h_kater_4` | Abgleich | klingt: `mt_cloth` `em_fire` | – | Test |
| `h_kater h_kater_5` | Abgleich | klingt: `mt_cloth` `em_fire` `cat_purr_kuschel` | – | Test |
| `c_close c_close_hammer` | Abgleich | klingt: `ch_anvil_lo` `slam` `ch_anvil_hi` `ch_bolt` | – | Test |
| `c_close c_close_hammer: Ruck bei 0.42 s` | Abgleich | klingt: `ch_anvil_lo` `slam` | – | Test |
| `c_close c_close_link` | Abgleich | klingt: `ch_rattle` `ch_free` `wx_gust` | – | Test |
| `c_close c_close_fall` | Abgleich | klingt: `wx_gust` | – | Test |
| `c_close c_close_field` | Abgleich | klingt: `slam` `ch_anvil_lo` `ch_anvil_hi` `ch_rattle` | – | Test |
| `c_close c_close_field: Ruck bei 0.95 s` | Abgleich | klingt: `slam` `ch_anvil_lo` | – | Test |
| `c_close c_close_sun` | Abgleich | klingt: `loot_beam` | – | Test |
| `c_close c_close_face` | Abgleich | klingt: `loot_beam` `soul_release` | – | Test |
| `c_close c_close_hand` | Abgleich | klingt: `mt_cloth` | – | Test |
| `c_close c_close_end` | Abgleich | klingt: `wx_gust` | – | Test |
| `j_open j_open_nail` | Abgleich | klingt: `ch_bolt` `mt_cloth` | – | Test |
| `j_open j_open_more1` | Abgleich | klingt: `ch_bolt` | – | Test |
| `j_open j_open_more2` | Abgleich | klingt: `ch_bolt` | – | Test |
| `j_open j_open_more3` | Abgleich | klingt: `ch_bolt` | – | Test |
| `j_open j_open_tip` | Abgleich | klingt: `ch_bolt` `chest_creak` `foot_wood` `mt_plate` | – | Test |
| `j_open j_open_tip: Ruck bei 1.95 s` | Abgleich | klingt: `foot_wood` `mt_plate` | – | Test |
| `j_open j_open_hold` | Abgleich | klingt: `potion` | – | Test |
| `j_open j_open_row` | Abgleich | klingt: `wx_gust` | – | Test |
| `j_open j_open_camp` | Abgleich | klingt: `wx_gust` `slam` | – | Test |
| `j_open j_open_gate` | Abgleich | klingt: `slam` | – | Test |
| `j_open j_open_fuse` | Abgleich | klingt: `slam` `dg_fuse` | – | Test |
| `j_open j_open_end` | Abgleich | klingt: `foot_wood` | – | Test |
| `n_close n_close_fire` | Abgleich | klingt: `sea_fire` | – | Test |
| `n_close n_close_wheel` | Abgleich | klingt: `sea_hull` `loot_beam` | – | Test |
| `n_close n_close_boats` | Abgleich | klingt: `loot_beam` `wx_gust` `sea_gull` `sea_oar` | – | Test |
| `n_close n_close_row` | Abgleich | klingt: `sea_oar` | – | Test |
| `n_close n_close_hat` | Abgleich | klingt: `sea_oar` `mt_cloth` `soul_release` | – | Test |
| `n_close n_close_hands` | Abgleich | klingt: `sea_hull` | – | Test |
| `n_close n_close_end` | Abgleich | klingt: `sea_gull` `sea_bell_low` | – | Test |
| `s_joren s_joren_treppe` | Abgleich | klingt: `foot_stone` `step_water` `em_water_edge` | – | Test |
| `s_joren s_joren_unten` | Abgleich | klingt: `foot_stone` `em_water_edge` | – | Test |
| `s_joren s_joren_maera` | Abgleich | klingt: `em_water_edge` | – | Test |
| `s_joren s_joren_platz` | Abgleich | klingt: `foot_stone` `mt_cloth` `sc_lightsands_mid` `em_water_edge` | – | Test |
| `s_joren s_joren_schal` | Abgleich | klingt: `mt_cloth` `em_water_edge` | – | Test |
| `s_joren s_joren_hand` | Abgleich | klingt: `em_water_edge` | – | Test |
| `s_joren s_joren_licht` | Abgleich | klingt: `loot_beam` `soul_release` `em_water_edge` | – | Test |
| `s_joren s_joren_laterne` | Abgleich | klingt: `sc_lightsands_mid` `em_water_edge` | – | Test |

### Wirkung
779 Einträge: 112 klingen, 667 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `g_aura_wrath` | Abgleich | klingt: `ab_wrath_of_oath` `wk_quake` | – | Test |
| `g_thorns` | Abgleich | klingt: `wk_thorns` | – | Test |
| `g_last_stand` | Abgleich | klingt: `revive` | – | Test |
| `g_fury` | Abgleich | klingt: `gu_wrath_wave` | – | Test |
| `g_epicenter` | Abgleich | klingt: `wk_quake` | – | Test |
| `s_prey_crit` | Abgleich | klingt: `co_mark` | – | Test |
| `s_rite` | Abgleich | klingt: `blood_rite` | – | Test |
| `s_leech` | Abgleich | klingt: `heal` | – | Test |
| `s_spread` | Abgleich | klingt: `imp_poison` | – | Test |
| `s_plague` | Abgleich | klingt: `imp_poison` | – | Test |
| `s_kill_step` | Abgleich | klingt: `sh_step` `sh_stab` | – | Test |
| `s_mist_rush` | Abgleich | klingt: `ab_miststep` | – | Test |
| `s_ambush` | Abgleich | klingt: `wk_ready_dark` | – | Test |
| `a_deathfire` | Abgleich | klingt: `wk_ember_leap` | – | Test |
| `a_ignite` | Abgleich | klingt: `imp_fire` | – | Test |
| `a_ice_skin` | Abgleich | klingt: `sh_gain` | – | Test |
| `a_surge` | Abgleich | klingt: `wk_ready_arc` `wk_surge` | – | Test |
| `c_last_breath` | Abgleich | klingt: `wk_choir` | – | Test |
| `c_choir` | Abgleich | klingt: `wk_choir` | – | Test |
| `c_covenant` | Abgleich | klingt: `blood_rite` | – | Test |
| `c_benediction` | Abgleich | klingt: `wk_bless` | – | Test |
| `c_contagion` | Abgleich | klingt: `imp_dark` | – | Test |
| `b_stone_calm` | Abgleich | klingt: `sh_gain` | – | Test |
| `b_frost_trail` | Abgleich | klingt: `zl_frost` | – | Test |
| `b_venom_wake` | Abgleich | klingt: `zl_poison` | – | Test |
| `b_moon_ward` | Abgleich | klingt: `sh_gain` | – | Test |
| `b_storm_tally` | Abgleich | klingt: `imp_lightning` | – | Test |
| `b_bursting_husks` | Abgleich | klingt: `ex_small` | – | Test |
| `b_last_ember` | Abgleich | klingt: `wk_ember_leap` `ex_small` | – | Test |
| `b_iron_answer` | Abgleich | klingt: `wk_quake` `hit_metal` | – | Test |
| `b_unbowed` | Abgleich | klingt: `cs_guardian` `gu_unyielding` `gu_challenge` `sh_gain` | – | Test |
| `b_prism_tear` | Abgleich | klingt: `imp_arcane` | – | Test |
| `b_third_verse` | Abgleich | klingt: `ar_missile` | – | Test |
| `b_soul_tide` | Abgleich | klingt: `sh_gain` | – | Test |
| `lg_fallen_king` | Abgleich | klingt: `wk_quake` | – | Test |
| `lg_thousand_shadows` | Abgleich | klingt: `imp_dark` `wk_shade_leap` | – | Test |
| `lg_eclipse_eye` | Abgleich | klingt: `wk_eye` | – | Test |
| `lg_storm_crown` | Abgleich | klingt: `imp_lightning` | – | Test |
| `lg_mirror_bulwark` | Abgleich | klingt: `wk_mirror_beam` | – | Test |
| `lg_blood_moon` | Abgleich | klingt: `heal` | – | Test |
| `lg_grave_choir` | Abgleich | klingt: `imp_soul` | – | Test |
| `lg_last_watch` | Abgleich | klingt: `revive` | – | Test |
| `lg_hunger` | Abgleich | klingt: `wk_hunger` | – | Test |
| `lg_echo_blade` | Abgleich | klingt: `by_sharp` | – | Test |
| `lg_void_heart` | Abgleich | klingt: `wk_pull_loop` `ar_rift_shut` | – | Test |
| `lg_first_shadow` | Abgleich | klingt: `wk_first_shadow` | – | Test |
| `lg_oak_oath` | Abgleich | klingt: `wk_roots` | – | Test |
| `lg_death_knell` | Abgleich | klingt: `wk_knell` | – | Test |
| `lg_horizon` | Abgleich | klingt: `wk_crescent` | – | Test |
| `lg_living_bark` | Abgleich | klingt: `wk_roots` | – | Test |
| `lg_kings_promise` | Abgleich | klingt: `potion` `gu_challenge` `wk_quake` `sh_gain` | – | Test |
| `lg_needle_thread` | Abgleich | klingt: `sh_stab` | – | Test |
| `lg_last_word` | Abgleich | klingt: `potion` `sh_claimed` | – | Test |
| `lg_venom_ledger` | Abgleich | klingt: `zl_poison` | – | Test |
| `lg_kindled_crown` | Abgleich | klingt: `zl_fire` | – | Test |
| `lg_flood_staff` | Abgleich | klingt: `flood_burst` | – | Test |
| `lg_clockwork` | Abgleich | klingt: `wk_clock` | – | Test |
| `lg_hollow_star` | Abgleich | klingt: `ar_rift_shut` `ar_star_hit` | – | Test |
| `lg_borrowed_hour` | Abgleich | klingt: `wk_clock` | – | Test |
| `lg_ferryman` | Abgleich | klingt: `so_spark` | – | Test |
| `lg_ancestor_drum` | Abgleich | klingt: `so_drum` | – | Test |
| `lg_unwritten_name` | Abgleich | klingt: `wk_names` | – | Test |
| `lg_name_lantern` | Abgleich | klingt: `wk_bless` `heal` | – | Test |
| `lg_flood_crown` | Abgleich | klingt: `flood_burst` | – | Test |
| `lg_open_eye` | Abgleich | klingt: `wk_ready_arc` `wk_eye` | – | Test |
| `lg_pearl_coat` | Abgleich | klingt: `sh_absorb` `harvest_pearl` `heal` | – | Test |
| `lg_oven_heart` | Abgleich | klingt: `imp_fire` | – | Test |
| `lg_juggler` | Abgleich | klingt: `sp_throw` | – | Test |
| `lg_slag_hands` | Abgleich | klingt: `zl_fire` | – | Test |
| `lg_long_march` | Abgleich | klingt: `wk_ready` `dg_ground` `lightning_strike` | – | Test |
| `lg_drowned_train` | Abgleich | klingt: `dg_ground` `imp_ice` `zl_frost` | – | Test |
| `lg_ember_apron` | Abgleich | klingt: `ex_small` `wk_ember_leap` | – | Test |
| `lg_star_steps` | Abgleich | klingt: `ar_blink` `co_mark` | – | Test |
| `lg_gravewalker` | Abgleich | klingt: `heal` | – | Test |
| `lg_frozen_tear` | Abgleich | klingt: `ar_frost_echo` | – | Test |
| `lg_tyrants_chain` | Abgleich | klingt: `chain_break` `imp_fire` | – | Test |
| `lg_wager` | Abgleich | klingt: `dice` `wk_ready` `sh_gain` | – | Test |
| `lg_deep_voice` | Abgleich | klingt: `flood_burst` | – | Test |
| `lg_final_link` | Abgleich | klingt: `chain_break` `wk_ember_leap` | – | Test |
| `lg_black_sun` | Abgleich | klingt: `imp_dark` `bd_low` | – | Test |
| `lg_two_shadows` | Abgleich | klingt: `wk_ready_dark` `wk_bless` | – | Test |
| `lg_snow_shovel` | Abgleich | klingt: `wk_quake` `imp_ice` | – | Test |
| `lg_sledge_runners` | Abgleich | klingt: `zl_frost` | – | Test |
| `lg_lullaby` | Abgleich | klingt: `wk_clock` `wk_bless` `ar_frost_echo` `sh_gain` | – | Test |
| `lg_millrun` | Abgleich | klingt: `wk_quake` `dg_ground` | – | Test |
| `lg_bear_trap` | Abgleich | klingt: `co_trap_set` `co_mark` `co_trap_snap` | – | Test |
| `lg_clapper` | Abgleich | klingt: `wk_knell` | – | Test |
| `lg_ladle` | Abgleich | klingt: `flood_burst` | – | Test |
| `lg_harpoon` | Abgleich | klingt: `pj_bow` `by_magic` `slam` `sh_stab` `swing_big` | – | Test |
| `lg_hammer_beat` | Abgleich | klingt: `hit_metal` `slam` | – | Test |
| `lg_smoke_kettle` | Abgleich | klingt: `steam_hiss` `sp_smoke_burst` `zl_dark` | – | Test |
| `lg_marshal_chain` | Abgleich | klingt: `chain_break` `hit_metal` | – | Test |
| `lg_nesrin_lens` | Abgleich | klingt: `wk_ready` `wk_mirror_beam` `imp_fire` | – | Test |
| `lg_last_daylight` | Abgleich | klingt: `wk_mirror_beam` | – | Test |
| `lg_shuttle` | Abgleich | klingt: `swing_big` `sh_stab` `sp_throw` `co_mark` | – | Test |
| `lg_straw_hat` | Abgleich | klingt: `wk_bless` `co_mark` | – | Test |
| `lg_key_bunch` | Abgleich | klingt: `wk_clock` `chain_break` `wk_bless` | – | Test |
| `set_summer_garden_4` | Abgleich | klingt: `co_mark` `harvest_pearl` `wk_bless` `heal` | – | Test |
| `lg_cast_net` | Abgleich | klingt: `co_trap_set` `swing_big` | – | Test |
| `lg_coast_fires` | Abgleich | klingt: `zl_fire` `co_mark` `wk_ember_leap` | – | Test |
| `lg_captains_coat` | Abgleich | klingt: `flood_burst` `wk_bless` `heal` | – | Test |
| `lg_crier_hat` | Abgleich | klingt: `un_chime` | – | Test |
| `lg_key_ring` | Abgleich | klingt: `co_trap_snap` | – | Test |
| `set_white_trail_4` | Abgleich | klingt: `wk_ready` `hoof_step` `wk_quake` | – | Test |
| `set_kings_gate_4` | Abgleich | klingt: `mt_rock` | – | Test |
| `set_ash_chain_4` | Abgleich | klingt: `chain_break` `swing_big` | – | Test |
| `set_half_dark_4` | Abgleich | klingt: `wk_first_shadow` | – | Test |
| `set_gravediggers_4` | Abgleich | klingt: `so_army_rise` | – | Test |
| `set_sledge_ride_4` | Abgleich | klingt: `zl_fire` `heal` | – | Test |
| `set_lampwrights_4` | Abgleich | klingt: `wk_mirror_beam` `wk_clock` | – | Test |
| `set_last_oath_4` | Abgleich | klingt: `wk_bless` | – | Test |
| `set_ash_voices_4` | Abgleich | klingt: `imp_fire` | – | Test |
| `g_aura_ward` `g_banner_ward` `g_banner_carried` `g_ward_shield` `g_uny_shield` `g_uny_dur` `g_uny_share` `g_uny_might` `g_bash_crush` `g_charge_fire` `g_wrath_wave` `g_wrath_dur` `g_dmg_controlled` `g_split_after` `g_split_pull` `g_leap_pull` `g_roar_dmg` `g_roar_poise` `g_bash_stun` `g_dmg_stunned` `st_power` `st_hp` `st_armor` `st_armor_flat` `st_resist` `st_crit` `st_critdmg` `st_haste` `st_move` `st_cdr` `st_energy` `st_energy_regen` `st_hp_regen` `st_stamina` `st_stamina_regen` `st_lifesteal` `el_physical` `el_fire` `el_ice` `el_lightning` `el_shadow` `el_arcane` `el_poison` `el_spirit` `el_all` `st_poise` `st_ult` `st_thrift` `poise_damage` `threat` `shield_power` `parry_window` `dodge_cost` `dodge_dist` `sprint_cost` `potion_power` `find_gold` `find_matter` `find_reach` `chain_jumps` `summon_life` `summon_power` `summon_hp` `pow_burn` `pow_poison` `pow_bleed` `add_burn` `add_poison` `dur_burn` `dur_freeze` `dur_stun` `dur_root` `dur_mark` `dur_weaken` `dur_taunt` `revive_hp` `revive_speed` `dmg_light` `dmg_heavy` `dmg_stagger` `dmg_low` `dmg_full` `dmg_taken` `syn_all` `dmg_sword_shield_l1` `cd_sword_shield_l1` `en_sword_shield_l1` `area_sword_shield_l1` `dmg_sword_shield_l2` `cd_sword_shield_l2` `en_sword_shield_l2` `area_sword_shield_l2` `dmg_sword_shield_l3` `cd_sword_shield_l3` `en_sword_shield_l3` `area_sword_shield_l3` `dmg_sword_shield_h` `cd_sword_shield_h` `en_sword_shield_h` `area_sword_shield_h` `dmg_hammer_l1` `cd_hammer_l1` `en_hammer_l1` `area_hammer_l1` `dmg_hammer_l2` `cd_hammer_l2` `en_hammer_l2` `area_hammer_l2` `dmg_hammer_l3` `cd_hammer_l3` `en_hammer_l3` `area_hammer_l3` `dmg_hammer_h` `cd_hammer_h` `en_hammer_h` `area_hammer_h` `dmg_greatsword_l1` `cd_greatsword_l1` `en_greatsword_l1` `area_greatsword_l1` `dmg_greatsword_l2` `cd_greatsword_l2` `en_greatsword_l2` `area_greatsword_l2` `dmg_greatsword_l3` `cd_greatsword_l3` `en_greatsword_l3` `area_greatsword_l3` `dmg_greatsword_h` `cd_greatsword_h` `en_greatsword_h` `area_greatsword_h` `dmg_daggers_l1` `cd_daggers_l1` `en_daggers_l1` `area_daggers_l1` `dmg_daggers_l2` `cd_daggers_l2` `en_daggers_l2` `area_daggers_l2` `dmg_daggers_l3` `cd_daggers_l3` `en_daggers_l3` `area_daggers_l3` `dmg_daggers_l4` `cd_daggers_l4` `en_daggers_l4` `area_daggers_l4` `dmg_daggers_h` `cd_daggers_h` `en_daggers_h` `area_daggers_h` `dmg_shortsword_l1` `cd_shortsword_l1` `en_shortsword_l1` `area_shortsword_l1` `dmg_shortsword_l2` `cd_shortsword_l2` `en_shortsword_l2` `area_shortsword_l2` `dmg_shortsword_l3` `cd_shortsword_l3` `en_shortsword_l3` `area_shortsword_l3` `dmg_shortsword_h` `cd_shortsword_h` `en_shortsword_h` `area_shortsword_h` `dmg_shadowblades_l1` `cd_shadowblades_l1` `en_shadowblades_l1` `area_shadowblades_l1` `dmg_shadowblades_l2` `cd_shadowblades_l2` `en_shadowblades_l2` `area_shadowblades_l2` `dmg_shadowblades_l3` `cd_shadowblades_l3` `en_shadowblades_l3` `area_shadowblades_l3` `dmg_shadowblades_l4` `cd_shadowblades_l4` `en_shadowblades_l4` `area_shadowblades_l4` `dmg_shadowblades_h` `cd_shadowblades_h` `en_shadowblades_h` `area_shadowblades_h` `dmg_staff_l1` `cd_staff_l1` `en_staff_l1` `area_staff_l1` `dmg_staff_l2` `cd_staff_l2` `en_staff_l2` `area_staff_l2` `dmg_staff_l3` `cd_staff_l3` `en_staff_l3` `area_staff_l3` `dmg_staff_h` `cd_staff_h` `en_staff_h` `area_staff_h` `dmg_runefocus_l1` `cd_runefocus_l1` `en_runefocus_l1` `area_runefocus_l1` `dmg_runefocus_l2` `cd_runefocus_l2` `en_runefocus_l2` `area_runefocus_l2` `dmg_runefocus_l3` `cd_runefocus_l3` `en_runefocus_l3` `area_runefocus_l3` `dmg_runefocus_l4` `cd_runefocus_l4` `en_runefocus_l4` `area_runefocus_l4` `dmg_runefocus_h` `cd_runefocus_h` `en_runefocus_h` `area_runefocus_h` `dmg_crystal_l1` `cd_crystal_l1` `en_crystal_l1` `area_crystal_l1` `dmg_crystal_l2` `cd_crystal_l2` `en_crystal_l2` `area_crystal_l2` `dmg_crystal_l3` `cd_crystal_l3` `en_crystal_l3` `area_crystal_l3` `dmg_crystal_h` `cd_crystal_h` `en_crystal_h` `area_crystal_h` `dmg_soulstaff_l1` `cd_soulstaff_l1` `en_soulstaff_l1` `area_soulstaff_l1` `dmg_soulstaff_l2` `cd_soulstaff_l2` `en_soulstaff_l2` `area_soulstaff_l2` `dmg_soulstaff_l3` `cd_soulstaff_l3` `en_soulstaff_l3` `area_soulstaff_l3` `dmg_soulstaff_h` `cd_soulstaff_h` `en_soulstaff_h` `area_soulstaff_h` `dmg_totem_l1` `cd_totem_l1` `en_totem_l1` `area_totem_l1` `dmg_totem_l2` `cd_totem_l2` `en_totem_l2` `area_totem_l2` `dmg_totem_l3` `cd_totem_l3` `en_totem_l3` `area_totem_l3` `dmg_totem_h` `cd_totem_h` `en_totem_h` `area_totem_h` `dmg_cursedbook_l1` `cd_cursedbook_l1` `en_cursedbook_l1` `area_cursedbook_l1` `dmg_cursedbook_l2` `cd_cursedbook_l2` `en_cursedbook_l2` `area_cursedbook_l2` `dmg_cursedbook_l3` `cd_cursedbook_l3` `en_cursedbook_l3` `area_cursedbook_l3` `dmg_cursedbook_h` `cd_cursedbook_h` `en_cursedbook_h` `area_cursedbook_h` `dmg_basic_light1` `cd_basic_light1` `en_basic_light1` `area_basic_light1` `dmg_basic_light2` `cd_basic_light2` `en_basic_light2` `area_basic_light2` `dmg_basic_light3` `cd_basic_light3` `en_basic_light3` `area_basic_light3` `dmg_basic_heavy` `cd_basic_heavy` `en_basic_heavy` `area_basic_heavy` `dmg_shield_bash` `cd_shield_bash` `en_shield_bash` `area_shield_bash` `dmg_earthsplitter` `cd_earthsplitter` `en_earthsplitter` `area_earthsplitter` `dmg_unyielding` `cd_unyielding` `en_unyielding` `area_unyielding` `dmg_challenge` `cd_challenge` `en_challenge` `area_challenge` `dmg_iron_charge` `cd_iron_charge` `en_iron_charge` `area_iron_charge` `dmg_warding_banner` `cd_warding_banner` `en_warding_banner` `area_warding_banner` `dmg_oath_link` `cd_oath_link` `en_oath_link` `area_oath_link` `dmg_judgement_leap` `cd_judgement_leap` `en_judgement_leap` `area_judgement_leap` `dmg_bulwark` `cd_bulwark` `en_bulwark` `area_bulwark` `dmg_wrath_of_oath` `cd_wrath_of_oath` `en_wrath_of_oath` `area_wrath_of_oath` `dmg_shadowstrike` `cd_shadowstrike` `en_shadowstrike` `area_shadowstrike` `dmg_deathblades` `cd_deathblades` `en_deathblades` `area_deathblades` `dmg_miststep` `cd_miststep` `en_miststep` `area_miststep` `dmg_markprey` `cd_markprey` `en_markprey` `area_markprey` `dmg_venom_fan` `cd_venom_fan` `en_venom_fan` `area_venom_fan` `dmg_shadow_snare` `cd_shadow_snare` `en_shadow_snare` `area_shadow_snare` `dmg_blade_storm` `cd_blade_storm` `en_blade_storm` `area_blade_storm` `dmg_execution` `cd_execution` `en_execution` `area_execution` `dmg_dance_of_darkness` `cd_dance_of_darkness` `en_dance_of_darkness` `area_dance_of_darkness` `dmg_night_of_knives` `cd_night_of_knives` `en_night_of_knives` `area_night_of_knives` `dmg_arcane_missiles` `cd_arcane_missiles` `en_arcane_missiles` `area_arcane_missiles` `dmg_frost_nova` `cd_frost_nova` `en_frost_nova` `area_frost_nova` `dmg_void_rift` `cd_void_rift` `en_void_rift` `area_void_rift` `dmg_flame_circle` `cd_flame_circle` `en_flame_circle` `area_flame_circle` `dmg_chain_lightning` `cd_chain_lightning` `en_chain_lightning` `area_chain_lightning` `dmg_phase_step` `cd_phase_step` `en_phase_step` `area_phase_step` `dmg_sky_tear` `cd_sky_tear` `en_sky_tear` `area_sky_tear` `dmg_starfall` `cd_starfall` `en_starfall` `area_starfall` `dmg_eclipse_nova` `cd_eclipse_nova` `en_eclipse_nova` `area_eclipse_nova` `dmg_absolute_zero` `cd_absolute_zero` `en_absolute_zero` `area_absolute_zero` `dmg_soul_spark` `cd_soul_spark` `en_soul_spark` `area_soul_spark` `dmg_spirit_guardian` `cd_spirit_guardian` `en_spirit_guardian` `area_spirit_guardian` `dmg_soul_bind` `cd_soul_bind` `en_soul_bind` `area_soul_bind` `dmg_life_return` `cd_life_return` `en_life_return` `area_life_return` `dmg_lament` `cd_lament` `en_lament` `area_lament` `dmg_soul_well` `cd_soul_well` `en_soul_well` `area_soul_well` `dmg_grave_grasp` `cd_grave_grasp` `en_grave_grasp` `area_grave_grasp` `dmg_soul_exchange` `cd_soul_exchange` `en_soul_exchange` `area_soul_exchange` `dmg_army_of_lost` `cd_army_of_lost` `en_army_of_lost` `area_army_of_lost` `dmg_requiem` `cd_requiem` `en_requiem` `area_requiem` `dmg_sp_firebomb` `cd_sp_firebomb` `en_sp_firebomb` `area_sp_firebomb` `dmg_sp_smoke` `cd_sp_smoke` `en_sp_smoke` `area_sp_smoke` `dmg_sp_ward` `cd_sp_ward` `en_sp_ward` `area_sp_ward` `dmg_sp_frostflask` `cd_sp_frostflask` `en_sp_frostflask` `area_sp_frostflask` `dmg_sp_soulbell` `cd_sp_soulbell` `en_sp_soulbell` `area_sp_soulbell` `dmg_sp_lantern` `cd_sp_lantern` `en_sp_lantern` `area_sp_lantern` `dmg_sp_mirror` `cd_sp_mirror` `en_sp_mirror` `area_sp_mirror` `syn_shatter` `syn_shadowburn` `syn_charged_bulwark` `syn_collapse` `syn_soulstorm` `syn_thunderstorm` `syn_toxic_blast` `syn_steam_burst` `syn_overload` `syn_blood_rite` `syn_soul_harvest` `syn_landslide` `syn_pincer` `syn_firestorm` `syn_mist_reaping` `cls_shade` `cls_arcanist` `s_blades_more` `s_verdict` `s_venomblades` `s_fan_more` `s_snare_poison` `s_mist_dur` `s_image` `s_charges` `s_back` `s_flow` `s_kill_energy` `a_mantle` `a_split` `a_nova_far` `a_nova_echo` `a_lance` `a_hungry` `a_scorched` `a_crit_frozen` `a_brittle` `a_endless_winter` `a_shocked` `a_twin_step` `c_twin_guard` `c_swarm` `c_spark_gift` `c_spark_gift_ally` `c_spark_mend` `c_overflow` `c_return_leap` `c_well_might` `c_bind_depth` `c_bind_chain` `c_storm_bind` `c_lament_round` `c_grasp_more` `c_torment` `c_verdict` `b_gathered_force` `b_close_ranks` `b_close_ranks_guard` `b_perfect_moment` `b_dusk_harvest` `b_deep_winter` `lg_soul_anchor` `lg_ember_oath` `lg_wanderer_boots` `lg_plague_thread` `lg_twin_fates` `lg_kingbreaker` `lg_unbroken_sun` `tr_hunter` `tr_opener` `tr_mercy` `tr_pursuit` `tr_riposte` `tr_bloodrush` `tr_unbroken` `tr_ember` `tr_rime` `tr_venom` `tr_gash` `tr_shards` `tr_flow` `tr_breach` `tr_arc` `tr_echo` `tr_ward` `tr_feast` `tr_thorns` `tr_bastion` `tr_deflect` `tr_respite` `tr_brace` `tr_draught` `tr_vigil` `tr_defiance` `tr_lightfoot` `tr_stride` `tr_rush` `tr_burrs` `tr_gold` `tr_gather` `tr_reach` `tr_spark` `tr_banner` `tr_aegis` `tr_share` `lg_anvil_song` `lg_long_debt` `lg_half_gate` `lg_white_antlers` `lg_judges_hood` `lg_ashen_wreath` `lg_quiet_robe` `lg_mended_sky` `lg_borrowed_hands` `lg_empty_locket` `lg_last_coal` `lg_snuffer` `set_summer_garden_2` `lg_felt_soles` `set_white_trail_2` `set_kings_gate_2` `set_ash_chain_2` `set_half_dark_2` `set_gravediggers_2` `set_endless_road_2` `set_endless_road_4` `set_back_to_back_2` `set_back_to_back_4` `set_sledge_ride_2` `set_lampwrights_2` `w_might` `w_swift` `w_ward` `w_spurs` `w_vigor` `w_focus` `w_haste` `w_frail` `w_brittle` `w_weary` `w_dull` `lg_pilgrims_burden` `set_last_oath_2` `set_moonless_hunt_2` `set_ash_voices_2` | Abgleich | still: reine Zahl, nichts zu sehen | – | Test |
| `g_aura_oath` `g_parry_heal` `g_kill_heal` `st_heal` `cls_guardian` `cls_soulcaller` `s_touch` `s_spark` `s_instinct` `c_reap` `c_harvest_soul` `b_ember_touch` `b_crimson_ebb` `b_accord` `b_black_sun` `b_night_venom` `b_mist_dancer` `b_twin_shades` `b_open_gate` `lg_winters_grip` `lg_second_moon` `lg_smoke_mirror` `lg_bramble_mail` `lg_root_grip` `lg_hare_leap` `lg_white_heart` `set_drowned_prayers_2` `set_drowned_prayers_4` `w_soul` `set_moonless_hunt_4` | Abgleich | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand | – | Test |
