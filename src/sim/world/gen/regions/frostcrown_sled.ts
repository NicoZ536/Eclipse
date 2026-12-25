/** Abschnitte für Schlittenzug und Boss: Linns Schlittenweg, die Schauflerstraße und die Auffahrt zum Schlittenhof. */
import type { PropKind } from '../../../../contracts/ids';
import type { FrostLook } from './frostcrown_kit';
import { BACK, C, G, P, SOLID, band, blob, court, fwd, hero, lake, posts, rim, room, row, scenes, sdBox, set } from './frostcrown_kit';

const torches = (d: number, gap: number) => (x: Parameters<typeof fwd>[0]) => posts(x, d, gap, (s) => s.put('torch', 0, 0, 0, { tall: true }));
const shed = set([G.wood, 3], ['sledge', -1.6, -1.4, 0.2, 0.8], ['firewood', 1.4, -2], ['barrel', 2.8, -1.4], ['lantern', 0.2, -2.8]);

/** Hier wird geschaufelt: aufgeworfener Schnee, Werkzeug an der Karre */
const dig = set([G.dirt, 3], ['snow_drift', -2.2, -1.6, 0.3, 1.6], ['snow_drift', 0.4, -2.6, 1, 1.4], ['weapon_rack', 2.6, -1.9, -0.3, 0.8], ['firewood', 2.2, 0.4, 0.4], ['lantern', -0.4, -0.4]);
const kitchen = set([G.wood, 3.2], ['cold_forge', 0, -2.2, 0, 0.8], ['table', -2.8, -1, 0.3, 0.8], ['barrel', 2.4, -2], ['sacks', 3, -0.6, 0.6], ['firewood', -1.4, 0.8, 0.2]);
/** Säumt die Bahn durch den Raum: links und rechts eine Reihe, mit Lücken, durch die Gegner und Helden kommen */
const flank = (x: Parameters<typeof fwd>[0], kinds: readonly (PropKind | null)[], off = 6.4, scale = 1.3) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) kinds.forEach((kind, i) => { if (kind) s.put(kind, k * (off + (i % 2) * 0.7), (i - (kinds.length - 1) / 2) * 3 + k * 0.6, kind === 'fence' ? 1.57 : i, { scale }); }); };
const HEAPS = ['snow_drift', 'snow_drift', 'fence', 'snow_drift', null] as const;

export const SLED: Record<string, FrostLook> = {
  // ------------------------------------------------------------ Linns Schlittenweg: unten Tannen, dann die Mauer der Burg, oben das Hoftor
  frost_sled: {
    land(c, p, at) { band(c, p, SOLID.cliff, 7); lake(c, at(20, 112), 26, SOLID.forest, 3); lake(c, at(66, 112), 9, SOLID.forest, 2); lake(c, at(122, 160), 20, SOLID.forest, 3); const w = at(112, 58); c.tint(sdBox(w.x, w.z, 16, 9, -0.2, 2), w, 28, SOLID.wall, 0.4); lake(c, at(10, 70), 12, SOLID.void, 2); },
    shape: { S: blob(1.4), X: court(1, 0.95, 0.24) },
    rooms: {
      S: room('Brannocs Schuppen am Pass', (x) => { hero(x, 'house_ruin', 2.8, { scale: 0.8 }); scenes(x, 2.8, shed, P.woodpile); rim(x, 9, ['tree_pine', 'snow_drift', null, 'fence'], 1.1); }),
      A: room('Unter dem Schneebrett', (x) => { flank(x, ['snow_drift', 'stump', null, 'snow_drift', 'rock']); hero(x, 'ice_spire', 0.8, { scale: 2.6 }); scenes(x, 3, P.pines, P.pines); rim(x, 12, ['rock_large', 'snow_drift', 'tree_pine', null], 1.1); }),
      B: room('Die umgestürzte Kutsche', (x) => { hero(x, 'cart', 1.4, { scale: 1.3, lean: -0.3 }); scenes(x, 3, P.buriedSledge, P.pines); rim(x, 10, ['snow_drift', 'tree_pine', null, 'frozen_traveler']); }),
      C: room('Am unteren Falltor', (x) => { flank(x, ['weapon_rack', null, 'brazier', null, 'barrel'], 6.8, 1); hero(x, 'tower_ruin', 2.6, { scale: 0.95 }); scenes(x, 3, C.armoury); rim(x, 10, ['banner_torn', 'snow_drift', null, 'barrel']); }, { shape: (x) => { x.mid().paint(8, G.stone, 1.4); } }),
      D: room('An der Burgmauer', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'banner', 3, k * 7.6, -5, k * 7.6, 5, 0, { tall: true }); scenes(x, 3, C.parapet); rim(x, 9, ['snow_drift', null, 'pillar_broken']); }),
      E: room('Haus der Kutscher', (x) => { flank(x, ['fence', 'fence', null, 'fence', 'firewood'], 7, 1); hero(x, 'house_ruin', 2.8, { scale: 1 }); scenes(x, 3, P.wainwright); rim(x, 10, ['fence', 'snow_drift', null, 'lantern']); }),
      X: room('Vor dem Schlittenhof', (x) => { flank(x, ['statue', null, 'torch', null, 'statue'], 7.6, 1.2); const s = x.at(BACK, 11); s.put('arch', 0, 0, 0, { scale: 1.6, inSolid: true, tall: true }); torches(4, 4)(x); rim(x, 12, ['banner', 'snow_drift', 'torch', null], 1, 1); }, { shape: (x) => { x.mid().paint(9, G.stone, 0.8); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('lantern', side * (half + 0.4), 0, 0, { light: false }); else s.put(i % 2 ? 'snow_drift' : 'tree_pine', side * (half + 0.8), 0, 0, { scale: 1.1, inSolid: true }); },
  },

  // ------------------------------------------------------------ Schauflerstraße: ein Graben zwischen mannshohen Schneewänden, an jedem Knick Werkzeug und Feuerholz
  frost_soup: {
    base: SOLID.cliff,
    land(c, p, at) { band(c, p, SOLID.forest, 5, 1.4); lake(c, at(64, 40), 20, SOLID.void, 2.4); lake(c, at(120, 104), 15, SOLID.void, 2); lake(c, at(20, 40), 14, SOLID.forest, 3); },
    shape: { S: blob(1.2), E: court(0.95, 1, 0.3) },
    rooms: {
      S: room('Maeras Suppenküche', (x) => { hero(x, 'well', 1.2, { scale: 1.1 }); scenes(x, 2.6, kitchen, P.woodpile); rim(x, 12, ['tree_pine', 'snow_drift', null, 'barrel'], 1.1, 1); }),
      A: room('Die erste Kehre', (x) => { flank(x, ['snow_drift', 'snow_drift', null, 'snow_drift', 'fence'], 6.2, 1.6); hero(x, 'cart', 1.4, { scale: 1.2 }); scenes(x, 3.4, dig, dig, P.pines); rim(x, 18, HEAPS, 1.3, 1); }),
      B: room('Der steckengebliebene Wagen', (x) => { hero(x, 'statue', 0.8, { scale: 1.7 }); scenes(x, 3.2, P.stuckCart, dig, P.pines); rim(x, 15, ['snow_drift', 'rock', 'tree_pine', null], 1.2, 1); }),
      C: room('Lawinenhang', (x) => { flank(x, ['rock', 'snow_drift', null, 'stump', 'snow_drift'], 6.6, 1.3); hero(x, 'ice_spire', 0.8, { scale: 2.4 }); scenes(x, 3.4, P.spires, dig, P.buriedSledge); rim(x, 18, ['ice_spire', 'snow_drift', 'rock_large', null], 1, 1); }),
      D: room('Hütte der Schlafenden', (x) => { flank(x, ['bones', 'fence', null, 'bones', 'fence'], 6.4, 1); hero(x, 'house_ruin', 2.8, { scale: 1 }); scenes(x, 3.4, C.kennel, P.lastCamp); rim(x, 17, ['fence', 'snow_drift', 'fence', null], 1, 1); }),
      E: room('Oben am Pass', (x) => { flank(x, ['snow_drift', 'firewood', null, 'snow_drift', 'torch'], 7, 1.3); hero(x, 'tower_ruin', 2.6, { scale: 1 }); scenes(x, 3.2, dig, C.parapet, P.pines); rim(x, 17, ['snow_drift', 'torch', 'snow_drift', 'banner'], 1.1, 1); }, { shape: (x) => { x.mid().paint(8.5, G.dirt, 1.6); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 4 === 1 && side > 0) s.put('lantern', half + 0.2, 0, 0, { light: false }); else s.put('snow_drift', side * (half + 0.5), 0, i, { scale: 1.5, inSolid: true }); },
  },

  // ------------------------------------------------------------ Auffahrt zum Schlittenhof: zwei Reihen Fackeln, Standbilder und Wartende im Eis, rechts oben die Burg
  frost_edda: {
    land(c, p, at) { band(c, p, SOLID.cliff, 7); lake(c, at(116, 104), 22, SOLID.forest, 3); lake(c, at(14, 100), 12, SOLID.void, 2); lake(c, at(140, 120), 14, SOLID.forest, 3); const k = at(124, 34); c.tint(sdBox(k.x, k.z, 20, 22, 0, 3), k, 36, SOLID.wall, 0.4); },
    shape: { S: blob(1.2), A: court(0.95, 1, 0.3), C: court(1, 1, 0.45) },
    rooms: {
      S: room('Das letzte Stück Straße', (x) => { torches(6.5, 3.4)(x); hero(x, 'statue', 0.8, { scale: 1.8 }); scenes(x, 2.8, P.pines, P.buriedSledge); rim(x, 13, ['tree_pine', 'snow_drift', null, 'rock'], 1.1, 1); }),
      A: room('Allee der Könige', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'statue', 4, k * 6.8, -7.4, k * 6.8, 7.4, -k * 1.57, { scale: 1.2, tall: true }); for (const k of [-1, 1]) row(s, 'torch', 3, k * 6.8, -4.9, k * 6.8, 4.9, 0); rim(x, 12, ['banner', 'snow_drift', null], 1, 0.8); }, { shape: (x) => { x.mid().paint(9, G.stone, 1.2); } }),
      B: room('Die Wartenden', (x) => { hero(x, 'frozen_fountain', 1.6, { scale: 0.9 }); P.procession(x); scenes(x, 3.2, P.spared, C.pews); rim(x, 15, ['frozen_traveler', 'snow_drift', 'lantern', null], 1, 1); }),
      C: room('Eddas Feuerstelle', (x) => { scenes(x, 2.8, C.hearth, P.woodpile); rim(x, 12, ['firewood', 'snow_drift', null, 'lantern'], 1, 0.9); }, { shape: (x) => { x.mid().paint(6, G.wood, 0.5); } }),
      L: room('Linns Schneemann', (x) => { hero(x, 'snow_drift', 1, { scale: 2 }); scenes(x, 2.4, set([G.ice, 2.4], ['sled', -1.4, -1, 0.5, 0.8], ['lantern', 1.4, -1.6], ['log', 0.6, 0.2, 1.4, 0.7])); rim(x, 11, ['tree_pine', 'snow_drift', null], 1.1, 0.9); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('torch', side * (half + 0.1), 0, -side * 1.57); else s.put(i % 4 === 1 && side < 0 ? 'frozen_traveler' : 'snow_drift', side * (half + 0.6), 0, side < 0 ? 1.57 : 0, { scale: 1.1, inSolid: true }); },
  },
};
