# Missionen: Abschnitte und Abläufe

Verbindlich für alle Aufträge der fünf Kapitel und für jede spätere Etappe.

## Wunsch des Auftraggebers
> „ganz oft sind objekte ineinander. ich finde generell die idee gut mit den voraufträgen aber die missionen sind halt nicht wirklich gut gestaltet zum beispiel die kisten in den karren da muss man dann zum teil über die ganze map dreimal rennen nur um eine kiste zu holen quasi einfach ein lauf simulator und bei den anderen missionen genauso gestalte die besser und die maps sollten immer für jeden auftrag/mission anders sein (quasi ein anderer abschnitt vom aktuellen gebiet).“

## Ausgangslage, gemessen an Fassung 43
| | Weg im Mittel | längster Weg |
|---|---|---|
| Bergung | 611 m | 1.011 m |
| Siegel, Befreiung, Geleit | 420 m | 654 m |
| Spuren, Jagd, Feuer halten | 290 m | 558 m |

Alle 117 Aufträge liefen auf Ausschnitten von drei Grundrissen je Gebiet, und jede Auftragsart macht an allen drei Zielen dasselbe.

## Regeln
1. **Ein Auftrag, ein Abschnitt.** Jeder Auftrag hat seinen eigenen Grundriss in `src/sim/world/gen/sections/<gebiet>.ts`, Kennung `q_<auftrag>`. Kein Grundriss wird geteilt oder nur gespiegelt wiederverwendet. Ort, Umriss, Wahrzeichen und Aufbau unterscheiden sich auf den ersten Blick. Der Startwert verändert danach nur noch Kleinigkeiten.
2. **Der Weg geht nach vorn.** Start, Ziele, Ende liegen hintereinander. Kein Stück Hauptweg wird zweimal gelaufen. Der Auftrag endet am letzten Raum, dort geht das Portal auf.
3. **Kurz und dicht.** Weg vom Start über alle Ziele bis zum Ende: freie Aufträge 120–240 m, Geschichte 160–320 m, Boss 120–260 m. Höchstens 40 m ohne Kampf, Fund oder Ereignis. Karte etwa 90–170 m je Seite, 5–9 Räume.
4. **Tragen heißt höchstens 25 m.** Der Wagen fährt mit und wartet dort, wo die nächste Last liegt.
5. **An jedem Ziel passiert etwas anderes.** Je Auftrag mindestens zwei, in der Geschichte drei verschiedene Abläufe (`beats`). Zwei Aufträge derselben Art im selben Kapitel haben nie dieselbe Folge.
6. **Eigener Höhepunkt.** Jeder Auftrag hat einen Moment, den es nur dort gibt und der zum Text passt. Er steht als eine Zeile in der Liste am Ende dieses Dokuments.
7. **Nichts steckt ineinander.** Requisiten, Kisten, Mauern, Bäume, Ziele und Gegner überschneiden sich nicht. Ausnahmen (Bewuchs an Mauern, Kistenstapel, Kabel) stehen ausdrücklich in der Prüfung.
8. **Spielzeit bleibt.** Was an Laufweg wegfällt, wird Kampf und Ablauf: freie Aufträge 6–9 Minuten, Geschichte 8–12 Minuten. Bis zum Durchspielen bleiben es 24–30 Stunden.
9. **Geschichte.** Texte passen zu dem, was man tut. Kurze Sätze nach `SCHREIBSTIL.md`. Bestehende Auftragskennungen bleiben.
10. **Koop und Speicherstände.** Alles läuft allein mit Begleiter und bis zu viert, mit Dazukommen und Umzug auf den Server (`note`, `moved`, `resume`). Alte Kennungen in `sites.ts` bleiben für gespeicherte Läufe gültig.

## Abläufe (`BeatId`)
| Kennung | Was geschieht |
|---|---|
| `guard` | Kampf um das Ziel, wie bisher |
| `sleepers` | Die Wächter schlafen. Wer langsam geht und nicht zuschlägt, kommt vorbei; Lärm weckt sie |
| `runner` | Ein Gegner schnappt sich das Ziel und rennt voraus. Holt ihn ein, bevor er Verstärkung erreicht |
| `winch` | Eine Kurbel hebt Tor, Käfig oder Last. Sie läuft nur, solange jemand dreht oder sie frei steht, und es kommen Angreifer |
| `clues` | Mehrere gleiche Dinge, nur eines ist echt. Sichtbare Hinweise verraten es, falsche rufen Gegner |
| `levers` | Zwei bis drei Schalter in erkennbarer Reihenfolge, während Gegner stören |
| `falling` | Ein Stück Weg unter Beschuss, Steinschlag oder Glut im Takt |
| `nest` | Drei Brutstellen rufen immer neue Gegner, bis alle zerschlagen sind |
| `ally` | Jemand kämpft dort schon. Wird er gerettet, kämpft er bis zum Ende mit |
| `duel` | Ein benannter starker Gegner mit einer Eigenheit, die man vorher sieht |
| `lure` | Fässer, Fallen oder Abhänge: Gegner hineinlocken lohnt sich mehr als Zuschlagen |
| `bridge` | Etwas öffnet den Weg nach vorn: Brücke fällt, Mauer bricht, Floß legt ab |

Gebiete dürfen höchstens zwei eigene Abläufe ergänzen (neue `BeatId`, additiv).

## Auftragsarten
- **Bergung:** Der Wagen fährt auf dem Hauptweg mit. An jedem Halt liegt eine Last in der Nähe und jede ist anders zu holen. Nach dem Verladen rollt er weiter, Angreifer kommen unterwegs. Am Ende verteidigt man ihn.
- **Geleit:** Der Schützling geht voraus und kommentiert den Weg. Kein Rückweg.
- **Befreiung:** Befreite helfen beim Kämpfen oder laufen selbst zum Ausgang, der vorn liegt.
- **Siegel:** Jedes Siegel hat einen eigenen Schutz. Danach Flucht nach vorn.
- **Jagd:** Die Beute flieht den Weg entlang. Jede Begegnung nutzt das Gelände anders.
- **Spuren:** Die Spur ist am Boden zu sehen und führt weiter; an jeder Stelle geschieht etwas anderes.
- **Feuer halten:** Vorrat höchstens 20 m entfernt, Angriffe aus wechselnden Richtungen.
- **Dunkle Stunde:** enger Rundweg; weitergehen oder heimkehren bleibt die Wahl.

## Schnittstelle
- `section(gebiet, 'q_<auftrag>', { place, w, h, nodes, links, start, marks, end })` aus `gen/sections/kit.ts`, Zeichen wie in `layouts.ts` (`-` Hauptweg, `~` Nebenweg, `?` Geheimgang).
- Im Auftrag: `sites: ['q_<auftrag>']`, `beats: ['sleepers', 'winch', 'duel']`, dazu `rooms` für eigene Raumbausteine.
- Die Abläufe selbst liegen in `src/data/quests/beats/`, angemeldet in `src/sim/world/quests/beats.ts`. Fehlt einer noch, gilt `guard`.

## Zuständigkeiten
| Paket | Zweig | Dateien |
|---|---|---|
| V1 Kern Bewegung | `claude/eclipse-v1-wagen` | `data/quests/{salvage,escort,free,hold}`, Ende vorn, Schauplatzwahl in `meta/chapters.ts`, Auftragskarte |
| V2 Kern Abläufe | `claude/eclipse-v2-ablaeufe` | `sim/world/quests/beats.ts`, `data/quests/beats/**`, `data/quests/{traces,hunt,seals,dark}` |
| V3 Wälder | `claude/eclipse-v3-waelder` | `sections/woods.ts`, Raumbausteine und Texte aller Aufträge, die in den Wäldern spielen |
| V4 Valtheris | `claude/eclipse-v4-valtheris` | wie V3 für Valtheris |
| V5 Heiligtum | `claude/eclipse-v5-heiligtum` | wie V3 für das Versunkene Heiligtum |
| V6 Aschelande | `claude/eclipse-v6-aschelande` | wie V3 für die Aschelande |
| V7 Zitadelle | `claude/eclipse-v7-zitadelle` | wie V3 für die Zitadelle |
| V8 Nichts ineinander | `claude/eclipse-v8-freiraum` | `gen/{canvas,stage,populate,validate}.ts`, Prüfung über alle Karten |
| V9 Prüfung | `claude/eclipse-v9-pruefung` | `tests/missions.*`, Bots, Spielzeit, Durchspielen als Neuling und zu zweit |

Rückwege (`back.ts`) gehören dem Gebiet, in dem sie **spielen**; dort nur die eigenen Einträge ändern. Die Liste unten ergänzt jedes Gebiet nur in seinem Abschnitt.

## Aufträge und ihr eigener Höhepunkt
### Wälder
### Valtheris
### Versunkenes Heiligtum
### Aschelande
### Zitadelle
- `cit_gate`: Mit jeder zweiten Welle geht das große Tor weiter auf, und Strahlen aus Sonnenlicht fegen durch den Torhof.
- `cit_diary`: Schlägt Ysolde das Dienstbuch auf, leuchtet das Sonnenmosaik unter der Kuppel, heilt die Helden und wirft die Verlorenen zurück.
- `cit_master`: Vor der gefesselten Sonne reißt der Kettenmeister an der Kette. Glieder stürzen herab, und man lockt ihn darunter.
- `cit_tower`: Stehen alle drei Winden still, rasselt die Sonnenkette durch den Schacht und wirft den ganzen Turm um.
- `cit_anchors`: Der letzte Anker reißt sich los: Auf der Flucht schlagen hinter den Helden Trümmer ein und treffen ihre Verfolger.
- `cit_heart`: An vier Stationen leuchtet je ein Splitter auf, und die beiden Sonnenhüter sprechen. Mit allen vieren betritt man das Auge.
- `cit_seeds`: Aus jedem verladenen Fass fallen Samen, die sofort aufgehen: ein grüner Fleck, in dem man sich erholt.
- `cit_iron`: Jeder Hieb versetzt die Kette in Schwingung; drei Wellen laufen durch das Glied und werfen die Gegner um.
- `cit_clocks`: Die große Uhr läuft wieder an. Bei jedem Schlag bleibt für die Gegner drei Sekunden lang die Zeit stehen.
- `cit_heralds`: Alle drei Boten rufen ihre Nachricht zugleich, so laut, dass es die Wachen umwirft.
- `cit_band`: Mit jedem Musikanten kommt ein Instrument dazu: schneller laufen, heilen, und zuletzt müssen die Verlorenen tanzen.
- `cit_beacon`: Das Tal antwortet: Mit jeder Welle geht unten ein weiteres Feuer an, und den Angreifern sinkt der Mut.
- `cit_dark`: Am letzten Riss geht alles Licht aus. Nur an drei Kerzeninseln kämpft man noch mit voller Kraft.
- `cit_crystals`: Zerspringt ein Kristall, schießt das verschluckte Licht heraus und springt von Kristall zu Kristall durch die Gegner.
- `cit_poison`: Der große Kessel kocht über: Das Gift läuft hinter den Helden her und holt ihre Verfolger ein.
- `cit_altars`: Mit jedem gefallenen Altar läutet die Kapellenglocke von selbst, und die Akolythen bringen kein Wort mehr heraus.
- `cit_knight`: Auf der Tribüne sitzen Verlorene. Sie jubeln, wenn der Ritter verliert, und werfen Seelenlichter in die Bahn.
- `cit_preacher`: Der Nachtprediger redet so lange, dass seine eigenen Zuhörer mitten im Kampf einschlafen.
- `cit_prowler`: In seinem Versteck brennen Corvins gestohlene Laternen. In ihrem Licht findet der Schleicher keinen Schatten mehr.
- `cit_lanterns`: Brennt eine Laterne, läuft das Licht von selbst den Gang entlang bis zum nächsten Ziel, eine Laterne nach der anderen.

## Anleitung: Abläufe einsetzen
Im Auftrag (`data/chapters/<gebiet>.ts`) stehen `beats` und, nur wo nötig, `acts` in derselben Reihenfolge wie die Ziele:
```ts
beats: ['sleepers', 'winch', 'duel'],
acts: [null, { look: 'cage', line: 'Zieht den Käfig hoch' }, { name: 'Der Torwart', foe: 'cursed_knight' }],
```
- `acts` ist freiwillig (`BeatOpts` in `data/chapters/types.ts`). Ohne Angaben gelten die Vorgaben des Gebiets in `data/quests/beats/looks.ts`.
- Der Ablauf stellt seine Dinge selbst in den Zielraum und hält sie frei. Der Raumbaustein braucht nur Platz: 10 bis 14 m Radius, in der Mitte und an den Seiten höchstens lockere Requisiten.
- Fehlt ein Ablauf noch oder ist er unbekannt, gilt `guard`: Die Auftragsart besetzt den Raum wie gewohnt. Ihr könnt also jetzt schon alle Kennungen eintragen.
- Ausprobieren ohne Auftragstext: `QuestSpec.beats` (siehe `tests/quests.beats.test.ts`) geht den Angaben im Text vor.

### Eigener Ablauf eines Gebiets
1. Kennung an `BeatId` in `data/chapters/types.ts` anhängen, Datei `data/quests/beats/<kennung>.ts` anlegen und in `data/quests/beats/index.ts` importieren.
2. `addBeat('<kennung>', { place, start, update, … })`, alle Felder erklärt in `sim/world/quests/beats.ts`. Dinge mit `beatThing` und `spots` aufstellen (`beatmap.ts`); sie haben die Art `beat` und gehören mit `data.beat` und `data.role` zu ihrem Ziel.
3. Das Ziel bleibt gesperrt, bis der Ablauf `endBeat` ruft oder `open` wahr liefert. Danach macht die Auftragsart weiter; Siegel brechen von selbst, Begleitete werden mit ihrer Arbeit fertig.
4. Jagd: `beat.quarry` ist die Beute. Dann keine eigenen Wellen, nur das Gelände gestalten.
5. Umzug: Nur `beat.step` (0 bis 90) zieht mit, alles in `beat.mem` beginnt neu.
