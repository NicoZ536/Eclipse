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
