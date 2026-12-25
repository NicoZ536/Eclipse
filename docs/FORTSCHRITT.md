# Fortschritt

**Schalter:** `CHAPTERS_LIVE` in `src/data/pace.ts`, seit Fassung 42 `true`. Aus gleicht das Spiel Fassung 41: freie Expeditionen, bisherige Kurve, Kosten, Funde, Freischaltungen und Texte, und `story.chapters` wird nie geschrieben. An gelten Kapitel (Teil 1) und Tempo (Teil 2). Beim Entwickeln schaltet `?kapitel` das eigene Fenster ein, im fertigen Spiel nur zusammen mit `?debug`. Tests nehmen `usePace(true)` oder `withPace(true, …)`; beide Stellungen prüft `tests/pace.test.ts`.

Wie es nach Kapitel 5 durch die acht Etappen weitergeht, steht mit Zahlen in `befunde/fortschritt-etappen.md`.

# Teil 1: Plan für 30 Stunden (freigegeben, im Bau)

Stand: Bauteil A und alle acht Auftragsarten samt Boss sind gebaut (Bauteile B, C und E), dazu alle fünf Kapitel als Daten (`src/data/chapters`), je mit drittem Grundriss, der nur in Aufträgen vorkommt.

**Auflagen aus der Freigabe**, sie gehen dem Text darunter vor:

- Kapitel 1 hat höchstens 11 Läufe bis zum Hirsch und nie mehr als drei hintereinander auf demselben Grundriss. Der dritte Grundriss (Rabenhang) und die alte Straße gehören dazu. Die Zeit verteilt sich auf Kapitel 2 bis 5, dort sind es je 34 Läufe.
- Die Zahl der freien Aufträge je Etappe steht nur in `CHAPTER_QUESTS` (`src/data/pace.ts`). Es bleibt bei der geschätzten Dauer je Lauf, auf dem Server gibt es noch nicht genug Spielstände zum Messen.
- Im Code heißen Aufträge `Quest…`, der Plan sagt noch „order“.
- Kapitel 4 und 5 liegen als Daten vor (`src/data/chapters/ashlands.ts`, `citadel.ts`, Gespräche in `src/data/story/chapters`). Ihre Etappen haben Level 16 bis 20 (Karhaz 21) und 21 bis 25 (Herz 26). **Entschieden:** Das bleibt so, obwohl der Boss von Kapitel 3 auf 17 liegt. In den gemessenen Laufbahnen steht der Held beim Boss jedes Kapitels ein bis drei Level über dem Auftrag und nie darunter, obwohl der Bot geradewegs zum Ziel geht. Die Rückstände in `docs/befunde/durchspielen-kapitel.md` stammen aus einem früheren Aufbau mit 19 statt 26 Läufen je Kapitel und steilerer Kurve.
- Je Kapitel gibt es einen Wunsch (`ChapterDef.wish`): ein freier Auftrag, der ab einer Etappe einmal bevorzugt angeboten wird.
- Kapitel gehören zur Welt (`src/meta/worlds.ts`): Jedes neue Spiel beginnt vorn. Einziger Zugriff ist `src/meta/chapters.ts`.
- Jeder Auftrag hat am Ziel eine kleine Szene (`src/sim/world/quests/dress.ts`), bei Jagden Spuren des Gesuchten in allen drei Räumen. Ein neuer Auftrag braucht dort einen Eintrag, sonst schlägt `tests/world.quests.dress.test.ts` an. Die Kleidung der Gefangenen steht in `src/data/chapters/folk.ts`. Alle Schauplätze im Bild: `docs/befunde/kapitel-schauplaetze.jpg`.
- Kennungen der Zwischengegner: raven_hunter, wall_captain, high_priest, chain_smith, chain_master.

**Ziel:** Ein normaler Spieler besiegt das Herz der Eclipse im ersten Durchgang nach rund 30 Stunden (25 bis 35), mit den fünf vorhandenen Gebieten. Level 30 liegt etwa am Ende der Geschichte, Vollausbau und Mythisches danach.

## Wie lange dauert eine Expedition?

60 Läufe auf echten Karten, alle Klassen, Gebietslevel, bis zum Portal. Minuten der gewonnenen Läufe:

| Spielweise des Bots | gewonnen | Mittel | Spanne |
| --- | ---: | ---: | ---: |
| geradewegs zum Boss | 17 von 20 | 7,5 | 5,7 bis 11,1 |
| jeder Raum | 17 von 20 | 10,1 | 7 bis 15,5 |
| jeder Raum, träge Reaktion, zögert ein Drittel der Zeit | 14 von 20 | 10,9 | 7,1 bis 17,4 |

Was der Bot auslässt, ist je Lauf gezählt und mit angenommenen Zeiten belegt: 2,7 Ereignisse und Rätsel (je 40 bis 75 s), 2,9 Segen und 1.250 Zeichen Text (1 bis 1,5 Min.), 9 gute Funde (je 3 bis 8 s), Suchen, Karte, Laden (1,5 bis 3 Min.). **Ein ganzer Lauf dauert damit für einen Menschen etwa 17 Minuten, plausibel sind 10 bis 22.** Dazu 3 bis 6 Minuten Zuflucht. Kein Mensch wurde gemessen; die Unsicherheit liegt bei einem Drittel nach oben und unten.

**So wird es genau:** Jeder Spielstand enthält Spielzeit und Zahl der Expeditionen. Beides zusammengezählt über die Spielstände auf dem Server ergibt die wahren Minuten je Expedition samt Zuflucht. Danach wird nur die Zahl der Aufträge je Etappe nachgestellt.

## Aufbau eines Kapitels

Jedes Gebiet ist ein Kapitel aus **fünf Etappen** (Wälder: vier) und dem Boss. Eine Etappe besteht aus fünf oder sechs Aufträgen (Wälder: ein oder zwei), die man aus drei angebotenen wählt, und einem Schritt der Geschichte. Jede Etappe öffnet auf der Reisekarte sichtbar ein Stück des Wegs. Dazu kommt je Kapitel ein Wunsch eines Bewohners.

| Kapitel | Schritte der Geschichte (Grund in einem Satz) | Zwischengegner |
| --- | --- | --- |
| 1 Wälder | Wegsteine entzünden, weil der Nebel jeden im Kreis führt · gefangene Holzfäller befreien, sie wissen, wo der Hirsch schläft · den Jäger stellen, der ihnen auflauert · Dornensiegel brechen | Der Rabenjäger |
| 2 Valtheris | Lager am Stadtrand sichern · Stadtchronik für Ysolde bergen, darin steht der Eid des Wächters · Mauer von Schützen räumen · Marktplatz halten, bis das Portal dort verankert ist · Torsiegel brechen | Die Mauerhauptfrau |
| 3 Heiligtum | Schleusen öffnen, damit die Treppe frei wird · Maeras Bruder finden · Tempelwache besiegen · Elins Hefte bergen, sie erklären das Orakel · Glocken läuten | Der Oberpriester |
| 4 Aschelande | Boten befreien, die den Weg kennen · Linns Schlitten finden, damit klar wird, warum Karhaz es tat · Schmiedemeister besiegen, der die Kette flickt · Kettenglieder zerschlagen · Schmiedefeuer löschen | Der Kettenschmied |
| 5 Zitadelle | Tor mit den vier Splittern öffnen und halten · Dienstbuch der Sonnenhüter finden · Kettenmeister besiegen · Nordturm nehmen · Anker zerschlagen | Der Kettenmeister |

**Aufträge.** Acht Arten, jede auf einem Teil der Karte und mit eigenem Ende, nicht immer am Boss:

| Art | Trägt schon | Neu |
| --- | --- | --- |
| Spuren suchen | Räume, Fundstücke, Wegweiser | Ziel „drei Spuren“ |
| Gefangene befreien | Bote im Käfig, Wachkämpfe | mehrere Käfige je Karte |
| Siegel brechen | Siegelräume | Ende ohne Boss |
| Jagd | Eliten mit zehn Merkmalen | Spur und benannter Gegner |
| Geleit | verlorene Seele, Irrlicht | Begleitete Figur mit Leben |
| Feuer halten | Wellen, Barrikade der ersten Mission | Ziel zum Verteidigen |
| Bergen | Rohstoffe, Truhen | Tragen, Verfolger |
| Dunkle Stunde | Finsternis, Risse, Prüfungen | steigende Gefahr, Abbruch jederzeit mit Lohn |

**Geleit, Feuer halten, Bergen, Dunkle Stunde (Bauteil C).** Ablauf und die Felder, die ein Auftragstext füllt. Fehlt ein Feld, gilt eine Vorgabe.

| Art | Ablauf | Scheitert | Textfelder |
| --- | --- | --- | --- |
| `escort` | Die Figur geht zu drei Orten, arbeitet dort 16 s und wird dreimal angegriffen. Auf dem Rückweg kommt noch ein Rudel. Sie bleibt stehen, wenn niemand bei ihr ist oder Gegner nah sind. | beim dritten Sturz | `mark.npc` Figur, `mark.look` was am Ort steht, `goal` Hinweg, `then` Rückweg |
| `hold` | Zweimal Brennholz holen, Feuer entzünden, sechs Wellen aus wechselnden Richtungen. Holz nachlegen macht es wieder groß. Die sechste Welle gibt nach 80 s auf. | beim dritten Erlöschen | `mark` die Holzstelle, `goal` Holz holen, `then` Feuer halten |
| `salvage` | Drei Lasten einzeln zum Karren tragen. Wer trägt, ist langsam und wird verfolgt; jede Aktion legt die Last ab. Am Karren folgt ein Schlusskampf in zwei Wellen. | nur wenn alle fallen | `mark.look` die Last, `mark.prompt` Aufheben, `goal`, `then` Schlusskampf |
| `dark` | Drei Risse schließen, die Gefahr steigt alle 75 s und mit jedem Riss um eine Stufe, höchstens auf 7. Das Portal steht von Anfang an offen, nach dem ersten Riss zählt der Auftrag und es gibt den Lohn der Karte, nach dem dritten noch einmal. | nur wenn alle fallen | `mark.look` und `mark.prompt` der Riss, `goal`, `then` nach dem ersten Riss |

Alle vier erwarten drei Ziele (`marks`). `found` liest die Meldungen der Reihe nach: `escort`, `salvage` und `dark` je drei, `hold` zwei (nach dem Holz). `won` kommt am Ende. Nach einer Niederlage zählt `have` die erledigten Teile weiter: besuchte Orte, geholtes Holz (der Vorrat ist trotzdem voll), verladene Lasten, geschlossene Risse. Bei `salvage` tauscht `cart` den Karren aus (`look`, `to`). Gruppen treffen auf kleinere Trupps, Tabelle und Bilder in `docs/befunde/auftragsarten.md`. Bei `hold` ersetzt `keep` (`QuestKeep`) das Feuer durch etwas anderes, zum Beispiel ein Portal, samt allen Zeilen und dem Vorrat.

Für die Anzeige stehen in `run.quest`: `guard` (Name, Anteil Leben, übrige Stürze), `carrier` (wer trägt), `danger` (1 bis 7). Alle vier laufen auf jedem Kartenausschnitt mit `marks` (`src/sim/world/gen/sites.ts`); gemessen wurden je 144 Läufe allein, der Bot gewinnt 87 bis 97 % davon. Messen: `KIND=hold REGION=ashlands SEEDS=1,2 CLS=shade npx vite-node tests/quests.kinds.ts`.

Bei der Jagd auf einen Zwischengegner mit eigenen Daten sind die Begleiter in den ersten beiden Treffen wenige, im letzten Raum kämpft er allein.

**Abwechslung, vom Spiel zugesichert:** nie zweimal dieselbe Auftragsart hintereinander, nie zweimal derselbe Kartenausschnitt, bei jeder Etappe eine andere Gegnermischung und ein neues Elitemerkmal oder Ereignis. Ab Kapitel 2 führt in jeder Etappe einer der drei angebotenen Aufträge zurück in ein früheres Gebiet, auf dem Level der laufenden Etappe statt „auf Veteran“ (`ChapterDef.back`, `src/data/chapters/back.ts`, je fünf). Er zählt für das Kapitel, das ihn vergibt (`QuestSpec.chapter`). Gleichartige Läufe hintereinander: **einer**. Dieselbe Paarung aus Art und Gebiet kommt im Mittel 1,2-mal vor (Planwert). Wer immer das erste Angebot nimmt, spielt in einem Kapitel höchstens einen Auftrag zweimal, dann an einem anderen Ort. In Kapitel 1 gibt es nur den Wald, deshalb der dritte Grundriss, die alte Straße und höchstens elf Läufe; Geleit, Bergen und Feuer halten kommen dort schon vor.

## Zeitleiste

Gemessen mit `tests/quests.career.ts`: je Klasse eine ganze Laufbahn auf echten Karten vom ersten bis zum letzten Auftrag, mit echten Funden, Ausbauten und Fähigkeiten. Der Bot reagiert wie ein mittlerer Spieler. Kämpfe und Wege sind gemessen; Lesen, Suchen, Segen, Funde (etwa vier Minuten je Lauf), vier Minuten Zuflucht je Lauf und 13 Minuten Anfang sind angenommen.

| Kapitel | Läufe | Level | Wächter | Arkanist | Schattenläufer | Seelenrufer | Mittel je Kapitel |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: |
| 1 Wälder, mit Anfang | 11 | 2 → 5 | 2,3 | 2,1 | 2,1 | 2,2 | 2,2 Std. |
| 2 Valtheris | 34 | 5 → 13 | 7,6 | 6,3 | 6,4 | 6,7 | 6,7 Std. |
| 3 Heiligtum | 34 | 13 → 18 | 7,8 | 6,7 | 6,2 | 6,9 | 6,9 Std. |
| 4 Aschelande | 34 | 18 → 23 | 8,0 | 6,7 | 6,3 | 6,7 | 6,9 Std. |
| 5 Zitadelle | 34 | 23 → 28 | 8,2 | 7,1 | 6,5 | 6,7 | 7,1 Std. |
| **Ende der Handlung** | 147 | 27 bis 28 | **33,9** | **28,8** | **27,6** | **29,2** | **29,9 Std.** |

Stand mit 32 weiteren Aufträgen (`befunde/stand-dreissig.md`). Vorher waren es 115 Läufe und 24,4 Stunden bis Level 25. Die Zeit kommt allein aus neuen Aufträgen, Leben und Zahl der Gegner sind gleich geblieben.

Niederlagen dabei: 0, 0, 1 und 0. Es ist je Klasse eine Laufbahn, einzelne Niederlagen sind Zufall. **Nicht enthalten:** freie Expeditionen, Erkunden abseits des Wegs, Gruppen, Menschen, die öfter verlieren. Kein Mensch ist gemessen; mit einem Drittel Unsicherheit liegt die Spanne bei etwa 20 bis 39 Stunden.

**Nichts zweimal:** Die Auswahl (`src/meta/chapters.ts`) rechnet voraus, ob der Rest des Kapitels mit Neuem aufgeht. Neues steht vorn. Was in früheren Kapiteln liegen blieb, kommt als Rückweg wieder. Reicht das Neue nicht, verlangt die Etappe weniger. Die Zahl, mit der eine Etappe begonnen hat, steht im Stand (`ChapterSave.need`), damit eine spätere Fassung niemandem mehr abverlangt.

**Strahl der Eclipse-Akolythen:** Der Arkanist verlor in der Zitadelle früher fünfmal. Rund 45 % seines Schadens kam von diesem Strahl: Er folgte dem Ziel bis zum Schuss, auf acht Meter schneller, als ein Held läuft. In den Kapiteln steht die Richtung jetzt 0,2 s vor dem Treffer fest (`beamLock`). In 157 Läufen blieb eine Niederlage, vorher waren es 5 in 108. Auch die anderen Klassen nehmen dadurch etwas weniger Schaden, sie verloren dort aber vorher wie nachher keinen Lauf. Weniger Arkan-Resistenz des Akolythen und mehr Leben für den Arkanisten halfen nicht und sind verworfen.

**Gruppen:** In Aufträgen treffen sie auf kleinere Trupps (`aid` in `src/sim/party.ts`). Zusammen mit dem Zuschlag dieser Fassung gewinnen in Aschelande und Zitadelle zwei Bots 130 von 144 Läufen, viermal dieselbe Klasse 132 von 144. Schwach zu zweit: Dunkle Stunde (11 von 16) und Siegel (12 von 16). Läufe zu zweit dauern rund ein Viertel kürzer, eine ganze Laufbahn zu zweit ist nicht gemessen.

**Stellschrauben** (`src/data/pace.ts`): `CHAPTER_QUESTS` für die Zahl der Läufe (ein Auftrag mehr je Etappe in Kapitel 2 bis 5 sind rund 3,7 Stunden), `quest` für Leben und Zahl der Gegner in Aufträgen (Bosse und Zwischengegner halb, Eliten gar nicht, Schützlinge halten im selben Maß mehr aus, in Gruppen gelten nur drei Zehntel des Zuschlags, weil `PARTY` dort schon mehr und zähere Gegner stellt) und für die Fundchance. Seit dem Umbau der Karten stehen dort `foeHp` 2,2 und `foes` 1,25, im Heiligtum gilt nur ein Teil des Zuschlags auf das Leben (`ease`). Jeder Auftrag hat seine eigene Karte, Schritte der Geschichte haben mehr Kampf und Ablauf statt mehr Weg.

**Neues alle 15 bis 20 Minuten** braucht rund 105 Anlässe. Vorhanden sind etwa 175, wenn sie einzeln kommen: 28 Level, 11 Fähigkeiten und Gegenstände, 12 Ausbauten, 48 Gespräche, 7 Bilder am Feuer, 19 Ereignisse, 10 Elitemerkmale, 29 Schritte und Wünsche, 10 Zwischengegner und Bosse. **Großes alle zwei bis drei Stunden:** Zwischengegner in der Mitte, Boss am Ende, dazwischen Fähigkeit oder Ausbaustufe.

**Zahlen:** Das Gebietslevel steigt mit jeder Etappe um eins (Wälder 1 bis 5, Zitadelle 21 bis 26). So wächst die Schwierigkeit mit, und die Levelsperren 4/6/9/12 entfallen. Bis zum Ende kommen rund 330.000 Erfahrung zusammen; die Kurve steigt gleichmäßig (`480 · Level^1,32`), statt ab Level 20 steil.

**Niederlagen:** Funde und Erfahrung bleiben, erledigte Teile eines Schritts bleiben, jede Etappe bleibt. Nach zwei Niederlagen am selben Schritt bietet Reesa eine leichtere Vorbereitung an (Trank, Segen, niedrigere Gefahr).

## Vorhandene Spielstände

Nichts wird zurückgenommen: Level, Ausrüstung, Vorräte, Gebäude, Gebiete und Grade bleiben. `adoptChapters` setzt den Kapitelstand beim ersten Laden, je Welt für sich:

- **Boss besiegt:** Das Kapitel ist abgeschlossen. Im Gebiet gibt es weiter freie Expeditionen wie heute, die neuen Schritte werden nicht nachgeholt.
- **Gebiet offen, Boss nicht besiegt:** Man beginnt auf der Etappe, die zum eigenen Level passt. Wer stark genug für den Boss ist, kann gleich zu ihm; wer mit Level 9 vor dem Orakel steht (heute Level 14, jetzt 17), spielt sich über die Aufträge heran. Vorher war der Weg zum Boss immer offen, das hätte in eine Wand geführt.
- **Aufträge kommen dem Helden entgegen:** Heute steht man mit Level 9 in der Aschelande, deren erste Etappe jetzt auf 16 liegt. Bei übernommenen Ständen liegen Aufträge deshalb höchstens ein Level über dem stärksten Helden der Welt (`ChapterSave.near`). Die Grenze wächst nach jedem Lauf mit, gilt auch in den folgenden Kapiteln und wirkt nicht mehr, sobald man aufgeholt hat. Neue Spiele kennen sie nicht. Gemessen mit Helden, wie sie heute dort ankommen, die drei angebotenen Aufträge, vier Klassen mit je zwei Helden:

| Gebiet | Held | ohne Grenze | mit Grenze |
| --- | ---: | ---: | ---: |
| Valtheris | 4 | Level 6: 22 von 24 | Level 5: 24 von 24 |
| Heiligtum | 7 | Level 12: 11 von 24 | Level 8: 24 von 24 |
| Aschelande | 9 | Level 16: 2 von 24 | Level 10: 23 von 24 |
| Zitadelle | 11 bis 12 | Level 21: 0 von 24 | Level 12 bis 13: 22 von 24 |

Vier solche Stände haben von der Aschelande bis zum Herz weitergespielt: 11 bis 14 Stunden, 0 bis 2 Niederlagen, am Ende Level 21.

- **Übersprungene Etappen** merkt sich `ChapterSave.skip`: Bewohner reden nicht davon, als hätte man sie gespielt.
- **Geschichte beendet:** Alles bleibt offen, kein Auftrag drängt sich auf.
- **Beim Boss geholfen:** Wer einem Freund beim Boss hilft und im eigenen Kapitel noch nicht so weit ist, bekommt den Lohn, der eigene Bosskampf bleibt offen.

Gespeichert wird nur das zusätzliche Feld `story.chapters`. Die Kurve 2 ist nie erschienen, umgerechnet wird einmal.

## Bauteile

| Nr. | Bauteil | Braucht |
| --- | --- | --- |
| A | Verträge und Kern: `MapSpec.order`, Ablauf eines Auftrags, Speichern, Prüfung auf dem Server, Koop (es zählt der Stand des Einladenden, Gäste bekommen Lohn und, wo es passt, den Schritt) | zuerst |
| B | Auftragsarten 1 bis 4 | A |
| C | Auftragsarten 5 bis 8 | A |
| D | Kartenausschnitte mit wechselndem Start und Ziel, je Gebiet ein dritter Grundriss | A |
| E | Fünf Zwischengegner mit Modell, zwei Angriffsarten, Laut | A |
| F | Texte: 24 Schritte, 5 Wünsche, Auftragstexte | Freigabe der Tabelle oben |
| G | Oberfläche: Auftragswahl am Portal, Weg auf der Karte, Ziel im Lauf, Ergebnis | A |
| H | Kurve, Kosten, Seltenheit, Verteilung, Messung (dieser Zweig) | A, dann laufend |

Kleinste spielbare Stufe zum Ausprobieren: A, B, G und Kapitel 1. Erst danach die übrigen Kapitel.

## Schattenläufer

**Befund:** Es lag an der Klasse, nicht am Bot. In den ersten drei Gebieten hielt sie mit (18 von 18 Läufen gewonnen), in Aschelanden und Zitadelle nicht: 7 von 48 gewonnen, der Arkanist 37 von 48, Wächter 23 und Seelenrufer 24 von 24. Jeder Lauf auf Gebietslevel mit durchschnittlicher Ausrüstung. Sie starb meist in den ersten drei Räumen, vor allem an Sturmangriffen der Dornenbestien, Glut der Schamanen und Glutteufeln, die sich sprengen. Tränke waren dann aufgebraucht. Ein Bot, der sich angeschlagen löst, den Nebeltritt zur Flucht nutzt und von hinten angreift, half kaum (0 von 6, mit schneller Reaktion 1 von 6). Die Ursache: Die Klasse kämpft in Reichweite aller, hatte aber je Level weniger Leben als der Seelenrufer und keinen Schutz.

**Anpassung:** 20 statt 16 Leben je Level und 4 % Lebensraub. Danach 33 von 48 gewonnen, davon Aschelande 13 von 24, Zitadelle 20 von 24. In vier ganzen Laufbahnen auf echten Karten endete die Handlung nach 13, 15 und 25 Expeditionen, die vierte war nach 20 noch in der Zitadelle. Eine Sackgasse ist es also nicht mehr, aber es bleiben Niederlagenserien: einmal sieben hintereinander in den Aschelanden, auf Level 9 bis 10. Die Aschelande bleiben ihr schwerstes Gebiet. Gemessen ist nur mit Bots.

**Für den Plan wichtig:** Auf Level 10 (heute ab 9 offen, empfohlen 16) gewinnen dort mit durchschnittlicher Ausrüstung auch Wächter und Arkanist nur 2 von 12 Läufen. In den Kapiteln kommt man mit Level 18 an, das behebt es für alle.

# Teil 2: Heutiger Stand (Vorstufe, Ende nach 3,7 Stunden)

Gilt, bis Teil 1 umgesetzt ist. „Nachher“ beginnt mit Anfangsfilm und erster Mission (zusammen 13 Minuten, Level 2), „vorher“ ohne sie.

Alle Stellschrauben stehen in `src/data/pace.ts`, je Stellung des Schalters ein Satz (`Pace`): Kurve, Schwellen, Kosten, Seltenheiten, Pechschutz, Erfahrung je Kopf in Gruppen und die Werte des Schattenläufers. „Vorher“ ist die Stellung Aus, „nachher“ die Stellung An.

## Messen

`TEMPO=1 npx vitest run tests/meta.tempo.test.ts` spielt je Klasse drei Spielstände von Null an durch 100 Expeditionen und gibt den Verlauf aus (etwa eine Minute). `TEMPO=real` spielt je Klasse eine Laufbahn mit dem Bot auf echten Karten.

- **Hochrechnung:** echte Spielstand-Aktionen und echte Beutewürfe. Umfang je Gebiet (Minuten, Gegner, Eliten, Truhen, Erfahrung) aus 25 echten Läufen allein. Der Ausgang wird nach der Stärke des Helden gewürfelt.
- **Spielzeit:** Minuten des Bots mal 1,5, weil Menschen suchen und lesen, dazu 3,5 Minuten Zuflucht je Rückkehr. Beide Faktoren sind Annahmen, nicht an Spielern gemessen. Verhältnisse zwischen vorher und nachher hängen kaum davon ab.
- **Grenzen:** Der Modellspieler verliert in der Geschichte selten (0 bis 2 Niederlagen). Wer öfter scheitert, braucht länger.

## Vorher und nachher

Spielstunden, Mittel über vier Klassen und drei Startwerte.

| Meilenstein | vorher | nachher |
| --- | ---: | ---: |
| Level 5 | 0,5 | 1,3 |
| Level 10 | 1,1 | 2,9 |
| Level 20 | 2,6 | 5,9 |
| Level 30 | 4,8 | 12,3 |
| Verlorene Wälder bezwungen | 0,3 | 0,5 |
| Ruinen von Valtheris bezwungen | 0,6 | 1,4 |
| Versunkenes Heiligtum bezwungen | 0,9 | 1,9 |
| Aschelande bezwungen | 1,2 | 2,8 |
| Zitadelle bezwungen, Ende der Handlung | 1,5 | 3,7 |
| Veteran offen | 0,6 | 1,4 |
| Albtraum offen | 1,5 | 4,6 |
| Eclipse offen | 4,4 | 9,1 |
| Zitadelle auf Eclipse bezwungen | 6,0 | 11,0 |
| Erstes Gebäude | 0,3 | 0,5 |
| Drei Ausbauten | 0,4 | 0,8 |
| Alle Gebäude auf Stufe 1 | 1,4 | 1,6 |
| Alle Gebäude auf Stufe 2 | 2,6 | 4,6 |
| Vollausbau der Gebäude | 4,0 | 13,6 |
| Heiligtum vollständig | 3,8 | 11,2 |
| Alle Fähigkeiten erlernt | 2,3 | 5,2 |
| Erster epischer Fund | 0,3 | 0,5 |
| Erster legendärer Fund | 0,7 | 1,9 |
| Erster mythischer Fund | 5,5 | 9,5 (11/12) |
| Fünf legendäre Stücke angelegt | 3,4 | 8,0 (11/12) |
| Erstes Stück +10 | 4,9 | 13,0 |
| Alles auf +10 | 8,7 (11/12) | 20,7 |
| Expeditionen bis zum Ende der Handlung | 5 bis 6 | 12 bis 14 |

In Klammern: So viele der zwölf Laufbahnen erreichen es innerhalb von 100 Expeditionen (vorher 70).

## Zielkurve

1. **Die ersten 30 Minuten bleiben dicht.** Level 2 kommt mit der ersten Mission. Das erste Gebäude steht nach der ersten Rückkehr, das dritte nach der zweiten.
2. **Geschichte: 12 bis 14 statt 5 bis 6 Expeditionen,** etwa drei je Gebiet. Gemessen hat sich gezeigt, dass eine flachere Kurve allein nichts streckt: Helden gewinnen auch vier bis acht Level unter der Empfehlung. Deshalb öffnet sich ein Gebiet erst, wenn der Boss davor besiegt ist **und** ein Level erreicht ist (4, 6, 9, 12).
3. **Freischaltungen einzeln.** Albtraum ab Level 16, Eclipse ab Level 27, jeweils nach dem Boss. Vorher kamen Gebiete im Takt jeder Expedition.
4. **Level 30 und Vollausbau liegen weit hinter dem Endboss.** Der Bedarf wächst bis Level 20 gleichmäßig und danach steil. Neue Inhalte finden zwischen Level 12 und 30 Platz, ohne die Kurve zu ändern.
5. **Kein leeres Mahlen.** Bis Level 30 bringt jede gewonnene Expedition mindestens einen Aufstieg, Ausbau, Rang, eine Fähigkeit, einen besseren Fund oder eine Schmiedestufe (geprüft in `tests/meta.tempo.test.ts`). Es gibt keine Wartezeiten.
6. **Kämpfe bleiben gleich.** Gegnerlevel und Empfehlungen sind unverändert. Verstärken und Heiligtum kosten mehr, damit Helden nach mehr Expeditionen nicht zu stark in dieselben Gebiete kommen.

Bosskämpfe mit gewachsenen Helden und Bot, je Gebiet und Klasse auf dem Level der Öffnung und zwei darüber (32 Kämpfe): vorher 31 Siege in 122 bis 348 Sekunden, nachher 32 Siege in 90 bis 302 Sekunden.

## Echte Laufbahnen als Gegenprobe

Je Klasse eine Laufbahn auf echten Karten, vorher 11, nachher 14 Expeditionen. Ende der Handlung:

| Klasse | vorher | nachher |
| --- | --- | --- |
| Wächter | 6 Expeditionen, 2,3 Std. | 13 Expeditionen, 4,8 Std. |
| Arkanist | 10 Expeditionen, 3,0 Std. | 13 Expeditionen, 3,8 Std. |
| Seelenrufer | 10 Expeditionen, 2,6 Std. | 14 Expeditionen, 4,5 Std. |
| Schattenläufer | nach 11 noch in den Aschelanden | 13, 15 und 25 Expeditionen, eine nach 20 noch in der Zitadelle |

Der Schattenläufer ist nach seiner Anpassung (Teil 1) mit vier Laufbahnen neu gemessen, die anderen Klassen vor der ersten Mission.

## Seltene Funde

Legendäres fällt ab Gegenstandslevel 10 (vorher 5) und rund 40 % seltener, Mythisches 60 % seltener, Episches rund ein Viertel seltener. Der Pechschutz greift nach 50 bis 100 statt 30 bis 75 Funden. Der erste Sieg über einen Boss bringt auf Veteran Episches, ab Albtraum Legendäres.

## Gruppen

Erfahrung je Kopf mit Bots, allein = 100:

| Gruppe | vorher je Sieg | nachher je Sieg | vorher je Minute | nachher je Minute |
| --- | ---: | ---: | ---: | ---: |
| zu zweit | 124 | 111 | 125 | 113 |
| zu viert | 137 | 111 | 143 | 118 |

Dafür hat Erfahrung einen eigenen Wert (`partyXp`: 1 / 0,85 / 0,68 / 0,55). Die Fundchancen sind unverändert. Zu dritt ist nicht gemessen, der Wert liegt dazwischen.

## Vorhandene Spielstände

- Level, Punkte, Gebäude, Ausrüstung, Gebiete und Grade bleiben, auch unterhalb der neuen Schwellen.
- Der angefangene Erfahrungsbalken behält seinen **Anteil**: halb voll bleibt halb voll. `xpCurve` am Charakter merkt sich die Fassung der Kurve, umgerechnet wird genau einmal, in Browser und Server durch dieselbe Funktion (`repairCharacter`).
- Kein neues Speicherformat. Ein noch offener alter Client kennt `xpCurve` nicht und behält das Feld. Er kürzt höchstens den angefangenen Balken, nie ein Level.
- **Kurve ändern:** eine neue Fassung in `CURVES` anhängen und in der Stellung An eintragen. Umgerechnet wird in beide Richtungen, auch wenn der Schalter wieder ausgeht.

## Was als Nächstes kommt

Das Ergebnisbild zeigt bis zu drei nächste Schritte (`src/meta/next.ts`): Gebiet oder Grad, Fähigkeit, Ausbau. Reisekarte und „Dein Weg“ nennen das nötige Level, sobald nur noch das Level fehlt.
