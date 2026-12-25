/** Valtheris, Abschnitte des Türen-Kapitels: Viertel der Schreiber, Straße der Türme, Haus der Schreiber, Färberviertel. Vor den Türen bleibt die hintere Wand frei. */
import { GROUND as G, SOLID as F } from '../canvas';
import { box, cross, niches, round, type Look } from './valtheris_draw';

const quarter = Math.PI / 2;
export const LOOKS_DOORS: Record<string, Look> = {
  // Enge Gassen zwischen Schreibstuben; Bücher stapeln sich bis auf die Straße, und alle Lampen sind aus
  q_doors_archive: {
    way: 'gasse', half: 3.4, road: [G.tile, G.stone], accent: 'archive_shelf',
    land: (d) => d.all(F.ruin).ring(5).disc(50, 66, 9, F.void, 1.2).rect(94, 92, 162, 132, F.forest, 1.4),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('pillar', side * (half - 0.4), 0); else if (i % 3 === 1 && side > 0) s.put('book_pile', half - 0.6, 0, 0.4); else if (i % 4 === 2) s.put('urn', side * (half - 0.4), 0); },
    rooms: {
      S: { name: 'Tor der Schreiber', foot: box(10, 10, 3), floor: { base: G.tile, rim: G.stone, built: true }, props: '!arch_broken -4 -9.8 0 1.3; statue 6 -7 -30; book_pile -7 -5 30; lectern -7.4 2 90; crate 7.4 2' },
      A: { name: 'Särge im Hof', foot: box(12, 13, 4), floor: { base: G.stone, rim: G.moss, built: true }, props: '!house_ruin -9.6 -8 45; row archive_shelf -3 -12 5 -12 3; book_pile 9 -8 20; lectern 9.6 -2 -90; pillar_broken -10.6 4; rubble 8 9; row urn -10.4 8 -7 10.8 2' },
      B: { name: 'Gasse der Federmacher', foot: box(10, 10, 2), floor: { base: G.tile, rim: G.stone, built: true }, props: '!house_ruin -6 -10 0; table 6 -7 -30; book_pile -7.6 0 90; barrel 8 0; crate 7.6 6 40' },
      C: { name: 'Der Laternenplatz', foot: round(13), floor: { base: G.tile, rim: G.stone, built: true, plaza: [6, G.stone] }, props: '!statue -8.6 -9 45 1.3; row pillar 3 -11.4 9 -8 3; row garden_bench -11 0 -11 5 2 90; lectern 10.4 -2 -90; book_pile 9 7; urn -6 10' },
      D: { name: 'Treppe der Lehrlinge', foot: box(9.6, 10, 3), floor: { base: G.stone, rim: G.moss, built: true }, props: 'row pillar -8 -8.4 8 -8.4 3; book_pile -8 2 80; rubble 7 4; crate 7.6 -4' },
      E: { name: 'Ysoldes Barrikade', foot: niches(12.4), floor: { base: G.tile, rim: G.stone, built: true }, props: 'row archive_shelf -4 -12.4 4 -12.4 3; row book_pile -6 -7 6 -7 4 20; table -9.6 1 90; table 9.6 0 -90; lectern -8 6 120; rubble 8 8' },
      X: { name: 'Vor der schwarzen Tür', foot: box(13, 12, 2), floor: { base: G.stone, rim: G.tile, built: true }, props: 'row pillar -11 7 -11 11 2; book_pile 10.6 6; book_pile 11 2 60; urn -10.6 0; banner_torn 11 -3 -90; rubble 7 9.6' },
    },
  },
  // Am Hang aufwärts, eine Treppe nach der anderen, an jedem Hof ein Turm
  q_doors_belfry: {
    way: 'gerade', half: 3.6, road: [G.stone, G.tile], accent: 'tower_ruin',
    land: (d) => d.all(F.ruin).ring(5).rect(0, 62, 74, 120, F.void, 2).disc(116, 66, 8, F.water, 1.4).rect(0, 0, 22, 62, F.cliff, 2),
    side: (s, i, side, half) => { if (i % 2 === 0) s.put('bridge_rail', side * (half - 0.2), 0, quarter); else if (i % 4 === 1 && side < 0) s.put('banner', side * (half - 0.4), 0, quarter); },
    rooms: {
      S: { name: 'Fuß der Turmstraße', foot: box(10, 10, 4), floor: { base: G.stone, rim: G.grass }, props: '!arch -5 -9.6 0 1.3; statue 7 -6.6 -40; bush -8 4; lantern 7.6 4' },
      A: { name: 'Hof des Taubenturms', foot: box(13, 12, 5), floor: { base: G.tile, rim: G.stone, built: true }, props: '!tower_ruin -9.6 -9 45 1.1; bell_frame 4 -10.4 0 0.8; row straw_mat -10 3 -10 7 2; blocks 10 -7; rubble 8 8 0 1.2; crate 11 0' },
      K: { name: 'Taubenschlag', foot: round(8.4, 0.4), floor: { base: G.wood, rim: G.stone, built: true }, props: 'crate -5 -5 20; crate 4 -6; haystack 0 -6; barrel 6 0' },
      B: { name: 'Stufen der Wache', foot: box(10, 11, 3), floor: { base: G.stone, rim: G.moss, built: true }, props: 'row pillar_broken -8.4 -8 8.4 -8 3; weapon_rack 0 -9.4; banner_torn -8.6 2 90; urn 8.4 4' },
      C: { name: 'Hof des Wachturms', foot: cross(13, 8), floor: { base: G.tile, rim: G.stone, built: true }, props: '!tower_ruin -6 -10.6 20 1; weapon_rack 4 -11.4; row banner -11.6 -5 -11.6 5 2 90; brazier 6 -6; statue 11.4 -4 -90 1.1; straw_mat -6 10' },
      D: { name: 'Die hohe Brücke', foot: box(9.6, 11, 2), floor: { base: G.stone, rim: G.tile, built: true }, props: 'row bridge_rail 9 -8 9 8 4 90; statue_broken -7.6 -7 30; candles -7.8 3; rubble 5 -8.4' },
      E: { name: 'Hof der großen Glocke', foot: round(14), floor: { base: G.tile, rim: G.stone, built: true, plaza: [7, G.stone] }, props: '!bell_tower -9.4 -10 45 1.1; bell_frame 2 -12 0; row pillar 8 -10 12 -5 2 0 1.2; row statue -12.8 1 -12.8 6 2 90; urn 11 6; haystack 9 9.4 0 0.8' },
      X: { name: 'Vor dem stillen Turm', foot: box(12.6, 12, 4), floor: { base: G.stone, rim: G.moss, built: true }, props: 'straw_mat -9 6; straw_mat 9 4; haystack 10 8.6 0 0.8; row pillar_broken -11 2 -11 8 2; blocks 11 -3; urn -6 10.4' },
    },
  },
  // Säle hintereinander, wie man sie verlassen hat; der letzte Teil unter freiem Himmel
  q_doors_books: {
    way: 'gasse', half: 4, road: [G.wood, G.tile], accent: 'archive_shelf',
    land: (d) => d.all(F.ruin).ring(4).disc(66, 82, 14, F.void, 1.6).rect(84, 92, 126, 112, F.wall),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('archive_shelf', side * (half - 0.4), 0, -side * quarter, { scale: 0.9 }); else if (i % 3 === 1 && side > 0) s.put('book_pile', half - 0.7, 0); },
    rooms: {
      S: { name: 'Die Pförtnerstube', foot: box(9.6, 10, 2), floor: { base: G.wood, rim: G.tile, built: true }, props: 'table 0 -8 0; archive_shelf -7 -8.6; lantern 6 -8; crate 7.6 2; book_pile -8 4 90' },
      A: { name: 'Lesesaal der Steuern', foot: box(13, 11), floor: { base: G.wood, rim: G.tile, built: true }, props: 'row archive_shelf -11 -10 5 -10 6; row lectern -9 -5 -3 -5 2; table 9.6 -8 -45; book_pile 11 0; book_pile -11.6 3 90; row garden_bench -9 9 -3 9 2 180' },
      B: { name: 'Die Bindestube', foot: box(9.6, 9.6, 1), floor: { base: G.wood, rim: G.stone, built: true }, props: 'loom -6 -7 30; table 4 -8; book_pile -8 2 90; barrel 7.6 0; crate 7.6 -4 30' },
      C: { name: 'Der Kochbuchsaal', foot: box(12, 13), floor: { base: G.wood, rim: G.tile, built: true }, props: 'row archive_shelf -10 -12 10 -12 6; row archive_shelf -11 -7 -11 7 4 90; table 9.6 -6 -90; hearth 10.4 2 -90; book_pile 8 10; urn 4 10.6' },
      E: { name: 'Halle ohne Dach', foot: box(13, 12.6, 3, 0.6), floor: { base: G.tile, rim: G.moss, built: true }, props: '!archive_shelf -4 -13 0 1.1; row pillar_broken -10 -9 10 -9 3 0 1.3; rubble -10 5 0 1.3; prop_beam 8 -11 20; book_pile 10.6 0; blocks -11.6 -2 80; rubble 7 10' },
      X: { name: 'Der Ladehof', foot: box(12.6, 12.6, 5), floor: { base: G.stone, rim: G.dirt, built: true }, props: '!house_ruin -8 -11.6 20; crate 5 -10.6; crate 6.6 -10 30; barrel 10.6 -6; blocks 11 5 90; row fence -10 11.4 -3 11.4 2; haystack -10.6 6' },
    },
  },
  // Bunte Bottiche, Tuchbahnen über der Straße, in der Mitte der Brunnen, aus dem es dunkel steigt
  q_doors_night: {
    way: 'pfad', half: 3.4, road: [G.stone, G.dirt], accent: 'bath_tub',
    land: (d) => d.all(F.ruin).ring(5).disc(60, 64, 13, F.water, 1.4),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('cloth_line', side * (half + 0.2), 0, quarter, { collide: 0 }); else if (i % 3 === 1) s.put('barrel', side * (half - 0.4), 0); },
    rooms: {
      S: { name: 'Tuchmarkt', foot: round(10, 0.8), floor: { base: G.stone, rim: G.dirt }, props: 'cart -6 -6 30; row table 1 -8 6 -7 2; banner -8 1 90; crate 7.6 1' },
      A: { name: 'Hof der falschen Schatten', foot: round(12, 0.8), floor: { base: G.stone, rim: G.dirt }, props: '!house_ruin -8 -9 45; bath_tub:1 3 -9.6; bath_tub:2 6.6 -8; cloth_line -10.6 2 90; barrel 10 -2; crate 9 5' },
      B: { name: 'Indigogasse', foot: box(9.6, 10, 3), floor: { base: G.tile, rim: G.stone, built: true }, props: 'row bath_tub:1 -7 -8 5 -8 3; cloth_line -8 0 90; barrel 8 -1; urn 7.6 5' },
      C: { name: 'Am Färberbrunnen', foot: round(13), floor: { base: G.tile, rim: G.stone, built: true, plaza: [5.6, G.shallow] }, props: '!stilt_hut -9 -9 45 0.9; well 3 -10.4 0 1.3; cloth_line -11.6 2 90; cloth_line 10.6 -6 -60; bath_tub:3 10.6 3; bath_tub:2 -8 8 40' },
      D: { name: 'Purpurhof', foot: box(9.6, 9.6, 2), floor: { base: G.dirt, rim: G.stone }, props: 'row bath_tub:2 -6 -8 6 -8 3; cloth_line 8 0 90; barrel -8 1; crate -7.6 5' },
      E: { name: 'Der große Trockenplatz', foot: round(14, 0.6), floor: { base: G.stone, rim: G.dirt, plaza: [6, G.tile] }, props: '!house_ruin -9.6 -10 45 1.1; cloth_line -2 -12 0; cloth_line 5 -11.4 -15; cloth_line 11.6 -5 -80; bath_tub:1 -13 0 90; bath_tub:3 12.4 3; row table -9 9 -4 11 2 150' },
    },
  },
};
