/** Valtheris, freie Aufträge, dritter Teil: Theater, Druckerviertel, Weinkeller, Torzwinger, Aquädukt, Spielzeugmacher, Gericht, Badehaus. */
import { GROUND as G, SOLID as F } from '../canvas';
import { box, cross, niches, round, stand, type Look } from './valtheris_draw';

const quarter = Math.PI / 2;
export const LOOKS_D: Record<string, Look> = {
  // Ein einziges großes Haus: Foyer, dann im Bogen durch Logengang und Kostüme hinter die Bühne und hinaus vor das Parkett
  q_valtheris_theatre: {
    way: 'pfad', half: 3.6, road: [G.wood, G.tile], accent: 'statue',
    land: (d) => d.all(F.wall).rect(0, 100, 36, 146, F.ruin).rect(0, 100, 5, 146, F.wall).disc(62, 84, 15, F.void, 1).rect(92, 5, 131, 34, F.ruin),
    side: (s, i, side, half) => { stand(s, (['candle_wall', 'pillar', 'banner', 'statue'] as const)[i % 4]!, side * (half - 0.6), 0, -side * quarter, { scale: 0.95 }); },
    rooms: {
      S: { name: 'Vorplatz des Theaters', foot: box(10, 10, 4), floor: { base: G.stone, rim: G.moss, built: true }, props: '!gatehouse -2 -11.4 0; row statue -8 -5 -8 4 2 90 1.2; brazier 5 -8.4; bush 8 6; cart 7 -4 -30' },
      A: { name: 'Foyer', foot: box(14, 12, 3), floor: { base: G.tile, rim: G.wood, built: true, depth: 3, plaza: [6, G.stone] }, props: '!statue_giant -10.4 -9.4 45 0.8; stairs 0 -9.4 0; row pillar -5.6 -9 5.6 -9 2 0 1.3; row banner 8 -10.6 12 -10.6 2 0 1.2; row garden_bench -12.4 0 -12.4 6 2 90; long_table 10.6 -4 -90; row candles 11 1 11 5 2; urn -7 -10.4' },
      B: { name: 'Logengang', foot: box(9, 11, 3), floor: { base: G.wood, rim: G.tile, built: true }, props: 'row !banner -6 -9.6 6 -9.6 3 0 1.2; row garden_bench -7.4 -5 -7.4 5 3 90; candle_wall 7.8 -6 -90; candle_wall 7.8 4 -90; urn 6.6 8' },
      C: { name: 'Kostümkammer', foot: box(13, 11, 2), floor: { base: G.wood, rim: G.wood, built: true }, props: 'row blind_mirror -10 -9.6 -3 -9.6 3; row cloth_line 2 -8.8 8.6 -8.8 2; row !archive_shelf 11.8 -6 11.8 3 4 -90; loom -10.8 -3 80; row crate -11.6 3 -11.6 7 3; candles -6.4 -9; table 8 8 -30' },
      E: { name: 'Die große Bühne', foot: round(17), floor: { base: G.tile, rim: G.wood, built: true, depth: 4, plaza: [10, G.wood] }, props: '!statue_giant -12.4 -11.6 45 0.9; row !banner -7 -15.6 7 -15.6 4 0 1.5; row !banner -15.6 -6 -15.6 5 3 90 1.4; row candle_wall -4 -14.4 4 -14.4 2; row chain_pillar 9.4 -12 13 -8 2 -45 1.2; row candles -6 9.4 6 9.4 5; row garden_bench -11 10 -8 12.6 2 140; row garden_bench -3.4 14 3.4 14 2 180; row garden_bench 8 12.6 12 8.4 2 220; brazier -13.8 8; brazier 14.4 3; sail_tent 14 -3 -70 0.8; table 6 -13.4 0' },
      F: { name: 'Zimmer des Souffleurs', foot: box(8.5, 8.5), floor: { base: G.wood, rim: G.stone, built: true }, props: 'row !bookshelf -5 -7.4 1.8 -7.4 4; lectern 5 -5.4 -30; book_pile 6.6 -2; bunk -6.6 1 90; candles 3.4 -6.6' },
    },
  },
  // Rauf, hinüber, runter, hinüber, rauf: Gassen in Zinnenform, über denen bedruckte Bögen trocknen
  q_valtheris_printers: {
    way: 'gerade', half: 3.4, road: [G.path, G.stone], accent: 'cloth_line',
    land: (d) => d.all(F.ruin).ring(5).rect(34, 48, 48, 104, F.water, 1).rect(80, 0, 128, 52, F.forest, 1.5).ring(5),
    side: (s, i, side, half) => { stand(s, (['cloth_line', 'barrel', 'crate'] as const)[i % 3]!, side * (half - 0.7), 0, i % 3 ? -side * quarter : quarter, { scale: 0.85 }); },
    rooms: {
      S: { name: 'Hof der Zeitungsjungen', foot: box(10, 10, 3), floor: { base: G.stone, rim: G.moss, built: true }, props: '!house_ruin -5 -11 0; cart 5 -7 -30; row book_pile -8.4 -2 -8.4 3 3; lantern 8.4 3; row crate -7 8 -4 8.4 2' },
      A: { name: 'Haus der Setzer', foot: box(12, 12, 2), floor: { base: G.wood, rim: G.stone, built: true, depth: 2 }, props: 'row !archive_shelf -9.4 -10.8 5.6 -10.8 7; row archive_shelf -10.8 -5 -10.8 5 5 90; drafting_table 9 -8.4 -40; row table 10.4 -3 10.4 3 2 -90; candles 8 -10; book_pile -9 9; crate 9.6 8' },
      B: { name: 'Trockenboden', foot: box(11, 9, 2), floor: { base: G.wood, rim: G.dirt, built: true }, props: 'row cloth_line -7.4 -7 6.6 -7 3 0 1.1; row cloth_line -7.4 -3.6 -1 -3.6 2 0; row crate 9.6 -4 9.6 0 2; barrel -9.6 3; lantern 9 5' },
      C: { name: 'Tintenküche', foot: box(13, 12, 3), floor: { base: G.stone, rim: G.dirt, built: true, depth: 4 }, props: '!smoke_hut -9 -8.6 45; row bath_tub:1 -3 -10 5 -10 3 0 1.1; row bath_tub:2 11 -6 11 2 3 -90; row barrel -11.8 0 -11.4 7 4; charcoal_kiln 9 -9.4 -30 0.8; sacks 8 9' },
      D: { name: 'Halle der großen Presse', foot: box(14, 13), floor: { base: G.wood, rim: G.stone, built: true, depth: 3, plaza: [6, G.stone] }, props: '!drop_hammer -9.4 -9.4 45 1.4; !gearwork -2.6 -11.6 0 1.2; row !bookshelf 4 -12 12 -12 5; row cloth_line 12 -6 12 4 3 90; row book_pile -12.4 -2 -12.4 6 4; lectern 8 -8.6 -20; candles 9.8 -10; crate -10 10; crate -8.6 10.8 20' },
      E: { name: 'Papiertor', foot: box(11, 10, 3), floor: { base: G.stone, rim: G.moss, built: true }, props: '!gatehouse 1 -11.4 0; row log -9 -5 -9 1 3 90 1.1; banner -5.4 -8.8; banner 7.4 -8.8; sacks 9 -3; cart 8 5 -40' },
    },
  },
  // Rebhang unter der Mauer, dann hinunter in die langen Hallen mit den Fässern
  q_valtheris_wine: {
    way: 'pfad', half: 4, masonry: 2, road: [G.dirt, G.stone], accent: 'barrel', via: { 'C-E': [[128, 62], [128, 78]] },
    land: (d) => d.all(F.forest).rect(0, 0, 152, 7, F.wall).rect(102, 28, 152, 136, F.wall).rect(56, 88, 152, 136, F.wall).disc(28, 84, 24, F.water, 2).ring(5),
    side: (s, i, side, half) => { const q = s.w(side * (half + 1.6), 0), hall = s.c.fill[s.c.idx(q.x, q.z)] === F.wall; if (hall) stand(s, i % 3 ? 'barrel' : 'torch', side * (half - 0.7), 0, -side * quarter); else s.put(i % 2 ? 'bush' : 'fence', side * (half - 0.5), 0, quarter, { scale: 0.85 }); },
    rooms: {
      S: { name: 'Oberer Rebhang', foot: round(11, 1.2), floor: { base: G.grass, rim: G.dirt }, props: 'row bush -7.6 -7 5 -8.6 5; row fence -8.4 -4.6 -2 -5.4 2 5; haystack 8 -4; row sacks -8.6 1 -8.6 4 2; lantern 7 6' },
      A: { name: 'Kelterhof', foot: box(13, 12, 4, 0.8), floor: { base: G.stone, rim: G.dirt }, props: '!house_ruin -7 -12.4 0; !millstone 1.6 -9.4 0 1.2; row bath_tub:2 6.6 -9.6 11 -7.6 2 -20 1.2; row bath_tub:2 -11 -5 -11 0 2 90 1.2; row barrel 11.4 -2 11.4 3 3; sacks -10.4 5; cart -8 9 40' },
      B: { name: 'Terrasse der Winzer', foot: round(11.5, 1), floor: { base: G.grass, rim: G.moss }, props: 'row bush -8 -6.6 3 -9.4 5; long_table 7 -6.4 -40; garden_bench 9.4 -1.6 -80; row fence -10 0 -8.6 6 2 75; lantern 3 -7' },
      C: { name: 'Einfahrt des Weinkellers', foot: box(12, 13, 3), floor: { base: G.stone, rim: G.moss, built: true }, props: '!gatehouse -4 -14 0; row !statue -10.8 -8 -10.8 6 3 90; torch 3 -11.6; row barrel 7 -11.4 10.6 -10 3; row crate 10.6 -4 10.6 0 2; cart 8.6 7 -50; urn -8 10' },
      E: { name: 'Halle der hundert Fässer', foot: box(15, 16, 2), floor: { base: G.stone, rim: G.wood, built: true, depth: 4 }, props: 'row barrel -13 -14 12 -14 7 0 1.5; row barrel -13.4 -10 -13.4 9 6 90 1.4; row barrel 13.4 -9 13.4 1 4 90 1.4; row pillar -7 -9 -7 9 3 0 1.3; row pillar 7 -9 7 3 2 0 1.3; row candles -4 -12 4 -12 2; long_table 9 10 90' },
      F: { name: 'Gewölbe des Riesenfasses', foot: box(12, 11, 4), floor: { base: G.stone, rim: G.moss, built: true, depth: 3, plaza: [5, G.wood] }, props: '!barrel -6 -8.6 30 3; stairs 4 -9.6 0; torch 0.6 -10; torch 8.4 -9; row barrel -10.6 0 -10.6 5 3 90 1.2; sacks 10 -4; row chain_pillar 10.4 1 10.4 6 2 -90; crate -7 9' },
      G: { name: 'Hütte des Kellermeisters', foot: round(9, 0.8), floor: { base: G.wood, rim: G.dirt }, props: '!smoke_hut -5.4 -5.4 45 0.9; row barrel 0 -7.4 4 -6.6 3; bunk -7.4 2 80; candles 5.4 -4' },
    },
  },
  // Langer Graben zwischen zwei Stadtmauern, am Ende der Torhof mit dem Doppelturm
  q_valtheris_gate: {
    way: 'gerade', half: 4.4, road: [G.dirt, G.stone], accent: 'banner_torn',
    land: (d) => d.all(F.wall).rect(6, 50, 116, 104, F.ruin).rect(84, 58, 112, 110, F.void, 1.5),
    side: (s, i, side, half) => { s.put((['torch', 'prop_beam', 'weapon_rack', 'barrel'] as const)[i % 4]!, side * (half - 0.6), 0, -side * quarter, { scale: 0.9 }); },
    rooms: {
      S: { name: 'Stiege zum Zwinger', foot: box(10, 10, 2), floor: { base: G.stone, rim: G.dirt, built: true }, props: '!stairs -4 -9 0; torch 2 -8.8; weapon_rack 6.4 -8.6; row barrel -8.6 1 -8.6 5 3; crate 8 6' },
      A: { name: 'Graben am inneren Gitter', foot: box(15, 10), floor: { base: G.dirt, rim: G.stone, depth: 3 }, props: '!tower_ruin -11.6 -9 30; row banner_torn -5 -8.8 5 -8.8 3 0 1.2; !tower_ruin 11.6 -9 -10 0.9; row crate -13.4 0 -13.4 4 3; row skull_pile 13 0 13 5 2; bones 6 7; bones -7 6' },
      B: { name: 'Mordgang', foot: box(9, 8), floor: { base: G.stone, rim: G.dirt, built: true }, props: 'row chain_pillar -7.6 -6.6 7.6 -6.6 3; row skull_pile -7.6 0 -7.6 4 2; rubble 7 4; bones 3 5; torch -3.6 -7.2' },
      C: { name: 'Waffenhof der Torwache', foot: box(13, 11), floor: { base: G.stone, rim: G.moss, built: true, plaza: [5, G.dirt] }, props: '!tower_ruin -9 -9.4 30 1.1; row weapon_rack -3 -9.6 5 -9.6 3; brazier 9 -9; row statue 11.4 -5 11.4 4 2 -90 1.1; row barrel -11.6 0 -11.6 5 3; table 8.6 8 -160; log -7 8.6 15' },
      E: { name: 'Hof des Außentors', foot: box(18, 16, 5), floor: { base: G.stone, rim: G.dirt, built: true, depth: 4, plaza: [8, G.tile] }, props: '!gatehouse -18.4 0 90 1.3; !tower_ruin -14 -13.4 30 1.3; row banner -9 -14.6 -5 -14.6 2 0 1.3; row banner 7 -14.6 11 -14.6 2 0 1.3; row chain_pillar -15 -6.4 -15 6.4 2 90 1.2; row weapon_rack 16.4 -8 16.4 -1 3 -90; row crate -15 8 -12 11.6 3 45; brazier 13 -12; cart 14 8 -50; sacks 11.6 11.4' },
      F: { name: 'Schlafsaal der Torwache', foot: box(9, 8.5), floor: { base: G.wood, rim: G.stone, built: true }, props: 'row bunk -7.4 -4 -7.4 4 3 90; hearth 0 -7.4 0; table 5.6 -5 -30; weapon_rack 7.6 0 -90; candles 3.8 -6.6' },
    },
  },
  // Die alte Wasserleitung: hoch über dem Abgrund, Brunnenstuben auf den Pfeilern, das Pflaster ist noch nass
  q_valtheris_aqueduct: {
    way: 'gerade', half: 3.4, road: [G.shallow, G.stone], accent: 'statue',
    land: (d) => d.all(F.void).disc(10, 62, 22, F.cliff, 3).disc(92, 96, 17, F.cliff, 3).disc(138, 10, 17, F.cliff, 3).disc(170, 118, 24, F.cliff, 3).rect(0, 0, 176, 5, F.wall),
    side: (s, i, side, half) => { for (const z of [-1.55, 1.55]) s.put('bridge_rail', side * (half - 0.3), z, quarter); if (i % 4 === 1) s.put('statue', side * (half - 0.7), 0, side * quarter, { scale: 0.8 }); },
    rooms: {
      S: { name: 'Quellhaus am Hang', foot: round(10.5, 1), floor: { base: G.stone, rim: G.moss, depth: 3 }, props: '!house_ruin -5.6 -8.6 25 0.9; well 4.4 -7.6 0; fern -8.6 2; fern -7.4 6; lantern 7.6 -3' },
      A: { name: 'Erste Brunnenstube', foot: box(12, 11, 4), floor: { base: G.tile, rim: G.shallow, built: true, depth: 4 }, props: '!tower_ruin -7.6 -8.8 30; statue 0 -9.6 0 1.3; row pipes 4.6 -9.4 8.6 -8.4 2 0; row blocks -10.4 0 -10.4 5 2 90; row bridge_rail -7 10.2 7 10.2 4; barrel 10.4 -3; rubble 9 7' },
      B: { name: 'Pfeiler der Wasserspeier', foot: box(9.5, 9, 3, 0.6), floor: { base: G.stone, rim: G.shallow, depth: 3 }, props: 'row statue -6 -7.4 6 -7.4 3 0 1.2; well -7 1.6 90; urn 7.6 -2; rubble 6 6' },
      C: { name: 'Kreuzung der Rinnen', foot: cross(13, 8), floor: { base: G.tile, rim: G.moss, built: true, plaza: [5, G.shallow] }, props: 'row statue -6.4 -10 6.4 -10 2 0 1.3; row pillar -11.4 -5 -11.4 5 2 0 1.2; row pillar 11.4 -5 11.4 5 2 0 1.2; fern -5 11; urn 5.6 11; blocks 10.4 0 -90' },
      E: { name: 'Das große Wasserbecken', foot: round(13), floor: { base: G.stone, rim: G.shallow, built: true, depth: 5, plaza: [6, G.tile] }, props: '!statue_giant -8.4 -8.6 45 0.9; row statue -2 -11.4 5 -10.6 2 0 1.2; row pillar_broken 9.4 -7 11.6 -2 2 -60 1.2; row blocks -11.6 0 -11 5 2 80; pipes -10 8 120; row bridge_rail -4 12.2 5 12.2 3; crate 10.4 5' },
      F: { name: 'Werkzeugkammer im Pfeiler', foot: round(9, 0.8), floor: { base: G.stone, rim: G.dirt }, props: 'row blocks -6 -5.4 -2 -7.4 2 30; pipes 4 -6.4 -20; weapon_rack 7.4 -1 -80; barrel -7.4 1; crate -6.8 3.4 20' },
      G: { name: 'Hängender Garten der Wasserwärter', foot: round(9, 1), floor: { base: G.grass, rim: G.moss }, props: 'apple_tree -5.4 -5.6; row flower_bed 1 -7.4 5.4 -6 2 -20; garden_bench 7.4 -1 -80; fern -7.6 1; bush -6 5' },
    },
  },
  // Bunte, winzige Höfe: Schaukeln, Puppenhäuser, Wimpel; überall fehlt das Kinderlachen
  q_valtheris_toys: {
    way: 'pfad', half: 3.6, masonry: 2, road: [G.path, G.wood], accent: 'swing',
    land: (d) => d.all(F.ruin).ring(5).disc(66, 48, 11, F.forest, 1.5).rect(5, 98, 66, 135, F.water, 2).rect(108, 42, 123, 98, F.forest, 1),
    side: (s, i, side, half) => { stand(s, (['lantern', 'crate', 'flower_bed', 'barrel'] as const)[i % 4]!, side * (half - 0.7), 0, -side * quarter, { scale: 0.8 }); },
    rooms: {
      S: { name: 'Hof der Drechsler', foot: box(10, 10, 3), floor: { base: G.stone, rim: G.wood, built: true }, props: '!house_ruin -4 -11 0; woodpile 5.6 -8; row stump -8 -2 -8 2 2; table 8.4 -2 -90; bush -7.6 7' },
      A: { name: 'Werkstatt der Puppenmacher', foot: box(12, 11, 3), floor: { base: G.wood, rim: G.stone, built: true, depth: 3 }, props: 'row !archive_shelf -8 -9.8 2 -9.8 5; farmhouse 7.8 -7.6 -20 0.45; row statue -10.6 -5 -10.6 1 4 90 0.5; table -9.4 5 90; loom 10.4 0 -80; candles 4.4 -9' },
      B: { name: 'Karussellplatz', foot: round(11), floor: { base: G.tile, rim: G.grass, built: true, plaza: [4, G.wood] }, props: 'swing -5.4 -7.6 20; swing 2 -9 0; row bush -9.8 -1 -9 5 3; garden_bench 8.4 -4 -60; lantern 7.6 6' },
      C: { name: 'Gasse unter dem Maibaum', foot: box(12, 12, 4), floor: { base: G.stone, rim: G.dirt, built: true }, props: '!house_ruin -8.4 -11.6 10; !house_ruin -0.6 -12.8 0 0.95; row boat 6 -9.6 10 -8.4 2 70 0.5; row table 10.6 -3 10.6 3 2 -90; bath_tub:3 -10.6 0 90; flower_bed -10.4 5 90; crate -7 10' },
      D: { name: 'Hof der Schaukelpferde', foot: round(11.5, 0.6), floor: { base: G.grass, rim: G.dirt }, props: 'row fence -8.6 -5.6 -3.4 -9.6 2 40; swing 3 -9 -10; haystack 8.6 -5; stump -10 1; log -8.4 5 70 0.8; sacks 9.6 1' },
      E: { name: 'Lager des Spielzeugkönigs', foot: box(15, 14, 5), floor: { base: G.wood, rim: G.tile, built: true, depth: 4, plaza: [6, G.stone] }, props: '!statue_giant -10.6 -10.4 45 0.8; row farmhouse -3 -11.6 3.6 -11.6 2 0 0.55; row !archive_shelf 7.6 -12.8 12 -12.8 3; row cart -12.6 -4 -12.6 3 3 90 0.55; row crate 13 -8 13 0 4; row statue 12.8 4 11 9 3 -100 0.55; swing -10 9 130; row candles -6 -10 6.4 -9.4 2; bell_frame 9 -9.4 -40 0.7' },
    },
  },
  // Strenge Achse: Freitreppe, Wartesaal, Sitzungssaal, großer Saal; am Ende seitlich hinaus durch den Zeugengang
  q_valtheris_court: {
    way: 'gerade', half: 4, road: [G.tile, G.stone], accent: 'statue',
    land: (d) => d.all(F.wall).rect(5, 132, 131, 165, F.ruin).rect(98, 132, 131, 165, F.void, 1.5).rect(88, 50, 131, 84, F.forest, 1).ring(5),
    side: (s, i, side, half) => { s.put((['pillar', 'candle_wall', 'pillar', 'banner'] as const)[i % 4]!, side * (half - 0.6), 0, -side * quarter); },
    rooms: {
      S: { name: 'Freitreppe des Gerichts', foot: box(11, 10, 3), floor: { base: G.stone, rim: G.moss, built: true }, props: 'row statue -9 -7 9 -7 2 0 1.3; row brazier -5.4 -8.4 5.4 -8.4 2; !house_ruin -12 2 90; cart 8 4 -40; urn -8 7' },
      A: { name: 'Wartesaal der Angeklagten', foot: box(14, 11), floor: { base: G.tile, rim: G.stone, built: true, depth: 2 }, props: 'row garden_bench -10 -9.4 10 -9.4 4 0; row pillar -11 -6 -11 6 3 0 1.2; row garden_bench -12.6 -3 -12.6 3 2 90; row candle_wall -6 -10.4 6 -10.4 2; lectern 11.6 -4 -90; row book_pile 12 -1 12 1.4 2; bones 9 8' },
      B: { name: 'Kammer der Beweisstücke', foot: box(11, 10), floor: { base: G.wood, rim: G.stone, built: true }, props: 'row !archive_shelf -7 -9 7 -9 8; row crate -9.6 -5 -9.6 2 4; weapon_rack 9.6 -3 -90; skull_pile 8 -7; bath_tub:0 -8.4 7 90 0.8; candles 5 -7.4; cage 9 6 -60 0.8' },
      C: { name: 'Kleiner Sitzungssaal', foot: box(14, 13, 3), floor: { base: G.wood, rim: G.tile, built: true, depth: 3, plaza: [6, G.stone] }, props: '!statue_giant 7.6 -12 -10 0.8; long_table -7 -10.4 0; candles -4 -11.4; row !bookshelf -13 -7 -13 -1 4 90; row cage 11.6 -5 11.6 3 3 -90; row garden_bench -11 9 -4 11 2 160; chain_pillar 12 8; candles 3 -11.6' },
      E: { name: 'Der große Saal', foot: niches(17, 8), floor: { base: G.tile, rim: G.stone, built: true, depth: 3, plaza: [7, G.wood] }, props: '!statue_giant 0 -17.6 0 1; row !banner -5.6 -16 5.6 -16 2 0 1.5; row brazier -4.6 -12.6 4.6 -12.6 2; row pillar -11 -11 11 -11 2 0 1.4; row pillar -11 11 11 11 2 0 1.4; row !bookshelf -18 -3.4 -18 3.4 4 90; row archive_shelf 17.4 -5.6 16 -7 2 -60; row garden_bench -7 10 7 10 3 180' },
      F: { name: 'Hof hinter dem Zeugengang', foot: box(11, 11, 4), floor: { base: G.stone, rim: G.moss, built: true }, props: '!gatehouse 1 -12.4 0; row statue -8.8 -6 -8.8 -2 2 90; bush 8.6 -6; bush 9 -3; well 7.4 5 0; lantern -8 7' },
      G: { name: 'Zimmer des Anwalts', foot: box(9, 9), floor: { base: G.wood, rim: G.stone, built: true }, props: 'row !bookshelf -5 -8 4 -8 5; drafting_table 6 -5 -40; book_pile -7.4 -3; book_pile -7.4 0 30; bunk -7 5 90; candles 6.8 -2' },
    },
  },
  // Vom kühlen Vorraum in immer wärmere Becken: helle Fliesen, Rinnen, Säulen, zuletzt der Hof mit den Wäscheleinen
  q_valtheris_soap: {
    way: 'gerade', half: 3.8, road: [G.tile, G.shallow], accent: 'statue',
    land: (d) => d.all(F.wall).rect(0, 0, 40, 60, F.ruin).rect(40, 44, 98, 62, F.water, 0.6).rect(6, 104, 100, 118, F.forest, 1.5).ring(5),
    side: (s, i, side, half) => { stand(s, (['pillar', 'candle_wall', 'urn', 'statue'] as const)[i % 4]!, side * (half - 0.6), 0, -side * quarter, { scale: 0.9 }); },
    rooms: {
      S: { name: 'Vorhof des Badehauses', foot: box(10, 10, 3), floor: { base: G.stone, rim: G.moss, built: true }, props: '!gatehouse -3 -11.6 0; row statue -8.4 -4 -8.4 3 2 90 1.1; bush 6 -7.4; garden_bench 8.4 -1 -90; lantern 7 6; urn -6 7.6' },
      A: { name: 'Die Dampfkammer', foot: round(14), floor: { base: G.tile, rim: G.stone, built: true, depth: 3, plaza: [6, G.shallow] }, props: '!statue_giant -9.6 -8.6 45 0.75; row bath_stove -4 -11.6 4 -11.6 2 0 1.2; row pillar 9 -8.6 12 -3 2 -60 1.2; row garden_bench -12.4 0 -11.6 5 2 90; barrel 10.6 5; candles -1 -12' },
      B: { name: 'Halle der Wannen', foot: box(12, 10, 2), floor: { base: G.tile, rim: G.shallow, built: true, depth: 2 }, props: 'row bath_tub:0 -8 -7.4 8 -7.4 4 0 1.1; row cloth_line -9.8 0 -9.8 5 2 90; pipes 10 -3 -90; urn 9.6 5; candles 0 -9' },
      C: { name: 'Das Seifenlager', foot: box(13, 13, 4), floor: { base: G.wood, rim: G.tile, built: true, depth: 3 }, props: 'row !archive_shelf -7 -12 7 -12 7; row bath_tub:2 -11.4 -4 -11.4 2 2 90; row barrel 11.6 -6 11.6 -1 3; table 9 7 -40; sacks -9 8; candles 8.4 -10' },
      D: { name: 'Umkleide der Königin', foot: round(9), floor: { base: G.wood, rim: G.tile, built: true }, props: 'row blind_mirror -5 -6 3 -7 3 0 0.9; bath_tub:2 5.6 -2 -60; candles 6.6 2; garden_bench -7 1 80' },
      E: { name: 'Das große Warmbad', foot: niches(15, 7), floor: { base: G.stone, rim: G.tile, built: true, depth: 4, plaza: [7, G.shallow] }, props: '!statue_giant 0 -14.6 0 0.9; row pillar -9.6 -9.6 9.6 -9.6 2 0 1.4; row pillar -9.6 9.6 9.6 9.6 2 0 1.4; row urn -14 -3 -14 3 3; row garden_bench 14.4 -3 14.4 3 2 -90; row candles -4 -12 4 -12 2; pipes 5.6 -12.6 0' },
      F: { name: 'Hof der Wäscherinnen', foot: box(14, 12, 4), floor: { base: G.stone, rim: G.moss, built: true, depth: 3 }, props: '!house_ruin -8 -12.6 0; row cloth_line 0 -9.6 9 -9.6 3 0 1.1; row bath_tub:0 -12 -3 -12 3 3 90; well 10.6 -4 0; bush 11 5; crate -9 8; cart 7 9 -30' },
    },
  },
};
