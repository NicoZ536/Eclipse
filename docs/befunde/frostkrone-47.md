# Frostkrone für Fassung 47: Missionsumbau

Zweig `claude/eclipse-j-inhalte`, Grundlage Fassung 46 (1cf10a1a). Alle 473 Karten sind im Browser und im Dienst gleich (`e2e/karten-gleich.mjs`). Zwischenstand: Die vier Schritte der Geschichte vor dem Schlitten und die beiden Aufträge in Wäldern und Aschelanden (V7) fehlen noch und laufen bis dahin auf den alten Ausschnitten.

## Fertig
| Teil | von |
|---|---|
| Gerüst mit einem eigenen Abschnitt je Auftrag, „Der Schlitten kommt an“, „Suppe bergauf“, Edda | J |
| acht freie Aufträge und der Wunsch | V6, siehe `missionen-w6.md` |

## Gemessen
Vier Helden haben alle Kapitel vom ersten Lauf an gespielt (`tests/quests.career.ts`, Startwert 2) und kamen mit dem, was sie unterwegs fanden, in die Frostkrone.

| | Läufe im Kapitel | verloren | Level |
|---|---|---|---|
| Wächter | 17 | 0 | 25 → 26 |
| Arkanist | 19 | 2 | 25 → 26 |
| Schattenklinge | 18 | 1 (Hänger, behoben) | 24 → 25 |
| Seelenruferin | 17 | 0 | 25 → 25 |

Zeiten in Minuten eines Menschen, alle vier Klassen:

| Auftrag | Zeit | Ziel |
|---|---|---|
| Suppe bergauf, 16 Läufe | 6,8 bis 9,3 | 6 bis 9 |
| Der Schlitten kommt an, 4 Läufe | 8,3 bis 10,5 | 8 bis 12 |
| Edda, 16 Läufe | 5,4 bis 9,4, im Schnitt 6,9 | 8 bis 12 |

Edda war mit gefundener Ausrüstung nach 5 bis 6 Minuten vorbei. Sie hat jetzt 21.000 statt 13.600 Leben und liegt damit im unteren Bereich der Bosse der Kapitel 1 bis 4 (6 bis 11), noch unter dem Ziel. Mehr geht nicht, ohne dass der Kampf mit schwacher Ausrüstung die Grenze von 330 s in `tests/ai.boss.frost.test.ts` reißt. In den 16 Läufen fiel niemand.

## Gefunden und behoben
- **Der Schneesturm hörte nicht mehr auf.** Begann der Ablauf im nächsten Raum mitten im Sturm, blieb der Sturm stehen und die Auftragszeile hieß für immer „Bleibt beim Schlitten“. Jetzt legt er sich, sobald ein Ablauf beginnt (`src/data/quests/sled.ts`, eigener Test).
- **Der Koop-Lauf der CI fiel auf mehreren Zweigen zufällig durch** („erster Teil allein“, auch bei V9). Ging ein Segensfenster in einem Tick auf, den die laufende Sitzung selbst rechnete, sah der Prüfbot es nie und lief bis zum Sieg durch. Er liest das offene Fenster jetzt aus dem Zustand (`e2e/lotse.ts`). Am Spiel lag es nicht. Der zweite Aussetzer auf dem Sammelzweig (a6b3d28e, „Aufbruch: gleicher Stand auf allen Geräten“) kam von verschieden gerundeten Winkeln und ist seit 1cf10a1a behoben.

## Offen
- V7 einmischen, die beiden Ausnahmen in `tests/missions.shape.test.ts` und `tests/meta.sections.test.ts` entfernen, diese Aufträge messen.
- Das Kapitel danach im Browser hochkant und quer ganz durchspielen, Suite mit und ohne Etappe 1.
