# Auftrag

Wortlaut des Auftraggebers. Er gilt als Mindestanforderung; Ergänzung vom 30.12.: „perfekt und schnell …, ohne Kompromisse und extrem umfangreich und sehr sehr einfach zu bedienen“.

MASTER DEVELOPMENT TASK: Vollständige integrierte Debugging-Umgebung und Game Editor für NicoZ536

Du erhältst den Auftrag, das bestehende Spiel um eine extrem umfangreiche, professionelle und vollständig integrierte Debugging- und Entwicklungsumgebung zu erweitern.

Du bist für die vollständige Umsetzung verantwortlich.

WICHTIG: Du bist bereits die Leadsession dieses Projekts. Du verfügst über die Möglichkeit, eigenständig weitere Claude-Code-Sessions zu erstellen, ihnen Aufgaben zuzuweisen, ihre Arbeit zu überwachen und die Ergebnisse zu integrieren.

Nutze diese Möglichkeit aktiv und selbstständig.

Du sollst nicht versuchen, dieses gesamte Projekt alleine zu implementieren. Teile die Arbeit intelligent auf mehrere spezialisierte Sessions auf. Entscheide selbst, wie viele Sessions sinnvoll sind, welche Aufgaben parallel bearbeitet werden können und welche Abhängigkeiten vorher geklärt werden müssen.

Du bleibst jederzeit für die Gesamtarchitektur, Koordination, Qualität und vollständige Integration verantwortlich.

Es handelt sich um eine umfangreiche Entwicklungsaufgabe. Arbeite gründlich, selbstständig und ohne unnötige Rückfragen an mich.

⸻

1. DAS ZIEL

Ich möchte innerhalb meines Spiels eine vollständige Entwicklungsumgebung haben, die in ihrer Funktionalität an professionelle Game-Engine-Editoren wie Unity, Unreal Engine und Godot erinnert.

Es soll nicht einfach nur eine Debug-Konsole oder ein Menü mit einigen Cheat-Funktionen werden.

Ich möchte einen vollwertigen integrierten Game Editor, mit dem ich das laufende Spiel untersuchen, manipulieren, verändern, testen und teilweise sogar neue Spielinhalte erstellen kann.

Dazu gehören unter anderem:

* Komplette Szenenbearbeitung.
* Visuelle Objektmanipulation.
* Animationen erstellen und bearbeiten.
* Keyframes setzen und verändern.
* Zwischensequenzen erstellen und bearbeiten.
* Spielwelt verändern.
* Objekte und Entities erstellen.
* Physik und Kollisionen untersuchen.
* KI-Verhalten analysieren und verändern.
* Gameplay-Parameter bearbeiten.
* Sounds und Musik untersuchen.
* Benutzeroberflächen bearbeiten.
* Assets verwalten.
* Spielstände untersuchen und verändern.
* Performance analysieren.
* Netzwerkverhalten testen.
* Eigene Testzustände erstellen.
* Spielereignisse aufzeichnen und reproduzieren.
* Visuelle Gameplay-Logik erstellen.

Ich möchte möglichst alles, was während der Entwicklung eines Spiels relevant ist, direkt innerhalb dieses Editors erledigen können.

Denke selbstständig über zusätzliche sinnvolle Funktionen nach und integriere diese, wenn sie einen tatsächlichen Mehrwert bieten.

Arbeite nicht nur die nachfolgende Funktionsliste ab. Betrachte sie als Mindestanforderung und entwickle darüber hinaus.

⸻

2. EXKLUSIVE ADMINISTRATORBERECHTIGUNG

Der gesamte Debugging-Modus ist ausschließlich für einen einzigen Benutzer bestimmt:

NicoZ536

Kein anderer Benutzer darf Zugriff erhalten.

2.1 Hauptmenü

Füge einen neuen Hauptmenüpunkt hinzu:

Debugging-Modus

Dieser Menüpunkt darf ausschließlich NicoZ536 angezeigt werden.

Alle anderen Benutzer müssen weiterhin das bisherige Hauptmenü sehen.

2.2 Absolute Trennung zwischen Debugging und normalem Spiel

Das ist eine der wichtigsten Anforderungen.

NicoZ536 darf im normalen Spiel keinerlei zusätzliche Fähigkeiten, Berechtigungen oder Vorteile gegenüber anderen Spielern erhalten.

Sämtliche zusätzlichen Möglichkeiten existieren ausschließlich innerhalb des Debugging-Modus.

Wenn NicoZ536 den Debugging-Modus verlässt, muss er wieder ein ganz normaler Spieler sein.

Das bedeutet:

* Keine zusätzlichen normalen Gameplay-Befehle.
* Keine Admin-Funktionen im regulären Spiel.
* Keine versteckten Vorteile.
* Keine Debugging-Interaktionen außerhalb des Editors.
* Keine ungewollte Übernahme von Debugging-Zuständen.
* Keine Beeinflussung anderer Spieler durch versehentliche Debugging-Aktionen.

Der Debugging-Modus muss eine klar abgegrenzte Entwicklungsumgebung darstellen.

2.3 Sicherheit

Implementiere ein zentrales Berechtigungssystem.

Verlasse dich nicht nur auf clientseitig ausgeblendete Elemente.

Überprüfe sämtliche relevanten Zugriffe und Befehle.

Wichtig: Untersuche zuerst, wie die bestehende Authentifizierung funktioniert. Falls das Spiel beispielsweise auf GitHub Pages beziehungsweise rein clientseitig läuft, dokumentiere die tatsächlichen Sicherheitsgrenzen. Ein fest codierter Benutzername im Browser ist kein manipulationssicherer Identitätsnachweis.

Verwende die vorhandene Authentifizierungsarchitektur und erweitere sie sauber.

2.4 Desktop-exklusiv

Der Debugging-Modus darf ausschließlich auf Desktop-PCs verwendet werden.

Auf Smartphones und mobilen Geräten darf er weder sichtbar noch zugänglich sein.

Optimiere die gesamte Editor-Oberfläche für Maus und Tastatur.

⸻

3. EIGENSTÄNDIGE ENTWICKLUNG DURCH MEHRERE SESSIONS

Du bist ausdrücklich dazu aufgefordert, mehrere Sessions zu verwenden.

Entscheide selbstständig über Anzahl, Spezialisierung und Aufgabenverteilung.

Mögliche Aufgabenbereiche:

* Editor-Architektur und Benutzeroberfläche.
* Scene Editor und World Editor.
* Animation Editor und Cutscene Editor.
* Physics Editor und Entity-System.
* Gameplay Editor und Savegame Editor.
* Audio Editor und Asset Browser.
* Performance Profiler und Debug Console.
* Network Debugger und Testing.
* Zusätzliche von dir erkannte sinnvolle Module.

Diese Aufteilung ist nicht verbindlich. Du darfst sie jederzeit verändern, wenn eine andere Verteilung technisch sinnvoller ist.

Regeln für die Session-Koordination

1. Analysiere zunächst die bestehende Projektarchitektur.
2. Entwickle eine gemeinsame technische Grundlage.
3. Definiere die Schnittstellen zwischen den Modulen.
4. Teile anschließend die Arbeit auf geeignete Sessions auf.
5. Gib jeder Session einen konkreten, vollständigen und klar abgegrenzten Auftrag.
6. Überwache regelmäßig den Fortschritt.
7. Prüfe die Ergebnisse der Sessions.
8. Löse technische Konflikte selbstständig.
9. Integriere fertige Module.
10. Lasse Module bei Bedarf überarbeiten.

Verhindere, dass mehrere Sessions dieselben zentralen Dateien unkoordiniert verändern.

Wenn möglich, verwende separate Branches oder Worktrees.

Dokumentiere den Fortschritt zentral im Projekt.

Erstelle dafür beispielsweise:

docs/debugging/

mit einer Architekturübersicht, Schnittstellendokumentation und Fortschrittsübersicht.

Wichtig: Die Sessions sollen nicht nur Konzepte oder Vorschläge liefern. Sie sollen die ihnen zugewiesenen Funktionen tatsächlich implementieren.

Du darfst weitere Sessions erstellen, wenn sich während der Entwicklung zusätzliche Aufgaben ergeben.

Du darfst Sessions auch wiederverwenden, wenn ihre bisherigen Aufgaben abgeschlossen sind.

Du musst nicht warten, bis sämtliche Sessions fertig sind, wenn unabhängige Aufgaben bereits integriert und getestet werden können.

Die Gesamtverantwortung bleibt immer bei dir.

⸻

4. EDITOR-GRUNDSTRUKTUR

Entwickle eine vollständig eigenständige Editor-Oberfläche.

Orientiere dich an professionellen Game-Development-Tools.

Layout

Die Oberfläche soll folgende Bereiche besitzen:

* Obere Hauptmenüleiste.
* Linke Werkzeug- und Navigationsleiste.
* Zentrale Arbeitsfläche beziehungsweise Game Viewport.
* Rechte Inspector-Seitenleiste.
* Untere Timeline beziehungsweise Werkzeugleiste.
* Frei anpassbare Panels.

Bedienung

Implementiere:

* Verschiebbare Panels.
* Veränderbare Panelgrößen.
* Tabs.
* Mehrere gleichzeitig geöffnete Werkzeuge.
* Drag-and-drop.
* Kontextmenüs.
* Tooltips.
* Suchfunktion.
* Tastenkürzel.
* Undo und Redo.
* Layout-Speicherung.
* Layout-Wiederherstellung.
* Maximierbare Arbeitsbereiche.
* Ein- und ausblendbare Fenster.

Die Oberfläche soll übersichtlich bleiben, auch wenn viele Werkzeuge gleichzeitig geöffnet sind.

Erstelle eine einheitliche Designsprache für sämtliche Module.

Hauptbereiche

Integriere mindestens folgende Arbeitsbereiche:

1. Scene Editor
2. World Editor
3. Object Inspector
4. Animation Editor
5. Cutscene Editor
6. Physics Editor
7. AI & Entity Editor
8. Gameplay Editor
9. Audio Editor
10. UI Editor
11. Asset Browser
12. Savegame Editor
13. Network Debugger
14. Performance Profiler
15. Debug Console
16. Test & Simulation Center
17. Visual Scripting Editor
18. Material & Shader Editor
19. Event Recorder
20. Project Settings

Jeder Bereich muss tatsächlich mit den entsprechenden Spielsystemen verbunden sein.

⸻

5. SCENE EDITOR

Entwickle einen vollwertigen Szeneneditor.

Ich möchte die tatsächliche Spielwelt direkt bearbeiten können.

Szenenhierarchie

Zeige sämtliche relevanten Objekte der geladenen Szene in einer hierarchischen Ansicht.

Beispielsweise:

* World
    * Environment
    * Terrain
    * Buildings
    * Decorations
    * Entities
    * Player
    * NPCs
    * Enemies
    * Lights
    * Cameras
    * Effects
    * Triggers

Die Hierarchie muss die echte Spielstruktur abbilden.

Objektverwaltung

Ermögliche:

* Auswählen.
* Umbenennen.
* Duplizieren.
* Kopieren.
* Einfügen.
* Löschen.
* Gruppieren.
* Verschieben.
* Deaktivieren.
* Ausblenden.
* Sperren.
* Suchen.
* Filtern.
* Parent-Objekte ändern.

Transform-Editor

Für jedes Objekt:

* Position X/Y/Z.
* Rotation X/Y/Z.
* Skalierung X/Y/Z.
* Sichtbarkeit.
* Aktivierungsstatus.
* Layer.
* Tags.
* Parent.

Viewport

Implementiere direkte Manipulation mit der Maus.

Transform-Werkzeuge:

* Move.
* Rotate.
* Scale.
* Universal.

Zusätzlich:

* Achsengesteuerte Bewegung.
* Freie Bewegung.
* Snap-to-grid.
* Rotation Snap.
* Local/Global Coordinates.
* Undo/Redo.

Objekt-Erstellung

Ermögliche die Erstellung neuer Objekte und unterstützter Komponenten.

Beispielsweise:

* Empty Objects.
* Primitive.
* Lights.
* Cameras.
* Trigger.
* Collision Objects.
* Spawn Points.
* Audio Sources.
* Particles.
* Waypoints.

⸻

6. ANIMATION EDITOR

Entwickle einen vollständigen visuellen Animationseditor.

Dieser Bereich soll eine echte Timeline mit Keyframes besitzen.

Animationen

* Vorhandene Animationen auflisten.
* Neue Animationen erstellen.
* Animationen duplizieren.
* Animationen umbenennen.
* Animationen löschen.
* Animationen bearbeiten.

Timeline

* Zeitachse.
* Frame-Anzeige.
* FPS.
* Abspielkopf.
* Play/Pause/Stop.
* Loop.
* Frame-by-frame.
* Zoom.
* Scrubbing.

Keyframes

Ermögliche das Erstellen, Verschieben, Kopieren und Löschen von Keyframes.

Animierbare Eigenschaften:

* Position.
* Rotation.
* Skalierung.
* Farbe.
* Transparenz.
* Sichtbarkeit.
* Kameraeigenschaften.
* Weitere unterstützte Eigenschaften.

Interpolation

Unterstütze:

* Linear.
* Ease In.
* Ease Out.
* Ease In Out.
* Cubic.
* Bézier.

Wenn möglich, implementiere einen grafischen Kurveneditor.

Vorschau

Animationen müssen direkt im laufenden Spiel beziehungsweise in einer isolierten Vorschau abgespielt werden können.

Änderungen müssen unmittelbar sichtbar sein.

⸻

7. CUTSCENE EDITOR

Entwickle einen eigenen Editor für Zwischensequenzen.

Ich möchte vollständige Zwischensequenzen erstellen und vorhandene bearbeiten können.

Funktionen:

* Mehrspur-Timeline.
* Kameraanimationen.
* Kamerafahrten.
* Kamerawinkel.
* Kamerazoom.
* Kamerawechsel.
* Charakteranimationen.
* Objektanimationen.
* Dialoge.
* Untertitel.
* Sprecherdaten.
* Soundeffekte.
* Musik.
* Bildschirmblenden.
* Partikeleffekte.
* Lichtveränderungen.
* Übergänge.

Alle Elemente müssen zeitlich synchronisierbar sein.

Ermögliche das Abspielen und Durchscrubben der gesamten Zwischensequenz.

⸻

8. WORLD EDITOR

Entwickle eine Umgebung zur vollständigen Bearbeitung der Spielwelt.

Funktionen:

* Weltobjekte platzieren.
* Weltobjekte entfernen.
* Terrain bearbeiten.
* Beleuchtung verändern.
* Umgebungsfarben verändern.
* Tageszeit simulieren.
* Wetter verändern.
* Nebel einstellen.
* Schatten konfigurieren.
* Umgebungseffekte verändern.
* Spawn Points erstellen.
* Trigger Areas erstellen.
* Kollisionsbereiche bearbeiten.

⸻

9. PHYSICS EDITOR

Entwickle einen Physik-Debugger.

Funktionen:

* Hitboxes anzeigen.
* Hurtboxes anzeigen.
* Collision Shapes anzeigen.
* Trigger anzeigen.
* Collider bearbeiten.
* Collider aktivieren/deaktivieren.
* Gravity verändern.
* Friction verändern.
* Mass verändern.
* Velocity verändern.
* Kräfte anwenden.
* Objekte einfrieren.
* Physik pausieren.
* Physik einzeln schrittweise ausführen.

Visualisiere die relevanten Physikdaten direkt im Viewport.

⸻

10. AI & ENTITY EDITOR

Erstelle eine vollständige Verwaltung aller Entities.

Funktionen:

* Entities anzeigen.
* Entities auswählen.
* Entities spawnen.
* Entities löschen.
* Entities duplizieren.
* Entities teleportieren.
* Positionen bearbeiten.
* Statuswerte bearbeiten.
* KI aktivieren/deaktivieren.
* KI pausieren.
* KI-Schritte einzeln ausführen.
* Ziele setzen.
* Bewegungen verändern.
* Verhalten verändern.

Wenn eine KI vorhanden ist, visualisiere:

* Aktuellen Zustand.
* Aktuelles Ziel.
* Letzte Entscheidung.
* Aktuellen Pfad.
* Wahrnehmungsbereiche.
* Erkannte Objekte.

⸻

11. GAMEPLAY EDITOR

Ermögliche umfassende Eingriffe in die Spielmechanik.

Je nach vorhandenen Systemen:

* Spieler teleportieren.
* Spielerwerte bearbeiten.
* Geschwindigkeit verändern.
* Unverwundbarkeit aktivieren.
* Lebenspunkte bearbeiten.
* Ressourcen hinzufügen.
* Ressourcen entfernen.
* Inventar verändern.
* Gegenstände erstellen.
* Gegenstände entfernen.
* Fähigkeiten freischalten.
* Cooldowns zurücksetzen.
* Quests starten.
* Quests abschließen.
* Quests zurücksetzen.
* Level wechseln.
* Spielzeit verändern.
* Spielgeschwindigkeit verändern.

Erstelle zusätzlich einen Bereich für gespeicherte Testzustände.

Ich möchte komplette Spielsituationen speichern und später wiederherstellen können.

⸻

12. AUDIO EDITOR

Erstelle eine Audio-Verwaltungsoberfläche.

Funktionen:

* Alle Sounds auflisten.
* Sounds einzeln abspielen.
* Sounds austauschen.
* Lautstärke verändern.
* Pitch verändern.
* Loops einstellen.
* Audioquellen lokalisieren.
* Musik testen.
* Soundeffekte testen.
* Audio-Busse untersuchen.
* Audioquellen stummschalten.

⸻

13. UI EDITOR

Ermögliche die visuelle Bearbeitung der Spieloberfläche.

Funktionen:

* UI-Elemente auswählen.
* Position verändern.
* Größe verändern.
* Abstände verändern.
* Farben verändern.
* Schriftgrößen verändern.
* Transparenz verändern.
* Sichtbarkeit verändern.
* Texte bearbeiten.
* Elemente duplizieren.
* Elemente löschen.
* Neue Elemente erstellen.

Live-Vorschau ist verpflichtend.

⸻

14. ASSET BROWSER

Erstelle einen Asset-Browser mit:

* Bildern.
* Texturen.
* Sprites.
* Modellen.
* Animationen.
* Sounds.
* Musik.
* Fonts.
* Partikeln.
* Sonstigen Ressourcen.

Funktionen:

* Vorschau.
* Suche.
* Filter.
* Sortierung.
* Dateiinformationen.
* Verwendungsnachweis.
* Referenzen im Spiel finden.
* Assets austauschen.
* Neue Assets importieren, sofern unterstützt.

⸻

15. SAVEGAME EDITOR

Ermögliche:

* Spielstände auflisten.
* Spielstände untersuchen.
* Spielstände laden.
* Spielstände sichern.
* Spielstände duplizieren.
* Spielstände zurücksetzen.
* Spielstände löschen.
* Spielerposition verändern.
* Inventar bearbeiten.
* Ressourcen bearbeiten.
* Fortschritt bearbeiten.

Schütze reguläre Spielstände vor versehentlicher Veränderung.

⸻

16. NETWORK DEBUGGER

Falls Multiplayer existiert, implementiere:

* Verbindungsstatus.
* Ping.
* Latenz.
* Datenübertragung.
* Netzwerkereignisse.
* Synchronisationsstatus.
* Fehlerhafte Nachrichten.
* Verbindungsabbrüche.

Zusätzlich:

* Künstliche Latenz.
* Paketverlust.
* Verbindungsunterbrechungen.
* Synchronisationstests.

Debugging-Simulationen dürfen nicht unkontrolliert andere reguläre Spieler beeinflussen.

⸻

17. PERFORMANCE PROFILER

Erstelle ein Performance-Dashboard.

Zeige in Echtzeit:

* FPS.
* Frame Time.
* FPS-Minimum.
* FPS-Durchschnitt.
* FPS-Maximum.
* Speicherverbrauch.
* JavaScript-Heap, falls verfügbar.
* Rendering-Zeit.
* Draw Calls, falls messbar.
* Anzahl aktiver Entities.
* Anzahl aktiver Objekte.
* Anzahl aktiver Partikel.
* Audioquellen.
* Netzwerkaktivität.

Implementiere grafische Verlaufsdiagramme und Aufzeichnungsmöglichkeiten.

Erfinde keine Messwerte. Nicht verfügbare Kennzahlen müssen entsprechend gekennzeichnet werden.

⸻

18. DEBUG CONSOLE

Erstelle eine professionelle Kommando-Konsole.

Funktionen:

* Befehle eingeben.
* Autovervollständigung.
* Befehlsvorschläge.
* Befehlsverlauf.
* Suchfunktion.
* Fehlermeldungen.
* Kategorien.
* Ergebnisse kopieren.

Beispielbefehle:

player.teleport(x, y, z)
player.setHealth(value)
player.setSpeed(value)
world.setTime(value)
world.setGravity(value)
entity.spawn(type, x, y, z)
entity.destroy(id)
physics.toggleColliders()
animation.play(name)
animation.pause()
game.setTimeScale(value)
scene.reload()
debug.snapshot()

Implementiere eine echte Command Registry.

Keine beliebige unsichere Codeausführung.

⸻

19. VISUAL SCRIPTING EDITOR

Entwickle nach Möglichkeit ein visuelles Node-System.

Orientiere dich an Blueprint-Systemen.

Ich möchte Spielabläufe visuell zusammensetzen können.

Beispiel:

Trigger betreten → Animation starten → Sound abspielen → Tür öffnen.

Unterstütze:

* Events.
* Conditions.
* Variablen.
* Vergleiche.
* Aktionen.
* Verzweigungen.
* Zeitverzögerungen.
* Objektinteraktionen.
* Animationen.
* Sounds.

Erstelle ein erweiterbares System, das später für neue Gameplay-Mechaniken verwendet werden kann.

⸻

20. MATERIAL & SHADER EDITOR

Wenn die Rendering-Architektur es ermöglicht:

* Materialien untersuchen.
* Texturen zuweisen.
* Farben bearbeiten.
* Transparenz bearbeiten.
* Shader-Parameter verändern.
* Materialien duplizieren.
* Materialien austauschen.
* Änderungen live betrachten.

⸻

21. EVENT RECORDER UND BUG RECORDER

Dies ist eine besonders wichtige zusätzliche Funktion.

Entwickle einen Recorder, der relevante Spielereignisse und Zustandsänderungen aufzeichnen kann.

Beispielsweise:

* Spielerbewegungen.
* Kollisionen.
* Trigger.
* Animationen.
* KI-Entscheidungen.
* Gameplay-Events.
* Fehler.
* Variablenänderungen.

Ermögliche:

* Aufzeichnung starten.
* Aufzeichnung stoppen.
* Ereignisse durchsuchen.
* Zeitliche Abläufe ansehen.
* Fehler reproduzieren.
* Aufgezeichnete Zustände erneut abspielen.
* Aufzeichnungen exportieren.

Implementiere nach Möglichkeit eine Funktion, die die letzten Sekunden vor einem Fehler in einem Ringpuffer festhält.

⸻

22. TEST & SIMULATION CENTER

Erstelle ein zentrales Testsystem.

Funktionen:

* Tests erstellen.
* Tests speichern.
* Tests ausführen.
* Tests wiederholen.
* Testzustände speichern.
* Testberichte erstellen.
* Fehler protokollieren.
* Testläufe vergleichen.

Mögliche Tests:

* Spawn.
* Kollision.
* Bewegung.
* Animation.
* KI.
* Multiplayer.
* Performance.
* UI.

Implementiere einen Step-by-Step-Modus für die Spielsimulation.

⸻

23. SNAPSHOTS, UNDO UND REDO

Alle wichtigen Editoränderungen müssen nachvollziehbar sein.

Implementiere:

* Undo.
* Redo.
* Änderungshistorie.
* Snapshots.
* Zustandsvergleiche.
* Wiederherstellung.
* Temporäre Änderungen.
* Gespeicherte Debugging-Projekte.
* Dauerhafte Änderungen.

Ich möchte jederzeit zu einem vorherigen Zustand zurückkehren können.

Vor destruktiven Aktionen müssen Sicherungsmöglichkeiten vorhanden sein.

Debugging-Änderungen dürfen nicht unbemerkt reguläre Spieldaten überschreiben.

⸻

24. TECHNISCHE UMSETZUNG

Analysiere die tatsächliche bestehende Projektarchitektur.

Identifiziere:

* Programmiersprachen.
* Frameworks.
* Rendering-System.
* Game Loop.
* Entity-System.
* Animationen.
* Physik.
* Audio.
* Szenenverwaltung.
* Speicherarchitektur.
* Netzwerkarchitektur.
* UI-System.

Baue die Debugging-Umgebung auf den tatsächlich vorhandenen Systemen auf.

Erstelle keine unabhängige Fake-Engine.

Die Editorfunktionen müssen mit dem echten Spiel verbunden sein.

Wenn ein System noch nicht existiert, entwickle eine passende Erweiterung, sofern sie technisch sinnvoll und mit dem Projekt vereinbar ist.

Achte auf:

* Modularität.
* Performance.
* Wartbarkeit.
* Fehlerbehandlung.
* Typsicherheit.
* Klare Schnittstellen.
* Minimale Abhängigkeiten.
* Rückwärtskompatibilität.

Der normale Spielbetrieb darf durch den Debugging-Modus nicht unnötig belastet werden.

⸻

25. ZUSÄTZLICHE EIGENINITIATIVE

Du sollst nicht ausschließlich die aufgelisteten Funktionen implementieren.

Analysiere während der Entwicklung selbstständig, welche zusätzlichen Werkzeuge bei der Entwicklung dieses konkreten Spiels sinnvoll wären.

Denke insbesondere über folgende Möglichkeiten nach:

* Weitere visuelle Editoren.
* Erweiterte Analysewerkzeuge.
* Automatisierte Fehlererkennung.
* Bessere Reproduzierbarkeit von Bugs.
* Gameplay-Balancing.
* Automatisierte Szenentests.
* Editor-Plugins.
* Import- und Exportfunktionen.
* Entwicklungs-Shortcuts.
* Erweiterte Objektinspektion.
* Globale Suchfunktionen.
* Abhängigkeitsanalysen.

Sinnvolle Ergänzungen sollen direkt in die Architektur und gegebenenfalls Implementierung aufgenommen werden.

Vermeide unnötige Funktionen ohne echten Mehrwert.

⸻

26. ENTWICKLUNGSQUALITÄT

Eine Funktion gilt nicht als fertig, nur weil sie optisch existiert.

Es dürfen keine Fake-Buttons, funktionslosen Menüs, simulierten Messwerte oder nicht verbundene Editorfunktionen entstehen.

Jede Funktion muss:

1. Tatsächlich implementiert sein.
2. Mit dem entsprechenden Spielsystem kommunizieren.
3. Fehler sinnvoll behandeln.
4. Auf Berechtigungen achten.
5. Getestet werden.
6. Dokumentiert werden.

Falls eine Funktion aufgrund der vorhandenen Engine nicht vollständig realisierbar ist, dokumentiere die Einschränkung und implementiere eine sinnvolle Alternative, statt eine nicht funktionierende Oberfläche zu erstellen.

⸻

27. ABSCHLIESSENDE AUFGABE

Beginne jetzt selbstständig mit der Umsetzung.

Arbeite zunächst die bestehende Architektur durch und entwickle einen realistischen Implementierungsplan.

Erstelle anschließend die notwendigen Sessions und verteile die Aufgaben.

Du darfst die Reihenfolge der Implementierung selbst optimieren.

Du sollst aktiv koordinieren, überwachen, integrieren, testen und bei Bedarf weitere Sessions erstellen.

Arbeite nicht nach dem Prinzip, möglichst schnell eine sichtbare Oberfläche zu präsentieren.

Arbeite nach dem Prinzip, eine möglichst vollständige und tatsächlich nutzbare Entwicklungsumgebung zu bauen.

Wenn einzelne Module fertig sind, integriere und teste sie fortlaufend.

Warte nicht unnötig auf andere Sessions, wenn unabhängige Aufgaben bereits erledigt werden können.

Behalte jederzeit den Überblick über:

* Gesamtfortschritt.
* Offene Aufgaben.
* Aktive Sessions.
* Abhängigkeiten.
* Technische Probleme.
* Integrationsstatus.
* Testergebnisse.

Das Endergebnis soll eine vollwertige, professionelle und langfristig erweiterbare Game-Development-Umgebung innerhalb meines bestehenden Spiels sein, die ausschließlich NicoZ536 im Desktop-Debugging-Modus zur Verfügung steht.

Beginne jetzt mit der Projektanalyse und übernimm die vollständige Verantwortung für die Umsetzung.