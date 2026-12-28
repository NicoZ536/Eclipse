# Karten neu: Aschelande, Wüste, Land im Morgen (K4)

Zweig `claude/karten-feuer`. Auftrag: `karten-auftrag.md`. Die Karten sind der Reihe nach fertig; was hier nicht steht, ist noch beim Alten.

## Befund vor dem Umbau

67 Auftragskarten: 37 in den Aschelanden, 14 in der Wüste, 16 im Land im Morgen (Aufträge aus anderen Etappen zählen dort, wo sie spielen). Betrachtet in der Spielansicht des iPhone quer (852×393), nicht in der Übersicht.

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

## Entscheidungen

- Alle Kennungen, Ziele und Grundrisspunkte bleiben, geändert wird das Innere der Räume. Gespeicherte Läufe bauen die Karte aus dem Startwert neu.
- **Dieb-Ablauf (`runner`):** Er rennt eine Runde bei zwei Dritteln des Raumradius. Stand dort etwas, lief er in den Nachbarraum, und die Last blieb liegen und gesperrt, solange im Zielraum noch Gegner standen. Die Auftragszeile sagt dann trotzdem „Hebt die Last wieder auf“. Die Runde bleibt deshalb in allen Dieb-Räumen frei. Die irreführende Zeile gehört zur Auftragslogik und ist hier nicht geändert.
- Tore der Abläufe (hier das Zolltor) stehen auf dem Weg hinter dem Bogen, nicht mehr in ihm.

## Wünsche für neue Wahrzeichen (Zuteilung durch den Lead)

- **Großes Zolltor** (Alte Zollstraße): zwei Türme mit Wehrgang darüber und offener Durchfahrt von 8 m, etwa 12 m breit und 8 m hoch. Heute stehen dort zwei einzelne Turmstümpfe mit einem Bogen.

## Änderungen an gemeinsamen Dateien

Keine außerhalb der Aschelande. `orte_kit.ts`, `e2e/raumbild.mjs` und `e2e/fehlt.mjs` sind neu.
