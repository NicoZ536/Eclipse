# Kapitel Land im Morgen (Etappe 8)

**Ergebnis:** Das Land im Morgen ist ein ganzes Kapitel und der Schluss der Geschichte: fünf Abschnitte und Albrecht, 16 Aufträge, 15 Läufe bis zum Ende, rund 3,3 Stunden. Jeder Auftrag hat eine eigene Karte, eigene Abläufe an jedem Ziel und einen eigenen Höhepunkt. Alles liegt hinter dem Schalter. Kein Mensch hat es bisher gespielt.

# Worum es geht
Jede Nacht wandern Verlorene nach Osten, denn im ersten Licht erinnern sie sich und finden Ruhe. Dort hängt aber jemand alles mit Tüchern zu.

| Abschnitt | Auftrag | Was man dort tut | Belohnung |
|---|---|---|---|
| 1 Die Felder im Dunst | Wohin gehen sie alle? | an Schläfern vorbei, der Spur nach, einen Platz ganz hell machen | Tallas Sonnenhut: Licht heilt stärker |
| 2 Das Weberdorf | Zweihundertzwölf Tücher | Webstühle anhalten, Verlorene ins Licht locken, Mechthild | Mechthilds Schere: Tücher doppelt so schnell öffnen |
| 3 Der Gesindehof | Drei, die sich erinnern | Schlüsseldieb einholen, Falter aus dem Stall, Speiseaufzug hochkurbeln | Bertas Honigbrot: im Licht schneller |
| 4 Die Kapelle | Die Morgenglocke | Brücke am Glockenseil, Mostfässer, die Glocke verteidigen | Maeras Morgenlied: Verlorene schlafen früher ein |
| 5 Der Weg zum Sommerhaus | Linns Laterne geht nach Hause | Morgenzug mit Halvar, Edda und Berta, der Oberdiener | Brannocs Laterne: Schatten macht Gegner nicht mehr stärker |
| Boss | Albrecht, der Haushofmeister | alles davon noch einmal, am Ende reißen Halvar, Edda und Berta die letzten Läden auf | – |

Dazu sieben freie Aufträge im Tal, zwei Rückwege (Aschelande, Verlorene Wälder) und Maeras Wunsch.

# Licht und Morgen
- **Hell machen:** Alle Plätze im Raum müssen zugleich offen sein. Ein Tuchträger hängt sie wieder zu, ein Treffer unterbricht ihn.
- **Zur Ruhe bringen:** Wer im Schatten fällt, steht einmal wieder auf. Wer im Licht fällt, schläft ein.
- **Morgenzug:** Der Träger geht nur weiter, wenn jemand bei ihm ist. An jedem Halt wartet etwas anderes, und mit jedem, der mitgeht, wird das Licht größer.
- **Albrecht prüft genau das.** Welche Regel wo geübt wird, steht in `docs/MORGENLAND.md`.

# Fortschritt und Schluss
- **Am Start** wächst mit jedem Abschnitt ein Rastplatz, und die Sonne steht jedes Mal ein Stück höher.
- **Nach Albrecht** geht im Wintergarten die Sonne auf. Albrecht, Halvar, Edda und Berta stehen beim Gespräch sichtbar da, jeder mit eigenem Zeichen, daneben Linns Laterne.
- **Schlussfilm `m_close`** auf dem Heimweg: der Garten, dann der Hügel mit allen aus der Zuflucht und mit Jorid, Tarik, Swantje, Frauke und Greta. Dann geht die Sonne auf.
- **Danach** hat jeder im Hof noch ein Gespräch, und alles bleibt spielbar. Auf weitere Kapitel weist nichts hin.

# Entscheidungen
- **15 Läufe** (`0, 2, 2, 2, 3` freie Aufträge je Schritt) wie in Wüste und Unterstadt.
- **Härte und Erfahrung** (`QUEST_GRIT.morningland`): Gegner 1,2-faches Leben und 0,85-facher Schaden, Boss 1,3-fach, Schützlinge 1,7-fach, Rückwege 2-fach, Erfahrung 0,035.
- **Der Film kommt vor dem Feuer.** Reesa ist auf dem Hügel dabei. Am Feuer sieht man danach den letzten Sonnenaufgang, den Linn erlebt hat. Zwei Prüfungen beschreiben jetzt diesen Ablauf.
- **Der Titel lädt weniger.** Grundrisse, Ereignisse, Schlussszene und Film des Tals kommen erst mit dem Kartenbau und den Höhepunkten. Sonst wäre der Titel 5 kB über seiner Grenze.
- **Die Klänge** sind vorhandene. Die Wünsche stehen in `docs/INHALTE.md`, Abschnitt 6.

# Gemessen
Vier Helden, je Klasse einer, Level 30, mit Ausrüstung aus den Etappen davor (`tests/meta.after.ts`, gerechnete statt gespielte Läufe). Der Laufbot spielt mit der Übung eines durchschnittlichen Menschen, `tests/human.ts` rechnet auf einen Menschen um.

| Auftrag | Mittel (min) | kürzester bis längster Lauf | Siege |
|---|---:|---|---|
| Wohin gehen sie alle? | 8,3 | 7,0 bis 9,7 | 4 von 4 |
| Zweihundertzwölf Tücher | 9,7 | 8,7 bis 12,4 | 4 von 4 |
| Drei, die sich erinnern | 10,6 | 8,7 bis 13,6 | 3 von 4 |
| Die Morgenglocke | 9,9 | 8,6 bis 11,4 | 4 von 4 |
| Linns Laterne geht nach Hause | 11,2 | 10,4 bis 12,9 | 4 von 4 |
| Albrecht, der Haushofmeister | 8,0 | 6,8 bis 8,5 | 4 von 4 |
| Die Vogelscheuche läuft weg | 9,4 | 7,0 bis 10,7 | 4 von 4 |
| Äpfel für alle | 9,9 | 8,0 bis 11,0 | 4 von 4 |
| Wer läutet da die ganze Nacht? | 8,0 | 6,8 bis 8,5 | 4 von 4 |
| Ein Feuer auf dem Hügel | 10,9 | 8,5 bis 14,2 | 4 von 4 |
| Drei Stellen ohne Morgen | 9,6 | 5,3 bis 12,7 | 4 von 4 |
| Die Namen auf den Steinen | 9,3 | 8,3 bis 10,5 | 4 von 4 |
| Drei, die nicht schlafen können | 9,8 | 8,4 bis 12,7 | 4 von 4 |
| Maera schläft aus | 7,3 | 6,8 bis 7,9 | 4 von 4 |
| Das Glas für Linns Zimmer | 7,8 | 6,8 bis 8,6 | 4 von 4 |
| Rosen für den Garten | 6,5 | 6,0 bis 7,2 | 4 von 4 |

- **Kapitel:** 3,3 Stunden, davon 2,3 in Aufträgen und 4 Minuten Zuflucht je Lauf.
- **Niederlagen:** 1 von 64 Läufen, 3 Stürze.
- **Zeichenkosten** im Spiel bei mittlerer Qualität, zu viert, hoch und quer (Laterne, Webstühle, Feuer): höchstens 111 Zeichenaufrufe und 195.000 Dreiecke. Erlaubt sind 150 und 250.000. Der Schlussfilm braucht im Hochformat höchstens 52 Aufrufe und 131.000 Dreiecke.
- **Titel:** 1.496 kB mit allen Etappen, erlaubt sind 1.500.

Nachmessen: `KIT=<pfad>/stand QUEST=morning_trail,… SEEDS=1,2,3,4 VITE_ETAPPEN=8 npx vite-node tests/missions.play.ts`.

# Geprüft
- **Im Browser allein:** das ganze Kapitel zweimal vom Portal bis Albrecht, hoch (393x852) mit Wächter und einer Niederlage, quer (852x393) mit Arkanistin ohne. Zwischendurch und mitten im Lauf neu geladen, nichts ging verloren. Danach wurden noch Texte, die Zeile im Morgenzug und das Licht der Schlussszene geändert; Schlussszene, Film und Heimkehr liefen danach noch einmal hoch durch.
- **Gemeinsam** über den echten Dienst (`e2e/kapitel-gemeinsam.mjs`): „Linns Laterne geht nach Hause“, „Drei, die nicht schlafen können“ und Albrecht, je mit Dazukommen samt Neuladen, mit Weggang eines Mitspielers und zu viert mit Leitungsabriss. Den Umzug zu einem neuen Gastgeber prüft `tests/world.quests.dawn.test.ts`.
- **Bilder:** alle Räume der 16 Aufträge quer, alle Höhepunkte, Boss und Schlussszene hoch und quer, der Film hoch und quer. `texte.txt` des hohen Durchlaufs gelesen, danach mehrere Stellen umgeschrieben.
- **Nichts steckt ineinander:** alle Auftragskarten am gezeichneten Modell. 35 Karten des Tals sind in Node und im Browser Bit für Bit gleich.
- **Schalter:** Bei Etappe 5 sind 468 Karten, acht Aufträge und alle 16 Jagdläufe gleich wie auf der Grundlage. `e2e/etappen.mjs --bis 5` und `--bis 7` finden nichts aus späteren Etappen.

# Offen
- **Kein Mensch hat das Kapitel gespielt**, und auf einem echten iPhone lief es nicht. Alle Minuten sind umgerechnete Botzeiten.
- **Einzelne lange Läufe:** Der Wächter braucht beim Feuer auf dem Hügel und bei den drei Eingesperrten bis zu 14 Minuten. Im Mittel bleiben alle Aufträge unter 12.
- **Das Titelpaket ist fast voll:** 4 kB sind frei. Kommt das Nebelmeer dazu, muss dort ebenfalls etwas ausgelagert werden. So geht es: Ereignisse, Grundrisse und Film aus dem Hauptbündel nehmen, wie hier in `src/data/quests/late.ts` und `moments/morningland.ts`.
- **Nebelmeer:** Das Kapitel von Etappe 6 lag nicht vor. Swantje steht trotzdem im Schlussfilm; ob ihr Satz passt, gehört nach dem Zusammenführen angesehen.
- **Selten ein bekannter Auftrag zur Wahl:** In 3 von 200 gerechneten Kapiteln stand kurz vor Schluss ein schon gespielter Auftrag neben einem neuen.
- **Gemeinsam gespielt** wurden im Browser nur die drei genannten Aufträge. Die Schlussszene gibt es noch nicht als Bild von zwei Geräten; dass alle Mitspieler die vier sehen, prüft `tests/stages.morningend.test.ts`.
- **Eigene Klänge fehlen.** Vorerst klingt Verwandtes.

# Vorschlag für die Patchnotes
- Das letzte Kapitel führt nach Osten, dorthin, wo die Sonne zuerst aufgeht.
- 16 neue Aufträge, jeder auf seiner eigenen Karte und mit eigenem Höhepunkt.
- Licht entscheidet: Im Hellen heilt ihr, und Verlorene kommen endlich zur Ruhe.
- Tragt Linns Laterne durchs dunkle Tal und holt alle ab, die noch warten!
- Besiegt Albrecht und seht euch danach mit allen Freunden den Sonnenaufgang an.
