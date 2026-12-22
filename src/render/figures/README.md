# Figuren – Baukasten

`models/*.ts` baut je Figur ein `FigureModel` (Geometrie + Skelett + Haltung). `figure.ts` bewegt es, `status.ts` zeigt Zustände. Referenz für Qualität und Aufbau: `models/guardian.ts`.

## Bildstil: handkolorierter Kupferstich (verbindlich, siehe docs/ARCHITECTURE.md)
3D, aber wie gestochen und mit wenig Aquarell koloriert. `core/material.ts` übernimmt Schraffur, Tuscherand, Verschattung; Modelle liefern Form, Farbe und Linienrichtung.
- **Große klare Formen, starke Umrisse, Binnenzeichnung durch Schichten.** Jede Kante zwischen Teilen bekommt automatisch eine Tuschelinie: übereinanderliegende Platten, Tuchlagen, Riemen, Fransen, Federn zeichnen das Bild. Viele winzige Teile verschmieren dagegen zu Schwarz.
- **Dunkelheit kommt aus Schraffur, nicht aus Farbe.** Farben werden automatisch aufgehellt und entsättigt (`washColor`; Reihenfolge der Tonwerte bleibt, `raw: true` nimmt den Ton unverändert, fast Schwarzes bleibt schwarz und eignet sich nur für Höhlungen). Dunkle Gestalten: mittlere Grundfarbe plus viel Schatten/Falten, nicht schwarze Farbe.
- Palette: Pergament, Knochen, Stahlgrau, verwaschene Tinte, Moosgrau, Leder. Kräftig nur Bedeutungsträger: Mondblau, Eclipse-Violett, Glut-Gold, Türkis der Seelen, als `glow` (unschraffiert).
- `metal` erzeugt harte Glanzbänder (Papierweiß gegen Schraffur). `shade` (loft, cloth, vert) wirkt auf das Licht: < 1 erzeugt mehr Schraffur – Falten, Muskeln, Rippen, Risse damit zeichnen.
- `hatch` je Teil = Linienwinkel in der Fläche: 0 längs (Stofffall, Haar, Holzmaserung), π/2 quer um den Körper (Muskeln, Platten). Standard: Körper/Platten quer, Tuch längs. Wechselnde Winkel zwischen benachbarten Teilen trennen sie wie im Stich.
- **Von oben erkennbar:** Bedeutungs- bzw. Spielerfarbe (`tint`) gehört auf große, von schräg oben sichtbare Flächen (Umhang ab Schulter, Schulterkappe `cap`, Kapuze, Helmbusch). Bei Spielgröße blendet das Material feine Schraffur zu flachem Tonwert über; dort zählen nur Farbfläche und Umriss.
- `line: false` nimmt den Tuscherand weg (Risse, sehr kleine Teile). Geister: `ghost: true`, `spirit: '#5fd8c8'` (Linienfarbe).

## Ablauf eines Modells
1. `const rig = bipedRig(body({ … }))` (Proportionen in Metern) oder `quadRig(spec)`; danach Ketten für Tuch/Haar/Schwanz (`capeChains`, `skirtChains`, `rig.chain(name, parent, punkte, { stiff, gravity, drag, pad })`) und starre Zusatzknochen (`rig.bone('x_kristall', 'chest', [x,y,z])`, Name mit `x_` beginnen). Alles **vor** dem Zeichnen anlegen.
2. `const s = new Sculpt(rig, detail)`, Teile zeichnen, `geometry: s.finish()`.
3. `FigureModel` zurückgeben: `key` (eindeutig, bei Helden inkl. Waffe/Stufen), `style`, `height`, optional `stance`, `clips`, `gait`, `opts`, `extra`, `tip`, `rim` (dauerhaft farbiger Umriss), `ghost`, `spirit` …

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
- `gait`: swing, swingR, lean, sway, lift, stride, bob, limp.
- `extra(c)`: eigene Bewegung je Bild für Zusatzknochen: `c.S.p[i]`, `c.S.q[i]`, `c.S.s[i]` (Lage, Drehung, Größe im Modellraum, zuvor starr vom Elternknochen übernommen), Zeit `c.t`, Bossphase `c.phase`, Clip `c.clip`, `c.u`. Nichts allokieren.

## Ansehen
`node src/render/figures/shot.mjs ziel.png "id=guardian&t=0.5&view=close" ziel2.png "…"` – Parameter in `dev.ts`: `view=close|front|side|back|game|top`, `weapon`, `tier`, `wt`, `tint`, `clip`, `t`, `phase`, `h` (Bildhöhe in m), `cy`, `zoom`, `bg=light` (Pergament), `mag=4` (Bildmitte pixelgenau vergrößert, zusammen mit `view=game` = echtes Spielbild), `sheet=attack1,run&n=8` (Bilderbogen), `lineup=a,b,c&gap=1.6`, `status=burn`, `elite=volatile`. Interaktiv: `npm run dev` → `/figures.html`.

## Grenzen
Dreiecke bei detail 1 (ohne Hülle, die verdoppelt automatisch): Helden ≤ 14 000, NPC ≤ 10 000, Gegner ≤ 7 000 (Schwarmgegner ≤ 4 500), Bosse ≤ 22 000; unter 128 Knochen, Ketten sparsam (Gegner ≤ 8). Prüfung: `npx vitest run tests/figures.models.test.ts`.
