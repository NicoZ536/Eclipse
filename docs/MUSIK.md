# Musik

**Herkunft:** Alle Stücke unter `public/audio/music` wurden mit Suno erzeugt und danach geschnitten, für die Schleife überblendet und in der Lautheit angeglichen. Für Nutzung und Weitergabe gelten die Bedingungen des Suno-Kontos, mit dem sie erzeugt wurden.

| Name | Länge | Schleife in der Datei | LUFS | Größe |
|---|---|---|---|---|
| title | 131.6 s | 7.529 – 131.123 s (123.6 s) | -20.0 | 2.11 MB |
| hub | 121.2 s | 41.700 – 120.716 s (79.0 s) | -20.0 | 1.94 MB |
| woods | 110.1 s | 24.513 – 109.569 s (85.1 s) | -20.0 | 1.76 MB |
| valtheris | 122.5 s | 11.979 – 122.025 s (110.0 s) | -20.0 | 1.96 MB |
| sanctum | 137.9 s | 13.939 – 137.362 s (123.4 s) | -20.0 | 2.21 MB |
| ashlands | 137.5 s | 45.931 – 136.956 s (91.0 s) | -20.0 | 2.20 MB |
| citadel | 135.3 s | 53.097 – 134.763 s (81.7 s) | -20.0 | 2.16 MB |
| boss_hollow_stag | 138.7 s | 27.702 – 138.235 s (110.5 s) | -17.5 | 2.22 MB |
| boss_fallen_guardian | 129.7 s | 43.267 – 129.230 s (86.0 s) | -17.4 | 2.08 MB |
| boss_drowned_oracle | 133.5 s | 7.107 – 133.006 s (125.9 s) | -17.5 | 2.14 MB |
| boss_ash_tyrant | 140.4 s | 14.614 – 139.913 s (125.3 s) | -17.5 | 2.25 MB |
| boss_eclipse_heart | 122.6 s | 29.329 – 122.132 s (92.8 s) | -17.5 | 1.96 MB |
| victory | 21.1 s | keine | -17.5 | 0.34 MB |
| defeat | 23.3 s | keine | -17.5 | 0.37 MB |

`boss` ist im Verzeichnis ein Verweis auf `boss_fallen_guardian` und springt ein, wenn das Stück eines Bosses fehlt.

## Wiedergabe
`src/audio/track.ts` hält die Datei komprimiert im Speicher, dekodiert Abschnitte von 8 s und reiht sie auf den Abtastwert genau aneinander. Grund: `loop` an Audio-Elementen setzt in Safari an der Naht aus, ein ganz dekodiertes Stück belegt rund 50 MB. Höchstens drei Abschnitte je Stück liegen dekodiert vor (rund 9 MB), dazu die Datei selbst.

## Anforderungen an neue Stücke
- MP3 mit 48 kHz, fester Bitrate, **ohne Bitreservoir**, ohne Xing- und ID3-Kopf. Nur so ist jeder Rahmen gleich lang und einzeln dekodierbar; `tests/audio.music.test.ts` prüft das.
  `ffmpeg -i ein.wav -map_metadata -1 -c:a libmp3lame -b:a 128k -reservoir 0 -write_xing 0 -id3v2_version 0 -write_id3v1 0 name.mp3`
- Aufbau: Einleitung, Schleife, danach mindestens 0,2 s Fortsetzung wie nach dem Schleifenanfang. Das Stück ist kurz vor dem Schleifenende schon in den Schleifenanfang übergeblendet. Am Sprung selbst klingen beide Seiten also gleich.
- Lautheit: Titel, Zuflucht und Regionen -20 LUFS, Bosse, Sieg und Niederlage -17,5 LUFS, True Peak höchstens -1,5 dB.
- Eintrag in `LOOPS` (`src/audio/music.ts`) mit Schleife in Abtastwerten, `null` ohne Schleife.
- Geänderte Stücke unter neuem Dateinamen ablegen, sonst passt eine Datei aus dem Browsercache nicht zur neuen Schleife.
