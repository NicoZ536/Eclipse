# Roadmap

Status: ☐ offen · ◐ in Arbeit · ☑ fertig und geprüft

| Phase | Inhalt | Status |
|---|---|---|
| 1 | Analyse, Architektur, Verträge | ☑ |
| 2 | Technisches Gerüst (Vite, Three.js, Schleife, Szenen) | ☑ |
| 3 | Charakter, Bewegung, Kamera, PC-/Touch-Steuerung | ☑ Figuren, Umgebung, HUD, PC- und Touch-Steuerung im Spiel; echtes iPhone ungeprüft |
| 4 | Kampfsystem | ☑ 32 Fähigkeiten, Synergien, 32 Segen, 20 Legendäre, Balance als Test abgesichert |
| 5 | Klassen, Begleiter, Gegner-KI, Eliten | ☑ 4 Klassen, 4 Begleiter, 14 Gegner, 10 Eliten |
| 6 | Räume für vier (Spielserver, Lobby, Synchronisierung, Wiederkehr) | ◐ mit vier Browserkontexten gegen den echten Dienst geprüft (`e2e/coop.mjs`), dazu der ganze Weg mit Konto und Neustart (`e2e/gesamt.mjs`); Internet und echte Handys noch offen |
| 7 | Welt, Expeditionen, Ereignisse | ◐ fünf Regionen, Ereignisse, Geschichte im Spiel; Rundgang durch alle Räume läuft (C) |
| 8 | Bosse | ◐ fünf Bosse mit je drei Phasen im Spiel; Sichtprüfung der Phasen 1 und 2 läuft (B) |
| 9 | Fortschritt und Beute | ☑ geprüft, auch im Durchspieltest (`e2e/solo.mjs`) |
| 10 | Heimatbasis | ◐ im Spiel; Einblendungen nach dem Ausbau offen (G) |
| 11 | UI und Feinschliff | ◐ Oberfläche nach Stilvorgabe; Feinschliff und Leistung im Kampf offen (F, G) |
| 12 | Audio (Suno, ElevenLabs) – erst nach fertigem Spiel | ☐ Lead |
| 13 | QA und Veröffentlichung auf eigenem Server | ◐ Dienst mit Konten und Räumen bis vier Spieler gebaut (`SERVER.md`), Einrichten auf dem Server offen; GitHub Pages erhält keine neuen Stände mehr; Prüfung auf echten Geräten offen |
