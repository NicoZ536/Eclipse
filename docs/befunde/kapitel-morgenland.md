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

TABELLE

# Geprüft
GEPRUEFT

# Offen
OFFEN

# Vorschlag für die Patchnotes
- Das letzte Kapitel führt nach Osten, dorthin, wo die Sonne zuerst aufgeht.
- 16 neue Aufträge, jeder auf seiner eigenen Karte und mit eigenem Höhepunkt.
- Licht entscheidet: Im Hellen heilt ihr, und Verlorene kommen endlich zur Ruhe.
- Tragt Linns Laterne durchs dunkle Tal und holt alle ab, die noch warten!
- Besiegt Albrecht und seht euch danach mit allen Freunden den Sonnenaufgang an.
