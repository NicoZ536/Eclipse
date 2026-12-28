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
      S: { name: 'Das Schild mit der Nadel', foot: facing(10, 10, 8), floor: { base: G.stone, rim: G.stone }, plan: 'rect path 0 -5 3 5; disc wood 5 5 3.4', props: '*house_ruin -6.4 -6.4 45 0.95; cloth_line 6 -7.6 0 1.1; row sacks -8.4 2 -8.4 5 2 90; crate 8.4 -4 20; mast 6 5.6 -130 0.8; barrel -4.6 7.4; lantern 1.6 -8' },
      A: { name: 'Der Hof der Färber', foot: round(12.6), floor: { base: G.stone, rim: G.stone }, mark: [6, -5.8], plan: 'disc shallow -5 5 3.6; disc wood 6 5 4; disc tile 0 0 3.6', props: '*smoke_hut -6 -6 45 1.4; row bath_tub:1 -10 0 -8.6 5 2 80 1.3; row bath_tub:3 0 -10 4 -9.4 1 0 1.3; bath_tub:2 -4 8.4 150 1.3; row cloth_line 7.6 4 7.6 4 1 -110 1.2; row cloth_line 5 8 5 8 1 -140 1.2; ~laundry 5 -9 -20; row barrel 9.6 -4 10.6 -1 3; urn 9.4 1; crate 1 10.6' },
      C: { name: 'Der Saal der Webstühle', foot: facing(12.4, 12, 7), floor: { base: G.wood, rim: G.wood }, mark: [4.6, -6.6], plan: 'disc stone 0 0 4.4', props: '*loom -5.2 -5.2 45 1.6; row loom 8.4 -8 8.4 -3 2 -70 1.1; row loom -8 4 -4.6 8 2 130 1.1; row !archive_shelf 1.4 -11.2 5 -11.2 2; row !archive_shelf -11.6 1 -11.6 5 2 90; loom 6 6 -130 1.1; sacks 11 1; sacks 9.6 7.6 40; ~laundry 3 -9 0; candles -7.6 -1.6; candles 7 -9.6; crate -1 9.6' },
      D: { name: 'Die Gasse der Ballen', foot: box(10.6, 9.6, 2), floor: { base: G.stone, rim: G.stone }, plan: 'rect path 0 0 10 2.6; rect wood 0 -7 10 2.4', props: 'row sacks -8 -7.4 8 -7.4 4 0 1.2; row sacks -6 -5.2 -3 -5.2 2 0 1.1; cart 6.6 -4.6 70 0.9; ~laundry 0 -5 0; row sacks -8.6 4 -8.6 7 2 90; crate 8.6 4 20; crate 7.4 6 50; rubble 2 7.4' },
      E: { name: 'Das Lagerhaus der Flotte', foot: facing(13, 12, 7.4), floor: { base: G.wood, rim: G.wood }, mark: [5.4, -6.6], plan: 'disc tile 0 0 4.4; rect stone -4 -4 2.4 4 45', props: '*ship_stern -6.4 -6.4 45 0.8; row crate 2 -10.4 9 -10.4 4 0 1.1; row crate 3.4 -8.8 7 -8.8 2 20; crane 10.6 -5 -80 0.9; row mast -11 3 -11 7 2 90 0.8; row sacks -7 8 -4 9.6 2 150; anchor 6.6 6 -130; cask 10.6 3 -100 0.8; row barrel 3 10 5.6 9.6 3; nets -8.6 1.4; lantern 11.6 0' },
      X: { name: 'Der Trockenplatz auf der Mauer', foot: round(12.6), floor: { base: G.stone, rim: G.stone }, plan: 'disc tile 0 0 5; disc wood -5 -5 3.4', props: '*mast -5.8 -5.8 45 1.6; mast 6 -8.4 -20 1.1; mast -8.4 6 110 1.1; ~laundry -2 -7.6 20; ~laundry -7.6 -2 70; ~laundry 0 -9 0; row cloth_line 9 -4 9.4 2 2 -90 1.1; row cloth_line -4 9 1 10 1 170 1.1; sail_tent 7 7 -130 0.7; mooring 10.4 4; row sacks -6.4 5.4 -6.4 5.4 1; crate 4 10' },
    },
  },
};
