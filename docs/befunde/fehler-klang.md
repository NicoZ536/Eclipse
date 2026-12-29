# Fehlersuche: Klang (P10)
**Niemand hat etwas angehört.** Alles hier ist gelesen, gerechnet oder gemessen. Ob ein Klang gefällt und zum Bild passt, muss ein Mensch hören. Kein externer Dienst wurde benutzt; Aufnahmen und Pegel von Kuschel und Gizmo sind unverändert.

„Nachgeprüft“ nennt die erneute Messung durch dieselbe Session. **Den Haken (✓, „N10“) hat die zweite Session gesetzt**, siehe „Nachprüfung“. „Abschluss“ ist der Commit, mit dem diese Datei kam, „Nachtrag“ der danach.

## Funde
| Nr. | Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|---|
| 1 | Hauptleute, Wärter, Bootsmann (`run.bossId` bleibt leer) | Durchspielen mit Mithörlauf, `lead.ts` | Kampf klang wie ein gewöhnlicher: keine Bossmusik, kein Arenahall, kein Atem, kein Knien | `ad8e691` | erneut gemessen: 108 bis 733 s als Boss geführt; `audio.lead.test.ts`. **N10:** ✓ im Spiel gemessen: alle 27 kleinen Bosse mit Musik und Arena |
| 2 | Fall der 28 kleinen Bosse | ebenso | kein Todeslaut, kein Schlussakkord: Für sie gibt es kein `bossDown` | `ad8e691` | je Sieg genau ein Todeslaut; Test. **N10:** ✓ im Spiel gemessen: je Sieg ein Todeslaut, ein Akkord |
| 3 | Vorlauf der Bossklänge | ebenso, Zeit zwischen Planung und erstem Bedarf | Bossaufträge und Jagden 0 s Vorlauf, der erste Ruf konnte ausfallen. Jetzt von Beginn an im Vorrat, ab 45 m bereit; Wärter ab 70 m im Vorrat, ab 24 m bereit | `ad8e691` | Bossruf überall rechtzeitig; Test. **N10:** ✓ Test gelesen und gelaufen |
| 4 | Auftragsfremde Gegner (Soldaten u. a.) | Mithörlauf, Spalte „nie geplant“ | Zeichen, Stimmen, Schritte erst beim ersten Bedarf geladen | `ad8e691` | Test. **N10:** ✓ Test gelesen und gelaufen |
| 5 | Einzelklänge der Jagden und Türen (`hs_leap`, `hs_wall`, `fg_fade_in`, `do_mirror_off`, `lore_read` …) | ebenso | nie eingeplant | `ad8e691` | Plan gelesen, kein erneuter Mithörlauf. **N10:** ✓ Vorrat gelesen, Spiellauf: 0 stumm |
| 6 | Schritte der Gegner und Bosse aller Etappen | Tabelle gegen Register | viele Figuren ohne Schritt oder mit falschem Gang. Zehn schweben oder fliegen: bewusst still (`AFLOAT`) | `49ae91f` | Test: jede Figur hat Schritte oder steht in `AFLOAT`. **N10:** ✓ Test gelesen und gelaufen |
| 7 | Abgleich: Namen, die erst im Lauf entstehen | Mitschnitt von 4932 Simulationstests | 115 Namen kannte der Abgleich nicht (`impact_*`, `syn_*`, Tabellen); jetzt aufgenommen, davon sieben Effekte ohne jeden Klang, siehe die nächsten Zeilen | `b3ad844` | Abgleich: 0 ohne Klang. **N10:** ✓ Abgleich erneut: 0 ohne Klang |
| 8 | Pfahlreihe der Soldaten (`stakes_hit`, `stakes_break`) | Abgleich | stumm → Holz, brechend | `b3ad844` | Abgleich. **N10:** ✓ Abgleich erneut |
| 9 | Faden der Sanitäterin (`raise_thread`) | Abgleich | stumm → tiefer Heilton | `b3ad844` | Abgleich. **N10:** ✓ Abgleich erneut |
| 10 | Kältestrahl, Wärmeraub (`frost_beam`, `warmth_drain`) | Abgleich | stumm → hoher und tiefer Zauberton | `b3ad844` | Abgleich. **N10:** ✓ Abgleich erneut |
| 11 | Blutdurst einer Elite (`blood_drain`) | Abgleich | stumm → Heilung am Gegner | `b3ad844` | Abgleich. **N10:** ✓ Abgleich erneut |
| 12 | Aus dem Eisloch klettern (`ice_climb`) | Abgleich | stumm → triefendes Wasser | `b3ad844` | Abgleich. **N10:** ✓ Abgleich erneut |
| 13 | Handglocke im Geleit, Hut des Ausrufers (`hand_bell`, `crier_call`) | Leihgaben gelesen | Klingenschlag des Wächters statt Glocke → `un_chime` | `b3ad844` | Abgleich. **N10:** ✓ Abgleich erneut |
| 14 | Laden herunter (`shutter_lowered`) | ebenso | Holzhacken → Fensterladen | `b3ad844` | Abgleich. **N10:** ✓ Abgleich erneut |
| 15 | Boot abstoßen (`boat_push`), Deck kippt (`deck_tilt`) | ebenso | Schritt im Wasser, Mauerbruch → Riemen, Planken | `b3ad844` | Abgleich. **N10:** ✓ Abgleich erneut |
| 16 | Gesten der neuen Bosse | `gestures.ts` gelesen | nur fünf Bosse galten als Boss (30 m, Bosskanal) | Abschluss | bestehende Gestentests. **N10:** ✓ Gestenlauf und Abgleich |
| 17 | Fenster schließen, „Zurück“, „Alles klar“, Update-Schild | `e2e/audio.knoepfe.mjs`, Quelltext | Klick und Schließen zugleich, oder gar nichts | `ad8e691` | Knopflauf: 0 stumm. **N10:** ✓ Knopflauf erneut: 0 stumm |
| 18 | Altar: „Wechseln“; Neuigkeiten: „Alles klar“ | Knopflauf | stumm; doppelt | `b3ad844` | Knopflauf: 0 stumm. **N10:** ✓ Knopflauf |
| 19 | Tauschregler im Heiligtum, Blockiert-Aufklapper, Vorräte-Knopf am Handy, Chat | Quelltext, Knopflauf | stumm oder doppelt | `ad8e691` | Knopflauf; Chat nur gelesen. **N10:** ✓ Knopflauf; Chat nur gelesen, siehe Nachprüfung |
| 20 | Film `b_citadel` | Bild gegen Tonspur, Messung | außer zwei Schritten stumm: Schleifstein, Schwert, Brot, Tallas Schritte, Kuschels Schnurren, Portal, Aufstieg der Gruppe | `b3ad844` | −22,4 LUFS. **N10:** ✓ Messstand Filme, PC und Handy |
| 21 | Film `n_close` | ebenso | Riemen 0,7 bis 1,2 s neben dem Bild | `b3ad844` | Test: alle 2,5 s mit dem Blatt. **N10:** ✓ Messstand Filme, PC und Handy |
| 22 | Film `b_woods` | ebenso | auffliegende Vögel stumm | `b3ad844` | −23,6 LUFS. **N10:** ✓ Messstand Filme, PC und Handy |
| 23 | Film `h_kater` | ebenso | Ysoldes Feder, die Wurst und die erste Einstellung stumm; Münze unter der Musik | `b3ad844` | −23,3 LUFS. **N10:** ✓ Messstand Filme, PC und Handy |
| 24 | Film `s_joren` | ebenso | Laterne ohne Metall | `b3ad844` | −23,6 LUFS. **N10:** ✓ Messstand Filme, PC und Handy |
| 25 | Film `b_valtheris` | ebenso | anrückende Angreifer ohne Schritte | `b3ad844` | −22,5 LUFS. **N10:** ✓ Messstand Filme, PC und Handy |
| 26 | Film `b_ashlands` | Messung | 2 bis 4 dB leiser als die anderen (−26,8 LUFS) → Musik angehoben | `b3ad844` | −24,9 LUFS. **N10:** ✓ Messstand Filme, PC und Handy |
| 27 | Filme `c_close`, `j_open` | Messung | Wind und Lunte unter der Musik; Handschlag stumm | `b3ad844` | −23,6 und −24,3 LUFS. **N10:** ✓ Messstand Filme, PC und Handy |
| 28 | Film `m_close` | Bild gegen Tonspur | Untertitel „Brannoc pfeift leise“, aber kein Pfeifen; drei Einstellungen nur Musik → `fi_whistle` (gerechnet), Decken, Feder, Lampen | `b3ad844` | −22,3 LUFS. **N10:** ✓ Messstand Filme, PC und Handy |
| 29 | Filme `f_open`, `f_close`, `f_sands` | Messung | einzelne Böen 16 bis 21 dB unter der Musik → angehoben | `b3ad844` | jetzt −10 bis −15 dB. **N10:** ✓ Messstand Filme, PC und Handy |
| 30 | Prüfung der Filme | Abgleich | Musik allein zählte als „klingt“ | `b3ad844` | `audio.film.mix.test.ts`: Geräusch oder Stimme je Einstellung. **N10:** ✓ Test gelesen und gelaufen; eine Lücke geschlossen (N5) |
| 31 | Hall der Bossarena auf der Kette | Messstand `hall` | bei 4 kHz 16,7 % zu lang (Grenze 10): Feinabgleich fehlte | `b3ad844` | 9,3 %. **N10:** offen: Hall nicht erneut gemessen |
| 32 | Messstand: Absenktabelle | Messstand | meldete das bewusst tiefe Absenken beim Streicheln als Fehler; Ausnahme nur für `pet`, bis −18 dB | `b3ad844` | 118 Werte ✓. **N10:** offen: nicht erneut gemessen |
| 33 | Messstand: leichter Treffer | Messstand | sechs Ziehungen streuten um ±0,3 dB über die Grenze; jetzt 40, Grenze unverändert | Abschluss | dreimal +5,8 bis +5,9 dB (Grenze 6). **N10:** offen: nicht erneut gemessen |
| 34 | Vermerk „bewusst stumm“ für Kuschel und Gizmo | gelesen | überholt: Sie haben eigene Aufnahmen | `b3ad844` | Abgleich. **N10:** ✓ gelesen |
| 35 | Stummschalter am iPhone | `Audio.ts`, Entscheidung des Leads | `navigator.audioSession` war nicht gesetzt, das Verhalten hing vom laufenden Element ab. Jetzt `ambient` vor dem ersten Kontext: Bei stummem Schalter schweigt das Spiel, fremde Musik läuft weiter | Nachtrag | zwei Tests: Entsperren, Hintergrund, Anruf, fehlende oder ablehnende Schnittstelle. Nicht am Gerät. **N10:** ✓ gemessen und verschärft (N3); Gerät offen |
| 36 | Speicher im teuersten Fall | Messstand `speicher` | 55,8 MB, nur 0,2 MB Reserve. 253 Dateien enden jetzt, wo sie 50 dB unter der Spitze liegen (Schnitt ohne neue Kodierung); 60 Klänge werden mit niedrigerer Rate dekodiert, weil oben nichts Hörbares liegt; was nur draußen vorkommt, liegt in der Basis undekodiert im Vorrat (`tools/audio/kuerzen.py`) | Nachtrag | 53,8 MB, Grenze im Test von 56 auf 54 gesenkt; Pegel aller 1569 Fassungen ±1,5 dB. **N10:** ✓ gemessen, zum Teil zurückgenommen (N1, N2) |

## Geprüft und in Ordnung
| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| Lautheit im Kampf: 5 Bosse, 12 Gruppen, allein | Messstand `szenen` (136 Prüfungen) | −17,5 bis −18,9 LUFS, Spitze höchstens −2,9 dBTP, 0 eigene Treffer stumm, 0 Bossangriffe ohne Ansage | – | ✓ andere Startwerte (2, 3, 5), PC und Handy; ein Fund (N4) |
| Musik gegen Klänge bei gleichem Regler | ebenso, samt Absenkung | −2,5 bis +0,6 dB (Grenze ±3) | – | ✓ mit einer Ausnahme, siehe Für den Lead |
| Gefahr hebt sich ab | ebenso, Median über 350 Hz | Gefahr 8,1 · jetzt 9,6 · schwer 6,2 · Schaden 9,4 dB | – | ✓ andere Startwerte |
| Pegel jeder Fassung | Messstand `pegel` | 1569 Fassungen, 0 Ausreißer über ±1,5 dB | – | ✓ 1572 Fassungen |
| Musikstücke, Schleifen | Messstand `musik` | alle im Ziel | – | ✓ Schleifennähte aller 65 Schleifen selbst gemessen |
| Hinweise | Messstand `hinweise`, PC und Handy | alle über dem Übrigen und auf der richtigen Seite | – | ✓ PC und Handy |
| Alle Filme | Messstand `filme`, PC und Handy | Spitze unter −1 dBTP, keine Lücke über 2,5 s, Stimme überall verständlich | – | ✓ PC und Handy |
| Einstimmen | Messstand `töne` | 110 Töne, höchstens 4 Cent daneben | – | offen: nicht erneut gemessen |
| Speicher | Messstand `speicher`, `audio.start.test.ts` | teuerster Fall 35,3 MiB + 16 MiB = 53,8 MB (Grenze 54). Bis zur alten Grenze von 56 MB bleiben 2,2 MB | – | ✓ 53,8 MB |
| Ort und Abstand | `audio.mix`, `audio.logic`, `audio.places`, Mithörlauf über 339 Klänge | 34 m, Wichtiges 60 m; ohne Ort nur Bossruf, Wandlung, Finsternis und Auftragsmeldung, so gewollt | – | ✓ Tests gelaufen, Besucher und Portal im Spiel |
| Häufung, Abbruch | `audio.combat`, `audio.fight`, Szenen | 0 vor 80 ms verdrängt; Schleifen haben 2 dB Vorsprung, 0,6 s Blende | – | ✓ Tests gelaufen; Fund N4 |
| Musikübergänge | `audio.score`, `audio.decks`, `audio.run` | Kampf, Bossphasen, Sieg, Halten, Geleit, Dunkle Stunde geprüft | – | ✓ Tests gelaufen; Fund N2 |
| Regler, Stummschalten | `audio.settings`, Knopflauf (Pause, Einstellungen) | jeder Regler wirkt nur auf seinen Teil; Null ist stumm | – | ✓ `tests/audio.browser.mjs` |
| Entsperren am Handy | Quelltext, `audio.test` | jede Geste entsperrt; Rückkehr, Unterbrechung und stehende Uhr behandelt. Nicht am Gerät geprüft | – | ✓ `tests/audio.browser.mjs` mit iOS-Regel; Fund N3 |
| Schlechtes Netz | `audio.start`, `audio.load` | fehlende Klänge kommen nach, Kampf wartet nicht | – | ✓ Tests gelaufen |
| Fenster und Knöpfe | `e2e/audio.knoepfe.mjs` | Inventar, Charakter, Schmiede, Archiv, Markt, Heiligtum, Training, Portal, Tafel, Hafen, Altar, Anleitung, Neuigkeiten, Installieren, Freunde, Pause, Einstellungen, Karte: 0 stumm | – | ✓ Knopflauf erneut |

## Nicht prüfbar
- Höreindruck, Lautsprecher und Kopfhörer, Räumlichkeit am Gerät.
- iPhone: Entsperren, Stummschalter, Rückkehr aus einem Anruf. Hier läuft nur Chromium.
- Chat-Fenster: Im Knopflauf ohne Verbindung geht es nicht auf. Seine Knöpfe sind gelesen, nicht gedrückt.

## Für den Lead
- **Stummschalter und Speicher** sind entschieden und umgesetzt, siehe die letzten beiden Funde. Offen bleibt die Probe am iPhone.
- **Dekodierrate der Grundtöne:** erledigt, zurückgenommen (N1).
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

## Nachprüfung (Session N10)
Gemessen wurde gegen den Stand vor dem Kürzen (`bb15d76f^`), im Dekoder und Abspieler von Chromium. Angehört hat auch hier niemand etwas.

| Nr. | Wo | Ursache | Behoben |
|---|---|---|---|
| N1 | 35 der 60 Klänge mit gesenkter Dekodierrate, am stärksten `eclipse_bed`, `ak_ton_d`, `ak_puls_d`, `ak_puls_e`, Brüllen des Hirschs, Laute der Zwischengegner | Maßstab war der Anteil an der Gesamtenergie (−40 dB, Grundtöne −30). Neben tiefen Tönen ist so ein Zischen noch hörbar: Es fehlten bis zu 23 dB über der Hörschwelle, bei `eclipse_bed` kamen Spiegeltöne bis 12 kHz dazu | alte Rate zurück; `kuerzen.py` misst jetzt an der Hörschwelle; Test. `dbabbd20` |
| N2 | Akzente „Siegel“ und „Letztes Siegel“ | Sie lagen seit dem Kürzen undekodiert im Vorrat und konnten knapp neben dem Schlag einsetzen | warten einmal 0,15 s und nehmen den nächsten Schlag; Test. `dbabbd20` |
| N3 | iPhone: Stimme und Musik nach Sperre oder Anruf | Brach das Dekodieren dabei ab, galt die Datei für immer als kaputt: Diese Stimme oder dieses Stück blieb bis zum Neuladen stumm | wird danach erneut versucht; Tests für Laut, Musik und dreifache Rückkehr ohne doppelte Wiedergabe. `17a7782e` |
| N4 | Handy, eigener schwerer Treffer zusammen mit drei Synergien (Valtheris, Startwert 5) | alle acht eigenen Plätze im selben Bild belegt, der Körper des Treffers fiel weg. Bestand schon vorher | noch nicht erklungenes Beiwerk weicht; Test. `ead4673b` |
| N5 | Laterne angezündet (Archiv und viele Aufträge), Blasebalg, Harpune, Gleiten im Archiv, Schallschutz, Vorhang; Film `b_woods`, fliehende Tiere | Schleifendateien als Einzelklang: bis zu 8 s lang, am Ende hart abgerissen | passende kurze Klänge, `td_bellows` und `td_reel` aus Vorhandenem gebaut; Tests verbieten Schleifen als Einzelklang. `17a7782e` |
| N6 | Ersatzklänge: rollende Fässer und Enterer mit Hufschlag, fallender Mast als Mauerbruch, Kommando als Wasserpeitsche, Eisloch als Stein, Schlüssel und Ketten als Blech, Turmkopf als Hebel | Leihgaben aus der Planung | ersetzt, siehe `docs/INHALTE.md`, Abschnitt 6. `17a7782e` |
| N7 | `e2e/audio.spiel.mjs` | kannte nur fünf Gebiete; die sechs neuen waren nie im laufenden Spiel gemessen | alle elf. Neue sechs am Handy: 0 von 1097 Aufträgen stumm, keine fehlende Datei |

**Gekürzte Dateien (253):** ohne Abweichung bis zum Schnitt, das Weggeschnittene lag mindestens 50 dB unter der Spitze. Die Stufe am neuen Ende beträgt höchstens −54 dB; sie wird jetzt beim Dekodieren in 12 ms ausgeblendet. Die Kürzungen bleiben.
**Schleifen (65):** kein Sprung und kein Einbruch an der Naht, überall mindestens 50 ms Material dahinter. Das Ausblenden am Dateiende erreicht sie nicht.
**Speicher:** 53,8 MB wie zuvor. Statt an der Tonhöhe spart jetzt der Vorrat: Geräumt, Elite, Schlussakkord, Schleife am Boden, verschlossener Raum.
**Kuschel und Gizmo:** Dateien, Raten und Pegel unverändert.

**Offen**
- Echtes iPhone: Sperren, Anruf, Stummschalter. Hier nur nachgestellt.
- Chat: Die Knöpfe sind gelesen, nicht gedrückt; ohne Verbindung geht das Fenster nicht auf.
- Nicht erneut gemessen: Hall, Absenktabelle, Einstimmen, einzelner leichter Treffer. Daran wurde nichts geändert.

**Für den Lead:** In der Unterstadt am Handy liegt die Musik mit −2,9 bis −3,2 dB an der Grenze (±3), je nach Startwert; vor der Nachprüfung war das genauso. Dort fallen besonders viele Warnzeichen, vor denen die Musik zurücktritt. Unverändert gelassen.

## Für andere Bereiche
- Keine Funde außerhalb des Klangs. Zehn Testdateien schlugen nur im Mitschnitt fehl, weil er die Simulation vor den Etappenschaltern lädt; normal gestartet sind sie grün.

## Vollständige Prüfliste
Erzeugt mit `node tools/audio/abgleich.mjs --md`: Jeder Eintrag lief einzeln durch die echte Klangregie. `tests/audio.coverage.test.ts` prüft ihn bei jedem Lauf. „✓“: in der Nachprüfung erneut durch die Klangregie gelaufen, Klang und Datei vorhanden, keine Schleife als Einzelklang.

### Effekt
529 Einträge: 483 klingen, 46 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `absolute_zero` | Abgleich | klingt: `ab_absolute_zero` `ar_zero_out` | – | ✓ |
| `aftershock` | Abgleich | klingt: `gu_rift` | – | ✓ |
| `ambush_ready` | Abgleich | klingt: `wk_ready_dark` | – | ✓ |
| `ancestor_drum` | Abgleich | klingt: `so_drum` | – | ✓ |
| `anchor_haul` | Abgleich | klingt: `mb_chain_hit` | – | ✓ |
| `anchor_throw` | Abgleich | klingt: `mb_hook_throw` | – | ✓ |
| `anvil_strike` | Abgleich | klingt: `ch_anvil_lo` | – | ✓ |
| `apple_found` | Abgleich | klingt: `harvest_pearl` `wk_bless` | – | ✓ |
| `arcane_beam` | Abgleich | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) | – | ✓ |
| `army_of_lost` | Abgleich | klingt: `ab_army_of_lost` | – | ✓ |
| `ash_chain` | Abgleich | klingt: `chain_break` `swing_big` | – | ✓ |
| `bandage_beam` | Abgleich | klingt: `ge_strap` | – | ✓ |
| `banner_back` | Abgleich | klingt: `ge_strap` | – | ✓ |
| `banner_fall` | Abgleich | klingt: `cloak_land` | – | ✓ |
| `banner_plant` | Abgleich | klingt: `gu_banner` | – | ✓ |
| `banner_sweep` | Abgleich | klingt: `swing_big` | – | ✓ |
| `barrel_knock` | Abgleich | klingt: `break_barrel` | – | ✓ |
| `barrel_toss` | Abgleich | klingt: `foe_heave` | – | ✓ |
| `baton` | Abgleich | klingt: `ge_tap` | – | ✓ |
| `bell_ring` | Abgleich | klingt: `sea_bell` | – | ✓ |
| `bell_strike` | Abgleich | klingt: `bell_tower` | – | ✓ |
| `bell_swing` | Abgleich | klingt: `sea_bell` | – | ✓ |
| `bell_toll` | Abgleich | klingt: `sea_bell_low` | – | ✓ |
| `bellows_blow` | Abgleich | klingt: `td_bellows` | Nachprüfung | ✓ ersetzt |
| `belly_flop` | Abgleich | klingt: `slam` | – | ✓ |
| `benediction` | Abgleich | klingt: `wk_bless` | – | ✓ |
| `black_sun` | Abgleich | klingt: `imp_dark` `bd_low` | – | ✓ |
| `blade_storm` | Abgleich | klingt: `ab_blade_storm` `sh_flurry` | – | ✓ |
| `bless` | Abgleich | klingt: `wk_bless` | – | ✓ |
| `blindfold_off` | Abgleich | klingt: `cloak_land` | – | ✓ |
| `blink` | Abgleich | klingt: `foe_blink` | – | ✓ |
| `blizzard` | Abgleich | klingt: `fr_storm` | – | ✓ |
| `blood_drain` | Abgleich | klingt: `foe_heal` | – | ✓ |
| `blood_rite` | Abgleich | klingt: `blood_rite` | – | ✓ |
| `boat_hit` | Abgleich | klingt: `sea_hull` | – | ✓ |
| `boat_lands` | Abgleich | klingt: `sea_hull` | – | ✓ |
| `boat_push` | Abgleich | klingt: `sea_oar` | – | ✓ |
| `boat_sinks` | Abgleich | klingt: `flood_burst` | – | ✓ |
| `bodo_haul` | Abgleich | klingt: `mb_chain_hit` | – | ✓ |
| `bolt_loose` | Abgleich | klingt: `ch_bolt` | – | ✓ |
| `bolt_tight` | Abgleich | klingt: `ch_bolt` | – | ✓ |
| `borrowed_hour` | Abgleich | klingt: `wk_clock` | – | ✓ |
| `boulder` | Abgleich | klingt: `foe_heave` | – | ✓ |
| `bowl_lit` | Abgleich | klingt: `fr_bowl_on` | – | ✓ |
| `bowl_out` | Abgleich | klingt: `fr_bowl_off` | – | ✓ |
| `break_barrel` | Abgleich | klingt: `break_barrel` | – | ✓ |
| `break_crate` | Abgleich | klingt: `break_object` | – | ✓ |
| `break_urn` | Abgleich | klingt: `break_urn` | – | ✓ |
| `broadside` | Abgleich | klingt: `ex_small` | – | ✓ |
| `bucket_throw` | Abgleich | klingt: `step_water` | – | ✓ |
| `bulwark` | Abgleich | klingt: `gu_dome` `ab_bulwark` | – | ✓ |
| `burning_death` | Abgleich | klingt: `wk_ember_leap` | – | ✓ |
| `bursting_husk` | Abgleich | klingt: `ex_small` | – | ✓ |
| `bw_bucket` | Abgleich | klingt: `swing_big` | – | ✓ |
| `candle_slam` | Abgleich | klingt: `fg_ring` | – | ✓ |
| `captain_flee` | Abgleich | klingt: `hs_leap` | – | ✓ |
| `chain_bind` | Abgleich | klingt: `chain_break` `hit_metal` | – | ✓ |
| `chain_break` | Abgleich | klingt: `chain_break` | – | ✓ |
| `chain_haul` | Abgleich | still: Zug an der Kette eines Soldaten: Sein Wurf klingt als Zeichen, der Ruck als Treffer; bei Bodo spannt sich dazu die Kette hörbar (chain_strain) | – | ✓ |
| `chain_hook` | Abgleich | still: steckt im Wurf des Kettenschmieds (mb_hook_throw) | – | ✓ |
| `chain_lightning` | Abgleich | klingt: `ab_chain_lightning` `ar_chain` | – | ✓ |
| `chain_link` | Abgleich | klingt: `chain_break` | – | ✓ |
| `chain_rattle` | Abgleich | klingt: `ch_rattle` | – | ✓ |
| `chain_smash` | Abgleich | klingt: `mb_chain_hit` | Nachprüfung | ✓ ersetzt |
| `chain_stomp` | Abgleich | klingt: `slam` | – | ✓ |
| `chain_strain` | Abgleich | klingt: `mb_chain_hit` | – | ✓ |
| `chain_taut` | Abgleich | klingt: `hit_metal` | – | ✓ |
| `chain_trip` | Abgleich | klingt: `bd_heavy` | – | ✓ |
| `chain_yank` | Abgleich | klingt: `ch_yank` | – | ✓ |
| `chains_open` | Abgleich | klingt: `chain_break` | – | ✓ |
| `challenge` | Abgleich | klingt: `gu_challenge` | – | ✓ |
| `charge_ready` | Abgleich | klingt: `wk_ready` | – | ✓ |
| `chest_open` | Abgleich | klingt: `chest_burst` | – | ✓ |
| `chime_ring` | Abgleich | klingt: `un_chime` | – | ✓ |
| `clapper` | Abgleich | klingt: `wk_knell` | – | ✓ |
| `clapper_slam` | Abgleich | klingt: `bell_knock` | – | ✓ |
| `clapper_throw` | Abgleich | klingt: `swing_big` | – | ✓ |
| `cleanse` | Abgleich | klingt: `campfire_rest` | – | ✓ |
| `clockwork` | Abgleich | klingt: `wk_clock` | – | ✓ |
| `cloth_flap` | Abgleich | klingt: `swing_big` | – | ✓ |
| `cloth_slam` | Abgleich | klingt: `cloak_land` | – | ✓ |
| `cloth_torn` | Abgleich | klingt: `mo_tear` | – | ✓ |
| `coal_throw` | Abgleich | klingt: `swing_big` | – | ✓ |
| `coast_band` | Abgleich | klingt: `wk_ember_leap` | – | ✓ |
| `companion_step` | Abgleich | klingt: `imp_soul` | – | ✓ |
| `cover_closed` | Abgleich | klingt: `cloak_land` | – | ✓ |
| `crank_turn` | Abgleich | klingt: `li_crank` | – | ✓ |
| `crier_call` | Abgleich | klingt: `un_chime` | – | ✓ |
| `crowd_grab` | Abgleich | klingt: `ambush_hit` | – | ✓ |
| `curse_bind` | Abgleich | klingt: `curse_bind` | – | ✓ |
| `curse_leap` | Abgleich | klingt: `imp_dark` | – | ✓ |
| `cursed_chapter` | Abgleich | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) | – | ✓ |
| `dance_cut` | Abgleich | klingt: `sh_flurry` | – | ✓ |
| `dance_finale` | Abgleich | klingt: `sh_flurry_end` | – | ✓ |
| `dance_gather` | Abgleich | still: gehört zur Ansage des Ultimates (cs_shade_ult, ar_nova_in) | – | ✓ |
| `dark_bite` | Abgleich | still: nur, wen es trifft, hört es (imp_dark am eigenen Helden) | – | ✓ |
| `dark_glide` | Abgleich | klingt: `do_fade_out` | Nachprüfung | ✓ ersetzt |
| `dawn_burst` | Abgleich | klingt: `beam_ignite` | – | ✓ |
| `daylight_sweep` | Abgleich | klingt: `wk_mirror_beam` | – | ✓ |
| `death_knell` | Abgleich | klingt: `wk_knell` | – | ✓ |
| `deathblades` | Abgleich | klingt: `sh_flurry` | – | ✓ |
| `deathblades_end` | Abgleich | klingt: `sh_flurry_end` | – | ✓ |
| `debt_chain` | Abgleich | klingt: `mb_chain_hit` | Nachprüfung | ✓ ersetzt |
| `deck_tilt` | Abgleich | klingt: `sea_hull` | – | ✓ |
| `dice_lose` | Abgleich | klingt: `dice` | – | ✓ |
| `dice_win` | Abgleich | klingt: `dice` | – | ✓ |
| `dirt_burst` | Abgleich | klingt: `un_dig` | – | ✓ |
| `dirt_spray` | Abgleich | klingt: `harvest_stone` | – | ✓ |
| `door_slam` | Abgleich | klingt: `un_door` | – | ✓ |
| `drum_beat` | Abgleich | klingt: `hu_kettle` | – | ✓ |
| `drum_wave` | Abgleich | klingt: `hu_kettle_low` | – | ✓ |
| `earthsplitter` | Abgleich | klingt: `gu_rift` | – | ✓ |
| `ebb_horn` | Abgleich | klingt: `sea_horn_ebb` | – | ✓ |
| `echo_blade` | Abgleich | klingt: `by_sharp` | – | ✓ |
| `echo_rest` | Abgleich | klingt: `campfire_rest` | – | ✓ |
| `eclipse_beam` | Abgleich | klingt: `foe_beam` | – | ✓ |
| `eclipse_burst` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | ✓ |
| `eclipse_dusk` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | ✓ |
| `eclipse_eye` | Abgleich | klingt: `wk_eye` | – | ✓ |
| `eclipse_gather` | Abgleich | still: gehört zur Ansage des Ultimates (cs_shade_ult, ar_nova_in) | – | ✓ |
| `eclipse_nova` | Abgleich | klingt: `ar_nova_out` | – | ✓ |
| `eel_burst` | Abgleich | klingt: `flood_burst` | – | ✓ |
| `ember_apron` | Abgleich | klingt: `ex_small` `wk_ember_leap` | – | ✓ |
| `ember_oath` | Abgleich | klingt: `wk_ember_leap` | – | ✓ |
| `ember_ring` | Abgleich | klingt: `imp_fire` | – | ✓ |
| `enrage` | Abgleich | still: klingt über den Zustand der Gestärkten (el_frenzy) | – | ✓ |
| `epicenter` | Abgleich | klingt: `wk_quake` | – | ✓ |
| `ether_throw` | Abgleich | klingt: `sp_throw` | – | ✓ |
| `execution` | Abgleich | klingt: `sh_step` `sh_exec` | – | ✓ |
| `execution_dash` | Abgleich | still: der Schritt klingt beim Wirken (sh_step) | – | ✓ |
| `execution_reset` | Abgleich | klingt: `sh_exec_reset` | – | ✓ |
| `explosion` | Abgleich | klingt: `ex_small` | – | ✓ |
| `ferry_fall` | Abgleich | klingt: `hs_skid` | – | ✓ |
| `ferryman` | Abgleich | klingt: `so_spark` | – | ✓ |
| `fg_judgement` | Abgleich | klingt: `swing_big` | – | ✓ |
| `final_link` | Abgleich | klingt: `chain_break` `wk_ember_leap` | – | ✓ |
| `fire_stolen` | Abgleich | klingt: `steam_hiss` | – | ✓ |
| `fireflies` | Abgleich | klingt: `foe_shield_on` | – | ✓ |
| `first_shadow` | Abgleich | klingt: `wk_first_shadow` | – | ✓ |
| `fix_spark` | Abgleich | klingt: `ch_anvil_hi` | – | ✓ |
| `flask_break` | Abgleich | klingt: `break_urn` | – | ✓ |
| `flask_empty` | Abgleich | klingt: `well_drop` | – | ✓ |
| `flask_gulp` | Abgleich | klingt: `potion` | – | ✓ |
| `flask_heal` | Abgleich | klingt: `foe_heal` | – | ✓ |
| `flask_set` | Abgleich | klingt: `ge_tap` | – | ✓ |
| `flood_burst` | Abgleich | klingt: `flood_burst` | – | ✓ |
| `flood_horn` | Abgleich | klingt: `sea_horn_flood` | – | ✓ |
| `fog_beam` | Abgleich | klingt: `foe_shield_on` | – | ✓ |
| `fog_step` | Abgleich | klingt: `foe_blink` | – | ✓ |
| `fold_step` | Abgleich | klingt: `foe_blink` | – | ✓ |
| `forge_slam` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | ✓ |
| `forge_strike` | Abgleich | klingt: `at_blow` | – | ✓ |
| `frost_beam` | Abgleich | klingt: `foe_heal` | – | ✓ |
| `frost_nova` | Abgleich | klingt: `ab_frost_nova` | – | ✓ |
| `frost_spread` | Abgleich | klingt: `imp_ice` | – | ✓ |
| `frozen_tear` | Abgleich | klingt: `ar_frost_echo` | – | ✓ |
| `fur_off` | Abgleich | klingt: `ge_strap` | – | ✓ |
| `fur_on` | Abgleich | klingt: `cloak_land` | – | ✓ |
| `fur_puff` | Abgleich | klingt: `mt_cloth` | – | ✓ |
| `gabion_break` | Abgleich | klingt: `wall_crumble` | – | ✓ |
| `gabion_drop` | Abgleich | klingt: `harvest_stone` | – | ✓ |
| `gabion_hit` | Abgleich | klingt: `wall_crumble` | – | ✓ |
| `gate_clang` | Abgleich | klingt: `guard_hit` | – | ✓ |
| `gate_slam` | Abgleich | klingt: `fg_slab` | – | ✓ |
| `gate_stuck` | Abgleich | klingt: `guard_break` | – | ✓ |
| `gate_swing` | Abgleich | klingt: `swing_big` | – | ✓ |
| `glass_clink` | Abgleich | klingt: `guard_hit` | – | ✓ |
| `grave_choir` | Abgleich | klingt: `imp_soul` | – | ✓ |
| `grave_grasp` | Abgleich | klingt: `so_grasp` | – | ✓ |
| `gravediggers` | Abgleich | klingt: `so_army_rise` | – | ✓ |
| `grief_burst` | Abgleich | klingt: `do_mirror_off` | – | ✓ |
| `gull_cry` | Abgleich | klingt: `sea_gull` | – | ✓ |
| `half_dark` | Abgleich | klingt: `wk_first_shadow` | – | ✓ |
| `hammer_beat` | Abgleich | klingt: `hit_metal` | – | ✓ |
| `hammer_fall` | Abgleich | klingt: `eh_hammer_fall` | – | ✓ |
| `hammer_hit` | Abgleich | klingt: `forge_hammer` | – | ✓ |
| `hand_bell` | Abgleich | klingt: `un_chime` | – | ✓ |
| `harpoon_haul` | Abgleich | klingt: `sh_stab` `swing_big` | – | ✓ |
| `harpoon_reel` | Abgleich | klingt: `td_reel` | Nachprüfung | ✓ ersetzt |
| `harvest` | Abgleich | klingt: `harvest_wood` | – | ✓ |
| `heal_beam` | Abgleich | klingt: `wk_bless` | – | ✓ |
| `heart_collapse` | Abgleich | klingt: `heart_collapse` | – | ✓ |
| `heart_fold` | Abgleich | klingt: `eh_fold_in` | – | ✓ |
| `hole_open` | Abgleich | klingt: `td_thaw` | Nachprüfung | ✓ ersetzt |
| `hollow_star` | Abgleich | klingt: `ar_rift_shut` `ar_star_hit` | – | ✓ |
| `home_bell` | Abgleich | klingt: `bell_tower` | – | ✓ |
| `hound_mourn` | Abgleich | klingt: `hs_hurt` | – | ✓ |
| `hound_whistle` | Abgleich | klingt: `hu_whistle` | – | ✓ |
| `house_bell` | Abgleich | klingt: `mo_bell` | – | ✓ |
| `howl` | Abgleich | klingt: `en_beast_attack` | – | ✓ |
| `hull_break` | Abgleich | klingt: `sea_hull` | – | ✓ |
| `hull_wash` | Abgleich | klingt: `flood_burst` | – | ✓ |
| `hunger` | Abgleich | klingt: `wk_hunger` | – | ✓ |
| `ice_break` | Abgleich | klingt: `mirror_break` | – | ✓ |
| `ice_climb` | Abgleich | klingt: `step_water` | – | ✓ |
| `ice_plunge` | Abgleich | klingt: `flood_burst` | – | ✓ |
| `ice_shell` | Abgleich | klingt: `imp_ice` | – | ✓ |
| `ice_slam` | Abgleich | klingt: `slam` | – | ✓ |
| `ignition` | Abgleich | klingt: `imp_fire` | – | ✓ |
| `impact_arcane_bolt` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_arcane_comet` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_arcane_lance` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_arcane_missile` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_arrow` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_bell_note` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_boat_hook` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_boulder` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_caught_net` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_chain_hook` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_crescent` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_crow` | Abgleich | klingt: `swing_light` | – | ✓ |
| `impact_crystal_charge` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_crystal_prism` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_cursed_page` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_dagger` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_decree` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_echo_stag` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_echo_tear` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_eclipse_orb` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_fire_bolt` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_fog_wisp` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_forge_spark` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_gate_plank` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_harpoon` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_heart_orb` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_heavy_arrow` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_heavy_bolt` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_house_key` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_ice_bolt` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_ice_needle` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_kettle_mallet` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_leash_bolas` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_lightning_bolt` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_link_hook` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_mirror_disc` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_mirror_shard` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_oracle_tear` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_rune_spark` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_shadow_bolt` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_shadow_scythe` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_smith_hammer` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_smoke_ball` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_snowball` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_soul_ray` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_soul_spark` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_sound_wave` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_spirit_bolt` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_syringe` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_thorn` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_tin_bowl` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_venom_dagger` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_verse_star` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_watch_bolt` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_water_bolt` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `impact_weaving_shuttle` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `iron_answer` | Abgleich | klingt: `wk_quake` `hit_metal` | – | ✓ |
| `iron_charge` | Abgleich | klingt: `gu_charge` | – | ✓ |
| `jackal_howl` | Abgleich | klingt: `en_beast_attack` | – | ✓ |
| `jar_burst` | Abgleich | klingt: `mirror_break` | – | ✓ |
| `jar_fill` | Abgleich | klingt: `do_mirror_on` | – | ✓ |
| `jar_shatter` | Abgleich | klingt: `mirror_break` | – | ✓ |
| `jar_spill` | Abgleich | klingt: `sp_throw` | – | ✓ |
| `judgement_leap` | Abgleich | klingt: `gu_leap` `gu_land` | – | ✓ |
| `keeper_dazzled` | Abgleich | klingt: `expose_in` | – | ✓ |
| `keeper_slam` | Abgleich | klingt: `slam` | – | ✓ |
| `kettle_beat` | Abgleich | klingt: `hu_kettle` | – | ✓ |
| `kettle_boom` | Abgleich | klingt: `hu_kettle_low` | – | ✓ |
| `kettle_broken` | Abgleich | klingt: `expose_in` | – | ✓ |
| `kettle_hit` | Abgleich | klingt: `pd_chime` | – | ✓ |
| `kettle_slam` | Abgleich | klingt: `slam` | – | ✓ |
| `kettle_smoke` | Abgleich | klingt: `steam_hiss` | – | ✓ |
| `key_lock` | Abgleich | klingt: `co_trap_snap` | – | ✓ |
| `key_turn` | Abgleich | klingt: `wk_clock` | – | ✓ |
| `keys_thrown` | Abgleich | klingt: `hu_keys` | – | ✓ |
| `king_shockwave` | Abgleich | klingt: `wk_quake` | – | ✓ |
| `kings_gate_stone` | Abgleich | klingt: `mt_rock` | – | ✓ |
| `kings_promise` | Abgleich | klingt: `gu_challenge` `wk_quake` | – | ✓ |
| `ladle_slam` | Abgleich | klingt: `slam` | – | ✓ |
| `ladle_smash` | Abgleich | klingt: `slam` | – | ✓ |
| `ladle_wave` | Abgleich | klingt: `flood_burst` | – | ✓ |
| `laid_to_rest` | Abgleich | klingt: `soul_release` | – | ✓ |
| `lament` | Abgleich | klingt: `so_lament` `ab_lament` | – | ✓ |
| `lament_round` | Abgleich | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) | – | ✓ |
| `last_breath` | Abgleich | klingt: `wk_choir` | – | ✓ |
| `last_ember` | Abgleich | klingt: `wk_ember_leap` `ex_small` | – | ✓ |
| `last_stand` | Abgleich | klingt: `revive` | – | ✓ |
| `last_watch` | Abgleich | klingt: `revive` | – | ✓ |
| `last_word` | Abgleich | klingt: `sh_claimed` | – | ✓ |
| `leash_crack` | Abgleich | klingt: `do_whip` | – | ✓ |
| `leash_fan` | Abgleich | klingt: `do_whip` | – | ✓ |
| `lens_beam` | Abgleich | klingt: `wk_mirror_beam` `imp_fire` | – | ✓ |
| `lens_open` | Abgleich | klingt: `li_turn` | – | ✓ |
| `lens_ready` | Abgleich | klingt: `wk_ready` | – | ✓ |
| `life_return` | Abgleich | klingt: `so_life` | – | ✓ |
| `light_burn` | Abgleich | klingt: `imp_fire` | – | ✓ |
| `light_fades` | Abgleich | klingt: `eh_light_fade` | – | ✓ |
| `light_lane` | Abgleich | klingt: `li_ping` | – | ✓ |
| `lightning_strike` | Abgleich | klingt: `lightning_strike` | – | ✓ |
| `link_break` | Abgleich | klingt: `ch_free` | – | ✓ |
| `link_haul` | Abgleich | klingt: `mb_chain_hit` | – | ✓ |
| `living_bark` | Abgleich | klingt: `wk_roots` | – | ✓ |
| `locks_open` | Abgleich | klingt: `chain_break` `wk_bless` | – | ✓ |
| `lullaby` | Abgleich | klingt: `wk_clock` `wk_bless` `ar_frost_echo` | – | ✓ |
| `lullaby_note` | Abgleich | klingt: `wk_clock` | – | ✓ |
| `lure_flare` | Abgleich | klingt: `co_trap_snap` | – | ✓ |
| `lure_throw` | Abgleich | klingt: `sp_throw` | – | ✓ |
| `mark` | Abgleich | klingt: `co_mark` | – | ✓ |
| `markprey` | Abgleich | klingt: `sh_mark` | – | ✓ |
| `marshal_call` | Abgleich | klingt: `co_taunt` | Nachprüfung | ✓ ersetzt |
| `marshal_stomp` | Abgleich | klingt: `slam` | – | ✓ |
| `mend_beam` | Abgleich | klingt: `foe_heal` | – | ✓ |
| `meteor_impact` | Abgleich | klingt: `ar_star_hit` | – | ✓ |
| `mill_brake` | Abgleich | klingt: `mill_grind` | – | ✓ |
| `mill_slam` | Abgleich | klingt: `slam` | – | ✓ |
| `millrun` | Abgleich | klingt: `wk_quake` | – | ✓ |
| `millstone_back` | Abgleich | klingt: `foe_heave` | – | ✓ |
| `millstone_crack` | Abgleich | klingt: `wall_crumble` | – | ✓ |
| `millstone_throw` | Abgleich | klingt: `foe_heave` | – | ✓ |
| `mirror_beam` | Abgleich | klingt: `wk_mirror_beam` | – | ✓ |
| `mirror_break` | Abgleich | klingt: `mirror_break` | – | ✓ |
| `mirror_catch` | Abgleich | klingt: `li_ping` | – | ✓ |
| `mirror_crack` | Abgleich | klingt: `mirror_break` | – | ✓ |
| `mirror_fade` | Abgleich | klingt: `do_mirror_off` | – | ✓ |
| `mirror_flash` | Abgleich | klingt: `wk_mirror_beam` `wk_clock` | – | ✓ |
| `mirror_knock` | Abgleich | klingt: `hit_metal` | – | ✓ |
| `mirror_ping` | Abgleich | klingt: `li_ping` | – | ✓ |
| `mirror_raise` | Abgleich | klingt: `do_mirror_on` | – | ✓ |
| `mirror_rise` | Abgleich | klingt: `do_fade_in` | – | ✓ |
| `mirror_shatter` | Abgleich | klingt: `mirror_break` | – | ✓ |
| `mirror_split` | Abgleich | klingt: `do_mirror_on` | – | ✓ |
| `mirror_step` | Abgleich | klingt: `foe_blink` | – | ✓ |
| `mirror_strike` | Abgleich | klingt: `mirror_break` | – | ✓ |
| `mirror_turn` | Abgleich | klingt: `li_crank` | – | ✓ |
| `mirror_ward` | Abgleich | klingt: `ward_deflect` | – | ✓ |
| `mist_step` | Abgleich | klingt: `foe_blink` | – | ✓ |
| `mist_veil` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | ✓ |
| `miststep` | Abgleich | klingt: `ab_miststep` | – | ✓ |
| `moth_flutter` | Abgleich | klingt: `mt_cloth` | – | ✓ |
| `moths_come` | Abgleich | klingt: `foe_summon` | – | ✓ |
| `mud_stuck` | Abgleich | klingt: `do_gurgle` | – | ✓ |
| `name_lantern` | Abgleich | klingt: `wk_bless` | – | ✓ |
| `needle_thread` | Abgleich | klingt: `sh_stab` | – | ✓ |
| `net_catch` | Abgleich | klingt: `co_trap_set` | – | ✓ |
| `net_throw` | Abgleich | klingt: `swing_light` | – | ✓ |
| `night_of_knives` | Abgleich | klingt: `sh_clone` `ab_night_of_knives` | – | ✓ |
| `oak_roots` | Abgleich | klingt: `wk_roots` | – | ✓ |
| `oath` | Abgleich | klingt: `shrine` | – | ✓ |
| `oath_alone` | Abgleich | klingt: `st_boon` | – | ✓ |
| `oath_fury` | Abgleich | klingt: `gu_wrath_wave` | – | ✓ |
| `oath_link` | Abgleich | klingt: `gu_oath` | – | ✓ |
| `obelisk_right` | Abgleich | klingt: `rune_on` | – | ✓ |
| `obelisk_wrong` | Abgleich | klingt: `rune_fail` | – | ✓ |
| `oil_flare` | Abgleich | klingt: `imp_fire` | – | ✓ |
| `oil_ignite` | Abgleich | klingt: `imp_fire` | – | ✓ |
| `one_light` | Abgleich | klingt: `wk_bless` | – | ✓ |
| `open_eye` | Abgleich | klingt: `wk_ready_arc` | – | ✓ |
| `open_eye_strike` | Abgleich | klingt: `wk_eye` | – | ✓ |
| `oven_heart` | Abgleich | klingt: `imp_fire` | – | ✓ |
| `pass_through` | Abgleich | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) | – | ✓ |
| `pearl_coat` | Abgleich | klingt: `sh_absorb` `harvest_pearl` | – | ✓ |
| `pennant_throw` | Abgleich | klingt: `sp_throw` | – | ✓ |
| `perfect_dodge` | Abgleich | still: klingt zusammen mit dem Verfehlen (pd_in, pd_chime) | – | ✓ |
| `phase_burst` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `plague_burst` | Abgleich | klingt: `imp_poison` | – | ✓ |
| `poison_leap` | Abgleich | klingt: `imp_poison` | – | ✓ |
| `portal_pull` | Abgleich | klingt: `portal` | – | ✓ |
| `potion` | Abgleich | klingt: `potion` | – | ✓ |
| `powder_backfire` | Abgleich | klingt: `ex_small` | – | ✓ |
| `powder_blast` | Abgleich | klingt: `ex_small` | – | ✓ |
| `powder_hop` | Abgleich | klingt: `ex_small` | – | ✓ |
| `prey_claimed` | Abgleich | klingt: `sh_claimed` | – | ✓ |
| `prism_catch` | Abgleich | klingt: `by_magic` | – | ✓ |
| `prism_tear` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `pump_open` | Abgleich | klingt: `do_gurgle` | – | ✓ |
| `quarter_shiver` | Abgleich | klingt: `do_gasp` | – | ✓ |
| `raise_broken` | Abgleich | klingt: `do_whip` | – | ✓ |
| `raise_thread` | Abgleich | klingt: `foe_heal` | – | ✓ |
| `raise_up` | Abgleich | klingt: `revive` | – | ✓ |
| `rally` | Abgleich | still: klingt über den Zustand der Gestärkten (el_frenzy) | – | ✓ |
| `raven_step` | Abgleich | klingt: `foe_blink` | – | ✓ |
| `regen` | Abgleich | klingt: `foe_heal` | – | ✓ |
| `reload_start` | Abgleich | klingt: `hu_crank` | – | ✓ |
| `requiem` | Abgleich | klingt: `so_requiem_hit` `ab_requiem` | – | ✓ |
| `rest` | Abgleich | klingt: `campfire_rest` | – | ✓ |
| `rift_close` | Abgleich | klingt: `rift_close` | – | ✓ |
| `rivet_arc` | Abgleich | klingt: `sp_throw` | – | ✓ |
| `runa_flood` | Abgleich | klingt: `flood_burst` `wk_bless` | – | ✓ |
| `rune_off` | Abgleich | klingt: `rune_off` | – | ✓ |
| `rune_on` | Abgleich | klingt: `rune_on` | – | ✓ |
| `rune_ring` | Abgleich | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) | – | ✓ |
| `salvage` | Abgleich | klingt: `harvest_pearl` | – | ✓ |
| `scales_tip` | Abgleich | klingt: `scales_tip` | – | ✓ |
| `scarecrow_wakes` | Abgleich | klingt: `harvest_wood` | – | ✓ |
| `scope_glint` | Abgleich | klingt: `by_magic` | – | ✓ |
| `scythe_slam` | Abgleich | klingt: `slam` | – | ✓ |
| `sea_back` | Abgleich | klingt: `boss_drowned_oracle_tide` | – | ✓ |
| `seal_break` | Abgleich | klingt: `seal_break` | – | ✓ |
| `seal_complete` | Abgleich | klingt: `fg_seal_done` | – | ✓ |
| `set_ash_voices` | Abgleich | klingt: `imp_fire` | – | ✓ |
| `set_last_oath` | Abgleich | klingt: `wk_bless` | – | ✓ |
| `shackle_break` | Abgleich | klingt: `chain_break` | – | ✓ |
| `shackle_throw` | Abgleich | klingt: `mb_hook_throw` | – | ✓ |
| `shadow_cut` | Abgleich | klingt: `sh_stab` | – | ✓ |
| `shadow_echo_leap` | Abgleich | klingt: `wk_shade_leap` | – | ✓ |
| `shadow_echo_strike` | Abgleich | still: steckt im Sprung davor (wk_shade_leap) | – | ✓ |
| `shadowstep` | Abgleich | klingt: `foe_blink` | – | ✓ |
| `shadowstrike` | Abgleich | klingt: `sh_step` `sh_stab` | – | ✓ |
| `shell_clang` | Abgleich | klingt: `guard_hit` | – | ✓ |
| `shield` | Abgleich | still: klingt am Zustand: foe_shield_on, sh_gain, co_ward | – | ✓ |
| `shield_bash` | Abgleich | klingt: `ab_shield_bash` | – | ✓ |
| `shield_break` | Abgleich | still: nennt nur die Ursache; der Sturz danach klingt danach (hs_snared, at_ward_break) | – | ✓ |
| `shield_crush` | Abgleich | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) | – | ✓ |
| `shield_gain` | Abgleich | still: klingt am Zustand: foe_shield_on, sh_gain, co_ward | – | ✓ |
| `shot_absorbed` | Abgleich | klingt: `sh_absorb` | – | ✓ |
| `shriek` | Abgleich | klingt: `en_caster_hurt` | – | ✓ |
| `shrine_bless` | Abgleich | klingt: `shrine` | – | ✓ |
| `shutter_lowered` | Abgleich | klingt: `mo_shutter` | – | ✓ |
| `shutter_open` | Abgleich | klingt: `mo_shutter` | – | ✓ |
| `shutter_slam` | Abgleich | klingt: `mo_shutter` | – | ✓ |
| `signal_lit` | Abgleich | klingt: `sea_fire` | – | ✓ |
| `slam` | Abgleich | klingt: `slam` | – | ✓ |
| `smith_fall` | Abgleich | klingt: `bd_heavy` | – | ✓ |
| `snare_burst` | Abgleich | klingt: `sh_snare_snap` | – | ✓ |
| `snare_line` | Abgleich | klingt: `do_whip` | – | ✓ |
| `snare_snap` | Abgleich | klingt: `mb_snare_snap` | – | ✓ |
| `snow_burst` | Abgleich | klingt: `fr_snowfall` | – | ✓ |
| `snow_gust` | Abgleich | still: Böen im laufenden Sturm; den Sturm hört man seit seinem Beginn (blizzard) | – | ✓ |
| `snow_load` | Abgleich | klingt: `fr_snowfall` | – | ✓ |
| `snow_plough` | Abgleich | klingt: `wk_quake` `imp_ice` | – | ✓ |
| `snow_step` | Abgleich | klingt: `foe_blink` | – | ✓ |
| `snuff_throw` | Abgleich | klingt: `swing_light` | – | ✓ |
| `song_ends` | Abgleich | klingt: `do_mirror_off` | – | ✓ |
| `soot_burst` | Abgleich | klingt: `sp_smoke_burst` | – | ✓ |
| `soul_bind` | Abgleich | klingt: `so_bind` | – | ✓ |
| `soul_choir` | Abgleich | klingt: `wk_choir` | – | ✓ |
| `soul_drain` | Abgleich | klingt: `blood_rite` | – | ✓ |
| `soul_exchange` | Abgleich | klingt: `so_exchange` | – | ✓ |
| `soul_link` | Abgleich | klingt: `so_bind` | – | ✓ |
| `soul_release` | Abgleich | klingt: `soul_release` | – | ✓ |
| `soul_return` | Abgleich | klingt: `so_exchange` | – | ✓ |
| `soul_rise` | Abgleich | klingt: `so_army_rise` | – | ✓ |
| `soul_wave` | Abgleich | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) | – | ✓ |
| `soulbell` | Abgleich | still: klingt beim Wirken (sp_soulbell_hit) | – | ✓ |
| `spirit_arrival` | Abgleich | klingt: `so_drum` | – | ✓ |
| `splash` | Abgleich | klingt: `step_water` | – | ✓ |
| `splinter_hail` | Abgleich | klingt: `break_object` | – | ✓ |
| `stag_call` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | ✓ |
| `stakes_break` | Abgleich | klingt: `break_barrel` | – | ✓ |
| `stakes_hit` | Abgleich | klingt: `break_object` | – | ✓ |
| `star_steps` | Abgleich | klingt: `ar_blink` | – | ✓ |
| `steam` | Abgleich | klingt: `steam_hiss` | – | ✓ |
| `steward_kneels` | Abgleich | klingt: `shrine` | – | ✓ |
| `stone_break` | Abgleich | klingt: `wall_crumble` | – | ✓ |
| `stone_crack` | Abgleich | klingt: `wall_crumble` | – | ✓ |
| `stone_rise` | Abgleich | klingt: `wall_crumble` | – | ✓ |
| `stores_toss` | Abgleich | klingt: `sp_throw` | – | ✓ |
| `straw_slam` | Abgleich | klingt: `slam` | – | ✓ |
| `summon_circle` | Abgleich | klingt: `foe_summon` | – | ✓ |
| `summon_fade` | Abgleich | klingt: `sum_out` | – | ✓ |
| `sun_falls` | Abgleich | klingt: `wk_bless` | – | ✓ |
| `surge_cast` | Abgleich | klingt: `wk_surge` | – | ✓ |
| `surge_ready` | Abgleich | klingt: `wk_ready_arc` | – | ✓ |
| `syn_blood_rite` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | ✓ |
| `syn_charged_bulwark` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | ✓ |
| `syn_collapse` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | ✓ |
| `syn_firestorm` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | ✓ |
| `syn_landslide` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | ✓ |
| `syn_mist_reaping` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | ✓ |
| `syn_overload` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | ✓ |
| `syn_pincer` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | ✓ |
| `syn_shadowburn` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | ✓ |
| `syn_shatter` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | ✓ |
| `syn_soul_harvest` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | ✓ |
| `syn_soulstorm` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | ✓ |
| `syn_steam_burst` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | ✓ |
| `syn_thunderstorm` | Abgleich | klingt: `lightning_strike` | – | ✓ |
| `syn_toxic_blast` | Abgleich | still: klingt über das eigene Ereignis des Zusammenspiels (sy_*) | – | ✓ |
| `taunt` | Abgleich | klingt: `co_taunt` | – | ✓ |
| `thaw` | Abgleich | klingt: `td_thaw` | – | ✓ |
| `thorn_burst` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | ✓ |
| `thorn_snare` | Abgleich | still: nennt nur die Ursache; der Sturz danach klingt danach (hs_snared, at_ward_break) | – | ✓ |
| `thorns` | Abgleich | klingt: `wk_thorns` | – | ✓ |
| `thread_pull` | Abgleich | klingt: `swing_big` `sh_stab` | – | ✓ |
| `tide_call` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | ✓ |
| `tide_step` | Abgleich | klingt: `do_fade_in` | – | ✓ |
| `tomb_sleep` | Abgleich | klingt: `wall_crumble` | – | ✓ |
| `tomb_wake` | Abgleich | klingt: `wall_crumble` | – | ✓ |
| `totem_slam` | Abgleich | klingt: `slam` | – | ✓ |
| `tower_glare` | Abgleich | klingt: `beam_ignite` | – | ✓ |
| `tower_shot` | Abgleich | klingt: `pj_bow` | – | ✓ |
| `tower_turn` | Abgleich | klingt: `li_turn` | – | ✓ |
| `track_read` | Abgleich | klingt: `lore_read` | – | ✓ |
| `trade` | Abgleich | klingt: `trade` | – | ✓ |
| `trap_bite` | Abgleich | klingt: `co_trap_snap` | – | ✓ |
| `trap_snap` | Abgleich | klingt: `co_trap_snap` | – | ✓ |
| `trap_toss` | Abgleich | klingt: `co_trap_set` | – | ✓ |
| `twin_found` | Abgleich | klingt: `expose_in` | – | ✓ |
| `two_shadows` | Abgleich | klingt: `wk_ready_dark` | – | ✓ |
| `tyrants_chain` | Abgleich | klingt: `chain_break` `imp_fire` | – | ✓ |
| `unwritten_name` | Abgleich | klingt: `wk_names` | – | ✓ |
| `unyielding` | Abgleich | klingt: `cs_guardian` `gu_unyielding` | – | ✓ |
| `veil_torn` | Abgleich | klingt: `mo_tear` | – | ✓ |
| `venom_fan` | Abgleich | klingt: `sh_fan` | – | ✓ |
| `vigil_done` | Abgleich | klingt: `campfire_rest` | – | ✓ |
| `void_implosion` | Abgleich | klingt: `ar_rift_shut` | – | ✓ |
| `void_sweep` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | ✓ |
| `wager_blow` | Abgleich | klingt: `dice` `wk_ready` | – | ✓ |
| `wager_ward` | Abgleich | klingt: `dice` `sh_gain` | – | ✓ |
| `wall_crash` | Abgleich | klingt: `wall_crash` | – | ✓ |
| `wall_crumble` | Abgleich | klingt: `wall_crumble` | – | ✓ |
| `ward` | Abgleich | klingt: `sh_gain` | – | ✓ |
| `ward_beam` | Abgleich | klingt: `co_ward` | – | ✓ |
| `warden_sinks` | Abgleich | klingt: `flood_burst` | – | ✓ |
| `warden_slip` | Abgleich | klingt: `hs_skid` | – | ✓ |
| `warding_banner` | Abgleich | klingt: `gu_banner` | – | ✓ |
| `warmth_drain` | Abgleich | klingt: `foe_heal` | – | ✓ |
| `warmth_free` | Abgleich | klingt: `campfire_rest` | – | ✓ |
| `washed` | Abgleich | klingt: `step_water` | – | ✓ |
| `water_burst` | Abgleich | klingt: `flood_burst` | – | ✓ |
| `water_lash` | Abgleich | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) | – | ✓ |
| `water_wave` | Abgleich | klingt: `flood_burst` | – | ✓ |
| `weave_frays` | Abgleich | klingt: `ge_strap` | – | ✓ |
| `weld_beam` | Abgleich | klingt: `steam_hiss` | – | ✓ |
| `white_heat_nova` | Abgleich | klingt: `at_white` | – | ✓ |
| `white_trail_hoof` | Abgleich | klingt: `hoof_step` `wk_quake` | – | ✓ |
| `wish` | Abgleich | klingt: `well_drop` | – | ✓ |
| `wisp_touch` | Abgleich | klingt: `soul_release` | – | ✓ |
| `wrath_of_oath` | Abgleich | klingt: `ab_wrath_of_oath` | – | ✓ |
| `wrath_wave` | Abgleich | klingt: `wk_quake` | – | ✓ |

### Fläche
275 Einträge: 256 klingen, 19 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `aftershock` | Abgleich | still: klingt mit dem Nachbeben (fx aftershock, gu_rift) | – | ✓ |
| `anchor_drag` | Abgleich | klingt: `dg_ground` `ch_yank` | Nachprüfung | ✓ ersetzt |
| `anchor_fall` | Abgleich | klingt: `dg_ground` `at_land` | – | ✓ |
| `antler_roots` | Abgleich | klingt: `dg_ground` `boss_hollow_stag_roots` | – | ✓ |
| `arrow_mark` | Abgleich | klingt: `dg_ground` `arrow_rain` | – | ✓ |
| `arrow_rain` | Abgleich | klingt: `dg_ground` `arrow_rain` | – | ✓ |
| `arrow_volley` | Abgleich | klingt: `dg_ground` `arrow_rain` | – | ✓ |
| `ash_meteor` | Abgleich | klingt: `dg_ground` `at_meteor_fall` `meteor_impact` | – | ✓ |
| `ash_ring` | Abgleich | klingt: `dg_ground` `imp_fire` | – | ✓ |
| `banner_circle` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `banner_ring` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `baptism_burst` | Abgleich | klingt: `dg_ground` `do_gurgle` `boss_drowned_oracle_geyser` | – | ✓ |
| `baptism_pool` | Abgleich | klingt: `dg_ground` `boss_drowned_oracle_geyser` | – | ✓ |
| `barrel_ring` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `barrel_run` | Abgleich | klingt: `dg_ground` `sea_barrels` | Nachprüfung | ✓ ersetzt |
| `bath_ice` | Abgleich | klingt: `imp_ice` | – | ✓ |
| `bath_refuge` | Abgleich | still: sicherer Platz, zeigt nur, wo man stehen kann | – | ✓ |
| `beat_hammer` | Abgleich | klingt: `slam` `hit_metal` | – | ✓ |
| `bell_circle` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `bell_frame` | Abgleich | still: keine Fläche, sondern das Gestell der Glocke im Hof; sie klingt als home_bell | – | ✓ |
| `bell_ring` | Abgleich | klingt: `dg_ground` `fg_ring` | – | ✓ |
| `bell_toll` | Abgleich | klingt: `bell_tower` | – | ✓ |
| `bell_tone` | Abgleich | klingt: `dg_ground` `mo_bell` | – | ✓ |
| `bell_weight` | Abgleich | klingt: `dg_ground` `at_land` | – | ✓ |
| `belly_landing` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `black_candles` | Abgleich | klingt: `dg_ground` `mt_cloth` | – | ✓ |
| `blind_swing` | Abgleich | klingt: `dg_ground` `swing_big` `mt_cloth` | – | ✓ |
| `blizzard` | Abgleich | klingt: `zl_frost` | – | ✓ |
| `boarding_rush` | Abgleich | klingt: `dg_ground` `un_crowd` | Nachprüfung | ✓ ersetzt |
| `bolt_rack` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `bow_wave` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `bucket_wave` | Abgleich | klingt: `dg_ground` `imp_ice` | – | ✓ |
| `bulwark` | Abgleich | klingt: `zl_ward` | – | ✓ |
| `burning_ground` | Abgleich | klingt: `zl_fire` | – | ✓ |
| `caltrops` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `cane_back` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `cannon_fall` | Abgleich | klingt: `dg_ground` `ex_small` | – | ✓ |
| `carpet_run` | Abgleich | klingt: `dg_ground` `swing_big` `mt_cloth` | – | ✓ |
| `chain_hand` | Abgleich | klingt: `dg_ground` `mb_chain_hit` | – | ✓ |
| `chain_lash` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `chain_link` | Abgleich | klingt: `dg_ground` `wall_crash` | – | ✓ |
| `chain_peg` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `chain_pull` | Abgleich | still: Zug der Kette: Rasseln und Ruck klingen als Effekt (chain_rattle, chain_yank); der Ring leuchtet nur | – | ✓ |
| `chain_ring` | Abgleich | klingt: `dg_ground` `hit_metal` | – | ✓ |
| `chain_roll` | Abgleich | klingt: `dg_ground` `ab_hs_charge` | – | ✓ |
| `cloth_gust` | Abgleich | klingt: `dg_ground` `swing_big` | – | ✓ |
| `coal_spill` | Abgleich | klingt: `dg_ground` `imp_fire` | – | ✓ |
| `coast_fire` | Abgleich | klingt: `zl_fire` | – | ✓ |
| `cobble_burst` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `cold_spring` | Abgleich | klingt: `dg_ground` `imp_ice` `zl_frost` | – | ✓ |
| `cracker` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `crowd_run` | Abgleich | klingt: `dg_ground` `un_crowd` | – | ✓ |
| `crystal_mine` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `curtain_pull` | Abgleich | klingt: `dg_ground` `gate_veil_close` `mt_cloth` | Nachprüfung | ✓ ersetzt |
| `curtain_snap` | Abgleich | klingt: `dg_ground` `swing_big` `mt_cloth` | – | ✓ |
| `dark_ring` | Abgleich | klingt: `dg_ground` `imp_dark` | – | ✓ |
| `dawn_flash` | Abgleich | klingt: `dg_ground` `mt_cloth` | – | ✓ |
| `dawn_lantern` | Abgleich | still: wandert als Lichtkreis mit der Laterne; Entzünden und Verlöschen klingen (bowl_lit, cover_closed) | – | ✓ |
| `daylight_beam` | Abgleich | klingt: `mo_light` | – | ✓ |
| `daylight_pool` | Abgleich | klingt: `mo_light` | – | ✓ |
| `deck_fog` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `disc_flash` | Abgleich | klingt: `dg_ground` `imp_arcane` `mt_cloth` | – | ✓ |
| `drop_hammer` | Abgleich | klingt: `at_land` | – | ✓ |
| `drowning_flood` | Abgleich | klingt: `dg_ground` `do_drain` `do_pull_loop` | – | ✓ |
| `drum_circle` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `earth_mound` | Abgleich | klingt: `dg_ground` `un_dig` | – | ✓ |
| `echo_embers` | Abgleich | klingt: `dg_ground` `imp_fire` `zl_fire` | – | ✓ |
| `echo_flood` | Abgleich | klingt: `dg_ground` `boss_drowned_oracle_tide` `do_wave_loop` | – | ✓ |
| `echo_hammer` | Abgleich | klingt: `dg_ground` `eh_hammer_fall` `boss_ash_tyrant_hammer` | – | ✓ |
| `echo_shockring` | Abgleich | klingt: `dg_ground` `slam` | – | ✓ |
| `echo_stag_lane` | Abgleich | klingt: `dg_ground` `ab_hs_charge` `imp_soul` | – | ✓ |
| `echo_wave` | Abgleich | klingt: `dg_ground` `fg_slab` | – | ✓ |
| `eclipse_burst` | Abgleich | klingt: `dg_ground` `eclipse_blast` | – | ✓ |
| `eclipse_dark` | Abgleich | klingt: `dg_ground` `eh_dark_bite` `boss_open` `eh_dark_loop` | – | ✓ |
| `eclipse_ring` | Abgleich | klingt: `dg_ground` `fg_ring` | – | ✓ |
| `eclipse_void` | Abgleich | klingt: `dg_ground` `eclipse_blast` `zl_dark` | – | ✓ |
| `eclipse_wave` | Abgleich | klingt: `dg_ground` `fg_blade_run` | – | ✓ |
| `eel_wake` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `ember_burst` | Abgleich | klingt: `dg_ground` `imp_fire` | – | ✓ |
| `ember_pool` | Abgleich | klingt: `dg_ground` `imp_fire` `zl_fire` | – | ✓ |
| `ether_cloud` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `fallen_light` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `falling_cloth` | Abgleich | klingt: `dg_ground` `slam` | – | ✓ |
| `fetch_mark` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `field_dressing` | Abgleich | klingt: `ge_strap` | – | ✓ |
| `fire_burst` | Abgleich | klingt: `ex_small` | – | ✓ |
| `fire_pool` | Abgleich | klingt: `dg_ground` `imp_fire` `zl_fire` | – | ✓ |
| `fire_trail` | Abgleich | klingt: `zl_fire` | – | ✓ |
| `firebomb` | Abgleich | klingt: `ex_small` `imp_fire` | – | ✓ |
| `fish_net` | Abgleich | klingt: `dg_ground` `slam` | – | ✓ |
| `flame_circle` | Abgleich | klingt: `zl_fire` | – | ✓ |
| `flame_mantle` | Abgleich | klingt: `zl_fire` | – | ✓ |
| `flask_glow` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `floor_thread` | Abgleich | klingt: `dg_ground` `co_trap_set` | – | ✓ |
| `fog_hands` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `fog_song` | Abgleich | klingt: `dg_ground` `wk_pull_loop` | – | ✓ |
| `fold_exit` | Abgleich | klingt: `dg_ground` `imp_dark` | – | ✓ |
| `fold_scar` | Abgleich | klingt: `dg_ground` `imp_dark` `zl_dark` | – | ✓ |
| `forge_embers` | Abgleich | klingt: `dg_ground` `imp_fire` | – | ✓ |
| `frost_echo` | Abgleich | klingt: `ar_frost_echo` | – | ✓ |
| `frost_field` | Abgleich | klingt: `zl_frost` | – | ✓ |
| `frost_thread` | Abgleich | klingt: `dg_ground` `imp_ice` | – | ✓ |
| `frost_trail` | Abgleich | klingt: `zl_frost` | – | ✓ |
| `frostflask` | Abgleich | klingt: `imp_ice` | – | ✓ |
| `fuse_charge` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `fuse_line` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `gabion` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `gavel_fall` | Abgleich | klingt: `dg_ground` `un_gavel` | – | ✓ |
| `gaze_beam` | Abgleich | klingt: `dg_ground` `beam_ignite` `beam_out` `zl_beam` | – | ✓ |
| `geyser` | Abgleich | klingt: `dg_ground` `do_gurgle` `boss_drowned_oracle_geyser` | – | ✓ |
| `glow_plate` | Abgleich | klingt: `dg_ground` `steam_hiss` | – | ✓ |
| `grave_crack` | Abgleich | klingt: `slam` | – | ✓ |
| `grave_hands` | Abgleich | klingt: `so_grasp_tick` | – | ✓ |
| `grief_ring` | Abgleich | klingt: `dg_ground` `imp_ice` `mt_cloth` | – | ✓ |
| `ground_wave` | Abgleich | klingt: `dg_ground` `fg_slab` | – | ✓ |
| `hand_mirror` | Abgleich | klingt: `zl_beam` | – | ✓ |
| `heart_counter_ring` | Abgleich | klingt: `dg_ground` `eh_nova2` | – | ✓ |
| `heart_ring` | Abgleich | klingt: `dg_ground` `eh_nova2` | – | ✓ |
| `hex` | Abgleich | klingt: `dg_ground` `imp_dark` | – | ✓ |
| `hoof_ring` | Abgleich | klingt: `dg_ground` `slam` | – | ✓ |
| `hook_ring` | Abgleich | klingt: `dg_ground` `at_land` `mt_cloth` | – | ✓ |
| `hot_chain` | Abgleich | klingt: `dg_ground` `imp_fire` `hit_metal` `zl_fire` | – | ✓ |
| `hot_wax` | Abgleich | klingt: `dg_ground` `imp_fire` | – | ✓ |
| `hunting_fissure` | Abgleich | klingt: `dg_ground` `boss_ash_tyrant_fissure` `zl_fire` | – | ✓ |
| `ice_burst` | Abgleich | klingt: `dg_ground` `imp_ice` | – | ✓ |
| `ice_crack` | Abgleich | klingt: `dg_ground` `fg_slab` | – | ✓ |
| `ice_flood` | Abgleich | klingt: `boss_drowned_oracle_tide` | – | ✓ |
| `ice_ground` | Abgleich | klingt: `zl_frost` | – | ✓ |
| `ice_hole` | Abgleich | klingt: `fg_slab` | – | ✓ |
| `ice_spikes` | Abgleich | klingt: `dg_ground` `imp_ice` | – | ✓ |
| `icicle` | Abgleich | klingt: `dg_ground` `imp_ice` | – | ✓ |
| `iron_snare` | Abgleich | klingt: `dg_ground` `mb_snare_set` | – | ✓ |
| `jar_beam` | Abgleich | klingt: `dg_ground` `beam_ignite` `zl_beam` | – | ✓ |
| `jar_glow` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `jar_shard` | Abgleich | klingt: `dg_ground` `by_sharp` | – | ✓ |
| `judgement_mark` | Abgleich | klingt: `zl_dark` | – | ✓ |
| `judgement_pull` | Abgleich | klingt: `wk_pull_loop` | – | ✓ |
| `kettle_count` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `kettle_roll` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `kettle_wave` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `keys_landing` | Abgleich | klingt: `dg_ground` `hu_keys` `mt_cloth` | Nachprüfung | ✓ ersetzt |
| `lamp_light` | Abgleich | klingt: `campfire_rest` | Nachprüfung | ✓ ersetzt |
| `lantern_ring` | Abgleich | klingt: `dg_ground` `imp_fire` | – | ✓ |
| `lava_fissure` | Abgleich | klingt: `dg_ground` `boss_ash_tyrant_fissure` `zl_fire` | – | ✓ |
| `lava_flood` | Abgleich | klingt: `dg_ground` `boss_ash_tyrant_fissure` `zl_roll` | – | ✓ |
| `leap_landing` | Abgleich | klingt: `dg_ground` `at_leap_fall` `at_land` | – | ✓ |
| `lens_spot` | Abgleich | klingt: `dg_ground` `imp_fire` `mt_cloth` | – | ✓ |
| `life_thread` | Abgleich | still: jeder Puls heilt hörbar (heal) | – | ✓ |
| `light_drop` | Abgleich | klingt: `dg_ground` `imp_fire` | – | ✓ |
| `lightning_strike` | Abgleich | klingt: `dg_ground` `lightning_strike` | – | ✓ |
| `linn_lantern` | Abgleich | klingt: `zl_fire` | – | ✓ |
| `lock_snap` | Abgleich | klingt: `dg_ground` `un_lock` | – | ✓ |
| `lone_light` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `lure` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `lure_snap` | Abgleich | klingt: `dg_ground` `co_trap_snap` | – | ✓ |
| `march_step` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `mast_fall` | Abgleich | klingt: `dg_ground` `sea_hull` | Nachprüfung | ✓ ersetzt |
| `maw` | Abgleich | klingt: `wk_pull_loop` | – | ✓ |
| `meteor` | Abgleich | klingt: `ar_star_hit` | – | ✓ |
| `mill_floor` | Abgleich | still: Teil des Bodens; was dort geschieht, klingt über mill_turn und mill_brake | – | ✓ |
| `mill_turn` | Abgleich | klingt: `mill_grind` | – | ✓ |
| `millstone` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `millstone_drop` | Abgleich | klingt: `dg_ground` `at_land` | – | ✓ |
| `millstone_path` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `mirror_ambush` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `mirror_burst` | Abgleich | klingt: `dg_ground` `imp_ice` | – | ✓ |
| `mirror_glare` | Abgleich | klingt: `beam_ignite` | – | ✓ |
| `mirror_ray` | Abgleich | klingt: `dg_ground` `pd_chime` `mt_cloth` | – | ✓ |
| `mirror_shade` | Abgleich | klingt: `dg_ground` `do_mirror_off` `mt_cloth` | – | ✓ |
| `moth_dust` | Abgleich | klingt: `imp_poison` `zl_poison` | – | ✓ |
| `mud_flat` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `net_row` | Abgleich | klingt: `dg_ground` `slam` | – | ✓ |
| `oath_ring` | Abgleich | still: klingt beim Wirken und beim Auslösen (gu_oath, sh_mark, sh_snare_*, so_army_rise) | – | ✓ |
| `oil_fire` | Abgleich | klingt: `imp_fire` `zl_fire` | – | ✓ |
| `oil_puddle` | Abgleich | klingt: `step_water` | – | ✓ |
| `oil_splash` | Abgleich | klingt: `imp_poison` | – | ✓ |
| `open_graves` | Abgleich | still: klingt beim Wirken und beim Auslösen (gu_oath, sh_mark, sh_snare_*, so_army_rise) | – | ✓ |
| `open_lens` | Abgleich | klingt: `dg_ground` `shrine` `mt_cloth` | – | ✓ |
| `pennant_drop` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `plank_burst` | Abgleich | klingt: `dg_ground` `slam` | – | ✓ |
| `plinth_ice` | Abgleich | klingt: `dg_ground` `imp_ice` | – | ✓ |
| `poison_pool` | Abgleich | klingt: `dg_ground` `pool_poison` `zl_poison` | – | ✓ |
| `pounce_landing` | Abgleich | klingt: `dg_ground` `at_land` | – | ✓ |
| `powder_barrel` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `prey_mark` | Abgleich | still: klingt beim Wirken und beim Auslösen (gu_oath, sh_mark, sh_snare_*, so_army_rise) | – | ✓ |
| `prism_ray` | Abgleich | klingt: `beam_ignite` | – | ✓ |
| `protect_field` | Abgleich | klingt: `zl_ward` | – | ✓ |
| `quake` | Abgleich | klingt: `dg_ground` `slam` | – | ✓ |
| `raven_dive` | Abgleich | klingt: `dg_ground` `mb_ravens_dive` | – | ✓ |
| `reload_crank` | Abgleich | klingt: `dg_ground` `hu_crank` | – | ✓ |
| `rift` | Abgleich | klingt: `dg_ground` `imp_dark` | – | ✓ |
| `ring_blow` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `rivet` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `rockfall` | Abgleich | klingt: `dg_ground` `slam` | – | ✓ |
| `roof_slide` | Abgleich | klingt: `dg_ground` `at_land` | – | ✓ |
| `rust_ring` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `safe_bubble` | Abgleich | klingt: `dg_ground` `zl_ward` | – | ✓ |
| `sea_back` | Abgleich | klingt: `do_gurgle` | – | ✓ |
| `sea_lure` | Abgleich | klingt: `wk_pull_loop` | – | ✓ |
| `sea_stream` | Abgleich | still: Strömung im offenen Wasser; an Bord klingen Riemen und Wellen (sea.ts, Rowing) | – | ✓ |
| `seal` | Abgleich | klingt: `dg_ground` `seal_appear` `fg_seal_on` | – | ✓ |
| `set_trap` | Abgleich | klingt: `co_trap_set` | – | ✓ |
| `shackle` | Abgleich | klingt: `dg_ground` `hit_metal` | – | ✓ |
| `shackle_chain` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `shade_cloth` | Abgleich | still: klingt über sein eigenes Ereignis: cover_closed | – | ✓ |
| `shade_falling` | Abgleich | klingt: `mt_cloth` | – | ✓ |
| `shade_mist` | Abgleich | klingt: `zl_dark` | – | ✓ |
| `shadow_echo` | Abgleich | klingt: `imp_dark` | – | ✓ |
| `shadow_pool` | Abgleich | klingt: `dg_ground` `imp_dark` `zl_dark` | – | ✓ |
| `shadow_snare` | Abgleich | still: klingt beim Wirken und beim Auslösen (gu_oath, sh_mark, sh_snare_*, so_army_rise) | – | ✓ |
| `shard_line` | Abgleich | klingt: `dg_ground` `beam_ignite` | – | ✓ |
| `shard_wave` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `shared_light` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `shell_open` | Abgleich | klingt: `mirror_break` | – | ✓ |
| `signal_light` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `sky_tear` | Abgleich | klingt: `lightning_strike` | – | ✓ |
| `sled_stove` | Abgleich | klingt: `zl_fire` | – | ✓ |
| `sledge_run` | Abgleich | klingt: `dg_ground` `ab_hs_charge` | – | ✓ |
| `smoke` | Abgleich | klingt: `sp_smoke_burst` `zl_dark` | – | ✓ |
| `smoke_fill` | Abgleich | klingt: `sp_smoke_burst` `zl_dark` | – | ✓ |
| `smoke_trail` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `snare` | Abgleich | klingt: `co_trap_set` `co_trap_snap` | – | ✓ |
| `sniper_line` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `snow_heap` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `snow_load` | Abgleich | klingt: `dg_ground` `slam` | – | ✓ |
| `snow_mound` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `snow_ring` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `snuff` | Abgleich | klingt: `dg_ground` `imp_dark` | – | ✓ |
| `soul_well` | Abgleich | klingt: `so_well_tick` `zl_ward` | – | ✓ |
| `sound_burst` | Abgleich | klingt: `dg_ground` `sea_bell` | – | ✓ |
| `sound_crack` | Abgleich | klingt: `dg_ground` `fg_slab` | – | ✓ |
| `sound_lee` | Abgleich | klingt: `dg_ground` `co_ward` | Nachprüfung | ✓ ersetzt |
| `sound_ring` | Abgleich | klingt: `dg_ground` `sea_bell` | – | ✓ |
| `stakes` | Abgleich | klingt: `harvest_wood` | – | ✓ |
| `stone_calm` | Abgleich | klingt: `sh_gain` | – | ✓ |
| `stores_drop` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `straw_drop` | Abgleich | klingt: `dg_ground` `slam` | – | ✓ |
| `straw_mat` | Abgleich | still: sicherer Platz, zeigt nur, wo man stehen kann | – | ✓ |
| `sun_patch` | Abgleich | still: klingt beim Entstehen und beim Auslösen (fx sun_falls, thread_pull, apple_found) | – | ✓ |
| `thorn_ring` | Abgleich | klingt: `dg_ground` `hs_ring_grow` `hs_ring_shut` | – | ✓ |
| `thorn_trail` | Abgleich | klingt: `dg_ground` `hs_thorn_ripe` `zl_briar` | – | ✓ |
| `thread_lane` | Abgleich | klingt: `dg_ground` `swing_big` | – | ✓ |
| `thread_pin` | Abgleich | still: klingt beim Entstehen und beim Auslösen (fx sun_falls, thread_pull, apple_found) | – | ✓ |
| `thread_snap` | Abgleich | klingt: `dg_ground` `by_sharp` | – | ✓ |
| `tidal_wave` | Abgleich | klingt: `dg_ground` `do_wave_go` `boss_drowned_oracle_tide` `do_wave_loop` | – | ✓ |
| `tide` | Abgleich | still: Tor aus Wasser; vorher ruft das Horn (ebb_horn, flood_horn) | – | ✓ |
| `tide_gap` | Abgleich | klingt: `dg_ground` `do_gap` `do_gap_loop` | – | ✓ |
| `tide_ring` | Abgleich | klingt: `dg_ground` `boss_drowned_oracle_tide` | – | ✓ |
| `tower_sweep` | Abgleich | klingt: `dg_ground` `li_turn` `mt_cloth` | Nachprüfung | ✓ ersetzt |
| `trap` | Abgleich | klingt: `slam` | – | ✓ |
| `trap_shut` | Abgleich | still: klingt beim Zuschnappen (fx trap_snap) | – | ✓ |
| `true_shadow` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `undertow` | Abgleich | klingt: `dg_ground` `do_pull_loop` | – | ✓ |
| `vault_landing` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `venom_wake` | Abgleich | klingt: `zl_poison` | – | ✓ |
| `void_beam` | Abgleich | klingt: `dg_ground` `beam_ignite` `beam_out` `zl_beam` | – | ✓ |
| `void_beam_lead` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `void_heart` | Abgleich | klingt: `wk_pull_loop` | – | ✓ |
| `void_rift` | Abgleich | klingt: `zl_dark` | – | ✓ |
| `void_rift_line` | Abgleich | klingt: `dg_ground` `eh_rift` | – | ✓ |
| `void_thorn` | Abgleich | klingt: `dg_ground` `imp_dark` | – | ✓ |
| `volatile` | Abgleich | klingt: `dg_fuse` `ex_small` `imp_fire` | – | ✓ |
| `wake_ring` | Abgleich | klingt: `at_land` | – | ✓ |
| `wandering_void` | Abgleich | klingt: `dg_ground` `imp_dark` `zl_dark` | – | ✓ |
| `warden_sunk` | Abgleich | klingt: `do_gurgle` | – | ✓ |
| `warding_banner` | Abgleich | klingt: `zl_ward` | – | ✓ |
| `wax_drop` | Abgleich | klingt: `dg_ground` `imp_poison` `mt_cloth` | – | ✓ |
| `wax_pool` | Abgleich | klingt: `dg_ground` `imp_poison` | – | ✓ |
| `wax_run` | Abgleich | klingt: `dg_ground` `imp_poison` `mt_cloth` | – | ✓ |
| `wet_lane` | Abgleich | klingt: `dg_ground` | – | ✓ |
| `whirlpool` | Abgleich | klingt: `wk_pull_loop` | – | ✓ |
| `windfall` | Abgleich | still: klingt beim Entstehen und beim Auslösen (fx sun_falls, thread_pull, apple_found) | – | ✓ |
| `wing_dust` | Abgleich | klingt: `dg_ground` `sp_smoke_burst` | – | ✓ |
| `wrath_aura` | Abgleich | klingt: `zl_fire` | – | ✓ |
| `wreath_ray` | Abgleich | klingt: `dg_ground` `beam_ignite` `mt_cloth` | – | ✓ |

### Geschoss
56 Einträge: 43 klingen, 13 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `arcane_bolt` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | ✓ |
| `arcane_comet` | Abgleich | klingt: `ar_missile` | – | ✓ |
| `arcane_lance` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | ✓ |
| `arcane_missile` | Abgleich | klingt: `ar_missile` | – | ✓ |
| `arrow` | Abgleich | klingt: `pj_bow` `by_magic` | – | ✓ |
| `bell_note` | Abgleich | klingt: `by_magic` | – | ✓ |
| `boat_hook` | Abgleich | klingt: `by_magic` | – | ✓ |
| `boulder` | Abgleich | klingt: `by_magic` | – | ✓ |
| `caught_net` | Abgleich | klingt: `swing_big` | – | ✓ |
| `chain_hook` | Abgleich | klingt: `mb_hook_throw` `by_magic` `mb_chain_hit` | – | ✓ |
| `crescent` | Abgleich | klingt: `wk_crescent` | – | ✓ |
| `crow` | Abgleich | klingt: `by_magic` | – | ✓ |
| `crystal_charge` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | ✓ |
| `crystal_prism` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | ✓ |
| `cursed_page` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | ✓ |
| `dagger` | Abgleich | klingt: `sp_throw` | – | ✓ |
| `decree` | Abgleich | klingt: `by_magic` | – | ✓ |
| `echo_stag` | Abgleich | klingt: `by_magic` | – | ✓ |
| `echo_tear` | Abgleich | klingt: `do_tear` `imp_ice` `pj_loop_magic` | – | ✓ |
| `eclipse_orb` | Abgleich | klingt: `pj_loop_magic` | – | ✓ |
| `fire_bolt` | Abgleich | klingt: `by_magic` | – | ✓ |
| `fog_wisp` | Abgleich | klingt: `by_magic` | – | ✓ |
| `forge_spark` | Abgleich | klingt: `at_spark` `by_magic` `imp_fire` | – | ✓ |
| `gate_plank` | Abgleich | klingt: `swing_big` `by_magic` `break_barrel` | – | ✓ |
| `harpoon` | Abgleich | klingt: `pj_bow` `by_magic` `slam` | – | ✓ |
| `heart_orb` | Abgleich | klingt: `imp_arcane` `pj_loop_magic` | – | ✓ |
| `heavy_arrow` | Abgleich | still: Schuss eines Begleiters klingt beim Wirken nach Art und Element | – | ✓ |
| `heavy_bolt` | Abgleich | klingt: `pj_bow` `by_magic` `slam` | – | ✓ |
| `house_key` | Abgleich | klingt: `by_magic` | – | ✓ |
| `ice_bolt` | Abgleich | klingt: `pj_bow` `by_magic` `imp_ice` | – | ✓ |
| `ice_needle` | Abgleich | klingt: `by_magic` `imp_ice` | – | ✓ |
| `kettle_mallet` | Abgleich | klingt: `swing_big` `by_magic` `slam` | – | ✓ |
| `leash_bolas` | Abgleich | klingt: `do_whip` `by_magic` `co_trap_snap` | – | ✓ |
| `lightning_bolt` | Abgleich | still: Schuss eines Begleiters klingt beim Wirken nach Art und Element | – | ✓ |
| `link_hook` | Abgleich | klingt: `by_magic` `hit_metal` | – | ✓ |
| `mirror_disc` | Abgleich | klingt: `swing_light` `by_magic` `hit_metal` | – | ✓ |
| `mirror_shard` | Abgleich | klingt: `mirror_break` `by_magic` `imp_ice` | – | ✓ |
| `oracle_tear` | Abgleich | klingt: `do_tear` `imp_ice` `pj_loop_magic` | – | ✓ |
| `rune_spark` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | ✓ |
| `shadow_bolt` | Abgleich | klingt: `by_magic` | – | ✓ |
| `shadow_scythe` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | ✓ |
| `smith_hammer` | Abgleich | klingt: `by_magic` | – | ✓ |
| `smoke_ball` | Abgleich | klingt: `by_magic` | – | ✓ |
| `snowball` | Abgleich | klingt: `by_magic` `slam` | – | ✓ |
| `soul_ray` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | ✓ |
| `soul_spark` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | ✓ |
| `sound_wave` | Abgleich | klingt: `by_magic` | – | ✓ |
| `spirit_bolt` | Abgleich | still: Schuss eines Begleiters klingt beim Wirken nach Art und Element | – | ✓ |
| `syringe` | Abgleich | klingt: `sp_throw` `by_magic` `break_urn` | – | ✓ |
| `thorn` | Abgleich | klingt: `by_sharp` | – | ✓ |
| `tin_bowl` | Abgleich | klingt: `by_magic` | – | ✓ |
| `venom_dagger` | Abgleich | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer | – | ✓ |
| `verse_star` | Abgleich | klingt: `ar_missile` | – | ✓ |
| `watch_bolt` | Abgleich | klingt: `pj_bow` `by_magic` `slam` | – | ✓ |
| `water_bolt` | Abgleich | klingt: `by_magic` | – | ✓ |
| `weaving_shuttle` | Abgleich | klingt: `by_magic` | – | ✓ |

### Fähigkeit
596 Einträge: 596 klingen, 0 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `sword_shield_l1` | Abgleich | klingt: `wp_sword_shield` | – | ✓ |
| `sword_shield_l2` | Abgleich | klingt: `wp_sword_shield` | – | ✓ |
| `sword_shield_l3` | Abgleich | klingt: `wp_sword_shield` | – | ✓ |
| `sword_shield_h` | Abgleich | klingt: `swing_big` `gu_eid` | – | ✓ |
| `hammer_l1` | Abgleich | klingt: `wp_hammer` | – | ✓ |
| `hammer_l2` | Abgleich | klingt: `wp_hammer` | – | ✓ |
| `hammer_l3` | Abgleich | klingt: `wp_hammer` | – | ✓ |
| `hammer_h` | Abgleich | klingt: `swing_big` `gu_eid` | – | ✓ |
| `greatsword_l1` | Abgleich | klingt: `wp_greatsword` | – | ✓ |
| `greatsword_l2` | Abgleich | klingt: `wp_greatsword` | – | ✓ |
| `greatsword_l3` | Abgleich | klingt: `wp_greatsword` | – | ✓ |
| `greatsword_h` | Abgleich | klingt: `swing_big` `gu_eid` | – | ✓ |
| `daggers_l1` | Abgleich | klingt: `wp_daggers` | – | ✓ |
| `daggers_l2` | Abgleich | klingt: `wp_daggers` | – | ✓ |
| `daggers_l3` | Abgleich | klingt: `wp_daggers` | – | ✓ |
| `daggers_l4` | Abgleich | klingt: `wp_daggers` | – | ✓ |
| `daggers_h` | Abgleich | klingt: `cs_shade` `sh_stab` | – | ✓ |
| `shortsword_l1` | Abgleich | klingt: `wp_shortsword` | – | ✓ |
| `shortsword_l2` | Abgleich | klingt: `wp_shortsword` | – | ✓ |
| `shortsword_l3` | Abgleich | klingt: `wp_shortsword` | – | ✓ |
| `shortsword_h` | Abgleich | klingt: `cs_shade` `sh_stab` | – | ✓ |
| `shadowblades_l1` | Abgleich | klingt: `wp_shadowblades` | – | ✓ |
| `shadowblades_l2` | Abgleich | klingt: `wp_shadowblades` | – | ✓ |
| `shadowblades_l3` | Abgleich | klingt: `wp_shadowblades` | – | ✓ |
| `shadowblades_l4` | Abgleich | klingt: `wp_shadowblades` | – | ✓ |
| `shadowblades_h` | Abgleich | klingt: `cs_shade` `sh_flurry_end` | – | ✓ |
| `staff_l1` | Abgleich | klingt: `wp_staff` | – | ✓ |
| `staff_l2` | Abgleich | klingt: `wp_staff` | – | ✓ |
| `staff_l3` | Abgleich | klingt: `wp_staff` | – | ✓ |
| `staff_h` | Abgleich | klingt: `cs_arcanist` `ar_prism` | – | ✓ |
| `runefocus_l1` | Abgleich | klingt: `wp_runefocus` | – | ✓ |
| `runefocus_l2` | Abgleich | klingt: `wp_runefocus` | – | ✓ |
| `runefocus_l3` | Abgleich | klingt: `wp_runefocus` | – | ✓ |
| `runefocus_l4` | Abgleich | klingt: `wp_runefocus` | – | ✓ |
| `runefocus_h` | Abgleich | klingt: `cs_arcanist` `ar_prism` | – | ✓ |
| `crystal_l1` | Abgleich | klingt: `wp_crystal2` | – | ✓ |
| `crystal_l2` | Abgleich | klingt: `wp_crystal2` | – | ✓ |
| `crystal_l3` | Abgleich | klingt: `wp_crystal2` | – | ✓ |
| `crystal_h` | Abgleich | klingt: `cs_arcanist` `ar_prism` | – | ✓ |
| `soulstaff_l1` | Abgleich | klingt: `wp_soulstaff` | – | ✓ |
| `soulstaff_l2` | Abgleich | klingt: `wp_soulstaff` | – | ✓ |
| `soulstaff_l3` | Abgleich | klingt: `wp_soulstaff` | – | ✓ |
| `soulstaff_h` | Abgleich | klingt: `cs_soulcaller` `so_drum` | – | ✓ |
| `totem_l1` | Abgleich | klingt: `wp_totem` | – | ✓ |
| `totem_l2` | Abgleich | klingt: `wp_totem` | – | ✓ |
| `totem_l3` | Abgleich | klingt: `wp_totem` | – | ✓ |
| `totem_h` | Abgleich | klingt: `cs_soulcaller` `so_drum` | – | ✓ |
| `cursedbook_l1` | Abgleich | klingt: `wp_cursedbook` | – | ✓ |
| `cursedbook_l2` | Abgleich | klingt: `wp_cursedbook` | – | ✓ |
| `cursedbook_l3` | Abgleich | klingt: `wp_cursedbook` | – | ✓ |
| `cursedbook_h` | Abgleich | klingt: `cs_soulcaller` `so_drum` | – | ✓ |
| `basic_light1` | Abgleich | klingt: `swing_light` | – | ✓ |
| `basic_light2` | Abgleich | klingt: `swing_light` | – | ✓ |
| `basic_light3` | Abgleich | klingt: `swing_light` | – | ✓ |
| `basic_heavy` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `shield_bash` | Abgleich | klingt: `cs_guardian` `ab_shield_bash` | – | ✓ |
| `earthsplitter` | Abgleich | klingt: `cs_guardian` `gu_rift` | – | ✓ |
| `unyielding` | Abgleich | klingt: `cs_guardian` `gu_unyielding` | – | ✓ |
| `challenge` | Abgleich | klingt: `cs_guardian` `gu_challenge` | – | ✓ |
| `iron_charge` | Abgleich | klingt: `cs_guardian` `gu_charge` | – | ✓ |
| `warding_banner` | Abgleich | klingt: `cs_guardian` `gu_banner` | – | ✓ |
| `oath_link` | Abgleich | klingt: `cs_guardian` `gu_oath` | – | ✓ |
| `judgement_leap` | Abgleich | klingt: `cs_guardian` `gu_leap` | – | ✓ |
| `bulwark` | Abgleich | klingt: `cs_guardian_ult` `gu_dome` `ab_bulwark` | – | ✓ |
| `wrath_of_oath` | Abgleich | klingt: `cs_guardian_ult` `ab_wrath_of_oath` | – | ✓ |
| `shadowstrike` | Abgleich | klingt: `cs_shade` `sh_step` | – | ✓ |
| `deathblades` | Abgleich | klingt: `cs_shade` | – | ✓ |
| `miststep` | Abgleich | klingt: `cs_shade` `ab_miststep` | – | ✓ |
| `markprey` | Abgleich | klingt: `cs_shade` `sh_mark` | – | ✓ |
| `venom_fan` | Abgleich | klingt: `cs_shade` `sh_fan` | – | ✓ |
| `shadow_snare` | Abgleich | klingt: `cs_shade` `sh_snare_set` | – | ✓ |
| `blade_storm` | Abgleich | klingt: `cs_shade` `ab_blade_storm` | – | ✓ |
| `execution` | Abgleich | klingt: `cs_shade` `sh_step` | – | ✓ |
| `dance_of_darkness` | Abgleich | klingt: `cs_shade_ult` `ab_dance_of_darkness` | – | ✓ |
| `night_of_knives` | Abgleich | klingt: `cs_shade_ult` `sh_clone` `ab_night_of_knives` | – | ✓ |
| `arcane_missiles` | Abgleich | klingt: `cs_arcanist` | – | ✓ |
| `frost_nova` | Abgleich | klingt: `cs_arcanist` `ab_frost_nova` | – | ✓ |
| `void_rift` | Abgleich | klingt: `cs_arcanist` `ar_rift_open` `ar_rift_pull` | – | ✓ |
| `flame_circle` | Abgleich | klingt: `cs_arcanist` `ar_ring` | – | ✓ |
| `chain_lightning` | Abgleich | klingt: `cs_arcanist` `ab_chain_lightning` | – | ✓ |
| `phase_step` | Abgleich | klingt: `cs_arcanist` `ar_blink` | – | ✓ |
| `sky_tear` | Abgleich | klingt: `cs_arcanist` `ar_sky` | – | ✓ |
| `starfall` | Abgleich | klingt: `cs_arcanist` `ar_star_fall` | – | ✓ |
| `eclipse_nova` | Abgleich | klingt: `ar_nova_in` | – | ✓ |
| `absolute_zero` | Abgleich | klingt: `cs_arcanist_ult` `ab_absolute_zero` | – | ✓ |
| `soul_spark` | Abgleich | klingt: `cs_soulcaller` `so_spark` | – | ✓ |
| `spirit_guardian` | Abgleich | klingt: `cs_soulcaller` `so_guard` | – | ✓ |
| `soul_bind` | Abgleich | klingt: `cs_soulcaller` `so_bind` | – | ✓ |
| `life_return` | Abgleich | klingt: `cs_soulcaller` `so_life` | – | ✓ |
| `lament` | Abgleich | klingt: `cs_soulcaller` `so_lament` `ab_lament` | – | ✓ |
| `soul_well` | Abgleich | klingt: `cs_soulcaller` `so_well` | – | ✓ |
| `grave_grasp` | Abgleich | klingt: `cs_soulcaller` `so_grasp` | – | ✓ |
| `soul_exchange` | Abgleich | klingt: `cs_soulcaller` `so_exchange` | – | ✓ |
| `army_of_lost` | Abgleich | klingt: `cs_soulcaller_ult` `ab_army_of_lost` | – | ✓ |
| `requiem` | Abgleich | klingt: `cs_soulcaller_ult` `so_requiem_hit` `ab_requiem` | – | ✓ |
| `sp_firebomb` | Abgleich | klingt: `sp_throw` | – | ✓ |
| `sp_smoke` | Abgleich | klingt: `sp_throw` | – | ✓ |
| `sp_ward` | Abgleich | klingt: `sp_ward_set` | – | ✓ |
| `sp_frostflask` | Abgleich | klingt: `sp_throw` | – | ✓ |
| `sp_soulbell` | Abgleich | klingt: `sp_soulbell_hit` | – | ✓ |
| `sp_lantern` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `sp_mirror` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `lost_claw` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `lost_lunge` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `sh_slash` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_demon_attack` | – | ✓ |
| `sh_backstab` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_demon_attack` | – | ✓ |
| `sh_shadowstep` | Abgleich | klingt: `en_demon_attack` | – | ✓ |
| `ck_cleave` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `ck_bash` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `ck_judgement` | Abgleich | klingt: `dg_red` `dg_red_go` `en_knight_attack` | – | ✓ |
| `mw_bolt` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_caster_attack` | – | ✓ |
| `mw_hex` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_caster_attack` | – | ✓ |
| `mw_call` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | ✓ |
| `mw_mist` | Abgleich | klingt: `en_caster_attack` | – | ✓ |
| `se_bite` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_demon_attack` | – | ✓ |
| `se_drain` | Abgleich | klingt: `dg_pull` `dg_blade_go` `en_demon_attack` | – | ✓ |
| `se_burst` | Abgleich | klingt: `dg_pull` `dg_blade_go` `en_demon_attack` | – | ✓ |
| `co_sweep` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_giant_attack` | – | ✓ |
| `co_slam` | Abgleich | klingt: `dg_red` `dg_red_go` `en_giant_attack` | – | ✓ |
| `co_quake` | Abgleich | klingt: `dg_ground` `dg_blade_go` `en_giant_attack` | – | ✓ |
| `co_boulder` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_giant_attack` | – | ✓ |
| `sl_scratch` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_demon_attack` | – | ✓ |
| `sl_leap` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_demon_attack` | – | ✓ |
| `tb_bite` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `tb_charge` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `tb_spikes` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `ra_shot` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `ra_volley` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `ra_kick` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `dr_grab` | Abgleich | klingt: `dg_blade` `dg_blade_go` `fa_drowned` | – | ✓ |
| `dr_slam` | Abgleich | klingt: `dg_blade` `dg_blade_go` `fa_drowned` | – | ✓ |
| `dr_spew` | Abgleich | klingt: `dg_ground` `dg_blade_go` `fa_drowned` | – | ✓ |
| `tp_bolt` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_caster_attack` | – | ✓ |
| `tp_mend` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | ✓ |
| `tp_veil` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | ✓ |
| `tp_wave` | Abgleich | klingt: `dg_ground` `dg_blade_go` `en_caster_attack` | – | ✓ |
| `ef_slash` | Abgleich | klingt: `dg_blade` `dg_blade_go` `fa_ember` | – | ✓ |
| `ef_dash` | Abgleich | klingt: `dg_charge` `dg_blade_go` `fa_ember` | – | ✓ |
| `ef_detonate` | Abgleich | klingt: `dg_fuse` `dg_red_go` `fa_ember` | – | ✓ |
| `as_embers` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_caster_attack` | – | ✓ |
| `as_pool` | Abgleich | klingt: `en_caster_attack` | – | ✓ |
| `as_rally` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | ✓ |
| `ea_orb` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_caster_attack` | – | ✓ |
| `ea_beam` | Abgleich | klingt: `dg_beam` `dg_red_go` `en_caster_attack` | – | ✓ |
| `ea_blink` | Abgleich | klingt: `en_caster_attack` | – | ✓ |
| `ea_rifts` | Abgleich | klingt: `en_caster_attack` | – | ✓ |
| `rw_wedge` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `rw_crush` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `ih_bite` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `ih_pounce` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `ih_howl` | Abgleich | klingt: `dg_call` `en_beast_attack` | – | ✓ |
| `sn_claw` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `sn_dive` | Abgleich | klingt: `en_beast_attack` | – | ✓ |
| `sn_erupt` | Abgleich | klingt: `dg_red` `dg_red_go` `en_beast_attack` | – | ✓ |
| `wa_bolt` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `wa_volley` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `wa_icicles` | Abgleich | klingt: `en_knight_attack` | – | ✓ |
| `wa_butt` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `we_needle` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_caster_attack` | – | ✓ |
| `we_threads` | Abgleich | klingt: `en_caster_attack` | – | ✓ |
| `we_shell` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | ✓ |
| `we_snuff` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | ✓ |
| `wt_grab` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `wt_sap` | Abgleich | klingt: `dg_pull` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `wt_flare` | Abgleich | klingt: `dg_pull` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `gl_sweep` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_giant_attack` | – | ✓ |
| `gl_slam` | Abgleich | klingt: `dg_red` `dg_red_go` `en_giant_attack` | – | ✓ |
| `gl_roll` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_giant_attack` | – | ✓ |
| `pl_throw` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `pl_swat` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `pl_shot` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `pl_sweep` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `pl_ram` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `crawler_spring` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `crawler_lash` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `mender_rivet` | Abgleich | klingt: `en_knight_attack` | – | ✓ |
| `mender_weld` | Abgleich | klingt: `dg_call` `en_knight_attack` | – | ✓ |
| `mender_wrench` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `mender_fix` | Abgleich | klingt: `dg_call` `en_knight_attack` | – | ✓ |
| `vk_grasp` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `vk_smother` | Abgleich | klingt: `dg_red` `dg_red_go` `en_lost_attack` | – | ✓ |
| `ld_shove` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `ld_crush` | Abgleich | klingt: `dg_red` `dg_red_go` `en_knight_attack` | – | ✓ |
| `nm_sting` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `nm_dive` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `nm_dust` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `ks_pole` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_caster_attack` | – | ✓ |
| `ks_smoke` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_caster_attack` | – | ✓ |
| `ks_wax` | Abgleich | klingt: `en_caster_attack` | – | ✓ |
| `ks_snuff` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | ✓ |
| `bf_ring` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | ✓ |
| `bf_chime` | Abgleich | klingt: `en_caster_attack` | – | ✓ |
| `bf_board` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_caster_attack` | – | ✓ |
| `vs_sweep` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_giant_attack` | – | ✓ |
| `vs_slam` | Abgleich | klingt: `dg_red` `dg_red_go` `en_giant_attack` | – | ✓ |
| `vs_crows` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_giant_attack` | – | ✓ |
| `cd_grope` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `cd_clutch` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `wl_poke` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `wl_shriek` | Abgleich | klingt: `dg_call` `en_lost_attack` | – | ✓ |
| `wl_throw` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `td_pick` | Abgleich | klingt: `dg_red` `dg_red_go` `en_lost_attack` | – | ✓ |
| `td_shovel` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `td_dive` | Abgleich | klingt: `en_lost_attack` | – | ✓ |
| `td_erupt` | Abgleich | klingt: `dg_red` `dg_red_go` `en_lost_attack` | – | ✓ |
| `bb_wave` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `bb_toll` | Abgleich | klingt: `en_lost_attack` | – | ✓ |
| `bb_yoke` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `cb_bite` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `cb_swoop` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `bc_sweep` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_giant_attack` | – | ✓ |
| `bc_ram` | Abgleich | klingt: `dg_red` `dg_red_go` `en_giant_attack` | – | ✓ |
| `bc_hurl` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_giant_attack` | – | ✓ |
| `pike_thrust` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `pike_lunge` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `pike_shaft` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `shield_shove` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `shield_edge` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `xbow_bolt` | Abgleich | klingt: `dg_shot` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `xbow_reload` | Abgleich | klingt: `en_knight_attack` | – | ✓ |
| `xbow_kick` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `drum_march` | Abgleich | klingt: `dg_call` `en_knight_attack` | – | ✓ |
| `drum_boom` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `medic_raise` | Abgleich | klingt: `dg_call` `en_knight_attack` | – | ✓ |
| `medic_salve` | Abgleich | klingt: `dg_call` `en_knight_attack` | – | ✓ |
| `medic_knife` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `hook_throw` | Abgleich | klingt: `dg_pull` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `hook_lash` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `sapper_stakes` | Abgleich | klingt: `en_knight_attack` | – | ✓ |
| `sapper_spade` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_knight_attack` | – | ✓ |
| `sapper_hammer` | Abgleich | klingt: `dg_red` `dg_red_go` `en_knight_attack` | – | ✓ |
| `hound_snap` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `hound_heel` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `ws_slash` | Abgleich | klingt: `dg_blade` `dg_blade_go` `fa_drowned` | – | ✓ |
| `ws_hook` | Abgleich | klingt: `dg_pull` `dg_blade_go` `fa_drowned` | – | ✓ |
| `sc_pinch` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `sc_slam` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `sc_scuttle` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `sg_dive` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `sg_cry` | Abgleich | klingt: `dg_call` `en_beast_attack` | – | ✓ |
| `sg_peck` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `ah_throw` | Abgleich | klingt: `en_giant_attack` | – | ✓ |
| `ah_drag` | Abgleich | klingt: `dg_pull` `dg_blade_go` `en_giant_attack` | – | ✓ |
| `ah_sweep` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_giant_attack` | – | ✓ |
| `ah_slam` | Abgleich | klingt: `dg_red` `dg_red_go` `en_giant_attack` | – | ✓ |
| `fs_song` | Abgleich | klingt: `dg_pull` `dg_blade_go` `en_caster_attack` | – | ✓ |
| `fs_wisp` | Abgleich | klingt: `dg_magic` `dg_blade_go` `en_caster_attack` | – | ✓ |
| `fs_veil` | Abgleich | klingt: `dg_call` `en_caster_attack` | – | ✓ |
| `lf_cast` | Abgleich | klingt: `en_lost_attack` | – | ✓ |
| `lf_whip` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `lf_slip` | Abgleich | klingt: `en_lost_attack` | – | ✓ |
| `ee_bite` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `ee_dive` | Abgleich | klingt: `en_beast_attack` | – | ✓ |
| `ee_burst` | Abgleich | klingt: `dg_red` `dg_red_go` `en_beast_attack` | – | ✓ |
| `sg_strike` | Abgleich | klingt: `imp_soul` | – | ✓ |
| `sg_guard` | Abgleich | klingt: `imp_soul` | – | ✓ |
| `ls_dive` | Abgleich | klingt: `imp_soul` | – | ✓ |
| `sc_flurry` | Abgleich | klingt: `imp_dark` | – | ✓ |
| `dw_staff` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `dw_crook` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `dw_shade` | Abgleich | klingt: `en_lost_attack` | – | ✓ |
| `sj_bite` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `sj_leap` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `sj_howl` | Abgleich | klingt: `dg_call` `en_beast_attack` | – | ✓ |
| `gb_pincer` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `gb_rush` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `gb_prism` | Abgleich | klingt: `en_beast_attack` | – | ✓ |
| `mi_spear` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `mi_flash` | Abgleich | klingt: `en_lost_attack` | – | ✓ |
| `lm_dust` | Abgleich | klingt: `en_beast_attack` | – | ✓ |
| `lm_dive` | Abgleich | klingt: `dg_charge` `dg_blade_go` `en_beast_attack` | – | ✓ |
| `oc_throw` | Abgleich | klingt: `en_lost_attack` | – | ✓ |
| `oc_ladle` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_lost_attack` | – | ✓ |
| `tg_scythe` | Abgleich | klingt: `dg_blade` `dg_blade_go` `en_giant_attack` | – | ✓ |
| `tg_slam` | Abgleich | klingt: `dg_red` `dg_red_go` `en_giant_attack` | – | ✓ |
| `tg_wake` | Abgleich | klingt: `dg_call` `en_giant_attack` | – | ✓ |
| `hs_gore` | Abgleich | klingt: `dg_blade` `hs_gore_w` `dg_blade_go` `hs_antler` | – | ✓ |
| `hs_toss` | Abgleich | klingt: `dg_blade` `hs_gore_w` `dg_blade_go` `hs_antler` | – | ✓ |
| `hs_hoof` | Abgleich | klingt: `dg_ground` `hs_hoof_w` `dg_blade_go` `slam` | – | ✓ |
| `hs_kick` | Abgleich | klingt: `dg_blade` `hs_hoof_w` `dg_blade_go` `hs_antler` | – | ✓ |
| `hs_bound` | Abgleich | klingt: `dg_charge` `hs_hoof_w` `hs_leap` | – | ✓ |
| `hs_charge` | Abgleich | klingt: `dg_charge` `hs_gore_w` `dg_blade_go` `ab_hs_charge` `hs_hooves` | – | ✓ |
| `hs_roots` | Abgleich | klingt: `hs_hoof_w` `hs_root_plant` | – | ✓ |
| `hs_call` | Abgleich | klingt: `dg_call` `hs_call2` | – | ✓ |
| `hs_vanish` | Abgleich | klingt: `hs_vanish_w` `hs_vanish2` | – | ✓ |
| `hs_mistrun` | Abgleich | klingt: `dg_charge` `hs_gore_w` `dg_blade_go` `ab_hs_charge` `hs_hooves` | – | ✓ |
| `hs_stampede` | Abgleich | klingt: `dg_charge` `hs_gore_w` `dg_blade_go` `ab_hs_charge` `hs_hooves` | – | ✓ |
| `at_hammer` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` `at_blow` | – | ✓ |
| `at_hammer_chain` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` `at_blow` | – | ✓ |
| `at_sweep` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `swing_big` | – | ✓ |
| `at_sparks` | Abgleich | klingt: `dg_shot` `at_lift` `dg_blade_go` `at_spark` | – | ✓ |
| `at_fissures` | Abgleich | klingt: `at_lift` `at_blow` `at_crack` | – | ✓ |
| `at_leap` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` `at_leap_up` | – | ✓ |
| `at_ashrain` | Abgleich | klingt: `at_lift` `at_rain_start` | – | ✓ |
| `at_call` | Abgleich | klingt: `dg_call` `at_lift` `boss_ash_tyrant_roar` | – | ✓ |
| `at_forge` | Abgleich | klingt: `at_forge_start` `at_bellows` | – | ✓ |
| `at_hunt` | Abgleich | klingt: `at_lift` `at_blow` `at_crack` | – | ✓ |
| `at_flood` | Abgleich | klingt: `at_lift` `at_flood_go` | – | ✓ |
| `eh_lash` | Abgleich | klingt: `dg_blade` `eh_draw` `dg_blade_go` `eh_lash2` | – | ✓ |
| `eh_thorns` | Abgleich | klingt: `dg_ground` `eh_draw` `dg_blade_go` `eh_lash2` | – | ✓ |
| `eh_nova` | Abgleich | klingt: `eh_draw` `eh_nova2` | – | ✓ |
| `eh_spiral` | Abgleich | klingt: `dg_magic` `eh_draw` `dg_blade_go` `eh_nova2` | – | ✓ |
| `eh_rifts` | Abgleich | klingt: `eh_draw` `eh_rift` | – | ✓ |
| `eh_fold` | Abgleich | klingt: `eh_draw` `eh_fold2` | – | ✓ |
| `eh_echo_stag` | Abgleich | klingt: `dg_charge` `eh_echo` `dg_blade_go` `ab_hs_charge` | – | ✓ |
| `eh_echo_guardian` | Abgleich | klingt: `eh_echo` `ab_fg_wave` | – | ✓ |
| `eh_echo_oracle` | Abgleich | klingt: `eh_echo` | – | ✓ |
| `eh_echo_tyrant` | Abgleich | klingt: `dg_red` `eh_echo` `dg_red_go` | – | ✓ |
| `eh_dusk` | Abgleich | klingt: `eh_dusk_w` `ab_eh_dusk` | – | ✓ |
| `eh_beams` | Abgleich | klingt: `dg_beam` `eh_draw` `dg_red_go` `ab_eh_beams` | – | ✓ |
| `eh_sealed` | Abgleich | klingt: `eh_seal_start` `wx_gust` `eh_sealed_loop` | – | ✓ |
| `ed_swing` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | ✓ |
| `ed_staff` | Abgleich | klingt: `dg_red` `do_breath` `dg_red_go` `slam` | – | ✓ |
| `ed_icicles` | Abgleich | klingt: `do_breath` | – | ✓ |
| `ed_embers` | Abgleich | klingt: `dg_shot` `do_breath` `dg_blade_go` `at_spark` | – | ✓ |
| `ed_gather` | Abgleich | klingt: `dg_call` `do_breath` `do_mirror_on` | – | ✓ |
| `ed_storm` | Abgleich | klingt: `do_breath` `flood_burst` | – | ✓ |
| `ed_sledge` | Abgleich | klingt: `do_breath` | – | ✓ |
| `ed_hounds` | Abgleich | klingt: `dg_call` `do_breath` `hs_call2` | – | ✓ |
| `ed_lullaby` | Abgleich | klingt: `do_drown_up` | – | ✓ |
| `os_gavel` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `un_gavel` | – | ✓ |
| `os_keys` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `hu_keys` | – | ✓ |
| `os_decree` | Abgleich | klingt: `dg_shot` `fg_draw` `dg_blade_go` `swing_light` | – | ✓ |
| `os_locks` | Abgleich | klingt: `fg_draw` `ge_strap` | – | ✓ |
| `os_hush` | Abgleich | klingt: `fg_draw` | – | ✓ |
| `os_crowd` | Abgleich | klingt: `at_lift` `wall_crash` | – | ✓ |
| `os_witness` | Abgleich | klingt: `dg_call` `fg_draw` `foe_summon` | – | ✓ |
| `os_shut` | Abgleich | klingt: `at_lift` | – | ✓ |
| `bw_ladle` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | ✓ |
| `bw_smash` | Abgleich | klingt: `dg_red` `do_breath` `dg_red_go` `slam` | – | ✓ |
| `bw_bucket` | Abgleich | klingt: `do_breath` `flood_burst` | – | ✓ |
| `bw_glaze` | Abgleich | klingt: `do_breath` `swing_big` | – | ✓ |
| `bw_slide` | Abgleich | klingt: `dg_charge` `do_breath` `dg_red_go` `ab_hs_charge` | – | ✓ |
| `bw_pump` | Abgleich | klingt: `dg_call` `do_breath` `flood_burst` | – | ✓ |
| `gu_swing` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `gu_chain` | Abgleich | klingt: `dg_pull` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `gu_slam` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `slam` | – | ✓ |
| `gu_whirl` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `gu_throw` | Abgleich | klingt: `fg_draw` `swing_big` | – | ✓ |
| `sm_staff` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | ✓ |
| `sm_sweep` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | ✓ |
| `sm_snuff` | Abgleich | klingt: `do_breath` | – | ✓ |
| `sm_wax` | Abgleich | klingt: `do_breath` `swing_big` | – | ✓ |
| `sm_glide` | Abgleich | klingt: `do_fade_out` | – | ✓ |
| `sm_blackout` | Abgleich | klingt: `do_breath` `slam` | – | ✓ |
| `ap_poke` | Abgleich | klingt: `dg_blade` `do_gasp` `dg_blade_go` `swing_light` | – | ✓ |
| `ap_barrel` | Abgleich | klingt: `do_gasp` `foe_heave` | – | ✓ |
| `ap_crackers` | Abgleich | klingt: `do_gasp` `sp_throw` | – | ✓ |
| `ap_fuse` | Abgleich | klingt: `do_gasp` `steam_hiss` | – | ✓ |
| `ap_hop` | Abgleich | klingt: `dg_fuse` `do_gasp` `dg_red_go` | – | ✓ |
| `ap_roll` | Abgleich | klingt: `do_gasp` `foe_heave` | – | ✓ |
| `kn_swing` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `mb_chain_hit` | – | ✓ |
| `kn_lash` | Abgleich | klingt: `at_lift` `mb_chain_hit` | – | ✓ |
| `kn_shackle` | Abgleich | klingt: `dg_pull` `at_lift` `dg_blade_go` | – | ✓ |
| `kn_haul` | Abgleich | klingt: `dg_pull` `at_lift` `dg_blade_go` | – | ✓ |
| `kn_charge` | Abgleich | klingt: `dg_charge` `at_lift` `dg_red_go` `ab_hs_charge` | – | ✓ |
| `kn_stomp` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` | – | ✓ |
| `tw_aim` | Abgleich | klingt: `dg_shot` `fg_draw` `dg_red_go` | – | ✓ |
| `tw_snap` | Abgleich | klingt: `dg_shot` `fg_draw` `dg_red_go` | – | ✓ |
| `tw_volley` | Abgleich | klingt: `dg_shot` `fg_draw` `dg_blade_go` | – | ✓ |
| `tw_butt` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `tw_shift` | Abgleich | klingt: `at_leap_up` | – | ✓ |
| `tw_baskets` | Abgleich | klingt: `fg_draw` `foe_heave` | – | ✓ |
| `ha_lunge` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_light` | – | ✓ |
| `ha_bow` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `ha_shards` | Abgleich | klingt: `dg_magic` `fg_draw` `dg_blade_go` | – | ✓ |
| `ha_split` | Abgleich | klingt: `dg_call` `fg_draw` | – | ✓ |
| `ha_feint` | Abgleich | klingt: `swing_light` | – | ✓ |
| `ha_swap` | Abgleich | klingt: `dg_magic` `fg_draw` `dg_blade_go` | – | ✓ |
| `ot_keys` | Abgleich | klingt: `dg_blade` `dg_blade_go` `hu_keys` | – | ✓ |
| `ot_ladle` | Abgleich | klingt: `dg_red` `dg_red_go` | – | ✓ |
| `ot_belly` | Abgleich | klingt: `at_leap_up` | – | ✓ |
| `ot_stores` | Abgleich | klingt: `sp_throw` | – | ✓ |
| `ot_tumble` | Abgleich | klingt: `dg_charge` `dg_red_go` `hs_skid` | – | ✓ |
| `ot_dress` | Abgleich | klingt: `cloak_land` | – | ✓ |
| `rk_leash` | Abgleich | klingt: `dg_blade` `dg_blade_go` | – | ✓ |
| `rk_three` | Abgleich | klingt: `dg_blade` `dg_blade_go` | – | ✓ |
| `rk_whistle` | Abgleich | klingt: `dg_call` | – | ✓ |
| `rk_fetch` | Abgleich | klingt: `dg_call` `en_beast_attack` | – | ✓ |
| `rk_snare` | Abgleich | klingt: `dg_pull` `dg_blade_go` | – | ✓ |
| `rk_run` | Abgleich | klingt: `dg_charge` `dg_blade_go` `ab_hs_charge` | – | ✓ |
| `tj_mallet` | Abgleich | klingt: `dg_blade` `dg_blade_go` `swing_big` | – | ✓ |
| `tj_belly` | Abgleich | klingt: `dg_charge` `dg_blade_go` `swing_big` | – | ✓ |
| `tj_roll` | Abgleich | klingt: `so_drum` | – | ✓ |
| `tj_throw` | Abgleich | klingt: `dg_shot` `dg_blade_go` `swing_big` | – | ✓ |
| `tj_march` | Abgleich | klingt: `so_drum` | – | ✓ |
| `im_pole` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | ✓ |
| `im_sweep` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | ✓ |
| `im_anchor` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` | – | ✓ |
| `im_haul` | Abgleich | klingt: `dg_pull` `do_breath` `dg_blade_go` | – | ✓ |
| `im_glide` | Abgleich | klingt: `dg_charge` `do_breath` `dg_red_go` `hs_skid` | – | ✓ |
| `im_tide` | Abgleich | klingt: `do_breath` `flood_burst` | – | ✓ |
| `ka_chain` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `mb_chain_hit` | – | ✓ |
| `ka_thrust` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `mb_chain_hit` | – | ✓ |
| `ka_grab` | Abgleich | klingt: `dg_pull` `fg_draw` `dg_blade_go` `mb_hook_throw` | – | ✓ |
| `ka_stomp` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` | – | ✓ |
| `ka_call` | Abgleich | klingt: `dg_call` `fg_draw` | – | ✓ |
| `ka_jar` | Abgleich | klingt: `dg_beam` `fg_draw` `dg_red_go` | – | ✓ |
| `ka_drops` | Abgleich | klingt: `fg_draw` | – | ✓ |
| `ka_links` | Abgleich | klingt: `fg_draw` `mb_chain_hit` | – | ✓ |
| `lk_hook` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | ✓ |
| `lk_slam` | Abgleich | klingt: `dg_red` `do_breath` `dg_red_go` | – | ✓ |
| `lk_rays` | Abgleich | klingt: `do_breath` `do_mirror_on` | – | ✓ |
| `lk_discs` | Abgleich | klingt: `dg_shot` `do_breath` `dg_blade_go` `swing_big` | – | ✓ |
| `lk_spots` | Abgleich | klingt: `do_breath` `do_mirror_on` | – | ✓ |
| `lk_moths` | Abgleich | klingt: `dg_call` `do_breath` | – | ✓ |
| `lk_turn` | Abgleich | klingt: `dg_beam` `do_breath` `dg_red_go` | – | ✓ |
| `lk_dawn` | Abgleich | klingt: `do_drown_up` | – | ✓ |
| `fr_swing` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | ✓ |
| `fr_drop` | Abgleich | klingt: `dg_red` `do_breath` `dg_red_go` `slam` | – | ✓ |
| `fr_rings` | Abgleich | klingt: `do_breath` | – | ✓ |
| `fr_notes` | Abgleich | klingt: `dg_magic` `do_breath` `dg_blade_go` `sea_bell` | – | ✓ |
| `fr_toll` | Abgleich | klingt: `do_breath` | – | ✓ |
| `fr_echo` | Abgleich | klingt: `do_breath` | – | ✓ |
| `wb_chop` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `swing_big` | – | ✓ |
| `wb_split` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` `slam` | – | ✓ |
| `wb_ram` | Abgleich | klingt: `dg_charge` `at_lift` `dg_red_go` `ab_hs_charge` | – | ✓ |
| `wb_hail` | Abgleich | klingt: `dg_shot` `at_lift` `dg_red_go` | – | ✓ |
| `wb_masts` | Abgleich | klingt: `at_lift` `wall_crash` | – | ✓ |
| `wb_crew` | Abgleich | klingt: `dg_call` `at_lift` `hs_call2` | – | ✓ |
| `hp_lances` | Abgleich | klingt: `mb_priest_attack` `dg_magic` `dg_blade_go` `do_tear` | – | ✓ |
| `hp_staff` | Abgleich | klingt: `mb_priest_attack` `dg_blade` `dg_blade_go` `do_whip` | – | ✓ |
| `hp_basins` | Abgleich | klingt: `mb_priest_attack` `do_gurgle` | – | ✓ |
| `hp_surge` | Abgleich | klingt: `mb_priest_attack` `do_gurgle` `slam` | – | ✓ |
| `hp_tide` | Abgleich | klingt: `mb_priest_attack` `do_wave_go` | – | ✓ |
| `hp_guard` | Abgleich | klingt: `mb_priest_attack` `dg_call` `do_drown_up` | – | ✓ |
| `cs_hammer` | Abgleich | klingt: `mb_smith_attack` `dg_red` `dg_red_go` `boss_ash_tyrant_hammer` | – | ✓ |
| `cs_hammer2` | Abgleich | klingt: `mb_smith_attack` `dg_red` `dg_red_go` `boss_ash_tyrant_hammer` | – | ✓ |
| `cs_back` | Abgleich | klingt: `mb_smith_attack` `dg_blade` `dg_blade_go` `swing_big` | – | ✓ |
| `cs_hook` | Abgleich | klingt: `mb_smith_attack` `dg_pull` `dg_blade_go` `mb_hook_throw` | – | ✓ |
| `cs_lay` | Abgleich | klingt: `mb_smith_attack` `chain_break` | – | ✓ |
| `cs_mend` | Abgleich | klingt: `dg_call` `forge_hammer` `foe_heal` | – | ✓ |
| `cm_lash` | Abgleich | klingt: `mb_master_attack` `dg_blade` `dg_blade_go` `swing_big` `mb_chain_hit` | – | ✓ |
| `cm_whirl` | Abgleich | klingt: `mb_master_attack` `dg_blade` `dg_blade_go` `swing_big` `mb_chain_hit` | – | ✓ |
| `cm_shackle` | Abgleich | klingt: `mb_master_attack` `sp_throw` | – | ✓ |
| `cm_cage` | Abgleich | klingt: `mb_master_attack` `gate_portcullis_close` | – | ✓ |
| `cm_clock` | Abgleich | klingt: `mb_master_attack` `chain_break` | – | ✓ |
| `cm_rain` | Abgleich | klingt: `mb_master_attack` `chain_break` `slam` | – | ✓ |
| `cg_strike` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `cg_bash` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `cg_crush` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `cg_challenge` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `cg_ward` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `ca_bolt` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `ca_frost` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `ca_fire` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `ca_chain` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `ca_rift` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `ch_arrow` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `ch_mark` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `ch_pierce` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `ch_trap` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `ch_venom` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `he_bolt` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `he_heal` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `he_shield` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `he_bless` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `he_bind` | Abgleich | klingt: `cs_guardian` `swing_big` | – | ✓ |
| `fg_cleave` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `fg_cut` | – | ✓ |
| `fg_backswing` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `fg_cut` | – | ✓ |
| `fg_overhead` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `fg_ring` | – | ✓ |
| `fg_wave` | Abgleich | klingt: `fg_draw` `ab_fg_wave` | – | ✓ |
| `fg_shadowrush` | Abgleich | klingt: `dg_charge` `fg_draw` `dg_blade_go` `fg_rush` | – | ✓ |
| `fg_fade` | Abgleich | klingt: `fg_fade_out` | – | ✓ |
| `fg_pools` | Abgleich | klingt: `fg_draw` | – | ✓ |
| `fg_rings` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `fg_ring` | – | ✓ |
| `fg_crescent` | Abgleich | klingt: `dg_magic` `fg_draw` `dg_blade_go` `fg_cut` | – | ✓ |
| `fg_judgement` | Abgleich | klingt: `fg_ring` `fg_judge_loop` | – | ✓ |
| `do_tears` | Abgleich | klingt: `dg_magic` `do_breath` `dg_blade_go` | – | ✓ |
| `do_lash` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `do_whip` | – | ✓ |
| `do_geysers` | Abgleich | klingt: `do_breath` | – | ✓ |
| `do_tide` | Abgleich | klingt: `do_breath` | – | ✓ |
| `do_crosstide` | Abgleich | klingt: `do_breath` | – | ✓ |
| `do_undertow` | Abgleich | klingt: `dg_pull` `do_breath` `dg_red_go` `flood_burst` | – | ✓ |
| `do_fade` | Abgleich | klingt: `do_fade_out` | – | ✓ |
| `do_mirrors` | Abgleich | klingt: `do_breath` `do_mirror_on` | – | ✓ |
| `do_drown` | Abgleich | klingt: `do_drown_up` | – | ✓ |
| `do_gaze` | Abgleich | klingt: `dg_beam` `do_breath` `dg_red_go` | – | ✓ |
| `do_echo` | Abgleich | klingt: `dg_magic` | – | ✓ |
| `hv_sweep` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `hv_push` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `hv_plow` | Abgleich | klingt: `dg_charge` `fg_draw` `dg_red_go` `ab_hs_charge` | – | ✓ |
| `hv_slam` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `slam` | – | ✓ |
| `hv_load` | Abgleich | klingt: `fg_draw` `swing_big` | – | ✓ |
| `hv_avalanche` | Abgleich | klingt: `fg_draw` `slam` | – | ✓ |
| `wz_bell` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `un_chime` | – | ✓ |
| `wz_staff` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `wz_shout` | Abgleich | klingt: `dg_magic` `dg_blade_go` `un_chime` | – | ✓ |
| `wz_toll` | Abgleich | klingt: `fg_draw` `un_chime` | – | ✓ |
| `wz_plaster` | Abgleich | klingt: `fg_draw` `slam` | – | ✓ |
| `wz_gather` | Abgleich | klingt: `dg_call` `foe_summon` | – | ✓ |
| `wz_proclaim` | Abgleich | klingt: `un_chime` | – | ✓ |
| `bo_jab` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `bo_swing` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `bo_harpoon` | Abgleich | klingt: `dg_shot` `fg_draw` `dg_blade_go` | – | ✓ |
| `bo_stomp` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `slam` | – | ✓ |
| `bo_rush` | Abgleich | klingt: `dg_charge` `fg_draw` `dg_red_go` `ab_hs_charge` | – | ✓ |
| `bo_net` | Abgleich | klingt: `fg_draw` `swing_big` | – | ✓ |
| `sg_lash` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `swing_big` | – | ✓ |
| `sg_whirl` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `swing_big` | – | ✓ |
| `sg_crack` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` `slam` | – | ✓ |
| `sg_drive` | Abgleich | klingt: `dg_charge` `at_lift` `dg_red_go` `ab_hs_charge` | – | ✓ |
| `sg_beat` | Abgleich | klingt: `at_lift` | – | ✓ |
| `sg_links` | Abgleich | klingt: `at_lift` `at_blow` | – | ✓ |
| `kw_poke` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `swing_big` | – | ✓ |
| `kw_rake` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `swing_big` | – | ✓ |
| `kw_kettle` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` `at_blow` | – | ✓ |
| `kw_embers` | Abgleich | klingt: `at_lift` `at_spark` | – | ✓ |
| `kw_haul` | Abgleich | klingt: `dg_charge` `at_lift` `dg_red_go` `ab_hs_charge` | – | ✓ |
| `kw_stoke` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` `at_blow` | – | ✓ |
| `ul_jab` | Abgleich | klingt: `dg_blade` `hs_gore_w` `dg_blade_go` `swing_big` | – | ✓ |
| `ul_sweep` | Abgleich | klingt: `dg_blade` `hs_gore_w` `dg_blade_go` `swing_big` | – | ✓ |
| `ul_snare` | Abgleich | klingt: `dg_pull` `hs_gore_w` `dg_blade_go` `swing_big` | – | ✓ |
| `ul_traps` | Abgleich | klingt: `hs_gore_w` `swing_big` | – | ✓ |
| `ul_pounce` | Abgleich | klingt: `hs_hoof_w` `hs_leap` | – | ✓ |
| `ul_back` | Abgleich | klingt: `hs_leap` | – | ✓ |
| `to_swing` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `to_shove` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `to_slam` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `slam` | – | ✓ |
| `to_charge` | Abgleich | klingt: `dg_charge` `fg_draw` `dg_red_go` `ab_hs_charge` | – | ✓ |
| `to_weights` | Abgleich | klingt: `fg_draw` | – | ✓ |
| `to_toll` | Abgleich | klingt: `dg_call` `fg_draw` `swing_big` | – | ✓ |
| `gl_pole` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `gl_wave` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` | – | ✓ |
| `gl_plant` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `slam` | – | ✓ |
| `gl_sabre` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_light` | – | ✓ |
| `gl_pennant` | Abgleich | klingt: `fg_draw` | – | ✓ |
| `gl_vault` | Abgleich | klingt: `fg_draw` `at_leap_up` | – | ✓ |
| `bd_bash` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `swing_big` | – | ✓ |
| `bd_gate` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` | – | ✓ |
| `bd_ram` | Abgleich | klingt: `dg_charge` `at_lift` `dg_red_go` `ab_hs_charge` | – | ✓ |
| `bd_shove` | Abgleich | klingt: `dg_charge` `at_lift` `dg_red_go` `ab_hs_charge` | – | ✓ |
| `bd_swing` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` | – | ✓ |
| `bd_planks` | Abgleich | klingt: `dg_shot` `at_lift` `dg_blade_go` `swing_big` | – | ✓ |
| `vt_scalpel` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_light` | – | ✓ |
| `vt_saw` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `swing_big` | – | ✓ |
| `vt_syringe` | Abgleich | klingt: `dg_shot` `fg_draw` `dg_blade_go` | – | ✓ |
| `vt_ether` | Abgleich | klingt: `fg_draw` | – | ✓ |
| `vt_flasks` | Abgleich | klingt: `dg_call` `fg_draw` | – | ✓ |
| `vt_step` | Abgleich | klingt: `foe_blink` | – | ✓ |
| `wk_swing` | Abgleich | klingt: `dg_blade` `do_gasp` `dg_blade_go` `swing_big` | – | ✓ |
| `wk_strike` | Abgleich | klingt: `dg_red` `do_gasp` `dg_red_go` | – | ✓ |
| `wk_throw` | Abgleich | klingt: `dg_shot` `do_gasp` `dg_blade_go` `foe_heave` | – | ✓ |
| `wk_dash` | Abgleich | klingt: `dg_charge` `do_gasp` `dg_blade_go` `ab_hs_charge` | – | ✓ |
| `wk_lanes` | Abgleich | klingt: `do_gasp` | – | ✓ |
| `wk_tug` | Abgleich | klingt: `dg_pull` `do_gasp` `dg_blade_go` | – | ✓ |
| `ar_slam` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` | – | ✓ |
| `ar_sweep` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `swing_big` | – | ✓ |
| `ar_rings` | Abgleich | klingt: `dg_red` `at_lift` `dg_red_go` | – | ✓ |
| `ar_whirl` | Abgleich | klingt: `dg_blade` `at_lift` `dg_blade_go` `mb_chain_hit` | – | ✓ |
| `ar_ingots` | Abgleich | klingt: `at_lift` `foe_heave` | – | ✓ |
| `ar_tug` | Abgleich | klingt: `dg_pull` `dg_blade_go` | – | ✓ |
| `nm_hook` | Abgleich | klingt: `dg_blade` `dg_blade_go` `swing_big` | – | ✓ |
| `nm_swing` | Abgleich | klingt: `dg_blade` `dg_blade_go` `swing_big` | – | ✓ |
| `nm_net` | Abgleich | klingt: `swing_light` | – | ✓ |
| `nm_drag` | Abgleich | klingt: `dg_charge` `dg_red_go` `hs_skid` | – | ✓ |
| `nm_rows` | Abgleich | klingt: `mb_chain_hit` | – | ✓ |
| `fc_saber` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_light` | – | ✓ |
| `fc_lunge` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `fc_salvo` | Abgleich | klingt: `fg_draw` | – | ✓ |
| `fc_board` | Abgleich | klingt: `fg_draw` | – | ✓ |
| `fc_tilt` | Abgleich | klingt: `fg_draw` | – | ✓ |
| `fc_crew` | Abgleich | klingt: `dg_call` `fg_draw` `hs_call2` | – | ✓ |
| `fc_fogstep` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` `swing_big` | – | ✓ |
| `me_sweep` | Abgleich | klingt: `dg_blade` `do_breath` `dg_blade_go` `swing_big` | – | ✓ |
| `me_flap` | Abgleich | klingt: `dg_blade` `do_breath` `dg_red_go` | – | ✓ |
| `me_shuttle` | Abgleich | klingt: `dg_shot` `do_breath` `dg_blade_go` `foe_heave` | – | ✓ |
| `me_lanes` | Abgleich | klingt: `do_breath` `sp_throw` | – | ✓ |
| `me_threads` | Abgleich | klingt: `do_breath` | – | ✓ |
| `me_shroud` | Abgleich | klingt: `do_breath` `sp_throw` | – | ✓ |
| `me_mend` | Abgleich | klingt: `dg_call` `do_breath` | – | ✓ |
| `me_call` | Abgleich | klingt: `dg_call` `do_breath` `do_mirror_on` | – | ✓ |
| `al_sweep` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `al_thrust` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `al_slam` | Abgleich | klingt: `dg_red` `fg_draw` `dg_red_go` | – | ✓ |
| `al_wax` | Abgleich | klingt: `fg_draw` | – | ✓ |
| `al_rows` | Abgleich | klingt: `fg_draw` | – | ✓ |
| `al_close` | Abgleich | klingt: `dg_call` `fg_draw` | – | ✓ |
| `al_curfew` | Abgleich | klingt: `dg_call` `fg_draw` `mo_bell` | – | ✓ |
| `al_staff` | Abgleich | klingt: `dg_call` `fg_draw` `mo_bell` | – | ✓ |
| `al_keys` | Abgleich | klingt: `fg_draw` | – | ✓ |
| `al_curtain` | Abgleich | klingt: `dg_pull` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `al_blind` | Abgleich | klingt: `dg_blade` `fg_draw` `dg_blade_go` `swing_big` | – | ✓ |
| `al_grief` | Abgleich | klingt: `dg_ground` `fg_draw` `dg_red_go` | – | ✓ |
| `rh_thrust` | Abgleich | klingt: `mb_raven_attack` `dg_blade` `dg_blade_go` `swing_big` | – | ✓ |
| `rh_hook` | Abgleich | klingt: `mb_raven_attack` `dg_blade` `dg_blade_go` `swing_big` | – | ✓ |
| `rh_rush` | Abgleich | klingt: `mb_raven_attack` `dg_charge` `dg_red_go` `swing_big` | – | ✓ |
| `rh_snares` | Abgleich | klingt: `mb_raven_attack` `sp_throw` `hit_metal` | – | ✓ |
| `rh_ravens` | Abgleich | klingt: `mb_raven_attack` `sig_ravens` `sp_throw` | – | ✓ |
| `rh_flock` | Abgleich | klingt: `mb_raven_attack` `sig_ravens` | – | ✓ |
| `wc_thrust` | Abgleich | klingt: `mb_captain_attack` `dg_blade` `dg_blade_go` `swing_big` | – | ✓ |
| `wc_bash` | Abgleich | klingt: `mb_captain_attack` `dg_blade` `dg_blade_go` `guard_hit` | – | ✓ |
| `wc_plant` | Abgleich | klingt: `mb_captain_attack` `dg_red` `dg_red_go` `swing_big` | – | ✓ |
| `wc_salvo` | Abgleich | klingt: `mb_captain_attack` `bow` | – | ✓ |
| `wc_hunt` | Abgleich | klingt: `mb_captain_attack` `bow` | – | ✓ |
| `wc_call` | Abgleich | klingt: `mb_captain_attack` `dg_call` `gate_portcullis_open` | – | ✓ |

### Zustand an mir
34 Einträge: 25 klingen, 9 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `burn` | Abgleich | klingt: `imp_fire` | – | ✓ |
| `chill` | Abgleich | klingt: `imp_ice` | – | ✓ |
| `freeze` | Abgleich | klingt: `st_freeze` | – | ✓ |
| `shock` | Abgleich | klingt: `imp_lightning` | – | ✓ |
| `wet` | Abgleich | klingt: `step_water` | – | ✓ |
| `weaken` | Abgleich | still: bewusst still (docs/SOUNDDESIGN.md, 2.5) | – | ✓ |
| `mark` | Abgleich | klingt: `st_curse` | – | ✓ |
| `poison` | Abgleich | klingt: `imp_poison` | – | ✓ |
| `bleed` | Abgleich | klingt: `bd_light` | – | ✓ |
| `stun` | Abgleich | klingt: `st_stun` | – | ✓ |
| `root` | Abgleich | klingt: `st_root` | – | ✓ |
| `slow` | Abgleich | still: bewusst still (docs/SOUNDDESIGN.md, 2.5) | – | ✓ |
| `silence` | Abgleich | klingt: `st_silence` | – | ✓ |
| `vulnerable` | Abgleich | klingt: `st_curse` | – | ✓ |
| `soulbind` | Abgleich | klingt: `imp_soul` | – | ✓ |
| `taunt` | Abgleich | still: bewusst still (docs/SOUNDDESIGN.md, 2.5) | – | ✓ |
| `curse` | Abgleich | klingt: `st_curse` | – | ✓ |
| `invisible` | Abgleich | klingt: `dodge` | – | ✓ |
| `invulnerable` | Abgleich | still: bewusst still (docs/SOUNDDESIGN.md, 2.5) | – | ✓ |
| `haste` | Abgleich | klingt: `swing_light` | – | ✓ |
| `regen` | Abgleich | still: bewusst still (docs/SOUNDDESIGN.md, 2.5) | – | ✓ |
| `fortify` | Abgleich | klingt: `st_boon` | – | ✓ |
| `loud` | Abgleich | still: zeigt nur an, was man ohnehin hört: die eigenen Schritte und Hiebe | – | ✓ |
| `cold` | Abgleich | klingt: `imp_ice` | – | ✓ |
| `warm` | Abgleich | klingt: `campfire_rest` | – | ✓ |
| `breathless` | Abgleich | klingt: `no_stamina` | – | ✓ |
| `heat` | Abgleich | klingt: `imp_fire` | – | ✓ |
| `dazzled` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `aboard` | Abgleich | still: an Bord klingen Riemen und Wellen (sea.ts, Rowing) | – | ✓ |
| `daylit` | Abgleich | klingt: `campfire_rest` | – | ✓ |
| `sunstruck` | Abgleich | still: das Bild zeigt es: Licht am Boden, gesenkte Haltung, dunkler Saum | – | ✓ |
| `shaded` | Abgleich | still: das Bild zeigt es: Licht am Boden, gesenkte Haltung, dunkler Saum | – | ✓ |
| `empower` | Abgleich | klingt: `st_boon` | – | ✓ |
| `enrage` | Abgleich | klingt: `st_boon` | – | ✓ |

### Zustand am Gegner
34 Einträge: 6 klingen, 28 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `burn` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `chill` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `freeze` | Abgleich | klingt: `st_freeze` | – | ✓ |
| `shock` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `wet` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `weaken` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `mark` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `poison` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `bleed` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `stun` | Abgleich | klingt: `st_stun` | – | ✓ |
| `root` | Abgleich | klingt: `st_root` | – | ✓ |
| `slow` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `silence` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `vulnerable` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `soulbind` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `taunt` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `curse` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `invisible` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `invulnerable` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `haste` | Abgleich | klingt: `el_frenzy` | – | ✓ |
| `regen` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `fortify` | Abgleich | still: der Treffer, der ihn bringt, trägt das Element; Dauerschaden am Gegner bleibt still (2.1, 2.5) | – | ✓ |
| `loud` | Abgleich | still: der Held selbst hört den Zustand, am Gegner zeigt ihn das Bild | – | ✓ |
| `cold` | Abgleich | still: der Held selbst hört den Zustand, am Gegner zeigt ihn das Bild | – | ✓ |
| `warm` | Abgleich | still: der Held selbst hört den Zustand, am Gegner zeigt ihn das Bild | – | ✓ |
| `breathless` | Abgleich | still: der Held selbst hört den Zustand, am Gegner zeigt ihn das Bild | – | ✓ |
| `heat` | Abgleich | still: der Held selbst hört den Zustand, am Gegner zeigt ihn das Bild | – | ✓ |
| `dazzled` | Abgleich | still: der Held selbst hört den Zustand, am Gegner zeigt ihn das Bild | – | ✓ |
| `aboard` | Abgleich | still: an Bord klingen Riemen und Wellen (sea.ts, Rowing) | – | ✓ |
| `daylit` | Abgleich | still: das Bild zeigt es: Licht am Boden, gesenkte Haltung, dunkler Saum | – | ✓ |
| `sunstruck` | Abgleich | still: das Bild zeigt es: Licht am Boden, gesenkte Haltung, dunkler Saum | – | ✓ |
| `shaded` | Abgleich | still: das Bild zeigt es: Licht am Boden, gesenkte Haltung, dunkler Saum | – | ✓ |
| `empower` | Abgleich | klingt: `el_frenzy` | – | ✓ |
| `enrage` | Abgleich | klingt: `el_frenzy` | – | ✓ |

### Zusammenspiel
15 Einträge: 15 klingen, 0 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `shatter` | Abgleich | klingt: `sy_core` `imp_ice` | – | ✓ |
| `shadowburn` | Abgleich | klingt: `sy_core` `imp_fire` `imp_dark` | – | ✓ |
| `charged_bulwark` | Abgleich | klingt: `sy_core` `imp_arcane` | – | ✓ |
| `collapse` | Abgleich | klingt: `sy_core` `imp_arcane` | – | ✓ |
| `soulstorm` | Abgleich | klingt: `sy_core` `imp_lightning` `imp_soul` | – | ✓ |
| `thunderstorm` | Abgleich | klingt: `sy_core` `imp_lightning` `imp_ice` | – | ✓ |
| `toxic_blast` | Abgleich | klingt: `sy_core` `imp_fire` `imp_poison` | – | ✓ |
| `steam_burst` | Abgleich | klingt: `sy_core` `steam_hiss` `imp_ice` | – | ✓ |
| `overload` | Abgleich | klingt: `sy_core` `imp_arcane` `imp_lightning` | – | ✓ |
| `blood_rite` | Abgleich | klingt: `sy_core` `imp_soul` | – | ✓ |
| `soul_harvest` | Abgleich | klingt: `sy_core` `imp_soul` `imp_dark` | – | ✓ |
| `landslide` | Abgleich | klingt: `sy_core` | – | ✓ |
| `pincer` | Abgleich | klingt: `sy_core` | – | ✓ |
| `firestorm` | Abgleich | klingt: `sy_core` `imp_fire` | – | ✓ |
| `mist_reaping` | Abgleich | klingt: `sy_core` `imp_dark` | – | ✓ |

### Gegenstand der Welt
44 Einträge: 12 klingen, 32 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `harbor` | Abgleich | still: öffnet ein Fenster, das selbst klingt | – | ✓ |
| `beat` | Abgleich | still: klingt über das Ereignis des Ablaufs: crank_turn, rune_on, wall_crumble, ignition | – | ✓ |
| `boat` | Abgleich | klingt: `lever` | – | ✓ |
| `landing` | Abgleich | still: klingt über sein eigenes Ereignis: salvage; das Boot klingt beim Ablegen und Anlegen | – | ✓ |
| `signal_fire` | Abgleich | klingt: `campfire_rest` | – | ✓ |
| `flotsam` | Abgleich | still: klingt über sein eigenes Ereignis: salvage; das Boot klingt beim Ablegen und Anlegen | – | ✓ |
| `convoy` | Abgleich | still: klingt über seine eigenen Ereignisse: boat_push beim Anhängen, boat_hit beim Losreißen, boat_lands im Hafen | – | ✓ |
| `chest` | Abgleich | klingt: `chest_t3` `chest` | – | ✓ |
| `exit_portal` | Abgleich | klingt: `portal_build` `portal` | – | ✓ |
| `lever` | Abgleich | klingt: `lever` | – | ✓ |
| `lore` | Abgleich | klingt: `lore_read` | – | ✓ |
| `sealed_gate` | Abgleich | klingt: `lore_read` | – | ✓ |
| `shrine` | Abgleich | still: klingt über sein eigenes Ereignis: shrine | – | ✓ |
| `cursed_shrine` | Abgleich | still: klingt über sein eigenes Ereignis: curse_bind | – | ✓ |
| `blood_altar` | Abgleich | still: klingt über sein eigenes Ereignis: blood_rite | – | ✓ |
| `path_altar` | Abgleich | still: klingt über sein eigenes Ereignis: ui_open_* | – | ✓ |
| `lost_soul` | Abgleich | still: klingt über sein eigenes Ereignis: soul_release | – | ✓ |
| `merchant` | Abgleich | still: klingt über sein eigenes Ereignis: trade und Begrüßung | – | ✓ |
| `event` | Abgleich | still: klingt über sein eigenes Ereignis: je Ereignis ein eigenes fx | – | ✓ |
| `resource` | Abgleich | still: klingt über sein eigenes Ereignis: harvest_* | – | ✓ |
| `campfire` | Abgleich | still: klingt über sein eigenes Ereignis: campfire_rest | – | ✓ |
| `secret_wall` | Abgleich | still: klingt über sein eigenes Ereignis: wall_crumble | – | ✓ |
| `rune_plate` | Abgleich | still: klingt über sein eigenes Ereignis: rune_on | – | ✓ |
| `npc` | Abgleich | still: klingt über sein eigenes Ereignis: Laut der Person | – | ✓ |
| `building` | Abgleich | still: klingt über sein eigenes Ereignis: ui_open_* | – | ✓ |
| `breakable` | Abgleich | still: klingt über sein eigenes Ereignis: break_* | – | ✓ |
| `firebowl` | Abgleich | still: klingt über sein eigenes Ereignis: bowl_lit und fire_out | – | ✓ |
| `crank` | Abgleich | klingt: `lever` | – | ✓ |
| `stand_mirror` | Abgleich | still: klingt über sein eigenes Ereignis: mirror_turn, stone_crack und stone_break | – | ✓ |
| `wind_stone` | Abgleich | still: klingt über sein eigenes Ereignis: mirror_turn, stone_crack und stone_break | – | ✓ |
| `sun_cloth` | Abgleich | still: klingt über sein eigenes Ereignis: cloth_torn, shutter_open, cover_closed | – | ✓ |
| `sun_shutter` | Abgleich | still: klingt über sein eigenes Ereignis: cloth_torn, shutter_open, cover_closed | – | ✓ |
| `chime` | Abgleich | still: klingt über sein eigenes Ereignis: chime_ring | – | ✓ |
| `tunnel` | Abgleich | still: danach lädt das nächste Gebiet mit eigenem Klang | – | ✓ |
| `ice_door` | Abgleich | still: klingt über sein eigenes Ereignis: ice_break und thaw | – | ✓ |
| `quest` | Abgleich | still: klingt über sein eigenes Ereignis: shrine_bless, cleanse, chain_break, seal_break | – | ✓ |
| `hunt_board` | Abgleich | still: klingt über sein eigenes Ereignis: ui_open_* | – | ✓ |
| `hunt_track` | Abgleich | klingt: `lore_read` | – | ✓ |
| `hunt_camp` | Abgleich | still: das Zelt steht nur da; was dort liegt, klingt als hunt_find und track_read | – | ✓ |
| `hunt_find` | Abgleich | klingt: `item` | – | ✓ |
| `hold_ring` | Abgleich | still: Zug der Kette: Rasseln und Ruck klingen als Effekt (chain_rattle, chain_yank); der Ring leuchtet nur | – | ✓ |
| `chain_bolt` | Abgleich | klingt: `lever` | – | ✓ |
| `cat` | Abgleich | still: Kuschel und Gizmo haben eigene Aufnahmen und klingen über cats.ts und film.ts, nicht als Gegenstand | – | ✓ |
| `keepsake` | Abgleich | klingt: `lore_read` | – | ✓ |

### Tor
7 Einträge: 6 klingen, 1 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `thorns` | Abgleich | klingt: `gate_thorns_open` `gate_thorns_close` | – | ✓ |
| `portcullis` | Abgleich | klingt: `gate_portcullis_open` `gate_portcullis_close` | – | ✓ |
| `veil` | Abgleich | klingt: `gate_veil_open` `gate_veil_close` | – | ✓ |
| `fire` | Abgleich | klingt: `gate_fire_open` `gate_fire_close` | – | ✓ |
| `hidden` | Abgleich | still: meldet sich als wall_crumble | – | ✓ |
| `trunk` | Abgleich | klingt: `gate_thorns_open` `gate_thorns_close` | – | ✓ |
| `cross` | Abgleich | klingt: `gate_thorns_open` `gate_thorns_close` | – | ✓ |

### Requisite
14 Einträge: 14 klingen, 0 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `campfire` | Abgleich | klingt: `em_fire` | – | ✓ |
| `brazier` | Abgleich | klingt: `em_fire` | – | ✓ |
| `torch` | Abgleich | klingt: `em_fire` | – | ✓ |
| `candles` | Abgleich | klingt: `em_fire` | – | ✓ |
| `lantern` | Abgleich | klingt: `em_fire` | – | ✓ |
| `crystal_blue` | Abgleich | klingt: `em_crystal` | – | ✓ |
| `crystal_violet` | Abgleich | klingt: `em_crystal` | – | ✓ |
| `eclipse_shard` | Abgleich | klingt: `em_crystal` | – | ✓ |
| `rune_stone` | Abgleich | klingt: `em_crystal` | – | ✓ |
| `obelisk` | Abgleich | klingt: `em_obelisk` | – | ✓ |
| `monolith` | Abgleich | klingt: `em_obelisk` | – | ✓ |
| `chain_pillar` | Abgleich | klingt: `em_chain` | – | ✓ |
| `rift` | Abgleich | klingt: `em_rift` | – | ✓ |
| `lava_vent` | Abgleich | klingt: `em_vent` | – | ✓ |

### Augenblick
30 Einträge: 30 klingen, 0 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `Schild eines Gegners entsteht` | Abgleich | klingt: `foe_shield_on` | – | ✓ |
| `Schild eines Gegners zerspringt` | Abgleich | klingt: `el_shield_pop` | – | ✓ |
| `Portal zur Heimkehr baut sich auf` | Abgleich | klingt: `portal_build` | – | ✓ |
| `Spiegelbilder stehen da` | Abgleich | klingt: `do_image_loop` `do_weep` | – | ✓ |
| `Herz schwebt` | Abgleich | klingt: `eh_hover_loop` `arena_eh` | – | ✓ |
| `Elite kommt in Sicht` | Abgleich | klingt: `elite_mark` | – | ✓ |
| `raven_hunter: Auftritt` | Abgleich | klingt: `sig_ravens` `mb_raven_intro` | – | ✓ |
| `raven_hunter: Wendung` | Abgleich | klingt: `sig_ravens` `foe_blink` `mb_raven_turn` | – | ✓ |
| `raven_hunter: Fall` | Abgleich | klingt: `elite_death` `sig_ravens` `mb_raven_death` | – | ✓ |
| `wall_captain: Auftritt` | Abgleich | klingt: `gate_portcullis_close` `guard_hit` `mb_captain_intro` | – | ✓ |
| `wall_captain: Wendung` | Abgleich | klingt: `guard_break` `bow` `mb_captain_turn` | – | ✓ |
| `wall_captain: Fall` | Abgleich | klingt: `elite_death` `hit_metal` `mb_captain_death` | – | ✓ |
| `high_priest: Auftritt` | Abgleich | klingt: `do_drown_up` `mb_priest_intro` | – | ✓ |
| `high_priest: Wendung` | Abgleich | klingt: `boss_drowned_oracle_geyser` `do_drown_up` `mb_priest_turn` | – | ✓ |
| `high_priest: Fall` | Abgleich | klingt: `elite_death` `do_drain` `mb_priest_death` | – | ✓ |
| `chain_smith: Auftritt` | Abgleich | klingt: `forge_hammer` `chain_break` `mb_smith_intro` | – | ✓ |
| `chain_smith: Wendung` | Abgleich | klingt: `at_white` `forge_hammer` `mb_smith_turn` | – | ✓ |
| `chain_smith: Fall` | Abgleich | klingt: `elite_death` `chain_break` `mb_smith_death` | – | ✓ |
| `chain_master: Auftritt` | Abgleich | klingt: `chain_break` `mb_master_intro` | – | ✓ |
| `chain_master: Wendung` | Abgleich | klingt: `eclipse_blast` `chain_break` `mb_master_turn` | – | ✓ |
| `chain_master: Fall` | Abgleich | klingt: `elite_death` `chain_break` `mb_master_death` | – | ✓ |
| `Zweiter Mond geht auf` | Abgleich | klingt: `ar_ring` | – | ✓ |
| `Jemand betritt die Zuflucht` | Abgleich | klingt: `vi_arrive` | – | ✓ |
| `Jemand verlässt die Zuflucht` | Abgleich | klingt: `vi_leave` | – | ✓ |
| `Portal am Ende eines Auftrags` | Abgleich | klingt: `portal_build` | – | ✓ |
| `Held: wenig Leben` | Abgleich | klingt: `low_hp` | – | ✓ |
| `Held: Ausdauer leer` | Abgleich | klingt: `no_stamina` | – | ✓ |
| `Held: Ultimate bereit` | Abgleich | klingt: `ult_ready` | – | ✓ |
| `Held: am Boden` | Abgleich | klingt: `down_self` `down_loop` | – | ✓ |
| `Held: Schild gewonnen` | Abgleich | klingt: `sh_gain` | – | ✓ |

### Auftrag
78 Einträge: 78 klingen, 0 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `light: Teil geschafft` | Abgleich | klingt: `qu_step` | – | ✓ |
| `light: Spiegel füllt sich` | Abgleich | klingt: `li_ping` | – | ✓ |
| `light: Spiegel ist voll` | Abgleich | klingt: `campfire_rest` | – | ✓ |
| `free: Teil geschafft` | Abgleich | klingt: `qu_step` | – | ✓ |
| `free: Käfig auf` | Abgleich | klingt: `chain_break` | – | ✓ |
| `pilot: Teil geschafft` | Abgleich | klingt: `qu_step` | – | ✓ |
| `pilot: Boot angehängt` | Abgleich | klingt: `sea_oar` | – | ✓ |
| `pilot: Boot reißt sich los` | Abgleich | klingt: `sea_hull` | – | ✓ |
| `pilot: Boote im Hafen` | Abgleich | klingt: `sea_hull` | – | ✓ |
| `pilot: Mannschaft versorgt` | Abgleich | klingt: `campfire_rest` | – | ✓ |
| `bell: Teil geschafft` | Abgleich | klingt: `qu_step` | – | ✓ |
| `bell: Handglocke nehmen` | Abgleich | klingt: `qu_lift` | – | ✓ |
| `bell: Handglocke klingt beim Laufen` | Abgleich | klingt: `un_chime` | – | ✓ |
| `bell: An die Hand genommen` | Abgleich | klingt: `shrine` | – | ✓ |
| `dawn: Teil geschafft` | Abgleich | klingt: `qu_step` | – | ✓ |
| `dawn: Tuch fliegt über die Laterne` | Abgleich | klingt: `cloak_land` | – | ✓ |
| `dawn: Tuch weggerissen` | Abgleich | klingt: `mo_tear` | – | ✓ |
| `boss: Auftrag erfüllt` | Abgleich | klingt: `seal_break` | – | ✓ |
| `traces: Teil geschafft` | Abgleich | klingt: `qu_step` | – | ✓ |
| `traces: Spur gefunden` | Abgleich | klingt: `qu_trace` | – | ✓ |
| `traces: Licht entzündet` | Abgleich | klingt: `shrine` | – | ✓ |
| `seals: Teil geschafft` | Abgleich | klingt: `qu_step` | – | ✓ |
| `seals: Siegel bricht` | Abgleich | klingt: `seal_break` | – | ✓ |
| `hunt: Teil geschafft` | Abgleich | klingt: `qu_step` | – | ✓ |
| `hunt: Gejagter entkommt` | Abgleich | klingt: `foe_blink` | – | ✓ |
| `escort: Teil geschafft` | Abgleich | klingt: `qu_step` | – | ✓ |
| `escort: Schützling stürzt und ruft` | Abgleich | klingt: `qu_fall` `down_ally` | – | ✓ |
| `escort: Schützling steht wieder auf` | Abgleich | klingt: `revive` | – | ✓ |
| `escort: Schützling in Not` | Abgleich | klingt: `maera: hurt` | – | ✓ |
| `escort: Schützling erleichtert` | Abgleich | klingt: `qu_step` `maera: happy` | – | ✓ |
| `escort: Schützling geht mit` | Abgleich | klingt: `foot_dirt` | – | ✓ |
| `hold: Teil geschafft` | Abgleich | klingt: `qu_step` | – | ✓ |
| `hold: mitnehmen` | Abgleich | klingt: `qu_log` `harvest_wood` | – | ✓ |
| `hold: entzünden, öffnen` | Abgleich | klingt: `qu_fire_up` `em_fire` | – | ✓ |
| `hold: steht` | Abgleich | klingt: `em_fire` | – | ✓ |
| `hold: nachlegen` | Abgleich | klingt: `qu_log` `qu_fire_up` | – | ✓ |
| `hold: droht auszugehen` | Abgleich | klingt: `qu_fire_up` `steam_hiss` | – | ✓ |
| `hold: unter Schlägen` | Abgleich | klingt: `imp_fire` | – | ✓ |
| `hold: fällt aus` | Abgleich | klingt: `qu_fire_out` | – | ✓ |
| `hold: mitnehmen` | Abgleich | klingt: `harvest_pearl` | – | ✓ |
| `hold: entzünden, öffnen` | Abgleich | klingt: `portal_build` `em_portal` | – | ✓ |
| `hold: steht` | Abgleich | klingt: `em_portal` | – | ✓ |
| `hold: nachlegen` | Abgleich | klingt: `qu_crystal_in` | – | ✓ |
| `hold: droht auszugehen` | Abgleich | klingt: `portal_build` `rune_fail` | – | ✓ |
| `hold: unter Schlägen` | Abgleich | klingt: `hit_metal` | – | ✓ |
| `hold: fällt aus` | Abgleich | klingt: `qu_portal_out` | – | ✓ |
| `hold: mitnehmen` | Abgleich | klingt: `qu_log` `harvest_wood` | – | ✓ |
| `hold: entzünden, öffnen` | Abgleich | klingt: `qu_crystal_in` `qu_lock_turn` `em_obelisk` | – | ✓ |
| `hold: steht` | Abgleich | klingt: `em_obelisk` | – | ✓ |
| `hold: nachlegen` | Abgleich | klingt: `qu_crystal_in` `qu_fire_up` | – | ✓ |
| `hold: droht auszugehen` | Abgleich | klingt: `qu_crystal_in` `qu_lock_turn` `rune_fail` | – | ✓ |
| `hold: unter Schlägen` | Abgleich | klingt: `hit_metal` | – | ✓ |
| `hold: Tor geht ein Stück auf` | Abgleich | klingt: `qu_lock_turn` | – | ✓ |
| `hold: fällt aus` | Abgleich | klingt: `rune_fail` `gate_portcullis_close` | – | ✓ |
| `salvage: Teil geschafft` | Abgleich | klingt: `qu_step` | – | ✓ |
| `salvage: Last heben` | Abgleich | klingt: `qu_lift` | – | ✓ |
| `salvage: Last absetzen` | Abgleich | klingt: `qu_drop` | – | ✓ |
| `salvage: Last auf dem Karren` | Abgleich | klingt: `campfire_rest` | – | ✓ |
| `salvage: Last tragen` | Abgleich | klingt: `ge_strap` | – | ✓ |
| `dark: Teil geschafft` | Abgleich | klingt: `qu_step` | – | ✓ |
| `dark: Riss summt` | Abgleich | klingt: `em_rift` | – | ✓ |
| `dark: Riss reißt auf` | Abgleich | klingt: `qu_rift_tear` | – | ✓ |
| `dark: Riss schließt sich` | Abgleich | klingt: `rift_close` | – | ✓ |
| `dark: Gefahr steigt` | Abgleich | klingt: `eclipse_shift` | – | ✓ |
| `sled: Teil geschafft` | Abgleich | klingt: `qu_step` | – | ✓ |
| `sled: Seil nehmen` | Abgleich | klingt: `qu_lift` | – | ✓ |
| `sled: Schlitten ziehen` | Abgleich | klingt: `ge_strap` | – | ✓ |
| `sled: Ofen brennt` | Abgleich | klingt: `fr_bowl_on` | – | ✓ |
| `sled: Ofen geht aus` | Abgleich | klingt: `fr_bowl_off` | – | ✓ |
| `sled: Sturm zieht auf` | Abgleich | klingt: `fr_storm` | – | ✓ |
| `sled: Wehe weggeschaufelt` | Abgleich | klingt: `fr_snowfall` | – | ✓ |
| `door: Teil geschafft` | Abgleich | klingt: `qu_step` | – | ✓ |
| `door: Ziel erledigt` | Abgleich | klingt: `qu_lift` | – | ✓ |
| `door: Ziel leuchtet` | Abgleich | klingt: `shrine` | – | ✓ |
| `captain: Teil geschafft` | Abgleich | klingt: `qu_step` | – | ✓ |
| `captain: Spur gelesen` | Abgleich | klingt: `lore_read` | – | ✓ |
| `captain: Hauptmann flieht` | Abgleich | klingt: `hs_leap` | – | ✓ |
| `captain: Kettenglied` | Abgleich | klingt: `chain_break` | – | ✓ |

### Oberfläche
65 Einträge: 65 klingen, 0 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `click` | Abgleich | klingt: `ui_tap` | – | ✓ |
| `hover` | Abgleich | klingt: `hover` | – | ✓ |
| `open` | Abgleich | klingt: `ui_panel_open` | – | ✓ |
| `close` | Abgleich | klingt: `ui_panel_close` | – | ✓ |
| `equip` | Abgleich | klingt: `equip` | – | ✓ |
| `error` | Abgleich | klingt: `ui_deny` | – | ✓ |
| `success` | Abgleich | klingt: `ui_confirm` | – | ✓ |
| `levelup` | Abgleich | klingt: `ui_talent` | – | ✓ |
| `forge` | Abgleich | klingt: `forge` | – | ✓ |
| `trade` | Abgleich | klingt: `trade` | – | ✓ |
| `ui_tab` | Abgleich | klingt: `ui_tab` | – | ✓ |
| `ui_toggle_on` | Abgleich | klingt: `ui_toggle_on` | – | ✓ |
| `ui_toggle_off` | Abgleich | klingt: `ui_toggle_off` | – | ✓ |
| `ui_slide` | Abgleich | klingt: `ui_slide` | – | ✓ |
| `ui_map_open` | Abgleich | klingt: `ui_map_open` | – | ✓ |
| `ui_map_close` | Abgleich | klingt: `ui_map_close` | – | ✓ |
| `ui_open_smithy` | Abgleich | klingt: `ui_open_smithy` | – | ✓ |
| `ui_open_archive` | Abgleich | klingt: `ui_open_archive` | – | ✓ |
| `ui_open_sanctuary` | Abgleich | klingt: `ui_open_sanctuary` | – | ✓ |
| `ui_open_market` | Abgleich | klingt: `ui_open_market` | – | ✓ |
| `ui_open_training` | Abgleich | klingt: `ui_open_training` | – | ✓ |
| `ui_open_portal` | Abgleich | klingt: `ui_open_portal` | – | ✓ |
| `ui_attribute` | Abgleich | klingt: `ui_attribute` | – | ✓ |
| `ui_ability_learn` | Abgleich | klingt: `ui_ability_learn` | – | ✓ |
| `ui_vow` | Abgleich | klingt: `ui_vow` | – | ✓ |
| `ui_enhance` | Abgleich | klingt: `ui_enhance` `ui_temper` | – | ✓ |
| `ui_reforge` | Abgleich | klingt: `ui_reforge` `ui_temper` | – | ✓ |
| `ui_craft` | Abgleich | klingt: `ui_craft` `ui_temper` | – | ✓ |
| `ui_salvage` | Abgleich | klingt: `ui_salvage` | – | ✓ |
| `ui_coin_pay` | Abgleich | klingt: `ui_coin_pay` | – | ✓ |
| `ui_potion_slot` | Abgleich | klingt: `ui_potion_slot` | – | ✓ |
| `ui_dialog_next` | Abgleich | klingt: `ui_dialog_next` | – | ✓ |
| `ui_join` | Abgleich | klingt: `ui_join` | – | ✓ |
| `ui_leave` | Abgleich | klingt: `ui_leave` | – | ✓ |
| `ui_ready` | Abgleich | klingt: `ui_ready` | – | ✓ |
| `ui_embark` | Abgleich | klingt: `ui_embark` | – | ✓ |
| `ui_bag_open` | Abgleich | klingt: `ui_bag_open` | – | ✓ |
| `ui_bag_close` | Abgleich | klingt: `ui_bag_close` | – | ✓ |
| `ui_pick` | Abgleich | klingt: `ui_pick` | – | ✓ |
| `ui_wear_blade` | Abgleich | klingt: `ui_wear_blade` | – | ✓ |
| `ui_wear_shaft` | Abgleich | klingt: `ui_wear_shaft` | – | ✓ |
| `ui_wear_plate` | Abgleich | klingt: `ui_wear_plate` | – | ✓ |
| `ui_wear_soft` | Abgleich | klingt: `ui_wear_soft` | – | ✓ |
| `ui_wear_trinket` | Abgleich | klingt: `ui_wear_trinket` | – | ✓ |
| `ui_wear_all` | Abgleich | klingt: `ui_wear_all` | – | ✓ |
| `ui_unwear` | Abgleich | klingt: `ui_unwear` | – | ✓ |
| `ui_lock` | Abgleich | klingt: `ui_lock` | – | ✓ |
| `ui_unlock` | Abgleich | klingt: `ui_unlock` | – | ✓ |
| `build_up` | Abgleich | klingt: `build_up` | – | ✓ |
| `ui_forge_full` | Abgleich | klingt: `ui_enhance` `ui_temper_full` | – | ✓ |
| `ui_forge_rare` | Abgleich | klingt: `ui_craft` `ui_temper` `item_rare` | – | ✓ |
| `ui_forge_epic` | Abgleich | klingt: `ui_craft` `ui_temper` `item_epic` | – | ✓ |
| `ui_forge_legend` | Abgleich | klingt: `ui_craft` `ui_temper` `legendary` | – | ✓ |
| `ui_forge_melt` | Abgleich | klingt: `ui_salvage` `steam_hiss` | – | ✓ |
| `ui_pot_in` | Abgleich | klingt: `ui_pot_in` | – | ✓ |
| `ui_pot_out` | Abgleich | klingt: `ui_pot_out` | – | ✓ |
| `ui_map_zoom` | Abgleich | klingt: `ui_map_zoom` | – | ✓ |
| `ui_map_slip` | Abgleich | klingt: `ui_map_slip` | – | ✓ |
| `ui_travel` | Abgleich | klingt: `ui_travel` | – | ✓ |
| `ui_invite` | Abgleich | klingt: `soc_invite` | – | ✓ |
| `ui_message` | Abgleich | klingt: `soc_message` | – | ✓ |
| `ui_quick` | Abgleich | klingt: `soc_quick` | – | ✓ |
| `ui_friend` | Abgleich | klingt: `soc_friend` | – | ✓ |
| `ui_goal` | Abgleich | klingt: `qu_goal` | – | ✓ |
| `ui_chapter` | Abgleich | klingt: `qu_chapter` | – | ✓ |

### Film
154 Einträge: 152 klingen, 2 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `kette 1a` | Abgleich | klingt: `wx_gust` `foot_grass` | – | ✓ |
| `kette 1b` | Abgleich | still: hier spricht jemand | – | ✓ |
| `kette 2a` | Abgleich | klingt: `wx_gust` | – | ✓ |
| `kette 2b` | Abgleich | klingt: `wx_gust` | – | ✓ |
| `kette 3a` | Abgleich | klingt: `forge_hammer` `em_fire` | – | ✓ |
| `kette 3a: Ruck bei 0.72 s` | Abgleich | klingt: `forge_hammer` | – | ✓ |
| `kette 3a: Ruck bei 1.72 s` | Abgleich | klingt: `forge_hammer` | – | ✓ |
| `kette 3b` | Abgleich | klingt: `forge_hammer` `em_chain` `eclipse_shift` `em_fire` | – | ✓ |
| `kette 3b: Ruck bei 0.02 s` | Abgleich | klingt: `em_chain` `eclipse_shift` | – | ✓ |
| `kette 3c` | Abgleich | klingt: `em_chain` `chain_break` | – | ✓ |
| `kette 3c: Ruck bei 1.5 s` | Abgleich | klingt: `chain_break` | – | ✓ |
| `kette 3d` | Abgleich | klingt: `em_chain` | – | ✓ |
| `kette 3d: Ruck bei 1.05 s` | Abgleich | klingt: `em_chain` | – | ✓ |
| `kette 3d: Ruck bei 2.2 s` | Abgleich | klingt: `em_chain` | – | ✓ |
| `kette 3e` | Abgleich | klingt: `em_chain` `slam` `chain_break` | – | ✓ |
| `kette 3e: Ruck bei 0.3 s` | Abgleich | klingt: `em_chain` `slam` `chain_break` | – | ✓ |
| `kette 4a` | Abgleich | klingt: `eclipse_blast` `mirror_break` `seal_break` | – | ✓ |
| `kette 4a: Ruck bei 0.05 s` | Abgleich | klingt: `eclipse_blast` `mirror_break` | – | ✓ |
| `kette 4b` | Abgleich | klingt: `slam` `eclipse_bed` | – | ✓ |
| `kette 4b: Ruck bei 2.1 s` | Abgleich | klingt: `slam` | – | ✓ |
| `kette 4b: Ruck bei 3.4 s` | Abgleich | klingt: `slam` | – | ✓ |
| `kette 4c` | Abgleich | klingt: `wx_gust` `eclipse_bed` | – | ✓ |
| `kette 5a` | Abgleich | klingt: `wall_crumble` `so_army_rise` `eclipse_bed` | – | ✓ |
| `kette 5b` | Abgleich | klingt: `so_army_rise` `sig_whisper` `fw_lost` | – | ✓ |
| `kette 6a` | Abgleich | klingt: `hs_breath` | – | ✓ |
| `kette 6b` | Abgleich | klingt: `fg_draw` | – | ✓ |
| `kette 6c` | Abgleich | klingt: `do_breath` | – | ✓ |
| `kette 6d` | Abgleich | klingt: `at_breath` `slam` | – | ✓ |
| `kette 6d: Ruck bei 1.75 s` | Abgleich | klingt: `slam` | – | ✓ |
| `kette 7a` | Abgleich | klingt: `loot_beam` `sig_whisper` `soul_release` | – | ✓ |
| `kette 7b` | Abgleich | klingt: `soul_release` `wx_rain_stone` | – | ✓ |
| `kette 8` | Abgleich | klingt: `wx_thunder_far` `fw_lost` `foot_stone` `step_water` `wx_rain_stone` | – | ✓ |
| `laterne L1` | Abgleich | klingt: `fw_lost` `sig_whisper` `wx_rain_stone` | – | ✓ |
| `laterne L2` | Abgleich | klingt: `loot_beam` `soul_release` `wx_rain_stone` | – | ✓ |
| `laterne L2: Ruck bei 0.5 s` | Abgleich | klingt: `loot_beam` | – | ✓ |
| `laterne L3` | Abgleich | klingt: `loot_beam` `wx_rain_stone` | – | ✓ |
| `k_woods g1` | Abgleich | klingt: `wx_gust` `loot_beam` `em_fire` | – | ✓ |
| `k_woods g2` | Abgleich | klingt: `loot_beam` `soul_release` `eclipse_shift` `em_fire` | – | ✓ |
| `k_woods g2: Ruck bei 1.5 s` | Abgleich | klingt: `soul_release` `eclipse_shift` | – | ✓ |
| `k_woods g3w` | Abgleich | klingt: `em_fire` | – | ✓ |
| `k_woods zw` | Abgleich | klingt: `sig_whisper` `loot_beam` `wx_gust` | – | ✓ |
| `k_valtheris g1` | Abgleich | klingt: `wx_gust` `loot_beam` `em_fire` | – | ✓ |
| `k_valtheris g2` | Abgleich | klingt: `loot_beam` `soul_release` `eclipse_shift` `em_fire` | – | ✓ |
| `k_valtheris g2: Ruck bei 1.5 s` | Abgleich | klingt: `soul_release` `eclipse_shift` | – | ✓ |
| `k_valtheris g3v` | Abgleich | klingt: `fw_lost` `em_fire` | – | ✓ |
| `k_valtheris zv` | Abgleich | klingt: `do_breath` | – | ✓ |
| `k_sanctum g1` | Abgleich | klingt: `wx_gust` `loot_beam` `em_fire` | – | ✓ |
| `k_sanctum g2` | Abgleich | klingt: `loot_beam` `soul_release` `eclipse_shift` `em_fire` | – | ✓ |
| `k_sanctum g2: Ruck bei 1.5 s` | Abgleich | klingt: `soul_release` `eclipse_shift` | – | ✓ |
| `k_sanctum g3s` | Abgleich | klingt: `em_fire` | – | ✓ |
| `k_sanctum zs` | Abgleich | klingt: `at_breath` `slam` | – | ✓ |
| `k_ashlands g1` | Abgleich | klingt: `wx_gust` `loot_beam` `em_fire` | – | ✓ |
| `k_ashlands g2` | Abgleich | klingt: `loot_beam` `soul_release` `eclipse_shift` `em_fire` | – | ✓ |
| `k_ashlands g2: Ruck bei 1.5 s` | Abgleich | klingt: `soul_release` `eclipse_shift` | – | ✓ |
| `k_ashlands g3a` | Abgleich | klingt: `soul_release` `loot_beam` `em_fire` | – | ✓ |
| `k_ashlands za` | Abgleich | klingt: `em_chain` `eclipse_shift` `eclipse_bed` | – | ✓ |
| `k_citadel s1` | Abgleich | klingt: `em_chain` `chain_break` `eclipse_blast` `soul_release` `eclipse_bed` | – | ✓ |
| `k_citadel s1: Ruck bei 0.6 s` | Abgleich | klingt: `em_chain` | – | ✓ |
| `k_citadel s1: Ruck bei 2.6 s` | Abgleich | klingt: `chain_break` `eclipse_blast` | – | ✓ |
| `k_citadel s2` | Abgleich | klingt: `soul_release` | – | ✓ |
| `k_citadel s3` | Abgleich | klingt: `wx_gust` | – | ✓ |
| `k_citadel s4` | Abgleich | klingt: `fw_lost` `soul_release` | – | ✓ |
| `k_citadel s5` | Abgleich | still: hier spricht jemand | – | ✓ |
| `k_citadel s6` | Abgleich | klingt: `wx_gust` | – | ✓ |
| `k_citadel s7` | Abgleich | klingt: `wx_gust` | – | ✓ |
| `f_open s8` | Abgleich | klingt: `wx_gust` | – | ✓ |
| `f_open p1` | Abgleich | klingt: `wx_gust` `foot_stone` | – | ✓ |
| `f_open p2` | Abgleich | klingt: `foot_stone` `em_fire` `steam_hiss` `wx_gust` | – | ✓ |
| `f_open p3` | Abgleich | klingt: `em_fire` `sig_whisper` `wx_gust` | – | ✓ |
| `f_close p4` | Abgleich | klingt: `wx_gust` `loot_beam` `soul_release` | – | ✓ |
| `f_close p5` | Abgleich | klingt: `imp_fire` `soul_release` `em_fire` | – | ✓ |
| `f_close s9` | Abgleich | klingt: `wx_gust` | – | ✓ |
| `f_sands l1` | Abgleich | klingt: `wx_gust` `lever` `soul_release` | – | ✓ |
| `f_sands l2` | Abgleich | klingt: `imp_fire` `soul_release` `em_fire` | – | ✓ |
| `f_sands l3` | Abgleich | klingt: `wx_gust` `loot_beam` | – | ✓ |
| `u_close u1` | Abgleich | klingt: `lever` `gate_portcullis_open` `loot_beam` `foot_stone` | – | ✓ |
| `u_close u2` | Abgleich | klingt: `foot_stone` `wx_gust` `soul_release` | – | ✓ |
| `u_close u3` | Abgleich | klingt: `foot_stone` `soul_release` | – | ✓ |
| `m_close m1` | Abgleich | klingt: `wx_gust` `loot_beam` | – | ✓ |
| `m_close m2` | Abgleich | klingt: `soul_release` | – | ✓ |
| `m_close m3` | Abgleich | klingt: `foot_dirt` `wx_gust` | – | ✓ |
| `m_close m4` | Abgleich | klingt: `fi_whistle` | – | ✓ |
| `m_close m5` | Abgleich | klingt: `mt_cloth` `ui_dialog_next` | – | ✓ |
| `m_close m7` | Abgleich | klingt: `wx_gust` `sc_lightsands_mid` | – | ✓ |
| `m_close m6` | Abgleich | klingt: `loot_beam` `soul_release` | – | ✓ |
| `b_ashlands b_ashlands_zimmer` | Abgleich | klingt: `un_door` `foot_wood` `em_fire` | – | ✓ |
| `b_ashlands b_ashlands_ofen` | Abgleich | klingt: `foot_wood` `un_door` `em_fire` | – | ✓ |
| `b_ashlands b_ashlands_schlitten` | Abgleich | klingt: `mt_cloth` `foot_wood` `em_fire` | – | ✓ |
| `b_ashlands b_ashlands_fenster` | Abgleich | klingt: `foot_wood` `em_fire` | – | ✓ |
| `b_ashlands b_ashlands_land` | Abgleich | klingt: `wx_ember_gust` `wall_crumble` `em_fire` | – | ✓ |
| `b_ashlands b_ashlands_vorhang` | Abgleich | klingt: `mt_cloth` `em_fire` | – | ✓ |
| `b_citadel b_citadel_feuer` | Abgleich | klingt: `foot_stone` `ge_scrape` `em_fire` | – | ✓ |
| `b_citadel b_citadel_schleifstein` | Abgleich | klingt: `ge_scrape` `fg_draw` `em_fire` | – | ✓ |
| `b_citadel b_citadel_brot` | Abgleich | klingt: `mt_cloth` `ui_wear_soft` `em_fire` | – | ✓ |
| `b_citadel b_citadel_sonne` | Abgleich | klingt: `wx_gust` `em_fire` | – | ✓ |
| `b_citadel b_citadel_kuschel` | Abgleich | klingt: `em_fire` `cat_purr_kuschel` | – | ✓ |
| `b_citadel b_citadel_gizmo` | Abgleich | klingt: `foot_stone` `mt_cloth` `cat_mew_gizmo` `em_fire` | – | ✓ |
| `b_citadel b_citadel_portal` | Abgleich | klingt: `portal_build` `foot_stone` `portal` `em_portal` | – | ✓ |
| `b_citadel b_citadel_warten` | Abgleich | klingt: `em_fire` `em_portal` `cat_purr_kuschel` | – | ✓ |
| `b_valtheris b_valtheris_1` | Abgleich | klingt: `foot_stone` `un_crowd` `bell_tower` `wall_crumble` `em_fire` | – | ✓ |
| `b_valtheris b_valtheris_2` | Abgleich | klingt: `foot_stone` `em_fire` | – | ✓ |
| `b_valtheris b_valtheris_3` | Abgleich | klingt: `foot_stone` `gate_portcullis_close` `slam` `knight_step` `fg_slab` `em_fire` | – | ✓ |
| `b_valtheris b_valtheris_3: Ruck bei 1.3 s` | Abgleich | klingt: `gate_portcullis_close` `slam` `knight_step` `knight_step` `knight_step` `knight_step` | – | ✓ |
| `b_valtheris b_valtheris_4` | Abgleich | klingt: `knight_step` `gu_oath` `loot_beam` `em_fire` | – | ✓ |
| `b_valtheris b_valtheris_5` | Abgleich | klingt: `wx_gust` `sig_whisper` `eclipse_shift` `fg_breath` `em_fire` | – | ✓ |
| `b_woods b_woods_1` | Abgleich | klingt: `hoof_step` `wx_gust` | – | ✓ |
| `b_woods b_woods_2` | Abgleich | klingt: `hoof_step` `eclipse_shift` `wx_gust` `meteor_impact` `mirror_break` `mb_ravens_dive` `hs_hooves` | – | ✓ |
| `b_woods b_woods_2: Ruck bei 2.57 s` | Abgleich | klingt: `wx_gust` `meteor_impact` `mirror_break` `mb_ravens_dive` | – | ✓ |
| `b_woods b_woods_3` | Abgleich | klingt: `foot_grass` `hs_breath` `em_fire` | – | ✓ |
| `b_woods b_woods_4` | Abgleich | klingt: `foot_grass` `loot_beam` `do_gurgle` `soul_release` `em_fire` | – | ✓ |
| `b_woods b_woods_5` | Abgleich | klingt: `hs_hurt` `sh_mark` `boss_hollow_stag_roar` `eclipse_blast` `foot_grass` `em_fire` | – | ✓ |
| `b_woods b_woods_5: Ruck bei 3.05 s` | Abgleich | klingt: `sh_mark` `boss_hollow_stag_roar` `eclipse_blast` | – | ✓ |
| `h_kater h_kater_1` | Abgleich | klingt: `cat_meow_kuschel` | – | ✓ |
| `h_kater h_kater_2` | Abgleich | klingt: `cat_meow_kuschel` `ui_coin_pay` `ge_tap` | – | ✓ |
| `h_kater h_kater_3` | Abgleich | klingt: `ui_dialog_next` `sig_pages` `cat_mew_gizmo` | – | ✓ |
| `h_kater h_kater_4` | Abgleich | klingt: `mt_cloth` `em_fire` | – | ✓ |
| `h_kater h_kater_5` | Abgleich | klingt: `mt_cloth` `em_fire` `cat_purr_kuschel` | – | ✓ |
| `c_close c_close_hammer` | Abgleich | klingt: `ch_anvil_lo` `slam` `ch_anvil_hi` `ch_bolt` | – | ✓ |
| `c_close c_close_hammer: Ruck bei 0.42 s` | Abgleich | klingt: `ch_anvil_lo` `slam` | – | ✓ |
| `c_close c_close_link` | Abgleich | klingt: `ch_rattle` `ch_free` `wx_gust` | – | ✓ |
| `c_close c_close_fall` | Abgleich | klingt: `wx_gust` | – | ✓ |
| `c_close c_close_field` | Abgleich | klingt: `slam` `ch_anvil_lo` `ch_anvil_hi` `ch_rattle` | – | ✓ |
| `c_close c_close_field: Ruck bei 0.95 s` | Abgleich | klingt: `slam` `ch_anvil_lo` | – | ✓ |
| `c_close c_close_sun` | Abgleich | klingt: `loot_beam` | – | ✓ |
| `c_close c_close_face` | Abgleich | klingt: `loot_beam` `soul_release` | – | ✓ |
| `c_close c_close_hand` | Abgleich | klingt: `mt_cloth` | – | ✓ |
| `c_close c_close_end` | Abgleich | klingt: `wx_gust` | – | ✓ |
| `j_open j_open_nail` | Abgleich | klingt: `ch_bolt` `mt_cloth` | – | ✓ |
| `j_open j_open_more1` | Abgleich | klingt: `ch_bolt` | – | ✓ |
| `j_open j_open_more2` | Abgleich | klingt: `ch_bolt` | – | ✓ |
| `j_open j_open_more3` | Abgleich | klingt: `ch_bolt` | – | ✓ |
| `j_open j_open_tip` | Abgleich | klingt: `ch_bolt` `chest_creak` `foot_wood` `mt_plate` | – | ✓ |
| `j_open j_open_tip: Ruck bei 1.95 s` | Abgleich | klingt: `foot_wood` `mt_plate` | – | ✓ |
| `j_open j_open_hold` | Abgleich | klingt: `potion` | – | ✓ |
| `j_open j_open_row` | Abgleich | klingt: `wx_gust` | – | ✓ |
| `j_open j_open_camp` | Abgleich | klingt: `wx_gust` `slam` | – | ✓ |
| `j_open j_open_gate` | Abgleich | klingt: `slam` | – | ✓ |
| `j_open j_open_fuse` | Abgleich | klingt: `slam` `dg_fuse` | – | ✓ |
| `j_open j_open_end` | Abgleich | klingt: `foot_wood` | – | ✓ |
| `n_close n_close_fire` | Abgleich | klingt: `sea_fire` | – | ✓ |
| `n_close n_close_wheel` | Abgleich | klingt: `sea_hull` `loot_beam` | – | ✓ |
| `n_close n_close_boats` | Abgleich | klingt: `loot_beam` `wx_gust` `sea_gull` `sea_oar` | – | ✓ |
| `n_close n_close_row` | Abgleich | klingt: `sea_oar` | – | ✓ |
| `n_close n_close_hat` | Abgleich | klingt: `sea_oar` `mt_cloth` `soul_release` | – | ✓ |
| `n_close n_close_hands` | Abgleich | klingt: `sea_hull` | – | ✓ |
| `n_close n_close_end` | Abgleich | klingt: `sea_gull` `sea_bell_low` | – | ✓ |
| `s_joren s_joren_treppe` | Abgleich | klingt: `foot_stone` `step_water` `em_water_edge` | – | ✓ |
| `s_joren s_joren_unten` | Abgleich | klingt: `foot_stone` `em_water_edge` | – | ✓ |
| `s_joren s_joren_maera` | Abgleich | klingt: `em_water_edge` | – | ✓ |
| `s_joren s_joren_platz` | Abgleich | klingt: `foot_stone` `mt_cloth` `sc_lightsands_mid` `em_water_edge` | – | ✓ |
| `s_joren s_joren_schal` | Abgleich | klingt: `mt_cloth` `em_water_edge` | – | ✓ |
| `s_joren s_joren_hand` | Abgleich | klingt: `em_water_edge` | – | ✓ |
| `s_joren s_joren_licht` | Abgleich | klingt: `loot_beam` `soul_release` `em_water_edge` | – | ✓ |
| `s_joren s_joren_laterne` | Abgleich | klingt: `sc_lightsands_mid` `em_water_edge` | – | ✓ |

### Wirkung
779 Einträge: 112 klingen, 667 bewusst still, 0 ohne Klang.

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| `g_aura_wrath` | Abgleich | klingt: `ab_wrath_of_oath` `wk_quake` | – | ✓ |
| `g_thorns` | Abgleich | klingt: `wk_thorns` | – | ✓ |
| `g_last_stand` | Abgleich | klingt: `revive` | – | ✓ |
| `g_fury` | Abgleich | klingt: `gu_wrath_wave` | – | ✓ |
| `g_epicenter` | Abgleich | klingt: `wk_quake` | – | ✓ |
| `s_prey_crit` | Abgleich | klingt: `co_mark` | – | ✓ |
| `s_rite` | Abgleich | klingt: `blood_rite` | – | ✓ |
| `s_leech` | Abgleich | klingt: `heal` | – | ✓ |
| `s_spread` | Abgleich | klingt: `imp_poison` | – | ✓ |
| `s_plague` | Abgleich | klingt: `imp_poison` | – | ✓ |
| `s_kill_step` | Abgleich | klingt: `sh_step` `sh_stab` | – | ✓ |
| `s_mist_rush` | Abgleich | klingt: `ab_miststep` | – | ✓ |
| `s_ambush` | Abgleich | klingt: `wk_ready_dark` | – | ✓ |
| `a_deathfire` | Abgleich | klingt: `wk_ember_leap` | – | ✓ |
| `a_ignite` | Abgleich | klingt: `imp_fire` | – | ✓ |
| `a_ice_skin` | Abgleich | klingt: `sh_gain` | – | ✓ |
| `a_surge` | Abgleich | klingt: `wk_ready_arc` `wk_surge` | – | ✓ |
| `c_last_breath` | Abgleich | klingt: `wk_choir` | – | ✓ |
| `c_choir` | Abgleich | klingt: `wk_choir` | – | ✓ |
| `c_covenant` | Abgleich | klingt: `blood_rite` | – | ✓ |
| `c_benediction` | Abgleich | klingt: `wk_bless` | – | ✓ |
| `c_contagion` | Abgleich | klingt: `imp_dark` | – | ✓ |
| `b_stone_calm` | Abgleich | klingt: `sh_gain` | – | ✓ |
| `b_frost_trail` | Abgleich | klingt: `zl_frost` | – | ✓ |
| `b_venom_wake` | Abgleich | klingt: `zl_poison` | – | ✓ |
| `b_moon_ward` | Abgleich | klingt: `sh_gain` | – | ✓ |
| `b_storm_tally` | Abgleich | klingt: `imp_lightning` | – | ✓ |
| `b_bursting_husks` | Abgleich | klingt: `ex_small` | – | ✓ |
| `b_last_ember` | Abgleich | klingt: `wk_ember_leap` `ex_small` | – | ✓ |
| `b_iron_answer` | Abgleich | klingt: `wk_quake` `hit_metal` | – | ✓ |
| `b_unbowed` | Abgleich | klingt: `cs_guardian` `gu_unyielding` `gu_challenge` `sh_gain` | – | ✓ |
| `b_prism_tear` | Abgleich | klingt: `imp_arcane` | – | ✓ |
| `b_third_verse` | Abgleich | klingt: `ar_missile` | – | ✓ |
| `b_soul_tide` | Abgleich | klingt: `sh_gain` | – | ✓ |
| `lg_fallen_king` | Abgleich | klingt: `wk_quake` | – | ✓ |
| `lg_thousand_shadows` | Abgleich | klingt: `imp_dark` `wk_shade_leap` | – | ✓ |
| `lg_eclipse_eye` | Abgleich | klingt: `wk_eye` | – | ✓ |
| `lg_storm_crown` | Abgleich | klingt: `imp_lightning` | – | ✓ |
| `lg_mirror_bulwark` | Abgleich | klingt: `wk_mirror_beam` | – | ✓ |
| `lg_blood_moon` | Abgleich | klingt: `heal` | – | ✓ |
| `lg_grave_choir` | Abgleich | klingt: `imp_soul` | – | ✓ |
| `lg_last_watch` | Abgleich | klingt: `revive` | – | ✓ |
| `lg_hunger` | Abgleich | klingt: `wk_hunger` | – | ✓ |
| `lg_echo_blade` | Abgleich | klingt: `by_sharp` | – | ✓ |
| `lg_void_heart` | Abgleich | klingt: `wk_pull_loop` `ar_rift_shut` | – | ✓ |
| `lg_first_shadow` | Abgleich | klingt: `wk_first_shadow` | – | ✓ |
| `lg_oak_oath` | Abgleich | klingt: `wk_roots` | – | ✓ |
| `lg_death_knell` | Abgleich | klingt: `wk_knell` | – | ✓ |
| `lg_horizon` | Abgleich | klingt: `wk_crescent` | – | ✓ |
| `lg_living_bark` | Abgleich | klingt: `wk_roots` | – | ✓ |
| `lg_kings_promise` | Abgleich | klingt: `potion` `gu_challenge` `wk_quake` `sh_gain` | – | ✓ |
| `lg_needle_thread` | Abgleich | klingt: `sh_stab` | – | ✓ |
| `lg_last_word` | Abgleich | klingt: `potion` `sh_claimed` | – | ✓ |
| `lg_venom_ledger` | Abgleich | klingt: `zl_poison` | – | ✓ |
| `lg_kindled_crown` | Abgleich | klingt: `zl_fire` | – | ✓ |
| `lg_flood_staff` | Abgleich | klingt: `flood_burst` | – | ✓ |
| `lg_clockwork` | Abgleich | klingt: `wk_clock` | – | ✓ |
| `lg_hollow_star` | Abgleich | klingt: `ar_rift_shut` `ar_star_hit` | – | ✓ |
| `lg_borrowed_hour` | Abgleich | klingt: `wk_clock` | – | ✓ |
| `lg_ferryman` | Abgleich | klingt: `so_spark` | – | ✓ |
| `lg_ancestor_drum` | Abgleich | klingt: `so_drum` | – | ✓ |
| `lg_unwritten_name` | Abgleich | klingt: `wk_names` | – | ✓ |
| `lg_name_lantern` | Abgleich | klingt: `wk_bless` `heal` | – | ✓ |
| `lg_flood_crown` | Abgleich | klingt: `flood_burst` | – | ✓ |
| `lg_open_eye` | Abgleich | klingt: `wk_ready_arc` `wk_eye` | – | ✓ |
| `lg_pearl_coat` | Abgleich | klingt: `sh_absorb` `harvest_pearl` `heal` | – | ✓ |
| `lg_oven_heart` | Abgleich | klingt: `imp_fire` | – | ✓ |
| `lg_juggler` | Abgleich | klingt: `sp_throw` | – | ✓ |
| `lg_slag_hands` | Abgleich | klingt: `zl_fire` | – | ✓ |
| `lg_long_march` | Abgleich | klingt: `wk_ready` `dg_ground` `lightning_strike` | – | ✓ |
| `lg_drowned_train` | Abgleich | klingt: `dg_ground` `imp_ice` `zl_frost` | – | ✓ |
| `lg_ember_apron` | Abgleich | klingt: `ex_small` `wk_ember_leap` | – | ✓ |
| `lg_star_steps` | Abgleich | klingt: `ar_blink` `co_mark` | – | ✓ |
| `lg_gravewalker` | Abgleich | klingt: `heal` | – | ✓ |
| `lg_frozen_tear` | Abgleich | klingt: `ar_frost_echo` | – | ✓ |
| `lg_tyrants_chain` | Abgleich | klingt: `chain_break` `imp_fire` | – | ✓ |
| `lg_wager` | Abgleich | klingt: `dice` `wk_ready` `sh_gain` | – | ✓ |
| `lg_deep_voice` | Abgleich | klingt: `flood_burst` | – | ✓ |
| `lg_final_link` | Abgleich | klingt: `chain_break` `wk_ember_leap` | – | ✓ |
| `lg_black_sun` | Abgleich | klingt: `imp_dark` `bd_low` | – | ✓ |
| `lg_two_shadows` | Abgleich | klingt: `wk_ready_dark` `wk_bless` | – | ✓ |
| `lg_snow_shovel` | Abgleich | klingt: `wk_quake` `imp_ice` | – | ✓ |
| `lg_sledge_runners` | Abgleich | klingt: `zl_frost` | – | ✓ |
| `lg_lullaby` | Abgleich | klingt: `wk_clock` `wk_bless` `ar_frost_echo` `sh_gain` | – | ✓ |
| `lg_millrun` | Abgleich | klingt: `wk_quake` `dg_ground` | – | ✓ |
| `lg_bear_trap` | Abgleich | klingt: `co_trap_set` `co_mark` `co_trap_snap` | – | ✓ |
| `lg_clapper` | Abgleich | klingt: `wk_knell` | – | ✓ |
| `lg_ladle` | Abgleich | klingt: `flood_burst` | – | ✓ |
| `lg_harpoon` | Abgleich | klingt: `pj_bow` `by_magic` `slam` `sh_stab` `swing_big` | – | ✓ |
| `lg_hammer_beat` | Abgleich | klingt: `hit_metal` `slam` | – | ✓ |
| `lg_smoke_kettle` | Abgleich | klingt: `steam_hiss` `sp_smoke_burst` `zl_dark` | – | ✓ |
| `lg_marshal_chain` | Abgleich | klingt: `chain_break` `hit_metal` | – | ✓ |
| `lg_nesrin_lens` | Abgleich | klingt: `wk_ready` `wk_mirror_beam` `imp_fire` | – | ✓ |
| `lg_last_daylight` | Abgleich | klingt: `wk_mirror_beam` | – | ✓ |
| `lg_shuttle` | Abgleich | klingt: `swing_big` `sh_stab` `sp_throw` `co_mark` | – | ✓ |
| `lg_straw_hat` | Abgleich | klingt: `wk_bless` `co_mark` | – | ✓ |
| `lg_key_bunch` | Abgleich | klingt: `wk_clock` `chain_break` `wk_bless` | – | ✓ |
| `set_summer_garden_4` | Abgleich | klingt: `co_mark` `harvest_pearl` `wk_bless` `heal` | – | ✓ |
| `lg_cast_net` | Abgleich | klingt: `co_trap_set` `swing_big` | – | ✓ |
| `lg_coast_fires` | Abgleich | klingt: `zl_fire` `co_mark` `wk_ember_leap` | – | ✓ |
| `lg_captains_coat` | Abgleich | klingt: `flood_burst` `wk_bless` `heal` | – | ✓ |
| `lg_crier_hat` | Abgleich | klingt: `un_chime` | – | ✓ |
| `lg_key_ring` | Abgleich | klingt: `co_trap_snap` | – | ✓ |
| `set_white_trail_4` | Abgleich | klingt: `wk_ready` `hoof_step` `wk_quake` | – | ✓ |
| `set_kings_gate_4` | Abgleich | klingt: `mt_rock` | – | ✓ |
| `set_ash_chain_4` | Abgleich | klingt: `chain_break` `swing_big` | – | ✓ |
| `set_half_dark_4` | Abgleich | klingt: `wk_first_shadow` | – | ✓ |
| `set_gravediggers_4` | Abgleich | klingt: `so_army_rise` | – | ✓ |
| `set_sledge_ride_4` | Abgleich | klingt: `zl_fire` `heal` | – | ✓ |
| `set_lampwrights_4` | Abgleich | klingt: `wk_mirror_beam` `wk_clock` | – | ✓ |
| `set_last_oath_4` | Abgleich | klingt: `wk_bless` | – | ✓ |
| `set_ash_voices_4` | Abgleich | klingt: `imp_fire` | – | ✓ |
| `g_aura_ward` `g_banner_ward` `g_banner_carried` `g_ward_shield` `g_uny_shield` `g_uny_dur` `g_uny_share` `g_uny_might` `g_bash_crush` `g_charge_fire` `g_wrath_wave` `g_wrath_dur` `g_dmg_controlled` `g_split_after` `g_split_pull` `g_leap_pull` `g_roar_dmg` `g_roar_poise` `g_bash_stun` `g_dmg_stunned` `st_power` `st_hp` `st_armor` `st_armor_flat` `st_resist` `st_crit` `st_critdmg` `st_haste` `st_move` `st_cdr` `st_energy` `st_energy_regen` `st_hp_regen` `st_stamina` `st_stamina_regen` `st_lifesteal` `el_physical` `el_fire` `el_ice` `el_lightning` `el_shadow` `el_arcane` `el_poison` `el_spirit` `el_all` `st_poise` `st_ult` `st_thrift` `poise_damage` `threat` `shield_power` `parry_window` `dodge_cost` `dodge_dist` `sprint_cost` `potion_power` `find_gold` `find_matter` `find_reach` `chain_jumps` `summon_life` `summon_power` `summon_hp` `pow_burn` `pow_poison` `pow_bleed` `add_burn` `add_poison` `dur_burn` `dur_freeze` `dur_stun` `dur_root` `dur_mark` `dur_weaken` `dur_taunt` `revive_hp` `revive_speed` `dmg_light` `dmg_heavy` `dmg_stagger` `dmg_low` `dmg_full` `dmg_taken` `syn_all` `dmg_sword_shield_l1` `cd_sword_shield_l1` `en_sword_shield_l1` `area_sword_shield_l1` `dmg_sword_shield_l2` `cd_sword_shield_l2` `en_sword_shield_l2` `area_sword_shield_l2` `dmg_sword_shield_l3` `cd_sword_shield_l3` `en_sword_shield_l3` `area_sword_shield_l3` `dmg_sword_shield_h` `cd_sword_shield_h` `en_sword_shield_h` `area_sword_shield_h` `dmg_hammer_l1` `cd_hammer_l1` `en_hammer_l1` `area_hammer_l1` `dmg_hammer_l2` `cd_hammer_l2` `en_hammer_l2` `area_hammer_l2` `dmg_hammer_l3` `cd_hammer_l3` `en_hammer_l3` `area_hammer_l3` `dmg_hammer_h` `cd_hammer_h` `en_hammer_h` `area_hammer_h` `dmg_greatsword_l1` `cd_greatsword_l1` `en_greatsword_l1` `area_greatsword_l1` `dmg_greatsword_l2` `cd_greatsword_l2` `en_greatsword_l2` `area_greatsword_l2` `dmg_greatsword_l3` `cd_greatsword_l3` `en_greatsword_l3` `area_greatsword_l3` `dmg_greatsword_h` `cd_greatsword_h` `en_greatsword_h` `area_greatsword_h` `dmg_daggers_l1` `cd_daggers_l1` `en_daggers_l1` `area_daggers_l1` `dmg_daggers_l2` `cd_daggers_l2` `en_daggers_l2` `area_daggers_l2` `dmg_daggers_l3` `cd_daggers_l3` `en_daggers_l3` `area_daggers_l3` `dmg_daggers_l4` `cd_daggers_l4` `en_daggers_l4` `area_daggers_l4` `dmg_daggers_h` `cd_daggers_h` `en_daggers_h` `area_daggers_h` `dmg_shortsword_l1` `cd_shortsword_l1` `en_shortsword_l1` `area_shortsword_l1` `dmg_shortsword_l2` `cd_shortsword_l2` `en_shortsword_l2` `area_shortsword_l2` `dmg_shortsword_l3` `cd_shortsword_l3` `en_shortsword_l3` `area_shortsword_l3` `dmg_shortsword_h` `cd_shortsword_h` `en_shortsword_h` `area_shortsword_h` `dmg_shadowblades_l1` `cd_shadowblades_l1` `en_shadowblades_l1` `area_shadowblades_l1` `dmg_shadowblades_l2` `cd_shadowblades_l2` `en_shadowblades_l2` `area_shadowblades_l2` `dmg_shadowblades_l3` `cd_shadowblades_l3` `en_shadowblades_l3` `area_shadowblades_l3` `dmg_shadowblades_l4` `cd_shadowblades_l4` `en_shadowblades_l4` `area_shadowblades_l4` `dmg_shadowblades_h` `cd_shadowblades_h` `en_shadowblades_h` `area_shadowblades_h` `dmg_staff_l1` `cd_staff_l1` `en_staff_l1` `area_staff_l1` `dmg_staff_l2` `cd_staff_l2` `en_staff_l2` `area_staff_l2` `dmg_staff_l3` `cd_staff_l3` `en_staff_l3` `area_staff_l3` `dmg_staff_h` `cd_staff_h` `en_staff_h` `area_staff_h` `dmg_runefocus_l1` `cd_runefocus_l1` `en_runefocus_l1` `area_runefocus_l1` `dmg_runefocus_l2` `cd_runefocus_l2` `en_runefocus_l2` `area_runefocus_l2` `dmg_runefocus_l3` `cd_runefocus_l3` `en_runefocus_l3` `area_runefocus_l3` `dmg_runefocus_l4` `cd_runefocus_l4` `en_runefocus_l4` `area_runefocus_l4` `dmg_runefocus_h` `cd_runefocus_h` `en_runefocus_h` `area_runefocus_h` `dmg_crystal_l1` `cd_crystal_l1` `en_crystal_l1` `area_crystal_l1` `dmg_crystal_l2` `cd_crystal_l2` `en_crystal_l2` `area_crystal_l2` `dmg_crystal_l3` `cd_crystal_l3` `en_crystal_l3` `area_crystal_l3` `dmg_crystal_h` `cd_crystal_h` `en_crystal_h` `area_crystal_h` `dmg_soulstaff_l1` `cd_soulstaff_l1` `en_soulstaff_l1` `area_soulstaff_l1` `dmg_soulstaff_l2` `cd_soulstaff_l2` `en_soulstaff_l2` `area_soulstaff_l2` `dmg_soulstaff_l3` `cd_soulstaff_l3` `en_soulstaff_l3` `area_soulstaff_l3` `dmg_soulstaff_h` `cd_soulstaff_h` `en_soulstaff_h` `area_soulstaff_h` `dmg_totem_l1` `cd_totem_l1` `en_totem_l1` `area_totem_l1` `dmg_totem_l2` `cd_totem_l2` `en_totem_l2` `area_totem_l2` `dmg_totem_l3` `cd_totem_l3` `en_totem_l3` `area_totem_l3` `dmg_totem_h` `cd_totem_h` `en_totem_h` `area_totem_h` `dmg_cursedbook_l1` `cd_cursedbook_l1` `en_cursedbook_l1` `area_cursedbook_l1` `dmg_cursedbook_l2` `cd_cursedbook_l2` `en_cursedbook_l2` `area_cursedbook_l2` `dmg_cursedbook_l3` `cd_cursedbook_l3` `en_cursedbook_l3` `area_cursedbook_l3` `dmg_cursedbook_h` `cd_cursedbook_h` `en_cursedbook_h` `area_cursedbook_h` `dmg_basic_light1` `cd_basic_light1` `en_basic_light1` `area_basic_light1` `dmg_basic_light2` `cd_basic_light2` `en_basic_light2` `area_basic_light2` `dmg_basic_light3` `cd_basic_light3` `en_basic_light3` `area_basic_light3` `dmg_basic_heavy` `cd_basic_heavy` `en_basic_heavy` `area_basic_heavy` `dmg_shield_bash` `cd_shield_bash` `en_shield_bash` `area_shield_bash` `dmg_earthsplitter` `cd_earthsplitter` `en_earthsplitter` `area_earthsplitter` `dmg_unyielding` `cd_unyielding` `en_unyielding` `area_unyielding` `dmg_challenge` `cd_challenge` `en_challenge` `area_challenge` `dmg_iron_charge` `cd_iron_charge` `en_iron_charge` `area_iron_charge` `dmg_warding_banner` `cd_warding_banner` `en_warding_banner` `area_warding_banner` `dmg_oath_link` `cd_oath_link` `en_oath_link` `area_oath_link` `dmg_judgement_leap` `cd_judgement_leap` `en_judgement_leap` `area_judgement_leap` `dmg_bulwark` `cd_bulwark` `en_bulwark` `area_bulwark` `dmg_wrath_of_oath` `cd_wrath_of_oath` `en_wrath_of_oath` `area_wrath_of_oath` `dmg_shadowstrike` `cd_shadowstrike` `en_shadowstrike` `area_shadowstrike` `dmg_deathblades` `cd_deathblades` `en_deathblades` `area_deathblades` `dmg_miststep` `cd_miststep` `en_miststep` `area_miststep` `dmg_markprey` `cd_markprey` `en_markprey` `area_markprey` `dmg_venom_fan` `cd_venom_fan` `en_venom_fan` `area_venom_fan` `dmg_shadow_snare` `cd_shadow_snare` `en_shadow_snare` `area_shadow_snare` `dmg_blade_storm` `cd_blade_storm` `en_blade_storm` `area_blade_storm` `dmg_execution` `cd_execution` `en_execution` `area_execution` `dmg_dance_of_darkness` `cd_dance_of_darkness` `en_dance_of_darkness` `area_dance_of_darkness` `dmg_night_of_knives` `cd_night_of_knives` `en_night_of_knives` `area_night_of_knives` `dmg_arcane_missiles` `cd_arcane_missiles` `en_arcane_missiles` `area_arcane_missiles` `dmg_frost_nova` `cd_frost_nova` `en_frost_nova` `area_frost_nova` `dmg_void_rift` `cd_void_rift` `en_void_rift` `area_void_rift` `dmg_flame_circle` `cd_flame_circle` `en_flame_circle` `area_flame_circle` `dmg_chain_lightning` `cd_chain_lightning` `en_chain_lightning` `area_chain_lightning` `dmg_phase_step` `cd_phase_step` `en_phase_step` `area_phase_step` `dmg_sky_tear` `cd_sky_tear` `en_sky_tear` `area_sky_tear` `dmg_starfall` `cd_starfall` `en_starfall` `area_starfall` `dmg_eclipse_nova` `cd_eclipse_nova` `en_eclipse_nova` `area_eclipse_nova` `dmg_absolute_zero` `cd_absolute_zero` `en_absolute_zero` `area_absolute_zero` `dmg_soul_spark` `cd_soul_spark` `en_soul_spark` `area_soul_spark` `dmg_spirit_guardian` `cd_spirit_guardian` `en_spirit_guardian` `area_spirit_guardian` `dmg_soul_bind` `cd_soul_bind` `en_soul_bind` `area_soul_bind` `dmg_life_return` `cd_life_return` `en_life_return` `area_life_return` `dmg_lament` `cd_lament` `en_lament` `area_lament` `dmg_soul_well` `cd_soul_well` `en_soul_well` `area_soul_well` `dmg_grave_grasp` `cd_grave_grasp` `en_grave_grasp` `area_grave_grasp` `dmg_soul_exchange` `cd_soul_exchange` `en_soul_exchange` `area_soul_exchange` `dmg_army_of_lost` `cd_army_of_lost` `en_army_of_lost` `area_army_of_lost` `dmg_requiem` `cd_requiem` `en_requiem` `area_requiem` `dmg_sp_firebomb` `cd_sp_firebomb` `en_sp_firebomb` `area_sp_firebomb` `dmg_sp_smoke` `cd_sp_smoke` `en_sp_smoke` `area_sp_smoke` `dmg_sp_ward` `cd_sp_ward` `en_sp_ward` `area_sp_ward` `dmg_sp_frostflask` `cd_sp_frostflask` `en_sp_frostflask` `area_sp_frostflask` `dmg_sp_soulbell` `cd_sp_soulbell` `en_sp_soulbell` `area_sp_soulbell` `dmg_sp_lantern` `cd_sp_lantern` `en_sp_lantern` `area_sp_lantern` `dmg_sp_mirror` `cd_sp_mirror` `en_sp_mirror` `area_sp_mirror` `syn_shatter` `syn_shadowburn` `syn_charged_bulwark` `syn_collapse` `syn_soulstorm` `syn_thunderstorm` `syn_toxic_blast` `syn_steam_burst` `syn_overload` `syn_blood_rite` `syn_soul_harvest` `syn_landslide` `syn_pincer` `syn_firestorm` `syn_mist_reaping` `cls_shade` `cls_arcanist` `s_blades_more` `s_verdict` `s_venomblades` `s_fan_more` `s_snare_poison` `s_mist_dur` `s_image` `s_charges` `s_back` `s_flow` `s_kill_energy` `a_mantle` `a_split` `a_nova_far` `a_nova_echo` `a_lance` `a_hungry` `a_scorched` `a_crit_frozen` `a_brittle` `a_endless_winter` `a_shocked` `a_twin_step` `c_twin_guard` `c_swarm` `c_spark_gift` `c_spark_gift_ally` `c_spark_mend` `c_overflow` `c_return_leap` `c_well_might` `c_bind_depth` `c_bind_chain` `c_storm_bind` `c_lament_round` `c_grasp_more` `c_torment` `c_verdict` `b_gathered_force` `b_close_ranks` `b_close_ranks_guard` `b_perfect_moment` `b_dusk_harvest` `b_deep_winter` `lg_soul_anchor` `lg_ember_oath` `lg_wanderer_boots` `lg_plague_thread` `lg_twin_fates` `lg_kingbreaker` `lg_unbroken_sun` `tr_hunter` `tr_opener` `tr_mercy` `tr_pursuit` `tr_riposte` `tr_bloodrush` `tr_unbroken` `tr_ember` `tr_rime` `tr_venom` `tr_gash` `tr_shards` `tr_flow` `tr_breach` `tr_arc` `tr_echo` `tr_ward` `tr_feast` `tr_thorns` `tr_bastion` `tr_deflect` `tr_respite` `tr_brace` `tr_draught` `tr_vigil` `tr_defiance` `tr_lightfoot` `tr_stride` `tr_rush` `tr_burrs` `tr_gold` `tr_gather` `tr_reach` `tr_spark` `tr_banner` `tr_aegis` `tr_share` `lg_anvil_song` `lg_long_debt` `lg_half_gate` `lg_white_antlers` `lg_judges_hood` `lg_ashen_wreath` `lg_quiet_robe` `lg_mended_sky` `lg_borrowed_hands` `lg_empty_locket` `lg_last_coal` `lg_snuffer` `set_summer_garden_2` `lg_felt_soles` `set_white_trail_2` `set_kings_gate_2` `set_ash_chain_2` `set_half_dark_2` `set_gravediggers_2` `set_endless_road_2` `set_endless_road_4` `set_back_to_back_2` `set_back_to_back_4` `set_sledge_ride_2` `set_lampwrights_2` `w_might` `w_swift` `w_ward` `w_spurs` `w_vigor` `w_focus` `w_haste` `w_frail` `w_brittle` `w_weary` `w_dull` `lg_pilgrims_burden` `set_last_oath_2` `set_moonless_hunt_2` `set_ash_voices_2` | Abgleich | still: reine Zahl, nichts zu sehen | – | ✓ |
| `g_aura_oath` `g_parry_heal` `g_kill_heal` `st_heal` `cls_guardian` `cls_soulcaller` `s_touch` `s_spark` `s_instinct` `c_reap` `c_harvest_soul` `b_ember_touch` `b_crimson_ebb` `b_accord` `b_black_sun` `b_night_venom` `b_mist_dancer` `b_twin_shades` `b_open_gate` `lg_winters_grip` `lg_second_moon` `lg_smoke_mirror` `lg_bramble_mail` `lg_root_grip` `lg_hare_leap` `lg_white_heart` `set_drowned_prayers_2` `set_drowned_prayers_4` `w_soul` `set_moonless_hunt_4` | Abgleich | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand | – | ✓ |
