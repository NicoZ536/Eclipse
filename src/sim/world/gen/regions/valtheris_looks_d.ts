/** Valtheris, freie Aufträge, dritter Teil: Theater, Druckerviertel, Weinkeller, Torzwinger, Aquädukt, Spielzeugmacher, Gericht, Badehaus. Aufbau der Räume wie in valtheris_looks_b. */
import { GROUND as G, SOLID as F } from '../canvas';
import { box, cross, niches, round, stand, type Look } from './valtheris_draw';
import { at, facing, plus } from './valtheris_plan';

const quarter = Math.PI / 2;
export const LOOKS_D: Record<string, Look> = {
  // Ein einziges großes Haus: Foyer, dann im Bogen durch Logengang und Kostüme hinter die Bühne und hinaus vor das Parkett
  q_valtheris_theatre: {
    way: 'pfad', half: 3.6, road: [G.wood, G.tile], accent: 'statue',
    land: (d) => d.all(F.wall).rect(0, 100, 36, 146, F.ruin).rect(0, 100, 5, 146, F.wall).disc(62, 84, 15, F.void, 1).rect(92, 5, 131, 34, F.ruin),
    side: (s, i, side, half) => { stand(s, (['candle_wall', 'pillar', 'banner', 'statue'] as const)[i % 4]!, side * (half - 0.6), 0, -side * quarter, { scale: 0.95 }); },
    worldProps: '^sun_gate 42 124 90 1.2; ^arch 88 114 60 1.1; ^arch 111 82 0 1.1; ^sun_gate 88 48 -65 1.3',
    rooms: {
      S: { name: 'Vorplatz des Theaters', foot: facing(10, 10, 8), floor: { base: G.stone, rim: G.moss }, plan: 'rect wood 6 0 5 3; disc tile 0 0 4.6', props: '*house_ruin -6.5 -6.5 45 0.95; row statue 1.4 -8.4 6 -8.4 2 0 1.1; brazier -7.8 2; row banner -8.8 4.6 -8.8 7 1 90 1.3; cart 5.6 5.6 -30 0.9; bush -4.6 7.4; lantern 3.6 -7; easel 7 -5 -40' },
      // Freitreppe, roter Teppich ohne Rot, und an der Garderobe hängt noch ein Mantel
      A: { name: 'Foyer', foot: facing(14, 12, 7.6), floor: { base: G.tile, rim: G.tile }, mark: [6, -6.6], plan: 'line wood 2.4 -14 0 0 0 0 12; line wood 2 0 0 -5 -5; ring stone 0 0 0 3', props: '*stairs -5.6 -5.6 45 1.2; row candle_wall -9.8 -1 -1 -9.8 2 45; row pillar -5.4 5.4 5.4 5.4 2 0 1.4; row garden_bench -12.4 3 -12.4 7 2 90; long_table 10.6 -3.4 -90; row pelt_rack 3 -10.8 10 -10.8 2; statue_giant 11 8 -135 0.6; row candles 9 -0.4 11.6 1 2; urn -8 9.6; row banner -11 9.8 -6 10.6 1 160' },
      B: { name: 'Logengang', foot: box(9, 11, 3), floor: { base: G.wood, rim: G.wood }, plan: 'rect tile 0 0 3 11', props: '*banner -6 -6 45 1.7; row garden_bench -7.4 -2.4 -7.4 7 4 90; row !banner 0 -10 6 -10 2 0 1.3; candle_wall 7.8 -6 -90; candle_wall 7.8 4 -90; row garden_bench 6.4 -3.4 6.4 1.4 2 -90; urn 6 8; pillar -4.6 5 0 1.1; pillar 4.8 6 0 0.9' },
      // Zwischen Spiegeln und Kleiderständern: Man sieht sich dreimal und erschrickt
      C: { name: 'Kostümkammer', foot: facing(13, 11, 7), floor: { base: G.wood, rim: G.wood }, mark: [4.6, -6.6], plan: 'disc tile 0 0 4.4', props: '*blind_mirror -5 -5 45 1.6; row blind_mirror -8.4 -0.6 -10.6 3 2 70 1.1; row cloth_line 2 -9.8 10 -9.8 2; row cloth_line 9 -6 9 -1.6 1 90; row pelt_rack -9 6 -5.4 8 2 140; loom 6.6 5.4 -130; table 9.6 3 -90; row crate 11.8 -8 11.8 -5 2; candles -3 -7; fur_rug -5 -1 45; statue 3 9.4 180 0.7; ~laundry 1 -8.6 0' },
      // Der Vorhang ist offen, die Rampenlichter brennen, das Parkett ist leer
      E: { name: 'Die große Bühne', foot: plus(facing(16, 16, 10.4), at(round(12), 5, 5)), floor: { base: G.tile, rim: G.tile }, mark: [2, -8.6], plan: 'disc wood 0 0 10; ring tile 0 0 10 11.6; disc stone 0 0 3', props: '*sail_tent -8 -8 45 2; row banner -11.6 -3.6 -3.6 -11.6 2 45 2; row banner -15 2 -15 9 2 90 1.7; row banner 3 -15 10 -15 2 0 1.7; row chain_pillar 9 -11.6 12.4 -8 2 -45 1.2; row candles -7.8 6.4 6.4 -7.8 2 0; row candles 9.4 2 2 9.4 4; row garden_bench 13 4.6 11 8.6 2 -115; row garden_bench 8.6 11 4.6 13 2 -155; row garden_bench 15 8 12 12.4 2 -125; statue -9.6 6 120 0.8; crate -11 9 20; feast 9 -4.6 -50' },
      F: { name: 'Zimmer des Souffleurs', foot: facing(8.5, 8.5, 6.4), floor: { base: G.wood, rim: G.wood }, plan: 'disc tile 0 0 3', props: '*bookshelf -5 -5 45 1.1; row !bookshelf 1 -7.6 6 -7.6 3; lectern 5 -4 -40; book_pile 6.4 -1; bunk -6.8 3 90; candles 3.4 -5; statue 5.4 5 -140 0.5; fur_rug -3 2.6 90' },
    },
  },
  // Rauf, hinüber, runter, hinüber, rauf: Gassen in Zinnenform, über denen bedruckte Bögen trocknen
  q_valtheris_printers: {
    way: 'gerade', half: 3.4, road: [G.path, G.stone], accent: 'cloth_line',
    land: (d) => d.all(F.ruin).ring(5).rect(34, 48, 48, 104, F.water, 1).rect(80, 0, 128, 52, F.forest, 1.5).ring(5),
    side: (s, i, side, half) => { stand(s, (['cloth_line', 'barrel', 'crate'] as const)[i % 3]!, side * (half - 0.7), 0, i % 3 ? -side * quarter : quarter, { scale: 0.85 }); },
    worldProps: '~laundry 20 58 0; ~laundry 20 54 0; ~laundry 42 32 90; ~laundry 63 50 0; ~laundry 64 55 0; ~laundry 88 74 90; ^arch 128 59 -50 1.1',
    rooms: {
      S: { name: 'Hof der Zeitungsjungen', foot: facing(10, 10, 8), floor: { base: G.stone, rim: G.stone }, plan: 'rect path 0 -4 3 7', props: '*house_ruin -6.5 -6.5 45 0.95; cart 6.6 -5 -30 0.9; row book_pile -8.4 1 -8.4 4 2; row crate -4.6 7 -2 7.8 2; book_pile 5 5.6; lantern 7.6 3; row stump 4 7 6.4 7.6 2' },
      // Setzkästen im Kreis; in der Mitte liegt der halbfertige Leitartikel
      A: { name: 'Haus der Setzer', foot: facing(12, 12, 6.8), floor: { base: G.wood, rim: G.wood }, mark: [5, -6], plan: 'disc tile 0 0 4.4; rect stone -4 -4 2 4 45', props: '*archive_shelf -5.2 -5.2 45 1.2; row !archive_shelf 2 -11.2 10.6 -11.2 4; row !archive_shelf -11.2 2 -11.2 10.6 4 90; row drafting_table 8.6 -7.4 8.6 -2.6 2 -90; row drafting_table -7.4 5 -4 8 2 130; table 5.6 5.6 -45; candles 7 4.4; book_pile 9.6 1.4; book_pile -9 9.6; crate 3 9.4 10; candles -2 -7.8' },
      B: { name: 'Trockenboden', foot: box(11, 9, 2), floor: { base: G.wood, rim: G.wood }, plan: 'rect path 0 0 11 2.4', props: 'row cloth_line -7.4 -6.6 7.4 -6.6 3 0 1.2; row cloth_line -5.4 -4 5.4 -4 2 0 1.1; row cloth_line -6.6 5.8 -1 5.8 2 180 0.9; row crate 9.6 -4.6 9.6 -2.4 2; barrel -9.8 -3; barrel -9.8 4; lantern 8.6 5; woodpile 5 6.6 180' },
      C: { name: 'Tintenküche', foot: facing(13, 12, 7.4), floor: { base: G.stone, rim: G.stone }, mark: [5.8, -6.4], plan: 'disc corrupted -4 -4 4; disc dirt 0 0 4', props: '*charcoal_kiln -5.7 -5.7 45 1.3; row bath_tub:1 -9.6 -0.4 -9.6 5 2 90 1.2; row bath_tub:2 0.6 -10 3.4 -10 1 0 1.2; bath_tub:3 9.4 -3 -70 1.2; row barrel -11 8 -8 10 3; bellows -1.4 -8 -20; row cask 10 4 7 8 2 -130 0.7; sacks 11 -7.6; firewood -5.6 6 30; pipes 7 -10.4 0; urn 3 9' },
      // Die Presse schlägt noch, wenn man ihr zu nahe kommt
      D: { name: 'Halle der großen Presse', foot: facing(14, 13, 8), floor: { base: G.wood, rim: G.wood }, mark: [6, -7], plan: 'disc stone 0 0 5.4; rect tile -5 -5 3.4 5 45', props: '*drop_hammer -6 -6 45 1.6; row gearwork -10.8 -0.4 -10.8 5 1 90 1.2; row chain_pillar -9.4 -1.4 -1.4 -9.4 2 45; row !bookshelf 3.4 -12.4 12.4 -12.4 5; row cloth_line 9.6 -5.6 9.6 3 2 90; row book_pile -9.6 7 -5 10 3; lectern 5.4 5.4 -130; candles 7 6.4; crate -5.6 5.6 20; crate -4.6 7 50; table 4 9.4 180; barrel 12.6 7' },
      E: { name: 'Papiertor', foot: facing(11, 10, 7.4), floor: { base: G.stone, rim: G.moss }, plan: 'line path 2 0 0 -5 -5', props: '*gatehouse -6 -6 45 0.9; row log -9 2 -7.6 5 2 70 1; row banner -8.8 -1 -0.6 -8.6 2 45 1.2; sacks 8 -4; row book_pile 5.4 -6.6 8 -7 2; cart 5.6 5.6 -40 0.9; lantern 9 1' },
    },
  },
  // Rebhang unter der Mauer, dann hinunter in die langen Hallen mit den Fässern
  q_valtheris_wine: {
    way: 'pfad', half: 4, masonry: 2, road: [G.dirt, G.stone], accent: 'barrel', via: { 'C-E': [[128, 62], [128, 78]] },
    land: (d) => d.all(F.forest).rect(0, 0, 152, 7, F.wall).rect(102, 28, 152, 136, F.wall).rect(56, 88, 152, 136, F.wall).disc(28, 84, 24, F.water, 2).ring(5),
    side: (s, i, side, half) => { const q = s.w(side * (half + 1.6), 0), hall = s.c.fill[s.c.idx(q.x, q.z)] === F.wall; if (hall) stand(s, i % 3 ? 'barrel' : 'torch', side * (half - 0.7), 0, -side * quarter); else s.put(i % 2 ? 'bush' : 'fence', side * (half - 0.5), 0, quarter, { scale: 0.85 }); },
    worldProps: '^sun_gate 42 28 65 1.2; ^sun_gate 77 27 100 1.2; ^arch 128 66 0 1.2; ^arch 101 105 70 1.2; cask 76 20 0 0.7',
    rooms: {
      S: { name: 'Oberer Rebhang', foot: round(11, 1.2), floor: { base: G.grass, rim: G.moss }, plan: 'rect field -4 -6 6 2.4 30; disc path 2 2 4', props: '*apple_tree -6.4 -6.4 0 1.2; row bush -2 -8.6 4 -8.8 4; row fence -0.6 -7 5 -7.2 2; row bush -9 0 -8 5 3; haystack 7.4 -5; row sacks 5.6 5.4 3.4 7 2 -40; cart -5 7.4 110 0.9; lantern 8.4 1' },
      // Hier wurde gekeltert, der Boden ist noch purpurn
      A: { name: 'Kelterhof', foot: facing(13, 12, 7.6, 0.6), floor: { base: G.stone, rim: G.dirt }, mark: [5.6, -6.6], plan: 'disc corrupted 7 6 4; disc dirt 0 0 5; rect wood -5 -5 3 5 45', props: '*millstone -5.7 -5.7 45 1.3; row bath_tub:2 -9.8 0.6 -9.8 4.6 2 90 1.3; row bath_tub:2 6 5 8.6 3 1 -130 1.3; cask 9.6 -4 -70 1; cask 1 -9.8 10 0.9; row barrel 11.6 1 11.6 3.4 3; row sacks -8 7.4 -5 9.6 2 140; long_table 4.6 9.4 170; row haystack 9 -9.6 9 -9.6 1; lantern -1.6 -8.4' },
      B: { name: 'Terrasse der Winzer', foot: round(11.5, 1), floor: { base: G.grass, rim: G.moss }, plan: 'disc stone 0 0 5; line field 1.8 -10 -3 -3 -10', props: '*apple_tree -5.6 -5.6 0 1.3; row bush -9.6 -0.6 -7 5 4; row bush 0 -9.6 6 -8 4; long_table 5.6 -4.6 -50; garden_bench 7.6 -2.6 -60; row stump 3.4 -6 4.6 -7 1; ~lamp_line 5 -6.4 -45; row fence -5.6 8 1 9.4 2 160; barrel 8.6 2; lantern 5 6.4' },
      C: { name: 'Einfahrt des Weinkellers', foot: facing(12, 13, 7.8), floor: { base: G.stone, rim: G.stone }, mark: [5.4, -7], plan: 'line tile 2.4 0 0 -6 -6; rect path 0 6 4 7', props: '*gatehouse -6.1 -6.1 45 0.95; row cask 7.6 -11 11 -8.6 2 -30 0.9; row torch -8.6 -1.4 -1.4 -8.6 2 45; row !statue -11 2 -11 9 2 90 1.1; row barrel 10.8 -4 10.8 -1.4 3; row barrel 9.8 -3.2 9.8 -2 1; cart 7.4 5.6 -50 0.9; row crate -6.4 6 -4.6 8 2 40; urn 5 9.6' },
      // Fassgasse neben Fassgasse, dazwischen ist gerade Platz für zwei
      E: { name: 'Halle der hundert Fässer', foot: facing(15, 16, 8.4), floor: { base: G.stone, rim: G.stone }, mark: [2, -8], plan: 'rect wood -11 6 3.4 9; rect wood 9 -10 5 5; disc tile 0 0 5; disc corrupted 7 8 3', props: '*cask -6.3 -6.3 45 1.5; row cask 5.4 -14 12.4 -14 2 0 1.2; row cask -13 3 -13 12 3 90 1.2; row cask -8.4 6 -8.4 11.4 2 90 1; row cask 8.4 -8.6 12 -8.6 1 0 1; row pillar -6.6 -1.6 -1.6 -6.6 2 0 0.9; row pillar 6.6 -3 6.6 8 2 0 1.4; row barrel 13.4 -6 13.4 5 6 0 1.2; row candles 4 -11 10.6 -5.4 2; long_table 8 11.6 170; row barrel -3 13.6 2 14.4 4; torch -10 -2.6' },
      F: { name: 'Gewölbe des Riesenfasses', foot: facing(12, 11, 8), floor: { base: G.stone, rim: G.stone }, plan: 'disc wood 0 0 5; disc corrupted -5 -5 3.4', props: '*cask -6 -6 45 2; row torch -9 -0.8 -0.8 -9 2 45 1.1; row barrel -10.4 2.6 -10 6 3 90 1.2; stairs 6.6 -7.4 -20 0.9; row chain_pillar 10 0 7 6.6 2 -110; sacks -6.4 7.4; crate 4.4 7.6; long_table 1 9 180' },
      G: { name: 'Hütte des Kellermeisters', foot: round(9, 0.8), floor: { base: G.wood, rim: G.dirt }, plan: 'disc tile 0 0 3', props: '*smoke_hut -5 -5 45 1.1; row barrel 0 -7 3 -7 3; cask 5.4 -4.6 -45 0.7; bunk -7 1.4 85; table 5.8 1 -90; candles 5 3; urn -4 5.6; fur_rug -2.4 4 20' },
    },
  },
  // Langer Graben zwischen zwei Stadtmauern, am Ende der Torhof mit dem Doppelturm
  q_valtheris_gate: {
    way: 'gerade', half: 4.4, road: [G.dirt, G.stone], accent: 'banner_torn',
    land: (d) => d.all(F.wall).rect(6, 50, 116, 104, F.ruin).rect(84, 58, 112, 110, F.void, 1.5),
    side: (s, i, side, half) => { s.put((['torch', 'prop_beam', 'weapon_rack', 'barrel'] as const)[i % 4]!, side * (half - 0.6), 0, -side * quarter, { scale: 0.9 }); },
    worldProps: '^toll_bar 38 27 80 1.4; ^arch 83 28 100 1.4; ^toll_bar 117 29 85 1.4; ^arch 139 48 5 1.4',
    rooms: {
      S: { name: 'Stiege zum Zwinger', foot: facing(10, 10, 8), floor: { base: G.stone, rim: G.stone }, plan: 'rect dirt 0 0 10 3', props: '*stairs -6.2 -6.2 45 1.1; torch -1.6 -8; torch -8 -1.6; weapon_rack 4.6 -8.6; row barrel -8.6 3 -8.6 6 3; row crate 6 5.4 7.6 6.6 2; banner 8.6 -7 -40 1.2' },
      // Zwei Gitter, dazwischen Dreck: Wer hier stand, kam nicht zurück und nicht weiter
      A: { name: 'Graben am inneren Gitter', foot: box(15, 10, 2), floor: { base: G.dirt, rim: G.stone, depth: 2 }, mark: [5, -6], plan: 'rect stone 0 -7 15 2.4; disc shallow -8 5 3; disc ash 7 5 3', props: '*tower_ruin -7.6 -8.6 25 1; *tower_ruin 11.6 -9.8 -10 0.9; row banner_torn -2.6 -8.8 1 -8.8 2 0 1.4; row prop_beam -11.6 -2.6 -11.6 3 2 90 1.1; row chain_pillar 12.6 -3.4 12.6 4 2 -90 1.1; row skull_pile 5.6 5.6 8 7 2; row crate -5.4 -3.6 -5.4 -3.6 1; log -4 7.6 170; bones 2 6.6; weapon_rack 8 -7.8' },
      B: { name: 'Mordgang', foot: box(10, 7), floor: { base: G.stone, rim: G.stone }, plan: 'rect dirt 0 0 10 2; disc ash 0 0 3', props: 'row chain_pillar -8 -5.6 8 -5.6 3 0 1.1; row brazier -4 -5.6 4 -5.6 2; row skull_pile -7 4.8 -4.6 5.4 2; rubble 6 4.4; bones 3 4.6; row torch 0 -6.4 0 -6.4 1' },
      C: { name: 'Waffenhof der Torwache', foot: facing(13, 11, 7.4), floor: { base: G.stone, rim: G.stone }, mark: [5.4, -6.6], plan: 'disc dirt 0 0 5; rect wood 9 0 3 8', props: '*tower_ruin -5.8 -5.8 45 1; row weapon_rack 1 -9.8 7 -9.8 3; row statue 11.4 -6 11.4 4 3 -90 1.1; row weapon_rack -11.4 0 -11.4 4 2 90; anvil -5 5 50; brazier -7 3.4; row stump 5 5.6 8 5.6 2; row barrel -8 9 -5.4 9.6 3; table 8.4 8 -160; millstone 8.8 -4.6 -60 0.8' },
      // Vor dem Außentor staut sich alles: Karren, Bündel, Fackeln, und dahinter der freie Himmel
      E: { name: 'Hof des Außentors', foot: facing(18, 16, 10), floor: { base: G.stone, rim: G.stone }, plan: 'line tile 4 0 0 -8 -8; disc tile 0 0 8; ring dirt 0 0 9 12', props: '*gatehouse -7.6 -7.6 45 1.3; *tower_ruin -18.4 4 90 1.2; *tower_ruin 4.6 -16.6 0 1.2; row banner -11.6 -2.4 -2.4 -11.6 2 45 1.6; row brazier -8.8 0.4 0.4 -8.8 2 0 1.3; row chain_pillar -15 9 -11 13 2 60 1.2; row weapon_rack 16 -8 16 -2 2 -90; row crate -10 5 -8.4 7.4 2 60; cart 10 -9.4 -30; cart 13 4 -60; cart -5 12.4 150; row sacks 8.4 7.6 6 10 3 -40; row log 11 -4 12 0 1 90 0.8; child_bed 9.6 11 -120; lantern -7.4 9.6; lantern 9 -5' },
      F: { name: 'Schlafsaal der Torwache', foot: facing(9, 8.5, 6.4), floor: { base: G.wood, rim: G.wood }, plan: 'disc tile 0 0 3', props: '*hearth -4.9 -4.9 45 1.1; row bunk -7.6 1 -7.6 5.6 2 90; row bunk 2 -7.6 6 -7.6 2 0; table 6 -2.4 -80; garden_bench 7.6 -2.4 -90; weapon_rack 6 5 -140; candles 5.4 -4; fur_rug -2.6 -2.6 45' },
    },
  },
  // Die alte Wasserleitung: hoch über dem Abgrund, Brunnenstuben auf den Pfeilern, das Pflaster ist noch nass
  q_valtheris_aqueduct: {
    way: 'gerade', half: 3.2, road: [G.shallow, G.stone], accent: 'statue',
    land: (d) => d.all(F.void).disc(10, 62, 22, F.cliff, 3).disc(92, 96, 17, F.cliff, 3).disc(138, 10, 17, F.cliff, 3).disc(170, 118, 24, F.cliff, 3).rect(0, 0, 176, 5, F.wall),
    side: (s, i, side, half) => { for (const z of [-1.55, 1.55]) s.put('bridge_rail', side * (half - 0.3), z, quarter); if (i % 4 === 1) s.put('statue', side * (half - 0.7), 0, side * quarter, { scale: 0.8 }); },
    worldProps: '^arch 38 56 90 1.2; ^arch 79 48 105 1.2; ^arch 115 52 65 1.2; ^arch 146 83 25 1.2',
    rooms: {
      S: { name: 'Quellhaus am Hang', foot: round(10.5, 1), floor: { base: G.stone, rim: G.moss, depth: 3 }, plan: 'disc shallow 5 -5 2.4; line shallow 1.4 5 -5 10 0', props: '*house_ruin -6.5 -6.5 45 0.9; well 5.4 -5.6 0 0.9; fern -8.4 1.6; row reeds 7 -7.4 8.6 -4 2; tree_dead -6 6.4; garden_bench 1 -8.4 0; lantern 6.6 4.6; bush -2.6 8.4' },
      // Aus dem Maul des Löwen läuft es noch
      A: { name: 'Erste Brunnenstube', foot: facing(12, 11, 7.4), floor: { base: G.stone, rim: G.stone }, mark: [5, -6.6], plan: 'disc shallow -4 -4 4; line shallow 1.6 -4 -4 0 0 12 0; disc tile 6 6 4', props: '*statue_giant -5.8 -5.8 45 0.9; row pipes -9.4 0 -9.4 5 1 90 1.1; row pipes 1.6 -9.8 6 -9.8 1 0 1.1; row pillar 9.6 -8 9.6 -4 2 0 1.1; row bridge_rail -8 10.2 8 10.2 4 180; row blocks -6.6 6 -5.6 8.6 2 40; pillar_broken 5.6 5.4 40; fern -2 -8.6; barrel 10.6 3; urn -7.4 -1.6' },
      B: { name: 'Pfeiler der Wasserspeier', foot: box(10, 8, 3, 0.4), floor: { base: G.stone, rim: G.stone }, plan: 'rect shallow 0 -4.6 10 1.6; disc tile 0 0 3', props: 'row statue -7 -5.6 7 -5.6 3 0 1.3; row bridge_rail -7 7.2 7 7.2 4 180; row urn -8.6 2 -8.6 4.6 2; rubble 6.6 4.6; fern 5 -4; pillar_broken -5 5 120' },
      C: { name: 'Kreuzung der Rinnen', foot: cross(13, 8), floor: { base: G.stone, rim: G.stone }, mark: [0, -8.6], plan: 'rect shallow 0 0 13 1.8; rect shallow 0 0 1.8 13; disc shallow 0 0 4; disc tile 0 0 2', props: 'row pillar -5.6 -5.6 5.6 -5.6 2 0 1.4; row pillar -5.6 5.6 5.6 5.6 2 0 1.3; row statue -11.4 -5.6 -11.4 5.6 2 90 1.2; row statue 11.4 -5.6 11.4 5.6 2 -90 1.2; row pipes -5.6 -11.6 5.6 -11.6 2; fern -5 10.6; row urn 5.4 9 5.4 11.4 2; blocks -9 -5.8 0' },
      // Alles Wasser der Stadt sammelt sich hier
      E: { name: 'Das große Wasserbecken', foot: facing(13, 13, 8.2), floor: { base: G.stone, rim: G.stone }, mark: [2, -7.8], plan: 'ring shallow 0 0 5.6 9.6; disc tile 0 0 5; line tile 1.8 0 0 -7 -7', props: '*statue_giant -6.2 -6.2 45 1; row statue -10 0 0 -10 2 45 1.2; row statue -11.4 5 -9 9.6 2 80 1.1; row pillar 8 -10.6 11.4 -7 2 0 1.2; row blocks 10.8 0 9.6 5 2 -100; row reeds -7 6 -4 8 3; row bridge_rail -4 12.2 8 12.2 4 180; pipes 11 9 -120; crate 5.4 8.6' },
      F: { name: 'Werkzeugkammer im Pfeiler', foot: round(9, 0.6), floor: { base: G.wood, rim: G.stone }, plan: 'disc stone 0 0 3.4', props: '*gearwork -5.4 -5.4 45 0.9; row blocks 0 -7.4 3 -7 1; row pipes 5.6 -5.4 5.6 -5.4 1 -45; weapon_rack 7.4 0 -90; barrel -7.4 1; row crate -6.8 3.4 -5 5.6 2 40; table 4.6 5 -140; candles 3 6.6' },
      G: { name: 'Hängender Garten der Wasserwärter', foot: round(9, 0.8), floor: { base: G.grass, rim: G.moss }, plan: 'disc shallow 4 4 2.4', props: '*apple_tree -5 -5 0 1.3; row flower_bed 0.6 -7.4 5 -6 2 -15; row flower_bed -7.6 1 -6.6 5 2 80; garden_bench 7 -2 -75; beehive 6.4 -4.6; swing -2.6 -7.8 0 0.9; row reeds 3 6 6 4 2' },
    },
  },
  // Bunte, winzige Höfe: Schaukeln, Puppenhäuser, Wimpel; überall fehlt das Kinderlachen
  q_valtheris_toys: {
    way: 'pfad', half: 3.6, masonry: 2, road: [G.path, G.wood], accent: 'swing',
    land: (d) => d.all(F.ruin).ring(5).disc(66, 48, 11, F.forest, 1.5).rect(5, 98, 66, 135, F.water, 2).rect(108, 42, 123, 98, F.forest, 1),
    side: (s, i, side, half) => { stand(s, (['lantern', 'crate', 'flower_bed', 'barrel'] as const)[i % 4]!, side * (half - 0.7), 0, -side * quarter, { scale: 0.8 }); },
    worldProps: '~bunting 86 23 90; ~bunting 46 30 60; ~bunting 35 57 20; ~bunting 66 74 95; ~bunting 90 93 5; ^sun_gate 85 22 90 1.1; ^sun_gate 91 97 5 1.1',
    rooms: {
      S: { name: 'Hof der Drechsler', foot: facing(10, 10, 8), floor: { base: G.stone, rim: G.stone }, plan: 'disc wood 0 0 5', props: '*house_ruin -6.4 -6.4 45 0.9; woodpile 2 -8.4; woodpile -8.4 2 90; row stump 6.6 -5.4 8 -3 2; millstone 6 5.6 -130 0.7; table -5.4 6 130; row log -2 7.6 1 8 1 10 0.8; ~bunting 4 -8.8 0; blocks 8 1 -90' },
      // Hunderte Puppen, alle blicken zur Tür
      A: { name: 'Werkstatt der Puppenmacher', foot: facing(12, 11, 6.8), floor: { base: G.wood, rim: G.wood }, mark: [4.8, -6.4], plan: 'disc tile 0 0 4.4; rect grass 7 7 4 3', props: '*farmhouse -5.4 -5.4 45 0.6; row !archive_shelf 2 -10.2 9.4 -10.2 3; row statue -10.8 -0.6 -10.8 7 5 90 0.5; row statue -9 2 -9 6 3 90 0.45; loom 8.8 -5 -60; table 9.4 -1 -90; row statue 5 6 9 6 3 180 0.5; swing -4 8.4 160 0.8; candles -1.6 -8; crate 10.6 2.6; sacks 8 9' },
      B: { name: 'Karussellplatz', foot: round(11), core: 2.6, floor: { base: G.stone, rim: G.stone }, plan: 'disc wood 0 0 4; ring grass 0 0 7 10', props: 'pillar 0 0 0 1.1; row cart -2 0 2 0 2 0 0.4; row swing -7.6 -4.4 -4.4 -7.6 2 45; row flower_bed -9.4 0 -8 5 2 75; row flower_bed 1 -9.4 6 -7.4 2 -20; garden_bench 7.8 -1 -80; ~bunting -4 -8.6 45; farmhouse 7.6 6.4 -130 0.4; hen -4.6 6; lantern 3 8.6' },
      C: { name: 'Gasse unter dem Maibaum', foot: facing(12, 12, 7.4), floor: { base: G.stone, rim: G.stone }, mark: [5.4, -6], plan: 'disc grass 0 0 4.4; rect wood -5 -5 3 4 45', props: '*mast -5.8 -5.8 45 1.3; ~bunting -5.6 -2 60; ~bunting -2 -5.6 30; row !house_ruin 6 -13 6 -13 1 0 0.95; row boat 8 -8 10.4 -5 2 60 0.5; row table 10.6 0 10.6 4 2 -90; row bath_tub:3 -10.4 1 -10.4 4.4 2 90; row flower_bed -9 8 -5 10 2 150; row stump 5 5.6 7 8 2; crate 3 9.6; farmhouse 9.4 9 -130 0.4' },
      D: { name: 'Hof der Schaukelpferde', foot: round(11.5, 0.6), floor: { base: G.grass, rim: G.moss }, plan: 'disc path 0 0 5; disc field -6 5 3', props: '*swing -5.2 -5.2 45 1.4; row fence -8.8 -1 -7.4 4 2 75; row fence 0 -9 5 -8 2 -10; haystack 7.6 -4.6 0 1.1; row cart -5.6 4.4 -4 7 2 30 0.4; row cart 5.4 5 7 2.6 2 220 0.4; hen -3 6.4; hen 3 7.4; sacks 9 0; log 1 9.4 5 0.8; ~bunting 2 -7.6 0' },
      // Ein Thron aus Kisten zwischen Puppenhäusern; die Glocke ruft zum Spielen
      E: { name: 'Lager des Spielzeugkönigs', foot: facing(15, 14, 9), floor: { base: G.wood, rim: G.wood }, mark: [1.4, -8], plan: 'disc tile 0 0 6; ring stone 0 0 3 4.4; line tile 2 0 0 -6 -6; disc grass 10 8 4', props: '*statue_giant -6.6 -6.6 45 0.85; row farmhouse -10.6 -1 -1 -10.6 2 45 0.6; row !archive_shelf 5 -13 12.4 -13 3; row !archive_shelf -14 5 -14 11 2 90; row cart -9.6 5 -7 8.6 3 60 0.5; row crate 9 -7.6 12 -4 3 -45 1.2; row statue 13 0 13 6 4 -90 0.55; row statue -4 12.6 2 12.6 4 180 0.55; swing 9.4 9 -130 1.2; bell_frame 7 -10 -30 0.7; row candles -4.6 -9 -9 -4.6 2; row farmhouse 5 10 5 10 1 180 0.4; ~bunting 5 -11.4 0; ~bunting -11.6 4 90' },
    },
  },
  // Strenge Achse: Freitreppe, Wartesaal, Sitzungssaal, großer Saal; am Ende seitlich hinaus durch den Zeugengang
  q_valtheris_court: {
    way: 'gerade', half: 4, road: [G.tile, G.stone], accent: 'statue',
    land: (d) => d.all(F.wall).rect(5, 132, 131, 165, F.ruin).rect(98, 132, 131, 165, F.void, 1.5).rect(88, 50, 131, 84, F.forest, 1).ring(5),
    side: (s, i, side, half) => { s.put((['pillar', 'candle_wall', 'pillar', 'banner'] as const)[i % 4]!, side * (half - 0.6), 0, -side * quarter); },
    worldProps: '^sun_gate 66 131 0 1.4; ^arch 45 102 65 1.2; ^arch 44 78 -40 1.2; ^sun_gate 62 46 0 1.4; ^arch 87 29 100 1.2',
    rooms: {
      S: { name: 'Freitreppe des Gerichts', foot: facing(11, 10, 8.2), floor: { base: G.stone, rim: G.moss }, plan: 'rect tile 0 -5 3.6 6', props: '*obelisk -6.4 -6.4 45 1.2; row statue 5.4 -8.4 9 -8.4 1 0 1.4; row brazier -4.6 -6.4 4.6 -6.4 2; row garden_bench -9.4 0 -9.4 4 2 90; cart 7 5.6 -40 0.9; statue 9.4 -2 -90 1.2; urn -5 7; bush 4 8' },
      // Bank hinter Bank, und an der Wand die Uhr, die nie weiterrückt
      A: { name: 'Wartesaal der Angeklagten', foot: facing(14, 11, 7), floor: { base: G.tile, rim: G.tile }, mark: [6, -6.4], plan: 'rect stone 0 0 3.4 11; rect wood -8 5 4 4; rect wood 9 4 4 5', props: '*gearwork -5.4 -5.4 45 1.1; row garden_bench -10.6 3 -5.4 3 2; row garden_bench -10.6 5.4 -5.4 5.4 2; row garden_bench -10.6 7.8 -5.4 7.8 2; row garden_bench 6 3 11.4 3 2; row garden_bench 6 5.4 11.4 5.4 2; row pillar -11 -1 11 -1 2 0 1.3; lectern 9.4 -5 -50; row book_pile 11.6 -6.4 11.6 -3.6 2; row candle_wall -8.6 -1.6 -1.6 -8.6 2 45; cage 11 -9 -40' },
      B: { name: 'Kammer der Beweisstücke', foot: facing(11, 10, 6.4), floor: { base: G.wood, rim: G.wood }, plan: 'disc tile 0 0 4', props: '*archive_shelf -5 -5 45 1.1; row !archive_shelf 1 -9.2 8.4 -9.2 3; row !archive_shelf -10.2 1 -10.2 7 3 90; row crate 5.4 4.6 7.8 3 2 20; weapon_rack 8.6 -4 -70; cage -5 6 140 0.9; bath_tub:0 9 0 90 0.8; anchor 4 7.6 -160 0.8; skull_pile 5 -6; candles 2.6 -6.4; book_pile -7.4 5' },
      C: { name: 'Kleiner Sitzungssaal', foot: facing(14, 13, 7.6), floor: { base: G.wood, rim: G.wood }, mark: [5.6, -7], plan: 'rect tile 0 0 4 13; disc stone 0 0 4', props: '*statue_giant -5.8 -5.8 45 0.85; long_table -7.4 -1.4 70; long_table -1.4 -8.2 20; row !bookshelf 7 -12 12.6 -12 3; row cage 11.8 -5 11.8 3 3 -90; row garden_bench -11 6 -6 6 2 180; row garden_bench -11 8.6 -6 8.6 2 180; row garden_bench 6 7 11 7 2 180; row candles -9 -3.4 -3.4 -9.4 2; row chain_pillar 7.6 -4.6 7.6 3.4 2 -90 0.9; book_pile -9.6 1.4' },
      // Der Richter sitzt so hoch, dass man ihm nur auf die Schuhe sieht
      E: { name: 'Der große Saal', foot: plus(facing(16, 15, 9.8), at(round(8), 0, 9)), floor: { base: G.tile, rim: G.tile }, mark: [2, -8.6], plan: 'disc wood 0 0 8; line tile 2.6 0 15 0 0 -7 -7; disc stone 0 0 3; rect wood -12 6 3.4 6; rect wood 11 -8 4 4', props: '*statue_giant -7.4 -7.4 45 1.2; row banner -11.6 -2.2 -2.2 -11.6 2 45 1.8; row brazier -8.6 0.2 0.2 -8.6 2 0 1.3; row !bookshelf 5 -14.2 13 -14.2 4; row !bookshelf -15.2 4 -15.2 12 4 90; row pillar -9 9 9 9 2 0 1.6; row pillar 9 -9 9 -9 1 0 1.6; row garden_bench -12 3.4 -12 10 3 90; row garden_bench 12 -4 12 6 4 -90; lectern 7.4 3 -110; cage 7 6.6 -130; row garden_bench -4.6 14 4.6 14 3 180; candles -7 6' },
      F: { name: 'Hof hinter dem Zeugengang', foot: facing(11, 11, 7.6), floor: { base: G.stone, rim: G.moss }, plan: 'disc grass 6 6 5; disc shallow 6 6 2', props: '*gatehouse -6 -6 45 0.9; row statue -9 0 -9 5 2 90; well 6.6 6.4 -45 0.9; row bush 2 9.6 -4 9.6 3; row bush 4 -9.4 9.4 -8 3; garden_bench 9.4 0 -90; lantern -2 -8' },
      G: { name: 'Zimmer des Anwalts', foot: facing(9, 9, 6.4), floor: { base: G.wood, rim: G.wood }, plan: 'disc tile 0 0 3', props: '*bookshelf -5 -5 45 1.2; row !bookshelf 1 -8.2 6 -8.2 3; drafting_table 5.6 -4 -40; row book_pile -7.4 1 -7 5 3; row book_pile 5 5.6 7.4 4 2; bunk -4 7.4 170; candles 4 -5.6; fur_rug 2 5 20' },
    },
  },
  // Vom kühlen Vorraum in immer wärmere Becken: helle Fliesen, Rinnen, Säulen, zuletzt der Hof mit den Wäscheleinen
  q_valtheris_soap: {
    way: 'gerade', half: 3.8, road: [G.tile, G.shallow], accent: 'statue',
    land: (d) => d.all(F.wall).rect(0, 0, 40, 60, F.ruin).rect(40, 44, 98, 62, F.water, 0.6).rect(6, 104, 100, 118, F.forest, 1.5).ring(5),
    side: (s, i, side, half) => { stand(s, (['pillar', 'candle_wall', 'urn', 'statue'] as const)[i % 4]!, side * (half - 0.6), 0, -side * quarter, { scale: 0.9 }); },
    worldProps: '^sun_gate 38 28 85 1.2; ^arch 80 27 95 1.1; ^arch 109 48 25 1.1; ^arch 98 75 70 1.1; ^arch 53 85 95 1.1',
    rooms: {
      S: { name: 'Vorhof des Badehauses', foot: facing(10, 10, 8), floor: { base: G.stone, rim: G.moss }, plan: 'rect tile 0 0 10 3', props: '*house_ruin -6.4 -6.4 45 0.95; row statue 1.6 -8.6 7 -8.6 2 0 1.1; row flower_bed -8.6 3 -8.6 6 2 90; garden_bench 7.6 -4.6 -50; bush 5.6 6; cloth_line -4 7.4 160; lantern 7.6 4; urn -1.6 -7.6' },
      // Nebel aus vier Öfen, in der Mitte das Tauchbecken
      A: { name: 'Die Dampfkammer', foot: round(14), floor: { base: G.tile, rim: G.stone, built: true, depth: 2 }, mark: [6.4, -6.6], plan: 'disc shallow 0 0 4; ring stone 0 0 4 5.4; disc stone -5 -5 3', props: '*bath_stove -5.4 -5.4 45 1.7; row bath_stove -10.6 0 0 -10.6 2 45 1.1; row pillar 7.6 5 5 7.6 2 0 1.3; row pillar -7.6 5 -5 7.6 2 0 1.3; row pipes -10.8 4.6 -8 8.4 1 130; row garden_bench 11.4 -4 11.4 4 3 -90; row garden_bench -4 11.4 4 11.4 3 180; bath_tub:0 9 -8 -50; urn 9.4 8; candles -8 -3; candles -3 -8' },
      B: { name: 'Halle der Wannen', foot: box(12, 10, 2), floor: { base: G.tile, rim: G.tile }, plan: 'rect shallow 0 -6.4 12 1.6; rect shallow -7 5 3 3', props: 'row bath_tub:0 -9 -5 9 -5 4 0 1.3; row pipes -6 -8.6 6 -8.6 2; row cloth_line -9.6 3.4 -9.6 7 1 90; row pillar -4.8 5.4 4.8 5.4 2 0 1.2; row garden_bench 7 6 10 6 1 180; urn 10 -1; urn 10.6 2; row candles 0 -8.6 0 -8.6 1; barrel -6 7.6' },
      // Ein ganzer Raum riecht nach Lavendel
      C: { name: 'Das Seifenlager', foot: facing(13, 13, 7.4), floor: { base: G.wood, rim: G.wood }, mark: [5.4, -7], plan: 'disc tile 0 0 4.6; rect stone -4 -4 2.6 5 45', props: '*archive_shelf -5.6 -5.6 45 1.3; row !archive_shelf 4 -12.2 11.6 -12.2 3; row !archive_shelf -12.2 4 -12.2 11.6 3 90; row bath_tub:2 -8.6 1.6 -8.6 5 2 90 1.1; row barrel 11.6 -7 11.6 -3 4; row blocks 7 -3 9.4 -1.4 1 -40; row flower_bed 5.6 5.4 9 4 2 -150; table 9.4 8 -140; sacks -5 7.6 30; sacks -7 9.4; candles 7 -9.6; urn 4 10' },
      D: { name: 'Umkleide der Königin', foot: round(9), floor: { base: G.wood, rim: G.tile, built: true }, plan: 'disc tile 0 0 3.4', props: '*blind_mirror -5 -5 45 1.4; row blind_mirror -7.4 0 -7 4 2 75; bath_tub:2 5 -4.6 -45 1.1; row pelt_rack 0 -7.6 2 -7.6 1; candles 6.6 -1; garden_bench 6.4 3 -110; flower_bed -3 6.8 160; fur_rug -3 -2 45' },
      E: { name: 'Das große Warmbad', foot: plus(facing(15, 14, 9), at(round(7), 9, 9)), floor: { base: G.tile, rim: G.tile }, mark: [1.8, -8], plan: 'ring shallow 0 0 5 10; disc stone 0 0 4.6; line tile 1.8 0 0 -7 -7; line tile 2 -15 0 15 0', props: '*statue_giant -6.7 -6.7 45 1.05; row pillar -10.8 -1 -1 -10.8 2 0 1.5; row pillar 9.6 -9.6 9.6 -9.6 1 0 1.5; row pillar -9.6 9.6 9.6 9.6 2 0 1.5; row garden_bench -13.8 4 -13.8 9 2 90; row garden_bench 5 -12.8 10 -12.8 2; row urn 13.6 -7 13.6 -3 3 0 1.2; row reeds 6 5 3 8 2; row pipes -7 12.6 0 12.6 2 180; candles -4.4 -9.6; candles -9.6 -4.4; bath_tub:0 12.6 5 -100' },
      F: { name: 'Hof der Wäscherinnen', foot: facing(14, 12, 7.8), floor: { base: G.stone, rim: G.grass, depth: 3 }, plan: 'rect grass 8 7 6 5; disc shallow -4 5 3; disc tile 0 0 4.4', props: '*house_ruin -6.4 -6.4 45 1; row cloth_line 3 -9.4 11.4 -9.4 2 0 1.2; row cloth_line 5 -6.4 11 -6.4 2 0 1.1; row bath_tub:0 -11.6 0 -11.6 4 2 90 1.1; well -4.8 5.6 30 0.9; row cloth_line 6 6 11 6 1 180 1.1; row cloth_line 5 9 10 9 1 180 1; row bush 12.6 -3 12.6 2 3; garden_bench 9.4 -1 -80; ~laundry 7 -8 0; cart -6 10 150 0.9; barrel -9.6 7' },
    },
  },
};
