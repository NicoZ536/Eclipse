# Figuren – Baukasten

`models/*.ts` baut je Figur ein `FigureModel` (Geometrie + Skelett + Haltung). `figure.ts` bewegt es, `status.ts` zeigt Zustände. Referenz für Qualität und Aufbau: `models/guardian.ts`.

## Bildstil (verbindlich: docs/GRAFIKSTIL.md, docs/GRAFIKSTIL-UMSETZUNG.md)
Handkolorierter Kupferstich. `core/material.ts` übernimmt Tuschekontur, zwei Lichtstufen mit Halbton, Schraffur bzw. Punktierung, violette Schatten, Koronakante (Gold, Richtung Sonne links oben) und gebackene Verschattung. Modelle liefern Form, Farbe, Linienrichtung.
- **Eine Großform, zwei bis drei mittlere Formen, wenige Details. Nie symmetrisch, nie ganz gerade:** jede Figur hat etwas nur auf einer Seite. Viele winzige Teile verschmieren zu Schwarz.
- **Kopf, Schultern, Rücken, Waffe tragen die Silhouette** (Kamera 55° von oben). Bedeutungs- bzw. Spielerfarbe (`tint`) auf große, von oben sichtbare Flächen: Umhang ab Schulter, Schulterkappe (`cap`), Kapuze, Helm. Waffen etwas größer als glaubwürdig.
- **Farben** gedämpft (unter 65 % Sättigung), nie reines Schwarz oder Weiß als Fläche. `washColor` hellt auf und entsättigt automatisch (Reihenfolge der Tonwerte bleibt, `raw: true` = Ton unverändert). Dunkle Gestalten dürfen dunkel sein, brauchen aber sichtbare Schraffur, eine helle Zone und die Goldkante.
- **Leuchten** (`glow`) sparsam: Koronagold `#ffd58a`, Seelentürkis `#44e6cf`, Eclipse-Violett `#a35cff`, Glut `#ff6a14`, Mondblau. **Kein Rot** an Figuren, Rot heißt gegnerischer Angriff.
- **Gegner:** heller Lesepunkt am Kopf (Knochenmaske `#e4d8ba`), dunkler Körper mit innerem Leuchten (Augen, Rippen, Risse, Herz), Material ihres Gebiets. **Bosse:** eine einzige große Lichtquelle als Blickfang, Gestalt ändert sich sichtbar je Phase.
- `stipple: true` (in `skin()` und `stone()` enthalten): punktierte statt schraffierte Schatten für Haut, Fell, Stein, Moos, Laub. `metal` erzeugt harte Glanzbänder; sparsam, Mattes überwiegt.
- `hatch` je Teil = Linienwinkel in der Fläche: 0 längs (Stofffall, Haar, Holz), π/2 quer (Muskeln, Platten). Wechselnde Winkel trennen Nachbarteile. `shade` < 1 (loft, cloth, vert) = mehr Schatten: Falten, Rippen.
- `line: false` nimmt den Tuscherand weg. Geister: `ghost: true`, `spirit`. `rim`: dauerhaft farbiger Umriss.
- Größen: Held ca. 2 m, kleine Gegner ca. 1,5 m, Bosse nach Skalierung 5–7 m. `size` am Modell skaliert die Darstellung zusätzlich zu `actor.scale`.
- Abnahme bei 852 × 393 Punkten, dreifacher Pixeldichte: `node …/shot.mjs bild.png "id=…&view=game" --size 852x393 --dpr 3`, dann Figur ausschneiden.

## Ablauf eines Modells
1. `const rig = bipedRig(body({ … }))` (Proportionen in Metern) oder `quadRig(spec)`; danach Ketten für Tuch/Haar/Schwanz (`capeChains`, `skirtChains`, `rig.chain(name, parent, punkte, { stiff, gravity, drag, pad })`) und starre Zusatzknochen (`rig.bone('x_kristall', 'chest', [x,y,z])`, Name mit `x_` beginnen). Alles **vor** dem Zeichnen anlegen.
2. `const s = new Sculpt(rig, detail)`, Teile zeichnen, `geometry: s.finish()`.
3. `FigureModel` zurückgeben: `key` (eindeutig, bei Helden inkl. Waffe/Stufen), `style`, `height`, optional `stance`, `clips`, `gait`, `opts`, `extra`, `tip`, `rim` (dauerhaft farbiger Umriss), `ghost`, `spirit` …

## Bau in Schritten
Modelle entstehen im laufenden Spiel, je Bild höchstens etwa 3 ms (`stage.ts`). Darum zeichnet `Sculpt` nicht sofort: `loft`, `plate`, `cloth` … merken sich den Auftrag samt Transformation, `finish()` liefert ein leeres Netz, erst `bakeSteps` (über `figureModelSteps`) führt alles in kleinen Schritten aus. Wer ein halb gebautes Modell braucht (`figureModel`), stellt es sofort fertig.
- Farb-, Form- und Gewichtsfunktionen laufen später als der Modellcode: Sie dürfen nur Werte benutzen, die sich nicht mehr ändern. Nacharbeit am fertigen Netz über `finish({ then: (g) => … })`.
- Eigene Folgen aus `begin`/`vert`/`quad`/`end` in `s.later(() => { … })` setzen, sonst laufen sie am Stück im ersten Schritt.
- Hilfen für schnelle Schleifen: `core/tables.ts` (`hypot3`, `KeyTable`). Beschleunigungen am Bau müssen bitgleiche Netze liefern.

## Raum
Modellraum in Metern, Blick +Z, **links = +X**, Füße y = 0. Ruhepose steht aufrecht, Arme hängen um `ARM_OUT` = 0,32 rad abgespreizt. `s.both(fn)` zeichnet links (+X, Knochen `…L`) und spiegelt nach rechts; `s.right(fn)` nur gespiegelt. `armFrame/foreFrame/handFrame` geben lokale Rahmen, in denen −Y den Arm hinab zeigt.
Knochen Zweibeiner: hips spine chest neck head shL armL foreL handL wpnL (…R) legL shinL footL toeL (…R). Ursprung `head` = Schädelbasis, Kopfmitte liegt bei +0,46·head.

## Sculpt
- `loft(ringe, farbe, { skin, seg, caps, flat, crease })` Körper aus Querschnitten; `r: [quer, vorn]`, `n` > 2 kantiger, `f(winkel)` formt Muskeln. `flat: true` = waagerechte Ringe (nur für senkrechte Körper).
- `plate(fn(u,v), farbe, { from, trimPaint, nu, nv, trim, thick, ridge, inner, closedU })` gewölbte Rüstplatte mit hellem Kantenband. `from` = Punkt im Körperinneren (bestimmt die Außenseite). Das wichtigste Werkzeug gegen den „Grundkörper-Look“.
- `cloth(fn, farbe, { nu, nv, hem, edge, wear, shade, from })` beidseitiges Tuch, `wear` = zerrissener Saum.
- `horn`, `tube`, `blade`, `gem`, `ball`, `crack` (Leuchtriss auf einer Fläche), `weapon('R', k => …)` (Rahmen: +Y Klinge, +X Schneide), `held('L', k => …)` (+Z Vorderseite, +Y oben; dazu `opts.handL: 'up'`).
- `skin`: Knochenname, Liste (automatische weiche Gewichte zwischen genau diesen Knochen) oder Funktion → `['bone', w, …]`. Listen klein halten, sonst ziehen fremde Knochen mit.
- Farbe `Paint { c, c2, metal, rough, glow, tint, noise, ao }`; `tint: 1` = Spielerfarbe (Grundton hellgrau wählen). Helfer: `metal, cloth, leather, skin, bone, glow, tinted`. Umgebungsverschattung wird automatisch gebacken; Waffen und Kleinteile mit `noOcc: true` ausnehmen.

## Bewegung
- `style` wählt Haltung und Clips (`anim/clips.ts`: sword, shield, great, maul, dual, staff, focus, claw, bow, totem, float). `stance` überschreibt einzelne Kanäle (z. B. Buckel über `spine/chest/head`), `clips` ersetzt Clips: `{ slam: { k: [ { u, R, dR, … } ] } }` mit u 0..1 Ausholen, 1..2 Schlag, 2..3 Ausklang.
- Hände: `R/L` = Ziel relativ zur Schulter in Armlängen im Brustsystem, `dR/dL` = Waffenrichtung. Drehungen `[nicken, gieren, rollen]`, + = nach vorn, nach links.
- `opts.hover` > 0: schwebt (Stil `float`, keine Schritte). `opts.digi`: Beine nach hinten geknickt.
- Fassungen: `clips` ersetzt die gemeinsamen Fassungen eines Clips ganz. Schläge mit `o: { strike: true, heft, gaze }` laufen nach `strikeU`: 0,86 Spannung, 1,06 Berührung, 1,36 Ende des Durchschwungs. Füße stehen fest, solange der Clip sie nicht mit Hub bewegt; `run: true` lässt die Beine in der Aktion weiterlaufen.
- `gait`: swing, swingR, lean, sway, lift, stride, bob, limp.
- `extra(c)`: eigene Bewegung je Bild für Zusatzknochen: `c.S.p[i]`, `c.S.q[i]`, `c.S.s[i]` (Lage, Drehung, Größe im Modellraum, zuvor starr vom Elternknochen übernommen), Zeit `c.t`, Bossphase `c.phase`, Richtung zur Kamera `c.view`, Clip `c.clip`, `c.u`. Nichts allokieren.

## Ansehen
`node src/render/figures/shot.mjs ziel.png "id=guardian&t=0.5&view=close" ziel2.png "…"` – Parameter in `dev.ts`: `view=close|front|side|back|game|top`, `weapon`, `tier`, `wt`, `tint`, `clip`, `t`, `phase`, `h` (Bildhöhe in m), `cy`, `zoom`, `bg=light` (Pergament), `mag=4` (Bildmitte pixelgenau vergrößert, zusammen mit `view=game` = echtes Spielbild), `sheet=attack1,run&n=8` (Bilderbogen), `lineup=a,b,c&gap=1.6`, `status=burn`, `elite=volatile`. Interaktiv: `npm run dev` → `/figures.html`.

## Hinweise aus der Praxis
- Geister kehren Tonwerte um: helle Farbe wird durchsichtig, dunkle zur leuchtenden Linie, `glow` deckt. Dunkle Augen nur als echte Öffnungen.
- `dR/dL` gelten im Brustsystem: Bei gebeugten Figuren steht ein Stab senkrecht mit `[0, cos p, −sin p]`, p = Summe der Nickwinkel von Hüfte, Rücken, Brust.
- Tuchketten an stark gebeugten Oberkörpern an `hips` hängen oder `stiff` ≤ 0,035 wählen.
- Shader prüft kein Unit-Test. Vor jedem Push alle Figuren einmal zeichnen, Ausgabe muss ohne Fehlerzeilen sein (`mirror_image` und `spirit_guard` decken das Geistermaterial ab).

## Grenzen
Dreiecke bei detail 1 (ohne Hülle, die verdoppelt automatisch): Helden ≤ 14 000, NPC ≤ 10 000, Gegner ≤ 7 000 (Schwarmgegner ≤ 4 500), Bosse ≤ 22 000; unter 128 Knochen, Ketten sparsam (Gegner ≤ 8). Prüfung: `npx vitest run tests/figures`.

**Netzstufen** (`core/lod.ts`, Werte in `index.ts`, automatisch auf Mittel und Niedrig): Nahnetz je Figurenart vereinfacht; ab 12 m Abstand zum eigenen Helden, im Gedränge schon ab der neunten Figur, ein gröberes Netz; dazu eine grobe Umrisshülle und ein gröberes Schattennetz. Jedes Einzelteil behält einen Mindestanteil seiner Fläche, dünne Glieder und Risse bleiben also stehen, nur in der Fernstufe entfallen winzige nicht leuchtende Teile. Die Hülle wird nur für farbige Umrisse (Zustände, Elite) gezeichnet und liegt dann hinter dem Körper. Vergleich in der Vorschau: `figures.html?q=medium&outline=depth&net=full` bzw. `net=far`.
