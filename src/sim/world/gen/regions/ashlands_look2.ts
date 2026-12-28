/** Abschnitte freier Aufträge in den Aschelanden, Teil 1: Brunnenstraße, Glasschlucht, Feuerfelsen, Erzbahn, Glasbläserdorf, Bauernhof, Urnenberg, Schlund. */
import * as S from '../scenes';
import { GLASS, GLAZIERS, PAY, SIBLINGS, SIGNAL, WELLS } from './ashlands_orte3';
import { A, F, G, SOLID, arch, band, blob, fwd, hero, lake, line, posts, room, scenes, sdBox, set, type Look, type Scene } from './ashlands_kit';

// Urnenberg
const urnShelf: Scene = (s) => { s.paint(3.2, G.stone, 0.5, 0, -1); for (const z of [-0.8, -2]) for (let i = -3; i <= 3; i++) s.put('urn', i * 0.95 + (z < -1 ? 0.3 : 0), z, 0, { scale: 1.1 }); s.put('candles', -0.6, 0.2); s.put('candles', 0.8, 0.3); };
const steps = (x: Parameters<typeof fwd>[0]) => posts(x, x.room.r - 0.4, 3.9, (s) => { s.put('pillar', 0, 0, 0, { scale: 0.9 }); s.put('candles', 0, 1.4); });

export const FREE1: Record<string, Look> = {
  // Handgesetzt, siehe ashlands_orte3
  ash_wells: WELLS, ash_glass: GLASS, ash_signal: SIGNAL, ash_pay: PAY, ash_glaziers: GLAZIERS, ash_siblings: SIBLINGS,

  // ------------------------------------------------------------ Urnenberg: drei lange Terrassen, Treppen an den Enden, oben die Kapelle
  ash_blessing: {
    base: SOLID.cliff, floor: G.stone, swept: true, way: { half: 3.2, ground: G.tile, rough: 0.2 },
    land(c, p, at) { lake(c, at(20, 80), 18, SOLID.void, 3); lake(c, at(108, 100), 18, SOLID.void, 3); lake(c, at(20, 40), 14, SOLID.void, 3); band(c, p, SOLID.cliff, 5); },
    shape: { _: (c, r, x, floor) => { const a = at45(x), box = sdBox(r.x, r.z, r.r * 1.3, r.r * 0.72, a, 3); c.tint(sdBox(r.x, r.z, r.r * 1.3 + 2, r.r * 0.72 + 2, a, 3), r, r.r * 2.2, SOLID.ruin); c.carve(box, r, r.r * 2, floor, 0.3, r.id + 1); }, S: blob(1.2), X: blob(0.5, 1, 1) },
    rooms: {
      S: room('Der Fuß des Berges', (x) => { arch(x, 9, 1.4); scenes(x, 2.4, urnShelf); line(x, 8, 1.2, ['rock', 'candles', null]); }),
      A: room('Untere Terrasse', (x) => { scenes(x, 2.6, urnShelf, S.graves, urnShelf); line(x, 12, 1, ['urn', 'gravestone', null, 'urn']); steps(x); }),
      B: room('Die erste Treppe', (x) => { hero(x, 'statue', 0.8, { scale: 1.5 }); scenes(x, 2.4, urnShelf); line(x, 8, 1, ['pillar_broken', 'urn', null]); steps(x); }),
      C: room('Mittlere Terrasse', (x) => { hero(x, 'obelisk', 0.9, { scale: 1.2 }); scenes(x, 2.6, S.crypt, urnShelf); line(x, 12, 1, ['gravestone', 'urn', null]); steps(x); }),
      D: room('Obere Terrasse', (x) => { scenes(x, 2.6, S.ashGraves, urnShelf, S.crypt); line(x, 12, 1, ['urn', 'candles', 'pillar', null]); steps(x); }),
      X: room('Die Bergkapelle', (x) => { x.mid().paint(8, G.tile, 0.3); hero(x, 'gatehouse', 2.2, { scale: 0.85 }); scenes(x, 2.8, set([G.tile, 3], ['altar', 0, -1.4], ['candles', -1.4, -0.8], ['candles', 1.4, -0.8], ['urn', -2.4, -1.4], ['urn', 2.4, -1.4])); line(x, 12, 1.1, ['pillar', 'urn', null, 'candles']); }),
    },
    wayside(s, _l, i, side, half) { s.put(i % 2 ? 'candles' : 'urn', side * (half - 0.2), 0, 0, { scale: 1.1 }); },
    rims: [[SOLID.cliff, ['rock', 'urn', 'rock_large'], 0.3], [SOLID.ruin, ['urn', 'rubble'], 0.3]], crumbs: ['rock', 'candles'],
  },

  // ------------------------------------------------------------ Schlund: enger Ring um das große Loch
  ash_dark: {
    base: SOLID.cliff, floor: G.ash, way: { half: 3.6, ground: G.ash, rough: 1, trail: G.corrupted },
    land(c, _p, at) { lake(c, at(70, 60), 19, SOLID.void, 2); lake(c, at(96, 58), 20, SOLID.void, 2); for (const [x, z] of [[14, 14], [146, 12], [12, 106], [148, 102]] as const) lake(c, at(x, z), 13, SOLID.void, 3); },
    shape: { _: blob(1.6, 1, 1) },
    rooms: {
      S: room('Der sichere Rand', (x) => { x.mid().paint(4, G.stone, 0.6); scenes(x, 2.4, S.deadCamp); line(x, 8, 1.2, ['lantern', 'rock', null]); }),
      A: room('Riss am Knochenfeld', (x) => { x.mid().paint(6.5, G.corrupted, 1.8); hero(x, 'giant_ribs', 1, { scale: 1.5, turn: 1.57 }); scenes(x, 2.8, S.battlefield); line(x, 9, 1.1, ['rock', 'crystal_violet', null]); }),
      B: room('Geneigter Fels', (x) => { hero(x, 'monolith', 1.1, { scale: 1.3 }); scenes(x, 2.4, S.ritual); line(x, 9, 1.1, ['obsidian', 'rock', null]); }),
      C: room('Riss im Steinkreis', (x) => { x.mid().paint(6.5, G.corrupted, 1.8); x.rim(9, x.room.r - 2.4, (s) => s.put('rune_stone', 0, 0, 0, { scale: 1.2 })); hero(x, 'monolith', 1.1, { scale: 1.4 }); }),
      D: room('Abgebrochene Straße', (x) => { x.mid().paint(4, G.tile, 1.4); scenes(x, 2.4, F.breach, S.wreck); line(x, 9, 1.1, ['pillar_broken', null, 'rubble']); }),
      E: room('Riss am Abgrund', (x) => { x.mid().paint(7, G.corrupted, 1.8); hero(x, 'eclipse_shard', 0.7, { scale: 1.8 }); scenes(x, 2.6, S.chainedMonolith); line(x, 10, 1.1, ['crystal_violet', 'obsidian', null]); }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('crystal_violet', side * (half + 0.5), 0, 0, { scale: 0.8 }); else if (i % 3 === 1) s.put('obsidian', side * (half + 0.4), 0); },
    rims: [[SOLID.cliff, ['rock', 'obsidian', 'rock_large'], 0.4], [SOLID.void, ['rock', 'obsidian'], 0.3]], crumbs: ['rock', 'bones'],
  },
};
/** Terrassen liegen quer zum Blick */
function at45(x: Parameters<typeof fwd>[0]): number { return x.plan.byKey.D!.z < x.plan.byKey.A!.z && Math.abs(x.plan.byKey.X!.z - x.plan.start.z) > Math.abs(x.plan.byKey.X!.x - x.plan.start.x) ? 0 : Math.PI / 2; }

