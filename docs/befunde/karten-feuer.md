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

## Entscheidungen

- Alle Kennungen, Ziele und Grundrisspunkte bleiben, geändert wird das Innere der Räume. Gespeicherte Läufe bauen die Karte aus dem Startwert neu.
- Tore der Abläufe (hier das Zolltor) stehen auf dem Weg hinter dem Bogen, nicht mehr in ihm.

## Wünsche für neue Wahrzeichen (Zuteilung durch den Lead)

- **Großes Zolltor**: zwei Türme mit Wehrgang darüber und offener Durchfahrt von 8 m, etwa 12 m breit und 8 m hoch. Heute stehen dort zwei einzelne Turmstümpfe mit einem Bogen.

## Änderungen an gemeinsamen Dateien

Keine. `orte_kit.ts`, `e2e/raumbild.mjs` und `e2e/fehlt.mjs` sind neu.
