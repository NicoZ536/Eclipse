# Beute: Bestand und Messungen

## Bestand jetzt

| | vorher | jetzt |
|---|---|---|
| Waffen | 36 | 156, dreizehn je Waffenart |
| Nebenhände | 24 | 104, sechsundzwanzig je Klasse |
| Rüstung | 45 | 205, zweiunddreißig neue Familien zu fünf Teilen |
| Schmuck | 18 | 82 |
| Einzelstücke | 21 | 84, davon 10 mythisch |
| Set-Teile | 12 | 48 in zwölf Sets |
| **Zusammen** | **156** | **679** |

Davon gehören 41 zur Frostkrone (12 Waffen, 8 Nebenhände, 10 Rüstungsteile, 4 Schmuckstücke, 3 Einzelstücke, 4 Set-Teile) und 8 Einzelstücke zu den vereisten Türen.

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

Echte Aufträge, Würfe, Preise und Spielstand-Aktionen, je 32 Laufbahnen (acht je Klasse, rund 90 Läufe). Gemessen ist der Umfang der Läufe (258 Bot-Läufe); der Ausgang ist ein Modell, die Stunden sind geschätzt. Freude heißt: Fund angelegt, Einzelstück oder Set-Teil gefunden, gekauft oder geschmiedet.

| | vorher | jetzt |
|---|---|---|
| erstes Einzelstück | Lauf 27, etwa 9,4 Std. | Lauf 11, etwa 4,1 Std. (Hirsch) |
| Läufe mit Beutefreude | 62 % | 72 % |
| längste Pause: Mitte / schlechtestes Zehntel | 5 / 8 Läufe | 3 / 5 Läufe |
| Sitzungen zu drei Läufen ohne Beutefreude | 8,5 % | 3 % |
| Einzelstücke und Set-Teile | 14 | 26 |
| halbes Set (zwei Teile) | 11 von 32, Lauf 62 | alle, Lauf 40 |
| ganzes Set | 0 von 32 | 9 von 32 |
| Splitter / Gold ungenutzt am Ende | 604 / 6.900 | 282 / 2.600 |
| Gebäude auf Stufe III am Ende | 0,2 | 0,6 |
| noch offen am Ende | 215.000 Gold | 173.000 Gold, 23.000 Essenz |

Je Lauf kommen rund 10 Funde: Ohne Aufräumen ist das Gepäck (120) nach 11 Läufen voll, mit Zerlegen bleiben höchstens 86 Stücke. Die Stärke der Helden steigt durch die Änderungen um 1 bis 5 %.

**Bleibt dünn:** Funde, die den Helden um mindestens 3 % verbessern, kommen im Wald in jedem zweiten Lauf (56 %), in der Zitadelle nur in jedem achten (13 %, vorher 12 %). Die Freude tragen dort Einzelstücke, Set-Teile und die Schmiede. Rund 4.600 Rohstoffe der Gebiete bleiben ungenutzt.

**Stellschrauben:** `src/data/pace.ts` (`quest`: Pechschutz 30/60 und Legendäres zum Abschluss jedes Kapitels, nur in Aufträgen; dazu Gebäude III 2,2- statt 4-fach und Herstellen mit weniger Essenz, mehr Splittern), `AIM_EPIC` in `src/sim/loot.ts` (die Truhe am Ziel bringt etwas für den schwächsten Platz, ab Gebietslevel 8 mindestens episch), `BEGUN_PULL` in `src/data/items/generate.ts` (begonnene Sets fallen bevorzugt). Ohne `CHAPTERS_LIVE` gilt nichts davon. Nachrechnen: `PASSAGE=1 npx vitest run tests/meta.passage.test.ts`.

## Zusagen

- Alte Spielstände laden unverändert. Kein altes Stück ändert Kennung, Name oder Werte (Fingerabdruck im Test).
- `src/sim` bleibt deterministisch. `look.gear` ist freiwillig; fehlt es, sieht die Figur aus wie bisher.
- **Leistung:** Die Dreieckszahlen der Stufen gelten weiter. Bodenmodelle entstehen in Schritten von 2 ms, bis dahin liegt das Artmodell; Zeichen entstehen bei Bedarf. Der Arbeiter für die Landschaft lädt die Baupläne nicht.
- Im freien Spiel bleiben Menge der Funde, Preise, Glück und Zahl der Prägungen, wie sie sind.

**Winterfunde** (11 Einzelstücke, 1 Set, je Klasse gegen zwei Bosse mit je 8 Kämpfen und 4 Läufe): gegen Bosse zwischen −4 und +15 %, am stärksten Schürze mit Kelle und Klöppel, am schwächsten der Kerzenlöscher, der schützt statt schadet. Kein Ausreißer, nichts geändert. Die Läufe streuen bei so wenigen Durchgängen zu stark für eine Aussage je Stück.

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

