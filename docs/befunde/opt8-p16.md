# Optimierung, Runde 8, P16: Vorrat über Fassungen hinweg, erster Besuch

@OFFEN@

Zweig `claude/leistung-p16`, verglichen mit dem Ausgangswert `55853350` (Fassung 94). Gemessen in WebKitGTK 2.52 und Chromium auf demselben Prüfrechner (vier Kerne, keine Grafikkarte, Zeichenaufrufe stumm). **Auf einem iPhone ist nichts gemessen.**

## Kurzfassung
1. **Der Vorrat an Requisiten übersteht Auslieferungen, die an den Requisiten nichts ändern.** Nachgewiesen im Browser: Eine Fassung füllt ihn, die nächste nutzt ihn, das Bild ist punktgleich.
2. **Von Karte zu Karte (durch den Gang) geht es deutlich schneller:** @GANG@
3. **Der Anfangsfilm läuft in WebKit ruhiger:** 46 → 52 Bilder je Sekunde, längster Hänger 680 → 354 ms.
4. **Titel → Zuflucht und Zuflucht → Wald sind beim ersten Besuch nicht belegbar schneller.** Die Spannen überlappen sich.

## Aufgabe 1: Vorrat

### Die Ausgangslage war etwas anders als angenommen
Der Schlüssel enthielt nicht die Fassungsnummer, sondern schon die Prüfsumme des Requisitenhelfers. Von 89 auf 90 blieb der Vorrat deshalb stehen. Von 90 bis 94 verfiel er trotzdem jedes Mal. Der Grund: Im Helfer fuhr vieles mit, das er nie benutzt, vor allem Schattierertexte, Verdeckung, Sichtfenster und die Adressen aller 685 Modelldateien, auch der Figuren und Gegenstände.

### Lösung
**Der Fingerabdruck bleibt der Inhalt des Helfers, aber der Helfer enthält nur noch, woraus Netze entstehen** (`withoutDrawing` in `tools/bau.ts`). Das ist sicherer als eine zweite, gepflegte Quellenliste: Was eine Liste vergisst, zeigte irgendwann ein altes Bild. Hier kann nichts fehlen, denn was nicht im Helfer steckt, kann seine Netze nicht ändern.

- Schattierertexte werden leer, sieben reine Zeichenmodule (`DRAWN`) durch einen Ersatz vertauscht. Wer mit dem Ersatz rechnet, scheitert, statt still eine 0 zu bekommen.
- Von den Modelldateien kennt der Helfer nur noch die 65 der Requisiten.
- Das Raumgitter steht jetzt für sich (`environment/grid.ts`). Die übrige Verdeckung fragt nach der Kamera und gehört nicht in den Helfer.
- Nebenbei lädt der Helfer gepackt rund 35 kB weniger (Kern 273 → 255, Leser 21 → 6, `propsFiles` 5 → 2,5).

Rückwirkend mit den letzten Auslieferungen gerechnet:

@RUECK@

93 → 94 änderte den Leser der Modelldateien (`format.ts`, `build.ts`). Dort soll der Vorrat verfallen, auch wenn das Ergebnis wohl gleich war.

### Was in das Ergebnis eingeht

| Quelle | wodurch berücksichtigt |
|---|---|
| Baupläne, auch nachgeladene | Name der Startdatei (nennt alle Teile samt Prüfsumme) |
| Modelldateien der Requisiten | ihre Adressen tragen die Prüfsumme und stehen im Helfer |
| Farbwelten, Stufenbildung, Schatten, Verdeckung am Modell, Umrisse, three.js | im Helfer |
| Format des Pakets und des Vorrats | im Helfer |
| Freigeschaltete Etappen | beim Bauen fest eingesetzt |
| Gebiet, Stufe, Schatten, erste Mission, Zuflucht am Morgen | Fach (`areaOf`) |
| Karteninhalt | Schlüssel je Modell (Gebiet, Art, Spielart, Datei). Der Startwert bestimmt nur, welche Modelle stehen; was im Fach fehlt, wird gebaut |
| Ausgetauschte Modelle eines Inhaltspakets | der Vorrat ruht dann |
| Editor und Testfassung | `larder.shut`, unverändert |

Im Vorrat stehen nur Netze und ihre Schlüssel, nichts über die Person.

### Nachweise
- **Jede Quelle einmal geändert** (`tests/vorrat.stand.test.ts`): Alle Quellen und alle 65 Modelldateien zusammen in einem Bau, jede mit eigener Marke; jede muss in einer Datei stehen, die die Startdatei samt Prüfsumme nennt. Dazu jeder einzelne Teil und neun gezielte Änderungen mit eigenem Bau. `VORRAT_EINZELN=1` baut für jede Quelle einzeln: @EINZELN@
- **Gleiche Netze mit und ohne Zeichencode** (`tests/vorrat.helfer.test.ts`): Der kleinere Helfer liefert Byte für Byte dasselbe wie der vollständige. Einmalig über 39 Fälle (13 Karten in drei Stufen), in der Testreihe über 14. Der Vergleich fand beim Bauen einen echten Fehler: Toren fehlte zuerst das Raumgitter.
- **Unabhängig von Rechner, Pfad und Uhr:** Der ganze Bau des Spiels (1069 Dateien) war in einem Ordner mit Leerzeichen und in der Zeitzone Tokio bitgleich. Der Test legt die Dateien zusätzlich in umgekehrter Reihenfolge an. **Auf macOS selbst ist nicht gebaut worden.** Es gibt keinen Hinweis auf eine Abhängigkeit, aber auch keinen Nachweis.
- **Im Browser** (`e2e/vorrat-gleich.mjs --danach <bau>`): @GLEICH@

## Aufgabe 2: erster Besuch

Mitte (kleinster bis größter Lauf), Fassungen im Wechsel, jeder Lauf ein frisches Gerät ohne Speicher (`e2e/erstbesuch.mjs`, neu). Die beiden vorhandenen Werkzeuge kannten weder Film noch Gang noch eine gedrosselte Leitung in WebKit.

@ZAHLEN@

### Wohin die Zeit geht
- **Nicht in die Leitung.** Bei 10 Mbit und 60 ms ist sie im Titel nach rund 1,5 s fast frei. Danach fehlt Rechenzeit.
- **Titel → Zuflucht (3 s am Titel, WebKit, 4,0 s):** Effekte zu Ende bauen 0,6 s, Böden 0,2 s, Umgebung 0,4 s, Schattierer in Auftrag geben 0,8 s, Netze hinaufladen und vorwärmen 0,6 s, Figuren 0,6 s, der Rest sind Generalprobe und Aufblenden. Wer 1 s am Titel bleibt, wartet 6,2 s, nach 8 s sind es 2,9 s (je ein Lauf).
- **Neues Spiel:** Die erste Mission steht, bevor der Film zu Ende sein kann. Nach dem Überspringen dauert es noch rund 0,15 s. Vor dem Film wartet man, bis seine Bühne fertig ist: bei schneller Wahl des Helden bis 2,5 s, nach 14 s gar nicht.
- **Karte zu Karte** wurde bisher nicht vorbereitet: Karte und alle Requisiten entstanden hinter dem Ladebild.

### Geändert
- **Gang:** Sobald „Sieg“ im Bild steht, ist das Ziel gewählt und der Kampf vorbei. In diesen drei Sekunden bauen die Helfer jetzt Karte und Requisiten des nächsten Gebiets (`App.scout`, `onwardSpec`). Im Kampf ruhen sie weiter.
- **Anfangsfilm, doppelte Arbeit:** Kaum hatte die erste Mission Karte und Requisiten übernommen, bestellte der Blick voraus beides noch einmal, mitten im Film. Das entfällt.
- **Anfangsfilm, Hänger:** Alle Schattierer einer Karte gingen in einem Aufruf hinaus. In WebKit hält jeder an, zusammen 0,7 bis 0,8 s. Jetzt geht je Art einer in einem eigenen Schritt (`Renderer.arraying`).

### Speicher
@SPEICHER@

### Verworfen
- **Mehr Rechenzeit je Bild am Titel (6 statt 3 ms):** Titel → Zuflucht 3,7 → 3,3 s, aber der Titel fiel in WebKit von 49 auf 44 Bilder je Sekunde.
- **Die Filmbühne bekommt bei der Heldenwahl die freie Zeit der anderen:** kein Unterschied.
- **Der Helfer holt seine Teile gleichzeitig statt nacheinander:** bei 10 Mbit und 60 ms kein Unterschied (3773 gegen 3845 ms).
- **Netzbau beschleunigen:** Das Profil ist flach, der größte Posten (Verdeckung am Modell) hat 14 bis 16 % und ist schon ausgefeilt.
- **Zwei Helfer am Titel:** nicht versucht. Sie kosteten dort Speicher und Bilder, und P8 fand hinter dem Ladebild keinen Gewinn.
- **Die Zuflucht ganz hinter dem Titel aufbauen:** nicht versucht. Einzelne Schritte halten 0,2 s und länger an, das sähe man am Titel.

## Geprüft
@GEPRUEFT@

## Offen
- **iPhone:** Ladezeiten, Bildtakt und Speicher sind dort ungemessen. Wie lange Schattierer dort anhalten, ist unbekannt.
- **Zwei Hänger im Film bleiben** (WebKit, je 0,2 bis 0,35 s): das Übersetzen der Böden. Es lässt sich nicht teilen und gehört weder in den Titel noch in den Film.
- **Gang in der Gruppe:** Die zweite Welt kommt vom Server, dort ändert sich nichts.
- **Diese Fassung selbst leert den Vorrat noch einmal**, weil sich der Helfer ändert.

## Am Gerät prüfen
1. Zuflucht und Wald besuchen, eine halbe Minute warten, die nächste Fassung ohne Änderung an Requisiten einspielen und denselben Weg gehen: Er sollte so kurz sein wie beim zweiten Besuch.
2. Nach einem Boss durch einen Gang weiterziehen und die Zeit vom Ladebild bis zum Bild stoppen.
3. Neues Spiel beginnen und im Film auf Hänger achten.

## Werkzeuge
- `e2e/erstbesuch.mjs`: erster Besuch über eine begrenzte Leitung, `--wege feuer|film|gang`, `--mbit`, `--liste`, `--zeiten`.
- `e2e/vorrat-gleich.mjs --danach <bau>`: Vorrat über zwei Fassungen.
