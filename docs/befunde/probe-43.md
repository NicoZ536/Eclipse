# Probe Fassung 43

## Ergebnis: Ja, mit einer Korrektur
Geprüft: `claude/eclipse-j-inhalte` bei `3478a978` (`RELEASED = 0`) gegen den echten Code der Fassung 42 (`main`, `59c700e2`). Die Korrektur liegt auf `claude/eclipse-i-leistung` und muss mit in Fassung 43.

## Gefunden und behoben
**Falsche Konfliktfrage nach dem Update.** Fassung 43 legt in jedem Stand fünf neue Rohstoffe mit Bestand 0 an. Damit änderte sich die Kennung, an der das Spiel erkennt, ob auf einem Gerät etwas Neues liegt. Wer in Fassung 42 an zwei Geräten spielte, hätte am zweiten wählen müssen, welcher Stand gilt, obwohl nur am ersten gespielt wurde. Wählt man falsch, liegt der andere nur noch 30 Tage als ältere Fassung im Konto.
Neue Rohstoffe zählen jetzt erst, wenn man welche hat (`src/meta/saving/compare.ts`). Test mit zwei Geräten: `tests/app.account.update.test.ts`, ohne die Korrektur schlägt er fehl.

## 42 → 43 → 42 → 43
Vier Stände, erzeugt und gespeichert mit Fassung 42: neues Spiel, Kapitel 3, alle fünf Kapitel, zwei Welten. In jeder Fassung geladen, Gold geändert, gespeichert und einen Lauf auf dem Server verbucht oder offen gelassen.

| Geprüft | Ergebnis |
|---|---|
| Inhalt nach jedem Wechsel | gleich, Feld für Feld; nur die fünf Rohstoffe mit Bestand 0 kommen und gehen |
| Kennung des Inhalts | gleich in beide Richtungen |
| Offene Läufe | die jeweils andere Fassung bucht sie nach |
| Hinweise beim Laden | keine |
| `SAVE_VERSION`, Erfahrungskurve | unverändert 3 und 2 |
| Schema der Datenbank | 43 hebt es von 2 auf 3 und ergänzt nur; 42 arbeitet damit weiter |
| `eclipse probe` | beide gebauten Dienste bestehen sie auf derselben neuen Datenbank |

## Spätere Etappen
Nichts zu sehen: 0 Treffer in 1.684 Textzeilen aller Fenster und Gespräche bei der Suche nach 184 Namen aus den Etappen 2 bis 8 und den Wörtern der Frostkrone (`e2e/etappen.mjs`, Stellung „aus“). Auch Merker, Ziele und der Ausblick nach einem Lauf nennen nichts.

## Für Etappe 1
- Mit der ersten Etappe gilt Erfahrungskurve 3. Fassung 42 kennt sie nicht, Fassung 43 schon. Zurückrollen von Etappe 1 also nur auf 43, nicht weiter: Fassung 42 übernähme die Erfahrung ab Level 27 ohne Umrechnung.
- Der rote Test auf Js Zweig (`tests/pace.test.ts`) erwartete fest Kurve 2. Er fragt jetzt nach der geltenden.

## Nicht geprüft
Echte Geräte und der Dienst auf dem Zielrechner.
