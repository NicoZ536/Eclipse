# Anzeige im Spiel: feste Plätze, eine Schlange, nichts übereinander

Stand: Zweig `claude/eclipse-q-stationen` mit eingemischter Fassung 43 (alle Etappen bleiben ausgeschaltet, `RELEASED = 0`).
Bilder: `anzeige-hoch.jpg`, `anzeige-quer.jpg`, `anzeige-gross.jpg`, `anzeige-abrechnung.jpg`, jeweils vorher und nachher.

## Die vier Mängel

| Mangel | Ursache | Jetzt |
|---|---|---|
| Funde, Gebietstitel und Meldungen überdecken sich | Titel, Meldungen und Aufstieg hatten je eine eigene Stelle, Meldungen stapelten sich nach unten in die Funde | eine gemeinsame Schlange, es steht immer nur eine Ansage da |
| Quer verdeckt der Chat-Knopf die Funde | der Knopf lag in der Spalte der Gruppe und Funde | quer rechts oben unter den Fenstertasten, neben der Karte; hochkant bleibt er links unter den Funden, die ihm ausweichen |
| Längere Meldungen verschwinden zu früh | kurze, fast feste Dauer; neue Meldungen verdrängten alte | Dauer nach Textlänge, siehe unten; Wichtiges wartet, bis es an der Reihe ist |
| „Erfahrung“ rutscht in der Abrechnung allein in eine zweite Zeile | die Werte brachen nach Breite um | hochkant feste Spalten: vier Werte in einer Zeile, fünf als drei und zwei |

## Wer wo steht

| Anzeige | Telefon quer | Telefon hochkant | Tablet und PC |
|---|---|---|---|
| Leben, Gruppe | links oben | links oben | links oben (PC: Leben unten in der Mitte) |
| Boss, Auftrag | oben Mitte | unter Gruppe und Tasten | oben Mitte |
| Ansagen und Meldungen | Mitte, unter der Bossleiste | unter der Bossleiste | Mitte, unter der Bossleiste |
| große Titel (Gebiet, Boss besiegt, Phase) | Bildmitte oben, Funde und Chat treten solange zurück | ebenso | Bildmitte oben |
| Funde | links unter der Gruppe, höchstens 3 | links unter den Ansagen, höchstens 3 | PC links unten, Tablet unter der Gruppe, höchstens 5 |
| Chat | zwischen Joystick und Tasten, höchstens 2 | über den Tasten, höchstens 1 | links |
| Chat-Knopf | unter den Fenstertasten | links unter den Funden | links |

Der Platz der Ansagen wird gemessen und nicht geraten: so breit wie der freie Raum zwischen Gruppe, Karte und Tasten. Reicht er mit großer Schrift am kleinen Telefon nicht, wird nur diese eine Meldung kleiner. Große Titel weichen quer erst zur Seite und werden dann kleiner; kommt eine Leiste oder ein Gefährte dazu, während ein Titel steht, rückt er nach. Für Linkshänder stehen Gruppe und Funde quer unter der Karte, jetzt unterhalb des Chat-Knopfs.

## Regeln der Schlange (`src/ui/hud/herald.ts`)

1. Fünf Ränge: Beiwerk (Raumname), gut zu wissen, wichtig (Warnung), großer Augenblick (Aufstieg, Gebiet), Boss. Höheres kommt zuerst.
2. Boss und Aufstieg unterbrechen eine Meldung. Konnte man sie noch nicht zu Ende lesen, kommt sie danach noch einmal ganz.
3. Dauer: 1,1 s plus 75 ms je Zeichen, im Kampf ein Fünftel länger, mindestens 2,6 s, höchstens 11 s. Wartet schon die nächste, reichen 0,8 s plus 60 ms je Zeichen.
4. Raumnamen veralten nach 1,5 s, gut zu Wissendes nach 40 s, Warnungen, Aufstieg und Boss nie.
5. Die Uhr steht, solange man die Ansage nicht sehen kann: hinter einem Fenster, am Boden liegend, während des Bossauftritts.
6. Dieselbe Meldung kommt nicht doppelt.
7. Funde und Chat haben am Telefon eigene kleine Schlangen. Passt ein einzelner Rohstoff nicht mehr hin, entfällt nur seine Zeile, nicht der Rohstoff.

## Dauerhafte Prüfung

`node e2e/anzeige.mjs [größen] [bilderordner]` stellt den schlimmsten Fall nach: zu viert im Kampf, Bossansage, Phasenwechsel, fünf Funde, Aufstieg, mehrere Meldungen und Chat zugleich. Der Prüflauf misst laufend, ob sich zwei Anzeigen überdecken oder etwas auf Joystick, Tasten, Leben, Bossleiste, Karte liegt, ob jede Meldung lang genug stand und ob Aufstieg und Phasenwechsel wirklich erschienen. Überlappungen, die nur in ein oder zwei Messungen auftauchen (Überblendungen), zählen nicht.

Gemessen wird in Spielzeit, denn auf langsamen Rechnern läuft das Spiel langsamer als die Wanduhr; `BREMSE=6` stellt so einen Rechner nach. Geprüft wird auch der Ortsname, während Gefährten dazukommen. Genau das fand der erste Lauf auf CI: Der Titel blieb auf den Namen der Gruppe stehen.

Er läuft auf CI als eigener Auftrag `anzeige` für alle Größen und für Linkshänder. Dazu kommen `tests/ui.herald.test.ts` (Reihenfolge, Dauer, Platz) und die Szenen `rushBill` und `rushBillFive` für die Abrechnung.

| Größe | vorher | nachher | nachher, Schrift 1,3 |
|---|---|---|---|
| 852 × 393 | Fehler | frei | frei |
| 393 × 852 | Fehler | frei | frei |
| 667 × 375 | Fehler | frei | frei |
| Tablet hochkant | Fehler | frei | frei |
| PC | Fehler | frei | frei |
| Linkshänder, 852 × 393, 667 × 375, 393 × 852 | nicht gemessen | frei | frei |

Mit großer Schrift gab es auch vorher in jeder Größe Fehler. Alle Tests nach dem Einmischen von Fassung 43: 7261 bestanden, 6 übersprungen.

## Was offen ist

- Geprüft wurde in Chromium mit nachgestellten Größen, nicht auf echten Telefonen und nicht in Safari. Das Tablet wurde nur hochkant geprüft.
- Die Spielwelt wird beim Messen nicht gezeichnet, darum ist der Hintergrund der Bilder schwarz.
- Lange Chatnachrichten werden am Telefon nach zwei oder drei Zeilen gekürzt; ganz stehen sie im Chatfenster.
- Drei ältere Bildszenen (`hudHint`, `hudThirdLost`, `hudReviveHint`) schlagen fehl. Sie taten das schon vor diesem Umbau, laufen nicht auf CI und wurden nicht angefasst. `hudTip` ist eine reine Mausszene.
- Beim Einmischen von Fassung 42 kam ein Fehler ans Licht und ist behoben: Die Kurbel der Wüstenstatue konnte in den Schatten der Statue selbst zielen.
- Der Tontest `audio` misst die Begrenzung auf 25 Töne je Sekunde mit festem Startwert 1. Bei 3 von 12 Startwerten lag die Spitze kurz bei 25,5, im Mittel bei 23,5.
