# Karten neu: Aschelande, Wüste, Land im Morgen (K4)

Zweig `claude/karten-feuer`. Auftrag: `karten-auftrag.md`. Die Karten sind der Reihe nach fertig; was hier nicht steht, ist noch beim Alten.

## Stand

| Gebiet | fertig | offen |
|---|---|---|
| Aschelande | 12 von 39 Auftragskarten im Spiel, 8 weitere fertig gebaut und geparkt (siehe unten) | `ash_hammer`, `ash_bandages`, `ash_jester`, `ash_cellar`, `ash_treasure`, `ash_telescope`, `ash_salt`, `ash_bricks`, `ash_caravan`, `cit_beast`, `cit_coal`, `frost_stones`, `morning_glass`, `doors_chainforge`, `doors_kiln`, `doors_links`, `doors_toys`, `hunt_powder`, `hunt_chainer`, dazu die freie Karte |
| Wüste | 0 von 14 | alle, dazu die freie Karte |
| Land im Morgen | 0 von 14 | alle, dazu die freie Karte |

### Entscheidung für den Lead: Größe der Helfer

`tests/laden.test.ts` erlaubt dem Requisitenhelfer 730 kB und dem Kartenhelfer 430 kB. Beide enthalten sämtliche Karten aller Gebiete. Gemessen mit Brotli, gleicher Bau:

| Stand | Kartenhelfer | Requisitenhelfer |
|---|---|---|
| Lead `13b7e4e` | 378,1 | 654,9 |
| dazu 12 neue Karten | 385,8 | 662,9 |
| dazu alle 20 | 389,0 | 666,3 (im Test 733, erlaubt 730) |

Diese Messung liegt um etwa 67 kB (Requisiten) unter der des Tests, die Unterschiede zwischen den Zeilen gelten für beide. Zwölf Karten kosten rund 8 kB und brauchen damit das Polster auf, das alle sechs Karten-Sessions zusammen haben. Runden der Koordinaten spart 0,1 bis 0,8 kB, eine gepackte Schreibweise der Listen gar nichts: Die Daten sind schon dicht.

Vorschlag: Die Helfer laden den Kartenbau je Gebiet nach, statt alle Gebiete mitzubringen. Dann zählt für den Start einer Karte nur noch ihr eigenes Gebiet. Das ändert `gen/regions/index.ts`, `generator.ts` und die beiden Helfer, betrifft also alle, deshalb ist es hier nicht gemacht.

**Geparkt** in `ashlands_orte4.ts`: Urnenberg, Schlund, Kaserne, Schlote, Urnenhöhle, Knochenschlucht, Glutinseln, Tagebau. Einhängen heißt, in `ashlands_look2.ts` und `ashlands_look3.ts` den alten Eintrag zu ersetzen. Ihre Bilder und Messwerte unten stammen vom eingehängten Stand. Auf den Glutinseln berührten sich bei Startwert 7 zwei Fässer; die Stelle ist geändert, aber nicht erneut geprüft.

### Zu den Messungen

Auf dem Zweig des Leads (`13b7e4e`) schlägt `missions.four › cit_mirrors › arcanist` auch ohne diese Karten fehl.

Die Robotermessungen laufen mit Grundausrüstung und dem Wächter allein. Einzelne Läufe schwanken stark, zwei bis acht Startwerte zeigen nur grobe Unterschiede. Zu viert lief bisher nur der allgemeine Test `missions.four`. Bei den freien Aufträgen liegt der Roboter vor und nach dem Umbau meist über dem Soll von 6 bis 9 Minuten.

Leistung, an zehn neuen Räumen auf `high` gemessen (1600×900): höchstens 44 Zeichenaufrufe und rund 130.000 Dreiecke. Die übrigen Räume sind auf `medium` bei 852×393 betrachtet, ein Teil davon zusätzlich am PC.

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

## Entscheidungen

- Alle Kennungen, Ziele und Grundrisspunkte bleiben, geändert wird das Innere der Räume. Gespeicherte Läufe bauen die Karte aus dem Startwert neu.
- **Dieb-Ablauf (`runner`):** Er rennt eine Runde bei zwei Dritteln des Raumradius. Stand dort etwas, lief er in den Nachbarraum, und die Last blieb liegen und gesperrt, solange im Zielraum noch Gegner standen. Die Auftragszeile sagt dann trotzdem „Hebt die Last wieder auf“. Die Runde bleibt deshalb in allen Dieb-Räumen frei. Die irreführende Zeile gehört zur Auftragslogik und ist hier nicht geändert.
- **Wahrzeichen zuerst:** Große Dinge stehen, bevor Ziele und Abläufe ihren Platz suchen. Vorher verschwand je nach Startwert ausgerechnet das Wahrzeichen. `node e2e/fehlt.mjs <auftrag> --gross 1,2,3` prüft das.
- Tore der Abläufe (hier das Zolltor) stehen auf dem Weg hinter dem Bogen, nicht mehr in ihm.

## Wünsche für neue Wahrzeichen (Zuteilung durch den Lead)

- **Großes Zolltor** (Alte Zollstraße): zwei Türme mit Wehrgang darüber und offener Durchfahrt von 8 m, etwa 12 m breit und 8 m hoch. Heute stehen dort zwei einzelne Turmstümpfe mit einem Bogen.

## Änderungen an gemeinsamen Dateien

Keine außerhalb der Aschelande. `orte_kit.ts`, `e2e/raumbild.mjs` und `e2e/fehlt.mjs` sind neu.
