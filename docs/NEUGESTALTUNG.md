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

- Vorlagen (Bild oder Text) zeigen das Stück schon im Stil des Spiels: vereinfachte Formen, ruhige Farbflächen, Farbsätze aus `GRAFIKSTIL.md`. Für Texturen kommt eine Stilvorlage dazu.
- Tuschekontur, Schraffur und Licht legt das Spiel automatisch darüber, weil sie sich mit der Kamera ändern. Dafür gibt es einen gemeinsamen Ladeweg für alle Modelle, keine Sonderlösung je Stück.
- Von Hand nachgebessert wird nur, was im Spiel nicht passt.
- Ausnahme Kater: Hier dient das Modell als Vorlage, und besprochene Merkmale werden gezielt korrigiert.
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
