/** Abschnitte für Schlittenzug und Boss: Linns Schlittenweg, die Schauflerstraße und die Auffahrt zum Schlittenhof. */
import type { FrostLook } from './frostcrown_kit';
import { BACK, C, G, P, SOLID, arch, band, blob, court, fwd, hero, lake, posts, rim, room, row, scenes, sdBox, set } from './frostcrown_kit';

const torches = (d: number, gap: number) => (x: Parameters<typeof fwd>[0]) => posts(x, d, gap, (s) => s.put('torch', 0, 0, 0, { tall: true }));
const shed = set([G.wood, 3], ['sledge', -1.6, -1.4, 0.2, 0.8], ['firewood', 1.4, -2], ['barrel', 2.8, -1.4], ['lantern', 0.2, -2.8]);

export const SLED: Record<string, FrostLook> = {
  // ------------------------------------------------------------ Linns Schlittenweg: unten Tannen, dann die Mauer der Burg, oben das Hoftor
  frost_sled: {
    land(c, p, at) { band(c, p, SOLID.cliff, 7); lake(c, at(20, 112), 26, SOLID.forest, 3); lake(c, at(66, 112), 9, SOLID.forest, 2); lake(c, at(122, 160), 20, SOLID.forest, 3); const w = at(112, 58); c.tint(sdBox(w.x, w.z, 16, 9, -0.2, 2), w, 28, SOLID.wall, 0.4); lake(c, at(10, 70), 12, SOLID.void, 2); },
    shape: { S: blob(1.4), X: court(1, 0.95, 0.24) },
    rooms: {
      S: room('Brannocs Schuppen am Pass', (x) => { hero(x, 'house_ruin', 2.8, { scale: 0.8 }); scenes(x, 2.8, shed, P.woodpile); rim(x, 9, ['tree_pine', 'snow_drift', null, 'fence'], 1.1); }),
      A: room('Unter dem Schneebrett', (x) => { hero(x, 'ice_spire', 0.8, { scale: 2.6 }); scenes(x, 3, P.pines, P.pines); rim(x, 12, ['rock_large', 'snow_drift', 'tree_pine', null], 1.1); }, { fires: 0 }),
      B: room('Die umgestürzte Kutsche', (x) => { hero(x, 'cart', 1.4, { scale: 1.3, lean: -0.3 }); scenes(x, 3, P.buriedSledge, P.pines); rim(x, 10, ['snow_drift', 'tree_pine', null, 'frozen_traveler']); }),
      C: room('Am unteren Falltor', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 0.95 }); scenes(x, 3, C.armoury); rim(x, 10, ['banner_torn', 'snow_drift', null, 'barrel']); }, { fires: 0, shape: (x) => { x.mid().paint(8, G.stone, 1.4); } }),
      D: room('An der Burgmauer', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'banner', 3, k * 7.6, -5, k * 7.6, 5, 0, { tall: true }); scenes(x, 3, C.parapet); rim(x, 9, ['snow_drift', null, 'pillar_broken']); }),
      E: room('Haus der Kutscher', (x) => { hero(x, 'house_ruin', 2.8, { scale: 1 }); scenes(x, 3, P.wainwright); rim(x, 10, ['fence', 'snow_drift', null, 'lantern']); }, { fires: 0 }),
      X: room('Vor dem Schlittenhof', (x) => { const s = x.at(BACK, 11); s.put('arch', 0, 0, 0, { scale: 1.6, inSolid: true, tall: true }); torches(4, 4)(x); rim(x, 12, ['banner', 'snow_drift', 'torch', null], 1, 1); }, { shape: (x) => { x.mid().paint(9, G.stone, 0.8); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('lantern', side * (half + 0.4), 0, 0, { light: false }); else s.put(i % 2 ? 'snow_drift' : 'tree_pine', side * (half + 0.8), 0, 0, { scale: 1.1, inSolid: true }); },
  },
};
void arch;
