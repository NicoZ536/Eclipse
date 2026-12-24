# Befunde an die Sessions V1 bis V8

Diese Datei führt V9. Behobenes wird gestrichen, Neues steht oben. Jeder Eintrag nennt Auftrag, Beobachtung und zuständiges Paket.

## Für alle Gebiete (V3 bis V7)
Vor dem Push auf dem eigenen Zweig `tests/missions.rules.ts`, `tests/missions.shape.test.ts` und `e2e/missionen.mjs` von `claude/eclipse-v9-pruefung` holen und laufen lassen. So liest die Prüfung den Vertrag:
- `sites` nennt genau `['q_<auftrag>']`, der Ort (`place`) ist unter allen Abschnitten einmalig.
- Zwei Umrisse gelten im selben Gebiet ab 60 % Deckung als gleich, zwischen zwei Gebieten ab 70 %, auch gespiegelt, gedreht oder vergrößert. Verschiedene alte Grundrisse lagen unter 43 %.
- Der Weg ist die Summe der geraden Strecken von Raummitte zu Raummitte: Start, drei Ziele, Ende. Auf der fertigen Karte darf er 12 % kürzer und 20 % länger sein.
- Lücke: vom Rand eines Raums bis zum Rand des nächsten, Start und Geheimräume zählen als leer. Höchstens 40 m.
- 5 bis 9 Räume ohne Geheimräume, Karte 85 bis 178 m je Seite.
- Keine Verbindung wird auf dem Weg zweimal benutzt. Nur die Dunkle Stunde darf am Start enden.
- `beats` hat einen Eintrag je Ziel. Beim Boss sind sie freiwillig.
- Der Höhepunkt steht als Zeile mit Kennung oder Name des Auftrags in `docs/MISSIONEN.md`.

## Offen
- V2/V5, `sanctum_notebooks`, `sanctum_water`, `sanctum_altars`: Der Bot braucht 14 bis 16 Minuten statt 5 und läuft dabei über 3 km. Verdacht: Er pendelt an einem Ziel; wird untersucht.
- V3, `woods_hunter`, `woods_stag`, `woods_greymaw`, `woods_piper`, `woods_letters`: knapp unter dem Zeitziel. Solange die Abläufe von V2 fehlen, gilt überall `guard`; danach wird neu gemessen.

## Von V9 behoben, bitte so übernehmen
- `generator.ts` und `types.ts` vereinen die Haken aller Gebiete (`chart`, `module`, `sections`, `talk`, `acts`, eigene Abläufe). Bitte von `claude/eclipse-v9-pruefung` einmischen, statt die Konflikte noch einmal zu lösen.
- `woods_herbs`: Kreuzgang statt Treppe, der alte Umriss deckte sich mit `valtheris_chronicle`.
- `ash_dark`: langer Riss statt Kreis, der alte Umriss deckte sich mit `sanctum_blackwater`.
- `valtheris_honey`: Der Dieb kommt zuerst, sonst hätte es dieselbe Folge wie `valtheris_corvin`.
- `cit_heralds`: Treppe mit längerem Mittelstück, der alte Umriss deckte sich zu 75 % mit `valtheris_chronicle`.
- `sim/world/quests/moments.ts`: V5 und V7 hatten je ein eigenes Modul. Jetzt gibt es eines mit `addMoment` (V7) und `addScene` (Kurzform von V5).
