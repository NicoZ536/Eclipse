# Fehlersuche P5: Karten und Objekte in Wald, Valtheris, Unterstadt, Heiligtum, Nebelmeer, Himmelskette, Türen und Prolog

Zweig `claude/fehler-karten-1`, Ausgangsstand `9cb81dd`. Auftrag: `fehlersuche-auftrag.md`, Teil „Karten und Objekte 1“.

**Womit geprüft** (Kürzel in den Tabellen):

- **M** Vollmessung am gezeichneten Modell, `tests/karten.messen.ts`: steckt, schwebt, versunken, luft (unsichtbares Hindernis), durch (sieht fest aus, hält niemanden auf), ufer, pfosten, weg (Räume, Truhen, Aufträge erreichbar, Umwege), leer, licht (Schein ohne Quelle).
- **V** Suche nach still verlorenen Wahrzeichen, `tests/karten.verloren.ts`.
- **B** Raumbild in der echten Spielansicht (`e2e/orte.mjs`, 900×615, weiter Ausschnitt), auf Bögen durchgesehen, Verdächtiges vergrößert.
- **T** Test in der Suite.

Spalte „vorher → nachher“: Funde der Vollmessung am Ausgangsstand und am Endstand mit demselben Startwert. Was am Endstand übrig ist, ist nach Arten bewertet und unter „Für gut befunden“ erklärt. Jeder Raum der Auftragskarten wurde im Bild angesehen; nach der letzten Änderung an den Karten wurden die 29 Räume neu aufgenommen, die sich seitdem unterschieden. Den Haken setzt eine andere Session.

## 1. Funde

| Nr. | Wo | Was | Ursache | Behoben in | Nachgeprüft |
|---|---|---|---|---|---|
| 1 | alle sechs Gebiete (Heiligtum 264, Nebelmeer 97 Stellen allein in Aufträgen) | Holzstapel, Säcke, Boote, Staffeleien, Treppen, Festtafeln: Der Held läuft hindurch | Szenen stellen sie ohne Körper auf | `gen/firm.ts`, `data/colliders.ts`: Körper überall dort, wo er keinen Weg, kein Ding und keinen Startplatz versperrt | M, T `karten.regeln`, `world.colliders` |
| 2 | Kette, Valtheris, Wald | Aufbauten ragen halb über die Abbruchkante und schweben | Rücken beim Aufräumen prüfte den Untergrund nicht | `gen/trim.ts` `foothold` | M, B, T `karten.regeln` |
| 3 | Kette | Kisten und Fässer stehen im Geländer | kein Abstand zur Kante | `gen/trim.ts` `brim` | M, B |
| 4 | Wald, Valtheris, Unterstadt, Nebelmeer, Heiligtum | Beete, Bottiche, Betten, halb auch Brunnen, Kerzen halb oder ganz im Flachwasser | Tümpel und Einrichtung entstehen unabhängig voneinander | `gen/shore.ts` `dryFeet`: Das Wasser weicht | M, B, T `karten.regeln` |
| 5 | alle | Pfosten von Wäscheleinen und Wimpeln stecken in Tischen, Bögen, Bottichen | Umriss der Leine kannte die Pfosten nicht | `gen/trim.ts` `poles` | M, T `world.overlap` |
| 6 | Nebelmeer, Heiligtum | Poller, Stege, Bojen, Netze stehen am Grund statt am Spiegel; Boote an Land schweben | eine Höhenregel für alles | `render/environment/field.ts` | B |
| 7 | Prolog | Flachwasser leuchtet nachts wie am Tag | fehlende Nachtfarbe | `theme.ts`, `ground.ts` | B |
| 8 | Türen Jägerhaus, Bad, Bootshaus | Lücken in der Hauswand | Wandstücke wichen Requisiten | `borders/hall.ts`, Kamin des Jägerhauses vorgerückt | B, T `world.doors` |
| 9 | Heiligtum, Nebelmeer, Kette | namensgebende Dinge fehlen still (Hütten, Boote, Glockenturm, letzte Laterne, Brunnen, Netzgestelle …) | Platz belegt, Szene gab ohne Meldung auf | `wasser_kit.ts`, `citadel_halls.ts`, `heights_kit.ts` suchen Ersatzplatz oder kleineres Stück; Einzelräume | V: Räume mit fehlendem Stück Heiligtum 82 → 21, Nebelmeer 35 → 5, Kette 17 → 6. Wald (59), Valtheris (29 → 28) und Unterstadt (3) praktisch unverändert, siehe „Für gut befunden“; B |
| 10 | Aufträge mit Erzbahn | Gleise brechen, Stücke liegen bis 1 m daneben | Aufräumen schob einzelne Stücke zur Seite | `trim.ts` `inLine`, `room.ts`: Stücke rutschen nur längs | B, T `karten.regeln` |
| 11 | alle | Lichtschein ohne Lampe | entfernte Dinge ließen ihr Licht zurück | `canvas.ts` `removeProps`, `trim.ts` `swap`; Hexenring im Wasser | M |
| 12 | Unterstadt, Ereignis „Klopfzeichen“ | drei Runenplatten berühren sich (bekannt aus `karten-frei-2.md`) | Abstand 2 m bei 2,2 m Breite | `data/events/under.ts` | M |
| 13 | freie Karten Valtheris (13-06, 6-10, 7-02, 7-10, 15-10 …) | Bottich, Bett, Schutt füllen die Öffnung des Torbogens | Ersatzwahrzeichen wurde über die Einrichtung gestellt | `free_kit.ts` `crown`: ein Bogen nur mit freier Öffnung | B, T `karten.regeln` |
| 14 | freie Karten Unterstadt (2-17, 5-08, 9-00) | Kamin und Regale hinter der Raummauer, Bogen quer über der Mauer | Einrichtung wurde in den Rand gestellt | `free_kit.ts` `INDOORS`, `undercity_alone.ts` | M, B |
| 15 | Unterstadt | unter dem Keller strahlt heller Himmel | Tiefe nahm die Farbe der Tagesgebiete | `liquids.ts` | B |
| 16 | fast alle Karten | Am Kartenrand endet das Gelände im Bild: glatte, leere Flächen | Gelände reichte 8 m über die Karte, sichtbar sind bis 13 m, bei weitem Zoom 20 m | `ground.ts` | B, gemessen an 380 Karten |
| 17 | Nebelmeer | waagerechte Naht im Wasser neben Wattwegen | Flutfläche und Meer maßen den Uferabstand verschieden | `liquids.ts` `tideSheet` | B |
| 18 | Nebelmeer (2-11) | Strudel dreht über Kai und Pflaster | Abstand zum Land nur 5 m bei 9 m Halbmesser | `sim/world/sea/index.ts` | B |
| 19 | Nebelmeer, Heiligtum | Schilf wächst mitten aus Dielen | verstreut ohne Blick auf den Boden | `trim.ts` `beds` | B |
| 20 | alle | eingefasste Blumenbeete liegen ineinander (47 Stellen) | gelten als Bewuchs, der sich berühren darf | `trim.ts` `beds` | B |
| 21 | Heiligtum, Nebelmeer (1-02, 4-10) | Boot liegt quer über der Beckenkante | zu groß oder zu nah am Rand | `trim.ts` `moored` | B |
| 22 | Kette, „Schlackehalde“ | Glutbecken reißt den Plattformrand auf | zu weit außen | `skychain_alone.ts` | B |
| 23 | Nebelmeer, `sea_pilot` | Schriftstück liegt unter dem Anleger | Anleger kommt nach der Einrichtung dazu | `trim.ts` | T `world.overlap` |
| 24 | freie Karten Valtheris (18-13) | vereiste Tür steht im Bach | Türhaus fehlte in der Uferregel | `shore.ts` | M |
| 25 | `ash_hammer` „Die Kohlenluke“ und andere enge Räume | große Gegner entstehen in einer Nische ohne Ausweg | Suche nach dem Startplatz endete nach 8 m | `sim/world/footing.ts`: 14 m | T `world.spawns` |
| 26 | Wald, freie Karten 9014, 9016 | Hängestellen am Rand (bekannt) | mit den Regeln oben verschwunden | – | Probe „kommt durch jede Lücke“ auf beiden Karten |
| 27 | Wald, Startwert 1804785687 | „Kein begehbarer Weg“ (bekannt, einmal) | nicht mehr auslösbar: freie Karte und alle 34 Aufträge mit diesem Startwert haben jeden Raum und jedes Ziel erreichbar. Die Meldung kommt aus dem Spielroboter und erscheint auch, wenn ein Raum sich im Kampf schließt | – | M, Probe „kommt durch jede Lücke“ |
| 28 | Heiligtum, Nebelmeer (`world.ways`, `world.quests` sea_lures) | Durchgang zugestellt, 140 m statt 50 m Weg | Nebenwirkung von Nr. 3: ein gerückter Fels stand in der Lücke | `trim.ts` `brim` mit Wegprobe | T `world.ways`, `world.quests` |
| 29 | Heiligtum „Einkehr der Pilger“ | Geländer quer in der Mündung des Stegs | Randsaum kannte die Ausgänge nicht | `sanctum_own.ts` `hem` | B |
| 30 | Heiligtum, Valtheris | Ringbecken und Kanäle zerrissen | Nebenwirkung von Nr. 4: Tafeln und Kerzen legten weite Becken trocken | `shore.ts`: In weiten Becken weicht das Kleinzeug oder alles bleibt | B |
| 31 | Kette (`chain_letters`, `chain_worm`, `chain_night`) | zwei Geländer laufen ineinander | zwischen Loch und Außenkante blieb ein Sims von einem Feld | `heights_kit.ts` `crumble` | B, T `world.climb` |
| 32 | früher Morgen, Heiligtum | Karte unterscheidet sich zu stark von der Tageskarte | Nachlese lief ein zweites Mal über alles | `trim.ts` | T `world.early` |
| 33 | Zuflucht, Bekanntes aus dem Auftrag: glatte Bodenkacheln in `altar.mjs quer` | kein Fehler des Spiels | `altar.mjs` unterdrückt das Zeichnen zwischen den Aufnahmen und damit das einmalige Backen der Bodenmuster. In derselben App ohne diese Bremse zeichnet niedrige Stufe Pflaster, kein Gerät sieht die Kacheln | – | B im echten Spiel, niedrig und hoch |
| 34 | Wald | winzige Pfützenreste mitten auf dem Weg | Wege übermalen Tümpel bis auf ein paar Felder | `shore.ts` `drain`: Reste unter 7 Feldern verschwinden, zweiter Durchgang am Ende | M, B, T `karten.regeln` |
| 35 | Wald (gemeldete Stellen), alle Gebiete | Zäune, Kisten, Fässer, Schilder und Tafeln stehen im Flachwasser oder auf der Uferkante | Wege und Tümpel legen sich erst nach dem Aufstellen darüber | `gen/ashore.ts`: rückt sie an Land, meidet Tore, Hänge und Sonnentücher und prüft den Weg; ohne Platz entfällt das Stück. Im Nebelmeer nur Aufzeichnungen, dort stehen Kisten im Watt mit Absicht | M (ufer), B, T `karten.regeln` |

## 2. Auftragskarten

Jeder Auftrag mit Startwert 7, jeder Raum im Bild. Gebiet = Schauplatz. Alle Karten: M, V, B, T.

159 Aufträge, 1040 Räume.

### Wald

| Auftrag | Räume im Bild | vorher | nachher | nachgeprüft |
|---|---|---|---|---|
| Die Wegsteine (`woods_fog`) | 9 | schwebt 4, versunken 16 | schwebt 1, versunken 15 | M, B · N5 ☑ B |
| Die verschwundenen Holzfäller (`woods_cutters`) | 9 | sauber | licht 1 | M, B · N5 ☑ B |
| Der Rabenjäger (`woods_hunter`) | 9 | sauber | licht 1 | M, B · N5 ☑ B |
| Die Dornensiegel (`woods_thorns`) | 8 | sauber | licht 1 | M, B · N5 ☑ B |
| Der Hohle Hirsch (`woods_stag`) | 9 | versunken 2 | versunken 2, licht 1 | M, B · N5 ☑ B |
| Der verlorene Postsack (`woods_letters`) | 7 | luft 2 | luft 2 | M, B · N5 ☑ B |
| Kräuter für Maera (`woods_herbs`) | 7 | sauber | sauber | M, B · N5 ☑ B |
| Die gefangenen Fuhrleute (`woods_wagon`) | 7 | durch 1 | licht 1 | M, B · N5 ☑ B |
| Mehl für den Hof (`woods_flour`) | 6 | sauber | sauber | M, B · N5 ☑ B |
| Tallas Späher (`woods_scouts`) | 6 | sauber | sauber | M, B · N5 ☑ B |
| Unruhige Gräber (`woods_graves`) | 6 | sauber | licht 1 | M, B · N5 ☑ B |
| Faule Wurzeln (`woods_roots`) | 8 | sauber | sauber | M, B · N5 ☑ B |
| Graumähne (`woods_greymaw`) | 8 | sauber | licht 1 | M, B · N5 ☑ B |
| Die Nebelfrau (`woods_piper`) | 7 | durch 2 | durch 1, ufer 2, licht 1 | M, B · N5 ☑ B |
| Balken für den Hof (`valtheris_carpenters`) | 6 | durch 1 | sauber | M, B · N5 ☑ B |
| Honig gegen Husten (`valtheris_honey`) | 7 | sauber | sauber | M, B · N5 ☑ B |
| Der Weg zu uns (`valtheris_ambush`) | 7 | sauber | sauber | M, B · N5 ☑ B |
| Post für den Hof (`valtheris_post`) | 6 | sauber | sauber | M, B · N5 ☑ B |
| Der Wilderer (`valtheris_poacher`) | 7 | sauber | sauber | M, B · N5 ☑ B |
| Harz für das Boot (`sanctum_resin`) | 7 | sauber | licht 1 | M, B · N5 ☑ B |
| Nur kurz Pilze sammeln (`sanctum_mushrooms`) | 7 | luft 43, weg 1 | weg 1, licht 1 | M, B · N5 ☑ B |
| Keine Kohle mehr (`ash_colliers`) | 6 | sauber | sauber | M, B · N5 ☑ B |
| Risse im Wald (`cit_forest`) | 7 | schwebt 21, versunken 12, durch 5 | schwebt 13, versunken 12 | M, B · N5 ☑ B |
| Holz, das im Schnee brennt (`frost_resin`) | 7 | durch 6 | leer 1, licht 1 | M, B · N5 ☑ B |
| Licht in der Mühle (`doors_mill`) | 9 | schwebt 1 | leer 1, licht 1 | M, B · N5 ☑ B |
| Die geschwärzte Zeile (`doors_lodge`) | 8 | sauber | sauber | M, B · N5 ☑ B |
| Der alte Sauerteig (`doors_dough`) | 6 | sauber | licht 1 | M, B · N5 ☑ B |
| Der Brennholzeintreiber (`doors_collector`) | 7 | luft 3, durch 4 | luft 4 | M, B · N5 ☑ B |
| Griffe für die Kurbeln (`sands_handles`) | 6 | sauber | leer 1 | M, B · N5 ☑ B |
| Moos unter den Sohlen (`cellar_moss`) | 6 | versunken 1, luft 39 | versunken 1 | M, B · N5 ☑ B |
| Rosen für den Garten (`morning_roses`) | 6 | sauber | sauber | M, B · N5 ☑ B |
| Der Mann mit den Hunden (`hunt_houndmaster`) | 7 | sauber | sauber | M, B · N5 ☑ B |
| Jubeln auf Befehl (`hunt_banner`) | 6 | sauber | leer 1 | M, B · N5 ☑ B |
| Dorthin, wo ich damals stand (`hunt_last`) | 7 | sauber | leer 1 | M, B · N5 ☑ B |

### Valtheris

| Auftrag | Räume im Bild | vorher | nachher | nachgeprüft |
|---|---|---|---|---|
| Ein Lager in der Stadt (`valtheris_camp`) | 6 | sauber | sauber | M, B · N5 ☑ B |
| Die Stadtchronik (`valtheris_chronicle`) | 7 | schwebt 1, durch 3 | sauber | M, B · N5 ☑ B |
| Die Mauerhauptfrau (`valtheris_wall`) | 7 | schwebt 10, versunken 1, luft 7, durch 1 | schwebt 1, versunken 1, luft 4 | M, B · N5 ☑ B |
| Ein Portal am Marktplatz (`valtheris_market`) | 6 | luft 2 | luft 2, ufer 1 | M, B · N5 ☑ B |
| Die Torsiegel (`valtheris_seals`) | 7 | luft 1 | luft 1 | M, B · N5 ☑ B |
| Der Gefallene Wächter (`valtheris_guardian`) | 5 | schwebt 20, luft 13, durch 2 | schwebt 1, luft 13 | M, B · N5 ☑ B |
| Erz für Brannoc (`valtheris_ore`) | 6 | luft 6 | luft 4 | M, B · N5 ☑ B |
| Drei vergessene Namen (`valtheris_names`) | 6 | sauber | sauber | M, B · N5 ☑ B |
| Die letzte Vorstellung (`valtheris_theatre`) | 6 | luft 2, durch 3 | luft 2 | M, B · N5 ☑ B |
| Drei Brüder und ein Esel (`valtheris_brothers`) | 6 | luft 6 | leer 1 | M, B · N5 ☑ B |
| Steine für die Hofmauer (`valtheris_masons`) | 8 | luft 13, durch 1 | sauber | M, B · N5 ☑ B |
| Buchstaben aus Blei (`valtheris_printers`) | 6 | luft 5 | luft 5, pfosten 2 | M, B · N5 ☑ B |
| Risse im Boden (`valtheris_rifts`) | 7 | schwebt 1, luft 1 | luft 1 | M, B · N5 ☑ B |
| Karhaz’ Banner (`valtheris_banners`) | 6 | luft 2 | luft 1 | M, B · N5 ☑ B |
| Ein sehr alter Jahrgang (`valtheris_wine`) | 7 | durch 4 | luft 1 | M, B · N5 ☑ B |
| Seife für alle (`valtheris_soap`) | 7 | luft 2 | luft 2 | M, B · N5 ☑ B |
| Der Kerkermeister (`valtheris_jailer`) | 7 | versunken 1, luft 1, durch 1 | versunken 1, luft 1, durch 1 | M, B · N5 ☑ B |
| Der Nimmersatt (`valtheris_glutton`) | 5 | sauber | luft 24 | M, B · N5 ☑ B |
| Vierzig Leute vor dem Tor (`valtheris_gate`) | 6 | sauber | sauber | M, B · N5 ☑ B |
| Ritter ohne Schlaf (`valtheris_knights`) | 6 | durch 1 | sauber | M, B · N5 ☑ B |
| Corvins Kundschaft (`valtheris_traders`) | 6 | sauber | leer 1 | M, B · N5 ☑ B |
| Risse im Aquädukt (`valtheris_aqueduct`) | 7 | schwebt 13, durch 1 | schwebt 2, durch 1 | M, B · N5 ☑ B |
| Der Koloss (`valtheris_giant`) | 5 | schwebt 2 | schwebt 1 | M, B · N5 ☑ B |
| Brannoc sucht Werkzeug (`valtheris_tools`) | 5 | luft 2 | sauber | M, B · N5 ☑ B |
| Elf Kinder, ein Holzpferd (`valtheris_toys`) | 6 | luft 25 | luft 15 | M, B · N5 ☑ B |
| Ein Licht für Verirrte (`valtheris_beacon`) | 5 | luft 1 | sauber | M, B · N5 ☑ B |
| Schilde für den Sandplatz (`valtheris_shields`) | 6 | sauber | sauber | M, B · N5 ☑ B |
| Der tote Richter (`valtheris_court`) | 7 | sauber | sauber | M, B · N5 ☑ B |
| Corvins Kasse (`valtheris_corvin`) | 5 | luft 1 | luft 1 | M, B · N5 ☑ B |
| Der Totengräber (`sanctum_gravedigger`) | 6 | sauber | sauber | M, B · N5 ☑ B |
| Drei Bücher über Wasser (`sanctum_books`) | 5 | durch 2 | sauber | M, B · N5 ☑ B |
| Gefahr am Marktplatz (`sanctum_market`) | 6 | luft 25 | luft 4 | M, B · N5 ☑ B |
| Brannocs alte Freunde (`ash_friends`) | 6 | schwebt 2 | sauber | M, B · N5 ☑ B |
| Die roten Steine (`ash_runes`) | 6 | schwebt 18, luft 6 | schwebt 1, luft 6 | M, B · N5 ☑ B |
| Bilder für Ysoldes Buch (`cit_crest`) | 5 | versunken 1, durch 3 | versunken 1 | M, B · N5 ☑ B |
| Wer löscht hier das Licht? (`doors_archive`) | 8 | sauber | leer 1 | M, B · N5 ☑ B |
| Wo jemand zurückklopft (`doors_belfry`) | 9 | schwebt 1, luft 5, durch 1 | leer 1 | M, B · N5 ☑ B |
| Umzug mit Büchern (`doors_books`) | 6 | sauber | leer 1 | M, B · N5 ☑ B |
| Die Nacht im Färberviertel (`doors_night`) | 6 | sauber | sauber | M, B · N5 ☑ B |
| So breit ist kein Fluss (`chain_workshop`) | 7 | luft 2, durch 1 | leer 1 | M, B · N5 ☑ B |
| Stoff für neue Segel (`sea_sailmakers`) | 6 | durch 3 | pfosten 1 | M, B · N5 ☑ B |
| Frische Luft (`cellar_hatches`) | 6 | sauber | sauber | M, B · N5 ☑ B |
| Ein Tor als Schild (`hunt_shield`) | 7 | sauber | sauber | M, B · N5 ☑ B |
| Zweitausend im Takt (`hunt_drummer`) | 6 | durch 4 | sauber | M, B · N5 ☑ B |

### Unterstadt

| Auftrag | Räume im Bild | vorher | nachher | nachgeprüft |
|---|---|---|---|---|
| Dreimal kurz (`cellar_knocks`) | 6 | luft 11, durch 1 | luft 10 | M, B · N5 ☑ B |
| Der lauteste Mann der Stadt (`cellar_crier`) | 7 | durch 2 | sauber | M, B · N5 ☑ B |
| Wer hat die Essensglocke? (`cellar_bell`) | 6 | sauber | sauber | M, B · N5 ☑ B |
| Frisches Brot (`cellar_oven`) | 7 | luft 1, durch 2 | luft 1, leer 1 | M, B · N5 ☑ B |
| Alle an die Hand (`cellar_walk`) | 7 | durch 4 | sauber | M, B · N5 ☑ B |
| Osric, der Ratsherr (`cellar_osric`) | 6 | luft 1 | luft 1 | M, B · N5 ☑ B |
| Dreimal dieselbe Karte (`cellar_seekers`) | 7 | luft 1 | luft 2, leer 1 | M, B · N5 ☑ B |
| Akten, Akten, Akten (`cellar_files`) | 6 | sauber | sauber | M, B · N5 ☑ B |
| Drei Türen quietschen (`cellar_hinges`) | 6 | durch 2 | sauber | M, B · N5 ☑ B |
| Der Balkendieb (`cellar_beams`) | 6 | luft 10, durch 1 | sauber | M, B · N5 ☑ B |
| Wo keine Kerze brennt (`cellar_dark`) | 6 | sauber | sauber | M, B · N5 ☑ B |
| Besuch für Familie Lindner (`cellar_family`) | 6 | durch 3 | sauber | M, B · N5 ☑ B |
| Fledermäuse in den Glocken (`cellar_bats`) | 6 | luft 3, durch 4 | luft 3 | M, B · N5 ☑ B |
| Urgroßvaters Schlösser (`cellar_locks`) | 6 | luft 1 | luft 1 | M, B · N5 ☑ B |

### Heiligtum

| Auftrag | Räume im Bild | vorher | nachher | nachgeprüft |
|---|---|---|---|---|
| Die alten Schleusen (`sanctum_sluices`) | 8 | versunken 14, durch 5 | versunken 14, durch 1, ufer 1 | M, B · N5 ☑ B |
| Der rote Schal (`sanctum_brother`) | 8 | versunken 1, luft 1, durch 1 | versunken 1, ufer 1 | M, B · N5 ☑ B |
| Der Oberpriester (`sanctum_priest`) | 8 | versunken 3 | versunken 2 | M, B · N5 ☑ B |
| Elins Hefte (`sanctum_notebooks`) | 8 | durch 8 | sauber | M, B · N5 ☑ B |
| Die drei Glocken (`sanctum_bells`) | 7 | versunken 3, luft 1, durch 1 | luft 2 | M, B · N5 ☑ B |
| Das Ertrunkene Orakel (`sanctum_oracle`) | 6 | versunken 12 | versunken 12, leer 1 | M, B · N5 ☑ B |
| Verkauft ist verkauft (`sanctum_pearls`) | 6 | luft 2, durch 3 | luft 2, durch 2 | M, B · N5 ☑ B |
| Wasser für die Toten (`sanctum_water`) | 6 | luft 1, durch 1 | luft 1, ufer 1 | M, B · N5 ☑ B |
| Das leere Boot (`sanctum_fishers`) | 6 | versunken 2, luft 7, durch 19 | versunken 2, luft 8 | M, B · N5 ☑ B |
| Sie wollten nur beten (`sanctum_pilgrims`) | 7 | versunken 2, durch 17 | versunken 4, durch 5 | M, B · N5 ☑ B |
| Ysoldes Zeichner (`sanctum_painters`) | 6 | durch 65 | sauber | M, B · N5 ☑ B |
| Altäre in der Tiefe (`sanctum_altars`) | 7 | durch 1 | luft 1 | M, B · N5 ☑ B |
| Eiskalte Kristalle (`sanctum_crystals`) | 7 | schwebt 3, versunken 7, durch 3 | versunken 6, ufer 1 | M, B · N5 ☑ B |
| Der Fährmann (`sanctum_ferryman`) | 6 | versunken 3, durch 5 | versunken 1 | M, B · N5 ☑ B |
| Der falsche Priester (`sanctum_liar`) | 6 | durch 2 | sauber | M, B · N5 ☑ B |
| Der Muschelriese (`sanctum_shell`) | 6 | luft 3, durch 3 | ufer 1 | M, B · N5 ☑ B |
| Ysoldes großer Ausflug (`sanctum_visit`) | 6 | versunken 12, durch 3 | versunken 15, ufer 2 | M, B · N5 ☑ B |
| Corvins Lieferung (`sanctum_boat`) | 5 | versunken 5, luft 2, durch 5 | luft 3, ufer 1 | M, B · N5 ☑ B |
| Ein Dach für die Schmiede (`sanctum_copper`) | 6 | durch 5 | sauber | M, B · N5 ☑ B |
| Schwarzes Wasser (`sanctum_blackwater`) | 6 | schwebt 1, versunken 5 | versunken 4, luft 2 | M, B · N5 ☑ B |
| Ein Paar für die Kapelle (`sanctum_wedding`) | 7 | versunken 1, durch 2 | versunken 1 | M, B · N5 ☑ B |
| Die Orgel, die nie schläft (`sanctum_organ`) | 8 | versunken 3, durch 2 | versunken 3, ufer 1 | M, B · N5 ☑ B |
| Decken für die Neuen (`sanctum_blankets`) | 9 | durch 7 | sauber | M, B · N5 ☑ B |
| Corvin zählt nach (`sanctum_wells`) | 7 | durch 1 | sauber | M, B · N5 ☑ B |
| Drei Feuer für die Boote (`sanctum_seamarks`) | 7 | luft 5, durch 12 | luft 3, durch 3, leer 1 | M, B · N5 ☑ B |
| Der Duft von frischem Brot (`sanctum_cook`) | 7 | luft 4, durch 19 | versunken 1, luft 1 | M, B · N5 ☑ B |
| Salz für den Winter (`sanctum_salt`) | 7 | schwebt 1, versunken 44, durch 26 | ufer 2, leer 1 | M, B · N5 ☑ B |
| Der gemalte Himmel (`sanctum_stars`) | 6 | schwebt 2, versunken 12 | versunken 12 | M, B · N5 ☑ B |
| Tallas alte Schüler (`sanctum_talla`) | 5 | versunken 1, luft 1, durch 3 | versunken 1, luft 1 | M, B · N5 ☑ B |
| Salbe gegen Brandwunden (`ash_corals`) | 8 | durch 11 | durch 3 | M, B · N5 ☑ B |
| Der Netzfischer (`ash_netman`) | 7 | versunken 10, durch 11 | versunken 4, durch 2 | M, B · N5 ☑ B |
| Drei Taucher (`cit_divers`) | 8 | schwebt 3, versunken 3, luft 1, durch 4 | schwebt 3, versunken 3, luft 1 | M, B · N5 ☑ B |
| Der gestohlene Ofen (`doors_bath`) | 8 | luft 7, durch 1 | luft 5 | M, B · N5 ☑ B |
| Kein Boot verlässt den Steg (`doors_boathouse`) | 8 | durch 4 | sauber | M, B · N5 ☑ B |
| Heißes Wasser für alle (`doors_stove`) | 6 | durch 4 | leer 1 | M, B · N5 ☑ B |
| Zum vierten Mal dieselben drei (`doors_couriers`) | 6 | versunken 3, durch 5 | versunken 3 | M, B · N5 ☑ B |
| Pulver für blinde Spiegel (`sands_polishing`) | 6 | versunken 2, durch 4 | versunken 2 | M, B · N5 ☑ B |
| Wohin das Wasser fließt (`sea_charts`) | 6 | luft 1, durch 1 | sauber | M, B · N5 ☑ B |
| Drei Boote im Weg (`hunt_ferryman`) | 7 | luft 2 | luft 2, ufer 2 | M, B · N5 ☑ B |
| Der Doktor lässt niemanden schlafen (`hunt_surgeon`) | 6 | sauber | sauber | M, B · N5 ☑ B |

### Nebelmeer

| Auftrag | Räume im Bild | vorher | nachher | nachgeprüft |
|---|---|---|---|---|
| Lichter im Nebel (`sea_pilot`) | 5 | versunken 6, durch 5 | sauber | M, B · N5 ☑ B |
| Der Netzmeister (`sea_net`) | 7 | durch 5 | sauber | M, B · N5 ☑ B |
| Die Nebelglocken (`sea_bells`) | 6 | versunken 4, durch 6 | sauber | M, B · N5 ☑ B |
| Holz für die Heimfahrt (`sea_keel`) | 7 | luft 2, durch 16 | luft 5, leer 1 | M, B · N5 ☑ B |
| Das dritte Feuer (`sea_beacon`) | 6 | luft 2, durch 11 | luft 2 | M, B · N5 ☑ B |
| Kapitänin Runa (`sea_runa`) | 5 | versunken 3, durch 5 | sauber | M, B · N5 ☑ B |
| Onnos Neffen (`sea_nephews`) | 6 | durch 6 | luft 2 | M, B · N5 ☑ B |
| Flaschenpost (`sea_bottles`) | 5 | versunken 9, durch 3 | luft 1 | M, B · N5 ☑ B |
| Einmal nicht nur Hering (`sea_dill`) | 6 | durch 2 | luft 3, leer 1 | M, B · N5 ☑ B |
| Der alte Zwicker (`sea_crab`) | 6 | durch 4 | luft 9, ufer 2 | M, B · N5 ☑ B |
| Umzug mit Hühnern (`sea_families`) | 5 | versunken 6, durch 8 | sauber | M, B · N5 ☑ B |
| Falsche Laternen (`sea_lures`) | 5 | versunken 4, luft 2, durch 3 | luft 2 | M, B · N5 ☑ B |
| Schon ausgepreist (`sea_amber`) | 6 | luft 5, durch 10 | luft 4 | M, B · N5 ☑ B |
| Nacht über dem Riff (`sea_dark`) | 6 | luft 2, durch 3 | luft 3 | M, B · N5 ☑ B |
| Elskes Herzen (`sea_hearts`) | 6 | luft 10, durch 10 | luft 13 | M, B · N5 ☑ B |

### Himmelskette

| Auftrag | Räume im Bild | vorher | nachher | nachgeprüft |
|---|---|---|---|---|
| Wer flickt da oben? (`chain_tracks`) | 6 | versunken 4, luft 1 | versunken 4, luft 1 | M, B · N5 ☑ B |
| Die Schmiedin am Amboss (`chain_frauke`) | 7 | luft 1 | luft 1, leer 1 | M, B · N5 ☑ B |
| Der Mann mit dem Zettel (`chain_foreman`) | 7 | versunken 10, durch 1 | versunken 10, luft 1 | M, B · N5 ☑ B |
| Nicht zugestellt (`chain_letters`) | 7 | versunken 2, durch 16 | versunken 2, leer 2 | M, B · N5 ☑ B |
| Brannoc steigt hinauf (`chain_home`) | 7 | versunken 2, durch 1 | versunken 2, licht 1 | M, B · N5 ☑ B |
| Arnulf am großen Nagel (`chain_nail`) | 6 | versunken 6, luft 1 | versunken 6, luft 1 | M, B · N5 ☑ B |
| Pause ist Pflicht (`chain_break`) | 6 | versunken 7 | versunken 7 | M, B · N5 ☑ B |
| Drei, die Feierabend wollten (`chain_crew`) | 7 | versunken 6 | versunken 6 | M, B · N5 ☑ B |
| Hinter dem Mondschein (`chain_night`) | 7 | sauber | leer 1 | M, B · N5 ☑ B |
| Goldene Nieten (`chain_rivets`) | 7 | schwebt 2, versunken 3, durch 1 | versunken 3, leer 2 | M, B · N5 ☑ B |
| Der Ringfresser (`chain_worm`) | 6 | luft 1 | luft 1 | M, B · N5 ☑ B |
| Laternen für ganz oben (`chain_lanterns`) | 7 | schwebt 1, versunken 10 | versunken 10 | M, B · N5 ☑ B |

## 3. Prolog und Türen

| Karte | vorher | nachher | nachgeprüft |
|---|---|---|---|
| Tür archive | schwebt 2, luft 1, durch 6 | luft 4 | M, B · N5 ☑ B |
| Tür bath | schwebt 1, versunken 20, durch 25 | versunken 20 | M, B · N5 ☑ B |
| Tür belfry | schwebt 2, luft 1, durch 6 | luft 4 | M, B · N5 ☑ B |
| Tür boathouse | schwebt 1, versunken 20, durch 25 | versunken 20 | M, B · N5 ☑ B |
| Tür chainforge | schwebt 3, durch 6, licht 2 | schwebt 1, durch 1, leer 1, licht 11 | M (Aschelande, Bilder bei Karten 2) |
| Tür kiln | schwebt 3, durch 6, licht 2 | schwebt 1, durch 1, leer 1, licht 11 | M (Aschelande, Bilder bei Karten 2) |
| Tür lodge | versunken 7, durch 1 | versunken 7, licht 2 | M, B · N5 ☑ B |
| Tür mill | versunken 7, durch 1 | versunken 7, licht 2 | M, B · N5 ☑ B |
| erste Mission 1 | schwebt 1, versunken 4, durch 2, licht 4 | versunken 4, durch 1, licht 4 | M |
| erste Mission 11 | schwebt 1, versunken 4, durch 2, licht 4 | versunken 4, durch 1, licht 4 | M, B · N5 ☑ B |
| erste Mission 2 | schwebt 1, versunken 4, durch 2, licht 4 | versunken 4, durch 1, licht 4 | M |

## 4. Freie Karten

Je Gebiet die Startwerte 1 bis 30, alle vermessen (M). Im Bild ist jeder Ort je einmal, auf der ersten Karte, auf der er vorkommt; Orte wiederholen sich zwischen den Karten.

### Wald: 123 Orte im Bild

| Startwert | vorher | nachher |
|---|---|---|
| 1 | schwebt 1, versunken 5 | versunken 5, licht 2 |
| 2 | versunken 4, durch 1 | versunken 4, licht 1 |
| 3 | versunken 7, durch 1 | versunken 7, licht 2 |
| 4 | steckt 1, schwebt 1, versunken 4, durch 1 | versunken 4, licht 2 |
| 5 | schwebt 2, versunken 5, luft 2 | versunken 5, luft 2, licht 2 |
| 6 | schwebt 1, versunken 10, durch 1 | versunken 10, licht 2 |
| 7 | schwebt 3, versunken 4, luft 2, durch 1 | versunken 4, luft 2, licht 1 |
| 8 | schwebt 2, versunken 2, luft 2 | versunken 2, luft 2, licht 2 |
| 9 | schwebt 2, versunken 2, luft 3 | versunken 2, luft 3, licht 2 |
| 10 | versunken 4, luft 1 | versunken 4, licht 2 |
| 11 | schwebt 1, versunken 6 | versunken 6, leer 1, licht 1 |
| 12 | schwebt 2, versunken 4 | schwebt 1, versunken 4, licht 2 |
| 13 | schwebt 2, versunken 5 | schwebt 1, versunken 5, licht 2 |
| 14 | steckt 1, schwebt 1, versunken 3 | steckt 1, schwebt 1, versunken 3, leer 1, licht 2 |
| 15 | schwebt 1, versunken 2 | versunken 2, licht 1 |
| 16 | schwebt 2, versunken 1 | versunken 1, licht 1 |
| 17 | schwebt 1, versunken 4, luft 3 | versunken 4, luft 3, licht 2 |
| 18 | schwebt 1, versunken 4, licht 1 | versunken 4, licht 2 |
| 19 | schwebt 1, versunken 5 | versunken 5, licht 1 |
| 20 | schwebt 2, versunken 5, luft 1 | versunken 5, luft 1, licht 1 |
| 21 | schwebt 3, versunken 4, durch 2 | versunken 4, licht 2 |
| 22 | versunken 4 | versunken 4 |
| 23 | versunken 3, durch 1 | versunken 3, licht 1 |
| 24 | schwebt 2, versunken 2 | versunken 2, leer 2, licht 1 |
| 25 | schwebt 2, versunken 4 | schwebt 1, versunken 4, leer 1, licht 1 |
| 26 | schwebt 3, versunken 2, luft 1 | versunken 2, luft 1, licht 1 |
| 27 | schwebt 3, versunken 9 | schwebt 2, versunken 9, ufer 1, licht 2 |
| 28 | schwebt 1, versunken 9 | versunken 9, licht 3 |
| 29 | schwebt 1, versunken 3 | versunken 3, licht 2 |
| 30 | schwebt 2, versunken 4, luft 3 | schwebt 1, versunken 4, luft 3, licht 1 |

### Valtheris: 148 Orte im Bild

| Startwert | vorher | nachher |
|---|---|---|
| 1 | schwebt 6, luft 2, durch 3 | luft 2 |
| 2 | schwebt 3, luft 9, durch 2 | luft 8 |
| 3 | schwebt 2, luft 1, durch 6 | luft 4 |
| 4 | schwebt 2, durch 4 | luft 1 |
| 5 | schwebt 8, durch 2 | schwebt 1, luft 25 |
| 6 | schwebt 10, luft 2, durch 4 | versunken 1, luft 1 |
| 7 | schwebt 5, luft 15, durch 2 | schwebt 2, luft 16 |
| 8 | schwebt 6, luft 2, durch 4 | sauber |
| 9 | steckt 1, schwebt 5, luft 3, durch 4 | luft 5, leer 1 |
| 10 | schwebt 4, luft 10, durch 6 | luft 11 |
| 11 | schwebt 3, luft 10, durch 3 | luft 9 |
| 12 | schwebt 10, luft 3, durch 4 | schwebt 1, luft 1 |
| 13 | schwebt 3, luft 2, durch 3 | schwebt 2, luft 2 |
| 14 | schwebt 6, luft 18, durch 2 | schwebt 1, luft 12 |
| 15 | schwebt 6, versunken 1, durch 3 | versunken 1, luft 1 |
| 16 | schwebt 6, durch 2 | sauber |
| 17 | schwebt 7, luft 15, durch 5 | luft 10, leer 1 |
| 18 | schwebt 8, luft 1, durch 5 | schwebt 1 |
| 19 | schwebt 8, luft 4, durch 2 | versunken 1 |
| 20 | schwebt 5, versunken 1, luft 35, durch 6 | versunken 1, luft 1, leer 1 |
| 21 | schwebt 4, luft 6, durch 5 | luft 9 |
| 22 | schwebt 4, durch 3 | sauber |
| 23 | schwebt 6, luft 2, durch 4 | schwebt 1, luft 2 |
| 24 | schwebt 1, versunken 1, luft 3, durch 6 | versunken 1, luft 3 |
| 25 | schwebt 6, versunken 1, luft 6, durch 3 | versunken 1, luft 5 |
| 26 | schwebt 4, luft 8, durch 3 | luft 8 |
| 27 | schwebt 13, durch 3 | schwebt 1, luft 1 |
| 28 | schwebt 7, luft 5, durch 6 | sauber |
| 29 | schwebt 3, luft 14, durch 2 | sauber |
| 30 | schwebt 2, luft 10, durch 5 | schwebt 1, luft 6 |

### Unterstadt: 115 Orte im Bild

| Startwert | vorher | nachher |
|---|---|---|
| 1 | schwebt 1, durch 4, licht 1 | luft 1 |
| 2 | schwebt 1, luft 3, durch 2 | luft 4, leer 1 |
| 3 | schwebt 1, luft 3, durch 4 | luft 3, leer 1 |
| 4 | luft 1, durch 4 | luft 1, leer 1 |
| 5 | schwebt 1, luft 3, durch 4, licht 1 | luft 2 |
| 6 | schwebt 1, luft 2, durch 5 | luft 2, leer 2 |
| 7 | durch 5 | luft 4, leer 1 |
| 8 | schwebt 1, luft 3, durch 9 | luft 3, leer 1 |
| 9 | steckt 2, schwebt 1, luft 4, durch 6 | luft 6 |
| 10 | schwebt 1, luft 3, durch 3 | luft 7, leer 1 |
| 11 | steckt 2, schwebt 1, luft 1, durch 5 | luft 1, leer 1 |
| 12 | durch 2 | luft 2, leer 1 |
| 13 | schwebt 1, luft 1, durch 3 | luft 2, leer 1 |
| 14 | schwebt 1, durch 3 | sauber |
| 15 | luft 3, durch 5 | luft 2 |
| 16 | luft 1, durch 5 | luft 2 |
| 17 | durch 6 | luft 1, leer 1 |
| 18 | durch 4 | sauber |
| 19 | steckt 2, schwebt 1, luft 1, durch 7 | luft 1, leer 2 |
| 20 | luft 2, durch 4 | luft 4 |
| 21 | schwebt 1, luft 1, durch 3 | luft 1 |
| 22 | schwebt 1, durch 6 | leer 1 |
| 23 | steckt 2, luft 1, durch 5 | luft 3 |
| 24 | durch 2 | leer 3 |
| 25 | schwebt 1, luft 2, durch 5 | luft 2 |
| 26 | schwebt 1, luft 2, durch 2 | luft 2, leer 1 |
| 27 | schwebt 1, luft 2, durch 7 | luft 3, leer 1 |
| 28 | steckt 2, schwebt 1, luft 1, durch 5 | luft 1, leer 1 |
| 29 | schwebt 1, luft 3, durch 2 | luft 3 |
| 30 | luft 2, durch 4 | luft 2, leer 2 |

### Heiligtum: 80 Orte im Bild

| Startwert | vorher | nachher |
|---|---|---|
| 1 | schwebt 1, versunken 12, durch 11 | versunken 12 |
| 2 | versunken 10, luft 1, durch 11 | versunken 10, luft 1 |
| 3 | schwebt 1, versunken 20, durch 25 | versunken 20 |
| 4 | versunken 17, luft 1, durch 2 | versunken 17, luft 1, leer 1 |
| 5 | versunken 11, luft 1, durch 7 | versunken 14, leer 1 |
| 6 | schwebt 1, versunken 15, durch 27 | versunken 15, leer 1 |
| 7 | versunken 7, luft 4, durch 12 | versunken 7, luft 4, ufer 1 |
| 8 | schwebt 1, versunken 15, luft 2, durch 12 | versunken 16, luft 4 |
| 9 | versunken 26, luft 1, durch 5 | versunken 26, luft 1 |
| 10 | versunken 18, luft 1, durch 17 | versunken 18, luft 1, leer 1 |
| 11 | schwebt 1, versunken 8, durch 11 | versunken 8, ufer 1, leer 2 |
| 12 | schwebt 1, versunken 19, luft 1, durch 10 | versunken 19, luft 1, ufer 1 |
| 13 | versunken 20, luft 1, durch 15 | versunken 20, luft 1, ufer 1 |
| 14 | schwebt 1, versunken 17, luft 3, durch 10 | versunken 17, luft 3, ufer 2, leer 1 |
| 15 | versunken 18, durch 23 | versunken 18 |
| 16 | versunken 16, luft 1, durch 20 | versunken 16, luft 1 |
| 17 | schwebt 1, versunken 10, durch 16 | versunken 10 |
| 18 | versunken 16, durch 3 | versunken 16 |
| 19 | schwebt 1, versunken 19, durch 15 | versunken 19, ufer 1 |
| 20 | schwebt 1, versunken 28, luft 2, durch 17 | versunken 11, luft 5 |
| 21 | versunken 16, durch 7 | versunken 16, ufer 1 |
| 22 | versunken 19, durch 11 | versunken 18, leer 1 |
| 23 | versunken 22, durch 7, licht 1 | versunken 22, ufer 1 |
| 24 | schwebt 1, versunken 15, luft 2, durch 14 | versunken 15, luft 2 |
| 25 | versunken 14, durch 10 | versunken 14, ufer 1 |
| 26 | schwebt 1, versunken 13, luft 1, durch 10 | versunken 13, luft 1 |
| 27 | versunken 7, durch 12 | versunken 7 |
| 28 | schwebt 1, versunken 8, luft 1, durch 8 | versunken 8, luft 1, leer 1 |
| 29 | schwebt 1, versunken 13, durch 11 | versunken 13, ufer 1, leer 1 |
| 30 | schwebt 1, versunken 11, luft 2, durch 8 | versunken 11, luft 2, leer 1 |

### Nebelmeer: 84 Orte im Bild

| Startwert | vorher | nachher |
|---|---|---|
| 1 | steckt 1, versunken 5, durch 15 | leer 4 |
| 2 | steckt 1, versunken 4, durch 11 | leer 4 |
| 3 | steckt 1, versunken 4, durch 16 | leer 5 |
| 4 | versunken 14, durch 15 | versunken 1, leer 4 |
| 5 | versunken 9, durch 14 | leer 3 |
| 6 | versunken 7, durch 16 | versunken 1, leer 4, licht 1 |
| 7 | versunken 11, durch 18 | leer 4 |
| 8 | versunken 3, durch 19 | leer 2 |
| 9 | versunken 13, durch 16 | versunken 1, leer 2 |
| 10 | steckt 1, versunken 14, durch 13 | leer 1 |
| 11 | versunken 15, durch 12 | versunken 2, leer 2 |
| 12 | versunken 14, durch 19 | leer 5 |
| 13 | versunken 5, durch 19 | leer 2 |
| 14 | versunken 15, durch 17 | versunken 1, leer 5 |
| 15 | versunken 15, durch 17 | versunken 1, leer 4 |
| 16 | versunken 10, durch 15 | leer 2 |
| 17 | versunken 12, durch 14 | leer 7 |
| 18 | versunken 6, durch 16 | versunken 1, leer 8 |
| 19 | versunken 6, durch 15 | versunken 1, leer 6, licht 1 |
| 20 | versunken 3, durch 11 | leer 3 |
| 21 | versunken 12, durch 16 | leer 3 |
| 22 | versunken 8, durch 15 | leer 5 |
| 23 | steckt 1, versunken 11, durch 14 | leer 5 |
| 24 | versunken 11, durch 20 | leer 3 |
| 25 | steckt 1, versunken 9, durch 16 | leer 2 |
| 26 | versunken 7, durch 19 | leer 6 |
| 27 | steckt 1, versunken 14, durch 15 | leer 5 |
| 28 | versunken 6, durch 14 | leer 7 |
| 29 | versunken 12, durch 19 | versunken 1, leer 6 |
| 30 | versunken 12, durch 19 | versunken 3, leer 6 |

### Himmelskette: 51 Orte im Bild

| Startwert | vorher | nachher |
|---|---|---|
| 1 | versunken 15, luft 1, durch 6 | versunken 15, luft 1, durch 1, leer 1 |
| 2 | schwebt 2, versunken 21, durch 6 | versunken 21, durch 1 |
| 3 | schwebt 3, versunken 17, durch 4 | versunken 17, durch 1, leer 1 |
| 4 | schwebt 2, versunken 16, luft 2, durch 2, licht 1 | versunken 16, luft 2, licht 1 |
| 5 | schwebt 1, versunken 22, durch 4 | versunken 21 |
| 6 | schwebt 2, versunken 18, luft 3, durch 3, licht 1 | versunken 18, luft 3, licht 1 |
| 7 | schwebt 2, versunken 14, durch 1, licht 1 | versunken 14, licht 1 |
| 8 | schwebt 1, versunken 20, luft 1, durch 2 | versunken 20, luft 1, durch 1 |
| 9 | versunken 18, luft 1 | versunken 18, luft 1, leer 1 |
| 10 | schwebt 1, versunken 13, durch 1 | versunken 13, leer 1 |
| 11 | versunken 22, luft 1, durch 5, licht 1 | versunken 22, luft 1, licht 1 |
| 12 | schwebt 1, versunken 19, durch 2, licht 1 | versunken 19, luft 6 |
| 13 | schwebt 3, versunken 14, luft 1, durch 3, licht 1 | versunken 14, luft 1, leer 3, licht 1 |
| 14 | schwebt 1, versunken 15, durch 3 | versunken 15, durch 1 |
| 15 | schwebt 2, versunken 20, durch 2 | versunken 19 |
| 16 | versunken 15, luft 1, durch 1 | versunken 15, luft 1, leer 1 |
| 17 | schwebt 3, versunken 17, luft 7, durch 2 | schwebt 1, versunken 16, luft 7 |
| 18 | schwebt 2, versunken 14, luft 2, durch 1 | schwebt 1, versunken 14, luft 2 |
| 19 | schwebt 1, versunken 20, luft 10, durch 1 | versunken 20, luft 10, leer 2 |
| 20 | schwebt 1, versunken 20, luft 3 | versunken 20, luft 3, leer 2 |
| 21 | versunken 16, durch 5 | versunken 16 |
| 22 | schwebt 2, versunken 18, durch 4 | versunken 18 |
| 23 | versunken 20, luft 5, durch 1, licht 1 | versunken 20, leer 1, licht 1 |
| 24 | versunken 14 | versunken 14, luft 3 |
| 25 | schwebt 1, versunken 17, luft 1, durch 1 | versunken 17, luft 1, leer 1 |
| 26 | schwebt 4, versunken 20, durch 5 | versunken 19, leer 1 |
| 27 | schwebt 1, versunken 18, durch 1, licht 1 | versunken 18, leer 1, licht 1 |
| 28 | schwebt 1, versunken 23, durch 1 | versunken 23 |
| 29 | schwebt 3, versunken 18, luft 2, durch 6 | versunken 16, luft 2, durch 1 |
| 30 | schwebt 1, versunken 15, luft 1, durch 2 | versunken 15, luft 1 |

## 5. Gegenstände

| Gegenstand | geprüft womit | Befund | behoben in | nachgeprüft |
|---|---|---|---|---|
| Wege, Durchgänge | M (weg), T `world.paths`, `world.ways`, Roboter | Nr. 26 bis 28 | siehe dort | ja |
| Truhen, Fundstücke, Aufzeichnungen | M (weg, steckt), T `world.overlap` | Nr. 23 | `trim.ts` | ja |
| Verstecke, Geheimräume | M (weg), T `world.quests`, B | keiner | – | ja |
| Portale, Bogentore | B, T `karten.regeln` | Nr. 13, 14 | `free_kit.ts` | ja |
| Kartenränder | Messung der Sichtweite, B | Nr. 16 | `ground.ts`, `liquids.ts` | ja |
| Wasser, Becken, Flut | M (ufer), B | Nr. 4, 6, 7, 17, 18, 21, 24, 30, 34, 35 | `shore.ts`, `ashore.ts`, `liquids.ts`, `field.ts` | ja |
| Abgrund, Löcher, Geländer | M (schwebt), B | Nr. 2, 3, 15, 22, 29, 31 | `trim.ts`, `heights_kit.ts` | ja |
| Licht | M (licht), B | Nr. 11 | `canvas.ts` | ja |
| Feuer, Räder, Hämmer in Bewegung | T `render.motion`, B als Standbild | keiner | – | ja |
| unsichtbare Hindernisse | M (luft), T `world.colliders` | siehe „Für gut befunden“ | – | ja |
| scheinbar Festes ohne Körper | M (durch), T `karten.regeln` | Nr. 1 | `firm.ts` | ja |
| namensgebende Wahrzeichen | V, B | Nr. 9 | `wasser_kit.ts` u. a. | ja |
| Gleichheit auf allen Geräten | T `world.same`, `e2e/karten-gleich.mjs` (596 Karten, Browser gegen Dienst) | keine Abweichung | – | ja |
| Spielbarkeit | `tests/karten.pruefen.ts`, 14 Aufträge allein und zu viert | 28 von 28 gewonnen, niemand steckt fest | – | ja |
| Ladezeit, Zeichenkosten | T `laden`, `render.kosten` | keine Verschlechterung über die Grenzen | – | ja |

## 6. Neue Tests und Werkzeuge

- `tests/karten.regeln.test.ts`: Festes hält auf, nichts hängt über Kanten, Einrichtung, Zäune, Kisten und Tafeln stehen trocken, keine Pfützenreste, Gleise fluchten, Bögen sind frei.
- `tests/karten.messen.ts`: Vollmessung beliebiger Karten, `tests/karten.verloren.ts`: still verlorene Wahrzeichen.
- `e2e/orte.mjs`: freie Karten (`woods@5`), Türen (`tuer:mill`), `--je-ort`.

## 7. Für gut befunden

- **Gleise, Kettenglieder:** U-förmige Glieder und das feine Gitter im Abgrund der Kette sind Absicht.
- **Versunken:** Pilze, Ruinen und Wrackteile unter Wasser oder tief im Abgrund sind Kulisse außerhalb der Laufwege.
- **Leer:** Die gemeldeten Räume haben nichts Hohes, sind im Bild aber durch Boden, Wasser oder Kleinteile unterscheidbar.
- **Fehlende Wahrzeichen:** In den übrigen 122 Räumen fehlt ein Stück, das eine Szene wollte, weil es keinen freien Platz gibt. Im Bild ist keiner dieser Räume kahl oder unverständlich. Mehr Dinge hineinzuzwingen würde Wege verengen.
- **Ufer:** Kerzen und Tafeln am Rand der weiten Becken im Heiligtum bleiben, sonst wäre das Becken trocken.
- **Boot in „Onnos Sommerküche“** (`sea_dill`): liegt im Becken, das Heck berührt die Einfassung.
- **Luft:** 492 Berührstellen auf 339 Karten, in der Mitte 0,40 m, neun von zehn unter 0,82 m, die weiteste 2,5 m. Es sind Rohre, Glockengestelle, Treibholz und Karren, deren sichtbares Modell flacher ausläuft als der Körper.
- **Steckt, pfosten, weg:** Es bleiben ein Feuerbecken an einer Turmruine (Wald 14, 0,08 m² Berührung), drei Leinenpfosten an Bögen und einer Ruine (`valtheris_printers`, `sea_sailmakers`), im Bild unauffällig, und der Anfang der Fußspur in `sanctum_mushrooms`: Die Spur beginnt neben dem Käfig und muss nicht betreten werden, wie am Ausgangsstand.
- **Schwebt:** Es bleiben Stücke, die zu gut der Hälfte über eine Kante reichen. Im Wald stehen sie in unbegehbarem Fels, Wald oder Ruinengelände, in Valtheris und an der Kette sind es Trümmer, Felsen, Standbilder und der große Nagel, die auf der Kante aufsitzen. 18 dieser Stellen sind vergrößert angesehen.
- **Durch:** Einzelne Treppen, Altäre, Säcke bleiben ohne Körper, weil sonst ein Weg oder eine Fußspur versperrt wäre.
- **Licht:** Pilzringe leuchten aus ihrer Mitte, der Balkon am großen Nagel aus der Glut im Boden.
- **Feuer und Maschinen:** Flammen, Räder und Hämmer laufen im Takt, Tests `render.motion` und `render.environment`.

## 8. Nicht prüfbar hier

- Echte Geräte (Telefon, Tablet) und Bildraten: Die Bilder entstehen mit Softwaregrafik.
- Bewegung von Feuer und Maschinen nur über Tests und Standbilder, nicht als Film.

## 9. Für andere Bereiche

- **Karten 2 (P6):** Die Regeln in `firm.ts`, `trim.ts` und `crown` wirken auch in Aschelande, Wüste, Zitadelle, Frostkrone und Morgenland. Still verlorene Wahrzeichen dort zeigt `GEBIET=ashlands npx vite-node tests/karten.verloren.ts`.
- **Karten 2 (P6):** Gleisstücke mit Länge null am Knick mancher Strecken der Aschelande (`ashlands_kit.ts` `rails`), unsichtbar und ohne Folgen.
- **Leute und Tiere:** Die Decke des Maultiers wirkt in Valtheris grell rot-orange.

## 10. Für den Lead

- **Gemeinsame Tore:** Seit `73e13ee0` gehört ein Tor manchmal zwei Räumen (`also`). Einige Tests suchten es nur über `roomId`; dadurch waren `world.generator`, `world.quests`, `world.climb` und `world.ways` nach dem Einmischen von `4bf43cc5` rot, die Karten selbst waren in Ordnung. `world.generator`, `world.quests`, `world.climb`, `world.events` und `world.director` sind wortgleich aus `claude/nach-karten-1` übernommen. `world.ways` ist genauso umgestellt (`bars`) und fehlt dort noch. Keine Grenze ist geändert.
- Die 20 gemeldeten Waldstellen sind groß angesehen. Echte Fehler waren Zäune, Kisten und Schilder im Wasser und Pfützenreste (Nr. 34, 35). Kein Fehler: der Pilzstamm auf dem Ufer (`doors_mill`, Raum 4), der Stamm in `hunt_banner`, Raum 3 (er ist das Tor) und Dinge, die nah beieinanderstehen, sich am Modell aber nicht berühren.
- Die Nachprüfung N5 arbeitet auf `claude/nach-karten-1` schon weiter an diesen Regeln (`shore.ts`, `ashore.ts`, `trim.ts`). Dieser Bericht beschreibt den Stand davor, einschließlich des Hauptzweigs `4bf43cc5`.
- Die doppelten Gitter auf kurzen Wegen der Kette sind inzwischen im Hauptzweig gelöst (`73e13ee0`).
- In `trim.ts` sind neu: `beds`, `moored`, `inLine` und die Wegprobe in `brim` (eigener Commit). `world.ways` sanctum und `world.quests` sea_lures sind damit grün.
- Eine Nachricht an deine Session ließ sich von hier nicht zustellen (vertrauenswürdiges Gerät verlangt), darum steht alles hier.
- Doppelte Gitter auf kurzen Wegen der Kette (freie Karte 3, Raum 7): Beide Räume setzen ihr Tor, dazwischen liegen 2 m. Es funktioniert, sieht aber doppelt aus. Ein Tor wegzulassen wäre ein Eingriff in die Kampfregeln, darum nicht geändert.

## 11. Nachprüfung (Session N5)

Zweig `claude/nach-karten-1`. Eigene Bilder mit anderem Startwert (11 statt 7), anderem Ausschnitt (`--zoom 1.9`, der ganze Raum) und eigenen freien Karten (41 und 42 im Bild, 31 bis 42 für Wald, Valtheris und Heiligtum vermessen). „N5 ☑ B“ in den Tabellen heißt: jeder Raum des Auftrags von N5 selbst im Bild gesehen, Verdächtiges vergrößert.

### Neu gefunden und behoben

| Nr. | Wo | Was | Ursache | Behoben in |
|---|---|---|---|---|
| N5-1 | Kette 1, 3, 9; Nebelmeer 1, 4, 6, 7, 8, 9, 11; „Die Orgel, die nie schläft“; „Gift für unseren Brunnen“ | zwei Tore dicht hintereinander (0 bis 5 m), im Nebelmeer 7 genau aufeinander | jeder Kampfraum setzte sein eigenes Tor | ein gemeinsames Tor: `gen/validate.ts` `join`, Verhalten in `sim/world/shared.ts` |
| N5-2 | Land im Morgen, freie Karte 11 | zwei Tore desselben Raums, 2 m auseinander | zwei Wege durch fast dieselbe Öffnung | `gen/validate.ts` |
| N5-3 | „Die dunklen Kristalle“ (`cit_crystals`) | Karte je Startwert zu verschieden (0,6988) | Räume rückten bis 2,2 m, bei schmalen, zerklüfteten Höhlen macht das fast ein Drittel der Fläche aus; der Wert lag schon vorher bei 0,7001. Das neue Wegbrechen schmaler Simse gab den Rest | `Layout.sway` = 1,4 m für diese Karte; schlechtester Wert jetzt 0,81 |
| N5-4 | Heiligtum, Ringbecken und Kanäle („Das Ertrunkene Orakel“, „Der Oberpriester“) | Kanäle sahen trocken aus, darin dunkle Flecken | Grund und Uferlinie wurden bei zwei Feldern Breite weggeglättet, der helle Ufersaum füllte den Rest | `environment/field.ts` `slim`, `liquids.ts` |
| N5-5 | „Ysoldes großer Ausflug“ | vom Ringbecken stand nur noch ein Viertel, gerade abgeschnitten | Wasser wich nur dort, wo etwas stand | `gen/shore.ts`: Fällt ein Stück trocken, folgen die übrigen |
| N5-6 | Jagd „Drei Boote im Weg“, „Imkes Ankerplatz“ | Zelt und brennendes Lagerfeuer stehen im Wasser | Lager der Jagd fehlte in der Uferregel | `gen/shore.ts` `FIRE` |
| N5-7 | Wald | kleine ausgefranste Pfützen (bis drei mal drei Felder) mitten im Boden | Grenze für Reste zu niedrig | `gen/shore.ts` `HOLE` |
| N5-8 | Wald | Beete, Weizen, Heuhaufen, Leuchtpilze, Truhen und Krüge stehen im Wasser | fehlten in der Regel aus dem letzten Stand | `gen/ashore.ts` |
| N5-9 | „Der Netzmeister“ | zwei schmale Wasserkerben wie Risse in den Planken | Rest zwischen Raumrand und Weg | `gen/validate.ts` `settle` |
| N5-10 | Valtheris 505, Heiligtum 202 | Farn an der Schaukel, Staffelei am Farn (bekannt) | dünne Beine fehlten im Umriss | `tools/outlines.ts` (genauer Umriss), `gen/trim.ts` |
| N5-11 | überall, wo Karren mit Maultier stehen | Decke leuchtet orange (bekannt) | reines Rot im warmen Licht | `tools/modelle/nachbesserungen.mjs` |
| N5-12 | Unterstadt, freie Karte 42 „Raum 10“ u. a. | flaches Wasser blau, direkt daneben tiefes grün | Flachwasser kühlt beim Zeichnen ab, die Unterstadt hatte keinen eigenen Ton | `environment/theme.ts` `shoal` |

### Das gemeinsame Tor

- Es steht nur dort, wo die beiden Tore weniger als 5 m auseinander wären und eines allein beide Räume dicht hält.
- Es verhält sich wie zwei Tore hintereinander: Es öffnet erst, wenn keiner der beiden Räume es mehr geschlossen hält. Ein Bosstor bleibt darum nach dem Kampf nebenan versiegelt.
- `tests/world.gates.test.ts` prüft beide Seiten, allein und zu zweit: Wer drin ist, kommt nicht hinaus, wer draußen steht, wird hereingeholt, nach dem Sieg ist offen.
- Tests, die Tore eines Raums zählen, zählen jetzt auch das gemeinsame mit (`bars`). Keine Grenze wurde geändert.

### Bekannte Punkte

- **Nebelmeer 404 (Fässer), Wald 9014:** nachgemessen, keine Berührung mehr.
- **Runenplatten der Unterstadt:** Abstand jetzt 2,3 m bei 2,2 m Breite, am Datensatz nachgesehen (`data/events/under.ts`), nicht eigens im Bild.
- **Wald 9016:** Ein toter Baum lehnt mit 0,07 m² am Wurzelfuß eines Riesenbaums. Im Bild wächst er daneben, bleibt so.

### Umfang

- 159 von 159 Aufträgen, jeder Raum im Bild (rund 1040 Räume). Prolog, sechs Türen, zehn freie Karten (je Ort einmal).
- Die Frage nach leeren Räumen durch das Aufräumen: Kein Raum wirkt gestaltlos. Wo Zäune oder Kisten aus dem Wasser gerückt sind, stehen sie jetzt am Ufer.
- Die Funde 1 bis 34 der ersten Session: In den eigenen Bildern keiner wieder aufgetaucht, außer Nr. 30 (Ringbecken, hier N5-4 und N5-5) und Nr. 34 (Pfützenreste, hier N5-7).

### Nicht abgehakt

- **Freie Karten 1 bis 30:** Die Werte der ersten Session sind nicht einzeln nachgemessen, statt dessen andere Startwerte.
- **Türen `chainforge` und `kiln`:** Aschelande, nicht im Bild geprüft (Karten 2).
- **Tore 5,7 bis 7 m auseinander** (Kette 3, 5, 7; `cit_crystals`; `valtheris_banners`; Unterstadt 11, 12): bleiben zwei Tore, dazwischen passt eine Gruppe.

### Für andere Bereiche

- **Oberfläche:** `tests/app.recovery.test.ts` „nennt Geborgenes und Verlorenes in Klartext“ ist rot, auch auf `claude/kind-ptolemy-tos089` allein: Zwischen Zahl und „Gold“ steht ein anderes Leerzeichen als erwartet.

### Für den Lead

- `Gate` hat das neue Feld `also` (nur ergänzt). Wer Tore eines Raums sucht, nimmt `bars(tor, raum)` aus `sim/world/shared.ts` statt `tor.roomId === raum`.
- `Layout.sway` ist neu und nur für „Die dunklen Kristalle“ gesetzt. `cit_novices` (0,70) und `cit_puppets` (0,71) liegen ebenfalls knapp über der Grenze; hier würde derselbe Wert helfen, falls sie später kippen.
