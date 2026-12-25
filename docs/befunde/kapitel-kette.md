# Kapitel „Die Kette hinauf“ (Etappe 5)

Stand: gebaut auf `claude/eclipse-y5-kette`, nur mit Etappe 5 sichtbar (`VITE_ETAPPEN=5`). `RELEASED` und die Neuigkeiten sind unverändert.

## Befund: So spielte sich der Aufstieg vorher
Gelesen im Code und gemessen mit acht Aufstiegen (`tests/climb.play.ts`, Übung eines durchschnittlichen Menschen, 25 Botminuten).
- **Die ganze Geschichte war nach einem Lauf vorbei.** Frauke stand am 5. Glied (3,5 bis 5 Botminuten), Arnulf am 10. Beide waren nach rund 14 Minuten besiegt, ohne dass man vorher wusste, wer sie sind. Brannoc brachte das Zeichen der Familie nur im Gespräch danach.
- **Es wiederholte sich schnell.** Vier Aufgaben (Kampf, Bolzen, Platten, Wachführer) wechselten sich ab, ab dem 11. Glied kamen dieselben zwölf Plätze wieder. Jedes Glied dauerte ungefähr eine Minute.
- **Am Rastplatz gab es eine Entscheidung,** nämlich eine von zwei Lasten oder keine. Für den Weg selbst änderte sie nichts.
- **Nach 10 Gliedern fehlte ein Grund, höher zu steigen.** Es blieben die Bestmarke und vier Ziele.
- **Ein Neuling** sah am Portal sofort „Aufsteigen“ und „Kette des Tages“, aber keine Aufgabe und keinen Namen.
- Gut war schon: der Zug der Kette mit den Halteringen, die Rastplätze, beide Schmiede und die Bestenliste. Das bleibt.

## Der erste Aufstieg als Kapitel
Zwölf Läufe: fünf Schritte, sechs freie Aufträge, Boss. Verteilung der freien Aufträge vor den Schritten: 0, 1, 2, 3, 0 (`CHAPTER_QUESTS`). Es beginnt sofort mit Reesas Auftrag, und am Ende folgen Post, Brannocs Aufstieg und Arnulf fast direkt aufeinander.
| Schritt | Was geschieht | Belohnung |
|---|---|---|
| Wer flickt da oben? | In drei neuen Gliedern ist ein Hammer mit einer kleinen Sonne eingeschlagen, das Zeichen über Brannocs Schmiede | Kletterhandschuhe: halb so weit rutschen |
| Die Schmiedin am Amboss | Frauke kämpft und sieht danach vom Balkon, dass die Sonne aufgeht und nicht fällt | Karabiner: Schild fürs Festhalten |
| Der Mann mit dem Zettel | Ein toter Vorarbeiter liest den Schmieden jeden Abend Karhaz’ Lüge vor. Auf der Rückseite steht die Wahrheit | Pfeife: Mitgerissene Gegner sind doppelt so lange betäubt |
| Nicht zugestellt | Hundert Briefe des Urgroßvaters an Arnulf, nie geöffnet. Frauke hilft zum ersten Mal | Zeichen der Familie: Segen zu Beginn |
| Brannoc steigt hinauf | Brannoc geht selbst, mit Zeichen, Briefen und Broten | Pausenbrot: 1 Trank mehr |
| Arnulf am großen Nagel | Bei 30 % Leben hängt Brannoc das Zeichen an den Amboss, und Arnulf hält inne | Sieg, danach sieht man Lichter über dem Nebel |

Dazu fünf freie Aufträge auf der Kette, ein Wunsch (Tariks Laternen) und ein Rückweg nach Valtheris. 13 eigene Karten, 13 Höhepunkte (`docs/MISSIONEN.md`).

## Danach: freier Aufstieg und Kette des Tages
Regeln und Zahlen stehen in `docs/KETTE.md`.
- **14 statt 4 Aufgaben.** Zehn kommen aus den Abläufen der Aufträge, zum Beispiel Karren, Kurbel, Dieb und Zweikampf.
- **Acht Strecken** mit eigenem Namen, eigenen Aufgaben und eigenem Lohn. Am Rastplatz stehen zwei zur Wahl und eine dritte mit Last.
- **Grund, höher zu steigen:** neue Strecken ab 5, 10 und 15 Gliedern, bleibende Höhenmarken ab 10, 15, 20, 25, 30 und 40 und alle fünf Glieder ein Satz über die Aussicht.
- **Kette des Tages:** Strecken, Gegner und Lasten folgen aus dem Datum. Verpasste Tage kosten nichts. Bestenliste und Schema 3 sind unverändert.

## Entscheidungen
- Auf Wanderer beginnt der freie Aufstieg erst nach dem Kapitel. Wer beide Schmiede schon besiegt hatte, hat das Kapitel geschafft und verliert nichts.
- Wer als Gast mitsteigt, sieht Frauke und Arnulf, der Sieg zählt für die eigene Geschichte aber erst mit dem eigenen Schritt. So ist es bei den Bossen der anderen Kapitel auch.
- Die Höhenmarken gelten nur auf der Kette. Sie ändern also nichts an der Kurve der anderen Gebiete, und der Spielstand braucht kein neues Feld.
- `QUEST_GRIT` für die Kette: Erfahrung 0,04 und Leben 1,1. Mit mehr Erfahrung wäre man schon vor Etappe 6 auf Level 30.
- Arnulf hat im Kapitel 60 % mehr Leben als im freien Aufstieg. Vorher dauerte das Finale nur 4 bis 6 Minuten.
- Das Portal am Rastplatz steht jetzt abseits von allem anderen. Vorher konnte man beim Benutzen eines Fundstücks aus Versehen heimkehren.
- Mitten in einem Glied kann niemand dazukommen oder umziehen, das galt schon. Der gerettete Geselle geht bei einem Umzug verloren, er ist nur eine Hilfe.

## Gemessen
Menschenzeit aus Botminuten nach `tests/human.ts`, mit Helden, die bis Etappe 4 gespielt haben (`tests/chain.play.ts`). Alle Läufe endeten mit einem Sieg.
| Auftrag | allein, vier Klassen (min bis max) | zu zweit | zu viert |
|---|---|---|---|
| Wer flickt da oben? | 7,4 bis 9,3 | 7,1 | 10,0 |
| Die Schmiedin am Amboss | 7,0 bis 9,3 | 7,7 | 9,8 |
| Der Mann mit dem Zettel | 6,3 bis 8,2 | 7,1 | 8,5 |
| Nicht zugestellt | 8,5 bis 10,8 | 9,1 | 12,0 |
| Brannoc steigt hinauf | 7,3 bis 10,3 | 8,4 | 11,4 |
| Arnulf am großen Nagel | 4,9 bis 7,7 | 6,0 | 7,5 |
| Pause ist Pflicht | 7,8 bis 9,2 | 7,7 | 10,5 |
| Drei, die Feierabend wollten | 7,6 bis 9,7 | 8,3 | 11,3 |
| Hinter dem Mondschein | 7,9 bis 10,4 | 6,9 | 9,7 |
| Goldene Nieten | 8,5 bis 10,4 | 8,8 | 12,0 |
| Der Ringfresser | 5,8 bis 7,1 | 6,4 | 7,6 |
| So breit ist kein Fluss | 7,4 bis 10,6 | 7,4 | 9,6 |
| Laternen für ganz oben | 8,0 bis 11,1 | 7,4 | 10,6 |

- **Kapitel gesamt:** rund 1 Stunde 40 in den Läufen, mit 4 Minuten Zuflucht je Lauf rund 2,5 Stunden.
- **Freier Aufstieg:** 16 bis 22 Glieder in 20 bis 22 Botminuten, umgerechnet rund 32 Minuten. Ein Glied dauert je nach Aufgabe 20 bis 90 Sekunden, ein Amboss 65 bis 120. Zu dritt 16 Glieder in 14 Botminuten.
- **Level:** Etappe 5 beginnt und endet auf 29.
- **Darstellung:** höchstens 64 Zeichenaufrufe und 155.000 Dreiecke im Aufstieg, bei niedriger Qualität im Handyformat. Die Grenzen sind 150 und 250.000.

## Geprüft
- Kapitel im Browser ganz durchgespielt, hochkant mit dem Wächter und quer mit dem Arkanisten: je zwölf Läufe, keine Niederlage, Neuladen mitten im Kapitel und mitten im Lauf (`e2e/kapitellauf.mjs --kapitel skychain`).
- Freier Aufstieg bis 15 Glieder hochkant und Kette des Tages bis 10 Glieder quer (`--aufstieg`), beide mit Heimkehr und Abrechnung.
- Alle 13 Orte und alle 14 Aufgaben als Bild angesehen, eine Mitschrift ganz gelesen.
- Über den echten Dienst: Frauke, Brannocs Aufstieg und Arnulf, jeweils mit Beitritt mitten im Lauf und Neuladen, mit einem Spieler, der geht, und zu viert mit abgerissener Leitung (`e2e/kapitel-gemeinsam.mjs`).
- Freier Aufstieg zu zweit über den Dienst: Beitritt nach zwei Gliedern, gemeinsame Wahl am Rastplatz, Heimkehr mit je eigener Höhe (`e2e/kette-zuzweit.mjs`).
- 683 Karten sind im Dienst und im Browser gleich (`e2e/karten-gleich.mjs`).

- Schlussgespräch und der Moment bei 30 % Leben hoch und quer angesehen (`e2e/nagel.mjs`): Brannoc, Frauke und Arnulf stehen dabei, frei von Truhe und Portal. `tests/chain.finale.test.ts` prüft das allein, zu zweit und zu viert.
- Dasselbe auf zwei echten Geräten über den Dienst angesehen (`e2e/kapitel-gemeinsam.mjs --nur chain_nail --fall bild`). Fund: Ein Dutzend Seelen des Seelenrufers stand auf Arnulf. Beschworene verblassen jetzt vor dem Gespräch. „spaet“, „gast“ und „vier“ laufen ohne Befund. „vier“ brach zweimal vor dem Aufbruch ab, weil das Prüfwerkzeug beim Rechnen eines Heldenstands die Verbindung zum Dienst zu lange liegen ließ; es rechnet jetzt zuerst.
- Von allen zwölf anderen Aufträgen ein Bild des Höhepunkts angesehen (`e2e/hoehepunkte.mjs`). Danach nachgebessert: Höhepunkte im letzten Raum warten, bis ein Held in der Nähe ist. Das neue Glied wächst sichtbar aus dem Boden, Frauke steht an der Winde und am Amboss, Corvin am Karren, Falter kreisen um die Laternen, und Kette und kleine Sonne kommen dort vorbei, wo die Helden stehen.
- Mit der Wüste (Fassung 53) zusammengeführt: Nach Nesrins Sieg öffnet sich die Kette, geprüft mit Gastgeber und Gast über den Dienst (`sands_nesrin`, `chain_home`, `chain_nail`). Mit `VITE_ETAPPEN=4` zeigen alle Fenster und Gespräche dasselbe wie der Stand ohne Kette.
- Mit beiden Kapiteln war der Kartenhelfer 432,0 kB groß (erlaubt: 430). Er lässt jetzt auch die Ansagen aus `src/sim` und Sätze mit eingesetzten Werten weg (`tools/bau.ts`, `withoutTales`): 426,9 kB, die Karten sind dieselben (`tests/laden.test.ts`).

## Offen
- **Klänge:** Kapitel und Strecken nutzen vorhandene Klänge, die Wünsche stehen in `docs/INHALTE.md`, Abschnitt 6.
- **Arnulf als Schattenläufer:** Diese Klasse schafft das Finale in rund 5 Minuten, also knapp unter dem Richtwert.
- **Gemessen hat ein Bot.** Ob sich zwei bis drei Stunden auch so anfühlen, muss ein Mensch sagen.
- `e2e/etappen.mjs` meldet je Stellung fünf Zeilen. Sie stammen aus den schon veröffentlichten Neuigkeiten zu Türen und Jagdbrett, nicht aus dieser Etappe.
- `e2e/kapitellauf.mjs` meldet nach dem Neuladen einmal einen geänderten Stand: Die Felder `need` und `wish` stehen dann in anderer Reihenfolge, der Inhalt ist gleich. Das betrifft alle Kapitel mit Wunsch und war schon so.

## Vorschlag für die Neuigkeiten
1. Neues Kapitel: Die Kette hinauf. Jede Nacht flickt jemand die Kette der Sonne.
2. Findet heraus, wer oben hämmert, und bringt Brannocs Familie wieder zusammen.
3. Danach steigt ihr, so hoch ihr wollt, und wählt an jedem Rastplatz eure Strecke.
4. Höhenmarken belohnen euch dauerhaft, die erste bei zehn Gliedern.
5. Die Kette des Tages ist für alle gleich, und wer einen Tag auslässt, verliert nichts.
