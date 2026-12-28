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
      S: { name: 'Die Ecke Weberstraße', foot: facing(10, 10, 8), plan: 'rect path 0 0 10 2.5; disc grass -6 6 3', props: '*house_ruin -6.5 -6.5 45 0.95; statue 5 -8 -15 1.2; row crate 8 -5 9 -3 2 15; barrel 9 2; tree_dead -7 7; lantern -2 -8; garden_bench 3 8 165; urn 7 6' },
      A: { name: 'Der Hof des Weinhändlers', foot: facing(12, 11.4, 7.2), mark: [4.8, -6.4], plan: 'rect wood -4 -4 3 5 45; disc tile 0 0 4; disc corrupted 7 6 2.5', props: '*cask -5.5 -5.5 45 1.5; row cask -10 1 -10 5 2 90; row barrel 8 -10 11 -6 4; cart 6 7 -135; row barrel -6 8 -4 10 3; crate 11 3; sacks 10 6' },
      B: { name: 'Die Gasse der Topfhändler', foot: box(11, 9.4, 2), on: G.path, plan: 'rect wood 0 -7 10 2.5; rect wood -8 5 3 3', props: 'row long_table -7 -7 7 -7 3; row urn -9 -4 -9 -2 2 0 1.2; row urn 5 6 9 4 4 0 1.2; row urn -9 4 -6 7 4; ~bunting 0 -5; cart 8 7 -105; crate 10 -3 30' },
      C: { name: 'Der Hof der umgestürzten Mauer', foot: plus(facing(12.6, 9, 7), at(box(8.4, 12.6), 0, 0)), mark: [4.6, -7.6], plan: 'line dirt 3 -12 8 0 0 8 -11; disc grass -8 5 3', props: '*wall_ruin -5.5 -5.5 45 1.6; row rubble -9 -1 -8 4 2 0 1.5; row rubble 0 -10 3 -11 2 0 1.4; row pillar_broken 10 -5 11 3 2 -60 1.2; well 7 7 -135; wall_ruin -6 10 120; cart 10 -8 15 0.8; crate -3 11; urn 7 -11' },
      D: { name: 'Der Durchgang der Hebamme', foot: facing(9.8, 9.8, 6.6), plan: 'disc grass 5 5 3; rect tile -3 -3 2.5 3 45', props: '*cellar_door -5 -5 45 1.1; row bush 4 -8 8 -6 3; row flower_bed -8 1 -8 5 2 90; child_bed -4 7 135; bush 5 7; urn 9 -3' },
      E: { name: 'Der Hof hinter Gretas Laden', foot: facing(13.4, 13, 7.8), mark: [2.2, -7.4], plan: 'disc tile 0 0 6; rect wood 9 -8 4 4; disc grass -8 8 4', props: '*house_ruin -6.5 -6.5 45 1.1; row flour_sacks 11 -9 12 -6 2 -60; table 7 -7 -15; table 9 -4 -60; row crate -11 1 -11 4 2 90; well -7 7 135; row stump 6 7 9 5 2; long_table 7 9 -165; ~lamp_line 7 5 -30; barrel 12 1; hen -8 10' },
    },
  },
};
