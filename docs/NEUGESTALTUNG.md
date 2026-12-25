# Neugestaltung von Figuren, Items, Objekten und Karten

Der Gesamtstil bleibt, wie `GRAFIKSTIL.md` ihn festlegt. Neu gebaut wird in dieser Reihenfolge, und jeder Schritt beginnt erst, wenn der vorige im Spiel abgenommen ist:

| Schritt | Umfang | Stand |
|---|---|---|
| 1 | Kuschel und Gizmo | ◐ in Arbeit |
| 2 | Alle Charaktere: Helden, Begleiter, Bewohner, Gegner, Bosse | ☐ |
| 3 | Alle Items: Waffen, Rüstungen, Schmuck und ihre Symbole | ☐ |
| 4 | Alle Objekte: Requisiten, Gebäude, Stationen | ☐ |
| 5 | Alle Karten | ☐ |

## Stil geht vor (feste Vorgabe)

Der 3D-Generator (Tripo) soll Arbeit abnehmen. Charaktere, Items, Objekte und Karten-Bausteine entstehen dort direkt im Stil des Spiels und werden möglichst fertig übernommen, nicht nachgebaut:

- Bei allem außer den Katern bekommt Tripo keine Referenzbilder. Die Modelle entstehen von Grund auf aus einer Textbeschreibung, die den Stil des Spiels vorgibt: vereinfachte Formen, ruhige Farbflächen, Farbsätze aus `GRAFIKSTIL.md`.
- Auch die Texturen kommen vom Generator: Bei Bewohnern, Gegnern, Bossen, Items und Objekten wird seine Farbgebung übernommen und nicht neu gemalt.
- Ausnahme Reesa: Nur ihr Kopf richtet sich nach der bestehenden Vorlage der Figur. Körper und Kleidung entstehen wie bei allen anderen frei im Stil des Spiels.
- Tuschekontur, Schraffur und Licht legt das Spiel automatisch darüber, weil sie sich mit der Kamera ändern. Dafür gibt es einen gemeinsamen Ladeweg für alle Modelle, keine Sonderlösung je Stück.
- Von Hand nachgebessert wird nur, was im Spiel nicht passt.
- Ausnahme Kater: Sie entstehen aus Vorlagen. Das Modell liefert die Form; Fellzeichnung und alle besprochenen Merkmale, die der Generator nicht trifft, werden danach von Hand richtiggestellt.
- Abgenommen wird im Spiel, nicht in der Vorschau des Generators: ein Bild in der üblichen Kamera neben unveränderten Figuren und Objekten.
- Grenzen für Dreiecke, Zeichenaufrufe und Startgröße gelten unverändert.

## Sicherung der bisherigen Fassung

Jede veröffentlichte Fassung bleibt im Verlauf von `main` erhalten, `main` wird nie überschrieben.

| Sicherung | Commit |
|---|---|
| Vor Schritt 1 (Fassung 60, live) | `07372efa5112b5a3fd43bd301edcf3d0f4c61b83` |
| Vor Schritt 2 (Kater abgenommen, alles andere alt) | wird beim Beginn von Schritt 2 eingetragen |

Regeln, damit sich auch einzelne Dinge zurückholen lassen:

- Je Figur, Item oder Objekt ein eigener Commit. Zurück geht es dann mit `git checkout <Sicherung> -- <Datei>` oder `git revert <Commit>`, ohne das übrige Neue zu verlieren.
- Kennungen (`key`, Item- und Objektnamen) und Knochennamen bleiben gleich. So passen alte und neue Modelle an dieselbe Stelle, und Spielstände sind nicht betroffen.
- Vor jedem Umbau ein Bild der alten Fassung, danach eines der neuen in gleicher Ansicht.

## Umfang und Kosten beim Generator

Gezählt am Stand von Fassung 61. Die Credits sind aus den Richtwerten des Anbieters gerechnet, nicht gemessen: Modell mit Textur 25 bis 40. Charaktere bekommen Skelett und Hautgewichte vom Rigging des Generators (Richtwert 20 je Figur, in der Tabelle enthalten); seine Knochen werden den Knochennamen des Spiels zugeordnet, damit alle Animationen weiterlaufen. Fehlversuche sind nicht enthalten. Feste Obergrenze für alle Schritte zusammen: 25.000 Credits.

| Schritt | Eigenständige Modelle | Credits |
|---|---|---|
| Charaktere | rund 147 (184 Baupläne ohne Farb- und Sitzvarianten, Kater und reine Effekte) | rund 7.400 bis 9.600 |
| Items, je Art vier Formen | rund 190 (47 Arten: 12 Waffen, 18 Nebenhände, 15 Rüstungsteile, Amulett, Ring) | rund 5.700 bis 8.600 |
| Items, jedes Stück eigen | 746 | rund 22.400 bis 33.600 |
| Objekte | 178 | rund 5.300 bis 8.000 |
| Karten | keine eigenen Modelle: neu gestaltet mit den neuen Objekten | 0 |

Charaktere, Items mit vier Formen und Objekte ergeben zusammen rund 18.400 bis 26.200 Credits. Das obere Ende liegt über der Obergrenze: Nach den Probestücken wird mit dem gemessenen Verbrauch neu eingeteilt.

Vor jedem Schritt entstehen zuerst wenige Probestücke. Erst wenn sie im Spiel überzeugen und der Umfang freigegeben ist, folgt der Rest.
