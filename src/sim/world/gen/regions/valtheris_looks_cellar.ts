/** Valtheris, Rückweg des Kapitels in der Unterstadt: drei Hinterhöfe derselben Straße, in jedem eine Kellerluke, die seit hundert Jahren niemand geöffnet hat. */
import { GROUND as G, SOLID as F } from '../canvas';
import { box, cross, round, type Look } from './valtheris_draw';

export const LOOKS_CELLAR: Record<string, Look> = {
  q_cellar_hatches: {
    way: 'gasse', half: 3.6, road: [G.path, G.stone], accent: 'house_ruin',
    land: (d) => d.all(F.ruin).ring(5).rect(56, 62, 104, 90, F.void, 1.8).disc(14, 24, 13, F.forest, 1.6).disc(118, 76, 12, F.forest, 1.8),
    side: (s, i, side, half) => { if (i % 3 === 0) s.put('barrel', side * (half - 0.4), 0); else if (i % 3 === 1 && side > 0) s.put('cloth_line', half - 0.1, 0, Math.PI / 2, { scale: 0.7 }); else if (i % 4 === 2) s.put('urn', side * (half - 0.4), 0); },
    rooms: {
      S: { name: 'Die Ecke Weberstraße', foot: box(10, 10, 3), floor: { base: G.stone, rim: G.moss, built: true }, props: '!arch_broken -4 -9.8 0 1.3; statue 6 -7 -30; crate -7.4 -4 20; barrel 7.6 1; lantern -7.6 3' },
      A: { name: 'Der Hof des Weinhändlers', foot: box(12, 11.4, 3), floor: { base: G.tile, rim: G.stone, built: true }, props: '!house_ruin -8.6 -8.4 45; cask 3 -9.6 0 0.9; row barrel 8 -8 10.4 -3 3; crate -10 3 20; rubble 7 8; lantern 10 5' },
      B: { name: 'Die Gasse der Topfhändler', foot: box(10, 9.4, 2), floor: { base: G.path, rim: G.stone, built: true }, props: 'row table -5 -7.6 3 -7.6 2; row urn -7.8 -3 -7.8 3 3; crate 7.6 -3 30; barrel 7.8 3' },
      C: { name: 'Der Hof der umgestürzten Mauer', foot: cross(12.6, 8.4), floor: { base: G.stone, rim: G.moss, built: true }, props: '!tower_ruin -5.6 -10.4 20 0.9; rubble 6 -9 0 1.3; pillar_broken 10.8 -4; well -10 2 0; crate 9 7 40; urn -6 10' },
      D: { name: 'Der Durchgang der Hebamme', foot: box(9.4, 9.8, 3), floor: { base: G.tile, rim: G.stone, built: true }, props: 'garden_bench 0 -8.4 0; bush -7.6 -4; urn 7.4 -4; cloth_line -7.4 3 90 0.8; rubble 6 6' },
      E: { name: 'Der Hof hinter Gretas Laden', foot: round(13.4), floor: { base: G.stone, rim: G.moss, built: true, plaza: [6, G.tile] }, props: '!house_ruin -9 -9.4 45 1.1; hearth 2 -11.6 0; row flour_sacks 7 -9.6 10 -6.6 2 -40; table 11 -1 -90; row crate -11.6 1 -11.6 5 2 90; barrel 9.6 6.6; lantern -8.6 8' },
    },
  },
};
