# Vereiste Türen – Arbeitsblatt für Etappe 2

Verbindlich für alle, die an E2 bauen. Geschichte: `INHALTE.md`, Abschnitt 3, E2. Texte: `SCHREIBSTIL.md`; Veyra heißt „Reesa“. Stil: `GRAFIKSTIL.md`, je Gebiet
dessen Farbwelt, dazu überall Eis jenes Winters. Keine Umfärbungen, keine Platzhalter, kein Rot außer an Angriffen.

## Aufbau
- Tür `ice_door` am Raumrand eines alten Gebiets (`data.door`), dahinter ein Ort als eigener Kartenstreifen (`sim/world/gen/annex`), Raum mit Tag `annex` und `door:<id>`.
- `sim/world/doors/index.ts` führt die Gruppe hinein, startet den Wärter, meldet den Sieg und führt sie hinaus. `DOORS` (`data/doors`) nennt Name, Grund, Regel, Schlafende.
- Die Regel meldet `rule(id, { enter, tick, calm })` an (`doors/rules.ts`). Sie gilt für Helden **und** Wärter: Wer sie versteht, macht sie zur Waffe.
- Wärter sind Zwischenbosse über `defineBoss`; Arena ist `actor.mem.den` (`arenaOf`). Zwei Phasen (`boss.phases = [0.5]`), Kampf allein rund 60 bis 100 s. Vorbild: Halvar
  (`data/bosses/snow_warden.ts`, `sim/ai/bosses/snow_warden.ts`). Zeilen stehen in `data/story/doorLines.ts`.
- Alles, was die Darstellung sehen muss, läuft über Zonen, Objekte, Zustände oder Ereignisse; `mem` wird nicht übertragen. Bodenbewegung meldet die Regel als Zone.
- Schalter der Etappe: `ON.doors` in `data/stages.ts`, zum Entwickeln `VITE_ETAPPEN=alle`.
- **Mit Kapiteln** (so spielt es jeder) führen Aufträge zu den Türen: `data/chapters/doors.ts`, Auftragsart `data/quests/door.ts`, Bericht `befunde/kapitel-tueren.md`. Der Auftrag endet hinter der Tür, das Portal steht im Raum.
- **Freie Expeditionen** zeigen über `MapSpec.door` (`meta/doors.ts`) eine Tür des Gebiets. Solange dort noch jemand schläft, ist sie nur zum Ansehen (`shut`) und verweist auf Gunnars Buch. Sind alle Türen des Gebiets offen, steht nachts der Wärter wieder da, der Ort ist sonst leer (`empty`).
- **Vor der Frostkrone** steht auf jeder zweiten Auftragskarte eine Tür zum Ansehen (`data.shut`), ohne Ort dahinter. Beim ersten Mal macht der Begleiter darauf aufmerksam (`DOOR_SIGHT`). Karte und Portal zeigen sie an.
- **Belohnungen** der Geretteten stehen in `sim/world/doors/perks.ts`; sie gelten nur auf Türen-Aufträgen und nur für den, der sie hat.
- Ulf im Jägerhaus ist der Schluss des Kapitels und hält dort 45 % mehr aus (`DOOR.last`).
- Nach „Mit Linns Laterne auftauen“ sieht man 1,8 s lang das Eis schmelzen (`THAW`), dann geht es hinein. Figur und Klänge des Wärters laden schon beim Näherkommen (`doors/ahead.ts`).
- Wärter sind zwei Level über dem Mittel der Helden (`DOOR.above`), nie unter dem Gebiet.

- Feste Punkte (Hebel, Matten, Podeste, Lampen …) stehen in `data/doors/layout.ts`; Regel und Einrichtung lesen dieselbe Tabelle.

## Die acht Orte
| Ort (Gebiet) | Raum | Regel | Wärter: Gestalt und Kampf |
|---|---|---|---|
| `mill` Mühle (Wälder) | runder Holzboden r 14, in der Mitte die Mühlsteine, Zahnräder an der Wand, Mehlsäcke, vereistes Wasserrad im Fenster | Zone `mill_floor`: Der Boden dreht sich, langsam, dann schneller, wechselt die Richtung mit Ankündigung. Er trägt alle mit. Zwei Hebel bremsen ihn 6 s | **`mill_warden` Gunnar, der Eintreiber** (scale 1.8): dick, Dienstpanzer unter Mehlstaub, Beutel mit eingetriebenem Geld am Gürtel, schwingt einen Mühlstein an der Kette. Sein Stein bleibt nach dem Wurf liegen und dreht sich mit; trifft er ihn selbst, taumelt er |
| `lodge` Jägerhaus (Wälder) | Blockhaus r 14, Felle, Geweihe, Kamin aus, Jagdgerät | `trap` am Boden: Bärenfallen, sichtbar gespannt. Wer hineintritt, sitzt 1,5 s fest (Wärter 3 s und verwundbar). Schwere Schläge lösen sie aus | **`lodge_warden` Ulf, der Fallensteller** (scale 1.7): hager, Mantel aus Fellen, Rucksack voll Fallen, lange Fangstange mit Schlinge. Wirft Fallen, zieht mit der Schlinge heran, springt zurück |
| `archive` Archiv (Valtheris) | Bibliothek r 14, hohe Regale im Kreis, Pulte, vereiste Bücher | Dunkel. 5 Lampen (`firebowl` mit `data.lamp`, Licht 5 m, brennen 14 s). Außerhalb des Lichts ist der Wärter unsichtbar und nicht zu treffen, seine Angriffe bleiben angekündigt | **`archive_warden` Sigmar, der Verdunkler** (scale 1.8): schmal, schwarzer Umhang, Kopf unter einem Kerzenlöscher aus Eisen, langer Löschstab. Löscht Lampen, gleitet, kommt aus dem Dunkel |
| `belfry` Glockenturm (Valtheris) | runder Turm r 13, Glockenstuhl oben, Seile, Steinboden | Alle 14 s schlägt die Glocke (Ankündigung 2,5 s als Zone `bell_toll`): Wer nicht auf einer Strohmatte (`straw_mat`, 4 Stück, r 1,8) steht, erstarrt 1,6 s. Der Wärter auch, wenn man ihn von seiner Matte lockt | **`belfry_warden` Torge, der Turmwächter** (scale 1.9): breit, Panzer der Stadtwache, Wachs in den Ohren, schlägt mit dem Klöppel einer Glocke. Phase 2: schlägt die Glocke selbst |
| `bath` Badehaus (Heiligtum) | gekacheltes Becken r 15, vier Podeste, Rohre, abgebauter Ofen | Zone `ice_flood`: Wasser steigt (Ankündigung 3 s), bleibt 8 s, fällt. Darin friert man und wird langsam; auf den Podesten (r 2) nicht. Der Wärter rutscht bei Ebbe auf dem Eis | **`bath_warden` Wiebke, die Badewächterin** (scale 1.8): kräftig, Lederschürze, hochgesteckte Haare voll Eiszapfen, Schöpfkelle so groß wie ein Ruder und ein Eimer. Schüttet Wellen, schlägt Podeste vorübergehend vereist |
| `boathouse` Bootshaus (Heiligtum) | Eisfläche r 15, zerschlagene Boote, Stege am Rand, Netze | Zone `ice_hole`: Schwere Schläge brechen Löcher (r 1,6, 12 s). Wer hineingerät, verliert Leben und steht am Rand wieder auf. Der Wärter bricht 4 s ein, wenn er in sein eigenes Loch gelockt wird | **`boat_warden` Hakon, der Harpunier** (scale 1.8): sehnig, Ölzeug, Taue über der Brust, große Harpune an der Leine. Harpune zieht Getroffene heran, Stampfen reißt Risse |
| `chainforge` Kettenschmiede (Aschelande) | Halle r 15, riesige Kettenglieder, erloschene Essen mit Eis, Laufschienen | `drop_hammer`: Fallhämmer schlagen auf 6 Feldern im Takt, immer angekündigt. Treffen sie die Wärterin, taumelt sie | **`forge_warden` Sigrun, die Aufseherin** (scale 1.8): groß, Ledermantel, eiserne Maske hochgeschoben, Peitsche aus Kettengliedern, Taktstock. Phase 2: alle Hämmer im schnellen Takt, mit fester Lücke |
| `kiln` Köhlerhütte (Aschelande) | enger Kessel r 13, Meiler in der Mitte, Holzstapel | Zone `smoke_fill`: Rauch breitet sich aus, darin Zustand Atemnot (Schaden, keine Ausdauer). Drei Blasebälge (`lever`, `data.bellows`) blasen ihn für 7 s weg. Der Wärter ist im Rauch stark, in klarer Luft verwundbar | **`kiln_warden` Egil, der Rußmann** (scale 1.8): gebeugt, schwarz von Ruß, Schnabelmaske, Rauchkessel auf dem Rücken, Schürhaken. Kippt Glut aus, zieht Rauch hinter sich her |

Schlafende stehen als `frozen_traveler` am Rand und tauen nach dem Sieg auf. Gute Lesbarkeit geht vor: Jede Gefahr hat eine klare Fläche und mindestens 0,8 s Vorlauf.
Anpassung an die Gruppe wie bei Halvar (`partyOf`, `isGroup`, `inTurn`); ein Begleiter soll die Regel nicht ständig falsch bedienen (`giveOrder`, siehe Edda).
