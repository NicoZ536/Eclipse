# Abnahme K5: Sicherheit, Trennung, Last

Geprüft gegen den Auftrag (docs/debugging/AUFTRAG.md, Abschnitte 2, 3, 24 und 26). Alle Angriffe liefen nur gegen den selbst gestarteten Dienst auf diesem Rechner. „Lauf“ meint `e2e/editor-trennung.mjs` (12 Schritte) und `e2e/editor-zugang.mjs` im fertigen Bau hinter dem echten Dienst.

## Abschnitt 2: Berechtigung

| Zeile des Auftrags | Stand | Wie ausgelöst | Woran erkannt |
|---|---|---|---|
| Nur `NicoZ536` hat Zugriff | geht | Gast, fremdes Konto, richtiger Name ohne Rolle, Schreibweisen (klein, groß, kyrillisch, unsichtbare Zeichen), neues Konto gleichen Namens | überall 404; `tests/server.dev.test.ts`, `tests/server.dev.angriff.test.ts` |
| 2.1 Menüpunkt nur für ihn | geht | Hauptmenü ohne Rolle, mit Rolle, am Telefon | Lauf: Eintrag steht nur mit Rolle am Rechner |
| 2.1 Alle anderen sehen das bisherige Menü | geht | fremdes Konto | Lauf |
| 2.2 Keine zusätzlichen Spielbefehle, keine Adminfunktionen | geht | Rolle in Spiel, Server und Mehrspieler gesucht | `dev` wird im Spiel nur für den Menüpunkt gelesen; Simulation, Räume, Beute und Konten fragen sie nirgends |
| 2.2 Keine versteckten Vorteile | geht | Held in der Zuflucht vor und nach dem Editor, dazwischen Stufe 30, 9.999 Leben, 99.999 Gold, Schwerkraft 0,3 im Sandkasten | Werte, Halbmesser, Tränke und Fähigkeiten gleich |
| 2.2 Keine Debugging-Eingriffe außerhalb des Editors | geht | normales Spiel nach dem Verlassen | keine Datei aus `editor/` geladen, kein Werkzeug im Fenster |
| 2.2 Keine Übernahme von Debugging-Zuständen | geht | Browserspeicher, Sitzungsspeicher, Datenbanken, Zwischenspeicher, Service Worker, Kekse und Fenstername vor und nach dem Editor verglichen | Zeichen für Zeichen gleich; Spuren nur unter `eclipse-editor…` und `rogue-duo-eclipse:editor-sandkasten` |
| 2.2 Keine Beeinflussung anderer Spieler | geht | im Rahmen des Spiels: `fetch` (auch kodiert), Schreiben, WebSocket, XHR, EventSource, BroadcastChannel, Beacon | alles gesperrt, keine Leitung offen; Gruppe und Spielstand unverändert |
| 2.3 Zentrales Berechtigungssystem | geht | jede Seite, Datei und Schnittstelle | eine Prüfung je Weg (`devOnly`, `dev()`), dazu prüft jede Methode der Ablage selbst |
| 2.3 Nicht nur ausgeblendet | geht | Adressen direkt aufgerufen | 404 vom Server |
| 2.3 Alle Zugriffe geprüft | geht | 19 Pfadtricks × 6 Kopfzeilensätze × 3 Vorsätze, Entzug, Abmelden, `If-None-Match`, Teilabruf, fremder Ursprung | nie Inhalt, nie 304 oder 206; Schreiben von fremden Seiten 403 |
| 2.3 Grenzen dokumentiert, vorhandene Anmeldung benutzt | geht | gelesen | `docs/debugging/SICHERHEIT.md` |
| 2.4 Nur am Computer | geht | dasselbe Konto mit Kennung eines iPhones | 404 und kein Menüpunkt. Grenze: Die Kennung ist fälschbar; sie ist Bedienung, kein Schutz |

## Abschnitt 3: Integration

Die Regeln der Zusammenarbeit liegen bei der Leitung. Geprüft ist die Sicherheit des Ergebnisses: alle Änderungen seit `d47bddfc` außerhalb von `src/editor`, siehe unten.

## Abschnitt 24: Technische Umsetzung

| Zeile | Stand | Beleg |
|---|---|---|
| Auf den vorhandenen Systemen gebaut, keine Attrappe | geht | der Rahmen startet das echte Spiel; Eingriffe ändern es sichtbar (Lauf) |
| Modularität, klare Schnittstellen | geht | `tests/editor.grenzen.test.ts`: Das Spiel lädt nie aus `src/editor` |
| Performance, normales Spiel nicht belastet | geht | Messung unten |
| Fehlerbehandlung | geht | kaputtes Projekt, Zustand und Aufzeichnung melden sich verständlich und lassen den bisherigen Stand stehen |
| Typsicherheit, minimale Abhängigkeiten | geht | Typprüfung ohne Fehler; keine neue Abhängigkeit |
| Rückwärtskompatibilität | geht | Spielverlauf bitgleich; ohne Inhaltspaket bleibt die Anmeldung am Raum wie zuvor |

## Abschnitt 26: Entwicklungsqualität

| Punkt | Stand | Beleg im Bereich |
|---|---|---|
| 1 und 2: umgesetzt und mit dem Spielsystem verbunden | geht | Läufe |
| 3: Fehler sinnvoll behandelt | geht | siehe Funde 3, 5, 6, 9 |
| 4: Berechtigungen | geht | Abschnitt 2 |
| 5: getestet | geht | `server.dev.angriff`, `editor.fremde-dateien`, `pack.einspielen`, `editor.core`; Lauf `editor-trennung` |
| 6: dokumentiert | geht | dieser Bericht, `SICHERHEIT.md` |

## Funde, alle behoben

| Nr. | Was möglich war | Jetzt |
|---|---|---|
| 1 | **Eine Aufzeichnung oder Prüfung aus fremder Hand führte beim Abspielen jeden Editor-Befehl aus**, auch `project.new`, `save.delete` oder `map.delete`. Die Sperrliste galt nur beim Aufnehmen. | `safeFromFile` in `core/commands.ts` gilt beim Aufnehmen, Abspielen und in Prüfungen, auch innerhalb von Kurzbefehlen. Gesperrtes wird genannt. |
| 2 | **Ein SVG mit Skript ließ sich einspielen** und hätte, direkt aufgerufen, unter der Adresse des Spiels mit der Anmeldung des Besuchers gelaufen. Die Prüfung im Editor übersah außerdem Namensräume, kodierte Zeichen und `xml-stylesheet`. | Eine gemeinsame strengere Prüfung für Editor und Einspielen; dazu schickt der Server jedes SVG mit einer Regel, die Skripte verbietet. |
| 3 | Eine kaputte Projektdatei verwarf erst das offene Projekt und meldete dann den Fehler. | Erst prüfen, dann ersetzen. |
| 4 | Zahlen wie 1e12 in fremden Szenen und Umgebungen gingen ungeprüft in Kartenbau, Kollisionsraster, Wellen und Partikel. | Grenzen je Wert, dazu Höchstzahlen und Gesamtfläche. |
| 5 | Ein Testzustand, der mitten im Laden scheitert, ließ eine halbe Welt zurück. | Die vorige Lage kommt zurück. Unvollständige Angaben fallen schon beim Einlesen auf. |
| 6 | Verflochtene Zustände und Textvorlagen mit vielen Zahlen konnten Editor und Oberfläche anhalten. | Obergrenze für die Anzeige; Textvergleich ohne regulären Ausdruck. |
| 7 | Gesperrte Editorseiten trugen andere Kopfzeilen als fehlende, die Schnittstelle löschte bei abgelaufener Anmeldung den Keks. Beides verriet, dass es dort etwas gibt. | Antwort in allen Kopfzeilen gleich. |
| 8 | Einspielen: folgte Verweisen aus den Zielordnern heraus, schrieb ohne Netz mitten in den alten Stand, kannte keine Größengrenze und lief bei einer hängenden Probe endlos. | Verweise und Unterordner werden abgelehnt, Schreiben über Zwischendateien, 200 MB Grenze, Abbruch nach 5 Minuten. |
| 9 | „Server nicht erreichbar“ nach dem Speichern, obwohl alles dort lag: Die Selbstsicherung war dazwischengekommen. | Verglichen wird der Inhalt, nicht der Zeitpunkt. |
| 10 | Der Sandkasten teilte sich den Browserspeicher unbegrenzt mit dem echten Spielstand und hätte dessen Sicherungen verdrängen können. | Höchstens 1 Million Zeichen; Größeres liegt nur in seiner eigenen Datenbank. |
| 11 | Im normalen Spiel stand der Name der Figur im Shadertext. Derselbe Shader sah so je nach zuerst gezeigter Figur anders aus, was den Zwischenspeicher des Browsers schwächt. | Der Name liegt neben dem Material. Aus dem Quelltext abgeleitet, die Wirkung ist nicht gemessen. |

## Eingriffe in den Spielkern

Zeile für Zeile durchgesehen: `server`, `src/app`, `audio`, `contracts`, `core`, `data`, `meta`, `net`, `render`, `sim`, `main.ts`.

- **Schalter:** `World.born`, `World.lap`, `insight.ear`, `RULES`, `TEMPERS`, `GIFT`, `swaps`, `SWAYS` und `setTouch` sind im Spiel leer oder neutral. Gesetzt werden sie nur von `src/pack` und `src/editor`; keine Nachricht aus dem Netz erreicht sie.
- **Mitspieler:** Die Welt rechnet auf dem Server. Regeln je Figur (`mem.body`, `mem.temper`) gelten nur bei `live`, und das ist dort immer aus. Neu in der Begrüßung ist nur `pack`; passt es nicht, lehnt der Raum ab. Die neuen Ereignisse `cue` und `script` wertet das Spiel ohne Inhaltspaket nicht aus.
- **Gleicher Verlauf:** 22 Kämpfe (elf Gebiete, allein und zu viert, mit Boss), je 1.800 Schritte. Alle 132 Prüfsummen aus Zustand und Ereignissen gleich, vor und nach den Korrekturen.

## Last im normalen Spiel

| Größe | vor dem Editor | jetzt | Unterschied |
|---|---|---|---|
| Rechenzeit je Schritt, gebündelt wie im Bau | 152,8 µs | 155,2 µs | +1,5 %; dieselbe Fassung gegen sich selbst streut um 2 % |
| Start bis zum Titel, Median aus 6 | 2.713 ms | 2.746 ms | innerhalb der Streuung (2.498 bis 2.832) |
| JavaScript bis zum Titel, entpackt | 6.610.084 | 6.616.665 | +6,6 kB (0,1 %) |
| Regelteil gepackt | 644.809 | 646.256 | +1,4 kB |
| Dateien bis zum Titel | 31 | 31 | keine |

Der Bau des Editors verändert keine Datei des Spiels (Prüfsummen verglichen). Der verbleibende Zuwachs sind die Meldestellen der KI und die Stellschrauben der Physik; sie herauszunehmen hieße, zwei Fassungen der Regeln zu pflegen.

## Grenzen

- **Shadertext in fremden Projekten:** Ein Shader kann die Grafikkarte auslasten, und das lässt sich vorab nicht erkennen. Der Browser bricht ihn ab; er erreicht weder Netz noch Speicher. Fremde Projekte mit Shadern vor dem Einspielen ansehen.
- **Fremde Prüfungen und Aufzeichnungen** dürfen weiterhin Werte im Projekt ändern, die sich mit Rückgängig zurücknehmen lassen (etwa `balance.set`).
- **Kennung des Telefons, öffentlicher Quelltext, Besitz des Passworts:** wie in `SICHERHEIT.md` beschrieben.

## Prüfungen zum Abschluss

- `tsc --noEmit` und `npm run build`: ohne Fehler.
- `tests/editor.*` 307, `tests/pack.*` 156, `tests/server.*` 114 grün; 3 übersprungen (`server.webserver` braucht einen installierten Webserver, der hier fehlt).
- Mehrspieler, Menü und Kollision 223, Figurenmaterial und Beschworene 173 grün. Der vollständige Figurenblock (82 Dateien) lief nach 20 Minuten in die Zeitgrenze, bis dahin 624 bestandene Tests und kein Fehler; der Rest davon ist hier nicht gelaufen.
- `e2e/editor-zugang.mjs` 16 von 16, `e2e/editor-trennung.mjs` 12 von 12 Schritten. Ein früherer Durchgang des Trennungslaufs lief beim Laden der Zuflucht in die Zeitgrenze, während nebenher gebaut wurde; er trat danach nicht wieder auf.

## Nachprüfung auf dem gemeinsamen Stand (c97fa4af)

Alle Läufe wiederholt: Zugang 16 von 16, Trennung 13 von 13 Schritten, Editor, Inhaltspaket und Entwicklerzugang 513 Tests grün, Typprüfung und Bau ohne Fehler. Die Lastmessung stammt vom Stand vor der Zusammenführung.

**Aufzeichnungen (K3):** Die Befehlssperre hält. Eine echte Aufnahme, um `project.new`, `project.save`, `state.delete`, `save.reset` und `editor.leave` ergänzt, löscht und ersetzt beim Abspielen nichts. Neu ist der Eingriff von Hand (`patches`), der einen ganzen Weltstand aus der Datei trägt. Daran zwei Funde, behoben:

| Nr. | Was möglich war | Jetzt |
|---|---|---|
| 12 | Ein beschädigter Eingriff baute die Welt halb um, und die Wiedergabe lief darauf weiter. | Zurück zum letzten Haltepunkt, die Wiedergabe endet mit Zeitpunkt und Grund. |
| 13 | Die Schalter einer Aufnahme (`mode`) kamen ungeprüft aus der Datei, die Zahl der Eingriffe war beim Einlesen unbegrenzt. | Nur Listen der erwarteten Art und bekannte Namen, höchstens 200 Eingriffe. |

**Skripte (K4):** Eigene Animationen, Schlösser und Bereiche führen nur Vorhandenes aus; Verweise laufen über feste Tabellen, kein Weg zu Editor-Befehlen.

| Nr. | Was möglich war | Jetzt |
|---|---|---|
| 14 | Der Animationsname `own:constructor` traf eine eingebaute Eigenschaft und warf bei jedem Aufruf einen Fehler. | Nur eigene Einträge zählen. |

Nebenbei gesehen, fremder Bereich: Im Fenster „Testzustände“ ist der Knopf „Laden“ in schmaler Spalte (rund 250 px) links abgeschnitten.

## Zweite Nachprüfung (d708fca4 samt K1 bis deb95aca)

Zugang 16 von 16, Trennung 13 von 13; Editor, Inhaltspaket und Server 646 Tests grün, 3 übersprungen (Webserver fehlt hier). Typprüfung und Bau ohne Fehler. Die Last ist nicht neu gemessen.

- **Eigene Werte an Spawnpunkten (K1):** Leben, Schaden, Tempo und Rüstung werden beim Einlesen und noch einmal beim Anwenden begrenzt (10 Mio., 100.000, 40 m/s, 100.000). Unendlich, Listen und Objekte lehnt die Prüfung ab, Text zählt nicht. Mit 24 Gegnern, 50 Wellen und unsinnigen Werten läuft die Welt weiter. Kein Fund.
- **Rettung beschädigter Projekte (K3):** `Project.sift` prüft jeden Abschnitt einzeln mit derselben Prüfung wie der Import, nennt jeden beschädigten und lässt ihn weg. Von selbst ersetzt es nichts; „Ganz übernehmen“ läuft noch einmal durch die volle Prüfung. Abschnitte, die diese Fassung nicht kennt, bleiben wie bisher ungeprüft liegen und werden nirgends angewendet. Kein Fund.
- **Zusammenführung:** Beide Seiten hatten den Abbruch bei beschädigten Eingriffen gelöst. Behalten ist die Fassung, die zum letzten Haltepunkt zurückkehrt.

## Generalprobe: Tag der Freischaltung

Lauf `e2e/editor-freischaltung.mjs`, 19 von 19 Schritten (zuletzt am 1.1. gegen den heutigen Stand; seit H2 ergänzt die neue Fassung die Datenbank dabei auf Schema 5). Die Angaben unten stammen vom ersten Lauf. Ausgangspunkt war Fassung 82 (`d47bddfc`), selbst gebaut und gestartet, mit zwei Konten und einem Spielstand; ihre Datenbank hat Schema 4. Die neue Fassung lief auf einer Kopie davon.

Auf dem Server, in dieser Reihenfolge:

```
eclipse status                      # Schema 4, Zahl der Konten merken
eclipse aktualisieren <Paket>       # sichert, probt auf der Sicherung, schaltet um
eclipse status                      # Schema 4, gleiche Zahl der Konten
eclipse entwickler                  # „Entwicklerrolle nicht vergeben.“
eclipse entwickler an               # „Entwicklerrolle vergeben.“
```

Dann am Computer: Spiel neu laden, als `NicoZ536` anmelden, „Debugging-Modus“ im Hauptmenü wählen, etwas ändern, Strg+S, Namen vergeben, Seite neu laden. Das Projekt ist wieder da.

Schließen, jederzeit:

```
eclipse entwickler aus              # „Entwicklerrolle nicht vergeben.“
```

| Beobachtet | Ergebnis |
|---|---|
| Probe auf der Sicherung | „Schema 4 · 2 Konten“, keine Umstellung der Datenbank nötig |
| Anmelden über die Oberfläche in einem frischen Browser | geht mit dem alten Passwort, Spielstand Zeichen für Zeichen gleich |
| Vor der Freigabe | kein Menüpunkt, alle Adressen 404 |
| Nach der Freigabe | Der Menüpunkt erscheint **erst nach dem Neuladen** der Spielseite |
| Nach `aus` | Schnittstelle sofort zu, auch im offenen Editor; Seite 404, Menüpunkt fort, Spielstand gleich |
| Erneut `an` | Das Projekt ist noch da |

Gibt es das Konto noch nicht, meldet `eclipse entwickler`, dass es fehlt: erst im Spiel registrieren, dann freigeben.

**Nicht geprobt:** Der Lauf ruft das Werkzeug hinter `eclipse` direkt auf (`node dist-server/steuerung.mjs …`). Das Umschalten durch `eclipse aktualisieren` selbst braucht systemd und lief hier nicht; nachgestellt sind Sicherung, Probe, Anhalten, Kopie und Neustart.

Wiederholen: Fassung 82 in einen eigenen Ordner auschecken, dort `npx vite build` und `npm run server:build`, hier `npm run build && npm run server:build`, dann `node e2e/editor-freischaltung.mjs <Ordner>`.
