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
      S: { name: 'Das Schild mit der Nadel', foot: facing(10, 10, 8), plan: 'rect path 0 -5 3 5; disc wood 5 5 3.4', props: '*house_ruin -6.5 -6.5 45 0.95; cloth_line 6 -7.5 0 1.1; row sacks -8.5 2 -8.5 5 2 90; crate 8.5 -4 20; mast 6 5.5 -130 0.8; barrel -4.5 7.5; lantern 1.5 -8' },
      A: { name: 'Der Hof der Färber', foot: round(12.6), mark: [6, -5.8], plan: 'disc shallow -5 5 3.6; disc wood 6 5 4; disc tile 0 0 3.6', props: '*smoke_hut -6 -6 45 1.4; row bath_tub:1 -10 0 -8.5 5 2 80 1.3; bath_tub:3 2 -10 0 1.3; bath_tub:2 -4 8.5 150 1.3; cloth_line 7.5 4 -110 1.2; cloth_line 5 8 -140 1.2; ~laundry 5 -9 -20; row barrel 9.5 -4 10.5 -1 3; urn 9.5 1; crate 1 10.5' },
      C: { name: 'Der Saal der Webstühle', foot: facing(12.4, 12, 7), on: G.wood, mark: [4.6, -6.6], plan: 'disc stone 0 0 4.4', props: '*loom -5 -5 45 1.6; row loom 8.5 -8 8.5 -3 2 -70 1.1; row loom -8 4 -4.5 8 2 130 1.1; row !archive_shelf 1.5 -11 5 -11 2; row !archive_shelf -11.5 1 -11.5 5 2 90; loom 6 6 -130 1.1; sacks 11 1; sacks 9.5 7.5 40; ~laundry 3 -9; candles -7.5 -1.5; candles 7 -9.5; crate -1 9.5' },
      D: { name: 'Die Gasse der Ballen', foot: box(10.6, 9.6, 2), plan: 'rect path 0 0 10 2.6; rect wood 0 -7 10 2.4', props: 'row sacks -8 -7.5 8 -7.5 4 0 1.2; row sacks -6 -5 -3 -5 2 0 1.1; cart 6.5 -4.5 70 0.9; ~laundry 0 -5; row sacks -8.5 4 -8.5 7 2 90; crate 8.5 4 20; crate 7.5 6 50; rubble 2 7.5' },
      E: { name: 'Das Lagerhaus der Flotte', foot: facing(13, 12, 7.4), on: G.wood, mark: [5.4, -6.6], plan: 'disc tile 0 0 4.4; rect stone -4 -4 2.4 4 45', props: '*ship_stern -6.5 -6.5 45 0.8; row crate 2 -10.5 9 -10.5 4 0 1.1; row crate 3.5 -9 7 -9 2 20; crane 10.5 -5 -80 0.9; row mast -11 3 -11 7 2 90 0.8; row sacks -7 8 -4 9.5 2 150; anchor 6.5 6 -130; cask 10.5 3 -100 0.8; row barrel 3 10 5.5 9.5 3; nets -8.5 1.5; lantern 11.5 0' },
      X: { name: 'Der Trockenplatz auf der Mauer', foot: round(12.6), plan: 'disc tile 0 0 5; disc wood -5 -5 3.4', props: '*mast -6 -6 45 1.6; mast 6 -8.5 -20 1.1; mast -8.5 6 110 1.1; ~laundry -2 -7.5 20; ~laundry -7.5 -2 70; ~laundry 0 -9; row cloth_line 9 -4 9.5 2 2 -90 1.1; cloth_line -1.5 9.5 170 1.1; sail_tent 7 7 -130 0.7; mooring 10.5 4; sacks -6.5 5.5; crate 4 10' },
    },
  },
};
