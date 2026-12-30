# Physik und KI (Paket E3)

Zwei Fenster: **Physik** (`physics`) und **KI** (`ai`), zu öffnen über „Fenster/Verhalten“ oder die Anordnung „Verhalten“. Beide greifen in die laufende Simulation (`src/sim`), nicht in eine Nachbildung.

## Physik

Das Spiel rechnet in der Bodenebene: Kreise, feste Zellen, Körper der Requisiten, abklingende Stöße. Höhe gibt es nur bei Sprüngen, Stoff, Haar, Partikeln und Trümmern.

| Aufgabe | So geht es |
|---|---|
| Sehen, was gerechnet wird | 13 Ebenen in „Im Bild zeigen“, jede mit eigener Farbe. Alt+Klick zeigt nur diese. Fertige Zusammenstellungen: Kampf, Körper, Bewegung, Alles. Umschalt+C Körper, Umschalt+X Kampf |
| Körper einer Figur ändern | Figur anklicken: Halbmesser, Masse, Reibung, Bodenhaftung, fest oder weich, stößt an Figuren, stößt an Wände, eingefroren, Geschwindigkeit, Stoß. Dieselben Felder stehen im Inspektor. „Für alle … übernehmen“ schreibt sie ins Projekt |
| Im Bild anfassen | „Anfassen“ (Alt+K): goldene Punkte ziehen. Bäume, Steine und Mauern lassen sich dabei anklicken; ihre Formen gelten für alle Stücke dieser Art |
| Stoßen | „Stoßen“ (Alt+J): Figur greifen und ziehen. Sie bleibt dort liegen, wo der Pfeil endet, sofern nichts im Weg steht |
| Nur die Physik anhalten | Pause im Fenster (Umschalt+F6): KI, Angriffe und Uhren laufen weiter, niemand bewegt sich. Einzelschritt Strg+F7 |
| Zeitlupe | 1×, ½, ¼, ⅒ |
| Ganze Welt | Schwerkraft, Reibung, Bodenhaftung, Stoßkraft. 1 = wie im Spiel |
| Stoff und Haar | Steifigkeit, Dämpfung, Schwere, Wind: für eine Figur zum Probieren, für ihr Modell oder für alle. „Anstoßen“ zeigt die Schwingung |

## KI

| Aufgabe | So geht es |
|---|---|
| Alle auf einmal | An, Angehalten, Aus; daneben ein Einzelschritt (Alt+A, Alt+O) |
| Im Bild zeigen | Zustand über dem Kopf, Ziel, Pfad, Wahrnehmung, Erkanntes, Wegenetz (Umschalt+I) |
| **Wesen** | Liste mit Zustand und Leben. Darunter für die Auswahl: KI, Ziel (Alt+T), Gehen mit Wegpunkten (Alt+M), Versetzen (Alt+G), Heilen, Verdoppeln, Löschen, Freigeben. Dasselbe im Kontextmenü |
| **Setzen** (N) | Art wählen und ins Bild klicken oder aus der Liste ins Bild ziehen. Stufe, Zahl, Seite, bis zu drei Elite-Eigenschaften, auf Wunsch mit stehender KI. *Fest auf der Karte* legt einen Spawnpunkt an, der im Projekt bleibt; *Bis zum Neustart* setzt nur eine Figur der laufenden Szene. Umschalt+Klick setzt weiter |
| **Gedanken** | Zustand, Ziel, letzter Angriff mit Begründung, verworfene Fähigkeiten mit Zahlen („zu weit: 5,2 m, reicht 3,5 m“), Chancen der Bosse, wer bemerkt wird, Verlauf der letzten 80 Entscheidungen |
| **Verhalten** | Fähigkeiten auslösen (sofort oder auf ein angeklicktes Ziel), Zustände, Werte. Hirn, Angriffslust, Wahrnehmung, Abstand, Verfolgung, Reichweite, Abklingzeiten, einzelne Fähigkeiten sperren oder ergänzen; für eine Figur oder die ganze Art |
| **Arten** | Neue Gegnerart aus einer vorhandenen: Werte, Modell, Einfärbung, Größe, Widerstände, Verhalten, Fähigkeiten, Vorkommen je Gebiet. Vorhandene Arten lassen sich genauso ändern und mit einem Klick zurücksetzen |

Befehle für die Konsole: `physics.*`, `world.setGravity(v)`, `world.setFriction(v)`, `entity.list/spawn/destroy/duplicate/teleport/setHealth/status/setTeam/killAll`, `ai.enable/disable/pause/step/setTarget/moveTo/cast/release/why/view`.

Alles lässt sich rückgängig machen, außer ausgelösten Fähigkeiten, Einzelschritten, „Freigeben“ und `entity.killAll`. Schritte an der laufenden Szene bleiben nach deren Neustart ohne Wirkung, denn dann tragen andere Figuren dieselben Nummern.

## Aufbau

| Wo | Was |
|---|---|
| `src/sim/rules.ts` | Stellschrauben der Physik, neutral voreingestellt; je Figur `mem.body`, je Art `RULES.bodies` |
| `src/sim/ai/temper.ts`, `extra.ts` | Abweichendes Verhalten je Figur (`mem.temper`) oder Art; zusätzliche Fähigkeiten |
| `src/sim/ai/insight.ts` | Meldestelle der KI. Ohne Zuhörer kostet eine Meldung einen Vergleich |
| `src/pack/{shape,sim}/{physics,entities,behaviour}.ts` | Projektabschnitte |
| `modules/physics/game/` | Zeichenstift (`pen.ts`), Vorhersagen und Kontakte (`motion.ts`) |
| `modules/ai/game/` | Zügel (`leash.ts`: anhalten, Wegpunkte, festes Ziel), Mitschrift (`mind.ts`) |
| `modules/ai/desk.ts` | Alle Eingriffe mit ihrem Schritt im Verlauf |

Die Zügel treten als eigenes Hirn über `mem.brain` vor das der Figur und rufen es sonst unverändert auf. Der gezeigte Pfad kommt aus einem zweiten Wegenetz über demselben Freiraum: Das des Spiels teilt sich Vorrat und Rechenzeit mit der KI, eine Abfrage von außen könnte ihren Lauf ändern.

## Projektabschnitte

- `physics`: `world` (Faktoren), `bodies` je Figurenart, `cloth` je Modell (`*` = alle), `props` je Requisitenart (`off`, `grow`, `forms`). Körper der Requisiten gelten erst für die fertige Karte: Der Kartenbau läuft auch in Helfern ohne Inhaltspaket und muss überall dieselbe Karte liefern.
- `entities`: `kinds` (neue Arten mit Kennung `x_…` und Vorbild), `tweaks` (geänderte Arten). Neue Arten erben, was im Spiel steht, nicht die Änderungen an ihrem Vorbild.
- `behaviour`: `kinds` mit den Abweichungen je Art. Die Register der Fähigkeiten bleiben unberührt.

## Grenzen

- Trefferkörper und Stoßkörper sind im Spiel derselbe Kreis. Ein getrennter Radius ist deshalb nicht einstellbar.
- Schwerkraft ändert die Höhe von Sprüngen, nicht ihre Dauer: Die gehört zur Fähigkeit. Geschosse fliegen im Spiel waagerecht und fallen nicht.
- „Treffer“ zeigt die Formen aus der Beschreibung einer Fähigkeit und wirkende Bodenflächen. Trifft eine Fähigkeit über eigenen Code, markiert die Ebene nur den Getroffenen.
- „Nicht geprüft“ in den Gedanken heißt: Das Hirn hat diese Fähigkeit in dieser Lage gar nicht erst abgefragt. Welche Bedingung im Hirn das war, meldet das Spiel nicht.
- Angehaltene KI lässt laufende Angriffe zu Ende gehen. Elite-Eigenschaften und Bodenflächen wirken weiter.
- Hirne von Bossen lassen sich nicht auf andere Arten übertragen, denn sie brauchen Phasen und Arena. Neue Arten aus Bossen behalten ihr eigenes.
- Neue Arten klingen nach ihrer Familie; die Einzelstimme des Vorbilds haben sie nicht.
- Ein einzelnes Stück Requisite lässt sich nur für die laufende Szene durchlässig machen; dauerhaft geht das je Art.

## Geprüft

- `tests/pack.physik-ki.test.ts`: Form, Wirkung und vollständige Rücknahme der drei Abschnitte.
- `tests/editor.physik-ki.test.ts`: gezeigte Bahn gleich geflogener Bahn, Stoßweite, Kontakte, Zügel, Mitschrift. Ein Kampf mit und ohne Zuhörer verläuft gleich.
- Bitgleichheit ohne Projekt: fünf Gebiete, je 2400 Schritte mit Spieler, Begleiter und wechselnden Gegnern, Fingerabdruck vor und nach den Eingriffen in den Spielkern identisch.
- Kosten im Spiel ohne Projekt: ein Schalter (`RULES.live`, `TEMPERS.live`) steht vor allen Abfragen und ist nur im Editor an. Gebündelt gemessen mit 32 Figuren im Kampf, sieben Läufe im Wechsel: 231 µs je Schritt vorher, 235 µs nachher, bei 226 bis 238 µs Streuung im Ausgangsstand.
- `node e2e/editor-physik-ki.mjs [physik | ki | arten] [Ordner]`: bedient beide Fenster mit echter Maus und Tastatur und prüft jede Wirkung im laufenden Spiel.
