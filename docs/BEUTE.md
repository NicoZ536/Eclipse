# Beute: Bestand und Messungen

## Bestand jetzt

| | vorher | jetzt |
|---|---|---|
| Waffen | 36 | 188, vierzehn oder vierzehnvierzehn je Waffenart |
| Nebenhände | 24 | 116, neunundzwanzig je Klasse |
| Rüstung | 45 | 230, siebenunddreißig neue Familien zu fünf Teilen |
| Schmuck | 18 | 92 |
| Einzelstücke | 21 | 87, davon 11 mythisch |
| Set-Teile | 12 | 52 in dreizehn Sets |
| **Zusammen** | **156** | **779** |

Davon gehören 41 zur Frostkrone (12 Waffen, 8 Nebenhände, 10 Rüstungsteile, 4 Schmuckstücke, 3 Einzelstücke, 4 Set-Teile) und 8 Einzelstücke zu den vereisten Türen. Weitere 30 gehören zur Wüste am Leuchtturm (12 Waffen, 4 Nebenhände, 5 Rüstungsteile, 2 Schmuckstücke, 3 Einzelstücke, 4 Set-Teile). 29 gehören zum Nebelmeer (8 Waffen, 4 Nebenhände, 10 Rüstungsteile, 4 Schmuckstücke, 3 Einzelstücke). Weitere 41 in derselben Aufteilung gehören zum Land im Morgen; solange dessen Schalter aus ist, fallen sie nirgends (`tests/meta.morningloot.test.ts`). Mit der Unterstadt (E7) kommen 17 dazu: zehn Rüstungsteile, vier Schmuckstücke und drei Einzelstücke. Sie werden nur bei eingeschalteter Etappe angemeldet (`src/data/items/undercity.ts`) und sind in der Tabelle noch nicht mitgezählt.

Jede Grundform gibt es von gewöhnlich bis episch. Legendäres und Mythisches ist immer ein Einzelstück oder Set-Teil.

Bauweise, Fundorte und wie man ein Stück hinzufügt: `docs/BEUTE-FORMEN.md`.

## Im Kampf gemessen

84 Einzelstücke und Sets, je passender Klasse gegen zwei Bosse (je 10 Kämpfe) und auf einem ganzen Auftrag (6 Läufe), jeweils mit und ohne die Wirkung, sonst gleiche Ausrüstung: 14.040 Kämpfe und Läufe mit Bots. Zahlen sind mehr Schaden je Sekunde in Prozent, Streuung etwa ±1 bis 2 gegen Bosse, ±3 bis 7 im Auftrag. Alle Werte in `docs/BEUTE-KAMPF.md`. Angeglichen und mit 14 bis 16 Kämpfen und 8 bis 10 Läufen nachgemessen:

| Stück | Änderung | zwei Bosse, % | Auftrag, % |
|---|---|---|---|
| Nadel und Faden | 140 → 80 % | +37 → +21 | +9 → +10 |
| Haube des Richters | 24 → 18 % | +21 → +17 | +6 → +11 |
| Das letzte Glied | höchstens 5 Treffer je Sekunde zählen | +23 → +17 | +14 → +11 |
| Halbe Finsternis (Set) | 30 → 22 % | +18 → +15 | +18 → +11 |
| Gebete der Ertrunkenen (Set) | 18 → 12 % | +19 → +13 | +12 → +4 |
| Lebende Rinde | Schild 20 → 10 % | 0 → −2 | +3 → −10 |
| Fährmannsstab | 110 → 170 % | +3 → +4 | −1 → +6 |
| Brombeerpanzer | 60 → 140 % | +1 → +4 | −1 → +2 |
| Lange Schuld | 60 → 90 %, halb so viel Schuld nötig | +2 → +4 | −5 → +2 |
| Glutschurz | 350 → 500 %, unter 60 statt 40 % Leben, alle 10 statt 20 s | +1 → +1 | 0 → +5 |
| Aschekranz | 45 → 60 % | 0 → +1 | +1 → +4 |
| Kette des Fürsten | 40 → 55 % | 0 → +1 | +2 → +6 |
| Totengräberzunft (Set) | Seelen 60 → 100 % Stärke | +1 → 0 | 0 → +10 |
| Letzte Kohle | 3 → 8 % | 0 → 0 | +3 → +2 |
| Gefrorene Träne | 130 → 180 % | −1 → 0 | 0 → 0 |
| Flutkrone | 300 → 450 % | 0 → 0 | +1 → 0 |
| Grabgänger | 2 → 4 % | 0 → +1 | 0 → −2 |

- **Oben:** Kein neues Stück bringt mehr als 21 % gegen Bosse (vorher 37). Beim Arkanisten hielten viele kleine Treffer das letzte Glied dauernd am Glühen (+41 bis +46, jetzt +26 bis +28).
- **Lebende Rinde** halbierte gegen Bosse den erlittenen Schaden (Zähigkeit +114 %, jetzt +18 %).
- **Nicht messbar mit diesem Bot** sind Stücke, die Sprint, Block, Parade, Trank, Rolle im letzten Moment oder wenig Leben brauchen. Für sie gilt die Messreise (`tests/combat.journey.bench.ts`): Flutkrone +11 % Schaden, Grabgänger +14 % Zähigkeit im Messgefecht. Letzte Kohle bleibt auch dort unter 1 %.
- Unverändert, weil alter Bestand: **Königsbrecher** mit +30 % gegen Bosse.

## Über den ersten Durchgang (nur Kapiteltempo)

Echte Aufträge, Würfe, Preise und Spielstand-Aktionen, je 32 Laufbahnen (acht je Klasse, rund 90 Läufe). Gemessen ist der Umfang der Läufe (324 Bot-Läufe); Ausgang und Kaufverhalten sind ein Modell, die Stunden (30,4) sind geschätzt. „Stärker“ heißt: mindestens 3 % mehr durch neue Stücke, ob gefunden oder geschmiedet. Es zählen Schaden, sieben Zehntel der Zähigkeit und Pauschalen für Wirkungen (Einzelstück 5, mythisch 8, ganzes Set 8), nicht das Verstärken.

| | Fassung 38 | jetzt |
|---|---|---|
| Läufe, die den Helden stärker machen: Zitadelle | 17 % | 26 % |
| dasselbe: Valtheris / Heiligtum / Aschelande | 38 / 30 / 25 % | 45 / 31 / 22 % |
| Läufe mit bestem Fund ab +3 % reiner Werte, Zitadelle | 20 % | 28 % |
| Läufe mit Beutefreude, alle / Zitadelle | 71 / 65 % | 75 / 81 % |
| längste Pause ohne: Mitte / schlechtestes Zehntel | 3 / 5 Läufe | 3 / 4 Läufe |
| Einzelstücke und Set-Teile, davon Zitadelle | 26, 7 | 28, 11 |
| ganzes Set | 10 von 32 | 25 von 32 |
| Rohstoffe der Gebiete übrig | 4.700 | 2.600 |
| Gold übrig | 3.400 | 1.800 |
| Stärke am Ende: Schaden / Zähigkeit gegen das Gebiet | 3,13 / 2,82 | 3,34 / 2,89 |
| Bosskampf in der Zitadelle, gemessen mit Bots | 109 s | 103 s |
| noch offen am Ende | 181.000 Gold | 199.000 Gold, 25.000 Essenz |

Die Spalte „Fassung 38“ ist mit dem heutigen Modell neu gerechnet: Das frühere tauschte Einzelstücke zu oft gegen Episches und nannte deshalb 13 % für die Zitadelle. Davor, ohne jede Nachstellung, kam das erste Einzelstück nach Lauf 27 statt 11.

**Warum die Zitadelle leer ausging:** Vor ihr trug man schon fast überall Einzelstücke, weitere brachten nichts. Darum sind sie jetzt anders verteilt, nicht größer:

- **Gezielte Funde:** Die Truhe am Ziel bringt nur passende Eigenschaften und öfter Prägungen, auf die der Held schon baut. Einzelstücke suchen sich meist einen Platz ohne besondere Wirkung.
- **Beute der Bosse:** Am Ende jeder Etappe liegt in der Truhe auch Beute des Gebietsbosses, in der Zitadelle immer ein Einzelstück oder Set-Teil. Im Heiligtum und in den Aschelanden greift der Pechschutz dafür später.
- **Auf Bestellung** (Schmiede ab Stufe 2, Herstellen): ein bestimmtes Teil eines begonnenen Sets, das fehlt oder mindestens drei Level zurückliegt. Preis: 700 Gold plus 5 % je Level, 20 Splitter, 540 Rohstoffe aus allen bereisten Gebieten. Im Mittel 4,6 je Durchgang.

**Stellschrauben:** `src/data/pace.ts` (`quest`, `commission`, `craft`, Gebäude III), `AIM_EPIC` und `AIM_LEGEND` in `src/sim/loot.ts`, `PLAIN_SHARE` und `BEGUN_PULL` in `src/data/items/generate.ts`, `fitWeight` in `src/data/affixes.ts`. Ohne `CHAPTERS_LIVE` gilt nichts davon. Nachrechnen: `PASSAGE=1 npx vitest run tests/meta.passage.test.ts`.

## Zusagen

- Alte Spielstände laden unverändert. Kein altes Stück ändert Kennung, Name oder Werte (Fingerabdruck im Test).
- `src/sim` bleibt deterministisch. `look.gear` ist freiwillig; fehlt es, sieht die Figur aus wie bisher.
- **Leistung:** Die Dreieckszahlen der Stufen gelten weiter. Bodenmodelle entstehen in Schritten von 2 ms, bis dahin liegt das Artmodell; Zeichen entstehen bei Bedarf. Der Arbeiter für die Landschaft lädt die Baupläne nicht.
- Im freien Spiel bleiben Menge der Funde, Preise, Glück und Zahl der Prägungen, wie sie sind.

**Winterfunde** (11 Einzelstücke, 1 Set, je Klasse gegen zwei Bosse mit je 8 Kämpfen und 4 Läufe): gegen Bosse zwischen −4 und +15 %, am stärksten Schürze mit Kelle und Klöppel, am schwächsten der Kerzenlöscher, der schützt statt schadet. Kein Ausreißer, nichts geändert. Die Läufe streuen bei so wenigen Durchgängen zu stark für eine Aussage je Stück.

**Funde der Wüste** (je Klasse gegen zwei Bosse mit je 8 Kämpfen, mehr Schaden je Sekunde): Zunft der Lampenmacher (ganzes Set) +13 bis +18 %, Nesrins Linse +7 bis +17 %, Das letzte Tageslicht +7 bis +11 %, Kasimirs Kette −1 bis +11 % (gegen Gruppen mehr, dort trifft sie zwei). Gegen einen einzelnen Gegner schlägt die Kette ihn selbst, vorher brachte sie dort nichts.

## Nebelmeer

| Stück | Fundort | Wirkung | zwei Bosse, % | Auftrag, % |
|---|---|---|---|---|
| Sönkes Wurfnetz (Hände) | Gebiet | fängt alle 5 s ein Geschoss und wirft es auf den Schützen zurück | +2,8 (−0,2 bis +6,9) | −1,6 |
| Küstenfeuer (Ring) | Gebiet | zwei Signalfeuer, dazwischen ein brennendes Band | +3,8 (+2,1 bis +5,5) | −1,7 |
| Runas Segeltuchmantel (Brust, mythisch) | Runa | alle 10 s gibt die Flut einen Teil des verlorenen Lebens zurück und trifft ringsum | +6,8 (+1,1 bis +14,7) | +9,4 (0 bis +16) |

Mehr Schaden je Sekunde, je Klasse gegen zwei Bosse mit je 8 Kämpfen und 4 Aufträge, mit und ohne die Wirkung; bei so wenigen Aufträgen streuen die Werte um mehrere Prozent. Der Mantel wirkt vor allem auf die Zähigkeit (+18 % im Messgefecht, mit 35 % waren es +23 %); darum gibt er nur 25 % zurück. Ist das Nebelmeer ausgeschaltet, fällt nichts davon (`tests/stages.sea.off.test.ts`).

**Funde aus dem Land im Morgen** (3 Einzelstücke, 1 Set, gemessen wie die Winterfunde: zwei Bosse mit je 8 Kämpfen, 3 Läufe je Klasse), mehr Schaden gegen Bosse in Prozent: Mechthilds Schiffchen +5, Strohhut mit Loch −2 bis +7, Albrechts Schlüsselbund +2 bis +6 (Eddas Spieluhr im selben Lauf +4 bis +7), Der Sommergarten −1 bis +5. Der Bot läuft nicht eigens zum Apfel und achtet nicht auf den Faden, ein Mensch holt also mehr heraus. Der Sonnenfleck des Strohhuts trägt das Schlagwort `daylight` und zählt im Tal auch als Tageslicht.

## Vereiste Türen

Jeder Wärter hat ein legendäres Einzelstück für alle Klassen, dessen Wirkung an die Regel seines Ortes erinnert. Das Feld `door` in `legendaryIds.ts` nennt die Tür; `rollItem` reicht sie an `generateItem` weiter, solange die Gruppe drinnen ist. Ein legendärer Fund dort ist zu 60 % das Stück dieses Wärters (`WARDEN_SHARE`), beim Fall des Wärters ebenso wie in der Truhe danach. Wie oft Legendäres fällt, ändert sich nicht.

| Tür | Stück | Erinnert an |
|---|---|---|
| Mühle | Mahlgang (Füße) | den Boden, der alle mitträgt |
| Jägerhaus | Fangeisen (Hände) | die Bärenfallen |
| Archiv | Kerzenlöscher (Kopf) | wer im Dunkeln steht, ist nicht zu treffen |
| Glockenturm | Klöppel der Stadtglocke (Amulett) | die Glocke, die erstarren lässt |
| Badehaus | Schürze mit Kelle (Beine) | das steigende Wasser |
| Bootshaus | Harpunenspitze (Amulett) | die Leine des Harpuniers |
| Kettenschmiede | Hammertakt (Ring) | die Fallhämmer im Takt |
| Köhlerhütte | Rauchkessel (Brust) | den Rauch, in dem der Wärter stark ist |

Frostkrone und Türen haben eigene Fundorte. Sind die Etappen ausgeschaltet (`data/stages.ts`), betritt niemand diese Orte, und die Stücke tauchen nirgends auf: Händler, Schmiede und alte Gebiete würfeln nur aus ihren eigenen Fundorten (`tests/meta.arsenal.test.ts`). Eigene Fallen und Hämmer tragen eigene Flächennamen (`set_trap`, `beat_hammer`), damit die Regeln der Räume sie nicht mitzählen.

