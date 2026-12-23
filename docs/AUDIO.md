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
Stimmen-IDs, Klangfilter (`fx`) und der gesprochene Wortlaut mit Regieanweisungen stehen in `tools/audio/voices.json`: `takes` ist die Herkunft jeder vorhandenen Datei, `joined` nennt Zeilen aus Teilen anderer Zeilen, `open` enthält die fertig vorbereiteten, noch nicht aufgenommenen Texte. Kennungen auf `_vNN` und `_wNN` sind die Neuaufnahmen vom 22.12.2026, `_xNN` die Nachbesserungen vom 23.12.2026. Die `fx`-Ketten beschreiben die Verfremdung ohne Raumhall; gerechnet wurde sie mit einem Python-Skript außerhalb des Projekts, die Ketten selbst sind nicht gegengehört.

**Offen: 63 Zeilen ohne Stimme** (Brannoc 28, Ysolde 35). Ihr Text ist neu, die Aufnahme fehlt; im Spiel erscheint nur der Text. Beide vorgesehenen Stimmen kosten 1,1875 statt 0,5 Guthaben je Zeichen, zusammen rund 14.600. Für Ysolde war „Elinor – The Gruff Aunt“ vorgesehen, sie liegt aber messbar nah an Talla, Veyra und dem Orakel und ist nicht freigegeben. Bis dahin meldet `tests/audio.files.test.ts` diese Zeilen als fehlend.

| Figur | Stimme | verfremdet |
|---|---|---|
| Erzählstimme (Visionen, Lore, Briefe, Schilder) | Joerg – Expressive German Narrator | nein |
| Veyra | Kassandra Weiss | nein |
| Brannoc | Marek | nein |
| Ysolde | Evelyn Frost (nur 4 alte Zeilen; Neubesetzung offen) | nein |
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

**Umgebungen:** alle auf −24,5 LUFS und oberhalb von 300 Hz zwischen −25 und −28 LUFS, sonst sind sie auf dem iPhone kaum zu hören. Ihr Bus liegt auf der vollen Effektlautstärke; wird die Musik geliefert, ist er neu abzustimmen.
**Effekte:** Vorgaben (Prompt, Dauer, Varianten) in `tools/audio/effects.json`. Danach Anfang auf höchstens 5 ms kürzen, Ende ausblenden, Hochpass 30–90 Hz, Spitzen unter −1 dB, mono, 96 kbit/s, lückenlos ab `_1` nummerieren. Ein `ab_<Fähigkeit>_<n>.mp3` wird ohne Codeänderung gefunden, braucht aber einen Eintrag in `mix.ts`. Einschläge klingen getrennt (`FX_SOUND`), der Klang beim Wirken enthält sie nicht. Steht `layers` dabei, ist die Datei aus mehreren Aufnahmen geschichtet, weil das Modell statt einer Folge nur Einzelschläge lieferte. Die Lautstärke im Spiel steht in `src/audio/mix.ts`. Tiefe Klänge brauchen Obertöne, iPhone-Lautsprecher geben unter etwa 200 Hz kaum etwas wieder. Nach jeder neuen Datei `npx tsx tools/audio/lautheit.ts` ausführen; wie laut sie im Spiel ist, bestimmt allein `TARGET` in `src/audio/mix.ts`.
Jede Erzeugung kostet Guthaben des Kontos. Eine Sprachzeile kostet je nach Stimme 0,5 bis 1,19 Guthaben je Zeichen, ein Effekt rund 1 bis 2 je Sekunde.

## Stand der Prüfung
Alle Dateien sind gemessen (Pegel, Dauer, Ränder, Format), aber noch von niemandem angehört. Zuerst anhören:
- Fähigkeiten aus Schichten: `ab_life_return`, `ab_soul_well`, `ab_soul_exchange`, `ab_deathblades`, `ab_challenge`, `ab_arcane_missiles`; dazu `ab_soul_spark` (sehr leise geliefert) und `ab_phase_step`.
- Effekte: `ab_blade_storm`, `ab_starfall`, `ab_miststep`, `ab_eclipse_nova`, `hit_3`, `warn_1`, `parry_1` (sehr leise geliefert, stark angehoben), `click`, `success`, `gold_1`, `imp_poison`.
- Stimmen: Namen (Veyra, Ysolde, Talla, Mirle, Valtheris), besonders „Brannoc“ bei Veyra (`ndifoe`, `bfv03p`, `6qmj31`, `1027lbc`: die Spracherkennung hört „Renault“ oder „Renock“); `qo8emi` („feilsche“ klingt wie „falsche“); `1mg5c2d` („(Brannoc)“ und „(Maera)“ fehlen); `fknu5m` („Richtet“, zwei Erkenner uneins); das Schlaflied `7zftqh`; `9olmmo` (Einsatz sehr knapp); `10xhdpt`, `15vzp3d`, `mj6iir`, `1fvnh1a`, `18mzj50`, `wa8b5y` (Laut oder Lachen vor oder zwischen den Worten); `ktubar`, `ocml06`, `1m1u928`, `1tl2blk` (ungewollter Laut am Anfang); Verlorene Seele und Die Zwei (messbar flacher als vorher).
- Eintönigkeit: Die Erzählstimme ist messbar nicht bewegter als die alte, sondern flacher (Tonhöhenstreuung im Median 5,8 → 5,3 Halbtöne, je 107 Zeilen), Maera kaum verändert (5,6 → 5,5). Flachste Erzählzeilen: `rtcpib`, `1ngp51c`, `1obj1pz`, `esa8mb`, `1yinv50`, `mipgdv`, `tx3t3a`, `glh4fv`.
- Ähnlichkeit: Maera und die vier alten Ysolde-Zeilen klingen für das Messmodell gleich (0,86); knapp nah sind Talla und Herz (erste Stimme) sowie Maera und Orakel (je 0,46).
- Auf einem echten iPhone: Schleifennaht und Lautstärke der Umgebung, Verzögerung der ersten Treffer, Balance von Stimmen, Musik und Kampf.
