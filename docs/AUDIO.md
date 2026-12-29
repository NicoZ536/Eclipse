# Audio – ROGUE DUO: ECLIPSE

Technik in `docs/ARCHITECTURE.md`, Abschnitt Audio. Hier: Herkunft, Besetzung, Neuerzeugung, Rechte.

## Bestand
| Ordner unter `public/audio` | Inhalt | Format | Quelle |
|---|---|---|---|
| `sfx/<name>_<n>.mp3` | Einzelklänge und kurze Schleifen | meist mono, 72–96 kbit/s | ElevenLabs, Soundeffekte, teils geschichtet |
| `sfx/mb_*.mp3` | 51 Dateien: Laute und Klänge der fünf Zwischengegner | mono, 80 kbit/s | selbst gebaut aus `sfx`, `tools/audio/zwischen.py` |
| `ambience/bed_<gebiet>.mp3` | 6 Schleifen zu 64 s | stereo, 96 kbit/s | ebenso |
| `voice/<person>/<stimmung>_<n>.mp3` | 346 wortlose Laute, 17 Personen und Bosse, zusammen 2,2 MB | mono, trocken, 44,1 kHz, 64 kbit/s, −18 LUFS | ElevenLabs, Sprachmodell mit Regie |
| `film/*.mp3` | 36 Aufnahmen von Reesa: 12 für „Die Kette“ und „Die Laterne“, 24 für die Kapitelenden und den Schlussfilm (`k_*`) | mono, trocken, 44,1 kHz, 56 kbit/s, −18,5 LUFS | ElevenLabs, Sprache |
| `music/*.mp3` | Stücke, Kampfschichten, Akzente `ak_*` | stereo, siehe `docs/MUSIK.md` | Suno |

**Vom Klang zum Spiel**
1. Datei nach `public/audio`, Eintrag in die passende Liste unter `tools/audio/listen` (Paket, Ladeart, Rate, `rel_db`, Dateien). Ganze Lieferungen übernimmt `python3 tools/audio/uebernehmen.py <Werkstatt>`.
2. `python3 tools/audio/messen.py --nur <teil>` misst Dauer, Lautheit, Spitze und Hauptton (`messwerte.json`).
3. `node tools/audiomanifest.mjs` erzeugt `src/audio/manifest.ts`. Es meldet fehlende, überzählige und ungemessene Dateien; ein Test vergleicht alles.
4. Auslöser im Code oder Name in `tools/audio/offen.json`.

**Ableiten statt aufnehmen:** `tools/audio/ableitungen.json` beschreibt, wie ein Klang aus vorhandenen Dateien entsteht (schneiden, umkehren, umstimmen, filtern, schichten, Faltung mit gerechneter Antwort). `cd tools/audio && python3 ableiten.py --nur <name>` baut ihn, danach Schritt 2 und 3. Was in einem Gefahrenzeichen `dg_*` oder in `pr_gold` steckt, bleibt auch hier tabu. Schichten mit `@` davor rechnet `synthese.py` (Glocken, Hörner, Pauke, Wind, Tropfen, Vögel); `bett: true` baut einen Klangteppich von 64 s.

**Etappen:** Eigene Klänge der nachgelieferten Gebiete stehen in `src/audio/stages.ts` und ersetzen dort die Leihgaben, sobald die Etappe im Spiel ist. Wunschliste und Handgriffe: `docs/befunde/klang-etappen.md`.

**Lieferung vom 23.12.2026** (110 Aufnahmen, 75 Klänge: Bosse, Gegner, Eliten): 66 Klänge mit 99 Dateien sind im Spiel, 61 davon neu, fünf ersetzen Fassungen älterer Klänge (`boss_hollow_stag_roar_1`, `eh_echo_1`, `sp_throw_1`, `sh_mark_1`, `wp_daggers_1/2/4`). Entfernt wurde keine Datei: Alles, was bisher vertrat, klingt noch an anderer Stelle. Nicht übernommen und warum: `docs/SOUNDDESIGN.md`, Abschnitt 14, „Offen“. Leise Aufnahmen (`hs_thorn_ripe`, `eh_hurt_3`) gleicht der Zielpegel aus, die Dateien sind unverändert.

## Rechte
Alle Effekte, Umgebungen und Stimmen wurden im Dezember 2026 mit dem ElevenLabs-Konto des Auftraggebers erzeugt. Nutzungsrechte richten sich nach dem Tarif dieses Kontos und den dort gültigen Bedingungen. Vor einer kommerziellen Veröffentlichung sind Tarif, Nennungspflicht und die Bedingungen der verwendeten Bibliotheksstimmen zu prüfen; hier ist das nicht geschehen.

## Laute statt Sprache
Im Spiel spricht niemand; nur die Filme erzählt Reesa mit gesprochenen Sätzen (`film/*`, Stimme Katja). Zu jeder Zeile macht die Person genau einen kurzen Laut ohne Worte (0,3–1,2 s, Bosse bis 1,6 s), der zur Stimmung der Zeile passt; der Text bleibt zu lesen. Erzähler, Bücher und Obelisk haben keinen Laut.

**Aussprache:** „Reesa“ klingt wie das Ende des englischen „Theresa“, also „Riesa“ mit langem i und weichem s. Bisher spricht keine Aufnahme den Namen aus; für neue Zeilen steht im Sprechtext „Riesa“, im Untertitel „Reesa“. Die Kennung `veyra` (Dateien, Ordner, Spielstände) ist ihr früherer Name und bleibt.

**Wer und wie:** `DialogSpec.who` und `tone`, beim Zuruf `bark.voice` oder der Handelnde und `bark.tone`; beim Öffnen eines Gebäudes begrüßt der Hüter (`welcome` in `keepers.ts`, `AudioApi.greet`). Spielfiguren haben keine Laute. Fehlt `who`, gilt der Sprechername (`NAMES` in `src/audio/utter.ts`), fehlt `tone`, gilt `neutral`. Gibt es eine Stimmung nicht, kommt die nächstliegende (`NEAREST`), nie Stille.

**Fassungen:** Personen und Begleiter haben alle zehn Stimmungen, `neutral`, `think`, `happy` dreifach, die übrigen zweifach (23 Laute). Bosse haben `neutral`, `threat`, `angry`, `hurt`, `triumph`, `laugh`, `sad` je zweifach (14 Laute).

| Person | Kennung | Stimme | Art |
|---|---|---|---|
| Reesa | `veyra` | Katja, wie im Film | junge Frau, warm und offen, ein wenig schelmisch |
| Brannoc | `brannoc` | Fjalar Gruff Dwarf | Schmied, tief und rau, breite Brust |
| Talla | `talla` | Fiona | junge Frau, kratzig und frech |
| Maera | `maera` | Anne May | Heilerin in mittleren Jahren, weich, dunkel, müde |
| Corvin | `corvin` | Jordi Türmer | Händler, gewitzt, nasal, springt in der Lage |
| Ysolde | `ysolde` | Molly Cool | junge Gelehrte, hell und flink |
| Wanderhändler | `merchant` | Grizzy | gesichtslos, heiser, mehr Atem als Ton |
| Verlorene Seele | `lost_soul` | Laura Kinderstimme | Kind, dünn und verloren |
| Aldric | `c_guardian` | Opa Johann | alter Wächter, tiefer Bass, ruhig |
| Ilvara | `c_arcanist` | Selena | Magierin, kühl, beherrscht, dunkle Mitte |
| Renn | `c_hunter` | Andy | junger Jäger, trocken und knapp |
| Seraphe | `c_healer` | Sandra | Heilerin, hauchig, hell und sanft |
| Der Hohle Hirsch | `hollow_stag` | Ancient Beast | Tier, hohler Brustkorb, Holz und Atem |
| Der Gefallene Wächter | `fallen_guardian` | Wanderergeist | Mann im Helm, müde und schwer |
| Das Ertrunkene Orakel | `drowned_oracle` | Altáriel | Frau unter Wasser, weit und klagend |
| Karhaz, der Aschefürst | `ash_tyrant` | Roderich | Fürst, tief, rau, glühend |
| Das Herz der Eclipse | `eclipse_heart` | Corinna Core und Chris | Schwester und Bruder, zwei verwachsene Stimmen |

Bosse sind verfremdet (`fx` in `tools/audio/laute.json`): tiefe Zweitlage, dazu Hirsch hohl und holzig, Wächter im Helm, Orakel schwankend unter Wasser, Tyrann angeraut. Beim Herzen setzen zwei Stimmen zugleich ein und klingen gemeinsam. Neun Personen sind samt Körperklang um bis zu vier Halbtöne verschoben (`pitch`), damit sich ähnliche Stimmen trennen: Brannoc und der Händler tiefer, Aldric, Talla und Seraphe höher.

**Wiedergabe** (`src/audio/utter.ts`)
- Eine Stimme zugleich, ein Laut je Zeile, nie dieselbe Fassung zweimal nacheinander, Tonhöhe ±3,5 %. Der neue Laut blendet den alten in rund 0,1 s aus.
- Zwischen zwei Lauten liegen mindestens 0,35 s: Wer schnell weiterklickt, hört nur den letzten. Dieselbe Zeile macht innerhalb von 12 s keinen zweiten Laut.
- Ist ein Gespräch offen, schweigen Zurufe. Ein Boss verdrängt Begleiter und wartet selbst höchstens 2 s auf das Ende seines vorigen Lauts; „JETZT!“ wartet nicht. Fällt der Boss, verstummt er.
- Im Gespräch in der Mitte und nah, im Feld an der Figur: Seite, Entfernung, Luft und Hall des Gebiets. Begleiter bis 40 m, Bosse immer hörbar.
- Solange ein Boss seinen Laut macht, schweigen Atem, Regung und Schmerz seines Körpers (`BossBody.speak`): Er hat nur eine Kehle.
- Laden: In der Basis zuerst ihre Bewohner, dann Begleiter, dann alle anderen; draußen Begleiter, Boss, Händler und Seele, nach dem Bedarf des ersten Kampfs und nie mitten in einem. Die Dateien bleiben klein im Vorrat, dekodiert liegen höchstens 1 MiB.

**Pegel:** Alle Dateien liegen auf −18 LUFS, gemessen in den lautesten 250 ms (so lange sammelt das Ohr, darum klingen kurze und lange gleich laut), Spitze unter −1,5 dBTP. Im Spiel −19 LUFS wie zuvor die Sprache; dazu die Stimmung (`WEIGHT`: Trauer −2 dB bis Zorn und Triumph +1 dB), Bosse +2,5 dB, im Kampf alle +2,5 dB. Währenddessen sinken Welt um 4, Musik um 2 dB (`utter` in `ducking.ts`). Der Regler „Stimmen“ gilt für alle Laute.

## Kuschel und Gizmo

Die beiden Kater in der Zuflucht haben ihre eigenen Stimmen: Alle elf Dateien `cat_*` sind echte Aufnahmen des Auftraggebers, für das Spiel freigegeben, nichts davon ist erzeugt. Für die beiden wird auch künftig nichts erzeugt und nichts Fremdes eingesetzt. Die Rohaufnahmen liegen nicht im Repository.

- **Kuschel:** raues „rauuu“ mit gerolltem R (`cat_meow_kuschel_1` bis `_3`), kurzes Brummen, kräftiges Schnurren. `cat_purr_kuschel_small_1` ist eine hellere Fassung desselben Schnurrens für kleine Lautsprecher, die den tiefen Ton nicht wiedergeben.
- **Gizmo:** sehr hohes Miauen (`cat_meow_gizmo_1`, `_2`), ein leises Piepsen (`cat_mew_gizmo_1`, bleibt leise wie in Wirklichkeit), Brummen und ein Schnurren, das **immer leiser** ist als Kuschels.
- **Ablauf:** `src/sim/world/cats.ts` entscheidet, wer wann ruft, antwortet oder schnurrt, und bewegt das Maul dazu (`cry`). `src/audio/cats.ts` spielt es am Ort des Katers ab. Das Schnurren läuft, solange gestreichelt wird, und klingt danach aus.
- **Laden:** erst ab 12 m Nähe, damit der Vorrat klein bleibt. Kommt ein Ruf später als 0,35 s an, entfällt er.
- **Pegel:** stehen als `rel_db` in `tools/audio/listen/welt.json`. Schnitt, Entrauschen und Angleichen macht `python3 tools/audio/kater.py <ordner mit wav>` (braucht numpy und scipy). `tests/audio.cats.test.ts` prüft die Reihenfolge der Lautstärken.

## Neu erzeugen
**Laute:** `tools/audio/laute.json` nennt je Person Stimme mit ID, Regietext (`script`), Verfremdung und Schnittmarken.
1. Den ganzen Regietext in **einem** Auftrag sprechen lassen (`eleven_v4`, Vorgabewerte): `[Regie] Laut. [pause] …`. Das kostet je Person 210 bis 740 Guthaben und hält den Ton gleich. Aus der Regie und aus dem Laut entsteht oft je ein eigener Laut, das sind geschenkte Fassungen. Nur lautmalen, nie Wörter; „Yeah“ und „Yay“ meiden.
2. Als `<raw>.mp3` in einen Ordner legen, Schnittmarken (Anfang in Sekunden, wahlweise `[Anfang, Ende]`) eintragen. Ohne Ende schneidet das Werkzeug an der nächsten Lücke von 0,13 s.
3. `python3 tools/audio/laute.py --roh <ordner> --nur <person>` schneidet, verfremdet, gleicht an, misst (`laute.messwerte.json`).
4. `node tools/audiomanifest.mjs`, `npm test`. Der Test verlangt jede Stimmung jeder Person, keine fremde Datei, Länge, Lautheit, Spitze und sofortigen Einsatz.

Die Rohaufnahmen vom 23.12.2026 liegen nicht im Repository, nur im ElevenLabs-Verlauf des Auftraggebers. Tabu sind dessen eigene geklonte Stimmen.

**Effekte:** Vorgaben (Prompt, Dauer, Varianten) in `tools/audio/effects.json`. Danach Anfang auf höchstens 5 ms kürzen, Ende ausblenden, Hochpass 30–90 Hz, Spitzen unter −1 dB, mono, 96 kbit/s, lückenlos ab `_1` nummerieren. Ein `ab_<Fähigkeit>_<n>.mp3` wird ohne Codeänderung gefunden, braucht aber einen Eintrag in den Listen. Einschläge klingen getrennt (`KIT_FX` in `kits.ts`), der Klang beim Wirken enthält sie nicht. Steht `layers` dabei, ist die Datei aus mehreren Aufnahmen geschichtet, weil das Modell statt einer Folge nur Einzelschläge lieferte. Die Lautstärke im Spiel steht als `rel_db` in der Liste. Tiefe Klänge brauchen Obertöne, iPhone-Lautsprecher geben unter etwa 200 Hz kaum etwas wieder.
Jede Erzeugung kostet Guthaben des Kontos. Regietext kostet je nach Stimme 0,5 bis 1,2 Guthaben je Zeichen, ein Effekt rund 1 bis 2 je Sekunde.

## Stand der Prüfung

Prüfliste und Funde: `docs/befunde/fehler-klang.md`. Werkzeuge: `node tools/audio/abgleich.mjs` (was stumm bleibt), `node e2e/audio.mjs` (Pegel), `node e2e/audio.knoepfe.mjs` (jeder Knopf klingt genau einmal).
Alle Dateien sind gemessen (Pegel, Dauer, Ränder, Format), aber noch von niemandem angehört. Zuerst anhören:
- Filme (`film/*`): Zwei Spracherkenner lesen alle 36 Aufnahmen wortgetreu; „Karhaz“ hören sie als „Kar Harz“, also mit klarem h und zwei Silben (gesprochen aus der Schreibung „Kar-Haaz“; in `k_ashlands_1` ist das Wort um ein Zehntel gedehnt, weil das h sonst verschwand), „Maera“ mit drei Silben (aus „Ma-era“). Wortlaut mit Regie und Stimme stehen in `tools/audio/film.json`, Einsatzzeiten, Geräusche und Musik in `src/film/script.ts` und `src/film/chapters.ts`, die Mischung in `src/audio/film.ts`.
- Kampf: die zehn Gefahrenzeichen `dg_*`, eigener Treffer (`tx_*`, `bd_*`, `mt_*`), `pr_hit`/`pr_gold`, `hurt_*`; danach die Klassen (`gu_*`, `sh_*`, `ar_*`, `so_*`), Bosse und Welt.
- Neue Bossklänge, zuerst die fraglichen: `do_strain_loop_1` (die Klangerkennung hört Hund und Knurren), `do_idle_1`, `hs_strain_loop_1`, `hs_hurt_1/2`, `hs_skid_1`, `seal_appear_1`, `arrow_rain_1`; dann die wichtigsten: `boss_hollow_stag_roar_1`, `at_meteor_fall_1`, `do_wave_loop_1`.
- Laute: jede Person einmal am Stück. Passt der Laut zur Stimmung, klingt keiner wie ein Wort? Zuerst die Bosse und die einander ähnlichsten: Brannoc/Aldric, Reesa/Talla, Händler/Gefallener Wächter.

**Laute, gemessen:** 346 Dateien, 0,31–1,6 s, −18,6 bis −17,7 LUFS (lauteste 250 ms), Spitze höchstens −2,8 dBTP, Einsatz nach höchstens 4 ms. Zwei Spracherkennungen (Parakeet und Whisper auf Deutsch) haben alle Dateien gehört; 40 wortähnliche („Yes“, „What?“, „Show“, „Yeah“, „Wow“) sind danach aus demselben Material neu geschnitten. Parakeet liest seitdem nur noch bei `veyra` Wörter heraus („Hass“, „Hello?“; diese Stimme wird ersetzt). Whisper allein rät bei zehn weiteren noch etwas, meist „Ja!“ für „Ha!“, beim Hirsch „Roar!“. `node e2e/audio.laute.mjs` prüft im Browser: Dialog, Zuruf und Bosswort lösen je genau einen Laut aus.

Außerdem:
- Auf einem echten iPhone: Schleifennaht und Lautstärke der Umgebung, Verzögerung der ersten Treffer, Balance von Stimmen, Musik und Kampf.
