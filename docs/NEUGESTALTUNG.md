# Neugestaltung von Figuren, Items, Objekten und Karten

Der Gesamtstil bleibt, wie `GRAFIKSTIL.md` ihn festlegt. Neu gebaut wird in dieser Reihenfolge, und jeder Schritt beginnt erst, wenn der vorige im Spiel abgenommen ist:

| Schritt | Umfang | Stand |
|---|---|---|
| 1 | Kuschel und Gizmo | ☑ live |
| 2 | Alle Charaktere: Helden, Begleiter, Bewohner, Gegner, Bosse | ◐ Probestücke |
| 3 | Alle Items: Waffen, Rüstungen, Schmuck und ihre Symbole | ☐ |
| 4 | Alle Objekte: Requisiten, Gebäude, Stationen | ☐ |
| 5 | Alle Karten | ☐ |

## Stil geht vor (feste Vorgabe)

Der 3D-Generator (Tripo) soll Arbeit abnehmen. Charaktere, Items, Objekte und Karten-Bausteine entstehen dort direkt im Stil des Spiels und werden möglichst fertig übernommen, nicht nachgebaut:

- Bei allem außer den Katern bekommt Tripo keine Referenzbilder. Die Modelle entstehen von Grund auf aus einer Textbeschreibung, die den Stil des Spiels vorgibt: vereinfachte Formen, ruhige Farbflächen, Farbsätze aus `GRAFIKSTIL.md`.
- **Neue Figuren in Einzelteilen bestellen** (`generate_parts: true`, `segmentation_granularity` nach Figur, nur HD-Modell): Teile lassen sich leichter bearbeiten, riggen und animieren. Tripo liefert sie ohne Textur (`texture: false`); die Textur kommt danach in einem eigenen Schritt (`tripo_texture_model`). Laut Tripos Preisliste 30 Credits zusätzlich je Modell. **Objekte, Waffen und Gegenstände weiter in einem Stück mit Textur.**
- Erlaubt sind Bilder, die selbst aus dem Spiel stammen (etwa das gerenderte bisherige Item) oder die der Generator selbst erzeugt hat, wenn sie Form und Farbe besser treffen als Text allein. Vorher an einem Stück vergleichen; die Kosten zählen in die feste Obergrenze. Fremde Bilder und Fotos bleiben ausgeschlossen.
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
| Vor Schritt 2 (Kater abgenommen, alles andere alt) | `4174d00b6d8e882791a43866e071abebec735308` (Fassung 66, live) |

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

Charaktere, Items mit vier Formen und Objekte ergeben zusammen rund 18.400 bis 26.200 Credits. Fest eingeteilt sind deshalb höchstens **25.000**: Charaktere bis 10.000 (60 je Figur, dazu Fehlversuche), Items bis 6.000, Objekte bis 6.800, der Rest bleibt Reserve. Ein Modell, das nach dem dritten Versuch nicht überzeugt, behält vorerst sein bisheriges Aussehen.

Vor jedem Schritt entstehen zuerst wenige Probestücke. Erst wenn sie im Spiel überzeugen und der Umfang freigegeben ist, folgt der Rest.

## Ein Modell einbauen

Der Weg ist für Figuren, Gegenstände und Requisiten derselbe: GLB aus dem Generator → Umwandler (`tools/modelle`) → kleine Datei in `src/render/imported/data` → Eintrag in `src/render/imported/table.ts`. Kontur, Schraffur, Licht, Schatten, Netzstufen und Bewegungen kommen vom Spiel. Charaktere bekommen das Skelett und die Hautgewichte des Generators, siehe „Skelett aus dem Generator“.

### Schritt für Schritt

1. Charaktere im Generator riggen und mit Skelett exportieren. GLB außerhalb des Repositorys ablegen (Meshopt darf sein, Draco und KTX2 nicht). GLB-Dateien werden nicht eingecheckt.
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
4. `areas` ergänzen und ohne `--farben` umwandeln. Ausgegeben werden Dreiecke je Stufe, Größe, Farben, benutzte Knochen und was am Skelett fehlt.
5. In `table.ts` eintragen: `figures: { guardian: 'guardian' }`. **Zurück zum alten Modell:** Eintrag löschen. Gegenstände stehen dort kurz nach Familien (`FAMILIES`): `w_hammer_: 'anvil …'`, mit `=` am Ende, wenn beide Hände dasselbe Stück führen.
6. Im Spiel ansehen, erst dann abnehmen: `figures.html?id=guardian&view=game&q=medium&outline=depth`, dazu `sheet=run,attack1,attack2,hit,death` für die Bewegungen und ein Bild aus dem laufenden Spiel bei 852 × 393 mit dreifacher Pixeldichte.
7. `npx vitest run tests/modelle tests/laden.test.ts`, dann ein Commit je Modell mit Angaben, `.bin` und Tabelleneintrag.

Fehlt eine Datei, ist sie beschädigt oder passt ein Knochen nicht, erscheint das bisherige Modell; in der Konsole steht, warum.

### Skelett aus dem Generator

Hat die GLB ein Skelett mit Hautgewichten, übernimmt der Umwandler beides von selbst:

- **Zuordnung:** Die Lage der Ketten entscheidet, welches Glied sie sind, Namen helfen nur (`tools/modelle/namen.ts`). Namenlose Knochen gehören zum Glied, in dessen Kette sie stehen.
- **Körpermaße:** Das Skelett der Figur nimmt die Längen des Modells an (`fit` in der Modelldatei, `src/render/imported/fit.ts`). Schrittlänge, Fußhöhe und Griffe rechnen danach. Der Name jedes Knochens bleibt.
- **Mittelnaht:** Linke Punkte hängen nur an linken, rechte nur an rechten Gliedern; dazwischen trägt der Rumpf.
- **Was das Spiel beisteuert:** Kiefer, Umhang, Haare, bewegte Teile (`x_…`) und Waffen (`wpn…`) bindet der Umwandler weiter selbst, ebenso jedes Glied, das dem Skelett fehlt.
- Eine GLB ohne Skelett geht den bisherigen Weg.

**Haltung:** Vierbeiner stehen so, wie sie im Spiel stehen sollen, denn diese Haltung wird ihre Grundhaltung. Zweibeiner stehen aufrecht, Arme 25 bis 90° abgespreizt, Handflächen zum Körper oder nach unten. `pose.arms` ist dann überflüssig.

Nach dem Umwandeln steht unter der Zeile mit den Dreiecken zum Beispiel:

```
  Skelett der GLB: 23 Knochen, 74 % der Punkte daraus; Größe gegen bisher: Rumpf 1,05, Kopf 1,05, Vorderbein 1,05, Hinterbein 1,05
  FEHLT: Vorderbein links fehlt (im Skelett der GLB gibt es keine Kette dafür). Der Umwandler bindet es selbst.
  Hinweis: Kette ab „tripo::0_Left_Limb_0“ heißt Vorderbein links, liegt aber als Hinterbein rechts; es zählt die Lage
```

#### Unvollständiges Rigging nachbessern

1. Zuerst im Generator neu riggen: Das ist oft schneller und immer besser als Handarbeit.
2. Bleibt etwas übrig, alle Knochen mit Lage (Meter im fertigen Modell: x links, y hoch, z vorn) und Spielknochen auflisten: `… umwandeln.mjs angaben/hund.json --quelle ~/hund.glb --skelett`
3. In den Angaben eintragen, was nicht stimmt, und erneut umwandeln:

   ```json
   {
     "kind": "figure", "id": "ice_hound", "facing": "+x",
     "skeleton": {
       "bones": { "bone_14": "backLM", "tripo::Spine_4": "neck" },
       "own": ["frontR*"]
     },
     "pose": { "joints": { "frontLU": [0.15, 0.74, 0.37], "frontLM": [0.15, 0.46, 0.22], "frontLF": [0.16, 0.17, 0.35] } },
     "without": ["tail*"]
   }
   ```
4. Im Spiel ansehen (`sheet=idle,run,attack1`), vergrößert an Schulter, Hüfte, Knie und Hals.

| Fall | Abhilfe |
|---|---|
| Glied fehlt | Es steht gespiegelt wie die Gegenseite. Steht es im Modell anders (Schritt), seine drei Gelenke unter `pose.joints` nennen |
| Knochen gehört zu einem anderen Glied | `skeleton.bones`: Knochen der GLB → Spielknochen, `""` = gehört zum Elternknochen |
| Kette da, Gewichte unbrauchbar | `skeleton.own`: Diese Spielknochen bindet der Umwandler selbst |
| Modell hat keinen Schwanz oder Umhang | `without`: `["tail*"]`, `["cape*"]` |
| Teil bewegt sich mit dem falschen Knochen | Bereich in `areas` mit `bones` |
| Proportionen sollen bleiben wie bisher | `skeleton.fit`: `false`, das Modell wird auf die alten Längen gestreckt |
| Kopf kommt aus dem Bauplan (`keep`), Gesicht verrutscht | `skeleton.ownHead`: `true` |
| Skelett ganz unbrauchbar | `skeleton.use`: `false` |
| Käfer, Falter, Krabbe, Vogel, Aal: Skelett anders gebaut als im Spiel | `skeleton.use`: `false` und `parts`, siehe unten |

Vergibt ein Generator dauerhaft andere Namen, kommt eine Zeile in die Tabelle `NAMES` in `tools/modelle/namen.ts`. Spielknochen der Vierbeiner: `hips spine chest neck neck2 head jaw`, Beine `frontL backR …` mit `U` (oben), `M` (Mitte), `F` (Fuß), Schwanz `tail0 …`. Zweibeiner: `hips spine chest neck head`, je Seite `L`/`R` `sh arm fore hand leg shin foot toe`.

#### Tiere aus Teilen (`parts`)

Flügel, Fühler, Panzer oder ein Aalleib liegen in der Vorlage selten dort, wo das Spiel sie bewegt. `parts` löst solche Teile vom Körper und setzt sie an die Gelenke des Spiels; der Rest wird gebunden wie sonst. Dazu gehört `"skeleton": { "use": false }`.

```json
"parts": [
  { "bones": ["x_vorn0", "x_spitze0"], "boxes": [[[0.17, 0.79, -0.5], [1, 1.6, 0.055]]], "at": [0.2, 0.88, 0], "scale": [1.9, 1.5, 1.4], "turn": [0, 20, -24] },
  { "bones": [], "boxes": [[[0.45, -1, 0.55], [1, 0.37, 1.2]]], "at": [0, 0, 0] }
]
```

| Feld | Bedeutung |
|---|---|
| `bones` | Spielknochen vom Ansatz zur Spitze; das Gewicht wechselt an jedem Gelenk weich. Leer = das Teil fällt weg (Beine, die der Bauplan mit `Sculpt.keep` selbst zeichnet) |
| `boxes` | Kästen im ausgerichteten Modell (m). Ein Dreieck gehört zum ersten Teil, dessen Kasten es trifft |
| `areas` | nur Flächen dieser Farbbereiche, gezählt ab 1 in der Reihenfolge unter `areas` |
| `at` | Ansatz im Modell; er kommt auf den ersten Knochen |
| `scale`, `turn` | Größe und Drehung (Grad) um den Ansatz |

Klafft nach dem Lösen eine Lücke (Hals unter einem gehobenen Kopf), schließt sie `Sculpt.plug` im Bauplan: Das Gezeichnete erscheint nur an Figuren mit Modelldatei. Fliegende Figuren stehen nicht auf dem Boden, sondern auf der Höhe ihres bisherigen tiefsten Punkts.

#### Gemeinsame Körper und feste Lagen

- **Umfärben:** `dye` am Bauplan (`FigureModel.dye`) tauscht Farben der Modelldatei. So teilen sich die Bewohner je Bauart eine Datei; `body(id)` in `src/render/imported/table.ts` nennt sie. Die Angaben der Datei müssen dafür genau die Töne aus dem Bauplan als `paint` tragen.
- **`s_`-Knochen** (Lamm des Hirten, abgestellte Dinge) behalten ihre Lage und folgen nicht den Maßen der Vorlage.
- **Knochen im Bauplan verschoben?** Die Modelldatei nennt feste Ruhelagen (`fit`). Danach neu umwandeln, sonst bleibt alles, wie es war.

### Nahstufe, Haare und Filmfiguren

- **Nahstufe:** Fährt die Kamera nah heran (Gespräch, Kamerafahrt), wechselt die Figur weich auf ein feines Netz aus `src/render/imported/close/`. Es entsteht mit
  `node tools/modelle/umwandeln.mjs <angaben> --quelle <glb> --nah` und hat dieselben Knochen und Lagen wie die Spielfassung in `data/`.
- **Immer beide rechnen:** Wer Angaben, Knochen oder Ketten einer Figur mit Nahdatei ändert, rechnet beide Dateien neu. `tests/figures.close.test.ts` schlägt sonst an.
- **Lange Haare:** Im Bauplan eine Kette mit `hair: true` anlegen und ihre Glieder unter `pose.joints` an das Haar des Modells setzen. Vorn in `areas` steht eine Regel mit
  Haarfarbe, `box` und `"bones": ["head", "haar*"]`; sie bindet das Haar an die Kette. Ist sehr langes Haar mit dem Kleid verschmolzen, nur die Hälfte ab der Hüfte binden.
- **Stoff ohne Kette:** Hängt nach dem Umwandeln nichts an den Ketten (`node tools/modelle/ketten.mjs` zählt nach), bindet `hang` in `nachbesserungen.mjs` Rock, Umhang oder Bart ohne Rohvorlage nach. Angaben: `tools/modelle/haengen.mjs`, Beispiele am Ende von `nachbesserungen.mjs`.
- **Rechenzeit:** Es rechnen nur Ketten mit, an denen wirklich etwas hängt (`src/render/figures/anim/worn.ts`). Haar schwingt nah lebhafter, fern ruht es.
- **Eigener Kopf auf erzeugtem Körper:** Wirkt das Gesicht eines erzeugten Modells leer oder unpassend, kommt der Kopf aus dem Bauplan. Im Bauplan stehen Gesicht, Haare
  und Hut dafür in `s.keep(() => …)`. In den Angaben: `"skeleton": {"ownHead": true}`, `x_*` in `without`, den alten Kopf mit `drop`-Kästen entfernen und `neck` und `head`
  unter `pose.joints` festlegen; das Maß `neck` im Bauplan muss dazu passen, sonst reißt der Hals unter dem Kinn auf. Kleine Lücken am Kragen schließt `s.plug(…)`, das nur an
  Figuren mit Modelldatei gezeichnet wird. Danach von vorn, von der Seite und von hinten ansehen. Regeln dazu prüft `tests/modelle.kopf.test.ts`.
- **Figuren, die nur im Film vorkommen** (`film_*`): im Umwandler unter `FILM` in `tools/modelle/vorbild.ts` anmelden, mit eigenem `triangles` umrechnen, die Datei allein nach
  `close/` legen und im Bühnenbild mit `own(bauplan, 'film_name')` laden. Fehlt die Datei, gilt der Bauplan. Lider und Brauen (`x_*`) setzt man über `pose.joints` ans Gesicht.

### Kennungen

| Art | Kennung |
|---|---|
| Figur | ID der Figur; `guardian@3` gilt ab Rüstungsstufe 3 |
| Gegenstand | ID des Stücks; `id#side` (linke Hand), `id#shoulder`, `id#back` |
| Requisite | Art; genauer `art/variante`, `gebiet/art`, `gebiet/art/variante` |

Bei **Helden** enthält die Datei nur den Körper. Waffe und angelegte Ausrüstung zeichnet weiter das Spiel, sie bleiben also austauschbar. Bei Gegnern und Bewohnern gehört die Waffe ins Modell.

**Rüstungsteile** werden im Nennmaß gebaut, also so groß und so gelegen wie der Bauplan desselben Platzes (Kopf von `src/data/items/looks/armor.ts`). An die vier Körper legt das Spiel sie von selbst an; eigene Fassungen je Held sind nicht nötig. Ob ein Stück sitzt, zeigt `node tools/bilder/tracht.mjs <ordner> --stueck <id>`.

Eine Datei genügt für alle Rüstungsstufen: Was eine Stufe unterscheidet (Umhang, Kragen, Strahlenkranz, Schulterstücke, Schwebeteile), steht im Bauplan in `s.keep(…)`, die Töne je Stufe in `dye` (Ton der Datei → Ton der Stufe). Teile, die nur der neue Körper braucht, etwa Helmflügel oder die Umhangfibeln des Wächters, stehen in `s.plug(…)`. Stoff in Spielerfarbe bekommt im Bereich `tint` und ein helles Grau als `paint`. Liegt eine Bahn über einem Rock aus der Datei, braucht ihre Kette mehr `pad`, sonst sticht der Rock beim Laufen durch.

### Angaben

Nur `kind` und `id` sind Pflicht. Tippfehler meldet der Umwandler.

| Angabe | Bedeutung |
|---|---|
| `source` | GLB relativ zur Angabedatei, statt `--quelle` |
| `piece` | Die GLB zeigt mehrere Gegenstände nebeneinander: `[2, 4]` nimmt den zweiten von vier, von vorn gesehen von links. Ein Satz kostet so viel wie ein einzelnes Stück |
| `window` | `[links, rechts, unten, oben]` als Anteile, von vorn gesehen, nach `piece` und `level`: trennt verwachsene Nachbarn (mit `"piece": [1, 1]`) und schneidet Überstehendes ab, bevor die Größe gemessen wird |
| `crop` | Kasten der GLB (zwei Ecken, Anteile 0 bis 1 je Achse der GLB): nur zusammenhängende Teile, deren Mitte darin liegt. Für Sätze, die der Generator in zwei Reihen gestellt hat |
| `facing`, `up` | Blickrichtung und Oberseite in der GLB, z. B. `"-x"`, `"+z"` (Standard `+z`, `+y`) |
| `rotate`, `height`, `offset` | Drehung in Grad, Höhe und Verschiebung in Metern. Ohne `height` gilt die Größe des bisherigen Modells |
| `center` | `feet` (Figuren), `box` (alles andere), `none` = Lage der GLB behalten |
| `pose.arms` | Winkel der Arme gegen das Lot: T-Pose 90, A-Pose 45. Ohne Angabe gilt die Ruhehaltung des Spiels (18°) |
| `pose.joints` | Lage einzelner Gelenke in Metern, z. B. `{ "handL": [0.7, 1.4, 0] }`, wenn die Proportionen abweichen |
| `skeleton` | Skelett der GLB nachbessern: `bones`, `own`, `fit`, `use`; siehe „Unvollständiges Rigging nachbessern“ |
| `skin` | `{ "color": …, "paint": … }`: Hautton, wie ihn `--farben` nennt, und gewünschter Hautton im Spiel (Schatten verschieben sich mit): Haut wird punktiert statt schraffiert, damit keine Striche im Gesicht liegen. Schaltet auch die feineren Farben im Gesicht ein. Bei jeder Figur mit sichtbarer Haut angeben |
| `mouth` | `{ "y": 0.87, "paint": "#a5574a" }`, dazu `x`, `width`, `height`, `smile` (m): Mund, den die Textur nur andeutet. `y` ist der Anteil der Körpergröße |
| `shape` | Körperteile eines Zweibeiners nachformen: `head`, `shoulders`, `hands`, je mit `scale` (eine Zahl oder Breite, Höhe, Tiefe) und `tilt` (Grad, größer 0 = blickt nach oben), z. B. `{ "head": { "scale": 1.15, "tilt": 14 }, "shoulders": { "scale": 0.8 } }` |
| `colors`, `specks` | Zahl der Farben (Standard 16; der Kopf eines Zweibeiners bekommt zehn eigene); Flecken unter dieser Größe in cm² gehen in der Nachbarfläche auf (Standard 12) |
| `wash` | Farben wie im Baukasten aufhellen (Standard `true`, denn die Texturen des Generators sind für das Licht im Spiel zu dunkel); `false` lässt sie, wie sie sind |
| `stipple`, `surf`, `noise` | ganzes Modell punktiert; Oberfläche der Requisite (`stone`, `wood`, `metal`, `cloth`, `leaf`, `plain`); Fleckigkeit |
| `triangles` | Zieldreiecke nah, Spielansicht, fern |
| `crease` | ab diesem Winkel bleibt eine Kante hart |
| `without` | Knochen, an die nichts gebunden wird; `cape*` meint alle mit diesem Anfang |
| `drop` | Kästen (zwei Ecken in Metern), deren Dreiecke wegfallen: abstehende Zweige und Splitter, die vereinfacht in der Luft hingen |
| `least` | nach `drop`: Lose Teile mit weniger als diesem Anteil am größten entfallen; räumt Reste der Nachbarn weg, wenn ein verwachsenes Stück mit `drop` herausgeschnitten wird |
| `shift` | `[{ "box": …, "by": [0, -0.1, 0], "turn": [0, 0, 9] }]`: verschiebt und dreht nur die Dreiecke, deren Mitte im Kasten liegt, etwa einen Balken, der über dem Schutt schwebt |
| `squash` | `{ "above": 1.1, "scale": 0.4 }`: drückt alles über dieser Höhe zusammen, etwa eine zu hohe Schneelast; mit `below` ebenso alles darunter |
| `grow` | `[{ "box": […], "scale": 1.8, "at": [0.5, 2.3, 0] }]`: vergrößert Teile um einen festen Punkt, etwa zu kleine Laternen um ihren Haken |
| `twin` | Tiefe in Metern, meist 0: Alles dahinter fällt weg, die Vorderseite steht gespiegelt dahinter (Schnittebene auf z = 0). Für Steine mit Zeichen, die im Spiel von beiden Seiten zu sehen sind |
| `panel` | `{ "x": [-0.4, 0.4], "y": [0.3, 1.7], "z": 0.31, "slope": 0.085 }`: setzt vorn und hinten eine glatte Tafel in die Ebene, auf der die Runen des Bauplans liegen (`live: ["shine"]`). Erzeugte Runen fransen beim Vereinfachen aus und kosten zu viele Dreiecke |
| `slim` | `{ "above": 1.1, "depth": 0.76, "wide": 0.2 }`: macht Brust und Kragen flacher, die Arme bleiben |
| `band` | Ring: `{ "to": 0.6, "width": 0.5 }` macht den Reif (alles bis zu diesem Anteil der Höhe) schmaler, damit das Loch im Zeichen zu sehen ist; der Aufsatz bleibt |
| `parts` | Teile einzeln an Spielknochen setzen, siehe „Tiere aus Teilen“ |
| `modular` | Arme als starre Einzelteile, siehe „Zerlegen“: `true` schneidet an beiden Schultern; sonst je Gelenk (`shoulder`, `elbow`, `wrist`, `hip`, `knee`, `ankle`, `waist`, `neck`, `collar`, auch je Seite wie `elbowL`) `cut`, `soft` oder `{ shift, fill, paint, pull }`; `most` = Obergrenze der Dreiecke |
| `flames` | Flammen einer Requisite: `[x, y, z, Größe]`; sie bewegen sich wie bisher |
| `keep` | Requisiten: Teile des Bauplans, die neben dem neuen Modell bleiben, z. B. `[{ "what": "move", "box": [[-3, 3, -3], [3, 12, 3]] }]`; `what` = `glow`, `move` oder eine Bewegungsart, ohne `what` alles im Kasten; `shift` rückt es. Größe und Grundfläche richten sich dann nur nach dem Rest |
| `light` | Requisiten: `[1.3, 0.12]` hellt Seitenflächen auf und gibt einen Hauch Eigenlicht. Nötig, wo der Bauplan `relight`, `lift`, `soften` oder `finish` aufruft (Morgenland, Frost, Keller, Wüste), sonst steht das neue Modell im Spiel viel zu dunkel; die Vorschau zeigt das nicht |
| `snow` | Requisiten, die an vereisten Orten stehen (`ICED` in `sim/world/gen/canvas.ts`): `0.92` legt dort Schnee auf alles, was nach oben zeigt; aufgetaute Spielarten und die Keller der Unterstadt bleiben frei, in der Wüste liegt Sand |
| `build` | Requisiten: setzt das Modell aus Teilen zusammen, je Teil Ausschnitt (`piece`, `window`, `least`, `from` = andere GLB im Ordner), `size` und `at` in Metern, dazu `rotate`, `lean`, `drop`. Auch für einzelne Stücke, die weit vom Verhältnis des Bauplans abweichen: `size` streckt ohne Grenze |
| `live` | Was eine Requisite vom Bauplan behält, nach Bewegungsart aus `core/move.ts`: `["flame", "smoke", "spark"]` für Feuer, `hang` für Pendelndes, `hover` für Schwebendes, `glow` für alles Leuchtende. Lage und Größe bleiben genau dieselben. Zählt `height` mit Flammen, `height` auf den Körper setzen |
| `motions` | Bewegt Teile der Modelldatei: `[{ "kind": "hang", "box": […], "y": 2.4, "a": 0.1 }]` pendelt um die Höhe `y`, `hover` schwebt um `a` Meter, `shine` lässt Licht auf Leuchtendem wandern |
| `look` | Heldenaussehen, an dem gemessen wird, z. B. `{ "armorTier": 3 }` |

Ein Bereich in `areas` wählt Flächen nach `color` (mit `within` als Farbabstand, Standard 0,09) und/oder `box` (zwei Ecken in Metern). Passen mehrere, gewinnt der ähnlichste. Er setzt `metal`, `glow`, `tint` (Spielerfarbe), `stipple`, `angle` (Linienwinkel, 0 = längs für Tuch und Haar), `surf`, `noise`, `paint` (neue Farbe), `tones` (Farbstufen), `vivid` (kräftig bleiben) oder `bones` (nur an diese Knochen binden, `cape*` meint alle mit diesem Anfang). Leuchten erkennt der Umwandler sonst nur an einer Leuchttextur, Metall nur an einer Metalltextur.

**Stoffzonen bei Gegenständen.** `"tone"` (`steel`, `dark`, `trim`, `grip`, `wood`, `bone`, `cloth`, `stone`, `glow`, `edge`) ordnet einen Bereich einem Stoff zu. Seine Farbe kommt dann aus der Farbtafel des Stücks, das die Form trägt, samt Glanz und Leuchten der Seltenheit. So passen viele Stücke auf eine Form. Bei Gegenständen gehen Bereiche mit `color` vor; ein `box` ohne Farbe nimmt den Rest. Große Teile wie die Klinge als ein Bereich, sonst wird sie fleckig. In der Beschreibung ausdrücklich glatte, unbeschädigte Klingen verlangen: Risse der Vorlage werden zu Beulen.

**Sätze.** Gegenstände entstehen im Generator zu viert bis sechst in einer Reihe. `tools/modelle/saetze/<satz>.json` nennt die Stücke von links nach rechts, `node tools/modelle/satz.mjs <satz.json> <ordner mit GLB> [kennung …]` schreibt daraus alle Angaben und wandelt sie um. Stahl, Beschlag und Leuchtendes ordnet es von selbst der Farbtafel des Stücks zu (so wirkt die Seltenheit weiter), alles Übrige behält die Farbe der Vorlage. Das Protokoll nennt die Zuordnung je Farbe; wo sie danebenliegt, hilft `tones`. Steht ein Stück auf dem Kopf, `"turn": 180`. Ragt eine Parierstange über das Nachbarstück, trennt der Zusammenhang des Netzes; nur verwachsene Stücke müssen neu erzeugt werden.

**Zeichen im Gepäck.** Nach jeder Umwandlung eines Gegenstands `node tools/modelle/umrisse.mjs` aufrufen: Es leitet die Umrisse je Stoff aus der Vorderansicht des Modells ab (je Art eine Datei unter `src/data/items/looks/outlines/`: Waffen, Nebenhand, Rüstung, Schmuck), `src/ui/icons/ware.ts` zeichnet sie in den Farben des Stücks. Eine Fläche behält ihr größtes Loch (`hole`) und weitere größere Durchbrüche (`more`), etwa zwischen Speichen.

**Objekte der Welt.** `node tools/modelle/objekt.mjs liste [art …]` nennt Spielarten, Maße und Dreiecke, `… bild <ziel.png> <art[/spielart] …> [--gebiet woods] [--nah]` zeigt jedes Objekt aus der Spielkamera (mit Held daneben), von vorn, von der Seite und von hinten. `… tabelle` trägt alle umgerechneten Objekte in die Schalttafel ein.

- **Farben des Gebiets.** Ein Objekt steht in vielen Gebieten. Darum nennt jeder Bereich einen Stoff statt einer Farbe: `"stuff"` = `stone`, `rock`, `wood`, `bark`, `metal`, `cloth`, `clothB`, `leafA`, `leafB`, `moss`, `bone`, `glow`, `warm`. Die Farbe kommt dann aus `THEMES`, der Helligkeitsunterschied der Vorlage bleibt, und auf `stone`, `rock` und `bark` legt sich oben, was im Gebiet liegt: Moos, Asche oder Schnee. `paint` nur für das, was überall gleich aussieht (Wasser, Früchte, Wappen).
- **Wind.** `"sway": 0.035` an Laub und Gras, rund 0,06 an Tuch. Die Bewegung wächst mit der Höhe über dem Boden.
- **Kästen ohne Farbe** gelten bei Objekten immer, auch vor passenden Farben (Wasserfläche im Brunnen). Soll ein Kasten nur den Rest nehmen, bekommt er ein großes `within`.
- **Sätze** wie bei Gegenständen, mit `"kind": "prop"` und Kennungen wie `crate/0`. `"base": "stone"` je Stück sagt, woraus es besteht: Alles Graue, Braune und Helle wird dieser Stoff, sonst zerfällt ein Stein in Stein-, Holz- und Knochenflecken. Grünes wird `moss`, an Stücken mit `sway` Laub. Was sich absetzen soll, steht in `tones` (`"metal": "#575757 #414141"`). `cloth` und `clothB` sind die kräftigen Gebietsfarben (Violett, Blau): für Banner und Zelte, nicht für Säcke; ungefärbtes Leinen als feste Farbe `#b7a27a`.
- **Dreiecke:** Vorgabe 2000/950/400. Bei Requisiten zählt die erste Zahl: Das Spiel baut sie aus der nahen Liste und vergröbert sie selbst. Kleinteile höchstens das 1,3-Fache des Bauplans, Wahrzeichen etwas mehr. Abnahme mit `duell.mjs` gegen den Bauplan in der Spielansicht, nicht nach der vergrößerten Vorschau.
- **Was ein Satz trägt:** Fässer, Säulen, Statuen, Steine, Grabmale gelingen zu fünft. Bäume, Gebäude und alles Breite einzeln erzeugen: Im Satz werden sie schmal und wachsen ineinander. Bäume als „very broad“, mit „solid closed foliage volumes“, sonst entstehen dünne Nadeln und einzelne Blätter. Grundfläche in der Beschreibung nennen („as wide as tall“).
- **Reste des Nachbarn** (Splitter neben dem Stück) mit einem Kasten in `drop` entfernen; immer auch von der Seite und von hinten ansehen.
- **Grundfläche und Höhe** übernimmt der Umwandler vom bisherigen Modell; die Stoßkörper bleiben. Breite und Tiefe zieht er dafür bis zum 1,25-Fachen; weicht die Form stärker ab, war die Beschreibung falsch. `liste` vor und nach dem Umrechnen vergleichen: Mehr als 10 % Abweichung fällt beim Anstoßen auf.
- **Abnahme** in mindestens drei Gebieten (Wald, Frostkrone, Aschelande) sowie dort, wo das Objekt wirklich steht: `node tools/modelle/szene.mjs <gebiet> <ordner> [art/spielart,…]` macht Spielbilder daneben und nennt die Zeichenlast.

**Werkzeug für Gegenstände.** `node tools/modelle/gegenstand.mjs` (Kopfkommentar nennt alle Aufrufe): `liste` (Arten und Kennungen), `soll` (Kasten des Bauplans; danach richten sich `height`, `stretch`, `drop`), `farben` (Texturfarben je Stück eines Satzes), `mass`, `zeichen` (Gepäck), `hand` (am Helden), `tabelle` (Schalttafel neu schreiben). Reihenfolge je Satz: Baupläne und Zeichen ansehen → Beschreibung → erzeugen → Rohansicht mit `zeigen.mjs` → `farben` → Satzdatei → `satz.mjs` → `tabelle` → `umrisse.mjs` → `zeichen` und `hand` ansehen → nachbessern.

**Lohnt sich das Modell?** Vor der Abnahme `node tools/modelle/gegenueber.mjs <ziel> <kennung …>`: links der Bauplan, rechts das Modell, als Zeichen und an der Figur. Übernommen wird nur, was am Namen besser zu erkennen ist und sich von seinen Geschwistern abhebt. Kleines am Gürtel kommt mit 600 Dreiecken in der Spielansicht aus.

**Einen Satz beschreiben.** Bewährter Rahmen: „A game asset sheet of five completely different … side by side in one straight row, all the same height, fronts facing the viewer, wide empty gaps between them, not touching each other. First: … Second: … Stylized hand-painted look with chunky simplified shapes, large clean flat colour areas and a strong readable silhouette, like a hand-coloured old engraving.“ Ausschlüsse: „photorealistic, glossy plastic, base, pedestal, rack, stand, ground plate, text, floating parts, overlapping, cracks, baked shadows, identical shapes, thin wires“. Einstellungen: HD v3.5, 2K-Textur, `delight`, ohne PBR, 160.000 Flächen; Ausgabe als GLB mit 1024er Textur. Erfahrungen:

- Je Stück ein Satz: Grundform, zwei bis drei Farben, ein großes Erkennungsmerkmal. Nichts unter 5 cm, kein Rot, Farben gedeckt.
- Dünne Anhänger verwachsen oder kommen zweireihig: „free-standing in empty air“, „one single straight row“, dazu „wall, board, plank, background panel, two rows“ ausschließen.
- Schilde und Bücher kommen zu schmal (→ `stretch`), Griffe zu lang (→ `height`, `hold`, `drop`), Holz und Kupfer oft magenta (→ `tones`). Bücher weit offen verlangen, geschlossen zeigen sie den Schnitt.
- Dunkle Töne unter `#404040` saufen ab: in `tones` heller zuordnen. Leuchtendes immer `glow`, Papier und Knochen `bone`.
- Jede Änderung an `window`, `drop`, `stretch` oder `squash` verschiebt die Texturfarben: danach das Protokoll ohne `tones` neu lesen und neu zuordnen, sonst springen Flächen auf falsche Stoffe.
- Sätze blicken fast immer nach `+x`. Was in der Hand auf der Spielkamera (steil von oben) nicht zu erkennen ist, zählt nicht als gelungen.

**Augen in der Ferne.** Kleine, stark abgesetzte Flächen am Kopf (Augen, Mundstriche) hält der Umwandler in der Spielansicht fest. Fehlen Augen schon in der Nahstufe, ist der Bereich in `areas` falsch: Texturfarbe mit `--farben` ablesen, einen engen `box` darum legen, als erste Regel eintragen; `specks` nie über 0,25 setzen. Dünne Kennzeichen am Kopf (Brille, Reif) zerbrechen in der Spielansicht: `"keep": true` am Bereich hält ihre Form fest. Spiel- und Nahdatei immer zusammen neu umwandeln, sonst überspringt `haende.mjs` die neue.

**Farben ordnen.** Der Umwandler nennt nach dem Lauf alle Texturfarben (`--farben`). Jede gehört in einen Bereich, sonst bleiben Flecken. Verwandte Töne auf dieselbe Zielfarbe legen: Gleich aussehende Bereiche verschmelzen, und die Dreiecke, die sonst ihre Grenzen halten, kommen der Form zugute. Zwei bis drei Töne je Stoff genügen; bei Eis und Fell hilft zusätzlich ein größeres `specks`. Zeichen für zu viele Töne: Die Fernstufe erreicht ihr Ziel nicht oder Beine werden kantig.

**Größe.** Ohne `height` gilt der höchste Punkt des bisherigen Modells, samt Hut, Hörnern, Stangen und Rückenlast. Trägt es so etwas und das neue nicht, `height` auf die Körperhöhe setzen. Die Mitte der Füße zählt ohne Arme und Waffen.

### Wie die Vorlage im Generator aussehen soll

- **Haltung:** aufrecht, Blick gerade nach vorn, Beine leicht auseinander, Arme 20 bis 45° abgespreizt, Hände leer (Helden) und frei vom Körper. Berühren sich Arm und Rumpf oder die Beine, verschmelzen sie im Netz und ziehen Haut zwischen sich.
- **Umhang und Rock** mit sichtbarem Abstand zu den Beinen und hinter dem Körper. Sie folgen dann den vorhandenen Tuchketten; ein Umhang braucht eine Figur, die Umhangknochen hat.
- **Frei bewegte Teile** (Strahlenkranz, schwebende Steine) und Waffen dorthin, wo sie bisher sitzen. Sitzen sie woanders, nennt sie ein Bereich mit `bones`.
- **Getrennte Teile:** Waffe, Schild und schwebende Stücke als eigene Teile erzeugen, nicht mit der Hand verschmelzen. Heldenwaffen als eigene Gegenstände: Spitze nach oben, Breitseite nach vorn, Griff an der Stelle des bisherigen.
- **Farben:** wenige klar getrennte Flächen, keine gemalten Schatten, Schraffuren oder Glanzlichter. Verwandte Töne (Elfenbein neben Gold) deutlich unterscheiden, sonst werden sie eine Fläche. Kein Rot, Sättigung unter 65 %, Umgebung unter 25 %; der Umwandler dämpft, was darüber liegt.
- **Dünne Formen einfarbig:** Geweih, Hörner und Äste mit einem einzigen `areas`-Bereich (enger `box`, großes `within`) überziehen. Jede Farbkante hält Punkte fest; bei vielen kleinen Flecken bleiben fürs Vereinfachen nur Platten übrig.
- **Größe der Formen:** Farbe trägt im Spiel erst ab etwa 10 cm, Teile unter 5 cm werden Tusche. 30.000 bis 100.000 Dreiecke reichen.

- **Körperbau:** ausdrücklich „about seven heads tall, long legs“ verlangen, sonst werden Figuren gedrungen. Schulterplatten klein, flach und unter Kinnhöhe, Hals sichtbar.
- **Von oben lesbar:** Die Kamera steht steil. Erkannt werden Haar- oder Helmfarbe, Schultern und eine große Farbfläche am Rumpf; das Gesicht muss offen und hell sein. Fehlt nur wenig, hilft `shape`.
- **Gewänder als eine geschlossene Schicht** verlangen („one single closed bell-shaped skirt“), nicht als offenen Mantel über einem Rock: Doppelte Lagen reißen beim Gehen auf. Was Stoff über einem Bein ist, bindet der Umwandler selbst an das Bein darunter.
- **Leuchtende Merkmale** (Augen, Kristalle) ausdrücklich groß verlangen. Ein Bereich für Augen braucht einen engen `box`, sonst färbt er eine Kapuze in ähnlicher Farbe mit.
- **Zubehör:** Waffen zeichnet weiter das Spiel, wenn `without` sie nennt (`wpn*`). Was am Körper hängt, aber dazugehört (Trommel, Kettenhaken), behält `Sculpt.keep` im Bauplan der Figur; alles andere muss die Vorlage mitbringen.
- **Keine Lasten in der Vorlage:** Rucksäcke, Kessel, Kerzenarme und Netze verzieht das Rigging, weil es sie für Arme oder Rücken hält. Ohne sie erzeugen und die bisherigen Teile mit `Sculpt.keep` behalten.
- **Prüfbild:** Alt und Neu mit derselben Blickrichtung zur Kamera vergleichen, sonst täuscht ein weggedrehtes Gesicht.

### Grenzen

- Kiefer, Augen und Mimik bewegen sich nur, wo das neue Modell an derselben Stelle ein eigenes Teil hat. Für Bewohner mit feinem Gesicht vorher prüfen.
- Angelegte Rüstung eines Helden rückt mit den Gelenken, wird aber nicht größer. Bei deutlich anderen Proportionen meldet es der Umwandler; der Schaden im Kampf hängt nie am Bild.
- Verschmelzen Tuch, Riemen oder Schwanz in der Vorlage mit einem Bein, zieht sich dort Haut, auch mit Skelett des Generators.
- **Ansehen:** `node tools/modelle/bewegung.mjs <ordner> <id …>` stellt je Figur einen Bogen mit allen Bewegungen her (drei Figuren zugleich, rund 20 s je Figur).
- **Hände schließen (Pflicht vor dem Entspannen):** Tripos Hände sind flach ausgestreckt. `node tools/modelle/haende.mjs <name …>` krümmt sie in Spiel- und Nahdatei zugleich: Faust um einen Stiel, sonst locker; Klauen bleiben gespreizt. Der Waffenknochen sitzt danach in der Faust (`fit`), im Dateikopf steht `hands`. Also immer erst beide Dateien umwandeln, dann schließen, dann entspannen. Ansehen: `figures.html?focus=handR,handL&ids=<a,b>&yaws=0.3,1.5,3.2,4.8&h=0.5`.
- **Knochen von Gegenständen ausschließen:** Zeichnet der Bauplan einen Gegenstand mit eigenen Knochen (Schaf, Bücherstapel, Trommel), gehören diese in `without`. Sonst bindet der Umwandler nahe Körperflächen daran, und sie werden in Bewegung langgezogen.
- **Entspannen (Pflicht nach jeder Umwandlung einer Figur):** `node tools/modelle/entspannen.mjs <name …>` stellt die Figur in alle Bewegungen des Spiels, misst, welche Kanten sich dabei zu weit dehnen, und gleicht dort die Hautgewichte aus (`data/` und `close/`, auch Filmfiguren). Röcke, Mäntel, Schürzen und Anbauteile reißen und ziehen sich sonst zwischen den Beinen oder an den Armen lang. `--messen` misst nur. `tests/modelle.spannung.test.ts` schlägt an, wenn es vergessen wurde.
- **Zerlegen (freiwillig, nach dem Nachbessern):** Ziehen sich Schulterplatten oder Steinblöcke bei erhobenem Arm lang, `"modular": true` in die Angaben und `node tools/modelle/zerlegen.mjs <name …>`. Der Arm wird ein eigenes, starres Stück mit gewölbter Kappe im Gelenk; Ruhehaltung, Netz und Zeichenaufruf bleiben. Meldet das Werkzeug an Ellbogen, Handgelenk oder Bein „Schnitt neben dem Gelenk“, `pull` erhöhen, ebenso bei „Schnitt zu weit unten am Glied“ (sonst bleibt der Oberarm am Rumpf und reißt ab). Gegner mit Waffe brauchen meist `most`, damit sie unter 7.000 Dreiecken bleiben. Danach nicht mehr entspannen; nach einer neuen Umwandlung wieder von vorn. Ansehen mit `node tools/modelle/altneu.mjs <ordner> <name> --alt <alter Stand>`, Kandidaten sucht `schultern.mjs`. Stoff, Roben und Beine bleiben weich, Gründe in `docs/befunde/figuren-module.md`.
- **Rückseiten (Pflicht als letzter Schritt):** Gezeichnet werden nur Vorderseiten, eine Schale ohne Innenseite ist von hinten ein Loch. `node tools/modelle/rueckseiten.mjs [name …]` blickt aus allen Richtungen auf jede Netzstufe, im Stand und in Bewegung, und gibt nur den dort sichtbaren Dreiecken eine Innenseite. Erst nach Händen, Entspannen, Bedecken, Nachbessern und Zerlegen, denn der Schritt misst das fertige Netz; er lässt sich beliebig oft wiederholen. Gegenstände: `--beute <kennung …>`. Nachmessen: `node tools/modelle/durchblick.mjs [kennung …]`. `tests/figures.durchblick.*.test.ts` schlägt an, wenn es vergessen wurde. Bericht: `befunde/durchblick.md`.
- Krabbenbeine, Lachen und andere Teile, die am Boden kleben, rechnen mit den bisherigen Maßen; solche Figuren mit `skeleton.fit: false` umwandeln.
- Farbverläufe werden zu Stufen. Tücher und Pflanzen an Requisiten wehen nicht, nur Flammen bewegen sich.
- Die Stoßkörper einer Requisite bleiben, ihre Grundfläche muss also passen.
- Farbsätze (`uDye`) greifen nur, wenn die Gewandfarben in ihrer Familie bleiben (`GRAFIKSTIL-UMSETZUNG.md`).

### Prüfmodelle

Abnahme: `node tools/modelle/bogen.mjs <ordner mit .bin> <ziel.png> <figuren-id …>` legt bisheriges und neues Modell nebeneinander (Stand, Angriff, Spielansicht von oben), mit `--bewegung` das neue in Lauf, Angriffen, Treffer und Tod. Erst wenn beide Bögen fehlerfrei sind, kommt die Figur in `table.ts`.

Rohvorlagen vor dem Umwandeln ansehen: `node tools/modelle/zeigen.mjs <ziel.png> <datei.glb …>` (vorn, hinten schräg, Kopf nah, Seite).

Tests, die Figuren in einem Zug bauen, laden die Modelldateien vorher mit `import './modelle.dateien'`; im Browser kommen sie nach.

`node tools/modelle/pruefen.mjs [ordner] [name …]` gibt Wächter (als Einzelteile und als eine gegossene Haut), Verfluchten Ritter, Großschwert und Brunnen als dichte GLB aus, dazu mit Skelett den Schlittenhund (`hund`, `hund_luecken`, `hund_lang`), den Ritter (`ritter`, Arme 45°) und den Wächter in T-Pose mit anderen Proportionen (`held`), und schickt sie durch den Umwandler. `vergleich.mjs` stellt Alt und Neu nebeneinander, `spiel.mjs` zeigt sie im echten Spiel samt Lauf mit fehlenden Dateien.

| Gemessen | Vorlage | nah / Spielansicht / fern | Datei | übertragen |
|---|---|---|---|---|
| Wächter, Körper | 68.176 | 7.999 / 5.399 / 2.980 | 146,0 kB | 69 kB |
| Wächter, gegossen | 163.356 | 7.908 / 5.356 / 2.988 | 137,4 kB | – |
| Verfluchter Ritter | 52.316 | 4.999 / 2.590 / 1.699 | 102,7 kB | 47 kB |
| Hund mit Skelett | 82.452 | 4.998 / 2.600 / 1.700 | 88,8 kB | – |
| Wächter in T-Pose, mit Skelett | 176.632 | 7.882 / 5.350 / 2.988 | 141,8 kB | – |
| Großschwert | 20.592 | 840 / 798 / 566 | 8,8 kB | – |
| Brunnen | 55.696 | 3.000 / 1.500 / 697 | 43,7 kB | – |
