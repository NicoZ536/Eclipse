# Kampfräume, PC-Steuerung und alle Filme (Paket Q10)

@OFFEN@

Zweig `claude/fehlersuche-q10`, Ausgangsstand Fassung 104. Auf echten Geräten ist nichts geprüft: Alle Bilder stammen aus Chromium mit Software-Grafik, wo nicht anders genannt.

## Werkzeug

`node e2e/kampfraum.mjs <ordner> arten:<gebiet>` nimmt jeden Gegner im echten Spiel samt Anzeige auf: auftauchen, laufen, jede Fähigkeit in fünf Augenblicken, getroffen, betäubt, gefroren, brennend, sterben. `raum:<gebiet>` zeigt einen ganzen Kampf vom Schließen bis zum Öffnen der Tore.

## Funde und Korrekturen

| Nr. | Was zu sehen war | Ursache | Korrektur | Nachweis | Commit |
|---|---|---|---|---|---|
| 1 | „Pfeilregen“ (Ruinenschütze), „Schuss ins Vordach“ (Zinnenwache), „Öl werfen“ (Ölträger), „Heißes Wachs“ (Kerzenlöscher), „Fangeisen“ (Rabenjäger): Der Schütze schoss oder warf, aber nichts verließ Bogen oder Hand. Eine Sekunde später fiel es am Ziel vom Himmel | Diese Fähigkeiten legen nur eine Fläche ans Ziel, das Geschoss dazwischen fehlte | Flugbahnen aus der Hand oder Waffe bis zur Fläche (`fx/projectiles.ts`), Pfeile mit der Spitze voran | `tests/render.wurf.test.ts` prüft jeden Schuss und Wurf aller Gegner | 5859438 |
| 2 | Felswurf des Kolosses: Der Brocken entstand hinter seinem Kopf | fester Startpunkt in der Mitte der Figur | Er liegt beim Ausholen in der Hand und fliegt von dort; ebenso beim Balkenträger | Bild | folgt |
