# Aussehen der neuen Kapitel: Auftragsdinge

Die Auftragsdinge der fünf neuen Kapitel haben eigene Modelle statt Kisten, Krügen und Schneewehen von der Stange. Regeln, Texte und Kennungen sind unverändert.

![Frostkrone](aussehen-frostkrone.jpg)
![Wüste, Nebelmeer, Unterstadt, Land im Morgen](aussehen-uebrige.jpg)

Je Paar oben vorher, unten nachher, gleiche Kamera. Der volle Spiegel leuchtet im Spiel inzwischen etwas schwächer als auf dem Bogen.

## Was neu aussieht
| Kapitel | Ding | Aussehen und Bewegung |
|---|---|---|
| Frostkrone | Linns Schlitten | Kanonenofen mit Rohr, Rauch und Flamme, die mit der Hitze wächst. Man sieht, wie viele Scheite noch da sind. Seil bis zur Hand dessen, der zieht; Schnee spritzt an den Kufen |
| | Ladung | Decken und Buch, beim Suppenauftrag ein dampfender Kessel |
| | Schneewehe, Wall | Sinkt beim Schaufeln, Schnee fliegt, zwei Haufen bleiben liegen |
| | Linns Sachen, Eis, Steine | Offene Truhen, fünf Füllungen: Decke, Buch, Handschuhe, Eisblöcke, warme Steine |
| | Glocken, Botenfahnen | Glockenriemen im Schnee; die Fahne richtet sich auf und weht |
| Wüste | Spiegel | Auf der blinden Scheibe wächst das gefangene Licht, voll strahlt er mit Staub im Licht |
| | Spuren, Lampen, Griffe, Farben, Muscheln | Lagerrest, kleine Messinglampe, gebündelte Kurbelgriffe, Farbschalen, Muschelbett |
| Nebelmeer | Flaschenpost, Kiel, Bernstein | Flasche mit Brief, Kielbalken, offenes Bernsteinkästchen |
| | Fischerboote | Mast, Netz und Fangkorb, je Boot eigene Segelfarbe |
| Unterstadt | Akten, Leuchtmoos | Verschnürte Aktenbündel in drei Spielarten, Moos im Glas |
| Land im Morgen | Äpfel, Glas, Rosen | Apfelkiste, Scheiben im Ständer, blühender Rosenbusch |

Benutzbares bleibt golden umrandet, Rot kommt nirgends vor.

## Schon fertig aus den anderen Zweigen
Diese Dinge habe ich im Code durchgesehen und nicht geändert: Kerzenwand (gehört schon zu den Requisiten der Unterstadt), Signalfeuer und Bootsrumpf (Nebelmeer), Handglocke und Kellerleute mit Augenbinde (Unterstadt), großes Tuch und Tuch über der Laterne (Land im Morgen).

## Was noch offen ist
- **Vier Kapitel fehlen auf dem gemeinsamen Stand:** Wüste, Nebelmeer, Unterstadt und Land im Morgen sind bei J noch nicht eingemischt. Ihre Dinge sind über Auftrag und Platzhalter angeschlossen und einzeln geprüft, aber noch nicht im gespielten Auftrag gesehen. Nur die Fischerboote habe ich in einem Probestand mit dem Zweig von L angesehen.
- **Laterne beim Morgenzug:** Der Träger hat nur einen Lichtkreis, keine sichtbare Laterne in der Hand. Das geht erst, wenn der Zweig von R eingemischt ist.
- **Benannte Gegner** (etwa Torwächter, Brückenriese) sind wie in den Hauptkapiteln vergrößerte Gegner ihres Gebiets, keine eigenen Figuren.

## Für alle, die weitere Dinge anlegen
- Modelle: `src/render/environment/objects/questModels.ts` (Namen `q_…`). Zuordnung: `SWAP` in `questKinds.ts`, Auftrag und Platzhalter zu Modell. Die Regeln brauchen nur `data.look`.
- Der Auftrag einer Karte steht für die Darstellung in `LevelMap.quest`.
- Bilder: `node src/render/dev/dinge.mjs <ziel.png> --region … --liste '[…]'` stellt Dinge in der echten Welt nebeneinander.
- Test: `tests/render.questThings.test.ts`.

## Kosten je Gebiet
Siehe `kosten-etappen.md`, Abschnitt „Zweite Runde“.
