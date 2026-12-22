/** Die Verlorenen Wälder: gewachsene Lichtungen am Totenbach, vergessene Höfe und Grabhügel, alles auf dem Weg zum Hirsch. */
import { TAU } from '../../../../core/math';
import { GROUND, SOLID, sdBox, sdCircle, sdEllipse, type MapCanvas, type Pt } from '../canvas';
import type { GenLink, Plan } from '../plan';
import * as S from '../scenes';
import { Stage } from '../stage';
import { bestAxis, edge, gateway, landmark, landmass, lining, place, scatter } from './shared';
import type { RegionGen, RoomModule } from './types';
import * as W from './woods_scenes';

const G = GROUND;
/** Was `land` und `link` festlegen und spätere Schritte brauchen */
interface Memo { plan: Plan; water: Uint8Array; track: Map<GenLink, W.Track>; glade: Map<GenLink, Pt & { ang: number }>; dressed: Set<GenLink>; first: number }
const memo = new WeakMap<MapCanvas, Memo>();

const fights: RoomModule[] = [
  {
    name: 'Lichtung der Hügelgräber',
    shape: (x) => { for (const a of x.spots.slice(0, 3)) W.barrow(x, a); x.mid().paint(4.6, G.moss, 1.4); },
    dress: (x) => { for (const a of x.spots.slice(0, 3)) W.barrowMouth(x.at(a, x.room.r - 3.2)); if (x.spots[3] !== undefined) S.graves(x.at(x.spots[3], x.room.r - 4)); lining(x, 9, 1.3, (s, i) => s.put(i % 2 ? 'gravestone' : 'tree_dead', 0, 0)); },
  },
  {
    name: 'Der Nebelweiher', core: 4.2,
    shape: (x) => { const a = x.rng.range(0, 3); x.c.paint(sdEllipse(x.room.x, x.room.z, 6.2, 5.2, a), x.room, 9, G.shallow, 0.8); x.c.block(sdEllipse(x.room.x, x.room.z, 4.4, 3.5, a), x.room, 7, SOLID.water, 0.6); },
    dress: (x) => { const m = x.mid(x.rng.range(0, 6)); m.put('tree_twisted', 0, 0, 0, { inSolid: true, scale: 1.8 }); m.ring('roots', 5, 1.6, { inSolid: true }); m.put('cart', 2.4, -0.8, 0.9, { inSolid: true, collide: 0, scale: 0.8 }); m.ring('reeds', 11, 5, { collide: 0, inSolid: true }); m.ring('mushroom_glow', 4, 6.2); place(x, 2.6, W.shelter, S.hunterBlind, S.rocks); },
  },
  {
    // Drei Höfe um einen Anger; der Karrenweg führt noch hindurch.
    name: 'Verfallener Weiler', shape: (x) => x.mid().paint(5, G.dirt, 1.4),
    dress: (x) => { place(x, 3.6, W.homestead, W.homestead, S.well, S.wreck); lining(x, 8, 1.2, (s, i) => s.put(i % 3 ? 'fence' : 'tree_dead', 0, 0)); },
  },
  { name: 'Holzfällerschlag', shape: (x) => x.mid().paint(4, G.dirt, 1.6), dress: (x) => { place(x, 3.8, W.timberYard, W.stumps, W.shelter, W.stumps); lining(x, 8, 1.2, (s) => s.put('stump', 0, 0, 0, { scale: 0.8 })); } },
  {
    name: 'Der Steinkreis', core: 2.2,
    shape: (x) => { x.c.paint(W.sdRing(x.room, x.room.r - 3.4, 0.9), x.room, x.room.r, G.moss, 0.3); x.mid().paint(3.6, G.stone, 0.5); for (let i = 0; i < 4; i++) { const s = x.at(x.exits[0]! + (i * TAU) / 4, 5.6); x.c.paint(sdBox(s.x, s.z, 0.6, 2.4, s.rot), s, 4, G.stone); } },
    dress: (x) => { x.mid(x.rng.range(0, 6)).put('monolith', 0, 0, 0, { scale: 1.3 }); x.mid().ring('candles', 5, 3); x.rim(12, x.room.r - 3.4, (s, i) => { if (i % 2) s.put('rune_stone', 0, 0, 0, { scale: 1.3 }); else s.put('obelisk', 0, 0, 0, { scale: 0.8 }); }, 0.36); lining(x, 7, 1.2, (s, i) => s.put(i % 2 ? 'rock' : 'tree_pine', 0, 0)); },
  },
  {
    name: 'Wurzelmulde', shape: (x) => { if (x.spots[1] !== undefined) W.pool(x, x.spots[1], 2.6); },
    dress: (x) => { place(x, 3, W.elderTree); x.spot(); place(x, 2.6, W.fallenGiant, S.deadfall); const p = x.at(x.spots[1] ?? 0, x.room.r - 3.6); p.ring('reeds', 5, 2.6, { from: -1.8, to: 1.8 }); x.mid().litter(['roots', 'fern'], 8, 8); },
  },
  {
    // Zwei Schanzen stehen sich gegenüber, dazwischen der Hügel, den niemand gewann.
    name: 'Schlachtfeld der Namenlosen', core: 1.7, shape: (x) => x.mid().paint(6, G.dirt, 2.2),
    dress: (x) => { const m = x.mid(x.rng.range(0, 6)); for (let i = 0; i < 3; i++) m.put('weapon_rack', Math.sin(i * 2.09) * 0.95, Math.cos(i * 2.09) * 0.95, i * 2.09); m.put('banner_torn', 0, 0); m.ring('skull_pile', 4, 2.3); place(x, 3.4, W.palisade, W.palisade, S.wreck, S.battlefield); m.litter(['bones'], 8, 8); },
  },
  {
    // Der Weiher treibt das Rad schon lange nicht mehr.
    name: 'Mühle am Totenbach', shape: (x) => { W.pool(x, x.spots[0]! + 0.75, 3); x.mid().paint(4, G.dirt, 1.6); },
    dress: (x) => { place(x, 3.4, W.mill); x.at(x.spots[0]! + 0.75, x.room.r - 3.8).ring('reeds', 7, 2.4, { from: -1.8, to: 1.8 }); place(x, 3.2, S.wreck, S.garrison); lining(x, 7, 1.2, (s, i) => s.put(i % 2 ? 'fence' : 'tree_pine', 0, 0)); },
  },
  {
    // Vom Kirchenschiff stehen nur noch die Pfeiler; der Wald ist die Gemeinde.
    name: 'Kirche ohne Dach',
    shape: (x) => { const s = x.mid(W.axis(x)); x.c.paint(sdBox(s.x, s.z, 5.4, x.room.r - 1.4, s.rot), s, x.room.r + 6, G.stone, 0.7); x.c.paint(sdBox(s.x, s.z, 1.3, x.room.r - 1.4, s.rot), s, x.room.r + 4, G.tile, 0.4); },
    dress: (x) => { const s = x.mid(W.axis(x)); for (const k of [-1, 1]) { for (let i = -2; i <= 2; i++) s.put(x.rng.chance(0.5) ? 'pillar' : 'pillar_broken', k * 5.2, i * 3.4); for (const i of [-1.5, -0.5, 0.5, 1.5]) s.put('wall_ruin', k * 7.8, i * 3.4, 1.57); s.put('vines', k * 5.8, 1.7); s.put('vines', k * 5.8, -5.1); } const h = x.at(W.axis(x) + Math.PI, x.room.r - 2.2); landmark(h, 'altar', 0, 0.9, { ground: G.tile, scale: 1.2 }); for (const k of [-1, 1]) { h.put('candles', k * 1.6, 0.4); h.put('statue', k * 3, -0.2); } place(x, 2.8, S.graves, W.mossChapel); },
  },
  {
    name: 'Opferhügel des Hirsches', core: 1.6,
    shape: (x) => { x.mid().paint(6.4, G.moss, 1.2); x.c.paint(W.sdRing(x.room, 4.4, 0.6), x.room, 6, G.path, 0.2); },
    dress: (x) => { const m = x.mid(x.exits[0]!); m.put('altar', 0, 0, 0, { scale: 1.3 }); m.ring('skull_pile', 5, 2.2); place(x, 2.6, W.antlerShrine, W.antlerShrine, S.ritual); lining(x, 9, 1.3, (s, i) => { if (i % 3) s.put('tree_dead', 0, 0, 0, { scale: 1.2 }); else s.put('banner_torn', 0, 0); }); },
  },
];
const keys: RoomModule[] = [
  {
    name: 'Hain der Erhängten', core: 2.8, shape: (x) => x.mid().paint(5.6, G.corrupted, 1.6),
    dress: (x) => { const m = x.mid(x.rng.range(0, 6)); m.put('tree_giant', 0, 0, 0, { scale: 1.25 }); m.ring('roots', 8, 3.8, { collide: 0 }); m.c.light(m.x, m.z, '#b06bff', 16, 12, 2.4, 0.12); x.rim(8, 6.7, (s, i) => { if (i % 2) s.put('cage', 0, 0, 0.3); else s.put('chain_pillar', 0, 0, 0, { scale: 0.8 }); }, 0.34); place(x, 3.2, S.ritual, S.graves, S.crypt); lining(x, 9, 1.3, (s) => s.put('tree_twisted', 0, 0)); },
  },
  {
    // Eine Dornenhecke, die nur dort nachgibt, wo Blut geflossen ist.
    name: 'Altar der Dornen', core: 1.6, shape: (x) => { x.mid().paint(5, G.moss, 1); x.mid().paint(2.8, G.corrupted, 0.8); W.hedge(x, 7.8, 0.7, x.exits, 0.29); },
    dress: (x) => { const m = x.mid(x.exits[0]!); m.put('altar', 0, 0, 0, { scale: 1.3 }); m.ring('candles', 7, 2.5); m.c.light(m.x, m.z, '#c04bff', 16, 11, 2, 0.15); x.scenes(x.room.r - 2.6, S.cages, W.antlerShrine, S.crypt); x.rim(12, x.room.r - 1.1, (s, i) => s.put(i % 2 ? 'tree_twisted' : 'roots', 0, 0)); },
  },
  {
    name: 'Das Schweigende Dorf', core: 1.4, shape: (x) => { x.mid().paint(6.4, G.dirt, 1.6); x.mid().paint(3.8, G.stone, 0.6); },
    dress: (x) => { x.mid().put('well', 0, 0); x.rim(8, 5.6, (s, i) => { if (i % 2) s.put('lantern', 0, 0); else s.put('fence', 0, 0); }); place(x, 3.4, W.homestead, W.homestead, W.homestead, S.graves, S.wreck); lining(x, 7, 1.2, (s) => s.put('tree_dead', 0, 0)); },
  },
  {
    // Das letzte Feuer der Grenzwacht. Oben brennt etwas, das kein Feuer ist.
    name: 'Der Rabenturm', core: 3.3, shape: (x) => { x.mid().paint(5.6, G.stone, 0.8); x.c.paint(W.sdRing(x.room, 9, 0.8), x.room, 12, G.dirt, 0.6); },
    dress: (x) => { const m = x.mid(x.exits[0]!); m.put('tower_ruin', 0, 0); m.c.light(m.x, m.z, '#b06bff', 20, 14, 5, 0.2); for (let i = 0; i < 4; i++) m.put('banner_torn', Math.sin(i * 1.571 + 0.785) * 3.2, Math.cos(i * 1.571 + 0.785) * 3.2, i * 1.571); place(x, 3.2, S.garrison, W.palisade, S.cages); lining(x, 12, 1.2, (s, i) => s.put(i % 4 ? 'fence' : 'tree_dead', 0, 0)); },
  },
];

export const woods: RegionGen = {
  glow: ['#ffb35c', '#44e6cf'],
  route: 'organic', base: SOLID.forest, ground: G.grass, gate: 'thorns', fights, keys,
  land(c, p) { landmass(c, SOLID.cliff, 38, 0.72, 11); landmass(c, SOLID.water, 30, 0.82, 12); W.deepWood(c, p); memo.set(c, { plan: p, water: W.brook(c, p), track: new Map(), glade: new Map(), dressed: new Set(), first: c.rng.int(0, 5) }); },
  room(c, r) {
    if (r.slot === 'boss') { c.carve(sdCircle(r.x, r.z, r.r), r, r.r + 3, G.grass, 1.2, r.id + 1); return; }
    const rot = c.rng.range(0, 3), k = c.rng.range(0.9, 1);
    c.carve(sdEllipse(r.x, r.z, r.r * 1.06, r.r * k, rot), r, r.r + 5, G.grass, r.r > 9 ? 2.6 : 1.4, r.id + 1);
    // Ausbuchtung: lässt Lichtungen gewachsen statt gestanzt wirken
    if (r.slot === 'fight' || r.slot === 'key') { const a = c.rng.range(0, 6.28), p = { x: r.x + Math.sin(a) * r.r * 0.65, z: r.z + Math.cos(a) * r.r * 0.65 }; c.carve(sdCircle(p.x, p.z, r.r * 0.52), p, r.r, G.grass, 1.6, r.id + 1); }
  },
  link(c, l) {
    const m = memo.get(c)!, { plan: p } = m, main = l.kind === 'main', track: W.Track = l.kind === 'secret' ? 'moss' : c.rng.pick(main ? ['cart', 'cart', 'procession', 'hollow'] : ['moss', 'moss', 'hollow', 'procession']); m.track.set(l, track);
    const g = l.kind === 'secret' ? null : W.gladeSpot(p, l, 1) ?? W.gladeSpot(p, l, -1);
    if (track === 'hollow') for (const q of l.trail) c.tint(sdCircle(q.x, q.z, l.width / 2 + 4), q, l.width / 2 + 6, SOLID.cliff, 1.4);
    c.carvePath(l.pts, l.width / 2 + 0.7, G.grass, 1.5);
    if (g) { m.glade.set(l, g); c.carve(sdCircle(g.x, g.z, 3.7), g, 6, G.grass, 1); }
    c.paintPath(l.trail, main ? 1.7 : l.kind === 'side' ? 1 : 0.4, track === 'moss' ? (main ? G.path : G.moss) : track === 'procession' ? G.stone : main ? G.path : G.dirt, 1);
    if (l === p.links[p.links.length - 1]) { W.necks(c, p); W.crossings(c, p, m.water); }
  },
  start: {
    name: 'Der Vergessene Wegschrein', shape: (x) => { x.mid().paint(5, G.moss, 1); const s = x.at(x.exits[0]! + Math.PI, 4.4); x.c.paint(sdBox(s.x, s.z, 1.1, 4.4, s.rot), s, 7, G.stone, 0.4); },
    dress: (x) => {
      const e = x.exits[0]!, r = x.room.r; gateway(x.at(e, r - 0.5));
      const h = x.at(e + Math.PI, r - 1.9); landmark(h, 'statue_broken', 0, 0.8, { ground: G.stone, scale: 1.3 }); for (const k of [-1, 1]) { h.put('candles', k * 1.6, 0.6); h.put('pillar_broken', k * 2.6, -0.2); h.put('urn', k * 1.7, -0.6); }
      for (const k of [-1, 1]) { x.at(e + k * 0.62, r - 2).put('lantern', 0, 0); x.at(e + k * 1.25, r - 1.8).put('gravestone', 0, 0); } landmark(x.at(e - 1.75, r - 1.6), 'cart', 0, 1.1, { rot: 1.2, ground: G.dirt }); x.at(e + 1.8, r - 2).put('log', 0, 0, 1.4);
    },
  },
  camp: { name: 'Lager der Heimkehrer', shape: (x) => x.mid().paint(4.6, G.dirt, 1.2), dress: (x) => { place(x, 2.6, W.shelter, S.well, W.shelter); lining(x, 9, 1.1, (s, i) => s.put(i % 3 ? 'tree_pine' : 'lantern', 0, 0)); } },
  secret: { name: 'Hohler Hain', shape: (x) => { x.mid().paint(4, G.moss, 1); x.mid().paint(1.6, G.shallow, 0.4); }, dress: (x) => { x.mid().ring('mushroom_glow', 6, x.room.r - 1.4); place(x, 0.8, (s) => { landmark(s, 'tree_giant', -1.4, 2, { ground: G.moss }); s.put('candles', -1.2, 1.4); s.put('candles', 1.2, 1.4); }); x.mid().ring('roots', 5, 3.4); } },
  boss: {
    name: 'Die Geweihlichtung', shape: (x) => { x.mid().paint(11.5, G.moss, 2.4); W.antlers(x, bestAxis(x, [[6, 16, 1], [-6, 16, 1]], true)); x.mid().paint(3.2, G.corrupted, 0.8); },
    dress: (x) => {
      const r = x.room.r;
      x.rim(10, r - 1.2, (s, i) => { if (i % 2) { landmark(s, 'giant_ribs', -0.4, 1, { scale: 1.7, ground: G.moss }); s.put('skull_pile', 0, 1.9); } else { landmark(s, 'tree_giant', -1.6, 2, { ground: G.moss }); s.put('roots', -1.8, 1); s.put('roots', 1.8, 1); } s.put('mushroom_glow', i % 2 ? 1.8 : 0, 1.5); }, 0.45);
      x.rim(26, r - 0.9, (s, i) => s.put(i % 3 === 0 ? 'tree_dead' : i % 3 === 1 ? 'tree_twisted' : 'roots', 0, 0), 0.3); x.rim(10, r - 3, (s, i) => s.put(i % 2 ? 'bones' : 'candles', 0, 0), 0.35); place(x, 2.6, (s) => { s.put('altar', 0, 0); s.put('rune_stone', -1.8, 0.2); s.put('rune_stone', 1.8, 0.2); });
    },
  },
  sides: {
    treasure: [{ name: 'Versteck des Wilderers', dress: (x) => place(x, 2.8, S.hunterBlind, W.shelter) }, { name: 'Umgestürzter Riese', dress: (x) => { place(x, 2.4, W.fallenGiant, S.deadfall); lining(x, 5, 1.2, (s) => s.put('tree_twisted', 0, 0)); } }],
    shrine: [{ name: 'Mooskapelle', dress: (x) => { place(x, 2.4, W.mossChapel); lining(x, 7, 1.3, (s, i) => s.put(i % 2 ? 'pillar_broken' : 'pillar', 0, 0)); } }],
    event: [
      { name: 'Einsame Lichtung', shape: (x) => { if (x.spots[1] !== undefined) W.pool(x, x.spots[1], 3, -0.5); }, dress: (x) => { x.spot(); place(x, 2.6, S.deadfall); lining(x, 7, 1.2, (s, i) => s.put(i % 2 ? 'tree_dead' : 'rock', 0, 0)); } },
      { name: 'Altes Jagdlager', dress: (x) => { place(x, 2.6, W.shelter, S.hunterBlind); lining(x, 6, 1.1, (s) => s.put('tree_pine', 0, 0)); } },
      { name: 'Der Hexenring', shape: (x) => { x.mid().paint(5.4, G.moss, 0.8); x.c.paint(W.sdRing(x.room, 4.6, 0.5), x.room, 6, G.corrupted, 0.2); }, dress: (x) => { x.rim(9, 4.6, (s, i) => s.put('mushroom_glow', 0, 0, 0, { light: i % 3 ? false : undefined }), 0.3); lining(x, 8, 1.2, (s, i) => s.put(i % 2 ? 'tree_twisted' : 'roots', 0, 0)); } },
    ],
    merchant: [{ name: 'Rastplatz am Karrenweg', shape: (x) => x.mid().paint(4, G.dirt, 1.2), dress: (x) => { place(x, 2.8, S.wreck, S.hunterBlind); lining(x, 7, 1.1, (s, i) => s.put(i % 3 ? 'fence' : 'lantern', 0, 0)); } }],
    puzzle: [{ name: 'Runenlichtung', shape: (x) => { x.mid().paint(5, G.moss, 0.8); x.c.paint(W.sdRing(x.room, 3.6, 0.5), x.room, 5, G.stone, 0); }, dress: (x) => { x.rim(9, x.room.r - 1.5, (s, i) => s.put(i % 2 ? 'rune_stone' : 'rock', 0, 0)); place(x, 2.4, S.deadfall); } }],
  },
  wayside(s, l, i, side, half) {
    const m = memo.get(s.c)!, g = m.glade.get(l); if (g && !m.dressed.has(l)) { m.dressed.add(l); W.GLADES[(m.first + m.dressed.size) % W.GLADES.length]!(new Stage(s.c, s.rng, g.x, g.z, g.ang)); }
    if (m.water[s.c.idx(s.x, s.z)]) return;
    const main = l.kind === 'main', x = side * (half - 0.2);
    switch (m.track.get(l)) {
      case 'cart': if (i % 3 === 0 && side > 0) s.put('lantern', half - 0.3, 0, -1.57); else if (i % 2) for (const z of [-1.4, 0, 1.4]) s.put('fence', side * (half + 0.1), z, 1.57); break;
      case 'procession': if (i % 2 === 0) { s.put('gravestone', x, 0, -side * 1.57); s.put('candles', side * (half - 0.4), 0.9, 0, { light: side > 0 ? undefined : false }); } else s.put(i % 4 === 1 ? 'rune_stone' : 'statue_broken', side * (half + 0.2), 0, -side * 1.57, { scale: 0.8 }); break;
      case 'hollow': s.put(i % 3 === 1 ? 'rock_large' : 'rock', side * (half + 0.4), 0, 0, { scale: i % 3 === 1 ? 0.7 : 1 }); if (i % 3 === 0 && side > 0 && main) s.put('torch', half - 0.3, 0.8, -1.57); s.put('roots', side * half, -1.2); break;
      default: if ((i + (side > 0 ? 1 : 0)) % 2) s.put('mushroom_glow', side * (half - 0.4), 0, 0, { light: side > 0 ? undefined : false }); else if (l.kind !== 'secret') s.put(i % 3 ? 'log' : 'stump', side * (half + 0.2), 0, s.rng.range(-0.4, 0.4));
    }
  },
  finish(c) {
    c.speckle(G.grass, G.moss, 9, 0.62, 21); c.speckle(G.grass, G.dirt, 6, 0.8, 22);
    edge(c, 3, 0.4, ['tree_pine', 'tree_dead', 'tree_pine', 'tree_twisted', 'bush'], { fill: [SOLID.forest], scale: [0.85, 1.3] }); edge(c, 3, 0.35, ['rock', 'rock_large', 'rock'], { fill: [SOLID.cliff] }); edge(c, 2.4, 0.5, ['reeds'], { fill: [SOLID.water] });
    scatter(c, 2.4, 0.42, 8, 23, ['fern', 'fern', 'bush', 'fern'], (g) => g === G.grass || g === G.moss); scatter(c, 6, 0.26, 14, 24, ['mushroom_glow'], (g) => g === G.moss, [0.6, 1]);
  },
};
