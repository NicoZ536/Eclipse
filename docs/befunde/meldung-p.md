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

### Nachtrag: Fassung 35 eingemischt
Mit den Fundstücken, Sets, Zwischengegnern und Aufträgen kamen 44 Einträge ohne Klang dazu. Heute sind es 198 Effekte, 105 Flächen, 29 Geschosse und 259 Fähigkeiten, keiner davon ohne Klang oder Grund.
- **33 Wirkungen der neuen Einzelstücke und Sets** klingen jetzt, dazu Sichelwelle, Wurfmesser und der zweite Mond. Fünf Klänge sind dafür neu gebaut (Totenglocke, Uhrwerk, Wurzeln, Sichelwelle, Namen im Buch), der Rest schichtet Vorhandenes um.
- **13 vermeintlich stumme Fähigkeiten der Zwischengegner** klangen schon; das Prüfskript stellte die Gegner falsch auf. Ebenso sechs Requisiten, die es für Flächen hielt.
- **Das Skript hatte selbst eine Lücke:** Neu gefasste Bildrezepte und der Sog der Kettenfunde entgingen ihm. Seit der Korrektur sieht es 17 Effekte mehr; Schwarze Sonne und Aschekette waren dabei wirklich stumm.
- **Portal am Ende eines Auftrags** erschien ohne Klang, weil er am Boss hing. Er hängt jetzt am Portal selbst.
- **Wasserstoß eines Fundstücks** im Kampf gegen einen Boss wurde als dessen Schlag verschluckt. Beide werden jetzt getrennt.
- **Gesten:** Alle Zuordnungen der Begleiter und Bewohner sind an den neuen Listen (`people.ts`) neu vergeben, jede auf den Augenblick der Berührung. Rabenjäger und Holzfäller teilen den Stil der Zauberer und bekamen deren Glyphe; das ist behoben.

### Nachtrag: Fassung 38, Aufträge, Schmiede und Karten
**Der Abgleich war hier blind.** Er meldete nach dem Einmischen keine einzige Lücke, denn die neuen Aufträge bewegen sich über Zustände (Schützling, Träger, Gefahr) statt über Effekte. Er spielt jetzt je Auftragsart ihre Augenblicke durch, je Ort des Haltens und je Name der Oberfläche einen. Eine neue Auftragsart ohne solche Augenblicke steht als „ohne Klang“ da und lässt den Test durchfallen. Dazu laufen fünf Aufträge in der echten Simulation, während die Klangregie zuhört.

| Neu | Was man hört |
|---|---|
| Feuer halten | Holz nehmen, Entzünden, Scheit und Aufflammen, Prasseln so laut wie das Feuer groß ist, Zischen unter 30 %, Verlöschen, Funken bei jedem Schlag darauf |
| Portal am Marktplatz | Kristall brechen und einsetzen, Aufbau, Summen nach Leben, Warnton, Zufallen |
| Letztes Schloss | Splitter rastet ein, das große Tor geht mit jeder Welle ein Stück weiter auf, Warnton, Herausfallen |
| Bergen | Last heben, Gurte knarren im Schritt, absetzen, auf den Karren laden. Vorher klang jedes Absetzen, als zerbräche die Kiste, und das Verladen wie ein Lagerfeuer |
| Dunkle Stunde | Riss summt, reißt auf, summt lauter, solange gekämpft wird, schließt sich; jede Gefahrenstufe meldet sich, jede tiefer. Das Aufreißen war vorher stumm |
| Geleit | Schritte, Sturz, Ruf aus seiner Richtung bis jemand hilft, Aufhelfen, Schmerz bei harten Treffern, Aufatmen an jedem Ort |
| Kampfzeichen | Block und Schild eines Partners klingen nach Block und Schild statt nach Treffer; schwerer Block schiebt die Füße; ausgewichen wirbelt die Luft; große Heilung voller als ein Tropfen; Aufstieg klingt beim Helden, auch beim Partner |
| Schmiede | Der Schlag fällt auf den Hammer im Bild (0,2 s), danach sagt ein eigener Ton, dass es gelungen ist; je Kerbe eine Spur höher, die zehnte festlich, neue Stücke nach Seltenheit; Stücke klirren in den Tiegel und wieder heraus |
| Reisekarte und Karte | Ziel wählen, Auftrag wählen, näher und ferner, Zettel und Legende |

**Musik der Aufträge** (nur Vorhandenes, neu geschaltet): Geleit hält das Bett 4 dB leiser und ohne lange Pausen; steht es schlecht um den Schützling, bleibt Spannung. Beim Halten lässt der Kampf zwischen den Wellen nicht los, ab der vierten kommt das Blech. In der Dunklen Stunde spielt beim Erkunden kein Stück, nur der Grundton, der sonst vor dem Bosstor liegt. Wer eine Last trägt, hört Spannung. Jeder erfüllte Auftrag bekommt einen Schlussakkord.

**Dabei gefunden:** Bei der Jagd auf benannte Gegner lief überall die Musik des Gefallenen Wächters, rund 3,5 dB zu laut und mit Akzenten in einer anderen Tonart, und die Laute der übrigen Gegner wurden entladen. Jetzt spielt die Kampfmusik des Gebiets mit Blech.

**Am Spielcode geändert:** nur die Stimmung dreier Zurufe im Geleit (`data/quests/escort.ts`, Feld `tone`). „Danke. Weiter!“ klang bis dahin nach Schmerz.

**Speicher:** Der Posten der Oberfläche ist in der Basis fast voll. Damit die neuen Klänge darin liegen bleiben, werden sie mit 24 kHz dekodiert, `ui_enhance` mit 32 statt 48 und `ui_craft` mit 24 statt 32 kHz.

**Geprüft:** Messstand ganz grün (Spitze ≤ −3,2 dBTP, −17,5 bis −18,8 LUFS, Musik −2,5 bis +2,5 dB gegen Eigenes und Gefahr, 1170 Fassungen ohne Ausreißer, 54,4 MB im teuersten Fall). Die Warnung vor dem Verlöschen ging im ersten Lauf unter (−6 dB) und liegt jetzt 2 dB darüber. Im Browser: Schmiede, Reisekarte, Karte und das Portal am Marktplatz (`node e2e/audio.neu.mjs schmiede auftrag`).

**Grenzen:** Der Holzfäller hat keine aufgenommenen Laute und bleibt als Schützling stumm, er kommt derzeit in keinem Geleit vor. Beim Koop-Gast sind die neuen Klänge am übertragenen Zustand gelesen, aber nicht in einem echten Raum geprüft.

## 2. Geschlossene Lücken
73 Klänge in 81 Dateien, zusammen unter 0,6 MB, allein aus Aufnahmen im Repository gebaut (`tools/audio/ableiten.py`, Rezepte in `ableitungen.json`). Nichts wurde neu erzeugt oder zugekauft.

- **Bosse:** Lücke in der Flut (Zeichen und Dauer), Spiegelbilder, Sog und steigendes Wasser, Schweben des Herzens, verlöschendes Schutzlicht, Ende von Blick und Strahl, Dornenboden.
- **Gegner:** Schild schließt sich, Rufer, Strahl der Akolythen, Felswurf, Anprall an der Wand.
- **Talente, Segen, Fundstücke, Begleiter:** 28 Wirkungen mit eigenem Klang (mit Fassung 35 sind es 61), dazu Sog, Fangeisen und die drei Sterne des dritten Verses.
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
| einzelne Fassungen am Zielpegel (1150) | ± 1,5 dB | kein Ausreißer | – |
| dekodierter Speicher, teuerster Fall | ≤ 56 MB | 54,4 (vorher 54,6) | – |

- **Musik und Klänge:** Kampfmusik um 0,5 dB angehoben. Neue Prüfung „bei gleicher Prozentzahl“ im Messstand. Die Regler stehen ab Werk weiter auf 70 % Musik und 80 % Klänge; wer das nicht ändert, hört die Musik rund 2,3 dB leiser als bei Gleichstand.
- **Neue Hinweise gegen ihre Umgebung** (`node e2e/audio.mjs hinweise`): Der erste Lauf zeigte, dass die neuen Dauerklänge untergingen (bis −13 dB). Sie sind jetzt 3 bis 6 dB lauter. Unter der Musik bleiben sie trotzdem: Ruf der Lücke −3,2, Sog −4 bis −5, Herz −5,9, Spiegelbilder −6,3 dB. Ob man sie heraushört, entscheidet das Ohr.
- **Vorrang im Kampf, Hallräume je Gebiet, Wechsel der Musik zwischen Ruhe und Kampf** gab es schon. Ich habe sie nachgemessen und nicht geändert: Alle Raumklassen liegen am Soll, kein eigener Treffer fällt aus.
- **Speicher:** Damit das Neue Platz hat, werden 15 vorhandene Klänge mit kleinerer Rate dekodiert. Was dabei wegfällt, liegt mindestens 44 dB unter dem Klang.

## 4. Geprüft
Typprüfung, alle Tests (nach dem Einmischen 3717 bestanden, 5 übersprungen), Build. Messstand: Szenen für Kopfhörer und Handy, Pegel, Hinweise, Töne, Speicher. Im laufenden Spiel (`node e2e/audio.neu.mjs`, Chromium ohne Grafikkarte): Gepäck, Geste und Portal klingen, am richtigen Ort und ohne fehlende Datei.
`node e2e/audio.spiel.mjs --ohne-bild sanctum boss` (ein Kampf im Heiligtum, der Hohle Hirsch): 0 von 198 und 0 von 213 Aufträgen stumm oder ersetzt, im Kampf 0 und 12 Klänge dekodiert, nie zwei zugleich, höchstens 43,9 MB, keine Fehler. Das Prüfskript griff noch auf einen alten Namen zu und brach ab; das ist behoben. Die übrigen Gebiete und das Handy sind dort nicht erneut gelaufen.

## 5. Offen
- **Hörprobe durch Menschen**, am iPhone-Lautsprecher und mit Kopfhörern. Zuerst: `portal_build`, `foe_shield_on`, `do_gap` mit `do_gap_loop`, `eh_hover_loop`, `ui_wear_*`, `ge_*`.
- **Die erste Geste einer Art** kann ausfallen, wenn ihre Datei länger als eine halbe Sekunde braucht: Sie liegt aus Speichergründen nicht vorab bereit.
- **Beim Gast im Raum** fehlen die Angaben zu Talenten. Deren Klang lädt dort beim ersten Auslösen, bis dahin vertritt ihn ein allgemeiner.
- Gesten sind über ihre Stelle in den Listen von `stir.ts`, `people.ts` und `gestures.ts` zugeordnet. Kommt dort eine dazu, meldet das ein Test.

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
| Feuer im Auftrag | Reisig fängt an und schlägt hoch; ein Scheit fällt in die Glut; ein großes Feuer sinkt in sich zusammen und zischt aus; je zwei Fassungen, trocken | 1–2 s |
| Karren und Lasten | schwere Kiste auf den Rücken, auf den Boden, auf Holzbohlen mit nachgebender Achse; Lederriemen unter Last im Gehen | 0,5–1 s |
| Großes Tor | Steinflügel mahlt ein Stück weiter und schlägt an, Ketten laufen mit | 2 s |
| Aufladung eines Angriffs | Stahl unter Spannung, kurzer Zug nach oben ohne Ausklang; je Klasse eigenes Material (Eisen, Seide, Glas, Atem) | 0,3 s |

## 7. Liste
### Effekt

198 Einträge: 168 klingen, 30 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `absolute_zero` | data/abilities/arcanist | `ab_absolute_zero` `ar_zero_out` |
| `aftershock` | data/abilities/guardian | `gu_rift` |
| `ambush_ready` | data/effects/shade | `wk_ready_dark` |
| `ancestor_drum` | data/effects/relics | `so_drum` |
| `arcane_beam` | data/abilities/weapons/arcanist | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) |
| `army_of_lost` | data/abilities/soulcaller | `ab_army_of_lost` |
| `ash_chain` | data/effects/sets | `chain_break` `swing_big` |
| `benediction` | data/effects/soulcaller | `wk_bless` |
| `black_sun` | data/effects/relics2 | `imp_dark` `bd_low` |
| `blade_storm` | data/abilities/shade | `ab_blade_storm` `sh_flurry` |
| `bless` | data/companions | `wk_bless` |
| `blink` | sim/combat/kit, sim/world/orders | `foe_blink` |
| `blood_rite` | data/events/trials | `blood_rite` |
| `borrowed_hour` | data/effects/relics | `wk_clock` |
| `boulder` | data/enemies/abilities | `foe_heave` |
| `break_crate` | sim/world/prolog/steps, data/quests/salvage | `break_object` |
| `bulwark` | data/abilities/guardian | `gu_dome` `ab_bulwark` |
| `burning_death` | data/effects/arcanist | `wk_ember_leap` |
| `bursting_husk` | data/effects/boons, data/effects/traits | `ex_small` |
| `chain_break` | data/events/regional, data/quests/free | `chain_break` |
| `chain_hook` | data/midbosses/chain_smith | still: steckt im Wurf des Kettenschmieds (mb_hook_throw) |
| `chain_lightning` | sim/combat/elements, data/synergies … | `ab_chain_lightning` `ar_chain` |
| `challenge` | data/abilities/guardian | `gu_challenge` |
| `charge_ready` | data/effects/procs, data/effects/relics2 … | `wk_ready` |
| `chest_open` | sim/world/api, sim/world/prolog/things | `chest_burst` |
| `cleanse` | data/events/journeys, data/quests/salvage | `campfire_rest` |
| `clockwork` | data/effects/relics | `wk_clock` |
| `companion_step` | sim/ai/companions | `imp_soul` |
| `curse_bind` | data/events/bargains | `curse_bind` |
| `curse_leap` | data/effects/soulcaller | `imp_dark` |
| `cursed_chapter` | data/abilities/weapons/soulcaller | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) |
| `dance_cut` | data/abilities/shade | `sh_flurry` |
| `dance_finale` | data/abilities/shade | `sh_flurry_end` |
| `dance_gather` | data/abilities/shade | still: gehört zur Ansage des Ultimates (cs_shade_ult, ar_nova_in) |
| `dark_bite` | sim/ai/bosses/eclipse_heart | still: nur, wen es trifft, hört es (imp_dark am eigenen Helden) |
| `death_knell` | data/effects/relics | `wk_knell` |
| `deathblades` | data/abilities/shade | `sh_flurry` |
| `deathblades_end` | data/abilities/shade | `sh_flurry_end` |
| `earthsplitter` | data/abilities/guardian, data/prolog/foes | `gu_rift` |
| `echo_blade` | data/effects/legendaries, data/effects/traits | `by_sharp` |
| `echo_rest` | data/events/regional | `campfire_rest` |
| `eclipse_beam` | data/enemies/abilities | `foe_beam` |
| `eclipse_burst` | data/bosses/fallen_guardian, data/quests/dark | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) |
| `eclipse_dusk` | data/bosses/eclipse_heart | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) |
| `eclipse_eye` | data/effects/legendaries | `wk_eye` |
| `eclipse_gather` | data/abilities/arcanist | still: gehört zur Ansage des Ultimates (cs_shade_ult, ar_nova_in) |
| `eclipse_nova` | data/abilities/arcanist, data/bosses/fallen_guardian | `ar_nova_out` |
| `ember_apron` | data/effects/relics2 | `ex_small` `wk_ember_leap` |
| `ember_oath` | data/effects/legendaries | `wk_ember_leap` |
| `enrage` | data/elites | still: klingt über den Zustand der Gestärkten (el_frenzy) |
| `epicenter` | data/effects/guardian | `wk_quake` |
| `execution` | data/abilities/shade | `sh_step` `sh_exec` |
| `execution_dash` | data/abilities/shade | still: der Schritt klingt beim Wirken (sh_step) |
| `execution_reset` | data/abilities/shade | `sh_exec_reset` |
| `explosion` | data/bosses/ash_tyrant, data/enemies/abilities | `ex_small` |
| `ferryman` | data/effects/relics | `so_spark` |
| `fg_judgement` | sim/ai/bosses/fallen_guardian | `swing_big` |
| `final_link` | data/effects/relics2 | `chain_break` `wk_ember_leap` |
| `first_shadow` | data/effects/legendaries | `wk_first_shadow` |
| `flood_burst` | sim/ai/bosses/drowned_oracle | `flood_burst` |
| `forge_slam` | data/bosses/ash_tyrant, data/midbosses/chain_smith | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) |
| `forge_strike` | sim/ai/bosses/ash_tyrant, data/midbosses/chain_smith | `at_blow` |
| `frost_nova` | data/abilities/arcanist | `ab_frost_nova` |
| `frost_spread` | data/effects/arcanist | `imp_ice` |
| `frozen_tear` | data/effects/relics2 | `ar_frost_echo` |
| `grave_choir` | data/effects/legendaries | `imp_soul` |
| `gravediggers` | data/effects/sets | `so_army_rise` |
| `half_dark` | data/effects/sets | `wk_first_shadow` |
| `harvest` | sim/world/handlers | `harvest_wood` |
| `heart_collapse` | data/bosses/eclipse_heart | `heart_collapse` |
| `heart_fold` | sim/ai/bosses/eclipse_heart, data/bosses/eclipse_heart | `eh_fold_in` |
| `hollow_star` | data/effects/relics | `ar_rift_shut` `ar_star_hit` |
| `hunger` | data/effects/legendaries | `wk_hunger` |
| `ignition` | data/effects/arcanist, data/quests/hold | `imp_fire` |
| `iron_answer` | data/effects/boons | `wk_quake` `hit_metal` |
| `iron_charge` | data/abilities/guardian | `gu_charge` |
| `king_shockwave` | data/effects/legendaries | `wk_quake` |
| `kings_gate_stone` | data/effects/sets | `mt_rock` |
| `kings_promise` | data/effects/relics | `gu_challenge` `wk_quake` |
| `lament` | data/abilities/soulcaller | `so_lament` `ab_lament` |
| `lament_round` | data/abilities/soulcaller | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) |
| `last_breath` | data/effects/soulcaller | `wk_choir` |
| `last_ember` | data/effects/boons | `wk_ember_leap` `ex_small` |
| `last_stand` | data/effects/guardian | `revive` |
| `last_watch` | data/effects/legendaries | `revive` |
| `last_word` | data/effects/relics | `sh_claimed` |
| `life_return` | data/abilities/soulcaller | `so_life` |
| `light_fades` | sim/ai/bosses/eclipse_heart | `eh_light_fade` |
| `lightning_strike` | data/abilities/arcanist, data/effects/relics2 | `lightning_strike` |
| `living_bark` | data/effects/relics | `wk_roots` |
| `mark` | data/companions | `co_mark` |
| `markprey` | data/abilities/shade | `sh_mark` |
| `meteor_impact` | data/abilities/arcanist | `ar_star_hit` |
| `mirror_beam` | data/effects/legendaries | `wk_mirror_beam` |
| `mirror_break` | data/events/trials | `mirror_break` |
| `mirror_rise` | sim/ai/bosses/drowned_oracle | `do_fade_in` |
| `mirror_ward` | sim/ai/bosses/drowned_oracle | `ward_deflect` |
| `mist_step` | data/quests/hunt | `foe_blink` |
| `mist_veil` | data/bosses/hollow_stag | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) |
| `miststep` | data/abilities/shade | `ab_miststep` |
| `name_lantern` | data/effects/relics | `wk_bless` |
| `needle_thread` | data/effects/relics | `sh_stab` |
| `night_of_knives` | data/abilities/shade | `sh_clone` `ab_night_of_knives` |
| `oak_roots` | data/effects/relics | `wk_roots` |
| `oath` | data/events/regional | `shrine` |
| `oath_alone` | data/abilities/guardian | `st_boon` |
| `oath_fury` | data/effects/guardian | `gu_wrath_wave` |
| `oath_link` | data/abilities/guardian | `gu_oath` |
| `one_light` | data/effects/relics2 | `wk_bless` |
| `open_eye` | data/effects/relics2 | `wk_ready_arc` |
| `open_eye_strike` | data/effects/relics2 | `wk_eye` |
| `oven_heart` | data/effects/relics2 | `imp_fire` |
| `pass_through` | data/abilities/weapons/shade | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) |
| `pearl_coat` | data/effects/relics2 | `sh_absorb` `harvest_pearl` |
| `perfect_dodge` | sim/combat/damage | still: klingt zusammen mit dem Verfehlen (pd_in, pd_chime) |
| `phase_burst` | data/abilities/arcanist | `imp_arcane` |
| `plague_burst` | data/effects/shade | `imp_poison` |
| `poison_leap` | data/effects/shade | `imp_poison` |
| `portal_pull` | sim/combat/downed | `portal` |
| `potion` | sim/combat/control | `potion` |
| `prey_claimed` | data/abilities/shade | `sh_claimed` |
| `prism_tear` | data/effects/boons | `imp_arcane` |
| `rally` | data/enemies/abilities | still: klingt über den Zustand der Gestärkten (el_frenzy) |
| `raven_step` | data/midbosses/raven_hunter | `foe_blink` |
| `regen` | sim/ai/enemies | `foe_heal` |
| `rest` | sim/world/handlers, sim/world/prolog/things | `campfire_rest` |
| `rift_close` | data/events/trials | `rift_close` |
| `rune_off` | sim/world/puzzles | `rune_off` |
| `rune_on` | sim/world/puzzles | `rune_on` |
| `rune_ring` | data/abilities/weapons/arcanist | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) |
| `scales_tip` | data/events/bargains | `scales_tip` |
| `seal_break` | sim/world/director, sim/world/puzzles … | `seal_break` |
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
| `shield_break` | sim/ai/bosses/ash_tyrant, sim/ai/midbosses/chain_smith | still: nennt nur die Ursache; der Sturz danach klingt danach (hs_snared, at_ward_break) |
| `shield_crush` | data/abilities/guardian | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) |
| `shield_gain` | sim/combat/kit | still: klingt am Zustand: foe_shield_on, sh_gain, co_ward |
| `shot_absorbed` | sim/combat/zones | `sh_absorb` |
| `shrine_bless` | sim/world/handlers, sim/world/prolog/steps … | `shrine` |
| `slam` | data/bosses/fallen_guardian, data/bosses/hollow_stag … | `slam` |
| `snare_snap` | data/midbosses/raven_hunter | `mb_snare_snap` |
| `soul_bind` | data/abilities/soulcaller | `so_bind` |
| `soul_choir` | data/effects/soulcaller | `wk_choir` |
| `soul_drain` | data/events/souls | `blood_rite` |
| `soul_exchange` | data/abilities/soulcaller | `so_exchange` |
| `soul_link` | data/abilities/soulcaller | `so_bind` |
| `soul_release` | data/events/souls, data/events/trials | `soul_release` |
| `soul_return` | data/abilities/soulcaller | `so_exchange` |
| `soul_rise` | data/abilities/soulcaller | `so_army_rise` |
| `soul_wave` | data/abilities/weapons/soulcaller | still: Trefferbild eines Angriffs; dessen Zeichen klingt im selben Augenblick (KITS) |
| `soulbell` | data/abilities/specials | still: klingt beim Wirken (sp_soulbell_hit) |
| `spirit_arrival` | data/abilities/soulcaller | `so_drum` |
| `splash` | data/events/regional | `step_water` |
| `stag_call` | data/bosses/hollow_stag | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) |
| `star_steps` | data/effects/relics2 | `ar_blink` |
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
| `two_shadows` | data/effects/relics2 | `wk_ready_dark` |
| `tyrants_chain` | data/effects/relics2 | `chain_break` `imp_fire` |
| `unwritten_name` | data/effects/relics | `wk_names` |
| `unyielding` | data/abilities/guardian | `cs_guardian` `gu_unyielding` |
| `venom_fan` | data/abilities/shade | `sh_fan` |
| `vigil_done` | data/events/journeys | `campfire_rest` |
| `void_sweep` | data/bosses/eclipse_heart | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) |
| `wager_blow` | data/effects/relics2 | `dice` `wk_ready` |
| `wager_ward` | data/effects/relics2 | `dice` `sh_gain` |
| `wall_crash` | data/bosses/hollow_stag, data/enemies/abilities | `wall_crash` |
| `wall_crumble` | sim/world/handlers | `wall_crumble` |
| `ward` | data/abilities/specials | `sh_gain` |
| `warding_banner` | data/abilities/guardian | `gu_banner` |
| `water_burst` | data/bosses/drowned_oracle | `flood_burst` |
| `water_lash` | data/bosses/drowned_oracle | still: Trefferbild eines Bossangriffs; dessen Schlag klingt im selben Augenblick (BOSS_CUES) |
| `water_wave` | data/enemies/abilities | `flood_burst` |
| `white_heat_nova` | data/bosses/ash_tyrant | `at_white` |
| `white_trail_hoof` | data/effects/sets | `hoof_step` `wk_quake` |
| `wish` | data/events/bargains | `well_drop` |
| `wisp_touch` | data/events/journeys | `soul_release` |
| `wrath_of_oath` | data/abilities/guardian | `ab_wrath_of_oath` |
| `wrath_wave` | data/effects/guardian | `wk_quake` |

### Fläche

105 Einträge: 99 klingen, 6 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `aftershock` | data/abilities/guardian | still: klingt mit dem Nachbeben (fx aftershock, gu_rift) |
| `antler_roots` | data/bosses/hollow_stag | `dg_ground` `boss_hollow_stag_roots` |
| `arrow_mark` | sim/ai/midbosses/wall_captain | `dg_ground` `arrow_rain` |
| `arrow_rain` | data/enemies/abilities | `dg_ground` `arrow_rain` |
| `arrow_volley` | data/midbosses/wall_captain | `dg_ground` `arrow_rain` |
| `ash_meteor` | sim/ai/bosses/ash_tyrant | `dg_ground` `at_meteor_fall` `meteor_impact` |
| `ash_ring` | data/bosses/ash_tyrant | `dg_ground` `imp_fire` |
| `baptism_burst` | data/midbosses/high_priest | `dg_ground` `do_gurgle` `boss_drowned_oracle_geyser` |
| `baptism_pool` | data/midbosses/high_priest | `dg_ground` `boss_drowned_oracle_geyser` |
| `blizzard` | data/abilities/arcanist | `zl_frost` |
| `boulder` | data/enemies/abilities | `dg_ground` `wall_crash` |
| `bulwark` | data/abilities/guardian | `zl_ward` |
| `burning_ground` | data/abilities/arcanist, data/abilities/specials … | `zl_fire` |
| `chain_hand` | data/midbosses/chain_master | `dg_ground` `mb_chain_hit` |
| `chain_link` | data/midbosses/chain_master | `dg_ground` `wall_crash` |
| `chain_ring` | data/midbosses/chain_master | `dg_ground` `hit_metal` |
| `cold_spring` | data/bosses/drowned_oracle, data/effects/relics2 | `dg_ground` `imp_ice` `zl_frost` |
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
| `ember_pool` | data/bosses/ash_tyrant, data/midbosses/chain_smith | `dg_ground` `imp_fire` `zl_fire` |
| `fire_burst` | data/companions | `ex_small` |
| `fire_pool` | data/enemies/abilities | `dg_ground` `imp_fire` `zl_fire` |
| `fire_trail` | data/abilities/guardian | `zl_fire` |
| `firebomb` | data/abilities/specials | `ex_small` `imp_fire` |
| `flame_circle` | data/abilities/arcanist, data/effects/relics | `zl_fire` |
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
| `hot_chain` | data/midbosses/chain_smith | `dg_ground` `imp_fire` `hit_metal` `zl_fire` |
| `hunting_fissure` | sim/ai/bosses/ash_tyrant | `dg_ground` `boss_ash_tyrant_fissure` `zl_fire` |
| `ice_burst` | data/elites | `dg_ground` `imp_ice` |
| `ice_ground` | data/abilities/specials | `zl_frost` |
| `iron_snare` | data/midbosses/raven_hunter | `dg_ground` `mb_snare_set` |
| `judgement_mark` | data/abilities/guardian | `zl_dark` |
| `judgement_pull` | data/abilities/guardian | `wk_pull_loop` |
| `lava_fissure` | data/bosses/ash_tyrant | `dg_ground` `boss_ash_tyrant_fissure` `zl_fire` |
| `lava_flood` | sim/ai/bosses/ash_tyrant | `dg_ground` `boss_ash_tyrant_fissure` `zl_roll` |
| `leap_landing` | data/bosses/ash_tyrant | `dg_ground` `at_leap_fall` `at_land` |
| `life_thread` | data/abilities/soulcaller, data/effects/relics2 | still: jeder Puls heilt hörbar (heal) |
| `lightning_strike` | data/elites | `dg_ground` `lightning_strike` |
| `maw` | data/abilities/guardian | `wk_pull_loop` |
| `meteor` | data/abilities/arcanist | `ar_star_hit` |
| `mirror_burst` | sim/ai/bosses/drowned_oracle | `dg_ground` `imp_ice` |
| `oath_ring` | data/abilities/guardian | still: klingt beim Wirken und beim Auslösen (gu_oath, sh_mark, sh_snare_*, so_army_rise) |
| `open_graves` | data/abilities/soulcaller | still: klingt beim Wirken und beim Auslösen (gu_oath, sh_mark, sh_snare_*, so_army_rise) |
| `poison_pool` | data/elites | `dg_ground` `pool_poison` `zl_poison` |
| `prey_mark` | data/abilities/shade, data/effects/relics | still: klingt beim Wirken und beim Auslösen (gu_oath, sh_mark, sh_snare_*, so_army_rise) |
| `protect_field` | data/companions | `zl_ward` |
| `quake` | data/enemies/abilities | `dg_ground` `slam` |
| `raven_dive` | data/midbosses/raven_hunter | `dg_ground` `mb_ravens_dive` |
| `rift` | data/enemies/abilities | `dg_ground` `imp_dark` |
| `safe_bubble` | sim/ai/bosses/drowned_oracle | `dg_ground` `zl_ward` |
| `seal` | sim/ai/bosses/seals | `dg_ground` `seal_appear` `fg_seal_on` |
| `shackle` | data/midbosses/chain_master | `dg_ground` `hit_metal` |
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
| `tide_ring` | data/midbosses/high_priest | `dg_ground` `boss_drowned_oracle_tide` |
| `undertow` | data/bosses/drowned_oracle | `dg_ground` `do_pull_loop` |
| `venom_wake` | data/effects/boons, data/effects/relics | `zl_poison` |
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

29 Einträge: 16 klingen, 13 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `arcane_bolt` | data/companions, data/abilities/weapons/arcanist | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer |
| `arcane_comet` | data/abilities/arcanist | `ar_missile` |
| `arcane_lance` | data/abilities/weapons/arcanist | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer |
| `arcane_missile` | data/abilities/arcanist | `ar_missile` |
| `arrow` | data/companions, data/enemies/abilities … | `pj_bow` `by_magic` |
| `crescent` | data/effects/relics | `wk_crescent` |
| `crystal_charge` | data/abilities/weapons/arcanist | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer |
| `crystal_prism` | data/abilities/weapons/arcanist | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer |
| `cursed_page` | data/abilities/weapons/soulcaller | still: der Wurf klingt mit dem Angriff, der Einschlag als Treffer |
| `dagger` | data/effects/relics2 | `sp_throw` |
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
| `water_bolt` | data/enemies/abilities, data/midbosses/high_priest | `by_magic` |

### Fähigkeit

259 Einträge: 259 klingen, 0 bewusst still, 0 ohne Klang.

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
| `hp_lances` | high_priest | `mb_priest_attack` `dg_magic` `dg_blade_go` `do_tear` |
| `hp_staff` | high_priest | `mb_priest_attack` `dg_blade` `dg_blade_go` `do_whip` |
| `hp_basins` | high_priest | `mb_priest_attack` `do_gurgle` |
| `hp_surge` | high_priest | `mb_priest_attack` `do_gurgle` `slam` |
| `hp_tide` | high_priest | `mb_priest_attack` `do_wave_go` |
| `hp_guard` | high_priest | `mb_priest_attack` `dg_call` `do_drown_up` |
| `cs_hammer` | chain_smith | `mb_smith_attack` `dg_red` `dg_red_go` `boss_ash_tyrant_hammer` |
| `cs_hammer2` | chain_smith | `mb_smith_attack` `dg_red` `dg_red_go` `boss_ash_tyrant_hammer` |
| `cs_back` | chain_smith | `mb_smith_attack` `dg_blade` `dg_blade_go` `swing_big` |
| `cs_hook` | chain_smith | `mb_smith_attack` `dg_pull` `dg_blade_go` `mb_hook_throw` |
| `cs_lay` | chain_smith | `mb_smith_attack` `chain_break` |
| `cs_mend` | chain_smith | `dg_call` `forge_hammer` `foe_heal` |
| `cm_lash` | chain_master | `mb_master_attack` `dg_blade` `dg_blade_go` `swing_big` `mb_chain_hit` |
| `cm_whirl` | chain_master | `mb_master_attack` `dg_blade` `dg_blade_go` `swing_big` `mb_chain_hit` |
| `cm_shackle` | chain_master | `mb_master_attack` `sp_throw` |
| `cm_cage` | chain_master | `mb_master_attack` `gate_portcullis_close` |
| `cm_clock` | chain_master | `mb_master_attack` `chain_break` |
| `cm_rain` | chain_master | `mb_master_attack` `chain_break` `slam` |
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
| `fg_judgement` | fallen_guardian | `fg_ring` `fg_judge_loop` |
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
| `rh_thrust` | raven_hunter | `mb_raven_attack` `dg_blade` `dg_blade_go` `swing_big` |
| `rh_hook` | raven_hunter | `mb_raven_attack` `dg_blade` `dg_blade_go` `swing_big` |
| `rh_rush` | raven_hunter | `mb_raven_attack` `dg_charge` `dg_red_go` `swing_big` |
| `rh_snares` | raven_hunter | `mb_raven_attack` `sp_throw` `hit_metal` |
| `rh_ravens` | raven_hunter | `mb_raven_attack` `sig_ravens` `sp_throw` |
| `rh_flock` | raven_hunter | `mb_raven_attack` `sig_ravens` |
| `wc_thrust` | wall_captain | `mb_captain_attack` `dg_blade` `dg_blade_go` `swing_big` |
| `wc_bash` | wall_captain | `mb_captain_attack` `dg_blade` `dg_blade_go` `guard_hit` |
| `wc_plant` | wall_captain | `mb_captain_attack` `dg_red` `dg_red_go` `swing_big` |
| `wc_salvo` | wall_captain | `mb_captain_attack` `bow` |
| `wc_hunt` | wall_captain | `mb_captain_attack` `bow` |
| `wc_call` | wall_captain | `mb_captain_attack` `dg_call` `gate_portcullis_open` |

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

19 Einträge: 5 klingen, 14 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `chest` |  | `chest_t3` `chest` |
| `exit_portal` |  | `portal_build` `portal` |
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
| `quest` |  | still: klingt über sein eigenes Ereignis: shrine_bless, cleanse, chain_break, seal_break |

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

28 Einträge: 28 klingen, 0 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `Schild eines Gegners entsteht` | Schildelite, Gezeitenpriester | `foe_shield_on` |
| `Schild eines Gegners zerspringt` |  | `el_shield_pop` |
| `Portal zur Heimkehr baut sich auf` | nach dem Boss | `portal_build` |
| `Spiegelbilder stehen da` | Ertrunkenes Orakel | `do_image_loop` `do_weep` |
| `Herz schwebt` | Herz der Eclipse | `eh_hover_loop` `arena_eh` |
| `Elite kommt in Sicht` |  | `elite_mark` |
| `raven_hunter: Auftritt` | Zwischengegner | `sig_ravens` `mb_raven_intro` |
| `raven_hunter: Wendung` | Zwischengegner | `sig_ravens` `foe_blink` `mb_raven_turn` |
| `raven_hunter: Fall` | Zwischengegner | `elite_death` `sig_ravens` `mb_raven_death` |
| `wall_captain: Auftritt` | Zwischengegner | `gate_portcullis_close` `guard_hit` `mb_captain_intro` |
| `wall_captain: Wendung` | Zwischengegner | `guard_break` `bow` `mb_captain_turn` |
| `wall_captain: Fall` | Zwischengegner | `elite_death` `hit_metal` `mb_captain_death` |
| `high_priest: Auftritt` | Zwischengegner | `do_drown_up` `mb_priest_intro` |
| `high_priest: Wendung` | Zwischengegner | `boss_drowned_oracle_geyser` `do_drown_up` `mb_priest_turn` |
| `high_priest: Fall` | Zwischengegner | `elite_death` `do_drain` `mb_priest_death` |
| `chain_smith: Auftritt` | Zwischengegner | `forge_hammer` `chain_break` `mb_smith_intro` |
| `chain_smith: Wendung` | Zwischengegner | `at_white` `forge_hammer` `mb_smith_turn` |
| `chain_smith: Fall` | Zwischengegner | `elite_death` `chain_break` `mb_smith_death` |
| `chain_master: Auftritt` | Zwischengegner | `chain_break` `mb_master_intro` |
| `chain_master: Wendung` | Zwischengegner | `eclipse_blast` `chain_break` `mb_master_turn` |
| `chain_master: Fall` | Zwischengegner | `elite_death` `chain_break` `mb_master_death` |
| `Zweiter Mond geht auf` | lg_second_moon | `ar_ring` |
| `Portal am Ende eines Auftrags` | Aufträge | `portal_build` |
| `Held: wenig Leben` |  | `low_hp` |
| `Held: Ausdauer leer` |  | `no_stamina` |
| `Held: Ultimate bereit` |  | `ult_ready` |
| `Held: am Boden` |  | `down_self` `down_loop` |
| `Held: Schild gewonnen` |  | `sh_gain` |

### Auftrag

41 Einträge: 41 klingen, 0 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `boss: Auftrag erfüllt` | Boss | `seal_break` |
| `traces: Spur gefunden` | Spuren | `campfire_rest` |
| `traces: Licht entzündet` | Spuren | `shrine` |
| `free: Käfig auf` | Befreien | `chain_break` |
| `seals: Siegel bricht` | Siegel | `seal_break` |
| `hunt: Gejagter entkommt` | Jagd | `foe_blink` |
| `escort: Schützling stürzt und ruft` | Geleit | `qu_fall` `down_ally` |
| `escort: Schützling steht wieder auf` | Geleit | `revive` |
| `escort: Schützling in Not` | Geleit | `maera: hurt` |
| `escort: Schützling erleichtert` | Geleit | `maera: happy` |
| `escort: Schützling geht mit` | Geleit | `foot_dirt` |
| `hold: mitnehmen` | hold | `qu_log` `harvest_wood` |
| `hold: entzünden, öffnen` | hold | `qu_fire_up` `em_fire` |
| `hold: steht` | hold | `em_fire` |
| `hold: nachlegen` | hold | `qu_log` `qu_fire_up` |
| `hold: droht auszugehen` | hold | `qu_fire_up` `steam_hiss` |
| `hold: unter Schlägen` | hold | `imp_fire` |
| `hold: fällt aus` | hold | `qu_fire_out` |
| `hold: mitnehmen` | valtheris_market | `harvest_pearl` |
| `hold: entzünden, öffnen` | valtheris_market | `portal_build` `em_portal` |
| `hold: steht` | valtheris_market | `em_portal` |
| `hold: nachlegen` | valtheris_market | `qu_crystal_in` |
| `hold: droht auszugehen` | valtheris_market | `portal_build` `rune_fail` |
| `hold: unter Schlägen` | valtheris_market | `hit_metal` |
| `hold: fällt aus` | valtheris_market | `qu_portal_out` |
| `hold: mitnehmen` | cit_gate | `qu_crystal_in` |
| `hold: entzünden, öffnen` | cit_gate | `qu_crystal_in` `qu_lock_turn` `em_obelisk` |
| `hold: steht` | cit_gate | `em_obelisk` |
| `hold: nachlegen` | cit_gate | `qu_crystal_in` `qu_fire_up` |
| `hold: droht auszugehen` | cit_gate | `qu_crystal_in` `qu_lock_turn` `rune_fail` |
| `hold: unter Schlägen` | cit_gate | `hit_metal` |
| `hold: Tor geht ein Stück auf` | cit_gate | `qu_lock_turn` |
| `hold: fällt aus` | cit_gate | `rune_fail` `gate_portcullis_close` |
| `salvage: Last heben` | Bergen | `qu_lift` |
| `salvage: Last absetzen` | Bergen | `qu_drop` |
| `salvage: Last auf dem Karren` | Bergen | `qu_load` |
| `salvage: Last tragen` | Bergen | `ge_strap` |
| `dark: Riss summt` | Dunkle Stunde | `em_rift` |
| `dark: Riss reißt auf` | Dunkle Stunde | `qu_rift_tear` |
| `dark: Riss schließt sich` | Dunkle Stunde | `rift_close` |
| `dark: Gefahr steigt` | Dunkle Stunde | `eclipse_shift` |

### Oberfläche

59 Einträge: 59 klingen, 0 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `click` |  | `ui_tap` |
| `hover` |  | `hover` |
| `open` |  | `ui_panel_open` |
| `close` |  | `ui_panel_close` |
| `equip` |  | `equip` |
| `error` |  | `ui_deny` |
| `success` |  | `ui_confirm` |
| `levelup` |  | `ui_talent` |
| `forge` |  | `forge` |
| `trade` |  | `trade` |
| `ui_tab` |  | `ui_tab` |
| `ui_toggle_on` |  | `ui_toggle_on` |
| `ui_toggle_off` |  | `ui_toggle_off` |
| `ui_slide` |  | `ui_slide` |
| `ui_map_open` |  | `ui_map_open` |
| `ui_map_close` |  | `ui_map_close` |
| `ui_open_smithy` |  | `ui_open_smithy` |
| `ui_open_archive` |  | `ui_open_archive` |
| `ui_open_sanctuary` |  | `ui_open_sanctuary` |
| `ui_open_market` |  | `ui_open_market` |
| `ui_open_training` |  | `ui_open_training` |
| `ui_open_portal` |  | `ui_open_portal` |
| `ui_attribute` |  | `ui_attribute` |
| `ui_ability_learn` |  | `ui_ability_learn` |
| `ui_vow` |  | `ui_vow` |
| `ui_enhance` |  | `ui_enhance` `ui_temper` |
| `ui_reforge` |  | `ui_reforge` `ui_temper` |
| `ui_craft` |  | `ui_craft` `ui_temper` |
| `ui_salvage` |  | `ui_salvage` |
| `ui_coin_pay` |  | `ui_coin_pay` |
| `ui_potion_slot` |  | `ui_potion_slot` |
| `ui_dialog_next` |  | `ui_dialog_next` |
| `ui_join` |  | `ui_join` |
| `ui_leave` |  | `ui_leave` |
| `ui_ready` |  | `ui_ready` |
| `ui_embark` |  | `ui_embark` |
| `ui_bag_open` |  | `ui_bag_open` |
| `ui_bag_close` |  | `ui_bag_close` |
| `ui_pick` |  | `ui_pick` |
| `ui_wear_blade` |  | `ui_wear_blade` |
| `ui_wear_shaft` |  | `ui_wear_shaft` |
| `ui_wear_plate` |  | `ui_wear_plate` |
| `ui_wear_soft` |  | `ui_wear_soft` |
| `ui_wear_trinket` |  | `ui_wear_trinket` |
| `ui_wear_all` |  | `ui_wear_all` |
| `ui_unwear` |  | `ui_unwear` |
| `ui_lock` |  | `ui_lock` |
| `ui_unlock` |  | `ui_unlock` |
| `build_up` |  | `build_up` |
| `ui_forge_full` |  | `ui_enhance` `ui_temper_full` |
| `ui_forge_rare` |  | `ui_craft` `ui_temper` `item_rare` |
| `ui_forge_epic` |  | `ui_craft` `ui_temper` `item_epic` |
| `ui_forge_legend` |  | `ui_craft` `ui_temper` `legendary` |
| `ui_forge_melt` |  | `ui_salvage` `steam_hiss` |
| `ui_pot_in` |  | `ui_pot_in` |
| `ui_pot_out` |  | `ui_pot_out` |
| `ui_map_zoom` |  | `ui_map_zoom` |
| `ui_map_slip` |  | `ui_map_slip` |
| `ui_travel` |  | `ui_travel` |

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

741 Einträge: 88 klingen, 653 bewusst still, 0 ohne Klang.

| Name | Herkunft | Zu hören |
|---|---|---|
| `lg_pilgrims_burden` |  | still: reine Zahl, nichts zu sehen |
| `set_last_oath_2` |  | still: reine Zahl, nichts zu sehen |
| `set_last_oath_4` |  | `wk_bless` |
| `set_moonless_hunt_2` |  | still: reine Zahl, nichts zu sehen |
| `set_moonless_hunt_4` |  | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `set_ash_voices_2` |  | still: reine Zahl, nichts zu sehen |
| `set_ash_voices_4` |  | `imp_fire` |
| `g_aura_ward` |  | still: reine Zahl, nichts zu sehen |
| `g_aura_oath` |  | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `g_aura_wrath` |  | `ab_wrath_of_oath` `wk_quake` |
| `g_banner_ward` | Talent Weite Wacht | still: reine Zahl, nichts zu sehen |
| `g_banner_carried` | Talent Getragene Standarte | still: reine Zahl, nichts zu sehen |
| `g_ward_shield` | Talent Schildwelle | still: reine Zahl, nichts zu sehen |
| `g_uny_shield` | Talent Eherner Wille | still: reine Zahl, nichts zu sehen |
| `g_uny_dur` | Talent Eherner Wille | still: reine Zahl, nichts zu sehen |
| `g_uny_share` | Talent Geteilter Schutz | still: reine Zahl, nichts zu sehen |
| `g_uny_might` | Talent Eherner Wille | still: reine Zahl, nichts zu sehen |
| `g_parry_heal` | Talent Wacher Blick | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `g_thorns` | Talent Dornenwall | `wk_thorns` |
| `g_last_stand` | Talent Letzter Stand | `revive` |
| `g_bash_crush` | Talent Zermalmender Stoß | still: reine Zahl, nichts zu sehen |
| `g_charge_fire` | Talent Glutspur | still: reine Zahl, nichts zu sehen |
| `g_wrath_wave` | Talent Endloser Zorn | still: reine Zahl, nichts zu sehen |
| `g_wrath_dur` | Talent Endloser Zorn | still: reine Zahl, nichts zu sehen |
| `g_kill_heal` | Talent Blutzoll | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `g_dmg_controlled` | Talent Sollbruchstelle | still: reine Zahl, nichts zu sehen |
| `g_fury` | Talent Eid der Raserei | `gu_wrath_wave` |
| `g_split_after` | Talent Nachbeben | still: reine Zahl, nichts zu sehen |
| `g_split_pull` | Talent Hungrige Spalte | still: reine Zahl, nichts zu sehen |
| `g_leap_pull` | Talent Schwerkraft der Schuld | still: reine Zahl, nichts zu sehen |
| `g_roar_dmg` | Talent Donnerruf | still: reine Zahl, nichts zu sehen |
| `g_roar_poise` | Talent Donnerruf | still: reine Zahl, nichts zu sehen |
| `g_bash_stun` | Talent Schildkante | still: reine Zahl, nichts zu sehen |
| `g_dmg_stunned` | Talent Dröhnender Schädel | still: reine Zahl, nichts zu sehen |
| `g_epicenter` | Talent Epizentrum | `wk_quake` |
| `st_power` | Segen Blutpreis | still: reine Zahl, nichts zu sehen |
| `st_hp` | Segen Blutpreis | still: reine Zahl, nichts zu sehen |
| `st_armor` | Talent Eid der Raserei | still: reine Zahl, nichts zu sehen |
| `st_armor_flat` |  | still: reine Zahl, nichts zu sehen |
| `st_resist` | Talent Zähe Hülle | still: reine Zahl, nichts zu sehen |
| `st_crit` | Segen Geschliffenes Dunkel | still: reine Zahl, nichts zu sehen |
| `st_critdmg` | Segen Geschliffenes Dunkel | still: reine Zahl, nichts zu sehen |
| `st_haste` | Talent Rastlose Hände | still: reine Zahl, nichts zu sehen |
| `st_move` | Segen Langer Atem | still: reine Zahl, nichts zu sehen |
| `st_cdr` | Segen Hohler Pakt | still: reine Zahl, nichts zu sehen |
| `st_energy` | Talent Tragende Stimme | still: reine Zahl, nichts zu sehen |
| `st_energy_regen` | Talent Bodenloser Brunnen | still: reine Zahl, nichts zu sehen |
| `st_hp_regen` |  | still: reine Zahl, nichts zu sehen |
| `st_stamina` |  | still: reine Zahl, nichts zu sehen |
| `st_stamina_regen` | Talent Leise Sohlen | still: reine Zahl, nichts zu sehen |
| `st_heal` | Talent Warme Hände | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `st_lifesteal` |  | still: reine Zahl, nichts zu sehen |
| `el_physical` |  | still: reine Zahl, nichts zu sehen |
| `el_fire` | Talent Heißes Blut | still: reine Zahl, nichts zu sehen |
| `el_ice` | Talent Kaltes Herz | still: reine Zahl, nichts zu sehen |
| `el_lightning` | Talent Verbotene Schrift | still: reine Zahl, nichts zu sehen |
| `el_shadow` | Talent Dunkle Liturgie | still: reine Zahl, nichts zu sehen |
| `el_arcane` | Talent Verbotene Schrift | still: reine Zahl, nichts zu sehen |
| `el_poison` | Talent Bitterer Sud | still: reine Zahl, nichts zu sehen |
| `el_spirit` | Talent Dunkle Liturgie | still: reine Zahl, nichts zu sehen |
| `el_all` |  | still: reine Zahl, nichts zu sehen |
| `st_poise` | Talent Fester Stand | still: reine Zahl, nichts zu sehen |
| `st_ult` | Segen Schwarze Sonne | still: reine Zahl, nichts zu sehen |
| `st_thrift` |  | still: reine Zahl, nichts zu sehen |
| `poise_damage` | Segen Eidbrecher | still: reine Zahl, nichts zu sehen |
| `threat` |  | still: reine Zahl, nichts zu sehen |
| `shield_power` |  | still: reine Zahl, nichts zu sehen |
| `parry_window` | Talent Wacher Blick | still: reine Zahl, nichts zu sehen |
| `dodge_cost` | Segen Langer Atem | still: reine Zahl, nichts zu sehen |
| `dodge_dist` |  | still: reine Zahl, nichts zu sehen |
| `sprint_cost` |  | still: reine Zahl, nichts zu sehen |
| `potion_power` |  | still: reine Zahl, nichts zu sehen |
| `find_gold` |  | still: reine Zahl, nichts zu sehen |
| `find_matter` |  | still: reine Zahl, nichts zu sehen |
| `find_reach` |  | still: reine Zahl, nichts zu sehen |
| `chain_jumps` | Talent Verästelung | still: reine Zahl, nichts zu sehen |
| `summon_life` | Talent Festes Band | still: reine Zahl, nichts zu sehen |
| `summon_power` | Segen Geistermahl | still: reine Zahl, nichts zu sehen |
| `summon_hp` | Segen Geistermahl | still: reine Zahl, nichts zu sehen |
| `pow_burn` | Talent Zähe Glut | still: reine Zahl, nichts zu sehen |
| `pow_poison` | Talent Schwärende Wunden | still: reine Zahl, nichts zu sehen |
| `pow_bleed` |  | still: reine Zahl, nichts zu sehen |
| `add_burn` | Talent Funkenflug | still: reine Zahl, nichts zu sehen |
| `add_poison` |  | still: reine Zahl, nichts zu sehen |
| `dur_burn` | Talent Zähe Glut | still: reine Zahl, nichts zu sehen |
| `dur_freeze` | Segen Langer Frost | still: reine Zahl, nichts zu sehen |
| `dur_stun` | Talent Dröhnender Schädel | still: reine Zahl, nichts zu sehen |
| `dur_root` |  | still: reine Zahl, nichts zu sehen |
| `dur_mark` | Talent Witterung | still: reine Zahl, nichts zu sehen |
| `dur_weaken` | Talent Langer Nachhall | still: reine Zahl, nichts zu sehen |
| `dur_taunt` |  | still: reine Zahl, nichts zu sehen |
| `revive_hp` | Talent Noch nicht | still: reine Zahl, nichts zu sehen |
| `revive_speed` | Talent Noch nicht | still: reine Zahl, nichts zu sehen |
| `dmg_light` |  | still: reine Zahl, nichts zu sehen |
| `dmg_heavy` | Talent Wucht des Eides | still: reine Zahl, nichts zu sehen |
| `dmg_stagger` | Segen Eidbrecher | still: reine Zahl, nichts zu sehen |
| `dmg_low` | Segen Abendernte | still: reine Zahl, nichts zu sehen |
| `dmg_full` |  | still: reine Zahl, nichts zu sehen |
| `dmg_taken` | Segen Hohler Pakt | still: reine Zahl, nichts zu sehen |
| `syn_all` | Segen Verwobene Sterne | still: reine Zahl, nichts zu sehen |
| `dmg_sword_shield_l1` |  | still: reine Zahl, nichts zu sehen |
| `cd_sword_shield_l1` |  | still: reine Zahl, nichts zu sehen |
| `en_sword_shield_l1` |  | still: reine Zahl, nichts zu sehen |
| `area_sword_shield_l1` |  | still: reine Zahl, nichts zu sehen |
| `dmg_sword_shield_l2` |  | still: reine Zahl, nichts zu sehen |
| `cd_sword_shield_l2` |  | still: reine Zahl, nichts zu sehen |
| `en_sword_shield_l2` |  | still: reine Zahl, nichts zu sehen |
| `area_sword_shield_l2` |  | still: reine Zahl, nichts zu sehen |
| `dmg_sword_shield_l3` |  | still: reine Zahl, nichts zu sehen |
| `cd_sword_shield_l3` |  | still: reine Zahl, nichts zu sehen |
| `en_sword_shield_l3` |  | still: reine Zahl, nichts zu sehen |
| `area_sword_shield_l3` |  | still: reine Zahl, nichts zu sehen |
| `dmg_sword_shield_h` |  | still: reine Zahl, nichts zu sehen |
| `cd_sword_shield_h` |  | still: reine Zahl, nichts zu sehen |
| `en_sword_shield_h` |  | still: reine Zahl, nichts zu sehen |
| `area_sword_shield_h` |  | still: reine Zahl, nichts zu sehen |
| `dmg_hammer_l1` |  | still: reine Zahl, nichts zu sehen |
| `cd_hammer_l1` |  | still: reine Zahl, nichts zu sehen |
| `en_hammer_l1` |  | still: reine Zahl, nichts zu sehen |
| `area_hammer_l1` |  | still: reine Zahl, nichts zu sehen |
| `dmg_hammer_l2` |  | still: reine Zahl, nichts zu sehen |
| `cd_hammer_l2` |  | still: reine Zahl, nichts zu sehen |
| `en_hammer_l2` |  | still: reine Zahl, nichts zu sehen |
| `area_hammer_l2` |  | still: reine Zahl, nichts zu sehen |
| `dmg_hammer_l3` |  | still: reine Zahl, nichts zu sehen |
| `cd_hammer_l3` |  | still: reine Zahl, nichts zu sehen |
| `en_hammer_l3` |  | still: reine Zahl, nichts zu sehen |
| `area_hammer_l3` |  | still: reine Zahl, nichts zu sehen |
| `dmg_hammer_h` |  | still: reine Zahl, nichts zu sehen |
| `cd_hammer_h` |  | still: reine Zahl, nichts zu sehen |
| `en_hammer_h` |  | still: reine Zahl, nichts zu sehen |
| `area_hammer_h` |  | still: reine Zahl, nichts zu sehen |
| `dmg_greatsword_l1` |  | still: reine Zahl, nichts zu sehen |
| `cd_greatsword_l1` |  | still: reine Zahl, nichts zu sehen |
| `en_greatsword_l1` |  | still: reine Zahl, nichts zu sehen |
| `area_greatsword_l1` |  | still: reine Zahl, nichts zu sehen |
| `dmg_greatsword_l2` |  | still: reine Zahl, nichts zu sehen |
| `cd_greatsword_l2` |  | still: reine Zahl, nichts zu sehen |
| `en_greatsword_l2` |  | still: reine Zahl, nichts zu sehen |
| `area_greatsword_l2` |  | still: reine Zahl, nichts zu sehen |
| `dmg_greatsword_l3` |  | still: reine Zahl, nichts zu sehen |
| `cd_greatsword_l3` |  | still: reine Zahl, nichts zu sehen |
| `en_greatsword_l3` |  | still: reine Zahl, nichts zu sehen |
| `area_greatsword_l3` |  | still: reine Zahl, nichts zu sehen |
| `dmg_greatsword_h` |  | still: reine Zahl, nichts zu sehen |
| `cd_greatsword_h` |  | still: reine Zahl, nichts zu sehen |
| `en_greatsword_h` |  | still: reine Zahl, nichts zu sehen |
| `area_greatsword_h` |  | still: reine Zahl, nichts zu sehen |
| `dmg_daggers_l1` |  | still: reine Zahl, nichts zu sehen |
| `cd_daggers_l1` |  | still: reine Zahl, nichts zu sehen |
| `en_daggers_l1` |  | still: reine Zahl, nichts zu sehen |
| `area_daggers_l1` |  | still: reine Zahl, nichts zu sehen |
| `dmg_daggers_l2` |  | still: reine Zahl, nichts zu sehen |
| `cd_daggers_l2` |  | still: reine Zahl, nichts zu sehen |
| `en_daggers_l2` |  | still: reine Zahl, nichts zu sehen |
| `area_daggers_l2` |  | still: reine Zahl, nichts zu sehen |
| `dmg_daggers_l3` |  | still: reine Zahl, nichts zu sehen |
| `cd_daggers_l3` |  | still: reine Zahl, nichts zu sehen |
| `en_daggers_l3` |  | still: reine Zahl, nichts zu sehen |
| `area_daggers_l3` |  | still: reine Zahl, nichts zu sehen |
| `dmg_daggers_l4` |  | still: reine Zahl, nichts zu sehen |
| `cd_daggers_l4` |  | still: reine Zahl, nichts zu sehen |
| `en_daggers_l4` |  | still: reine Zahl, nichts zu sehen |
| `area_daggers_l4` |  | still: reine Zahl, nichts zu sehen |
| `dmg_daggers_h` |  | still: reine Zahl, nichts zu sehen |
| `cd_daggers_h` |  | still: reine Zahl, nichts zu sehen |
| `en_daggers_h` |  | still: reine Zahl, nichts zu sehen |
| `area_daggers_h` |  | still: reine Zahl, nichts zu sehen |
| `dmg_shortsword_l1` |  | still: reine Zahl, nichts zu sehen |
| `cd_shortsword_l1` |  | still: reine Zahl, nichts zu sehen |
| `en_shortsword_l1` |  | still: reine Zahl, nichts zu sehen |
| `area_shortsword_l1` |  | still: reine Zahl, nichts zu sehen |
| `dmg_shortsword_l2` |  | still: reine Zahl, nichts zu sehen |
| `cd_shortsword_l2` |  | still: reine Zahl, nichts zu sehen |
| `en_shortsword_l2` |  | still: reine Zahl, nichts zu sehen |
| `area_shortsword_l2` |  | still: reine Zahl, nichts zu sehen |
| `dmg_shortsword_l3` |  | still: reine Zahl, nichts zu sehen |
| `cd_shortsword_l3` |  | still: reine Zahl, nichts zu sehen |
| `en_shortsword_l3` |  | still: reine Zahl, nichts zu sehen |
| `area_shortsword_l3` |  | still: reine Zahl, nichts zu sehen |
| `dmg_shortsword_h` |  | still: reine Zahl, nichts zu sehen |
| `cd_shortsword_h` |  | still: reine Zahl, nichts zu sehen |
| `en_shortsword_h` |  | still: reine Zahl, nichts zu sehen |
| `area_shortsword_h` |  | still: reine Zahl, nichts zu sehen |
| `dmg_shadowblades_l1` |  | still: reine Zahl, nichts zu sehen |
| `cd_shadowblades_l1` |  | still: reine Zahl, nichts zu sehen |
| `en_shadowblades_l1` |  | still: reine Zahl, nichts zu sehen |
| `area_shadowblades_l1` |  | still: reine Zahl, nichts zu sehen |
| `dmg_shadowblades_l2` |  | still: reine Zahl, nichts zu sehen |
| `cd_shadowblades_l2` |  | still: reine Zahl, nichts zu sehen |
| `en_shadowblades_l2` |  | still: reine Zahl, nichts zu sehen |
| `area_shadowblades_l2` |  | still: reine Zahl, nichts zu sehen |
| `dmg_shadowblades_l3` |  | still: reine Zahl, nichts zu sehen |
| `cd_shadowblades_l3` |  | still: reine Zahl, nichts zu sehen |
| `en_shadowblades_l3` |  | still: reine Zahl, nichts zu sehen |
| `area_shadowblades_l3` |  | still: reine Zahl, nichts zu sehen |
| `dmg_shadowblades_l4` |  | still: reine Zahl, nichts zu sehen |
| `cd_shadowblades_l4` |  | still: reine Zahl, nichts zu sehen |
| `en_shadowblades_l4` |  | still: reine Zahl, nichts zu sehen |
| `area_shadowblades_l4` |  | still: reine Zahl, nichts zu sehen |
| `dmg_shadowblades_h` |  | still: reine Zahl, nichts zu sehen |
| `cd_shadowblades_h` |  | still: reine Zahl, nichts zu sehen |
| `en_shadowblades_h` |  | still: reine Zahl, nichts zu sehen |
| `area_shadowblades_h` |  | still: reine Zahl, nichts zu sehen |
| `dmg_staff_l1` |  | still: reine Zahl, nichts zu sehen |
| `cd_staff_l1` |  | still: reine Zahl, nichts zu sehen |
| `en_staff_l1` |  | still: reine Zahl, nichts zu sehen |
| `area_staff_l1` |  | still: reine Zahl, nichts zu sehen |
| `dmg_staff_l2` |  | still: reine Zahl, nichts zu sehen |
| `cd_staff_l2` |  | still: reine Zahl, nichts zu sehen |
| `en_staff_l2` |  | still: reine Zahl, nichts zu sehen |
| `area_staff_l2` |  | still: reine Zahl, nichts zu sehen |
| `dmg_staff_l3` |  | still: reine Zahl, nichts zu sehen |
| `cd_staff_l3` |  | still: reine Zahl, nichts zu sehen |
| `en_staff_l3` |  | still: reine Zahl, nichts zu sehen |
| `area_staff_l3` |  | still: reine Zahl, nichts zu sehen |
| `dmg_staff_h` |  | still: reine Zahl, nichts zu sehen |
| `cd_staff_h` |  | still: reine Zahl, nichts zu sehen |
| `en_staff_h` |  | still: reine Zahl, nichts zu sehen |
| `area_staff_h` |  | still: reine Zahl, nichts zu sehen |
| `dmg_runefocus_l1` |  | still: reine Zahl, nichts zu sehen |
| `cd_runefocus_l1` |  | still: reine Zahl, nichts zu sehen |
| `en_runefocus_l1` |  | still: reine Zahl, nichts zu sehen |
| `area_runefocus_l1` |  | still: reine Zahl, nichts zu sehen |
| `dmg_runefocus_l2` |  | still: reine Zahl, nichts zu sehen |
| `cd_runefocus_l2` |  | still: reine Zahl, nichts zu sehen |
| `en_runefocus_l2` |  | still: reine Zahl, nichts zu sehen |
| `area_runefocus_l2` |  | still: reine Zahl, nichts zu sehen |
| `dmg_runefocus_l3` |  | still: reine Zahl, nichts zu sehen |
| `cd_runefocus_l3` |  | still: reine Zahl, nichts zu sehen |
| `en_runefocus_l3` |  | still: reine Zahl, nichts zu sehen |
| `area_runefocus_l3` |  | still: reine Zahl, nichts zu sehen |
| `dmg_runefocus_l4` |  | still: reine Zahl, nichts zu sehen |
| `cd_runefocus_l4` |  | still: reine Zahl, nichts zu sehen |
| `en_runefocus_l4` |  | still: reine Zahl, nichts zu sehen |
| `area_runefocus_l4` |  | still: reine Zahl, nichts zu sehen |
| `dmg_runefocus_h` |  | still: reine Zahl, nichts zu sehen |
| `cd_runefocus_h` |  | still: reine Zahl, nichts zu sehen |
| `en_runefocus_h` |  | still: reine Zahl, nichts zu sehen |
| `area_runefocus_h` |  | still: reine Zahl, nichts zu sehen |
| `dmg_crystal_l1` |  | still: reine Zahl, nichts zu sehen |
| `cd_crystal_l1` |  | still: reine Zahl, nichts zu sehen |
| `en_crystal_l1` |  | still: reine Zahl, nichts zu sehen |
| `area_crystal_l1` |  | still: reine Zahl, nichts zu sehen |
| `dmg_crystal_l2` |  | still: reine Zahl, nichts zu sehen |
| `cd_crystal_l2` |  | still: reine Zahl, nichts zu sehen |
| `en_crystal_l2` |  | still: reine Zahl, nichts zu sehen |
| `area_crystal_l2` |  | still: reine Zahl, nichts zu sehen |
| `dmg_crystal_l3` |  | still: reine Zahl, nichts zu sehen |
| `cd_crystal_l3` |  | still: reine Zahl, nichts zu sehen |
| `en_crystal_l3` |  | still: reine Zahl, nichts zu sehen |
| `area_crystal_l3` |  | still: reine Zahl, nichts zu sehen |
| `dmg_crystal_h` |  | still: reine Zahl, nichts zu sehen |
| `cd_crystal_h` |  | still: reine Zahl, nichts zu sehen |
| `en_crystal_h` |  | still: reine Zahl, nichts zu sehen |
| `area_crystal_h` |  | still: reine Zahl, nichts zu sehen |
| `dmg_soulstaff_l1` |  | still: reine Zahl, nichts zu sehen |
| `cd_soulstaff_l1` |  | still: reine Zahl, nichts zu sehen |
| `en_soulstaff_l1` |  | still: reine Zahl, nichts zu sehen |
| `area_soulstaff_l1` |  | still: reine Zahl, nichts zu sehen |
| `dmg_soulstaff_l2` |  | still: reine Zahl, nichts zu sehen |
| `cd_soulstaff_l2` |  | still: reine Zahl, nichts zu sehen |
| `en_soulstaff_l2` |  | still: reine Zahl, nichts zu sehen |
| `area_soulstaff_l2` |  | still: reine Zahl, nichts zu sehen |
| `dmg_soulstaff_l3` |  | still: reine Zahl, nichts zu sehen |
| `cd_soulstaff_l3` |  | still: reine Zahl, nichts zu sehen |
| `en_soulstaff_l3` |  | still: reine Zahl, nichts zu sehen |
| `area_soulstaff_l3` |  | still: reine Zahl, nichts zu sehen |
| `dmg_soulstaff_h` |  | still: reine Zahl, nichts zu sehen |
| `cd_soulstaff_h` |  | still: reine Zahl, nichts zu sehen |
| `en_soulstaff_h` |  | still: reine Zahl, nichts zu sehen |
| `area_soulstaff_h` |  | still: reine Zahl, nichts zu sehen |
| `dmg_totem_l1` |  | still: reine Zahl, nichts zu sehen |
| `cd_totem_l1` |  | still: reine Zahl, nichts zu sehen |
| `en_totem_l1` |  | still: reine Zahl, nichts zu sehen |
| `area_totem_l1` |  | still: reine Zahl, nichts zu sehen |
| `dmg_totem_l2` |  | still: reine Zahl, nichts zu sehen |
| `cd_totem_l2` |  | still: reine Zahl, nichts zu sehen |
| `en_totem_l2` |  | still: reine Zahl, nichts zu sehen |
| `area_totem_l2` |  | still: reine Zahl, nichts zu sehen |
| `dmg_totem_l3` |  | still: reine Zahl, nichts zu sehen |
| `cd_totem_l3` |  | still: reine Zahl, nichts zu sehen |
| `en_totem_l3` |  | still: reine Zahl, nichts zu sehen |
| `area_totem_l3` |  | still: reine Zahl, nichts zu sehen |
| `dmg_totem_h` |  | still: reine Zahl, nichts zu sehen |
| `cd_totem_h` |  | still: reine Zahl, nichts zu sehen |
| `en_totem_h` |  | still: reine Zahl, nichts zu sehen |
| `area_totem_h` |  | still: reine Zahl, nichts zu sehen |
| `dmg_cursedbook_l1` |  | still: reine Zahl, nichts zu sehen |
| `cd_cursedbook_l1` |  | still: reine Zahl, nichts zu sehen |
| `en_cursedbook_l1` |  | still: reine Zahl, nichts zu sehen |
| `area_cursedbook_l1` |  | still: reine Zahl, nichts zu sehen |
| `dmg_cursedbook_l2` |  | still: reine Zahl, nichts zu sehen |
| `cd_cursedbook_l2` |  | still: reine Zahl, nichts zu sehen |
| `en_cursedbook_l2` |  | still: reine Zahl, nichts zu sehen |
| `area_cursedbook_l2` |  | still: reine Zahl, nichts zu sehen |
| `dmg_cursedbook_l3` |  | still: reine Zahl, nichts zu sehen |
| `cd_cursedbook_l3` |  | still: reine Zahl, nichts zu sehen |
| `en_cursedbook_l3` |  | still: reine Zahl, nichts zu sehen |
| `area_cursedbook_l3` |  | still: reine Zahl, nichts zu sehen |
| `dmg_cursedbook_h` |  | still: reine Zahl, nichts zu sehen |
| `cd_cursedbook_h` |  | still: reine Zahl, nichts zu sehen |
| `en_cursedbook_h` |  | still: reine Zahl, nichts zu sehen |
| `area_cursedbook_h` |  | still: reine Zahl, nichts zu sehen |
| `dmg_basic_light1` |  | still: reine Zahl, nichts zu sehen |
| `cd_basic_light1` |  | still: reine Zahl, nichts zu sehen |
| `en_basic_light1` |  | still: reine Zahl, nichts zu sehen |
| `area_basic_light1` |  | still: reine Zahl, nichts zu sehen |
| `dmg_basic_light2` |  | still: reine Zahl, nichts zu sehen |
| `cd_basic_light2` |  | still: reine Zahl, nichts zu sehen |
| `en_basic_light2` |  | still: reine Zahl, nichts zu sehen |
| `area_basic_light2` |  | still: reine Zahl, nichts zu sehen |
| `dmg_basic_light3` |  | still: reine Zahl, nichts zu sehen |
| `cd_basic_light3` |  | still: reine Zahl, nichts zu sehen |
| `en_basic_light3` |  | still: reine Zahl, nichts zu sehen |
| `area_basic_light3` |  | still: reine Zahl, nichts zu sehen |
| `dmg_basic_heavy` |  | still: reine Zahl, nichts zu sehen |
| `cd_basic_heavy` |  | still: reine Zahl, nichts zu sehen |
| `en_basic_heavy` |  | still: reine Zahl, nichts zu sehen |
| `area_basic_heavy` |  | still: reine Zahl, nichts zu sehen |
| `dmg_shield_bash` | Talent Schildkante | still: reine Zahl, nichts zu sehen |
| `cd_shield_bash` |  | still: reine Zahl, nichts zu sehen |
| `en_shield_bash` |  | still: reine Zahl, nichts zu sehen |
| `area_shield_bash` |  | still: reine Zahl, nichts zu sehen |
| `dmg_earthsplitter` | Talent Tiefe Narbe | still: reine Zahl, nichts zu sehen |
| `cd_earthsplitter` | Talent Tiefe Narbe | still: reine Zahl, nichts zu sehen |
| `en_earthsplitter` |  | still: reine Zahl, nichts zu sehen |
| `area_earthsplitter` |  | still: reine Zahl, nichts zu sehen |
| `dmg_unyielding` |  | still: reine Zahl, nichts zu sehen |
| `cd_unyielding` | Segen Ungebeugt | still: reine Zahl, nichts zu sehen |
| `en_unyielding` |  | still: reine Zahl, nichts zu sehen |
| `area_unyielding` |  | still: reine Zahl, nichts zu sehen |
| `dmg_challenge` |  | still: reine Zahl, nichts zu sehen |
| `cd_challenge` | Segen Ungebeugt | still: reine Zahl, nichts zu sehen |
| `en_challenge` |  | still: reine Zahl, nichts zu sehen |
| `area_challenge` |  | still: reine Zahl, nichts zu sehen |
| `dmg_iron_charge` |  | still: reine Zahl, nichts zu sehen |
| `cd_iron_charge` |  | still: reine Zahl, nichts zu sehen |
| `en_iron_charge` |  | still: reine Zahl, nichts zu sehen |
| `area_iron_charge` |  | still: reine Zahl, nichts zu sehen |
| `dmg_warding_banner` |  | still: reine Zahl, nichts zu sehen |
| `cd_warding_banner` |  | still: reine Zahl, nichts zu sehen |
| `en_warding_banner` |  | still: reine Zahl, nichts zu sehen |
| `area_warding_banner` | Talent Weite Wacht | still: reine Zahl, nichts zu sehen |
| `dmg_oath_link` |  | still: reine Zahl, nichts zu sehen |
| `cd_oath_link` |  | still: reine Zahl, nichts zu sehen |
| `en_oath_link` |  | still: reine Zahl, nichts zu sehen |
| `area_oath_link` |  | still: reine Zahl, nichts zu sehen |
| `dmg_judgement_leap` | Talent Himmelssturz | still: reine Zahl, nichts zu sehen |
| `cd_judgement_leap` |  | still: reine Zahl, nichts zu sehen |
| `en_judgement_leap` |  | still: reine Zahl, nichts zu sehen |
| `area_judgement_leap` | Talent Himmelssturz | still: reine Zahl, nichts zu sehen |
| `dmg_bulwark` |  | still: reine Zahl, nichts zu sehen |
| `cd_bulwark` |  | still: reine Zahl, nichts zu sehen |
| `en_bulwark` |  | still: reine Zahl, nichts zu sehen |
| `area_bulwark` |  | still: reine Zahl, nichts zu sehen |
| `dmg_wrath_of_oath` |  | still: reine Zahl, nichts zu sehen |
| `cd_wrath_of_oath` |  | still: reine Zahl, nichts zu sehen |
| `en_wrath_of_oath` |  | still: reine Zahl, nichts zu sehen |
| `area_wrath_of_oath` |  | still: reine Zahl, nichts zu sehen |
| `dmg_shadowstrike` | Talent Zwischen die Wirbel | still: reine Zahl, nichts zu sehen |
| `cd_shadowstrike` |  | still: reine Zahl, nichts zu sehen |
| `en_shadowstrike` |  | still: reine Zahl, nichts zu sehen |
| `area_shadowstrike` |  | still: reine Zahl, nichts zu sehen |
| `dmg_deathblades` |  | still: reine Zahl, nichts zu sehen |
| `cd_deathblades` |  | still: reine Zahl, nichts zu sehen |
| `en_deathblades` |  | still: reine Zahl, nichts zu sehen |
| `area_deathblades` |  | still: reine Zahl, nichts zu sehen |
| `dmg_miststep` |  | still: reine Zahl, nichts zu sehen |
| `cd_miststep` |  | still: reine Zahl, nichts zu sehen |
| `en_miststep` |  | still: reine Zahl, nichts zu sehen |
| `area_miststep` |  | still: reine Zahl, nichts zu sehen |
| `dmg_markprey` |  | still: reine Zahl, nichts zu sehen |
| `cd_markprey` |  | still: reine Zahl, nichts zu sehen |
| `en_markprey` |  | still: reine Zahl, nichts zu sehen |
| `area_markprey` |  | still: reine Zahl, nichts zu sehen |
| `dmg_venom_fan` |  | still: reine Zahl, nichts zu sehen |
| `cd_venom_fan` |  | still: reine Zahl, nichts zu sehen |
| `en_venom_fan` |  | still: reine Zahl, nichts zu sehen |
| `area_venom_fan` |  | still: reine Zahl, nichts zu sehen |
| `dmg_shadow_snare` |  | still: reine Zahl, nichts zu sehen |
| `cd_shadow_snare` | Talent Giftige Dornen | still: reine Zahl, nichts zu sehen |
| `en_shadow_snare` |  | still: reine Zahl, nichts zu sehen |
| `area_shadow_snare` |  | still: reine Zahl, nichts zu sehen |
| `dmg_blade_storm` |  | still: reine Zahl, nichts zu sehen |
| `cd_blade_storm` |  | still: reine Zahl, nichts zu sehen |
| `en_blade_storm` |  | still: reine Zahl, nichts zu sehen |
| `area_blade_storm` |  | still: reine Zahl, nichts zu sehen |
| `dmg_execution` |  | still: reine Zahl, nichts zu sehen |
| `cd_execution` |  | still: reine Zahl, nichts zu sehen |
| `en_execution` |  | still: reine Zahl, nichts zu sehen |
| `area_execution` |  | still: reine Zahl, nichts zu sehen |
| `dmg_dance_of_darkness` |  | still: reine Zahl, nichts zu sehen |
| `cd_dance_of_darkness` |  | still: reine Zahl, nichts zu sehen |
| `en_dance_of_darkness` |  | still: reine Zahl, nichts zu sehen |
| `area_dance_of_darkness` |  | still: reine Zahl, nichts zu sehen |
| `dmg_night_of_knives` |  | still: reine Zahl, nichts zu sehen |
| `cd_night_of_knives` |  | still: reine Zahl, nichts zu sehen |
| `en_night_of_knives` |  | still: reine Zahl, nichts zu sehen |
| `area_night_of_knives` |  | still: reine Zahl, nichts zu sehen |
| `dmg_arcane_missiles` |  | still: reine Zahl, nichts zu sehen |
| `cd_arcane_missiles` |  | still: reine Zahl, nichts zu sehen |
| `en_arcane_missiles` |  | still: reine Zahl, nichts zu sehen |
| `area_arcane_missiles` |  | still: reine Zahl, nichts zu sehen |
| `dmg_frost_nova` | Talent Schneidende Nova | still: reine Zahl, nichts zu sehen |
| `cd_frost_nova` | Talent Schneidende Nova | still: reine Zahl, nichts zu sehen |
| `en_frost_nova` |  | still: reine Zahl, nichts zu sehen |
| `area_frost_nova` |  | still: reine Zahl, nichts zu sehen |
| `dmg_void_rift` | Talent Klaffender Riss | still: reine Zahl, nichts zu sehen |
| `cd_void_rift` |  | still: reine Zahl, nichts zu sehen |
| `en_void_rift` |  | still: reine Zahl, nichts zu sehen |
| `area_void_rift` | Talent Klaffender Riss | still: reine Zahl, nichts zu sehen |
| `dmg_flame_circle` | Talent Weiter Bannkreis | still: reine Zahl, nichts zu sehen |
| `cd_flame_circle` |  | still: reine Zahl, nichts zu sehen |
| `en_flame_circle` |  | still: reine Zahl, nichts zu sehen |
| `area_flame_circle` | Talent Weiter Bannkreis | still: reine Zahl, nichts zu sehen |
| `dmg_chain_lightning` | Talent Verästelung | still: reine Zahl, nichts zu sehen |
| `cd_chain_lightning` |  | still: reine Zahl, nichts zu sehen |
| `en_chain_lightning` |  | still: reine Zahl, nichts zu sehen |
| `area_chain_lightning` |  | still: reine Zahl, nichts zu sehen |
| `dmg_phase_step` | Talent Zweiter Schritt | still: reine Zahl, nichts zu sehen |
| `cd_phase_step` |  | still: reine Zahl, nichts zu sehen |
| `en_phase_step` |  | still: reine Zahl, nichts zu sehen |
| `area_phase_step` |  | still: reine Zahl, nichts zu sehen |
| `dmg_sky_tear` |  | still: reine Zahl, nichts zu sehen |
| `cd_sky_tear` |  | still: reine Zahl, nichts zu sehen |
| `en_sky_tear` |  | still: reine Zahl, nichts zu sehen |
| `area_sky_tear` |  | still: reine Zahl, nichts zu sehen |
| `dmg_starfall` | Talent Schwerer Stern | still: reine Zahl, nichts zu sehen |
| `cd_starfall` | Talent Schwerer Stern | still: reine Zahl, nichts zu sehen |
| `en_starfall` |  | still: reine Zahl, nichts zu sehen |
| `area_starfall` |  | still: reine Zahl, nichts zu sehen |
| `dmg_eclipse_nova` |  | still: reine Zahl, nichts zu sehen |
| `cd_eclipse_nova` |  | still: reine Zahl, nichts zu sehen |
| `en_eclipse_nova` |  | still: reine Zahl, nichts zu sehen |
| `area_eclipse_nova` |  | still: reine Zahl, nichts zu sehen |
| `dmg_absolute_zero` |  | still: reine Zahl, nichts zu sehen |
| `cd_absolute_zero` |  | still: reine Zahl, nichts zu sehen |
| `en_absolute_zero` |  | still: reine Zahl, nichts zu sehen |
| `area_absolute_zero` |  | still: reine Zahl, nichts zu sehen |
| `dmg_soul_spark` |  | still: reine Zahl, nichts zu sehen |
| `cd_soul_spark` |  | still: reine Zahl, nichts zu sehen |
| `en_soul_spark` |  | still: reine Zahl, nichts zu sehen |
| `area_soul_spark` |  | still: reine Zahl, nichts zu sehen |
| `dmg_spirit_guardian` | Talent Wuchtige Ankunft | still: reine Zahl, nichts zu sehen |
| `cd_spirit_guardian` | Segen Geistermahl | still: reine Zahl, nichts zu sehen |
| `en_spirit_guardian` |  | still: reine Zahl, nichts zu sehen |
| `area_spirit_guardian` | Talent Wuchtige Ankunft | still: reine Zahl, nichts zu sehen |
| `dmg_soul_bind` | Talent Tiefe Bindung | still: reine Zahl, nichts zu sehen |
| `cd_soul_bind` |  | still: reine Zahl, nichts zu sehen |
| `en_soul_bind` |  | still: reine Zahl, nichts zu sehen |
| `area_soul_bind` |  | still: reine Zahl, nichts zu sehen |
| `dmg_life_return` |  | still: reine Zahl, nichts zu sehen |
| `cd_life_return` |  | still: reine Zahl, nichts zu sehen |
| `en_life_return` |  | still: reine Zahl, nichts zu sehen |
| `area_life_return` |  | still: reine Zahl, nichts zu sehen |
| `dmg_lament` | Talent Langer Nachhall | still: reine Zahl, nichts zu sehen |
| `cd_lament` |  | still: reine Zahl, nichts zu sehen |
| `en_lament` |  | still: reine Zahl, nichts zu sehen |
| `area_lament` |  | still: reine Zahl, nichts zu sehen |
| `dmg_soul_well` |  | still: reine Zahl, nichts zu sehen |
| `cd_soul_well` |  | still: reine Zahl, nichts zu sehen |
| `en_soul_well` |  | still: reine Zahl, nichts zu sehen |
| `area_soul_well` |  | still: reine Zahl, nichts zu sehen |
| `dmg_grave_grasp` | Talent Hungrige Erde | still: reine Zahl, nichts zu sehen |
| `cd_grave_grasp` |  | still: reine Zahl, nichts zu sehen |
| `en_grave_grasp` |  | still: reine Zahl, nichts zu sehen |
| `area_grave_grasp` |  | still: reine Zahl, nichts zu sehen |
| `dmg_soul_exchange` |  | still: reine Zahl, nichts zu sehen |
| `cd_soul_exchange` |  | still: reine Zahl, nichts zu sehen |
| `en_soul_exchange` |  | still: reine Zahl, nichts zu sehen |
| `area_soul_exchange` |  | still: reine Zahl, nichts zu sehen |
| `dmg_army_of_lost` |  | still: reine Zahl, nichts zu sehen |
| `cd_army_of_lost` |  | still: reine Zahl, nichts zu sehen |
| `en_army_of_lost` |  | still: reine Zahl, nichts zu sehen |
| `area_army_of_lost` |  | still: reine Zahl, nichts zu sehen |
| `dmg_requiem` |  | still: reine Zahl, nichts zu sehen |
| `cd_requiem` |  | still: reine Zahl, nichts zu sehen |
| `en_requiem` |  | still: reine Zahl, nichts zu sehen |
| `area_requiem` |  | still: reine Zahl, nichts zu sehen |
| `dmg_sp_firebomb` |  | still: reine Zahl, nichts zu sehen |
| `cd_sp_firebomb` |  | still: reine Zahl, nichts zu sehen |
| `en_sp_firebomb` |  | still: reine Zahl, nichts zu sehen |
| `area_sp_firebomb` |  | still: reine Zahl, nichts zu sehen |
| `dmg_sp_smoke` |  | still: reine Zahl, nichts zu sehen |
| `cd_sp_smoke` |  | still: reine Zahl, nichts zu sehen |
| `en_sp_smoke` |  | still: reine Zahl, nichts zu sehen |
| `area_sp_smoke` |  | still: reine Zahl, nichts zu sehen |
| `dmg_sp_ward` |  | still: reine Zahl, nichts zu sehen |
| `cd_sp_ward` |  | still: reine Zahl, nichts zu sehen |
| `en_sp_ward` |  | still: reine Zahl, nichts zu sehen |
| `area_sp_ward` |  | still: reine Zahl, nichts zu sehen |
| `dmg_sp_frostflask` |  | still: reine Zahl, nichts zu sehen |
| `cd_sp_frostflask` |  | still: reine Zahl, nichts zu sehen |
| `en_sp_frostflask` |  | still: reine Zahl, nichts zu sehen |
| `area_sp_frostflask` |  | still: reine Zahl, nichts zu sehen |
| `dmg_sp_soulbell` |  | still: reine Zahl, nichts zu sehen |
| `cd_sp_soulbell` |  | still: reine Zahl, nichts zu sehen |
| `en_sp_soulbell` |  | still: reine Zahl, nichts zu sehen |
| `area_sp_soulbell` |  | still: reine Zahl, nichts zu sehen |
| `syn_shatter` | Talent Splitterregen | still: reine Zahl, nichts zu sehen |
| `syn_shadowburn` | Talent Schwarze Flamme | still: reine Zahl, nichts zu sehen |
| `syn_charged_bulwark` | Talent Bund der Lebenden | still: reine Zahl, nichts zu sehen |
| `syn_collapse` | Talent Kettenreaktion | still: reine Zahl, nichts zu sehen |
| `syn_soulstorm` | Talent Gewitter der Seelen | still: reine Zahl, nichts zu sehen |
| `syn_thunderstorm` | Talent Kettenreaktion | still: reine Zahl, nichts zu sehen |
| `syn_toxic_blast` | Talent Schwarze Flamme | still: reine Zahl, nichts zu sehen |
| `syn_steam_burst` | Talent Splitterregen | still: reine Zahl, nichts zu sehen |
| `syn_overload` | Talent Kettenreaktion | still: reine Zahl, nichts zu sehen |
| `syn_blood_rite` | Talent Bund der Lebenden | still: reine Zahl, nichts zu sehen |
| `syn_soul_harvest` | Talent Gewitter der Seelen | still: reine Zahl, nichts zu sehen |
| `syn_landslide` | Talent Sollbruchstelle | still: reine Zahl, nichts zu sehen |
| `syn_pincer` | Talent Geteiltes Blut | still: reine Zahl, nichts zu sehen |
| `syn_firestorm` | Talent Schwarze Flamme | still: reine Zahl, nichts zu sehen |
| `syn_mist_reaping` | Talent Schwarze Ernte | still: reine Zahl, nichts zu sehen |
| `cls_guardian` |  | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `cls_shade` |  | still: reine Zahl, nichts zu sehen |
| `cls_arcanist` |  | still: reine Zahl, nichts zu sehen |
| `cls_soulcaller` |  | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `s_blades_more` | Talent Klingenregen | still: reine Zahl, nichts zu sehen |
| `s_verdict` | Talent Letztes Urteil | still: reine Zahl, nichts zu sehen |
| `s_venomblades` | Talent Natternzähne | still: reine Zahl, nichts zu sehen |
| `s_fan_more` | Talent Voller Gürtel | still: reine Zahl, nichts zu sehen |
| `s_snare_poison` | Talent Giftige Dornen | still: reine Zahl, nichts zu sehen |
| `s_mist_dur` | Talent Zäher Nebel | still: reine Zahl, nichts zu sehen |
| `s_image` | Talent Falsches Gesicht | still: reine Zahl, nichts zu sehen |
| `s_charges` | Talent Doppelschritt | still: reine Zahl, nichts zu sehen |
| `s_back` | Talent Zwischen die Wirbel | still: reine Zahl, nichts zu sehen |
| `s_prey_crit` | Talent Witterung | `co_mark` |
| `s_rite` | Talent Geteiltes Blut | `blood_rite` |
| `s_flow` | Talent Ohne Atempause | still: reine Zahl, nichts zu sehen |
| `s_touch` | Talent Benetzte Klingen | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `s_leech` | Talent Zehrendes Gift | `heal` |
| `s_spread` | Talent Ansteckung | `imp_poison` |
| `s_spark` | Talent Zündfunke | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `s_plague` | Talent Pesthauch | `imp_poison` |
| `s_instinct` | Talent Im letzten Augenblick | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `s_kill_step` | Talent Weiter, nur weiter | `sh_step` `sh_stab` |
| `s_kill_energy` | Talent Weiter, nur weiter | still: reine Zahl, nichts zu sehen |
| `s_mist_rush` | Talent Schwarze Ernte | `ab_miststep` |
| `s_ambush` | Talent Aus dem Nichts | `wk_ready_dark` |
| `a_mantle` | Talent Flammenmantel | still: reine Zahl, nichts zu sehen |
| `a_split` | Talent Sternschauer | still: reine Zahl, nichts zu sehen |
| `a_nova_far` | Talent Ferner Frost | still: reine Zahl, nichts zu sehen |
| `a_nova_echo` | Talent Nachhall | still: reine Zahl, nichts zu sehen |
| `a_lance` | Talent Komet der Leere | still: reine Zahl, nichts zu sehen |
| `a_hungry` | Talent Hungrige Leere | still: reine Zahl, nichts zu sehen |
| `a_scorched` | Talent Heißes Blut | still: reine Zahl, nichts zu sehen |
| `a_deathfire` | Talent Letzter Funke | `wk_ember_leap` |
| `a_ignite` | Talent Weltenbrand | `imp_fire` |
| `a_crit_frozen` | Talent Haarrisse | still: reine Zahl, nichts zu sehen |
| `a_brittle` | Talent Spröde | still: reine Zahl, nichts zu sehen |
| `a_ice_skin` | Talent Eishaut | `sh_gain` |
| `a_endless_winter` | Talent Endloser Winter | still: reine Zahl, nichts zu sehen |
| `a_shocked` | Talent Spannungsbogen | still: reine Zahl, nichts zu sehen |
| `a_twin_step` | Talent Zweiter Schritt | still: reine Zahl, nichts zu sehen |
| `a_surge` | Talent Vierte Wahrheit | `wk_ready_arc` `wk_surge` |
| `c_twin_guard` | Talent Doppelte Wache | still: reine Zahl, nichts zu sehen |
| `c_swarm` | Talent Ruf der Vielen | still: reine Zahl, nichts zu sehen |
| `c_spark_gift` | Talent Geteilter Funke | still: reine Zahl, nichts zu sehen |
| `c_spark_gift_ally` | Talent Geteilter Funke | still: reine Zahl, nichts zu sehen |
| `c_spark_mend` | Talent Heimkehrender Funke | still: reine Zahl, nichts zu sehen |
| `c_overflow` | Talent Überfließendes Licht | still: reine Zahl, nichts zu sehen |
| `c_return_leap` | Talent Zweites Leben | still: reine Zahl, nichts zu sehen |
| `c_well_might` | Talent Quell des Mutes | still: reine Zahl, nichts zu sehen |
| `c_bind_depth` | Talent Tiefe Bindung | still: reine Zahl, nichts zu sehen |
| `c_bind_chain` | Talent Seelenkette | still: reine Zahl, nichts zu sehen |
| `c_storm_bind` | Talent Gewitter der Seelen | still: reine Zahl, nichts zu sehen |
| `c_lament_round` | Talent Chor ringsum | still: reine Zahl, nichts zu sehen |
| `c_grasp_more` | Talent Hungrige Erde | still: reine Zahl, nichts zu sehen |
| `c_reap` | Talent Kein Ende | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `c_last_breath` | Talent Letzter Atem | `wk_choir` |
| `c_harvest_soul` | Talent Schnitter im Gefolge | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `c_choir` | Talent Chor der Verlorenen | `wk_choir` |
| `c_covenant` | Talent Bund der Lebenden | `blood_rite` |
| `c_benediction` | Talent Segen der Heimkehr | `wk_bless` |
| `c_torment` | Talent Salz in die Wunde | still: reine Zahl, nichts zu sehen |
| `c_contagion` | Talent Wandernder Fluch | `imp_dark` |
| `c_verdict` | Talent Urteil der Vergessenen | still: reine Zahl, nichts zu sehen |
| `b_ember_touch` | Segen Glutfinger | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `b_stone_calm` | Segen Steinerne Ruhe | `sh_gain` |
| `b_gathered_force` | Segen Gesammelte Wucht | still: reine Zahl, nichts zu sehen |
| `b_crimson_ebb` | Segen Rote Neige | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `b_frost_trail` | Segen Raureifspur | `zl_frost` |
| `b_venom_wake` | Segen Giftiger Abschied | `zl_poison` |
| `b_close_ranks` | Segen Schulter an Schulter | still: reine Zahl, nichts zu sehen |
| `b_close_ranks_guard` | Segen Schulter an Schulter | still: reine Zahl, nichts zu sehen |
| `b_moon_ward` | Segen Mondschild | `sh_gain` |
| `b_storm_tally` | Segen Zorn der Sechs | `imp_lightning` |
| `b_bursting_husks` | Segen Berstende Hüllen | `ex_small` |
| `b_perfect_moment` | Segen Zwischen zwei Herzschlägen | still: reine Zahl, nichts zu sehen |
| `b_accord` | Segen Einklang | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `b_black_sun` | Segen Schwarze Sonne | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `b_last_ember` | Segen Die letzte Glut | `wk_ember_leap` `ex_small` |
| `b_dusk_harvest` | Segen Abendernte | still: reine Zahl, nichts zu sehen |
| `b_iron_answer` | Segen Eiserne Antwort | `wk_quake` `hit_metal` |
| `b_unbowed` | Segen Ungebeugt | `cs_guardian` `gu_unyielding` `gu_challenge` `sh_gain` |
| `b_night_venom` | Segen Nachtgift | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `b_mist_dancer` | Segen Nebeltänzer | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `b_twin_shades` | Segen Geborgte Schatten | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `b_prism_tear` | Segen Prismenriss | `imp_arcane` |
| `b_deep_winter` | Segen Langer Frost | still: reine Zahl, nichts zu sehen |
| `b_third_verse` | Segen Der dritte Vers | `ar_missile` |
| `b_open_gate` | Segen Offene Pforte | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `b_soul_tide` | Segen Überfließende Seele | `sh_gain` |
| `lg_fallen_king` |  | `wk_quake` |
| `lg_thousand_shadows` |  | `imp_dark` `wk_shade_leap` |
| `lg_eclipse_eye` |  | `wk_eye` |
| `lg_soul_anchor` |  | still: reine Zahl, nichts zu sehen |
| `lg_ember_oath` |  | still: reine Zahl, nichts zu sehen |
| `lg_winters_grip` |  | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `lg_storm_crown` |  | `imp_lightning` |
| `lg_mirror_bulwark` |  | `wk_mirror_beam` |
| `lg_wanderer_boots` |  | still: reine Zahl, nichts zu sehen |
| `lg_blood_moon` |  | `heal` |
| `lg_grave_choir` |  | `imp_soul` |
| `lg_plague_thread` |  | still: reine Zahl, nichts zu sehen |
| `lg_last_watch` |  | `revive` |
| `lg_twin_fates` |  | still: reine Zahl, nichts zu sehen |
| `lg_kingbreaker` |  | still: reine Zahl, nichts zu sehen |
| `lg_hunger` |  | `wk_hunger` |
| `lg_echo_blade` |  | `by_sharp` |
| `lg_void_heart` |  | `wk_pull_loop` |
| `lg_unbroken_sun` |  | still: reine Zahl, nichts zu sehen |
| `lg_first_shadow` |  | `wk_first_shadow` |
| `tr_hunter` |  | still: reine Zahl, nichts zu sehen |
| `tr_opener` |  | still: reine Zahl, nichts zu sehen |
| `tr_mercy` |  | still: reine Zahl, nichts zu sehen |
| `tr_pursuit` |  | still: reine Zahl, nichts zu sehen |
| `tr_riposte` |  | still: reine Zahl, nichts zu sehen |
| `tr_bloodrush` |  | still: reine Zahl, nichts zu sehen |
| `tr_unbroken` |  | still: reine Zahl, nichts zu sehen |
| `tr_ember` |  | still: reine Zahl, nichts zu sehen |
| `tr_rime` |  | still: reine Zahl, nichts zu sehen |
| `tr_venom` |  | still: reine Zahl, nichts zu sehen |
| `tr_gash` |  | still: reine Zahl, nichts zu sehen |
| `tr_shards` |  | still: reine Zahl, nichts zu sehen |
| `tr_flow` |  | still: reine Zahl, nichts zu sehen |
| `tr_breach` |  | still: reine Zahl, nichts zu sehen |
| `tr_arc` |  | still: reine Zahl, nichts zu sehen |
| `tr_echo` |  | still: reine Zahl, nichts zu sehen |
| `tr_ward` |  | still: reine Zahl, nichts zu sehen |
| `tr_feast` |  | still: reine Zahl, nichts zu sehen |
| `tr_thorns` |  | still: reine Zahl, nichts zu sehen |
| `tr_bastion` |  | still: reine Zahl, nichts zu sehen |
| `tr_deflect` |  | still: reine Zahl, nichts zu sehen |
| `tr_respite` |  | still: reine Zahl, nichts zu sehen |
| `tr_brace` |  | still: reine Zahl, nichts zu sehen |
| `tr_draught` |  | still: reine Zahl, nichts zu sehen |
| `tr_vigil` |  | still: reine Zahl, nichts zu sehen |
| `tr_defiance` |  | still: reine Zahl, nichts zu sehen |
| `tr_lightfoot` |  | still: reine Zahl, nichts zu sehen |
| `tr_stride` |  | still: reine Zahl, nichts zu sehen |
| `tr_rush` |  | still: reine Zahl, nichts zu sehen |
| `tr_burrs` |  | still: reine Zahl, nichts zu sehen |
| `tr_gold` |  | still: reine Zahl, nichts zu sehen |
| `tr_gather` |  | still: reine Zahl, nichts zu sehen |
| `tr_reach` |  | still: reine Zahl, nichts zu sehen |
| `tr_spark` |  | still: reine Zahl, nichts zu sehen |
| `tr_banner` |  | still: reine Zahl, nichts zu sehen |
| `tr_aegis` |  | still: reine Zahl, nichts zu sehen |
| `tr_share` |  | still: reine Zahl, nichts zu sehen |
| `lg_oak_oath` |  | `wk_roots` |
| `lg_death_knell` |  | `wk_knell` |
| `lg_horizon` |  | `wk_crescent` |
| `lg_anvil_song` |  | still: reine Zahl, nichts zu sehen |
| `lg_long_debt` |  | still: reine Zahl, nichts zu sehen |
| `lg_half_gate` |  | still: reine Zahl, nichts zu sehen |
| `lg_living_bark` |  | `wk_roots` |
| `lg_kings_promise` |  | `potion` `gu_challenge` `wk_quake` `sh_gain` |
| `lg_needle_thread` |  | `sh_stab` |
| `lg_last_word` |  | `potion` `sh_claimed` |
| `lg_second_moon` |  | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `lg_smoke_mirror` |  | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `lg_venom_ledger` |  | `zl_poison` |
| `lg_kindled_crown` |  | `zl_fire` |
| `lg_flood_staff` |  | `flood_burst` |
| `lg_clockwork` |  | `wk_clock` |
| `lg_hollow_star` |  | `ar_rift_shut` `ar_star_hit` |
| `lg_borrowed_hour` |  | `wk_clock` |
| `lg_ferryman` |  | `so_spark` |
| `lg_ancestor_drum` |  | `so_drum` |
| `lg_unwritten_name` |  | `wk_names` |
| `lg_name_lantern` |  | `wk_bless` `heal` |
| `lg_white_antlers` |  | still: reine Zahl, nichts zu sehen |
| `lg_judges_hood` |  | still: reine Zahl, nichts zu sehen |
| `lg_flood_crown` |  | `flood_burst` |
| `lg_ashen_wreath` |  | still: reine Zahl, nichts zu sehen |
| `lg_open_eye` |  | `wk_ready_arc` `wk_eye` |
| `lg_bramble_mail` |  | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `lg_quiet_robe` |  | still: reine Zahl, nichts zu sehen |
| `lg_pearl_coat` |  | `sh_absorb` `harvest_pearl` `heal` |
| `lg_oven_heart` |  | `imp_fire` |
| `lg_mended_sky` |  | still: reine Zahl, nichts zu sehen |
| `lg_juggler` |  | `sp_throw` |
| `lg_root_grip` |  | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `lg_slag_hands` |  | `zl_fire` |
| `lg_borrowed_hands` |  | still: reine Zahl, nichts zu sehen |
| `lg_long_march` |  | `wk_ready` `dg_ground` `lightning_strike` |
| `lg_drowned_train` |  | `dg_ground` `imp_ice` `zl_frost` |
| `lg_ember_apron` |  | `ex_small` `wk_ember_leap` |
| `lg_hare_leap` |  | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `lg_star_steps` |  | `ar_blink` `co_mark` |
| `lg_gravewalker` |  | `heal` |
| `lg_empty_locket` |  | still: reine Zahl, nichts zu sehen |
| `lg_frozen_tear` |  | `ar_frost_echo` |
| `lg_tyrants_chain` |  | `chain_break` `imp_fire` |
| `lg_wager` |  | `dice` `wk_ready` `sh_gain` |
| `lg_last_coal` |  | still: reine Zahl, nichts zu sehen |
| `lg_white_heart` |  | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `lg_deep_voice` |  | `flood_burst` |
| `lg_final_link` |  | `chain_break` `wk_ember_leap` |
| `lg_black_sun` |  | `imp_dark` `bd_low` |
| `lg_two_shadows` |  | `wk_ready_dark` `wk_bless` |
| `set_white_trail_2` |  | still: reine Zahl, nichts zu sehen |
| `set_white_trail_4` |  | `wk_ready` `hoof_step` `wk_quake` |
| `set_kings_gate_2` |  | still: reine Zahl, nichts zu sehen |
| `set_kings_gate_4` |  | `mt_rock` |
| `set_drowned_prayers_2` |  | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `set_drowned_prayers_4` |  | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `set_ash_chain_2` |  | still: reine Zahl, nichts zu sehen |
| `set_ash_chain_4` |  | `chain_break` `swing_big` |
| `set_half_dark_2` |  | still: reine Zahl, nichts zu sehen |
| `set_half_dark_4` |  | `wk_first_shadow` |
| `set_gravediggers_2` |  | still: reine Zahl, nichts zu sehen |
| `set_gravediggers_4` |  | `so_army_rise` |
| `set_endless_road_2` |  | still: reine Zahl, nichts zu sehen |
| `set_endless_road_4` |  | still: reine Zahl, nichts zu sehen |
| `set_back_to_back_2` |  | still: reine Zahl, nichts zu sehen |
| `set_back_to_back_4` |  | still: reine Zahl, nichts zu sehen |
| `w_might` |  | still: reine Zahl, nichts zu sehen |
| `w_swift` |  | still: reine Zahl, nichts zu sehen |
| `w_ward` |  | still: reine Zahl, nichts zu sehen |
| `w_soul` |  | still: Schaden oder Zustand am Ziel: klingt als Treffer oder Zustand |
| `w_vigor` |  | still: reine Zahl, nichts zu sehen |
| `w_focus` |  | still: reine Zahl, nichts zu sehen |
| `w_haste` |  | still: reine Zahl, nichts zu sehen |
| `w_frail` |  | still: reine Zahl, nichts zu sehen |
| `w_brittle` |  | still: reine Zahl, nichts zu sehen |
| `w_weary` |  | still: reine Zahl, nichts zu sehen |
| `w_dull` |  | still: reine Zahl, nichts zu sehen |
