/** Jagden in den Aschelanden: Almas gesprengter Berg und Bodos Zugstrecke. */
import { G, SOLID, band, blob, bowl, court, fwd, hero, lake, line, rails, room, row, scenes, set, type HuntLook } from './kit';
import { FORMEN } from '../ashlands_formen';
import { geformt } from '../orte_kit';

const powder = set([G.dirt, 2.8], ['barrel', -1.6, -1.6], ['barrel', -0.6, -2], ['barrel', 0.6, -1.7, 0, 0.9], ['crate', 2, -1.4, 0.4], ['lantern', 3, 0, 0, 0.9]);
const blast = set([G.ash, 3], ['rubble', -1.6, -1.2, 0.4], ['rock_large', 1.2, -1.8, 1, 0.9], ['charred_tree', 3, -0.6], ['rock', -3, 0.2]);
const cottage = set([G.dirt, 3.2], ['roof_buried', 0, -1.8, 0.2], ['rubble', 2.6, -0.8], ['urn', -2, 0.2], ['fence', -3, -1.2, 0.8, 0.9]);
const yard = set([G.dirt, 3], ['ore_cart', -1.8, -1.4, 0.4], ['coal_heap', 1.2, -1.8], ['weapon_rack', 3, -0.8, -0.4], ['sacks', -3, 0.4, 0.4]);
const chains = set([G.ash, 3], ['chain_pillar', -2, -1.6], ['chain_pillar', 2, -1.6], ['chain_link', 0, -1.8, 1.57, 1], ['bones', 0.4, 0.4]);
const winch = set([G.stone, 3], ['gearwork', 0, -1.8, 0, 1.2], ['chain_link', 2.4, -0.8, 0.6, 0.9], ['crate', -2.6, -0.6, 0.3]);
const ditch = set([G.ash, 2.8], ['bones', -1, -0.4], ['skull_pile', 1.2, -1.2], ['weapon_rack', -2.2, -1.6, 0.4], ['banner_torn', 2.6, -1.4]);
const ash: HuntLook['crumbs'] = [[['rock', 'rock', 'bones'], 0.26, [0.25, 0.5], [G.ash, G.dirt]]];

export const ASHLANDS: Record<string, HuntLook> = {
  // ------------------------------------------------------------ Alma: ein halbierter Berg, dessen Bruchkante man hinabsteigt; unten schauen Dächer aus dem Schutt
  powder: {
    base: SOLID.cliff, floor: G.ash, way: { half: 3.4, ground: G.dirt, rough: 1.2 }, mottle: [[G.ash, G.dirt, 7, 0.64]],
    land(c, p, at) { band(c, p, SOLID.cliff, 8); lake(c, at(30, 100), 18, SOLID.void, 3); lake(c, at(84, 24), 18, SOLID.lava, 2); lake(c, at(126, 96), 18, SOLID.void, 3); lake(c, at(158, 18), 12, SOLID.ruin, 2); },
    shape: { S: blob(1.4), B: bowl(SOLID.cliff, 3), D: blob(2, 0.95, 1.05), E: court(1, 1, 0.35, 1) },
    rooms: {
      S: room('An der Bruchkante', (x) => { hero(x, 'charred_tree', 0.5, { scale: 1.8 }); scenes(x, 2.6, blast); line(x, 9, 1, ['rock', 'rock_large', null]); }),
      A: room('Unter dem Überhang', (x) => { hero(x, 'rock_large', 1.2, { scale: 2 }); scenes(x, 3, blast, powder); line(x, 11, 1, ['rock', 'rubble', null, 'rock_large']); }),
      B: room('Der erste Krater', (x) => { hero(x, 'charred_tree', 0.5, { scale: 1.9 }); scenes(x, 3, blast); line(x, 10, 0.9, ['obsidian', 'rock', null]); }, { shape: (x) => { x.mid().paint(5, G.dirt, 1.2); } }),
      C: room('Almas Pulverlager', (x) => { hero(x, 'forge_ruin', 2.2, { scale: 0.9 }); scenes(x, 3.2, powder, powder, yard); line(x, 11, 0.9, ['barrel', 'crate', null, 'fence']); }, { shape: (x) => { x.mid().paint(8, G.wood, 0.8); } }),
      D: room('Die Sprengrinne', (x) => { hero(x, 'rock_large', 1.2, { scale: 1.9 }); scenes(x, 3, blast, powder); line(x, 10, 1, ['rubble', 'rock', null]); }),
      E: room('Das verschüttete Dorf', (x) => { hero(x, 'bell_tower', 1.6, { scale: 0.9 }); scenes(x, 3.4, cottage, cottage, cottage); line(x, 14, 0.9, ['fence', 'rubble', null, 'rock']); }, { shape: (x) => { x.mid().paint(9, G.dirt, 1.6); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 4 === 2 && side > 0) s.put('barrel', half + 0.1, 0, i, { scale: 0.9 }); else s.put(i % 2 ? 'rock' : 'rubble', side * (half + 0.5), 0, i, { inSolid: true, scale: 0.9 }); },
    rims: [[SOLID.cliff, ['rock', 'charred_tree', 'rock_large'], 0.34], [SOLID.lava, ['obsidian', 'rock'], 0.3], [SOLID.void, ['rock'], 0.2]], crumbs: ash,
  },
  // ------------------------------------------------------------ Bodo: ein Gleisgraben, die große Winde und der Damm, auf dem zweitausend Leute zogen
  chainer: {
    base: SOLID.cliff, floor: G.ash, way: { half: 3.6, ground: G.ash, rough: 0.5, trail: G.stone }, mottle: [[G.ash, G.dirt, 9, 0.68]],
    land(c, p, at) { band(c, p, SOLID.cliff, 6); lake(c, at(80, 58), 12, SOLID.lava, 2); lake(c, at(130, 86), 22, SOLID.lava, 3); lake(c, at(12, 12), 12, SOLID.ruin, 2); },
    shape: { S: court(1, 0.95, 0.3, 0.4), A: court(1.05, 0.95, 0.15, 0.2), C: court(1, 1, 0.3, 0.3), D: court(1.1, 0.85, 0.2, 0.3), E: court(1.05, 0.95, 0.25, 0.2) },
    rooms: {
      S: room('Endstation der Loren', (x) => { hero(x, 'crane', 1.6, { scale: 0.9 }); scenes(x, 2.6, yard); line(x, 8, 0.9, ['coal_heap', 'rock', null]); }),
      A: room('Das volle Gleis', (x) => { hero(x, 'chimney', 1.2, { scale: 1.1 }); scenes(x, 3, yard, chains); line(x, 10, 0.9, ['crate', 'coal_heap', null]); }),
      B: room('Graben der Müden', (x) => { hero(x, 'giant_ribs', 2.2, { scale: 0.8 }); scenes(x, 3, ditch, ditch); line(x, 9, 0.9, ['bones', 'rock', null]); }),
      C: room('Die große Winde', (x) => { hero(x, 'trip_hammer', 1.8, { scale: 1 }); scenes(x, 3.2, winch, chains, yard); line(x, 11, 0.9, ['chain_pillar', 'torch', null, 'barrel']); }, { shape: (x) => { x.mid().paint(8, G.stone, 0.5); } }),
      D: room('Der Ziehdamm', (x) => { const s = x.mid(fwd(x)); for (const k of [-1, 1]) row(s, 'chain_pillar', 4, k * 6.6, -7, k * 6.6, 7, 0, { tall: true }); scenes(x, 3, ditch); line(x, 7, 0.9, ['rock', null]); }),
      E: room('Wo die Kette abhob', (x) => { hero(x, 'sun_link', 1.8, { scale: 1.2 }); scenes(x, 3.4, chains, winch); line(x, 14, 0.9, ['chain_pillar', 'rubble', 'brazier', null]); }, { shape: (x) => { x.mid().paint(10, G.stone, 0.6); x.mid().paint(4.5, G.ember, 0.8); } }),
    },
    wayside(s, _l, i, side, half) { if (i % 3 === 0) s.put('chain_pillar', side * (half + 0.4), 0, 0, { inSolid: true }); else s.put(i % 2 ? 'rock' : 'bones', side * (half + 0.2), 0, i, { inSolid: true, scale: 0.8 }); },
    rims: [[SOLID.cliff, ['rock', 'rock_large', 'charred_tree'], 0.3], [SOLID.lava, ['obsidian', 'rock'], 0.3], [SOLID.ruin, ['rubble'], 0.4]], crumbs: ash,
    finish(c, p) { for (const l of p.links.slice(0, 2)) rails(c, l.pts.slice(4, -4), 0.25); },
  },
};
for (const id of ['powder', 'chainer']) ASHLANDS[id]!.rooms = geformt(ASHLANDS[id]!.rooms, FORMEN[`hunt_${id}`]);
