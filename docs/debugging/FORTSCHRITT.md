# Debugging-Modus: Fortschritt

Stand der Pakete; gepflegt von der Leitung beim Zusammenführen. Einzelheiten je Paket in `docs/debugging/<paket>.md`.

| Paket | Bereiche | Stand |
|---|---|---|
| Grundlage | Fenster, Verlauf, Projekt, Ablage, Spielrahmen, Hierarchie, Object Inspector, Berechtigung | fertig |
| E1 | Scene Editor, World Editor | in Arbeit |
| E2 | Animation Editor, Cutscene Editor, gemeinsame Zeitleiste | in Arbeit |
| E3 | Physics Editor, AI & Entity Editor | in Arbeit |
| E4 | Gameplay Editor, Savegame Editor, Testzustände | in Arbeit |
| E5 | Audio Editor, Asset Browser | in Arbeit |
| E6 | UI Editor, Material & Shader Editor | in Arbeit |
| E7 | Performance Profiler, Network Debugger, gemeinsame Diagramme | in Arbeit |
| E8 | Debug Console, Event & Bug Recorder, Test & Simulation Center | in Arbeit |
| E9 | Visual Scripting, Inhaltspaket und Einspielen, Balancing, Project Settings, Abhängigkeiten | in Arbeit |

## Geprüft im fertigen Bau hinter dem echten Dienst

`npm run build && npm run server:build && node e2e/editor-zugang.mjs [Bilderordner]`: Gast, fremdes Konto, Konto mit dem richtigen Namen ohne Rolle, dasselbe Konto am Telefon und entzogene Rolle bekommen für Seite, Programmdateien und Schnittstelle nur 404. Mit Rolle startet der Editor aus dem Hauptmenü; Szene, Hierarchie, Inspektor, Rückgängig und Speichern gehen, der echte Spielstand bleibt Zeichen für Zeichen gleich.
