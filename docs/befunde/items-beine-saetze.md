# Satzbeschreibungen für Beinteile

Alle Sätze sind erzeugt (Stand und Export-Aufträge in `items-beine.md`). Was trägt, falls Stücke nachkommen: sechs Stücke im Raster 3 × 2, nie fünf in einer Reihe.

Einstellungen: HD v3.5, 2K, `delight`, 160.000 Flächen.

Rahmen:

> A game asset sheet of six completely different short round armour cuffs in a grid of two rows: three cuffs in the upper row, three cuffs in the lower row, wide empty air between the rows and between the columns, none touching another. Every cuff is a short wide hollow ring like a round drum without lids, as wide as it is tall, straight walls, flat cut top and bottom edge, closed all the way around, front facing the viewer. Upper row, left: … Upper row, middle: … Upper row, right: … Lower row, left: … Lower row, middle: … Lower row, right: … Stylized hand-painted look with chunky simplified shapes, large clean flat colour areas and a strong readable silhouette, like a hand-coloured old engraving.

Ausschlüsse:

> photorealistic, glossy plastic, base, pedestal, rack, stand, shelf, ground plate, text, floating parts, overlapping cuffs, stacked, cracks, baked shadows, identical shapes, thin wires, long, slender, tapered, pointed bottom, open back, half shell, greaves, legs, feet, boots, handles, mannequin, wall, background panel, red

Im Satz: `"piece": [Spalte, 3]`, `"level": [2, 2]` für die obere Reihe, `[1, 2]` für die untere, `"sleeve": {"limb": "thigh", "relief": 0.4–0.8, "y": [-0.37, 0.02]}`, dazu `"nearest": true`. Beispiel: `tools/modelle/saetze/set_be_c_1.json`.
