# Auftrag: alle Objekte der Welt neu

Gilt für alle fünf Objekt-Sessions. Zuständigkeiten in der Tabelle, Bericht je Session in `docs/befunde/<bericht>.md`, Zweig `claude/<bericht>`.

Diese Objekte der Welt bekommen Modelle aus dem 3D-Generator (Tripo), im bestehenden Stil (wie ein handkolorierter Kupferstich):
(Tabelle unten)
`node tools/modelle/objekt.mjs liste <art …>` nennt Spielarten, Maße und Dreiecke. Es muss jeweils dasselbe Ding bleiben, nur deutlich schöner; die Vielfalt der Spielarten darf nicht sinken. Eine Spielart darf aus demselben Rohmodell stammen, wenn sie gedreht, anders zugeschnitten oder anders bemessen wirklich anders wirkt. Vor jeder Beschreibung den Bauplan in src/render/props/ lesen und die jetzigen Bilder ansehen. Achte auf Teile, die das Spiel bewegt, dreht, leuchten lässt oder wegklappt (eigene Arten wie *_lid, *_orb, *_wheel, *_glow; Lichter und Flammen): Drehpunkt, Lage und Größe müssen genau passen, sonst bleibt dieses Teil beim Bauplan. Stoßkörper und src/sim bleiben unverändert, darum müssen Grundfläche und Höhe stimmen.


**Vorgehen:** Erst ZWEI Probesätze bis zum Ende einbauen und prüfen, dann satzweise weiter; das Auffälligste und Häufigste zuerst.
JE SATZ (4–6 Stücke gleicher Höhe; Bäume, Gebäude und Breites einzeln): beschreiben → tripo_text_to_model → tripo_get_model_task → tripo_export_model → Datei holen (unten) → Rohansicht mit tools/modelle/zeigen.mjs → tools/modelle/saetze/<name>.json → satz.mjs → objekt.mjs tabelle → Vorschauserver neu starten (sonst alter Stand) → objekt.mjs bild in Wald, Frostkrone und Aschelande sowie im eigentlichen Gebiet, auch mit --nah → szene.mjs dort, wo das Objekt wirklich steht. Jedes Bild vergrößert ansehen, von allen Seiten: Splitter, Löcher, schwebende Teile, falsche Stoffe, unruhige Flecken, zu dunkle Flächen beheben. „Fast gut“ reicht nicht. Bleibt ein Stück schlechter als der Bauplan, lass den Bauplan stehen und nenne es.

**Leistung:** Das Spiel muss auf einem iPhone flüssig laufen. Mittlere Stufe nicht über den Dreiecken des bisherigen Modells, Fernstufe höchstens rund 500, Datei möglichst unter 35 kB. Kleinteile unter 5 cm weglassen.


**Erzeugen:** feste Obergrenze laut Tabelle (ein Modell oder Satz mit HD v3.5 samt 2K-Textur = 40, auch Fehlversuche zählen); führe Buch in docs/befunde/<bericht>.md. Nur Text → Modell, keine Fotos. Einstellungen: family hd, model_version v3.5-20261108, texture true, texture_quality standard, delight true, pbr false, face_limit 160000 für Sätze, 60000 für Einzelstücke; Export glb, texture_size 1024. idempotency_key ecl-<name>-<versuch>. Immer nur ein Auftrag zugleich; bei „concurrency_limit_reached“ warten. Namen beginnen mit set_<kürzel>_ bzw. <kürzel>_, damit sie sich nicht mit anderen Sessions überschneiden.
Export-Dateien kannst du nicht selbst laden (403, nicht umgehen): Trage „<name>.glb = <export-task_id>“ unter „Bestellungen“ in deinen Bericht docs/befunde/<bericht>.md ein, pushe, und beende deinen Zug mit genau dieser Liste. Der Lead lässt die Dateien in das private Artefakt „Modell-Briefkasten 2“ legen (Kennung steht im Auftrag, Ordner modelle/) und meldet sich. Darum gleich mehrere Sätze sammeln, nach den Probesätzen bis zu acht je Bestellung. Holen: mcp__claude-artifacts__list_files, dann mcp__claude-artifacts__read_file mit NUR slug und paths (2–3 Dateien je Aufruf, kein max_bytes), in einen Ordner außerhalb des Repos kopieren. GLB-Rohdateien nie ins Repo.


**Regeln:** Nur auf deinem Zweig claude/<bericht> arbeiten und dorthin pushen; kein Pull Request, kein Force-Push, nicht main. src/render/imported/table.ts brauchst du zum Prüfen, committe sie aber NICHT (alle Sessions ändern sie, der Lead erzeugt sie beim Zusammenführen neu). Änderungen am Umwandler oder an gemeinsamen Dateien nur wenn nötig, klein, und im Bericht nennen. Keine Tests abschwächen oder überspringen. Die Gedenktafel und den Schlafplatz der beiden Kater in der Zuflucht (keepsake, cat_bed) nicht anfassen. Keine ElevenLabs-/Suno-Erzeugung. Keine persönlichen Daten, keine Modellbezeichnung einer KI in Commits oder Dateien. Rückfragen vermeiden, sinnvoll selbst entscheiden. Vor Abschluss: npx tsc --noEmit, npx vitest run tests/modelle tests/laden.test.ts tests/render.leaks.test.ts (Tabelle dabei im Arbeitsordner erzeugt). Regelmäßig committen und pushen. Abschlussbericht kurz: Zweig, was fertig ist, was beim Bauplan blieb, Credits, offene Punkte.

## Zuständigkeiten

| Session | Bericht und Zweig | Kürzel | Obergrenze Credits |
|---|---|---|---|
| O1: Natur und Hintergrund | `objekte-natur` | `na` | 1200 |
| O2: Ruinen, Lager und Kleinteile | `objekte-ruinen` | `ru` | 1240 |
| O3: Magie, Asche, Frost, Wüste, Nebelmeer | `objekte-gebiete` | `ge` | 1200 |
| O4: Gebäude, Heimatbasis, Morgenland, Innenräume | `objekte-gebaeude` | `hb` | 1200 |
| O5: Interaktionen und bewegte Dinge | `objekte-interaktion` | `ia` | 700 |

### O1: Natur und Hintergrund

Bäume tree_pine/1+2, tree_twisted/1+2, tree_giant, tree_dead, charred_tree, apple_tree, dead_palm; bush, rock, rock_large/1–3, coral, stump, log, fern, mushroom_glow, roots, reeds, thorns, vines, driftwood, kelp, shells, giant_clam; die Randkulissen der Karten bt_*, bf_*, bd_*, bc_*, bm_*, bh_*, bs_*, bl_*, be_*, bw_* (viele davon nehmen im Bild den größten Platz ein, sie sind besonders wichtig; dürfen aber keinesfalls mehr Dreiecke kosten).

### O2: Ruinen, Lager und Kleinteile

Pillar/1+2, pillar_broken/1–3, wall_ruin, arch, arch_broken, stairs, obelisk, rubble, gravestone/1–4, coffin, altar, well/1, statue/1+2, statue_broken, statue_giant, gatehouse, tower_ruin, house_ruin, fence, bridge_rail, crate (alle; geschlossene Kisten), barrel/2+3, weapon_rack, bookshelf, table, candles, urn/1–3, tent, campfire, cart, sled, banner, banner_torn, bones, skull_pile, cage, woodpile, blocks, boat, nets, easel, laundry, lamp_line, bunting, feast, anvil, cask, hen, path_sign.

### O3: Magie, Asche, Frost, Wüste, Nebelmeer

Torch, brazier, lantern, crystal_blue, crystal_violet, obsidian, rune_stone, monolith, chain_pillar, rift, eclipse_shard, lava_vent, giant_ribs, forge_ruin; rail_track, ore_cart, crane, chimney, glass_kiln, glass_orbs, coal_heap, toll_bar, roof_buried, sun_link, trip_hammer, giant_skull, fire_bowl, telescope; ice_spire, snow_drift, sledge, frozen_traveler, frozen_fountain, child_bed, firewood; wind_stone, dune_tent, blind_mirror, buried_colossus, sand_drift, brass_lamp, drafting_table, lighthouse; boat_wreck, net_rack, mooring, ship_rib, mast, ship_stern, figurehead, anchor, stilt_hut, fish_rack, smoke_hut, buoy, sea_stack, bell_tower, jetty, sail_tent.

### O4: Gebäude, Heimatbasis, Morgenland, Innenräume

Die Gebäude der Zuflucht b_smithy, b_archive, b_sanctuary, b_market, b_training, b_portal (je vier Ausbaustufen) und path_altar; die acht Häuser hall_* (je sieben Teile bzw. Stufen: vorher genau lesen, wofür sie stehen); cloth_line, wheat, haystack, flower_bed, farmhouse, sun_gate, garden_bench, loom, long_table, greenhouse_wall, sundial, swing, beehive; cellar_door, prop_beam, bunk, candle_wall, chalk_wall, dug_earth, millstone, gearwork, flour_sacks, pelt_rack, hearth, fur_rug, archive_shelf, lectern, book_pile, bell_frame, bell_rope, straw_mat, plinth, bath_stove, pipes, bath_tub, chain_link, drop_hammer, hammer_pad, cold_forge, charcoal_kiln, bellows. Die Gebäude der Zuflucht sieht man ständig: dort am meisten Sorgfalt, die Ausbaustufen müssen klar unterscheidbar bleiben.

### O5: Interaktionen und bewegte Dinge

Alles, was die Spieler benutzen, öffnen, einsammeln oder zerstören: i_* (Truhen samt Deckel, Schreine, Hebel, Platten, Siegel, Portale, Türen, Wagen, Käfige, Feuerschalen, Stand, Pferd …), r_* (Rohstoffe und ihre abgebauten Reste), h_*, s_*, u_*, k_*. Hier hängen fast alle Teile an einer Bewegung oder einem Leuchten: sehr genau auf Drehpunkte, Anschlüsse und Zustände achten (auf/zu, frisch/abgebaut) und jeden Zustand im Spiel ansehen. Was im Spiel sofort erkennbar sein muss, darf nicht unauffälliger werden.
