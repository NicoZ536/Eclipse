/** Räume der fünf Schritte des Wüstenkapitels und des Wegs zu Nesrin. Grundrisse unter denselben Kennungen und Raumzeichen in gen/sections/lightsands.ts. */
import type { SandLook } from './lightsands_kit';
import { G, L, P, SOLID, arch, bowl, court, fwd, hero, lake, rim, room, row, scenes, sdBox, set, square, sunSpot, type Scene } from './lightsands_kit';

// Kasimirs Lagerplätze: Zelt nach Süden, Suppe nach Norden
const soup = set([G.path, 3], ['campfire', 0, -1.2], ['log', -1.9, -0.6, 0.6, 0.7, 0], ['log', 1.8, -0.8, -0.5, 0.7, 0], ['barrel', 2.8, -2], ['weapon_rack', -2.8, -2.2, 0.3], ['urn', 0.9, -2.4]);
const packed = set([G.path, 3], ['crate', -1.6, -2, 0.1], ['crate', -0.4, -2.3, 0.4], ['crate', -1, -1, 0.8, 0.8], ['brass_lamp', 1.4, -1.8], ['brass_lamp', 2.2, -1.2, 0, 0.9], ['brass_lamp', 1.8, -2.6, 0, 1.1], ['banner_torn', 3.4, -2.2, -0.2]);
const wreck = set([G.path, 3], ['cart', -0.6, -1.8, 0.5, 1.1], ['bones', 1.8, -0.8, 0.6, 1.2], ['crate', 2.4, -2, 0.3], ['sand_drift', -2.8, -1, 0.9]);
// Lampenmacher
const glassHeap = set([G.stone, 3], ['glass_orbs', -1.4, -1.6, 0.2], ['glass_orbs', 1.2, -2, 0.9], ['crate', 2.8, -1.2, 0.3], ['drafting_table', -3, -1.2, 0.4, 0.9]);
const finished = set([G.slab, 3], ['table', 0, -1.6, 0], ['brass_lamp', -1.8, -1.9], ['brass_lamp', 1.8, -1.9], ['brass_lamp', 0, -2.8, 0, 1.2], ['urn', 2.8, -0.8], ['crate', -2.8, -0.8, 0.3, 0.9]);
const chained = set([G.stone, 3.2], ['cage', -1.6, -2, 0.1], ['chain_pillar', 1, -2.2, 0, 0.8], ['weapon_rack', 2.8, -1.4, -0.4], ['barrel', -3.2, -0.8]);
// Spiegelstraße
const lensFrame: Scene = (s) => { s.paint(3, G.tile, 0.4, 0, -1); s.put('blind_mirror', 0, -2.2, 0, { scale: 1.6 }); for (const k of [-1, 1]) s.put('pillar', k * 2.2, -2.2); s.put('gearwork', 2.6, -0.4, -0.5, { scale: 0.7 }); s.put('urn', -1.8, -0.4); };
const scaffold = set([G.wood, 3], ['prop_beam', -1.8, -1.8, 0.1], ['prop_beam', 1.6, -2, -0.1], ['blind_mirror', 0, -2.6, 0.2, 1.3], ['crate', 2.8, -0.6, 0.4, 0.9], ['barrel', -2.8, -0.6]);
// Kasimirs Wachposten
const watch = set([G.path, 3.2], ['fence', -1.8, -2.4, 0.05], ['fence', 0.4, -2.5, -0.04], ['torch', 2.2, -2], ['weapon_rack', -2.9, -1.1, 0.5], ['barrel', 2.9, -0.8], ['crate', 1.6, -0.9, 0.3, 0.8]);
const kettle = set([G.path, 3], ['campfire', 0, -1.2], ['table', -2.2, -1.6, 0.4, 0.9], ['urn', 1.7, -1.8], ['urn', 2.3, -1.2, 0, 0.8], ['fur_rug', 1.5, 0.2, 0.4]);
// Lichtrinne: Mauern, die auf den Turm zulaufen
const gutter: Scene = (s) => { s.paint(3, G.tile, 0.3, 0, -1.4); row(s, 'wall_ruin', 2, -1.8, -2.6, 1.8, -2.6, 0, { variant: 0, scale: 0.8 }); s.put('blind_mirror', 0, -1.2, 0.3, { scale: 1.1 }); s.put('rubble', 2.6, -0.6); };
const mothPalms = set([G.dirt, 3], ['dead_palm', -1.8, -2, 0, 1.3], ['dead_palm', 1.4, -2.6, 1, 1.1], ['brass_lamp', 0, -1.2], ['bones', 2.8, -0.8]);
// Ebene vor dem Turm
const turned = set([G.sand, 2], ['gravestone', -1.6, -1.8, 0.1], ['gravestone', 0, -2.1], ['gravestone', 1.6, -1.8, -0.1], ['brass_lamp', 0, -0.8, 0, 0.9]);
// Nesrin hat jeden Spiegel zugehängt, in dem sich ein Dieb hätte umsehen können
const covered: Scene = (s) => { s.paint(3, G.slab, 0.6, 0, -1.4); for (const k of [-1, 0, 1]) s.put('blind_mirror', k * 1.9, -2.2 - (k ? 0 : 0.5), k * -0.2, { scale: 1.15 }); s.put('straw_mat', -0.6, 0.1, 0.4); s.put('urn', 2.7, -0.6); };
const givenUp = set([G.path, 3], ['dune_tent', -1.4, -1.8, 0.2], ['cart', 2, -1.8, 0.7], ['bones', 0.6, 0], ['urn', -3.2, -0.6]);

export const STORY: Record<string, SandLook> = {
  // ------------------------------------------------------------ Kasimirs Spur: Lager an Lager entlang der Straße, dazwischen Dünenkämme
  sands_trail: {
    land(c) { lake(c, { x: 88, z: 14 }, 13, SOLID.cliff, 2); lake(c, { x: 24, z: 48 }, 11, SOLID.cliff, 2); lake(c, { x: 108, z: 66 }, 9, SOLID.ruin, 2); },
    rooms: {
      S: room('Zelt am Rand der Dünen', (x) => { P.threshold(x); }, { shape: (x) => { x.mid().paint(4, G.path, 1.4); } }),
      A: room('Das Suppenlager', (x) => { hero(x, 'dune_tent', 1.5, { scale: 1.2 }); scenes(x, 3, soup, packed); rim(x, 13, ['rock', 'crate', null, 'dead_palm', 'urn']); }, { shape: (x) => { x.mid().paint(5.4, G.path, 1.8); } }),
      B: room('Kamm der verwehten Karren', (x) => { scenes(x, 2.8, wreck, P.ribs); rim(x, 10, ['rock', 'bones', null, 'dead_palm']); }, { shape: (x) => L.tongues(x, 2) }),
      K: room('Der vergessene Rastplatz', (x) => { scenes(x, 2.6, P.tent, P.grove); rim(x, 9, ['rock', null, 'dead_palm', 'urn']); }),
      C: room('Lager unter dem Segel', (x) => { hero(x, 'obelisk', 0.7, { scale: 1.8 }); scenes(x, 3, packed, P.caravan); rim(x, 13, ['rock', null, 'banner_torn', 'bones']); }, { stones: 2, shape: (x) => { x.mid().paint(6, G.path, 1.6); } }),
      D: room('Der Hohlweg der Späher', (x) => { scenes(x, 2.6, watch, P.ribs); rim(x, 12, ['rock_large', 'rock', null, 'rubble']); }, { shape: (x) => { L.defile(x, 0.8, 1.16); } }),
      E: room('Kasimirs letztes Lager', (x) => { hero(x, 'tent', 1.4, { scale: 1.4 }); scenes(x, 3, soup, P.command, packed); rim(x, 15, ['banner', 'crate', null, 'torch', 'barrel']); }, { shape: (x) => { x.mid().paint(6.4, G.path, 1.6); } }),
    },
  },
  // ------------------------------------------------------------ Die Lampenmacher: gemauerte Höfe, überall Glas und Öfen
  sands_lampers: {
    base: SOLID.ruin, route: 'ortho', bare: true,
    land(c, p) { c.tint(sdBox(64, 92, 24, 34, 0), { x: 64, z: 92 }, 44, SOLID.wall); lake(c, { x: 64, z: 92 }, 13, SOLID.ruin, 1); for (const r of p.rooms) c.tint(sdBox(r.x, r.z, r.r + 4, r.r + 4, 0), r, r.r * 1.5 + 6, SOLID.wall); },
    shape: { S: (c, r, x, f) => { void f; x.c.carve(sdBox(r.x, r.z, r.r, r.r, 0, 3), r, r.r + 4, G.slab, 0.6, r.id + 1); void c; }, _: square(0.98, 0.98, 0.2), C: court(1.02, 0.96, 0.4), X: square(1.08, 0.92, 0.15) },
    rooms: {
      S: room('Das Tor des Viertels', (x) => { arch(x, 8.4, 1.3); scenes(x, 2.4, P.jars); rim(x, 9, ['urn', 'brass_lamp', null, 'crate']); }),
      A: room('Hof mit dem Ladekran', (x) => { hero(x, 'crane', 1.6); scenes(x, 3, chained, glassHeap); rim(x, 13, ['crate', 'urn', null, 'barrel']); }, { crank: false, shape: (x) => { L.paved(x, 0.8, G.slab, 1); } }),
      B: room('Gasse der Öllampen', (x) => { scenes(x, 2.6, P.lampBench, P.jars); rim(x, 11, ['brass_lamp', 'urn', null, 'urn']); }, { stones: 2, shape: (x) => { L.paved(x, 0.8, G.slab, 1); } }),
      C: room('Der Hof der Glasöfen', (x) => { hero(x, 'glass_kiln', 1.8); scenes(x, 3, P.kiln, chained); rim(x, 13, ['firewood', 'crate', null, 'barrel']); }, { shape: (x) => { x.mid().paint(6, G.dirt, 1); } }),
      D: room('Das Glaslager', (x) => { scenes(x, 2.6, glassHeap, finished); rim(x, 11, ['crate', 'glass_orbs', null, 'urn']); }, { stones: 2, shape: (x) => { L.paved(x, 0.7, G.tile, 0.6); } }),
      E: room('Die Zählstube des Aufsehers', (x) => { hero(x, 'archive_shelf', 0.9, { scale: 1.1 }); scenes(x, 3, finished, P.command); rim(x, 13, ['chain_pillar', 'crate', null, 'torch']); }, { shape: (x) => { L.paved(x, 0.82, G.tile, 0.6); } }),
      X: room('Der Platz vor dem Osttor', (x) => { hero(x, 'gatehouse', 2.6, { scale: 0.8 }); scenes(x, 3, P.stall, P.stall); rim(x, 13, ['urn', 'brass_lamp', null, 'crate']); }, { shape: (x) => { L.paved(x, 0.84, G.slab, 1.2); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('brass_lamp', side * (half + 0.1), 0); else if (i % 3 === 1 && side > 0) s.put('urn', half + 0.2, 0.3); },
  },
  // ------------------------------------------------------------ Die drei großen Spiegel: runde Plattformen mit Lichtrinnen
  sands_mirrors: {
    land(c) { lake(c, { x: 94, z: 108 }, 12, SOLID.cliff, 2); lake(c, { x: 60, z: 40 }, 12, SOLID.cliff, 2); lake(c, { x: 128, z: 100 }, 10, SOLID.ruin, 2); },
    shape: { A: bowl(SOLID.ruin, 2.4), C: bowl(SOLID.wall, 1.6), E: bowl(SOLID.wall, 2.6) },
    rooms: {
      S: room('Die ausgetretene Treppe', (x) => { arch(x, 9, 1.3, 'arch_broken'); scenes(x, 2.4, P.columns); rim(x, 9, ['pillar_broken', 'rock', null]); }),
      A: room('Platz des ersten Spiegels', (x) => { hero(x, 'obelisk', 0.7, { scale: 2 }); scenes(x, 3, scaffold, P.jars); rim(x, 14, ['pillar', 'urn', null, 'pillar_broken']); }, { crank: false, mark: sunSpot, shape: (x) => { L.paved(x, 0.8, G.slab, 1); x.mid().paint(3.6, G.tile, 0.2); } }),
      B: room('Gasse der zerbrochenen Linsen', (x) => { scenes(x, 2.6, P.fallenMirror, P.guardians); rim(x, 10, ['blind_mirror', 'rubble', null, 'pillar_broken']); }),
      C: room('Platz des zweiten Spiegels', (x) => { P.arcade(x, 0, x.room.r * 0.8, 4.4); scenes(x, 3.4, lensFrame, P.columns); }, { mark: sunSpot, shape: (x) => { L.paved(x, 0.9, G.slab, 0.8); x.mid().paint(3.6, G.tile, 0.2); } }),
      D: room('Die Werkstatt im Sand', (x) => { scenes(x, 2.6, P.drafts, scaffold); rim(x, 10, ['crate', 'brass_lamp', null, 'urn']); }),
      E: room('Platz des dritten Spiegels', (x) => { hero(x, 'statue_giant', 1.6, { scale: 0.9 }); scenes(x, 3.2, lensFrame, P.columns); rim(x, 15, ['pillar', 'brass_lamp', null, 'pillar_broken', 'urn']); }, { stones: 2, shape: (x) => { L.paved(x, 0.88, G.slab, 0.8); x.mid().paint(4.4, G.tile, 0.2); } }),
    },
    wayside(s, l, i, side, half) { if (l.a.slot === 'start' && i < 2) return; if (i % 3 === 0) s.put('blind_mirror', side * (half + 0.4), 0, -side * 1.3, { inSolid: true, scale: 1.05 }); else if (i % 3 === 1) s.put(side > 0 ? 'pillar_broken' : 'brass_lamp', side * (half + 0.2), 0, 0, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Kasimirs Feldlager: Palisaden, Fahnen, Ketten in einer Felsbucht
  sands_marshal: {
    base: SOLID.cliff, mini: 'E',
    land(c) { lake(c, { x: 152, z: 118 }, 18, SOLID.forest, 3); lake(c, { x: 106, z: 72 }, 17, SOLID.forest, 3); lake(c, { x: 18, z: 26 }, 15, SOLID.forest, 3); },
    shape: { A: court(1, 0.96, 0.25, 0.6), C: court(0.98, 1, 0.25, 0.6) },
    rooms: {
      S: room('Hinter der letzten Düne', (x) => { hero(x, 'dead_palm', 0.5, { scale: 1.8 }); scenes(x, 2.4, givenUp); rim(x, 9, ['rock', 'bones', null]); }),
      A: room('Der Wachposten am Ölkeller', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 0.9 }); scenes(x, 3, kettle, watch); rim(x, 13, ['fence', 'banner', null, 'barrel']); }, { shape: (x) => { L.paved(x, 0.7, G.path, 1.6); } }),
      B: room('Der Appellplatz', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'banner', 3, k * 6.4, -5, k * 6.4, 5, k * -1.57); scenes(x, 2.4, watch); rim(x, 10, ['fence', null, 'torch']); }, { stones: 2, shape: (x) => { x.mid().paint(6.6, G.path, 1); } }),
      C: room('Der Wachposten am Gitter', (x) => { hero(x, 'gatehouse', 2.6, { scale: 0.75 }); scenes(x, 3, watch, P.depot); rim(x, 13, ['chain_pillar', 'crate', null, 'fence']); }, { shape: (x) => { L.paved(x, 0.7, G.slab, 1.4); } }),
      D: room('Die Kettenrampe', (x) => { const s = x.mid(fwd(x)); for (const z of [-4, 0, 4]) s.put('chain_link', -5.8, z, 0.3 * z, { scale: 0.9 }); scenes(x, 2.4, chained); rim(x, 10, ['chain_pillar', 'rock', null]); }, { stones: 2 }),
      E: room('Kasimirs Feldlager', (x) => { scenes(x, 2.8, P.chainForge, P.stolen, P.command, P.depot); rim(x, 20, ['chain_pillar', 'crate', null, 'torch', 'banner']); }, { shape: (x) => { L.hall(x, G.sand, { cut: 0.34, size: 0.96 }); L.paved(x, 0.7, G.slab, 1.8); } }),
    },
    wayside(s, l, i, side, half) { if (l.a.slot === 'start') { if (i % 2 === 0) s.put('rock', side * (half + 0.5), 0, 0, { inSolid: true }); return; } if (i % 4 === 0) s.put('banner', side * (half + 0.2), 0, -side * 1.57, { inSolid: true }); else if (i % 4 === 2) s.put('fence', side * (half + 0.2), 0, 1.57, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Nesrins Lampen: eine gemauerte Rinne, in der früher das Licht zu den Dörfern lief
  sands_lamps: {
    base: SOLID.ruin, route: 'straight',
    land(c) { lake(c, { x: 74, z: 78 }, 12, SOLID.forest, 2); lake(c, { x: 140, z: 84 }, 22, SOLID.forest, 3); lake(c, { x: 18, z: 26 }, 12, SOLID.cliff, 2); },
    rooms: {
      S: room('Am leeren Vorratslager', (x) => { hero(x, 'tent', 1.4, { scale: 1.1 }); scenes(x, 2.4, P.depot); rim(x, 9, ['crate', 'banner_torn', null]); }),
      A: room('Der Palmengarten der Motten', (x) => { hero(x, 'dead_palm', 0.5, { scale: 2 }); scenes(x, 3, mothPalms, P.grove); rim(x, 13, ['dead_palm', 'stump', null, 'rock']); }, { shape: (x) => { x.mid().paint(5.6, G.dirt, 1.6); } }),
      B: room('Der Umlenkplatz', (x) => { scenes(x, 2.8, gutter, P.columns); rim(x, 10, ['pillar', null, 'pillar_broken']); }, { shape: (x) => { L.paved(x, 0.8, G.tile, 0.8); } }),
      C: room('Der Haufen gestohlener Lampen', (x) => { hero(x, 'house_ruin', 2.8, { scale: 0.9 }); scenes(x, 3, P.stolen, packed); rim(x, 13, ['crate', 'brass_lamp', null, 'sacks']); }, { shape: (x) => { L.paved(x, 0.72, G.slab, 1.2); } }),
      D: room('Die eingestürzte Rinne', (x) => { scenes(x, 2.6, gutter, P.fallenMirror); rim(x, 11, ['rubble', 'wall_ruin', null, 'pillar_broken']); }),
      E: room('Die Lampe im Strahl', (x) => { hero(x, 'statue', 0.8, { scale: 1.7 }); scenes(x, 3, P.guardians, P.columns); rim(x, 13, ['pillar', 'urn', null, 'rubble']); }, { stones: 2, shape: (x) => { L.paved(x, 0.84, G.tile, 0.8); } }),
      X: room('Vor Nesrins Tür', (x) => { arch(x, 10, 1.5); P.lampRing(x, 9, x.room.r * 0.84, 2); scenes(x, 3, P.lampShrine, P.mirrors); rim(x, 13, ['pillar', null, 'urn']); }, { shape: (x) => { L.paved(x, 0.86, G.slab, 1); } }),
    },
    wayside(s, l, i, side, half) { if (l.a.slot === 'start' || l.b.slot === 'start') { if (i % 2 === 0) s.put('rubble', side * (half + 0.5), 0, 0, { inSolid: true }); return; } if (i % 2 === 0) s.put('wall_ruin', side * (half + 0.9), 0, 1.57, { inSolid: true, variant: 0, scale: 0.8 }); else if (i % 4 === 1) s.put('blind_mirror', side * (half + 0.3), 0, -side * 1.3, { inSolid: true }); },
  },
  // ------------------------------------------------------------ Der Weg zu Nesrin: offene Ebene, wenig Deckung, alles schaut zum Turm
  sands_nesrin: {
    land(c) { lake(c, { x: 78, z: 106 }, 12, SOLID.cliff, 2); lake(c, { x: 92, z: 78 }, 13, SOLID.ruin, 3); lake(c, { x: 156, z: 62 }, 10, SOLID.cliff, 2); },
    rooms: {
      S: room('Das letzte Zelt vor dem Turm', (x) => { P.threshold(x); }, { shape: (x) => { x.mid().paint(4, G.path, 1.4); } }),
      A: room('Ebene der Umgekehrten', (x) => { hero(x, 'giant_ribs', 1.8, { scale: 1 }); scenes(x, 3, givenUp, turned); rim(x, 11, ['bones', null, 'rock', 'urn']); }, { stones: 4 }),
      B: room('Die Gräber der Lichtsucher', (x) => { P.cemetery(x); scenes(x, 3, P.lampShrine); rim(x, 11, ['urn', 'brass_lamp', null, 'pillar_broken']); }, { stones: 4 }),
      K: room('Nesrins Vorratskammer', (x) => { scenes(x, 2.8, P.jars, P.shelves); rim(x, 9, ['urn', 'crate', null]); }, { shape: (x) => { L.hall(x, G.tile, { cut: 0.3 }); } }),
      D: room('Der Hof der zugehängten Spiegel', (x) => { hero(x, 'statue_giant', 1.6, { scale: 0.8 }); scenes(x, 3, covered, P.columns, covered); rim(x, 12, ['pillar', 'blind_mirror', null, 'pillar_broken']); }, { stones: 4, shape: (x) => { L.hall(x, G.tile, { cut: 0.4 }); } }),
      C: room('Im Schatten der alten Treppe', (x) => { hero(x, 'stairs', 1.8); scenes(x, 1.9, P.well, P.tent); rim(x, 9, ['urn', 'brass_lamp', null]); }, { shape: (x) => { x.mid().paint(4.6, G.path, 1.4); } }),
      X: room('Am Fuß des Leuchtturms', P.forecourt, { shape: L.arenaStones }),
    },
  },
};
