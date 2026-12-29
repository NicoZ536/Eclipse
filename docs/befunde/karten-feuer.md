# Karten neu: Aschelande, Wüste, Land im Morgen (K4)

> Die Aschelande sind inzwischen ganz fertig, samt freier Karte: siehe `karten-asche.md`. Die Angaben zu den 19 Karten mit Einrichtung aus dem Baukasten und zu `ashlands_formen.ts` unten sind damit überholt.

Zweig `claude/karten-feuer`. Auftrag: `karten-auftrag.md`. Die Karten sind der Reihe nach fertig; was hier nicht steht, ist noch beim Alten.

## Stand

| Gebiet | von Hand eingerichtet, mit neuer Raumform | neue Raumform, Einrichtung noch aus dem Baukasten | unverändert |
|---|---|---|---|
| Aschelande | 20 von 39 Auftragskarten | 19 | die freie Karte, die Arena von Karhaz |
| Wüste | – | 14 von 14 | die freie Karte, die Arena von Nesrin |
| Land im Morgen | – | 14 von 14 | die freie Karte, die Arena von Albrecht |

Im Bild sind damit alle 67 Auftragskarten verändert. Fertig im Sinn des Auftrags, also jeder Raum als eigener Ort eingerichtet, sind die 20. Den übrigen 47 fehlen noch eigene Wahrzeichen und Hauptgruppen je Raum und die Stationen am Weg.

`morning_roses` spielt im Wald und gehört zu K1.

### Zweite Runde: Raumformen

Die erste Fassung war ein neuer Rand um dieselbe Fläche. Jetzt haben fast alle Kampf- und Zielräume eine Figur, mit der man sie wiedererkennt: Graben mit Übergang, Krater in der Mitte, Lavakante, Abbruch, Landzunge, Teich, Mauerrest. Sie liegen dort, wo das Telefon sie zeigt, also höchstens 8 m vor oder hinter der Mitte. Dass kein Gegner in einer engen Tasche landet, prüft `world.spawns`.

- `riss` in `orte_kit.ts` zeichnet diese Figuren in Bildrichtung. Für Räume aus dem Baukasten stehen sie in `ashlands_formen.ts`, `lightsands_formen.ts` und `morningland_formen.ts`, eingehängt mit `geformt`.
- **Wasser ist seicht und begehbar.** Kleine tiefe Becken sahen aus wie Löcher. Das Ufer weicht vor Tüchern, Zielen und Funden zurück, Kisten des Baukastens stehen nicht mehr im Teich.
- **Wüste:** kein Wasser, weil der Gebietsbau es zu Sand macht. Stattdessen Einbrüche, Dünenzungen und Mauerreste. Licht geht über Einbrüche hinweg, Düne, Fels und Mauer werfen Schatten. Windsteine und Kurbeln suchen ihren Platz danach, der türkise Saum des Schattens bleibt frei sichtbar. Räume mit `relay` haben keine Figur, damit die Lichtbahn frei bleibt.
- **Land im Morgen:** Tücher und Läden suchen ihren Platz nach den Figuren und bleiben erreichbar.

### Prüfungen

Stand `946e49e5`, Lead `95ed299f` eingemischt: `tsc` ohne Fehler; 1.143 Tests bestanden, 4 übersprungen, keiner fehlgeschlagen (core.exact, world.same/overlap/colliders/paths/ways/boxes/spawns, laden, missions.shape, missions.four, ash.missions, dazu die Tests zu Licht, Morgen, Jagden und Türen); `karten-gleich` mit Startwert 7: 314 Karten, 0 verschieden.

Zusätzlich alle 67 Karten mit den Startwerten 1, 2 und 7 geprüft: nichts steckt ineinander, kein Ziel steht über Abgrund oder Lava.

**Spielroboter**, Wächter allein mit Grundausrüstung, alle 67 Karten mit Startwert 1 und 2, alter und neuer Stand (gemessen vor den letzten Korrekturen an neun Karten der Wüste und der Aschelande):

| | Siege von 134 | Minuten im Mittel | Laufweg im Mittel |
|---|---|---|---|
| vorher | 101 | 12,5 und 12,4 | 1.918 und 1.909 m |
| jetzt | 108 | 12,3 und 12,1 | 1.859 und 1.843 m |

Minuten und Laufweg zählen nur Karten, die beide Stände gewonnen haben (46 und 45). Kein Lauf blieb hängen. Einzelne Niederlagen schwanken stark mit dem Startwert. Die Roboterzahlen bei den einzelnen Karten unten stammen aus der ersten Runde, vor den Raumfiguren.

**Nicht geprüft:** Spielzeit zu viert für die einzelnen Karten (nur der allgemeine Test `missions.four`), echte Geräte, und die 47 Karten am PC-Format 1600×900. Leistung in der Entwickleransicht auf `medium`: bei den 47 höchstens 51 Zeichenaufrufe und rund 123.000 Dreiecke je Raum, auf `high` nur an zehn Räumen der ersten Runde gemessen (44 und 130.000).

### Größe der Helfer

Zwei Änderungen anderer Zweige haben die Frage gelöst: K5 lässt Shader-Bausteine aus dem Requisitenhelfer (`tools/bau.ts`, wortgleich übernommen), und der Lead lädt den Kartenbau je Gebiet nach. Die acht geparkten Karten sind deshalb wieder im Spiel.

## Befund vor dem Umbau

67 Auftragskarten: 39 in den Aschelanden, 14 in der Wüste, 14 im Land im Morgen (Aufträge aus anderen Etappen zählen dort, wo sie spielen). Betrachtet in der Spielansicht des iPhone quer (852×393), nicht in der Übersicht.

- **Alles steht am Rand.** Szenen lagen 9 bis 13 m von der Raummitte entfernt. Das Telefon zeigt nach hinten und vorn nur etwa 8 m, das Wahrzeichen stand also meist außerhalb des Bildes. Übrig blieb eine leere Fläche mit ein paar Kisten an der Kante.
- **Die Räume glichen sich.** Dieselben Bausteine (Feuerkorb mit Waffenständer, Schlackenhalde, Kettenanker) standen in fast jedem Raum.
- **Ein Belag je Raum**, dazu eine schmale Pflasterspur.
- **Zwischen den Räumen** lagen zehn Meter breite Gänge mit gleichmäßig verteilten Säulen.

## Wie jetzt gebaut wird

`src/sim/world/gen/regions/orte_kit.ts`: Ein Raum ist eine Liste von Dingen mit festem Platz (`ort`), in Bildrichtung oder längs des Wegs. Was den Ort ausmacht, steht höchstens 8 m hinter der Mitte. Der Laufweg bleibt frei (`pin`), Großes höhlt sich eine Nische in Fels und Mauer. `amWeg` setzt Dinge an den Weg zwischen zwei Räumen. Lücken sind Absicht: Zwischen den Gruppen bleibt ruhige Fläche.

Werkzeuge: `node e2e/raumbild.mjs <ordner> <auftrag> [--weg 17]` macht je Raum und alle 17 m des Wegs ein Bild in beiden Bildschirmgrößen. `node e2e/fehlt.mjs <auftrag>` nennt, was keinen Platz fand oder verrutscht ist.

## Karten

### Die Boten in der Asche: Vor dem alten Zolltor

Lichtgedanke: Feuerkörbe stehen nur an der Straße, und der nächste ist immer schon zu sehen.

| Raum | Was ist der Ort? | Wahrzeichen | Kampf |
|---|---|---|---|
| Rastplatz vor dem Zoll | Hier schlief, wer abends zu spät kam. | toter Baum über Zelten und Kochfeuer | – |
| Der erste Schlagbaum | Zollhaus mit Zähltisch, gegenüber die beschlagnahmte Ladung. | Zollhaus am Pflasterplatz | Kistenstapel als Deckung beim Schleichen |
| Die wartenden Wagen | Sieben Wagen stehen Schlange, zwei davon quer. | die Wagenreihe | man kämpft zwischen den Wagen |
| Das Zählhaus | Haus ohne Dach mit Regalen und Zähltischen. | Fliesen und Regalwand | klein und eng |
| Der Kranhof | Ein Kran hob die Käfige von den Wagen. | Kran mit Haken | Gassen zwischen den Stapeln |
| Zwischen den Mauern | Engstelle, auf die beide Mauern zielten. | zwei versetzte Bollwerke | Slalom, Deckung für beide Seiten |
| Das alte Zolltor | Gepflasterter Torplatz vor zwei Türmen. | Türme und Torbogen | freie Mitte für die Kurbel |
| Hinter dem Tor | Das Land liegt offen, davor das Standbild des Zollherrn. | Königsstatue mit Feuerschale | weite Fläche für den letzten Überfall |

Spielroboter (Wächter, zwei Startwerte), umgerechnet auf Menschen: vorher 14,4 und 14,9 Minuten, jetzt 11,8 und 11,1. Soll für Geschichte: 8 bis 12. Laufweg des Roboters 2.330 m, jetzt 1.690 m, weil weniger im Weg steht.

![Vorher und nachher](karten-feuer/ash_couriers.jpg)

### Linns Schlitten: Im Garten von Karhaz’ altem Haus

Lichtgedanke: Lampen wie an einem Winterabend.

| Raum | Was ist der Ort? | Wahrzeichen | Kampf |
|---|---|---|---|
| Das Gartentor | Ummauerter Vorgarten, das Tor steht offen. | knorriger Baum über der Bank | – |
| Allee der Erstarrten | Leute, die vom Haus wegliefen und stehen blieben. | elf Erstarrte zwischen toten Bäumen | schmale Gassen zwischen den Figuren |
| Der Vorhof | Freitreppe, davor das Gepäck der Abreise. | Treppe zwischen zwei Hausfronten | runder Platz mit freier Mitte |
| Die Küche | Kamin und gedeckter Tisch, niemand kam mehr zum Essen. | gemauerter Kamin | klein und eng |
| Der Wintergarten | Glaswände um tote Beete. | Glashaus und Bäumchen | außen eine freie Runde für den Dieb |
| Linns Zimmer | Bett, Bücher, Schaukel und ein kleiner Schlitten. | Kinderbett an der Bücherwand | offener Dielenboden für den Glutregen |
| Linns Rodelhang | Von der alten Eiche ging es hinunter bis zum Zaun. | Eiche mit Schaukel | breiter Hang um den Schlitten |

Roboter, Startwerte 1 bis 3: vorher 15,3 · verloren · 14,8 Minuten, jetzt 15,1 · 13,5 · 15,6. Gleich lang wie vorher und damit weiter über dem Soll von 12.

![Vorher und nachher](karten-feuer/ash_sled.jpg)

### Der Kettenschmied: In der Schmiede hinter dem Krater

Lichtgedanke: nur Glut, und je tiefer im Werk, desto mehr davon.

| Raum | Was ist der Ort? | Wahrzeichen | Kampf |
|---|---|---|---|
| Das Werkstor | Hier liegt, was das Werk ausgespuckt hat. | rauchender Schlot | – |
| Halle der Schwanzhämmer | Vier Hämmer mit Amboss, dazwischen das Räderwerk. | Hammerreihe | Hämmer als Deckung am Rand |
| Der Löschgang | Wasserrinne, an der jedes Werkstück zischte. | Rinne mit Rohren und Bottichen | Wasser auf der einen Seite |
| Die Ofenkammer | Kohle, Lore und das Feldbett des Heizers. | Ofen | klein und eng |
| Die Gießhalle | Gussformen in Reihen zwischen zwei glühenden Rinnen. | Kran über der Glut | Glutrinnen teilen den Raum |
| Das Kettenlager | Fertige Glieder nach Größe sortiert. | Reihe riesiger Glieder | ein Gang in der Mitte |
| Die Große Esse | Alle Ketten laufen auf die Esse zu. | die Esse in der Mitte | Kampf rund um die Esse |

Roboter, Startwerte 1 und 2: vorher 10,5 und 12,3 Minuten, jetzt 11,5 und 10,1 (vor den letzten kleinen Verschiebungen gemessen).

![Vorher und nachher](karten-feuer/ash_smith.jpg)

### Die glühenden Kettenglieder: Am Ende der Sonnenkette

Lichtgedanke: Die Glieder glühen, der Abgrund darunter ist schwarz.

| Raum | Was ist der Ort? | Wahrzeichen | Kampf |
|---|---|---|---|
| Der Kettenhang | Von hier läuft die Kette in den Abgrund. | zwei Glieder am Hang | – |
| Das erste Glied | Das Loch, aus dem sie die Kette heben. | Kran am Abgrund | Ring um das Loch |
| Lager der Kettenknechte | Betten, Tisch und daneben die Käfige. | Bettenreihe | offener Platz |
| Das zweite Glied | Violett glühender Abgrund, daneben Löschwasser. | Loch mit Glutrand | Ring mit einem breiten Platz am Ziel |
| Gerissene Stelle | Zwei halbe Glieder, und ein Stück Boden fehlt. | das zerrissene Glied | Abbruch am Rand |
| Das letzte Glied | Ein Stein mit Namen wacht über das letzte Glied. | leuchtender Stein | Ring mit einem breiten Platz am Ziel |
| Fester Boden | Eine Sperre derer, die es bis hierher schafften. | Turmstumpf und Lager | weite Fläche für die Verfolger |

Roboter, Startwerte 1 bis 7: vorher 3 Siege, jetzt 4. Im ersten Entwurf stand das zweite Ziel zu eng zwischen Loch und Wand (1 Sieg), deshalb der breitere Platz.

![Vorher und nachher](karten-feuer/ash_links.jpg)

### Die Schmiedefeuer: Auf dem Feuerring am Krater

Lichtgedanke: Von Ofen zu Ofen sieht man den nächsten Schein.

| Raum | Was ist der Ort? | Wahrzeichen | Kampf |
|---|---|---|---|
| Aufstieg zum Krater | Gräber derer, die umkehren wollten. | leuchtender Stein zwischen zwei Feuern | – |
| Der westliche Hochofen | Kohlenplatz vor zwei Öfen. | Ofenpaar | freier Platz, Lava an der Ecke |
| Schlackenhang | Hier kippten sie die Schlacke hinunter. | zwei rauchende Halden | Glutspalten hinten und vorn |
| Der Hochofen am Wasserturm | Der Turm leckt: der einzige kühle Fleck. | Brunnen im Wasserbecken | Löschwasser nah am Ziel |
| Schlotpfad | Rastplatz zwischen warmen Schloten. | dampfende Schlote | – |
| Der letzte Hochofen | Drei Öfen im Halbkreis. | die drei Öfen | runder Platz für das Duell |

Roboter: vorher bei Startwert 1 und 2 verloren, jetzt bei 1 bis 3 gewonnen (13,2 · 14,5 · 13,1 Minuten). Damit etwas über dem Soll von 12, und bis zu 87 m ohne Ereignis (vorher 88).

![Vorher und nachher](karten-feuer/ash_fires.jpg)

### Fürst Karhaz: Auf dem Damm zum Krater

Lichtgedanke: Lava von beiden Seiten, vorn immer das nächste Tor.

| Raum | Was ist der Ort? | Wahrzeichen | Kampf |
|---|---|---|---|
| Das Ufer | Das Heer, das vor den Helden kam, blieb hier liegen. | verbrannter Baum, Bogen zum Damm | – |
| Das Tor der Sonne | So wollte er gesehen werden: ein König im Licht. | sein Standbild | Hof mit freier Mitte |
| Windschatten der Mauer | Rastplatz mitten in der Lava. | Zelt am Glutrand | – |
| Das Tor der Kette | Die Sonnenkette liegt quer über den Hof. | zwei Glieder | die Glieder teilen den Hof |
| Das Tor der Asche | Leute, die hinauswollten, als er die Sonne anband. | Menge der Erstarrten | Deckung zwischen den Figuren |
| Krater des Aschefürsten | unverändert, die Arena gehört auch zur freien Karte | Sonnenmosaik | unverändert |

Roboter, Startwert 1: vorher verloren, jetzt gewonnen nach 21,0 Minuten mit drei Stürzen. Ein einzelner Lauf, als Zeitmaß nicht belastbar.

![Vorher und nachher](karten-feuer/ash_karhaz.jpg)

### Die verschütteten Brunnen: An der verschütteten Brunnenstraße

Lichtgedanke: eine Laterne je Hof, dort ist das Wasser.

- **Das Straßenende:** Die letzten Dächer ragen aus der Asche, die Fuhrwerke blieben hier stehen.
- **Brunnen der Färber:** Bottiche und Wäscheleinen zwischen den Dächern; nur an einem Brunnen wächst Moos.
- **Zwischen den Dächern:** Der Weg läuft über die Firste, und man kämpft zwischen den Giebeln.
- **Der Dachboden:** Dielen, Kisten und ein Bett unter einem halben Dach.
- **Brunnen der Gerber:** Häute auf Rahmen um Laugengruben, hinten der zweite Brunnen.
- **Die verwehte Kreuzung:** Ein steckengebliebenes Fuhrwerk versperrt die halbe Straße.
- **Der Brunnenplatz:** Der geflieste Platz unter dem Standbild, frei für die Nester.

Roboter, fünf Startwerte: vorher 2 Siege, jetzt 3; gewonnene Läufe 17 bis 21 Minuten wie bisher.

![Vorher und nachher](karten-feuer/ash_wells.jpg)

### Glas für die Laternen: In der Glasschlucht

Lichtgedanke: nur die Splitter leuchten.

- **Der Einstieg:** Hier lagerten die Glassucher.
- **Die singende Wand:** Übermannshohe Splitter im Halbkreis, davor schlafen die Bestien.
- **Der Spalt:** Kaum breiter als zwei Schilde, an der Außenseite fehlt der Fels.
- **Splittergrund:** Der Boden liegt voller Scherben, und von oben kommen neue.
- **Schwarzer Knick:** Kisten voller Glas und ein stehengelassener Wagen in der Kurve.
- **Die Glaswand:** Fünf Splitter bilden eine Wand, außen bleibt die Runde für den Dieb frei.

Roboter, acht Startwerte: vorher 2 Siege, jetzt 5.

![Vorher und nachher](karten-feuer/ash_glass.jpg)

### Ein Feuer für die Verirrten: Auf dem Feuerfelsen

Lichtgedanke: der Wald ist dunkel, vorn brennt das Feuer.

- **Der Hangweg:** Ein verlassener Karren am Rand des Brandwalds.
- **Der Holzschlag:** Gestapelte Stämme, dazwischen schlafen die Bestien.
- **Köhlerplatz:** Zwei Meiler am Abgrund.
- **Verbrannter Hain:** Fünf glimmende Stämme stehen über dem Weg.
- **Der Holzstapel:** Hütte und Wintervorrat, außen die Runde für den Dieb.
- **Die Felsnase:** Der letzte Fels: Das Feuer steht so, dass man es im ganzen Tal sieht.

Roboter, Startwerte 3 bis 5: vorher 14,9 Minuten im Mittel, jetzt 16,6. Das ist länger, vermutlich weil der Dieb jetzt eine freie Runde hat.

![Vorher und nachher](karten-feuer/ash_signal.jpg)

### Der vergessene Lohn: An der alten Erzbahn

Lichtgedanke: Signallaternen am Gleis.

- **Das Verladegleis:** Kran und Kisten an der Rampe.
- **Die Weiche:** Zwei Gleise treffen sich vor dem Stellwerk.
- **Das Lohnbüro:** Zwei Zahltische vor dem Kassenhaus, davor die Absperrung für die Schlange.
- **Das Viadukt:** Unter den Schwellen ist nichts mehr.
- **Der Sprengplatz:** Der aufgebrochene Berg, die Fässer stehen noch bereit.
- **Die Endstation:** Prellbock, Schmelzofen und Kran: Weiter fuhr hier niemand.

Roboter, drei Startwerte: vorher 2 Siege, jetzt 3; 13,7 bis 16,2 Minuten.

![Vorher und nachher](karten-feuer/ash_pay.jpg)

### Die Glassucher: Im Glasbläserdorf

Lichtgedanke: Glaskugeln glimmen vor den Türen.

- **Der Dorfweg:** Zäune, ein Apfelkarren und der alte Torbogen.
- **Die Lehmgrube:** Der Karren steht bis zur Achse im Wasser.
- **Platz am Kuppelofen:** Der große Ofen brennt noch, man kämpft um ihn herum.
- **Das Sandlager:** Ein Haufen heller Sand und die Säcke dazu.
- **Die Schleiferei:** Bänke, Schleifstein und drei Käfige, von denen einer besetzt ist.
- **Der Trockenhof:** Regale voller heißer Kugeln in einer Reihe.
- **Hinter dem Dorf:** Am letzten Zaun beginnt wieder die Asche.

Roboter, zwei Startwerte: vorher 1 Sieg, jetzt 2 (11,5 und 10,7 Minuten). Der Kuppelofen, der dem Platz den Namen gibt, fehlte vorher auf der fertigen Karte (drei Startwerte geprüft), jetzt steht er.

![Vorher und nachher](karten-feuer/ash_glaziers.jpg)

### Der alte Bauernhof: Auf dem alten Bauernhof

Lichtgedanke: der rauchende Schornstein am Ende.

- **Der Feldweg:** Zäune auf beiden Seiten und ein beladener Karren.
- **Das Stoppelfeld:** Das letzte Getreide steht in Reihen, zwischen ihnen schleicht man hindurch.
- **Der verkohlte Obstgarten:** Nur die Reihen der Bäume sind geblieben.
- **Die Scheune:** Heu, Holz und außen die Runde für den Dieb.
- **Der Rübenacker:** Rübenreihen am Brunnen, dort graben sich die Nester ein.
- **Das Wohnhaus:** Dielen, Bett und Tisch ohne Dach, und der Schornstein raucht.

Roboter, zwei Startwerte: vorher 13,4 und 16,5 Minuten, jetzt 16,1 und 14,9.

![Vorher und nachher](karten-feuer/ash_siblings.jpg)

### Maera geht mit: Auf dem Urnenberg

Lichtgedanke: Kerzen, nach oben immer mehr.

- **Der Fuß des Berges:** Ein Bogen über der ersten Stufe.
- **Untere Terrasse:** Reihen gleicher Urnen, dazwischen schlafen die Wächter.
- **Die erste Treppe:** Eine Statue bewacht die Kurve.
- **Mittlere Terrasse:** Drei gleiche Gräber, eines ohne Namen.
- **Obere Terrasse:** Offene Königssärge zwischen Feuerkörben.
- **Die Bergkapelle:** Altar und Bänke unter freiem Himmel.

Roboter, drei Startwerte: vorher 1 Sieg, jetzt 3.

![Vorher und nachher](karten-feuer/ash_blessing.jpg)

### Die dunkle Stunde: Rund um den Ascheschlund

Lichtgedanke: Violett aus der Tiefe, Kerzen nur am sicheren Rand.

- **Der sichere Rand:** Tallas Lager mit Zaun zum Abgrund.
- **Riss am Knochenfeld:** Rippen eines Tiers, das nicht mehr weglief.
- **Geneigter Fels:** Rastplatz unter einem schiefen Runenstein.
- **Riss im Steinkreis:** Einige Steine des Kreises hat der Riss schon geholt.
- **Abgebrochene Straße:** Das Pflaster endet an einem Loch.
- **Riss am Abgrund:** Zwei Ketten halten den Splitter im Rand.

Roboter, fünf Startwerte: vorher 4 Siege, jetzt 5. Im ersten Entwurf hing ein Lauf an der abgebrochenen Straße fest, dort ist jetzt mehr Platz.

![Vorher und nachher](karten-feuer/ash_dark.jpg)

### Schwerter für die Toten: In Karhaz’ Kaserne

Lichtgedanke: Feuerkörbe in den Hofecken.

- **Vor dem Kasernentor:** Ein Kampfplatz vor dem Tor.
- **Die Waffenkammer:** Ständer an allen Wänden, ein Schleifstein davor.
- **Der Exerzierplatz:** Heller Sand mit Übungspfosten.
- **Die Arrestzelle:** Käfige in der Ecke.
- **Die Schlafbaracken:** Betten in Reihen, jedes gemacht.
- **Der Fahnenhof:** Schwarze Sonne im Pflaster vor dem Feldherrn.
- **Das Hintertor:** Zwei Türme, dahinter die Straße hinaus.

Roboter, drei Startwerte: vorher 14,4 · 12,2 · 12,5 Minuten, jetzt 15,0 · 13,2 · 16,1. Etwas länger.

![Vorher und nachher](karten-feuer/ash_arsenal.jpg)

### Die Ascheschlote: Zwischen den Ascheschloten

Lichtgedanke: die Ofenlöcher der Schlote.

- **Der Ascheweg:** Ein toter Baum und ein Karren mit Säcken.
- **Der hustende Krater:** Der Schlot spuckt Brocken, sie liegen überall.
- **Verstopfter Schlot:** Ein Schuttring um den kalten Ofen.
- **Kleiner Krater:** Drei Dampflöcher, um die man herumkämpft.
- **Der Doppelschlot:** Zwei Schlote aus einem Fuß, daneben die Fässer.
- **Schlot an der Schlucht:** Ketten halten ihn noch, bis man sie löst.
- **Jenseits der Schlucht:** Lager am alten Turm.

Roboter, drei Startwerte: vorher 2 Siege, jetzt 3.

![Vorher und nachher](karten-feuer/ash_vents.jpg)

### Die Seelen in den Urnen: In der Urnenhöhle

Lichtgedanke: Kerzen, dann Violett, am Ende Tageslicht.

- **Der Höhlenmund:** Eine Laterne am Fels, die ersten Urnen.
- **Kammer der tausend Urnen:** Urnen in Reihen, aus einer flüstert es.
- **Der Knochengang:** Ein Gerippe füllt die halbe Höhle.
- **Die Heizkammer:** Hier verbrennen sie, was in den Urnen war.
- **Tropfengang:** Ein Teich mit leuchtenden Pilzen.
- **Das Seelengefängnis:** Käfige und Urnen um einen Runenstein.
- **Der Ausgang ins Licht:** Gräber auf hellem Gras.

Roboter, drei Startwerte: vorher 1 Sieg, jetzt 2.

![Vorher und nachher](karten-feuer/ash_urns.jpg)

### Rostzahn: In der Knochenschlucht

Lichtgedanke: offener Himmel, nur eine Laterne am Eingang.

- **Der letzte Karren:** Zerstreute Ladung.
- **Rostzahns Futterplatz:** Zertrümmerte Wagen gegenüber einem Gerippe.
- **Unter den Rippen:** Man geht an Riesenrippen entlang wie an Säulen.
- **Der Rammplatz:** Keine Säule steht mehr gerade.
- **Rostzahns Bau:** Der Eingang ist der Schädel seines Vorgängers.

Roboter, fünf Startwerte jetzt: 4 Siege; auf 1 bis 3 vorher 9,0 Minuten im Mittel, jetzt 7,3. Bis zu 97 m ohne Ereignis, vorher 68.

![Vorher und nachher](karten-feuer/ash_tusk.jpg)

### Der Glutrufer: Auf den Glutinseln

Lichtgedanke: überall Glut von unten.

- **Das Schlackenufer:** Der letzte feste Boden.
- **Insel der Rauchsäulen:** Vier Feuerschalen um einen Aschekreis.
- **Die Schwarze Klippe:** Schwarzes Glas an der Außenseite.
- **Insel im Rauch:** Ein Kreis aus Runensteinen.
- **Die Knocheninsel:** Rast unter Rippen.
- **Der Rufplatz:** Glutstrahlen laufen auf seinen Stein zu.

Roboter, drei Startwerte: vorher kein Sieg, jetzt 1.

![Vorher und nachher](karten-feuer/ash_caller.jpg)

### Der Schlackenriese: Im alten Erztagebau

Lichtgedanke: Grubenlampen an den Kanten, unten glüht es.

- **Die Grubenkante:** Kran über der ersten Stufe.
- **Erste Sohle:** Gleise und Loren vor der Felswand.
- **Die Schrämwand:** In der Wand sieht man noch jeden Hieb.
- **Zweite Sohle:** Kohle, Loren und der Aufseherturm.
- **Die Förderrampe:** Lager der Fahrer unter dem Kran.
- **Der Grubengrund:** Unter der Kruste ist es noch flüssig.

Roboter, drei Startwerte: vorher 10,0 · 10,1 · 12,4 Minuten, jetzt 9,2 · 11,4 · 11,7.

![Vorher und nachher](karten-feuer/ash_giant.jpg)

## Karten mit neuer Raumform, Einrichtung aus dem Baukasten

Lage immer im Bild gesehen: „vorn“ ist unten. Bögen: oben vorher, unten jetzt, vier Räume je Karte bei 852×393.

### Aschelande

| Karte | Räume |
|---|---|
| `ash_hammer` Der Hammer des Urgroßvaters | Werkhof der Nagelschmiede: Teich links · Das Zunftzeichen: Mauerrest vorn · Hof der drei Hämmer: Lavabecken vorn · Die Kohlenluke: Abbruch links · Werkstatt des Urgroßvaters: Lavabecken vorn rechts |
| `ash_bandages` Verbände für Maera | Der Schlafsaal: Abbruch vorn rechts · Die Wäscherei: Mauerrest vorn links · Zeltgasse der Verwundeten: Teich vorn · Der stille Hof: Abbruch vorn · Das große Zelt: Abbruch vorn rechts |
| `ash_jester` Der Hofnarr | Die Kostümkammer: Abbruch rechts · Der linke Rang: Abbruch links · Die leeren Ränge: Mauerrest vorn · Hinter der Bühne: Abbruch rechts · Die große Bühne: Abbruch vorn links, Abbruch vorn rechts |
| `ash_cellar` Wein für die Wunden | Gewölbe der jungen Weine: Teich vorn links · Der Fassaufzug: Mauerrest vorn links · Die Schatzkammer des Kellermeisters: Abbruch vorn rechts · Der Saal der Riesenfässer: Mauerrest links, Mauerrest rechts |
| `ash_treasure` Corvins Schatzkarte | Platz der drei Truhen: Teich hinten links · Der Springbrunnen: Teich in der Mitte · Die Laube des Gärtners: Teich vorn links |
| `ash_telescope` Das große Fernrohr | Haus der Linsenschleifer: Abbruch vorn links · Der Aussichtsplatz: Abbruch vorn rechts · Der eingestürzte Hörsaal: Abbruch links · Unter der offenen Kuppel: Abbruch vorn links, Abbruch vorn rechts |
| `ash_salt` Die Salzsieder | Die Siedehütten: Teich vorn links · Zwischen den Salzbergen: Teich vorn |
| `ash_bricks` Eine Mauer zu viel | Die Verladehalle: Abbruch vorn rechts · Der Formplatz: Teich links · Der alte Brennofen: Lavabecken vorn · Die Trockenhalle: Lavabecken vorn · Die halbe Mauer: Abbruch vorn |
| `ash_caravan` Corvins Karawane | Der Hof der Ballen: Teich links · Der Brunnenhof: Abbruch vorn · Der Hof der Feuerschalen: Mauerrest vorn · Die Ställe: Abbruch vorn links · Das Morgentor: Teich links |
| `cit_beast` Die Aschebestie | Die Schwanzwirbel: Abbruch hinten rechts · Der Schädel: Felsblock vorn links, Abbruch vorn rechts |
| `cit_coal` Die heißeste Kohle | Rutschende Halde: Abbruch links · Die Kohlenwaage: Lavabecken vorn links · Karrenplatz: Felsblock in der Mitte · Schwelende Meiler: Abbruch rechts · Der Kohleturm: Lavabecken vorn links |
| `frost_stones` Warme Füße | Das glühende Lager: Lavabecken rechts · Bank der Steinmetze: Teich rechts · Am alten Förderschacht: Abbruch vorn links · Der Verladeplatz: Lavabecken vorn · Die Rampe zur Fahrstraße: Abbruch vorn rechts |
| `morning_glass` Das Glas für Linns Zimmer | Der Hof der Glasgießer: Lavabecken links · Der erste liegen gebliebene Wagen: Abbruch links · Die Kurve unter dem Steilhang: Lavabecken vorn · Das Lager am Seilzug: Mauerrest rechts · Die Verladerampe nach Osten: Abbruch vorn links |
| `doors_chainforge` Kein Feierabend | Der Gleishof: Lavabecken rechts · Die Kettenhalle: Abbruch vorn rechts · Das glühende Lager: Lavabecken links · Der Ölkeller: Abbruch links · Der Hammerhof: Lavabecken vorn · Vor der Schmiede: Lavabecken rechts |
| `doors_kiln` Wo Rauch ist | Der erste Meiler: Teich links · Der Holzplatz: Abbruch links · Der verkohlte Hain: Teich vorn links · Der letzte Meiler: Abbruch vorn · Vor der Köhlerhütte: Abbruch vorn rechts |
| `doors_links` Ragnas elf Glieder | Der Verladekai: Lavabecken rechts · Unter der Glutrinne: Lavabecken links · Der Kohlenspeicher: Lavabecken vorn · Am Hafengleis: Lavabecken vorn · Das Hafentor: Lavabecken vorn rechts |
| `doors_toys` Finns Holztiere | Die Bärenmulde: Teich vorn · Der Ascheacker: Felsblock vorn · Der Entenpfuhl: Teich links · Der Koboldhügel: Teich in der Mitte |
| `hunt_powder` Vorsicht. Wirklich. | Unter dem Überhang: Abbruch vorn links · Der erste Krater: Abbruch links · Die Sprengrinne: Abbruch rechts · Das verschüttete Dorf: Abbruch vorn links |
| `hunt_chainer` Der Stärkste von allen | Das volle Gleis: Lavabecken links · Graben der Müden: Abbruch links · Die große Winde: Lavabecken vorn links · Der Ziehdamm: Abbruch vorn links · Wo die Kette abhob: Lavabecken vorn rechts |

![ash_hammer](karten-feuer/ash_hammer.jpg)
![ash_bandages](karten-feuer/ash_bandages.jpg)
![ash_jester](karten-feuer/ash_jester.jpg)
![ash_cellar](karten-feuer/ash_cellar.jpg)
![ash_treasure](karten-feuer/ash_treasure.jpg)
![ash_telescope](karten-feuer/ash_telescope.jpg)
![ash_salt](karten-feuer/ash_salt.jpg)
![ash_bricks](karten-feuer/ash_bricks.jpg)
![ash_caravan](karten-feuer/ash_caravan.jpg)
![cit_beast](karten-feuer/cit_beast.jpg)
![cit_coal](karten-feuer/cit_coal.jpg)
![frost_stones](karten-feuer/frost_stones.jpg)
![morning_glass](karten-feuer/morning_glass.jpg)
![doors_chainforge](karten-feuer/doors_chainforge.jpg)
![doors_kiln](karten-feuer/doors_kiln.jpg)
![doors_links](karten-feuer/doors_links.jpg)
![doors_toys](karten-feuer/doors_toys.jpg)
![hunt_powder](karten-feuer/hunt_powder.jpg)
![hunt_chainer](karten-feuer/hunt_chainer.jpg)

### Wüste

| Karte | Räume |
|---|---|
| `sands_trail` Kasimirs Spur | Das Suppenlager: Abbruch vorn · Kamm der verwehten Karren: Felsblock hinten · Lager unter dem Segel: Dünenzunge vorn links · Der Hohlweg der Späher: Abbruch rechts · Kasimirs letztes Lager: Mauerrest vorn links |
| `sands_lampers` Die Lampenmacher | Hof mit dem Ladekran: Dünenzunge vorn rechts · Gasse der Öllampen: Abbruch vorn · Der Hof der Glasöfen: Mauerrest vorn links · Das Glaslager: Abbruch rechts · Die Zählstube des Aufsehers: Dünenzunge vorn · Der Platz vor dem Osttor: Abbruch vorn links |
| `sands_mirrors` Die drei großen Spiegel | Platz des ersten Spiegels: Abbruch links · Gasse der zerbrochenen Linsen: Dünenzunge links · Platz des zweiten Spiegels: Felsblock vorn · Die Werkstatt im Sand: Abbruch vorn |
| `sands_marshal` Der letzte Hauptmann | Der Wachposten am Ölkeller: Abbruch vorn · Der Appellplatz: Mauerrest links · Der Wachposten am Gitter: Abbruch links · Die Kettenrampe: Felsblock links · Kasimirs Feldlager: Abbruch vorn rechts, Abbruch vorn links |
| `sands_lamps` Nesrins Lampen | Der Palmengarten der Motten: Mauerrest vorn · Der Umlenkplatz: Abbruch links · Der Haufen gestohlener Lampen: Dünenzunge vorn links · Die Lampe im Strahl: Dünenzunge links · Vor Nesrins Tür: Abbruch vorn rechts |
| `sands_nesrin` Nesrin, die Lichtwärterin | Ebene der Umgekehrten: Abbruch vorn · Die Gräber der Lichtsucher: Felsblock rechts · Der Hof der zugehängten Spiegel: Abbruch rechts |
| `sands_village` Licht für sieben Dörfer | Das Dorf der Weber: Mauerrest rechts · Am trockenen Teich: Dünenzunge links · Der Dorfplatz: Abbruch vorn · Platz der drei Brunnen: Abbruch vorn rechts |
| `sands_polish` Tarik putzt Spiegel | Der versunkene Linsenhof: Abbruch links · Treppe zwischen den Mauern: Mauerrest vorn · Nesrins alte Putzkammer: Dünenzunge links · Das Zelt der Lampenmacher am Turmweg: Abbruch vorn rechts |
| `sands_well` Wasser für die Reisenden | Der Schakalbau: Dünenzunge vorn · Kehre über dem Abgrund: Abbruch links · Lager der Durstigen: Dünenzunge links · Der tiefe Brunnenhof: Abbruch vorn rechts |
| `sands_chains` Reste der Kette | Der Hof der drei Särge: Abbruch vorn · Die Gasse der Händler: Mauerrest vorn · Der Platz der glühenden Glieder: Abbruch vorn · Das Südtor der Stadt: Dünenzunge links |
| `sands_moth` Der Lampenfresser | Der leer getrunkene Rastplatz: Abbruch rechts · Allee der Lampenpfähle: Dünenzunge rechts · Der staubige Windbruch: Abbruch vorn · Die Spur aus Öl: Mauerrest links · Das Nest des Lampenfressers: Abbruch vorn rechts, Abbruch vorn links |
| `sands_traders` Die Händler ohne Lampe | Der Käfigsteg: Dünenzunge vorn links · Zwischen den Kielen: Abbruch vorn · Die alte Mole: Dünenzunge vorn links |
| `sands_dark` Dunkler als dunkel | Das Knochenfeld: Abbruch links · Letztes Lager der Lampenlosen: Abbruch vorn · Unter der rutschenden Wand: Abbruch vorn links · Der Grat über dem Loch: Abbruch rechts · Die vier schwarzen Löcher: Abbruch vorn |
| `sands_colors` Drei Farben für Jorid | Der Hof der Sonnenuhren: Dünenzunge links · Der Säulengang der Maler: Dünenzunge links · Die Farbküche: Mauerrest links |

![sands_trail](karten-feuer/sands_trail.jpg)
![sands_lampers](karten-feuer/sands_lampers.jpg)
![sands_mirrors](karten-feuer/sands_mirrors.jpg)
![sands_marshal](karten-feuer/sands_marshal.jpg)
![sands_lamps](karten-feuer/sands_lamps.jpg)
![sands_nesrin](karten-feuer/sands_nesrin.jpg)
![sands_village](karten-feuer/sands_village.jpg)
![sands_polish](karten-feuer/sands_polish.jpg)
![sands_well](karten-feuer/sands_well.jpg)
![sands_chains](karten-feuer/sands_chains.jpg)
![sands_moth](karten-feuer/sands_moth.jpg)
![sands_traders](karten-feuer/sands_traders.jpg)
![sands_dark](karten-feuer/sands_dark.jpg)
![sands_colors](karten-feuer/sands_colors.jpg)

### Land im Morgen

| Karte | Räume |
|---|---|
| `morning_albrecht` Albrecht, der Haushofmeister | Der Hof der acht Läden: Teich vorn · Der Speisesaal ohne Gäste: Teich rechts |
| `morning_apples` Äpfel für alle | Die Wiese der Bienenkörbe: Teich rechts · Der gedeckte Erntetisch: Hecke links · Die alte Apfelpresse: Teich rechts · Der Garten der Marmeladenköchin: Teich in der Mitte · Der Hang mit den ältesten Bäumen: Hecke vorn links |
| `morning_beacon` Ein Feuer auf dem Hügel | Der Holzstapel der Falter: Teich links · Die Kehre am Bildstock: Felsblock vorn · Der Holzschlag am Steilhang: Teich vorn · Die letzte Weide vor dem Gipfel: Felsblock rechts · Der Gipfel mit der Bank: Felsblock vorn links |
| `morning_bell` Die Morgenglocke | Das Wehr mit dem langen Seil: Teich links · Das Haus des Müllers: Hecke rechts · Der Mostkeller unter freiem Himmel: Teich vorn · Der Friedhof an der Kapellenmauer: Hecke links · Der Kapellenhof: Teich vorn links |
| `morning_bells` Wer läutet da die ganze Nacht? | Der Schlafsaal, in dem keiner schläft: Mauerrest vorn links · Der Gang mit den Klingelschnüren: Teich rechts · Der Saal des guten Geschirrs: Teich vorn · Die Kammer der Wachsreste: Mauerrest vorn · Der stille Hof: Hecke vorn links |
| `morning_dark` Drei Stellen ohne Morgen | Die Weide ohne Hahnenschrei: Abbruch vorn · Der Steinbruch im Halbdunkel: Abbruch links · Der Platz der wachen Toten: Abbruch vorn links · Der dunkelste Garten im Tal: Abbruch vorn |
| `morning_lantern` Linns Laterne geht nach Hause | Die Haltestelle der Kutschen: Hecke vorn links · Die Senke der wandernden Schatten: Teich links · Der Holzplatz am Waldrand: Teich links · Der Bildstock der Fuhrleute: Hecke vorn · Die Terrasse vor dem Gartentor: Teich vorn links · Linns Garten: Teich vorn rechts |
| `morning_looms` Zweihundertzwölf Tücher | Die Spinnstube: Mauerrest links · Die Straße der Wollhändler: Teich vorn · Der Hof der Färberei: Teich vorn · Die Trockenwiese am Teich: Hecke rechts · Mechthilds großes Webhaus: Mauerrest vorn rechts · Die Bleiche hinter dem Webhaus: Teich vorn links |
| `morning_names` Die Namen auf den Steinen | Der Stein der Bäckerin: Teich vorn · Der Platz des Steinmetzen: Hecke vorn · Die Reihe der Familie Brandt: Teich links · Die Bank mit dem Holzhund: Hecke links · Der letzte freie Stein: Teich vorn rechts |
| `morning_nap` Maera schläft aus | Vier Strohbetten im Heckenhof: Teich vorn · Der Weg der Gähnenden: Hecke vorn · Das weiche Rondell: Teich vorn · Der beste Apfelbaum im Tal: Teich vorn rechts · Das Frühstück auf der Wiese: Hecke links |
| `morning_scarecrow` Die Vogelscheuche läuft weg | Das zertretene Weizenfeld: Teich vorn · Der Rastplatz der Krähen: Hecke links · Der Hof der Drescher: Teich vorn links · Die Hutspur im Korn: Hecke rechts · Das Feld, auf dem sie wohnt: Teich vorn links |
| `morning_sleepless` Drei, die nicht schlafen können | Bodos Kettenwinde: Hecke links · Der Platz mit der Hängematte: Teich links · Egils Holzstapel: Teich in der Mitte · Die Wiese, auf der man flüstert: Teich rechts · Die große Schlafwiese: Hecke vorn |
| `morning_trail` Wohin gehen sie alle? | Das Nachtlager im Stoppelfeld: Teich links · Die liegen gelassene Ernte: Hecke vorn · Neun Paar Schuhe: Hecke links · Der Unterstand der Schnitter: Teich rechts · Das Lager unter dem großen Tuch: Teich vorn links |
| `morning_witness` Drei, die sich erinnern | Bertas Küche: Teich in der Mitte · Der Hof mit den Regentonnen: Hecke vorn · Der Pferdestall: Mauerrest vorn · Die Remise ohne Schlitten: Teich links · Die Wäschekammer am Speiseaufzug: Mauerrest vorn rechts · Der Kräutergarten der Köchin: Teich vorn rechts |

![morning_albrecht](karten-feuer/morning_albrecht.jpg)
![morning_apples](karten-feuer/morning_apples.jpg)
![morning_beacon](karten-feuer/morning_beacon.jpg)
![morning_bell](karten-feuer/morning_bell.jpg)
![morning_bells](karten-feuer/morning_bells.jpg)
![morning_dark](karten-feuer/morning_dark.jpg)
![morning_lantern](karten-feuer/morning_lantern.jpg)
![morning_looms](karten-feuer/morning_looms.jpg)
![morning_names](karten-feuer/morning_names.jpg)
![morning_nap](karten-feuer/morning_nap.jpg)
![morning_scarecrow](karten-feuer/morning_scarecrow.jpg)
![morning_sleepless](karten-feuer/morning_sleepless.jpg)
![morning_trail](karten-feuer/morning_trail.jpg)
![morning_witness](karten-feuer/morning_witness.jpg)

## Entscheidungen

- Alle Kennungen, Ziele und Grundrisspunkte bleiben, geändert werden Form und Inneres der Räume. Gespeicherte Läufe bauen die Karte aus dem Startwert neu.
- **Dieb-Ablauf (`runner`):** Er rennt eine Runde bei zwei Dritteln des Raumradius. Stand dort etwas, lief er in den Nachbarraum, und die Last blieb liegen und gesperrt, solange im Zielraum noch Gegner standen. Die Auftragszeile sagt dann trotzdem „Hebt die Last wieder auf“. Die Runde bleibt deshalb in allen Dieb-Räumen frei. Die irreführende Zeile gehört zur Auftragslogik und ist hier nicht geändert.
- **Wahrzeichen zuerst:** Große Dinge stehen, bevor Ziele und Abläufe ihren Platz suchen. Vorher verschwand je nach Startwert ausgerechnet das Wahrzeichen. `node e2e/fehlt.mjs <auftrag> --gross 1,2,3` prüft das.
- Tore der Abläufe (hier das Zolltor) stehen auf dem Weg hinter dem Bogen, nicht mehr in ihm.

## Wünsche für neue Wahrzeichen (Zuteilung durch den Lead)

- **Großes Zolltor** (Alte Zollstraße): zwei Türme mit Wehrgang darüber und offener Durchfahrt von 8 m, etwa 12 m breit und 8 m hoch. Heute stehen dort zwei einzelne Turmstümpfe mit einem Bogen.

## Änderungen an gemeinsamen Dateien

- `tools/bau.ts`: drei Zeilen wortgleich aus `claude/karten-hoehe`.
- `e2e/orte.mjs` und eine Zeile in `src/render/dev/main.ts`: wortgleich aus `claude/karten-wald`.
- Neu: `orte_kit.ts`, die drei `*_formen.ts`, `e2e/raumbild.mjs`, `e2e/fehlt.mjs`.

## Als Nächstes

1. Die 47 Karten Raum für Raum einrichten, zuerst die Geschichte in Wüste und Morgenland.
2. Freie Karten der drei Gebiete.
