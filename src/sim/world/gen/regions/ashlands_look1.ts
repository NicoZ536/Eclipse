/** Abschnitte der Geschichte in den Aschelanden: Zolltor, Karhaz’ Haus, Schmiede, Kette, Feuerring, Damm zum Krater. */
import * as S from '../scenes';
import { A, BACK, F, G, SOLID, arch, band, blob, court, fwd, hero, hole, lake, line, posts, room, row, scenes, sdBox, sdCircle, set, square, type Look } from './ashlands_kit';

/** Schlagbäume beidseits des Wegs, einer davon gebrochen */
const barrier = (d: number) => (x: Parameters<typeof fwd>[0]) => posts(x, d, 3.4, (s, k) => s.put('toll_bar', 0, 0, k > 0 ? 0 : Math.PI, { variant: k > 0 ? 0 : 1 }));
const guardFire = set([G.dirt, 3], ['brazier', 0, -0.4], ['log', -1.9, -0.2, 1.4, 0.8, 0], ['log', 1.9, -0.4, 1.7, 0.8, 0], ['weapon_rack', 0, -2.4], ['barrel', 2.6, -2.2], ['bones', -0.9, 1.2]);
const waitingCarts = set([G.dirt, 3.4], ['cart', -2.2, -1.4, 0.15], ['cart', 1.4, -1.6, -0.1], ['crate', 3.6, -1.1, 0.4], ['barrel', 3.4, -2.2], ['bones', 0, 0.8], ['urn', -3.9, -0.4]);

export const STORY: Record<string, Look> = {
  // ------------------------------------------------------------ Zollstraße: lange gerade Straße zwischen zwei Mauern, dann ums Eck durchs Tor
  ash_couriers: {
    base: SOLID.cliff, floor: G.dirt, swept: true, route: 'straight', way: { half: 5, ground: G.path, rough: 0.3, trail: G.stone },
    land(c, p, at) { band(c, p, SOLID.wall, 6.5, 0.3); lake(c, at(116, 78), 15, SOLID.lava); lake(c, at(30, 96), 20, SOLID.ruin); lake(c, at(60, 118), 13, SOLID.ruin); },
    shape: { _: court(1.05, 0.85, 0.15), S: blob(), X: blob(2) },
    rooms: {
      S: room('Rastplatz vor dem Zoll', (x) => { hero(x, 'charred_tree', 0.7, { scale: 2 }); scenes(x, 2.6, waitingCarts, S.deadCamp); line(x, 8, 1.2, ['fence', 'fence', null, 'rock']); }),
      A: room('Der erste Schlagbaum', (x) => { barrier(9)(x); hero(x, 'tower_ruin', 2.6, { scale: 0.9 }); scenes(x, 3, guardFire, waitingCarts); line(x, 10, 0.9, ['banner_torn', null, 'barrel', 'crate']); }),
      B: room('Wartende Wagen', (x) => { const s = x.mid(fwd(x)); row(s, 'cart', 4, -6.4, -7, -6.4, 7, 0.08); row(s, 'cart', 3, 6.4, -5, 6.4, 6, -0.1); row(s, 'crate', 3, 7.6, -7.4, 7.6, 7.4, 0.3); s.litter(['bones', 'urn'], 5, 7); }),
      K: room('Das Zählhaus', (x) => { hero(x, 'house_ruin', 2.8, { scale: 0.9 }); scenes(x, 2.6, set([G.stone, 3], ['table', 0, -1.2], ['urn', -1.2, -1.9], ['urn', 1.3, -1.8], ['crate', 2.6, -1.4, 0.3], ['candles', 0.9, 0])); }),
      C: room('Der Kranhof', (x) => { hero(x, 'crane', 1.4, { variant: 0, scale: 1.25 }); scenes(x, 3, S.cages, A.oreStore, guardFire); line(x, 10, 1, ['crate', 'barrel', null, 'chain_pillar']); }),
      D: room('Zwischen den Mauern', (x) => { barrier(8.5)(x); scenes(x, 3, F.rampart, S.garrison); line(x, 9, 0.9, ['banner_torn', 'rubble', null]); }),
      E: room('Das alte Zolltor', (x) => { posts(x, 12.4, 6.6, (s) => { s.put('tower_ruin', 0, 0, 0, { scale: 1.05, inSolid: true, tall: true }); }); arch(x, 11.6, 1.7); posts(x, 7.6, 4, (s) => s.put('brazier', 0, 0)); scenes(x, 3, F.rampart, S.garrison); line(x, 10, 0.9, ['banner', 'chain_pillar', null, 'statue']); }),
      X: room('Hinter dem Tor', (x) => { hero(x, 'statue_giant', 2.5, { scale: 0.9, variant: 0 }); scenes(x, 3, S.deadCamp, waitingCarts); line(x, 9, 1.2, ['rock', 'charred_tree', null]); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put(side > 0 ? 'banner_torn' : 'brazier', side * (half + 1.2), 0); else s.put('pillar_broken', side * (half + 1.3), 0); },
    rims: [[SOLID.cliff, ['rock', 'charred_tree', 'rock_large'], 0.4], [SOLID.wall, ['rubble', 'crate', 'barrel'], 0.12], [SOLID.ruin, ['rubble', 'pillar_broken'], 0.25]], crumbs: ['rock', 'bones'],
  },

  // ------------------------------------------------------------ Karhaz’ Haus: Das Haus füllt die Mitte, der Weg führt durch den Garten darum herum
  ash_sled: {
    base: SOLID.cliff, floor: G.ash, way: { half: 3.4, ground: G.path, rough: 0.3, trail: G.tile },
    land(c, p, at) {
      band(c, p, SOLID.ruin, 6); const h = at(68, 84), w = at(98, 100); c.tint(sdBox(h.x, h.z, 19, 19, 0, 4), h, 34, SOLID.wall); c.tint(sdCircle(w.x, w.z, 9), w, 12, SOLID.wall, 0.3); lake(c, at(20, 60), 20, SOLID.void, 3); lake(c, at(26, 24), 22, SOLID.void, 3);
    },
    shape: { _: court(1, 0.95, 0.3), S: blob(1.2), X: (c, r, x, floor) => { blob(2, 1.2, 0.95)(c, r, x, floor); } },
    rooms: {
      S: room('Das Gartentor', (x) => { arch(x, 8.6, 1.3); line(x, 10, 1, ['fence', 'fence', 'pillar_broken', 'fence']); scenes(x, 2.6, set([G.dirt, 2.6], ['cart', -1, -1, 1.2], ['urn', 1.6, -0.8], ['urn', 2.2, -0.2])); }),
      A: room('Allee der Erstarrten', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'statue', 5, k * 5.6, -8.4, k * 5.6, 8.4, -k * 1.57, { scale: 0.7, tall: true }); for (const k of [-1, 1]) row(s, 'urn', 4, k * 7.6, -6, k * 7.6, 6); hero(x, 'tree_twisted', 0.9, { scale: 1.3 }); }),
      B: room('Der Vorhof', (x) => { x.mid().paint(6.5, G.tile, 0.4); hero(x, 'house_ruin', 2.8, { scale: 1.1 }); scenes(x, 3, set([G.tile, 3.2], ['crate', -2.2, -1.2, 0.2], ['crate', -1, -2, 0.7], ['crate', 1.2, -1.8, 0.4], ['barrel', 2.4, -1], ['sled', 3.4, 0.2, 1.2, 0.7]), A.fleeingFew); line(x, 9, 1, ['urn', 'statue_broken', null, 'pillar']); }),
      C: room('Die Küche', (x) => { x.mid().paint(5, G.tile, 0.5); hero(x, 'forge_ruin', 2.4, { scale: 0.75 }); scenes(x, 2.4, set(null, ['table', 0, -1], ['barrel', -1.8, -1.6], ['barrel', -2.6, -0.8], ['urn', 1.6, -1.4], ['urn', 2.1, -0.7])); }),
      D: room('Der Wintergarten', (x) => { x.mid().paint(8, G.moss, 1.6); const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'pillar', 4, k * 7.6, -7.4, k * 7.6, 7.4, 0, { scale: 0.85 }); scenes(x, 3, set([G.dirt, 3], ['tree_twisted', 0, -2, 0, 1.1], ['urn', -1.8, -0.8, 0, 1.4], ['urn', 1.8, -0.9, 0, 1.4], ['roots', 0.6, -0.4])); line(x, 8, 1.2, ['tree_dead', 'stump', null]); }),
      E: room('Linns Zimmer', (x) => { x.mid().paint(9, G.wood, 0.3); scenes(x, 3, set([G.wood, 3], ['bookshelf', -1.4, -2.2], ['bookshelf', 1.3, -2.2], ['table', 2.6, -0.4, 0.5, 0.8], ['candles', 0, -0.6]), set([G.wood, 3], ['sled', 0, -1.4, 0.6, 0.8], ['crate', 1.9, -1.6, 0.3], ['lantern', -1.8, -1.2])); line(x, 10, 1, ['pillar', 'candles', 'pillar_broken', 'urn']); }),
      X: room('Linns Rodelhang', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'fence', 5, k * 7.4, -8.5, k * 7.4, 8.5, 1.57); hero(x, 'tree_giant', 2, { scale: 0.8 }); scenes(x, 3, set([G.dirt, 2.6], ['log', 0, -0.8, 1.57], ['lantern', -1.8, -1.2], ['lantern', 1.9, -1.3], ['stump', 0.6, 0.6])); }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('lantern', side * (half + 0.6), 0); else if (i % 3 === 1) s.put('fence', side * (half + 0.9), 0, 1.57); else s.put('stump', side * (half + 1), 0); },
    rims: [[SOLID.cliff, ['tree_dead', 'charred_tree', 'rock'], 0.4], [SOLID.ruin, ['fence', 'rubble', 'tree_dead'], 0.3], [SOLID.wall, ['rubble', 'urn'], 0.2]], crumbs: ['rock', 'bush', 'bones'],
  },

  // ------------------------------------------------------------ Schmiede: gemauerte Hallen, Gusskanäle neben dem Weg
  ash_smith: {
    base: SOLID.wall, floor: G.stone, swept: true, route: 'ortho', way: { half: 3.6, ground: G.tile, rough: 0, trail: G.stone },
    land(c, _p, at) { lake(c, at(34, 40), 26, SOLID.lava); lake(c, at(136, 128), 24, SOLID.lava); lake(c, at(82, 68), 7, SOLID.lava, 0.6); lake(c, at(84, 116), 8, SOLID.lava, 0.6); },
    shape: { _: square(0.95, 0.95, 0.24), S: blob(1) },
    rooms: {
      S: room('Das Werkstor', (x) => { arch(x, 8.8, 1.5); scenes(x, 2.4, A.slagHeap, S.wreck); line(x, 8, 1.2, ['rock', 'crate', null]); }),
      A: room('Halle der Schwanzhämmer', (x) => { x.mid().paint(5, G.tile, 0.2); for (const f of [0, 1, 2]) scenes(x, 3.2, set([G.tile, 2.8], ['trip_hammer', 0, -1, 0, 1, f === 1 ? 1 : 0], ['crate', 2.2, -0.4, 0.3], ['barrel', -2.1, -0.6])); F.masonry(x, x.room.r * 0.95, 0); line(x, 12, 1.6, ['pillar', null, 'chain_pillar', null]); }),
      B: room('Der Löschgang', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'barrel', 5, k * 6, -6, k * 6, 6); scenes(x, 2.4, set([G.shallow, 2.6], ['well', 0, -0.8, 0, 0.9], ['barrel', 1.8, 0.2])); }),
      K: room('Die Ofenkammer', (x) => { hero(x, 'chimney', 1.6, { variant: 1 }); scenes(x, 2.4, set(null, ['coal_heap', 0, -1, 0, 0.8, 0], ['crate', 2.2, -0.6, 0.4])); }),
      C: room('Die Gießhalle', (x) => { x.mid().paint(4.6, G.tile, 0.2); scenes(x, 3.2, A.mouldPit, set([G.tile, 3], ['crane', 0, -1.6, 0, 1, 1], ['crate', 2, -1.4, 0.2]), A.oreStore, A.mouldPit); F.masonry(x, x.room.r * 0.95, 0); line(x, 13, 1.6, ['pillar', 'brazier', null, 'chain_pillar']); }, { shape: (x) => { for (const a of x.spots.slice(-2)) A.channel(x, a, x.room.r * 0.55, 1.2); } }),
      D: room('Das Kettenlager', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) s.put('sun_link', k * 6, 0, 0, { variant: 1, scale: 0.9 }); line(x, 8, 1.2, ['chain_pillar', 'crate', null]); }),
      E: room('Die Große Esse', (x) => { x.mid(BACK + Math.PI).put('forge_ruin', 0, 0, 0, { scale: 1.25 }); x.mid().paint(4.6, G.ember, 0.4); hero(x, 'chimney', 1.6, { variant: 0 }); scenes(x, 3, A.smithy, A.mouldPit); F.masonry(x, x.room.r * 0.95, 0); line(x, 13, 1.6, ['weapon_rack', 'pillar', null, 'chain_pillar']); }, { core: 3.6 }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('chain_pillar', side * (half + 0.4), 0, 0, { inSolid: true, scale: 0.9 }); else if (side > 0) s.put('brazier', half - 0.2, 0); },
    rims: [[SOLID.wall, ['crate', 'rubble', 'barrel'], 0.12], [SOLID.ruin, ['rubble', 'pillar_broken'], 0.3], [SOLID.lava, ['obsidian'], 0.2]], crumbs: ['rock'],
  },

  // ------------------------------------------------------------ Ende der Kette: Räume wie Kettenglieder, dazwischen nur Stege über dem Abgrund
  ash_links: {
    base: SOLID.void, floor: G.stone, swept: true, route: 'straight', way: { half: 2.8, ground: G.tile, rough: 0 },
    land(c, _p, at) { lake(c, at(30, 100), 24, SOLID.cliff, 4); lake(c, at(150, 20), 26, SOLID.cliff, 4); },
    shape: { _: (c, r, x, floor) => { c.tint(sdCircle(r.x, r.z, r.r + 1.6), r, r.r + 4, SOLID.cliff, 0.6); blob(0.35, 1.02, 1.02)(c, r, x, floor); }, S: blob(1.6) },
    rooms: {
      S: room('Der Kettenhang', (x) => { scenes(x, 2.4, A.chainAnchor, A.slagHeap); line(x, 9, 1.2, ['rock', 'obsidian', null, 'rock_large']); }),
      A: room('Das erste Glied', (x) => { x.mid().ring('candles', 5, 6.8, { collide: 0 }); scenes(x, 2, A.chainAnchor); line(x, 12, 0.9, ['chain_pillar', null, null, 'rune_stone']); }, { core: 4.2, shape: hole(SOLID.void) }),
      B: room('Lager der Kettenknechte', (x) => { hero(x, 'crane', 1.4, { variant: 1 }); scenes(x, 2.4, A.chainGang, S.garrison); line(x, 9, 1, ['chain_pillar', null, 'rubble']); }),
      C: room('Das zweite Glied', (x) => { x.mid().paint(8, G.corrupted, 1); scenes(x, 2, F.rampart); line(x, 12, 0.9, ['chain_pillar', null, 'obsidian', null]); }, { core: 4.4, shape: hole(SOLID.void) }),
      D: room('Gerissene Stelle', (x) => { const s = x.mid(fwd(x) + 1.57); s.put('sun_link', 0, 7.4, 0.5, { variant: 1 }); s.put('sun_link', 0, -7.4, -0.4, { variant: 1 }); x.mid().litter(['rubble'], 5, 7); line(x, 9, 1, ['rock', null, 'obsidian']); }),
      E: room('Das letzte Glied', (x) => { F.blackSun(x, 4.4, 9.6, 10); hero(x, 'monolith', 1.1, { scale: 1.4 }); scenes(x, 2.2, A.chainAnchor); line(x, 12, 0.9, ['brazier', null, 'chain_pillar', null]); }, { core: 4.2, shape: hole(SOLID.void) }),
      X: room('Fester Boden', (x) => { hero(x, 'tower_ruin', 2.6); scenes(x, 2.6, S.battlefield, A.obsidianFan); line(x, 9, 1.2, ['rock', 'charred_tree', null]); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('chain_pillar', side * (half + 0.9), 0, 0, { inSolid: true, scale: 0.95 }); },
    rims: [[SOLID.cliff, ['rock', 'obsidian', 'rock_large'], 0.35], [SOLID.void, ['rock', 'obsidian'], 0.12]], crumbs: ['rock', 'rubble'],
  },

  // ------------------------------------------------------------ Feuerring: Sichel um den Lavasee, an jedem Ziel ein Hochofen
  ash_fires: {
    base: SOLID.cliff, floor: G.ash, way: { half: 4.2, ground: G.stone, rough: 0.6, trail: G.path },
    land(c, _p, at) { lake(c, at(86, 98), 46, SOLID.lava, 3); lake(c, at(86, 126), 30, SOLID.lava, 3); },
    shape: { _: blob(1.4, 1.08, 1) },
    rooms: {
      S: room('Aufstieg zum Krater', (x) => { hero(x, 'monolith', 1.1, { scale: 1.2 }); scenes(x, 2.4, S.battlefield); line(x, 9, 1.2, ['rock', 'obsidian', null]); }),
      A: room('Der westliche Hochofen', (x) => { x.mid().paint(5.4, G.tile, 0.4); hero(x, 'chimney', 1.6, { variant: 0 }); hero(x, 'chimney', 1.6, { variant: 0, scale: 0.85 }); scenes(x, 3, set(null, ['coal_heap', 0, -1.4, 0, 0.8, 0], ['ore_cart', 2.6, -1, 0.4, 1, 2]), A.oreStore); line(x, 9, 1.2, ['crate', null, 'chain_pillar']); }),
      B: room('Schlackenhang', (x) => { scenes(x, 2.6, A.slagHeap, A.vents, A.slagHeap); line(x, 10, 1.2, ['obsidian', 'rock', null]); }),
      C: room('Der Hochofen am Wasserturm', (x) => { x.mid().paint(5.4, G.tile, 0.4); hero(x, 'tower_ruin', 2.6, { scale: 1.15 }); scenes(x, 3, set([G.shallow, 3], ['well', 0, -1.4], ['barrel', 1.9, -0.8], ['barrel', -1.9, -0.9], ['chain_pillar', 0, -3.4]), A.smithy); line(x, 9, 1.2, ['barrel', null, 'pillar_broken']); }),
      D: room('Schlotpfad', (x) => { scenes(x, 2.6, A.vents, F.rampart, A.obsidianFan); line(x, 10, 1.2, ['rock', 'obsidian', null]); }),
      E: room('Der letzte Hochofen', (x) => { F.blackSun(x, 4.6, 10.4, 12); for (const k of [0, 1, 2]) hero(x, 'chimney', 1.6, { variant: k === 1 ? 1 : 0, scale: 1 - k * 0.08 }); scenes(x, 3, S.garrison, A.chainAnchor); line(x, 11, 1.2, ['banner_torn', 'brazier', null, 'chain_pillar']); }),
    },
    wayside(s, l, i, side, half) { const lava = l.kind === 'main' && side > 0; if (i % 2 === 0) s.put(lava ? 'chain_pillar' : 'obsidian', side * (half + 0.6), 0, 0, { inSolid: lava, scale: 0.9 }); },
    rims: [[SOLID.cliff, ['rock', 'rock_large', 'obsidian'], 0.4], [SOLID.lava, ['obsidian', 'rock'], 0.3]],
  },

  // ------------------------------------------------------------ Damm zum Krater: gerade Prachtstraße über den Lavasee
  ash_karhaz: {
    base: SOLID.lava, floor: G.tile, swept: true, route: 'straight', way: { half: 4.6, ground: G.tile, rough: 0, trail: G.path },
    land(c, p, at) { lake(c, at(158, 158), 34, SOLID.cliff, 4); lake(c, at(22, 142), 34, SOLID.cliff, 5); lake(c, at(150, 26), 34, SOLID.cliff, 5); for (const k of ['A', 'B', 'C']) { const r = p.byKey[k]!; c.tint(sdCircle(r.x, r.z, r.r + 3), r, r.r + 6, SOLID.wall, 0.3); } },
    shape: { _: court(0.96, 0.96, 0.4), S: blob(1.8), K: blob(1) },
    rooms: {
      S: room('Das Ufer', (x) => { arch(x, 9, 1.6); scenes(x, 2.4, S.battlefield, A.slagHeap); line(x, 9, 1.2, ['rock', 'charred_tree', null]); }),
      A: room('Das Tor der Sonne', (x) => { F.blackSun(x, 3.6, 9, 10); posts(x, 10, 5.4, (s, k) => s.put('statue', 0, 0, Math.PI, { scale: 1.6, variant: k > 0 ? 0 : 2 })); arch(x, 11.6, 1.7); scenes(x, 2.8, F.rampart, S.garrison); line(x, 11, 1.2, ['banner', 'pillar', null]); }),
      K: room('Windschatten der Mauer', (x) => { scenes(x, 2.4, A.campGear); line(x, 6, 1, ['rock', 'pillar_broken']); }),
      B: room('Das Tor der Kette', (x) => { posts(x, 10, 5.4, (s) => s.put('chain_pillar', 0, 0, 0, { scale: 1.5 })); arch(x, 11.6, 1.7); scenes(x, 2.8, set([G.tile, 3], ['sun_link', 0, -1.4, 1.57, 0.9, 1]), A.chainAnchor); line(x, 11, 1.2, ['banner_torn', 'chain_pillar', null]); }),
      C: room('Das Tor der Asche', (x) => { posts(x, 10, 5.4, (s, k) => s.put('statue', 0, 0, Math.PI, { scale: 1.6, variant: k > 0 ? 1 : 0 })); arch(x, 11.6, 1.7, 'arch_broken'); scenes(x, 2.8, S.ashGraves, F.breach); line(x, 11, 1.2, ['urn', 'pillar_broken', null, 'banner_torn']); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('statue', side * (half + 0.6), 0, -side * 1.57, { inSolid: true, scale: 0.95, tall: true }); else s.put('brazier', side * (half - 0.4), 0); },
    rims: [[SOLID.cliff, ['rock', 'charred_tree', 'rock_large'], 0.4], [SOLID.wall, ['rubble', 'urn'], 0.15], [SOLID.ruin, ['rubble'], 0.2]], crumbs: ['rock', 'bones'],
  },
};

