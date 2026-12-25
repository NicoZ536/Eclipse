/** Abschnitte der Geschichte auf der Kette: vom gebrochenen Turm über Fraukes Schmieden bis auf den Kopf des großen Nagels. Grundrisse: gen/sections/skychain. */
import { G, SOLID, band, blob, bowl, bunks, court, crag, fireplace, graves, hero, hole, lake, lay, line, link, posts, press, room, scenes, sdCircle, set, slag, spares, splits, square, tone, tools, watch, winch, type ChainLook, type RoomCtx } from './skychain_kit';

const dust: ChainLook['crumbs'] = [[['rubble', 'rubble', 'rock'], 0.22, [0.3, 0.6], [G.stone, G.ash, G.dirt]]];
const rails = (every: number): ChainLook['wayside'] => (s, _l, i, side, half) => { if (i % every === 0) s.put('bridge_rail', side * (half + 0.3), 0, Math.PI / 2, { inSolid: true }); else if (i % 4 === 1 && side > 0) s.put('lantern', half - 0.3, 0, 0, { light: false }); };

// Fuß der Kette
const fallen = set([G.dirt, 3], ['rubble', -2, -1.6, 0, 1.2], ['pillar_broken', 0.4, -2, 0.3], ['rubble', 2.4, -1.2, 1, 0.9], ['chain_link', 0.6, 0, 1.1, 0.6]);
const freshLink = set([G.ember, 2.6], ['sun_link', 0, -1.8, 0.4, 0.8], ['anvil', 2.4, -0.8, 0.3], ['barrel', -2.4, -1]);
// Schmiedegänge
const quench = set([G.shallow, 2.6], ['bath_tub', -1.6, -1.5, 0.2], ['barrel', 0.6, -2], ['barrel', 1.6, -1.6], ['weapon_rack', 3, -0.8, -0.4]);
const herWork = set([G.ash, 3], ['anvil', 0, -1.2, 0.1, 1.3], ['bellows', 2.4, -1, -0.5], ['cold_forge', -2.6, -1.6, 0.3], ['chain_link', 1.8, 0.6, 1, 0.6]);
// Vorarbeiter
const orders = set([G.wood, 2.8], ['lectern', 0, -1.2], ['banner', -1.8, -1.9, 0.1], ['banner', 1.8, -1.9, -0.1], ['weapon_rack', 3, -0.6, -0.5]);
const plank = set([G.wood, 3], ['log', -2, -1.6, 0.1, 0.9, 1], ['log', -1.8, -0.6, 0.2, 0.8, 1], ['crate', 1.4, -1.6, 0.3], ['barrel', 2.6, -1]);
// Poststelle
const mailbags = set([G.wood, 3], ['sacks', -1.8, -1.6, 0.2], ['sacks', 0.2, -2, 1], ['crate', 2, -1.5, 0.3], ['lectern', 2.6, 0.2, -0.8]);
const pigeonholes = set([G.wood, 3], ['archive_shelf', -1.6, -2.2], ['archive_shelf', 1.4, -2.2], ['book_pile', 3.2, -1, 0.3], ['candles', 0, -0.4]);
// Treppe und Nagel
const oldRest = set([G.wood, 2.8], ['garden_bench', -1.4, -1.2, 0.2], ['fur_rug', 1.4, -0.6, 0.3], ['lantern', 2.8, -1], ['urn', -3, -0.4]);
const stargaze = set([G.stone, 2.8], ['telescope', 0, -1.8, 0.2, 0.8], ['book_pile', 2.2, -0.8, 0.4], ['lantern', -2.2, -0.8]);
const steps = (x: RoomCtx) => { for (const k of [0.82, 0.62, 0.42]) x.mid().paint(x.room.r * k, k === 0.62 ? G.tile : G.stone, 0.1); };

export const STORY: Record<string, ChainLook> = {
  // ------------------------------------------------------------ Wer flickt da oben? Unten noch Mauern der Zitadelle, nach hinten nur noch Glieder
  chain_tracks: {
    base: SOLID.void, floor: G.stone, way: { half: 3.2, ground: G.stone, rough: 0.4, trail: G.tile }, mottle: [[G.stone, G.dirt, 7, 0.7]],
    land(c, _p, at) { lake(c, at(30, 148), 26, SOLID.cliff, 3); lake(c, at(70, 138), 24, SOLID.cliff, 3); lake(c, at(108, 146), 20, SOLID.cliff, 3); lake(c, at(90, 112), 12, SOLID.ruin, 2); },
    shape: { S: blob(1.4), A: square(1, 0.96, 0.3), B: blob(1.2), C: square(0.98, 0.98, 0.36), D: bowl(SOLID.void, 0), E: bowl(SOLID.void, 0) },
    rooms: {
      S: room('Hinter der Zitadelle', (x) => { hero(x, 'tower_ruin', 2.4, { scale: 0.8 }); scenes(x, 2.6, fallen); line(x, 8, 0.8, ['rubble', 'lantern', null]); }),
      A: room('Das abgerissene Ende', (x) => { hero(x, 'chain_pillar', 0.7, { scale: 1.8 }); scenes(x, 3, fallen, spares); line(x, 11, 0.8, ['pillar_broken', 'rubble', null]); }),
      B: room('Der Hof der Ankerwinden', (x) => { hero(x, 'tower_ruin', 2.4, { scale: 0.85 }); scenes(x, 2.8, winch, fallen); line(x, 10, 0.8, ['rubble', 'crate', null]); }),
      C: room('Die geflickte Stelle', (x) => { hero(x, 'crane', 1.6, { scale: 0.95 }); scenes(x, 3, freshLink, tools); line(x, 11, 0.8, ['chain_pillar', 'barrel', null]); }),
      D: room('Der erste Schritt über die Tiefe', (x) => { scenes(x, 2.6, spares); line(x, 10, 0.9, ['lantern', null, 'chain_pillar', null]); }, { rings: 4, shape: (x) => link(x) }),
      E: room('Wo die Kette weiterwächst', (x) => { hero(x, 'sun_link', 1.6, { scale: 0.9 }); scenes(x, 3, freshLink, spares, watch); line(x, 14, 0.9, ['chain_pillar', null, 'lantern', null]); }, { rings: 4, shape: (x) => link(x, 0.26, 0.96) }),
    },
    wayside: rails(3), rims: [[SOLID.cliff, ['rock', 'rubble'], 0.2], [SOLID.ruin, ['rubble'], 0.2]], crumbs: dust,
  },
  // ------------------------------------------------------------ Das Siegel der Schmiedin: gemauerte Schmieden über dem Abgrund, überall Glut im Boden
  chain_frauke: {
    base: SOLID.void, floor: G.stone, way: { half: 3.4, ground: G.tile, rough: 0.1, trail: G.ash }, mottle: [[G.stone, G.ash, 6, 0.68]],
    land(c, p, at) { band(c, p, SOLID.wall, 2.6); lake(c, at(66, 62), 12, SOLID.void, 1); },
    shape: { _: square(0.98, 0.98, 0.24), E: bowl(SOLID.void, 0), X: court(1.05, 0.95, 0.3) },
    rooms: {
      S: room('Das Kohlentor', (x) => { hero(x, 'chimney', 1.2, { scale: 0.9 }); scenes(x, 2.6, plank); line(x, 8, 0.8, ['barrel', 'coal_heap', null]); }),
      A: room('Die Kühlbecken', (x) => { hero(x, 'chimney', 1.2, { scale: 1.1 }); scenes(x, 3, quench, tools); line(x, 11, 0.8, ['barrel', 'pillar', null, 'crate']); }, { shape: (x) => { x.mid().paint(6, G.ash, 1.2); } }),
      B: room('Der Hammergang', (x) => { hero(x, 'trip_hammer', 1.2, { scale: 0.95 }); scenes(x, 2.8, press, spares); line(x, 10, 0.8, ['chain_pillar', null, 'barrel']); }, { rings: 3 }),
      C: room('Die Schleifhalle', (x) => { hero(x, 'millstone', 1.4, { scale: 1.2 }); scenes(x, 3, tools, winch); line(x, 11, 0.8, ['weapon_rack', 'pillar', null]); }, { shape: (x) => { x.mid().paint(6.6, G.tile, 0.2); x.mid().paint(3, G.dirt, 0.6); } }),
      D: room('Die Blasebälge', (x) => { hero(x, 'chimney', 1.2, { scale: 1 }); scenes(x, 2.8, fireplace, fireplace); line(x, 9, 0.8, ['brazier', null, 'barrel']); }, { rings: 3 }),
      E: room('Fraukes Amboss', (x) => { hero(x, 'cold_forge', 1.3, { scale: 1.6 }); scenes(x, 3.2, herWork, spares, tools); line(x, 15, 0.9, ['brazier', null, null, 'chain_pillar']); }, { rings: 4, shape: (x) => { x.mid().paint(11, G.tile, 0.2); tone(x, (px, pz) => Math.abs(sdCircle(x.room.x, x.room.z, x.room.r * 0.58)(px, pz)) - 0.5, G.ember); x.mid().paint(2.2, G.ash, 0.3); } }),
      X: room('Der Balkon nach Osten', (x) => { scenes(x, 2.8, watch); line(x, 11, 0.9, ['bridge_rail', null, 'lantern']); }, { shape: (x) => { x.mid().paint(7, G.tile, 0.3); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('pillar', side * (half - 0.3), 0, 0, { scale: 0.9 }); else if (i % 3 === 1 && side < 0) s.put('brazier', -(half - 0.4), 0, 0, i % 6 === 1 ? {} : { light: false }); },
    rims: [[SOLID.wall, ['chain_pillar', 'barrel'], 0.06], [SOLID.void, ['rubble'], 0.05]], crumbs: [[['rubble'], 0.2, [0.3, 0.6], [G.ash]]], loose: 0,
  },
  // ------------------------------------------------------------ Der Vorarbeiter: Holzgerüste an den Gliedern, Fahnen, Befehlstafeln
  chain_foreman: {
    base: SOLID.void, floor: G.wood, way: { half: 3, ground: G.wood, rough: 0, trail: G.stone }, mottle: [[G.wood, G.dirt, 7, 0.74]],
    shape: { _: court(0.98, 0.92, 0.16), B: bowl(SOLID.void, 0), D: court(1, 1, 0.3), E: square(1, 1, 0.3) },
    rooms: {
      S: room('Die Stechuhr', (x) => { hero(x, 'bell_frame', 1.4, { scale: 0.9 }); scenes(x, 2.6, orders); line(x, 8, 0.8, ['crate', 'banner', null]); }),
      A: room('Das untere Gerüst', (x) => { hero(x, 'crane', 1.6, { scale: 1 }); scenes(x, 3, plank, tools); line(x, 11, 0.8, ['crate', 'barrel', null, 'banner']); }),
      B: room('Zwischen den Schichten', (x) => { hero(x, 'chain_pillar', 0.7, { scale: 1.6 }); scenes(x, 2.8, plank, spares); line(x, 10, 0.9, ['chain_pillar', null, 'crate', null]); }, { rings: 4, shape: (x) => link(x, 0.3, 0.94) }),
      K: room('Das Strafzimmer', (x) => { hero(x, 'cage', 1.2, { scale: 1.1 }); scenes(x, 2.2, bunks); line(x, 6, 0.7, ['skull_pile', null, 'bones']); }),
      C: room('Der Versammlungsplatz', (x) => { hero(x, 'statue', 0.8, { scale: 1.6 }); scenes(x, 3, orders, plank); line(x, 12, 0.8, ['banner', null, 'crate', null]); }, { shape: (x) => { x.mid().paint(6.6, G.stone, 0.2); } }),
      D: room('Der Aufgang der Aufseher', (x) => { scenes(x, 2.6, watch, plank); line(x, 9, 0.8, ['weapon_rack', null, 'lantern']); }),
      E: room('Das Podest des Vorarbeiters', (x) => { hero(x, 'bell_tower', 1.8, { scale: 0.75 }); scenes(x, 3.2, orders, watch); line(x, 15, 0.8, ['banner', null, 'barrel', null]); }, { shape: (x) => { x.mid().paint(9.4, G.stone, 0.2); x.mid().paint(6, G.wood, 0.2); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 2 === 0) s.put('bridge_rail', side * (half + 0.2), 0, Math.PI / 2, { inSolid: true }); else if (i % 4 === 3 && side < 0) s.put('banner', -(half - 0.3), 0); },
    rims: [[SOLID.void, ['crate', 'chain_pillar'], 0.05]], crumbs: [[['log', 'rubble'], 0.16, [0.25, 0.4], [G.wood]]],
  },
  // ------------------------------------------------------------ Hundert Jahre Post: Holzböden, Regale mit Fächern, Säcke bis an den Rand
  chain_letters: {
    base: SOLID.void, floor: G.stone, way: { half: 3.2, ground: G.stone, rough: 0.2, trail: G.wood }, mottle: [[G.stone, G.moss, 7, 0.74]],
    shape: { S: bowl(SOLID.void, 0), A: square(1, 0.92, 0.1), B: bowl(SOLID.void, 0), C: square(0.96, 1, 0.1), D: bowl(SOLID.void, 0), E: square(1, 1, 0.14), X: bowl(SOLID.void, 0) },
    rooms: {
      S: room('Der Briefkasten am Weg', (x) => { hero(x, 'chain_pillar', 0.7, { scale: 1.5 }); scenes(x, 2.4, mailbags); line(x, 8, 0.8, ['lantern', 'crate', null]); }, { shape: (x) => link(x, 0.2, 0.96) }),
      A: room('Die Annahme', (x) => { hero(x, 'archive_shelf', 1, { scale: 1.3 }); scenes(x, 3, mailbags, pigeonholes); line(x, 11, 0.8, ['crate', 'sacks', null]); }, { shape: (x) => { x.mid().paint(9, G.wood, 0.1); } }),
      B: room('Der Steg der Boten', (x) => { scenes(x, 2.6, spares, watch); line(x, 11, 0.9, ['chain_pillar', null, 'lantern', null]); }, { rings: 4, shape: (x) => { link(x, 0.34, 0.92); hole(x, 0.9); }, core: 3 }),
      C: room('Der Saal der Fächer', (x) => { hero(x, 'archive_shelf', 1, { scale: 1.4 }); scenes(x, 3, pigeonholes, pigeonholes); line(x, 12, 0.8, ['archive_shelf', 'pillar', null]); }, { shape: (x) => { x.mid().paint(10, G.wood, 0.1); x.mid().paint(4, G.tile, 0.1); } }),
      D: room('Die rostige Kehre', (x) => { scenes(x, 2.8, slag, spares); line(x, 11, 0.9, ['rubble', null, 'rock']); }, { rings: 4, shape: (x) => { link(x); splits(x, 2, 3); x.mid().paint(5.6, G.dirt, 2); } }),
      E: room('Die Kammer der nicht zugestellten Briefe', (x) => { hero(x, 'candle_wall', 1.2, { scale: 1 }); scenes(x, 2.8, mailbags, mailbags); line(x, 10, 0.8, ['sacks', 'crate', null]); }, { shape: (x) => { x.mid().paint(9, G.wood, 0.1); } }),
      X: room('Die Verladerampe', (x) => { hero(x, 'crane', 1.6, { scale: 1.05 }); scenes(x, 3, winch, mailbags); line(x, 14, 0.9, ['chain_pillar', null, 'crate', null]); }, { rings: 4, shape: (x) => link(x, 0.22, 0.98) }),
    },
    wayside: rails(2), rims: [[SOLID.void, ['crate', 'chain_pillar'], 0.05]], crumbs: dust,
  },
  // ------------------------------------------------------------ Brannoc steigt selbst hinauf: große alte Glieder wie Stufen, Rastbänke, Laternen, sehr viel Himmel
  chain_home: {
    base: SOLID.void, floor: G.stone, way: { half: 3.6, ground: G.stone, rough: 0.1, trail: G.path }, mottle: [[G.stone, G.moss, 8, 0.72]],
    shape: { _: bowl(SOLID.void, 0) },
    rooms: {
      S: room('Die unterste Stufe', (x) => { hero(x, 'statue', 0.8, { scale: 1.5 }); scenes(x, 2.4, oldRest); line(x, 8, 0.8, ['lantern', null, 'chain_pillar']); }, { shape: steps }),
      A: room('Das Glied mit den Namen', (x) => { hero(x, 'obelisk', 0.7, { scale: 1.4 }); scenes(x, 3, graves, graves); line(x, 11, 0.8, ['candles', null, 'urn', null]); }, { shape: (x) => { steps(x); x.mid().paint(4, G.moss, 1); } }),
      B: room('Stufe im Gegenwind', (x) => { scenes(x, 2.8, watch, spares); line(x, 11, 0.9, ['banner_torn', null, 'chain_pillar', null]); }, { rings: 4, shape: (x) => link(x, 0.32, 0.92) }),
      C: room('Das Glied des Urgroßvaters', (x) => { hero(x, 'anvil', 1, { scale: 1.8 }); scenes(x, 3, oldRest, tools); line(x, 11, 0.8, ['lantern', null, 'chain_pillar', null]); }, { shape: (x) => link(x, 0.24, 0.98) }),
      D: room('Stufe über den Wolken', (x) => { scenes(x, 2.8, oldRest, spares); line(x, 11, 0.9, ['chain_pillar', null, null, 'lantern']); }, { rings: 4, shape: (x) => { link(x, 0.34, 0.94); hole(x, 0.9); }, core: 3 }),
      E: room('Das verriegelte Joch', (x) => { hero(x, 'gearwork', 1.2, { scale: 1.4 }); scenes(x, 3, winch, watch); line(x, 11, 0.8, ['chain_pillar', 'crate', null]); posts(x, x.room.r - 1.4, 4.2, (s) => s.put('chain_pillar', 0, 0, 0, { tall: true })); }, { shape: steps }),
      X: room('Unter dem großen Nagel', (x) => { hero(x, 'obelisk', 0.7, { scale: 2 }); scenes(x, 3.2, stargaze, oldRest); line(x, 15, 0.9, ['lantern', null, 'chain_pillar', null]); }, { rings: 4, shape: (x) => { steps(x); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('lantern', side * (half - 0.2), 0, 0, i % 6 ? { light: false } : {}); else if (i % 3 === 1) s.put('bridge_rail', side * (half + 0.2), 0, Math.PI / 2, { inSolid: true }); },
    rims: [[SOLID.void, ['chain_pillar'], 0.05]], crumbs: [[['rubble'], 0.14, [0.3, 0.5], [G.stone, G.moss]]], loose: 1.7,
  },
  // ------------------------------------------------------------ Arnulf am Nagel: sein Zuhause seit hundert Jahren, dahinter nur noch Sterne
  chain_nail: {
    base: SOLID.void, floor: G.stone, way: { half: 3.6, ground: G.stone, rough: 0.1, trail: G.tile }, mottle: [[G.stone, G.ash, 7, 0.72]],
    shape: { _: bowl(SOLID.void, 0), X: bowl(SOLID.void, 0) },
    rooms: {
      S: room('Der Rand des Nagels', (x) => { hero(x, 'chain_pillar', 0.7, { scale: 1.8 }); scenes(x, 2.4, spares); line(x, 8, 0.8, ['lantern', null, 'rubble']); }, { shape: (x) => link(x, 0.2, 0.96) }),
      A: room('Arnulfs Eisenlager', (x) => { hero(x, 'crane', 1.6, { scale: 1 }); scenes(x, 3, spares, tools); line(x, 11, 0.9, ['crate', 'chain_pillar', null]); }, { rings: 4, shape: (x) => link(x, 0.26, 0.96) }),
      B: room('Der Platz der alten Hämmer', (x) => { hero(x, 'trip_hammer', 1.2, { scale: 1 }); scenes(x, 3, press, slag); line(x, 11, 0.9, ['barrel', null, 'chain_pillar', null]); }, { rings: 4, shape: (x) => { lay(x, crag(x.c, x.room, x.room.r * 0.9, x.room.r * 1.1), G.stone, 0.3); x.mid().paint(6, G.ash, 1.6); } }),
      L: room('Zwei Stühle und ein Tisch', (x) => { hero(x, 'hearth', 1.2, { scale: 0.9 }); scenes(x, 2, set([G.wood, 2.4], ['table', 0, -1.2], ['garden_bench', -1.6, 0.1, 1.2, 0.8], ['garden_bench', 1.6, 0.1, -1.2, 0.8])); line(x, 6, 0.7, ['lantern', null, 'urn']); }, { shape: (x) => { x.mid().paint(5.6, G.wood, 0.2); } }),
      C: room('Der letzte Rastplatz', (x) => { hero(x, 'tent', 1.3, { scale: 1.1 }); scenes(x, 2.6, stargaze, bunks); line(x, 9, 0.8, ['lantern', null, 'crate']); }, { shape: (x) => { x.mid().paint(6, G.wood, 0.2); } }),
      X: room('Der Kopf des großen Nagels', (x) => { hero(x, 'cold_forge', 1.3, { scale: 1.9 }); hero(x, 'anvil', 1, { scale: 1.6 }); line(x, 20, 1, ['chain_pillar', null, null, 'brazier', null, 'lantern', null]); }, { rings: 4, shape: (x) => { const r = x.room; x.mid().paint(r.r * 0.94, G.tile, 0.1); x.mid().paint(r.r * 0.6, G.stone, 0.1); tone(x, (px, pz) => Math.abs(sdCircle(r.x, r.z, r.r * 0.6)(px, pz)) - 0.5, G.ember); x.mid().paint(2.4, G.ash, 0.3); } }),
    },
    wayside: rails(2), rims: [[SOLID.void, ['chain_pillar'], 0.05]], crumbs: dust, loose: 1.6,
  },
};
