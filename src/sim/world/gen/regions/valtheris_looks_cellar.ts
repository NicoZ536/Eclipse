/** Valtheris, Rückweg des Kapitels in der Unterstadt: drei Hinterhöfe derselben Straße, in jedem eine Kellerluke, die seit hundert Jahren niemand geöffnet hat. */
import { GROUND as G, SOLID as F } from '../canvas';
import { box, type Look } from './valtheris_draw';
import { at, facing, plus } from './valtheris_plan';

export const LOOKS_CELLAR: Record<string, Look> = {
  q_cellar_hatches: {
    way: 'gasse', half: 3.6, road: [G.path, G.stone], accent: 'house_ruin',
    land: (d) => d.all(F.ruin).ring(5).rect(56, 62, 104, 90, F.void, 1.8).disc(14, 24, 13, F.forest, 1.6).disc(118, 76, 12, F.forest, 1.8),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('barrel', side * (half - 0.4), 0); else if (i % 3 === 1 && side > 0) s.put('cloth_line', half - 0.1, 0, Math.PI / 2, { scale: 0.7 }); else if (i % 4 === 2) s.put('urn', side * (half - 0.4), 0); },
    worldProps: '^arch 93 114 90 1.1; ^arch 54 108 90 1.1; ^arch 30 86 0 1.1; ^arch 43 52 60 1.1; ^arch 82 36 90 1.1; ~laundry 58 108 90; ~laundry 78 36 90',
    rooms: {
      S: { name: 'Die Ecke Weberstraße', foot: facing(10, 10, 8), floor: { base: G.stone, rim: G.stone }, plan: 'rect path 0 0 10 2.6; disc grass -6 6 3', props: '*house_ruin -6.4 -6.4 45 0.95; statue 5 -8 -10 1.2; row crate 8 -4.6 8.6 -3 2 20; barrel 8.6 2; tree_dead -6.4 6.4 0 0.9; lantern -1.6 -8; garden_bench 3 7.6 170; urn 6.4 5.4' },
      A: { name: 'Der Hof des Weinhändlers', foot: facing(12, 11.4, 7.2), floor: { base: G.stone, rim: G.stone }, mark: [4.8, -6.4], plan: 'rect wood -4 -4 3 5 45; disc tile 0 0 4; disc corrupted 7 6 2.6', props: '*cask -5.6 -5.6 45 1.5; row cask -10 1 -10 5 2 90 1; row cask 2 -9.8 2 -9.8 1 0 1; row barrel 8 -9.4 10.6 -6 4; long_table 8.6 -2 -70 0.9; cart 5.6 6.4 -140 0.9; row barrel -6 8 -3.6 9.4 3; crate 10.4 3; sacks 9.4 5.6; lantern -8 -1.6' },
      B: { name: 'Die Gasse der Topfhändler', foot: box(11, 9.4, 2), floor: { base: G.path, rim: G.path }, plan: 'rect wood 0 -6.6 10 2.6; rect wood -8 5 3 3', props: 'row long_table -7 -6.4 7 -6.4 3 0 0.9; row cloth_line -4 -8.2 4 -8.2 2 0 1; row urn -9 -3.6 -9 -1.4 2 0 1.2; row urn 5 5.4 9 4 4 0 1.2; row urn -9 3.4 -6 6.6 4 0 1.1; ~bunting 0 -5 0; cart 7.6 6.4 -110 0.9; crate 9.4 -3 30' },
      C: { name: 'Der Hof der umgestürzten Mauer', foot: plus(facing(12.6, 9, 7), at(box(8.4, 12.6), 0, 0)), floor: { base: G.stone, rim: G.stone }, mark: [4.6, -7.6], plan: 'line dirt 3 -12 8 0 0 8 -11; disc grass -8 5 3', props: '*wall_ruin -5.4 -5.4 45 1.6; row rubble -9 -0.6 -8 3.6 2 0 1.5; row rubble 0 -9.6 3 -10.6 2 0 1.4; row pillar_broken 9.6 -5 10.6 3 2 -60 1.2; well 6.4 7 -140 1; row wall_ruin -5.6 9.6 -5.6 9.6 1 120 1.1; cart 10 -7.4 20 0.8; crate -3 10.6; urn 7 -10.6' },
      D: { name: 'Der Durchgang der Hebamme', foot: facing(9.8, 9.8, 6.6), floor: { base: G.stone, rim: G.stone }, plan: 'disc grass 5 5 3.4; rect tile -3 -3 2.4 3 45', props: '*cellar_door -5 -5 45 1.1; garden_bench -1.4 -8 10; row bush 4 -8 8 -6 3; row flower_bed -8 1 -8 4.6 2 90; cloth_line 7.6 2 -90; child_bed -4 6.6 140; bush 5 6.4; lantern -7.4 -1.4; urn 8.4 -3' },
      E: { name: 'Der Hof hinter Gretas Laden', foot: facing(13.4, 13, 7.8), floor: { base: G.stone, rim: G.stone }, mark: [2.2, -7.4], plan: 'disc tile 0 0 5.6; rect wood 9 -8 4 4; disc grass -8 8 4', props: '*house_ruin -6.4 -6.4 45 1.1; hearth 7 -11.4 0 1.1; row flour_sacks 10.6 -9 11.6 -5.6 2 -60; table 6.4 -7 -20; table 9 -4 -60; row firewood 2.4 -11 2.4 -11 1; row crate -10.6 1 -10.6 4 2 90 1.1; well -6.6 7 140 0.9; row stump 6 6.4 9 4.6 2; long_table 6.6 9 -160 0.9; ~lamp_line 7 5 -30; barrel 12 1; hen -8 10; lantern -1.4 -10' },
    },
  },
};
