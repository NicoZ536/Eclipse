/** Valtheris, freie Aufträge, zweiter Teil, und die Rückwege späterer Kapitel. */
import { GROUND as G, SOLID as F } from '../canvas';
import { box, cross, niches, round, type Look } from './valtheris_draw';

const quarter = Math.PI / 2;
export const LOOKS_C: Record<string, Look> = {
  // Unter der Erde: niedrige Kapellen mit Grabnischen, verbunden durch schmale Gänge
  q_valtheris_knights: {
    half: 3, road: [G.stone, G.stone], accent: 'statue',
    land: (d) => d.all(F.wall).rect(80, 5, 84, 20, F.void).disc(28, 24, 10, F.void, 2),
    side: (s, i, side, half) => { s.put(i % 3 === 1 ? 'candle_wall' : i % 3 ? 'urn' : 'pillar', side * (half - 0.6), 0, -side * quarter, { scale: 0.9 }); },
    rooms: {
      S: { name: 'Treppe hinab zur Gruft', foot: box(10, 10, 5), floor: { base: G.stone, rim: G.dirt, built: true }, props: '!stairs -4 -9.4 0; statue 3 -8.6 0 1.1; torch 6.6 -7; row urn -8.6 1 -8.6 5 2; candles 8 5' },
      A: { name: 'Gruft des ersten Ritters', foot: niches(13), floor: { base: G.tile, rim: G.stone, built: true }, props: 'statue 0 -13.6 0 1.4; candle_wall -3.4 -12.4 20; candle_wall 3.4 -12.4 -20; row coffin -13.4 -2 -13.4 2 2 90; row coffin 13.4 -2 13.4 2 2 90; banner_torn -8 -8.6; weapon_rack 7 -8.8; bones 6 7' },
      B: { name: 'Gebeinhaus', foot: box(10, 9), floor: { base: G.dirt, rim: G.stone }, props: 'row skull_pile -8 -7.6 8 -7.6 6 0 1.1; row bones -8.6 -3 -8.6 5 4; row skull_pile 8.6 -4 8.6 5 4; candles 0 -6' },
      C: { name: 'Gruft des zweiten Ritters', foot: cross(13, 7.4), floor: { base: G.stone, rim: G.moss, built: true }, props: 'statue_broken 0 -11.6 0 1.4; row brazier -5.6 -6 5.6 -6 2; row coffin -11.4 -4 -11.4 4 3 90; row coffin 11.4 -4 11.4 4 3 90; weapon_rack -4 -11.8; candles 4 -11' },
      E: { name: 'Halle der drei Särge', foot: niches(15), floor: { base: G.tile, rim: G.corrupted, built: true, depth: 4, plaza: [6, G.stone] }, props: '!statue_giant 0 -15.4 0 0.9; row coffin -5 -10 5 -10 3 0 1.2; chain_pillar -10 -9 0 1.1; chain_pillar 10 -9 0 1.1; row candle_wall -16 -3 -16 3 2 90; row candle_wall 16 -3 16 3 2 -90; crystal_violet -8 8 0 0.8; skull_pile 9 8' },
      F: { name: 'Ausgang zum Schlosshof', foot: box(11, 11, 3), floor: { base: G.grass, rim: G.moss }, props: '!arch_broken -5 -10 10 1.3; tree_dead -8.6 -6; gravestone 4 -9.4; gravestone 6.4 -9; bush 9 -4; statue -9 3 90; lantern 6 8' },
    },
  },
  // Gasse der Färber: Becken in allen Farben, Tuch quer über der Straße, vorn der Kanal
  q_valtheris_traders: {
    way: 'pfad', half: 3.8, masonry: 2, road: [G.path, G.wood], accent: 'cloth_line',
    land: (d) => d.all(F.ruin).ring(5).band([[0, 72], [60, 62], [96, 66], [112, 60]], 8, F.water, 1),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('cloth_line', side * (half - 0.8), 0, quarter); else s.put(i % 3 === 1 ? 'bath_tub' : 'barrel', side * (half - 0.8), 0, -side * quarter, { scale: 0.85 }); },
    rooms: {
      S: { name: 'Tuchtor', foot: box(10, 9, 3), floor: { base: G.stone, rim: G.dirt, built: true }, props: '!gatehouse -3 -10.4 0 0.9; cloth_line 5 -7.6 0; bath_tub -8 2 90; barrel -8.2 5; sacks 8 -4' },
      A: { name: 'Blaue Becken', foot: box(12, 10, 2), floor: { base: G.wood, rim: G.shallow, built: true, depth: 5 }, props: 'row bath_tub -9 -8 7 -8 5 0 1.1; row cloth_line -10.4 -2 -10.4 5 2 90; barrel 10.4 -6; crystal_blue 10.6 -8.6 0 0.6; crate 10.4 4; sacks -9 8' },
      B: { name: 'Trockenplatz', foot: box(12, 11, 4), floor: { base: G.dirt, rim: G.grass }, props: 'row cloth_line -8 -8.6 6 -8.6 3 0 1.1; row cloth_line -8 -5.4 -2 -5.4 2 0 1.1; loom 9.6 -6 -60; barrel -10.8 0; sacks -10.6 4; row fence 11 -2 11 6 3 90' },
      C: { name: 'Violette Becken', foot: box(13, 11, 2), floor: { base: G.wood, rim: G.corrupted, built: true, depth: 5 }, props: '!house_ruin -8 -12.4 0; !smoke_hut 3 -11.6 0; row bath_tub 8 -9 11.6 -9 2; row bath_tub -11.4 -4 -11.4 6 4 90 1.1; cloth_line 7 -6 10; crystal_violet 11.6 -5 0 0.6; barrel 11.6 3' },
      D: { name: 'Zunfthof der Färber', foot: round(13.5), floor: { base: G.wood, rim: G.stone, built: true, plaza: [6, G.stone] }, props: '!house_ruin -9 -10.6 40 1.1; row bath_tub -12 -3 -11 5 3 90 1.2; row barrel 0 -12 8 -9.6 5; loom 11 -5 -70; row cloth_line 9 7 5 10 2 -40; banner -4 -11.8; crate 12 1' },
      E: { name: 'Karawanentor', foot: box(11, 10, 3), floor: { base: G.dirt, rim: G.moss }, props: '!gatehouse 0 -11.4 0; cart -8 -5 50; cart -8.6 4 100; row sacks 5 -8 8.6 -5 2; crate 9 0; haystack 8.6 5' },
    },
  },
  // Schneise quer durch die Stadt: eingetretene Häuser rechts und links, in der Mitte Fußspuren groß wie Teiche
  q_valtheris_giant: {
    way: 'gerade', half: 6, masonry: 0, road: [G.dirt, G.stone], accent: 'house_ruin',
    land: (d) => d.all(F.ruin).ring(5).patches(F.void, 13, 0.8, 71),
    side: (s, i, side, half) => { s.put((['rubble', 'wall_ruin', 'rubble', 'log'] as const)[i % 4]!, side * (half - 1), 0, i, { scale: 1.1 }); },
    rooms: {
      S: { name: 'Eingedrücktes Stadttor', foot: box(10, 10, 2, 1), floor: { base: G.dirt, rim: G.stone }, props: '!gatehouse -5 -11 0; rubble 2 -8.6 0 1.4; rubble 6 -7.6 0 1.2; rubble -8 -2 0 1.3; cart -7.6 5 70; bones 8 4' },
      A: { name: 'Zertretene Häuser', foot: box(14, 13, 5, 1.8), floor: { base: G.dirt, rim: G.stone, depth: 5 }, props: '!house_ruin -9 -12.6 0; wall_ruin -2 -11 10; rubble 3 -11 0 1.6; rubble -12 -4 0 1.5; rubble -11 2 0 1.3; row table -8 7 -5 9 2 40; bath_tub 11 -5 60; rubble 10 -9 0 1.4; urn 11.6 1; bones 6 10' },
      B: { name: 'Fußabdruck', foot: round(12, 1.6), floor: { base: G.dirt, rim: G.moss, plaza: [6, G.shallow] }, props: 'row rubble -9 -5 -3 -10 4 0 1.2; log 5 -9 60 1.1; pillar_broken 9 -5; cart -10 2 85; rubble 8 6 0 1.2' },
      C: { name: 'Halbes Rathaus', foot: box(13, 13, 3, 1.4), floor: { base: G.tile, rim: G.dirt, built: true, depth: 6 }, props: '!statue_giant -9.6 -10 45 0.9; row pillar -3 -11.6 9 -11.6 4 0 1.3; row pillar_broken -11.6 -3 -11.6 6 3; rubble 8 -7 0 1.4; banner_torn 11.4 -4 -90; table -8 8 30; rubble 9 8 0 1.2' },
      E: { name: 'Platz der eingestürzten Türme', foot: round(16, 1.4), floor: { base: G.stone, rim: G.dirt, depth: 5, plaza: [7, G.dirt] }, props: '!tower_ruin -11.6 -10.4 45 1.4; !tower_ruin 4 -15 0 1.2; !bell_tower 14 -7 -60 0.9; row rubble -5 -13 0 -14 2 0 1.6; row rubble -14.4 -3 -14 5 3 0 1.5; rubble 12 4 0 1.4; blocks 9 -11 30; cart -8 11 20; bones 7 12' },
    },
  },
  // Schneckengang: Der Lauf beginnt mitten an der großen Esse und dreht sich durch die Werkstätten nach außen
  q_valtheris_tools: {
    way: 'pfad', half: 3.6, masonry: 2, road: [G.ash, G.stone], accent: 'forge_ruin',
    land: (d) => d.all(F.ruin).ring(5).band([[34, 20], [30, 66], [42, 108]], 8, F.water, 1),
    side: (s, i, side, half) => { s.put((['charcoal_kiln', 'barrel', 'cold_forge', 'crate', 'torch'] as const)[i % 5]!, side * (half - (i % 5 === 0 || i % 5 === 2 ? 0.2 : 0.6)), 0, -side * quarter, { scale: 0.75, inSolid: true }); },
    rooms: {
      S: { name: 'Die große Esse', foot: round(11.5), floor: { base: G.stone, rim: G.ash, built: true, plaza: [5, G.ash] }, props: '!forge_ruin -7.6 -8 45 1.1; bellows -9.6 -2 80; row blocks 3 -9.6 6 -8.4 2; charcoal_kiln 9 -4 -60 0.8; barrel -9 4; crate -8 6' },
      A: { name: 'Werkstatt der Zangenmacher', foot: box(12, 11), floor: { base: G.stone, rim: G.ash, built: true }, props: '!cold_forge -9 -9 45 1.1; bellows -10.4 -4 90; row weapon_rack -4 -10 4 -10 3; table 8 -8.4 -20; barrel 10.6 -5; crate 10.6 -2 20; row chain_link -10 3 -9 7 2 30; brazier 6 -9.6' },
      C: { name: 'Hammerwerk', foot: box(13, 11, 3), floor: { base: G.stone, rim: G.dirt, built: true, plaza: [5, G.ash] }, props: '!drop_hammer -9 -8.6 30 1.2; !drop_hammer -3 -10 10 1.2; gearwork 4 -9.8; pipes 9 -9 0; row blocks 11.4 -5 11.4 1 2 -90; barrel -12 -2; barrel -12 0; log 7 9 20' },
      D: { name: 'Schwertfegerhof', foot: box(13, 13, 4), floor: { base: G.stone, rim: G.ash, built: true, plaza: [6, G.tile] }, props: '!forge_ruin -9.6 -10 45 1.2; row weapon_rack -4 -12 6 -12 4; millstone 10 -9; row weapon_rack -12 -4 -12 4 3 90; cold_forge 11 -3 -90; brazier 8 -11; row urn 11.6 3 11.6 6 2; crate -9 9' },
      E: { name: 'Tor der Schmiedezunft', foot: box(11, 11, 3), floor: { base: G.stone, rim: G.moss, built: true }, props: '!gatehouse 1 -12.2 0; statue -5 -9 20 1.2; banner 5 -9.6; anchor -9 -4 60; chain_pillar -9.6 1; cart 8 5 -30; brazier 8.6 -5' },
    },
  },
  // Felsnase über der Tiefe; der Weg windet sich zum Glockenturm hinauf
  q_valtheris_beacon: {
    way: 'pfad', half: 4, masonry: 0, road: [G.path, G.grass], accent: 'rock_large',
    land: (d) => d.all(F.void).band([[22, 150], [70, 128], [92, 88], [46, 68], [62, 24]], 18, F.cliff, 3).rect(0, 0, 122, 9, F.void),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('fence', side * (half - 0.4), 0, quarter); else if (i % 3 === 1) s.put('rock', side * (half - 0.7), 0, 0, { scale: 0.8 }); else if (side > 0) s.put('lantern', half - 0.6, 0); },
    rooms: {
      S: { name: 'Fuß des Hügels', foot: round(10.5, 1.2), floor: { base: G.grass, rim: G.dirt }, props: 'tree_dead -7.4 -6.4; row fence -2 -9 5 -9 2; log -8 3 70; rock 8 -5; lantern -8.6 -1' },
      A: { name: 'Windschiefe Obstwiese', foot: round(13, 1.6), floor: { base: G.grass, rim: G.moss }, props: 'apple_tree -8 -8; apple_tree -2 -10.6; apple_tree 5 -9.8; woodpile 9.6 -6.6 -40; beehive -11 -2 80; beehive -11 1 90; row fence -10 6 -5 9.6 2 40; bush 11 1' },
      B: { name: 'Aussichtsfels', foot: round(11, 1.8), floor: { base: G.stone, rim: G.grass }, props: '!rock_large -7.6 -7.6 0 1.3; garden_bench 2 -9 0; rock 7.6 -6; tree_dead -9.4 0; stump 7 6; urn 5 -8.6' },
      C: { name: 'Hof des Glöckners', foot: round(12.5, 1.2), floor: { base: G.dirt, rim: G.grass }, props: '!house_ruin -7.6 -9.6 30; row woodpile 1 -10.8 7 -9.4 2 -10; bell_frame -10.6 -1 80; haystack 10 -4; row fence 10 2 6 9 3 -40; barrel -9.6 4' },
      E: { name: 'Der Glockenhügel', foot: round(17, 1.2), floor: { base: G.grass, rim: G.moss, depth: 4, plaza: [8, G.stone] }, props: '!bell_tower -11.4 -11 45 1.4; row pillar_broken -3 -15 8 -13.4 3 0 1.2; !rock_large -15 0; rock_large 14 -6; garden_bench 9 -10 -30; tent -13 6 80 0.9; row log 6 12 -6 13 2 85; lantern 13.6 2; lantern -8 13; cart 12 7 -50' },
    },
  },
  // Vier lange Lagerhallen Wand an Wand, jede nur durch eine Tür mit der nächsten verbunden
  q_valtheris_shields: {
    way: 'gerade', half: 3, road: [G.stone, G.wood], accent: 'banner',
    land: (d) => d.all(F.wall).rect(38, 80, 112, 122, F.ruin).rect(44, 88, 104, 112, F.forest, 1.5), via: { 'A-B': [[40, 50], [40, 42]], 'B-C': [[76, 42], [76, 50]], 'C-D': [[112, 50], [112, 42]] },
    side: (s, i, side, half) => { s.put(i % 2 ? 'torch' : 'banner', side * (half - 0.4), 0, -side * quarter, { scale: 0.9 }); },
    rooms: {
      S: { name: 'Laderampe', foot: box(10, 10), floor: { base: G.dirt, rim: G.stone }, props: 'cart -6 -6 40; row crate 4 -8.6 7.6 -8.6 2; barrel -8.6 0; row sacks -8.4 4 -8.4 7 2; lantern 8.6 -4' },
      A: { name: 'Halle der Schilde', foot: box(10, 21), floor: { base: G.wood, rim: G.stone, built: true, depth: 2 }, props: 'row !weapon_rack -9 -17 -9 17 8 90; row pillar -4.6 -12 -4.6 12 3 0 1.1; row pillar 4.6 -12 4.6 -5 2 0 1.1; row banner -6 -20 6 -20 3 0 1.2; row crate 8.4 -18 8.4 -12 4; row crate 8.4 9 8.4 15 4; barrel 8 17' },
      B: { name: 'Halle der Speere', foot: box(10, 19), floor: { base: G.stone, rim: G.stone, built: true }, props: 'row !weapon_rack -7 -18 7 -18 5; row weapon_rack -9 -14 -9 -7 3 90; row weapon_rack -9 8 -9 15 3 90; row barrel 8.6 -15 8.6 -8 4; row log -3 13 3 13 2 90; brazier -3 -14; brazier 4 15' },
      C: { name: 'Rüstkammer', foot: box(10, 21), floor: { base: G.tile, rim: G.stone, built: true }, props: 'row !statue -8.8 -17 -8.8 -3 4 90 1.1; row statue -8.8 6 -8.8 16 3 90 1.1; row weapon_rack -5 -20 5 -20 4; row table 0 -13 0 -7 2 90; candles 0 -10; row crate 8.4 -17 8.4 -10 4; row urn 8.6 8 8.6 14 3' },
      D: { name: 'Kammer des Zeugmeisters', foot: box(13, 17, 3), floor: { base: G.wood, rim: G.stone, built: true, plaza: [6, G.stone] }, props: '!drop_hammer -9 -13 45; row archive_shelf -4 -16 6 -16 5; row weapon_rack -12 -7 -12 8 5 90; table 9 -13 -30; candles 7 -14; row crate 11.6 -8 11.6 -3 3; row crate 10 9 12 12 2; chain_pillar 12 3; banner -11 12 90 1.2' },
      E: { name: 'Hoftor des Zeughauses', foot: box(11, 11, 2), floor: { base: G.dirt, rim: G.moss }, props: '!house_ruin -12 -4 90; weapon_rack 5 -9.8; stump -4 -8; stump -7 -7.6; cart 8 4 -40; row fence -9.6 4 -9.6 8 2 90; torch 8.6 -7' },
    },
  },
  // Breite Handelsstraße im flachen Bogen: hinten die Mauer mit Türmen, vorn der Stadtgraben
  q_valtheris_corvin: {
    way: 'pfad', half: 5, masonry: 0, road: [G.path, G.dirt], accent: 'cart',
    land: (d) => d.all(F.forest).rect(0, 0, 172, 16, F.wall).band([[0, 72], [60, 66], [104, 64], [122, 98]], 9, F.water, 1.5),
    side: (s, i, side, half) => { if (i % 4 === 1) s.put('cart', side * (half - 1), 0, 0.5 + i, { scale: 0.8 }); else if (i % 4 === 3) s.put(side > 0 ? 'mooring' : 'gravestone', side * (half - 0.6), 0); },
    rooms: {
      S: { name: 'Alter Schlagbaum', foot: box(10, 9, 4, 0.8), floor: { base: G.dirt, rim: G.grass }, props: '!house_ruin -5 -10 0 0.9; row fence 2 -7.6 7 -7.6 2; barrel 8.6 -4; cart -7 5 70; lantern -8.6 -2' },
      A: { name: 'Überfallener Wagenzug', foot: box(13, 10, 5, 1), floor: { base: G.dirt, rim: G.grass }, props: 'cart -9 -6 30; cart -2 -8.6 100; cart 7 -7.6 -20; row crate 10 -4 11 0 2; barrel -11 0; sacks -5 -7; bones 5 7; skull_pile -8 7; banner_torn 3 -9' },
      B: { name: 'Rasthof zum leeren Beutel', foot: box(12, 11, 3, 0.6), floor: { base: G.stone, rim: G.dirt }, props: '!house_ruin -7 -12 0 1.1; !house_ruin 0 -12.2 0; long_table 6.6 -8.4; row barrel -10.6 -3 -10.6 1 3; garden_bench 9 -4 -60; lantern -3 -8.6; crate 10.6 3' },
      C: { name: 'Waage der Zöllner', foot: round(12.5, 1), floor: { base: G.stone, rim: G.moss, plaza: [5, G.tile] }, props: '!gearwork -8.4 -8.4 45 1.1; chain_pillar -3 -10.6; row crate 3 -10.6 7 -9 3 20; statue_broken 10.4 -5 -60; table -11 -1 90; sacks -10.4 3; barrel 11 1; bones 5 9' },
      D: { name: 'Räuberlager am Graben', foot: round(14, 1.4), floor: { base: G.dirt, rim: G.grass, depth: 4 }, props: 'tent -9.6 -7.6 45; tent -3 -12 10; sail_tent 7 -10.6 -30; row crate -12.6 0 -12 4 3; row barrel 12 -5 12.6 -1 3; weapon_rack 1.6 -12; log -6 9 20; log 7 8 -30; skull_pile 11 5; lantern -7 -11' },
    },
  },
  // Lehm, offene Gruben und schiefe Holzzeichen; hier liegt, wer keinen Stein bekam
  q_sanctum_gravedigger: {
    way: 'pfad', half: 3.8, masonry: 0, road: [G.dirt, G.field], accent: 'tree_dead',
    land: (d) => d.all(F.cliff).patches(F.forest, 20, 0.55, 81).disc(74, 60, 12, F.void, 2).disc(124, 104, 18, F.water, 2),
    side: (s, i, side, half) => { if (i % 2 === 0) s.put('gravestone', side * (half - 0.4), 0, -side * quarter + 0.3, { scale: 0.8 }); else if (i % 4 === 1) s.put('dug_earth', side * (half - 0.8), 0, 0, { scale: 0.8 }); },
    rooms: {
      S: { name: 'Leichenkarrenweg', foot: round(10.5, 1.4), floor: { base: G.dirt, rim: G.field }, props: 'cart -7 -6 40; row coffin 1 -8.6 4 -8.6 2 80; tree_dead -8.6 1; lantern 7 -6; dug_earth 7 5' },
      A: { name: 'Frische Gruben', foot: round(14, 1.8), floor: { base: G.field, rim: G.dirt, depth: 4 }, props: 'row dug_earth -10 -7 -3 -11 3 30; row coffin -7.6 -5.6 -1 -8.6 2 30; row gravestone 3 -12 9 -9 3 -20; row gravestone -13 0 -12 6 3 85; tree_dead 12 -5; dug_earth -8 9 20; bones 6 9; lantern 10 -7' },
      B: { name: 'Hütte des Totengräbers', foot: round(11.5, 1.2), floor: { base: G.dirt, rim: G.moss }, props: '!smoke_hut -7.4 -7.4 45 1.1; row coffin -1 -9.8 4 -9.6 3 85; woodpile 8.6 -5 -40; dug_earth -10 2 80; barrel -9.4 -2; candles 6 -7.6' },
      C: { name: 'Pestgrube', foot: round(13, 1.6), floor: { base: G.ash, rim: G.dirt, depth: 4 }, props: 'row skull_pile -9 -8 -2 -11.6 4 0 1.2; !giant_ribs 5 -11 -20 0.9; row bones -11 -2 -11 5 4; dug_earth 10.6 -4 -60; cart 9 6 -50; candles -6 -8' },
      D: { name: 'Kreuzweg der Namenlosen', foot: round(11.5, 1.4), floor: { base: G.field, rim: G.grass }, props: 'row gravestone -8 -7 6 -9 6 0 0.9; row gravestone -10 -2 -9 5 3 80 0.9; statue_broken 9 -4 -60; stump 7 7; dug_earth -5 8' },
      E: { name: 'Das offene Gräberfeld', foot: round(16, 1.6), floor: { base: G.field, rim: G.dirt, depth: 4, plaza: [6, G.dirt] }, props: '!tree_giant -12 -10.6 0 1; row dug_earth -5 -12 7 -12.4 3 5 1.1; row coffin -4 -9 6 -9.4 3 85; row dug_earth -13.6 -2 -12 6 2 80 1.1; row gravestone 10 -9.6 14 -2 4 -60; lantern -8 -7; lantern 12 2; row gravestone -7 13 5 13 4 180 0.9; bones 9 9; skull_pile -9 9' },
    },
  },
  // Spitzwinkliges Viertel mit undichten Dächern: Regenpfützen, runde Säle, Türme voller Bücher
  q_sanctum_books: {
    way: 'gasse', half: 3, road: [G.stone, G.shallow],
    land: (d) => d.all(F.ruin).ring(5).rect(40, 60, 62, 122, F.water, 2),
    rooms: {
      S: { name: 'Regennasser Hof', foot: box(10, 10, 4), floor: { base: G.stone, rim: G.shallow, built: true }, props: '!house_ruin -4 -11 0; statue -8.4 -4 80; bath_tub 6 -8 0 0.8; urn 8.6 -4; book_pile -8 3; lantern 7 7' },
      A: { name: 'Haus der Sprachen', foot: box(11, 12), floor: { base: G.wood, rim: G.shallow, built: true, depth: 3 }, props: 'row !bookshelf -9 -11 8.6 -11 8; row bookshelf -10 -5 -10 6 5 90; table 6 -7 -20; table 7.6 -2.6 80; candles 5 -8.6; book_pile 9 4; lectern -5 -7 30; urn 9.8 8' },
      B: { name: 'Turmstube der Rechner', foot: round(11.5), floor: { base: G.wood, rim: G.stone, built: true }, props: '!monolith -7.6 -7.6 45 1.2; row drafting_table 1 -9.6 6 -8 2 -15; book_pile -10 0; rune_stone 9.4 -3; candles 4 -7.6; row archive_shelf -9.6 3 -7 7 2 60' },
      C: { name: 'Runder Lesesaal', foot: round(17), floor: { base: G.tile, rim: G.wood, built: true, depth: 4, plaza: [7, G.shallow] }, props: '!statue_giant -11.4 -11 45 0.9; row !bookshelf -5 -15.4 6 -15 6 0; row !bookshelf -15.4 -5 -15 6 6 90; row archive_shelf 10 -12 14 -7 4 -45; row table -9 3 -7 9 2 70; row table 4 -11 9 -8 2 -30; candles 6 -10; rubble 5 11 0 1.2; rubble 11 6 0 1.3; pillar_broken 13 1; book_pile -12 9; row pillar -7 -10 -10 -7 2 0 1.2' },
      D: { name: 'Haus der Karten', foot: box(13, 12, 2), floor: { base: G.wood, rim: G.shallow, built: true, depth: 3 }, props: '!house_ruin 2 -13.6 0; row archive_shelf -11.6 -7 -11.6 6 6 90; drafting_table -5 -10.4; row bookshelf 6 -11 11 -11 3; sundial 10 -6; table 11 -1 -90; candles 9.6 0.6; book_pile -9 9; crate 11 6' },
    },
  },
  // Kaimauer im Hufeisen um ein Hafenbecken mit gesunkenen Booten
  q_sanctum_market: {
    way: 'gerade', half: 4, road: [G.stone, G.wood], accent: 'ship_rib',
    land: (d) => d.all(F.ruin).ring(5).rect(44, 40, 152, 88, F.water, 2).disc(74, 64, 26, F.water, 2),
    side: (s, i, side, half) => { s.put((['mooring', 'crate', 'net_rack', 'barrel', 'lantern'] as const)[(i + (side > 0 ? 2 : 0)) % 5]!, side * (half - 0.7), 0, -side * quarter, { scale: 0.9 }); },
    rooms: {
      S: { name: 'Lagerhaus am Kai', foot: box(10, 9), floor: { base: G.wood, rim: G.stone, built: true }, props: 'row crate -7 -7.4 -2 -7.4 4; row sacks 2 -7.4 7 -7.4 3; barrel 8.6 -4; anchor -8 2 60; lantern 8 5' },
      A: { name: 'Werft', foot: box(13, 11, 2), floor: { base: G.wood, rim: G.dirt, built: true }, props: '!ship_stern -8 -9.6 30 0.9; row ship_rib 1 -9.6 8 -9.6 4; boat 10 -5 20; woodpile -11.4 1 90; barrel -11 4; row mooring -8 10 8 10 3; prop_beam 11.6 2 90' },
      B: { name: 'Netzhof', foot: box(11, 11, 4), floor: { base: G.stone, rim: G.wood, built: true }, props: '!stilt_hut -8 -9 45; row net_rack -1 -9.8 6 -9.8 3; row fish_rack -9.8 0 -9.8 5 2 90; nets 9 -7; barrel 9.6 2; mooring 6 9.6' },
      C: { name: 'Alter Fischmarkt', foot: box(12, 13, 3), floor: { base: G.stone, rim: G.shallow, built: true, depth: 4 }, props: '!house_ruin -12.8 -6 90; !house_ruin -12.8 1 90; row table -6 -11 5 -11 4; row banner_torn -8 -12 7 -12 3; row mooring 11.2 -9 11.2 9 4; fish_rack 8 -9.6; skull_pile 7 9; barrel -9 9' },
      D: { name: 'Bootsrampe', foot: box(13, 12, 5), floor: { base: G.wood, rim: G.shallow, built: true, depth: 5 }, props: '!boat_wreck -8.6 -8.6 45 1.1; !mast -3 -10.6; row boat 4 -9.6 9 -8.6 2 70; anchor 11.4 -3 -60; net_rack -11.6 1 90; nets -10.6 5; crate 11 4; figurehead 0 -11 0' },
      E: { name: 'Hafentor', foot: box(11, 10, 3), floor: { base: G.stone, rim: G.moss, built: true }, props: '!bell_tower -8 -9 45 0.9; !gatehouse 3 -11.4 0; crate 8.6 -7; mooring -9.6 2; chain_link 9 3; lantern -7 8' },
    },
  },
  // Breite Gartenstufen übereinander, der Weg wechselt in Kehren von Rand zu Rand
  q_ash_friends: {
    way: 'gerade', half: 4, masonry: 1, road: [G.path, G.grass], accent: 'tree_twisted', via: { 'A-B': [[92, 120]], 'B-C': [[92, 74]], 'C-D': [[54, 46]], 'D-E': [[90, 24]] },
    land: (d) => d.all(F.forest).rect(5, 98, 80, 105, F.wall).rect(66, 82, 84, 105, F.wall).rect(5, 56, 40, 62, F.wall).rect(62, 56, 121, 63, F.wall).rect(5, 34, 78, 37, F.wall).rect(106, 5, 126, 142, F.void, 1.5),
    side: (s, i, side, half) => { s.put((['bush', 'statue', 'flower_bed', 'urn'] as const)[i % 4]!, side * (half - 0.7), 0, -side * quarter, { scale: 0.9 }); },
    rooms: {
      S: { name: 'Gärtnerhof', foot: box(10, 9, 3), floor: { base: G.dirt, rim: G.grass }, props: '!house_ruin -5 -10 0 0.9; bath_tub 4 -7.4; row flower_bed -8.4 1 -8.4 5 2 90; sacks 8 -5; cart 7 5 -40' },
      A: { name: 'Stufe der Rosen', foot: box(17, 9, 2), floor: { base: G.grass, rim: G.moss }, props: 'row flower_bed -14 -7.4 14 -7.4 6; row bush -12 -5.4 12 -5.4 5 0 0.8; statue -15.4 0 90 1.1; sundial 9 -4.6; garden_bench -9 7.4 180; urn 15.6 5' },
      B: { name: 'Zerbrochenes Gewächshaus', foot: box(12, 11, 2), floor: { base: G.dirt, rim: G.moss }, props: 'row !greenhouse_wall -9 -10 5 -10 4; row greenhouse_wall -11 -5 -11 5 3 90; row flower_bed -5 -7 3 -7 3; apple_tree 9 -8; bath_tub 10 -3 80; urn -8 8; rubble 10 5' },
      C: { name: 'Stufe der Obstbäume', foot: box(16, 10, 3), floor: { base: G.grass, rim: G.dirt }, props: 'row apple_tree -13 -7 12 -7 5; swing -5 -7.6 0; row beehive -14.4 -2 -14.4 3 3 90; haystack 14 -3; garden_bench 8 8 180; crate -12 7' },
      D: { name: 'Stufe der Wasserspiele', foot: box(16, 10, 2), floor: { base: G.tile, rim: G.shallow, built: true, depth: 4 }, props: 'row !statue -12 -9 12 -9 4 0 1.1; well -6 -6.8 0 1.1; well 6 -6.8 0 1.1; row pillar -14.6 -4 -14.6 6 3; row urn 14.6 -4 14.6 4 3; bush -9 8; bush 9 8' },
      E: { name: 'Belvedere', foot: niches(14), floor: { base: G.tile, rim: G.grass, built: true }, props: '!statue_giant 0 -14 0 0.9; row pillar -10 -9.4 10 -9.4 2 0 1.3; row pillar -14.6 -3 -14.6 3 2 0 1.2; garden_bench 14 0 -90; flower_bed -5 -10; flower_bed 5 -10; brazier -8 8' },
    },
  },
  // Felsnadeln im Abgrund, Stege dazwischen, in der Mitte die Sternwarte
  q_ash_runes: {
    way: 'gerade', half: 3.4, road: [G.stone, G.corrupted], accent: 'monolith',
    land: (d) => d.all(F.void).disc(28, 118, 16, F.cliff, 3).disc(106, 104, 15, F.cliff, 3).disc(98, 12, 12, F.cliff, 3).rect(0, 0, 142, 4, F.wall),
    side: (s, i, side, half) => { for (const z of [-1.55, 1.55]) s.put('bridge_rail', side * (half - 0.3), z, quarter); if (i % 3 === 1) s.put('rune_stone', side * (half - 0.7), 0, 0, { scale: 0.7 }); },
    rooms: {
      S: { name: 'Sternenfels', foot: round(10.5, 1), floor: { base: G.stone, rim: G.moss }, props: 'rune_stone -7 -6.4 45; row candles -3 -8.6 3 -8.6 3; statue_broken 7 -6 -45; lantern -8.6 2' },
      A: { name: 'Nadel des Widders', foot: round(12.5, 1.2), floor: { base: G.stone, rim: G.corrupted, depth: 4 }, props: '!monolith -8.6 -8.4 45 1.4; row rune_stone -2 -11 6 -9.6 3 0 1.1; chain_pillar -11 0; candles 9 -5; skull_pile 7 8; crystal_violet -7 8 0 0.8' },
      B: { name: 'Schmale Nadel', foot: box(9, 10, 4, 1), floor: { base: G.stone, rim: G.dirt }, props: 'obelisk -6 -7 45 1.2; drafting_table 3 -8.4 -10; candles 5.6 -7; rock -7.4 5; bones 5 7' },
      C: { name: 'Nadel der Waage', foot: round(12.5, 1.2), floor: { base: G.tile, rim: G.corrupted, depth: 4 }, props: '!gearwork -8 -8.6 45 1.2; row chain_pillar -2 -11 5 -10.4 2; row rune_stone -11.4 -2 -10 6 3 80; candles 9 -6; eclipse_shard 10 2 0 0.8' },
      D: { name: 'Nadel des Raben', foot: box(12, 12, 6, 1), floor: { base: G.stone, rim: G.corrupted, depth: 4 }, props: '!tower_ruin -8 -9 45 1.1; row rune_stone 0 -10.6 7 -9 3 -10 1.1; statue -10.8 -1 90 1.1; skull_pile 10 -3; crystal_violet 9 6; candles -9 5' },
      E: { mod: 'Sternwarte des Hofastronomen', foot: box(14, 14, 8) },
    },
  },
  // Festsäle im Karree um einen Innenhof: Teppiche, Säulen, Spiegel ohne Bild
  q_cit_crest: {
    way: 'gerade', half: 4, road: [G.tile, G.tile], accent: 'statue',
    land: (d) => d.all(F.wall).disc(66, 54, 11, F.forest, 1).rect(5, 62, 36, 107, F.void, 2),
    side: (s, i, side, half) => { s.put((['pillar', 'candle_wall', 'pillar', 'statue'] as const)[i % 4]!, side * (half - 0.6), 0, -side * quarter); },
    rooms: {
      S: { name: 'Vorhalle des Palasts', foot: box(10, 11), floor: { base: G.tile, rim: G.stone, built: true }, props: '!gatehouse -2 -12.4 0; row statue -8.6 -4 -8.6 6 2 90 1.2; candle_wall 5 -10; urn 8 -9' },
      A: { name: 'Saal der Wappen', foot: box(16, 12), floor: { base: G.tile, rim: G.stone, built: true, depth: 2 }, props: 'row !banner -13 -11 13 -11 6 0 1.3; row pillar -13 -7 13 -7 4 0 1.2; row pillar_broken -12 9 12 9 3 0 1.2; long_table 0 -8.6; brazier -14 -3; brazier 14 -3; statue -14.6 5 90' },
      C: { name: 'Ballsaal', foot: box(17, 16, 5), floor: { base: G.tile, rim: G.wood, built: true, depth: 3, plaza: [9, G.wood] }, props: '!statue_giant -12.4 -12 45 0.9; row blind_mirror -6 -15 10 -15 5 0 1.1; row blind_mirror -16 -5 -16 9 4 90 1.1; row candle_wall -3 -14.6 7 -14.6 2; row pillar 14 -10 14 9 4 0 1.2; long_table 11 -12 0; garden_bench -13 11 135; row brazier -9 -9 9 -9 2; row candles -9 13 9 13 3' },
      B: { name: 'Treppenhaus der Spiegel', foot: cross(12, 7), floor: { base: G.tile, rim: G.stone, built: true }, props: 'row blind_mirror -11 -4 -11 4 3 90; row statue 11 -4 11 4 2 -90 1.1; candle_wall -6.4 -6.2 45; urn 6 6' },
      D: { name: 'Kleiner Thronsaal', foot: niches(17, 8), floor: { base: G.tile, rim: G.stone, built: true, plaza: [7, G.wood] }, props: '!statue_giant 0 -18 0 0.9; stairs 0 -13.6 0; row banner -5 -16 5 -16 2 0 1.4; row brazier -4.4 -12.8 4.4 -12.8 2; row pillar -11 -11 11 -11 2 0 1.3; row pillar -11 11 11 11 2 0 1.3; row statue -18 -3 -18 3 2 90 1.2; row statue_broken 18 -3 18 3 2 -90; table 9 -9 -30; bones 8 8' },
    },
  },
};
