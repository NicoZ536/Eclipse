# Umzug einer allein begonnenen Mission auf den Server, alle Etappen

Anlass: Kommt jemand in eine allein begonnene Mission dazu, baut der Server die Welt aus dem Startwert neu und trägt den geprüften Fortschritt ein. Jede Etappe bringt eigenen Zustand mit, und jede hatte ihn bisher für sich gelöst oder vergessen.
Stand: `claude/eclipse-q-stationen` mit eingemischtem `claude/eclipse-j-inhalte` (f283ece6, Etappen 1 bis 6). Alle Etappen bleiben aus.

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
| E8 Land im Morgen (Zweig H, noch nicht in J) | geöffnete Plätze, `opened` und `rested` nimmt H schon mit; `sun`, `bright` und `early` rechnen sich neu aus | ebenso |
| alle | Die Karte aus dem Helfer im Browser hatte keine Ereignisse, Rätsel und Händler und passte nicht zu der des Servers (Fund von I) | Zeile und Test von I übernommen |

## Der gemeinsame Weg
`src/sim/world/carry.ts` führt eine Liste von Einträgen (`Carry`). Jeder steht neben seiner Regel, nennt die Merker, für die er sorgt, und hat ein `give` und ein geprüftes `take`. `handover.ts` kennt keine Etappe mehr beim Namen, nur die Wege über das Wasser und die Kette des Tages im Kopf der Übergabe. Anleitung in `docs/ZUSAMMENSPIEL.md`, Abschnitt „Umzug“.

**Der Test** `tests/stages.carry.test.ts` spielt je Gebiet einen Lauf mit Jagd und Auftrag halb durch, zieht ihn um und vergleicht Räume, Tore, jedes Ding samt Ort und Zustand, Gegnerstärke, geräumte Räume und jeden Merker. Dazu prüft er den Quelltext: Ein neues Feld in `RunState` oder eine neue Art von Ding fällt schon in der Typprüfung auf, ein neuer Merker `w.mem.…` im Test. Gegenprobe gemacht: Fehlt `climbCarry` oder kommt ein unbekannter Merker dazu, schlägt er fehl.

## Für J beim Einmischen von E7 und E8
- `carry.ts` von M und H nicht zeilenweise vereinen, sondern je einen `Carry` anlegen: E7 mit `run: ['bells']`, `mem: ['wellFed']`, `hero: ['softSoles']`; E8 mit `run: ['opened', 'rested', 'sun', 'bright', 'early']` und `things` für `sun_cloth` und `sun_shutter` (ruft `setCover`).
- `giveCold` und `takeCold` von H und I sind in `coldCarry` aufgegangen, `giveHunt` und `takeHunt` von H in `huntCarry`.
- `spec.tunnel` (E7) und `spec.early` (E8) kommen in den Kopf der Übergabe (`readHandover`), wie `spec.day` und `spec.door`.
- Die Typprüfung nennt danach jedes Feld, das in `tests/carry.tables.ts` fehlt.
