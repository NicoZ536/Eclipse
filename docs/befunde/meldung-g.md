# Meldung Paket G (Oberfläche)

Stand 22.12.2026, enthält `claude/kind-ptolemy-tos089` bis zum letzten Abruf vor diesem Commit.

## Hauptmenü, Bildschirmfoto des Auftraggebers (hochkant)
| Fehler | Lösung |
|---|---|
| Heller Streifen am unteren Rand | Die Tusche endete 5 px zu früh (34 px sicherer Bereich gegen 2 rem). Sie reicht in jeder Höhe bis zum Rand; der Seitengrund darunter trägt die Farbe der untersten Fläche. |
| Kontoname auf der Korona unlesbar | Eigene Tafel; Zugang, erloschene Anmeldung, Hinweis und Update-Hinweis haben dieselbe Gestalt und feste Plätze. |
| Schriftzug über den Figuren | Bildlagen für Hochformat in `src/render/backdrop/title.ts` ergänzt: je niedriger das Bild, desto höher und kleiner Sonne und Figuren. |
| „Spiel verlassen“ | Entfernt, eine Webseite kann das nicht. |
| Leere Reihen und Blöcke | Wanderer, Einstellungen und Wegweiser in einer Zeile. |

## Außerdem behoben
- Menü: Drehhinweis über „Anmelden“, Update-Hinweis über „Fortsetzen“, umbrechende lange Namen, „Sehr groß“ mit Hinweis, iPad hochkant.
- Unterseiten hochkant: alle acht Reiter sichtbar, Wandererwahl, Erschaffen, Lobby-Eingang, Raum, Wahl zwischen zwei Ständen, Blätter über der Tastatur.
- Tippflächen mindestens 44 px, Schrift mindestens 12 px, Felder mindestens 16 px.
- Finger: kein Fokusrahmen nach Berührung, kein Auslösen in der neuen Ansicht beim Abheben, Tipp nach Tastendruck gilt wieder als Finger.
- Störungsfenster: Bei „Sehr groß“ auf flachen Telefonen bleiben die Knöpfe sichtbar; alles darunter ist gesperrt.
- Laden: Schriften vorab, Sonne des Ladebilds an der Stelle des Titels.
- Räume: Raumleitung statt Gastgeber, Entfernen, Leitungswechsel, HUD für vier, Zuschauen.
- Pause, „Verlassen“: Der Text sagt solo und im Raum, dass der Lauf als gescheitert zählt und was bleibt. Am Code gegen `App.settle` und `Room.leave` geprüft, keine Änderung nötig.

## Geprüft
- `node src/ui/dev/menu.mjs <ordner> alle [größen]` am echten Dienst: 59 Menüzustände und 91 Zustände der Unterseiten bei 393×660, 393×801 und 852×393 ohne Befund (Überstand, Überlappung, Schrift, Tippflächen). Bilder der Unterseiten bei 393×660 überwiegend angesehen.
- Mit gezeichneter Szene angesehen: Titel hochkant in fünf Größen, quer in zwei; auf dem letzten Stand noch einmal 393×742, 393×660 und 852×393.
- Typprüfung, Bau, 600 Tests aus `ui`, `input`, `app`, `rooms`, `render.camera`; `e2e/coop.mjs --base /Eclipse/`.

## Nicht geprüft
- Echtes Safari: schwebende und fahrende Leiste, Tastatur, Federn am Rand, Zurück-Wischen.
- Volle Testreihe auf dem letzten Stand. Zuletzt vollständig vor der Feinarbeit (`a7619c9`); dabei lief `server.deploy` unter Last in die Zeitgrenze und bestand einzeln.
- `e2e/solo.mjs`: nur Teil „klassen“, 5 von 6; der Schritt „Morwen“ scheitert an einer 502 auf `/api`, weil hinter dem Entwicklungsserver kein Dienst lief.
- Die unabhängige Nachprüfung der Feinarbeit wurde wegen des Wochenlimits abgebrochen.
- Nicht begonnen: Durchsicht aller Mehrspielerbilder am echten Dienst. Das Werkzeug dafür steht: `node src/ui/dev/live.mjs <ordner> konto,raum,lauf [ip,se]`.

## Bekannte Mängel, noch offen (Oberfläche)
1. Raum: Die Meldung „… tritt ans Feuer.“ liegt auf Platz 2.
2. Leitungswechsel: Meldung vom Server und von der Oberfläche stehen doppelt; eine davon muss weg.
3. Mitspielerfarben wechseln, wenn jemand geht (Vergabe nach Reihenfolge statt nach Platz; `core/party.ts`, `lobby/seats.ts`).
4. Belegte Klasse per Einladung: nennt den Besitzer nicht, oben steht „Verbindung wird aufgebaut“.
5. Mit Einladung ist in der Wandererwahl „Ans Feuer“ die goldene Haupttaste, nicht die Einladung.
6. Code für die alte Direktverbindung steht noch in `core/room.ts` und `lobby/seats.ts`. Er stört nicht.

## Bedarf an andere
- **Renderer:** Maße aus dem Canvas statt aus `innerWidth`/`innerHeight` (`resize`, Seitenverhältnis, `screenToGround`, `worldToScreen`, `shock`), dazu ein `ResizeObserver`. Danach kann `#game` auf `100lvh` und das Spielbild unter die Safari-Leiste reichen; bis dahin bleibt dort im Spiel ein dunkler Streifen.
- **Renderer:** `watch(actorId | null)` für das Zuschauen; Kamera mit mehreren Mitspielern zieht nur zum ersten.
- **RoomClient.update:** `region: r.region` in die Lobby übernehmen.
- **Abrechnung:** `RunSummary.party` füllen, sonst erscheint „Eure Taten“ nie. `App.collect` zeigt bei mehreren offenen Abrechnungen nur die letzte; dafür gibt es `moreReceipts` im Vertrag.
- **AccountApi:** `retry()` für „Erneut versuchen“, wenn der Server fehlt (`AccountService.wake(true)` kann es schon).
- **Sim/Netz:** Wer aufrichtet (`reviveBy`), damit „mit {Name}“ stimmt.
- **system.ts, main.ts, Rooms.ts:** „für euch beide“ und „beim Gastgeber“ in `reloadText`; verständlicher Satz statt „THREE.WebGLRenderer: Error creating WebGL context.“; `no_room` in der Du-Form.
