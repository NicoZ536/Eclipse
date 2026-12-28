/** Valtheris, Abschnitte des Türen-Kapitels: Viertel der Schreiber, Straße der Türme, Haus der Schreiber, Färberviertel. Vor den Türen bleibt die hintere Wand frei. */
import { GROUND as G, SOLID as F } from '../canvas';
import { box, cross, round, type Look } from './valtheris_draw';
import { at, facing, plus } from './valtheris_plan';

const quarter = Math.PI / 2;
export const LOOKS_DOORS: Record<string, Look> = {
  // Enge Gassen zwischen Schreibstuben; Bücher stapeln sich bis auf die Straße, und alle Lampen sind aus
  q_doors_archive: {
    way: 'gasse', half: 3.4, road: [G.tile, G.stone], accent: 'archive_shelf',
    land: (d) => d.all(F.ruin).ring(5).disc(50, 66, 9, F.void, 1.2).rect(94, 92, 162, 132, F.forest, 1.4),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('pillar', side * (half - 0.4), 0); else if (i % 3 === 1 && side > 0) s.put('book_pile', half - 0.6, 0, 0.4); else if (i % 4 === 2) s.put('urn', side * (half - 0.4), 0); },
    worldProps: '^arch 22 45 0 1.1; ^arch 47 106 90 1.1; ^arch 73 85 0 1.1; ^arch 98 67 90 1.1; ^arch 127 47 0 1.1; book_pile 25 47; book_pile 50 103',
    rooms: {
      S: { name: 'Tor der Schreiber', foot: facing(10, 10, 8), floor: { base: G.stone, rim: G.stone }, plan: 'rect tile 0 5 3 5; disc tile 0 0 4', props: '*house_ruin -6.4 -6.4 45 0.95; statue 5 -8 -10 1.2; row book_pile -8.4 1 -7.6 5 2; lectern 7.4 -4 -50; row crate 6 5.6 7.6 6.6 2; lantern 1.6 -8 0; bookshelf 8.8 1 -90' },
      A: { name: 'Särge im Hof', foot: facing(12, 13, 7), floor: { base: G.stone, rim: G.stone }, mark: [4.8, -6.8], plan: 'disc moss 0 0 4; rect tile -4 -4 2.4 4 45', props: '*archive_shelf -5.4 -5.4 45 1.2; row coffin -9.6 2 -9.6 9 3 90; row coffin 4 7 8 5 2 40; row !archive_shelf 2 -12 9 -12 3; book_pile 9 -8 20; lectern 9.6 -2 -90; pillar_broken 10 6 -120; row candles -7.4 0 -7.4 7 2; urn -4 10.6; banner_torn 11 -10 -45 1.3' },
      B: { name: 'Gasse der Federmacher', foot: box(10.6, 10, 2), floor: { base: G.stone, rim: G.stone }, plan: 'rect wood -6 -6 4 4; rect wood 6 6 4 3.4', props: '*bookshelf -8 -8 45 1.2; table -6 -4.6 30; row lectern 5.4 -7.4 8.6 -7.4 2; row book_pile -8.6 1 -8.6 4 2; row drafting_table 5.6 6 8.4 4 1 -140; barrel 8.6 0; crate 3 8.4; hen -4 7; lantern 9 -4' },
      C: { name: 'Der Laternenplatz', foot: round(13), floor: { base: G.stone, rim: G.stone }, mark: [6, -6.2], plan: 'disc tile 0 0 6; ring grass 0 0 8 10.4', props: '*statue_giant -6.6 -6.6 45 0.9; row lantern -9.6 -2 -2 -9.6 2 0 1.4; row lantern 7.4 5 5 7.4 2 0 1.4; row garden_bench -9.6 3 -7 7.4 2 120; row pillar 9 -8 11.4 -3 2 0 1.2; lectern 9.4 1 -90; book_pile -4 9.4; urn 1 11; row book_pile 1.6 -10.4 4 -10.4 2' },
      D: { name: 'Treppe der Lehrlinge', foot: facing(9.8, 10, 6.8), floor: { base: G.stone, rim: G.stone }, plan: 'line tile 2.4 0 10 0 0 -5 -5', props: '*stairs -5.4 -5.4 45 1.1; row pillar 2 -8.4 8 -8.4 2 0 1.1; row book_pile -8 1 -7 5 3; statue 8 -3 -80; crate 7 5.6 20; rubble -4 7.6; lantern 5.6 -6.4' },
      E: { name: 'Ysoldes Barrikade', foot: facing(12.4, 12.4, 7.2), floor: { base: G.stone, rim: G.stone }, mark: [2.4, -7], plan: 'ring wood 0 0 5 8; disc tile 0 0 4', props: '*archive_shelf -5.6 -5.6 45 1.4; row table -9 0.6 -6.6 5.6 2 70 1.1; row table 5 -7.6 8.4 -5 2 -40 1.1; row book_pile 6 5 9 1.6 3 20; row bookshelf -4.6 8.6 0 9.6 2 165; row crate -3 -8.6 -8.4 -2.6 2 20; lectern 10.6 -9 -45; candles -7.6 7.6; candles 9.6 -2.6; rubble 6 9 0 1.2; barrel 11.6 3' },
      X: { name: 'Vor der schwarzen Tür', foot: box(13, 12, 2), floor: { base: G.stone, rim: G.tile, built: true }, props: 'row pillar -11 7 -11 11 2; book_pile 10.6 6; book_pile 11 2 60; urn -10.6 0; banner_torn 11 -3 -90; rubble 7 9.6' },
    },
  },
  // Am Hang aufwärts, eine Treppe nach der anderen, an jedem Hof ein Turm
  q_doors_belfry: {
    way: 'gerade', half: 3.6, road: [G.stone, G.tile], accent: 'tower_ruin',
    land: (d) => d.all(F.ruin).ring(5).rect(0, 62, 74, 120, F.void, 2).disc(116, 66, 8, F.water, 1.4).rect(0, 0, 22, 62, F.cliff, 2),
    side: (s, i, side, half) => { if (i % 2 === 0) s.put('bridge_rail', side * (half - 0.2), 0, quarter); else if (i % 4 === 1 && side < 0) s.put('banner', side * (half - 0.4), 0, quarter); },
    worldProps: '^arch 124 144 80 1.2; ^arch 101 121 0 1.2; ^arch 116 94 80 1.2; ^arch 137 67 0 1.2; ^arch 114 45 90 1.2; ^arch 72 42 90 1.2',
    rooms: {
      S: { name: 'Fuß der Turmstraße', foot: facing(10, 10, 8), floor: { base: G.stone, rim: G.grass }, plan: 'line tile 2.4 -10 0 0 0 -6 -6', props: '*tower_ruin -6.6 -6.6 45 0.85; statue 4 -8.4 0 1.2; row bush -8.4 3 -6 7 2; bell_frame 7 -4.6 -50 0.7; garden_bench 7.8 1.6 -90; straw_mat 4 6.6 20 0.6; lantern -1.4 -8.4; urn -2 8' },
      A: { name: 'Hof des Taubenturms', foot: facing(13, 12, 7.4), floor: { base: G.stone, rim: G.stone }, mark: [5.4, -6.4], plan: 'disc tile 0 0 5; rect wood 8 6 4 4', props: '*tower_ruin -6 -6 45 1.2; bell_frame -9.6 2 80 0.9; row crate 1 -10 4 -10 2; row cage 7.6 -10 10.6 -9 2 -20 0.8; row straw_mat -8 6.6 -4 9 1 40 0.8; haystack 7 6.4 0 1; hen 5 5; hen 8.6 3.6; row blocks 11 -5 11.6 -1 2 -90; rubble 2 9.6 0 1.2' },
      K: { name: 'Taubenschlag', foot: round(8.6, 0.3), floor: { base: G.wood, rim: G.wood }, plan: 'disc stone 0 0 3', props: '*haystack -4.8 -4.8 0 1.2; row crate 1 -7 4 -6 2 -20; row cage 6.4 -3 6.4 0.4 2 -90 0.7; barrel -6.6 1; ~straw_mat -3 4.6 20 0.6; hen 3 5; hen -1.6 5.6' },
      B: { name: 'Stufen der Wache', foot: facing(10, 11, 6.8), floor: { base: G.stone, rim: G.stone }, plan: 'line tile 2.4 0 11 0 -11; disc shallow 6 5 2.4', props: '*stairs -5.4 -5.4 45 1.1; row pillar_broken 4.6 -9 8.4 -9 2; weapon_rack 8.4 -5 -80; banner_torn -8.6 1 90 1.3; row crate -7.4 5 -5.4 7.6 2 40; brazier 5.4 -5; statue_broken 7.4 6 -130 0.9; urn -3 9.4' },
      C: { name: 'Hof des Wachturms', foot: cross(13, 8), floor: { base: G.stone, rim: G.stone }, mark: [2.4, -8.4], plan: 'rect tile 0 0 13 2.4; rect tile 0 0 2.4 13; disc wood 0 0 4', props: '*tower_ruin -5.6 -8.8 35 1; row weapon_rack 5 -11.6 5 -11.6 1; row banner -11.8 -5 -11.8 5 2 90 1.4; row brazier -5.6 5.6 5.6 5.6 2 0 1.2; statue 11.4 -5 -80 1.2; bell_frame 10.6 4.6 -90 0.7; straw_mat -4.6 10 0 0.7; row crate 5 9 6.4 11 2; anvil 6.6 -5' },
      D: { name: 'Die hohe Brücke', foot: box(9.6, 11, 2), floor: { base: G.stone, rim: G.stone }, plan: 'rect tile 0 0 2.4 11; disc #void -8 6 2.8; disc #void 8 -6 2.8', props: 'row bridge_rail 5 -9 5 -3 2 90; row bridge_rail -5 3 -5 9 2 90; statue_broken -6.6 -7 30 1.2; candles -5.4 -4; statue 7 5 -60 1.2; rubble 5 8.6; banner_torn -8.4 -2 90 1.3; lantern 5 1.6' },
      E: { name: 'Hof der großen Glocke', foot: round(14), floor: { base: G.stone, rim: G.stone }, mark: [6.2, -6.6], plan: 'disc tile 0 0 7; ring stone 0 0 2.6 4; disc wood -5.4 -5.4 3', props: '*bell_tower -6.8 -6.8 45 1.4; bell_frame 2 -11 10 0.9; bell_frame -11 2 80 0.9; row pillar 9 -8 12 -2 2 0 1.3; row statue -9.6 6 -6.6 10 2 130 1.2; row straw_mat 6.6 6.6 6.6 6.6 1 45 0.8; haystack 10.4 4 0 0.9; row brazier -9.8 -2.4 -2.4 -9.8 2 0 1.1; urn 1 12; ~bell_rope -5 -3 45' },
      X: { name: 'Vor dem stillen Turm', foot: box(12.6, 12, 4), floor: { base: G.stone, rim: G.moss, built: true }, props: 'straw_mat -9 6; straw_mat 9 4; haystack 10 8.6 0 0.8; row pillar_broken -11 2 -11 8 2; blocks 11 -3; urn -6 10.4' },
    },
  },
  // Säle hintereinander, wie man sie verlassen hat; der letzte Teil unter freiem Himmel
  q_doors_books: {
    way: 'gasse', half: 4, road: [G.wood, G.tile], accent: 'archive_shelf',
    land: (d) => d.all(F.ruin).ring(4).disc(66, 82, 14, F.void, 1.6).rect(84, 92, 126, 112, F.wall),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('archive_shelf', side * (half - 0.4), 0, -side * quarter, { scale: 0.9 }); else if (i % 3 === 1 && side > 0) s.put('book_pile', half - 0.7, 0); },
    worldProps: '^arch 81 129 90 1.2; ^arch 44 117 60 1.2; ^arch 28 82 0 1.2; ^arch 48 47 70 1.2; ^arch 85 47 70 1.2',
    rooms: {
      S: { name: 'Die Pförtnerstube', foot: facing(9.6, 10, 7.8), floor: { base: G.wood, rim: G.wood }, plan: 'rect tile 0 0 9.6 2.6', props: '*archive_shelf -6 -6 45 1; table 3 -7.6 0; candles 5 -7.4; row crate 8 -4 8 -1.6 2; book_pile -8 3 90; bunk 7.6 5 -90; fur_rug -5 5 40; lantern 1 -8; urn -3 8' },
      A: { name: 'Lesesaal der Steuern', foot: facing(13, 11, 6.8), floor: { base: G.wood, rim: G.wood }, mark: [4.8, -6.2], plan: 'disc tile 0 0 4.4; rect tile 0 0 13 2', props: '*archive_shelf -5.2 -5.2 45 1.2; row !archive_shelf 1.6 -10 11 -10 4; row lectern 7.4 -7 11 -7 2; row lectern 7.4 -4.4 11 -4.4 2; row bookshelf -11.6 3 -11.6 9 4 90; row bookshelf -8 5 -8 8.4 2 90; row garden_bench -5 9.4 0 9.4 2 180; table 6.6 6.4 -140; candles 5.4 5.4; book_pile 11 3; book_pile -5 6' },
      B: { name: 'Die Bindestube', foot: box(10.6, 9.6, 1), floor: { base: G.wood, rim: G.wood }, plan: 'disc tile 0 0 4; rect stone 7 -6 3.4 3.4', props: 'loom -7.4 -6.4 40 1.2; drop_hammer 0 -8 0 0.7; table 6.6 -6.6 -30; row book_pile -8.6 0 -8.6 3.6 3; row drafting_table 6 5.6 6 5.6 1 -140; barrel 9.4 -2; row crate -6 7 -3.6 7.6 2; candles 5 -5' },
      C: { name: 'Der Kochbuchsaal', foot: facing(12, 13, 7), floor: { base: G.wood, rim: G.wood }, mark: [4.6, -7], plan: 'rect tile -4 -4 2.6 4 45; disc tile 0 0 3.6', props: '*hearth -5.4 -5.4 45 1.4; row !archive_shelf 2 -12 10 -12 4; row !archive_shelf -11 2 -11 11 4 90; long_table 8 -6 -70; row bookshelf 5 6 9.4 6 3; row bookshelf 5 9.4 9.4 9.4 3; row sacks -8.6 1 -8.6 1 1 90; cask -7 7 130 0.6; fur_rug -3 -3 45; candles 6 -8; book_pile 10.4 -2; urn -4 10.6; feast 8.4 -3 -70 0.6' },
      E: { name: 'Halle ohne Dach', foot: facing(13, 12.6, 7.6, 0.4), floor: { base: G.tile, rim: G.moss, built: true }, mark: [2.4, -7.2], plan: 'disc grass 6 7 4; disc grass -8 5 3; disc stone 0 0 4', props: '*archive_shelf -5.9 -5.9 45 1.4; tree_twisted 8 7.4 0 0.9; row pillar_broken -10.4 1 -8 7 2 0 1.3; row pillar 6 -10 11 -9 2 0 1.4; row bookshelf 8.6 -5 10.4 -1.6 2 -60; row rubble 1.6 -10.4 3 -10.8 1 0 1.3; prop_beam 10 2 -90 1.2; row book_pile 4.6 6 -5 6 2; blocks -5 10 150; vines 7 -7.4 0; rubble 1 10.4' },
      X: { name: 'Der Ladehof', foot: box(12.6, 12.6, 5), floor: { base: G.stone, rim: G.dirt, built: true }, props: '!house_ruin -8 -11.6 20; crate 5 -10.6; crate 6.6 -10 30; barrel 10.6 -6; blocks 11 5 90; row fence -10 11.4 -3 11.4 2; haystack -10.6 6' },
    },
  },
  // Bunte Bottiche, Tuchbahnen über der Straße, in der Mitte der Brunnen, aus dem es dunkel steigt
  q_doors_night: {
    way: 'pfad', half: 3.4, road: [G.stone, G.dirt], accent: 'bath_tub',
    land: (d) => d.all(F.ruin).ring(5).disc(60, 64, 13, F.water, 1.4),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('cloth_line', side * (half + 0.2), 0, quarter, { collide: 0 }); else if (i % 3 === 1) s.put('barrel', side * (half - 0.4), 0); },
    worldProps: '~laundry 30 101 0; ~laundry 28 62 10; ~laundry 56 29 70; ~laundry 60 28 70; ~laundry 93 42 40; ~laundry 95 78 20; ^arch 58 110 60 1.1',
    rooms: {
      S: { name: 'Tuchmarkt', foot: round(10, 0.8), floor: { base: G.stone, rim: G.dirt }, plan: 'disc path 0 0 4.6; rect wood 5 -5 3 2 -45', props: '*house_ruin -6.8 -6.8 45 0.8; long_table 5.4 -5.8 -45 0.9; cloth_line 7.4 -6.6 -45 1; cart -6 5 130 0.9; banner -8.6 0.4 80 1.3; row crate 6.4 5 8 3.6 2; row sacks 1 -8.6 1 -8.6 1; lantern -1.6 -7.6' },
      A: { name: 'Hof der falschen Schatten', foot: round(12, 0.8), floor: { base: G.stone, rim: G.dirt }, mark: [5.6, -5.6], plan: 'disc corrupted -4 -4 5; disc corrupted 5 6 3', props: '*house_ruin -6 -6 45 1; row bath_tub:1 1 -9.6 1 -9.6 1 0 1.3; row bath_tub:2 -9.6 1 -8 5.6 2 80 1.3; row cloth_line 9 -4 9 -4 1 -70 1.2; row cloth_line 4 8.4 4 8.4 1 -160 1.2; cloth_line -4.6 8 140 1.1; row barrel 9.4 1 8.6 4 3; statue 6.4 5.6 -130 0.9; crystal_violet -1.6 -8 0 0.8; urn 0 10' },
      B: { name: 'Indigogasse', foot: box(10.6, 10, 3), floor: { base: G.stone, rim: G.stone }, plan: 'rect shallow 0 -7 9 2.4; rect wood 7 5 3 4', props: 'row bath_tub:1 -7 -6.8 7 -6.8 4 0 1.4; row cloth_line -9 0 -9 5 2 90 1.1; row cloth_line 8.6 2 8.6 2 1 -90 1.1; ~laundry 0 -5 0; row barrel 5 6.6 8 5.6 3; sacks -5 7.6 30; urn 9 -3' },
      C: { name: 'Am Färberbrunnen', foot: round(13), core: 2.2, floor: { base: G.stone, rim: G.stone }, mark: [6.6, -6.6], plan: 'disc shallow 0 0 4; ring tile 0 0 4 6', props: 'well 0 0 45 1.4; *stilt_hut -7.4 -7.4 45 0.9; row bath_tub:3 -10.6 0.6 -9 5.6 2 80 1.3; row bath_tub:2 1 -10.8 1 -10.8 1 0 1.3; row cloth_line 10.4 -2 10.4 3 1 -90 1.2; row cloth_line -4 9.6 1 11 1 165 1.2; bath_tub:1 7 7 -130 1.3; barrel 9.6 -6; row candles 5.4 3 -3 5.4 2; urn 4 10' },
      D: { name: 'Purpurhof', foot: box(10.4, 9.6, 2), floor: { base: G.stone, rim: G.dirt }, plan: 'disc corrupted -5 -5 4; disc corrupted 6 5 3; rect wood 6 -6 3.4 3', props: 'row bath_tub:2 -7.4 -6.8 -2 -6.8 2 0 1.4; bath_tub:2 -8.4 -2 90 1.4; loom 7 -6.4 -30 1.1; cloth_line 8.6 1 -90 1.1; bath_tub:2 5.4 5.6 -140 1.3; row barrel -8.6 4 -6.4 6.6 3; ~laundry 2 -8 0; crystal_violet -4.6 5.4 0 0.8' },
      E: { name: 'Der große Trockenplatz', foot: plus(facing(14, 13, 8.2), at(round(9), 5, 4)), floor: { base: G.stone, rim: G.stone }, mark: [2.4, -7.4], plan: 'disc tile 0 0 6; disc corrupted 0 0 2.6; rect wood -10 6 3 5', props: '*house_ruin -6.6 -6.6 45 1.1; row cloth_line 4 -10.6 10 -10.6 2 0 1.2; row cloth_line 6 -7.6 11 -7.6 1 0 1.2; row cloth_line -11 3 -11 9 2 90 1.2; row cloth_line -8 5 -8 8 1 90 1.2; ~laundry 8 -9 0; ~laundry -9.6 6 90; bath_tub:1 11.4 -3 -80 1.3; bath_tub:3 12 2 -90 1.3; bath_tub:2 7.6 7.6 -130 1.3; row table -5 10.6 0 11.4 2 170; mast -2 -10.4 20 1; row barrel 4 11 6.6 10.6 3; crystal_violet 5.4 5.4 0 0.8' },
    },
  },
};
