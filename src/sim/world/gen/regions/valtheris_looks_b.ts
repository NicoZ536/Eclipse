/** Valtheris, freie Aufträge, erster Teil. */
import { GROUND as G, SOLID as F } from '../canvas';
import { box, cross, niches, round, type Look } from './valtheris_draw';

const quarter = Math.PI / 2;
export const LOOKS_B: Record<string, Look> = {
  // Felswände, Schuttkegel und Rampen, die sich nach innen in die Grube drehen
  q_valtheris_ore: {
    way: 'pfad', half: 4, masonry: 0, road: [G.dirt, G.stone], accent: 'rock_large',
    land: (d) => d.all(F.cliff).disc(88, 62, 13, F.void, 2).rect(0, 100, 50, 128, F.forest, 2),
    side: (s, i, side, half) => { if (i % 2 === 0) s.put(side > 0 ? 'rock' : 'blocks', side * (half - 0.8), 0, 0.3, { scale: 0.9 }); else if (i % 4 === 1 && side < 0) s.put('torch', side * (half - 0.4), 0); },
    rooms: {
      S: { name: 'Rampe zum Steinbruch', foot: round(10.5, 1.4), floor: { base: G.dirt, rim: G.stone }, props: 'cart -6 -7 30; row blocks 0 -8.6 6 -8 3; prop_beam -8.6 -1 90; lantern -8 3; barrel 7.6 -5' },
      A: { name: 'Hof der Steinmetze', foot: round(12, 1.6), floor: { base: G.stone, rim: G.dirt }, props: 'row blocks -9 -6 -4 -9.6 3 45; !rock_large -9.6 1; statue_broken 2 -10 0 1.2; table 7.4 -7.4 -45; row pillar 10 -3 10 3 2; blocks -6 8 20; rubble 6 8' },
      B: { name: 'Bruchkante', foot: round(13, 1.8), floor: { base: G.dirt, rim: G.stone, depth: 5 }, props: '!rock_large -9 -9 0 1.3; !rock_large -3 -12 40 1.1; rock_large 9.6 -8; row prop_beam -11.6 -3 -11.6 4 2 90; blocks 4 -10.6; crystal_violet 11 0 0 0.7; rock 9 7; crate -9 7' },
      C: { name: 'Lorenweg', foot: box(11, 12, 5, 1.4), floor: { base: G.dirt, rim: G.stone }, props: 'cart -8 -6 20; cart -8.6 1 -15; row blocks 0 -10.6 6 -10 3; barrel 9 -5; !rock_large 10 5; prop_beam -5 -10 0; rock -6 9' },
      D: { name: 'Unter dem Überhang', foot: round(13, 1.8), floor: { base: G.stone, rim: G.dirt, depth: 4 }, props: '!rock_large -10 -8 0 1.5; !rock_large -4 -11.6 0 1.2; row rock 2 -11 8 -9 3; blocks -11 1 90; crystal_violet -8 -4.6 0 0.8; crystal_violet 10.6 -4 0 0.6; rubble 9 6; bones -7 8' },
      E: { name: 'Sohle am alten Kran', foot: round(15, 1.4), floor: { base: G.stone, rim: G.dirt, depth: 5, plaza: [6, G.dirt] }, props: '!drop_hammer -11 -10 45 1.3; !gearwork -5 -13 10 1.1; chain_pillar -8 -6.6; row blocks 3 -13 9 -11 3; blocks -13.4 0 90; blocks -13 4 80; cart 11 -7 -50; crystal_violet 12.6 -2; crystal_violet 11 3 0 0.6; rock 9 9; barrel -9 9' },
    },
  },
  // Kiesweg im Halbkreis durch Hecken und Königsgräber; in der Mitte steht die Totenkapelle
  q_valtheris_names: {
    way: 'pfad', half: 3.4, masonry: 0, road: [G.path, G.grass], accent: 'statue',
    land: (d) => d.all(F.forest).ring(5).disc(50, 78, 12, F.ruin, 0).disc(108, 88, 14, F.water, 1.5),
    side: (s, i, side, half) => { s.put(i % 3 === 0 ? 'gravestone' : 'bush', side * (half - 0.5), 0, -side * quarter, { scale: i % 3 ? 0.8 : 1.1 }); if (i % 4 === 1 && side > 0) s.put('candles', side * (half - 0.9), 1.4, 0, { collide: 0 }); },
    rooms: {
      S: { name: 'Friedhofstor', foot: round(10.5, 0.6), floor: { base: G.grass, rim: G.moss }, props: '!arch_broken -4 -9.6 0 1.4; statue -8.6 -3 70; statue 3 -9.4 -10; row fence -9.6 2 -8 7 2 80; bush 8 -5; urn -6 -7.6' },
      A: { name: 'Gräber der Handwerker', foot: box(12, 12, 5, 0.8), floor: { base: G.grass, rim: G.moss }, props: 'row gravestone -9 -9.6 6 -9.6 6; row gravestone -9 -6.6 -4 -6.6 3; row gravestone -10.4 -2 -10.4 7 4 90; !tree_twisted 9.6 -9; candles -6.6 -8; candles 3 -8.2; bush 10 5; statue_broken -9.4 9.6 45' },
      B: { name: 'Allee der Könige', foot: box(12, 9, 3), floor: { base: G.path, rim: G.grass }, props: 'row statue -9 -7.6 9 -7.6 4 0 1.3; row coffin -6 -5.6 6 -5.6 3 90; row bush -10.6 -4 -10.6 4 3; row urn 10.6 -4 10.6 4 3; candles 0 -6' },
      C: { name: 'Gräber der Lehrer', foot: round(12.5, 0.8), floor: { base: G.moss, rim: G.grass }, props: '!tree_giant -9.6 -9.6 0 0.9; row gravestone -3 -11 6 -10 4; row gravestone -11 -4 -11 4 3 90; row gravestone 8 -8 11 -3 3 -50; candles 0 -9.6; statue -6 -8.6 40; fern 6 8; urn 10 3' },
      F: { name: 'Totenkapelle', foot: niches(10), floor: { base: G.tile, rim: G.stone, built: true }, props: 'altar 0 -9.4 0 1.1; candles -2.4 -9; candles 2.4 -9; statue -9.4 0 90 1.1; row log -3.6 -1 -3.6 3 2 0 0.8; coffin 9.6 0 0' },
      D: { name: 'Königsgruft', foot: box(15, 13, 6), floor: { base: G.grass, rim: G.moss, plaza: [7, G.tile] }, props: '!statue_giant -10.6 -9.6 45 1; row statue -4 -11.6 6 -11.6 3 0 1.2; row coffin -13 -2 -13 5 3 90; row gravestone 10 -9 13 -3 3 -50; brazier -6 -9.4; brazier -11 -5.4; !tree_dead 13 -8; row gravestone -9 11 -2 11 3 180; candles 3 -9.6; urn 13 5' },
    },
  },
  // Inseln im Kanal, dazwischen lange Brücken über schwarzem Wasser
  q_valtheris_brothers: {
    way: 'gerade', half: 3.4, road: [G.tile, G.stone], accent: 'house_ruin',
    land: (d) => d.all(F.water).ring(5).disc(54, 98, 13, F.ruin, 1.5).disc(108, 24, 14, F.ruin, 1.5),
    side: (s, i, side, half) => { for (const z of [-1.55, 1.55]) s.put('bridge_rail', side * (half - 0.3), z, quarter); if (i % 3 === 1) s.put('lantern', side * (half - 0.5), 0); },
    rooms: {
      S: { name: 'Anlegestelle', foot: box(10, 10, 3), floor: { base: G.wood, rim: G.stone, built: true }, props: 'row mooring -8.8 -8 -8.8 6 3; boat -5 -8 80; crate 6 -8.4; barrel 7.6 -7.4; nets 8.4 -2; row bridge_rail -8 9.4 8 9.4 5' },
      A: { name: 'Insel der Fährleute', foot: box(12, 12, 4), floor: { base: G.stone, rim: G.moss, built: true }, props: '!house_ruin -9 -10.6 20; !stilt_hut -10.6 5 90 0.9; row mooring 11.4 -7 11.4 7 3; boat 7 -10.4 85; net_rack -4 -10.8 0; barrel 0 -11; barrel 1.6 -10.8; crate -11 -3; lantern 10 9' },
      B: { name: 'Brückenmarkt', foot: box(13, 9, 2), floor: { base: G.tile, rim: G.stone, built: true }, props: '!house_ruin -8 -10 0; !house_ruin -1.6 -10.2 0; row table 4 -7.6 9 -7.6 2; row banner 3 -8.4 11 -8.4 2; barrel -11.6 -4; barrel -11.6 -2; crate 11.6 -4; urn 11.8 3' },
      C: { name: 'Insel der Gerber', foot: round(12.5), floor: { base: G.stone, rim: G.dirt, built: true }, props: '!smoke_hut -8.6 -8.6 45; row pelt_rack -2 -11 5 -10.6 3; row barrel 9 -7 11 -3 3; bath_tub -11 0 90; bath_tub -10.6 4 80; skull_pile 8 8; row bridge_rail -5 11.4 5 11.4 3' },
      D: { name: 'Insel am Zugwerk', foot: box(12, 11, 4), floor: { base: G.tile, rim: G.stone, built: true }, props: '!tower_ruin -9.4 -8.4 45 1.1; !gearwork -3 -10.4 0 1.1; chain_pillar 2 -9.8; chain_pillar -10.8 0; crate 10 -7; crate 10.8 -5.6 30; weapon_rack 7 -9.8; row mooring -9 10 6 10 3; barrel -11 3' },
      E: { name: 'Ufer der Eselstreiber', foot: box(11, 11, 3), floor: { base: G.dirt, rim: G.grass }, props: '!house_ruin -4 -12 0; haystack -8.6 -7.6; row fence 3 -9.6 9 -9.6 2; row fence 10 -8 10 2 3 90; bath_tub 6 -7 0 0.8; sacks -9.4 -2; cart -8.6 5 30; lantern 8 7' },
    },
  },
  // Ein einziges Kirchenschiff in Kreuzform: Querhaus, Vierung, Langhaus, Turmhalle, davor der Hof der Bauhütte
  q_valtheris_masons: {
    way: 'gerade', half: 5, road: [G.tile, G.stone],
    land: (d) => d.all(F.forest).ring(5).rect(4, 34, 150, 70, F.ruin).rect(80, 6, 116, 106, F.ruin),
    side: (s, i, side, half) => { s.put(i % 3 === 2 ? 'pillar_broken' : 'pillar', side * (half - 0.7), 0, 0, { scale: 1.3 }); },
    rooms: {
      S: { name: 'Pilgertreppe', foot: box(10, 10, 4), floor: { base: G.stone, rim: G.grass }, props: 'row statue -8 -7.6 8 -7.6 2 0 1.3; row urn -8.6 0 -8.6 5 2; bush 8.6 4; lantern -7 -9; lantern 6.4 -9' },
      A: { name: 'Südliches Querhaus', foot: box(12, 13), floor: { base: G.tile, rim: G.stone, built: true }, props: 'row !statue -11 -10 -11 10 4 90 1.1; row pillar -7.6 -8 -7.6 8 3 0 1.2; row pillar 7.6 -8 7.6 8 3 0 1.2; prop_beam -5 -11 0; blocks 10 -10; blocks 10.4 -6 30' },
      B: { name: 'Unter der gefallenen Kuppel', foot: box(14, 14, 3), floor: { base: G.tile, rim: G.stone, built: true, plaza: [6, G.stone] }, props: 'row pillar -11 -11 11 -11 2 0 1.8; row pillar_broken -11 11 11 11 2 0 1.6; rubble -8 -6 0 1.3; rubble 7 -8 0 1.2; candle_wall -6 -12.6 0; candle_wall 6 -12.6 0; bones 8 6; chain_pillar -12.6 -6' },
      C: { name: 'Langhaus der Bänke', foot: box(16, 10), floor: { base: G.tile, rim: G.stone, built: true }, props: 'row !statue -13 -9 13 -9 5 0 1.1; row garden_bench -9 -6 9 -6 4 0; row garden_bench -9 6.4 9 6.4 4 0; row candles -11 -7.4 11 -7.4 3; pillar_broken 14 7; rubble 12.6 -6.4' },
      D: { name: 'Halle unter den Türmen', foot: box(12, 13), floor: { base: G.stone, rim: G.moss, built: true }, props: '!bell_tower -8.6 -10 45 1; bell_frame 2 -11 0; row prop_beam 8 -11 10.6 -8 2 -30; blocks -10.6 -3 90; blocks -10.4 1 80; table 9.8 -3 -90; blocks -9 7; crate 9.8 8; rubble 6 10' },
      E: { name: 'Bauhütte', foot: box(11, 11, 3), floor: { base: G.dirt, rim: G.grass }, props: '!house_ruin -7 -11.6 0 0.9; row blocks 1 -9.6 8 -9.6 3; table -9 -4 90; row blocks -9.4 1 -9.4 6 3 90; cart 8 4 -40; woodpile 9.6 -5 90; lantern 4 9' },
      F: { name: 'Hoher Chor', foot: niches(10), floor: { base: G.tile, rim: G.tile, built: true }, props: '!statue_giant 0 -10 0 0.8; altar 9.4 0 -90 1.2; candles 8.6 -2.6; candles 8.6 2.6; row pillar -6 -6 6 -6 2 0 1.2' },
      G: { name: 'Kapelle der Schwurmutter am Chor', foot: niches(9), floor: { base: G.tile, rim: G.stone, built: true }, props: 'statue 0 -8.6 0 1.3; candles -2 -8; candles 2 -8; coffin -8.4 0 0; flower_bed 8.4 0; urn -4 -5' },
    },
  },
  // Rundweg an der Kante eines Lochs, in dem ein ganzes Viertel verschwunden ist
  q_valtheris_rifts: {
    way: 'pfad', half: 3.6, masonry: 1, road: [G.stone, G.corrupted],
    land: (d) => d.all(F.ruin).ring(5).disc(70, 62, 34, F.void, 3),
    side: (s, i, side, half) => { const q = s.w(side * (half + 1.6), 0), deep = s.c.fill[s.c.idx(q.x, q.z)] === F.void; if (deep) { if (i % 2) s.put('rubble', side * (half - 0.6), 0, 0, { scale: 0.7 }); return; } s.put((['wall_ruin', 'crystal_violet', 'crate', 'pillar_broken'] as const)[i % 4]!, side * (half - 0.6), 0, -side * quarter, { scale: i % 4 === 1 ? 0.6 : 0.9 }); },
    rooms: {
      S: { name: 'Rand des Lochs', foot: box(11, 9, 3, 0.8), floor: { base: G.stone, rim: G.dirt }, props: 'row fence -9 -7.6 -4 -7.6 2; row fence 4 -7.6 9 -7.6 2; lantern -9 -4; crate 9 5; barrel -9.4 4' },
      A: { name: 'Halbes Wohnhaus', foot: box(12, 12, 2, 1), floor: { base: G.wood, rim: G.corrupted, built: true, depth: 4 }, props: '!house_ruin -9 -10.8 20; wall_ruin -11 -2 90; table -4 -9.6 10; bunk -10.4 4 90; bath_tub 5 -10.4 0; urn 9 -9; rubble 10 2; skull_pile -6 9' },
      B: { name: 'Abgerissene Gasse', foot: box(10, 12, 3, 1.2), floor: { base: G.stone, rim: G.dirt, depth: 4 }, props: '!house_ruin -11 -5 90; !house_ruin -11 2 90; lantern 8 -8; crystal_violet 7.6 5; rubble 7 9; barrel -8 8; banner_torn -3 -11 0' },
      C: { name: 'Schiefer Brunnenplatz', foot: round(12.5, 1.4), floor: { base: G.stone, rim: G.corrupted, depth: 4 }, props: 'well -7.6 -7 30 1.1; statue_broken 2 -11 0 1.2; eclipse_shard 9 -7; row rubble -8 9 6 10 3; urn -10.6 0; tree_dead -11 3' },
      D: { name: 'Hängende Stube', foot: box(11, 10, 2, 1), floor: { base: G.wood, rim: G.stone, built: true }, props: '!house_ruin 3 -11.6 0; table -7 -7.4 20; hearth -9.6 -3 90; row crate 9.4 -4 9.4 0 2; candles -5.6 -8; rubble -7 8' },
      E: { name: 'Maul der Tiefe', foot: round(13, 1.6), floor: { base: G.corrupted, rim: G.stone, depth: 5 }, props: '!monolith -8.6 -8.6 45 1.5; crystal_violet -4 -11 0 1.2; crystal_violet -11 -3 0 1.1; eclipse_shard 6 -10; row skull_pile 11 -4 11 3 2; chain_pillar 9.6 7; bones -7 9; bones 3 10' },
      F: { name: 'Verschütteter Keller', foot: box(9, 8.5, 2, 0.6), floor: { base: G.dirt, rim: G.stone }, props: 'cellar_door -5 -7 0; row barrel 2 -7.4 6 -7.4 3; crate -7.6 0; crate -7.4 2 30; prop_beam 7.6 -2 90' },
    },
  },
  // Offenes Feld mit Gräben, Zelten und Belagerungsgerät, das niemand abgebaut hat
  q_valtheris_banners: {
    way: 'gerade', half: 4, masonry: 0, road: [G.dirt, G.field], accent: 'banner_torn',
    land: (d) => d.all(F.cliff).rect(0, 0, 162, 16, F.wall).patches(F.forest, 24, 0.66, 91).disc(118, 96, 16, F.water, 2),
    side: (s, i, side, half) => { if (i % 2) s.put('fence', side * (half - 0.4), 0, quarter); else s.put((['prop_beam', 'skull_pile', 'barrel', 'banner_torn'] as const)[(i / 2) % 4]!, side * (half - 0.7), 0, -side * quarter, { scale: 0.85 }); },
    rooms: {
      S: { name: 'Äußerer Graben', foot: round(10.5, 1.2), floor: { base: G.dirt, rim: G.field }, props: 'row fence -8 -7 0 -9 3 15; row fence 3 -9 8 -7 2 -20; cart -8 2 60; skull_pile 7.6 5; barrel -8.4 -3' },
      A: { name: 'Zeltstadt der Eroberer', foot: round(15, 1.6), floor: { base: G.field, rim: G.dirt, depth: 4 }, props: 'row tent -11 -7 -3 -12.4 3 40; tent 5 -12 -10; tent 12 -4 -80 0.9; row weapon_rack 8 -10 10.6 -7.6 2 -45; cart -13 1 80; row barrel -12.6 5 -11 8 3; log -5 8 20; log 5 9 -20; bones 9 8; campfire 4 -6' },
      B: { name: 'Quergraben', foot: box(12, 7, 2, 1.2), floor: { base: G.dirt, rim: G.stone }, props: 'row prop_beam -9 -6 9 -6 4; row crate -10.4 0 -10.4 3 2; weapon_rack 10.4 -2 -90; bones -4 5; skull_pile 6 5; barrel 10 3' },
      C: { name: 'Stellung der Rammböcke', foot: round(14, 1.6), floor: { base: G.dirt, rim: G.field, depth: 4 }, props: '!drop_hammer -9.6 -9 45 1.3; row log -3 -12 6 -11 3 80 1.1; cart -12.4 -1 90; cart 11 -5 -50; row blocks -11 6 -8 9 2 45; chain_pillar -5.6 -9; skull_pile 10 5; crate 8 -8.6' },
      D: { name: 'Karhaz’ Feldherrnhügel', foot: round(15, 1.2), floor: { base: G.field, rim: G.dirt, plaza: [7, G.dirt] }, props: '!sail_tent -8.6 -11.4 30 1.3; row banner_torn -13 -4 -13 5 3 90 1.4; row banner_torn 1 -13.4 10 -10.4 3 -15 1.4; table 7 -9 -30; candles 5.4 -9.6; brazier -4 -9; brazier 11.6 -5; row weapon_rack 13 0 13 4 2 -90; skull_pile -9 9; bones 6 10' },
      E: { name: 'Bresche in der Mauer', foot: box(11, 11, 4, 1.2), floor: { base: G.stone, rim: G.dirt }, props: '!tower_ruin -8 -10.6 30; wall_ruin 2 -10 0; rubble 6.6 -8 0 1.3; rubble -9.6 -3 0 1.2; rubble 9 2; cart -8.6 6 40; banner 8.8 -5 -60' },
    },
  },
  // Gefängnis: enge Gänge, vergitterte Seitenflügel und am Ende der runde Kerkerturm
  q_valtheris_jailer: {
    half: 3, road: [G.stone, G.dirt], accent: 'chain_pillar',
    land: (d) => d.all(F.wall).rect(0, 82, 72, 118, F.void, 1.5).rect(112, 0, 156, 38, F.void, 1.5),
    side: (s, i, side, half) => { s.put((['torch', 'chain_pillar', 'cage', 'barrel'] as const)[i % 4]!, side * (half - (i % 4 === 2 ? 1 : 0.5)), 0, -side * quarter, { scale: i % 4 === 2 ? 0.8 : 0.9 }); },
    rooms: {
      S: { name: 'Torhaus des Kerkers', foot: box(10, 10), floor: { base: G.stone, rim: G.dirt, built: true }, props: '!gatehouse -3 -11.4 0; torch 3 -9; weapon_rack 6.6 -8.8; table -8.4 2 90; barrel -8.6 5; skull_pile 8 6' },
      A: { name: 'Hof der Neuzugänge', foot: box(13, 11), floor: { base: G.dirt, rim: G.stone, depth: 4 }, props: 'row cage -10 -9 6 -9 4; chain_pillar 11 -9; row cage -11.4 -3 -11.4 5 3 90; bones -5 -6; table 9 -5 -40; torch -1.6 -9.6; log 6 9 10; skull_pile 11 6' },
      B: { name: 'Zellengang', foot: box(8, 12), floor: { base: G.stone, rim: G.stone, built: true }, props: 'row cage -6.4 -8 -6.4 8 4 90; row chain_pillar 6.8 -8 6.8 8 3; bones 2 9; torch 0 -11.2' },
      C: { name: 'Kreuzgang der Wärter', foot: cross(13, 7), floor: { base: G.stone, rim: G.dirt, built: true }, props: 'row brazier -6 -6 6 -6 2; weapon_rack 0 -12 0; weapon_rack -12 -3 90; table -11 4 90; candles -9.6 5; barrel 12 -5; bones 4 5' },
      F: { name: 'Zelle der Vergessenen', foot: box(8.5, 8.5), floor: { base: G.dirt, rim: G.stone }, props: 'row bunk -6.6 -4 -6.6 3 2 90; chalk_wall 0 -7.4 0; bones 5 4; skull_pile 6.6 -6; candles -4 -6.6' },
      G: { name: 'Kammer der Schlüssel', foot: box(8.5, 8.5), floor: { base: G.wood, rim: G.stone, built: true }, props: 'row !archive_shelf -5 -7.6 2 -7.6 4; table 5.6 -5 -30; candles 4 -6.4; crate -7 0; crate -7 2 20' },
      E: { name: 'Der Kerkerturm', foot: round(16), floor: { base: G.stone, rim: G.dirt, built: true, plaza: [6, G.dirt] }, props: 'row cage -13.4 -5 -5 -13.4 4 45; row cage 1 -14.4 9 -11.6 3 -20; !tower_ruin -12 -12 45 1.4; row chain_pillar 13 -6 14 4 3 -90 1.1; row chain_pillar -14.4 2 -12 8 2 70 1.1; brazier 11 -9; brazier -9 -8.4; bones -7 10; skull_pile 6 12; bones 10 9' },
    },
  },
  // Perlenkette runder Höfe mit Brunnen, verbunden durch einen Prozessionsweg voller Kerzen
  q_valtheris_glutton: {
    way: 'gerade', half: 3.6, road: [G.tile, G.stone], accent: 'statue',
    land: (d) => d.all(F.ruin).ring(5).rect(74, 5, 122, 60, F.forest, 2).rect(5, 78, 40, 148, F.water, 2),
    side: (s, i, side, half) => { s.put('candles', side * (half - 0.4), 0, 0, i % 2 ? { collide: 0, light: false } : { collide: 0 }); if (i % 3 === 1) s.put('urn', side * (half - 0.6), 1.6); },
    rooms: {
      S: { name: 'Pforte der Trauernden', foot: round(10), floor: { base: G.stone, rim: G.moss, built: true }, props: '!arch_broken -6.4 -7 45 1.3; statue 2 -8.8 -10; row candles -8 1 -7 5 2; urn 8 -4' },
      A: { name: 'Brunnen der Kinder', foot: round(12.5), floor: { base: G.tile, rim: G.moss, built: true, plaza: [5, G.shallow] }, props: 'well -7.4 -7.4 45 1.2; statue -10.6 -1 80; statue -1 -10.8 5; row candles -10 5 -7 9 3; row urn 5 -10 9 -7 3; bush 10.6 3; flower_bed 9 -5' },
      B: { name: 'Brunnen der Mütter', foot: round(11.5), floor: { base: G.stone, rim: G.shallow, built: true }, props: 'well -6.8 -6.8 45 1.2; row pillar -10 -1 -9 4 2; row pillar 0 -10 5 -9 2; candles 3 -7; candles -8 6; urn 9 -4' },
      C: { name: 'Brunnen der Soldaten', foot: round(12.5), floor: { base: G.tile, rim: G.stone, built: true, plaza: [5, G.shallow] }, props: 'well -7.4 -7.4 45 1.2; row weapon_rack 2 -11 7 -9.6 2 -15; statue_broken -11 0 90; banner -3 -10.8; candles 8 -6; candles 10.6 0; bones 7 8; skull_pile -6 9.6' },
      D: { name: 'Quelle der Seelenlichter', foot: round(15), floor: { base: G.stone, rim: G.moss, built: true, plaza: [8, G.shallow] }, props: '!statue_giant -10.6 -9.8 45 1; row candles -5 -12.6 5 -13 4; row candles -13 -5 -13 5 4; row pillar 9 -11 13 -5 2 0 1.2; row pillar_broken -11 9 -6 12.6 2; crystal_blue -6 -9.4 0 0.8; crystal_blue -9.6 -5 0 0.8; urn 12.6 0; bones 8 10' },
    },
  },
};
