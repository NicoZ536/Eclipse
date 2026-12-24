# Stand Session H: Kapitel Frostkrone ruht, Schlittenzug zur Übernahme

Das Kapitel ist gebaut, geprüft und mit Etappe 1 ausgeschaltet (`kapitel-frostkrone.md`). Es wartet auf den Umbau der Missionen im Grundspiel (`docs/MISSIONEN.md` auf `claude/kind-ptolemy-tos089`).

# Teil 1: Der Schlittenzug als Vorbild für den mitfahrenden Wagen (V1)

## Dateien
| Aufgabe | Datei |
|---|---|
| Ablauf: Seil, Andocken, Sturm, Umzug | `src/data/quests/sled.ts` |
| Bild: Schlitten, Ladung, Seil, weiches Gleiten | `stoveSled` in `src/render/environment/objects/kinds.ts`, Seilmodell `i_rope` in `objects/models.ts` |
| Beim Laden vorbauen, sonst ruckelt das erste Bild | Muster in `src/render/environment/interactables.ts` |
| Vorrang beim Greifen, doppeltes Tempo | `src/sim/world/interactables.ts` (`data.sled`) |
| Klang: Seil, Knarren beim Ziehen | `src/audio/quests.ts`, `src/audio/senses.ts`, Prüfliste in `tools/audio/vokabular.ts` |
| Name, Zeichen, Ablauf in einem Satz | `src/data/chapters/kinds.ts` |
| Tests | `tests/world.quests.sled.test.ts`, `tests/carry.tables.ts` (jeder neue Schlüssel in `w.mem` muss dort stehen) |

## So funktioniert es
- **Weg:** Der Schlitten sucht keinen eigenen Weg. `pull` merkt sich die Schritte des Ziehenden und zieht den Schlitten in 2,4 m Abstand darauf nach. So bleibt er nirgends hängen. Fährt der Wagen von selbst, fehlt dieser Weg: Dann braucht er die Wegsuche wie der Schützling in `escort.ts` (`nextRoom`, `walkTo`).
- **Andocken:** `arrive` hält ihn 4,6 m vor dem nächsten Ziel an, lässt das Seil los und startet den Kampf genau einmal (`fought`). Die Ziele gehen der Reihe nach (`q.marks[q.done]`).
- **Anzeige:** Alles Sichtbare steht in `data` (`heat`, `wood`, `pull`) und wird nur bei Änderung geschrieben. Sonst ginge jeder Takt übers Netz.

## Worauf man achten muss
1. **Kein fester Körper.** Schlitten und Wehen haben `roomId: -1`. Mit einer Raumnummer ließen sie sich während eines Kampfs nicht benutzen.
2. **Greifen:** Es gilt immer nur das nächste Objekt. Steht daneben etwas, das im Kampf gesperrt ist, geht am Wagen nichts. Darum hat der Schlitten Vorrang.
3. **Loslassen:** Zuschlagen und Ausweichen lösen das Seil, aber erst 0,3 s nach dem Greifen. Auch Sturz, Verbindungsabbruch und mehr als 7 m Abstand lösen es. Der Zustand `slow` muss dabei mit weg.
4. **Umzug:** `moved` meldet den Ort unter der Nummer des nächsten offenen Ziels, denn `resumeQuest` verwirft erledigte. `note` ist eine einzige kleine Zahl; der Server prüft beides. Der letzte Angriff (`finale`) zieht nie um.
5. **Verfolger** kommen nur, wenn weniger als vier Gegner in der Nähe sind. Schwache Gruppen kamen sonst nicht mehr weiter.
6. **Ladung in der Höhe:** Der Schlitten ist vergrößert, seine Fläche liegt bei 0,6 m. Kisten auf 0,5 m verschwanden im Holz.
7. **Tempo:** Allein bremst `slow` um 40 %. Läuft jemand auf 4 m mit, entfällt das.

# Teil 2: Was am Kapitel nach den neuen Regeln noch fehlt
- **Eigener Abschnitt je Auftrag:** Zurzeit teilen sich 16 Aufträge sechs Ausschnitte aus drei Grundrissen und einige Schauplätze in Wäldern und Aschelanden. Weglängen sind nicht gemessen.
- **Kein Rückweg:** Bei Befreiung, Geleit und Bergung (`frost_heralds`, `frost_guestbook`, `frost_things`, `frost_ice`) geht es noch zum Anfang zurück. Mehrere Ausschnitte haben ihr Ende nahe am Start.
- **Abläufe (`beats`):** noch keine. Halvars Siegel und der Schlittenzug haben schon einen eigenen Höhepunkt, die übrigen Aufträge brauchen einen.
- **Rückwege:** `frost_resin` spielt in den Wäldern (V3), `frost_stones` in den Aschelanden (V6). Beide stehen in `src/data/chapters/frostcrown.ts` und sind nur mit Etappe 1 sichtbar.
- **Neu messen:** Dauer, Härte und Erfahrung (`QUEST_GRIT`, `LATE_XP` in `src/data/stages.ts`), sobald sich die Länge der Kapitel im Grundspiel ändert. Auch der abgeschwächte Brückenriese ist noch ungemessen.
