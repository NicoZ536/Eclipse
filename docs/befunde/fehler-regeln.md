# Fehlersuche P9: Spielregeln und Geschichte

Auftrag: `fehlersuche-auftrag.md`. Diese Liste entstand aus dem Code: jeder Auftrag, jede Textdatei, jedes Regelwerk eine Zeile. Gemessen wurde mit dem Spielroboter in der Übung eines durchschnittlichen Spielers (`tests/human.ts`), Held drei Level über dem Auftrag, Grundausrüstung. Einzelne Läufe streuen stark, nur Summen zählen.

Werkzeug: `tests/regeln.lauf.ts` (jeder Auftrag, jede Klasse, zu viert; meldet Hänger, steckende Gegner, Zeit ohne Pfeil oder Zeile, wer die Helden zu Fall bringt). Bleibende Prüfungen: `tests/regeln.test.ts`.

## 1. Gefunden und behoben

| Nr. | Gegenstand | geprüft womit | Befund und Ursache | behoben in | nachgeprüft |
|---|---|---|---|---|---|
| 1 | Aufträge „Beschützt …“ | Roboter, Untätigkeit je Gegner am Ziel | **Gegner standen fast die ganze Zeit untätig neben dem Ziel** (Königstor der Zitadelle 406 von 412 s, Schaufler 108 von 121 s). Der bewachte Stein oder das Feuer verdeckte die Sichtlinie auf sich selbst, also galt das Ziel nie als sichtbar. | `src/sim/movement.ts` (`lineClear`, `onto`), `src/sim/ai/tactics.ts`, `src/sim/ai/enemies.ts` | dieselben 37 Aufträge: fast überall 0 s, höchstens 7 s; Test |
| 2 | Härte derselben Aufträge | je 26 Läufe je Klasse | Mit echten Angreifern fiel das Ziel 47- statt 11-mal in 52 Läufen. | `src/data/quests/hold.ts`: Der Ort hält das 2,5-Fache aus | 96 von 104 Siegen (vorher 48 von 52), 33 Stürze des Ziels |
| 3 | Gegner klemmt an einer Ecke | Roboter, `ash_hammer`, `valtheris_market` | Der Umweg für Klemmende startete nie, solange der Held umherlief: Jede Bewegung des Ziels setzte die Zählung zurück. Lief der Umweg, verfiel er nach 3 m Bewegung des Ziels. Neu zählt auch der eigene Platz, aber nur, wenn er gegen etwas Festes drückt. | `src/sim/ai/nav.ts` (`heading`) | Fundstelle nachgestellt, Ritter kommt heraus; Test. Härte: Wächter in 199 Läufen 162 Siege, vorher 156 |
| 3a | Große Gegner in Verteidigungswellen | Roboter, `valtheris_beacon` | Ein Koloss erschien in einer Nische, aus der nur kleinere Gegner herauskommen, und stand dort bis zum Ende. | `src/data/quests/hold.ts` (`comeFrom`): Wer nicht bis zum Ziel kommt, nimmt eine andere Seite | Test, schlägt ohne die Änderung an |
| 3b | Pfeil in `frost_shovels` | Roboter hing 25 Minuten | **Der Pfeil sprang ohne Ende vor und zurück.** Der Weg führt am Rand einer Seitenkammer entlang; dort galt man als in der Kammer, und der nächste Raum war der, aus dem man kam. | `src/sim/world/director.ts` (`keepHop`) | Roboter fertig nach 5,8 statt 25 Minuten; Messlauf meldet jetzt springende Pfeile; Test |
| 3c | Pfeil in `cellar_knocks` | Roboter hing | In der Unterstadt sind Gegner blind. Hatten die letzten den Helden nicht gehört, kamen sie nicht, und der Pfeil zeigte auf die erledigte Stelle. | `src/data/quests/traces.ts` (`unheard`): Er zeigt auf den nächsten Gegner | derselbe Lauf gewonnen; Test |
| 3d | Pfeil bei „Schickt die Loren …“ | Roboter, drei Aufträge | Solange alle Loren rollten, gab es keinen Pfeil. | `src/data/quests/beats/ore_cart.ts` | `ash_bricks` nachgespielt, keine Lücke |
| 3e | Welle 5 in `morning_bell` | Roboter hing 25 Minuten | Lag eine helle Bahn zwischen Nachtfaltern und Held, flohen sie ohne Ende davor in den Schatten, und die Welle endete nie. | `src/sim/ai/morning.ts`: Nach sieben Sekunden Flucht fliegen sie hindurch | 95 von 96 Läufen im Land im Morgen gewonnen, kein Hänger; Test |
| 3f | Riesen hinter Requisiten, `sands_trail` | Roboter | Ein Grabwächter passte zwischen Waffenständer, Feuer und Stämmen nicht heraus. Die neuen festen Dinge machen das häufiger. | `src/sim/world/rescue.ts` (`letOut`): Ist sein Ziel im selben Raum, kommt er nach vier Sekunden heraus | Fundstelle nachgespielt; Test |
| 4 | Arkanist zu schwach | siehe Abschnitt 2 | einzige Klasse ohne eigene Heilung, dazu das wenigste Leben | `src/data/pace.ts`, `src/data/classes.ts` | Abschnitt 2; Test |
| 5 | Doppelter Dank-Satz von Verbündeten | Quelltext, Roboter | Der Ablauf sagte den Satz und das Ende des Ablaufs noch einmal. | `src/data/quests/beats/ally.ts` | Test: keine Meldung zweimal im selben Takt |
| 6 | Archiv, Gegnerliste | Spielstand mit allem | Jedes der 96 Wesen lässt sich beschreiben, die Zählung stimmt. 13 offene passen genau zu den fünf Zwischengegnern und acht Türwärtern; sie erscheinen erst nach der Begegnung. Aber **Sönke, Gesche, Harm und der Schattling fehlten ganz**. | `src/ui/panels/buildings/library.ts` | jetzt 100 Wesen, alle beschreibbar; Test |
| 7 | „Kein begehbarer Weg“ im Wald, Startwert 1804785687 | Karte mit diesem Startwert, frei, früh und alle 34 Aufträge dort | 806 Ziele geprüft, alle erreichbar bis auf die Räume hinter vereisten Türen (die betritt man durch die Tür). Die Meldung stammt aus dem Browser-Roboter `e2e/solo/kit.mjs`, vermutlich als sich der Raum gerade zum Kampf schloss. Kein Fehler der Karte. | – | nicht wieder aufgetreten |

### Textfehler

| Nr. | Stelle | Befund | behoben in |
|---|---|---|---|
| 8 | Talla, erstes Gespräch; Trainingsplatz Stufe 0 | „Bei mir könnt ihr eure Klasse wechseln“: Das geht am Altar der vier Wege. | `npcs/talla.ts`, `src/meta/hub.ts` |
| 9 | Feuerschalen in Valtheris | Kundschafter hält durch, „bis es hell ist“, die Welt ist aber dunkel | `chapters/valtheris.ts` |
| 10 | Elins Hefte | Ysolde weiß nicht, welche Truhe Elins ist; im Auftrag gehören ihr alle drei | `story/chapters/sanctum.ts` |
| 11 | Maera | fragte noch nach Joren, wenn man ihn schon gefunden hatte; ihr Dank kam nur, wenn man zwischendurch oft mit ihr sprach | `npcs/maera.ts` |
| 12 | Linns Schlitten | „steht wieder auf dem Rodelhang“, bei Brannoc steht er aber neben dem Feuer | `chapters/ashlands.ts` |
| 13 | Begleiterin Magierin | nannte zwei Siegel (es sind drei) und zwei Anker, bevor jemand davon wissen kann | `story/companions.ts` |
| 14 | Jorid | Hund „weggelaufen“, später „Rurik hat ihn mitgenommen“ | `npcs/guests.ts` |
| 15 | Peer | „elf Wörter“ waren acht; bat noch um Nachricht von Enno, als er sie längst hatte | `npcs/guests.ts`, `npcs/sea.ts` |
| 16 | Bruna | angemalte Katze: In der Zuflucht gibt es nur Kuschel und Gizmo, und denen geschieht nichts | `npcs/guests.ts` |
| 17 | Händler in der Wüste | Reesa verkauft Lampen; das ist Corvin | `chapters/lightsands.ts` |
| 18 | Briefe des Urgroßvaters (vier Stellen) | „jedes Jahr, hundert Mal“: Er ist lange tot | `story/chain.ts`, `story/chapters/skychain.ts`, `chapters/skychain.ts` |
| 19 | Wenzel | „kein Aus-Knopf“ passt nicht in diese Welt | `story/chapters/undercity.ts` |
| 20 | Berta im Garten | „und wir drei auch“, gemeint sind Albrecht, Halvar und Edda | `story/morning.ts` |
| 21 | Stallknecht im Land im Morgen | hieß Jost wie der Holzfäller der Waldbriefe, jetzt Henner | `chapters/morningland.ts`, `quests/moments/morningland.ts`, `patchnotesOlder.ts` |
| 22 | Ysolde nach Albrecht | „der letzte Satz in meinem Buch“, im Schlussfilm ist es ein anderer | `npcs/morning.ts` |

### Zwei rote Tests nach der Zusammenführung

Beide scheiterten mit genau denselben Zahlen, auch wenn alle Regeländerungen zurückgenommen waren. Ausgelöst hat sie die Zusammenführung „karten-2“ (`5bdcd5a1`) mit den neuen festen Dingen, und beide Male war es die Messung, kein Fehler im Spiel. Keine Grenze wurde geändert.

- **`ai.doors.a`, Glockenturm:** Über 30 Startwerte braucht man mit der Regel 0,76 der Zeit (vorher 0,73, Grenze 0,88). Der Test mittelte nur drei Kämpfe und schwankte zwischen 0,67 und 0,96. Behoben von der Sitzung karten-2: Er mittelt acht.
- **`quests.beats.run`, Schalter in der Dunklen Stunde:** Über 16 Startwerte dauert der Ablauf so lang wie vorher. In dem einen Lauf ging der Roboter mittendrin einem Fund im Nachbarraum nach, und diese Zeit zählte mit. Behoben hier: `tests/quests.beats.play.ts` zählt nur Zeit am Ort.

## 2. Arkanist

Gemessen mit `tests/regeln.lauf.ts` bei gleichem Aufbau, vorher und nachher auf denselben Startwerten und den Karten vor der Zusammenführung.

**Ursache.** Abstand und Ausweichen sind in Ordnung: Der Arkanist erleidet in `ash_links` gemessen am eigenen Leben nur ein Drittel dessen, was der Wächter einsteckt. Er steht aber mit 19 % weniger Leben als der Seelenrufer da und ist die einzige Klasse ohne eigene Heilung (Wächter: Parade, Schattenläufer: Treffer, Seelenrufer: Geleit und Zauber). In 12 von 14 untersuchten Stürzen waren die Tränke leer und das Leben schon lange niedrig. Mehr Leben allein half kaum (4 bis 6 statt 3 von 14), erst Heilung je Treffer.

**Behebung.** Wie früher beim Schattenläufer, nur im Tempo der Kapitel: 18 statt 14 Leben je Level (so viel wie der Seelenrufer) und 4 % Heilung je Treffer. Der Text der Klasse sagt es. Schaden und andere Klassen sind unverändert, alte Spielstände bekommen es von selbst.

| Auftrag | Arkanist vorher | Arkanist nachher | Wächter | Seelenrufer |
|---|---|---|---|---|
| `ash_links` | 3/14 | **9/14** | 7/14 | 14/14 |
| `doors_chainforge` | 0/14 | **12/14** | 5/14 | 12/14 |
| `hunt_watcher` | 0/12 | **6/14** | 10/14 | 14/14 |
| `hunt_twins` | 0/14 | **6/14** | 11/14 | 13/14 |
| `cit_tower` | 2/12 | **12/14** | 13/14 | 14/14 |
| Summe | 5/66 | **45/70** | 46/70 | 67/70 |

Der Aufbau hier ist strenger als der im Auftrag genannte (dort 7 von 21 in `ash_links`), deshalb liegen alle Zahlen tiefer. Der Vergleich vorher zu nachher gilt.

## 3. Regelwerke

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| Fähigkeiten aller Klassen: Werte und Texte | `combat.guardian`, `.shade`, `.arcanist`, `.soulcaller`, `.core`, `.beam`; alle Texte gelesen | in Ordnung | – | ja |
| Talente, zwölf Zweige | dieselben und `combat.builds` | in Ordnung | – | ja |
| Segen, alle Ränge | `combat.boons`, Texte gelesen | in Ordnung | – | ja |
| Prägungen | `meta.traits`, `combat.traits` | in Ordnung | – | ja |
| Legendäre und Sets | `combat.legendaries`, `.sets`, `.relics`, `.finds.under`, `meta.morningloot` | in Ordnung | – | ja |
| Synergien und Zustände | `combat.core`, `party.combat`, Texte gelesen | in Ordnung | – | ja |
| Heiligtum: Text gegen Wert | Quelltext Zeile für Zeile | in Ordnung | – | ja |
| Belohnungen der Etappen (37) und Schmiedestücke der Jagd (11): Text gegen Wert | Quelltext, `stages.*chapter`, `meta.chapter.*`, `chapter.sea`, `world.hunts` | in Ordnung | – | ja |
| Regeln am Jagdbrett (8) | Texte gelesen, `world.hunts.play`, `hunts.move` | in Ordnung | – | ja |
| Klassen im Vergleich | `combat.balance`, Abschnitt 2 | Arkanist zu schwach | siehe Nr. 4 | ja |
| Preise, Schmiede, Markt, Altar | `meta.actions`, `meta.balance`, `meta.paths`, `ui.forge`, `ui.wares` | in Ordnung | – | ja |
| Beute und Pechschutz | `loot.*`, `meta.loot`, `meta.finds` | in Ordnung | – | ja |
| Erfahrung und Kurve | `pace`, `stages.curve`, `meta.balance.chapters` | in Ordnung | – | ja |
| Spielzeit bis zum Ende | `quests.career` je Klasse | 27,7 bis 31,5 Stunden bis zum Sieg über das Herz der Eclipse, Ziel 25 bis 35. Je Klasse ein ganzer Spielstand von Null an (Wächter 31,5, Seelenrufer 29,2, Arkanist 28,3, Schattenläufer 27,7), 147 Aufträge ohne Sackgasse, zusammen eine Niederlage | – | ja |
| Spielstände: Laden, Reparieren, Sichern, zwei Fenster | `meta.save` | in Ordnung | – | ja |
| Übernahme alter Stände | `meta.adopt`, `missions.saves`, `stages.release1`, `stages.carry` | in Ordnung | – | ja |
| Freischaltung der acht Etappen | `stages.*`, `stages.*.off`, `stages78.guide`, `chapters.guide*` | in Ordnung | – | ja |
| Wegweiser und Ziele in der Zuflucht | `chapters.guide*`, `world.hub` | in Ordnung | – | ja |
| Ziele der Wanderer (`goals.ts`) | gelesen, `meta.*` | in Ordnung | – | ja |
| Filme: genau einmal, richtiger Zeitpunkt, alte Stände (Nachtrag 79) | `film.chapters`, `film.late`; Auslöser in `src/app/chapterFilm.ts` gelesen | in Ordnung. Die neun neueren Filme merken sich je Spielstand, die älteren hängen am ersten Sieg. Wer ein Kapitel vor seinem Film beendet hat, sieht ihn nicht nachträglich; nur `h_kater` kommt noch, solange es im Hof Nacht ist. | – | ja |
| Vier Spieler | `missions.four`, `party.*`, Abschnitt 5 | in Ordnung | – | ja |

## 4. Texte

Alles in Spielreihenfolge gelesen: Bezüge, Wissensstand, Doppeltes, Anrede „ihr“, Deutsch.

| Gegenstand | Dateien | Befund | nachgeprüft |
|---|---|---|---|
| Prolog | `src/data/prolog` | in Ordnung | ja |
| Bewohner | `npcs/veyra`, `brannoc`, `ysolde`, `maera`, `corvin`, `talla`, `wayside` | Nr. 8, 11 | ja |
| Gerettete und Etappengäste | `npcs/guests`, `doors`, `frost`, `hunts`, `light`, `chain`, `sea`, `under`, `morning` | Nr. 14, 15, 16, 22 | ja |
| Kapitelgespräche | `story/chapters/*`, `chapters/woods_talks`, `chapters/folk` | Nr. 10, 18, 19 | ja |
| Auftragstexte | `chapters/*`, `data/hunts/*` | Nr. 9, 12, 17, 18, 21 | ja |
| Ablauftexte und Überraschungen | `quests/*`, `quests/beats/*`, `quests/moments/*` | Nr. 5, 21 | ja |
| Ankunft, Begleiter | `story/arrival`, `huntArrival`, `companions` | Nr. 13. Reesas Heimkehrsätze gelten nur, solange ihr Gespräch dazu aussteht | ja |
| Worte der Bosse, Zwischengegner, Hauptleute, Wärter | `story/*Lines`, `midbossTales` | in Ordnung | ja |
| Fundstücke und Bilder am Feuer | `lore`, `story/visions`, `frost`, `light`, `chain`, `sea`, `under`, `morning`, `ending` | Nr. 18, 20 | ja |
| Ereignisse | `data/events/*` | in Ordnung | ja |
| Filmuntertitel | `src/film/*` | nicht geändert, siehe „Für den Lead“ | ja |
| Regeltexte | `boons`, `classes`, `traits`, `synergies`, `statuses`, `elites`, `affixes`, `sanctuary`, `specials`, `harbor`, `goals`, `regions`, `legendaries`, `talents/*`, `abilities/*` | in Ordnung | ja |

## 5. Aufträge

Alle 271 Aufträge, jede Klasse allein und alle vier zusammen, je zwei Startwerte, auf den zusammengeführten Karten mit ihren neuen festen Dingen: 2710 Läufe, **2596 gewonnen, kein Auftrag ohne Sieg, kein Pfeilfehler**. Der erste Startwert hatte einen Hänger (Nr. 3e), der zweite lief schon mit allen Korrekturen und hat keinen. Derselbe Umfang vor der Zusammenführung: 2589 Siege.

| Auftrag | Kapitel | Art | Wächter | Schattenläufer | Arkanist | Seelenrufer | zu viert | Min. (Mensch) | Befund | nachgeprüft |
|---|---|---|---|---|---|---|---|---|---|---|
| `woods_fog` | woods | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.5 | in Ordnung | ja |
| `woods_cutters` | woods | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.6 | in Ordnung | ja |
| `woods_hunter` | woods | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 6.9 | in Ordnung | ja |
| `woods_thorns` | woods | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.8 | in Ordnung | ja |
| `woods_stag` | woods | boss | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.3 | in Ordnung | ja |
| `woods_letters` | woods | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 6.8 | in Ordnung | ja |
| `woods_herbs` | woods | escort | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 6.8 | in Ordnung | ja |
| `woods_wagon` | woods | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.2 | in Ordnung | ja |
| `woods_flour` | woods | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.5 | in Ordnung | ja |
| `woods_scouts` | woods | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 6.8 | in Ordnung | ja |
| `woods_graves` | woods | hold | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.9 | in Ordnung | ja |
| `woods_roots` | woods | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.0 | in Ordnung | ja |
| `woods_greymaw` | woods | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 6.0 | in Ordnung | ja |
| `woods_piper` | woods | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.2 | in Ordnung | ja |
| `valtheris_camp` | valtheris | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.0 | in Ordnung | ja |
| `valtheris_chronicle` | valtheris | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.8 | in Ordnung | ja |
| `valtheris_wall` | valtheris | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.7 | in Ordnung | ja |
| `valtheris_market` | valtheris | hold | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.1 | in Ordnung | ja |
| `valtheris_seals` | valtheris | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.6 | in Ordnung | ja |
| `valtheris_guardian` | valtheris | boss | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.9 | in Ordnung | ja |
| `valtheris_ore` | valtheris | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.4 | in Ordnung | ja |
| `valtheris_names` | valtheris | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.8 | in Ordnung | ja |
| `valtheris_theatre` | valtheris | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.3 | in Ordnung | ja |
| `valtheris_brothers` | valtheris | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.1 | in Ordnung | ja |
| `valtheris_masons` | valtheris | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.3 | in Ordnung | ja |
| `valtheris_printers` | valtheris | escort | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.4 | in Ordnung | ja |
| `valtheris_rifts` | valtheris | dark | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.1 | in Ordnung | ja |
| `valtheris_banners` | valtheris | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.9 | in Ordnung | ja |
| `valtheris_wine` | valtheris | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.5 | in Ordnung | ja |
| `valtheris_soap` | valtheris | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.0 | in Ordnung | ja |
| `valtheris_jailer` | valtheris | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.1 | in Ordnung | ja |
| `valtheris_glutton` | valtheris | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.4 | in Ordnung | ja |
| `valtheris_gate` | valtheris | hold | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.3 | in Ordnung | ja |
| `valtheris_knights` | valtheris | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.7 | in Ordnung | ja |
| `valtheris_traders` | valtheris | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.7 | in Ordnung | ja |
| `valtheris_aqueduct` | valtheris | dark | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.8 | in Ordnung | ja |
| `valtheris_giant` | valtheris | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 6.4 | in Ordnung | ja |
| `valtheris_tools` | valtheris | escort | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.4 | in Ordnung | ja |
| `valtheris_toys` | valtheris | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.6 | in Ordnung | ja |
| `valtheris_beacon` | valtheris | hold | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.0 | in Ordnung | ja |
| `valtheris_shields` | valtheris | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.3 | in Ordnung | ja |
| `valtheris_court` | valtheris | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.7 | in Ordnung | ja |
| `valtheris_carpenters` | valtheris | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.6 | in Ordnung | ja |
| `valtheris_honey` | valtheris | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.0 | in Ordnung | ja |
| `valtheris_ambush` | valtheris | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.4 | in Ordnung | ja |
| `valtheris_post` | valtheris | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.5 | in Ordnung | ja |
| `valtheris_poacher` | valtheris | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.0 | in Ordnung | ja |
| `valtheris_corvin` | valtheris | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.5 | in Ordnung | ja |
| `sanctum_sluices` | sanctum | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.2 | in Ordnung | ja |
| `sanctum_brother` | sanctum | escort | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.8 | in Ordnung | ja |
| `sanctum_priest` | sanctum | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.8 | in Ordnung | ja |
| `sanctum_notebooks` | sanctum | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 13.9 | in Ordnung | ja |
| `sanctum_bells` | sanctum | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.9 | in Ordnung | ja |
| `sanctum_oracle` | sanctum | boss | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.7 | in Ordnung | ja |
| `sanctum_pearls` | sanctum | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.1 | in Ordnung | ja |
| `sanctum_water` | sanctum | traces | 2/2 | 2/2 | 1/2 | 2/2 | 2/2 | 10.6 | in Ordnung | ja |
| `sanctum_fishers` | sanctum | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.6 | in Ordnung | ja |
| `sanctum_pilgrims` | sanctum | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.7 | in Ordnung | ja |
| `sanctum_painters` | sanctum | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.8 | in Ordnung | ja |
| `sanctum_altars` | sanctum | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.2 | in Ordnung | ja |
| `sanctum_crystals` | sanctum | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.8 | in Ordnung | ja |
| `sanctum_ferryman` | sanctum | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.2 | in Ordnung | ja |
| `sanctum_liar` | sanctum | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.8 | in Ordnung | ja |
| `sanctum_shell` | sanctum | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 6.3 | in Ordnung | ja |
| `sanctum_visit` | sanctum | escort | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.3 | in Ordnung | ja |
| `sanctum_boat` | sanctum | hold | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 13.8 | in Ordnung | ja |
| `sanctum_copper` | sanctum | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.2 | in Ordnung | ja |
| `sanctum_blackwater` | sanctum | dark | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.8 | in Ordnung | ja |
| `sanctum_wedding` | sanctum | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.3 | in Ordnung | ja |
| `sanctum_organ` | sanctum | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.0 | in Ordnung | ja |
| `sanctum_blankets` | sanctum | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.1 | in Ordnung | ja |
| `sanctum_wells` | sanctum | escort | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.2 | in Ordnung | ja |
| `sanctum_seamarks` | sanctum | escort | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.6 | in Ordnung | ja |
| `sanctum_cook` | sanctum | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.2 | in Ordnung | ja |
| `sanctum_salt` | sanctum | hold | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.3 | in Ordnung | ja |
| `sanctum_stars` | sanctum | dark | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.3 | in Ordnung | ja |
| `sanctum_resin` | sanctum | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.6 | in Ordnung | ja |
| `sanctum_mushrooms` | sanctum | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.4 | in Ordnung | ja |
| `sanctum_gravedigger` | sanctum | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.2 | in Ordnung | ja |
| `sanctum_books` | sanctum | traces | 2/2 | 2/2 | 2/2 | 2/2 | 1/2 | 10.5 | in Ordnung | ja |
| `sanctum_market` | sanctum | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.9 | in Ordnung | ja |
| `sanctum_talla` | sanctum | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.5 | in Ordnung | ja |
| `ash_couriers` | ashlands | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.5 | in Ordnung | ja |
| `ash_sled` | ashlands | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.4 | in Ordnung | ja |
| `ash_smith` | ashlands | hunt | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.1 | in Ordnung | ja |
| `ash_links` | ashlands | seals | 0/2 | 1/2 | 2/2 | 2/2 | 0/2 | 10.6 | in Ordnung | ja |
| `ash_fires` | ashlands | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.6 | in Ordnung | ja |
| `ash_karhaz` | ashlands | boss | 1/2 | 1/2 | 2/2 | 2/2 | 2/2 | 13.4 | in Ordnung | ja |
| `ash_wells` | ashlands | traces | 1/2 | 0/2 | 2/2 | 1/2 | 1/2 | 12.6 | in Ordnung | ja |
| `ash_glass` | ashlands | traces | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.0 | in Ordnung | ja |
| `ash_signal` | ashlands | hold | 0/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.7 | in Ordnung | ja |
| `ash_pay` | ashlands | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.9 | in Ordnung | ja |
| `ash_glaziers` | ashlands | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.9 | in Ordnung | ja |
| `ash_siblings` | ashlands | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.1 | in Ordnung | ja |
| `ash_blessing` | ashlands | escort | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.4 | in Ordnung | ja |
| `ash_dark` | ashlands | dark | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.5 | in Ordnung | ja |
| `ash_caravan` | ashlands | dark | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.5 | in Ordnung | ja |
| `ash_arsenal` | ashlands | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.7 | in Ordnung | ja |
| `ash_vents` | ashlands | seals | 1/2 | 1/2 | 2/2 | 2/2 | 2/2 | 10.7 | in Ordnung | ja |
| `ash_urns` | ashlands | seals | 1/2 | 1/2 | 2/2 | 2/2 | 2/2 | 12.4 | in Ordnung | ja |
| `ash_tusk` | ashlands | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 6.8 | in Ordnung | ja |
| `ash_caller` | ashlands | hunt | 1/2 | 1/2 | 2/2 | 2/2 | 2/2 | 8.1 | in Ordnung | ja |
| `ash_giant` | ashlands | hunt | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.3 | in Ordnung | ja |
| `ash_jester` | ashlands | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.4 | in Ordnung | ja |
| `ash_treasure` | ashlands | escort | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.3 | in Ordnung | ja |
| `ash_cellar` | ashlands | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.1 | in Ordnung | ja |
| `ash_telescope` | ashlands | hold | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.9 | in Ordnung | ja |
| `ash_salt` | ashlands | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.2 | in Ordnung | ja |
| `ash_bandages` | ashlands | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.7 | in Ordnung | ja |
| `ash_bricks` | ashlands | seals | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.4 | in Ordnung | ja |
| `ash_corals` | ashlands | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.3 | in Ordnung | ja |
| `ash_netman` | ashlands | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.8 | in Ordnung | ja |
| `ash_friends` | ashlands | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.6 | in Ordnung | ja |
| `ash_runes` | ashlands | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.1 | in Ordnung | ja |
| `ash_colliers` | ashlands | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.6 | in Ordnung | ja |
| `ash_hammer` | ashlands | traces | 2/2 | 2/2 | 1/2 | 2/2 | 2/2 | 11.4 | in Ordnung | ja |
| `cit_gate` | citadel | hold | 1/2 | 2/2 | 1/2 | 2/2 | 2/2 | 16.4 | in Ordnung | ja |
| `cit_diary` | citadel | escort | 1/2 | 1/2 | 2/2 | 2/2 | 2/2 | 10.2 | in Ordnung | ja |
| `cit_master` | citadel | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.5 | in Ordnung | ja |
| `cit_tower` | citadel | free | 2/2 | 2/2 | 1/2 | 2/2 | 2/2 | 14.4 | in Ordnung | ja |
| `cit_anchors` | citadel | seals | 1/2 | 2/2 | 2/2 | 1/2 | 2/2 | 12.2 | in Ordnung | ja |
| `cit_heart` | citadel | boss | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 13.4 | in Ordnung | ja |
| `cit_seeds` | citadel | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 15.9 | in Ordnung | ja |
| `cit_iron` | citadel | traces | 0/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.9 | in Ordnung | ja |
| `cit_clocks` | citadel | traces | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 13.6 | in Ordnung | ja |
| `cit_heralds` | citadel | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.2 | in Ordnung | ja |
| `cit_band` | citadel | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.7 | in Ordnung | ja |
| `cit_beacon` | citadel | hold | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 15.4 | in Ordnung | ja |
| `cit_dark` | citadel | dark | 0/2 | 2/2 | 2/2 | 2/2 | 2/2 | 14.4 | in Ordnung | ja |
| `cit_crystals` | citadel | seals | 2/2 | 2/2 | 1/2 | 2/2 | 2/2 | 13.1 | in Ordnung | ja |
| `cit_poison` | citadel | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.9 | in Ordnung | ja |
| `cit_altars` | citadel | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.0 | in Ordnung | ja |
| `cit_knight` | citadel | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.1 | in Ordnung | ja |
| `cit_preacher` | citadel | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.9 | in Ordnung | ja |
| `cit_prowler` | citadel | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.5 | in Ordnung | ja |
| `cit_blankets` | citadel | salvage | 2/2 | 2/2 | 1/2 | 2/2 | 2/2 | 12.8 | in Ordnung | ja |
| `cit_mirrors` | citadel | dark | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.7 | in Ordnung | ja |
| `cit_bread` | citadel | hold | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.0 | in Ordnung | ja |
| `cit_treasure` | citadel | escort | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.6 | in Ordnung | ja |
| `cit_bride` | citadel | escort | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 13.1 | in Ordnung | ja |
| `cit_telescope` | citadel | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.8 | in Ordnung | ja |
| `cit_novices` | citadel | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.8 | in Ordnung | ja |
| `cit_puppets` | citadel | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.8 | in Ordnung | ja |
| `cit_beast` | citadel | hunt | 2/2 | 1/2 | 2/2 | 2/2 | 2/2 | 8.6 | in Ordnung | ja |
| `cit_coal` | citadel | traces | 1/2 | 2/2 | 1/2 | 2/2 | 1/2 | 12.9 | in Ordnung | ja |
| `cit_divers` | citadel | free | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.3 | in Ordnung | ja |
| `cit_forest` | citadel | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.5 | in Ordnung | ja |
| `cit_crest` | citadel | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.5 | in Ordnung | ja |
| `cit_lanterns` | citadel | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.2 | in Ordnung | ja |
| `frost_flags` | frostcrown | traces | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.8 | in Ordnung | ja |
| `frost_pass` | frostcrown | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.2 | in Ordnung | ja |
| `frost_gate` | frostcrown | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.3 | in Ordnung | ja |
| `frost_things` | frostcrown | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.9 | in Ordnung | ja |
| `frost_sled` | frostcrown | sled | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.3 | in Ordnung | ja |
| `frost_edda` | frostcrown | boss | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.9 | in Ordnung | ja |
| `frost_heralds` | frostcrown | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.2 | in Ordnung | ja |
| `frost_shovels` | frostcrown | hold | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.2 | in Ordnung | ja |
| `frost_ice` | frostcrown | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.4 | in Ordnung | ja |
| `frost_bells` | frostcrown | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.5 | in Ordnung | ja |
| `frost_giant` | frostcrown | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.3 | in Ordnung | ja |
| `frost_dark` | frostcrown | dark | 0/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.5 | in Ordnung | ja |
| `frost_soup` | frostcrown | sled | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.2 | in Ordnung | ja |
| `frost_resin` | frostcrown | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.6 | in Ordnung | ja |
| `frost_stones` | frostcrown | salvage | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.5 | in Ordnung | ja |
| `frost_guestbook` | frostcrown | escort | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.9 | in Ordnung | ja |
| `doors_mill` | doors | door | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 15.4 | in Ordnung | ja |
| `doors_archive` | doors | door | 1/2 | 2/2 | 1/2 | 2/2 | 1/2 | 15.5 | in Ordnung | ja |
| `doors_belfry` | doors | door | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 14.6 | in Ordnung | ja |
| `doors_bath` | doors | door | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 15.9 | in Ordnung | ja |
| `doors_boathouse` | doors | door | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 16.2 | in Ordnung | ja |
| `doors_chainforge` | doors | door | 2/2 | 2/2 | 0/2 | 1/2 | 1/2 | 15.8 | in Ordnung | ja |
| `doors_kiln` | doors | door | 0/2 | 2/2 | 1/2 | 2/2 | 1/2 | 15.4 | in Ordnung | ja |
| `doors_lodge` | doors | door | 0/2 | 1/2 | 2/2 | 2/2 | 2/2 | 12.8 | in Ordnung | ja |
| `doors_dough` | doors | escort | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.9 | in Ordnung | ja |
| `doors_collector` | doors | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.5 | in Ordnung | ja |
| `doors_books` | doors | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 14.0 | in Ordnung | ja |
| `doors_night` | doors | dark | 1/2 | 2/2 | 1/2 | 2/2 | 2/2 | 13.1 | in Ordnung | ja |
| `doors_stove` | doors | hold | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 15.1 | in Ordnung | ja |
| `doors_couriers` | doors | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 13.2 | in Ordnung | ja |
| `doors_links` | doors | seals | 1/2 | 2/2 | 1/2 | 2/2 | 2/2 | 8.6 | in Ordnung | ja |
| `doors_toys` | doors | traces | 1/2 | 2/2 | 1/2 | 2/2 | 2/2 | 10.8 | in Ordnung | ja |
| `sands_trail` | lightsands | traces | 2/2 | 2/2 | 1/2 | 2/2 | 2/2 | 10.0 | in Ordnung | ja |
| `sands_lampers` | lightsands | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.5 | in Ordnung | ja |
| `sands_mirrors` | lightsands | light | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.7 | in Ordnung | ja |
| `sands_marshal` | lightsands | seals | 2/2 | 2/2 | 2/2 | 1/2 | 2/2 | 9.7 | in Ordnung | ja |
| `sands_lamps` | lightsands | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 13.3 | in Ordnung | ja |
| `sands_nesrin` | lightsands | boss | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.8 | in Ordnung | ja |
| `sands_village` | lightsands | light | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.0 | in Ordnung | ja |
| `sands_polish` | lightsands | escort | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.0 | in Ordnung | ja |
| `sands_well` | lightsands | hold | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.2 | in Ordnung | ja |
| `sands_chains` | lightsands | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.2 | in Ordnung | ja |
| `sands_moth` | lightsands | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.9 | in Ordnung | ja |
| `sands_traders` | lightsands | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.0 | in Ordnung | ja |
| `sands_dark` | lightsands | dark | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.5 | in Ordnung | ja |
| `sands_polishing` | lightsands | traces | 1/2 | 2/2 | 2/2 | 2/2 | 1/2 | 11.6 | in Ordnung | ja |
| `sands_handles` | lightsands | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.3 | in Ordnung | ja |
| `sands_colors` | lightsands | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.7 | in Ordnung | ja |
| `chain_tracks` | skychain | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.3 | in Ordnung | ja |
| `chain_frauke` | skychain | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.2 | in Ordnung | ja |
| `chain_foreman` | skychain | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.1 | in Ordnung | ja |
| `chain_letters` | skychain | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.8 | in Ordnung | ja |
| `chain_home` | skychain | escort | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.3 | in Ordnung | ja |
| `chain_nail` | skychain | boss | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 6.9 | in Ordnung | ja |
| `chain_break` | skychain | hold | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.0 | in Ordnung | ja |
| `chain_crew` | skychain | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.2 | in Ordnung | ja |
| `chain_night` | skychain | dark | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.2 | in Ordnung | ja |
| `chain_rivets` | skychain | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.9 | in Ordnung | ja |
| `chain_worm` | skychain | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.7 | in Ordnung | ja |
| `chain_workshop` | skychain | escort | 0/2 | 1/2 | 1/2 | 1/2 | 2/2 | 14.4 | in Ordnung | ja |
| `chain_lanterns` | skychain | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.6 | in Ordnung | ja |
| `sea_pilot` | mistsea | pilot | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.8 | in Ordnung | ja |
| `sea_net` | mistsea | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.7 | in Ordnung | ja |
| `sea_bells` | mistsea | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.9 | in Ordnung | ja |
| `sea_keel` | mistsea | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.4 | in Ordnung | ja |
| `sea_beacon` | mistsea | hold | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.1 | in Ordnung | ja |
| `sea_runa` | mistsea | boss | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.8 | in Ordnung | ja |
| `sea_nephews` | mistsea | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.2 | in Ordnung | ja |
| `sea_bottles` | mistsea | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.4 | in Ordnung | ja |
| `sea_dill` | mistsea | escort | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.6 | in Ordnung | ja |
| `sea_crab` | mistsea | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.8 | in Ordnung | ja |
| `sea_families` | mistsea | pilot | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.1 | in Ordnung | ja |
| `sea_lures` | mistsea | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.7 | in Ordnung | ja |
| `sea_amber` | mistsea | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.4 | in Ordnung | ja |
| `sea_dark` | mistsea | dark | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.7 | in Ordnung | ja |
| `sea_sailmakers` | mistsea | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.1 | in Ordnung | ja |
| `sea_charts` | mistsea | traces | 0/2 | 1/2 | 2/2 | 2/2 | 1/2 | 11.0 | in Ordnung | ja |
| `sea_hearts` | mistsea | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.8 | in Ordnung | ja |
| `cellar_knocks` | undercity | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.9 | in Ordnung | ja |
| `cellar_crier` | undercity | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.4 | in Ordnung | ja |
| `cellar_bell` | undercity | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.6 | in Ordnung | ja |
| `cellar_oven` | undercity | hold | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.8 | in Ordnung | ja |
| `cellar_walk` | undercity | bell | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.4 | in Ordnung | ja |
| `cellar_osric` | undercity | boss | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.4 | in Ordnung | ja |
| `cellar_seekers` | undercity | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.8 | in Ordnung | ja |
| `cellar_files` | undercity | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.5 | in Ordnung | ja |
| `cellar_hinges` | undercity | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.6 | in Ordnung | ja |
| `cellar_beams` | undercity | hunt | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.7 | in Ordnung | ja |
| `cellar_dark` | undercity | dark | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 7.9 | in Ordnung | ja |
| `cellar_family` | undercity | bell | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.4 | in Ordnung | ja |
| `cellar_bats` | undercity | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.1 | in Ordnung | ja |
| `cellar_moss` | undercity | salvage | 0/2 | 1/2 | 1/2 | 2/2 | 2/2 | 11.9 | in Ordnung | ja |
| `cellar_hatches` | undercity | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 14.4 | in Ordnung | ja |
| `cellar_locks` | undercity | escort | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.0 | in Ordnung | ja |
| `morning_trail` | morningland | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 9.7 | in Ordnung | ja |
| `morning_looms` | morningland | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.1 | in Ordnung | ja |
| `morning_witness` | morningland | free | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 13.1 | in Ordnung | ja |
| `morning_bell` | morningland | hold | 2/2 | 1/2 | 2/2 | 2/2 | 2/2 | 12.6 | behoben, Nr. 3e | ja |
| `morning_lantern` | morningland | dawn | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.0 | in Ordnung | ja |
| `morning_albrecht` | morningland | boss | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.6 | in Ordnung | ja |
| `morning_scarecrow` | morningland | hunt | 2/2 | 2/2 | 1/2 | 2/2 | 2/2 | 9.2 | in Ordnung | ja |
| `morning_apples` | morningland | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.1 | in Ordnung | ja |
| `morning_bells` | morningland | seals | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.9 | in Ordnung | ja |
| `morning_beacon` | morningland | hold | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 13.4 | in Ordnung | ja |
| `morning_dark` | morningland | dark | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.0 | in Ordnung | ja |
| `morning_names` | morningland | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.7 | in Ordnung | ja |
| `morning_sleepless` | morningland | dawn | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 10.5 | in Ordnung | ja |
| `morning_glass` | morningland | salvage | 2/2 | 2/2 | 2/2 | 2/2 | 1/2 | 11.6 | in Ordnung | ja |
| `morning_roses` | morningland | traces | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 12.6 | in Ordnung | ja |
| `morning_nap` | morningland | escort | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 8.8 | in Ordnung | ja |
| `hunt_houndmaster` | hunts | captain | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 17.9 | in Ordnung | ja |
| `hunt_banner` | hunts | captain | 1/2 | 2/2 | 1/2 | 2/2 | 2/2 | 13.4 | in Ordnung | ja |
| `hunt_shield` | hunts | captain | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 15.5 | in Ordnung | ja |
| `hunt_drummer` | hunts | captain | 1/2 | 2/2 | 0/2 | 2/2 | 2/2 | 16.3 | in Ordnung | ja |
| `hunt_ferryman` | hunts | captain | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 11.6 | in Ordnung | ja |
| `hunt_surgeon` | hunts | captain | 0/2 | 2/2 | 2/2 | 2/2 | 2/2 | 16.8 | in Ordnung | ja |
| `hunt_powder` | hunts | captain | 2/2 | 2/2 | 2/2 | 2/2 | 1/2 | 14.0 | in Ordnung | ja |
| `hunt_chainer` | hunts | captain | 2/2 | 1/2 | 1/2 | 2/2 | 2/2 | 12.6 | in Ordnung | ja |
| `hunt_watcher` | hunts | captain | 2/2 | 2/2 | 2/2 | 2/2 | 1/2 | 17.9 | in Ordnung | ja |
| `hunt_twins` | hunts | captain | 2/2 | 2/2 | 0/2 | 2/2 | 0/2 | 21.4 | in Ordnung | ja |
| `hunt_quarter` | hunts | captain | 2/2 | 2/2 | 2/2 | 2/2 | 2/2 | 16.9 | in Ordnung | ja |
| `hunt_last` | hunts | escort | 1/2 | 2/2 | 2/2 | 2/2 | 2/2 | 16.0 | in Ordnung | ja |

Lesehilfe: Zahlen sind Siege von Läufen, mit Grundausrüstung ohne Talente. Ein echter Spieler hat zu diesem Zeitpunkt mehr. „in Ordnung“ heißt: kein Hänger, kein Absturz, immer eine Auftragszeile, der Pfeil führt immer auf etwas Erreichbares. Nach einem Bosssieg zeigt der Pfeil etwa vier Sekunden nirgendwohin, solange der Boss noch spricht und das Portal sich erst öffnet. Das ist gewollt.

Kein steckender Gegner sind: Brutkerne (sie bewegen sich nie), Störer an der Kurbel und Belagerer am Feuer (sie sollen dort stehen) und Kolosse, die nicht unter niedrige Bögen passen und in ihrem Raum warten.

## 6. Nicht prüfbar

- Wie lange Menschen wirklich brauchen und wie oft sie verlieren. Die Stunden sind vom Roboter umgerechnet (`tests/human.ts`).

## Für den Lead

- **Film `c_close`:** Frauke hält beim Sonnenaufgang die Luft an („Gleich müsste die Sonne fallen“). Im Auftrag `chain_frauke` hat sie den Sonnenaufgang aber schon gesehen und weiß, dass nichts fällt. **Gelöst, siehe Nachprüfung N1.** (Der Film hat keine Sprachaufnahme, nur Untertitel; er blieb trotzdem unverändert.)
- **Gelöst, siehe Nachprüfung N2.** Schattenläufer mit dem Ritter als Begleiter fällt in den Aschelanden ähnlich oft wie früher der Arkanist, mit der Heilerin nicht (`ash_links` 9 statt 0 von 10). Das gilt für Grundausrüstung: In der ganzen Laufbahn mit dem Ritter und echter Ausrüstung verlor er nur einmal. Vorgabe war, keine andere Klasse zu ändern. Ein Hinweis bei Talla oder eine kleine Anpassung wäre eine Entscheidung wert.
- **Wer ein Kapitel vor dessen Film beendet hat,** sieht den Film nicht nachträglich (Ausnahme `h_kater`). So ist es gebaut.
- **Tote Einträge** `ash_buriers` und `cit_smiths` in der Tabelle der Händler sind entfernt (Nachprüfung N5).

- **Mit echter Ausrüstung ist die Geschichte leicht:** In vier ganzen Laufbahnen (588 Aufträge) gab es eine Niederlage. Ob das so gewollt ist, sollte der Lead entscheiden; ich habe nichts daran geändert.

## Für andere Bereiche

- Der Browser-Roboter `e2e/solo/kit.mjs` bricht mit „Kein begehbarer Weg“ ab, wenn sich ein Raum genau in diesem Moment schließt. Die Karte ist in Ordnung (Nr. 7).

---

# Nachprüfung (Session N9)

Unabhängig nachgemessen mit eigenen Startwerten (201 bis 240 und 301 bis 340, der erste Bericht nahm andere). Jeder Regeltext wurde bis in den Code verfolgt, der ihn ausführt, jeder Spieltext in Spielreihenfolge gelesen.

## A. Spielregeln: neu gefunden und behoben

| Nr. | Gegenstand | Messung | Ursache | behoben in |
|---|---|---|---|---|
| N1 | Frauke und der Film `c_close` | gelesen | Sie wusste seit `chain_frauke`, dass die Sonne nicht fällt, und hielt im Film trotzdem die Luft an. Jetzt zweifelt sie wieder: Oben hämmert ihr Vater noch, „vielleicht hält nur er sie fest“. Erst im Film hämmert niemand mehr. Dazu passten auch der Abschluss am Nagel („Es wird hell“ stand vor „Die Nacht ist fast vorbei“) und das Arbeitsbuch nicht. | `chapters/skychain`, `story/chapters/skychain`, `story/chain`, `chainLines`, `regions`; `GESCHICHTE.md`, `KETTE.md` |
| N2 | Begleiter ohne Heilung (Aldric, Ilvara, Renn) | `ash_links`, Schattenläufer, 40 Läufe: Heilerin 30, Ritter **7**. Auch die anderen: Wächter mit Ilvara 3 von 40, Schattenläufer mit Renn 1 von 16, mit Ilvara 1 von 13 | Bestätigt, liegt aber nicht am Ritter allein. Alle Aufträge rechnen damit, dass allein „der Begleiter heilt“; heilen kann nur Seraphe. Gruppen bekommen deshalb Nachlass und Heilkugeln, Einzelne bekamen nichts. Jetzt schlagen Gegner in Aufträgen 30 % (Aldric) und 45 % (Ilvara, Renn) schwächer zu, vor Level 16 anteilig weniger, und zwischen zwei Wellen liegt wie in Gruppen eine Heilkugel. Zahl und Leben der Gegner bleiben, also auch Dauer, Erfahrung und Beute. | `sim/party.ts` (`untended`), `quests/crew.ts`, `world/director.ts`; Test |
| | nachher, 16 Läufe | Ritter 13, Renn 12, Ilvara 15 von 16 | | |
| N3 | Riesen in Nischen (Gruftwächter, Koloss) | `sands_trail` 207, 210, 211: stand bis zu 26 m entfernt still | Nr. 3a des ersten Berichts galt nur für Verteidigungswellen. In allen übrigen Kämpfen erschienen Breite weiter dort, wo nur Kleinere herauskommen, im Test 19 von 90. | `world/encounters.ts` (`wayOut`); Test, schlägt ohne die Änderung an |
| N4 | `cit_dark` allein | alle drei Risse: Wächter **15 von 36**, Schattenläufer 30, Arkanist 28, Seelenrufer 33 | Der erste Riss, der den Auftrag erfüllt, gelang immer (0 Niederlagen in 176 Läufen). Danach stieg die Gefahr mit der Uhr bis 7, und wer langsam kämpft, traf am letzten Riss immer auf die höchste Stufe. Allein und zu zweit endet sie jetzt bei 5. Wächter danach 17 von 18, Gegenprobe ohne die Änderung auf denselben Startwerten 7 von 18. Auf zehn weiteren Startwerten 5 von 10, zusammen 22 von 28; alle drei Risse bleiben ein Wagnis. | `quests/dark.ts`; Test |
| N5 | Tote Einträge `ash_buriers`, `cit_smiths` | gegen alle 271 Aufträge abgeglichen | Sie standen in zwei Tabellen: Gewerbe der Gefangenen und Zielszenen. Weitere tote gibt es nicht. | `chapters/folk.ts`, `quests/dress.ts`; Test |
| N6 | `sands_trail`, `cit_treasure` allein | je 40 Läufe und Klasse: 40/40/38/39 und 37/39/36/40 (Wächter, Schattenläufer, Arkanist, Seelenrufer) | gerecht, nichts geändert | – |
| N7 | Erfahrung in Ereignissen | Wälder nach dem Sieg über das Herz: Text 60, erhalten 3; Frostkrone 66 und 10 | Der Text kannte den Abschlag nicht, der nach dem Herz der Eclipse gilt. Text und Auszahlung rechnen jetzt mit derselben Funktion (24 Angebote). | `world/api.ts` (`xpFor`), `data/events/*`; Test |
| N8 | Brunnenschacht der Unterstadt | „Ein Viertel aller wartenden Gegner stürzt hinein“: auf 4 Karten kein einziger | Räume füllen sich erst, wenn jemand naht. Wachen, die danach erscheinen, sind jetzt um ein Viertel kleiner, auch nach dem Umzug auf den Server. | `events/under.ts`, `world/director.ts` |
| N9 | Kasimirs Kette | 35 % versprochen, bis 82 % übertragen | Elementbonus und kritischer Treffer zählten doppelt. | `effects/relics4.ts` |
| N10 | Das letzte Wort | tötete Zwischengegner unter 22 % Leben sofort | Sie galten nicht als Boss. | `effects/relics.ts`; Test |
| N10a | Langer Frost | wirkte auf Zwischengegner gar nicht | Sie frieren nicht ein, und Unterkühlung zählte nur bei Bossen. | `effects/boons.ts` |
| N11 | Seelentausch | heilte auch weit außerhalb der genannten 14 m | Ersatzziel ohne Reichweite | `abilities/soulcaller.ts` |
| N12 | Atemnot im Auftrag `doors_kiln` | Zustand ohne Wirkung | Die Wirkung stand nur in der Türregel. | `quests/moments/doors.ts` |
| N13 | Ziel „Volles Licht“ | galt auch ohne Runa als erreicht | Jeder Sieg mit drei Feuern zählte. | `meta/run.ts` |
| N14 | Anzeige im Kampf | Kurztext 8 s, wirklich 6,7 s; Verstummt sperrte im Bild auch Waffe und Deckung | Talente und die Grenze von 55 % fehlten; gesperrt sind nur Fähigkeiten. | `ui/hud/dial.ts`, `ui/panels/hero/tree.ts` |
| N15 | Arbeitsplan auf der Kette | nannte mit Arnulfs Fernrohr nicht alle Strecken | eigene Rechnung statt der des Rastplatzes | `events/chain.ts` |
| N16 | „Der falsche Priester“ | Startwert 301, Wächter: nach 25 Minuten noch im zweiten Kampf | Die zwei Trugbilder hatten 6 % Leben, aber das volle Höchstleben: Eine Heilung hob sie auf 28 %, dann auf 60 %. Zu dritt schützten und heilten sie einander schneller, als der Wächter Schaden macht. Sie haben jetzt auch nur 6 % Höchstleben und helfen niemandem. Gilt für alle elf Jagden mit Trugbildern. | `quests/beats/clues.ts`, `ai/enemies.ts`; Test. Danach 6 von 6 Siegen, 10,5 min |
| N17 | Rückwege der Kette und des Nebelmeers | Wächter `sea_charts` 0 von 10, `chain_workshop` 4 von 10 | Für Rückwege in alte Gebiete gilt sonst doppeltes Leben. Bei der Kette fehlte der Wert, also galt der volle Zuschlag (2,9-fach), beim Nebelmeer stand 2,3. Außerdem fehlte im Heiligtum der Nachlass, den dort alle übrigen Aufträge haben, auch hinter den Türen. | `data/stages.ts`, `data/pace.ts` (`easeOf`), `world/director.ts`; Test. Danach `sea_charts` 8 von 8, `chain_workshop` 7 von 10, `doors_bath` 6 von 8, `doors_boathouse` 2 von 8 |

## B. Regeltexte gegen das Programm

| Gegenstand | Zahl der Texte | Fehler im Text, jetzt berichtigt |
|---|---|---|
| Klassen und Waffen | 16 und 12 schwere Angriffe | Verfluchtes Buch (nur der schwere Angriff verflucht), Geleit heilt auch dich |
| Fähigkeiten, Spezialgegenstände | 40 und 14 | Herausforderung, Geisterwächter, Klagelied, Handspiegel: gelten auch bei Zwischengegnern nicht; Seelenbrunnen, Requiem, Amulett, Rauch, Glocke wirken auf Helden, nicht auf Geister |
| Talente | 132 | Eid der Raserei (jeder schwere Treffer), Zweites Leben, Verästelung, Doppelte Wache, Schildwelle, Quell des Mutes |
| Zustände, Synergien | 34 und 15 | Im Dunkeln, Kollaps (der Sog läuft weiter), Blutritus |
| Segen, Eigenschaften | 32 und 37 | Langer Frost (Zwischengegner) |
| Legendäre, Sets | 96 und 28 | „schwerer Angriff“ meint die Taste, gezählt wird jeder schwere Treffer (8 Stücke und Königstor); Rauchspiegel 4 s; Bärenfalle 14 s; Blendung bei Bossen halb so lang; Spieluhr und Klöppel bei Zwischengegnern; Königsbrecher nur dein Schaden |
| Affixe, Elitemerkmale, Heiligtum, Hafen, Jagd, Lasten, Ziele, Gebäude, Etappen | 26, 10, 13, 6, 11, 14, 104, 24, 32 | Rasend, Blutdurstig, Offene Schelle, Mit eigenen Waffen, Gretas Brot, Brannocs Laterne |
| Ereignisangebote | rund 156 | „laden 8 % schneller“ heißt überall +8 % Abklingzeitverkürzung; Ratsstimme, Räucherfass, Winde: genaue Werte; Zahl der Matrosen nach Gruppengröße |
| Wegweiser, Schule, Werte, Archiv | alle | Blitz springt von nassen Gegnern weg, nicht auf sie; Angriffstempo gilt auch für schwere Angriffe; Fernkampfketten; gemeinsame Synergien sind stärker, nicht leichter; neuer Absatz, was Bosse und Zwischengegner abwehren |

Arkanist nach den letzten Änderungen: 4 % Heilung je Treffer und 18 Leben je Level stimmen mit dem Text. Schaden über Zeit und Geister heilen nicht, das behauptet auch kein Text.

## C. Geschichte

Einmal von Anfang bis Ende gelesen, samt Filmen, Fundstücken, Ankunftssätzen, Bossworten, Überraschungen und Ereignissen. Rund 75 Stellen berichtigt, die wichtigsten:

- **Weiß etwas zu früh oder zu spät:** Reesa fragte nach Karhaz, den sie im Film davor selbst genannt hatte; sie hatte den Sonnenaufgang noch vor sich, als er schon war; sie fragte, was die Toten wach hält, obwohl sie es gerade gesagt hatte. Ysolde nannte Osric fünf Schritte zu früh. Tarik stellte sich zweimal vor.
- **Blieb zu lange stehen:** acht Gespräche von Corvin, Talla, Brannoc und der Seele am Weg sowie sieben Alltagszeilen haben jetzt ein Ende. Brannocs Gespräch nach dem Herz hängt nicht mehr an einem früheren.
- **Freie Aufträge der Zitadelle, die nach dem Sieg liegen blieben,** redeten von der Sonne, die bald zurückkommt (zwölf Stellen). Sie stimmen jetzt vorher und nachher.
- **Widersprüche:** Sönkes Söhne, Linns Schlitten (leer zurück, nie zurück), Eddas zehn Minuten, Bertas sieben Pfannkuchen, die Handglocke in Gretas Keller, ertrunkene Schüler, die es nie gab, Schwarzer Ritter in der verschlossenen Zitadelle, Sonnenlicht hinter dem Tor vor dem Sieg, Brannocs Berufsjahre, Jorids hundert Jahre Zeichnen im Eis, König statt Fürst Karhaz, zwei Glöckner in Valtheris.
- **Deutsch:** „Beschützt den Lotse“, „Hier hört uns jeder Schritt“, „erst wiederholen“ (zurückholen), „Ihr seid das, die …“, „heilt dich 1 %“ und weitere.
- **Kater:** Kuschel und Gizmo geschieht in keinem Text etwas. Der Scherz, sie seien vor Arnulfs Lachen geflohen, ist vorsichtshalber ersetzt.
- **Filme:** Gesprochene Zeilen unverändert. In `b_citadel` (ohne Stimme) sagten zwei Untertitel, es gehe jetzt erst zur Zitadelle; der Film läuft aber vor dem letzten Kampf.

## D. Dauer und Lohn

Gemessen über alle 271 Aufträge (Abschnitt E), umgerechnet auf einen Menschen.

| Gebiet | Aufträge | Dauer im Mittel | kürzester | Funde je Minute | Gold je Minute |
|---|---|---|---|---|---|
| Wälder | 14 | 6,7 min | 5,4 `woods_greymaw` | 0,75 | 61 |
| Valtheris | 34 | 8,4 | 6,0 `valtheris_giant` | 0,57 | 54 |
| Heiligtum | 34 | 9,7 | 5,9 `sanctum_visit` | 0,52 | 60 |
| Aschelande | 34 | 10,5 | 6,3 `ash_netman` | 0,48 | 64 |
| Zitadelle | 33 | 12,0 | 7,7 `cit_beast` | 0,44 | 63 |
| Frostkrone | 16 | 10,0 | 8,0 `frost_giant` | 0,54 | 95 |
| Türen | 16 | 13,1 | 9,2 `doors_collector` | 0,47 | 77 |
| Wüste | 16 | 9,3 | 6,9 `sands_moth` | 0,60 | 110 |
| Kette | 13 | 9,6 | 7,3 `chain_worm` | 0,58 | 112 |
| Nebelmeer | 17 | 10,2 | 7,4 `sea_families` | 0,51 | 110 |
| Unterstadt | 16 | 10,5 | 7,3 `cellar_beams` | 0,50 | 104 |
| Land im Morgen | 16 | 10,7 | 8,5 `morning_nap` | 0,53 | 106 |
| Jagdbrett | 12 | 16,2 | 11,9 `hunt_ferryman` | 0,23 | 83 |

- **Wüste, Unterstadt und Nebelmeer liegen nicht mehr am unteren Rand:** 9,3 bis 10,5 Minuten im Mittel, das Ziel ist 8 bis 12 für die Geschichte und 6 bis 9 für freie Aufträge.
- **Unter sechs Minuten** liegen nur noch zwei von 271, `woods_greymaw` (5,4) und `sanctum_visit` (5,9). Beide bringen je Minute mehr Funde als der Durchschnitt ihres Gebiets. Nichts geändert.
- **Lohn und Dauer passen zusammen:** Kurze Jagden bringen je Minute etwas mehr Funde, lange Aufträge mehr insgesamt. Das Jagdbrett gibt je Minute am wenigsten Funde; die Kettenglieder und Schmiedestücke, um die es dort geht, stehen nicht in dieser Zahl.

## E. Aufträge, nachgemessen

Startwerte 301 und 302, Held drei Level über dem Auftrag, Grundausrüstung, Übung eines durchschnittlichen Spielers: 2710 Läufe, **2632 gewonnen**, kein Hänger, kein Absturz, kein Auftrag ohne Sieg. Von je 542: Wächter 500, Schattenläufer 521, Arkanist 539, Seelenrufer 541, zu viert 531. Ein Lauf des Wächters (`hunt_quarter`) endete an der Zeitgrenze des Roboters von 25 Minuten; nachgespielt war Ottmar genau dann besiegt. Die acht Aufträge aus N17 sind mit der neuen Härte gemessen. Neu ist, dass der Messroboter sich verletzt Heilkugeln holt, wie ein Mensch es täte. „Steckende Gegner“ in den Läufen waren Störer an der Kurbel, Wartende im Dunkeln und Riesen, die nicht unter Bögen passen.

Siege von je zwei Läufen in der Reihenfolge Wächter, Schattenläufer, Arkanist, Seelenrufer, zu viert. Minuten, Funde und Gold im Mittel der gewonnenen Läufe allein.

| Auftrag | Siege | Minuten | Funde | Gold |
|---|---|---|---|---|
| `woods_fog` | 2 2 2 2 2 | 7.0 | 4.5 | 429 |
| `woods_cutters` | 2 2 2 2 2 | 7.8 | 6.1 | 514 |
| `woods_hunter` | 2 2 2 2 2 | 6.5 | 6.5 | 461 |
| `woods_thorns` | 2 2 2 2 2 | 7.1 | 3.3 | 363 |
| `woods_stag` | 2 2 2 2 2 | 8.2 | 7.5 | 579 |
| `woods_letters` | 2 2 2 2 2 | 6.4 | 4.3 | 368 |
| `woods_herbs` | 2 2 2 2 2 | 6.3 | 4.1 | 418 |
| `woods_wagon` | 2 2 2 2 2 | 6.6 | 4.5 | 387 |
| `woods_flour` | 2 2 2 2 2 | 6.8 | 4.9 | 356 |
| `woods_scouts` | 2 2 2 2 2 | 6.5 | 5.6 | 481 |
| `woods_graves` | 2 2 2 2 2 | 6.8 | 3.9 | 353 |
| `woods_roots` | 2 2 2 2 2 | 6.4 | 4.0 | 343 |
| `woods_greymaw` | 2 2 2 2 2 | 5.4 | 5.0 | 304 |
| `woods_piper` | 2 2 2 2 2 | 6.6 | 6.4 | 380 |
| `valtheris_camp` | 2 2 2 2 2 | 7.4 | 4.6 | 385 |
| `valtheris_chronicle` | 2 2 2 2 2 | 10.4 | 3.9 | 447 |
| `valtheris_wall` | 2 2 2 2 2 | 7.7 | 7.1 | 539 |
| `valtheris_market` | 2 2 2 2 2 | 12.5 | 4.3 | 530 |
| `valtheris_seals` | 2 2 2 2 2 | 6.4 | 1.4 | 182 |
| `valtheris_guardian` | 2 2 2 2 2 | 9.2 | 6.5 | 651 |
| `valtheris_ore` | 2 2 2 2 2 | 10.4 | 4.5 | 439 |
| `valtheris_names` | 2 2 2 2 2 | 8.4 | 4.8 | 416 |
| `valtheris_theatre` | 2 2 2 2 2 | 7.6 | 6.1 | 435 |
| `valtheris_brothers` | 2 2 2 2 2 | 8.5 | 5.4 | 636 |
| `valtheris_masons` | 2 2 2 2 2 | 8.3 | 5.9 | 601 |
| `valtheris_printers` | 2 2 2 2 2 | 8.5 | 4.6 | 609 |
| `valtheris_rifts` | 2 2 2 2 2 | 11.3 | 10.9 | 733 |
| `valtheris_banners` | 2 2 2 2 2 | 8.8 | 3.4 | 325 |
| `valtheris_wine` | 2 2 2 2 2 | 9.3 | 4.6 | 435 |
| `valtheris_soap` | 2 2 2 2 2 | 9.5 | 3.0 | 336 |
| `valtheris_jailer` | 2 2 2 2 2 | 7.3 | 5.1 | 391 |
| `valtheris_glutton` | 2 2 2 2 2 | 7.2 | 4.4 | 313 |
| `valtheris_gate` | 2 2 2 2 2 | 10.2 | 3.6 | 343 |
| `valtheris_knights` | 2 2 2 2 2 | 8.5 | 3.4 | 324 |
| `valtheris_traders` | 2 2 2 2 2 | 7.9 | 4.5 | 577 |
| `valtheris_aqueduct` | 2 2 2 2 2 | 7.8 | 8.5 | 565 |
| `valtheris_giant` | 2 2 2 2 2 | 6.0 | 4.1 | 321 |
| `valtheris_tools` | 2 2 2 2 2 | 6.5 | 1.6 | 317 |
| `valtheris_toys` | 2 2 2 2 2 | 7.6 | 1.9 | 222 |
| `valtheris_beacon` | 2 2 2 2 2 | 9.2 | 3.8 | 415 |
| `valtheris_shields` | 2 2 2 2 2 | 10.1 | 2.8 | 312 |
| `valtheris_court` | 2 2 2 2 2 | 6.8 | 4.6 | 353 |
| `valtheris_carpenters` | 2 2 2 2 2 | 6.9 | 3.4 | 509 |
| `valtheris_honey` | 2 2 2 2 2 | 8.7 | 5.6 | 616 |
| `valtheris_ambush` | 2 2 2 2 2 | 7.1 | 5.3 | 547 |
| `valtheris_post` | 2 2 2 2 2 | 8.5 | 4.6 | 430 |
| `valtheris_poacher` | 2 2 2 2 2 | 6.6 | 5.3 | 441 |
| `valtheris_corvin` | 2 2 2 2 2 | 9.2 | 6.4 | 525 |
| `sanctum_sluices` | 2 2 2 2 2 | 11.4 | 4.8 | 599 |
| `sanctum_brother` | 2 2 2 2 2 | 10.4 | 5.5 | 794 |
| `sanctum_priest` | 2 2 2 2 2 | 7.2 | 6.1 | 512 |
| `sanctum_notebooks` | 2 2 2 2 2 | 13.5 | 4.3 | 578 |
| `sanctum_bells` | 2 1 2 2 2 | 11.1 | 3.0 | 422 |
| `sanctum_oracle` | 2 2 2 2 2 | 10.3 | 6.6 | 757 |
| `sanctum_pearls` | 2 2 2 2 2 | 10.4 | 4.4 | 514 |
| `sanctum_water` | 2 2 2 2 2 | 10.4 | 3.6 | 411 |
| `sanctum_fishers` | 2 2 2 2 1 | 8.1 | 2.5 | 539 |
| `sanctum_pilgrims` | 2 2 2 2 2 | 9.8 | 5.1 | 738 |
| `sanctum_painters` | 2 2 2 2 2 | 9.5 | 5.1 | 775 |
| `sanctum_altars` | 2 2 2 2 2 | 8.1 | 2.9 | 283 |
| `sanctum_crystals` | 1 2 2 2 2 | 9.0 | 3.3 | 500 |
| `sanctum_ferryman` | 2 2 2 2 2 | 6.2 | 4.4 | 371 |
| `sanctum_liar` | 2 2 2 2 2 | 8.4 | 4.8 | 419 |
| `sanctum_shell` | 2 2 2 2 2 | 6.5 | 4.5 | 363 |
| `sanctum_visit` | 2 2 2 2 2 | 5.9 | 3.4 | 579 |
| `sanctum_boat` | 2 2 2 2 2 | 13.5 | 4.4 | 470 |
| `sanctum_copper` | 1 2 2 2 2 | 9.7 | 5.4 | 567 |
| `sanctum_blackwater` | 2 2 2 2 2 | 10.5 | 9.0 | 720 |
| `sanctum_wedding` | 2 2 2 2 2 | 9.1 | 3.4 | 628 |
| `sanctum_organ` | 2 2 2 2 2 | 7.0 | 2.4 | 270 |
| `sanctum_blankets` | 2 2 2 2 2 | 10.6 | 4.9 | 605 |
| `sanctum_wells` | 2 2 2 2 2 | 9.7 | 3.8 | 718 |
| `sanctum_seamarks` | 2 2 2 2 2 | 8.8 | 4.4 | 707 |
| `sanctum_cook` | 2 2 2 2 2 | 7.0 | 5.1 | 446 |
| `sanctum_salt` | 2 2 2 2 2 | 11.2 | 5.9 | 650 |
| `sanctum_stars` | 2 2 2 2 2 | 8.0 | 6.9 | 480 |
| `sanctum_resin` | 2 2 2 2 2 | 11.0 | 4.9 | 599 |
| `sanctum_mushrooms` | 2 2 2 2 2 | 9.3 | 4.3 | 881 |
| `sanctum_gravedigger` | 2 2 2 2 2 | 12.5 | 7.8 | 691 |
| `sanctum_books` | 2 2 2 2 2 | 10.3 | 6.0 | 602 |
| `sanctum_market` | 2 2 2 2 2 | 11.7 | 6.4 | 635 |
| `sanctum_talla` | 2 2 2 2 2 | 12.3 | 6.8 | 698 |
| `ash_couriers` | 1 2 2 2 2 | 11.2 | 5.0 | 1023 |
| `ash_sled` | 2 2 2 2 2 | 12.9 | 6.5 | 624 |
| `ash_smith` | 2 2 2 2 2 | 8.2 | 5.6 | 620 |
| `ash_links` | 1 1 2 2 2 | 11.4 | 4.5 | 674 |
| `ash_fires` | 2 2 2 2 2 | 11.5 | 4.4 | 598 |
| `ash_karhaz` | 2 2 2 2 2 | 13.0 | 6.6 | 875 |
| `ash_wells` | 1 1 2 2 2 | 13.2 | 4.5 | 683 |
| `ash_glass` | 0 1 2 2 2 | 10.4 | 6.4 | 743 |
| `ash_signal` | 0 1 2 2 2 | 11.6 | 4.2 | 704 |
| `ash_pay` | 2 2 2 2 2 | 12.6 | 4.4 | 579 |
| `ash_glaziers` | 2 2 2 2 2 | 10.6 | 4.9 | 1025 |
| `ash_siblings` | 2 2 2 2 2 | 12.1 | 3.4 | 771 |
| `ash_blessing` | 2 1 2 2 2 | 11.3 | 5.1 | 1019 |
| `ash_dark` | 2 2 2 2 2 | 9.7 | 9.4 | 847 |
| `ash_caravan` | 2 2 2 2 2 | 9.3 | 9.0 | 882 |
| `ash_arsenal` | 2 2 2 2 2 | 10.4 | 2.9 | 355 |
| `ash_vents` | 2 1 2 2 2 | 9.7 | 5.0 | 591 |
| `ash_urns` | 1 2 2 2 2 | 11.9 | 4.6 | 642 |
| `ash_tusk` | 2 2 2 2 2 | 6.4 | 4.4 | 398 |
| `ash_caller` | 1 1 2 2 2 | 6.8 | 5.8 | 522 |
| `ash_giant` | 2 1 2 2 2 | 8.5 | 5.1 | 522 |
| `ash_jester` | 2 2 2 2 2 | 8.1 | 5.8 | 578 |
| `ash_treasure` | 2 2 2 2 2 | 9.0 | 3.6 | 692 |
| `ash_cellar` | 1 2 2 2 2 | 11.4 | 5.1 | 632 |
| `ash_telescope` | 2 2 2 2 2 | 9.9 | 5.0 | 555 |
| `ash_salt` | 2 2 2 2 2 | 8.8 | 3.1 | 792 |
| `ash_bandages` | 2 2 2 2 2 | 10.5 | 3.3 | 456 |
| `ash_bricks` | 2 2 1 2 2 | 10.3 | 2.7 | 404 |
| `ash_corals` | 2 2 2 2 2 | 12.0 | 5.1 | 562 |
| `ash_netman` | 1 2 2 2 2 | 6.3 | 4.0 | 435 |
| `ash_friends` | 2 2 2 2 2 | 12.5 | 4.6 | 1084 |
| `ash_runes` | 2 2 2 2 2 | 12.8 | 3.3 | 477 |
| `ash_colliers` | 2 2 2 2 2 | 11.7 | 3.6 | 676 |
| `ash_hammer` | 2 2 2 2 2 | 11.4 | 3.6 | 501 |
| `cit_gate` | 1 2 2 2 2 | 17.0 | 4.7 | 803 |
| `cit_diary` | 2 2 2 2 2 | 10.5 | 5.8 | 1104 |
| `cit_master` | 2 2 2 2 2 | 8.2 | 6.5 | 695 |
| `cit_tower` | 2 2 2 2 2 | 14.6 | 5.1 | 1150 |
| `cit_anchors` | 1 2 2 2 2 | 12.5 | 3.9 | 590 |
| `cit_heart` | 2 2 2 2 2 | 14.5 | 6.1 | 892 |
| `cit_seeds` | 1 2 2 2 2 | 15.7 | 4.4 | 687 |
| `cit_iron` | 2 2 2 2 2 | 11.4 | 3.5 | 458 |
| `cit_clocks` | 2 2 2 2 2 | 15.8 | 5.1 | 675 |
| `cit_heralds` | 2 2 2 2 2 | 10.3 | 4.9 | 930 |
| `cit_band` | 2 2 2 2 2 | 9.3 | 3.8 | 902 |
| `cit_beacon` | 2 2 2 2 2 | 15.7 | 5.4 | 817 |
| `cit_dark` | 0 2 2 2 2 | 14.9 | 10.2 | 1024 |
| `cit_crystals` | 2 2 2 2 2 | 11.5 | 2.6 | 381 |
| `cit_poison` | 2 2 2 2 2 | 11.9 | 3.9 | 440 |
| `cit_altars` | 2 2 2 2 2 | 12.3 | 5.4 | 593 |
| `cit_knight` | 2 2 2 2 2 | 8.1 | 5.0 | 545 |
| `cit_preacher` | 2 2 2 2 2 | 8.7 | 6.1 | 609 |
| `cit_prowler` | 2 2 2 2 2 | 10.5 | 7.9 | 751 |
| `cit_blankets` | 2 2 2 2 2 | 13.9 | 4.6 | 662 |
| `cit_mirrors` | 2 2 2 2 2 | 11.6 | 9.6 | 898 |
| `cit_bread` | 2 2 2 2 2 | 11.0 | 2.3 | 395 |
| `cit_treasure` | 2 2 2 2 2 | 10.9 | 3.4 | 919 |
| `cit_bride` | 2 2 2 2 2 | 12.0 | 4.6 | 931 |
| `cit_telescope` | 2 2 2 2 2 | 12.9 | 5.0 | 703 |
| `cit_novices` | 2 2 2 2 2 | 10.8 | 4.6 | 1043 |
| `cit_puppets` | 2 2 2 2 2 | 10.5 | 6.0 | 586 |
| `cit_beast` | 1 2 2 2 2 | 7.7 | 5.4 | 544 |
| `cit_coal` | 1 2 2 2 2 | 13.0 | 5.1 | 806 |
| `cit_divers` | 1 2 2 2 2 | 12.2 | 4.3 | 999 |
| `cit_forest` | 2 2 2 2 2 | 11.0 | 2.8 | 501 |
| `cit_crest` | 2 2 2 2 2 | 14.1 | 3.4 | 609 |
| `cit_lanterns` | 1 1 2 2 2 | 10.8 | 5.7 | 704 |
| `frost_flags` | 2 1 2 2 2 | 10.5 | 4.9 | 789 |
| `frost_pass` | 2 2 2 2 1 | 8.9 | 4.6 | 730 |
| `frost_gate` | 2 2 2 2 2 | 9.2 | 7.1 | 893 |
| `frost_things` | 2 2 2 2 2 | 10.8 | 3.4 | 739 |
| `frost_sled` | 2 2 2 2 2 | 11.0 | 4.4 | 1244 |
| `frost_edda` | 2 2 2 2 2 | 9.7 | 6.4 | 1009 |
| `frost_heralds` | 2 2 2 2 2 | 10.6 | 5.6 | 1285 |
| `frost_shovels` | 2 2 2 2 2 | 11.1 | 5.6 | 916 |
| `frost_ice` | 2 2 2 2 2 | 10.4 | 5.0 | 963 |
| `frost_bells` | 2 2 2 2 2 | 9.2 | 5.1 | 705 |
| `frost_giant` | 1 1 2 2 2 | 8.0 | 6.0 | 627 |
| `frost_dark` | 1 2 2 2 2 | 9.2 | 9.1 | 1052 |
| `frost_soup` | 2 2 2 2 2 | 9.6 | 4.4 | 1213 |
| `frost_resin` | 2 2 2 2 2 | 11.7 | 5.5 | 984 |
| `frost_stones` | 1 2 2 2 2 | 11.5 | 4.1 | 813 |
| `frost_guestbook` | 2 2 2 2 2 | 9.1 | 4.0 | 1176 |
| `doors_mill` | 2 2 2 2 2 | 15.1 | 9.0 | 1338 |
| `doors_archive` | 2 2 2 2 2 | 14.4 | 4.9 | 650 |
| `doors_belfry` | 2 2 2 2 2 | 14.2 | 6.9 | 1013 |
| `doors_bath` | 2 2 2 2 2 | 15.2 | 5.4 | 733 |
| `doors_boathouse` | 2 2 2 2 2 | 14.6 | 6.8 | 944 |
| `doors_chainforge` | 2 1 1 2 2 | 15.1 | 5.3 | 838 |
| `doors_kiln` | 1 2 2 2 1 | 16.3 | 9.0 | 1144 |
| `doors_lodge` | 1 1 2 2 1 | 13.9 | 6.8 | 875 |
| `doors_dough` | 2 2 2 2 2 | 9.9 | 4.9 | 1349 |
| `doors_collector` | 2 2 2 2 2 | 9.2 | 7.4 | 1020 |
| `doors_books` | 2 2 2 2 2 | 14.3 | 3.9 | 781 |
| `doors_night` | 2 2 2 2 2 | 12.9 | 8.3 | 1144 |
| `doors_stove` | 1 2 2 2 2 | 13.8 | 5.1 | 809 |
| `doors_couriers` | 2 2 2 2 2 | 11.4 | 5.5 | 1216 |
| `doors_links` | 2 2 2 2 1 | 9.6 | 3.6 | 694 |
| `doors_toys` | 0 2 2 2 2 | 10.1 | 4.8 | 910 |
| `sands_trail` | 2 2 2 2 2 | 9.0 | 5.5 | 883 |
| `sands_lampers` | 2 2 2 2 2 | 9.0 | 4.1 | 1260 |
| `sands_mirrors` | 2 2 2 2 2 | 8.1 | 4.3 | 808 |
| `sands_marshal` | 2 2 2 2 2 | 9.9 | 5.8 | 923 |
| `sands_lamps` | 2 2 2 2 2 | 12.5 | 5.4 | 1214 |
| `sands_nesrin` | 2 2 2 2 2 | 9.8 | 8.3 | 1208 |
| `sands_village` | 2 2 2 2 2 | 8.8 | 3.0 | 672 |
| `sands_polish` | 2 2 2 2 2 | 8.0 | 4.8 | 1368 |
| `sands_well` | 2 2 2 2 2 | 9.6 | 5.0 | 1021 |
| `sands_chains` | 2 2 2 2 2 | 8.7 | 4.5 | 748 |
| `sands_moth` | 2 2 2 2 2 | 6.9 | 6.8 | 761 |
| `sands_traders` | 2 2 2 2 2 | 7.7 | 4.1 | 1197 |
| `sands_dark` | 2 2 2 2 2 | 10.8 | 9.3 | 1112 |
| `sands_polishing` | 1 2 2 2 2 | 11.2 | 6.1 | 971 |
| `sands_handles` | 2 2 2 2 2 | 10.9 | 7.1 | 1238 |
| `sands_colors` | 2 2 2 2 2 | 8.2 | 4.5 | 869 |
| `chain_tracks` | 2 2 2 2 2 | 9.8 | 4.9 | 981 |
| `chain_frauke` | 2 2 2 2 2 | 9.8 | 4.8 | 976 |
| `chain_foreman` | 2 2 2 2 2 | 8.4 | 5.5 | 695 |
| `chain_letters` | 2 2 2 2 2 | 10.7 | 5.3 | 1086 |
| `chain_home` | 2 2 2 2 2 | 8.3 | 3.9 | 1362 |
| `chain_nail` | 2 2 2 2 2 | 7.8 | 6.5 | 965 |
| `chain_break` | 2 2 2 2 2 | 8.6 | 5.8 | 903 |
| `chain_crew` | 2 2 2 2 2 | 9.9 | 5.1 | 1609 |
| `chain_night` | 2 2 2 2 2 | 9.3 | 7.9 | 1062 |
| `chain_rivets` | 2 2 2 2 2 | 11.4 | 5.9 | 1112 |
| `chain_worm` | 1 2 2 2 2 | 7.3 | 5.0 | 648 |
| `chain_workshop` | 1 1 2 2 2 | 12.7 | 3.2 | 1346 |
| `chain_lanterns` | 2 2 2 2 2 | 10.1 | 6.1 | 1076 |
| `sea_pilot` | 2 2 2 2 2 | 10.7 | 5.0 | 1558 |
| `sea_net` | 2 2 2 2 2 | 11.0 | 5.5 | 973 |
| `sea_bells` | 2 2 2 2 2 | 11.0 | 4.8 | 932 |
| `sea_keel` | 2 2 2 2 2 | 12.0 | 3.8 | 798 |
| `sea_beacon` | 2 2 2 2 2 | 11.8 | 4.5 | 911 |
| `sea_runa` | 2 2 2 2 2 | 9.7 | 6.5 | 1066 |
| `sea_nephews` | 2 2 2 2 2 | 8.7 | 5.1 | 1444 |
| `sea_bottles` | 2 2 2 2 2 | 8.8 | 3.6 | 909 |
| `sea_dill` | 2 2 2 2 2 | 10.4 | 5.0 | 1772 |
| `sea_crab` | 2 2 2 2 2 | 8.0 | 4.3 | 561 |
| `sea_families` | 2 2 2 2 2 | 7.4 | 3.6 | 1277 |
| `sea_lures` | 2 2 2 2 2 | 9.0 | 3.6 | 722 |
| `sea_amber` | 2 2 2 2 2 | 12.5 | 6.9 | 1044 |
| `sea_dark` | 2 2 2 2 2 | 11.1 | 10.5 | 1463 |
| `sea_sailmakers` | 2 2 2 2 2 | 11.0 | 5.6 | 1448 |
| `sea_charts` | 1 2 2 2 2 | 11.2 | 5.1 | 908 |
| `sea_hearts` | 2 2 2 2 2 | 9.8 | 6.1 | 1115 |
| `cellar_knocks` | 2 2 2 2 2 | 10.2 | 5.8 | 1198 |
| `cellar_crier` | 2 2 2 2 2 | 10.9 | 2.0 | 651 |
| `cellar_bell` | 2 2 2 2 2 | 8.9 | 5.9 | 842 |
| `cellar_oven` | 2 2 2 1 2 | 13.9 | 6.0 | 1231 |
| `cellar_walk` | 2 2 2 2 2 | 10.8 | 4.5 | 1222 |
| `cellar_osric` | 2 2 2 2 1 | 10.2 | 6.3 | 1087 |
| `cellar_seekers` | 2 2 2 2 2 | 9.5 | 5.9 | 1610 |
| `cellar_files` | 2 2 2 2 2 | 10.2 | 4.0 | 890 |
| `cellar_hinges` | 2 2 2 2 2 | 12.5 | 5.9 | 1374 |
| `cellar_beams` | 2 2 2 2 2 | 7.3 | 4.0 | 733 |
| `cellar_dark` | 2 2 2 2 2 | 9.4 | 7.6 | 878 |
| `cellar_family` | 2 2 2 2 2 | 9.2 | 3.6 | 748 |
| `cellar_bats` | 2 2 2 2 2 | 10.5 | 4.8 | 1099 |
| `cellar_moss` | 1 1 2 2 1 | 10.9 | 5.2 | 973 |
| `cellar_hatches` | 1 2 2 2 2 | 13.6 | 5.7 | 1077 |
| `cellar_locks` | 2 2 2 2 2 | 10.0 | 5.5 | 1638 |
| `morning_trail` | 2 2 2 2 2 | 9.8 | 5.0 | 920 |
| `morning_looms` | 1 2 2 2 2 | 10.6 | 5.0 | 867 |
| `morning_witness` | 2 2 2 2 2 | 12.9 | 6.9 | 2358 |
| `morning_bell` | 1 2 2 2 2 | 11.9 | 5.4 | 1118 |
| `morning_lantern` | 2 2 2 2 2 | 10.7 | 4.0 | 902 |
| `morning_albrecht` | 2 2 2 2 2 | 9.8 | 6.0 | 983 |
| `morning_scarecrow` | 2 2 2 2 2 | 9.3 | 5.5 | 926 |
| `morning_apples` | 2 2 2 2 2 | 11.4 | 4.9 | 1075 |
| `morning_bells` | 2 2 2 2 2 | 8.8 | 4.9 | 991 |
| `morning_beacon` | 2 2 2 2 2 | 13.3 | 6.5 | 1371 |
| `morning_dark` | 2 2 2 2 2 | 10.7 | 10.5 | 1247 |
| `morning_names` | 2 2 2 2 2 | 11.1 | 6.6 | 1205 |
| `morning_sleepless` | 2 2 2 2 2 | 10.2 | 4.5 | 795 |
| `morning_glass` | 2 2 2 2 2 | 11.1 | 4.6 | 875 |
| `morning_roses` | 1 2 2 2 2 | 11.2 | 5.0 | 921 |
| `morning_nap` | 2 2 2 2 2 | 8.5 | 4.4 | 1517 |
| `hunt_houndmaster` | 1 2 2 2 1 | 19.1 | 4.1 | 1148 |
| `hunt_banner` | 2 2 2 2 2 | 13.4 | 3.8 | 1197 |
| `hunt_shield` | 2 2 2 2 2 | 13.1 | 2.4 | 997 |
| `hunt_drummer` | 2 2 2 2 0 | 18.7 | 5.1 | 1480 |
| `hunt_ferryman` | 2 1 2 2 2 | 11.9 | 3.4 | 1159 |
| `hunt_surgeon` | 2 2 2 2 2 | 19.4 | 4.0 | 1239 |
| `hunt_powder` | 2 0 2 2 2 | 15.0 | 3.7 | 1217 |
| `hunt_chainer` | 2 2 2 2 2 | 13.1 | 3.0 | 1170 |
| `hunt_watcher` | 2 1 2 2 2 | 19.2 | 2.9 | 1159 |
| `hunt_twins` | 1 2 2 2 1 | 20.1 | 3.1 | 1153 |
| `hunt_quarter` | 1 2 1 2 2 | 16.4 | 3.5 | 1279 |
| `hunt_last` | 2 1 2 2 2 | 14.9 | 4.1 | 2347 |

## F. Nicht prüfbar

- Wie oft und wie lange echte Menschen spielen und verlieren (Roboter, umgerechnet).
- Die Härte ist mit Grundausrüstung gemessen. Mit der Ausrüstung, die man dann wirklich trägt, ist alles deutlich leichter (Laufbahn im ersten Bericht).

## Für den Lead (Nachprüfung)

- **`c_close` ist nicht vertont.** Auch `f_open`, `f_close`, `f_sands`, `j_open` und die `b_*`-Filme haben nur Untertitel. Sollte `c_close` noch gesprochen werden, passt der Text jetzt.
- **Begleiter:** Der Ausgleich für Aldric, Ilvara und Renn gilt in allen Aufträgen, nicht nur in den Aschelanden. Freie Expeditionen sind unverändert.
- **Wächter** gewinnt mit Grundausrüstung am seltensten (500 von 542), am seltensten `ash_glass` mit 1 von 8 weiteren Läufen. Mit 30 % mehr Kraft und Leben, also schon mäßiger Ausrüstung, sind es dort 7 von 8, mit 60 % alle. An der Klasse ist nichts geändert.
- **Onnos Neffen und die Segelmacher** sind schon unterwegs, bevor Sönke besiegt ist, obwohl „niemand hinausfahren darf“. Lesbar als Leichtsinn, deshalb gelassen.
- **Aufträge für Fassungsnotizen:** Begleiter-Ausgleich, Dunkle Stunde und falscher Priester sind für Spieler spürbar.
