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
      S: { name: 'Tor der Schreiber', foot: facing(10, 10, 8), plan: 'rect tile 0 5 3 5; disc tile 0 0 4', props: '*house_ruin -6.5 -6.5 45 0.95; statue 5 -8 -15 1.2; row book_pile -9 1 -8 5 2; lectern 8 -4 -45; row crate 6 6 8 7 2; lantern 2 -8' },
      A: { name: 'Särge im Hof', foot: facing(12, 13, 7), mark: [4.8, -6.8], plan: 'disc moss 0 0 4; rect tile -4 -4 2.5 4 45', props: '*archive_shelf -5.5 -5.5 45 1.2; row coffin -10 2 -10 9 3 90; row coffin 4 7 8 5 2 45; row !archive_shelf 2 -12 9 -12 3; book_pile 9 -8 15; lectern 10 -2 -90; pillar_broken 10 6 -120; row candles -8 0 -8 7 2; urn -4 11; banner_torn 11 -10 -45 1.3' },
      B: { name: 'Gasse der Federmacher', foot: box(10.6, 10, 2), plan: 'rect wood -6 -6 4 4; rect wood 6 6 4 3', props: '*bookshelf -8 -8 45 1.2; table -6 -5 30; row lectern 6 -8 9 -8 2; row book_pile -9 1 -9 4 2; crate 3 9; hen -4 7; lantern 9 -4' },
      C: { name: 'Der Laternenplatz', foot: round(13), mark: [6, -6.2], plan: 'disc tile 0 0 6; ring grass 0 0 8 10', props: '*statue_giant -6.5 -6.5 45 0.9; row lantern 8 5 5 8 2 0 1.4; row garden_bench -10 3 -7 8 2 120; row pillar 9 -8 12 -3 2 0 1.2; lectern 10 1 -90; book_pile -4 10; urn 1 11; row book_pile 2 -11 4 -11 2' },
      D: { name: 'Treppe der Lehrlinge', foot: facing(9.8, 10, 6.8), plan: 'line tile 2.5 0 10 0 0 -5 -5', props: '*stairs -5.5 -5.5 45 1.1; row pillar 2 -9 8 -9 2; row book_pile -8 1 -7 5 3; statue 8 -3 -75; crate 7 6 15; rubble -4 8; lantern 6 -7' },
      E: { name: 'Ysoldes Barrikade', foot: facing(12.4, 12.4, 7.2), mark: [2.4, -7], plan: 'ring wood 0 0 5 8; disc tile 0 0 4', props: '*archive_shelf -5.5 -5.5 45 1.4; row table -9 1 -7 6 2 75; row table 5 -8 9 -5 2 -45; row book_pile 6 5 9 2 3 15; row bookshelf -5 9 0 10 2 165; row crate -3 -9 -9 -3 2 15; lectern 11 -9 -45; candles -8 8; candles 10 -3; rubble 6 9 0 1.2' },
      X: { name: 'Vor der schwarzen Tür', foot: box(13, 12, 2), floor: { base: G.stone, rim: G.tile, built: true }, plan: 'ring moss 0 0 7 11; rect wood 0 0 3 12; disc stone 0 0 4', props: 'row pillar -11 1 -11 9 3 0 1.3; row pillar 11 1 11 9 3 0 1.3; row book_pile 8 4 9 8 3; row lectern -8 5 -8 8 2 90; archive_shelf 6 10 180; row crate -5 10 -3 10 2; urn -11 -3; candles 8 -4; candles -8 -3' },
    },
  },
  // Am Hang aufwärts, eine Treppe nach der anderen, an jedem Hof ein Turm
  q_doors_belfry: {
    way: 'gerade', half: 3.6, road: [G.stone, G.tile], accent: 'tower_ruin',
    land: (d) => d.all(F.ruin).ring(5).rect(0, 62, 74, 120, F.void, 2).disc(116, 66, 8, F.water, 1.4).rect(0, 0, 22, 62, F.cliff, 2),
    side: (s, i, side, half) => { if (i % 2 === 0) s.put('bridge_rail', side * (half - 0.2), 0, quarter); else if (i % 4 === 1 && side < 0) s.put('banner', side * (half - 0.4), 0, quarter); },
    worldProps: '^arch 124 144 80 1.2; ^arch 101 121 0 1.2; ^arch 116 94 80 1.2; ^arch 137 67 0 1.2; ^arch 114 45 90 1.2; ^arch 72 42 90 1.2',
    rooms: {
      S: { name: 'Fuß der Turmstraße', foot: facing(10, 10, 8), floor: { base: G.stone, rim: G.grass }, plan: 'line tile 2.5 -10 0 0 0 -6 -6', props: '*tower_ruin -6.5 -6.5 45 0.85; row bush -9 3 -6 7 2; garden_bench 8 2 -90; straw_mat 4 7 15 0.6; urn -2 8' },
      A: { name: 'Hof des Taubenturms', foot: facing(13, 12, 7.4), mark: [5.4, -6.4], plan: 'disc tile 0 0 5; rect wood 8 6 4 4', props: '*tower_ruin -6 -6 45 1.2; row crate 1 -10 4 -10 2; row cage 8 -10 11 -9 2 -15 0.8; straw_mat -6 8 45 0.8; hen 5 5; hen 9 4; row blocks 11 -5 12 -1 2 -90; rubble 2 10 0 1.2' },
      K: { name: 'Taubenschlag', foot: round(8.6, 0.3), on: G.wood, plan: 'disc stone 0 0 3', props: '*haystack -5 -5 0 1.2; row crate 1 -7 4 -6 2 -15; row cage 7 -3 7 1 2 -90 0.7; barrel -7 1; ~straw_mat -3 5 15 0.6; hen 3 5; hen -2 6' },
      B: { name: 'Stufen der Wache', foot: facing(10, 11, 6.8), plan: 'line tile 2.5 0 11 0 -11; disc shallow 6 5 2.5', props: '*stairs -5.5 -5.5 45 1.1; row pillar_broken 5 -9 9 -9 2; weapon_rack 9 -5 -75; banner_torn -9 1 90 1.3; row crate -8 5 -6 8 2 45; brazier 6 -5; statue_broken 8 6 -135; urn -3 10' },
      C: { name: 'Hof des Wachturms', foot: cross(13, 8), mark: [2.4, -8.4], plan: 'rect tile 0 0 13 2.5; rect tile 0 0 2.5 13; disc wood 0 0 4', props: '*tower_ruin -5.5 -9 35; weapon_rack 5 -12; row banner -12 -5 -12 5 2 90 1.4; row brazier -6 6 6 6 2 0 1.2; straw_mat -5 10 0 0.7; row crate 5 9 7 11 2; anvil 7 -5' },
      D: { name: 'Die hohe Brücke', foot: box(9.6, 11, 2), plan: 'rect tile 0 0 2.5 11; disc #void -8 6 3; disc #void 8 -6 3', props: 'row bridge_rail 5 -9 5 -3 2 90; row bridge_rail -5 3 -5 9 2 90; statue_broken -7 -7 30 1.2; candles -6 -4; rubble 5 9; lantern 5 2' },
      E: { name: 'Hof der großen Glocke', foot: round(14), mark: [6.2, -6.6], plan: 'disc tile 0 0 7; ring stone 0 0 2.5 4; disc wood -5 -5 3', props: '*bell_tower -7 -7 45 1.4; bell_frame 2 -11 15; row statue -10 6 -7 10 2 135 1.2; paar brazier -10 -3; urn 1 12; ~bell_rope -5 -3 45' },
      X: { name: 'Vor dem stillen Turm', foot: box(12.6, 12, 4), floor: { base: G.stone, rim: G.moss, built: true }, plan: 'ring tile 0 0 4 7; disc stone 0 0 4; disc wood 9 6 4', props: 'straw_mat -9 6; straw_mat 9 4; row pillar_broken -11 0 -11 8 3 0 1.2; bell_frame 9 8 -135 0.9; row crate 11 -4 11 -1 2 -90; row brazier -8 -5 8 -5 2 0 1.2; urn -6 11; blocks -2 11 165' },
    },
  },
  // Säle hintereinander, wie man sie verlassen hat; der letzte Teil unter freiem Himmel
  q_doors_books: {
    way: 'gasse', half: 4, road: [G.wood, G.tile], accent: 'archive_shelf',
    land: (d) => d.all(F.ruin).ring(4).disc(66, 82, 14, F.void, 1.6).rect(84, 92, 126, 112, F.wall),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('archive_shelf', side * (half - 0.4), 0, -side * quarter, { scale: 0.9 }); else if (i % 3 === 1 && side > 0) s.put('book_pile', half - 0.7, 0); },
    worldProps: '^arch 81 129 90 1.2; ^arch 44 117 60 1.2; ^arch 28 82 0 1.2; ^arch 48 47 70 1.2; ^arch 85 47 70 1.2',
    rooms: {
      S: { name: 'Die Pförtnerstube', foot: facing(9.6, 10, 7.8), on: G.wood, plan: 'rect tile 0 0 10 2.5', props: '*archive_shelf -6 -6 45; table 3 -8; candles 5 -8; row crate 8 -4 8 -2 2; book_pile -8 3 90; fur_rug -5 5 45; lantern 1 -8; urn -3 8' },
      A: { name: 'Lesesaal der Steuern', foot: facing(13, 11, 6.8), on: G.wood, mark: [4.8, -6.2], plan: 'disc tile 0 0 4; rect tile 0 0 13 2', props: '*archive_shelf -5 -5 45 1.2; row !archive_shelf 2 -10 11 -10 4; row lectern 8 -7 11 -7 2; row lectern 8 -5 11 -5 2; row bookshelf -12 3 -12 9 4 90; row bookshelf -8 5 -8 9 2 90; row garden_bench -5 10 0 10 2 180; table 7 7 -135; candles 6 6; book_pile 11 3; book_pile -5 6' },
      B: { name: 'Die Bindestube', foot: box(10.6, 9.6, 1), on: G.wood, plan: 'disc tile 0 0 4; rect stone 7 -6 3 3', props: 'loom -8 -7 45 1.2; table 7 -7 -30; row book_pile -9 0 -9 4 3; row crate -6 7 -4 8 2; candles 5 -5' },
      C: { name: 'Der Kochbuchsaal', foot: facing(12, 13, 7), on: G.wood, mark: [4.6, -7], plan: 'rect tile -4 -4 2.5 4 45; disc tile 0 0 4', props: '*hearth -5.5 -5.5 45 1.4; row !archive_shelf 2 -12 10 -12 4; row !archive_shelf -11 2 -11 11 4 90; sacks -9 1 90; cask -7 7 135 0.6; fur_rug -3 -3 45; candles 6 -8; urn -4 11; feast 9 -3 -75 0.6' },
      E: { name: 'Halle ohne Dach', foot: facing(13, 12.6, 7.6, 0.4), floor: { base: G.tile, rim: G.moss, built: true }, mark: [2.4, -7.2], plan: 'disc grass 6 7 4; disc grass -8 5 3; disc stone 0 0 4', props: '*archive_shelf -6 -6 45 1.4; row pillar_broken -11 1 -8 7 2 0 1.3; row pillar 6 -10 11 -9 2 0 1.4; row bookshelf 9 -5 11 -2 2 -60; rubble 2 -11 0 1.3; row book_pile 5 6 -5 6 2; blocks -5 10 150; vines 7 -8; rubble 1 11' },
      X: { name: 'Der Ladehof', foot: box(12.6, 12.6, 5), floor: { base: G.stone, rim: G.dirt, built: true }, plan: 'rect tile 0 2 13 2.5; disc wood 7 -8 4', props: '!house_ruin -8 -12 15; cart -8 6 120; row lantern -4 -5 4 -5 2 0 1.2; row book_pile 9 7 6 10 2; crate 5 -11; crate 7 -10 30; barrel 11 -6; blocks 11 5 90; row fence -10 12 -3 12 2; haystack -11 6' },
    },
  },
  // Bunte Bottiche, Tuchbahnen über der Straße, in der Mitte der Brunnen, aus dem es dunkel steigt
  q_doors_night: {
    way: 'pfad', half: 3.4, road: [G.stone, G.dirt], accent: 'bath_tub',
    land: (d) => d.all(F.ruin).ring(5).disc(60, 64, 13, F.water, 1.4),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('cloth_line', side * (half + 0.2), 0, quarter, { collide: 0 }); else if (i % 3 === 1) s.put('barrel', side * (half - 0.4), 0); },
    worldProps: '~laundry 30 101 0; ~laundry 28 62 10; ~laundry 56 29 70; ~laundry 60 28 70; ~laundry 93 42 40; ~laundry 95 78 20; ^arch 58 110 60 1.1',
    rooms: {
      S: { name: 'Tuchmarkt', foot: round(10, 0.8), floor: { base: G.stone, rim: G.dirt }, plan: 'disc path 0 0 5; rect wood 5 -5 3 2 -45', props: '*house_ruin -7 -7 45 0.8; cloth_line 8 -7 -45; banner -9 1 75 1.3; row crate 7 5 8 4 2; sacks 1 -9; lantern -2 -8' },
      A: { name: 'Hof der falschen Schatten', foot: round(12, 0.8), floor: { base: G.stone, rim: G.dirt }, mark: [5.6, -5.6], plan: 'disc corrupted -4 -4 5; disc corrupted 5 6 3', props: '*house_ruin -6 -6 45; bath_tub:1 1 -10 0 1.3; row bath_tub:2 -10 1 -8 6 2 75 1.3; cloth_line -5 8 135; row barrel 10 1 9 4 3; crystal_violet -2 -8 0 0.8' },
      B: { name: 'Indigogasse', foot: box(10.6, 10, 3), plan: 'rect shallow 0 -7 9 2.5; rect wood 7 5 3 4', props: 'row bath_tub:1 -7 -7 7 -7 4 0 1.4; row cloth_line -9 0 -9 5 2 90; ~laundry 0 -5; row barrel 5 7 8 6 3; sacks -5 8 30; urn 9 -3' },
      C: { name: 'Am Färberbrunnen', foot: round(13), mark: [6.6, -6.6], plan: 'disc shallow -5 -5 4; disc tile 0 0 4', props: '*well -5.5 -5.5 45 1.5; row bath_tub:3 -11 1 -9 6 2 75 1.3; bath_tub:2 1 -11 0 1.3; bath_tub:1 7 7 -135 1.3; barrel 10 -6; row candles 6 3 -3 6 2' },
      D: { name: 'Purpurhof', foot: box(10.4, 9.6, 2), floor: { base: G.stone, rim: G.dirt }, plan: 'disc corrupted -5 -5 4; disc corrupted 6 5 3; rect wood 6 -6 3 3', props: 'row bath_tub:2 -8 -7 -2 -7 2 0 1.4; loom 7 -7 -30; bath_tub:2 6 6 -135 1.3; row barrel -9 4 -7 7 3; ~laundry 2 -8; crystal_violet -5 6 0 0.8' },
      E: { name: 'Der große Trockenplatz', foot: plus(facing(14, 13, 8.2), at(round(9), 5, 4)), mark: [2.4, -7.4], plan: 'disc tile 0 0 6; disc corrupted 0 0 2.5; rect wood -10 6 3 5', props: '*house_ruin -6.5 -6.5 45 1.1; row cloth_line -11 3 -11 9 2 90 1.2; ~laundry 8 -9; ~laundry -10 6 90; bath_tub:1 12 -3 -75 1.3; bath_tub:3 12 2 -90 1.3; bath_tub:2 8 8 -135 1.3; row table -5 11 0 12 2 165; row barrel 4 11 7 11 3; crystal_violet 6 6 0 0.8' },
    },
  },
};
