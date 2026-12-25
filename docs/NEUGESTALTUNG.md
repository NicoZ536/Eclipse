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

Modelle aus einem 3D-Generator (Tripo) dienen nur als Vorlage für Form und Zeichnung. Kein solches Modell kommt mit seiner fotoartigen Textur ins Spiel:

- Material, Schraffur, Tuschekontur und Farbsätze kommen immer aus dem Spiel (`GRAFIKSTIL.md`, `GRAFIKSTIL-UMSETZUNG.md`).
- Schon die Vorlagen für den Generator werden im Stil des Spiels gehalten (vereinfachte Farbflächen, bei Texturen zusätzlich eine Stilvorlage). Kontur und Schraffur zeichnet trotzdem das Spiel, weil sie sich mit Kamera und Licht ändern.
- Flächen und Farben werden so vereinfacht, dass das neue Stück neben den alten wie von derselben Hand gezeichnet aussieht.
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
