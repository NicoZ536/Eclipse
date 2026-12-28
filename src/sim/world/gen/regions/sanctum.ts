/** Das Versunkene Heiligtum: stille Wasserflächen zwischen gepflasterten Stegen, Könige und Rippenbögen am Rand, dahinter die ertrunkene Stadt. */
import { exact } from '../../../../core/exact';
import { dist, hypot } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdBox, sdCircle } from '../canvas';
import { Stage } from '../stage';
import type { RegionGen, RoomModule } from './types';
import { focus, landmark, landmass, lowFront, place, scatter } from './shared';
import * as T from './sanctum_scenes';
import * as D from './sanctum_scenes2';
import { cast, crown, isFree, isWhole, lamps, lead, tidy, reserve } from './free_kit';
import { carveRoom, carveWay, halfOf, lookIn, lookOf, mossy, placeAt, settleIn, thaw, type OwnRoom } from './sanctum_own';
import { sanctumPool } from './sanctum_free';
import { sanctumPlaces } from './sanctum_places';

const G = GROUND, FRONT = BACK + Math.PI;

const fights: RoomModule[] = [
  {
    // Alle Gräber blicken zum selben König. Er blickt über sie hinweg.
    name: 'Becken der Stummen Beter',
    shape: (x) => { T.flood(x, G.shallow); T.bank(x, BACK, 3.2, G.moss); T.ways(x, 2.6); T.bite(x, T.free(x, FRONT), x.room.r * 0.42); },
    dress: (x) => { const a = x.spots[0]!; place(x, 2.4, D.king()); D.prayers(x, a, x.room.r - 3); place(x, 2.4, D.fallenColonnade, D.offerings); T.fringe(x, 9, 1.2, (s, i, b) => s.put(b > 0 && i % 2 ? 'pillar' : i % 3 ? 'reeds' : 'urn', 0, 0)); },
  },
  {
    name: 'Halle der Stillen Glocken',
    shape: (x) => { T.flood(x, G.stone); T.bank(x, BACK + 0.5, 4.2, G.moss); T.pool(x, T.free(x, FRONT), x.room.r * 0.85, x.room.r * 0.5, 4, G.shallow); T.ways(x, 3.4); },
    dress: (x) => { place(x, 2.6, D.bells, D.lastPrayer, D.reedBank); T.fringe(x, 8, 1.2, (s, i, b) => { s.put(b > 0.1 ? 'chain_pillar' : 'pillar_broken', 0, 0, 0, { scale: 0.9 }); if (i % 2) s.put('vines', 1, 0.3); }, { keep: 0.7 }); },
  },
  {
    // Die Säulen stehen in Gruppen, wie Bäume. Zwischen ihnen spiegelt sich der Himmel.
    name: 'Säulenwald im Flachwasser',
    shape: (x) => { T.flood(x, G.shallow); T.bank(x, BACK - 0.6, 2.6, G.moss, 0.05); T.ways(x, 2.4); T.drownedGrove(x, 26, 11); },
    dress: (x) => {
      for (const o of [-1.25, -0.2, 0.75, 1.7]) { const s = x.at(T.free(x, BACK + o, 0.5), x.room.r * 0.7); for (const [k, lx, lz] of [['pillar', 0, 0], ['pillar', 1.9, -1.1], ['pillar_broken', -1.4, -1.6]] as const) { const q = s.w(lx, lz); if (x.c.clear(q.x, q.z, 1.3)) s.put(k, lx, lz); } s.put('reeds', 0.9, 0.3); }
      place(x, 2.4, D.vault); const grove = (s: Stage, i: number, b: number) => { if (!x.c.clear(s.x, s.z, 1.4, { solid: true })) return; s.put(b > -0.2 && s.rng.chance(0.75) ? 'pillar' : 'pillar_broken', 0, 0, 0, { scale: s.rng.range(0.9, 1.25) }); if (i % 3 === 0) s.put('rubble', 1.5, 0.5, 0, { scale: 0.7 }); if (i % 2) s.put('reeds', -1, 0.5); };
      T.fringe(x, 18, 1.2, grove, { gap: 0.3, keep: 0.85 }); T.fringe(x, 10, 3.4, grove, { from: -0.2, gap: 0.42, keep: 0.8 }); place(x, 3, (s) => { s.put('crystal_blue', 0, 0, 0, { scale: 1.2 }); s.put('coral', 1.3, 0.4, 0, { scale: 0.8 }); }, D.reedBank);
    },
  },
  {
    name: 'Garten der Blauen Korallen',
    shape: (x) => { T.flood(x, G.moss); T.pool(x, T.free(x, FRONT + 0.7), x.room.r * 0.72, x.room.r * 0.46, x.room.r * 0.36, G.shallow, 1.4); T.ways(x); },
    dress: (x) => { place(x, 2.8, D.leviathan, D.coralBed, D.reedBank); T.fringe(x, 12, 1.1, (s, i) => { s.put(i % 3 ? 'coral' : 'rock_large', 0, 0, 0, { scale: i % 3 ? s.rng.range(0.7, 1.2) : 0.7 }); if (i % 2) s.put('reeds', 1.1, 0.3); }); },
  },
  {
    name: 'Waschhaus der Pilger',
    shape: (x) => { T.flood(x, G.stone); T.bank(x, T.free(x, FRONT), 4, G.shallow, 0.1); T.bank(x, BACK + 0.9, 2.4, G.moss, 0); T.ways(x, x.room.r > 13 ? 4.6 : 3.2); },
    dress: (x) => { place(x, 3, D.conduit, (s) => { s.put('well', 0, -0.4, 0, { scale: 1.1 }); s.put('urn', 1.7, 0.2); s.put('urn', 2.2, -0.5); s.put('urn', -1.9, -0.9, 0, { variant: 3 }); s.put('lantern', -2.1, 0.5); }, D.baptistery); T.fringe(x, 10, 1.2, (s, i, b) => { s.put(i % 3 && b > 0 ? 'pillar' : 'pillar_broken', 0, 0); if (i % 2) s.put('banner_torn', 1.4, 0.1); }, { keep: 0.7 }); },
  },
  {
    // Ein steinerner Reif zählt die Gezeiten. Zwei Stunden fehlen ihm.
    name: 'Das Gezeitenrad',
    shape: (x) => { T.flood(x, G.shallow); T.bank(x, BACK, 2.6, G.moss, 0.1); T.wheel(x, x.room.r * 0.6, 1.05, G.tile); T.ways(x, 2.8); },
    dress: (x) => { place(x, 2.2, (s) => { s.paint(2.8, G.stone, 0.8); landmark(s, 'obelisk', 0, 0.8, { scale: 1.7, ground: G.stone, rot: T.turn(s) }); s.put('crystal_blue', -1.7, 0.6); s.put('rune_stone', 1.8, 0.5, 0.3); s.put('candles', 0.6, 1.5); }); T.fringe(x, 11, 1.6, (s, i, b) => { s.put(b > 0.2 && i % 3 === 0 ? 'chain_pillar' : 'rune_stone', 0, 0, 0, { scale: s.rng.range(0.9, 1.25) }); if (i % 2) s.put('reeds', 1.1, 0.2); }, { keep: 0.75 }); place(x, 3, D.coralBed); },
  },
  {
    name: 'Versunkenes Skriptorium',
    shape: (x) => { T.flood(x, G.stone); T.bank(x, T.free(x, FRONT), x.room.r * 0.5, G.shallow, 0.08); T.ways(x, 3); },
    dress: (x) => { place(x, 2.6, D.drownedShelves, D.drownedAltar, D.lastPrayer); T.fringe(x, 9, 1.2, (s, i, b) => { s.put(b > 0 && i % 2 ? 'pillar' : 'pillar_broken', 0, 0); if (i % 3 === 0) s.put('urn', 1.1, 0.4); if (i % 3 === 1) s.put('vines', -1, 0.4); }, { keep: 0.7 }); },
  },
  {
    name: 'Kai der Letzten Fähre',
    shape: (x) => { T.flood(x, G.shallow); T.bank(x, BACK + 0.3, 5, G.wood, 0); T.bank(x, FRONT - 1.4, 2.4, G.moss, 0); T.ways(x, 2.6); T.bite(x, T.free(x, FRONT), x.room.r * 0.5); },
    dress: (x) => { place(x, 3, D.ferry, D.vault, D.flotsam); T.fringe(x, 11, 0.9, (s, i, b) => { s.put(b > 0.3 ? (i % 3 ? 'barrel' : 'chain_pillar') : i % 2 ? 'reeds' : 'log', 0, 0, 1.57, { scale: 0.9 }); }, { keep: 0.75 }); },
  },
  {
    // Die Reihen waren einmal vollständig. Die Köpfe nahm niemand mit.
    name: 'Allee der Kopflosen Heiligen',
    shape: (x) => { T.flood(x, G.moss); T.bank(x, T.free(x, FRONT), 3.6, G.shallow, 0.3); const s = x.mid(T.axis(x)), r = x.room.r; x.c.paint(sdBox(s.x, s.z, 2.9, r - 0.5, s.rot), s, r + 3, G.stone, 0.8); T.ways(x); },
    dress: (x) => {
      const s = x.mid(T.axis(x)), far = x.room.r * 0.4; for (let i = -4; i <= 4; i++) for (const k of [-1, 1]) { const lz = i * 3.3 + k * 0.4, q = s.w(k * 4.4, lz); if (hypot(4.4, lz) < far + 1 || Math.abs(lz) > x.room.r - 1.5 || (i * 2 + k) % 5 === 1) continue; const back = T.depthOf(exact.atan2(q.x - x.room.x, q.z - x.room.z)) > -0.15; if (x.c.isFront(q.x, q.z)) { if (i % 2) s.put('rubble', k * 4.6, lz, 0, { scale: 0.7 }); continue; } s.put(back && i % 3 ? 'statue' : 'statue_broken', k * 4.4, lz, -k * 1.57); if (i % 2 && k > 0) s.put('candles', k * 3.4, lz + 0.8); }
      place(x, 2.4, D.king(1.05), D.fallenKing); T.fringe(x, 9, 1.4, (p, i, b) => { p.put(b > -0.1 && i % 3 ? 'statue' : 'statue_broken', 0, 0, 0, { scale: 1.1 }); if (i % 2) p.put('vines', 0.9, 0.5); if (i % 4 === 0) p.put('candles', -0.9, 0.7); }, { keep: 0.8, gap: 0.34, from: -0.3 });
    },
  },
];
const keys: RoomModule[] = [
  {
    name: 'Kapelle der Tausend Kerzen',
    shape: (x) => { T.flood(x, G.shallow); T.bank(x, x.spots[0]!, 5.4, G.stone, 0.12); T.apse(x, x.spots[0]!, 4); T.ways(x, 3); },
    dress: (x) => { T.portals(x); place(x, 2.8, D.candleAltar); T.fringe(x, 13, 1.4, (s, i, b) => { s.put(b > -0.1 && i % 4 ? 'pillar' : 'pillar_broken', 0, 0, 0, { scale: 1.1 }); if (i % 4 === 0) s.put('candles', 0.6, 1.2); }); place(x, 3, D.offerings, D.lastPrayer); },
  },
  {
    // Das Wasser fließt hinein, seit der erste Stein fiel. Voll wird er nicht.
    name: 'Der Bodenlose Schacht', core: 3.9,
    shape: (x) => { T.flood(x, G.shallow); T.bank(x, BACK, 3.4, G.moss); x.mid().paint(6.4, G.stone, 1.4); T.ways(x); T.chasm(x, 3.9, SOLID.void); },
    dress: (x) => { x.c.light(x.room.x, x.room.z, '#6a5cff', 16, 12, 1, 0.15); T.portals(x); place(x, 2.6, D.anchor, D.fallenColonnade, D.lastPrayer); T.fringe(x, 12, 1.5, (s, i, b) => { if (b > 0 && i % 2) { s.put('chain_pillar', 0, 0, 0, { scale: 1.1 }); s.put('vines', 1.1, 0.3); } else s.put(i % 3 ? 'pillar_broken' : 'skull_pile', 0, 0); }); },
  },
  {
    name: 'Thronsaal der Flut',
    shape: (x) => { T.flood(x, G.shallow); T.bank(x, x.spots[0]!, 4.4, G.stone, 0.1); T.ways(x, 3.2); const s = x.at(x.spots[0]!, x.room.r * 0.5); x.c.paint(sdBox(s.x, s.z, 1.9, x.room.r * 0.5, s.rot), s, x.room.r, G.tile, 0.6); },
    dress: (x) => { T.portals(x); place(x, 2.6, D.throne); T.fringe(x, 14, 1.5, (s, i, b) => { if (b > 0) { if (i % 3) s.put('statue', 0, 0, 0, { scale: 1.1 }); else if (!T.crowded(x.c, s.x, s.z, 2.8)) s.put('arch', 0, 0, T.turn(s), { scale: 1.1 }); } else s.put(i % 2 ? 'statue_broken' : 'rubble', 0, 0, 0, { scale: 0.9 }); if (i % 3 === 1) s.put('brazier', 1.5, 0.5); }, { keep: 0.72 }); place(x, 3, D.coralBed, D.fallenKing); },
  },
];

/** Säulen und Bruchstücke am Rand kleiner Kammern */
const ruinedRim = (x: Parameters<RoomModule['dress']>[0], n = 8) => T.fringe(x, n, 1.1, (s, i, b) => { s.put(b > 0 && i % 2 ? 'pillar' : i % 3 ? 'pillar_broken' : 'urn', 0, 0); if (i % 2) s.put('vines', 0.9, 0.4); }, { keep: 0.72 });

/** Joren sitzt auf einem angeschwemmten Balken, dem Betrachter zugewandt, damit man Gesicht und Schal sieht */
const joren = (s: Stage, lx: number, lz: number) => { const a = FRONT - s.rot; s.put('log', lx - exact.sin(a) * 0.26, lz - exact.cos(a) * 0.26, a, { scale: 0.7, variant: 0, collide: 0, onLane: true }); s.thing('npc', lx, lz, { rot: FRONT, radius: 0.5, data: { npc: 'joren' } }); };
/** Schauplätze der Kapitelschritte */
const extra: RoomModule[] = [
  {
    name: 'Das alte Schleusenwerk',
    shape: (x) => { T.flood(x, G.stone); T.bank(x, BACK, 3.4, G.moss, 0.15); T.pool(x, T.free(x, FRONT), x.room.r * 0.8, x.room.r * 0.5, 3.6, G.shallow); T.ways(x, 3.4); },
    dress: (x) => { place(x, 3, D.conduit, D.anchor, D.flotsam); T.fringe(x, 10, 1.2, (s, i, b) => { s.put(b > 0 && i % 2 ? 'chain_pillar' : i % 3 ? 'pillar_broken' : 'barrel', 0, 0); if (i % 3 === 1) s.put('vines', 1, 0.3); }, { keep: 0.75 }); },
  },
  {
    // Am Fuß der Treppe steht das Wasser. Hier sitzt Joren.
    name: 'Die große Treppe',
    shape: (x) => { T.flood(x, G.stone); T.bank(x, T.free(x, FRONT), x.room.r * 0.55, G.shallow, 0.1); T.ways(x, 3); },
    dress: (x) => { place(x, 3, (s) => { landmark(s, 'stairs', 0, 1.4, { scale: 1.5, ground: G.stone }); s.put('statue', -3.6, 0.2, 0.2, { scale: 1.1 }); s.put('statue_broken', 3.7, 0.3, -0.2, { scale: 1.1 }); s.put('candles', -2.2, 1.8); s.put('candles', 2.3, 1.7, 0, { light: false }); s.put('reeds', 4.6, 1.2); joren(s, 0.9, 3.4); }, D.offerings); T.fringe(x, 10, 1.2, (s, i, b) => { s.put(b > 0 && i % 3 ? 'pillar' : 'pillar_broken', 0, 0); if (i % 2) s.put('vines', 1, 0.3); }, { keep: 0.75 }); },
  },
];
const arena: RoomModule = {
  // Der Spiegel in der Mitte zeigt die Sonne, die über dem Heiligtum längst erloschen ist.
  name: 'Das Orakelbecken',
  shape: (x) => { T.flood(x, G.moss); T.bank(x, FRONT, 5, G.shallow, 0.25); T.corona(x, 5.6, 13, 8.2, G.tile); x.mid().paint(5.6, G.shallow, 0); T.ways(x); x.mid().paint(5.6, G.shallow, 0); },
  dress: (x) => {
    const { c, room: r } = x; T.portals(x);
    for (const [o, k, sc] of [[0.15, 'statue_giant', 1.35], [-0.72, 'arch', 1.6], [0.95, 'arch', 1.6], [-1.35, 'statue_giant', 1.05], [1.62, 'chain_pillar', 1.5]] as const) { const s = x.at(T.free(x, BACK + o, 0.3), r.r + 2.9), p = { x: s.x, z: s.z }; c.tint(sdCircle(p.x, p.z, 3.8), p, 6, SOLID.water, 0.8); s.put(k, 0, 0, T.turn(s, 0.6), { inSolid: true, scale: sc }); }
    T.fringe(x, 22, 1, (s, i, b) => { s.put(b > -0.1 && i % 4 ? 'pillar' : 'pillar_broken', 0, 0, 0, { scale: 1.1 }); if (i % 3 === 0) s.put('reeds', 1.2, 0.2); if (i % 3 === 1) s.put('coral', 1.5, 0, 0, { scale: 0.7 }); }, { gap: 0.3, keep: 0.78 });
    T.fringe(x, 9, 2.7, (s, i) => { if (i % 2) s.put('brazier', 0, 0); else { s.put('crystal_blue', 0, 0); s.put('candles', 0.9, 0.6, 0, { light: false }); } }, { gap: 0.35 }); T.drownedNave(x, T.free(x, BACK + 0.55, 0.4), 4);
  },
};
const PLACES = sanctumPlaces(arena);
/** Orte der freien Expeditionen: Der Umriss kommt mit dem gezogenen Ort, darum wird er erst hier aus dem Gelände geschnitten */
const CROWNS = [['statue', 1.7], ['chain_pillar', 1.6], ['obelisk', 1.4], ['statue_broken', 1.8], ['coral', 2.6], ['crystal_blue', 2.3], ['gearwork', 1.4], ['pillar', 1.7], ['giant_clam', 2]] as const, POOL = sanctumPool(arena), open = new WeakMap<RoomModule, RoomModule>();
const opened = (m: RoomModule): RoomModule => { let o = open.get(m); if (!o) open.set(m, (o = { ...m, shape(x) { const { look } = m as OwnRoom; lookIn(x.room, look); carveRoom(x.c, x.room, look); reserve(x); m.shape?.(x); lead(x.c, x.plan, x.room, look.floor === G.tile ? G.stone : G.tile, G.stone, look.floor === G.tile ? [G.tile, G.shallow] : [G.stone, G.moss, G.dirt, G.shallow]); } })); return o; };
export const sanctum: RegionGen = {
  extra, module: (p, r) => { const own = PLACES[p.layout]; if (own) return own.rooms[Object.keys(p.byKey).find((k) => p.byKey[k] === r)!]; const m = isWhole(p) ? cast(p, POOL).get(r) : undefined; return m && opened(m); },
  glow: ['#ffc070', '#4aa8ff'],
  route: 'straight', base: SOLID.water, ground: G.stone, gate: 'veil', fights, keys,
  land(c, p) {
    const own = PLACES[p.layout]; if (own) return settleIn(c, p, own);
    landmass(c, SOLID.cliff, 40, 0.7, 11);
    // Räume und Stege stehen frei im Wasser, Riffe halten Abstand
    for (const r of p.rooms) c.tint(sdCircle(r.x, r.z, r.r + 7), r, r.r + 9, SOLID.water, 1);
    for (const l of p.links) for (let i = 0; i < l.pts.length; i += 2) c.tint(sdCircle(l.pts[i]!.x, l.pts[i]!.z, 7), l.pts[i]!, 9, SOLID.water, 1);
    D.precinct(c); D.drownedCity(c, p);
  },
  room(c, r, x) { const own = lookOf(r); if (own) return carveRoom(c, r, own); if (isWhole(x.plan) && r.slot !== 'boss') return c.carve(sdCircle(r.x, r.z, 5), r, 7, G.stone, 0.4, r.id + 1); T.enclose(x); c.carve(T.outline(r), r, r.r * 1.2 + 3, G.shallow, r.slot === 'boss' ? 0.7 : 0.9, r.id + 1); },
  link(c, l) {
    const place = placeAt(c); if (place) return carveWay(c, l, place.way);
    const main = l.kind === 'main', out = l.pts.filter((p) => dist(p.x, p.z, l.a.x, l.a.z) > l.a.r - 0.5 && dist(p.x, p.z, l.b.x, l.b.z) > l.b.r - 0.5);
    c.carvePath(l.pts, l.width / 2 + 0.1, main ? G.stone : l.kind === 'side' ? G.moss : G.shallow, l.kind === 'secret' ? 0 : 0.3);
    const q = T.plaza(l); if (q) { c.carve(T.sdOct(q.x, q.z, q.r), q, q.r + 2, main ? G.stone : G.moss, 0.6); c.paint(sdCircle(q.x, q.z, q.r - 1.7), q, q.r + 1, main ? G.tile : G.stone, 0.8); }
    if (l.kind !== 'secret' && out.length > 1) c.paintPath(out, main ? 1.8 : 1.3, main ? G.tile : G.stone, 0.6);
  },
  start: {
    name: 'Stufen des Ersten Regens',
    shape: (x) => { T.flood(x, G.shallow); T.bank(x, x.exits[0]! + Math.PI, 3.4, G.moss, 0.25); T.ways(x, 3.6); },
    dress: (x) => { const e = x.exits[0]!, r = x.room.r; T.portals(x); place(x, 2, (s) => { landmark(s, 'statue', 0, 0.9, { scale: 1.5, ground: G.shallow }); s.put('candles', -1.5, 0.6); s.put('coral', 1.8, -0.2, 0, { scale: 0.9 }); s.put('vines', 1, 1); }, D.vault); for (const k of [-1, 1]) x.at(e + k * 0.62, r - 1.8).put('lantern', 0, 0); T.fringe(x, 8, 1, (s, i, b) => { s.put(b > 0 ? 'pillar' : 'pillar_broken', 0, 0); s.put('reeds', 1.1, 0.2); if (i % 2) s.put('urn', -1.1, 0.3); }, { gap: 0.75 }); },
  },
  camp: { name: 'Trockene Sakristei', shape: (x) => { T.flood(x, G.stone); T.bank(x, FRONT, 2.6, G.moss, 0.4); T.ways(x, 3); }, dress: (x) => { place(x, 2.4, D.baptistery, D.offerings); T.fringe(x, 8, 1.1, (s, i, b) => { if (b > 0) s.put(i % 2 ? 'banner_torn' : 'pillar', 0, 0); else s.put(i % 2 ? 'crate' : 'urn', 0, 0); }); } },
  secret: { name: 'Kammer unter den Wellen', shape: (x) => { T.flood(x, G.shallow); T.bank(x, BACK, 2.4, G.moss, 0.1); }, dress: (x) => { place(x, 1.5, (s) => { s.put('statue', 0, 0, 0, { scale: 1.1 }); s.put('vines', 1, 0.5); }); T.fringe(x, 9, 0.9, (s, i) => { s.put(i % 3 ? 'coral' : 'crystal_blue', 0, 0, 0, { scale: s.rng.range(0.6, 1) }); s.put('reeds', 1.1, 0.2); }); x.at(BACK + 0.8, 2.6).litter(['candles'], 3, 1, 0, 0, { light: false }); } },
  boss: arena,
  sides: {
    treasure: [
      { name: 'Opferkammer der Taucher', shape: (x) => { T.flood(x, G.shallow); T.bank(x, BACK, 3, G.stone, 0.15); T.ways(x, 2.6); }, dress: (x) => { place(x, 2.2, D.offerings, D.coralBed); ruinedRim(x, 7); } },
      { name: 'Schatzhaus der Novizen', shape: (x) => { T.flood(x, G.stone); T.bank(x, T.free(x, FRONT), 3.2, G.shallow, 0.1); T.ways(x, 2.6); }, dress: (x) => { place(x, 2.4, D.drownedShelves, D.offerings); ruinedRim(x, 8); } },
    ],
    shrine: [{ name: 'Nische der Meereslampe', shape: (x) => { T.flood(x, G.shallow); T.bank(x, BACK, 2.6, G.moss, 0.1); T.ways(x, 2.6); }, dress: (x) => { place(x, 2.4, D.baptistery); T.fringe(x, 8, 1.1, (s, i, b) => { s.put(b > 0 && i % 2 ? 'pillar' : i % 3 ? 'coral' : 'crystal_blue', 0, 0, 0, { scale: 0.9 }); }, { keep: 0.75 }); } }],
    event: [
      { name: 'Überfluteter Kreuzgang', shape: (x) => { T.flood(x, G.shallow); T.bank(x, BACK + 0.6, 3, G.moss, 0.1); T.ways(x, 2.8); }, dress: (x) => { place(x, 2.4, D.vault, D.reedBank); ruinedRim(x, 9); } },
      { name: 'Kammer des Nachhalls', shape: (x) => { T.flood(x, G.stone); T.bank(x, T.free(x, FRONT), 3, G.shallow, 0.15); T.ways(x, 2.6); }, dress: (x) => { place(x, 2.6, D.vault); T.fringe(x, 8, 1.2, (s, i, b) => { s.put(b > 0 && i % 2 ? 'chain_pillar' : 'rune_stone', 0, 0); if (i % 2) s.put('vines', 0.9, 0.3); }, { keep: 0.75 }); } },
    ],
    merchant: [{ name: 'Anleger der Trockenfüßigen', shape: (x) => { T.flood(x, G.shallow); T.bank(x, BACK, 5.4, G.wood, 0.05); T.ways(x, 2.8); }, dress: (x) => { place(x, 2.8, D.ferry, D.flotsam); T.fringe(x, 7, 0.9, (s, i) => s.put(i % 3 ? 'barrel' : 'lantern', 0, 0), { keep: 0.7 }); } }],
    puzzle: [{ name: 'Saal der Gezeitenrunen', shape: (x) => { T.flood(x, G.shallow); T.bank(x, BACK, 2.4, G.moss, 0.15); T.ways(x); x.mid().paint(4.9, G.stone, 0.8); }, dress: (x) => { T.fringe(x, 8, 1.1, (s, i, b) => { s.put(b > 0 && i % 2 ? 'pillar' : 'rune_stone', 0, 0); if (i % 2) s.put('reeds', 1, 0.3); }, { keep: 0.75 }); place(x, 2.2, D.reedBank); } }],
  },
  wayside(s, l, i, side, half) {
    const place = placeAt(s.c); if (place) return place.way.edge?.(s, l, i, side, halfOf(l, place.way));
    const { c } = s, q = T.plaza(l), inWater = { inSolid: true }; if (q && dist(s.x, s.z, q.x, q.z) < q.r + 2.6) return;
    if (l.kind === 'secret') { if (side > 0) s.put('coral', half + 0.9, 0, 0, { ...inWater, scale: 0.8 }); return; }
    // Geländer nur dort, wo wirklich Wasser neben dem Steg liegt; streckenweise ist es fortgespült
    for (const z of [-1.55, 1.55]) { const e = s.w(side * (half + 1.3), z), solid = c.inside(e.x, e.z) && !c.open(e.x, e.z); if (solid && !T.crowded(c, e.x, e.z, 0.4) && c.noise(e.x, e.z, 9, 33) < 0.56) s.put('bridge_rail', side * (half - 0.1), z, 1.57, inWater); }
    // Hohes steht auf der hinteren Seite des Stegs, vorn bleibt der Blick frei
    const back = side === T.rear(s), k = i % 4;
    if (back) { if (i % 3 === 0) s.put('lantern', side * (half - 0.35), 0, -side * 1.57, { light: i % 2 ? '#4aa8ff' : undefined }); else if (i % 3 === 1) s.put(c.rng.chance(0.6) ? 'chain_pillar' : 'statue', side * (half + 1.5), 0, -side * 1.57, inWater); else if (c.rng.chance(0.35)) s.put('vines', side * (half - 0.4), 0.6); }
    else if (k === 1) s.put(c.rng.chance(0.5) ? 'pillar_broken' : 'rubble', side * (half + 1.4), 0, 0, inWater); else if (i % 12 === 3) s.put('candles', side * (half - 0.45), 0);
  },
  finish(c, p) {
    const place = placeAt(c);
    if (place) { // gezeichnete Abschnitte: Wahrzeichen, dann etwas Bewuchs am Rand
      place.end?.(c, p); thaw(c); lowFront(c); const k = place.green ?? 0.3; if (!k) return; const middle = (x: number, z: number) => p.rooms.some((r) => hypot(x - r.x, z - r.z) < r.r * 0.6);
      scatter(c, 2.6, k, 7, 23, ['reeds'], (g, x, z) => g === G.shallow && !middle(x, z), [0.7, 1.2]); scatter(c, 2.6, k, 6, 24, ['vines', 'reeds', 'fern'], (g, x, z) => g === G.moss && !middle(x, z), [0.7, 1.2]); return;
    }
    // Die Mitte der Räume bleibt ein ruhiger Spiegel, Tang und Moos sammeln sich am Rand
    p.links.forEach((l, i) => { const q = T.plaza(l); if (q) D.PLAZAS[(i + c.rng.int(0, 1)) % D.PLAZAS.length]!(new Stage(c, c.rng, q.x, q.z, q.rot), q.r); });
    if (isWhole(p)) { thaw(c); tidy(c); lamps(c, p, 'lantern'); crown(c, p, CROWNS); } else focus(c, p, G.moss, () => ({ kind: 'statue', size: 0.8, scale: 1.5 })); lowFront(c);
    const calm = (x: number, z: number) => p.rooms.some((r) => hypot(x - r.x, z - r.z) < r.r * (r === p.boss ? 0.82 : 0.6));
    if (p.rooms.some(isFree)) mossy(c, 0.57); else for (let i = 0; i < c.ground.length; i++) if (!c.solid[i] && !c.lane[i] && c.ground[i] === G.stone && c.noise(i % c.w, (i / c.w) | 0, 8, 21) > 0.68 && !calm(i % c.w, (i / c.w) | 0)) c.ground[i] = G.moss;
    scatter(c, 2.6, 0.37, 7, 23, ['reeds'], (g, x, z) => g === G.shallow && !calm(x, z), [0.7, 1.2]); scatter(c, 2.6, 0.42, 6, 24, ['vines', 'reeds', 'fern'], (g, x, z) => g === G.moss && !calm(x, z), [0.7, 1.2]);
    // Leben an den Riffen: Korallen im Wasser vor dem Fels, Schilf an überwucherten Kanten
    for (let z = 5; z < c.h - 5; z += 3) for (let x = 5; x < c.w - 5; x += 3) {
      const px = x + c.rng.range(0, 3), pz = z + c.rng.range(0, 3), i = c.idx(px, pz); if (!c.solid[i] || c.fill[i] !== SOLID.water) continue;
      let reef = false, shore = false; for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]] as const) { const j = c.idx(px + dx, pz + dz); if (!c.solid[j]) shore = true; else if (c.fill[j] === SOLID.cliff) reef = true; }
      if (reef && c.rng.chance(0.2)) c.prop(c.rng.pick(['coral', 'coral', 'rock_large']), px, pz, { inSolid: true, collide: 0, scale: c.rng.range(0.9, 1.6) });
      else if (shore && c.noise(px, pz, 9, 25) > 0.6) c.prop('reeds', px, pz, { inSolid: true, scale: c.rng.range(0.9, 1.3) });
    }
  },
};
