# Objekte: Ruinen, Lager und Kleinteile (O2)

Zweig `claude/objekte-ruinen`, Obergrenze 1240 Credits, je Satz 40.

## Credits

| Satz | Inhalt | Credits | Stand |
|---|---|---|---|
| set_ru_o01 | crate/0, crate/1, crate/3, barrel/2, barrel/3 | 40 | eingebaut, geprüft |
| set_ru_o02 | bridge_rail/0, bridge_rail/1 | 40 | eingebaut, geprüft |
| set_ru_o03 | bones/0–2, skull_pile/0 | 40 | bestellt |
| set_ru_o04 | rubble/0–3, blocks/0 | 40 | bestellt |
| set_ru_o05 | pillar/1, pillar/2, pillar_broken/2, obelisk/0 | 40 | bestellt |
| set_ru_o06 | gravestone/1–4 | 40 | bestellt |
| set_ru_o07 | candles/0–2, urn/1–3 | 40 | bestellt |
| set_ru_o08 | statue/1, statue/2, statue_broken/0, statue_broken/1 | 40 | bestellt |
| set_ru_o09 | statue_giant/0, statue_giant/1 | 40 | bestellt |
| set_ru_o10 | arch/0, arch/1 | 40 | bestellt |
| set_ru_o11 | wall_ruin/0–3 | 40 | bestellt |
| set_ru_o12 | coffin/0–2 | 40 | bestellt |
| set_ru_o13 | table/0–2, feast/0 | 40 | bestellt |

Verbraucht: 520 von 1240.

## Bestellungen

Erledigt: set_ru_o01_1, set_ru_o02_1. Offen:

set_ru_o03_1.glb = 01a2bccc-2f98-781a-a528-d328af834e70
set_ru_o04_1.glb = 01a2bccd-d231-7ef6-a78b-22ce37801579
set_ru_o05_1.glb = 01a2bccf-6d38-7b64-86b6-42b48f27b997
set_ru_o06_1.glb = 01a2bcd0-43f7-7390-8877-151fa18923df
set_ru_o07_1.glb = 01a2bcd1-fbbe-7b99-a8ef-f856dab48f12
set_ru_o08_1.glb = 01a2bcd4-72c8-7114-a4f2-ac2296a2affe
set_ru_o09_1.glb = 01a2bcd6-3c2d-7919-8c8a-005a15c4e497
set_ru_o10_1.glb = 01a2bcd8-a312-7f01-88e7-fa8842a3550b
set_ru_o11_1.glb = 01a2bce1-86f2-7f24-b16c-38ac8ca0cd7b
set_ru_o12_1.glb = 01a2bce3-4fb3-7e97-95b0-2a61e14ec34c
set_ru_o13_1.glb = 01a2bce5-586e-7706-8e11-4c3f2d47286b

## Erfahrungen

- Der Generator stellt die Stücke gern in zwei Reihen hintereinander oder übereinander. Dafür gibt es im Umwandler jetzt `crop` (Kasten der GLB in Anteilen).
- Kantiges aus Brettern und Quadern wird mit wenigen Farben klar: `colors` 4–5, `specks` 60–80, `crease` 40, nah 2400–3400 Dreiecke. Die Spielansicht bleibt bei der Zahl des Bauplans.
- Fassreifen kommen farblich zu nah am Holz: als Kasten mit `metal` festlegen.

## Reihenfolge

Nach Häufigkeit auf den Karten (drei Startwerte je Gebiet gezählt): Geländer, Kerzen, Knochen, Schutt, Fässer, Kisten, Säulen, Urnen, Zäune; danach das Große und Auffällige (Statuen, Bögen, Türme, Häuser).

Beim Bauplan bleiben voraussichtlich, weil Bewegung, Feuer oder dünne Stäbe daran hängen: banner, banner_torn, campfire, cage, lamp_line, bunting, laundry, nets, path_sign.

`well/1` (Brunnen mit eingefallenem Rand) sieht zurzeit wie `well/0` aus, weil der Eintrag `well` für beide gilt; ein eigenes Stück folgt.
