# Prüfung L: Fassung 32 im echten Browser

Geprüft auf 3487633, ab 16:30 UTC auf 25f72d9 samt den Korrekturen dieses Zweigs. Softwaregrafik, also keine Aussage zur Bildrate auf dem iPhone.

## Vor der Veröffentlichung beheben
**Die erste Einstellung eines Films kann leer sein: nur Himmel, kein Boden, keine Figuren.** `src/render/film/film.ts`, daher nur gemeldet.
- Nachstellen: „Neues Spiel“, gleich „Erstellen“ (ohne zu warten). Einstellung 1a zeigt gut sechs Sekunden nur Himmel. Bei der „Laterne“ ebenso die ersten vier Sekunden, wenn ihr Vorbau noch läuft.
- Ursache: `build()` übersetzt den Schauplatz über mehrere Bilder. Dazwischen ruft `update()` schon `show()` auf, das den Schauplatz einblendet und sich den Schnitt merkt. Danach setzt `build()` ihn wieder auf unsichtbar, und bis zum nächsten Schnitt blendet ihn niemand mehr ein.
- Vorschlag, in einer Wegwerfkopie an beiden Filmen geprüft: nach `yield* this.compile();` statt `set.group.visible = false;`
  `if (!this.cut || this.sets.get(this.cut.set) !== set) set.group.visible = false;`

![Kette vorher, nachher; Laterne vorher, nachher](pruefung-l-leeres-bild.jpg)

## Gestaltung, nur gemeldet (`src/render/film`, „Die Laterne“)
- **Wächter:** Bei etwa 3,8 s ist die Klinge weg, nur der Griff bleibt in der Hand. Sie steckt vermutlich in Bein oder Stoff. Kurz vorher liegt sie sichtbar über dem Knie. Nachstellen: `node e2e/film.mjs bild.png --film laterne --t 2.5,3.8 --size 393x852 --cls guardian`
- **Hochkant, alle Klassen:** Von etwa 4,8 bis 6,5 s füllt ein Verlorener von hinten die linke Bildhälfte und verdeckt den Helden ganz. Quer ist das Bild gut gesetzt.

![Schwert bei 2,5 und 3,8 s](pruefung-l-schwert.jpg)
![Held verdeckt](pruefung-l-verdeckt.jpg)

## Wartezeit und Übergabe
Gemessen mit `e2e/uebergang.mjs` (Qualität Hoch, ohne Zeichenaufrufe) auf ruhigem Rechner. Die Zahlen gelten für diesen Rechner, nicht für das iPhone.

| | hochkant, Schattenläufer | quer, Wächter |
|---|---|---|
| längste Blockaden im Vorbau | 2546 und 1165 ms | 2581 und 961 ms |
| während des Films über 50 ms | keine | keine |
| an der Übergabe | 301 und 256 ms | 337 und 267 ms |

- **Ursache der längsten Blockade:** `createEnvironment()` in `src/render/environment/index.ts` baut die Welt der Mission in einem Stück. Im Profil 3,4 s, davon Requisiten 1,8 s (vor allem `bakeAO`) und Ränder 1,3 s. `levelSteps` kann davor und danach unterbrechen, dazwischen nicht.
- **Zweite Blockade:** Übersetzen der Shader (`warmDraw`), rund 0,9 s, in einem Zug.
- **Vorschlag:** `createEnvironment` als Schrittfolge mit `yield` nach Rändern, Bewuchs und jeder Requisitenart. Zusätzlich die Requisiten von `woods` schon während der Erschaffung im vorhandenen Helfer rechnen (`PropsAhead`); auf dem Titel rechnet er bisher nur die Zuflucht. Nicht umgesetzt.
- **Eindruck:** Vor dem Film dreht sich jetzt durchgehend ein Wartezeichen, auch während der Blockade (`e2e/warte.mjs`).
- **Übergabe als Bildfolge:** hochkant und quer sauber, Held und Gefährte stehen deckungsgleich. Der Boden wechselt sichtbar von hellem zu dunklerem Pflaster, die Überblendung fängt das auf.

## Wegweiser in der Mission
Randmarke und Banner zeigen dasselbe, das ist doppelt, aber nicht widersprüchlich. Verwirrender ist „Folge der Straße zum Rasthaus 13 m“: Die Zahl gilt dem nächsten Wegpunkt und springt danach wieder auf 25 m. Vorschlag: Entfernung in der Mission weglassen.

## Behoben auf diesem Zweig
- Ratschläge des Gefährten verfallen, sobald die Stelle geschafft ist (kamen mitten im nächsten Kampf). Mit Test.
- Zurufe gingen unter: der erste wegen des Missionstitels, andere, wenn der Gefährte außerhalb des Bildes steht. Zeitpunkt mit Test, Anzeige im Browser hochkant und quer nachgemessen.
- Letzte Worte des Karrenführers etwas früher. Fällt er sehr schnell, können sie weiterhin ausfallen.
- Hinweis zum Aufrichten: „halte G gedrückt“ statt „halte G“. Mit Test.
- Wartezeichen vor dem Film bewegt sich und kommt auch bei blockierter Seite. Mit Browserprüfung.
- Zielpfeil tritt zurück, solange ein Titel im Bild steht. Ohne eigenen Test.
- `e2e/prolog.mjs` drückte in Gesprächen das Schließen-Kreuz; `e2e/anfang.mjs` öffnete die Patchnotes schon vor dem Neuladen.

## Geprüft
- **Ganzer Ablauf bis zum Portal, nur echte Eingaben:** hochkant 393x852 (Schattenläufer), quer 852x393 (Arkanist), beide ohne Abkürzung. PC 1440x900 (Wächter): der erste Lauf mit ganzem Film endete an einem Fehler des Testspielers bei Talla, der zweite kam mit übersprungenem Film bis zum Portal. Gamepad 1280x720 (Seelenrufer, nachgebildetes Gerät) mit übersprungenem Film.
- **Nie vor „Zu viele“ gestürzt, nirgends dauerhaft festgehangen.** Der Testspieler kennt allerdings den Weg; ob ein Mensch ihn findet, zeigt das nicht.
- **Überspringen:** Film früh und spät, Mission, Laterne. Ziel und Lohn stimmen; Mischpult nach Film und Mission stimmt.
- **Neuladen:** im Film, in der Mission, direkt nach dem Ende. **Drehen:** im Film und im Kampf. **Hintergrund:** nur nachgestellt.
- **Stände aus 39cac92:** mit Fortschritt, mitten in der Expedition, unberührt. Nichts verloren, Patchnotes einmal. Ein unberührter Stand ohne Expedition bekommt den Film.
- **Einladung mit zwei Browsern und echtem Dienst:** `e2e/anfang.mjs` läuft erstmals ganz durch.
- **Konsole und Dateien:** keine Seitenfehler, keine fehlenden Dateien. Zweimal meldete der überlastete Rechner eine Zeitüberschreitung der Browserdatenbank.

## Nicht geprüft
Echtes iPhone und Safari, Bildrate, echter Wechsel in den Hintergrund mit Ton, echtes Gamepad, Klang nach Gehör, Mission mit einem unerfahrenen Menschen, Stände, die Fassung 30 selbst geschrieben hat, `e2e/prolog.mjs` nach der Korrektur im Ganzen.

## Schlusslauf auf 8a0232f (Kandidat Fassung 32)
Hochkant 393x852 und quer 852x393, Wächter, nur echte Eingaben: „Neues Spiel“, sofort „Erstellen“, ganzer Film, Mission, Laterne, Ankunft, Reesa, Talla, Brannoc, Portal. Beide Läufe vollständig, **kein neuer Fehler**.
- Die erste Einstellung ist von Anfang an gefüllt, in der Laterne sind Held und Klinge zu sehen.
- Keine Seitenfehler, keine fehlenden Dateien. Der einzige Sturz ist der vorgesehene am Ende.
- Lohn stimmt: Level 2, 180 Gold, 12 Essenz, 12 Mondholz, Waffe.
