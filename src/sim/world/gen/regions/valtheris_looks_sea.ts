/** Valtheris, Rückweg des Nebelmeers: der Hof, in dem früher die Segel für die ganze Flotte genäht wurden. */
import { GROUND as G, SOLID as F } from '../canvas';
import { box, niches, round, type Look } from './valtheris_draw';

export const LOOKS_SEA: Record<string, Look> = {
  // Färbergasse, Webstühle, ein Lagerhaus voller Ballen und der windige Trockenplatz auf der Mauer
  q_sea_sailmakers: {
    way: 'gasse', half: 3.4, road: [G.stone, G.path], accent: 'house_ruin',
    land: (d) => d.all(F.ruin).ring(5).disc(66, 118, 15, F.water, 1.4).rect(110, 104, 152, 154, F.cliff, 2),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('mooring', side * (half - 0.4), 0); else if (i % 3 === 1 && side > 0) s.put('crate', half - 0.3, 0, 0.3, { scale: 0.8 }); else if (i % 4 === 2) s.put('lantern', side * (half - 0.4), 0, 0, { light: false }); },
    rooms: {
      S: { name: 'Das Schild mit der Nadel', foot: box(10, 10, 3), floor: { base: G.stone, rim: G.moss, built: true }, props: '!arch 4 -9.8 0 1.2; sacks -6 -6 30; crate 7 -5 30; barrel 7.6 2; lantern -7.6 3' },
      A: { name: 'Der Hof der Färber', foot: round(12.6), floor: { base: G.stone, rim: G.ash, built: true, plaza: [5, G.shallow] }, props: '!house_ruin -9 -9 45; bath_tub 5 -9 0; bath_tub 9 -5 -60; row barrel -11 1 -10.4 6 3; cloth_line 7 8 20; urn 10.6 2' },
      C: { name: 'Der Saal der Webstühle', foot: niches(12.4), floor: { base: G.wood, rim: G.stone, built: true }, props: '!archive_shelf -5 -12.4 0 1.1; loom 4 -10.6 0; loom -10.4 1 90; loom 10.2 0 -90; sacks 8 7; crate -8 8 20; candles 0 -9' },
      D: { name: 'Die Gasse der Ballen', foot: box(10, 9.6, 2), floor: { base: G.stone, rim: G.path, built: true }, props: 'row sacks -6 -7.6 4 -7.6 3; crate 8 -4 -90; cart -7 5 30; rubble 6 7' },
      E: { name: 'Das Lagerhaus der Flotte', foot: box(13, 12, 1), floor: { base: G.wood, rim: G.tile, built: true }, props: '!crane -9 -8.4 45; row crate 1 -10 6 -10 3; mast 11 -2 0 0.8; sacks -10.6 6; anchor 10 7 40; barrel -11 -1' },
      X: { name: 'Der Trockenplatz auf der Mauer', foot: round(12.6), floor: { base: G.stone, rim: G.moss, built: true, plaza: [7, G.tile] }, props: '!mast -8 -9 0 1.2; !mast 8 -9 0 1.1; cloth_line 0 -10.6 0; cloth_line -10.6 2 90; banner_torn 11 1 -90; mooring 9.4 6; crate -9 7 20' },
    },
  },
};
