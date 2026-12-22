# Audio – ROGUE DUO: ECLIPSE

Technik in `docs/ARCHITECTURE.md`, Abschnitt Audio. Hier: Herkunft, Besetzung, Neuerzeugung, Rechte.

## Bestand
| Ordner unter `public/audio` | Inhalt | Format | Quelle |
|---|---|---|---|
| `sfx/<name>_<n>.mp3` | Einzelklänge und kurze Schleifen | meist mono, 72–96 kbit/s | ElevenLabs, Soundeffekte, teils geschichtet |
| `ambience/bed_<gebiet>.mp3` | 6 Schleifen zu 64 s | stereo, 96 kbit/s | ebenso |
| `voice/<Schlüssel>.mp3` | 525 Zeilen, rund 65 Minuten | mono, trocken, −18,5 LUFS | ElevenLabs, Sprache |
| `music/*.mp3` | Stücke, Kampfschichten, Akzente `ak_*` | stereo, siehe `docs/MUSIK.md` | Suno |

**Vom Klang zum Spiel**
1. Datei nach `public/audio`, Eintrag in die passende Liste unter `tools/audio/listen` (Paket, Ladeart, Rate, `rel_db`, Dateien). Ganze Lieferungen übernimmt `python3 tools/audio/uebernehmen.py <Werkstatt>`.
2. `python3 tools/audio/messen.py --nur <teil>` misst Dauer, Lautheit, Spitze und Hauptton (`messwerte.json`).
3. `node tools/audiomanifest.mjs` erzeugt `src/audio/manifest.ts`. Es meldet fehlende, überzählige und ungemessene Dateien; ein Test vergleicht alles.
4. Auslöser im Code oder Name in `tools/audio/offen.json`.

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
3. In der Mitte der langen Stillen schneiden, Ränder auf 40 ms kürzen, gegebenenfalls `fx` anwenden (davor 1 s Stille anhängen, damit der Hall ausklingt; `chorus`/`vibrato` brauchen in manchen ffmpeg-Fassungen zusätzlich einen stillen Vorlauf), dann auf −18,5 LUFS angleichen, Spitzen unter −1,5 dB. **Ohne Hall und Echo:** Der Raum kommt aus dem Spiel, mono, 56 kbit/s.
4. Als `public/audio/voice/<Schlüssel>.mp3` ablegen, verwaiste Datei löschen, `node tools/audiomanifest.mjs`, `npm test`. Die neue Zeile in `tools/audio/voices.json` nachtragen.

**Effekte:** Vorgaben (Prompt, Dauer, Varianten) in `tools/audio/effects.json`. Danach Anfang auf höchstens 5 ms kürzen, Ende ausblenden, Hochpass 30–90 Hz, Spitzen unter −1 dB, mono, 96 kbit/s, lückenlos ab `_1` nummerieren. Ein `ab_<Fähigkeit>_<n>.mp3` wird ohne Codeänderung gefunden, braucht aber einen Eintrag in den Listen. Einschläge klingen getrennt (`FX_SOUND`), der Klang beim Wirken enthält sie nicht. Steht `layers` dabei, ist die Datei aus mehreren Aufnahmen geschichtet, weil das Modell statt einer Folge nur Einzelschläge lieferte. Die Lautstärke im Spiel steht als `rel_db` in der Liste. Tiefe Klänge brauchen Obertöne, iPhone-Lautsprecher geben unter etwa 200 Hz kaum etwas wieder.
Jede Erzeugung kostet Guthaben des Kontos. Eine Sprachzeile kostet rund ein halbes Guthaben je Zeichen, ein Effekt rund 1 bis 2 je Sekunde.

## Stand der Prüfung
Alle Dateien sind gemessen (Pegel, Dauer, Ränder, Format), aber noch von niemandem angehört. Zuerst anhören:
- Fähigkeiten aus Schichten: `ab_life_return`, `ab_soul_well`, `ab_soul_exchange`, `ab_deathblades`, `ab_challenge`, `ab_arcane_missiles`; dazu `ab_soul_spark` (sehr leise geliefert) und `ab_phase_step`.
- Effekte: `ab_blade_storm`, `ab_starfall`, `ab_miststep`, `ab_eclipse_nova`, `hit_3`, `warn_1`, `parry_1` (sehr leise geliefert, stark angehoben), `imp_poison`; dazu alle neuen Klänge der Listen.
- Stimmen: Eigennamen (Valtheris, Karhaz, Ysolde), das Schlaflied `7zftqh`, die Orakel-Zeilen (Hall), `13fyhqe`, `xns400`.
- Auf einem echten iPhone: Schleifennaht und Lautstärke der Umgebung, Verzögerung der ersten Treffer, Balance von Stimmen, Musik und Kampf.
