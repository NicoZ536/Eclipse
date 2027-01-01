# Paket H2: Veröffentlichen

Aus dem Editor direkt zu allen Spielern, ohne Quelltext, Bau und Serverzugang. Der alte Weg über `npm run editor:einspielen` bleibt daneben bestehen.

## Bedienung

Fenster „Veröffentlichen“ (Menü Projekt oder Strg+P), fünf Schritte und der Verlauf:

1. **Prüfen.** Das Projekt geht zum Server, der es in etwa zehn Sekunden vollständig prüft. Ein Klick auf einen Befund öffnet die Stelle.
2. **Neuigkeiten.** Höchstens 8 Zeilen. Sie erscheinen im Spiel als „Update 83,01“ im gewohnten Fenster und in den Patchnotes.
3. **Ausprobieren.** Testfassung einschalten und spielen. „Einladungslink erstellen“ holt bis zu drei Freunde dazu (Link gilt einen Tag, Konto nötig).
4. **Vergleichen** mit der laufenden, jeder früheren oder keiner Fassung: Werte vorher und nachher.
5. **Veröffentlichen**, sofort oder zu einem Zeitpunkt (bis 60 Tage voraus). Verlangt das Passwort.

**Verlauf:** alle Fassungen und das Protokoll. „Zurücknehmen“ (mit Passwort) stellt die vorige wieder her. Jede frühere lässt sich erneut veröffentlichen oder als Projekt öffnen.

Bei den Spielern: Im Hauptmenü lädt die neue Fassung von selbst. Wer spielt, sieht den gewohnten Hinweis und spielt seine Runde zu Ende. Eine Gruppe spielt immer dieselbe Fassung.

Auf dem Server: `eclipse inhalt stand` (was läuft, letzte Vorgänge), `aus` (sofort das Spiel ohne Inhalt), `an`. Geht auch bei stehendem Dienst.

## Aufbau

| Wo | Was |
|---|---|
| `src/contracts/release.ts` | Vertrag und alle Grenzen |
| `src/editor/modules/release/` | Fenster, Hochladen in Stücken, Vergleich |
| `server/release/` | `check` (Prüfung), `store` (Datenbank und Dateien), `service` (Ablauf, Auslieferung, Zeitplan), `people` (Testspieler) |
| `server/{threads,meister}.ts`, `server/rooms/{Halls,halle}.ts` | Fäden für Prüfung und Missionen |
| `src/pack/release/` | Laden im Spiel, Regeln, Bild, Probe, Trennung der Testseite |
| `src/meta/saving/rest.ts` | Ruheplatz im Spielstand |

Neue Abschnitte anderer Pakete gehen ohne Anmeldung mit: Prüfung, Spiel und Server lesen `src/pack/{shape,sim,view}` als Ordner. Klassen von three schreiben sie dort als `THREE.Name`, der Bau nimmt nur diese mit.

## Entscheidungen

- **Der Vermerk steht in der Startseite.** Mit Fassung schreibt der Server ihre Kennung hinein, das Spiel holt `fassung/<summe>.json`. Ohne Fassung ist die Seite Byte für Byte die gebaute und es gibt keine Anfrage. Der Titel wächst um 3,6 kB, der Kartenhelfer gar nicht.
- **Dateien liegen auf der Platte** (`daten/inhalt/<prüfsumme>`), nur ihr Verzeichnis in der Datenbank: Sonst enthielte jede tägliche Sicherung alle Klänge und Modelle. Eine Kopie liegt in `sicherungen/inhalt/`.
- **Eine Halle je Fassung.** Regeln gelten je Faden. Missionen mit Inhalt laufen darum in einem eigenen Faden, höchstens zwei zugleich; ohne Inhalt bleibt alles im Hauptfaden wie bisher. Stürzt eine Halle ab, enden nur ihre Missionen, Funde bis zum letzten Zwischenstand bleiben.
- **Die Testfassung ist eine eigene Seite** (`probe/`) mit eigener Datenbank. Jeder Tester spielt mit einer Kopie seines Stands, zurück führt kein Weg. Darum ist auch das Spiel zu zweit sicher.
- **Abgelöste Fassungen bleiben 6 Stunden abrufbar**, weil offene Seiten Bilder und Klänge erst bei Bedarf laden.
- **Ruheplatz.** Was die Regeln nicht kennen (`x_…`), wandert in `resting` und kehrt an seinen Platz zurück, sobald es die Fassung wieder gibt.
- **Nach einem Programm-Update** prüft der Server den Inhalt neu, die Probe vor dem Umschalten auch. Passt er nicht mehr, läuft das Spiel ohne ihn und das Fenster sagt es.
- **Dreimal mit Inhalt nicht hochgekommen:** Der Dienst schaltet ihn selbst ab. Ein geordnetes Anhalten zählt nicht als Fehlstart, auch nicht kurz nach dem Start.
- **Kuschel, Gizmo und das Holzschild:** Skripte und Objektbewegungen konnten sie bisher treffen („nächstes Ding entfernen“). Das ist jetzt gesperrt.

## Grenzen

Abschnitte zusammen 8 MB (gepackt 3 MB), Regeln 400 kB, Datei 24 MB, je Fassung 80 MB in 400 Dateien, alle Fassungen 240 MB, 40 Fassungen. Bilder höchstens 8192 Punkte je Seite. Prüfung höchstens 150 s.

**Speicher**, Spitzen am gebauten Dienst (weich 448, hart 576 MiB), je zehn Läufe mit Node 22 und dem ausgelieferten Node 26: Ruhe rund 152 / 170 MiB, Prüfung 271 / 318, Mission zu zweit mit Inhalt 228 / 279, Prüfung während dieser Mission 331 / 354, zweite Halle mitten in einer Prüfung 350 / 376, zwei Hallen 288 / 321. Die Welt hielt überall 60 Schritte je Sekunde. Stehen zwei Hallen, ruht jede Prüfung. Große Fassungen (gut 5 MB Bilder) kosten mit Node 26 rund 40 MiB mehr, höchstens 402. Ursachen, Messstand (`node e2e/speicher-dienst.mjs`) und Verworfenes: [befunde/server-s1.md](../befunde/server-s1.md).

Damit es so bleibt: Hauptfaden und Hallen laden den Kartenbau (`src/sim/world/generator`) nicht, auch nicht über `server/worker/jobs.ts`; wer nur Pfade oder den Helferfaden braucht, nimmt `worker/paths.ts` und `worker/thread.ts`. `tests/server.process.test.ts` wacht darüber.

## Geprüft

Auf dem Stand mit F1, F3, G2 bis G4 und H1:

- `npm run typecheck` und alle Server-, Netz-, Gruppen-, Lade-, Inhalts-, Spielstand-, Oberflächen- und Editortests. Neu: `release.check`, `server.release`, `server.halls`, `meta.resting`.
- `node e2e/editor-engine-h2.mjs` gegen den fertigen Bau, mit den Rechten des Betriebs: `editor` (Vorlage bis Zurücknehmen mit der Maus), `test` (zu zweit in der Testfassung), `spiel` (zweites Konto, allein, zu zweit, Zurücknehmen mitten in der Runde, Neustart, Absturz, `eclipse inhalt`), `angriff` (50 Prüfungen), `umstieg` (von Schema 4 vor, zurück und wieder vor, Wiederherstellung).
- `editor-zugang`, `editor-trennung`, `editor-freischaltung` (gegen Fassung 82; erwartet jetzt Schema 5) ohne Befund.
- `editor-einspielen`: 26 von 27. „Tür im Bild in der Breite gezogen“ schlägt fehl, genauso dreimal von dreimal auf dem Stand vor diesem Paket.
- `laden.test` misst weiter dieselben Grenzen. Angepasst: Es gibt nun zwei Kartenhelfer mit gleichnamigen Teilen, der Test nimmt die des gewöhnlichen.

- Schranke mit dem ausgelieferten Node: `angriff` lief damit durch (`ECLIPSE_NODE=<pfad>`). `nachweis.mjs` kennt jetzt den Werkmeister; auch über ihn startet nichts Fremdes und liest nichts außerhalb.

**Nicht geprüft:** die systemd-Unit (`pruefen.sh`, läuft in der CI), ein echter Server, echte Telefone. Editor und Spiel zugleich in einem Browser ohne Grafikkarte: Dort steht der Grafikprozess, auch mit dem gewöhnlichen Spiel.

## Was ohne Code geht und was nicht

**Geht:** alles, was ein Projekt enthält, also Werte, Karten, Skripte, Figuren, Filme, Bewegungen, Klänge, Bilder, Modelle, Materialien, Umgebung und Oberfläche, samt Neuigkeiten, Test, Zeitplan und Rücknahme.

**Geht nicht:**

- Programmcode. Fehlt ein Baustein, braucht es weiter ein Programm-Update.
- Teilweise veröffentlichen. Eine Fassung ist immer das ganze Projekt und ersetzt die vorige; das Fenster warnt, wenn dem Projekt etwas Laufendes fehlt.
- Änderungen an einer Szene gelten für genau ihre Karte. Freie Expedition und jeder Auftrag desselben Gebiets sind eigene Karten; Skripte mit einem Gebiet gelten auf allen.
- Während noch zwei ältere Fassungen gespielt werden, können Gruppen mit einer dritten erst aufbrechen, wenn eine davon zu Ende ist. Das Spiel sagt es.
- Eine schlechte, aber gültige Fassung erkennt keine Prüfung: Ob es Spaß macht, zeigt nur die Testfassung.
