# Schwierigkeit: Aschelande und Zitadelle

Gemessen am 23.12.2026 auf Fassung 37, Grad Wanderer, allein mit Gefährte. **Nur gemessen, nichts geändert.** Gespielt hat ein Bot, kein Mensch.

## Ergebnis

**Die Gebiete sind nicht zu schwer, man kommt zu früh hinein.** Das nächste Gebiet öffnet sich sofort mit dem Sieg über den Boss davor. Dadurch steht man mit Level 9 in den Aschelanden (empfohlen 16) und mit Level 12 in der Zitadelle (empfohlen 21). Dort verliert der Bot die meisten Läufe, der Schattenläufer alle 48. Auf dem empfohlenen Level gewinnen alle Klassen fast immer.

Das Ziel „ein bis zwei Anläufe“ ist für alle Klassen ab **Level 12 in den Aschelanden** und **Level 16 in der Zitadelle** erreicht.

## Messung

Die Helden entstehen wie im Spiel (`tests/meta.tempo.ts`): echte Beutewürfe, Attribute, Talente, Schmiede, Gebäude und Heiligtum, verwaltet von einem vernünftigen Spieler. Dann spielt der Laufbot ganze Expeditionen auf echten Karten und betritt jeden Raum. Je Feld 6 Helden auf 4 Karten, zusammen 1.344 Läufe. Zwei Zwischenstufen (Aschelande ab 11, Zitadelle ab 14) weichen kaum von der Nachbarzeile ab und fehlen in den Tabellen.

Jedes Feld: **Siege von 24 · Aussicht, in zwei Anläufen zu gewinnen · Minuten bis zum Sieg (Mitte)**

### Aschelande (empfohlen Level 16)

| Held | Wächter | Arkanist | Seelenrufer | Schattenläufer |
|---|---:|---:|---:|---:|
| gleich nach der Öffnung, Level 9 | 8 · 50 % · 16.4 | 14 · 69 % · 10.5 | 10 · 63 % · 12.1 | 0 · 0 % · – |
| Level 10 bis 12 | 24 · 100 % · 11.7 | 19 · 89 % · 9.7 | 17 · 80 % · 10.4 | 8 · 50 % · 9.0 |
| ab Level 12 | 24 · 100 % · 11.8 | 24 · 100 % · 9.5 | 21 · 97 % · 10.4 | 17 · 86 % · 8.2 |
| ab Level 14 | 24 · 100 % · 10.5 | 24 · 100 % · 8.8 | 24 · 100 % · 9.2 | 19 · 93 % · 8.3 |
| Gebietslevel 16 | 24 · 100 % · 9.0 | 24 · 100 % · 8.0 | 24 · 100 % · 8.0 | 24 · 100 % · 6.8 |
| Gebietslevel 16, Tempo der Kapitel | 24 · 100 % · 8.6 | 24 · 100 % · 8.1 | 23 · 99 % · 7.9 | 23 · 99 % · 6.5 |

### Zitadelle (empfohlen Level 21)

| Held | Wächter | Arkanist | Seelenrufer | Schattenläufer |
|---|---:|---:|---:|---:|
| gleich nach der Öffnung, Level 12 | 17 · 86 % · 16.6 | 5 · 32 % · 13.8 | 15 · 82 % · 14.2 | 0 · 0 % · – |
| ab Level 13, meist 14 | 20 · 94 % · 14.7 | 11 · 70 % · 12.0 | 19 · 91 % · 11.6 | 6 · 31 % · 10.7 |
| ab Level 16 | 23 · 99 % · 11.5 | 21 · 97 % · 11.1 | 23 · 99 % · 9.9 | 18 · 90 % · 9.5 |
| ab Level 18 | 23 · 99 % · 11.1 | 24 · 100 % · 10.0 | 23 · 99 % · 9.1 | 21 · 97 % · 8.3 |
| Gebietslevel 21 | 24 · 100 % · 9.8 | 24 · 100 % · 8.7 | 24 · 100 % · 7.8 | 23 · 99 % · 7.1 |
| Gebietslevel 21, Tempo der Kapitel | 24 · 100 % · 8.5 | 24 · 100 % · 8.1 | 24 · 100 % · 7.7 | 24 · 100 % · 6.6 |

Minuten sind Botminuten ohne Pausen. Ein Mensch braucht nach `docs/FORTSCHRITT.md` geschätzt das Anderthalbfache oder mehr.

## Woran die Helden sterben

| | Aschelande, Level 9 (64 Niederlagen) | Zitadelle, Level 12 (59 Niederlagen) |
|---|---|---|
| letzter Treffer | Aschenschamane 18, Dornenbestie 16, Verfluchter Ritter 11, Glutteufel 11, Karhaz 7 | Eclipse-Akolyth 35, Verfluchter Ritter 15, Herz der Eclipse 4, Koloss 3, Seelenfresser 2 |
| meister Schaden im Lauf | Dornenbestie 22, Aschenschamane 19, Glutteufel 11 | Eclipse-Akolyth 46, Verfluchter Ritter 10 |
| Ort | Kampfräume 31, Siegelräume 24, Boss 6 | Siegelräume 29, Kampfräume 22, Boss 4 |

- Fast immer waren **alle Tränke verbraucht** (120 von 123 Niederlagen).
- Der **Boss ist selten das Problem**: Gestorben wird davor, in den Wellen.
- In der Zitadelle fällt eine Gegnerart heraus: Der **Eclipse-Akolyth** macht in drei von vier verlorenen Läufen den meisten Schaden.
- Der **Schattenläufer** bleibt am anfälligsten. Seine Verstärkung (mehr Leben, 4 % Lebensraub) steckt im Tempo der Kapitel und ist heute nicht aktiv.

## Nebenbefund: ein Kampf ohne Ende

Startwert 4037, Aschelande, Wächter Level 9: Ein Koloss mit dem Merkmal „Blutdurstig“ heilt sich je Treffer um 4,5 % seines Lebens, höchstens einmal je Sekunde. Bei 41.402 Leben sind das 1.863 in der Sekunde, mehr, als ein Held auf diesem Level anrichtet. Er stand über 20 Minuten bei fast vollem Leben, der Raum blieb verschlossen, es blieb nur der Abbruch. Dasselbe Zeitlimit trat noch dreimal auf (Startwert 6111 einmal, 2111 zweimal); die Ursache dort ist nicht einzeln untersucht. **Behoben:** Alle vier Fälle enden nach der Begrenzung der Heilung.

## Vorschlag, nach Wirkung geordnet

1. **Öffnung an ein Level binden**, solange die Kapitel nicht aktiv sind: Aschelande ab 12, Zitadelle ab 16. Den Mechanismus gibt es schon (`regionFrom` in `src/data/pace.ts`, heute leer). Damit hat jede Klasse mindestens 86 % Aussicht in zwei Anläufen. Bereits Offenes bleibt offen. Mit den Kapiteln erledigt sich das Problem, denn dort kommt man auf Gebietslevel an. Die dort vorgesehenen Werte 9 und 12 wären ohne Kapitel zu niedrig: Sie entsprechen genau der heutigen Ankunft.
2. **„Blutdurstig“ bei großen Gegnern deckeln**, etwa auf einen Anteil des angerichteten Schadens statt des eigenen Lebens. So kann kein Kampf mehr unendlich dauern. **Umgesetzt am 23.12.2026** (Raub höchstens in Höhe des Treffers, dazu ein endlicher Heilvorrat je Gegner); alle vier Fälle enden jetzt, siehe `durchspielen-kapitel.md`.
3. **Verstärkung des Schattenläufers schon jetzt einschalten.** Allein löst sie das Problem nicht, siehe `docs/FORTSCHRITT.md`.
4. Erst danach, falls nötig, den Eclipse-Akolythen ansehen. Ab Level 16 ist er kein Hindernis mehr.

Vorschlag 2 ist umgesetzt, 1 und 3 entfallen, weil die Kapitel kommen.

## Grenzen der Messung

- Ein Bot weicht zuverlässig aus, spielt aber ohne Plan. Ob ein Mensch besser oder schlechter abschneidet, ist nicht gemessen.
- Die beiden mittleren Stufen je Gebiet meinen „mindestens dieses Level“. Weil Level schubweise kommen, liegen Helden oft ein bis zwei darüber.
- Helden auf Gebietslevel haben ältere Gebiete mehrfach wiederholt und tragen gute Ausrüstung. Wer mit gleichem Level, aber ohne Talente, Schmiede und Heiligtum kommt, verliert weiterhin: So fiel der Bot in der Durchspielprüfung 34 auf Level 18 und 23.
- Nachmessen: `node e2e/schwierigkeit.mjs ziel.jsonl`, dann `--tabelle ziel.jsonl`.
