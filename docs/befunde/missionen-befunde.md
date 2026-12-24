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
- V8: `tests/world.colliders.test.ts` fällt mit dem Zwischenstand durch: `sacks` in der Zuflucht steht 0,5 m vor seinem Bild, dazu unsichtbare Ränder bei `woods/8016` (65,5/155) und `ashlands/14` (146,5/147). `tests/stages.carry.test.ts` (sanctum): Ein Fundstück vom Jagdbrett liegt nach dem Umzug 1 m weiter.
- Alle: Zusammengeführt wird auf `claude/eclipse-v9-pruefung`. Bitte diesen Zweig einmischen, statt V1 bis V8 einzeln; dieselben Konflikte sind dort schon gelöst.

## Von V9 behoben, bitte so übernehmen
- `generator.ts` und `types.ts` vereinen die Haken aller Gebiete (`chart`, `module`, `sections`, `talk`, `acts`, eigene Abläufe). Bitte von `claude/eclipse-v9-pruefung` einmischen, statt die Konflikte noch einmal zu lösen.
- `woods_herbs`: Kreuzgang statt Treppe, der alte Umriss deckte sich mit `valtheris_chronicle`.
- `ash_dark`: langer Riss statt Kreis, der alte Umriss deckte sich mit `sanctum_blackwater`.
- `valtheris_honey`: Der Dieb kommt zuerst, sonst hätte es dieselbe Folge wie `valtheris_corvin`.
- `cit_heralds`: Treppe mit längerem Mittelstück, der alte Umriss deckte sich zu 75 % mit `valtheris_chronicle`.
- `sim/world/quests/moments.ts`: V5 und V7 hatten je ein eigenes Modul. Jetzt gibt es eines mit `addMoment` (V7) und `addScene` (Kurzform von V5).
- Abläufe `nest`: Die Obergrenze zählte nur Gegner im Raum. Wer zurückwich, bekam endlos Nachschub (bis 25 Gegner, acht Minuten). Jetzt zählen alle lebenden Gerufenen.
- Angaben (`acts`) gelten nur für den Ablauf, für den sie geschrieben sind.
- Rückwege in frühere Gebiete kommen je Kapitel nur einmal. Mit 20 freien Aufträgen je Kapitel sieht man beim Durchspielen fast keine Karte zweimal.
