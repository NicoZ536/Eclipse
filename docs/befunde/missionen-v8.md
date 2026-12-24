# V8: Nichts steckt ineinander

Zweig `claude/eclipse-v8-freiraum`. Gemessen am gezeichneten Modell, nicht an Kollisionskreisen.

## Zahlen der ersten Fassung
Ein Fall = zwei Dinge teilen sich mindestens 0,05 m² Grundfläche und 12 Liter Rauminhalt, eine Handbreit unter der Oberfläche. Vorher = Stand `1d11917c`, mit denselben Regeln und Karten gemessen.

| | Karten | Fälle vorher | nachher | je Karte | Requisiten je Karte |
|---|---|---|---|---|---|
| Wälder | 6 | 973 | 5 | 162,2 → 0,83 | 987 → 977 |
| Valtheris | 6 | 683 | 3 | 113,8 → 0,50 | 924 → 910 |
| Versunkenes Heiligtum | 6 | 571 | 0 | 95,2 → 0,00 | 962 → 960 |
| Aschelande | 6 | 419 | 0 | 69,8 → 0,00 | 582 → 570 |
| Zitadelle | 6 | 335 | 1 | 55,8 → 0,17 | 563 → 562 |
| Frostkrone | 6 | 923 | 2 | 153,8 → 0,33 | 716 → 703 |
| Wüste am Leuchtturm | 6 | 952 | 11 | 158,7 → 1,83 | 817 → 811 |
| Kette | 6 | 77 | 0 | 12,8 → 0,00 | 227 → 226 |
| Nebelmeer | 6 | 204 | 0 | 34,0 → 0,00 | 336 → 336 |
| Unterstadt | 6 | 495 | 3 | 82,5 → 0,50 | 414 → 404 |
| Land im Morgen | 6 | 310 | 0 | 51,7 → 0,00 | 804 → 802 |
| Zuflucht, 16 Stände | 16 | 1139 | 3 | 71,2 → 0,19 | 518 → 510 |
| Erste Mission | 3 | 102 | 0 | 34,0 → 0,00 | 222 → 222 |
| Aufträge Wälder | 60 | 5440 | 20 | 90,7 → 0,33 | 582 → 577 |
| Aufträge Valtheris | 80 | 6832 | 8 | 85,4 → 0,10 | 638 → 628 |
| Aufträge Heiligtum | 71 | 4912 | 7 | 69,2 → 0,10 | 637 → 636 |
| Aufträge Aschelande | 63 | 2491 | 14 | 39,5 → 0,22 | 354 → 348 |
| Aufträge Zitadelle | 57 | 2126 | 1 | 37,3 → 0,02 | 387 → 386 |
| Vereiste Türen | 8 | 903 | 4 | 112,9 → 0,50 | 925 → 917 |
| Früher Morgen | 5 | 549 | 2 | 109,8 → 0,40 | 831 → 823 |
| **Zusammen** | **429** | **30436** | **84** | **70,9 → 0,2** | **560 → 554** |

Die Karten behalten 99,1 % ihrer Requisiten. Gegen das Gelände war und ist nichts versunken. Kartenbau: 30 bis 160 ms je Gebiet (Grenze 220), das Auseinanderrücken selbst rund 10 bis 35 ms.

Bilder, links vorher, rechts nachher, gleiche Karte und gleiche Stelle: `freiraum-gebiete.jpg` (Altar im Riesenbaum, Statue in der Tanne, Schutt in der Statue, Kiste im Karren, Statue im Bogen), `freiraum-zuflucht.jpg`.

## Nachtrag: Grenze null
Die Vollmessung fand auf dem Stand für Fassung 45 noch 41 Fälle auf 215 Karten. Jetzt sind es **0**.

- **Nachlese:** `gen/trim.ts` geht als letzter Schritt über die fertige Karte. Was sich nach strengem Maß noch berührt, rückt um 12 cm bis 1,2 m, Kleines ohne Platz entfällt. Es fasst nur Zierrat an und würfelt nicht: Auf 523 Karten sind Gelände, Räume, Tore, Objekte und Start gleich geblieben, von 180.019 Requisiten entfielen 318 (0,18 %).
- **Strenges Maß** (`close` in `gen/outline.ts`): rechnet die Unschärfe des Rasters ein, kennt die Standhöhe (Böschungen, Senken) und eine Stufe über 4,2 m. Für ausladende Bäume, Geländer und Getriebe gibt es feinere Umrisse (`FINE`).
- **Ränder:** `seal.ts` stellt keine Steine mehr mit Gewalt. Wo keiner passt, schließt Gestrüpp, eine Wehe oder ein schmaler, aufrechter Stein die Lücke.
- **Zuflucht:** Der Brunnen steht einen halben Meter weiter von der geborstenen Säule am Portalweg weg.
- **Im Lauf:** Fanden Portal, Gang oder Lohntruhe im dichten Wald binnen sechs Metern im groben Raster nichts, standen sie doch im Baum. Jetzt folgt eine feinere Suche, im selben Raum bis zwölf Meter (`world/placing.ts`); der Test prüft neunmal so viele Stellen, ohne Ausnahme.
- **Dauerhaft geprüft, Grenze null am Modell:** Zuflucht in allen Ständen, erste Mission, Gebiete (`world.overlap.test.ts`) und jeder Auftrag auf jedem Schauplatz (`world.overlap.quests.{a,b,c}.test.ts`).
- **`FREIRAUM=1` ohne Teilangabe** schlägt jetzt fehl, ebenso eine Messung ohne Karten; `e2e/freiraum.mjs` endet bei jedem Fall mit Fehler.

Gegenprobe mit 150 Karten auf Startwerten, die sonst niemand misst: 3 Fälle, alle Objekt gegen Objekt (zwei Runenplatten der Unterstadt, ein Rohstoff an einer Geheimwand). Objekte rührt die Nachlese nicht an, sonst fände ein gespeicherter Lauf andere Plätze vor.

## Was sich geändert hat
- **Umrisse:** `src/data/outlines.ts`, aus den Modellen erzeugt (`tools/outlines.ts`), Raster 20 cm, sechs Höhenstufen. Ein Test hält Tabelle und Modelle zusammen.
- **Kartenbau:** `gen/room.ts` rückt am Ende auseinander, was ineinandersteckt. Tore, Ziele, Truhen und Stationen haben Vorrang, dann Großes vor Kleinem. Gerückt wird nie auf Laufwege, vor Objekte, in die Kampffläche oder vor ein Ziel im Bild. Szenen in `regions/*` brauchten deshalb keine Einzelkorrektur; nur der Runenring kleiner Rätselräume rückt enger zusammen.
- **Ausnahmen:** `gen/mingle.ts`, jede mit Grund: Bewuchs an Stein und Stamm, Wehen, Matten unter Dingen, Schutt am Mauerfuß, Zaun- und Mauerreihen, Kristalldrusen, Tore und Läden in ihrer Wand, Bodenformen des Rands, Baumkronen über Kopfhöhe. Kistenstapel sind keine Ausnahme mehr.
- **Ränder:** Randbilder weichen Requisiten und Objekten aus, `seal.ts` schließt Lücken mit kleineren Stücken.
- **Zuflucht:** Die gemeinsamen Körper sind einmal für alle Ausbaustufen entzerrt, danach die Bilder jeder Stufe. Statt des Wagenwracks liegt unter den späteren Zelten ein Trümmerhaufen; der Fuhrmann steht neben dem Karren statt darin.
- **Im Lauf:** Lohntruhe, Portal, Gang, Jagdbrett und Hafenmeisterei suchen eine freie Stelle (`world/placing.ts`), Beute fällt nicht in Stämme. Gegner, Begleiter, Helden und abgestellte Lasten nutzten schon `freeSpot`; ein Test belegt Erscheinen und Rückstoß.

## Prüfung
- `tests/world.overlap.test.ts` und `tests/world.overlap.quests.*.test.ts`: Zuflucht, erste Mission, alle Gebiete und jeder Auftrag am Modell; jeder Auftrag samt neuen Abschnitten zusätzlich an den Umrissen.
- `node e2e/freiraum.mjs`: alle Karten, rund eine Minute.
- Neue Requisite oder geändertes Modell: `OUTLINES=neu npx vitest run tests/world.overlap.test.ts -t erzeugt`.

## Angepasste Erwartungen
- `laden.test.ts`: Die Helfer für Karten und Requisiten dürfen 430 statt 400 und 730 statt 700 kB groß sein. Die Umrisse kosten gepackt rund 27 kB.
- `world.doors.test.ts`, `world.early.test.ts`: Neben einer vereisten Tür oder einem Tuch weicht einzelner Zierrat oder rückt eine Handbreit; sonst bleibt die Karte gleich.
- `world.colliders.test.ts`: Eine vereiste Tür zählt mit ihrem ganzen Umriss als sichtbares Hindernis, nicht nur im Bedienkreis.
- `ai.doors.a.test.ts`: Kampfdauer der Wärter im Mittel unter 117 statt 115 s. Im Jägerhaus sind Randstücke bis zu 50 cm gerückt, das Mittel der drei Probekämpfe liegt dadurch bei 115,1 s.
- `missions.sanctum.test.ts`: Der Bot hat 20 statt 15 Minuten. `sanctum_shell` lag bei Startwert 303 schon vorher bei 14,5, mit einzelnen verrückten Stücken bei 17,2; auf den fünf Startwerten daneben änderten sich die Zeiten um höchstens 0,2 Minuten, alle enden mit Sieg.
- `quests.suite.ts`: mittlere Dauer gewonnener Einzelläufe unter 9 statt 8,5 Minuten. Bei den Dunkel-Aufträgen gewinnt der Bot jetzt 10 statt 8 Läufe; die zusätzlichen Siege heben das Mittel auf 8,51.
- `world.hub.life.test.ts`: Dasselbe Stück darf neben Neuem ein wenig rücken.

## Offen
- Randbilder untereinander (Bäume im Wald, Mauerstücke) gelten als geschlossene Kulisse und werden nicht gemessen.
- Dinge, die erst Auftragsregeln an feste Stellen setzen (Wagen, Holzstoß, Lampen, Hebel), nutzen `freeSpot` oder ihren Platz im Entwurf, nicht die Umrisse. Neue Abläufe können `roomFor` aus `world/placing.ts` verwenden.
