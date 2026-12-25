# Kapitel Unterstadt (Etappe 7)

**Ergebnis:** Die Unterstadt ist ein ganzes Kapitel: fünf Abschnitte und Osric, 16 Aufträge, 15 Läufe bis zum Ende, rund 3,1 Stunden. Jeder Auftrag hat eine eigene Karte, eigene Abläufe an jedem Ziel und einen eigenen Höhepunkt. Alles liegt hinter dem Schalter. Kein Mensch hat es bisher gespielt.

# Worum es geht
Runas Schlüssel passt in die große Kellertür, aber von innen hält jemand zu. Dann klopft es dreimal von unten.

| Abschnitt | Auftrag | Was man dort tut | Belohnung |
|---|---|---|---|
| 1 Die Weberstraße | Dreimal kurz | an Rohre klopfen, an Schläfern vorbei, unter morscher Decke stillhalten | Dicke Socken: Schritte leiser |
| 2 Wenzels Treppe | Der lauteste Mann der Stadt | quietschende Kurbel, Verlorene zu Ölfässern locken, Wenzel | Tallas Trick: Gegner verlieren euch schneller |
| 3 Der lange Tisch | Wer hat die Essensglocke? | dem Dauerläuter nach, der sich selbst verrät | Gretas Klöppel: Glocken klingen länger |
| 4 Gretas Backkeller | Frisches Brot | Mehldieb einholen, die Nachbarn rennen lassen, Ofen halten | Gretas Brot: Stillstehen heilt |
| 5 Der Weg zur großen Tür | Alle an die Hand | die Leute mit der Glocke führen, Greta kämpft mit | Mantel der Weberinnen: Ausweichen leiser |
| Boss | Osric, der Ratsherr | alles davon noch einmal, dann zählt Greta bis drei | die Gänge |

Dazu acht freie Aufträge unten, zwei Rückwege nach oben (Verlorene Wälder, Valtheris) und Brannocs Wunsch.

# Stille und Lärm
- **Schleichen lohnt sich:** Der erste Treffer auf jemanden, der nichts gehört hat, zählt doppelt. Wer ungehört an einer Wache vorbeikommt, bekommt Erfahrung und eine Atempause. Müssen muss man es nie.
- **Stillhalten:** Knirscht die Decke, bleibt man drei Sekunden stehen. Dann fällt sie auf die Verlorenen.
- **Ansturm:** Läutet eine Glocke, rennen die Leute hinter der Tür dorthin und alles um, was im Weg steht.
- **Der Glocke nach:** Wer läuft, läutet, und die Leute folgen. Wer schleicht oder steht, schweigt, und sie warten. Solange an einem Ort gekämpft wird, bleiben sie davor stehen und kommen danach von selbst.
- **Osric prüft genau das.** Welche Regel wo geübt wird, steht in `docs/UNTERSTADT.md`.

# Fortschritt, den man sieht
- **Am Start** wächst mit jedem Abschnitt das Lager: Kerzen, Aushang, Glocke, gedeckter Tisch mit Greta, Bank mit den Leuten. Nach Osric sind alle oben.
- **Schlussszene:** Die Tür geht auf, zwölf Leute gehen an Osric vorbei. Osric und Greta stehen beim Gespräch sichtbar da, jeder mit eigenem Symbol (Schlüsselbund, Brot). Danach kommt der Film `u_close`.
- **Überleitung:** Dass der längste Gang nach Osten führt, sagen die Leute erst, wenn Etappe 8 eingeschaltet ist.

# Entscheidungen
- **15 Läufe** (`0, 2, 2, 2, 3` freie Aufträge je Schritt) wie in der Wüste. Bei ungünstiger Wahl sind es 14, damit nicht dreimal dieselbe Art kommt.
- **Härte und Erfahrung** (`QUEST_GRIT.undercity`): Gegner 1,3-faches Leben, Rückwege 2-fach, Boss 1,6-fach, Erfahrung 0,035.
- **Greta** fehlt im Lager, wo sie selbst mitspielt. Vorher stand sie im gemeinsamen Finale zweimal da.
- **Der Kartenhelfer lädt weniger:** ohne Gespräche und ohne die Laufregeln der Aufträge. Die Karten sind gleich geblieben.
- **Der Titel lädt weniger:** Mit Nebelmeer und Unterstadt zusammen war er 4,5 kB über der Grenze. Die Ereignisse der späteren Gebiete und alle Abläufe an den Zielen kommen jetzt erst mit der ersten Expedition (`src/data/events/late.ts`, `src/data/quests/late.ts`).
- **Freigegebene Kapitel unverändert:** Sagt ein Verbündeter seinen Dank, steht der Satz dort zweimal da. In der Unterstadt nur einmal. Die Korrektur für alle ist eine Zeile in `src/data/quests/beats/ally.ts`.

# Gemessen
Vier Helden, je Klasse einer, Level 30, mit Ausrüstung aus den Etappen davor (`tests/meta.after.ts`, gerechnete statt gespielte Läufe). Der Laufbot spielt mit der Übung eines durchschnittlichen Menschen, `tests/human.ts` rechnet auf einen Menschen um.

| Auftrag | Mittel (min) | kürzester bis längster Lauf | Siege |
|---|---:|---|---|
| Dreimal kurz | 8,5 | 7,4 bis 9,6 | 4 von 4 |
| Der lauteste Mann der Stadt | 8,3 | 6,9 bis 11,1 | 4 von 4 |
| Wer hat die Essensglocke? | 7,7 | 7,1 bis 8,3 | 4 von 4 |
| Frisches Brot | 11,0 | 9,9 bis 12,1 | 4 von 4 |
| Alle an die Hand | 8,3 | 5,5 bis 9,3 | 4 von 4 |
| Osric, der Ratsherr | 7,6 | 6,7 bis 8,2 | 4 von 4 |
| Dreimal dieselbe Karte | 8,2 | 7,4 bis 8,8 | 4 von 4 |
| Akten, Akten, Akten | 8,5 | 7,4 bis 9,7 | 4 von 4 |
| Drei Türen quietschen | 9,7 | 8,1 bis 10,9 | 4 von 4 |
| Der Balkendieb | 6,2 | 5,4 bis 7,3 | 4 von 4 |
| Wo keine Kerze brennt | 8,8 | 7,9 bis 10,1 | 4 von 4 |
| Besuch für Familie Lindner | 7,4 | 5,7 bis 8,4 | 4 von 4 |
| Fledermäuse in den Glocken | 8,3 | 6,7 bis 11,3 | 3 von 4 |
| Moos unter den Sohlen | 7,4 | 6,8 bis 8,4 | 4 von 4 |
| Frische Luft | 7,9 | 7,1 bis 9,3 | 4 von 4 |
| Urgroßvaters Schlösser | 9,0 | 7,9 bis 10,2 | 4 von 4 |

- **Kapitel:** 3,1 Stunden, davon 2,1 in Aufträgen und 4 Minuten Zuflucht je Lauf. Das ist der untere Rand der gewünschten 3 bis 4 Stunden.
- **Niederlagen:** 1 von 64 Läufen, 3 Stürze.
- **Zeichenkosten** (iPhone, „Alle an die Hand“ und „Frisches Brot“, allein und zu viert): höchstens 110 Zeichenaufrufe und 198.000 Dreiecke. Erlaubt sind 150 und 250.000.

Nachmessen: `KIT=<pfad>/stand QUEST=cellar_knocks,… SEEDS=1,2,3,4 VITE_ETAPPEN=7 npx vite-node tests/missions.play.ts`.

# Geprüft
- **Im Browser allein:** das ganze Kapitel dreimal vom Portal bis zum letzten Gespräch, hoch (393x852) mit Wächter ohne Niederlage, quer (852x393) mit Arkanistin mit einer, zuletzt auf dem Stand mit dem Nebelmeer quer mit Schattenläuferin ohne Niederlage. Zwischendurch und mitten im Lauf neu geladen, nichts ging verloren.
- **Gemeinsam** über den echten Dienst (`e2e/kapitel-gemeinsam.mjs`): „Alle an die Hand“, „Frisches Brot“ und Osric, je mit Dazukommen samt Neuladen, mit Weggang eines Mitspielers und zu viert mit Leitungsabriss. Den Weggang des Glockenträgers prüft `tests/world.quests.bell.test.ts`.
- **Bilder:** alle Räume der 15 Aufträge vor Osric quer, alle Höhepunkte außer Osrics, die Schlussszene hoch, quer und auf zwei Geräten, der Film hoch. `texte.txt` gelesen und danach drei Stellen umgeschrieben.
- **Schalter:** Bei Etappe 5 sind 435 Karten und sieben ganze Läufe Zeichen für Zeichen gleich wie auf der Grundlage. `e2e/etappen.mjs --bis 5` und `--bis 7` finden nichts aus späteren Etappen.

- **Zusammen mit dem Nebelmeer** (Etappe 6, eingemischt): Runa gibt den Schlüssel, Reesa erkennt das Wappen, Ysolde vermisst sechzig Leute, Maera steht vor der verschlossenen Tür. Ein Test geht diese Kette durch. Helden, die auch das Nebelmeer hinter sich haben, kommen mit Level 30 an und gewannen 15 von 16 Aufträgen, bei gleicher Dauer. Osrics Finale mit zwei Geräten, ein Weggang und ein Dazukommen liefen auf diesem Stand noch einmal.

# Offen
- **Kein Mensch hat das Kapitel gespielt**, und auf einem echten iPhone lief es nicht. Alle Minuten sind umgerechnete Botzeiten.
- **Dauer am unteren Rand.** Länger wird es über `CHAPTER_QUESTS.undercity` in `src/data/pace.ts`; der Vorrat reicht ohne Wiederholung für einen Lauf mehr.
- **Eigene Klänge fehlen.** Die Wünsche stehen in `docs/INHALTE.md`, Abschnitt 6. Vorerst klingt Verwandtes.
- **Zu viert** wurden drei der 16 Aufträge im Browser gespielt.

# Vorschlag für die Patchnotes
- Unter Valtheris klopft es: Steigt hinab und findet heraus, wer dort seit hundert Jahren wartet!
- Ein ganzes Kapitel mit 16 neuen Aufträgen, jeder auf seiner eigenen Karte.
- Hier zählt Stille: Wer schleicht, trifft überraschte Gegner beim ersten Schlag doppelt.
- Führt die Leute mit der Handglocke durchs Dunkel. Sie folgen euch, aber die Gegner hören mit!
- Besiegt den Ratsherrn Osric, dann stehen euch geheime Gänge durchs ganze Land offen.
