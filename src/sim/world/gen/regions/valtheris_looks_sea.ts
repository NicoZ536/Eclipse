/** Valtheris, Rückweg des Nebelmeers: der Hof, in dem früher die Segel für die ganze Flotte genäht wurden. */
import { GROUND as G, SOLID as F } from '../canvas';
import { box, round, type Look } from './valtheris_draw';
import { facing } from './valtheris_plan';

export const LOOKS_SEA: Record<string, Look> = {
  // Färbergasse, Webstühle, ein Lagerhaus voller Ballen und der windige Trockenplatz auf der Mauer
  q_sea_sailmakers: {
    way: 'gasse', half: 3.4, road: [G.stone, G.path], accent: 'house_ruin',
    land: (d) => d.all(F.ruin).ring(5).disc(66, 118, 15, F.water, 1.4).rect(110, 104, 152, 154, F.cliff, 2),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('mooring', side * (half - 0.4), 0); else if (i % 3 === 1 && side > 0) s.put('crate', half - 0.3, 0, 0.3, { scale: 0.8 }); else if (i % 4 === 2) s.put('lantern', side * (half - 0.4), 0, 0, { light: false }); },
    worldProps: '~laundry 21 111 0; ~laundry 23 107 0; ~laundry 46 80 60; ^arch 84 82 60 1.1; ^arch 115 74 40 1.1; ^arch 111 42 60 1.1',
    rooms: {
      S: { name: 'Das Schild mit der Nadel', foot: facing(10, 10, 8), plan: 'rect path 0 -5 3 5; disc wood 5 5 3', props: '*house_ruin -6.5 -6.5 45 0.95; banner 2 -8 0 1.5; loom 8 3 -90; cloth_line 6 -8; row sacks -9 2 -9 5 2 90; crate 9 -4 15; barrel -5 8' },
      A: { name: 'Der Hof der Färber', foot: round(12.6), mark: [6, -5.8], plan: 'disc shallow -5 5 4; disc wood 6 5 4; disc tile 0 0 4', props: '*smoke_hut -6 -6 45 1.4; row bath_tub:1 -10 0 -9 5 2 75 1.3; bath_tub:2 -4 9 150 1.3; ~laundry 5 -9 -15; row barrel 10 -4 11 -1 3' },
      C: { name: 'Der Saal der Webstühle', foot: facing(12.4, 12, 7), on: G.wood, mark: [4.6, -6.6], plan: 'disc stone 0 0 4', props: '*loom -5 -5 45 1.6; row loom 9 -8 9 -3 2 -75; row loom -8 4 -5 8 2 135; row !archive_shelf 2 -11 5 -11 2; row !archive_shelf -12 1 -12 5 2 90; sacks 10 8 45; ~laundry 3 -9; candles -8 -2; candles 7 -10; crate -1 10' },
      D: { name: 'Die Gasse der Ballen', foot: box(10.6, 9.6, 2), plan: 'rect path 0 0 10 2.5; rect wood 0 -7 10 2.5', props: 'row sacks -8 -8 8 -8 4 0 1.2; row sacks -6 -5 -3 -5 2; cart 7 -5 75; ~laundry 0 -5; row sacks -9 4 -9 7 2 90; crate 9 4 15; crate 8 6 45; rubble 2 8' },
      E: { name: 'Das Lagerhaus der Flotte', foot: facing(13, 12, 7.4), on: G.wood, mark: [5.4, -6.6], plan: 'disc tile 0 0 4; rect stone -4 -4 2.5 4 45', props: '*ship_stern -6.5 -6.5 45 0.8; row crate 2 -11 9 -11 4; row crate 4 -9 7 -9 2 15; crane 11 -5 -75; row mast -11 3 -11 7 2 90 0.8; row sacks -7 8 -4 10 2 150; anchor 7 6 -135; row barrel 3 10 6 10 3; nets -9 2; lantern 12 0' },
      X: { name: 'Der Trockenplatz auf der Mauer', foot: round(12.6), plan: 'disc tile 0 0 5; disc wood -5 -5 3', props: '*mast -6 -6 45 1.6; mast 6 -9 -15; mast -9 6 105; ~laundry -2 -8 15; ~laundry -8 -2 75; ~laundry 0 -9; row cloth_line 9 -4 10 2 2 -90; mooring 11 4; sacks -7 6; crate 4 10' },
    },
  },
};
