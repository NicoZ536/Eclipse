# Konsole, Aufzeichnung, Wächter und Prüfungen (Paket E8)

Quelltext: `src/editor/modules/{console,recorder,tests}`. Alle Fenster stehen unter **Fenster → Untersuchen** und im Menü **Untersuchen**, die Vorlage **Anordnung → Untersuchen** ordnet sie passend an. Kein Projektabschnitt: Nichts davon gelangt ins Inhaltspaket oder ins Spiel der Spieler.

## Konsole (`console`, F4)

| Was | Wie |
|---|---|
| Befehl eingeben | tippen, Tab übernimmt den Vorschlag, Eingabe führt aus; Umschalt+Eingabe neue Zeile |
| mehrere Befehle | mit `;` oder je Zeile einer; der erste Fehler hält an |
| Angaben | unter den Vorschlägen steht, was erwartet wird; das Reglerzeichen öffnet dieselben Angaben als Formular |
| gewähltes Objekt | `@`, etwa `entity.destroy(@)` |
| Verlauf | Pfeil hoch und runter, Uhr mit Suche; bleibt nach dem Neustart erhalten |
| Hilfe | `help`, `help player.teleport` oder das Infozeichen (alle Befehle mit Suche) |
| Kurzbefehle und Makros | Menü „…“: Name, Zeilen, `$1` bis `$9` und `$*` für Angaben, auf Wunsch eine Taste. „Makro aufnehmen“ schreibt mit, was du in Menüs und Fenstern tust |
| Meldungen | nach Stufe, Herkunft und Text filtern; Stapel und Ergebnisse aufklappen, kopieren; gleiche werden gezählt |

Ausgeführt wird ausschließlich, was im Befehlsregister steht (`ctx.commands`). Text wird nie als Programm ausgewertet. Meldungen der Browserkonsole aus dem Spielrahmen kommen mit der Herkunft „Browser“ an.

Eigene Befehle: `scene.info/find/count/title`, `game.info/wait/endRun`, `object.get/set/fields` (jedes Feld des Inspektors), `debug.snapshot/snapshots/diff/restore`, `animation.play/pause/resume/stop`, `player.*`, `entity.*`. Meldet ein anderes Modul denselben Namen an, gilt dessen Fassung (`console/commands.ts`, `spareCommands`).

## Aufzeichnung (`recorder`)

- **Rückschau:** Jede Szene wird vom ersten Schritt an mitgeschrieben. Einzelheiten bleiben für die letzten Sekunden (einstellbar, Vorgabe 30), Eingaben für die ganze Szene, denn nur so lässt sie sich wiederholen.
- **Aufnehmen** (Strg+Umschalt+E) behält alle Einzelheiten. **Das war ein Fehler** (Strg+Umschalt+B) sichert die letzten Sekunden samt Bild, Gerät, Fassung und Meldungen. Bei Abstürzen und schweren Funden der Wächter geschieht das von selbst, höchstens zwölfmal je Sitzung.
- **Zeitleiste:** neun Spuren (Eingaben, Bewegung, Kollisionen, Auslöser, Animationen, KI, Geschehen, Werte, Fehler). Es ist die gemeinsame Zeitleiste aus E2: Klick wählt einen Zeitpunkt, Strg und Rad vergrößern, Taste A zeigt alles, das Auge blendet eine Spur ein oder aus. Der aufgezeichnete Stand erscheint sofort als Ringe im Bild und als kleine Karte. „Werte beobachten“ im Menü nimmt weitere Werte auf, etwa `run.quest.done`.
- **Im Spiel abspielen** beginnt dieselbe Szene neu und spielt die Eingaben Schritt für Schritt ein. **Hierher springen** rechnet ohne Bild bis zur Marke. **Ab hier selbst spielen** gibt dir die Steuerung.
- **Abweichung:** Nach jedem Schritt wird eine Quersumme der Welt verglichen. Der erste ungleiche Schritt steht mit Bereich (Zufall, Spieler, andere Figuren, Geschosse, Objekte) und betroffener Figur im Fenster.
- **Weitergeben:** als Datei oder als Fehlerbericht. Der Bericht ist eine einzige HTML-Seite, im Browser lesbar und im selben Fenster wieder ladbar.

## Wächter (`recorder.guards`)

Neun Regeln laufen im Spiel mit: ungültige Zahlen, Figur außerhalb der Karte, Figur in der Wand, stehende KI, zu viele Objekte, Einbruch der Bildrate, langer Rechenschritt, fehlende Klänge und Modelle, Fehlermeldungen. „Hin“ rückt die Stelle ins Bild, das Uhrzeichen zeigt sie in der Rückschau. Regeln, kleinste Bildrate und „anhalten“ stehen hinter dem Reglerzeichen.

## Prüfungen (`tests`)

- **Prüfungen:** 13 mitgelieferte (Erscheinen, Kollision, Bewegung, Weg, Animation, KI, Kampf, ganzer Auftrag, Boss, Oberfläche, Bild, Leistung, Mehrspieler) und eigene aus Bausteinen mit Formular. Bausteine lassen sich ziehen, überspringen, verdoppeln; alles ist rückgängig machbar. Mitgelieferte werden als eigene Kopie angepasst.
- **Ausführen:** einzeln, angehakt, als Gruppe, alle oder beliebig oft hintereinander (rechte Taste, „Mehrmals hintereinander“); so schnell wie möglich oder in Echtzeit. Der **Schrittbetrieb** hält vor jedem Baustein an (Alt+Eingabe geht weiter).
- **Aufnahme als Prüfung:** Aufnahmezeichen drücken, spielen, noch einmal drücken. Aus jeder Aufzeichnung wird im Menü der Aufzeichnung mit einem Klick eine Prüfung.
- **Belastung:** viele Startwerte ohne Bild, gespielt vom selben Bot wie in `tests/world.bot.ts`. Jeder Lauf lässt sich danach im Spiel ansehen, kurz vor seinem Ende öffnen oder als Prüfung sichern.
- **Berichte:** Jeder Lauf legt einen ab. Zwei lassen sich vergleichen (neu gescheitert, behoben, langsamer), jeder lässt sich als Seite sichern und wieder laden. Läuft eine Prüfung mehrmals, zählt der Bericht, wie oft sie bestand, und der Vergleich stellt die Quoten gegenüber („10 von 10“ gegen „7 von 10“). Ein Fehlschlag bringt seine Aufzeichnung mit.

## Weg zurück

Prüfung, Wiedergabe und Szenenwechsel verlassen die laufende Lage. Jeder davon steht im Verlauf: Strg+Z bringt die Szene genau so zurück, wie sie davor war.

## Aufbau

| Datei | Aufgabe |
|---|---|
| `console/lines.ts`, `suggest.ts`, `memory.ts` | Eingabe zerlegen, Vorschläge, Verlauf und Kurzbefehle (rein) |
| `console/shell.ts` | führt Zeilen aus, sammelt Meldungen; `shellOf(ctx)` auch für andere Module |
| `recorder/tape.ts` | Band: Eingaben, Ereignisse, Orte, Quersummen, Dateiform (rein) |
| `recorder/watch.ts` | erkennt je Schritt, was sich geändert hat (nur lesend) |
| `recorder/deck.ts` | Aufnehmen, Sichern, Wiedergeben; `deckOf(ctx)` |
| `recorder/guards.ts` | Regeln der Wächter (rein) |
| `tests/shape.ts` | Bausteine, Bedingungen, mitgelieferte Prüfungen, Vergleich (rein) |
| `tests/runner.ts`, `game/bot.ts`, `game/load.ts` | Ablauf im Spiel, Bot, Läufe ohne Bild |

Eine Wiedergabe setzt die Eingaben im Ereignis `before` jedes Schritts, nicht über `inputFilter`: Ein Bild kann mehrere Schritte enthalten, und nur so stimmt jeder einzelne. Der Bot benutzt ein eigenes Wegenetz, weil das des Spiels je Schritt ein begrenztes Rechenbudget hat und Mitfragen die Gegner anders laufen ließe.

**Ein neuer Baustein:** Eintrag in `BLOCKS` (`shape.ts`) und ein Fall in `Runner.step`. **Ein neuer Wächter:** Eintrag in `GUARDS` und die Prüfung in `Guards.look`.

Verbindung zu anderen Paketen, jeweils nur wenn vorhanden: Testzustände (E4) liefern Haltepunkte für schnelles Zurückspringen, den Baustein „Testzustand laden“ und Aufnahmen, die mit einem Testzustand beginnen. Der Netzwerk-Prüfstand (E7) trägt den Baustein „Mehrspieler abgleichen“; ohne ihn ist die Prüfung als nicht ausführbar gekennzeichnet.

Ablage: Aufzeichnungen, Prüfungen und Berichte in `ctx.docs` (`recording`, `test`, `report`); Verlauf der Konsole und Einstellungen im Speicher dieses Browsers.

## Grenzen

- **Eingriffe von Hand** (Felder, Ziehen, Unverwundbar und andere Schalter) stehen als ganzer Stand im Band und laufen beim Nachspielen mit, höchstens 200 je Band. Danach sagt das Fenster, dass die Wiedergabe abweichen kann. Regeln, die Physik- oder KI-Fenster außerhalb der Welt halten (KI angehalten, eingefrorene Körper), wiederholt nur ihr Befehl.
- **Nach Änderungen am Spiel oder Projekt** weichen alte Aufnahmen zu Recht ab. Für Prüfungen aus Aufnahmen lässt sich „jeder Schritt muss gleich sein“ abschalten.
- **Der Anfang (`prolog`)** lässt sich nicht nachspielen: Dort führt ein Film mit.
- **Belastungsläufe mit mehreren Spielern** sind auswertbar, aber nicht im Bild nachspielbar, denn im Bild steuert immer nur ein Held.
- **Bilder in Berichten** zeigen die 3D-Szene ohne die Oberfläche des Spiels: Der Browser gibt HTML nicht als Bild heraus.
- **Abschnitte, die nur auf eine laufende Welt wirken** (`world` eines Appliers), gelten in Läufen ohne Bild nicht; Regeln und Karteneingriffe gelten.
- **Leistungsprüfungen** hängen vom Rechner ab. Vergleiche nur Berichte desselben Geräts.
- **Ein Band endet** nach zwei Stunden Spielzeit in einer Szene.

## Geprüft

- `tests/editor.{console,recorder,tests}.test.ts`: Eingabe, Vorschläge, Kurzbefehle; ein Kampf über 2.400 Schritte läuft identisch nach, auch nach Sichern und Laden, und eine Verschiebung um einen Millimeter wird im richtigen Schritt erkannt; Wächter schweigen im gewöhnlichen Kampf und finden absichtlich eingebaute Fehler; beschädigte Dateien werden abgewiesen.
- `node e2e/editor-konsole-pruefen.mjs [konsole|aufzeichnung|waechter|pruefungen]` bedient jede Hauptfunktion mit echter Maus und Tastatur und prüft die Wirkung im laufenden Spiel, dazu Darstellung bei 1366 × 768 und 320 px Fensterbreite. Ohne Grafikkarte zeichnet der Durchlauf nur jedes 40. Bild; die Simulation läuft unverändert.
- Der Bot hat rund 200 Kombinationen aus Gebiet und Auftrag gespielt. Aufnahmen aus acht verschiedenen Läufen (mit Boot, Kette, Türen, Frost, Wüste, Unterstadt) liefen im echten Spiel Schritt für Schritt gleich nach.
