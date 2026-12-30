# Abnahme K3: spiel-pruefen

Abschnitte 11, 15, 18, 21, 22 und 23. Geprüft im echten Browser (Chromium) mit Maus und Tastatur; die Wirkung wurde im laufenden Spiel nachgelesen, nicht an der Oberfläche.

Läufe: `node e2e/editor-abnahme-k3.mjs [verlauf|konsole|spielstaende|gameplay|probe|arten|brueche|druck]` (A), `node e2e/editor-spiel.mjs` (S), `node e2e/editor-konsole-pruefen.mjs` (K). Vorher `npm run dev`. „Lauf“ nennt, wo die Zeile bedient wird.

## Ergebnis auf dem gemeinsamen Stand

| Lauf | Ergebnis |
|---|---|
| `editor-spiel.mjs`, vollständig | 95 von 95, keine Fehler im Browser |
| `editor-konsole-pruefen.mjs`, vollständig | 80 von 80 |
| `editor-abnahme-k3.mjs`, vollständig | 233 von 233 |
| `vitest` (Editor, Paket, Entwicklerserver) | 578 Prüfungen bestanden |
| `tsc`, `npm run build` | ohne Fehler |

Die drei Browserläufe liefen mit zwei bis drei Spielen zugleich auf vier Kernen ohne Grafikkarte. `DROSSEL=4` macht jeden Lauf auf Wunsch viermal so langsam. Wie viele Abschnitte zugleich laufen, richtet sich in den beiden letzten nach den Kernen.

## 11 Gameplay Editor

| Zeile | Stand | Ausgelöst | Wirkung erkannt an | Lauf |
|---|---|---|---|---|
| Spieler teleportieren | geht | Umschalt+T und Klick ins Bild, Zielliste, `player.teleport` | Ort des Wanderers; Strg+Z bringt ihn auf den Zentimeter zurück | S spieler, welt; A konsole |
| Spielerwerte bearbeiten | geht | Felder im Reiter „Spieler“ | Kampfwerte der Figur, bleiben nach Levelwechsel | S spieler |
| Geschwindigkeit verändern | geht | Feld „Lauftempo“, `player.setSpeed` | `moveSpeed` der Figur | S spieler, A konsole |
| Unverwundbarkeit | geht | Schalter, Umschalt+F5 | 50 Schaden ändern das Leben nicht; Hinweis im Bild | S spieler |
| Lebenspunkte bearbeiten | geht | Feld, Umschalt+F3, `player.setHealth` | Leben der Figur | S, A gameplay |
| Ressourcen hinzufügen | geht | „+1000“, Feld | Vorrat im Spielstand des Sandkastens | A gameplay |
| Ressourcen entfernen | geht | Feld, „Leeren“ | ebenso | A gameplay |
| Inventar verändern | geht | Ziehen auf den Platz, Kontextmenü, Doppelklick | Ausrüstung in der Simulation | S gepaeck |
| Gegenstände erstellen | geht | Katalog, „Ins Gepäck geben“ | Gepäck des Wanderers | S gepaeck |
| Gegenstände entfernen | geht | Entf | Gepäck | S gepaeck |
| Fähigkeiten freischalten | geht | Reiter „Können“ | Fähigkeit im Spielstand, auf Platz 1 gezogen | S koennen |
| Cooldowns zurücksetzen | geht | Knopf, Umschalt+R | Abklingzeiten der Figur leer, Strg+Z holt sie zurück | A gameplay |
| Quests starten | geht | Fortschritt, Abspielzeichen am Kapitel | laufende Szene mit diesem Auftrag | A gameplay |
| Quests abschließen | geht | „Auftrag abschließen“, „Schritt überspringen“ | Auftrag der Welt erfüllt | A gameplay, S welt |
| Quests zurücksetzen | geht | „Von vorn“, Kapitel zurücksetzen | Auftrag wieder offen | A gameplay, S fortschritt |
| Level wechseln | geht | „Szene wählen …“ mit Startwert | anderes Gebiet, gewählter Startwert | A gameplay |
| Spielzeit verändern | geht | „Zeit dieses Laufs“, „Spielzeit gesamt“ | Uhr des Laufs, Spielzeit des Wanderers | A gameplay |
| Spielgeschwindigkeit verändern | geht | „Spieltempo“, `game.setTimeScale` | Schritte je Sekunde an der Uhr des Rechners: 0,2× gegen 0,8× | A gameplay |
| Bereich für Testzustände | geht | Fenster „Testzustände“ | Liste, Bilder, Schnellplätze | S staende |
| Situationen speichern und wiederherstellen | geht | Strg+1, 1, „Lage sichern“, Doppelklick | Prüfsumme der ganzen Welt samt Zufall gleich, auch nach Neuladen und aus einer Datei in einem fremden Editor | S staende, A gameplay, probe |

## 15 Savegame Editor

| Zeile | Stand | Ausgelöst | Wirkung erkannt an | Lauf |
|---|---|---|---|---|
| auflisten | geht | Fenster „Spielstände“ | Sandkasten, Kopien, echter Stand, Sicherungen | A spielstaende |
| untersuchen | geht | Übersicht, Rohdaten, Prüfung | Werte stimmen mit dem Stand überein | S spielstaende |
| laden | geht | „Laden“, Doppelklick | Vorräte, Gepäck, Startwert und genauer Ort im Spiel | A, S spielstaende |
| sichern | geht | „Sichern“ | Dokument auf dem Server | A spielstaende |
| duplizieren | geht | „Verdoppeln“ | zweite Kopie | A spielstaende |
| zurücksetzen | geht | Menü, zwei Arten | Stand wie beim Anlegen oder ganz neu; rücknehmbar | A, S spielstaende |
| löschen | geht, neu rücknehmbar | Entf | Kopie fort; Strg+Z bringt sie vollständig zurück | A spielstaende |
| Spielerposition verändern | geht | „Position“, „Jetzigen Ort übernehmen“ | Ort nach dem Laden | A spielstaende |
| Inventar bearbeiten | geht | Reiter „Gepäck“ der Kopie | Inhalt auf dem Server | A spielstaende |
| Ressourcen bearbeiten | geht | Reiter „Vorräte“ der Kopie | ebenso; der laufende Stand bleibt unberührt | A spielstaende |
| Fortschritt bearbeiten | geht | Reiter „Fortschritt“ der Kopie | ebenso | A spielstaende |
| reguläre Stände schützen | geht | Menü, Entf, F2, `save.delete`, `save.reset` am echten Stand | nichts davon möglich; siehe „Nachweis“ | A spielstaende, probe |

## 18 Debug Console

| Zeile | Stand | Ausgelöst | Wirkung erkannt an | Lauf |
|---|---|---|---|---|
| Befehle eingeben | geht | Tastatur, mehrere mit `;` | Wirkung im Spiel | K, A konsole |
| Autovervollständigung | geht | Tab | `player.teleport()` mit Schreibmarke in der Klammer | A konsole |
| Befehlsvorschläge | geht, Reihenfolge verbessert | tippen | Benutztes zuerst, dann der Spieler | A konsole |
| Befehlsverlauf | geht | Pfeil hoch, nach Neustart | letzte Eingaben | K, A konsole |
| Suchfunktion | geht | Meldungen, Befehlsliste | gefilterte Zeilen | K |
| Fehlermeldungen | geht | zwölf falsche Eingaben | Grund in einem Satz, Welt unverändert | A konsole |
| Kategorien | geht | Infozeichen | Befehle nach Gruppen | A konsole |
| Ergebnisse kopieren | geht | Kopierzeichen | Zwischenablage | A, K |
| alle 13 Beispielbefehle | geht | wörtlich wie im Auftrag eingetippt | Ort, Leben, Tempo, Tageszeit, Figur, Uhr … | A konsole |
| echte Command Registry | geht | Befehlsliste, Suche, Tasten | ein Register für alles | `tests/editor.core` |
| keine unsichere Ausführung | geht | `alert(1)`, `=1+1`, `__proto__` | abgewiesen | A, K |

`animation.play(name)` kannte nur eigene Bewegungen aus dem Projekt; jetzt gehen auch die eingebauten (`animation.play(victory)`).

## 21 Event und Bug Recorder

| Zeile | Stand | Ausgelöst | Wirkung erkannt an | Lauf |
|---|---|---|---|---|
| Spielerbewegungen, Kollisionen, Trigger, Animationen, KI-Entscheidungen, Gameplay-Events, Fehler, Variablenänderungen | gehen alle acht | laufen, anstoßen, kämpfen, Raum betreten, Fehler, „Werte beobachten“ | Einträge jeder Art im abgelegten Band | A arten |
| starten, stoppen | geht, auch sofort nach dem Laden eines Zustands | „Aufnehmen“, „Beenden“ | Aufnahme auf dem Server | A probe |
| Ereignisse durchsuchen | geht | Suchfeld | passende Zeilen | K aufzeichnung |
| zeitliche Abläufe ansehen | geht | neun Spuren, Klick, Karte | Marke und Orte der Figuren | K aufzeichnung |
| Fehler reproduzieren | geht, jetzt auch mit Eingriffen von Hand | „Im Spiel abspielen“ | Quersumme jedes Schritts gleich | A probe |
| Zustände erneut abspielen | geht | „Hierher springen“, Einzelschritt, „Ab hier selbst spielen“ | Schritt der Welt | K aufzeichnung |
| exportieren | geht | Datei, Fehlerbericht | in einem fremden Editor wieder geladen | A probe |
| Ringpuffer vor einem Fehler | geht | Absturz im Spiel, „Das war ein Fehler“ | Sekunden davor von selbst gesichert | K aufzeichnung |

## 22 Test & Simulation Center

| Zeile | Stand | Ausgelöst | Wirkung erkannt an | Lauf |
|---|---|---|---|---|
| erstellen, speichern | geht | Bausteine, aus Aufnahme, eigene Handlungen | Dokument auf dem Server | K pruefungen, A probe |
| ausführen | geht | einzeln, Auswahl, „Alle“ | Spiel spielt die Prüfung | K, A arten |
| wiederholen | geht, neu: beliebig oft | rechte Taste, `tests.run "…" 20` | zehn Durchgänge im Bericht | A probe |
| Testzustände speichern | geht | Baustein „Testzustand laden“, Aufnahme ab Zustand | Prüfung beginnt bitgleich | A probe |
| Testberichte | geht | jeder Lauf, als Seite sichern und laden | Bericht | A probe |
| Fehler protokollieren | geht | Fehlschlag | Grund, Meldungen, Aufzeichnung dazu | K pruefungen |
| Testläufe vergleichen | geht, neu mit Quoten | „Vergleichen mit“ | „10 von 10“ gegen „0 von 3“ mit erstem abweichenden Schritt | A probe |
| Spawn, Kollision, Bewegung, Animation, KI, Multiplayer, Performance, UI | gehen alle acht | „Alle“ | 13 von 13 mitgelieferten Prüfungen bestanden | A arten |
| Step-by-Step | geht | F7, Schrittbetrieb mit Alt+Eingabe | genau ein Schritt, genau ein Baustein | K, A brueche |

## 23 Snapshots, Undo und Redo

| Zeile | Stand | Ausgelöst | Wirkung erkannt an | Lauf |
|---|---|---|---|---|
| Undo, Redo | geht | Strg+Z, Strg+Umschalt+Z, auch fünfmal ohne Pause über vier Fenster | Prüfsumme der Welt und Projekt wie davor | A verlauf |
| Änderungshistorie | geht, erweitert | Fenster „Verlauf“ | Werte, Art, Suche, Sprung an jede Stelle | A verlauf |
| Snapshots | geht | Stand festhalten, Lage sichern, `debug.snapshot` | abgelegt | A verlauf, konsole |
| Zustandsvergleiche | geht | Projektstände, Testzustände, Spielstände, `debug.diff` | genannte Unterschiede | A, S |
| Wiederherstellung | geht, neu: `debug.restore`, verlassene Wege | Klick | Prüfsumme gleich | A verlauf, konsole |
| temporäre Änderungen | geht, neu gekennzeichnet | „Sandkasten“ im Verlauf | nach dem Neuladen fort | A verlauf |
| gespeicherte Debugging-Projekte | geht | Strg+S, Neuladen | Projekt wieder da | A verlauf |
| dauerhafte Änderungen | geht, neu gekennzeichnet | „Projekt“ im Verlauf | nach dem Neuladen da | A verlauf |
| jederzeit zurück | geht, vorher nicht | Szenenwechsel, Strg+R, Prüfung, Wiedergabe, „Spiel ganz neu laden“ | Lage davor bitgleich | A verlauf, brueche |
| Sicherung vor Destruktivem | geht, vorher teilweise | Löschen und Überschreiben von Zuständen, Schnellplätzen, Kopien, Aufzeichnungen, Berichten | Strg+Z holt es zurück | A gameplay, spielstaende |
| nichts überschreibt reguläre Spieldaten | geht | alle Bedienungen | siehe „Nachweis“ | A spielstaende, probe |

## Probe aufs Ganze

Lauf `probe`: angeschlagener Wanderer und drei Gegner von Hand gebaut, als Zustand gesichert, daraus aufgenommen, mitten in der Aufnahme Leben und Tempo geändert und Unverwundbar an- und ausgeschaltet. Die Wiedergabe stimmt in jedem Schritt. Daraus eine Prüfung: 10 von 10 bestanden. Danach zwei Fähigkeiten im Projekt verändert: 0 von 3, der Vergleich nennt Quoten und ersten abweichenden Schritt. Zustand, Aufnahme, Fehlerbericht, Prüfung, Bericht, Spielstand und Projekt exportiert. Prüfung, Bericht, Aufnahme, Fehlerbericht und Zustand in einen fremden, leeren Editor geladen: Die Prüfung besteht dort, der Zustand hat dieselbe Prüfsumme.

## Nachweis: echte Spielstände bleiben unverändert

Vor den Läufen `spielstaende` und `probe` entstehen Spielstände des normalen Spiels, wie es sie selbst schreibt: Gast und Konto, in IndexedDB und localStorage, dazu Einstellungen. Danach werden alle Schlüssel außerhalb des Editors verglichen: Byte für Byte gleich. Der nachgestellte Server nimmt für echte Stände nur GET an und hält jeden anderen Zugriff fest; es gab keinen, und sein Stand blieb gleich. Die Rechte des wirklichen Servers prüft `tests/server.dev.test.ts`.

## Gefunden und behoben

- **Verlauf klemmte:** Nach „Spiel ganz neu laden“ scheiterte Rückgängig für immer an einem Schritt, und das Spiel lief mit einer Welt aus dem alten Rahmen weiter. Lagen im Verlauf überstehen das Neuladen jetzt, und ein gescheiterter Schritt wird beim nächsten Mal übergangen.
- **Schnelles Strg+Z** verlor Schritte, solange der vorige noch lief. Sie warten jetzt.
- **Fremde Szene:** Rückgängig verstellte Figuren einer anderen Szene, die zufällig dieselbe Nummer trugen.
- **Szenenwechsel, Strg+R, Prüfung und Wiedergabe** kosteten die laufende Lage ohne Weg zurück.
- **Unwiderruflich** waren Löschen, Überschreiben und Umbenennen von Testzuständen und Kopien, belegte Schnellplätze und Umbenennen von Aufzeichnungen.
- **Eingriffe von Hand** ließen sich nicht nachspielen; eigene Schalter wie Unverwundbar verfälschten fremde Wiedergaben und blieben nach Prüfungen an.
- **Wiedergabe überschrieb Schnellplätze**, wenn während der Aufnahme gesichert worden war.
- **Aufnahme nach dem Laden eines Zustands** ging verloren oder ließ sich nicht starten.
- **Sofort nach „Beenden“ abspielen:** Lieferte der Server die gesicherte Aufnahme erst danach, zeigte das Fenster nichts mehr von der laufenden Wiedergabe und nie ein Ergebnis.
- **Anhalten** rechnete bei hohem Tempo bis zu vier Schritte weiter; Wiedergaben endeten dadurch hinter der Aufnahme.
- **Berichtsvergleich** wertete von zehn Wiederholungen nur die erste.
- **Schmales Spielbild** (unter 500 px, hochkant) hielt das Spiel an und ragte über das Nachbarfenster.
- **Projekt aus Datei:** Eine unbrauchbare Datei verwarf das offene Projekt. „Speichern unter“ leerte den Verlauf. Nach der Selbstsicherung fragte Strg+S nie mehr nach dem Namen.
- **Doppelte Tasten:** Heilen, Alle besiegen, Teleport, Konsole und „nächster Baustein“ lagen auf vergebenen Kürzeln; im Schrittbetrieb besiegte die Taste alle Gegner.
- **Baustein „Testzustand laden“** bot Schnellplätze an, die er nicht laden konnte.
- **Verschluckte Klicks:** Der Baum der Rohdaten baute sich bei jeder Änderung neu auf, auch wegen der Spielzeit in einem zugeklappten Ast und auch unter gedrückter Maus. Er zeichnet jetzt nur, wenn sich Sichtbares ändert, wartet auf das Loslassen und behält den Tastaturfokus. Dasselbe Warten (`ui/press.ts`) gilt für Hierarchie und alle Bäume, Gameplay, Spielstände, Testzustände, Prüfungen, Aufzeichnung und Verlauf. Für die übrigen Fenster holt der Editor einen Klick nach, dessen Knopf vor dem Loslassen gegen einen gleichen getauscht wurde, genau einmal.
- **Strg+Z gleich nach dem Löschen** nahm den Schritt davor zurück: Die Zeile verschwand, bevor das Löschen im Verlauf stand. Löschen und Umbenennen von Kopien, Zuständen, Aufzeichnungen und Berichten laufen jetzt in derselben Reihe wie Rückgängig (`history.perform`).
- **Strg+Z gleich nach Enter** in einem Zahlenfeld tat nichts mehr, seit das Feld den Fokus behält: Der Browser bekam die Taste. Jetzt nimmt sie die Änderung zurück.
- **Fristen an der Uhr:** Szene, Testzustand, Mitspieler, Spielstart und „Das Spiel steht still“ gaben nach fester Zeit auf. Jetzt scheitern sie erst, wenn sich lange nichts mehr bewegt (`core/patience.ts`). Scheitert der Aufbau selbst, steht der Grund sofort da.
- **Gelöschtes kam zurück:** Lief beim Löschen noch eine Sicherung zum Server, legte sie Kopie, Zustand oder Prüfung danach wieder an. Daran scheiterte auf langsamen Rechnern der Abschnitt `spielstaende`. Betroffen war jede Ablage des Editors (`core/docs.ts`); eine langsame ältere Listenabfrage überschreibt auch keine neuere mehr.
- **Beschädigter Projektabschnitt** verhinderte das Öffnen des ganzen Projekts. Jetzt öffnet sich der Rest, ein Fenster nennt den Teil und den Grund und sichert ihn als Datei. Er bleibt außerdem unverändert im Projekt liegen, auch nach dem Speichern.
- **Kleineres:** Zahlenfelder nennen Unsinn statt ihn still zu verwerfen; die Aufzeichnung nennt Fähigkeiten, Zustände, Segen und Räume beim Namen; „Level“ heißt überall gleich.

## Warum der erste Aufbau einer Szene so lange dauert

Gemessen ohne Grafikkarte: 17 s für die erste Szene, davon 11 s native Arbeit des Browsers außerhalb des JavaScript-Codes (vermutlich vor allem Shader-Übersetzung), fast 5 s Geometrie und Texturen. Bei vierfach gedrosseltem Rechner waren es 32 s, die zweite Szene brauchte dort 3,4 s. Während des Ladens entstanden nur zwei bis drei Bilder. Der Editor hält den Aufbau also nicht an und zeichnet nicht unnötig; Anzeichen für doppeltes Laden gab es nicht. Zu kurz waren die Fristen.

## Nicht nachzustellen

„Ziehen auf den Waffenplatz legt an“ (gemeldet auf c97fa4af) bestand hier mit echter Maus auf dem gemeldeten Stand, ungedrosselt und bei achtfach gedrosseltem Rechner, und ebenso auf dem jetzigen. Das Ziehen wartet nun trotzdem mit dem Neuzeichnen; ob das die Ursache dort war, ist offen. „Kein Gold“ und „Level 1“ waren Fehler im Lauf: Er erwartete feste Werte, obwohl frühere Abschnitte Gold und Startlevel geändert hatten.

## Grenzen

- Physik- und KI-Regeln, die außerhalb der Welt gelten (KI angehalten, eingefrorene Körper), wiederholt eine Wiedergabe nur, wenn sie über einen Befehl entstanden.
- Ein Band trägt höchstens 200 Eingriffe von Hand; danach sagt es das Fenster.
- Verlauf und verlassene Wege gelten bis zum Schließen der Seite. Dauerhaft sind Projektstände, Testzustände und die Fassungen auf dem Server.
- Die Läufe rechnen ohne Grafikkarte und zeichnen nur jedes 40. Bild. Bildraten daraus sagen nichts über ein echtes Gerät.
- Der Spielserver ist in den Läufen nachgestellt; der wirkliche im Netz wurde nicht aufgerufen.
