/** Valtheris, Rückweg des Ketten-Kapitels: die Werkstatt, in der Brannocs Urgroßvater, Arnulf und Frauke die Kette gezeichnet und geprobt haben. */
import { GROUND as G, SOLID as F } from '../canvas';
import { box, niches, round, type Look } from './valtheris_draw';

export const LOOKS_CHAIN: Record<string, Look> = {
  // Eine Werkstattgasse in der Stadt: Kohlenhof, Zeichensaal, Probierplatz, und dahinter das alte Haus der Brüder
  q_chain_workshop: {
    way: 'gasse', half: 3.6, road: [G.stone, G.ash], accent: 'house_ruin',
    land: (d) => d.all(F.ruin).ring(5).disc(76, 66, 12, F.void, 1.2).rect(0, 104, 60, 132, F.cliff, 2),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('barrel', side * (half - 0.4), 0); else if (i % 3 === 1 && side > 0) s.put('chain_link', half - 0.2, 0, 0.6, { scale: 0.7 }); else if (i % 4 === 2) s.put('lantern', side * (half - 0.4), 0, 0, { light: false }); },
    rooms: {
      S: { name: 'Das Schild der Kettenschmiede', foot: box(10, 10, 3), floor: { base: G.stone, rim: G.moss, built: true }, props: '!arch -4 -9.8 0 1.2; anvil 6 -6 -30; crate -7 -5 30; barrel -7.6 2; lantern 7.6 3' },
      A: { name: 'Der Kohlenhof', foot: box(13, 12, 4), floor: { base: G.ash, rim: G.stone, built: true }, props: '!house_ruin -9 -9.4 45; coal_heap 5 -9 0 0.9; bellows 10 -4 -90; row barrel -11 1 -11 6 3; cart 9 6 200; chain_link -7 9 30 0.8' },
      B: { name: 'Die Gasse der Lehrlinge', foot: box(9.6, 10, 2), floor: { base: G.stone, rim: G.ash, built: true }, props: 'row bunk -6 -8 4 -8 2; weapon_rack 8 -4 -90; crate -7.8 2; rubble 6 7' },
      C: { name: 'Der Zeichensaal', foot: niches(12.4), floor: { base: G.wood, rim: G.tile, built: true }, props: '!archive_shelf -5 -12.4 0 1.1; drafting_table 3 -11 0; drafting_table -10.6 1 90; lectern 10.4 -1 -90; book_pile 8.6 6; row crate -8 9.4 -5 10.4 2; candles 0 -9' },
      D: { name: 'Der Probierplatz', foot: round(10), floor: { base: G.stone, rim: G.dirt, built: true, plaza: [5, G.ash] }, props: 'row chain_link -7 -6 3 -8 3 20 0.8; drop_hammer 7 -4 -45; barrel -8 3; rubble 5 7' },
      E: { name: 'Die Stube der beiden Brüder', foot: box(13, 11.6, 1), floor: { base: G.wood, rim: G.stone, built: true }, props: '!hearth -6 -10.6 0 1.1; long_table 4 -8.6 0; garden_bench 4 -6.6 180; bunk -11 -3 90; bunk 11 -2 -90; fur_rug -8.4 3; urn 10.6 6; crate -10.6 8' },
      X: { name: 'Der Hof mit dem Kettenmodell', foot: round(12.6), floor: { base: G.stone, rim: G.moss, built: true, plaza: [7, G.tile] }, props: '!crane -8 -8.6 45; sun_link 4 -11 0 0.7; row pillar 9 -7 11.4 -2 2; banner_torn -11 1 90; anvil -9.6 5 60; barrel 9.4 6' },
    },
  },
};
