# Audio – ROGUE DUO: ECLIPSE

Technik in `docs/ARCHITECTURE.md`, Abschnitt Audio. Hier: Herkunft, Besetzung, Neuerzeugung, Rechte.

## Bestand
| Ordner unter `public/audio` | Inhalt | Format | Quelle |
|---|---|---|---|
| `sfx/<name>_<n>.mp3` | Einzelklänge und kurze Schleifen | meist mono, 72–96 kbit/s | ElevenLabs, Soundeffekte, teils geschichtet |
| `ambience/bed_<gebiet>.mp3` | 6 Schleifen zu 64 s | stereo, 96 kbit/s | ebenso |
| `voice/<Schlüssel>.mp3` | 528 Zeilen, rund 69 Minuten | mono, trocken, 44,1 kHz, 56 kbit/s, −18,5 LUFS | ElevenLabs, Sprache |
| `film/*.mp3` | 12 Zeilen von Veyra für die Filme „Die Kette“ und „Die Laterne“ | wie `voice` | ElevenLabs, Sprache |
| `music/*.mp3` | Stücke, Kampfschichten, Akzente `ak_*` | stereo, siehe `docs/MUSIK.md` | Suno |

**Vom Klang zum Spiel**
1. Datei nach `public/audio`, Eintrag in die passende Liste unter `tools/audio/listen` (Paket, Ladeart, Rate, `rel_db`, Dateien). Ganze Lieferungen übernimmt `python3 tools/audio/uebernehmen.py <Werkstatt>`.
2. `python3 tools/audio/messen.py --nur <teil>` misst Dauer, Lautheit, Spitze und Hauptton (`messwerte.json`).
3. `node tools/audiomanifest.mjs` erzeugt `src/audio/manifest.ts`. Es meldet fehlende, überzählige und ungemessene Dateien; ein Test vergleicht alles.
4. Auslöser im Code oder Name in `tools/audio/offen.json`.

**Lieferung vom 23.12.2026** (110 Aufnahmen, 75 Klänge: Bosse, Gegner, Eliten): 66 Klänge mit 99 Dateien sind im Spiel, 61 davon neu, fünf ersetzen Fassungen älterer Klänge (`boss_hollow_stag_roar_1`, `eh_echo_1`, `sp_throw_1`, `sh_mark_1`, `wp_daggers_1/2/4`). Entfernt wurde keine Datei: Alles, was bisher vertrat, klingt noch an anderer Stelle. Nicht übernommen und warum: `docs/SOUNDDESIGN.md`, Abschnitt 14, „Offen“. Leise Aufnahmen (`hs_thorn_ripe`, `eh_hurt_3`) gleicht der Zielpegel aus, die Dateien sind unverändert.

## Rechte
Alle Effekte, Umgebungen und Stimmen wurden im Dezember 2026 mit dem ElevenLabs-Konto des Auftraggebers erzeugt. Nutzungsrechte richten sich nach dem Tarif dieses Kontos und den dort gültigen Bedingungen. Vor einer kommerziellen Veröffentlichung sind Tarif, Nennungspflicht und die Bedingungen der verwendeten Bibliotheksstimmen zu prüfen; hier ist das nicht geschehen.

## Besetzung
Stimmen-IDs, Klangfilter (`fx`) und der gesprochene Wortlaut mit Regieanweisungen stehen in `tools/audio/voices.json`: `takes` ist die Herkunft jeder vorhandenen Datei, `joined` nennt Zeilen aus Teilen anderer Zeilen, `open` enthält die fertig vorbereiteten, noch nicht aufgenommenen Texte. Kennungen auf `_vNN` und `_wNN` sind die Neuaufnahmen vom 22.12.2026, `_xNN` die Nachbesserungen und Neuaufnahmen vom 23.12.2026, `_yNN` die zweite Runde desselben Tages mit gegensätzlicher Regie je Satz. Steht ein Zeilenschlüssel mit derselben Teilnummer in zwei Aufnahmen (`f52gd2`, `8zjjx4`, `qo8emi`), ist die Zeile an einer Satzpause aus beiden verbunden. Die `fx`-Ketten beschreiben die Verfremdung ohne Raumhall; gerechnet wurde sie mit einem Python-Skript außerhalb des Projekts, die Ketten selbst sind nicht gegengehört.

**Alle Zeilen haben eine Stimme** (Stand 23.12.2026, `tools/voicelines.ts --offen` meldet 0 offen, 0 verwaist). Zuletzt neu: Ysolde (alle 39 Zeilen, andere Sprecherin), 28 Zeilen Brannoc, dazu die Sätze mit „Brannoc“ bei Veyra und `qo8emi`. Ysolde kostet mit der neuen Stimme 0,5, Brannoc und Veyra kosten 1,1875 Guthaben je Zeichen.

| Figur | Stimme | verfremdet |
|---|---|---|
| Erzählstimme (Visionen, Lore, Briefe, Schilder) | Joerg – Expressive German Narrator | nein |
| Veyra, auch als Sprecherin der Filme | Kassandra Weiss | nein |
| Brannoc | Marek | nein |
| Ysolde | Dr Anna Mia | nein |
| Maera | Anne May | nein |
| Corvin | Vincent Berg | nein |
| Talla | Fiona | nein |
| Händler ohne Gesicht | Christoph – kalte deutsche Präzision | kurze Verdopplung, ohne Raum |
| Verlorene Seele | Svenja | heller, leicht verdoppelt |
| Obelisk | Fritz | tiefe Zweitstimme |
| Gefangener Bote | Philipp | nein |
| Die Zwei / Herz der Eclipse / Spiegelschatten | Corinna Core und Chris – Warm and Gentle | je Rolle: müde, verwachsen, geflüstert |
| Der Hohle Hirsch | Elderbark | tiefe Zweitstimme |
| Der Gefallene Wächter | Wanderergeist | Helm und Rüstung |
| Das Ertrunkene Orakel | Altáriel | Wasser |
| Karhaz, der Aschefürst | Roderich – Crude & Ruthless | tiefe, angeraute Zweitstimme |

Reden spricht die Figur, Beschreibendes die Erzählstimme; gemischte Texte sind aus Teilen zusammengesetzt (180 ms Pause). Kurze Einschübe wie „sagt sie“ entfallen in der Aufnahme.
**Nicht vertont:** „Halte durch. Ich bin bei dir!“ (vier Begleiter teilen sich den Satz, der Schlüssel kennt nur den Text), der Würfeltisch (wechselnde Zahl im Text), Kurzmeldungen und die Aufforderung der Segenswahl. Die Liste mit Begründung ist `UNVOICED` in `tools/voicelines.ts`.

## Neu erzeugen
**Wird ein Sprechtext geändert, passt die Aufnahme nicht mehr**: Der Dateiname ist der Hash des Textes (`voiceKey`). `npm test` meldet die Zeile dann als fehlend und die alte Datei als verwaist.
1. `npx tsx tools/voicelines.ts --offen` zeigt fehlende und verwaiste Zeilen mit Schlüssel und Sprecher.
2. Bei ElevenLabs mit der Stimme aus `tools/audio/voices.json` sprechen lassen, ein ausdrucksfähiges Sprachmodell mit Regieanweisungen in eckigen Klammern (`[menacing]`). Mehrere Zeilen derselben Figur in eine Aufnahme legen, getrennt durch `[pause]`: Das spart Aufrufe und hält den Ton gleich. Text in runden Klammern wird nicht gesprochen: Soll er zu hören sein, steht er in der Vorlage ohne Klammern (`1vj57hm`).
3. Nach den Wortzeiten der Aufnahme in der Stille dazwischen schneiden, Ränder auf 40 ms kürzen, Regieanweisungen, die als Wort mitgesprochen wurden, herausschneiden (so geschehen in `1as3z5v`), gegebenenfalls `fx` anwenden (davor 1 s Stille anhängen; `chorus`/`vibrato` brauchen in manchen ffmpeg-Fassungen zusätzlich einen stillen Vorlauf), leise Sätze anheben, bis zum lautesten derselben Zeile höchstens 7 dB fehlen, wenn es mehr als 10 sind, dann auf −18,5 LUFS angleichen, Spitzen unter −1,5 dB, mono, 56 kbit/s. **Ohne Hall und Echo:** Der Raum kommt aus dem Spiel.
4. Als `public/audio/voice/<Schlüssel>.mp3` ablegen, verwaiste Datei löschen, `node tools/audiomanifest.mjs`, `npm test`. Die neue Zeile in `tools/audio/voices.json` nachtragen.

**Regie, damit es nicht eintönig wird:** Alle Aufnahmen stammen von `eleven_v4` mit den Vorgabewerten (Stabilität 0,5). Dieses Modell kennt nur Stabilität und Ähnlichkeit, weder Stil noch Tempo. Stabilität 0,25 brachte in je einer Probe nichts (Erzählstimme: Tonumfang 7,7 → 7,3 Halbtöne, Ysolde 11,5 → 10,1). Der Hebel ist die Regieanweisung: Stellen der Erzählstimme mit gedämpfter Regie (`quiet`, `hushed`, `soft`, `slow`; 42 % aller Stellen) haben im Median 7,8 Halbtöne Umfang, mit wacher (`startled`, `amused`, `urgent`) 13,8. Dieselbe Zeile `1yinv50` stieg mit gegensätzlicher Regie von 7,7 auf 14,4. Darum:
- Je Satz oder Halbsatz eine eigene Anweisung, benachbarte Anweisungen gegensätzlich (`[outraged] … [deadpan] …`).
- Gedämpfte Anweisungen nur für einzelne Sätze, nie für eine ganze Zeile.
- Ein bis zwei sinntragende Wörter je Zeile in GROSSBUCHSTABEN, nur im Aufruf, nicht im Spieltext.
- Danach messen. Neun Zeilen von Ysolde waren mit `[ashamed]`, `[softly]`, `[hushed]` flach und wurden mit wacher Regie neu gesprochen: Streuung im Mittel 3,2 → 4,7 Halbtöne, bei allen neun größer.
- So gesprochen sind seit dem 23.12.2026 auch die flachsten Zeilen von Erzählstimme, Maera und Talla (`_yNN`, Vorgabewerte; nur `1yinv50` mit Stabilität 0,25). Übernommen wurde nur, was in mindestens zwei von drei Maßen bewegter ist (Streuung, Streuung ohne die äußeren 4 % je Seite, Tonumfang) und wortgetreu erkannt wird.
- Aufnahmen über etwa 1.000 Zeichen liefert der Dienst ohne Wortzeiten. Kürzer halten, sonst müssen sie aus der Spracherkennung kommen.

**Effekte:** Vorgaben (Prompt, Dauer, Varianten) in `tools/audio/effects.json`. Danach Anfang auf höchstens 5 ms kürzen, Ende ausblenden, Hochpass 30–90 Hz, Spitzen unter −1 dB, mono, 96 kbit/s, lückenlos ab `_1` nummerieren. Ein `ab_<Fähigkeit>_<n>.mp3` wird ohne Codeänderung gefunden, braucht aber einen Eintrag in den Listen. Einschläge klingen getrennt (`KIT_FX` in `kits.ts`), der Klang beim Wirken enthält sie nicht. Steht `layers` dabei, ist die Datei aus mehreren Aufnahmen geschichtet, weil das Modell statt einer Folge nur Einzelschläge lieferte. Die Lautstärke im Spiel steht als `rel_db` in der Liste. Tiefe Klänge brauchen Obertöne, iPhone-Lautsprecher geben unter etwa 200 Hz kaum etwas wieder.
Jede Erzeugung kostet Guthaben des Kontos. Eine Sprachzeile kostet je nach Stimme 0,5 bis 1,19 Guthaben je Zeichen, ein Effekt rund 1 bis 2 je Sekunde.

## Stand der Prüfung
Alle Dateien sind gemessen (Pegel, Dauer, Ränder, Format), aber noch von niemandem angehört. Zuerst anhören:
- Filme (`film/*`): Die Spracherkennung liest beide Aufnahmen wortgetreu, nur in `kette_2a` statt „Karhaz“ „Kachas“; den Namen bitte zuerst anhören. Wortlaut mit Regie steht in `voices.json` (`film_v01`, `film_v02`), Einsatzzeiten, Geräusche und Musik in `src/film/script.ts`, die Mischung in `src/audio/film.ts`.
- Kampf: die zehn Gefahrenzeichen `dg_*`, eigener Treffer (`tx_*`, `bd_*`, `mt_*`), `pr_hit`/`pr_gold`, `hurt_*`; danach die Klassen (`gu_*`, `sh_*`, `ar_*`, `so_*`), Bosse und Welt.
- Neue Bossklänge, zuerst die fraglichen: `do_strain_loop_1` (die Klangerkennung hört Hund und Knurren), `do_idle_1`, `hs_strain_loop_1`, `hs_hurt_1/2`, `hs_skid_1`, `seal_appear_1`, `arrow_rain_1`; dann die wichtigsten: `boss_hollow_stag_roar_1`, `at_meteor_fall_1`, `do_wave_loop_1`.
- Stimmen: Namen (Veyra, Ysolde, Talla, Mirle, Valtheris), besonders „Brannoc“ bei Veyra (`ndifoe`, `bfv03p`, `6qmj31`, `1027lbc`: zwei Erkenner hören jetzt in allen vier „Brannock“ oder „Branok“); „Karhaz“ bei Ysolde (`1pdd852`: klingt nach den Erkennern einsilbig, „Khaas“; eine neue Aufnahme war flacher, Streuung 5,4 → 2,7, und wurde deshalb nicht übernommen); `b5tjzv` („Wenn er scheppert“ versteht der eine Erkenner nicht, der andere richtig); `qo8emi` („feilsche“ wird als „falsche“ gehört; die Neuaufnahme „feil-sche“ versteht einer von zwei Erkennern richtig, sie ist aber flacher und nicht eingebaut); an einer Satzpause aus zwei Aufnahmen verbunden: `f52gd2`, `8zjjx4`; `1it4pef` (Einsatz ohne Vorlauf); `8si20l` („ihr ihre“: im ganzen Satz hören beide Erkenner „sie ihre“, im Ausschnitt richtig); `1mg5c2d` („(Brannoc)“ und „(Maera)“ fehlen); `fknu5m` („Richtet“, zwei Erkenner uneins); das Schlaflied `7zftqh`; `9olmmo` (Einsatz sehr knapp); `10xhdpt`, `15vzp3d`, `mj6iir`, `1fvnh1a`, `18mzj50`, `wa8b5y` (Laut oder Lachen vor oder zwischen den Worten); `ktubar`, `ocml06`, `1m1u928`, `1tl2blk` (ungewollter Laut am Anfang); Verlorene Seele und Die Zwei (messbar flacher als vorher).
- Eintönigkeit: 41 der flachsten Zeilen sind neu gesprochen, dazu der gemeinsame Satz von `ndifoe` und `bfv03p` (Veyra). Streuung der Tonhöhe und Tonumfang (10. bis 90. Hundertstel) in Halbtönen, Median:

  | Figur | neu | Streuung dieser Zeilen | Tonumfang dieser Zeilen | Streuung der ganzen Figur |
  |---|---|---|---|---|
  | Erzählstimme | 26 von 107 | 4,1 → 5,3 | 7,8 → 12,3 | 5,3 → 5,5 |
  | Maera | 9 von 36 | 4,6 → 5,3 | 8,2 → 10,7 | 5,5 → 5,7 |
  | Talla | 6 von 24 | 4,3 → 5,3 | 10,1 → 12,0 | 4,9 → 5,3 |

  Damit liegt die Erzählstimme im Median weiter knapp unter der alten, ersetzten Erzählfassung (5,8). Bei `7zftqh`, `esa8mb`, `xxdl6m` und `ndifoe` ist die einfache Streuung gesunken (Messausreißer der alten Dateien), ohne Ausreißer und im Tonumfang sind sie bewegter. Nur wenig bewegter: `xxdl6m`, `bnvqr1`, `8o7zj`, `f52gd2`, `ndifoe`. Ob die Erzählstimme würdevoll bleibt, muss jemand hören: Die neuen Zeilen liegen im Mittel höher als ihre alten Fassungen, höchste Töne aber nicht über denen ihrer übrigen Zeilen (95. Hundertstel höchstens 262 Hz). Zuerst anhören: `16s3ps0`, `1it4pef`, `1gqf8xg`, `36tdqr`, `jukdrr`. Brannocs Zeilen vom 23.12.2026 sind bewegter als seine alten (Median 5,0 → 5,9). Ysolde ist jetzt die flachste Hauptfigur (4,9; alte Stimme 5,3), das Ziel von 6 ist nicht erreicht. **Noch nicht neu gesprochen** (Kosten geschätzt, zusammen rund 3.000): Veyra 8 Zeilen, 2.370 (`9j8ln8`, `lhwoa4`, `1vonewj`, `1a274my`, `1at4kdl`, `uc2xbo`, `1kwu0vj`, `zi1364`); Corvin 6, 630 (`1o58rey`, `leiw2n`, `mf45fo`, `6nr498`, `uszhpk`, `gbr2wi`).
- Ähnlichkeit: Die neue Ysolde ist von allen Figuren klar getrennt. Im ersten Messmodell höchstens 0,34 (zu Talla), zu Maera 0,19 (alte Ysolde 0,86); das zweite Modell liegt allgemein höher und ergibt 0,53 zum Orakel, 0,52 zu Talla und 0,37 zu Maera (alte Ysolde 0,89). Knapp nah bleiben Talla und Herz (erste Stimme) sowie Maera und Orakel (je 0,46).
- Auf einem echten iPhone: Schleifennaht und Lautstärke der Umgebung, Verzögerung der ersten Treffer, Balance von Stimmen, Musik und Kampf.
