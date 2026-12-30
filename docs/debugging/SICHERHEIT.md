# Debugging-Modus: Berechtigung und Grenzen

## Wer darf hinein

Ein Zugriff gilt nur, wenn **alle** Punkte zutreffen. Der Server prüft sie bei jeder einzelnen Anfrage (`server/auth/dev.ts`, `server/worker/dev.ts`, `server/api/dev.ts`):

1. gültige Anmeldung mit Name und Passwort, wie bei jedem Spieler;
2. das Konto trägt die **Entwicklerrolle**. Sie steht in der Datenbank an der internen Kennung des Kontos und wird ausschließlich auf dem Server mit `eclipse entwickler an` vergeben, mit `eclipse entwickler aus` entzogen;
3. der Name des Kontos ist `NicoZ536`. Der Name allein genügt nie: Wer ihn sich irgendwo einträgt, hat keine Rolle.

Fehlt etwas, antwortet der Server auf `editor.html`, `editor-spiel.html`, `editor/*` und `/api/dev/*` genauso wie bei einer Seite, die es nicht gibt (404). Er verrät also nicht, dass es dort etwas gibt.

Der Menüpunkt „Debugging-Modus“ erscheint nur bei angemeldetem Entwicklerkonto am Computer. Das ist Bequemlichkeit, kein Schutz; der Schutz ist der Server.

## Absolute Trennung vom normalen Spiel

- Die Rolle ändert im Spiel nichts. Simulation, Mehrspieler, Beute und Konten fragen sie nirgends ab.
- Der Editor startet das Spiel in einem Sandkasten (`src/editor/game/sandbox.ts`): eigener Vorsatz für alle Schlüssel im Browserspeicher, kein Zugriff auf die Schnittstelle des Spielservers, keine WebSocket-Verbindung, keine Zählpixel. Ein Debugging-Lauf kann daher weder den echten Spielstand noch andere Spieler erreichen.
- Der Netzwerk-Prüfstand simuliert Host und Mitspieler vollständig im Browser.
- Der echte Spielstand wird nur gelesen, als Kopie: `GET /api/dev/saves` (Liste der Fassungen) und `GET /api/dev/save` (eine Fassung), beide mit derselben Prüfung und nur für das eigene Konto. Zurück führt kein Weg.

## Grenzen, ehrlich benannt

- **Der Quelltext des Spiels ist öffentlich.** Wer ihn herunterlädt, kann den Editor bei sich selbst bauen und dort eine eigene Kopie des Spiels verändern. Das verhindert keine Prüfung. Er erreicht damit aber weder den Server noch fremde Konten oder Spiele, denn dort zählt nur, was der Server zulässt.
- **Programme im Browser sind veränderbar.** Alles, was der Browser anzeigt oder ausblendet, ist kein Sicherheitsnachweis. Deshalb liegt jede Entscheidung auf dem Server.
- **Die Prüfung auf „Computer“** beruht auf der Kennung des Browsers und auf Maus und Bildschirmgröße. Sie hält die Oberfläche vom Telefon fern, ist aber kein Schutz.
- **Wer Passwort oder Anmeldung des Kontos besitzt, ist für den Server dieses Konto.** Ein starkes Passwort ist Teil des Schutzes. Im Verdachtsfall: `eclipse entwickler aus`, Passwort ändern, Rolle neu vergeben.
- **Der Betreiber des Servers** kann die Rolle vergeben. Das ist gewollt.

## Regeln für neue Module

- Keine neue Serverroute ohne `Dev`-Prüfung und Test in `tests/server.dev.test.ts`.
- Kein Weg aus dem Sandkasten: keine eigenen Netzaufrufe, kein Zugriff auf Schlüssel ohne den Vorsatz des Editors. Bilder, Klänge und Modelle kommen aus Dateien des Spiels oder aus Dateien, die der Benutzer selbst auswählt.
- Kein `eval`, kein `new Function`: Konsole und visuelle Skripte führen nur angemeldete Befehle und Knoten aus.
- Kein neuer Schalter im Spiel, der ein Verhalten nur für den Editor freigibt.
- Dateien aus fremder Hand (Projekt, Aufzeichnung, Prüfung, Testzustand, Skript, Bild) sind Eingaben eines Angreifers: Erst ganz prüfen, dann Bestehendes ersetzen; Zahlen und Mengen begrenzen; Befehle daraus nur über `safeFromFile` (`src/editor/core/commands.ts`).
- Neue Befehle, die Gespeichertes ersetzen oder löschen, Dateien ausgeben oder den Editor verlassen, gehören in die Sperrliste neben `safeFromFile`.

Abnahme mit allen Angriffen, Funden und Messwerten: [abnahme/sicherheit.md](abnahme/sicherheit.md). Läufe: `node e2e/editor-zugang.mjs` und `node e2e/editor-trennung.mjs`.
