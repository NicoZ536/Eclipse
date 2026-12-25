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

## Ein Modell einbauen

Der Weg ist für Figuren, Gegenstände und Requisiten derselbe: GLB aus dem Generator → Umwandler (`tools/modelle`) → kleine Datei in `src/render/imported/data` → Eintrag in `src/render/imported/table.ts`. Kontur, Schraffur, Licht, Schatten, Netzstufen und Bewegungen kommen vom Spiel.

### Schritt für Schritt

1. GLB außerhalb des Repositorys ablegen (Meshopt darf sein, Draco und KTX2 nicht). GLB-Dateien werden nicht eingecheckt.
2. Angaben anlegen, zum Beispiel `tools/modelle/angaben/guardian.json`. Der Dateiname wird zum Namen der Modelldatei.

   ```json
   {
     "kind": "figure",
     "id": "guardian",
     "facing": "+z",
     "areas": [
       { "color": "#4565a0", "within": 0.13, "tint": 0.95 },
       { "color": "#bea578", "within": 0.06, "metal": 0.8 }
     ]
   }
   ```
3. Farben der Textur ansehen: `node tools/modelle/umwandeln.mjs tools/modelle/angaben/guardian.json --quelle ~/guardian.glb --farben`
4. `areas` ergänzen und ohne `--farben` umwandeln. Ausgegeben werden Dreiecke je Stufe, Größe, Farben und benutzte Knochen.
5. In `table.ts` eintragen: `figures: { guardian: 'guardian' }`. **Zurück zum alten Modell:** Eintrag löschen.
6. Im Spiel ansehen, erst dann abnehmen: `figures.html?id=guardian&view=game&q=medium&outline=depth`, dazu `sheet=run,attack1,attack2,hit,death` für die Bewegungen und ein Bild aus dem laufenden Spiel bei 852 × 393 mit dreifacher Pixeldichte.
7. `npx vitest run tests/modelle tests/laden.test.ts`, dann ein Commit je Modell mit Angaben, `.bin` und Tabelleneintrag.

Fehlt eine Datei, ist sie beschädigt oder passt ein Knochen nicht, erscheint das bisherige Modell; in der Konsole steht, warum.

### Kennungen

| Art | Kennung |
|---|---|
| Figur | ID der Figur; `guardian@3` gilt ab Rüstungsstufe 3 |
| Gegenstand | ID des Stücks; `id#side` (linke Hand), `id#shoulder`, `id#back` |
| Requisite | Art; genauer `art/variante`, `gebiet/art`, `gebiet/art/variante` |

Bei **Helden** enthält die Datei nur den Körper. Waffe und angelegte Ausrüstung zeichnet weiter das Spiel, sie bleiben also austauschbar. Bei Gegnern und Bewohnern gehört die Waffe ins Modell.

### Angaben

Nur `kind` und `id` sind Pflicht. Tippfehler meldet der Umwandler.

| Angabe | Bedeutung |
|---|---|
| `source` | GLB relativ zur Angabedatei, statt `--quelle` |
| `facing`, `up` | Blickrichtung und Oberseite in der GLB, z. B. `"-x"`, `"+z"` (Standard `+z`, `+y`) |
| `rotate`, `height`, `offset` | Drehung in Grad, Höhe und Verschiebung in Metern. Ohne `height` gilt die Größe des bisherigen Modells |
| `center` | `feet` (Figuren), `box` (alles andere), `none` = Lage der GLB behalten |
| `pose.arms` | Winkel der Arme gegen das Lot: T-Pose 90, A-Pose 45. Ohne Angabe gilt die Ruhehaltung des Spiels (18°) |
| `pose.joints` | Lage einzelner Gelenke in Metern, z. B. `{ "handL": [0.7, 1.4, 0] }`, wenn die Proportionen abweichen |
| `colors`, `specks` | Zahl der Farben (Standard 14); Flecken unter dieser Größe in cm² gehen in der Nachbarfläche auf (Standard 12) |
| `wash` | Farben wie im Baukasten aufhellen, falls die Textur zu dunkel oder zu satt ist |
| `stipple`, `surf`, `noise` | ganzes Modell punktiert; Oberfläche der Requisite (`stone`, `wood`, `metal`, `cloth`, `leaf`, `plain`); Fleckigkeit |
| `triangles` | Zieldreiecke nah, Spielansicht, fern |
| `crease` | ab diesem Winkel bleibt eine Kante hart |
| `without` | Knochen, an die nichts gebunden wird |
| `flames` | Flammen einer Requisite: `[x, y, z, Größe]`; sie bewegen sich wie bisher |
| `look` | Heldenaussehen, an dem gemessen wird, z. B. `{ "armorTier": 3 }` |

Ein Bereich in `areas` wählt Flächen nach `color` (mit `within` als Farbabstand, Standard 0,09) und/oder `box` (zwei Ecken in Metern). Passen mehrere, gewinnt der ähnlichste. Er setzt `metal`, `glow`, `tint` (Spielerfarbe), `stipple`, `angle` (Linienwinkel, 0 = längs für Tuch und Haar), `surf`, `noise`, `paint` (neue Farbe), `tones` (Farbstufen), `vivid` (kräftig bleiben) oder `bones` (nur an diese Knochen binden, `cape*` meint alle mit diesem Anfang). Leuchten erkennt der Umwandler sonst nur an einer Leuchttextur, Metall nur an einer Metalltextur.

### Wie die Vorlage im Generator aussehen soll

- **Haltung:** aufrecht, Blick gerade nach vorn, Beine leicht auseinander, Arme 20 bis 45° abgespreizt, Hände leer (Helden) und frei vom Körper. Berühren sich Arm und Rumpf oder die Beine, verschmelzen sie im Netz und ziehen Haut zwischen sich.
- **Umhang und Rock** mit sichtbarem Abstand zu den Beinen und hinter dem Körper. Sie folgen dann den vorhandenen Tuchketten; ein Umhang braucht eine Figur, die Umhangknochen hat.
- **Frei bewegte Teile** (Strahlenkranz, schwebende Steine) und Waffen dorthin, wo sie bisher sitzen. Sitzen sie woanders, nennt sie ein Bereich mit `bones`.
- **Getrennte Teile:** Waffe, Schild und schwebende Stücke als eigene Teile erzeugen, nicht mit der Hand verschmelzen. Heldenwaffen als eigene Gegenstände: Spitze nach oben, Breitseite nach vorn, Griff an der Stelle des bisherigen.
- **Farben:** wenige klar getrennte Flächen, keine gemalten Schatten, Schraffuren oder Glanzlichter. Verwandte Töne (Elfenbein neben Gold) deutlich unterscheiden, sonst werden sie eine Fläche. Kein Rot, Sättigung unter 65 %, Umgebung unter 25 %; der Umwandler dämpft, was darüber liegt.
- **Größe der Formen:** Farbe trägt im Spiel erst ab etwa 10 cm, Teile unter 5 cm werden Tusche. 30.000 bis 100.000 Dreiecke reichen.

### Grenzen

- Kiefer, Augen und Mimik bewegen sich nur, wo das neue Modell an derselben Stelle ein eigenes Teil hat. Für Bewohner mit feinem Gesicht vorher prüfen.
- Farbverläufe werden zu Stufen. Tücher und Pflanzen an Requisiten wehen nicht, nur Flammen bewegen sich.
- Das Taschenzeichen eines Gegenstands zeigt weiter den alten Umriss. Die Stoßkörper einer Requisite bleiben, ihre Grundfläche muss also passen.
- Farbsätze (`uDye`) greifen nur, wenn die Gewandfarben in ihrer Familie bleiben (`GRAFIKSTIL-UMSETZUNG.md`).

### Prüfmodelle

`node tools/modelle/pruefen.mjs` gibt Wächter (als Einzelteile und als eine gegossene Haut), Verfluchten Ritter, Großschwert und Brunnen als dichte GLB aus und schickt sie durch den Umwandler. `vergleich.mjs` stellt Alt und Neu nebeneinander, `spiel.mjs` zeigt sie im echten Spiel samt Lauf mit fehlenden Dateien.

| Gemessen | Vorlage | nah / Spielansicht / fern | Datei | übertragen |
|---|---|---|---|---|
| Wächter, Körper | 68.176 | 7.999 / 5.399 / 2.980 | 146,0 kB | 69 kB |
| Wächter, gegossen | 163.356 | 7.908 / 5.356 / 2.988 | 137,4 kB | – |
| Verfluchter Ritter | 52.316 | 4.999 / 2.590 / 1.699 | 102,7 kB | 47 kB |
| Großschwert | 20.592 | 840 / 798 / 566 | 8,8 kB | – |
| Brunnen | 55.696 | 3.000 / 1.500 / 697 | 43,7 kB | – |
