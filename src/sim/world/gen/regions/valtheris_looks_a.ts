/** Valtheris, Abschnitte der Geschichte: Lager, Archiv, Mauer, Markt, Torsiegel und der Weg zum Wächter. */
import { GROUND as G, SOLID as F } from '../canvas';
import { box, niches, round, type Look } from './valtheris_draw';

const VIOLET = '#b06bff';
export const LOOKS_A: Record<string, Look> = {
  // Landstraße durch verwilderte Wiesen; hinten zieht sich die geschlossene Stadtmauer durchs Bild
  q_valtheris_camp: {
    way: 'pfad', half: 3.6, masonry: 0, road: [G.path, G.dirt], accent: 'tree_dead',
    land: (d) => d.all(F.forest).band([[0, 98], [30, 140]], 9, F.cliff, 1.5).rect(0, 0, 152, 17, F.wall).rect(0, 0, 14, 80, F.wall),
    side: (s, i, side, half) => { const k = i % 4; if (k === 0) s.put('fence', side * (half - 0.4), 0, Math.PI / 2); else if (k === 2) s.put(side > 0 ? 'gravestone' : 'stump', side * (half - 0.5), 0.4, 0.3, { scale: 0.9 }); },
    rooms: {
      S: { name: 'Wiese am Portal', foot: round(11, 1.5), floor: { base: G.grass, rim: G.moss }, props: 'tree_dead -7.5 -7; !tree_twisted -10 2; cart 7 -7 40; crate 5 -8.6; log -3 9 70; fence 9.5 -2 90; lantern -8.4 -3' },
      A: { name: 'Weggabelung der Flüchtlinge', foot: round(13, 1.8), floor: { base: G.grass, rim: G.dirt }, props: '!tree_giant -10.5 -9; cart -4 -10 20; crate -1.6 -10.6; barrel 0 -10.4; cart 9.5 -5 80; urn 8 -7.4; crate 10 -2.6 20; bones 6 7; row gravestone -11.5 1 -11.5 6 3 90; log 7 9 30; banner_torn 4 -11.5' },
      B: { name: 'Heuwagen im Graben', foot: round(12, 1.8), floor: { base: G.dirt, rim: G.grass }, props: 'cart -7.6 -6 60; log -9 0 90; !tree_dead -10 -4; barrel -5 -8.8; row fence -3 -10.6 7 -10.6 4 0; skull_pile 9 -4; stump 9 3; bones 3 9' },
      C: { name: 'Zollwiese', foot: round(13, 1.6), floor: { base: G.grass, rim: G.moss }, props: 'tent -8.5 -7 45 0.9; tent -3.6 -10.4 10 0.9; weapon_rack 1 -11; row fence 11 -6 11 6 4 90; crate -10.6 -2; barrel -10.8 0; stump -9 7; log 5 9.5 10' },
      D: { name: 'Brunnen am Feldrain', foot: round(9.5, 1.2), floor: { base: G.moss, rim: G.grass }, props: 'well -4.6 -4.6 45; tree_twisted -7.6 0; bush 3 -7.6; bush 6 -5; urn -2 -7.2' },
      E: { name: 'Lager am alten Stadttor', foot: box(16, 13, 4, 0.6), floor: { base: G.dirt, rim: G.moss, plaza: [6, G.stone] }, props: '!gatehouse 0 -14.4 0 1.1; !tower_ruin -13.6 -11; !tower_ruin 13.4 -11.6; tent -11.6 -3 90; tent -11.6 2.6 90; tent 11 -5.6 -60 0.9; weapon_rack -5.6 -11; banner 4 -11.6; banner -4 -11.6; crate 7.4 -10.6; crate 8.6 -9.8 30; barrel 13.4 -1; log -5 8 20; log 6 7.4 -25; row fence -13 11.4 -4 11.4 3' },
    },
  },
  // Enge Gassen, die immer um eine Ecke führen; die Säle dahinter sind Häuser voller Bücher mit Holzböden
  q_valtheris_chronicle: {
    half: 3, road: [G.path, G.dirt],
    land: (d) => d.all(F.ruin).ring(5).rect(74, 78, 86, 128, F.void, 1.5).rect(112, 5, 118, 90, F.forest, 1.5),
    rooms: {
      S: { name: 'Hof der Schreiber', foot: box(11, 10, 3), floor: { base: G.stone, rim: G.moss, built: true }, props: '!house_ruin -5 -11 0; !house_ruin -12 -3 90; table 6 -7.4 0; candles 4.4 -7.6; book_pile 8 -7; cart -7.6 5.6 60; crate -8 3; lantern 8.8 3' },
      A: { name: 'Kopierstube', foot: box(13, 10), floor: { base: G.wood, rim: G.stone, built: true, depth: 2 }, props: 'row !bookshelf -10.4 -9 -2 -9 5; row !archive_shelf 3 -9 9.6 -9 4; lectern -8 -4 30; lectern -3.6 -5.4 10; lectern 8 -4.6 -20; row table -10 4 -10 7.4 2 90; candles -8 5.6; book_pile 10.8 4; book_pile 11.4 0 40; urn 11.6 -7.4' },
      B: { mod: 'Gasse der Vermauerten Türen', foot: box(12, 12) },
      C: { name: 'Der große Lesesaal', foot: box(14, 13, 2), floor: { base: G.wood, rim: G.stone, built: true, depth: 2 }, props: '!statue_giant -10.8 -10 45 0.8; row !bookshelf -5 -12 11.6 -12 8; row !bookshelf -13 -4 -13 10 7 90; row table -8 -4 -8 3 3 90; row table 6.6 -7.4 11 -7.4 2; candles -8 -0.4; candles 8.8 -7.4; row pillar -5 -8 5 -8 2 0 1.1; book_pile 11.6 -4; book_pile -10 6; rubble 10 9' },
      D: { name: 'Dachkammer des Archivars', foot: box(8.5, 8.5), floor: { base: G.wood, rim: G.wood, built: true }, props: 'row !archive_shelf -5.6 -7.4 1.8 -7.4 4; drafting_table 5.4 -5.6 -30; book_pile -6.6 -3; candles 3 -6.6; bunk -6.6 2.4 90' },
      E: { name: 'Magazin am Bücheraufzug', foot: box(12, 12), floor: { base: G.stone, rim: G.wood, built: true, depth: 4 }, props: '!gearwork -9.4 -9.4 45 1.1; row !archive_shelf -5 -11 9.6 -11 7; row archive_shelf -11 -4 -11 6 5 90; row archive_shelf 5 -6.6 9.4 -6.6 3; chain_pillar -5.6 -7.6; book_pile -8 7; crate 9.6 -2.6; crate 10.4 -1.2 30; barrel 10.4 5' },
      F: { name: 'Kanzleitor', foot: box(11, 11, 3), floor: { base: G.dirt, rim: G.moss, plaza: [5, G.stone] }, props: '!gatehouse 1 -12.4 0; !house_ruin -12 -7 90 0.95; statue -5.6 -8.6 20; row pillar 8.8 -8 8.8 4 3 -90; brazier 5 -8.6; urn -8.8 2; rubble 7 7' },
    },
  },
  // Schmale Mauerkrone: links hinten die Dächer der Stadt, vorn und rechts der Sturz in die Tiefe
  q_valtheris_wall: {
    way: 'gerade', half: 4, road: [G.stone, G.tile], accent: 'banner_torn',
    land: (d) => d.all(F.void).rect(0, 0, 112, 108, F.ruin).rect(0, 108, 124, 117, F.wall).rect(112, 0, 124, 117, F.wall).rect(0, 0, 160, 5, F.wall),
    side: (s, i, side, half) => { const q = s.w(side * (half + 1.5), 0), deep = s.c.fill[s.c.idx(q.x, q.z)] === F.void; if (deep) { for (const z of [-1.5, 1.5]) s.put('bridge_rail', side * (half - 0.3), z, Math.PI / 2); return; } s.put((['banner', 'barrel', 'torch', 'weapon_rack', 'crate'] as const)[i % 5]!, side * (half - 0.6), 0, -side * Math.PI / 2); },
    rooms: {
      S: { name: 'Treppe zur Mauer', foot: box(10, 10, 4), floor: { base: G.stone, rim: G.moss, built: true }, props: '!gatehouse -4 -11.2 0 0.9; banner 5 -8.8; torch 7.6 -7.6; crate -8.6 2; barrel -8.8 4; weapon_rack -8.6 -2 90' },
      A: { name: 'Der Nordturm', foot: round(13), floor: { base: G.stone, rim: G.tile, built: true }, props: '!tower_ruin -9 -10 30 1.2; row weapon_rack -3 -11 5 -11 3; banner -5.4 -10.6; banner 7.4 -10; brazier 10 -6; barrel -11.4 -4; barrel -11.6 -2; crate -11.4 0.6; row bridge_rail -9 9 9 9 5; skull_pile 4 10' },
      B: { name: 'Schützenstand', foot: box(12, 8), floor: { base: G.stone, rim: G.dirt, built: true }, props: 'row weapon_rack -9.6 -7 9 -7 4; row barrel -10.8 -3 -10.8 0 2; brazier 3 -6.6; row bridge_rail -10 7.4 10 7.4 6; crate 10.6 4; bones -6 5' },
      F: { name: 'Wachstube im Treppenturm', foot: round(9), floor: { base: G.wood, rim: G.stone, built: true }, props: 'bunk -6.4 -3.4 60; bunk -3 -6.6 20; table 4 -5.4 -20; candles 5.6 -4; weapon_rack 6.8 0 -90; barrel -7.4 1.4' },
      C: { name: 'Der Eckturm', foot: round(13.5), floor: { base: G.stone, rim: G.moss, built: true, plaza: [5, G.tile] }, props: '!tower_ruin -10 -9.4 45 1.3; banner -5.6 -11.2; banner -11.4 -4 90; brazier -11.4 0; weapon_rack 0 -12 0; row rubble 6 -10 10 -6 3; row bridge_rail 11.4 -4 11.4 6 4 90; crate -8 8; barrel -6.4 9.4' },
      D: { name: 'Die Bresche', foot: box(8, 11, 0, 1.2), floor: { base: G.stone, rim: G.dirt, depth: 4 }, props: 'wall_ruin -6.6 -7 90; rubble -6 -3; rubble -5.6 0 40 1.2; rubble 5 -7.6; cart -5.6 5 20; row bridge_rail 7.4 -8 7.4 8 5 90; bones 2 7; banner_torn -6.8 8' },
      E: { name: 'Bastion der Hauptfrau', foot: box(15, 14, 6), floor: { base: G.tile, rim: G.stone, built: true }, props: '!tower_ruin -12 -10.6 45 1.4; !statue_giant 1 -13.6 0 0.9; banner -4 -12.4 0 1.3; banner 6 -12.4 0 1.3; row brazier -13 -3 -13 7 2 90; row weapon_rack 9 -11 12 -8 2 -45; row bridge_rail 14.2 -6 14.2 6 4 90; row bridge_rail -7 13.2 7 13.2 4; barrel -13 2; crate -12.4 4' },
    },
  },
  // Von außen nach innen: Die Gassen biegen immer weiter ein, bis sich der runde Markt öffnet
  q_valtheris_market: {
    half: 3.4, road: [G.path, G.stone],
    land: (d) => d.all(F.ruin).ring(5).disc(38, 48, 13, F.forest).rect(94, 100, 142, 142, F.void, 2),
    rooms: {
      S: { name: 'Hof der Lastträger', foot: box(10, 10), floor: { base: G.dirt, rim: G.moss }, props: '!house_ruin -6 -11 0; !house_ruin -11 -3 90; cart 6 -7 30; row sacks -8 4 -8 7 2; crate 8 3; barrel 8.4 5' },
      A: { name: 'Hof des Glasbläsers', foot: box(12, 11), floor: { base: G.stone, rim: G.dirt, built: true }, props: '!forge_ruin -9 -8.6 45 0.9; row table 0 -9.6 7 -9.6 3; crystal_blue 10 -9 0 0.8; urn 3.4 -8; urn 8.8 -7; barrel -10.8 1; barrel -10.6 3; row crate -9 8 -5 9 3; lantern 10.6 2' },
      B: { mod: 'Marktgasse der Tuchweber', foot: box(12, 11) },
      C: { name: 'Goldschmiedehof', foot: box(12, 12, 3), floor: { base: G.tile, rim: G.stone, built: true }, props: '!house_ruin 3 -13 0; !gearwork -9.6 -9.4 45 0.9; chain_pillar -5 -10; table 8.8 -7 -30; candles 7 -8; row pillar -11 -3 -11 7 3 90; crate 10.4 4; crystal_blue 10 -3 20 0.7' },
      D: { name: 'Fischhalle', foot: box(9, 9), floor: { base: G.stone, rim: G.shallow, built: true }, props: 'row table -6 -7.4 4 -7.4 4; row barrel -8 -4 -8 4 4; row fish_rack 7.4 -4 7.4 3 2 -90; urn 6 -7.4' },
      E: { name: 'Der Marktplatz', foot: round(20), floor: { base: G.stone, rim: G.tile, built: true, plaza: [9, G.tile] }, props: '!bell_tower -13.6 -13.4 45 1.15; !house_ruin -4 -20.6 0; !house_ruin 3.4 -20.8 0; !house_ruin -20.6 -4 90; !house_ruin -20.6 3.4 90; well 9.6 -10 0 1.1; row table -9 -15.4 0 -16.6 3 10; row banner -11 -14.6 2 -17.4 3 10; row table -16.8 -8 -17.4 2 3 90; row banner -16 -10.4 -18 5 3 85; row crate 12 -13 15 -9 3 -45; cart -13 11 30; cart 14 6 -40; barrel -15 8; row lantern -10 16 12 15 3' },
    },
  },
  // Eine einzige gerade Prachtstraße, drei Torhöfe hintereinander, am Ende das Tor selbst
  q_valtheris_seals: {
    way: 'gerade', half: 5, road: [G.tile, G.stone],
    land: (d) => d.all(F.ruin).ring(5).rect(0, 0, 22, 100, F.void, 2).rect(100, 80, 122, 172, F.forest, 2),
    side: (s, i, side, half) => { const x = side * (half - 0.6), k = i % 3; s.put(k === 0 ? 'statue' : k === 1 ? 'brazier' : 'pillar', x, 0, -side * Math.PI / 2, { scale: k ? 1 : 1.2 }); },
    rooms: {
      S: { name: 'Beginn der Königsstraße', foot: box(10, 10, 3), floor: { base: G.stone, rim: G.moss, built: true }, props: 'statue -7.4 -7.4 45 1.4; !house_ruin 3 -11 0; brazier -8.8 0; banner -8.8 4 90; urn 8.6 -8' },
      A: { name: 'Hof der Stadtwache', foot: box(14, 13), floor: { base: G.stone, rim: G.moss, built: true, plaza: [6, G.tile] }, props: 'row !statue -12.8 -8 -12.8 8 4 90 1.2; row weapon_rack 8 -12 12 -12 2; banner -8 -12 0 1.2; banner 6 -12 0 1.2; row crate 12.4 -4 12.4 -1 2; brazier -10 -10.6; brazier 12.4 7; barrel 12.4 2; bones -8 9' },
      B: { name: 'Hof der Fahnen', foot: box(16, 10, 2), floor: { base: G.tile, rim: G.stone, built: true }, props: 'row !banner -14 -9 -6.4 -9 3 0 1.3; row !banner 6.4 -9 14 -9 3 0 1.3; row chain_pillar -13.6 -5 13.6 -5 2 0 1.2; row brazier -8.6 -7.6 8.6 -7.6 2; row urn -14.6 5 -14.6 8 2; row pillar_broken 14 5 14 8 2; skull_pile 11 8' },
      C: { name: 'Hof des toten Wächters', foot: box(14, 14, 7), floor: { base: G.stone, rim: G.corrupted, built: true, depth: 5, plaza: [7, G.tile] }, props: 'eclipse_shard -10 -8.6; row statue -12.8 -3 -12.8 5 2 90 1.4; statue_broken 12.6 -4 -90 1.2; row chain_pillar -7 -12.6 7 -12.6 2 0 1.3; skull_pile -9 -10.8; row skull_pile 10 -10 12 -7 2; crystal_violet 9 9; bones -10 8' },
      E: { name: 'Das versiegelte Tor', foot: box(17, 14, 2), floor: { base: G.tile, rim: G.stone, built: true, plaza: [8, G.stone] }, props: '!gatehouse 0 -15.6 0 1.6; !tower_ruin -13 -13 0 1.3; !tower_ruin 13 -13 0 1.3; row statue -15.6 -6 -15.6 8 3 90 1.4; row statue 15.6 -6 15.6 8 3 -90 1.4; brazier -5.6 -11.6 0 1.3; brazier 5.6 -11.6 0 1.3; banner -7.6 -12.8 0 1.4; banner 7.6 -12.8 0 1.4' },
      G: { name: 'Wachkapelle', foot: niches(9), floor: { base: G.stone, rim: G.moss, built: true }, props: 'altar 0 -8.4 0; candles -2 -8; candles 2 -8; statue -8.4 0 90; row log -3 -2 3 -2 2 0 0.8' },
      H: { name: 'Haus des Torschreibers', foot: box(9, 9), floor: { base: G.wood, rim: G.stone, built: true }, props: 'row !bookshelf -5 -8 5 -8 6; table 5.8 -4.4 -30; candles 4 -5.6; book_pile 6.8 0; statue_broken -7 -6 45 0.9' },
    },
  },
  // Inseln über dem Abgrund: Von der Königsbrücke stehen nur noch Bögen
  q_valtheris_guardian: {
    way: 'gerade', half: 4, road: [G.tile, G.stone], accent: 'statue_broken',
    land: (d) => d.all(F.void).disc(16, 146, 34, F.ruin, 2).rect(0, 0, 142, 5, F.wall).disc(24, 60, 13, F.ruin, 2).disc(132, 136, 12, F.ruin, 2),
    side: (s, i, side, half) => { for (const z of [-1.55, 1.55]) if ((i * 7 + side) % 5) s.put('bridge_rail', side * (half - 0.3), z, Math.PI / 2); if (i % 2) s.put(i % 4 === 1 ? 'brazier' : 'statue_broken', side * (half - 0.7), 0, -side * Math.PI / 2, i % 4 === 1 ? { light: VIOLET } : { variant: 0 }); },
    rooms: {
      S: { name: 'Letzter Hof der Stadt', foot: box(10, 10, 3), floor: { base: G.stone, rim: G.moss, built: true }, props: '!gatehouse -3 -11.6 0; banner_torn 4.6 -8.8; statue -8 -3 90 1.3; brazier -8.4 3; urn 7 -8' },
      A: { name: 'Brückenkopf', foot: box(13, 12, 5, 1), floor: { base: G.stone, rim: G.dirt, depth: 3, plaza: [5, G.tile] }, props: '!tower_ruin -9.6 -9.4 45 1.2; row statue -2 -11 6 -11 2 0 1.3; weapon_rack 10 -8 -45; row rubble 10 5 7 9 3; skull_pile -11 3; bones -7 8; banner_torn -11.6 -2 90 1.2' },
      B: { name: 'Pfeiler der Eide', foot: round(12, 1), floor: { base: G.tile, rim: G.stone, depth: 3 }, props: 'obelisk -7.6 -7.6 45 1.4; candles -5 -8; candles -8 -5; row statue_broken 2 -10.6 7 -8.4 2 -20; chain_pillar -10.4 2; coffin 8.8 4 60; skull_pile 5 9' },
      C: { name: 'Zerrissener Bogen', foot: box(10, 9, 4, 1.4), floor: { base: G.stone, rim: G.corrupted, depth: 4 }, props: '!arch_broken -7 -7.4 45 1.4; eclipse_shard 7 -6; rubble 7.6 3; crystal_violet -7.8 4; bones 0 7' },
      X: { mod: 'Der Königshof', foot: box(17, 17, 17 * 0.586) },
    },
  },
};
