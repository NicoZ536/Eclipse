# Vorschläge aus dem Anfängertest: umgesetzt

Grundlage: `anfaenger-kapitel1.md`, Abschnitt „Vorschläge“. Tests: `tests/anfaenger.test.ts`.

| Nr. | Was sich ändert | Wo |
|---|---|---|
| 1 | Reicht es zum ersten Mal für die erste Stufe eines Gebäudes, steht als Ziel „Baut bei Brannoc die Schmiede aus“, mit Wegweiser zur Tür. Ebenso Trainingsplatz, Archiv, Heiligtum, Laden und Portal | `meta/hints.ts`, `sim/world/hub.ts` |
| 2 | Die Auswahl zählt, welche Arten in den letzten vier Läufen dran waren, und stellt seltene nach vorn. Die Art des nächsten Hauptauftrags steht nie an erster Stelle | `meta/chapters.ts` |
| 3 | „Wächter der ersten Wurzel: Welle 1 von 2“, für alle 16 Siegelaufträge mit eigenem Namen | `data/quests/seals.ts` |
| 4 | Ein „!“ über der Tür des Archivs, sobald dort etwas Neues erlernbar ist. Es verschwindet mit dem Betreten | `meta/hints.ts`, `ui/hud/pointers.ts` |
| 5 | Hochkant steht der Grund immer da. Der gewählte Auftrag rollt ganz ins Bild | `ui/styles/portal.css`, `ui/panels/stations` |

## Entschieden
- **Ausbauziel:** höchstens eines je Besuch und jedes Gebäude nur einmal. Gespräche und die ersten Wege zu Talla und Brannoc gehen vor. Das Ziel endet mit dem Betreten, auch ohne Ausbau, oder wenn das Gold weg ist. Als gesagt gilt es nach 4 s auf dem Schirm. Zu mehreren erscheint es nicht, weil jeder seine eigene Zuflucht ausbaut.
- **Archiv:** Das Zeichen kommt nur, wenn Level, Archivstufe und Vorräte reichen; sonst schickt es einen umsonst hin. Es gilt je Wanderer, auch wenn zwei in einer Welt leben.
- **Auswahl:** hängt nur am Spielstand, ohne Zufall. Gleicher Stand ergibt auf jedem Gerät und auf dem Server dieselben Aufträge. Wer immer das Erste nimmt, spielt in keinem Kapitel zweimal hintereinander dieselbe Art und in fünf Läufen keine öfter als zweimal. Laufende Kapitel bekommen nach dem Update einmal andere freie Aufträge angeboten, der Stand bleibt.
- **Hochkant auf kurzen Geräten** (unter 720 px Höhe): Statt des Ablaufs steht der Grund, der Ablauf folgt bei „Alles zeigen“. Das Blatt ist dort etwas höher, die Karte darüber kleiner.

## Geprüft
Mit `?debug&kapitel` im Browser: 393×852, 852×393 und 1280×720 mit Zuflucht und Portal, die Wellenzeile im Kampf hochkant und quer; am PC nur ihr Text, nicht das Bild. Das Portal zusätzlich bei 393×660, 360×640 und 320×568: Grund und Lohn des gewählten Auftrags stehen überall ganz im Blatt.

## Nicht geprüft
Echte Geräte. Kapitel 1 wurde nicht noch einmal ganz gespielt; die Reihenfolge der Aufträge ist über alle fünf Kapitel gerechnet.

## Übernehmen
Zweig `claude/eclipse-i-leistung`. Der Commit `14c01dd9` darin enthält nur Ls Prüfzweig und diese Vorschläge, ohne Etappe 2 und ohne Fassung 40. Die Spitze des Zweigs führt beides mit Fassung 40 und Etappe 2 zusammen. Dort ist entschieden:
- Auftragstexte: Geleit und Verteidigung aus der Hauptfassung, Bergung und Dunkle Stunde aus Ls Fassung. Beim Postsack bleibt Corvin als Auftraggeber, mit Ls Begründung.
- Jagd: „Besiegt: …“ aus der Hauptfassung.
- Talente hochkant: vor dem ersten Punkt Ls Anleitung, danach „Nächste Reihe“. Beides nebeneinander war zu eng.
- Funde hochkant: Abstand aus der Hauptfassung, Ausweichen vor Titeln und Meldungen aus Ls Fassung.
