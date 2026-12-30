# Debugging-Modus: Fortschritt

Stand der Pakete; gepflegt von der Leitung beim Zusammenführen. Einzelheiten je Paket in `docs/debugging/<paket>.md`.

| Paket | Bereiche | Stand |
|---|---|---|
| Grundlage | Fenster, Verlauf, Projekt, Ablage, Spielrahmen, Hierarchie, Object Inspector, Berechtigung | fertig |
| E1 | Scene Editor, World Editor | zusammengeführt, in Abnahme ([Bericht](szene.md)) |
| E2 | Animation Editor, Cutscene Editor, gemeinsame Zeitleiste | zusammengeführt, in Abnahme ([Bericht](animation.md)) |
| E3 | Physics Editor, AI & Entity Editor | zusammengeführt, in Abnahme ([Bericht](physik-ki.md)) |
| E4 | Gameplay Editor, Savegame Editor, Testzustände | zusammengeführt, in Abnahme ([Bericht](spiel.md)) |
| E5 | Audio Editor, Asset Browser | zusammengeführt, in Abnahme ([Bericht](klang-assets.md)) |
| E6 | UI Editor, Material & Shader Editor | zusammengeführt, in Abnahme ([Bericht](oberflaeche-material.md)) |
| E7 | Performance Profiler, Network Debugger, gemeinsame Diagramme | zusammengeführt, in Abnahme ([Bericht](messen-netz.md)) |
| E8 | Debug Console, Event & Bug Recorder, Test & Simulation Center | zusammengeführt, in Abnahme ([Bericht](konsole-pruefen.md)) |
| E9 | Visual Scripting, Inhaltspaket und Einspielen, Balancing, Project Settings, Abhängigkeiten | zusammengeführt, in Abnahme ([Bericht](skripte-projekt.md)) |

## Geprüft im fertigen Bau hinter dem echten Dienst

`npm run build && npm run server:build && node e2e/editor-zugang.mjs [Bilderordner]`: Gast, fremdes Konto, Konto mit dem richtigen Namen ohne Rolle, dasselbe Konto am Telefon und entzogene Rolle bekommen für Seite, Programmdateien und Schnittstelle nur 404. Mit Rolle startet der Editor aus dem Hauptmenü; Szene, Hierarchie, Inspektor, Rückgängig und Speichern gehen, der echte Spielstand bleibt Zeichen für Zeichen gleich.

## Abnahme

Sechs Sessions, die am Bau nicht beteiligt waren, prüfen jede Zeile des Auftrags mit echter Maus und Tastatur und beheben Mängel selbst. Ergebnis je Bereich in `docs/debugging/abnahme/<kurz>.md`.

| Abnahme | Bereich | Bericht | Stand |
|---|---|---|---|
| K1 | Szene, Welt, Physik, KI | szene-physik | läuft |
| K2 | Animation, Cutscene, Klang, Oberfläche, Assets, Material | gestalten | läuft |
| K3 | Gameplay, Spielstände, Konsole, Aufzeichnung, Prüfungen, Verlauf | spiel-pruefen | läuft |
| K4 | Visuelle Skripte, Einspielen, Balancing, Netz, Leistung | logik-messen | läuft |
| K5 | Berechtigung, Trennung vom normalen Spiel, Last, böswillige Eingaben | sicherheit | läuft |
| K6 | Grundstruktur, Einstieg, einheitliche Bedienung | bedienung | läuft |

## Stand der Zusammenführung (30.12.)

- Alle neun Pakete zusammen: Typprüfung ohne Fehler, 438 Tests von Editor, Inhaltspaket und Entwicklerzugang grün.
- Spielkern mit und ohne Editor-Eingriffe Schritt für Schritt gleich: elf Gebiete, rund 316.000 Schritte, gleiche Prüfsummen.
