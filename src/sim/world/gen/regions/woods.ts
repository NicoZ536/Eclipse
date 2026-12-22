/** Die Verlorenen Wälder: organische Lichtungen, Nebelteiche, vergessene Dörfer. */
import { GROUND, SOLID, sdCircle, sdEllipse } from '../canvas';
import * as S from '../scenes';
import type { RegionGen, RoomModule } from './types';
import { edge, landmass, scatter } from './shared';

const G = GROUND;
const fights: RoomModule[] = [
  { name: 'Lichtung der Hügelgräber', dress: (x) => { x.scenes(x.room.r - 4.2, S.graves, S.crypt, S.deadfall); x.rim(5, x.room.r - 1.4, (s) => s.put('tree_dead', 0, 0)); } },
  { name: 'Der Nebelweiher', core: 4.2, shape: (x) => { const a = x.rng.range(0, 3); x.c.block(sdEllipse(x.room.x, x.room.z, 4.4, 3.3, a), x.room, 7, SOLID.water, 0.8); x.c.paint(sdEllipse(x.room.x, x.room.z, 6, 4.8, a), x.room, 9, G.shallow, 0.8); }, dress: (x) => { x.mid(x.rng.range(0, 6)).ring('reeds', 9, 5.2, { collide: 0 }); x.scenes(x.room.r - 2.8, S.hunterBlind, S.deadfall, S.rocks); x.mid().ring('mushroom_glow', 3, 6.2); } },
  { name: 'Verfallener Weiler', dress: (x) => { x.scenes(x.room.r - 3.8, S.hamlet, S.hamlet, S.well, S.wreck); } },
  { name: 'Holzfällerschlag', dress: (x) => { x.scenes(x.room.r - 3.8, S.loggers, S.deadCamp, S.loggers); x.rim(7, x.room.r - 1.3, (s) => s.put('stump', 0, 0)); } },
  { name: 'Der Steinkreis', core: 1.6, dress: (x) => { x.mid(x.rng.range(0, 6)).put('monolith', 0, 0); x.mid().paint(6.5, G.moss, 1.2); x.rim(9, x.room.r - 3, (s, i) => s.put(i % 3 ? 'rune_stone' : 'pillar_broken', 0, 0)); x.scenes(x.room.r - 2.6, S.rocks, S.deadfall); } },
  { name: 'Wurzelmulde', dress: (x) => { x.scenes(x.room.r - 4, S.giantTree, S.deadfall, S.rocks); x.mid().litter(['roots', 'fern'], 8, 8); } },
  { name: 'Schlachtfeld der Namenlosen', dress: (x) => { x.scenes(x.room.r - 3.6, S.battlefield, S.battlefield, S.deadCamp); x.mid().litter(['bones'], 5, 7); } },
];
const keys: RoomModule[] = [
  { name: 'Hain der Erhängten', core: 2.3, dress: (x) => { x.mid(x.rng.range(0, 6)).put('tree_giant', 0, 0, 0, { scale: 1.1 }); x.mid().ring('cage', 3, 6.6, { from: 0.4 }); x.mid().ring('roots', 7, 3.6, { collide: 0 }); x.scenes(x.room.r - 3.4, S.ritual, S.graves, S.deadfall); x.rim(6, x.room.r - 1.4, (s) => s.put('tree_twisted', 0, 0)); } },
  { name: 'Altar der Dornen', dress: (x) => { x.scenes(x.room.r - 3.6, S.ritual, S.cages, S.giantTree); x.rim(12, x.room.r - 1.2, (s, i) => s.put(i % 2 ? 'tree_twisted' : 'roots', 0, 0)); } },
  { name: 'Das Schweigende Dorf', core: 1.4, dress: (x) => { x.mid().put('well', 0, 0); x.mid().paint(4.5, G.stone, 1); x.scenes(x.room.r - 3.6, S.hamlet, S.hamlet, S.graves, S.wreck); } },
];
const pondside: RoomModule['shape'] = (x) => { const a = x.spots[1]; if (a === undefined) return; const p = { x: x.room.x + Math.sin(a) * (x.room.r + 0.5), z: x.room.z + Math.cos(a) * (x.room.r + 0.5) }; x.c.tint(sdCircle(p.x, p.z, 5), p, 7, SOLID.water, 1); x.c.block(sdCircle(p.x, p.z, 3.4), p, 6, SOLID.water, 0.8); };

export const woods: RegionGen = {
  route: 'organic', base: SOLID.forest, ground: G.grass, gate: 'thorns', fights, keys,
  land(c) { landmass(c, SOLID.cliff, 38, 0.7, 11); landmass(c, SOLID.water, 30, 0.76, 12); },
  room(c, r) {
    if (r.slot === 'boss') { c.carve(sdCircle(r.x, r.z, r.r), r, r.r + 3, G.grass, 1.2, r.id + 1); return; }
    const rot = c.rng.range(0, 3), k = c.rng.range(0.9, 1);
    c.carve(sdEllipse(r.x, r.z, r.r * 1.06, r.r * k, rot), r, r.r + 5, G.grass, r.r > 9 ? 2.6 : 1.4, r.id + 1);
    // Ausbuchtung: lässt Lichtungen gewachsen statt gestanzt wirken
    if (r.slot === 'fight' || r.slot === 'key') { const a = c.rng.range(0, 6.28), p = { x: r.x + Math.sin(a) * r.r * 0.65, z: r.z + Math.cos(a) * r.r * 0.65 }; c.carve(sdCircle(p.x, p.z, r.r * 0.52), p, r.r, G.grass, 1.6, r.id + 1); }
  },
  link(c, l) { c.carvePath(l.pts, l.width / 2 + 0.7, G.grass, 1.5); c.paintPath(l.trail, l.kind === 'main' ? 1.7 : l.kind === 'side' ? 1 : 0.4, l.kind === 'main' ? G.path : G.dirt, 1); },
  start: { name: 'Der Vergessene Wegschrein', dress: (x) => { const e = x.exits[0]!; x.at(e, x.room.r - 0.5).put('arch_broken', 0, 0, 0, { onLane: true }); x.at(e + Math.PI, x.room.r - 2.2).put('statue_broken', 0, 0); for (const k of [-1, 1]) { x.at(e + k * 0.62, x.room.r - 2).put('lantern', 0, 0); x.at(e + Math.PI + k * 0.4, x.room.r - 2).put('candles', 0, 0); } x.at(e + 1.9, x.room.r - 2.4).put('gravestone', 0, 0); x.at(e - 1.9, x.room.r - 2.2).put('log', 0, 0, 1.4); } },
  camp: { name: 'Lager der Heimkehrer', dress: (x) => { x.scenes(x.room.r - 3.4, S.well, S.deadCamp); x.rim(6, x.room.r - 1.2, (s) => s.put('tree_pine', 0, 0)); } },
  secret: { name: 'Hohler Hain', dress: (x) => { x.mid().ring('mushroom_glow', 6, x.room.r - 1.4); x.mid().paint(4, G.moss, 1); x.scenes(x.room.r - 1.6, (s) => { s.put('statue', 0, 0); s.put('candles', -1.2, 0.8); }); } },
  boss: {
    name: 'Die Geweihlichtung', shape: (x) => { x.mid().paint(8, G.moss, 2); x.mid().paint(3.4, G.corrupted, 1.2); },
    dress: (x) => { x.rim(22, x.room.r - 0.9, (s, i) => s.put(i % 3 === 0 ? 'tree_dead' : i % 3 === 1 ? 'tree_twisted' : 'roots', 0, 0), 0.3); x.rim(9, x.room.r - 2.8, (s, i) => s.put(i % 2 ? 'bones' : 'skull_pile', 0, 0), 0.35); x.rim(6, x.room.r - 2.4, (s) => s.put('mushroom_glow', 0, 0)); x.scenes(x.room.r - 2.2, (s) => s.put('giant_ribs', 0, 0, 0, { scale: 1.1 }), (s) => s.put('altar', 0, 0)); },
  },
  sides: {
    treasure: [{ name: 'Versteck des Wilderers', dress: (x) => x.scenes(x.room.r - 3, S.hunterBlind, S.wreck) }, { name: 'Umgestürzter Riese', dress: (x) => x.scenes(x.room.r - 3, S.giantTree, S.deadfall) }],
    shrine: [{ name: 'Mooskapelle', dress: (x) => { x.scenes(x.room.r - 3, S.crypt); x.rim(5, x.room.r - 1.4, (s) => s.put('pillar_broken', 0, 0)); } }],
    event: [{ name: 'Einsame Lichtung', shape: pondside, dress: (x) => x.scenes(x.room.r - 2.8, S.deadfall) }, { name: 'Altes Jagdlager', dress: (x) => x.scenes(x.room.r - 3, S.deadCamp, S.rocks) }],
    merchant: [{ name: 'Rastplatz am Karrenweg', dress: (x) => x.scenes(x.room.r - 3, S.wreck, S.hunterBlind) }],
    puzzle: [{ name: 'Runenlichtung', dress: (x) => x.scenes(x.room.r - 2.6, S.rocks, S.deadfall) }],
  },
  wayside(s, l, i, side, half) {
    if (l.kind === 'secret') { if (i % 2) s.put('mushroom_glow', side * (half - 0.4), 0); return; }
    if (l.kind === 'main' && i % 3 === 0 && side > 0) s.put('lantern', half - 0.3, 0, -1.57);
    else if (i % 4 === 1) s.put('gravestone', side * (half - 0.2), 0, -side * 1.2);
    else if (i % 4 === 2) s.put('log', side * (half + 0.2), 0, s.rng.range(-0.4, 0.4));
    else if (i % 5 === 3) s.put('fence', side * half, 0, 1.57);
  },
  finish(c) {
    c.speckle(G.grass, G.moss, 9, 0.62, 21); c.speckle(G.grass, G.dirt, 6, 0.8, 22);
    edge(c, 3, 0.4, ['tree_pine', 'tree_dead', 'tree_pine', 'tree_twisted', 'bush'], { fill: [SOLID.forest], scale: [0.85, 1.3] }); edge(c, 3, 0.35, ['rock', 'rock_large', 'rock'], { fill: [SOLID.cliff] }); edge(c, 2.4, 0.5, ['reeds'], { fill: [SOLID.water] });
    scatter(c, 2.4, 0.42, 8, 23, ['fern', 'fern', 'bush', 'fern'], (g) => g === G.grass || g === G.moss); scatter(c, 5, 0.3, 14, 24, ['mushroom_glow'], (g) => g === G.moss, [0.6, 1]);
  },
};
