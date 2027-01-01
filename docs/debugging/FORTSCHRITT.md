# Debugging-Modus: Fortschritt

Stand der Pakete; gepflegt von der Leitung beim Zusammenführen. Einzelheiten je Paket in `docs/debugging/<paket>.md`.

| Paket | Bereiche | Stand |
|---|---|---|
| Grundlage | Fenster, Verlauf, Projekt, Ablage, Spielrahmen, Hierarchie, Object Inspector, Berechtigung | fertig |
| E1 | Scene Editor, World Editor | fertig und abgenommen ([Bericht](szene.md)) |
| E2 | Animation Editor, Cutscene Editor, gemeinsame Zeitleiste | fertig und abgenommen ([Bericht](animation.md)) |
| E3 | Physics Editor, AI & Entity Editor | fertig und abgenommen ([Bericht](physik-ki.md)) |
| E4 | Gameplay Editor, Savegame Editor, Testzustände | fertig und abgenommen ([Bericht](spiel.md)) |
| E5 | Audio Editor, Asset Browser | fertig und abgenommen ([Bericht](klang-assets.md)) |
| E6 | UI Editor, Material & Shader Editor | fertig und abgenommen ([Bericht](oberflaeche-material.md)) |
| E7 | Performance Profiler, Network Debugger, gemeinsame Diagramme | fertig und abgenommen ([Bericht](messen-netz.md)) |
| E8 | Debug Console, Event & Bug Recorder, Test & Simulation Center | fertig und abgenommen ([Bericht](konsole-pruefen.md)) |
| E9 | Visual Scripting, Inhaltspaket und Einspielen, Balancing, Project Settings, Abhängigkeiten | fertig und abgenommen ([Bericht](skripte-projekt.md)) |

## Geprüft im fertigen Bau hinter dem echten Dienst

`npm run build && npm run server:build && node e2e/editor-zugang.mjs [Bilderordner]`: Gast, fremdes Konto, Konto mit dem richtigen Namen ohne Rolle, dasselbe Konto am Telefon und entzogene Rolle bekommen für Seite, Programmdateien und Schnittstelle nur 404. Mit Rolle startet der Editor aus dem Hauptmenü; Szene, Hierarchie, Inspektor, Rückgängig und Speichern gehen, der echte Spielstand bleibt Zeichen für Zeichen gleich.

## Abnahme

Sechs Sessions, die am Bau nicht beteiligt waren, prüfen jede Zeile des Auftrags mit echter Maus und Tastatur und beheben Mängel selbst. Ergebnis je Bereich in `docs/debugging/abnahme/<kurz>.md`.

| Abnahme | Bereich | Bericht | Stand |
|---|---|---|---|
| K1 | Szene, Welt, Physik, KI | [Bericht](abnahme/szene-physik.md) | bestanden |
| K2 | Animation, Cutscene, Klang, Oberfläche, Assets, Material | [Bericht](abnahme/gestalten.md) | bestanden |
| K3 | Gameplay, Spielstände, Konsole, Aufzeichnung, Prüfungen, Verlauf | [Bericht](abnahme/spiel-pruefen.md) | bestanden |
| K4 | Visuelle Skripte, Einspielen, Balancing, Netz, Leistung | [Bericht](abnahme/logik-messen.md) | bestanden |
| K5 | Berechtigung, Trennung vom normalen Spiel, Last, böswillige Eingaben | [Bericht](abnahme/sicherheit.md) | bestanden |
| K6 | Grundstruktur, Einstieg, einheitliche Bedienung | [Bericht](abnahme/bedienung.md) | bestanden |

## Stand der Zusammenführung (30.12.)

- Alle neun Pakete und alle sechs Abnahmen zusammen: Typprüfung ohne Fehler, 1.574 Tests in 101 Dateien rund um Editor, Inhaltspaket, Entwicklerzugang, Oberfläche und Laden grün; der volle Testlauf und das Serverpaket laufen bei jedem Stand in der CI.
- Spielkern mit und ohne Editor-Eingriffe Schritt für Schritt gleich: elf Gebiete, rund 316.000 Schritte, gleiche Prüfsummen.
- Browserläufe `e2e/editor-*.mjs` bedienen jedes Fenster mit echter Maus und Tastatur. Sie gehören nacheinander gestartet: Neben einem vollen Testlauf reißen die Fristen.

## Nicht gemessen

- Bildraten auf einer echten Grafikkarte und Firefox: Geprüft wurde in Chromium ohne Grafikkarte.

## Ausgeliefert (30.12.)

- Fassung 83 läuft, der Zugang ist für das eine freigegebene Konto vergeben. Generalprobe des Umstiegs 19 von 19 Schritten, Zugang und Trennung grün.

## Nächste Runde: Filmbearbeitung vereinfachen

| Paket | Aufgabe | Stand |
|---|---|---|
| F1 | Rahmen, Bilderleiste, Ansicht „Genau“ aufräumen | übernommen, Browserlauf und Bilder geprüft |
| F2 | Kamera und Figuren im Bild | übernommen, Browserlauf und Bilder geprüft |
| F3 | Neuer Film, Text, Klang, Stimmung | übernommen, Browserlauf und Bilder geprüft |

Vorgabe: `docs/debugging/pakete/F-FILM-EINFACH.md`.

## Dazu: Editor als eigene Werkstatt

| Paket | Aufgabe | Stand |
|---|---|---|
| Ziehen | Anfasser folgen der Maus, Alt zieht zehnmal feiner, der Griff des Gewählten geht vor | fertig |
| G1 | Wenige, sinnvolle Schlüsselbilder für alle eingebauten Bewegungen, Umfang des Animation Editors | übernommen, Browserlauf und Bilder geprüft |
| G2 | Figuren im Film einzeln animieren | übernommen, Browserlauf und Bilder geprüft |
| G3 | Kameraführung, gemeinsamer Anfasser, Genauigkeit | übernommen, Browserlauf und Bilder geprüft |
| G4 | Objektwerkstatt | übernommen, Browserlauf und Bilder geprüft |
| G5 | Vergleich mit großen Engines, Effekt-Editor, Lücken (`werkstatt-g5.md`) | übernommen, Browserlauf und Bilder geprüft |
| G6 | Teile einer Figur (Schwert, Umhang, Hut) unabhängig bewegen (`werkstatt-g6.md`) | übernommen, Browserlauf und Bilder geprüft |

Vorgabe: `docs/debugging/pakete/G-WERKSTATT.md`. Gemessen am Hüftknochen des Wächters, 20 Bildpunkte Mausweg an einer schräg stehenden Achse: vorher 0,67 m, jetzt 0,27 m, mit Alt 0,03 m.

## Dazu: vollständige Game Engine ohne Code

| Paket | Aufgabe | Stand |
|---|---|---|
| H1 | Blaupausen für alles (`engine-h1.md`) | übernommen, Browserlauf und Bilder geprüft |
| H2 | Updates aus dem Editor veröffentlichen und zurücknehmen (`engine-h2.md`) | übernommen, Browserlauf und Bilder geprüft |
| H3 | Klassen, Fähigkeiten, Gegenstände, Gegner, Bosse von Grund auf (`engine-h3.md`) | übernommen, Browserlauf und Bilder geprüft |
| H4 | Gebiete, Karten, Aufträge, Gespräche, Kapitel (`engine-h4.md`) | übernommen, Browserlauf und Bilder geprüft |
| H5 | Menüs, Steuerung, Regeln, neues Spiel aus leerer Vorlage (`engine-h5.md`) | übernommen, Browserlauf und Bilder geprüft |

Vorgabe: `docs/debugging/pakete/H-ENGINE.md`.

## Abschluss-Abnahme durch Unbeteiligte

| Paket | Aufgabe | Stand |
|---|---|---|
| A1 | Neuer Inhalt für Eclipse nur mit dem Editor: Waffe, Boss, Gebiet, Auftrag, Film, veröffentlicht und von einem zweiten Konto gespielt (`abnahme/a1.md`) | Urteil „Ja“ nach den behobenen Fehlern, übernommen |
| A2 | Zwei kleine andere Spiele nur mit dem Editor (`abnahme/a2.md`) | Urteil „Ja“, übernommen |

Die danach für Fassung 87 offenen Punkte (eigenes Gebiet als Drehort, gemeinsame Filme, „Neue Bewegung …“, eigener Boss im Bossfilm, ein Heimportal, Stillstand beim Gastgeber) sind erledigt, siehe `abnahme/a1.md`.

## Grenzen schließen

| Paket | Aufgabe | Stand |
|---|---|---|
| E2 | Umzug der Blaupausen, Raumbilder und Kartenwahl, Mimik, Fassungen, Ersetzen in vielen Texten (`e2-grenzen.md`) | fertig auf `claude/editor-e2`, Browserläufe und Bilder geprüft |
| E3 | Ein Durchgang am Stück: vom leeren Projekt bis zum gemeinsamen Spiel mit zwei Browsern, Funde an der Ursache behoben, Reste aus E2 (`e3-durchgang.md`) | fertig auf `claude/editor-e3`, Dauerlauf `editor-e3` bestanden |
| E4 | Editor im Kern von Safari, Räume auf gezeichneten Karten, Freigabe von Sprachen, Bodenflächen und Geschosse als Effektschichten (`e4-safari.md`) | fertig auf `claude/editor-e4`; auf einem echten MacBook nicht geprüft |
