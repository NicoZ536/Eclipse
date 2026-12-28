/** Valtheris, Rückweg des Ketten-Kapitels: die Werkstatt, in der Brannocs Urgroßvater, Arnulf und Frauke die Kette gezeichnet und geprobt haben. */
import { GROUND as G, SOLID as F } from '../canvas';
import { box, round, type Look } from './valtheris_draw';
import { facing } from './valtheris_plan';

export const LOOKS_CHAIN: Record<string, Look> = {
  // Eine Werkstattgasse in der Stadt: Kohlenhof, Zeichensaal, Probierplatz, und dahinter das alte Haus der Brüder
  q_chain_workshop: {
    way: 'gasse', half: 3.6, road: [G.stone, G.ash], accent: 'house_ruin',
    land: (d) => d.all(F.ruin).ring(5).disc(76, 66, 12, F.void, 1.2).rect(0, 104, 60, 132, F.cliff, 2),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('barrel', side * (half - 0.4), 0); else if (i % 3 === 1 && side > 0) s.put('chain_link', half - 0.2, 0, 0.6, { scale: 0.7 }); else if (i % 4 === 2) s.put('lantern', side * (half - 0.4), 0, 0, { light: false }); },
    worldProps: '^arch 102 108 90 1.1; ^arch 64 98 90 1.1; ^arch 43 71 0 1.1; ^arch 56 38 60 1.1; ^arch 88 30 90 1.1; ^arch 112 51 20 1.1',
    rooms: {
      S: { name: 'Das Schild der Kettenschmiede', foot: facing(10, 10, 8), plan: 'disc ash 0 0 4.6', props: '*house_ruin -6.5 -6.5 45 0.9; chain_link 2.5 -8 0 0.9; anvil 6.5 -5.5 -40 1.2; row crate -8.5 2 -8.5 4 2 90; barrel -6.5 6; lantern 7.5 3; row blocks 3 7.5 6 6.5 2 -30; banner 8.5 -7.5 -45 1.2' },
      A: { name: 'Der Kohlenhof', foot: facing(13, 12, 7.4), floor: { base: G.ash, rim: G.stone }, mark: [5.4, -6.6], plan: 'disc stone 0 0 4.4; rect stone 9 0 4 3', props: '*crane -6 -6 45 1.3; coal_heap -9.5 0.5 60; coal_heap 0.5 -9.5 20; coal_heap -5.5 6 0 0.8; row ~rail_track 6 -10 6 -2 3; ore_cart 6 -9.5; bellows 10.5 -5 -80; row barrel -11.5 5 -10.5 9 4; ore_cart 5.5 6.5 140; cart 9 7.5 -150; chain_link -2 10 160 0.8; lantern 11.5 1' },
      B: { name: 'Die Gasse der Lehrlinge', foot: box(10.6, 10, 2), plan: 'rect wood -5 -6 5 3; rect wood 7 5 3 4; disc ash 0 0 3', props: 'row bunk -8 -7.5 -2.5 -7.5 2; bunk 8.5 3 -90; bunk 8.5 6.5 -90; table 4.5 -6.5 -10; row stump 3 -5 6 -4.5 2 0 0.8; weapon_rack 9.5 -4 -90; row crate -9 1 -9 4 2 90; ~laundry -3 -5.5; anvil -5 5.5 130; barrel -7 7; candles 6.5 -7.5' },
      C: { name: 'Der Zeichensaal', foot: facing(12.4, 12, 7), on: G.wood, mark: [4.8, -6.6], plan: 'disc tile 0 0 4.4; rect stone -4 -4 2 4 45', props: '*archive_shelf -5.5 -5.5 45 1.3; row !archive_shelf 2 -11 8 -11 2; row !archive_shelf -11.5 2 -11.5 8 2 90; row drafting_table 9.5 -7 9.5 -1.5 2 -80; row drafting_table -7.5 4.5 -5 8 2 130; lectern 5.5 5.5 -135; book_pile 7 4.5; chain_link 4 9.5 170 0.8; row candles 7.5 -8.5 -8.5 1.5 2; easel -1.5 9.5 170; row crate 10.5 5 10.5 8 2' },
      D: { name: 'Der Probierplatz', foot: round(10.6), floor: { base: G.stone, rim: G.dirt }, plan: 'disc ash 0 0 5; ring tile 0 0 0 2.4', props: '*drop_hammer -5.5 -5.5 45 1.2; row chain_link -8.5 0.5 -7 5 2 80 0.9; row chain_link 1 -8.5 6 -7.5 2 -10 0.9; row chain_pillar 8 -3 8 3 2 -90; barrel -4 7.5; anvil 5 6 -130; rubble 1 8.5; lantern 6.5 -5.5' },
      E: { name: 'Die Stube der beiden Brüder', foot: facing(13, 11.6, 7.2), on: G.wood, mark: [5, -6.6], plan: 'rect tile -4 -4 2.6 4 45; disc stone 0 0 3', props: '*hearth -5.5 -5.5 45 1.4; long_table 7.5 -6 -50 1.1; garden_bench 7.5 -6 -50; bunk -10.5 1 90; bunk -10.5 4.5 90; bookshelf 3 -10.5; fur_rug -3 -3 45; anvil 6 6 -130; row crate -7 8.5 -4.5 9.5 2 20; loom 11.5 1 -90; chain_link 2 9.5 170 0.7; candles 9 -7.5; urn 11.5 5' },
      X: { name: 'Der Hof mit dem Kettenmodell', foot: round(12.6), plan: 'disc tile 0 0 6; ring ash 0 0 6 8', props: '*crane -6 -6 45 1.4; sun_link 1.5 -9.5 10 0.7; sun_link -9.5 1.5 80 0.7; row pillar 8 -6 10 -1 2 0 1.1; chain_pillar -5.5 8 130; anvil 6 6 -130 1.2; barrel 9.5 4; blocks 1 10 10; banner_torn 4.5 -10.5 -20 1.3; lantern -10.5 -2' },
    },
  },
};
