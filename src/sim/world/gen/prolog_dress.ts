/** Ausstattung der alten Straße: Jeder Ort erzählt, was hier geschah. Bühnen blicken zur Kamera: lokal `x` = rechts im Bild, `z` = nach vorn. */
import { GROUND as G, SOLID, sdCircle, sdEllipse, type MapCanvas, type Pt } from './canvas';
import { PLACES, ROAD, SIDE, at, placeId, type PlaceId } from './prolog_sites';
import { edge, lowFront, scatter } from './regions/shared';
import { dim, lowNear } from './regions/woods_scenes2';
import { Stage } from './stage';

const Q = Math.PI / 4, low = { inSolid: true, collide: 0 };
type Put = (u: number, v: number, rot?: number) => Stage;
export function dress(c: MapCanvas) {
  const on = (id: PlaceId): Put => (u, v, rot = 0) => { const p = at(u, v); return new Stage(c, c.rng, p.x, p.z, Q + rot, placeId(id)); };
  paving(c); road(on('road')); cart(on('cart')); gorge(on('gorge')); hollow(c, on('hollow')); bridge(on('bridge')); inn(c, on('inn')); yard(c, on('yard')); shrine(c, on('shrine')); windfall(on('windfall')); crossing(on('cross')); block(c, on('block')); cache(c, on('cache'));
}
/** Das alte Pflaster ist noch da, aber die Ränder gehören schon dem Wald. */
function paving(c: MapCanvas) {
  const line = (pts: [number, number][]): Pt[] => pts.map(([u, v]) => at(u, v));
  for (const r of ROAD) if (r.ground === undefined) { c.paintPath(line(r.pts), r.half - 0.5, G.dirt, 1.1); c.paintPath(line(r.pts), Math.min(1.7, r.half - 0.9), G.stone, 1.2); } for (const p of SIDE) c.paintPath(line(p), 1.1, G.dirt, 0.8);
}
function road(p: Put) {
  const m = p(12, 7.4, -0.3); m.put('gravestone', 0, 0, 0.1, { scale: 1.2 }); m.put('fern', -0.9, 0.5); m.put('candles', 0.8, 0.4, 0, { light: '#ffb35c' });
  for (const [u, v, r] of [[5, -5, 1.5], [8.4, -4.6, 1.45], [-3.4, 4.8, 1.6], [0, 5, 1.55]] as const) p(u, v).put('fence', 0, 0, r); p(10.6, -4.1).put('lantern', 0, 0); p(17, -0.6).put('log', 0, 0, 0.5, { variant: 0 }); p(18.4, 8.6).put('banner_torn', 0, 0, -0.2); p(16.6, 0.8).put('bones', 0, 0);
}
function cart(p: Put) {
  // Engstelle: links der Karren, rechts Fels, dazwischen die Kisten
  const n = p(28.2, 0.3); n.put('cart', -1, 0, 1.25, { variant: 1, onLane: true, inSolid: true, tall: true }); n.put('rock', 6.5, 0.2, 0, { onLane: true, inSolid: true, scale: 1.1 }); n.put('barrel', -1.5, 1.6, 0.4); n.put('bones', 1.2, 2.4); n.put('rubble', 6, -1.4, 0, { inSolid: true });
  p(31.8, 7.6).put('lantern', 0, 0, -0.4); // das Licht hinter dem Karren
  const d = p(37, -3.4); d.paint(2.4, G.moss, 0.8); d.put('reeds', -1, 0.4); d.put('reeds', 0.6, -0.8); d.put('roots', -1.6, -0.8); const w = p(43, 9.6, -0.5); w.put('crate', 0, 0, 0.3); w.put('crate', 1.1, -0.3, 0.9); w.put('barrel', -1, -0.2); w.put('bones', 0.3, 1.3); p(41, -3.6).put('tree_dead', 0, 0, 0.4);
}
function gorge(p: Put) {
  for (const [u, v, k] of [[49.5, -8.6, 0.9], [52, 1.8, 0.8], [58, -12.2, 1.1], [62, 0.8, 0.8], [64.4, -7.4, 0.75]] as const) p(u, v).put('rock_large', 0, 0, v, { scale: k, inSolid: true });
  const s = p(62, -9.6, 0.4); s.put('banner_torn', -0.4, -0.4); s.put('weapon_rack', 1.4, -0.2, 0.1); s.put('skull_pile', 0.4, 1); p(53, -10.4).put('torch', 0, 0); p(61.4, -0.4).put('torch', 0, 0); p(55, 0.4).put('bones', 0, 0); p(58.4, -9.4).put('bones', 0, 0); p(50.4, -7).put('roots', 0, 0);
}
function hollow(c: MapCanvas, p: Put) {
  const m = p(77, 1); m.paint(6.4, G.dirt, 2); m.paint(2.6, G.shallow, 1, -4.2, 1.6); m.paint(1.8, G.shallow, 0.8, 4.4, -1.8);
  const w = p(83.8, -7.6); w.paint(2.4, G.stone, 0.8); w.put('candles', 1.5, 0.6); w.put('candles', -1.6, 0.4, 0, { light: false }); w.put('rubble', -2.4, -0.6); w.put('skull_pile', 1.8, -0.9);
  const g = p(80, -9, 0.5); for (const i of [-1, 0, 1]) g.put('gravestone', i * 1.5, 0, i * 0.12); p(86, 7.6).put('tree_twisted', 0, 0, 0.6, { scale: 1.5 }); p(82, 10.4).put('statue_broken', 0, 0, -0.5, { scale: 1.2 }); p(80.4, 10).put('lantern', 0, 0); p(71, -7.4).put('log', 0, 0, 0.8); p(70, 8).put('reeds', 0, 0); c.light(at(78, 1).x, at(78, 1).z, '#44e6cf', 7, 12, 3, 0.03);
}
function bridge(p: Put) {
  for (let u = 91.6; u < 108; u += 3.2) for (const k of [-1, 1]) p(u, 3 + k * 1.95).put('bridge_rail', 0, 0, Math.PI / 2, { inSolid: true, collide: 0 });
  for (const k of [-1, 1]) { p(90.8, 3 + k * 2.7).put('pillar_broken', 0, 0, k, { onLane: true, inSolid: true, scale: 0.8 }); p(108.8, 3 + k * 2.9).put('pillar', 0, 0, k * 0.1, { onLane: true, inSolid: true, scale: 0.85 }); p(91.4, 3 + k * 3.8).put('reeds', 0, 0, 0, low); }
  p(89.4, 6.4).put('lantern', 0, 0); p(113.4, 7).put('torch', 0, 0); const s = p(113.4, -1.4, 0.5); s.put('fence', 0, 0); s.put('banner_torn', -1.6, -0.8); s.put('bones', 0.8, 1.2); p(115.6, 5.6).put('fence', 0, 0, -0.4);
  for (const [u, v] of [[96, -5], [104, 10], [99, 13], [106, -8]] as const) p(u, v).put('rock', 0, 0, v, { inSolid: true, collide: 0, scale: 1.3 }); p(98, -12).put('tree_dead', 0, 0, 1, { inSolid: true, scale: 1.2 });
}
function inn(c: MapCanvas, p: Put) {
  // Hinter dem Rasthaus steht die Hofmauer; das Tor ist die einzige Lücke
  for (const v of [-9.5, -5.6, 5.4, 9.2]) { const w = at(137.6, v + 1); c.tint(sdEllipse(w.x, w.z, 3, 1.8, Q), w, 5, SOLID.wall, 0.4); }
  const m = p(126, 0); m.paint(6.4, G.dirt, 1.6); m.paint(3.4, G.stone, 1.2); const h = p(131.6, -9.6, 0.35); c.carve(sdCircle(h.x, h.z, 3.4), h, 5, G.dirt, 0.4, placeId('inn') + 1); h.paint(4, G.wood, 0.6, 1, 1.6); h.put('house_ruin', 0, -0.4, 0, { onLane: true, inSolid: true, tall: true, scale: 1.05 });
  p(128.6, -9.4).put('lantern', 0, 0); p(134.6, -3.2).put('lantern', 0, 0); p(134.4, 3.4).put('torch', 0, 0); const t = p(127.4, -8, 0.6); t.put('table', 0, 0.6, 0.3); t.put('barrel', -1.6, 0.3); p(130, -3.9).put('urn', 0, 0);
  const w = p(124.6, 7.4); w.paint(2.8, G.stone, 0.7); w.put('well', 0, 0, 0, { onLane: true, tall: true }); w.put('fern', -1.7, -1); w.put('lantern', 1.7, -1.1, 0, { onLane: true });
  const f = p(121.6, -4.8); f.put('campfire', 0, 0, 0, { onLane: true, light: '#ffb35c' }); f.put('log', -2.3, 0.2, 1.4, { variant: 0, onLane: true }); f.put('log', 0.4, -2.1, 0.1, { variant: 0, onLane: true }); const k = p(119.4, 6.4, -0.6); k.put('cart', 0, 0, 0.5); k.put('crate', 2, 0.2, 0.3);
}
function yard(c: MapCanvas, p: Put) {
  const m = p(148, 1); m.paint(7.6, G.dirt, 1.8); m.paint(2.4, G.stone, 1); for (const [u, v, r] of [[142, -9.6, 1.2], [145.4, -10.4, 1.5], [142, 11, -1.2], [145.6, 12, -1.45], [150, 12, -1.7], [154.6, 9.6, -2.2], [155.6, -6.6, 0.4]] as const) p(u, v).put('fence', 0, 0, r, { inSolid: true });
  const h = p(155.6, 7.2, -0.5); h.put('tent', 0, 0, 0.1); h.put('barrel', -3.1, 1.2); h.put('crate', -2, 0.8, 0.4); p(152.4, 8.8).put('weapon_rack', 0, 0, -0.9); p(155, -3.8).put('brazier', 0, 0, 0, { light: '#ffb35c' }); p(140.6, 6.6).put('skull_pile', 0, 0); p(140.8, -6).put('bones', 0, 0); p(147, 8.4).put('bones', 0, 0); p(153.6, -9.6).put('cart', 0, 0, 0.9); c.light(at(149, 1).x, at(149, 1).z, '#ffb35c', 6, 13, 4, 0.05);
}
function shrine(c: MapCanvas, p: Put) {
  const m = p(168, -6); m.paint(5.4, G.moss, 1.6); m.paint(3.4, G.stone, 0.9); const s = p(171.6, -8.4); s.paint(2.6, G.tile, 0.6); s.put('arch_broken', 0, -2.8, 0, { inSolid: true, scale: 1.2, tall: true }); s.put('candles', -1.7, 0.9, 0, { onLane: true }); s.put('candles', 1.6, 1.1, 0, { onLane: true });
  s.put('pillar', -3.6, 0.2, 0.2, { inSolid: true }); s.put('pillar', 3.4, -0.6, -0.1, { inSolid: true }); s.put('pillar_broken', -4.4, 3, 0.4); s.put('statue_broken', 5, 1.4, -0.6, { scale: 1.2 }); s.put('vines', 0.9, -1.8); s.put('rune_stone', -2.6, -1.6, 0.4, { inSolid: true }); s.put('rune_stone', 2.6, -1.8, -0.4, { inSolid: true });
  p(164, -11).put('mushroom_glow', 0, 0); p(165, 0).put('mushroom_glow', 0, 0, 0, { light: false }); p(162.4, -10.6).put('roots', 0, 0); c.light(s.x, s.z, '#ffb35c', 12, 10, 2.6, 0.05);
}
function windfall(p: Put) {
  for (const [u, v, r, k] of [[192, -6.4, 0.5, 1.2], [185, 8.6, -0.6, 1.1], [195.4, 6.8, 0.2, 1]] as const) p(u, v).put('log', 0, 0, r, { variant: 1, scale: k }); for (const [u, v] of [[182, 6.6], [187, -7.2], [194.6, -3.4], [191, 8.4]] as const) p(u, v).put('stump', 0, 0, u, { scale: 0.9 });
  p(196.6, -6.2).put('tree_giant', 0, 0, 0.3, { inSolid: true }); p(190, -8).put('roots', 0, 0); p(184, -6).put('fern', 0, 0); p(193, 3.4).put('fern', 0, 0); p(189.4, 8.8).put('mushroom_glow', 0, 0); p(180.8, -7.2).put('stump', 0, 0, 0, { scale: 1.1, inSolid: true });
}
function crossing(p: Put) {
  const f = p(206.4, 6); f.put('campfire', 0, 0, 0, { onLane: true, light: '#ffb35c', tall: true }); f.put('log', 2.3, 0.3, 1.5, { variant: 0, onLane: true }); f.put('log', 0.3, -2, 0.1, { variant: 0, onLane: true }); p(211.6, -1.4).put('obelisk', 0, 0, 0.1, { scale: 0.75, tall: true }); p(212, -2.8).put('candles', 0, 0); p(203, -5.6).put('fence', 0, 0, 1.3); p(210, 7.8).put('lantern', 0, 0); p(212.6, 6.8).put('fence', 0, 0, -0.5);
  p(208.6, -9.8).put('mushroom_glow', 0, 0); p(204.8, -8.4).put('mushroom_glow', 0, 0, 0, { light: false }); p(213, 0).put('banner_torn', 0, 0, 0.2, { inSolid: true });
}
function block(c: MapCanvas, p: Put) {
  const m = p(236, 1); m.paint(9.6, G.dirt, 2.4); m.paint(4.4, G.stone, 1.6);
  // Die Sperre: umgeworfene Wagen quer über die Straße, davor Feuerschalen; der letzte Wagen gehörte dem Karrenführer
  const b = p(246.4, 1); for (const [x, z, r] of [[-6.4, 1.8, 0.35], [-2.6, 0.2, 0.1], [2.8, 0, -0.1], [6.6, 1.6, -0.4]] as const) b.put('cart', x, z, r, { scale: 1.15, inSolid: true, tall: true, onLane: true }); for (const x of [-4.4, 0.2, 4.8]) b.put('fence', x, -1.2, 0, { inSolid: true, onLane: true }); b.put('banner_torn', -4.4, 0.8, 0.1, { inSolid: true }); b.put('banner_torn', 4.8, 0.6, -0.1, { inSolid: true });
  for (const k of [-1, 1]) { p(243, 1 + k * 5.4).put('brazier', 0, 0, 0, { onLane: true, light: '#ffb35c' }); p(238, 1 + k * 11.6).put('cage', 0, 0, -k * 0.9); p(232, 1 + k * 11.8).put('skull_pile', 0, 0); p(228, 1 + k * 9.8).put('torch', 0, 0); } p(241, -9.2).put('weapon_rack', 0, 0, 0.6); p(241, 11).put('barrel', 0, 0); p(240, 11.6).put('barrel', 0, 0); p(233, -9).put('bones', 0, 0); p(239.4, 8.4).put('bones', 0, 0); c.light(at(237, 1).x, at(237, 1).z, '#ffb35c', 8, 16, 5, 0.06);
}
function cache(c: MapCanvas, p: Put) {
  const m = p(210, -17.5); m.paint(3.4, G.moss, 1.2); const s = p(213, -16.4, -0.2); s.put('tent', 0, -0.4, 0.2, { inSolid: true, tall: true }); p(213, -23.6).put('tree_twisted', 0, 0, 0, { inSolid: true, scale: 1.4 }); p(208, -14.8).put('stump', 0, 0, 0, { scale: 0.8 }); p(206.8, -20.4).put('mushroom_glow', 0, 0); p(213.6, -20.8).put('mushroom_glow', 0, 0); p(210.6, -21.8).put('candles', 0, 0, 0, { light: '#ffb35c' }); p(207.4, -18.6).put('bones', 0, 0); c.light(m.x, m.z, '#44e6cf', 7, 9, 2, 0.05);
}

/** Bewuchs sammelt sich an den Rändern; die Mitte jedes Ortes bleibt ruhig. */
export function nature(c: MapCanvas) {
  const mid = PLACES.map((p) => ({ ...at(p.u, p.v), r: p.r * 0.62 })), calm = (x: number, z: number) => mid.every((m) => (x - m.x) ** 2 + (z - m.z) ** 2 > m.r * m.r);
  c.speckle(G.grass, G.moss, 9, 0.6, 21); c.speckle(G.grass, G.dirt, 6, 0.8, 22);
  edge(c, 2.8, 0.42, ['tree_pine', 'tree_dead', 'tree_pine', 'tree_twisted', 'bush'], { fill: [SOLID.forest], scale: [0.85, 1.3] }); edge(c, 2.6, 0.5, ['rock', 'rock_large', 'rock'], { fill: [SOLID.cliff], scale: [0.7, 1.1] }); edge(c, 3, 0.35, ['pillar_broken', 'rubble', 'roots', 'bush'], { fill: [SOLID.ruin, SOLID.wall] }); edge(c, 2, 0.5, ['reeds'], { fill: [SOLID.water] });
  scatter(c, 2.2, 0.38, 8, 23, ['fern', 'fern', 'bush', 'fern'], (g, x, z) => (g === G.grass || g === G.moss) && calm(x, z)); scatter(c, 6, 0.24, 14, 24, ['mushroom_glow'], (g, x, z) => g === G.moss && calm(x, z), [0.6, 1]);
  lowFront(c); lowNear(c); dim(c, 118);
}
