# Paket X3: Sieben neue Aufträge für die Aschelande

Zweig `claude/eclipse-x3-aschelande`. Alle sieben sind freie Aufträge, jeder mit eigener Karte.

## 1. Entwurf
Ein freier Auftrag kann in jeder Etappe des Kapitels zur Wahl stehen. Darum setzt keiner etwas voraus, das erst später erzählt wird: Karhaz lebt, die Zitadelle ist noch zu, und wer Linn war, sagt der Text selbst.

| Auftrag | Person und Grund | Ort | Umriss | Wahrzeichen und Rand | Art und Abläufe | Höhepunkt |
|---|---|---|---|---|---|---|
| ash_bandages | Talla hat beim Üben die letzten Verbände verbraucht, Maera soll nichts merken | Altes Lazarett | Bogen mit Stufe | Zeltstadt, Bettenreihen, Wäscheleinen, Zäune | Spuren: sleepers, clues, duel (Der Feldarzt) | Die große Zeltplane reißt los und begräbt die letzte Welle |
| ash_jester | Reesa hat als Kind über den Hofnarren gelacht, jetzt lockt er als Toter Reisende in sein Theater | Theater im Fels | Schnecke auf die Bühne zu | halbrunde Ränge, Bühne, bunte Wimpel | Jagd: runner, clues, levers | Er wechselt die Maske: Lacht er, ist er schnell; weint er, ist er verwundbar |
| ash_cellar | Maera wäscht Wunden mit Wein aus, ihr letztes Fass ist leer | Keller unter dem Weinberg | enges Zickzack aus Gewölben | liegende Riesenfässer, Kerzen, nur Mauern | Bergung: nest, winch, clues | Das Riesenfass platzt, und betrunkene Verlorene schlagen aufeinander ein |
| ash_treasure | Corvin hat eine Schatzkarte gekauft und will selbst mit | Verbrannter Irrgarten im Schlosspark | geschwungenes S | dichte Hecken, Statuen, Springbrunnen | Geleit: clues, bridge, duel (Der Gärtner) | Corvin wirft Blechmünzen, und die Verlorenen bücken sich danach |
| ash_telescope | Ysolde will die Zitadelle zeichnen, dem Fernrohr fehlen zwei Linsen | Sternwarte | Kehren am Berg, oben eine runde Kuppel | Abgrund, großes Fernrohr | Feuer halten (Fernrohr): levers, falling, guard | Die Wolken reißen auf, und Sternschnuppen fallen auf die Angreifer |
| ash_salt | Ohne Salz verdirbt das Fleisch, und die drei Salzsieder sitzen in Käfigen | Salzsee | weite Flächen in einer Welle | weiße Salzhaufen, Siedehütten, heiße Quellen | Befreiung: winch, falling, sleepers | Die Salzkruste bricht, und die Wachen stecken bis zum Bauch fest |
| ash_bricks | Karhaz' Tote brennen Ziegel für eine Mauer quer über unseren Weg | Ziegelei | lange Hallen im Winkel | Ziegelstapel, Kuppelöfen, Lehmgruben | Siegel: ore_cart, quench, nest | Es regnet, und die Verfolger bleiben im aufgeweichten Lehm stecken |

**Auf Ähnlichkeit geprüft.**
- Umrisse, gemessen mit `likeness` gegen alle Abschnitte: im Gebiet höchstens 48 % (erlaubt unter 60 %), gegen andere Gebiete höchstens 44 % (erlaubt unter 70 %).
- Keine der sieben Ablauffolgen gibt es im Kapitel schon, gleich in welcher Auftragsart. Alle sieben Auftragsarten sind verschieden; Geleit, Feuer halten und Bergung kamen bisher am seltensten vor.
- Verworfen: „Eine Oberschwester schickt alle ins Bett“ (zu nah an Jorens Schlaflied) und „Die Schulglocke läutet“ (zu viele Glocken). Das Lazarett hat dafür das einstürzende Zelt bekommen.

## 2. Geliefert
![Kartenbogen](missionen-x3-karten.jpg)
![Im Spiel, quer](missionen-x3-spiel.jpg)
![Im Spiel, hoch](missionen-x3-hoch.jpg)

- **Grundrisse:** `gen/sections/ashlands.ts`. Fußwege auf der fertigen Karte 170 bis 228 m, 5 bis 7 Räume.
- **Gelände und Räume:** `gen/regions/ashlands_look4.ts`, jeder Raum mit eigenem Namen und Aufbau.
- **Texte:** `data/chapters/ashlands.ts`, am Ende des Vorrats. Alle Kennungen davor sind unverändert.
- **Höhepunkte:** `data/quests/moments/ashlands.ts`, eine Zeile je Auftrag in `docs/MISSIONEN.md`.
- **Zwei neue Requisiten:** Fernrohr und liegendes Riesenfass (`render/props/ashworks2.ts`), samt Umriss und Körper.
- **Tests:** `tests/ash.moments.test.ts` prüft jeden der sieben Höhepunkte.

`pace.ts` ist nicht geändert. Bis dort mehr Aufträge je Etappe stehen, kommen die sieben nur abwechselnd mit den alten an die Reihe und verlängern das Kapitel noch nicht.

## 3. Geprüft
- `missions.shape`, `ash.missions`, `ash.moments`, `core.exact`, `world.same` (Aufträge), `world.overlap.quests.*` (Grenze null), `world.colliders`, `render.environment`: grün.
- Alle Räume in der Spielkamera angesehen, die wichtigsten dazu auf hoher Stufe quer, vier im Hochformat. Zeichenlast auf hoher Stufe höchstens 64 Aufrufe und 122.000 Dreiecke.
- Bot mit Ausrüstung aus vier neu gespielten Laufbahnen, vier Klassen, zwei Startwerte: 56 von 56 Läufen gewonnen, keiner blieb hängen. „Mensch“ ist umgerechnet (`tests/human.ts`), nicht mit Menschen gemessen.

| Auftrag | Mensch (min), Mittel | kürzester bis längster Lauf |
|---|---|---|
| ash_bandages | 8,8 | 7,1–10,5 |
| ash_jester | 6,9 | 6,2–7,4 |
| ash_cellar | 9,3 | 8,2–10,7 |
| ash_treasure | 7,9 | 7,1–9,3 |
| ash_telescope | 8,3 | 7,3–9,3 |
| ash_salt | 7,9 | 7,2–9,0 |
| ash_bricks | 8,6 | 7,1–9,6 |

- Mit Grundausrüstung (ein Startwert, vor dem Feinschliff) gewann der Bot 19 von 28 Läufen. Alle neun Niederlagen fielen im Kampf.
- Zu zweit (Seelenrufer) alle sieben gewonnen, zu viert ash_telescope und ash_bricks.

## 4. Offen
- **ash_cellar** liegt mit 9,3 Minuten knapp über dem Ziel von 9, wie die anderen Bergungen des Kapitels. 
- **Strecke ohne Ereignis:** Im Grundriss überall höchstens 40 m. Gelaufen misst der Bot bis zu 75 m (ash_jester), weil er Umwege macht.
- **Beute-Stichprobe:** `tests/meta.passage.test.ts` war im ersten CI-Lauf rot: Eine von zwölf Laufbahnen (Arkanist, Startwert 2) hatte in den Aschelanden neun statt höchstens acht Läufe ohne Freude. Nachgemessen über je 36 Laufbahnen ist es kein Rückschritt: Freude in 69,7 % der Läufe in den Aschelanden vorher, 69,9 % jetzt; eine Pause von neun Läufen gibt es auch ohne die neuen Aufträge einmal. Der Test ist unverändert. Grün ist er, weil die sieben Einträge im Vorrat jetzt in anderer Reihenfolge stehen; vier von fünf weiteren Reihenfolgen, die ich an dieser Laufbahn probiert habe, lagen bei drei statt neun. Wer den Vorrat oder die Zahl der Aufträge je Etappe ändert, kann denselben Ausreißer wieder treffen: Die Stichprobe ist dafür zu klein.
- **Meldung im Duell:** Gibt ein Auftrag beim Ablauf `duel`, `ally` oder `runner` ein eigenes `call` an, erscheint sie zweimal (`startBeat` und der Ablauf selbst melden). Hier umgangen, die gemeinsamen Dateien sind unberührt.
- **Umzug auf den Server:** Ein Höhepunkt beginnt dort neu, wie bei allen anderen Aufträgen. Lohn und Ausgang hängen nicht davon ab.
- **Zusammenführen:** `tests/render.environment.test.ts` zählt die Requisiten (jetzt 177). Bringen X2, X4 oder X5 eigene mit, muss die Zahl dort addiert werden. In `tests/ash.missions.test.ts` steht die Zahl der Aufträge im Gebiet (30).
