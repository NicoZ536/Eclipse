# Abnahme K6: Bedienung

Geprüft im echten Browser mit Maus und Tastatur, bei 1366 × 768, 1920 × 1080, 2560 × 1440, 1024 × 700 und mit 320 px schmalen Fenstern. Alles hier Genannte steckt in `e2e/editor-bedienung.mjs`, sofern nicht anders vermerkt; der Lauf liest jede Wirkung im laufenden Spiel oder im Projekt nach.

`npm run dev`, dann `node e2e/editor-bedienung.mjs [Bilderordner] [Teil …]`. Teile: einstieg, fenster, anordnung, tasten, suche, verlauf, staende, bild, lesbar, groessen, aufgaben1 bis aufgaben3.

## Abschnitt 4: Grundstruktur

| Zeile des Auftrags | Stand | Ausgelöst | Wirkung erkannt an |
|---|---|---|---|
| Obere Hauptmenüleiste | geht | jedes Menü geöffnet, mit Maus und Pfeiltasten | Einträge, Untermenüs, Nachbarmenü |
| Linke Werkzeug- und Navigationsleiste | geht | Rundgang, Werkzeuggruppen | aktives Werkzeug in Gold, Gruppe zeigt sein Zeichen |
| Zentrale Arbeitsfläche, Game Viewport | geht | Szene starten, Figur anklicken, F5 | Auswahl, laufende Welt |
| Rechte Inspector-Seitenleiste | geht | Leben des Helden, Level eines Gegners getippt | Wert der Figur in der Simulation |
| Untere Timeline, Werkzeugleiste | geht | Film und Animation geöffnet und abgespielt | Zeitleiste, Bild |
| Frei anpassbare Panels | geht | siehe folgende Zeilen | |
| Verschiebbare Panels | geht | Reiter in andere Gruppe, an den Rand, schwebend, Escape beim Ziehen | Anordnung der Fenster |
| Veränderbare Panelgrößen | geht | Trennleiste mit Maus und Pfeiltasten, schwebendes Fenster an der Ecke, Doppelklick gleicht aus | gemessene Breite |
| Tabs | geht (war mangelhaft) | acht Fenster in einer Spalte bei 1366 px | jeder sichtbare Reiter ganz lesbar, Rest im Menü „+3“ daneben |
| Mehrere gleichzeitig geöffnete Werkzeuge | geht | ebenso, dazu schnelles Umschalten | nichts verloren, Inhalt bleibt |
| Drag-and-drop | geht | Reiter, schwebende Fenster; Objekte und Dateien prüfen die Läufe der übrigen Bereiche | |
| Kontextmenüs | geht | Reiter, Objekt in der Hierarchie | „Schweben lassen“, „Verdoppeln“ im Projekt |
| Tooltips | geht | alle Fenster | jedes nennt Fachwort und Zweck, etwa „Leistung (Performance Profiler): …“ |
| Suchfunktion | geht (war irreführend) | 14 Suchwörter, 5 Aufgaben nur über Strg+P | richtiges Fenster unter den ersten drei |
| Tastenkürzel | geht (war mangelhaft) | Prüfung über alle Befehle | keines doppelt, keines beim Browser, alle auf Deutsch |
| Undo und Redo | geht | drei Module ändern, alles zurück, alles wieder vor | Projektinhalt Zeichen für Zeichen gleich |
| Layout-Speicherung | geht | „Speichern unter …“, Neuladen | dieselbe Anordnung |
| Layout-Wiederherstellung | geht | Vorlagen, eigene, vorherige, Zurücksetzen, kaputter Eintrag im Speicher | Editor öffnet immer |
| Maximierbare Arbeitsbereiche | geht | F11, Doppelklick auf den Reiter, Knopf | ein Fenster füllt alles, danach zurück |
| Ein- und ausblendbare Fenster | geht | Menü „Fenster“, mittlere Maustaste, Kreuz | |
| Übersichtlich trotz vieler Werkzeuge | geht | siehe Tabs | |
| Einheitliche Designsprache | geht | alle Fenster verglichen | siehe „Eine Sprache“ |
| Zwanzig Arbeitsbereiche | geht | jedes Fenster geöffnet, bei 1366 px und 320 px breit | kein abgeschnittener Knopf, kein schwacher Kontrast |

## Abschnitt 23: Rückgängig und Stände

| Zeile | Stand | Ausgelöst | Wirkung |
|---|---|---|---|
| Undo, Redo | geht | Strg+Z, Strg+Umschalt+Z über Szene, Spielwerte, Material | Inhalt gleich |
| Änderungshistorie | geht | Klick auf „Anfang“ und letzten Eintrag im Verlauf | Sprung genau dorthin |
| Snapshots | geht | Strg+Alt+S | Stand steht unter „Stände und Vergleich“ |
| Zustandsvergleiche | geht | Stand angeklickt | Unterschiede aufgelistet |
| Wiederherstellung | geht | „Ganz übernehmen“, danach Strg+Z | alter Stand, dann wieder der neue |
| Temporäre Änderungen | geht | Leben des Helden geändert | wirkt, Projekt bleibt unverändert |
| Gespeicherte Debugging-Projekte | geht | Strg+S, Neuladen; Datei sichern und laden | alles wieder da |
| Dauerhafte Änderungen | geht | Truhe gebaut | steht im Projekt, Punkt im Fuß. Das Einspielen ins Spiel prüft K4 |
| Jederzeit zurück zu einem früheren Zustand | geht | wie oben | |
| Sicherung vor Zerstörendem | geht | Übernehmen eines Stands, neues Projekt | selbsttätiger Stand; Rückfrage bei Ungespeichertem |
| Reguläre Spieldaten bleiben unberührt | geht | alle Schritte dieses Teils | Speicher des Spiels vorher und nachher gleich |

## Abschnitt 25: Eigeninitiative

| Zeile | Stand | Wo |
|---|---|---|
| Weitere visuelle Editoren | geht | Spielwerte, Abhängigkeiten, Startseite mit Anleitungen |
| Erweiterte Analysewerkzeuge | geht | Kampfrechnung, Abhängigkeiten, Leistung |
| Automatisierte Fehlererkennung | geht | Wächter; schlug in den Läufen von selbst an („Nur 10 Bilder je Sekunde“) |
| Bessere Reproduzierbarkeit von Bugs | geht | Aufzeichnung, Testzustände, fester Startwert (Aufgaben 1, 9, 14) |
| Gameplay-Balancing | geht | Aufgabe 10 |
| Automatisierte Szenentests | geht | Aufgabe 20 |
| Editor-Plugins | geht, mit Grenze | Ein Ordner unter `src/editor/modules` genügt. Nachladen fremder Programme zur Laufzeit gibt es absichtlich nicht (SICHERHEIT.md) |
| Import und Export | geht | Projektdatei hin und zurück, falsche Datei mit Meldung |
| Entwicklungs-Shortcuts | geht | Liste mit Suche, eigene Belegung |
| Erweiterte Objektinspektion | geht | Inspektor, Abhängigkeiten |
| Globale Suchfunktionen | geht | Strg+P |
| Abhängigkeitsanalysen | geht | Fenster „Abhängigkeiten“; Inhalt prüft K4 |

## Abschnitt 26: Entwicklungsqualität, für die Grundstruktur

| Zeile | Stand | Beleg |
|---|---|---|
| Tatsächlich implementiert | geht | jeder Schritt der Läufe prüft die Wirkung, nicht den Knopf |
| Mit dem Spielsystem verbunden | geht | Werte aus der laufenden Simulation gelesen |
| Fehler sinnvoll behandelt | geht (war lückenhaft) | Unsinn und zu große Zahlen melden sich am Feld, falsche Dateien mit Meldung |
| Auf Berechtigungen geachtet | geht | nichts an Zugang oder Sandkasten geändert; prüft K5 |
| Getestet | geht | `tests/editor.bedienung.test.ts`, `tests/editor.core.test.ts`, Browserlauf |
| Dokumentiert | geht | dieser Bericht, `SCHNITTSTELLEN.md` |

## Einstieg

- **Startseite** (F1, Menü „Hilfe“): fünf große Wege („Gegner setzen“, „Karte bauen“, „Szene filmen“, „Werte ändern“, „Fehler nachstellen“) und sieben kleinere, dazu Suche, Szene und Projekte. Jeder Weg stellt die Fenster auf, startet bei Bedarf eine Szene, öffnet das Werkzeug und zeigt am echten Bedienelement die ersten Schritte. Abschaltbar.
- **Begrüßung** beim ersten Öffnen: ein Streifen oben auf der Startseite bietet den Rundgang an, neun Schritte, überspringbar. Er verdeckt nichts. Er erkennt, wenn man das Gezeigte getan hat, und geht von selbst weiter. Er sperrt nichts.
- **Fragezeichen** neben den Reitern: „So geht es“ für Fenster mit eigener Anleitung.
- Ein Wechsel der Anordnung ist nie endgültig: „Vorherige Anordnung“ holt sie zurück.

- Die Startseite macht dem Spielbild Platz, sobald eine Szene beginnt oder ein Werkzeug sich öffnet, das dort arbeitet.
- Browserläufe öffnen `editor.html?ruhig`: ohne Startseite und Begrüßung. Die Adresse steht für alle in `e2e/editor-adresse.mjs`; sie gilt auch, wenn `URL=` das `?ruhig` weglässt.
- `node e2e/editor-wege.mjs` spielt alle zwölf Wege durch; jeder Satz ist gegen das Bild geprüft.

## Zweite Runde, Wünsche der Leitung

| Wunsch | Stand |
|---|---|
| Spielanzeige, Gebietstitel und Hinweise stören beim Bearbeiten | aus beim Bearbeiten, an beim Spielen; F9 schaltet um und merkt sich die Wahl je Betrieb. Beim Fenster „Oberfläche“ immer an |
| Zeitleisten unten zu niedrig | Film, Animation, Skripte, Aufzeichnung, Klang, Leistung, Netzwerk und Prüfungen bekommen knapp die Hälfte (höchstens 430 px). Konsole und Dateien schrumpfen zurück. Eine selbst gezogene Grenze bleibt |
| Startseite liegt vor dem Bild, Begrüßung verdeckt Knöpfe | behoben, siehe oben |
| Doppelte Kürzel über alle Module | `tests/editor.bedienung.test.ts` findet sie im Quelltext, der Lauf im fertigen Editor; nur `local` darf teilen |
| „Gegner setzen“ setzt Spawnpunkte | Anleitung und Lauf angepasst |

## Zwanzig Aufgaben

Klicks und Tastendrücke ab laufender Szene, Suchwort als Öffnen und Bestätigen gezählt (2 Tasten). Der Lauf schlägt fehl, wenn eine Aufgabe mehr Klicks braucht.

| Aufgabe | Klicks | Tasten | | Aufgabe | Klicks | Tasten |
|---|---|---|---|---|---|---|
| 1 Szene starten | 2 | 0 | | 11 Klang anhören | 1 | 2 |
| 2 Gegner setzen | 2 | 1 | | 12 Musik leiser | 1 | 1 |
| 3 Sein Level ändern | 2 | 1 | | 13 Leistung ansehen | 0 | 2 |
| 4 Held unverwundbar | 0 | 2 | | 14 Fehler melden | 1 | 2 |
| 5 Truhe in die Szene | 0 | 2 | | 15 Ablauf aus Vorlage | 1 | 2 |
| 6 Regen | 1 | 2 | | 16 Farbe eines Materials | 2 | 3 |
| 7 Weg malen | 3 | 0 | | 17 Anzeige verschieben | 1 | 2 |
| 8 Gegenstand geben | 2 | 2 | | 18 Animation ansehen | 1 | 2 |
| 9 Lage sichern und laden | 0 | 2 | | 19 Film ansehen | 1 | 3 |
| 10 Wert einer Klasse ändern | 1 | 3 | | 20 Prüfung ausführen | 1 | 2 |

## Gefunden und behoben

| Mangel | Behebung |
|---|---|
| Reiter schrumpften bis auf „K“ | voller Name immer, Rest im Menü daneben |
| Sechs Kürzel doppelt belegt, der zweite Befehl kam nie an | getrennt: Leistung aufnehmen Alt+R, Durch Kamera sehen Alt+C, Symbole Umschalt+O, Alles zugleich Y, Heilen Umschalt+F3, Alle besiegen Umschalt+F4, Prüfung weiter Alt+Eingabe. Kürzel eines aktiven Werkzeugs haben Vorrang (`local`) |
| Strg+Umschalt+N öffnete ein privates Browserfenster | Neue Karte: Strg+Alt+N. Eigene Belegung lehnt solche Kürzel mit Hinweis ab |
| Suche: „laden“ fand „Ladenwehr“, „unverwundbar“ einen Zustand statt des Befehls | Fenster, Anleitungen und Befehle zuerst, ganze Wörter vor Wortteilen |
| Befehle mit Angaben fehlten in der Suche | sie fragen die Angaben in einem Formular ab. „… erstellen“ für alles, was man setzen kann |
| Nach Enter blieb man im Zahlenfeld, die Werkzeugtasten landeten als Text | nach Enter wählen Buchstaben wieder das Werkzeug, Ziffern beginnen die nächste Zahl, Tab geht weiter, Escape verlässt das Feld |
| Falsche Zahl verschwand wortlos | Hinweis am Feld, bei Grenzen mit den erlaubten Werten |
| Nach 20 Sekunden selbsttätiger Sicherung fragte Strg+S nicht mehr nach dem Namen | fragt, bis das Projekt einen hat |
| „Schweben lassen“ am unteren Rand: Ecke zum Ziehen außerhalb des Bildschirms | schwebende Fenster kommen ganz ins Bild, auch auf kleinerem Bildschirm |
| Verdecktes Spielbild war unsichtbar geschaltet | nur durchsichtig und gesperrt, damit das Spiel dahinter weiterläuft |
| Einladung „Als App einrichten“ im Editor | erscheint dort nicht mehr |
| Eigene Anordnung löschte ohne Rückfrage | fragt |
| Kürzel in Menüs teils englisch | überall wie auf der deutschen Tastatur |

**Eine Sprache.** Fenster heißen Klang (Audio), Film (Cutscene), Spielwerte (Balancing), Projekteinstellungen (Projekt); das Fachwort steht im Hinweis und in der Suche. Überall „Verdoppeln“ statt „Duplizieren“ und „Level“ für Figuren wie im Spiel. Reiter in den Fenstern sehen gleich aus, Nebentext ist mindestens 12 px groß und heller.

## Grenzen

- Größere Schrift gibt es über Strg und + des Browsers (steht in der Liste der Kürzel). Eine zweite Vergrößerung im Editor brächte nichts dazu.
- F11, Strg+S und ähnliche gehören im Editor dem Editor; Strg+N, Strg+T und Strg+W gibt kein Browser her.
- Klickt man bei „Oberfläche“ auf eine Anzeige, wählt der erste Klick das innerste Teil (bei der Karte die Nadel). Escape geht nach außen. Bereich K2.

## Gegenprobe

- `npx tsc --noEmit`, `npx vitest run tests/editor. tests/pack.` (527 Tests) und `npm run build`: ohne Fehler, nach dem Einmischen von claude/kind-ptolemy-tos089.
- `e2e/editor-bedienung.mjs`: alle Teile bestanden.
- `e2e/editor-zugang.mjs` am fertigen Bau hinter dem echten Dienst: bestanden, mit Begrüßung und Startseite.
- Die Läufe der übrigen Bereiche liefen vor dem Einmischen gegen diesen Stand. Teile, die dabei scheiterten, liefen einzeln noch einmal, die verdächtigen zum Vergleich auch am Stand vor der Abnahme (40cadd2c). Fünf scheiterten dort genauso: `animation` (Film nach dem Teil „schmal“, „dreh“ einzeln), `konsole-pruefen konsole` (Vorschläge beim Tippen), `messen-netz netz` (Paketverlust), `skripte-projekt skripte` (Leitung ins Leere) und `oberflaeche-material ui` (Text ersetzen). Sie gehören K2, K3 und K4. Nicht am alten Stand verglichen: „Papierkorn lässt sich verstärken“ (Material), „Gummiband“ und „Umwandeln“ (Animation).

## Abschluss

- `e2e/editor-bedienung.mjs` auf dem gemeinsamen Stand 98bdbe15: dreimal hintereinander 174 von 174, mit `URL=` ohne `?ruhig`. Dazu 548 Tests und die Typprüfung.
- „Zurücksetzen“ und „Nach dem Neuladen“ waren rot, weil `URL=` ohne `?ruhig` die Startseite als weiteren Reiter mitbrachte. Die Anordnung ändert sich nach dem Öffnen nicht mehr (alle 5 ms mitgeschrieben). Behoben für alle Läufe in `e2e/editor-adresse.mjs`.
- Der Klick auf „Welt“ in die Frist: nicht nachgestellt. In 14 Öffnungen baute sich das Menü nie neu auf, und nichts lag darüber. Gemessen ist aber, dass die ganze Seite beim Laden einer Szene ohne Grafikkarte 5 s stillsteht, bei drei Seiten zugleich 11 s. Der Lauf wartet deshalb bis zu 45 s auf einen Zustand und führt zwei statt drei Teile zugleich aus; die Prüfungen selbst sind unverändert.
