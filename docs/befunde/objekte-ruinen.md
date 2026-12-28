# Objekte: Ruinen, Lager und Kleinteile (O2)

Zweig `claude/objekte-ruinen`, Obergrenze 1240 Credits, je Satz 40.

## Credits

| Satz | Inhalt | Credits | Stand |
|---|---|---|---|
| set_ru_o01_1 | crate/0, crate/1, crate/3, barrel/2, barrel/3 | 40 | eingebaut |
| set_ru_o02_1 | bridge_rail/0, bridge_rail/1 | 40 | eingebaut |
| set_ru_o03_1 | bones/0–2, skull_pile/0 | 40 | eingebaut |
| set_ru_o04_1 | rubble/0–3, blocks/0 | 40 | Fehlversuch: hohe Türme statt Haufen |
| set_ru_o05_1 | pillar/1, pillar/2, pillar_broken/2 (obelisk/0 verworfen) | 40 | eingebaut |
| set_ru_o06_1 | gravestone/1–4 | 40 | eingebaut |
| set_ru_o07_1 | candles/0–2, urn/1–3 | 40 | eingebaut |
| set_ru_o08_1 | statue/1, statue/2, statue_broken/0 (statue_broken/1 verworfen) | 40 | eingebaut |
| set_ru_o09_1 | statue_giant/0, statue_giant/1 | 40 | eingebaut |
| set_ru_o10_1 | arch/0, arch/1 | 40 | eingebaut |
| set_ru_o11_1 | wall_ruin/0–3 | 40 | Fehlversuch: schmale Türme |
| set_ru_o12_1 | coffin/0–2 | 40 | Fehlversuch: stehen aufrecht |
| set_ru_o13_1 | table/0–2, feast/0 | 40 | eingebaut |
| set_ru_o04_2 | rubble/0–3 | 40 | bestellt |
| set_ru_o11_2 | wall_ruin/0–3 | 40 | bestellt |
| set_ru_o12_2 | coffin/0–2 | 40 | bestellt |
| set_ru_o14_1 | pillar_broken/1, pillar_broken/3, arch_broken/0, obelisk/1 | 40 | bestellt |
| set_ru_o15_1 | bookshelf/0–2 | 40 | bestellt |
| set_ru_o16_1 | altar/0, altar/1, stairs/0, stairs/1 | 40 | bestellt |
| set_ru_o17_1 | cart/0, cart/1, sled/0, sled/1 | 40 | bestellt |
| set_ru_o18_1 | tent/0–2, crate/2 | 40 | bestellt |

Verbraucht: 840 von 1240.

## Bestellungen

set_ru_o04_2.glb = 01a2bcfc-20d4-750f-bb3c-5c4dd0931e4a
set_ru_o11_2.glb = 01a2bcf9-414c-7c5a-8c13-ff74821326a0
set_ru_o12_2.glb = 01a2bd00-139e-7485-8a6a-fa141ee40157
set_ru_o14_1.glb = 01a2bd03-6996-7227-997f-a896d8e1552f
set_ru_o15_1.glb = 01a2bd05-ffe1-7c26-8901-7b069a544ca9
set_ru_o16_1.glb = 01a2bd07-e9df-77b2-bb6d-c24652b847dc
set_ru_o17_1.glb = 01a2bd0a-510a-7969-b0e5-3a437063b8ad
set_ru_o18_1.glb = 01a2bd0c-13da-7a75-aff5-a9d435cd932f

## Erfahrungen

- Der Generator stellt die Stücke gern in zwei Reihen hintereinander oder übereinander. Dafür gibt es im Umwandler `crop` (Kasten der GLB in Anteilen).
- In einer Reihe wird alles so hoch wie möglich: Breites und Niedriges wird dabei zum Turm. Solche Stücke „in two rows of two“ oder „one below the other“ bestellen und „tower, vertical shape“ ausschließen.
- Kantiges aus Brettern und Quadern wird mit wenigen Farben klar: `colors` 4–5, `specks` 60–300, `crease` 40, nah 2400–3400 Dreiecke. Die Spielansicht bleibt bei der Zahl des Bauplans.
- Fassreifen kommen farblich zu nah am Holz: als Kasten mit `metal` festlegen.
- Kerzen: Höhe ohne Flamme angeben (`height`), Flammen auf die gemessenen Spitzen setzen.
- Zu schmale Bögen vertragen `stretch` bis 1,95: Pfeiler und Rundung bekommen dadurch erst die Maße des Bauplans.
- `squash` knapp über dem Hals macht aus einer ganzen Statue eine kopflose ohne Loch (statue_giant/1).

## Beim Bauplan

- obelisk/0, obelisk/2: Das neue Stück trägt Runen nur auf einer Seite, die alten wandern leuchtend über alle vier.
- statue_broken/1: Bruchstück nicht zu erkennen.
- banner, banner_torn, campfire, cage, lamp_line, bunting, laundry, nets, path_sign: Bewegung, Feuer oder dünne Stäbe hängen daran.

## Offen

- feast/0 trägt keine Kerzen mehr (bisher zwei kleine Flammen).
- `well/1` (Brunnen mit eingefallenem Rand) sieht wie `well/0` aus, weil der Eintrag `well` für beide gilt.
- Noch nicht erzeugt: house_ruin, tower_ruin, gatehouse, fence, woodpile, cask, anvil, hen, easel, boat, blocks, weapon_rack, statue_broken/2, skull_pile/1, arch_broken/1, well/1.

## Prüfung

Vorschau von allen vier Seiten in Wald, Frostkrone und Aschelande; Spielansicht (`szene.mjs`) in Wald, Valtheris und Heiligtum. Typprüfung sauber, 260 Tests grün (tests/modelle, laden, render.leaks) mit erzeugter Tabelle.
