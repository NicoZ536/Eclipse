# Etappe 2: Vereiste Türen, Abnahme

Stand: Inhalte von J, dazu Fassung 40 und Etappe 1 in der Zusammenführung von R (`5ace63f9`). Gespielt mit Kapiteln und eingeschalteten Etappen (`?debug&kapitel`, `VITE_ETAPPEN=alle`). Ohne `VITE_ETAPPEN` ist im Spiel keine Etappe an.

> **Sofort übernehmen, betrifft die veröffentlichte Fassung 40:** Commit `498f112d`, einzeln übernehmbar (eine Zeile und ein Test). Der Helfer, der Karten im Voraus baut (`src/app/charts.worker.ts`), kannte nur 6 von 25 Ereignissen, nämlich die der ersten Mission. **Allein gespielte Karten hatten dadurch keine Ereignisse, Rätsel, Seelen und Händler,** dafür mehr Fässer und Truhen. Zieht so ein Lauf auf den Server um, passen die Dinge der beiden Karten nicht zusammen: Geöffnetes ist wieder zu, anderes gilt als verbraucht. Beispiel: Aschelande, Startwert 898326281, 58 Dinge im Spiel und 43 auf dem Server. Kein Test hat es bemerkt, weil dort immer alle Inhalte geladen sind; `tests/app.charts.worker.test.ts` lädt den Helfer jetzt so, wie der Browser es tut.

**Zweig:** `claude/eclipse-i-leistung`, weil ich nur dorthin pushen darf. Einen Zweig `claude/eclipse-i-tueren` gibt es nicht.

## Ergebnis
| Punkt | Ergebnis |
|---|---|
| Durchspielen | alle acht Türen hoch, quer und am PC gespielt und angesehen (vor dem Einmischen von Fassung 40), danach alle acht zu zweit über den echten Dienst |
| Bemerken | neu: Türen stehen schon in den Kapiteln, der Begleiter macht darauf aufmerksam |
| Verstehen | neu: Laterne, Auftauen, Gerettete und Portal sagen, was zu tun ist und wen man rettet |
| Fairness | 240 Kämpfe mit erspielten Helden, 1 bis 4 Spieler: alle gewonnen, niemand gefallen |
| Leistung | im Rahmen der alten Gebiete, kein Aussetzer beim Eintreten mehr |
| Tests | ganze Testreihe grün: 5.459 bestanden, 5 übersprungen |
| Schalter | aus: keine Tür auf Karten, in Gesprächen, Zielen, Archiv und Handbuch |

## Was gefunden und behoben wurde
1. **Wer die Kapitel spielt, sah nie eine Tür vor der Frostkrone.** Auftragskarten hatten keine. Jetzt steht auf jeder zweiten eine zum Ansehen, der übrige Aufbau der Karte bleibt gleich. Der Begleiter sagt: „Seht mal, eine zugefrorene Tür! Dahinter brennt Licht. Wer wohnt denn da drin?“ Ysolde und Maera haben im Hof je eine Vermutung.
2. **Die Tür war Zufall, auch schon befreite kamen wieder.** Für alle acht hätte man lange suchen müssen. Jetzt kommt zuerst eine, hinter der noch jemand schläft. Das Portal nennt je Gebiet, welche noch zu sind, und die Karte zeigt gefundene Türen. Reesa sagt, in welchen Gebieten man suchen muss.
3. **Das Auftauen war nicht zu sehen:** Nach dem Knopf stand man sofort drinnen. Jetzt schmilzt das Eis 1,8 s lang sichtbar. Der Knopf heißt „Mit Linns Laterne auftauen“, und der Begleiter sagt beim ersten Mal, dass die Laterne warm wird.
4. **„Sie sind frei.“ sagte nicht, wer.** Jetzt: „Bertil und Svea sind frei! Sie ziehen in die Zuflucht.“ Wer den Ort später noch einmal besucht, findet dort keine Schlafenden mehr.
5. **Corvin fragte nach Geretteten, bevor jemand gerettet war.** Er wartet jetzt auf die erste Befreiung.
6. **Hochkant kam der Wärter außerhalb des Bildes herein** (Archiv, Badehaus, Köhlerhütte). Die Gruppe steht jetzt näher bei ihm.
7. **Aussetzer beim Eintreten:** Die Figur des Wärters entstand am Stück, 108 ms auf diesem Rechner und auf einem Telefon ein Mehrfaches. Sie lädt jetzt beim Näherkommen, ebenso seine Klänge.
8. **Tonfehler im Jägerhaus beim Mitspieler:** Schnappte eine Falle zu, während sie noch gespannt wurde, brach der Ton dieses Bildes mit einem Fehler ab. Ursache in `src/audio/zones.ts`, betraf jede Fläche, die ihr Aussehen wechselt.
9. **Verblutete blieben nach dem Sieg liegen.** Ab drei Spielern holt sie der Sieg über den Wärter zurück, wie bei jedem Siegel und Boss; Liegende stehen immer auf.
10. **Sigmar glitt nie aus dem Dunkel,** obwohl das sein Kennzeichen ist: Er stand immer zu nah. Die Schwelle ist gesenkt.
11. **Wärter waren zu schwach** für erspielte Helden (25 bis 60 s, kaum Gefahr). Sie sind jetzt zwei Level über den Helden statt eins darunter.
12. **„Atemnot“ stand ohne Schalter im Handbuch.** Behoben.
13. **Umzug auf den Server (neu in Fassung 40):** Die Übergabe kannte keine Türen. Der Server hätte eine andere Karte gebaut, und eine befreite Tür wäre wieder zu gewesen. Jetzt gehen Tür, offener Zustand und Zähler mit. Solange jemand hinter einer Tür ist, wartet ein Beitritt wie bei einem Boss.

## Kämpfe
Laufbot, Helden Level 20 mit erspielter Ausrüstung im Tempo der Kapitel, Wärter Level 22, Grad Wanderer, je Ort 30 Kämpfe (allein 12, zu zweit, dritt und viert je 6).

| Ort | Siege | Sekunden | Regel trifft den Wärter je Kampf |
|---|---:|---:|---:|
| Mühle | 30 von 30 | 34 bis 64 | 0,3 bis 3,0 |
| Jägerhaus | 30 von 30 | 33 bis 63 | 1,7 bis 3,3 |
| Archiv | 30 von 30 | 38 bis 80 | 1,7 bis 3,5 |
| Glockenturm | 30 von 30 | 31 bis 60 | 1,7 bis 3,5 |
| Badehaus | 30 von 30 | 32 bis 75 | 1,3 bis 3,3 |
| Bootshaus | 30 von 30 | 33 bis 63 | 1,2 bis 3,8 |
| Kettenschmiede | 30 von 30 | 29 bis 57 | 1,5 bis 3,7 |
| Köhlerhütte | 30 von 30 | 27 bis 67 | 2,7 bis 3,5 |

Mit mittelmäßiger Ausrüstung auf Level 20 (`tests/ai.doors.*.test.ts`, 96 Kämpfe) dauert es 62 bis 124 s, auch dort gewinnt der Bot immer. Der Bot weicht zuverlässiger aus als ein Mensch. **Einzige Regel, die man befolgen muss:** Im Archiv ist Sigmar ohne Licht nicht zu treffen; wer keine Lampe anzündet, gewinnt zu zweit und zu dritt nie. Das steht vor dem Eintreten im Angebot, und die Lampe am Eingang brennt.

**Zu zweit über den echten Dienst** (`e2e/tueren_koop.mjs`, Wächter und Arkanist, Fassung 40): Zuerst befreit einer allein, dann kommt der andere dazu; Karte und offene Tür stimmen. Danach alle acht Orte nacheinander. Karte, Tür und Regel sind bei beiden gleich. Einer lädt bei jedem zweiten Ort mitten im Kampf neu und steht wieder drinnen. Mal öffnet der eine, mal der andere. Am Ende sind alle acht Türen bei beiden gebucht, und acht Gerettete stehen im Hof. Kein Seitenfehler. Die Helden waren dabei gestärkt, denn es ging um das Zusammenspiel; Schwierigkeit misst die Tabelle.

## Leistung
Mittlere Stufe, iPhone quer, höchster Wert je Abschnitt. „Gebiet“ sind sechs Räume derselben Karte.

| Ort | Gebiet: Dreiecke / Aufrufe | vor der Tür | drinnen im Kampf | Aufgaben über 50 ms beim Eintreten |
|---|---:|---:|---:|---|
| Mühle | 138.000 / 47 | 126.000 / 49 | 72.000 / 49 | keine (vorher 108 und 51 ms) |
| Jägerhaus | 127.000 / 44 | 101.000 / 39 | 86.000 / 42 | keine |
| Archiv | 117.000 / 52 | 111.000 / 48 | 98.000 / 61 | keine |
| Glockenturm | 109.000 / 49 | 113.000 / 46 | 76.000 / 37 | keine |
| Badehaus | 85.000 / 43 | 99.000 / 53 | 71.000 / 42 | eine mit 51 ms |
| Bootshaus | 86.000 / 42 | 85.000 / 37 | 75.000 / 40 | keine |
| Kettenschmiede | 107.000 / 50 | 108.000 / 48 | 75.000 / 42 | keine |
| Köhlerhütte | 86.000 / 46 | 69.000 / 38 | 84.000 / 50 | keine |

Eine Karte mit Tür entsteht in rund 10 ms mehr (vorher 77 ms), im Helfer neben dem Spiel. Ein echtes Telefon ist nicht gemessen.

## Fehlende Klänge
Alles klingt mit vorhandenen Dateien in anderer Höhe (`src/audio/winter.ts`, `wardens.ts`). Eigene Aufnahmen fehlen für:
- **Tür:** Eis taut und rutscht ab, Tür schwingt auf, Laterne wird warm.
- **Mühle:** Mahlwerk als Schleife, Bremse, Mühlstein an der Kette, Aufschlag.
- **Jägerhaus:** Falle spannen und zuschnappen, Schlinge.
- **Archiv:** Lampe anzünden und löschen, Gleiten im Dunkel, heißes Wachs.
- **Glockenturm:** Ankündigung und großer Glockenschlag, Klöppel.
- **Badehaus:** Pumpe, steigendes und ablaufendes Wasser, Ausrutschen.
- **Bootshaus:** knackendes Eis, Einbruch, Harpune und Leine, Netz.
- **Kettenschmiede:** Fallhammer (hoch, fällt, trifft), Kettenpeitsche, Taktstock.
- **Köhlerhütte:** Blasebalg, Rauch als Schleife, Husten, Glut.
- **Wärter:** Laute für alle acht (Auftritt, Phase, Treffer, Fall), Musik für den Kampf.
- **Gerettete:** Laute für acht Bewohner; Ragna, Henrike, Bruna und die anderen leihen sich heute Stimmen.

## Prüfwerkzeuge
- `e2e/tueren.mjs`: alle Türen über die echte Oberfläche, `--size 393x852`, `--maus` für den PC.
- `e2e/tueren_koop.mjs`: alle Türen zu mehreren über den echten Dienst, mit Neuladen mitten im Kampf.
- `tests/world.doors.test.ts`, `ai.doors.*.test.ts`, `stages.doors.off.test.ts`.

## Offen
- „Klein gehalten“: Geteilt geändert sind nur `MapSpec` (ein Feld dazu), die Übergabe, `App.ts`, `Expeditions.ts`, `stage.ts`, `portal.ts` und `map.ts` mit je wenigen Zeilen.
- Nicht geprüft: echtes Telefon, Safari, Gamepad, Klang nach Gehör.
- Kämpfe zu dritt und viert sind in der Simulation gemessen, nicht mit vier Browsern gespielt.

## Vorschlag für die Patchnotes
- Acht vereiste Türen in den alten Gebieten! Linns Laterne aus der Frostkrone taut sie auf.
- Dahinter schlafen Menschen im Eis. Befreit sie, dann ziehen sie zu euch in die Zuflucht.
- Jeder Ort hat eine eigene Regel: drehende Böden, Bärenfallen, Flut, Rauch und mehr.
- Acht neue Zwischenbosse. Lockt sie in ihre eigene Falle, dann sind sie verwundbar!
- Das Portal zeigt euch, welche Türen noch zu sind. Es geht allein und bis zu viert.
