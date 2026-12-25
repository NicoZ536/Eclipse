# Stand „30 Stunden“ (X9)

Vier Zweige mit je sieben freien Aufträgen sind zusammengeführt (Heiligtum `334cfc88`, Valtheris `a5250416`, Aschelande `a9ff1e81`, Zitadelle `b3eed941`), dazu der reparierte Prüfbot `43a0c959`. In dessen Vorgeschichte steckt `06475aab`; bei den Arenen gilt weiter die Fassung aus `09c15204`. Danach ist die Spieldauer neu eingestellt.

## Gemessene Spieldauer: im Mittel 29,9 Stunden
Je Klasse eine ganze Laufbahn vom ersten Auftrag bis zum Herz der Eclipse (`CLS=shade SEED=1 npx vite-node tests/quests.career.ts`), Anfang und Pausen in der Zuflucht eingerechnet. Kein Mensch ist gemessen: Bot-Minuten sind mit denselben Annahmen wie bisher umgerechnet (`tests/human.ts`).

| Klasse | Wälder | Valtheris | Heiligtum | Aschelande | Zitadelle | Gesamt (Std.) | vorher | Niederlagen | Stufe am Ende |
|---|---|---|---|---|---|---|---|---|---|
| Wächter | 2,3 | 7,6 | 7,8 | 8,0 | 8,2 | **33,9** | 27,6 | 0 | 28 |
| Arkanist | 2,1 | 6,3 | 6,7 | 6,7 | 7,1 | **28,8** | 23,8 | 0 | 28 |
| Schattenläufer | 2,1 | 6,4 | 6,2 | 6,3 | 6,5 | **27,6** | 22,8 | 1 | 27 |
| Seelenrufer | 2,2 | 6,7 | 6,9 | 6,7 | 6,7 | **29,2** | 23,6 | 0 | 28 |
| **Mittel** | 2,2 | 6,7 | 6,9 | 6,9 | 7,1 | **29,9** | 24,4 | | |
| Läufe | 11 | 34 | 34 | 34 | 34 | 147 | 115 | | |

Der Schattenläufer ist die kürzeste Klasse, darum ist er öfter gemessen: Mit der vorletzten Fassung der Auftragswahl brauchte er 27,6 und mit einem anderen Startwert 27,5 Stunden. Das Mittel über alle Klassen lag dort bei 29,4.

## Woher die Zeit kommt
- `CHAPTER_QUESTS` in `src/data/pace.ts`: ab Valtheris 5, 5, 6, 6, 6 freie Aufträge je Etappe statt überall 4. Die Wälder sind unverändert. Leben und Zahl der Gegner sind nicht angefasst.
- **Vier weitere Aufträge.** Mit den 28 allein kam der Schattenläufer auf 26,0 bis 27,1 Stunden, also zu knapp. Darum hat jedes Kapitel ab Valtheris noch einen mit eigener Karte (unten).
- **Liegengebliebenes kommt wieder.** Was man in einem früheren Kapitel nicht gespielt hat, bitten die Bewohner später noch einmal an, auf dem Level der laufenden Etappe. Es ist also nie eine Wiederholung. Zwei Texte (`sanctum_resin`, `ash_corals`) nennen darum kein Kapitel mehr als Grund.
- **Nichts wird doppelt verlangt.** Die Auswahl rechnet voraus, ob der Rest des Kapitels mit Neuem aufgeht, und Neues steht immer vorn. Gegen Ende eines Kapitels kann daneben ein schon gespielter Auftrag zur Wahl stehen. In fünf Läufen kommt dieselbe Art höchstens zweimal, wenn man das erste Angebot nimmt, und Rückwege stehen gleichmäßig verteilt vorn. Wer viel Freiwilliges spielt oder scheitert, muss höchstens weniger spielen. Geprüft in `tests/meta.chapters.fresh.test.ts`, auch über die ganze Geschichte.

- **Angeglichen, weil der Weg länger ist** (`src/data/pace.ts`): Die dritte Ausbaustufe der Gebäude kostet mehr (Gold ×2,5 statt ×2,2, übrige Vorräte ×3,3 statt ×3). Sonst wäre die Zuflucht vor dem Finale fertig. Bereits Gebautes bleibt. Für die unveröffentlichten Etappen gibt es eine neue Erfahrungskurve 4: bis Level 27 wie bisher, danach steiler, damit Level 30 erst dort fällt. Im veröffentlichten Spiel gilt weiter Kurve 2.
- Das Beutemodell der Tests rechnete noch mit der Erfahrung der alten, längeren Karten und kam auf Level 30. Es ist an 1.176 gewonnenen Läufen neu geeicht und endet jetzt wie die Laufbahnen auf 27 bis 28 (`tests/meta.passage.ts`).

## Laufende Spielstände
- Eine angefangene Etappe behält die Zahl, mit der sie begonnen hat (`ChapterSave.need`, neu). Ältere Stände mit mindestens einem erledigten Auftrag behalten vier; was schon ansteht, bleibt dran.
- Geschaffte Kapitel, offene Bosse und Zähler bleiben, wie sie sind.
- Stände aus früheren Fassungen merkten sich nur 24 Läufe je Kapitel. Ist ein Verlauf nicht vollständig, kommt aus diesem Kapitel nichts später wieder, damit niemand etwas doppelt sieht.

## Die 28 neuen Aufträge
### Valtheris
- `valtheris_theatre`: Ein toter Schauspieler lässt keinen Zuschauer hinaus, bis der Vorhang mitten im Kampf fällt.
- `valtheris_printers`: Ysolde sucht im Druckerviertel Buchstaben aus Blei für ihr Buch.
- `valtheris_wine`: Drei Fässer aus dem Königlichen Weinkeller sollen auf Corvins Karren.
- `valtheris_gate`: Vierzig Leute warten vor dem klemmenden Stadttor und müssen hindurch.
- `valtheris_aqueduct`: Drei Risse zerfressen das Aquädukt, und jeder geschlossene weckt einen Wasserspeier.
- `valtheris_toys`: Elf Kinder streiten um ein Holzpferd, also holt ihr bei den Spielzeugmachern mehr.
- `valtheris_court`: Ein toter Richter verurteilt Seelen, bis seine drei Schuldbücher zerstört sind.
### Versunkenes Heiligtum
- `sanctum_wedding`: Ein Brautpaar und sein Trauzeuge sitzen im Kapellengarten in Käfigen.
- `sanctum_organ`: Eine Wasserorgel heult jede Nacht, darum müssen ihre drei Blasebälge weg.
- `sanctum_blankets`: In der alten Pilgerherberge liegen trockene Decken für die Neuen im Hof.
- `sanctum_wells`: Corvin will die Münzen in drei Wunschbrunnen selbst zählen.
- `sanctum_cook`: Ein toter Koch lockt Reisende mit Brotduft in seine Küche.
- `sanctum_salt`: Für den Winter kocht ihr in den Salzgärten Salz und haltet das Feuer an.
- `sanctum_stars`: Drei Risse verschlucken die Sterne eines gemalten Himmels.
### Aschelande
- `ash_bandages`: Talla hat die letzten Verbände verbraucht, und im alten Lazarett liegen noch welche.
- `ash_jester`: Der tote Hofnarr von Karhaz lässt niemanden aus seinem Felsentheater.
- `ash_cellar`: Maera braucht starken Wein, um Wunden auszuwaschen.
- `ash_treasure`: Corvin folgt einer gekauften Schatzkarte in den verbrannten Irrgarten.
- `ash_telescope`: Dem großen Fernrohr fehlen zwei Linsen, und Ysolde will die Zitadelle zeichnen.
- `ash_salt`: Drei Salzsieder sitzen am Salzsee in Käfigen.
- `ash_bricks`: Karhaz’ Tote brennen Ziegel für eine Mauer quer über euren Weg.
### Zitadelle
- `cit_blankets`: In den Schlafsälen der Wache liegen genug Decken für alle Geretteten.
- `cit_bread`: Im großen Backofen der Schlossküche backt ihr vierzig Brote für den Hof.
- `cit_treasure`: Corvin bringt den Leuten im Tal zweihundert gestohlene Eheringe zurück, und zwar umsonst.
- `cit_bride`: Die Seele einer Braut sucht seit hundert Jahren ihren Bräutigam im Irrgarten.
- `cit_telescope`: Ysolde will den Sonnenaufgang durch ein Fernrohr sehen, das in drei Kisten zerlegt ist.
- `cit_novices`: Drei junge Akolythen wollen nicht mehr um die Nacht beten und sitzen im Eiskeller.
- `cit_puppets`: Ein Puppenspieler baut alle nach, und die falsche Talla stand schon vor dem Tor.

## Vier weitere aus dieser Session
Mensch-Minuten im Mittel aus vier Läufen, je Klasse einer, mit erspielter Ausrüstung; alle 16 gewonnen, ohne Sturz.

| Auftrag | Ort, Art | Worum es geht | Höhepunkt | Minuten |
|---|---|---|---|---|
| `valtheris_soap` Seife für alle | Königliches Badehaus, Bergung | Im Hof gibt es kein Stück Seife mehr, und Talla riecht das | Der Hof schäumt, die Angreifer rutschen aus | 9,6 |
| `sanctum_seamarks` Drei Feuer für die Boote | Alte Einfahrt, Geleit | Die Seele eines Lotsen zündet drei Leuchtfeuer wieder an | Das Licht der Feuer wandert im Kreis und blendet | 6,8 |
| `ash_caravan` Corvins Karawane | Karawanserei, Dunkle Stunde | Die Esel wollen nicht hinein, weil dort Risse offen sind | Ein Aschesturm wirft die Gegner um | 8,5 |
| `cit_mirrors` Der Spiegelsaal | Spiegelsaal, Dunkle Stunde | Drei Risse sehen in den Spiegeln aus wie dreihundert | Das Licht springt von Spiegel zu Spiegel | 10,6 |

`ash_caravan` und `cit_mirrors` sind seitdem etwas kürzer, siehe nächster Punkt.

**Fehler dabei gefunden und behoben:** Nach dem letzten Riss einer Dunklen Stunde zeigte der Wegweiser zum ersten Portal am Start, bis zu 200 m zurück. Jetzt steht am letzten Riss ein Portal, und der Wegweiser nennt das nächste. Das gilt für alle acht Aufträge dieser Art (`tests/quests.exit.test.ts`).

## Geprüft
- Kapitelregeln, alte Stände, Grundrisse, Zielszenen, Karten auf jedem Rechner gleich (`core.exact`, `world.same`).
- `node e2e/freiraum.mjs --teile 2`: 247 Karten, 0 Fälle.
- `tests/missions.four.test.ts`: die vier weiteren Aufträge mit jeder Klasse bis zum Portal, samt Höhepunkt.
- Vier ganze Laufbahnen mit dem Schlussstand: 589 Läufe, eine Niederlage (`cit_poison`, im zweiten Versuch gewonnen).
- Kartenhelfer des Browsers: Mit den neuen Aufträgen war er über seiner Grenze von 430 kB. Auftragstexte, die der Kartenbau nie liest, fallen dort jetzt beim Bündeln weg (`tools/bau.ts`). `tests/laden.test.ts` vergleicht jede Auftragskarte aus dem gebauten Helfer mit der des Servers: bitgleich.
- Bilder hochkant (393x760, Touch) und quer (852x393): die vier weiteren Aufträge an allen Zielen, die 28 an je einem Ziel hochkant und einem quer.

## Vorschlag für die Patchnotes
- 32 neue Aufträge ab Valtheris, jeder mit eigener Karte und eigenem Höhepunkt
- Bis zum Finale warten jetzt rund 30 Stunden, und kein Auftrag wird zweimal verlangt
- Liegengebliebene Aufträge früherer Kapitel könnt ihr später nachholen
- Dunkle Stunde: Am letzten Riss öffnet sich ein Portal, kein Rückweg mehr zum Start
- Laufende Spielstände behalten ihren Fortschritt, angefangene Etappen werden nicht länger

## Offen
- Kein Mensch ist gemessen. Mit einem Drittel Unsicherheit liegt die Spanne bei etwa 20 bis 39 Stunden.
- Der Wächter braucht 33,9 Stunden, sechs mehr als der Schattenläufer. Schon vorher waren es fünf mehr.
- Einige freie Aufträge bleiben mit erspielter Ausrüstung unter dem Ziel von 6 bis 9 Minuten, am kürzesten `sanctum_shell` (4,7), `sanctum_organ`, `woods_greymaw` (je 5,4) und `valtheris_giant` (5,5). Nur `sanctum_organ` ist davon neu.
- Die vier weiteren Aufträge sind nicht zu zweit bis viert im Browser und nicht auf einem echten Telefon gespielt.
