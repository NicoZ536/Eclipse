# Abnahme K4: Logik, Einspielen, Netz, Leistung

Geprüft am 30.12.2026 im echten Browser mit Maus und Tastatur (`npm run dev`, Chromium über Playwright). Eine Zeile je Punkt des Auftrags. „Lauf“ nennt den wiederholbaren Durchlauf, der es belegt:

- **S** `node e2e/editor-skripte-projekt.mjs [skripte|bausteine|balance|projekt|verweise|bilder]`
- **M** `node e2e/editor-messen-netz.mjs [leistung|netz]`
- **E** `node e2e/editor-einspielen.mjs` (vom Editor bis ins normale Spiel zu zweit)

## 16. Network Debugger

Der Editor hat absichtlich keine Verbindung zum Spielserver. Geprüft wird der Prüfstand: echter Netzwerkcode des Spiels, nachgebildete Leitung.

| Punkt | Stand | Ausgelöst durch | Wirkung erkannt an | Lauf |
|---|---|---|---|---|
| Verbindungsstatus | geht | Prüfstand gestartet, Verbindung über „…“ getrennt | Karte wechselt auf „getrennt“ und findet von selbst zurück | M |
| Ping | geht | Leitung auf Mobilfunk gestellt | Ping steigt über 110 ms; bei 0 ms Latenz 33 ms, dieselbe Zahl wie aus Sende- und Empfangszeit von `ping` und `pong` im Nachrichtenstrom | M |
| Latenz | geht | Latenz 100 ms eingetragen | mittlere Laufzeit der Nachrichten 100,8 ms, aus dem Strom nachgerechnet 100,1 ms | M |
| Datenübertragung | geht | vier Sekunden mitgezählt | Empfang und Versand weichen unter 5 % von der Summe der Bytes aller Nachrichten ab | M |
| Netzwerkereignisse | geht | Reiter „Verlauf“ und „Nachrichten“ | jede Verbindung, jeder Abbruch, jede Nachricht mit lesbarem Inhalt und Filtern | M |
| Synchronisationsstatus | geht | Reiter „Abgleich“ | Abweichung je Figur auf der Karte und als Zahl; Klick lässt den Mitspieler dorthin zeigen | M |
| Fehlerhafte Nachrichten | geht | „Nächste Nachricht beschädigen“ | Nachricht erscheint als unlesbar, der Verlauf nennt sie | M |
| Verbindungsabbrüche | geht | „Verbindung trennen“ | Zähler, Dauer bis zur Rückkehr | M |
| Künstliche Latenz | geht | Feld „Latenz“, Vorlagen | siehe Ping; rückgängig mit Strg+Z | M |
| Paketverlust | geht | 20 % eingetragen | 18 % der Nachrichten wiederholt, Rückstand steigt | M |
| Verbindungsunterbrechungen | geht | Funkloch, Trennen mit Dauer, regelmäßige Funklöcher | Mitspieler steht, holt danach auf | M |
| Synchronisationstests | geht | Reiter „Test“, vier Leitungen | Bericht je Leitung, Urteil „bestanden“ | M |
| Keine Wirkung auf andere Spieler | geht | WebSocket aus dem Sandkasten geöffnet | wird abgewiesen | M |

## 17. Performance Profiler

Jeder Messwert ist gegen eine zweite, unabhängige Quelle geprüft (**M**, Teil „leistung“).

| Punkt | Stand | Zweite Quelle | Ergebnis |
|---|---|---|---|
| FPS | geht | eigener `requestAnimationFrame`-Zähler im Spielfenster | 60,0 gegen 60,0 |
| Frame Time | geht | Kehrwert derselben Uhr; Abschnitte ergeben zusammen die Bildzeit | unter 0,05 ms Rest |
| FPS-Minimum, Durchschnitt, Maximum | geht | Mittel und Grenzen über gestellte Bildfolgen (`tests/editor.profiler`) | gleich |
| Speicherverbrauch | geht | Grafikspeicher ist aus Maßen und Formaten errechnet und so beschriftet; kein Browser nennt ihn | als errechnet gekennzeichnet |
| JavaScript-Heap | geht, **war falsch** | `Runtime.getHeapUsage` des Entwicklerwerkzeugs (Speicher und Puffer) | 1 % Abweichung. Friert der Browser den Wert ein, steht jetzt „nicht verfügbar“ mit Grund |
| Rendering-Zeit | geht | Grafikzeit nur mit `EXT_disjoint_timer_query_webgl2`, sonst „nicht verfügbar“ mit Grund und Ersatzwert ± 4 ms | gekennzeichnet |
| Draw Calls | geht | Zähler unmittelbar an den WebGL-Befehlen | 238 Bilder, 0 abweichend |
| (Dreiecke) | geht | Summe der Eckenzahlen derselben Befehle | 0 abweichend |
| Aktive Entities | geht | Liste der Figuren in der Welt | 0 abweichend |
| Aktive Objekte | geht | Durchgang durch den Szenenbaum | 0 abweichend |
| Aktive Partikel | geht | liest Beginn und Dauer jedes Teilchens aus dem Puffer, den die Grafikkarte zeichnet | steigt beim Kampf, sinkt danach auf 0 |
| Audioquellen | geht, **war unvollständig** | mitgezählte Starts und Enden im Audioteil des Browsers | Einzelklänge und Schleifen stimmen; Musik und Atmosphäre fehlten und haben jetzt eine eigene Zeile |
| Netzwerkaktivität | geht | Bytes aller Nachrichten | nur im Prüfstand; ohne ihn steht „keins“ mit Erklärung |
| Verlaufsdiagramme | geht | Zeigen, Ziehen, Zoomen, Auswahl | Kennwerte gelten für die Auswahl |
| Aufzeichnungen | geht, **Taste war tot** | Alt+R (das frühere Alt+P hielt bei laufender Szene die KI an) | Aufnahme, Vergleich, JSON, CSV |
| Keine erfundenen Werte | geht | siehe Speicher und Grafikzeit | |

## 19. Visual Scripting Editor

| Punkt | Stand | Ausgelöst durch | Wirkung erkannt an | Lauf |
|---|---|---|---|---|
| Spielabläufe visuell zusammensetzen | geht | Bausteine mit Tab, Knopf, Doppelklick oder durch Ziehen einer Leitung ins Leere | Skript läuft sofort im Spiel | S, E |
| Trigger → Animation → Sound → Tür | geht | leeres Skript, alles mit der Maus gesetzt, mit der Taste D hineingelaufen | Bewegung, Klang, Tor offen; nach Speichern und Neuladen gleich | E |
| Events | geht, **erweitert** | 17 Ereignisse, neu: Treffer, Fähigkeit eingesetzt, Aufgehoben, Stufenaufstieg, Raum entdeckt | Meldungen im Spiel | S, `pack.scripts` |
| Conditions, Vergleiche | geht, **Fehler behoben** | Vorlage „Wellen“, Grenze auf 2 gestellt | genau zwei Wellen. „nein“ galt als wahr | S |
| Variablen | geht | angelegt, erhöht, gelesen | laufender Wert steht neben der Variable | S |
| Aktionen | geht | Gegner, Schaden, Heilung, Zustand, Truhe, Segen … | Welt | S, `pack.scripts` |
| Verzweigungen | geht | Verzweigung, Zufall, Reihenfolge, Schleifen | siehe Wellen, Schrein | S |
| Zeitverzögerungen | geht, **Fehler behoben** | Zeit, Verzögern, Warten bis | nach einer Pause galten Ort und Auslöser des zuletzt Geschehenen statt des eigenen | `pack.scripts` |
| Objektinteraktionen | geht, **fehlte zum Teil** | Schrein mit G benutzt, Antwort angeklickt | Gespräch, Segen, Schrein verbraucht. Neu: Bereiche des Szenen-Editors als Zone, Schlösser „nur durch Skript“, Auslöser und Spawnpunkte starten | S, `pack.scripts` |
| Animationen | geht, **fehlte zum Teil** | „Animation abspielen“ | eigene Animationen und Filme waren nicht aufrufbar; jetzt stehen sie in der Auswahl | E |
| Sounds | geht | Klang, Musik | Ereignis und Ton | E |
| Erweiterbar | geht | eine neue Art ist ein Eintrag in `nodes.ts` | die fünf neuen Ereignisse kamen ohne Änderung an Oberfläche und Ablauf dazu | |
| Fehlersuche | geht | F9, F10 | Spiel steht vor dem Baustein, Werte stehen daran | S |

## 24. Technische Umsetzung

| Punkt | Stand | Beleg |
|---|---|---|
| Programmiersprachen, Frameworks | geht | TypeScript, Three.js, Vite, keine Oberflächenbibliothek: `docs/ARCHITECTURE.md` |
| Rendering-System, Game Loop | geht | `src/render`, `src/app/App.frame`; der Editor zerlegt nur die Zeit (`src/editor/game/clock.ts`) |
| Entity-System, Physik | geht | `src/sim/World`, `movement`, `colliders`, `Actor` |
| Animationen, Audio | geht | `src/render/figures/anim`, `src/audio` |
| Szenenverwaltung, Speicherarchitektur | geht | `src/sim/world/maker`, `src/meta`, Sandkasten in `src/editor/game/sandbox.ts` |
| Netzwerkarchitektur, UI-System | geht | `src/net`, `server/rooms`, `src/ui` |
| Baut auf vorhandenen Systemen auf, keine Fake-Engine | geht | E: derselbe Code läuft im Editor, im normalen Spiel und auf dem Spielserver |
| Mit dem echten Spiel verbunden | geht | jede Prüfung liest die Wirkung in der laufenden Welt ab |
| Modularität, klare Schnittstellen | geht | `tests/editor.grenzen` |
| Performance | geht | 60 Skripte mit zusammen 3940 Bausteinen: 0,12 ms je Schritt; ein Skript mit 400 Bausteinen: Änderung in 0,1 s sichtbar; 2500 Spielwerte: Änderung in 40 ms |
| Wartbarkeit, Typsicherheit | geht | `tsc` ohne Befund |
| Fehlerbehandlung | geht, **Fehler behoben** | beschädigte Projektdatei ließ sich über „vergleichen“ ungeprüft übernehmen und legte Fenster lahm |
| Minimale Abhängigkeiten | geht | keine neue |
| Rückwärtskompatibilität | geht | ältere Projekte und Aufnahmen laden weiter; neue Felder sind freiwillig |
| Normaler Spielbetrieb unbelastet | geht | ohne eingespielten Inhalt sind die Einbindungen leer; E prüft, dass das Spiel nichts aus `editor/` lädt |

## 25. Zusätzliche Eigeninitiative

| Punkt | Stand | Beleg |
|---|---|---|
| Weitere visuelle Editoren | geht | Knotenfläche, Orte im Bild |
| Erweiterte Analysewerkzeuge | geht | Ruckler mit Ursachen, Szene je Aufruf, Stufenvergleich |
| Automatisierte Fehlererkennung | geht | Prüfung am Baustein, Prüfbericht, neu auch Verweise zwischen Abschnitten und Skripte, die im normalen Spiel nie liefen |
| Bessere Reproduzierbarkeit | geht | Startwert je Szene, „Dieselbe Szene starten“ (Aufzeichnung: K3) |
| Gameplay-Balancing (Fenster „Spielwerte“) | geht, **verbessert** | S: Formel, Mehrfachauswahl, CSV hin und zurück, Kampfrechnung. Gekappte Werte werden gemeldet, Kennungen wie „swarm“ sind übersetzt |
| Automatisierte Szenentests | geht | Einspielen rechnet alle Gebiete zweimal (Prüfzentrum: K3) |
| Editor-Plugins | geht | ein Ordner unter `src/editor/modules` genügt |
| Import und Export | geht | Skript, Projekt, Paket, CSV, Aufnahmen, Berichte |
| Entwicklungs-Shortcuts | geht, **verbessert** | eigene Belegung; gemeldet wird nur noch, was wirklich nicht erreichbar ist |
| Erweiterte Objektinspektion | geht | Bausteinwerte am Haltepunkt, Kosten je Objekt |
| Globale Suchfunktionen | geht | Strg+P |
| Abhängigkeitsanalysen | geht, **verbessert** | S: Wege in beide Richtungen; eigene Animationen und Filme sind dabei; „Kaputte Verweise zeigen“ öffnete die falsche Liste |

## Project Settings und Einspielen

| Punkt | Stand | Beleg |
|---|---|---|
| Name, Notiz, Startszene | geht, **Fehler behoben** | S. Name und Notiz ließen sich nicht rückgängig machen |
| Änderungen, Stände, Vergleich, Fassungen | geht | S |
| Tasten, Vorlieben, Ablage, Prüfbericht | geht | S |
| Inhaltspaket sichern und einspielen | geht | E |
| Eingespielter Inhalt im normalen Spiel | geht, **lief dort nie** | Vorlagen und gesetzte Orte hingen an einem festen Startwert, Karten werden aber bei jedem Aufbruch gewürfelt. Sie richten sich jetzt nach Startplatz oder Bossarena; sonst warnt die Prüfung |
| Zu zweit auf beiden Geräten gleich | geht, **Fehler behoben** | E. Wer eine Skript-Animation selbst auslöste, sah sie auf seinem Gerät nicht |
| Film aus einem Skript zu zweit | geht, **fehlte** | E: beginnt bei beiden zugleich ohne Spielanzeige, die Welt auf dem Server steht still, endet erst, wenn beide überspringen, danach steuern beide wie zuvor. Eigene Filme aus dem Editor hatte der Server gar nicht als gemeinsame angenommen |

## Brüche zwischen den Fenstern

| Versuch | Ergebnis |
|---|---|
| 40 Schritte über Skripte und Spielwerte zurück und wieder vor | genau derselbe Stand; das offene Skript kommt wieder nach vorn (**behoben**) |
| Editor mitten im Lauf neu geladen | „Expedition unterbrochen“ verdeckte und stoppte jede Szene (**behoben**) |
| F5, während ein anderes Fenster vor dem Spiel liegt | das Spiel kommt nach vorn (**behoben**) |
| Doppelklick auf „Baustein“ | fügte einen zufälligen Baustein ein (**behoben**) |
| Filmszene in ein Skript gesetzt | spielte sofort einen Film des Spiels, darüber das Pausenmenü (**behoben**) |
| Animation oder Objekt gelöscht, das ein Skript benutzt | der Baustein meldet es sofort (**behoben**) |
| Szenenwechsel und Hauptmenü mit offenem Skript | „gilt hier nicht“ und „keine Szene“ |
| Leitung über den Rand gezogen | die Fläche schiebt mit (**behoben**) |
| 1920 × 1080, 1366 × 768, 320 px | keine abgeschnittenen Texte; Bausteine zeigen sich nie kleiner als 80 % (vorher 60 %) |

## Grenzen

- Kein Zugriff auf den echten Spielserver: Netzwerte betreffen den Prüfstand, das ist Absicht.
- Ein Skript, das an einer festen Stelle fern von Startplatz und Bossarena hängt, gilt nur für diese eine Karte.
- In der Gruppe läuft ein Film aus einem Skript gemeinsam, und die Welt auf dem Spielserver ruht, bis alle fertig sind: höchstens 10 s auf Nachzügler, insgesamt höchstens 4 Minuten, danach 1,5 s Schutz. Meldet kein Gerät den Film (Prüfstand, letzter Verbliebener einer Gruppe), ruht sie nur 3 s.
- „Filmszene“ geht sofort weiter; allein ruht das Spiel währenddessen.
- Die Prüfungen liefen ohne Grafikkarte: Grafikzeit auf echter Hardware ist hier nicht nachgemessen.

## Mängel in fremden Bereichen

- Doppelte Tasten (Umschalt+M, T, Umschalt+F7, Umschalt+F6) hat die Leitung inzwischen behoben; nach dem Einmischen meldet die Prüfung keine mehr.
- Klangliste von Frauke, der Schmiedin (`src/audio/chain.ts`): `hot_chain` ist eine Zone, kein Klang. „Kaputte Verweise“ zeigt es. Inzwischen behoben.
- Ein gespeichertes Projekt mit einem beschädigten Abschnitt lässt sich gar nicht öffnen; `Project.sift` könnte den Rest retten. Inzwischen behoben.
