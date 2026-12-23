# Audio – ROGUE DUO: ECLIPSE

Technik in `docs/ARCHITECTURE.md`, Abschnitt Audio. Hier: Herkunft, Besetzung, Neuerzeugung, Rechte.

## Bestand
| Ordner unter `public/audio` | Inhalt | Format | Quelle |
|---|---|---|---|
| `sfx/<name>_<n>.mp3` | 340 Dateien zu 168 Klängen | mono, 44,1 kHz, 96 kbit/s | ElevenLabs, Soundeffekte |
| `ambience/<region>.mp3` | 6 Schleifen zu 25,3 s | stereo, 112 kbit/s | ElevenLabs, Soundeffekte |
| `voice/<Schlüssel>.mp3` | 465 Zeilen, rund 60 Minuten; 63 Zeilen fehlen noch, siehe unten | mono, 44,1 kHz, 56 kbit/s, −18,5 LUFS | ElevenLabs, Sprache |
| `music/<name>.mp3` | noch leer | – | Suno, wird getrennt geliefert |

`src/audio/manifest.ts` verzeichnet den Bestand und wird erzeugt: `node tools/audiomanifest.mjs`. Nach jeder neuen, umbenannten oder gelöschten Datei ausführen; ein Test vergleicht beides.
**Musiknamen:** `title`, `hub`, `woods`, `valtheris`, `sanctum`, `ashlands`, `citadel`, `boss_<defId>` (z. B. `boss_hollow_stag`), `boss` (Ersatz für fehlende Bossmusik), `victory`, `defeat`. Fehlende Stücke bleiben still. Musik wiederholt sich über die ganze Datei: Sie muss auf eine saubere Schleife geschnitten sein.

## Rechte
Alle Effekte, Umgebungen und Stimmen wurden im Dezember 2026 mit dem ElevenLabs-Konto des Auftraggebers erzeugt. Nutzungsrechte richten sich nach dem Tarif dieses Kontos und den dort gültigen Bedingungen. Vor einer kommerziellen Veröffentlichung sind Tarif, Nennungspflicht und die Bedingungen der verwendeten Bibliotheksstimmen zu prüfen; hier ist das nicht geschehen.

## Besetzung
Stimmen-IDs, Klangfilter (`fx`) und der gesprochene Wortlaut mit Regieanweisungen stehen in `tools/audio/voices.json`: `takes` ist die Herkunft jeder vorhandenen Datei, `joined` nennt Zeilen aus Teilen anderer Zeilen, `open` enthält die fertig vorbereiteten, noch nicht aufgenommenen Texte. Kennungen auf `_vNN` und `_wNN` sind die Neuaufnahmen vom 22.12.2026, `_xNN` die Nachbesserungen und Neuaufnahmen vom 23.12.2026. Die `fx`-Ketten beschreiben die Verfremdung ohne Raumhall; gerechnet wurde sie mit einem Python-Skript außerhalb des Projekts, die Ketten selbst sind nicht gegengehört.

**Alle Zeilen haben eine Stimme** (Stand 23.12.2026, `tools/voicelines.ts --offen` meldet 0 offen, 0 verwaist). Zuletzt neu: Ysolde (alle 39 Zeilen, andere Sprecherin), 28 Zeilen Brannoc, dazu die Sätze mit „Brannoc“ bei Veyra und `qo8emi`. Ysolde kostet mit der neuen Stimme 0,5, Brannoc und Veyra kosten 1,1875 Guthaben je Zeichen.

| Figur | Stimme | verfremdet |
|---|---|---|
| Erzählstimme (Visionen, Lore, Briefe, Schilder) | Joerg – Expressive German Narrator | nein |
| Veyra | Kassandra Weiss | nein |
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
3. Nach den Wortzeiten der Aufnahme in der Stille dazwischen schneiden, Ränder auf 40 ms kürzen, Regieanweisungen, die als Wort mitgesprochen wurden, herausschneiden (so geschehen in `1as3z5v`), gegebenenfalls `fx` anwenden (davor 1 s Stille anhängen, damit der Hall ausklingt; `chorus`/`vibrato` brauchen in manchen ffmpeg-Fassungen zusätzlich einen stillen Vorlauf), leise Sätze anheben, bis zum lautesten derselben Zeile höchstens 7 dB fehlen, wenn es mehr als 10 sind, dann auf −18,5 LUFS angleichen, Spitzen unter −1 dB, mono, 56 kbit/s.
4. Als `public/audio/voice/<Schlüssel>.mp3` ablegen, verwaiste Datei löschen, `node tools/audiomanifest.mjs`, `npm test`. Die neue Zeile in `tools/audio/voices.json` nachtragen.

**Regie, damit es nicht eintönig wird:** Alle Aufnahmen stammen von `eleven_v4` mit den Vorgabewerten (Stabilität 0,5). Dieses Modell kennt nur Stabilität und Ähnlichkeit, weder Stil noch Tempo. Stabilität 0,25 brachte in je einer Probe nichts (Erzählstimme: Tonumfang 7,7 → 7,3 Halbtöne, Ysolde 11,5 → 10,1). Der Hebel ist die Regieanweisung: Stellen der Erzählstimme mit gedämpfter Regie (`quiet`, `hushed`, `soft`, `slow`; 42 % aller Stellen) haben im Median 7,8 Halbtöne Umfang, mit wacher (`startled`, `amused`, `urgent`) 13,8. Dieselbe Zeile `1yinv50` stieg mit gegensätzlicher Regie von 7,7 auf 14,4. Darum:
- Je Satz oder Halbsatz eine eigene Anweisung, benachbarte Anweisungen gegensätzlich (`[outraged] … [deadpan] …`).
- Gedämpfte Anweisungen nur für einzelne Sätze, nie für eine ganze Zeile.
- Ein bis zwei sinntragende Wörter je Zeile in GROSSBUCHSTABEN, nur im Aufruf, nicht im Spieltext.
- Danach messen. Neun Zeilen von Ysolde waren mit `[ashamed]`, `[softly]`, `[hushed]` flach und wurden mit wacher Regie neu gesprochen: Streuung im Mittel 3,2 → 4,7 Halbtöne, bei allen neun größer.

**Umgebungen:** alle auf −24,5 LUFS und oberhalb von 300 Hz zwischen −25 und −28 LUFS, sonst sind sie auf dem iPhone kaum zu hören. Ihr Bus liegt auf der vollen Effektlautstärke; wird die Musik geliefert, ist er neu abzustimmen.
**Effekte:** Vorgaben (Prompt, Dauer, Varianten) in `tools/audio/effects.json`. Danach Anfang auf höchstens 5 ms kürzen, Ende ausblenden, Hochpass 30–90 Hz, Spitzen unter −1 dB, mono, 96 kbit/s, lückenlos ab `_1` nummerieren. Ein `ab_<Fähigkeit>_<n>.mp3` wird ohne Codeänderung gefunden, braucht aber einen Eintrag in `mix.ts`. Einschläge klingen getrennt (`FX_SOUND`), der Klang beim Wirken enthält sie nicht. Steht `layers` dabei, ist die Datei aus mehreren Aufnahmen geschichtet, weil das Modell statt einer Folge nur Einzelschläge lieferte. Die Lautstärke im Spiel steht in `src/audio/mix.ts`. Tiefe Klänge brauchen Obertöne, iPhone-Lautsprecher geben unter etwa 200 Hz kaum etwas wieder. Nach jeder neuen Datei `npx tsx tools/audio/lautheit.ts` ausführen; wie laut sie im Spiel ist, bestimmt allein `TARGET` in `src/audio/mix.ts`.
Jede Erzeugung kostet Guthaben des Kontos. Eine Sprachzeile kostet je nach Stimme 0,5 bis 1,19 Guthaben je Zeichen, ein Effekt rund 1 bis 2 je Sekunde.

## Stand der Prüfung
Alle Dateien sind gemessen (Pegel, Dauer, Ränder, Format), aber noch von niemandem angehört. Zuerst anhören:
- Fähigkeiten aus Schichten: `ab_life_return`, `ab_soul_well`, `ab_soul_exchange`, `ab_deathblades`, `ab_challenge`, `ab_arcane_missiles`; dazu `ab_soul_spark` (sehr leise geliefert) und `ab_phase_step`.
- Effekte: `ab_blade_storm`, `ab_starfall`, `ab_miststep`, `ab_eclipse_nova`, `hit_3`, `warn_1`, `parry_1` (sehr leise geliefert, stark angehoben), `click`, `success`, `gold_1`, `imp_poison`.
- Stimmen: Namen (Veyra, Ysolde, Talla, Mirle, Valtheris), besonders „Brannoc“ bei Veyra (`ndifoe`, `bfv03p`, `6qmj31`, `1027lbc`: neu gesprochen, die Spracherkennung hört je nach Ausschnitt „Brannock“, „Brenner“ oder „Granog“); „Karhaz“ bei Ysolde (`1pdd852`); `b5tjzv` („Wenn er scheppert“ wird nicht erkannt); `qo8emi` („feilsche“ neu, zweiter Satz aus der alten Aufnahme, die Erkennung schwankt weiter zwischen „feilsche“ und „falsche“); `1mg5c2d` („(Brannoc)“ und „(Maera)“ fehlen); `fknu5m` („Richtet“, zwei Erkenner uneins); das Schlaflied `7zftqh`; `9olmmo` (Einsatz sehr knapp); `10xhdpt`, `15vzp3d`, `mj6iir`, `1fvnh1a`, `18mzj50`, `wa8b5y` (Laut oder Lachen vor oder zwischen den Worten); `ktubar`, `ocml06`, `1m1u928`, `1tl2blk` (ungewollter Laut am Anfang); Verlorene Seele und Die Zwei (messbar flacher als vorher).
- Eintönigkeit: Die Erzählstimme ist messbar nicht bewegter als die alte, sondern flacher (Tonhöhenstreuung im Median 5,8 → 5,3 Halbtöne, je 107 Zeilen), Maera kaum verändert (5,6 → 5,5). Flachste Erzählzeilen: `rtcpib`, `1ngp51c`, `1obj1pz`, `esa8mb`, `1yinv50`, `mipgdv`, `tx3t3a`, `glh4fv`. Brannocs neue Zeilen sind bewegter als seine alten (Streuung im Median 5,0 → 5,9 Halbtöne). Ysolde bleibt in der einzelnen Zeile die flachste Hauptfigur (4,9; alte Stimme 5,3), das Ziel von 6 ist nicht erreicht. **Nächster Schritt, wenn die Regie oben überzeugt** (flachste Zeilen, Kosten geschätzt, zusammen rund 6.900): Erzählstimme 26 Zeilen, 2.460 (`1obj1pz`, `1gr8i3q`, `rtcpib`, `valyly`, `1mhoo0y`, `1eaqbw8`, `11xtewk`, `107tiic`, `25ucxf`, `16s3ps0`, `1yinv50`, `1it4pef`, `xxdl6m`, `8si20l`, `36tdqr`, `1gqf8xg`, `zvqavk`, `1ooip61`, `1d1luj9`, `esa8mb`, `164fllw`, `tib72g`, `rdc14m`, `7zftqh`, `1vj57hm`, `7onlzu`); Veyra 8, 2.370 (`9j8ln8`, `lhwoa4`, `1vonewj`, `1a274my`, `1at4kdl`, `uc2xbo`, `1kwu0vj`, `zi1364`); Maera 9, 930 (`bnvqr1`, `mipgdv`, `b2n0xb`, `mnitzt`, `8o7zj`, `jukdrr`, `gczavg`, `12436gg`, `2ri1i8`); Corvin 6, 630 (`1o58rey`, `leiw2n`, `mf45fo`, `6nr498`, `uszhpk`, `gbr2wi`); Talla 6, 550 (`2s5uhs`, `ex0g72`, `8zjjx4`, `f52gd2`, `1kgzzvs`, `1alyip7`).
- Ähnlichkeit: Die neue Ysolde ist von allen Figuren klar getrennt (höchstens 0,34 zu Talla, 0,19 zu Maera; die alte lag bei 0,86 zu Maera). Knapp nah bleiben Talla und Herz (erste Stimme) sowie Maera und Orakel (je 0,46).
- Auf einem echten iPhone: Schleifennaht und Lautstärke der Umgebung, Verzögerung der ersten Treffer, Balance von Stimmen, Musik und Kampf.
