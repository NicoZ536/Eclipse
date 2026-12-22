# Audio – ROGUE DUO: ECLIPSE

Technik in `docs/ARCHITECTURE.md`, Abschnitt Audio. Hier: Herkunft, Besetzung, Neuerzeugung, Rechte.

## Bestand
| Ordner unter `public/audio` | Inhalt | Format | Quelle |
|---|---|---|---|
| `sfx/<name>_<n>.mp3` | 340 Dateien zu 168 Klängen | mono, 44,1 kHz, 96 kbit/s | ElevenLabs, Soundeffekte |
| `ambience/<region>.mp3` | 6 Schleifen zu 25,3 s | stereo, 112 kbit/s | ElevenLabs, Soundeffekte |
| `voice/<Schlüssel>.mp3` | 525 Zeilen, rund 65 Minuten | mono, 44,1 kHz, 56 kbit/s, −18 LUFS | ElevenLabs, Sprache |
| `music/<name>.mp3` | noch leer | – | Suno, wird getrennt geliefert |

`src/audio/manifest.ts` verzeichnet den Bestand und wird erzeugt: `node tools/audiomanifest.mjs`. Nach jeder neuen, umbenannten oder gelöschten Datei ausführen; ein Test vergleicht beides.
**Musiknamen:** `title`, `hub`, `woods`, `valtheris`, `sanctum`, `ashlands`, `citadel`, `boss_<defId>` (z. B. `boss_hollow_stag`), `boss` (Ersatz für fehlende Bossmusik), `victory`, `defeat`. Fehlende Stücke bleiben still. Musik wiederholt sich über die ganze Datei: Sie muss auf eine saubere Schleife geschnitten sein.

## Rechte
Alle Effekte, Umgebungen und Stimmen wurden im Dezember 2026 mit dem ElevenLabs-Konto des Auftraggebers erzeugt. Nutzungsrechte richten sich nach dem Tarif dieses Kontos und den dort gültigen Bedingungen. Vor einer kommerziellen Veröffentlichung sind Tarif, Nennungspflicht und die Bedingungen der verwendeten Bibliotheksstimmen zu prüfen; hier ist das nicht geschehen.

## Besetzung
Stimmen-IDs und Klangfilter (`fx`) stehen in `tools/audio/voices.json`.

| Figur | Stimme | verfremdet |
|---|---|---|
| Erzählstimme (Visionen, Lore, Briefe, Schilder) | Chronist von Eldraeth | nein |
| Veyra | Kassandra Weiss | nein |
| Brannoc | Marek | nein |
| Ysolde | Evelyn Frost | nein |
| Maera | Anne May | nein |
| Corvin | Vincent Berg | nein |
| Talla | Fiona | nein |
| Händler ohne Gesicht | Mortimer | leichter Hall |
| Verlorene Seele | Svenja | heller Nachhall |
| Obelisk | Fritz | tiefe Zweitstimme, Steinhall |
| Gefangener Bote | Philipp | nein |
| Die Zwei / Herz der Eclipse / Spiegelschatten | Corinna Core und Ben Zimmer | je Rolle: müde, verwachsen, geflüstert |
| Der Hohle Hirsch | Elderbark | tiefe Zweitstimme, Waldhall |
| Der Gefallene Wächter | Wanderergeist | Helm und Rüstung |
| Das Ertrunkene Orakel | Altáriel | Wasser, langer Hall |
| Karhaz, der Aschefürst | Mordran Doomforge | tiefer, angeraut |

Reden spricht die Figur, Beschreibendes die Erzählstimme; gemischte Texte sind aus Teilen zusammengesetzt (180 ms Pause). Kurze Einschübe wie „sagt sie“ entfallen in der Aufnahme.
**Nicht vertont:** „Halte durch. Ich bin bei dir!“ (vier Begleiter teilen sich den Satz, der Schlüssel kennt nur den Text), der Würfeltisch (wechselnde Zahl im Text), Kurzmeldungen und die Aufforderung der Segenswahl. Die Liste mit Begründung ist `UNVOICED` in `tools/voicelines.ts`.

## Neu erzeugen
**Wird ein Sprechtext geändert, passt die Aufnahme nicht mehr**: Der Dateiname ist der Hash des Textes (`voiceKey`). `npm test` meldet die Zeile dann als fehlend und die alte Datei als verwaist.
1. `npx tsx tools/voicelines.ts --offen` zeigt fehlende und verwaiste Zeilen mit Schlüssel und Sprecher.
2. Bei ElevenLabs mit der Stimme aus `tools/audio/voices.json` sprechen lassen, ein ausdrucksfähiges Sprachmodell mit Regieanweisungen in eckigen Klammern (`[menacing]`). Mehrere Zeilen derselben Figur in eine Aufnahme legen, getrennt durch `[long pause]`: Das spart Aufrufe und hält den Ton gleich.
3. In der Mitte der langen Stillen schneiden, Ränder auf 40 ms kürzen, gegebenenfalls `fx` anwenden (davor 1 s Stille anhängen, damit der Hall ausklingt; `chorus`/`vibrato` brauchen in manchen ffmpeg-Fassungen zusätzlich einen stillen Vorlauf), dann auf −18 LUFS angleichen, Spitzen unter −1 dB, mono, 56 kbit/s.
4. Als `public/audio/voice/<Schlüssel>.mp3` ablegen, verwaiste Datei löschen, `node tools/audiomanifest.mjs`, `npm test`. Die neue Zeile in `tools/audio/voices.json` nachtragen.

**Umgebungen:** alle auf −24,5 LUFS und oberhalb von 300 Hz zwischen −25 und −28 LUFS, sonst sind sie auf dem iPhone kaum zu hören. Ihr Bus liegt auf der vollen Effektlautstärke; wird die Musik geliefert, ist er neu abzustimmen.
**Effekte:** Vorgaben (Prompt, Dauer, Varianten) in `tools/audio/effects.json`. Danach Anfang auf höchstens 5 ms kürzen, Ende ausblenden, Hochpass 30–90 Hz, Spitzen unter −1 dB, mono, 96 kbit/s, lückenlos ab `_1` nummerieren. Ein `ab_<Fähigkeit>_<n>.mp3` wird ohne Codeänderung gefunden, braucht aber einen Eintrag in `mix.ts`. Einschläge klingen getrennt (`FX_SOUND`), der Klang beim Wirken enthält sie nicht. Steht `layers` dabei, ist die Datei aus mehreren Aufnahmen geschichtet, weil das Modell statt einer Folge nur Einzelschläge lieferte. Die Lautstärke im Spiel steht in `src/audio/mix.ts`. Tiefe Klänge brauchen Obertöne, iPhone-Lautsprecher geben unter etwa 200 Hz kaum etwas wieder. Nach jeder neuen Datei `npx tsx tools/audio/lautheit.ts` ausführen; wie laut sie im Spiel ist, bestimmt allein `TARGET` in `src/audio/mix.ts`.
Jede Erzeugung kostet Guthaben des Kontos. Eine Sprachzeile kostet rund ein halbes Guthaben je Zeichen, ein Effekt rund 1 bis 2 je Sekunde.

## Stand der Prüfung
Alle Dateien sind gemessen (Pegel, Dauer, Ränder, Format), aber noch von niemandem angehört. Zuerst anhören:
- Fähigkeiten aus Schichten: `ab_life_return`, `ab_soul_well`, `ab_soul_exchange`, `ab_deathblades`, `ab_challenge`, `ab_arcane_missiles`; dazu `ab_soul_spark` (sehr leise geliefert) und `ab_phase_step`.
- Effekte: `ab_blade_storm`, `ab_starfall`, `ab_miststep`, `ab_eclipse_nova`, `hit_3`, `warn_1`, `parry_1` (sehr leise geliefert, stark angehoben), `click`, `success`, `gold_1`, `imp_poison`.
- Stimmen: Eigennamen (Valtheris, Karhaz, Ysolde), das Schlaflied `7zftqh`, die Orakel-Zeilen (Hall), `13fyhqe`, `xns400`.
- Auf einem echten iPhone: Schleifennaht und Lautstärke der Umgebung, Verzögerung der ersten Treffer, Balance von Stimmen, Musik und Kampf.
