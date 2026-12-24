# Umzug einer allein begonnenen Mission auf den Server, alle Etappen

Anlass: Kommt jemand in eine allein begonnene Mission dazu, baut der Server die Welt aus dem Startwert neu und trägt den geprüften Fortschritt ein. Jede Etappe bringt eigenen Zustand mit, und jede hatte ihn bisher für sich gelöst oder vergessen.
Stand: `claude/eclipse-q-stationen` mit eingemischtem `claude/eclipse-j-inhalte` (71f3d851, Etappen 1 bis 6 und 8). Alle Etappen bleiben aus.

## Was je Etappe verloren ging
| Etappe | Ging verloren oder wurde falsch | Jetzt |
|---|---|---|
| E1 Frostkrone | brennende Schalen, Kältestufe, Wärme, verschenkter Mantel, Feuerzähler, „ganz erfroren“, Frieden mit dem Rudel, der Mann im Eis taute von vorn, „Linns Laternen“ zählte nicht mehr als Geheimnis | geht mit (`coldCarry`, übernommen von R und H) |
| E2 Türen | nichts, das hatten I und J gelöst | als `doorCarry` neben den Türen |
| E3 Jagden | begonnene Jagd fing an anderen Orten neu an, gelesene Spuren waren weg, Fundstücke der Aufträge lagen woanders | gleiche Orte, gelesen bleibt gelesen (`huntCarry` nach H, `jobCarry`) |
| E4 Licht | Winkel und Richtung des Strahls, Ruhe der Kurbeln, gedrehte Standspiegel, angeschlagene und zerbrochene Steine | geht mit (`beamCarry`), nach zehn Sekunden schwenkt der Strahl drüben noch gleich |
| E5 Kette | nichts Wesentliches: Höhe, Rastplätze, Lasten und Schmiede hatte J gelöst. Umgezogen wird nur zwischen zwei Gliedern | als `climbCarry` |
| E6 Nebelmeer | in J lag das Boot nach dem Umzug immer am Anleger, die Gezeiten begannen neu, auf See durfte niemand dazukommen | Fahrt, Gezeiten, Kurs und Sitz gehen mit, Dazukommen auf See geht (`seaCarry`) |
| E7 Unterstadt (Zweig M, noch nicht in J) | Glocken und Filzsohlen nimmt M schon mit; es fehlt `w.mem.wellFed` (der Brunnen wurde versorgt). `run.heard` entsteht erst im Bosskampf und muss nicht mit | beim Einmischen als `Carry` anmelden, siehe unten |
| E8 Land im Morgen | geöffnete Plätze und „zur Ruhe gelegt“ hatte H gelöst; es fehlten: wie viele insgesamt geöffnet wurden (Gegner verhängen sie wieder), der Stand der Sonne, „alles hell“, der Stand der Morgenaufgabe | geht mit (`morningCarry`, `earlyCarry`) |
| alle | Die Karte aus dem Helfer im Browser hatte keine Ereignisse, Rätsel und Händler und passte nicht zu der des Servers (Fund von I) | Zeile und Test von I übernommen |

## Der gemeinsame Weg
`src/sim/world/carry.ts` führt eine Liste von Einträgen (`Carry`). Jeder steht neben seiner Regel, nennt die Merker, für die er sorgt, und hat ein `give` und ein geprüftes `take`. `handover.ts` kennt keine Etappe mehr beim Namen, nur die Wege über das Wasser und die Kette des Tages im Kopf der Übergabe. Anleitung in `docs/ZUSAMMENSPIEL.md`, Abschnitt „Umzug“.

**Der Test** `tests/stages.carry.test.ts` spielt je Gebiet einen Lauf mit Jagd und Auftrag halb durch, zieht ihn um und vergleicht Räume, Tore, jedes Ding samt Ort und Zustand, Gegnerstärke, geräumte Räume und jeden Merker. Dazu prüft er den Quelltext: Ein neues Feld in `RunState` oder eine neue Art von Ding fällt schon in der Typprüfung auf, ein neuer Merker `w.mem.…` im Test. Gegenprobe gemacht: Fehlt `climbCarry` oder kommt ein unbekannter Merker dazu, schlägt er fehl.

## Für J beim Einmischen von E7
- `carry.ts` von M nicht zeilenweise vereinen, sondern einen `Carry` neben der Regel anlegen: `run: ['bells']`, `mem: ['wellFed']`, `hero: ['softSoles']`. `spec.tunnel` kommt in den Kopf der Übergabe (`readHandover`), wie `spec.day`, `spec.door` und `spec.early`.
- `giveCold`, `takeCold`, `giveHunt`, `takeHunt`, `giveSea`, `takeSea`, `giveHeat`, `takeHeat` gibt es nicht mehr als eigene Aufrufe; sie stecken im `Carry` ihrer Regel.
- Danach nennen Typprüfung und Test jedes Feld und jeden Merker, der noch in `tests/carry.tables.ts` fehlt. Beim Einmischen von E8 hat das zwei neue Merker sofort gefunden.

## Geprüft
- Ganze Testsuite mit allen Etappen: 6593 bestanden, 6 übersprungen, keine Ausfälle. Darin zieht `tests/handover.test.ts` jedes Gebiet dreimal um und spielt es danach zu Ende.
- Mit zwei echten Browsern über den Spieldienst: das Nebelmeer (`node e2e/meer.mjs`), auf See dazugekommen und bis zum Sieg gespielt.
- **Nicht im Browser geprüft:** der Umzug in den übrigen Gebieten der Etappen. Dort prüfen ihn die Tests in der Simulation.
