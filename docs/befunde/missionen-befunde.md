# Befunde an die Sessions V1 bis V8

Diese Datei führt V9. Behobenes wird gestrichen, Neues steht oben. Jeder Eintrag nennt Auftrag, Beobachtung und zuständiges Paket.

## Für alle Gebiete (V3 bis V7)
Vor dem Push auf dem eigenen Zweig `tests/missions.rules.ts`, `tests/missions.shape.test.ts` und `e2e/missionen.mjs` von `claude/eclipse-v9-pruefung` holen und laufen lassen. So liest die Prüfung den Vertrag:
- `sites` nennt genau `['q_<auftrag>']`, der Ort (`place`) ist unter allen Abschnitten einmalig.
- Zwei Umrisse gelten ab 60 % Deckung als gleich, auch gespiegelt, gedreht oder vergrößert. Verschiedene alte Grundrisse lagen unter 43 %.
- Der Weg ist die Summe der geraden Strecken von Raummitte zu Raummitte: Start, drei Ziele, Ende. Auf der fertigen Karte darf er 12 % kürzer und 20 % länger sein.
- Lücke: vom Rand eines Raums bis zum Rand des nächsten, Start und Geheimräume zählen als leer. Höchstens 40 m.
- 5 bis 9 Räume ohne Geheimräume, Karte 85 bis 178 m je Seite.
- Keine Verbindung wird auf dem Weg zweimal benutzt. Nur die Dunkle Stunde darf am Start enden.
- `beats` hat einen Eintrag je Ziel. Beim Boss sind sie freiwillig.
- Der Höhepunkt steht als Zeile mit Kennung oder Name des Auftrags in `docs/MISSIONEN.md`.

## Offen
