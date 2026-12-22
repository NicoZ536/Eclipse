# Musik

**Herkunft:** Alle Stücke unter `public/audio/music` wurden mit Suno erzeugt und danach geschnitten, für die Schleife überblendet und in der Lautheit angeglichen. Für Nutzung und Weitergabe gelten die Bedingungen des Suno-Kontos, mit dem sie erzeugt wurden.

| Name | Dateien | Schleifen in s | LUFS | MB |
|---|---|---|---|---|
| woods | Bett + Kampf | 24.5–109.6 | −25.0 / −22.2 / −19.0 | 1.76 + 1.76 |
| ashlands | Bett + Kampf | 45.9–137.0 | −25.2 / −22.8 / −20.7 | 2.20 + 2.20 |
| sanctum | Bett + Kampf | 13.9–137.4 | −24.1 / −21.1 / −18.6 | 2.20 + 2.20 |
| citadel | Bett + Kampf | 53.1–134.8 | −23.4 / −20.8 / −19.3 | 2.16 + 2.16 |
| valtheris | Bett + Kampf | 12.0–121.2 | −25.2 / −22.1 / −19.5 | 1.95 + 1.95 |
| boss_hollow_stag | eine | 0.0–27.7 · 28.1–83.3 · 83.7–111.4 | −19.8 / −17.8 / −15.8 | 1.79 |
| boss_fallen_guardian | eine | 0.0–28.7 · 29.1–72.1 · 72.5–101.2 | −19.8 / −17.8 / −15.9 | 1.63 |
| boss_ash_tyrant | eine | 0.0–28.3 · 28.7–71.1 · 71.5–113.8 | −19.7 / −17.8 / −15.9 | 1.83 |
| boss_eclipse_heart | eine | 0.0–27.2 · 27.6–81.6 · 82.0–108.9 | −19.8 / −17.8 / −15.9 | 1.75 |
| boss_drowned_oracle | eine | 0.0–12.2 · 12.6–50.1 · 50.5–74.5 | −19.6 / −17.7 / −15.8 | 1.20 |
| title | eine | 7.5–131.1 | −20.0 | 2.10 |
| hub | eine | 41.7–120.7 | −20.1 | 1.94 |
| victory | eine | keine | −17.5 | 0.34 |
| defeat | eine | keine | −17.3 | 0.37 |

LUFS: bei Gebieten Bett / mit Schlagwerk / mit Blech, bei Bossen je Phase. `boss` springt ein, wenn das Stück eines Bosses fehlt. Dazu Akzente `ak_<Anlass>_<Tonart>` und `ak_boss_*`.

## Wiedergabe
`src/audio/track.ts` hält die Dateien komprimiert im Speicher, dekodiert Abschnitte von 3 s und reiht sie auf den Abtastwert genau aneinander. Grund: `loop` an Audio-Elementen setzt in Safari an der Naht aus, ein ganz dekodiertes Stück belegt rund 50 MB.
- **Gebiete:** `<name>_bett.mp3` und `<name>_kampf.mp3` laufen auf derselben Uhr. In der Kampfschicht liegt links das Schlagwerk, rechts das Blech; beide spielen in der Mitte. Fehlt sie, läuft das Bett allein.
- **Bosse:** ein Abschnitt je Phase, Wechsel genau auf der nächsten Eins.
- **Zustände:** `src/audio/score.ts`. **Pegel:** Ziele in `LOUDNESS` (`music.ts`), die Verstärkung folgt aus der gemessenen Lautheit.

## Neufassung einbauen
Reiner Dateitausch, kein Code:
1. Dateien unter `public/audio/music` ersetzen. Neuer Dateiname, sonst passt eine Datei aus dem Browsercache nicht zur neuen Schleife.
2. In `tools/audio/listen/stuecke.json` Dateien, `schleifen`, `schlaege` und `einsen` eintragen (Abtastwerte bei 48 kHz).
3. `python3 tools/audio/messen.py --nur music/` und `node tools/audiomanifest.mjs`, dann `npx vitest run tests/audio`.

Neufassungen von Heiligtum, Zitadelle, Aschelande, Valtheris und Orakel stehen noch aus.

## Anforderungen an neue Stücke
- MP3 mit 48 kHz, fester Bitrate, **ohne Bitreservoir**, ohne Xing- und ID3-Kopf. Nur so ist jeder Rahmen gleich lang und einzeln dekodierbar; `tests/audio.music.test.ts` prüft das.
  `ffmpeg -i ein.wav -map_metadata -1 -c:a libmp3lame -b:a 128k -reservoir 0 -write_xing 0 -id3v2_version 0 -write_id3v1 0 name.mp3`
- Aufbau: Einleitung, Schleife, danach mindestens 0,2 s Fortsetzung wie nach dem Schleifenanfang. Das Stück ist kurz vor dem Schleifenende schon in den Schleifenanfang übergeblendet. Am Sprung selbst klingen beide Seiten also gleich.
- True Peak höchstens −1,5 dB. Die Lautheit gleicht das Spiel aus; große Unterschiede zwischen Abschnitten bleiben hörbar.
- Bett und Kampfschicht sind auf den Abtastwert gleich lang und beginnen gleichzeitig.
