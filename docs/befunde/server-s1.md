# Server S1: Speicher bei Prüfung und Mission

@OFFEN@

**Ergebnis:** Prüft der Server eine Fassung, während zwei auf Mission sind, belegt er statt 436 bis 451 MiB jetzt höchstens 333 (zehn Läufe des Ablaufs aus `editor-engine-h2`). Auch mit einer zweiten Halle bleibt er unter 400 (höchstens 376, mit dem ausgelieferten Node). Die Welten laufen unverändert mit 60 Schritten je Sekunde. Keine Grenze wurde angehoben, keine Prüfung gelockert.

**Dabei gefunden:** Mit dem Node, das wir ausliefern (26.15.1), war es schlimmer, als der Test zeigt. Er läuft hier mit Node 22. Der alte Stand kam unter Node 26 bei der Prüfung neben der Mission auf 488 bis 497 MiB, mit der zweiten Halle auf 516, also über die weiche Grenze von 448. Alle Zahlen stehen darum für beide.

## Messstand

`node e2e/speicher-dienst.mjs` startet den gebauten Dienst mit den Grenzen und Rechten des Betriebs und spielt ohne Browser: echte Konten, echte Leitungen, echte Prüfung. Ein Lauf dauert gut eine Minute. Die Spitze zählt der Kern (`VmHWM`), es entgeht also nichts zwischen zwei Blicken. `--laeufe`, `--folge`, `--schwer`, `--gc`; das ausgelieferte Node mit `ECLIPSE_NODE=<pfad>`. Mehr als 400 MiB oder weniger als 55 Schritte je Sekunde gelten als Fehler.

## Woraus der Verbrauch bestand

Ruhender Dienst, alter Bau, Node 22: 285 MiB. Davon 49 das Programm Node selbst, 118 die Halden von V8, 110 der Speicher von `malloc`.

| Ursache | Beleg |
|---|---|
| **Quelltext doppelt breit, in jedem Faden.** Der Bau legte fast alles in eine Datei von 7,3 MB. 1816 Zeichen darin („, “, …) passen nicht in ein Byte, darum hielt V8 den ganzen Text mit zwei Bytes je Zeichen | `large_object` 14,7 MiB in Helfer und Halle, 16,1 im Hauptfaden. Nach Umschreibung in ASCII halb so viel |
| **Zerstückelter Rest vom Einlesen.** Node zerlegt jede Datei als Ganzes. Der Syntaxbaum einer so großen Datei ließ im Hauptfaden und im Helfer zusammen rund 100 MiB liegen, die niemand mehr nutzte | `malloc`-Bereiche 110 MiB, V8 meldete davon 15 in Benutzung. Derselbe Quelltext in Stücken: 12 MiB. Kürzen allein half nicht |
| **Kartenbau in Fäden, die keine Karten bauen.** Karten baut der Helfer. Hauptfaden und Hallen luden den Kartenbau trotzdem: über einen veralteten Import in `RoomWorld.ts`, der Hauptfaden außerdem über `jobs.ts`, aus dem er nur Pfade brauchte | geladener Quelltext vorher 8,5 und 8,2 MB, jetzt 4,5 und 5,4 |
| **Junge Halde des Helfers ohne Grenze** | 31,8 MiB belegt, 0,3 benutzt, nach einem Kartenbau (Node 26) |
| **Kopien des Inhalts.** Der Helfer merkt sich drei Fassungen, jede Halle eine, samt Aussehen und eingebetteten Bildern, die dort niemand liest | Fassungen mit gut 5 MB Bildern, Node 26: 426 MiB, ohne die Kopien 393 |

Kein Anteil am Problem:

- **Prüffaden:** Er endet sofort nach dem Urteil (Zahl der Fäden vor und nach der Prüfung gleich). Lebend hält er rund 45 MiB, seine Halde wächst auf höchstens 81 (Protokoll der Müllabfuhr). Er braucht alles, was er lädt, auch den Kartenbau.
- **Werkmeister:** rund 10 MiB.
- **SQLite und eingelesene Dateien:** stecken in den `malloc`-Bereichen; nach der Aufteilung sind es dort für alles zusammen 12 MiB. Einzeln habe ich SQLite nicht gemessen.
- **Passwortprüfung:** 32 MiB für 0,3 s, sichtbar beim Veröffentlichen. So gewollt (scrypt).
- **Umstieg und Prüfung zugleich:** Der Umstieg selbst kostet nur die Passwortprüfung.

## Änderungen

- `vite.server.config.ts`: Der Bau liefert Stücke bis rund 400 kB in reinem ASCII. Die Reihenfolge des Ladens bleibt die des Quelltexts (`strictExecutionOrder`), kein Faden lädt ein Stück mit Teilen, die er nicht braucht (`entriesAware`). Der Code bleibt lesbar, Fehlermeldungen nennen weiter Namen und Zeilen.
- `server/worker/paths.ts` und `thread.ts`: aus `jobs.ts` und `helper.ts` herausgelöst, Inhalt unverändert. `RoomWorld.ts` lädt den Kartenbau nicht mehr. Das Spiel im Browser arbeitet schon lange so.
- Helfer: junge Halde höchstens 16 MB, wie bei Prüfer und Halle. Seine Obergrenze von 160 MB bleibt.
- `rulesOf` (`src/pack/release/rules.ts`): Helfer und Hallen bekommen nur die Abschnitte, aus denen Regeln werden. Prüfung, Auslieferung und „Als Projekt öffnen“ sehen weiter alles.
- Tests: Der gebaute Dienst besteht aus kleinen ASCII-Stücken; Hauptfaden, Halle und Werkmeister laden keinen Kartenbau; Helfer und Hallen erhalten nur Regeln.

Unverändert: `src/sim`, Datenbankschema, alle Grenzen der Prüfung, Rollen und 404, Startskript und Unit. 144 Karten (12 Gebiete, 6 Startwerte, 2 Grade) sind mit altem und neuem Bau bitgleich.

## Zahlen

Spitzen in MiB, kleinste bis größte. Vorher 3 Läufe mit Node 22 und 2 mit Node 26, nachher je 10.

| Abschnitt | Node 22 vorher | nachher | Node 26 vorher | nachher |
|---|---|---|---|---|
| Ruhe | 277–284 | 150–154 | 294–297 | 168–174 |
| Prüfung allein | 379–393 | 263–271 | 413–415 | 296–318 |
| Mission zu zweit in einer Halle | 350–355 | 208–228 | 386–393 | 230–279 |
| **Prüfung während der Mission** | **437–445** | **311–331** | **488–497** | **338–354** |
| Umstieg während der Mission | 348–379 | 257–268 | 440–471 | 316–336 |
| Zweite Halle öffnet mitten in einer Prüfung | 430–453 | 329–350 | 478–516 | 355–376 |
| Zwei Hallen, Prüfung wartet | 413–421 | 270–288 | 448–475 | 302–321 |
| Eine Halle endet, Prüfung kommt dran | 437–451 | 320–345 | 475–490 | 345–366 |

Die letzte Änderung (`rulesOf`) kam nach diesen Reihen dazu; sie wirkt nur bei Fassungen mit Aussehen.

**Welten:** in jedem Abschnitt mit Spielern 60 bis 61 Schritte je Sekunde, Rechenzeit einer Mission 7 % eines Kerns (vorher 8). Auf einen einzigen Kern beschränkt, ebenfalls 60.

**Ablauf des Tests mit Browsern** (`editor-engine-h2.mjs spiel`, Zeile „Prüfung, während zwei auf Mission sind“): vorher 435 (eigener Lauf; gemeldet waren 436, 438, 449, 451), nachher zehn Läufe mit 309, 313, 313, 318, 319, 320, 322, 323, 324 und 333 MiB, die Welt dabei mit 59 bis 63 Schritten je Sekunde.

**Zwei Hallen:** Jede Halle kostet 50 bis 70 MiB. Eine Prüfung läuft nie neben zweien; öffnet die zweite währenddessen, bricht sie ab, wartet und kommt dran, sobald eine Halle zu Ende ist. Der Messstand prüft das.

**Nichts bleibt liegen:** je 14 Veröffentlichungen hintereinander, eine Halle offen. Stand nach jeder mit Node 22 zwischen 230 und 254 MiB (erste 239, letzte 235), mit Node 26 zwischen 308 und 335 (erste 318, letzte 316). Spitzen dabei höchstens 343 und 377.

## Verworfen

- **Code kürzen** (Leerraum oder Namen): in Ruhe kein messbarer Gewinn, unter Last höchstens 9 MiB, einmal sogar mehr. Dafür wären Fehlermeldungen kaum noch lesbar.
- **Jedes Modul als eigene Datei:** rund 30 MiB mehr als Stücke. Stücke ohne feste Reihenfolge starten gar nicht, weil sich Module im Kreis brauchen.
- **Karten in der Prüfung stückweise vergleichen** statt als ein Text: 2 bis 3 MiB weniger Halde, Spitze im Rauschen. Dafür ändere ich die Prüfung nicht.
- **`--no-memory-pool-share-memory-on-teardown`:** Ab Node 26 schenkt ein beendeter Faden seinen Speicher den übrigen. Darum steht der Dienst dort nach einer Prüfung rund 55 MiB höher, bis der nächste Faden ihn verbraucht. Der Schalter verhindert das, aber nur auf der Befehlszeile, und die Spitze bleibt gleich. Kennt ein späteres Node ihn nicht mehr, startet der Dienst nicht.
- **Andere Einstellungen für `malloc`:** kleinere Schwelle 13 MiB weniger, mit gekürztem Code sogar mehr. Die Aufteilung behebt die Ursache.

## Offen

- **Sehr große Fassungen:** Mit gut 5 MB eingebetteten Bildern (erlaubt sind 8 MB Text) steigt der Dienst unter Node 26 auf bis zu 402 MiB, ein Lauf. Unter der weichen Grenze, aber knapp über dem Ziel.
- **Der Test prüft nicht das ausgelieferte Node.** Ohne `ECLIPSE_NODE` läuft `editor-engine-h2` mit dem Node des Rechners und misst zu wenig. Lohnend vor jeder Auslieferung: derselbe Lauf mit dem Node aus dem Paket.
- Nicht geprüft: ein echter Server, die systemd-Unit mit ihren echten Grenzen, vier volle Missionen neben einer Prüfung.

## Geprüft

- Typprüfung und Bau (Spiel, Editor, Server) ohne Fehler.
- Volle Testreihe in acht Teilen: 14.353 bestanden, kein Fehlschlag, 8 übersprungen (waren es schon vorher, hier kam keiner dazu).
- `editor-engine-h2` vollständig: mit Node 22 und mit Node 26.15.1 samt Schranke „Alles in Ordnung“, höchstens 316 und 351 MiB. Ein weiterer voller Lauf mit Node 22, gleichzeitig mit dem von Node 26, lief im Teil `editor` bei einem Klick in die Zeitgrenze von 20 s. Allein ging derselbe Teil danach dreimal durch; ich werte es als Überlast durch zwei Browser ohne Grafikkarte.
- Im vollen Lauf mit Node 22 zeigte der Browser neben der Prüfung einmal 55 Schritte je Sekunde, während schon der nächste Browserlauf begann. Zwei ungestörte Läufe danach: 59 und 63, Speicher 325 und 314.
- `editor-trennung` ohne Befund, `coop` ebenso.
