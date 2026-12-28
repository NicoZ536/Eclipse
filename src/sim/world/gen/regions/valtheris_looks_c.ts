/** Valtheris, freie Aufträge, zweiter Teil, und die Rückwege späterer Kapitel. */
import { GROUND as G, SOLID as F } from '../canvas';
import { box, cross, round, stand, type Look } from './valtheris_draw';
import { at, facing, plus } from './valtheris_plan';

const quarter = Math.PI / 2;
export const LOOKS_C: Record<string, Look> = {
  // Unter der Erde: niedrige Kapellen mit Grabnischen, verbunden durch schmale Gänge
  q_valtheris_knights: {
    half: 3, road: [G.stone, G.stone], accent: 'statue',
    land: (d) => d.all(F.wall).rect(80, 5, 84, 20, F.void).disc(28, 24, 10, F.void, 2),
    side: (s, i, side, half) => { s.put(i % 3 === 1 ? 'candle_wall' : i % 3 ? 'urn' : 'pillar', side * (half - 0.6), 0, -side * quarter, { scale: 0.9 }); },
    worldProps: '^arch 22 80 0 1; ^arch 41 60 90 1; ^arch 60 41 0 1; ^arch 80 33 70 1; ^arch 100 70 0 1',
    rooms: {
      S: { name: 'Treppe hinab zur Gruft', foot: facing(10, 10, 8), plan: 'rect tile 0 -4 3 6', props: '*stairs -6 -6 45 1.1; candle_wall -9 -1.5 60; candle_wall 5 -9; statue 7 -6 -45 1.2; row urn -8.5 3 -8.5 6 2; coffin 6.5 5 60; candles 5 6.5; rubble -4.5 7.5; skull_pile 3 8' },
      A: { name: 'Gruft des ersten Ritters', foot: plus(facing(12, 11, 7), at(round(5), 11, 0)), mark: [4.8, -6.4], plan: 'disc tile 0 0 4.6; rect tile -4 -4 2.4 4 45', props: '*statue -5.5 -5.5 45 1.7; row candle_wall -8.5 -2 -2 -8.5 2 45; row coffin 12.5 -2.5 12.5 2.5 2 90; row coffin -10 2 -10 7 2 90; row pillar -5 5.5 5.5 5.5 2 0 1.2; weapon_rack 9 -9 -30; banner_torn 1.5 -9.5 0 1.2; bones 7 6.5; candles -8 4.5; urn 9 5' },
      B: { name: 'Gebeinhaus', foot: box(11, 9), floor: { base: G.dirt, rim: G.stone }, plan: 'rect stone 0 0 11 2.4; disc ash -6 5 3', props: 'row skull_pile -9 -6.5 9 -6.5 6 0 1.3; coffin 0 -7 90; row pillar -5 -4.5 5 -4.5 2; row bones -9 3.5 -5 6.5 3; row skull_pile 6 5 9 3.5 2 0 1.2; candles -3 -6; candles 3 -6; candle_wall 10 0 -90' },
      C: { name: 'Gruft des zweiten Ritters', foot: cross(13, 7.4), mark: [0, -8.4], plan: 'rect tile 0 0 2.4 13; disc tile 0 0 4.6; disc shallow 9.6 4 2.6', props: 'statue_broken -4.5 -11 20 1.3; row brazier -5.5 -5.5 5.5 -5.5 2 0 1.1; row coffin -11 -4.5 -11 4.5 3 90; row coffin 11 -4.5 11 1 2 90; weapon_rack 4.5 -11.5; row pillar -5.5 5.5 5.5 5.5 2 0 1.2; candles -8.5 0; candle_wall -5 11.5 120; skull_pile 4.5 10' },
      E: { name: 'Halle der drei Särge', foot: facing(14, 14, 8.6), mark: [1.4, -7.8], plan: 'disc tile 0 0 6; ring corrupted 0 0 7 9', props: '*statue_giant -6.5 -6.5 45 0.95; row candle_wall -10 -2.5 -2.5 -10 2 45; coffin -9 2.5 60 1.3; coffin 8.5 -5.5 -40 1.3; coffin 6.5 7.5 -130 1.3; chain_pillar -7.5 7.5 130 1.2; row pillar 11 -11 11 11 2 0 1.6; crystal_violet -4 9.5; crystal_violet 10.5 1 0 0.9; row skull_pile 4 -11 7 -10.5 2; banner_torn 12.5 5 -90 1.3' },
      F: { name: 'Ausgang zum Schlosshof', foot: facing(11, 11, 7.8), floor: { base: G.grass, rim: G.moss }, plan: 'line path 2 0 -10 0 0 -6 -6; disc stone 0 0 4', props: '*arch -6 -6 45 1.4; tree_dead -9 0; tree_twisted 8 -8 0 0.8; row gravestone 5 5 8 3 2 -130; row gravestone -7 6 -4 8 2 140; statue 2 -9 0 1.2; bush 9 -2; lantern 6 8; candles 5.5 6.5' },
    },
  },
  // Gasse der Färber: Becken in allen Farben, Tuch quer über der Straße, vorn der Kanal
  q_valtheris_traders: {
    way: 'pfad', half: 3.8, masonry: 2, road: [G.path, G.wood], accent: 'cloth_line',
    land: (d) => d.all(F.ruin).ring(5).band([[0, 72], [60, 62], [96, 66], [112, 60]], 8, F.water, 1),
    side: (s, i, side, half) => { if (i % 3 === 0) stand(s, 'cloth_line', side * (half - 0.8), 0, quarter); else stand(s, i % 3 === 1 ? 'bath_tub' : 'barrel', side * (half - 0.8), 0, -side * quarter, { scale: 0.85 }); },
    worldProps: '~laundry 36 35 90; ~laundry 40 34 90; ~laundry 71 37 70; ~laundry 103 38 100; ~laundry 129 49 40; ~laundry 122 78 60',
    rooms: {
      S: { name: 'Tuchtor', foot: facing(10, 9, 7.8), plan: 'rect wood 0 0 10 2.6', props: '*house_ruin -6.5 -6.5 45 0.9; cloth_line 5 -8 0 1.1; bath_tub:1 -8.5 3 90 1.1; bath_tub:2 7.5 5 -120 1.1; row barrel -5 6.5 -2.5 7.5 3; sacks 8.5 -3; lantern -2 -7' },
      A: { name: 'Blaue Becken', foot: box(12, 10, 2), on: G.wood, mark: [4.6, -6], plan: 'rect shallow -6 -6 5 2.6; rect shallow -9 4 2.4 4', props: 'row bath_tub:1 -9.5 -6.5 -3 -6.5 3 0 1.4; row bath_tub:1 -9.5 3 -9.5 6.5 2 90 1.4; cloth_line 8 -9 0 1.1; cloth_line 9.5 -1.5 90 1.1; ~laundry -6 -4; row barrel 7 6.5 10 5 3; sacks -4 7.5; crate 5.5 6.5 20; urn 1.5 -8' },
      B: { name: 'Trockenplatz', foot: round(12, 0.6), floor: { base: G.dirt, rim: G.grass, depth: 4 }, plan: 'disc path 0 0 5', props: '*mast -6 -6 45 1.2; ~laundry -3 -5.5 20; ~laundry -5.5 -2 70; cloth_line 3.5 -8.5 -10 1.2; cloth_line -9 2 80 1.2; loom 7.5 -5 -50; loom -4.5 7.5 140; cloth_line 7.5 4 -110 1.1; sacks 3 8.5; fence 9.5 0.5 90; barrel 9 -2.5' },
      C: { name: 'Violette Becken', foot: facing(13, 11, 7.2), on: G.wood, mark: [5.4, -6.4], plan: 'disc corrupted -4 -4 3.6; rect corrupted 9 4 3 5; disc stone 0 0 4', props: '*smoke_hut -5.5 -5.5 45 1.4; row bath_tub:2 -10 0 -10 4 2 90 1.4; row bath_tub:2 9.5 1.5 9.5 6 2 -90 1.4; bath_tub:2 1.5 -9 0 1.2; ~laundry 7 -7; cloth_line 9.5 -9.5; row barrel -8 8 -5.5 9 3; sacks 11.5 -4; crate 4 8.5 20; pelt_rack -2 9.5 180' },
      D: { name: 'Zunfthof der Färber', foot: plus(facing(13, 13, 8), at(round(9), 4, 4)), mark: [2.4, -7.6], plan: 'disc wood 0 0 6; disc tile 0 0 3', props: '*house_ruin -6.5 -6.5 45 1.1; row bath_tub:3 -10.5 1 -9 6 2 80 1.4; row bath_tub:1 7.5 -8.5 10.5 -5.5 2 -45 1.3; bath_tub:2 6.5 6.5 -135 1.4; cloth_line 11.5 2 -90 1.2; cloth_line -1.5 11 170 1.2; ~laundry 9 2 90; banner -10.5 -1.5 60 1.4; banner -1.5 -10.5 30 1.4; loom -6 8.5 140; barrel 12 -3' },
      E: { name: 'Karawanentor', foot: facing(11, 10, 7.6), floor: { base: G.dirt, rim: G.grass }, plan: 'line path 2.4 0 0 -6 -6; rect stone 0 0 5 5', props: '*gatehouse -6 -6 45 0.9; cart -6.5 4.5 110; row sacks 5.5 -6.5 8.5 -4 2 -40; haystack 7.5 5.5 0 1.1; tent 4 -8.5 -10 0.7; crate 9 0; barrel 9.5 2; lantern -8.5 0.5; row stump -3 7.5 0 8 2' },
    },
  },
  // Schneise quer durch die Stadt: eingetretene Häuser rechts und links, in der Mitte Fußspuren groß wie Teiche
  q_valtheris_giant: {
    way: 'gerade', half: 6, masonry: 0, road: [G.dirt, G.stone], accent: 'house_ruin',
    land: (d) => d.all(F.ruin).ring(5).patches(F.void, 13, 0.8, 71),
    side: (s, i, side, half) => { s.put((['rubble', 'wall_ruin', 'rubble', 'log'] as const)[i % 4]!, side * (half - 1), 0, i, { scale: 1.1 }); },
    rooms: {
      S: { name: 'Eingedrücktes Stadttor', foot: facing(10, 10, 8, 0.8), floor: { base: G.dirt, rim: G.stone }, plan: 'disc stone -4 -4 4; disc shallow 5 5 2.6', props: '*gatehouse -7 -7 45 0.85; rubble -1 -8 0 1.4; rubble -8.5 -0.5 0 1.4; pillar_broken 5 -6.5 30; cart -5.5 6 70 0.9; bones 3 7.5; log 8.5 -2 70; urn 7.5 6' },
      A: { name: 'Zertretene Häuser', foot: facing(14, 13, 7.6, 1.4), floor: { base: G.dirt, rim: G.stone, depth: 4 }, mark: [5.6, -6.6], plan: 'disc shallow 1 8 3.4; rect wood -7 5 4 3 20; rect wood 8 -6 4 3 -15', props: '*house_ruin -6 -6 45 1.1; bunk -8 3.5 20; table -5.5 6.5 40; wall_ruin -10.5 7 90 1.1; row rubble -2 -9.5 1.5 -10 2 0 1.6; row rubble 10.5 0 9 5.5 2 0 1.6; hearth 11 -8.5 -40 0.9; bath_tub:0 7.5 -4 -30; pillar_broken 6 6.5 40; log -10.5 -0.5 100; child_bed 9.5 -5.5 -10' },
      B: { name: 'Fußabdruck', foot: round(12, 1.4), on: G.dirt, plan: 'disc shallow 0 0 5; disc shallow -4 -5.4 1.8; disc shallow 0 -6.6 1.8; disc shallow 4 -5.4 1.8', props: 'row rubble -8.5 -3 -5 -8 3 0 1.3; row rubble 5.5 -7.5 8.5 -3 2 0 1.3; *wall_ruin -9.5 -6 50 1.1; cart -7.5 4 85; log 7 4 -50 1.1; pillar_broken -3 8.5 160; rubble 4.5 8 0 1.3; row reeds 4 3 -3 4 3' },
      C: { name: 'Halbes Rathaus', foot: facing(13, 13, 7.6, 1), floor: { base: G.stone, rim: G.dirt }, mark: [5.4, -6.8], plan: 'rect tile -3 -3 7 5 45; disc dirt 7 7 5', props: '*statue_giant -6 -6 45 0.95; row pillar -10 -0.5 -0.5 -10 2 0 1.4; row pillar_broken -10.5 4 -9 8 2 0 1.2; row pillar 6.5 -11.5 11 -11.5 2 0 1.3; row rubble 5.5 5.5 9 3 2 0 1.6; long_table 9.5 -5 -60; banner_torn 12 -8 -60 1.4; row garden_bench -6 6 -3 8.5 2 140; rubble 3 10 0 1.4; bookshelf 11.5 0 -90' },
      E: { name: 'Platz der eingestürzten Türme', foot: round(16, 1.2), floor: { base: G.stone, rim: G.dirt, depth: 4 }, mark: [6.6, -6.6], plan: 'disc dirt 0 0 7; disc shallow 0 0 3.4; disc shallow -7 7 2.6', props: '*tower_ruin -7.5 -7.5 45 1.5; *tower_ruin 1.5 -14 10 1.1; *bell_tower -14 1.5 80 0.9; row rubble -10.5 -1.5 -9 5 2 0 1.7; rubble 3.5 -10.5 0 1.7; row rubble 10.5 -3 9.5 4 2 0 1.6; bell_frame 7.5 7.5 -130; wall_ruin 12.5 -6 -70 1.2; cart -5 10 150; bones 1 11; pillar_broken -9 9 130 1.2; blocks 10 9 30' },
    },
  },
  // Schneckengang: Der Lauf beginnt mitten an der großen Esse und dreht sich durch die Werkstätten nach außen
  q_valtheris_tools: {
    way: 'pfad', half: 3.6, masonry: 2, road: [G.ash, G.stone], accent: 'forge_ruin',
    land: (d) => d.all(F.ruin).ring(5).band([[34, 20], [30, 66], [42, 108]], 8, F.water, 1),
    side: (s, i, side, half) => { stand(s, (['charcoal_kiln', 'barrel', 'cold_forge', 'crate', 'torch'] as const)[i % 5]!, side * (half - (i % 5 === 0 || i % 5 === 2 ? 0.2 : 0.6)), 0, -side * quarter, { scale: 0.75, inSolid: true }); },
    worldProps: '^arch 70 47 0 1.1; ^arch 92 28 100 1.1; ^arch 118 56 10 1.1; ^arch 98 95 60 1.1',
    rooms: {
      S: { name: 'Die große Esse', foot: round(11.5), plan: 'disc ash -3 -3 6; ring tile 0 0 0 3', props: '*forge_ruin -6.5 -6.5 45 1.2; bellows -9.5 -1 70; row blocks 1 -9 4 -8.5 2 -10; anvil 6 -6 -40 1.2; coal_heap 8 1 0 0.7; barrel -8.5 4; row crate -6 7 -3.5 8.5 2 30; brazier 5.5 6.5' },
      A: { name: 'Werkstatt der Zangenmacher', foot: facing(12, 11, 7), mark: [4.8, -6.4], plan: 'disc ash -4 -4 4; rect wood 9 0 3 7', props: '*cold_forge -5.5 -5.5 45 1.3; row weapon_rack 1 -9.5 8 -9.5 3; row table 9.5 -4 9.5 2 2 -90; bellows -9.5 -0.5 80; row chain_link -8.5 4 -6 7.5 2 60 0.9; anvil -5 3 60; row barrel 6 7.5 8.5 6.5 3; brazier 11 -8; candles 9.5 -1; crate -1.5 8.5 20' },
      C: { name: 'Hammerwerk', foot: facing(13, 11, 7.4), mark: [5.4, -6.6], plan: 'disc ash 0 0 4.4; line ash 2 -5 -5 5 6', props: '*drop_hammer -6 -6 45 1.5; trip_hammer -9.5 2.5 80 1.1; trip_hammer 2 -9 10; gearwork 12 -3 -90; row blocks 6 5 8.5 3 2 -40; row barrel -11 7 -8 9.5 3; pipes 8 -10; log 3 8.5 20; coal_heap -4 8 0 0.7; chain_pillar 10.5 5 -110' },
      D: { name: 'Schwertfegerhof', foot: facing(13, 13, 7.8), mark: [2.4, -7.4], plan: 'disc tile 0 0 6; disc ash -5 -5 3.6; rect wood -11 5 2.4 6', props: '*forge_ruin -6 -6 45 1.3; row weapon_rack -11.5 1 -11.5 9 4 90; row weapon_rack 5 -12 11 -12 3; millstone 8.5 -6 -50 1.1; anvil -7 1.5 70; anvil 1.5 -9.5 20; bath_tub:0 -8.5 4.5 80; row statue 12 -3 12 4 2 -90 1.1; brazier 6 6 0 1.2; row urn -5 8.5 -2 10 2; crate 5 9.5 20' },
      E: { name: 'Tor der Schmiedezunft', foot: facing(11, 11, 7.6), plan: 'line tile 2.4 0 0 -6 -6; disc ash 5 5 3', props: '*gatehouse -6 -6 45 0.95; row chain_pillar -9 1 1 -9 2 45; anchor -5.5 5.5 130; chain_link 6 5 -40; anvil 6.5 -5 -40 1.3; cart 8 5.5 -40 0.9; brazier 9 -2; barrel -8.5 6' },
    },
  },
  // Felsnase über der Tiefe; der Weg windet sich zum Glockenturm hinauf
  q_valtheris_beacon: {
    way: 'pfad', half: 4, masonry: 0, road: [G.path, G.grass], accent: 'rock_large',
    land: (d) => d.all(F.void).band([[22, 150], [70, 128], [92, 88], [46, 68], [62, 24]], 18, F.cliff, 3).rect(0, 0, 122, 9, F.void),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('fence', side * (half - 0.4), 0, quarter); else if (i % 3 === 1) s.put('rock', side * (half - 0.7), 0, 0, { scale: 0.8 }); else if (side > 0) s.put('lantern', half - 0.6, 0); },
    worldProps: '^sun_gate 48 129 80 1.2; ^arch_broken 80 106 20 1.2; ^arch 66 77 60 1.1; ^arch 54 47 10 1.2',
    rooms: {
      S: { name: 'Fuß des Hügels', foot: round(10.5, 1.2), floor: { base: G.grass, rim: G.moss }, plan: 'line path 2 0 0 10 -2; disc dirt 0 0 4', props: '*tree_dead -6.5 -6.5 0 1.3; rock_large 1 -9 0 0.9; row fence -9 -1 -8 4 2 80; log -4 6.5 130; bush 6.5 5; rock 7.5 -5; lantern 5.5 -6; bush -1.5 8.5' },
      A: { name: 'Windschiefe Obstwiese', foot: round(13, 1.4), floor: { base: G.grass, rim: G.moss }, mark: [6, -6.2], plan: 'disc path 2 2 4.4; disc field -7 5 3', props: '*apple_tree -5.5 -5.5 0 1.3; apple_tree -1 -10 0 1.1; apple_tree -10.5 -1 0 1.1; apple_tree 9.5 -5; row beehive -9 4.5 -6 8.5 3 130; woodpile 10 1 -90; swing 2 -8.5; row fence -3 10.5 3 11 2 170; garden_bench 5.5 6.5 -140; stump 8 5.5; hen -4 5.5' },
      B: { name: 'Aussichtsfels', foot: round(11, 1.4), floor: { base: G.stone, rim: G.grass }, plan: 'disc grass -4 -4 4; disc #void 8.6 5 3', props: '*rock_large -6 -6 0 1.6; telescope 5.5 -5.5 135 0.8; garden_bench 2 -8; bridge_rail 6 8 140; tree_dead -9 1; rock 8 -2; campfire -5 5; row log -7.5 3.5 -3 7.5 2 60 0.7; urn 3.5 8' },
      C: { name: 'Hof des Glöckners', foot: round(12.5, 1), floor: { base: G.dirt, rim: G.grass, depth: 4 }, mark: [5.4, -6], plan: 'rect stone -4 -4 3 5 45; disc grass 6 7 4', props: '*house_ruin -6.5 -6.5 45; bell_frame -9.5 1.5 80 0.9; woodpile 1.5 -10; haystack 9 -4 0 1.1; row fence 6 9 10 4 2 -45; hen 6 5.5; hen 4.5 6.5; anvil -5 5 130; well -3 8.5 160 0.8; barrel -8.5 5; lantern 8.5 1' },
      E: { name: 'Der Glockenhügel', foot: round(17, 1.2), floor: { base: G.grass, rim: G.moss, depth: 4 }, mark: [6.6, -7.4], plan: 'disc stone 0 0 7.6; ring path 0 0 0 3; line path 2 0 0 -7 -7', props: '*bell_tower -7.5 -7.5 45 1.5; row pillar_broken -12 -2 -2 -12 2 45 1.3; fire_bowl 8.5 7.5; row garden_bench 10.5 -4 12 0 2 -80; tent -11 7 120 0.95; row log -8 9.5 -4.5 11.5 2 150 0.9; *rock_large 5 -15 0 1.4; *rock_large -15 5 0 1.4; row lantern -9.5 2 2 -9.5 2; cart 11.5 9 -130; crate 13 4 20; bush 1 13' },
    },
  },
  // Vier lange Lagerhallen Wand an Wand, jede nur durch eine Tür mit der nächsten verbunden
  q_valtheris_shields: {
    way: 'gerade', half: 3, road: [G.stone, G.wood], accent: 'banner',
    land: (d) => d.all(F.wall).rect(38, 80, 112, 122, F.ruin).rect(44, 88, 104, 112, F.forest, 1.5), via: { 'A-B': [[40, 50], [40, 42]], 'B-C': [[76, 42], [76, 50]], 'C-D': [[112, 50], [112, 42]] },
    side: (s, i, side, half) => { s.put(i % 2 ? 'torch' : 'banner', side * (half - 0.4), 0, -side * quarter, { scale: 0.9 }); },
    rooms: {
      S: { name: 'Laderampe', foot: box(10, 10), floor: { base: G.dirt, rim: G.stone }, plan: 'rect wood 0 -5.6 10 3.4; rect stone 0 0 3 10', props: '*crane -6.5 -7 45 0.9; row crate 4 -8.5 7.5 -8.5 2 0 1.1; cart 7 -4 60 0.9; row sacks -8.5 3 -8.5 6 2 90; barrel 8.5 1; row crate 6 6 8 7.5 2 20; lantern -5 6.5' },
      A: { name: 'Halle der Schilde', foot: box(10, 21), on: G.wood, mark: [2.6, -8], plan: 'rect tile 0 0 2.6 21; rect stone -7 -8 3 4; rect stone 7 8 3 4', props: 'row !weapon_rack -9 -18 -9 18 9 90; *statue_giant -5.5 -9.5 60 0.8; row pillar -5 -16 -5 16 3 0 1.3; row pillar 5 -14 5 16 3 0 1.3; banner 0 -20 0 1.6; row crate 8.5 -18 8.5 -14 3; row crate 6.5 7.5 8.5 10 3; long_table 7.5 -7 90; anvil -6 7 60; millstone 7 0.5 -90 0.9; barrel -7 12; barrel 8 17' },
      B: { name: 'Halle der Speere', foot: box(10, 19), plan: 'rect wood 0 -10 10 4; rect wood 0 11 10 4', props: 'row !weapon_rack -7 -18 7 -18 4; row weapon_rack -9 -12 -9 -6 3 90; row weapon_rack -9 7 -9 14 3 90; row weapon_rack 9 7 9 14 3 -90; row stump -4 -9 4 -9 3; row stump -4 -12 4 -12 3; row brazier -5 -5.5 5 5.5 2 0 1.1; row barrel 8.5 -14 8.5 -8 5; row prop_beam -3 12.5 3 12.5 2; row log -3 16 3 16 2 90 0.9' },
      C: { name: 'Rüstkammer', foot: box(10, 21), on: G.tile, mark: [2.4, -7.6], plan: 'rect stone 0 0 3 21; disc wood 0 0 5', props: 'row !statue -9 -18 -9 -6 4 90 1.3; row !statue 9 -18 9 -11 3 -90 1.3; row statue -9 6 -9 17 4 90 1.3; row statue 9 6 9 17 4 -90 1.3; row brazier -5 -5 5 -5 2 0 1.2; row weapon_rack -3 -20 3 -20 2; row table -5 10 -5 13 2 90; candles -5 8; row urn 5 9 5 14 3 0 1.2; banner -5.5 -20 0 1.4; banner 5.5 -20 0 1.4' },
      D: { name: 'Kammer des Zeugmeisters', foot: facing(13, 17, 8.4), on: G.wood, mark: [4.6, -7.6], plan: 'disc stone 0 0 5.6; rect tile -5 -5 3 6 45; rect tile 0 12 6 4', props: '*drop_hammer -6.5 -6.5 45 1.4; row archive_shelf 2 -16 10 -16 4; row weapon_rack -12 1 -12 13 5 90; table 8.5 -9 -40 1.2; candles 10 -8; book_pile 7 -11; row crate 12 -4 12 1 4 80; chain_pillar 9 6 -110 1.2; row pillar -6 11 6 11 2 0 1.4; banner 12 11 -90 1.4; millstone -7.5 7.5 60; row barrel -4 15.5 2 15.5 4' },
      E: { name: 'Hoftor des Zeughauses', foot: facing(11, 11, 7.8), floor: { base: G.dirt, rim: G.grass }, plan: 'disc stone 0 0 4; disc ash -5 5 3', props: '*house_ruin -6.5 -6.5 45 0.95; row stump 5 -7 8.5 -5 2 0 1.1; weapon_rack 9 -8 -40; cart 7 5.5 -40 0.9; row fence -9.5 1 -9.5 5 2 90; anvil -5 5.5 130; torch -1.5 -8.5; haystack 1 9 0 0.9' },
    },
  },
  // Breite Handelsstraße im flachen Bogen: hinten die Mauer mit Türmen, vorn der Stadtgraben
  q_valtheris_corvin: {
    way: 'pfad', half: 5, masonry: 0, road: [G.path, G.dirt], accent: 'cart',
    land: (d) => d.all(F.forest).rect(0, 0, 172, 16, F.wall).band([[0, 72], [60, 66], [104, 64], [122, 98]], 9, F.water, 1.5),
    side: (s, i, side, half) => { if (i % 4 === 1) stand(s, 'cart', side * (half - 1), 0, 0.5 + i, { scale: 0.8 }); else if (i % 4 === 3) stand(s, side > 0 ? 'mooring' : 'gravestone', side * (half - 0.6), 0); },
    worldProps: '^toll_bar 35 38 100 1.6; ^toll_bar 104 32 80 1.6; cart 69 30 80; ^arch_broken 137 52 40 1.4',
    rooms: {
      S: { name: 'Alter Schlagbaum', foot: facing(10, 9, 7.8, 0.6), floor: { base: G.dirt, rim: G.grass }, plan: 'line path 3 0 0 10 -2; disc stone -4 -4 3.4', props: '*house_ruin -6.5 -6.5 45 0.85; toll_bar 5.5 -5 -10 0.8; barrel 8.5 -4; cart -5.5 5 70 0.9; fence 1 -8; lantern -1.5 -7; tree_dead 7.5 6; stump -1 7.5' },
      A: { name: 'Überfallener Wagenzug', foot: box(13, 10, 5, 1), floor: { base: G.dirt, rim: G.grass }, mark: [5.6, -6], plan: 'line path 3 -13 1 13 -1; disc ash -6 -5 3', props: '*cart -6.5 -6 30 1.4; cart -1 -8.5 100 1.1; cart 9.5 -4 -60 1.1; cart -6.5 5.5 160; row crate 5.5 4.5 7.5 6 2 30; crate -3.5 -5.5 60; row barrel -10.5 -1 -9.5 1.5 3; sacks -4 7; banner_torn 2.5 -9.5 0 1.4; bones 3 7; skull_pile 8 1.5; tree_dead 11 6' },
      B: { name: 'Rasthof zum leeren Beutel', foot: facing(12, 11, 7.6, 0.4), floor: { base: G.stone, rim: G.dirt, depth: 3 }, plan: 'rect wood -4 -4 3 5 45; disc grass 7 7 4', props: '*house_ruin -6 -6 45 1.15; row long_table 5.5 -6 8.5 -3.5 2 -45 0.9; row stump 3.5 -7.5 9.5 -1.5 2; row barrel -10.5 0 -10.5 3 3; cask -7.5 5 110 0.8; well 6.5 6 -140 0.9; bath_tub:0 -3 8.5 170; ~lamp_line 6 -7 -45; lantern -1.5 -7.5; haystack 10 -7.5 0 0.9' },
      C: { name: 'Waage der Zöllner', foot: round(12.5, 0.8), floor: { base: G.stone, rim: G.moss }, mark: [5.8, -5.8], plan: 'disc tile 0 0 5; disc tile -5 -5 3', props: '*gearwork -5.5 -5.5 45 1.4; row chain_pillar -9 -1.5 -1.5 -9 2 45 1.1; row crate 8.5 -5 10.5 -1.5 3 -30 1.1; table -9 3.5 100; book_pile -8.5 5; row sacks -6 7.5 -3 9.5 2 150; row barrel 6 7 8.5 5 3; ore_cart 3 9 170; statue_broken 3.5 -10 -10; urn 10 2' },
      D: { name: 'Räuberlager am Graben', foot: round(14, 1.2), floor: { base: G.dirt, rim: G.grass, depth: 4 }, mark: [5.8, -7], plan: 'disc ash 0 0 4; ring path 0 0 5 7.4; disc shallow 9 8 3', props: '*sail_tent -7 -7 45 1.5; tent -11 1.5 100 0.9; tent 1.5 -11 10 0.9; tent 11.5 -3 -80 0.9; row crate -8.5 5.5 -6 9 3 40; row barrel 10 2 9 5 3; campfire 5.5 4.5; row log 7.5 3 4 7.5 2 40 0.8; weapon_rack -2 -10 20; cage -1.5 10.5 170; skull_pile -11 5; ~lamp_line -4 -9 30; boat 11 9.5 40' },
    },
  },
  // Lehm, offene Gruben und schiefe Holzzeichen; hier liegt, wer keinen Stein bekam
  q_sanctum_gravedigger: {
    way: 'pfad', half: 3.8, masonry: 0, road: [G.dirt, G.ash], accent: 'tree_dead',
    land: (d) => d.all(F.cliff).patches(F.forest, 20, 0.55, 81).disc(74, 60, 12, F.void, 2).disc(124, 104, 18, F.water, 2),
    side: (s, i, side, half) => { if (i % 2 === 0) s.put('gravestone', side * (half - 0.4), 0, -side * quarter + 0.3, { scale: 0.8 }); else if (i % 4 === 1) s.put('dug_earth', side * (half - 0.8), 0, 0, { scale: 0.8 }); },
    worldProps: '^arch_broken 38 32 60 1.2; ^arch_broken 108 40 40 1.2; ^arch_broken 66 92 110 1.2',
    rooms: {
      S: { name: 'Leichenkarrenweg', foot: round(10.5, 1.2), floor: { base: G.dirt, rim: G.ash }, plan: 'line path 1.8 -4 -4 0 0 8 4', props: '*tree_dead -6.5 -6.5 0 1.3; cart 6.5 -5 40 0.9; coffin 2 -8 80; row gravestone -8.5 0 -7 4.5 2 80; dug_earth 5.5 5.5 30; coffin 7.5 4 40; lantern -1.5 -7.5; bones -3 7' },
      A: { name: 'Frische Gruben', foot: round(14, 1.6), floor: { base: G.dirt, rim: G.ash, depth: 4 }, mark: [6.2, -6.4], plan: 'rect #void -8 3 2.4 1.4 -30; rect #void 8 5 2.4 1.4 25; rect #void 1 -9.4 2.4 1.4 0; disc ash 0 0 4', props: '*tree_dead -6.5 -6.5 0 1.4; row dug_earth -10.5 0.5 -5 6 2 60 1.1; dug_earth 10.5 3 -60 1.1; dug_earth -2 -10.5 0 1.1; coffin -5 2 60; coffin 5 5 -40; row gravestone 9 -8 12 -3 3 -50; row gravestone -12 -4 -11.5 4 3 85; lantern 4 -10; lantern -8 8; cart -2 11 160 0.9; bones 5.5 8.5' },
      B: { name: 'Hütte des Totengräbers', foot: round(11.5, 1), floor: { base: G.dirt, rim: G.moss }, plan: 'rect wood -4 -4 3 3 45; disc grass 6 6 4', props: '*smoke_hut -6 -6 45 1.4; row coffin 1 -9 5 -8.5 2 85; woodpile -9 1.5 90; dug_earth 7 -4.5 -50; table -1.5 -7 20; candles 7.5 0; row gravestone 5 5.5 8 4 2 -140 0.9; barrel -7 5; garden_bench -3 7.5 150; tree_dead 9 7' },
      C: { name: 'Pestgrube', foot: round(13, 1.4), floor: { base: G.ash, rim: G.dirt, depth: 4 }, mark: [6, -6], plan: 'disc #void -7 -1 3; disc corrupted -5 -3 6; disc dirt 5 5 4', props: '*giant_skull -6 -9.5 30 0.7; row skull_pile -10.5 3 -6 5.5 3 0 1.4; row skull_pile 0 -8.5 3 -9.5 2 0 1.3; row bones -3 4 0 8 3; dug_earth 9.5 -3 -70; cart 7.5 6 -50; row candles -3.5 -5 -3.5 2 2; fence -10.5 -3 80; bones 4.5 9; tree_dead 10.5 2' },
      D: { name: 'Kreuzweg der Namenlosen', foot: round(11.5, 1.2), floor: { base: G.grass, rim: G.dirt }, plan: 'line path 1.8 -10 0 10 0; line path 1.8 0 -10 0 10', props: '*statue_broken -5.5 -5.5 45 1.6; row gravestone -9 -3.5 -3.5 -9 3 45; row gravestone 5 -8 8.5 -4 3 -45; row gravestone -8 5 -5 8 2 135; row gravestone 5 7 8 4 2 -135; candles -3 -5; stump 7.5 -1.5; bush -9 2; dug_earth 3 9' },
      E: { name: 'Das offene Gräberfeld', foot: round(16, 1.4), floor: { base: G.dirt, rim: G.ash, depth: 4 }, mark: [6.6, -7.2], plan: 'disc ash 0 0 6; rect #void -10 5 2.6 1.4 30; rect #void 10 6 2.6 1.4 -30; rect #void 5 -12.6 2.6 1.4 -10', props: '*tree_giant -7.5 -7.5 0 1.2; row coffin -10.5 -2 -10 2 2 80; coffin 0 -11 80; row dug_earth -12 8 -7.5 9.5 2 60 1.1; dug_earth 8 -11 -20 1.2; dug_earth 12.5 3.5 -70 1.2; row gravestone 10.5 -7 13.5 -2 3 -60; row gravestone -5 13 3 13.5 4 175 0.9; lantern -4 -9; lantern 7.5 7.5; cart 5 10.5 -150 0.9; skull_pile -5 8' },
    },
  },
  // Spitzwinkliges Viertel mit undichten Dächern: Regenpfützen, runde Säle, Türme voller Bücher
  q_sanctum_books: {
    way: 'gasse', half: 3, road: [G.stone, G.shallow],
    land: (d) => d.all(F.ruin).ring(5).rect(40, 60, 62, 122, F.water, 2),
    worldProps: '^arch 22 85 0 1.1; ^arch 36 46 0 1.1; ^arch 69 41 90 1.1; ^arch 83 78 0 1.1',
    rooms: {
      S: { name: 'Regennasser Hof', foot: facing(10, 10, 8), plan: 'disc shallow 5 5 3; disc shallow -7 4 2; rect tile 0 -5 3 5', props: '*house_ruin -6.5 -6.5 45 0.95; statue 5.5 -7.5 -20 1.1; bath_tub:0 8 -4 -60 0.8; row book_pile -8.5 1 -5 7 2; urn 2 -8; lantern -2 -7.5; barrel 7.5 2' },
      A: { name: 'Haus der Sprachen', foot: facing(11, 12, 6.8), on: G.wood, mark: [4.6, -6.6], plan: 'disc tile 0 0 4; disc shallow 7 6 2.6', props: '*archive_shelf -5.5 -5.5 45 1.2; row !bookshelf 1.5 -11 9.5 -11 4; row !bookshelf -10 1.5 -10 10.5 5 90; row lectern 8.5 -6 8.5 -2 2 -80; table -5.5 5 60; row bookshelf -5.5 8.5 -1 8.5 2 180; bath_tub:0 7 5.5 0 0.8; candles -7 3; candles 6.5 -8.5; book_pile 9 2' },
      B: { name: 'Turmstube der Rechner', foot: round(11.5), on: G.wood, plan: 'disc tile 0 0 5; ring corrupted 0 0 2 3', props: '*telescope -5.5 -5.5 45 1.2; row drafting_table 0 -8.5 5 -7 2 -10; row drafting_table -8.5 1 -7 5.5 2 75; row archive_shelf 8 -4.5 9 0 2 -70; rune_stone 6 6 -130; book_pile -4 7.5; candles 7 -6.5; candles -7.5 -1.5; blind_mirror 3 8.5 170' },
      C: { name: 'Runder Lesesaal', foot: plus(facing(16, 16, 10), at(round(10), 6, 6)), on: G.wood, mark: [2, -8.6], plan: 'disc tile 0 0 8; disc shallow 0 0 4; ring stone 0 0 8 9.4', props: '*statue_giant -7.5 -7.5 45; row bookshelf -11.5 -1.5 -11.5 6 4 90; bookshelf -1.5 -11.5; row !bookshelf 5 -15 14 -15 5; row !bookshelf -15 5 -15 14 5 90; row archive_shelf 9.5 -9 9.5 -4 2 90; row archive_shelf -8.5 9.5 -3.5 9.5 2; row table 13 -10 13 -4 2 -90; table -7 12.5 170; row pillar 8.5 6 6 8.5 2 0 1.3; row rubble 11 9 9 11.5 2 0 1.3; candles 13 -7; book_pile -4.5 7.5; lectern 7.5 -7 -45; bath_tub:0 3 11 0 0.8' },
      D: { name: 'Haus der Karten', foot: facing(13, 12, 7.4), on: G.wood, mark: [5, -6.8], plan: 'disc tile 0 0 5; disc shallow -7 6 2.6', props: '*archive_shelf -5.5 -5.5 45 1.3; row drafting_table 8.5 -8 10.5 -4 2 -60; row !archive_shelf 1.5 -11 6 -11 2; row !archive_shelf -12 1 -12 9.5 3 90; sundial 7.5 1; row table 6 7 9.5 5 2 -150; easel -4.5 8 160; easel 11.5 1.5 -90; candles 7 -9.5; book_pile -8.5 1.5; bath_tub:0 -7 6 0 0.8; mast 11 9 -130 0.7' },
    },
  },
  // Kaimauer im Hufeisen um ein Hafenbecken mit gesunkenen Booten
  q_sanctum_market: {
    way: 'gerade', half: 4, road: [G.stone, G.wood], accent: 'ship_rib',
    land: (d) => d.all(F.ruin).ring(5).rect(44, 40, 152, 88, F.water, 2).disc(74, 64, 26, F.water, 2),
    side: (s, i, side, half) => { stand(s, (['mooring', 'crate', 'net_rack', 'barrel', 'lantern'] as const)[(i + (side > 0 ? 2 : 0)) % 5]!, side * (half - 0.7), 0, -side * quarter, { scale: 0.9 }); },
    worldProps: '^sun_gate 110 21 90 1.2; ^arch 68 23 90 1.2; ^arch 35 44 30 1.2; ^arch 38 83 -35 1.2; ^arch 76 105 80 1.2',
    rooms: {
      S: { name: 'Lagerhaus am Kai', foot: box(10, 9), on: G.wood, plan: 'rect stone 0 0 10 2.6', props: '*crane -6.5 -7 45 0.9; row crate -2 -7.5 2 -7.5 3 0 1.1; row sacks 5 -7 8 -6 2; row crate -8.5 1.5 -8.5 5 2 90; anchor 6 5.5 -130 0.9; barrel 8.5 0; nets -4 6.5; lantern 2.5 6.5' },
      A: { name: 'Werft', foot: facing(13, 11, 7.6), on: G.wood, mark: [6, -6.6], plan: 'rect #water 3 9.6 8 2; rect dirt -4 -4 4 5 45', props: '*ship_stern -6 -6 45 0.85; row ship_rib -11 1.5 -11 7 3 90; row ship_rib 1 -10 5 -10 2; boat 9.5 -4 30; woodpile 11.5 0.5 -90; crane 10.5 -8.5 -40 0.8; row mooring -5 7 9 7 3; anvil -5.5 4 60; barrel -8.5 9; prop_beam 8.5 4 -90' },
      B: { name: 'Netzhof', foot: facing(11, 11, 7.4), plan: 'rect wood -4 -4 3.4 4 45; disc shallow 6 6 3', props: '*stilt_hut -6 -6 45 1.1; row net_rack 0 -9.5 7 -9.5 2; net_rack -9.5 3 90; row fish_rack 9.5 -5 9.5 0 2 -90; nets -5 5.5 40; boat 5.5 6.5 60 0.9; barrel -7.5 7; mooring 1 9.5; lantern -1.5 -7.5' },
      C: { name: 'Alter Fischmarkt', foot: facing(12, 13, 7.6), mark: [5, -6.8], plan: 'rect wood -9 6 3 5; rect wood 6 -10 5 3; disc shallow 6 7 3.4', props: '*house_ruin -6 -6 45; row long_table 4 -11 9 -11 2 0 0.9; row long_table -10.5 3 -10.5 8 2 90 0.9; cloth_line 6 -12.5 0 1.1; ~bunting 4 -9.5; ~bunting -9 5 90; row fish_rack 10 -7 10 -3 2 -90; row mooring 11 1 11 10 3; cask -5 9.5 150 0.8; row barrel -8.5 11 -6 11.5 3; skull_pile 5 5.5; bath_tub:0 4 10' },
      D: { name: 'Bootsrampe', foot: facing(13, 12, 7.8), on: G.wood, mark: [5.6, -6.8], plan: 'rect #water 11 6 3 6; rect shallow 7.4 7 2 5; disc stone 0 0 4', props: '*boat_wreck -6 -6 45 1.3; mast -1.5 -9.5 10; boat 10 -6.5 40; boat 6 5.5 80; row net_rack -11.5 2 -11.5 6 2 90; figurehead 2.5 -10 -10 1.1; anchor -5.5 6 130; nets -7.5 8; row crate -3 9.5 0 10 2 20; mooring 8 0; chain_link -9.5 0 60 0.8' },
      E: { name: 'Hafentor', foot: facing(11, 10, 7.6), plan: 'line wood 2.4 0 0 -6 -6; rect #water 7 8.6 4 2', props: '*bell_tower -6 -6 45; row banner -9 -0.5 -0.5 -9 2 45 1.3; crate 7.5 -6; crate 9 -4.5 30; row mooring 4 5.5 9 5.5 2; chain_link -6 5.5 130 0.8; anchor 8.5 0 -80 0.9; lantern -4 7.5; barrel -8.5 3' },
    },
  },
  // Breite Gartenstufen übereinander, der Weg wechselt in Kehren von Rand zu Rand
  q_ash_friends: {
    way: 'gerade', half: 4, masonry: 1, road: [G.path, G.grass], accent: 'tree_twisted', via: { 'A-B': [[92, 120]], 'B-C': [[92, 74]], 'C-D': [[54, 46]], 'D-E': [[90, 24]] },
    land: (d) => d.all(F.forest).rect(5, 98, 80, 105, F.wall).rect(66, 82, 84, 105, F.wall).rect(5, 56, 40, 62, F.wall).rect(62, 56, 121, 63, F.wall).rect(5, 34, 78, 37, F.wall).rect(106, 5, 126, 142, F.void, 1.5),
    side: (s, i, side, half) => { s.put((['bush', 'statue', 'flower_bed', 'urn'] as const)[i % 4]!, side * (half - 0.7), 0, -side * quarter, { scale: 0.9 }); },
    worldProps: '^sun_gate 40 120 90 1.3; ^sun_gate 92 107 0 1.3; ^sun_gate 74 74 90 1.3; ^sun_gate 72 46 90 1.3; ^sun_gate 64 24 90 1.3',
    rooms: {
      S: { name: 'Gärtnerhof', foot: facing(10, 9, 7.8), floor: { base: G.dirt, rim: G.grass }, plan: 'rect field -4 5 4 2.4; rect path 0 0 10 2.4', props: '*house_ruin -6.5 -6.5 45 0.85; bath_tub:0 2 -7.5 0 0.9; row flower_bed 5 -7.5 8 -6.5 2 -15; flower_bed -8.5 2 90; sacks 8 -2.5; cart 6.5 5.5 -40 0.9; row ~wheat -7 5 -2 5 3; lantern -1.5 -7' },
      A: { name: 'Stufe der Rosen', foot: box(17, 9, 2), on: G.grass, mark: [3.6, -5.8], plan: 'rect path 0 0 17 2; disc stone 0 0 4; disc stone -9 -5 3', props: '*sun_gate -4.5 -6.5 20 1.3; row flower_bed -14 -7.5 -8 -7.5 3; row flower_bed 7 -7.5 14 -7.5 3; row flower_bed -14 5.5 -5.5 5.5 4 180; row flower_bed 5.5 5.5 14 5.5 4 180; statue -9 -5 0 1.2; sundial 7.5 -5; garden_bench -9 -4; row bush -15.5 -3 -15.5 3 3 0 0.9; garden_bench 11.5 -4; row bush 15.5 -3 15.5 3 3 0 0.9' },
      B: { name: 'Zerbrochenes Gewächshaus', foot: facing(12, 11, 7), floor: { base: G.dirt, rim: G.grass }, plan: 'rect tile 0 0 2 11; rect field -7 5 4 4; rect field 8 -5 3 4', props: '*greenhouse_wall -5.5 -5.5 45 1.3; row !greenhouse_wall 1 -10.5 10 -10.5 3; row !greenhouse_wall -11.5 1 -11.5 9 3 90; row flower_bed 8 -7.5 8 -3 3 90; row flower_bed -8.5 4 -8.5 7.5 2 90; row flower_bed -5.5 4 -5.5 7.5 2 90; apple_tree 5 6.5 0 0.9; bath_tub:0 10.5 1 -90; table 3 -8; urn 5.5 -6; rubble 9 6 0 1.2; crate -3 9.5' },
      C: { name: 'Stufe der Obstbäume', foot: box(16, 10, 3), on: G.grass, mark: [4.4, -6], plan: 'rect path 0 0 16 2; disc field -9 5 3', props: '*apple_tree -5 -6 0 1.4; row apple_tree -13 -6.5 -9.5 -6.5 2; row apple_tree 8.5 -7 13.5 -7 2; swing -1.5 -7.5 10; row beehive -14.5 -2.5 -14.5 3 3 90; row crate -9 -3.5 -7.5 -4 2; haystack 13.5 -2 0 1.1; long_table 8 5.5 170; row stump 6 7.5 10 7.5 2; ~lamp_line 8 4; row bush -6 8 0 8.5 3; hen -9 4.5' },
      D: { name: 'Stufe der Wasserspiele', foot: box(16, 10, 2), on: G.tile, mark: [0, -6.4], plan: 'rect shallow -9 -5.6 5 2.4; rect shallow 9 -5.6 5 2.4; rect shallow -9 6 5 2; rect shallow 9 6 5 2', props: 'row !statue -13 -9 -5 -9 2 0 1.3; row !statue 5 -9 13 -9 2 0 1.3; row well -9 -5.5 9 -5.5 2; row statue -9 6 9 6 2 180 0.9; row pillar -15 -3 15 -3 2 0 1.2; row reeds -12 -5 -12 6 2; row reeds 12 -5 12 6 2; row garden_bench -5 7 5 7 2 180; row urn -3.5 -8.5 3.5 -8.5 2' },
      E: { name: 'Belvedere', foot: facing(14, 13, 8.4), floor: { base: G.tile, rim: G.grass, built: true }, mark: [1.8, -7.6], plan: 'disc grass 0 0 6; ring path 0 0 4 6; disc shallow -7 6 2.6', props: '*statue_giant -6.5 -6.5 45; row pillar -10 -1.5 -1.5 -10 2 0 1.4; row flower_bed -10.5 2 -9.5 5 2 75; row flower_bed 5 -10.5 8.5 -9.5 2 -15; garden_bench 10.5 -4 -70; garden_bench 11.5 2 -90; row bridge_rail 5 12 12 12 2 180; well -6.5 6.5 140 0.9; brazier 7 6.5 0 1.1; sun_gate 8.5 -6.5 -45; bush 3 10; tree_dead 12 8' },
    },
  },
  // Felsnadeln im Abgrund, Stege dazwischen, in der Mitte die Sternwarte
  q_ash_runes: {
    way: 'gerade', half: 3.4, road: [G.stone, G.corrupted], accent: 'monolith',
    land: (d) => d.all(F.void).disc(28, 118, 16, F.cliff, 3).disc(106, 104, 15, F.cliff, 3).disc(98, 12, 12, F.cliff, 3).rect(0, 0, 142, 4, F.wall),
    side: (s, i, side, half) => { for (const z of [-1.55, 1.55]) s.put('bridge_rail', side * (half - 0.3), z, quarter); if (i % 3 === 1) s.put('rune_stone', side * (half - 0.7), 0, 0, { scale: 0.7 }); },
    rooms: {
      S: { name: 'Sternenfels', foot: round(10.5, 0.8), floor: { base: G.stone, rim: G.moss }, plan: 'disc tile 0 0 4.6; ring corrupted 0 0 2 3', props: '*monolith -6.5 -6.5 45 1.2; row rune_stone -1.5 -8.5 4 -8 2 -10; row rune_stone -8.5 -1.5 -8 4 2 100; candles -5 -5; statue_broken 7 -4.5 -50; candles 6 5; lantern -4 7.5; skull_pile 5 7' },
      A: { name: 'Nadel des Widders', foot: round(12.5, 1), mark: [6, -5.8], plan: 'disc corrupted -3 -3 6; ring tile 0 0 3 5', props: '*obelisk -6 -6 45 1.5; row rune_stone -9.5 -1 -1 -9.5 2 45 1.2; row chain_pillar -9 4 -5 9 2 130; crystal_violet 5.5 6.5; crystal_violet -8.5 1 0 0.9; row candles 8.5 -3 9.5 2 2; skull_pile 2 9.5; coffin 8 5 60; pillar_broken 3 -10' },
      B: { name: 'Schmale Nadel', foot: box(9, 10, 4, 0.8), floor: { base: G.stone, rim: G.dirt }, plan: 'disc tile 0 0 4; disc #void 7.6 6 2.6', props: '*obelisk -5.5 -5.5 45 1.2; drafting_table 3.5 -7.5 -10; candles 5.5 -5.5; telescope 5 -2.5 -120 0.6; bridge_rail 4.5 6.5 120; rock -6.5 5; bones -2 8; rune_stone -7.5 0 80' },
      C: { name: 'Nadel der Waage', foot: round(12.5, 1), mark: [5.8, -6], plan: 'disc tile 0 0 5; line corrupted 1.4 -9 6 0 0 9 5', props: '*gearwork -6 -6 45 1.5; row chain_pillar -9.5 -1.5 -1.5 -9.5 2 45 1.2; sun_link -7 6 130 0.7; row rune_stone 8.5 -4 10 0 2 -70 1.1; eclipse_shard 6.5 6 0 0.9; candles -5 -2.5; candles -2.5 -5; row skull_pile 0 9.5 3 10 2; statue 2.5 -10 -10 1.1' },
      D: { name: 'Nadel des Raben', foot: facing(12, 12, 7.4, 0.8), mark: [4.8, -6.6], plan: 'disc corrupted 0 0 5; disc tile 0 0 2.6', props: '*tower_ruin -6 -6 45 1.2; row rune_stone -9.5 0.5 -8.5 5 2 75 1.2; row rune_stone 0.5 -10 6 -10 2 0 1.2; row chain_pillar 9.5 -5 9.5 4 2 -90 1.1; crystal_violet 5.5 6.5; crystal_violet -5 7.5 0 0.8; candles 8.5 -8; skull_pile 1 9.5; coffin -8.5 8.5 130' },
      E: { mod: 'Sternwarte des Hofastronomen', foot: box(14, 14, 8) },
    },
  },
  // Festsäle im Karree um einen Innenhof: Teppiche, Säulen, Spiegel ohne Bild
  q_cit_crest: {
    way: 'gerade', half: 4, road: [G.tile, G.tile], accent: 'statue',
    land: (d) => d.all(F.wall).disc(66, 54, 11, F.forest, 1).rect(5, 62, 36, 107, F.void, 2),
    side: (s, i, side, half) => { s.put((['pillar', 'candle_wall', 'pillar', 'statue'] as const)[i % 4]!, side * (half - 0.6), 0, -side * quarter); },
    worldProps: '^arch 39 28 90 1.4; ^sun_gate 81 28 90 1.4; ^arch 104 54 0 1.3; ^sun_gate 84 77 95 1.4',
    rooms: {
      S: { name: 'Vorhalle des Palasts', foot: facing(10, 11, 8), on: G.tile, plan: 'rect wood 0 0 10 2.4', props: '*stairs -6 -6 45 1.1; row statue 1.5 -9.5 7 -9.5 2 0 1.3; row statue -8.5 3 -8.5 8 2 90 1.3; candle_wall 9 -6 -90; pillar 5.5 5.5 0 1.2; urn -4 8; banner -9 -1 60 1.4' },
      A: { name: 'Saal der Wappen', foot: facing(16, 12, 7.6), on: G.tile, mark: [5.4, -6.4], plan: 'rect wood 0 0 16 2.4; line wood 2 0 0 -5 -5; disc stone 0 0 4', props: '*statue_giant -6 -6 45 0.9; row !banner 1 -11 14 -11 5 0 1.6; row !banner -15 2 -15 10 3 90 1.6; row pillar 5.5 5.5 13 5.5 2 0 1.4; row pillar -13 5.5 -5.5 5.5 2 0 1.4; row brazier -9.5 -1 -1 -9.5 2 0 1.2; long_table 11.5 -5 -90; feast 11.5 -5 -90 0.6; row pillar_broken -9 9.5 9 9.5 2 160 1.2; row statue 14.5 -3 14.5 3 2 -90 1.2; candles 9.5 -8.5' },
      C: { name: 'Ballsaal', foot: facing(17, 16, 10), on: G.tile, mark: [2, -8.6], plan: 'disc wood 0 0 9; ring tile 0 0 3 4.6; ring stone 0 0 9 10.4', props: '*blind_mirror -7.5 -7.5 45 2; blind_mirror -12 -3 45 1.4; blind_mirror -1.5 -13.5 45 1.4; row blind_mirror 5 -15 14 -15 4 0 1.2; row blind_mirror -16 5 -16 13 4 90 1.2; row brazier -9.5 0.5 0.5 -9.5 2 0 1.3; row pillar 11 -9 11 9 3 0 1.4; row pillar -8 11 2 11 2 0 1.4; long_table 14.5 -8 -90; long_table 14.5 2 -90; row garden_bench -13 14.5 -5 14.5 3 180; easel -11.5 7 120; ~lamp_line 5 -9; ~lamp_line -9 5 90; row candles 8 7.5 5 9.5 2; statue_broken 7 12 160' },
      B: { name: 'Rastplatz im Spiegeltreppenhaus', foot: cross(12, 7), floor: { base: G.tile, rim: G.stone, built: true }, props: 'row blind_mirror -11 -4 -11 4 3 90; row statue 11 -4 11 4 2 -90 1.1; candle_wall -6.5 -6 45; urn 6 6' },
      D: { name: 'Kleiner Thronsaal', foot: plus(facing(16, 15, 9.6), at(box(5, 5), 8, 8)), on: G.tile, mark: [1.6, -8.2], plan: 'disc stone 0 0 7; line wood 2.4 15 0 0 0 -7 -7; ring wood 0 0 7 8.4', props: '*statue_giant -7 -7 45 1.15; row banner -11.5 -2 -2 -11.5 2 45 1.8; row brazier -8.5 1 1 -8.5 2 0 1.3; row pillar -9 9 9 9 2 0 1.6; pillar 9 -9 0 1.6; row statue -14.5 4 -14.5 11 3 90 1.3; row statue 5 -13.5 13 -13.5 3 0 1.3; row statue_broken 14 -5 14 4 2 -90 1.2; table 11 -6 -60; row garden_bench -5 13 4 13 3 180; candles 6.5 6.5; skull_pile -6.5 6.5; crystal_violet 11 12' },
    },
  },
};
