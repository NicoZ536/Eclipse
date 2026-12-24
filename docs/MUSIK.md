# Musik

**Herkunft:** Alle Stücke unter `public/audio/music` wurden mit Suno erzeugt und danach geschnitten, für die Schleife überblendet und in der Lautheit angeglichen. Für Nutzung und Weitergabe gelten die Bedingungen des Suno-Kontos, mit dem sie erzeugt wurden.

| Name | Dateien | Schleifen in s | LUFS | MB |
|---|---|---|---|---|
| woods | Bett + Kampf | 24.5–109.6 | −25.0 / −22.2 / −19.0 | 1.76 + 1.76 |
| ashlands | Bett + Kampf | 0.2–114.4 | −25.4 / −21.7 / −19.0 | 1.84 + 1.84 |
| sanctum | Bett + Kampf | 0.2–116.8 | −25.5 / −21.3 / −19.2 | 1.87 + 1.87 |
| citadel | Bett + Kampf | 20.6–101.1 | −25.2 / −21.3 / −19.1 | 1.62 + 1.62 |
| valtheris | Bett + Kampf | 0.2–113.9 | −25.4 / −21.6 / −18.9 | 1.83 + 1.83 |
| boss_hollow_stag | eine | 0.0–27.7 · 28.1–83.3 · 83.7–111.4 | −19.8 / −17.8 / −15.8 | 1.79 |
| boss_fallen_guardian | eine | 0.0–28.7 · 29.1–72.1 · 72.5–101.2 | −19.8 / −17.8 / −15.9 | 1.63 |
| boss_ash_tyrant | eine | 0.0–28.3 · 28.7–71.1 · 71.5–113.8 | −19.7 / −17.8 / −15.9 | 1.83 |
| boss_eclipse_heart | eine | 0.0–27.2 · 27.6–81.6 · 82.0–108.9 | −19.8 / −17.8 / −15.9 | 1.75 |
| boss_drowned_oracle | eine | 0.0–25.7 · 26.1–70.9 · 71.3–109.7 | −20.0 / −18.2 / −16.3 | 1.76 |
| title | eine | 7.5–131.1 | −20.0 | 2.10 |
| hub | eine | 41.7–120.7 | −20.1 | 1.94 |
| victory | eine | keine | −17.5 | 0.34 |
| defeat | eine | keine | −17.3 | 0.37 |

LUFS: bei Gebieten Bett / mit Schlagwerk / mit Blech, bei Bossen je Phase. `boss` springt ein, wenn das Stück eines Bosses fehlt. Dazu Akzente `ak_<Anlass>_<Tonart>` und `ak_boss_*`.

| Tonart | Gebiete, Bosse | Akzente |
|---|---|---|
| e | Wälder | alle zwölf |
| d | Zitadelle (große Terz), Basis, Hirsch, Herz | alle zwölf; Geräumt und Aufstieg mit Fis wie die Zitadelle, Siegel ohne Terz |
| f | Aschelande, Tyrann | alle zwölf |
| g | Heiligtum, Valtheris (beide Moll) | elf, dazu je Gebiet ein Puls im eigenen Tempo: `ak_puls_sanctum`, `ak_puls_valtheris` |
| c | Wächter, Orakel | nur was im Bosskampf vorkommt: Gefallen, Aufgerichtet, Aufstieg, Segen |

Zuordnung im Code: `KEY`, `BOSS_KEY` und `pulseOf` in `src/audio/music.ts`, Grundtöne in `ROOT` (`tuning.ts`).

## Wiedergabe
`src/audio/track.ts` hält die Dateien komprimiert im Speicher, dekodiert Abschnitte von 3 s und reiht sie auf den Abtastwert genau aneinander. Grund: `loop` an Audio-Elementen setzt in Safari an der Naht aus, ein ganz dekodiertes Stück belegt rund 50 MB.
- **Gebiete:** `<name>_bett.mp3` und `<name>_kampf.mp3` laufen auf derselben Uhr. In der Kampfschicht liegt links das Schlagwerk, rechts das Blech; beide spielen in der Mitte. Fehlt sie, läuft das Bett allein.
- **Bosse:** ein Abschnitt je Phase, Wechsel genau auf der nächsten Eins.
- **Aufträge:** `questMood` in `src/audio/senses.ts` gibt die Stimmung vor (Geleit ruhig, Halten drängend, Dunkle Stunde nur Grundton, Last Spannung), `led` in `score.ts` setzt sie um. Gejagte ohne eigenes Stück bekommen die Kampfmusik des Gebiets mit Blech.
- **Zustände:** `src/audio/score.ts`. **Pegel:** Ziele in `LOUDNESS` (`music.ts`), die Verstärkung folgt aus der gemessenen Lautheit.

## Neufassung einbauen
Bleibt die Tonart, ist es ein reiner Dateitausch ohne Code:
1. `python3 tools/audio/uebernehmen.py <Werkstatt> --musik <Satz>` kopiert die Dateien und trägt Schleifen, Schläge, Einsen und Akzente ein. Von Hand: Dateien unter `public/audio/music` ersetzen, in `tools/audio/listen/stuecke.json` Dateien, `schleifen`, `schlaege` und `einsen` eintragen (Abtastwerte bei 48 kHz). Der eigene Server lässt Musik bei jedem Abruf nachprüfen; wo ein Browser ungefragt aus dem Zwischenspeicher liest, braucht die Datei einen neuen Namen, sonst passt sie nicht zur neuen Schleife.
2. `python3 tools/audio/messen.py --nur music/` misst auch die Schichten der Gebiete, danach `node tools/audiomanifest.mjs`, `npx vitest run tests/audio` und `node e2e/audio.mjs musik töne speicher`.
3. Andere Tonart: `KEY` und bei Bedarf `pulseOf` ändern, Akzente der neuen Tonart ablegen, unbenutzte löschen (`tests/audio.files.test.ts` nennt sie).

Neu gefasst seit Dezember 2026: Heiligtum, Zitadelle, Aschelande, Valtheris, Orakel. Gemessen: Der Schlag läuft über alle sieben Nähte (Abweichung höchstens 1,2 %), hinter dem Schleifenende steht dasselbe Signal wie am Anfang (Rest −21 dB oder weniger).

## Anforderungen an neue Stücke
- MP3 mit 48 kHz, fester Bitrate, **ohne Bitreservoir**, ohne Xing- und ID3-Kopf. Nur so ist jeder Rahmen gleich lang und einzeln dekodierbar; `tests/audio.music.test.ts` prüft das.
  `ffmpeg -i ein.wav -map_metadata -1 -c:a libmp3lame -b:a 128k -reservoir 0 -write_xing 0 -id3v2_version 0 -write_id3v1 0 name.mp3`
- Aufbau: Einleitung, Schleife, danach mindestens 0,2 s Fortsetzung wie nach dem Schleifenanfang. Das Stück ist kurz vor dem Schleifenende schon in den Schleifenanfang übergeblendet. Am Sprung selbst klingen beide Seiten also gleich.
- True Peak höchstens −1,5 dB. Die Lautheit gleicht das Spiel aus; große Unterschiede zwischen Abschnitten bleiben hörbar.
- Bett und Kampfschicht sind auf den Abtastwert gleich lang und beginnen gleichzeitig.
