/** Abschnitte freier Aufträge in den Aschelanden, Teil 2: Kaserne, Schlote, Urnenhöhle, Knochenschlucht, Glutinseln, Tagebau, Gasse der Meister, Urtier, Kohlehalden. */
import * as S from '../scenes';
import { A, F, G, SOLID, arch, band, blob, bowl, court, fwd, hero, lake, line, rails, room, row, sample, scenes, sdBox, sdCircle, set, square, type Look, type Scene } from './ashlands_kit';

const bunks = set([G.wood, 3], ['tent', -1.8, -1.6, 0.1, 0.9], ['tent', 1.8, -1.6, -0.1, 0.9], ['crate', 0, -2.2], ['weapon_rack', 3.8, -0.6, -0.4]);
const armory: Scene = (s) => { s.paint(3.2, G.stone, 0.3, 0, -1); for (const i of [-1, 0, 1]) s.put('weapon_rack', i * 2, -2.2); s.put('crate', -2.4, -0.6, 0.2); s.put('banner', 0, -3.2); };
const boneAltar = set([G.corrupted, 3], ['altar', 0, -1.6], ['skull_pile', -1.7, -1.4], ['skull_pile', 1.7, -1.4], ['candles', -0.8, -0.4], ['candles', 0.9, -0.4], ['urn', -2.6, -0.6], ['urn', 2.6, -0.6]);
const crushed = set([G.dirt, 3.2], ['cart', -1.4, -1.2, 1.1, 1, 2], ['cart', 2, -1.6, -0.7, 0.9, 2], ['crate', 0.4, 0, 0.6], ['barrel', -3, 0.2], ['bones', 1.2, 0.8]);
const smokeAltar = set([G.ember, 2.8], ['brazier', 0, -1.2, 0, 1.3], ['skull_pile', -1.7, -1.2], ['skull_pile', 1.7, -1.2], ['rune_stone', 0, -2.8], ['banner_torn', 2.8, -1.8]);
const digFace: Scene = (s) => { s.paint(3.4, G.dirt, 1); s.put('ore_cart', -1.6, -0.8, 0.5, { variant: 0 }); s.put('rock_large', 1.4, -2, 0); s.put('crate', 2.6, -0.4, 0.4); s.put('rock', 0.2, -1.6); s.put('lantern', -3, -0.6); };
const workshop = (v: number): Scene => set([G.tile, 3], ['trip_hammer', 0, -1.2, 0, 0.95, v], ['crate', 2.2, -0.6, 0.3], ['barrel', -2.1, -0.4], ['weapon_rack', -2.6, -2, 0.5]);
const coalYard = (v: number): Scene => set([G.dirt, 3.4], ['coal_heap', 0, -1.4, 0, 1, v], ['ore_cart', 2.9, -0.8, 0.5, 1, 2], ['barrel', -2.6, -0.4]);
/** Behauene Steine, in Kisten und auf Stapeln */
const stoneStack = set([G.dirt, 3], ['rock_large', -1.4, -1.8, 0.2, 0.9], ['crate', 0.9, -2, 0.1], ['crate', 2.7, -1.7, 0.3], ['rock', 0, -0.4, 0.5], ['rock', -2.9, -0.6, 1.2, 0.8]);
const masons = set([G.stone, 3.2], ['table', -1, -1.6, 0.1], ['weapon_rack', 1.6, -2.2, 0.1], ['rock_large', 3, -0.8, 0.6, 0.7], ['rubble', -2.9, -0.8], ['crate', 0.4, 0.2, 0.5, 0.8]);

export const FREE2: Record<string, Look> = {
  // ------------------------------------------------------------ Kaserne: rechtwinklige Höfe zwischen hohen Mauern
  ash_arsenal: {
    base: SOLID.wall, floor: G.stone, swept: true, route: 'ortho', way: { half: 3.4, ground: G.stone, rough: 0, trail: G.tile },
    land(c, _p, at) { lake(c, at(76, 30), 26, SOLID.cliff, 3); lake(c, at(146, 20), 12, SOLID.cliff, 3); },
    shape: { _: square(1, 0.9), S: blob(1.2), B: square(1, 0.8), X: square(0.9, 0.9, 0.3) },
    rooms: {
      S: room('Vor dem Kasernentor', (x) => { arch(x, 9, 1.5); scenes(x, 2.4, S.battlefield); line(x, 8, 1.2, ['rock', 'banner_torn', null]); }),
      A: room('Die Waffenkammer', (x) => { scenes(x, 3, armory, armory); line(x, 13, 1.1, ['weapon_rack', 'pillar', null, 'crate']); }),
      B: room('Der Exerzierplatz', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'banner', 5, k * 9.6, -8, k * 9.6, 8, 1.57); x.mid().paint(7, G.dirt, 0.4); scenes(x, 3, S.garrison); line(x, 14, 1, ['weapon_rack', null, 'fence', null]); }),
      K: room('Die Arrestzelle', (x) => { scenes(x, 2.4, S.cages); line(x, 7, 1, ['chain_pillar', null]); }),
      C: room('Die Schlafbaracken', (x) => { scenes(x, 3, bunks, bunks); line(x, 12, 1.1, ['crate', 'barrel', null, 'torch']); }),
      D: room('Der Fahnenhof', (x) => { F.blackSun(x, 3.4, 8.4, 10); hero(x, 'statue_giant', 2.5, { scale: 0.85, variant: 1 }); scenes(x, 3, armory, S.garrison); line(x, 14, 1.1, ['banner', 'pillar', null, 'brazier']); }),
      X: room('Das Hintertor', (x) => { hero(x, 'tower_ruin', 2.6); scenes(x, 2.8, F.rampart); line(x, 9, 1.1, ['rubble', 'crate', null]); }),
    },
    wayside(s, _l, i, side, half) { s.put(i % 2 ? 'banner' : 'torch', side * (half - 0.2), 0, side * -1.57); },
    rims: [[SOLID.wall, ['crate', 'barrel'], 0.1], [SOLID.ruin, ['rubble', 'crate'], 0.25], [SOLID.cliff, ['rock'], 0.3]], crumbs: ['rock', 'bones'],
  },

  // ------------------------------------------------------------ Ascheschlote: kreisrunde Krater mit Rand, vor dem letzten eine Schlucht
  ash_vents: {
    base: SOLID.cliff, floor: G.ash, route: 'straight', way: { half: 3, ground: G.ash, rough: 0.9, trail: G.dirt },
    land(c, _p, at) { for (const [x, z, r] of [[110, 30, 13], [122, 48, 10], [104, 12, 10], [138, 100, 20], [20, 100, 14]] as const) lake(c, at(x, z), r, SOLID.void, 1.6); lake(c, at(22, 24), 14, SOLID.lava, 2); },
    shape: { _: bowl(SOLID.ruin, 2.6), S: blob(1.4) },
    rooms: {
      S: room('Der Ascheweg', (x) => { scenes(x, 2.4, S.wreck); line(x, 9, 1.2, ['rock', 'lava_vent', null]); }),
      A: room('Der hustende Krater', (x) => { x.mid().paint(4, G.ember, 1.4); hero(x, 'chimney', 1.6, { variant: 0 }); scenes(x, 3, A.vents, A.vents); line(x, 12, 1, ['rock', 'lava_vent', null]); }),
      K: room('Verstopfter Schlot', (x) => { hero(x, 'chimney', 1.6, { variant: 1 }); line(x, 7, 1.1, ['rubble', null, 'rock']); }),
      B: room('Kleiner Krater', (x) => { x.mid().ring('lava_vent', 4, 6.4, { scale: 0.7 }); line(x, 10, 0.9, ['rock', 'obsidian', null]); }, { core: 0 }),
      C: room('Der Doppelschlot', (x) => { x.mid().paint(4.6, G.ember, 1.4); for (const v of [0, 0]) hero(x, 'chimney', 1.6, { variant: v, scale: 1.05 }); scenes(x, 3, A.slagHeap, A.vents); line(x, 12, 1, ['rock', null, 'lava_vent']); }),
      D: room('Schlot an der Schlucht', (x) => { x.mid().paint(4.6, G.ember, 1.2); hero(x, 'chimney', 1.6, { variant: 0, scale: 1.2 }); scenes(x, 3, A.vents, A.obsidianFan); line(x, 12, 1, ['rock', 'rubble', null]); }),
      X: room('Jenseits der Schlucht', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 0.95 }); scenes(x, 3, S.deadCamp, A.charredGrove); line(x, 10, 1.1, ['charred_tree', 'rock', null]); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put('lava_vent', side * (half + 0.9), 0, 0, { scale: 0.7 }); else s.put('rock', side * (half + 0.4), 0); },
    rims: [[SOLID.cliff, ['rock', 'rock_large'], 0.4], [SOLID.ruin, ['rock', 'rubble', 'obsidian'], 0.4], [SOLID.void, ['rock'], 0.3]],
  },

  // ------------------------------------------------------------ Urnenhöhle: enge, gewundene Gänge
  ash_urns: {
    base: SOLID.cliff, floor: G.dirt, way: { half: 2.7, ground: G.dirt, rough: 1.3 },
    land(c, _p, at) { lake(c, at(20, 66), 9, SOLID.void, 2); lake(c, at(116, 36), 9, SOLID.lava, 1.6); },
    shape: { _: blob(2.2, 1.1, 0.9) },
    rooms: {
      S: room('Der Höhlenmund', (x) => { line(x, 9, 1.1, ['rock_large', 'rock', null, 'lantern']); }),
      A: room('Kammer der tausend Urnen', (x) => { x.mid().paint(6, G.corrupted, 1.4); scenes(x, 2.4, boneAltar); line(x, 22, 1, ['urn', 'urn', 'candles', 'urn', null], 1.2); }),
      B: room('Der Knochengang', (x) => { scenes(x, 2, S.ribcage); line(x, 10, 0.9, ['bones', 'skull_pile', null, 'rock']); }),
      C: room('Die Heizkammer', (x) => { hero(x, 'coal_heap', 1.75, { variant: 1, scale: 0.8 }); scenes(x, 2.4, A.shamanFire); line(x, 12, 1, ['urn', 'skull_pile', null, 'brazier']); }),
      D: room('Tropfengang', (x) => { x.mid().paint(3.2, G.shallow, 1.2); line(x, 10, 0.9, ['rock', 'mushroom_glow', null]); }),
      E: room('Das Seelengefängnis', (x) => { x.mid().paint(7, G.corrupted, 1.4); hero(x, 'monolith', 1.1, { scale: 1.2 }); scenes(x, 2.2, boneAltar, S.cages); line(x, 16, 1, ['urn', 'candles', 'urn', null], 1.2); }),
      X: room('Der Ausgang ins Licht', (x) => { scenes(x, 2.6, S.graves, S.deadCamp); line(x, 10, 1.1, ['candles', 'rock', null]); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('candles', side * (half - 0.3), 0); else s.put('urn', side * (half - 0.1), 0.6); },
    rims: [[SOLID.cliff, ['rock', 'rock_large', 'rock'], 0.45]], crumbs: ['bones', 'rock', 'bones'],
  },

  // ------------------------------------------------------------ Knochenschlucht: weite Arenen, Riesenrippen über dem Weg
  ash_tusk: {
    base: SOLID.cliff, floor: G.dirt, way: { half: 5.2, ground: G.dirt, rough: 1.6 },
    land(c, _p, at) { lake(c, at(84, 84), 12, SOLID.ruin, 2); lake(c, at(20, 88), 12, SOLID.void, 2); lake(c, at(116, 20), 14, SOLID.ruin, 2); },
    shape: { _: blob(1.9, 1.12, 0.95) },
    rooms: {
      S: room('Der letzte Karren', (x) => { scenes(x, 2.4, crushed); line(x, 8, 1.2, ['bones', 'rock', null]); }),
      A: room('Rostzahns Futterplatz', (x) => { hero(x, 'giant_ribs', 1, { scale: 2, turn: 1.57 }); scenes(x, 3.2, crushed, S.ribcage); line(x, 12, 1.2, ['bones', 'rock', 'skull_pile', null]); x.mid().litter(['bones'], 6, 9); }),
      B: room('Unter den Rippen', (x) => { const s = x.mid(fwd(x)); for (const z of [-6, 6]) s.put('giant_ribs', -4, z, 0, { scale: 1.8, onLane: true, tall: true, variant: 0 }); line(x, 9, 1.1, ['rock', 'bones', null]); }),
      C: room('Der Rammplatz', (x) => { x.rim(6, x.room.r * 0.6, (s) => s.put('pillar', 0, 0, 0, { scale: 1.2 })); scenes(x, 3, F.breach, crushed); line(x, 12, 1.2, ['rubble', 'rock', null]); }),
      D: room('Rostzahns Bau', (x) => { hero(x, 'giant_skull', 2.8, { scale: 1 }); scenes(x, 3.2, S.ribcage, crushed); line(x, 13, 1.2, ['bones', 'rock_large', null, 'skull_pile']); x.mid().litter(['bones'], 7, 9); }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('rock_large', side * (half + 1.2), 0, 0, { inSolid: true }); else s.put('bones', side * (half - 0.4), 0); },
    rims: [[SOLID.cliff, ['rock', 'rock_large', 'bones'], 0.4], [SOLID.ruin, ['rubble'], 0.3], [SOLID.void, ['rock'], 0.3]], crumbs: ['bones', 'rock', 'bones'],
  },

  // ------------------------------------------------------------ Glutinseln: runde Inseln, dazwischen Trittsteine in der Lava
  ash_caller: {
    base: SOLID.lava, floor: G.ash, way: { half: 2.6, ground: G.stone, lay(c, l) { for (const q of sample(l.pts, 4.4)) c.carve(sdCircle(q.x, q.z, 3.3), q, 5, G.stone, 0.25); } },
    land(c, _p, at) { lake(c, at(140, 112), 24, SOLID.cliff, 5); lake(c, at(72, 16), 22, SOLID.cliff, 5); lake(c, at(16, 112), 14, SOLID.cliff, 4); },
    shape: { _: blob(2, 1, 1) },
    rooms: {
      S: room('Das Schlackenufer', (x) => { scenes(x, 2.2, A.slagHeap); line(x, 8, 1.1, ['obsidian', 'rock', null]); }),
      A: room('Insel der Rauchsäulen', (x) => { x.mid().paint(4.6, G.ember, 1.6); scenes(x, 2.4, smokeAltar, A.vents); line(x, 9, 1.1, ['obsidian', 'skull_pile', null]); }),
      B: room('Die Schwarze Klippe', (x) => { hero(x, 'obsidian', 0.7, { scale: 2.6 }); line(x, 9, 1, ['obsidian', 'rock', null], 1.2); }),
      C: room('Insel im Rauch', (x) => { x.mid().ring('rune_stone', 6, 7.6, { face: 0 }); scenes(x, 2.4, smokeAltar, smokeAltar); line(x, 9, 1.1, ['rock', null, 'obsidian']); }),
      D: room('Die Knocheninsel', (x) => { scenes(x, 2, S.ribcage); line(x, 8, 1, ['bones', 'obsidian', null]); }),
      E: room('Der Rufplatz', (x) => { F.blackSun(x, 4, 9.6, 12, G.ember); hero(x, 'monolith', 1.1, { scale: 1.5 }); scenes(x, 2.6, smokeAltar, A.shamanFire); line(x, 11, 1.1, ['brazier', 'rune_stone', null, 'obsidian']); }),
    },
    rims: [[SOLID.lava, ['obsidian', 'rock'], 0.3], [SOLID.cliff, ['rock'], 0.4]], crumbs: ['rock', 'bones'],
  },

  // ------------------------------------------------------------ Tagebau: eckige Stufen, die sich in die Grube winden
  ash_giant: {
    base: SOLID.cliff, floor: G.dirt, route: 'ortho', way: { half: 4.4, ground: G.dirt, rough: 0.3, trail: G.path },
    land(c, _p, at) { const m = at(68, 56); c.tint(sdBox(m.x, m.z, 34, 34, 0, 4), m, 50, SOLID.ruin); const q = at(68, 52); c.tint(sdBox(q.x, q.z, 20, 10), q, 32, SOLID.cliff); lake(c, at(40, 122), 18, SOLID.void, 2); lake(c, at(116, 118), 14, SOLID.lava, 2); },
    shape: { _: square(1, 0.95, 0.35), E: square(1, 0.95, 0.5) },
    rooms: {
      S: room('Die Grubenkante', (x) => { hero(x, 'crane', 1.4, { variant: 1, scale: 1.1 }); scenes(x, 2.4, digFace); line(x, 8, 1.2, ['fence', 'rock', null]); }),
      A: room('Erste Sohle', (x) => { scenes(x, 3, digFace, A.oreStore); hero(x, 'crane', 1.4, { variant: 0 }); line(x, 10, 1.1, ['rock', 'crate', null]); }),
      B: room('Die Schrämwand', (x) => { scenes(x, 2.6, digFace); line(x, 10, 1, ['rock_large', 'lantern', null]); }),
      C: room('Zweite Sohle', (x) => { scenes(x, 3, digFace, A.slagHeap, digFace); line(x, 11, 1.1, ['rock', 'rock_large', null, 'barrel']); }),
      D: room('Die Förderrampe', (x) => { hero(x, 'crane', 1.4, { variant: 1 }); scenes(x, 2.6, digFace); line(x, 9, 1, ['chain_pillar', 'rock', null]); }),
      E: room('Der Grubengrund', (x) => { x.mid().paint(6, G.ember, 1.6); scenes(x, 3.2, digFace, A.slagHeap, A.vents); line(x, 14, 1.2, ['rock_large', 'rock', null, 'obsidian']); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put('fence', side * (half + 0.2), 0, 1.57); else s.put('lantern', side * (half - 0.1), 0); },
    rims: [[SOLID.cliff, ['rock', 'rock_large'], 0.45], [SOLID.ruin, ['rock', 'crate'], 0.3], [SOLID.void, ['rock'], 0.3]], crumbs: ['rock', 'rock', 'rubble'],
    finish(c, p) { const k = p.byKey; rails(c, p.links.filter((l) => [k.C, k.D].includes(l.a) && l.kind === 'main').flatMap((l) => l.pts), 0.2); },
  },

  // ------------------------------------------------------------ Gasse der Meister: enge gepflasterte Gasse, an jedem Knick ein Werkhof
  ash_hammer: {
    base: SOLID.ruin, floor: G.tile, swept: true, route: 'ortho', way: { half: 2.8, ground: G.stone, rough: 0 },
    land(c, p, at) { band(c, p, SOLID.wall, 4, 0); lake(c, at(20, 90), 14, SOLID.cliff, 3); lake(c, at(106, 20), 18, SOLID.lava, 2); },
    shape: { _: square(0.95, 0.95), S: square(1, 1, 0.3), B: square(0.9, 0.9), D: square(0.9, 0.9) },
    rooms: {
      S: room('Der Gassenanfang', (x) => { arch(x, 8.6, 1.3); line(x, 9, 1, ['crate', 'barrel', null]); }),
      A: room('Werkhof der Nagelschmiede', (x) => { scenes(x, 2.8, A.smithy, workshop(1)); line(x, 11, 1, ['crate', 'lantern', null, 'barrel']); }),
      B: room('Das Zunftzeichen', (x) => { hero(x, 'statue', 0.8, { scale: 1.6 }); line(x, 9, 1, ['banner', 'urn', null]); }),
      C: room('Hof der drei Hämmer', (x) => { scenes(x, 2.8, workshop(0), workshop(0), workshop(1)); line(x, 11, 1, ['chain_pillar', null, 'crate']); }),
      D: room('Die Kohlenluke', (x) => { scenes(x, 2.2, set(null, ['coal_heap', 0, -0.8, 0, 0.8, 0])); line(x, 8, 1, ['crate', null, 'barrel']); }),
      E: room('Werkstatt des Urgroßvaters', (x) => { x.mid().paint(5, G.wood, 0.3); scenes(x, 3, A.smithy, set([G.wood, 3], ['bookshelf', -1.2, -2.4], ['table', 1, -1.6, 0.1], ['candles', 1.8, -0.8], ['weapon_rack', 3, -2]), workshop(0)); line(x, 12, 1, ['pillar', 'crate', null, 'lantern']); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put('lantern', side * (half - 0.2), 0); else s.put(i % 4 ? 'barrel' : 'crate', side * (half - 0.1), 0, 0.3); },
    rims: [[SOLID.wall, ['crate', 'barrel', 'urn'], 0.14], [SOLID.ruin, ['rubble', 'crate'], 0.25]], crumbs: ['rock'],
  },

  // ------------------------------------------------------------ Urtier: ein einziges Gerippe, der Weg ist sein Rückgrat
  cit_beast: {
    base: SOLID.cliff, floor: G.ash, way: { half: 4, ground: G.ash, rough: 1.2 },
    land(c, _p, at) { lake(c, at(48, 14), 13, SOLID.lava, 2); lake(c, at(118, 74), 14, SOLID.lava, 2); },
    shape: { _: blob(1.5), B: blob(1.6, 1.2, 0.9) },
    rooms: {
      S: room('Das Schwanzende', (x) => { line(x, 8, 1.2, ['bones', 'rock', null]); }),
      A: room('Die Schwanzwirbel', (x) => { const s = x.mid(fwd(x)); for (const z of [-5.6, 5]) s.put('giant_ribs', -3.6, z, 0, { scale: 1.1, variant: 2, onLane: true, tall: true }); scenes(x, 2.6, S.battlefield); line(x, 9, 1.2, ['bones', 'rock', null]); }),
      B: room('Der Brustkorb', (x) => { const s = x.mid(fwd(x)); for (const z of [-8.6, 8.6]) s.put('giant_ribs', -3.6, z, 0, { scale: 2.6, variant: 0, onLane: true, tall: true }); scenes(x, 3, A.digSite); line(x, 11, 1.2, ['rock', 'bones', null]); x.mid().litter(['bones'], 8, 11); }),
      C: room('Der Hals', (x) => { const s = x.mid(fwd(x)); s.put('giant_ribs', -4, 0, 0, { scale: 1.3, variant: 2, onLane: true, tall: true }); line(x, 8, 1, ['bones', 'rock', null]); }),
      D: room('Der Schädel', (x) => { hero(x, 'giant_skull', 2.8, { scale: 1.35 }); x.rim(16, x.room.r - 1.6, (s, i) => s.put(i % 2 ? 'skull_pile' : 'rock_large', 0, 0, 0, { scale: i % 2 ? 1.2 : 0.9 })); scenes(x, 3.4, S.ribcage); x.mid().litter(['bones'], 7, 10); }),
    },
    wayside(s, _l, i, side, half) { if (i % 2) s.put('bones', side * (half - 0.4), 0); else s.put('rock', side * (half + 0.5), 0); },
    rims: [[SOLID.cliff, ['rock', 'rock_large', 'bones'], 0.4], [SOLID.lava, ['obsidian'], 0.3]], crumbs: ['bones', 'bones', 'rock'],
  },

  // ------------------------------------------------------------ Kohlehalden: schwarze Haufen, Gleise, am Ende der Turm
  cit_coal: {
    base: SOLID.cliff, floor: G.dirt, way: { half: 4, ground: G.dirt, rough: 0.8, trail: G.stone },
    land(c, _p, at) { lake(c, at(68, 72), 14, SOLID.void, 2); lake(c, at(34, 28), 20, SOLID.ruin, 3); lake(c, at(132, 112), 12, SOLID.lava, 2); },
    shape: { _: blob(1.4), E: court(1, 1, 0.3, 0.4) },
    rooms: {
      S: room('Das Haldentor', (x) => { scenes(x, 2.4, coalYard(0)); line(x, 8, 1.2, ['rock', 'crate', null]); }),
      A: room('Rutschende Halde', (x) => { hero(x, 'coal_heap', 1.75, { variant: 0, scale: 1.4 }); hero(x, 'coal_heap', 1.75, { variant: 0, scale: 1.2 }); scenes(x, 2.8, coalYard(0)); line(x, 9, 1.2, ['rock', 'barrel', null]); }),
      B: room('Die Kohlenwaage', (x) => { hero(x, 'crane', 1.4, { variant: 1 }); scenes(x, 2.8, coalYard(1)); line(x, 9, 1.2, ['crate', 'rock', null]); }),
      C: room('Karrenplatz', (x) => { hero(x, 'coal_heap', 1.75, { variant: 0, scale: 1.2 }); scenes(x, 2.8, set([G.dirt, 3], ['ore_cart', -1.6, -1.2, 0.3, 1, 2], ['ore_cart', 1.4, -1.4, -0.2, 1, 1], ['crate', 3, -0.4, 0.4]), coalYard(0)); line(x, 9, 1.2, ['barrel', null, 'rock']); }),
      D: room('Schwelende Meiler', (x) => { scenes(x, 2.6, coalYard(1), coalYard(1)); line(x, 8, 1.2, ['rock', null, 'stump']); }),
      E: room('Der Kohleturm', (x) => { x.mid().paint(7, G.stone, 0.6); hero(x, 'chimney', 1.6, { variant: 0, scale: 1.25 }); hero(x, 'coal_heap', 1.75, { variant: 0, scale: 1.4 }); hero(x, 'coal_heap', 1.75, { variant: 1, scale: 1.1 }); scenes(x, 3, coalYard(0)); line(x, 11, 1.2, ['crate', 'rock', null, 'barrel']); }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('coal_heap', side * (half + 1.8), 0, 0, { inSolid: true, variant: 0, scale: 0.9 }); else if (i % 3 === 1) s.put('lantern', side * (half + 0.2), 0); else s.put('barrel', side * (half + 0.4), 0); },
    rims: [[SOLID.cliff, ['rock', 'rock_large', 'rock'], 0.4], [SOLID.ruin, ['crate', 'rubble'], 0.3], [SOLID.void, ['rock'], 0.3]], crumbs: ['rock', 'obsidian', 'rock'],
    finish(c, p) { const k = p.byKey; rails(c, p.links.filter((l) => l.a === k.B || l.a === k.C).flatMap((l) => l.pts), 0.25); },
  },

  // ------------------------------------------------------------ Steinbruch der warmen Steine (Rückweg der Frostkrone): helle Stufen, aus den Ritzen dampft es
  frost_stones: {
    base: SOLID.cliff, floor: G.stone, way: { half: 3.8, ground: G.dirt, rough: 0.6, trail: G.path },
    land(c, p, at) { band(c, p, SOLID.ruin, 4, 1); lake(c, at(112, 50), 21, SOLID.lava, 3); lake(c, at(26, 124), 16, SOLID.cliff, 3); lake(c, at(136, 22), 16, SOLID.cliff, 3); },
    shape: { _: court(1, 0.96, 0.4, 0.6), S: blob(1.2), C: bowl(SOLID.ruin, 2.4), E: court(1, 1, 0.24, 0.3) },
    rooms: {
      S: room('Der Rand des Steinbruchs', (x) => { hero(x, 'crane', 1.4, { variant: 0 }); scenes(x, 2.4, stoneStack); line(x, 8, 1.2, ['rock', 'fence', null]); }),
      A: room('Das glühende Lager', (x) => { x.mid().paint(4.6, G.ember, 1.4); scenes(x, 3, stoneStack, A.vents); hero(x, 'rock_large', 1.2, { scale: 1.5 }); line(x, 12, 1.1, ['rock', 'crate', null, 'rock_large']); }),
      B: room('Bank der Steinmetze', (x) => { scenes(x, 2.8, masons, stoneStack); line(x, 10, 1.1, ['rubble', 'rock', null, 'crate']); }),
      K: room('Die warme Grotte', (x) => { x.mid().paint(3, G.ember, 1); scenes(x, 2.2, set([G.dirt, 2.4], ['log', -1.4, -0.6, 0.3, 0.8], ['log', 1.4, -0.6, -0.3, 0.8], ['lantern', 0, -1.6])); line(x, 7, 1, ['rock_large', null, 'rock']); }),
      C: room('Am alten Förderschacht', (x) => { hero(x, 'crane', 1.4, { variant: 1, scale: 1.15 }); scenes(x, 3, digFace, stoneStack); line(x, 11, 1, ['chain_pillar', 'rock', null, 'rubble']); }),
      E: room('Der Verladeplatz', (x) => { hero(x, 'tower_ruin', 2.6, { scale: 0.9 }); scenes(x, 3, digFace, stoneStack); line(x, 12, 1.1, ['crate', 'rock', null, 'barrel']); }),
      X: room('Die Rampe zur Fahrstraße', (x) => { hero(x, 'statue', 0.8, { scale: 1.7 }); scenes(x, 3, masons, A.watchpost); line(x, 11, 1.1, ['rock', 'banner_torn', null, 'crate']); }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('lantern', side * (half - 0.1), 0); else s.put(i % 3 === 1 ? 'rock_large' : 'rock', side * (half + 0.7), 0, i, { inSolid: true }); },
    rims: [[SOLID.cliff, ['rock', 'rock_large'], 0.4], [SOLID.ruin, ['rock', 'rubble', 'rock'], 0.35], [SOLID.lava, ['obsidian'], 0.3]], crumbs: ['rock', 'rubble', 'rock'],
  },
};
