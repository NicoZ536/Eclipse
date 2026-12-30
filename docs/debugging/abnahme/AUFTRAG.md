# Abnahme des Debugging-Modus: Auftrag

Du nimmst einen Teil des fertigen Debugging-Modus ab: ein ins Browser-Spiel ROGUE DUO – ECLIPSE (Repo NicoZ536/Eclipse) eingebauter Game Editor wie Unity, Unreal oder Godot, verbunden mit dem laufenden echten Spiel. Neun Sessions haben ihn gebaut, du warst nicht dabei. Deine Aufgabe ist, ihn mit fremden Augen zu prüfen und alles, was fehlt oder klemmt, selbst zu beheben. Welche Abnahme deine ist, steht in deinem Auftrag.

Zuerst lesen: CLAUDE.md, docs/debugging/ARCHITEKTUR.md, SCHNITTSTELLEN.md, SICHERHEIT.md und in docs/debugging/AUFTRAG.md die Abschnitte deines Bereichs sowie 2.2, 4, 23 und 26. Der Wortlaut dort ist die Mindestanforderung. Danach die Berichte in docs/debugging zu deinem Bereich. Glaube den Berichten nichts, was du nicht selbst gesehen hast.

## Dein bereich
Siehe „Bereiche“ am Ende.

## Vorgehen
1. Lege docs/debugging/abnahme/<kurz>.md an: jede einzelne Zeile der genannten Auftragsabschnitte als eigene Tabellenzeile mit „geht / geht teilweise / fehlt“, wie du es ausgelöst hast und woran du die Wirkung im laufenden Spiel erkannt hast.
2. Bediene jede Funktion im echten Browser mit echter Maus und Tastatur (Playwright, npm run dev, siehe e2e/editor-bild.mjs und die vorhandenen Läufe e2e/editor-*.mjs). „Der Knopf ist da“ zählt nicht: Prüfe, dass sich im Spiel wirklich etwas ändert, dass Rückgängig und Wiederherstellen es genau zurücknehmen, dass es nach Speichern und Neuladen noch da ist und dass eine falsche Eingabe eine verständliche Meldung statt eines Fehlers in der Konsole bringt.
3. Suche gezielt nach Brüchen zwischen den Fenstern: zwei Werkzeuge gleichzeitig offen, Szenenwechsel mit offenem Fenster, Wechsel zwischen Bearbeiten und Spielen mitten in einer Eingabe, viele Schritte rückgängig über mehrere Fenster hinweg, leeres Projekt, sehr großes Projekt, sehr schnelle Klicks.
4. Behebe jeden Mangel an der Ursache und sichere ihn mit einem Test oder einem Schritt im passenden Lauf ab. Fehlt eine Funktion des Auftrags, baue sie. Geht etwas in dieser Technik wirklich nicht, baue die beste echte Alternative und dokumentiere die Grenze.
5. Sieh dir Bilder deiner Fenster vergrößert an (1920 × 1080, 1366 × 768, schmales Fenster 320 px): Überlappung, abgeschnittene Texte, schwacher Kontrast, uneinheitliche Wörter für dieselbe Sache. Behebe, was du findest.

Maßstab des Auftraggebers: „perfekt …, ohne Kompromisse, extrem umfangreich und sehr sehr einfach zu bedienen“. Keine Attrappen, keine Platzhalter, keine erfundenen Messwerte.

## Regeln
- Zweig `claude/editor-abnahme-<k1…k6>`, ausgehend von claude/kind-ptolemy-tos089. Nur dorthin pushen, kein Pull Request, kein Push auf main oder andere Zweige, kein Force-Push. Früh und oft pushen; die Leitung führt laufend zusammen. Vor dem Abschluss claude/kind-ptolemy-tos089 einmischen.
- Sechs Abnahmen laufen gleichzeitig. Bleib in deinem Bereich; an gemeinsamen Dateien (src/editor/core, ui, shell, game, main.ts, editor.css) nur kleine, gezielte Änderungen. Mängel in fremden Bereichen nur im Bericht nennen.
- Spielcode (src/** außer src/editor und src/pack) nur ändern, wenn es nicht anders geht, ohne Wirkung und Kosten im normalen Spiel; src/sim bleibt ohne DOM, Three und Math.random. Der normale Spieler darf nichts merken, und der Benutzer des Editors bekommt im normalen Spiel keinen Vorteil. Nichts darf aus dem Sandkasten auf Server, echte Spielstände oder andere Spieler wirken.
- Bezeichner Englisch, Texte und knappe Kommentare Deutsch, lesbarer Code, keine neuen Abhängigkeiten.
- Tests nie abschwächen, überspringen oder Grenzen anheben. Keine kostenpflichtigen Dienste, nichts über ElevenLabs, Suno oder Tripo erzeugen. Chromium und Playwright sind da, npm ci genügt. Den Spielserver im Netz nicht aufrufen.
- Die Andenken-Bilder (public/andenken) sind privat und im Editor gesperrt; das muss so bleiben. Bilder aus der Zuflucht nie ins Repo legen. Keine Zugangsdaten, Serveradressen oder E-Mail-Adressen ins Repo.

## Prüfen vor dem abschluss
npx tsc --noEmit; npx vitest run tests/editor. tests/pack. dazu Tests des berührten Spielcodes; npm run build; die Browserläufe deines Bereichs.

## Abschluss
Alles pushen und mit einem kurzen Bericht enden: was fehlte und jetzt geht, was geprüft ist und mit welchem Ergebnis, was offen bleibt. Keine Rückfragen stellen; bei Unklarheit die sinnvollste Lösung wählen und nennen. Arbeite durch, bis jede Zeile deiner Tabelle „geht“ oder eine begründete Grenze hat.

## Bereiche

### K1: szene-physik

Abschnitte 5, 8, 9 und 10. Scene Editor, World Editor, Hierarchie, Object Inspector, Physics Editor, AI & Entity Editor (Module scene, world, hierarchy, physics, ai, entities). Zusätzlich als Probe aufs Ganze: Baue nur mit der Maus eine kleine eigene Karte mit zwei Räumen, Tor, Schalter, drei Gegnern, Licht, Wetter und Truhe, spiele sie mit F5 durch, speichere, lade neu und spiele sie noch einmal. Alles, was dabei stockt oder unklar ist, beheben.

### K2: gestalten

Abschnitte 6, 7, 12, 13, 14 und 20. Animation Editor, Cutscene Editor, Audio Editor, UI Editor, Asset Browser, Material & Shader Editor (Module animation, cutscene, audio, ui-editor, assets, materials). Probe aufs Ganze: Lege eine eigene Bewegung mit Keyframes und Bézier-Kurve an, benutze sie in einer neuen Zwischensequenz mit zwei Kameras, Dialog, Untertitel, Musik, Klang, Blende, Partikeln und Lichtwechsel, scrubbe sie durch, speichere, lade neu, spiele sie ab. Kuschel und Gizmo dürfen in keiner Szene zu Schaden kommen; diese Sperre muss halten.

### K3: spiel-pruefen

Abschnitte 11, 15, 18, 21, 22 und 23. Gameplay Editor, Savegame Editor, Testzustände, Debug Console, Event und Bug Recorder, Test & Simulation Center, Snapshots, Verlauf und Vergleich (Module gameplay, saves, states, console, recorder und das Prüfzentrum; dazu core/history, project, diff). Probe aufs Ganze: Erzeuge mit einem selbst gebauten Zustand einen reproduzierbaren Fehlerfall, nimm ihn auf, spiele die Aufnahme bitgleich nach, mache daraus einen Test, lass ihn mehrfach laufen, vergleiche zwei Berichte und exportiere alles. Belege außerdem, dass echte Spielstände bei keiner dieser Bedienungen verändert werden.

### K4: logik-messen

Abschnitte 16, 17, 19, 24 und 25. Visual Scripting, Inhaltspaket und Einspielen, Balancing, Project Settings, Abhängigkeiten, Network Debugger, Performance Profiler (Module scripting, balance, settings, network, profiler; src/pack, tools/einspielen.mjs). Probe aufs Ganze: Setze das Beispiel „Trigger betreten, Animation starten, Sound abspielen, Tür öffnen“ mit der Maus zusammen, spiele es, speichere das Projekt, spiele es mit npm run editor:einspielen in einer Wegwerf-Kopie des Repos ein, baue dort Spiel und Server und belege, dass der Inhalt im normalen Spiel ohne Editor und im Zusammenspiel zu zweit auf beiden Geräten gleich läuft. Prüfe jeden Messwert gegen eine zweite Quelle; nicht messbare müssen als solche gekennzeichnet sein.

### K5: sicherheit

Abschnitte 2, 3 (Sicherheit der Integration), 24 und 26. Berechtigung, absolute Trennung und Last des normalen Spiels. Denke wie ein Angreifer und wie ein misstrauischer Prüfer. a) Server: Jede Seite, Datei und Schnittstelle des Editors ohne Rolle, mit falscher Rolle, mit gleichem oder ähnlich geschriebenem Namen, mit alter Sitzung nach Entzug, mit Telefon, mit veränderten Kopfzeilen, Pfadtricks und Zwischenspeichern; nur im eigenen lokalen Dienst testen. b) Trennung: Alle Eingriffe des Editors in den Spielkern (git diff gegen den Merge-Punkt vor dem Editor, src/** außer src/editor) Zeile für Zeile durchsehen. Kann ein Spieler oder ein manipulierter Mitspieler darüber irgendetwas auslösen? Bleibt nach dem Verlassen des Editors irgendein Zustand zurück (Speicher, Einstellungen, Zwischenspeicher, Service Worker, Sitzung, Gruppe, Zuflucht)? Hat das Entwicklerkonto im normalen Spiel irgendeinen Vorteil? c) Last: Downloadgröße, Startzeit und Rechenzeit je Schritt des normalen Spiels vor und nach dem Editor messen und Mehrkosten beseitigen; der Spielverlauf muss Schritt für Schritt gleich bleiben. d) Eingaben: Projektdateien, Aufzeichnungen, Testzustände und Skripte von Fremden dürfen beim Import keinen Code ausführen, nichts aufhängen und nichts überschreiben; ebenso das Einspielwerkzeug (Pfade, Größe, kaputte und böswillige Inhalte). Alles Gefundene beheben und mit Tests absichern.

### K6: bedienung

Abschnitte 4, 23, 25 und 26. Grundstruktur und Bedienbarkeit des ganzen Editors aus Sicht einer Person, die zum ersten Mal einen Game Editor öffnet und kein Handbuch liest. Bereich: src/editor/core, ui, shell, main.ts, editor.css sowie Texte und Beschriftungen aller Module (hier darfst du ausnahmsweise überall Beschriftungen vereinheitlichen; Funktionen fremder Module nicht umbauen). a) Jeder Punkt aus Abschnitt 4: verschiebbare Fenster, Größen, Reiter, Drag-and-drop, Kontextmenüs, Tooltips, Suche, Tastenkürzel, Verlauf, Anordnungen speichern und wiederherstellen, Maximieren, Ein- und Ausblenden. b) Ein kurzer Einstieg im Editor selbst: beim ersten Start ein überspringbarer Rundgang an den echten Bedienelementen und eine Startseite mit fertigen Wegen („Gegner setzen“, „Karte bauen“, „Szene filmen“, „Werte ändern“, „Fehler nachstellen“), die das passende Werkzeug samt Anordnung öffnen und den ersten Schritt zeigen. Jederzeit wieder aufrufbar. c) Zwanzig typische Aufgaben aus allen Bereichen ohne Vorwissen lösen, Klicks zählen und jeden Umweg abstellen. d) Eine Sprache: gleiche Wörter, gleiche Stellen, gleiche Zeichen in allen Fenstern; deutsche Bezeichnungen mit dem gängigen Fachwort im Tooltip. e) Tastatur, Fokus, Kontrast und Schriftgrößen; Verhalten bei 1366 × 768 und bei 2560 × 1440. Schon bekannt: In der rechten Spalte werden Reiter bei mehreren offenen Fenstern bis auf „Inspek…“ oder „K“ gekürzt; Reiter müssen immer lesbar bleiben (zum Beispiel weniger Reiter je Spalte, zweite Zeile oder Auswahlmenü für den Rest).
