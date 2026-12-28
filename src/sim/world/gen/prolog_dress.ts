/** Ausstattung der alten Straße: Jeder Ort erzählt, was hier geschah. Bühnen blicken zur Kamera: lokal `x` = rechts im Bild, `z` = nach vorn. */
import { exact } from '../../../core/exact';
import { GROUND as G, SOLID, THAWED, sdCircle, sdEllipse, type MapCanvas, type Pt } from './canvas';
import { PLACES, ROAD, SIDE, at, placeId, type PlaceId } from './prolog_sites';
import { edge, lowFront, scatter } from './regions/shared';
import { dim, lowNear } from './regions/woods_scenes2';
import { Stage } from './stage';

const Q = Math.PI / 4, low = { inSolid: true, collide: 0 };
type Put = (u: number, v: number, rot?: number) => Stage;
export function dress(c: MapCanvas) {
  const on = (id: PlaceId): Put => (u, v, rot = 0) => { const p = at(u, v); return new Stage(c, c.rng, p.x, p.z, Q + rot, placeId(id)); };
  paving(c); road(on('road')); cart(on('cart')); gorge(on('gorge')); hollow(c, on('hollow')); bridge(on('bridge')); inn(c, on('inn')); yard(c, on('yard')); shrine(c, on('shrine')); windfall(on('windfall')); crossing(on('cross')); block(c, on('block')); cache(c, on('cache')); stones(c);
}
/** Das alte Pflaster ist noch da, aber die Ränder gehören schon dem Wald. Karrenräder haben sich daneben in den Lehm gedrückt. */
function paving(c: MapCanvas) {
  const line = (pts: [number, number][], side = 0): Pt[] => pts.map(([u, v]) => at(u, v + side));
  for (const r of ROAD) if (r.ground === undefined) { c.paintPath(line(r.pts), r.half - 0.5, G.dirt, 1.1); if (r.half > 2.7) c.paintPath(line(r.pts, 2.3), 0.5, G.path, 0.4); } for (const p of SIDE) c.paintPath(line(p), 1.1, G.path, 0.8);
}
/** Das Pflaster liegt über allem anderen, damit die Straße auch quer über die Plätze zu sehen bleibt. */
const stones = (c: MapCanvas) => { for (const r of ROAD) if (r.ground === undefined) c.paintPath(r.pts.map(([u, v]) => at(u, v)), Math.min(1.7, r.half - 0.9), G.stone, 1.2); };
/** Durch dieses Tor geht es hinaus auf die alte Straße. Dahinter brennt noch eine Laterne: Dorthin will man. */
function road(p: Put) {
  const g = p(9.6, 1); g.put('arch', 0, 0, 0, { variant: 1, onLane: true, tall: true, scale: 1.25 }); g.put('wall_ruin', -5.6, 0.2, 0.08, { variant: 0, inSolid: true }); g.put('wall_ruin', 5.7, 0.1, -0.1, { variant: 1, inSolid: true }); g.put('vines', -3.9, 0.9); g.put('rubble', 4, 1.9); p(11.6, 5.2).put('lantern', 0, 0);
  const m = p(3.6, -5, 0.4); m.put('gravestone', 0, 0, 0.1, { scale: 1.2 }); m.put('candles', 0.9, 0.5, 0, { light: '#ffb35c' }); m.put('fern', -0.9, 0.5); for (const [u, v, r] of [[-3.4, 4.8, 1.6], [0, 5, 1.55], [3.4, 5.4, 1.4]] as const) p(u, v).put('fence', 0, 0, r);
  p(17, -0.6).put('log', 0, 0, 0.5, { variant: 0 }); p(18.4, 8.6).put('banner_torn', 0, 0, -0.2); p(16.6, 0.8).put('bones', 0, 0);
}
/** Ein Handelszug hat hier gehalten und kam nicht mehr weiter: drei Wagen, das Gepäck liegt im Graben */
function cart(p: Put) {
  // Engstelle: links der Karren, rechts Fels, dazwischen die Kisten
  const n = p(28.2, 0.3); n.put('cart', -1, 0, 1.25, { variant: 1, onLane: true, inSolid: true, tall: true }); n.put('rock', 6.5, 0.2, 0, { onLane: true, inSolid: true, scale: 1.1 }); n.put('barrel', -1.5, 1.6, 0.4); n.put('bones', 1.2, 2.4); n.put('rubble', 6, -1.4, 0, { inSolid: true });
  p(31.8, 7.6).put('lantern', 0, 0, -0.4); // das Licht hinter dem Karren
  const m = p(38, 5); m.paint(3, G.path, 2); const d = p(36, -3.6); for (const z of [-3.4, -1, 1.6]) d.paint(1.5, G.shallow, 0.9, z * -0.25, z); d.put('reeds', -1.4, 1.4); d.put('reeds', -1.2, -1.2); d.put('reeds', 0.8, -3.4); d.put('sacks', -0.4, -4.6, 0.4, { variant: 0 }); d.put('crate', 1.4, 2.8, 0.7);
  const w = p(42.2, 8.4, -0.35); w.put('cart', 0, 0, 0.35, { variant: 0, inSolid: true, scale: 1.15 }); w.put('sacks', 2, 0.4, 0.3); w.put('crate', -1.8, 0.4, 0.3); w.put('crate', -2.6, -0.5, 0.9); w.put('barrel', -1.9, -1.4); w.put('bones', -0.9, 3); w.put('banner_torn', 2.5, -1.2, 0.1);
  const t = p(45, 0.4, 0.2); t.put('tent', 0.6, -1.2, 0.35, { variant: 0, inSolid: true, scale: 0.9 }); p(41, -4.6).put('tree_dead', 0, 0, 0.4); p(38.6, 10.6).put('log', 0, 0, 1.2, { variant: 0 });
}
/** Wer hier durch will, muss unter dem Wachturm hindurch: ein altes Räubernest in der Felswand */
function gorge(p: Put) {
  for (const [u, v, k] of [[49.5, -8.6, 0.9], [52, 1.8, 0.8], [58, -12.2, 1.1], [58.6, 1.6, 0.8], [64.4, -7.4, 0.75]] as const) p(u, v).put('rock_large', 0, 0, v, { scale: k, inSolid: true });
  const t = p(63.8, -11.6, 0.3); t.put('tower_ruin', 0, 0, 0, { variant: 1, inSolid: true, onLane: true, tall: true, scale: 0.95 }); t.put('banner_torn', 3.6, 1.6, 0.1, { inSolid: true }); t.put('stairs', 2.8, 3.2, 0.2, { variant: 0, collide: 1.2, scale: 0.8 });
  const s = p(58.4, -9.6, 0.6); s.paint(2.6, G.path, 0.8); s.put('weapon_rack', -0.4, -0.8, 0.1); s.put('skull_pile', 1.4, 0.4); s.put('crate', -1.9, 0.2, 0.4); p(53, -10.4).put('torch', 0, 0); p(61.4, -0.4).put('torch', 0, 0); p(65, 0.6).put('banner_torn', 0, 0, -0.3, { inSolid: true }); p(55, 0.4).put('bones', 0, 0); p(50.4, -7).put('roots', 0, 0);
}
/** Der Bach ist über die Ufer getreten: Friedhof und Wegkapelle stehen halb im Sumpf */
function hollow(c: MapCanvas, p: Put) {
  const m = p(77, 1); m.paint(9, G.moss, 2.4); m.paint(3.6, G.path, 2.2); m.paint(2.4, G.dirt, 1.6, 2.4, -5); for (const [x, z, r] of [[-7.4, 3.4, 1.9], [-6.2, 1.2, 1.7], [-7.8, -0.8, 1.8], [7.4, -1.6, 1.7], [8.4, 0.6, 1.9], [6.6, 4.6, 1.5]] as const) m.paint(r, G.shallow, 0.9, x, z);
  const w = p(83.8, -7.6); w.paint(2.4, G.stone, 0.8); w.put('candles', 1.5, 0.6); w.put('candles', -1.6, 0.4, 0, { light: false }); w.put('skull_pile', 1.8, -0.9);
  // Wegkapelle: drei Mauern ohne Dach, darin betet noch einer aus Stein
  const k = p(84.6, 9, -0.35); k.c.carve(sdCircle(k.x, k.z, 3.2), k, 5, G.stone, 0.5, placeId('hollow') + 1); k.paint(3.2, G.stone, 0.6); k.put('wall_ruin', 0, -2.4, 0, { variant: 1, inSolid: true, tall: true, scale: 1.15 }); k.put('wall_ruin', -2.9, -0.4, 1.57, { variant: 3, inSolid: true, tall: true }); k.put('wall_ruin', 3.1, -0.6, -1.57, { variant: 2, inSolid: true, tall: true }); k.put('statue', 0, -0.5, 0, { variant: 0, tall: true }); k.put('candles', -1.3, 0.4, 0, { light: '#ffb35c' }); k.put('candles', 1.2, 0.6, 0, { light: false });
  const g = p(79, -9.4, 0.5); for (const [x, z, r] of [[-1.7, -0.2, 0.2], [0, -0.5, -0.1], [1.6, 0, 0.15], [-0.9, 1.6, -0.2], [0.9, 1.8, 0.1]] as const) g.put('gravestone', x, z, r); p(87.6, -5.4).put('tree_twisted', 0, 0, 0.6, { scale: 1.3, inSolid: true, variant: 2 });
  p(71, -7.4).put('log', 0, 0, 0.8); for (const [u, v] of [[70, 8], [74.6, -9.6], [81, -6.4], [73.4, 10]] as const) p(u, v).put('reeds', 0, 0); p(72, 10.6).put('coffin', 0, 0, 0.7, { variant: 1 }); c.light(at(78, 1).x, at(78, 1).z, '#44e6cf', 7, 12, 3, 0.03);
}
/** Zwei steinerne Wächter hüten den Übergang; einer hat schon den Kopf verloren */
function bridge(p: Put) {
  for (let u = 91.6; u < 108; u += 3.2) for (const k of [-1, 1]) p(u, 3 + k * 1.95).put('bridge_rail', 0, 0, Math.PI / 2, { inSolid: true, collide: 0 });
  for (const k of [-1, 1]) { p(90.8, 3 + k * 2.7).put('pillar_broken', 0, 0, k, { onLane: true, inSolid: true, scale: 0.8 }); p(109.2, 3 + k * 3.5).put(k < 0 ? 'statue' : 'statue_broken', 0, 0, -k * 0.25, { onLane: true, inSolid: true, tall: true, variant: k < 0 ? 2 : 0, scale: 1.15 }); p(91.4, 3 + k * 3.8).put('reeds', 0, 0, 0, low); }
  p(89.4, 6.4).put('lantern', 0, 0); p(113.4, 7).put('torch', 0, 0); const s = p(113.4, -1.4, 0.5); s.put('fence', 0, 0); s.put('banner_torn', -1.6, -0.8); s.put('bones', 0.8, 1.2); p(115.6, 5.6).put('fence', 0, 0, -0.4);
  // Unten im Wasser: ein Kahn, der zu voll war, und die Reste der älteren Brücke
  p(100.4, 9.4).put('boat_wreck', 0, 0, 0.7, { variant: THAWED + 1, inSolid: true, collide: 0 }); for (const [u, v] of [[95.4, -3], [101, -3.4], [106, -4]] as const) p(u, v).put('pillar_broken', 0, 0, v, { inSolid: true, collide: 0, scale: 0.9 }); p(98, -12).put('tree_dead', 0, 0, 1, { inSolid: true, scale: 1.2 });
}
/** Das Rasthaus steht noch: Dach, Laternen, Tische vor der Tür. Nur die Leute sind weg. */
function inn(c: MapCanvas, p: Put) {
  // Hinter dem Rasthaus steht die Hofmauer; das Tor ist die einzige Lücke
  for (const v of [-9.5, -5.6, 5.4, 9.2]) { const w = at(137.6, v + 1); c.tint(sdEllipse(w.x, w.z, 3, 1.8, Q), w, 5, SOLID.wall, 0.4); }
  const m = p(126, 0); m.paint(6.4, G.path, 1.6); m.paint(3.8, G.stone, 1.2); const h = p(132, -10.4, 0.25); c.carve(sdCircle(h.x, h.z, 3.4), h, 5, G.dirt, 0.4, placeId('inn') + 1); h.paint(3.4, G.wood, 0.4, 0.8, 3.2); h.put('farmhouse', 0, -0.2, 0, { variant: 0, onLane: true, inSolid: true, tall: true }); h.put('barrel', -4, 2.4); h.put('woodpile', -4.6, 0, 0.9, { variant: 0, inSolid: true });
  p(127.8, -7.4).put('lantern', 0, 0); p(134.6, -3.2).put('lantern', 0, 0); p(134.4, 3.4).put('torch', 0, 0); const t = p(125.8, -9.4, 0.5); t.put('table', 0, 0.4, 0.3); t.put('barrel', -1.8, 0.1); t.put('garden_bench', 0.2, 1.9, 3.1, { onLane: true }); p(130.4, -3.4).put('urn', 0, 0);
  const w = p(124.6, 7.4); w.paint(2.8, G.stone, 0.7); w.put('well', 0, 0, 0, { onLane: true, tall: true, variant: 0 }); w.put('fern', -1.7, -1); w.put('lantern', 1.9, -1.1, 0, { onLane: true });
  const f = p(121.6, -4.8); f.put('campfire', 0, 0, 0, { onLane: true, light: '#ffb35c' }); f.put('log', -2.3, 0.2, 1.4, { variant: 0, onLane: true }); f.put('log', 0.4, -2.1, 0.1, { variant: 0, onLane: true });
  const k = p(130.6, 9.6, -0.5); k.put('cart', 0, 0, 0.3, { variant: 0, inSolid: true }); k.put('haystack', 1.9, -1.8, 0, { variant: 1, inSolid: true }); k.put('sacks', -1.8, 0.4); p(119.4, 7.6).put('crate', 0, 0, 0.3);
}
/** Der Wirtschaftshof: Stall, Heu und Fuhrwerk rings um einen gepflasterten Platz, auf dem genug Raum für einen ganzen Pulk ist */
function yard(c: MapCanvas, p: Put) {
  const m = p(148, 1); m.paint(7.6, G.stone, 2.8); for (const [x, z, q] of [[-5, 1.6, 1.9], [4.6, 3.6, 1.7], [-2, -4.6, 1.5]] as const) m.paint(q, G.moss, 1, x, z); m.paint(2, G.path, 1, 5.4, -1);
  for (const [u, v, r, k] of [[142.4, -10.2, 1.25, 3], [146.4, -11, 1.5, 0], [150.6, -11, 1.65, 3], [142, 12, -1.25, 0], [146, 12.9, -1.5, 3]] as const) p(u, v).put('wall_ruin', 0, 0, r, { variant: k, inSolid: true, tall: true });
  const h = p(155.8, 9.4, -0.35); c.carve(sdCircle(h.x, h.z, 3.2), h, 5, G.dirt, 0.4, placeId('yard') + 1); h.paint(3.6, G.field, 0.8, -0.6, 2.4); h.put('house_ruin', 0, -0.4, 0, { variant: 1, onLane: true, inSolid: true, tall: true }); h.put('haystack', -3.2, 3.2, 0.4, { variant: 1 }); h.put('barrel', 3, 3.6);
  const l = p(155.4, -8, 0.45); l.put('cart', 0, 0, 0.5, { variant: 1, inSolid: true, tall: true }); l.put('sacks', 1.9, 0.6, 0.2); l.put('woodpile', -2.8, -0.2, 0.2, { variant: 1, inSolid: true, tall: true });
  p(155.2, -4.4).put('brazier', 0, 0, 0, { light: '#ffb35c' }); p(141.4, 8).put('haystack', 0, 0, 0, { variant: 2, tall: true }); p(143.2, 9.8).put('weapon_rack', 0, 0, -1.2, { variant: 2 }); p(140.8, -6).put('bones', 0, 0); p(147, 8.4).put('bones', 0, 0); p(143.6, -7.8).put('stump', 0, 0, 0, { variant: 0 }); c.light(at(149, 1).x, at(149, 1).z, '#ffb35c', 6, 13, 4, 0.05);
}
/** Der Sonnenschrein: eine Sonne aus hellen Platten, dahinter der Halbkreis der alten Sonnenhüter */
function shrine(c: MapCanvas, p: Put) {
  const s = p(171.6, -8.4), m = p(168, -6); m.paint(6, G.moss, 1.6); s.paint(3.6, G.tile, 0.3); for (let i = 0; i < 7; i++) { const a = -1.5 + i * 0.5, q = s.w(exact.sin(a) * 6.4, exact.cos(a) * 6.4), o = s.w(exact.sin(a) * 3, exact.cos(a) * 3); c.paintPath([o, q], 0.62, G.tile, 0.2); }
  s.put('arch', 0, -3.2, 0, { inSolid: true, scale: 1.15, tall: true, variant: 0 }); s.put('statue', -3.6, -1.6, 0.5, { variant: 1, inSolid: true, tall: true }); s.put('statue', 3.6, -1.7, -0.5, { variant: 1, inSolid: true, tall: true }); s.put('candles', -1.7, 0.9, 0, { onLane: true }); s.put('candles', 1.6, 1.1, 0, { onLane: true });
  s.put('pillar', -5.2, 1, 0.2, { inSolid: true, tall: true }); s.put('pillar_broken', 5.6, 0.6, -0.4, { inSolid: true, tall: true }); s.put('sundial', -3.6, 2.8, 0.4, { variant: 1, onLane: true }); s.put('vines', 0.9, -2.2); s.put('urn', -2.6, 0.2); s.put('urn', 2.5, -0.1);
  p(163.6, -11.4).put('pillar_broken', 0, 0, 0.6, { inSolid: true }); p(164, -11).put('mushroom_glow', 0, 0); p(165, 0).put('mushroom_glow', 0, 0, 0, { light: false }); p(162.4, -10.6).put('roots', 0, 0); c.light(s.x, s.z, '#ffb35c', 14, 11, 2.6, 0.05);
}
/** Ein Sturm hat hier eine Schneise geschlagen: Alle Stämme liegen in derselben Richtung, nur einer steht noch schief */
function windfall(p: Put) {
  const m = p(189, 1); m.paint(4.8, G.dirt, 2.2); m.paint(2.4, G.moss, 1.4, 3.6, -1.6);
  // Der große Gefallene hinten: Wurzelteller, zwei Stammhälften
  const f = p(196.4, -6.6, 0.18); f.put('log', 0.6, 0, 0.05, { variant: 1, scale: 1.8, inSolid: true, tall: true }); f.put('log', 6.4, 0.6, 0.12, { variant: 1, scale: 1.4, inSolid: true, tall: true }); f.put('roots', -3, 0, 0, { scale: 1.9, inSolid: true }); f.put('roots', -3.2, 0.8, 1.4, { scale: 1.4, inSolid: true });
  for (const [u, v, r, k] of [[192.4, -8.2, 0.24, 1.3], [185.4, 8.8, 0.1, 1.25], [194.6, 7.8, 0.3, 1.1], [181.6, 8.2, 0.2, 1]] as const) p(u, v).put('log', 0, 0, r, { variant: 1, scale: k, inSolid: true, tall: true }); for (const [u, v, k] of [[187, -7.4, 1], [189.8, 9.6, 1.1], [183.4, -6.6, 0.8], [198.6, 6.4, 0.9]] as const) p(u, v).put('stump', 0, 0, u, { scale: k, variant: 1 });
  p(190, -8.6).put('roots', 0, 0); p(184.6, -4.8).put('fern', 0, 0); p(193, 4.4).put('fern', 0, 0); p(189.4, 7.6).put('mushroom_glow', 0, 0); p(194.4, -4.4).put('mushroom_glow', 0, 0, 0, { light: false }); p(180.8, -7.2).put('stump', 0, 0, 0, { scale: 1.1, inSolid: true });
}
/** An der Wegscheide steht der alte Meilenstein. Links geht ein Trampelpfad ab, geradeaus hing einmal der Schlagbaum. */
function crossing(p: Put) {
  const c = p(207, 1.4); c.paint(3.6, G.path, 1.4); c.paint(2.2, G.stone, 0.8);
  const f = p(206.4, 6); f.put('campfire', 0, 0, 0, { onLane: true, light: '#ffb35c', tall: true }); f.put('log', 2.3, 0.3, 1.5, { variant: 0, onLane: true }); f.put('log', 0.3, -2, 0.1, { variant: 0, onLane: true });
  const o = p(212, -2.2, 0.2); o.paint(1.9, G.stone, 0.4); o.put('obelisk', 0, 0, 0.1, { variant: 0, tall: true, inSolid: true, onLane: true }); o.put('candles', -1.4, 1.1); o.put('urn', 1.6, 0.9);
  p(213.6, 6.4).put('toll_bar', 0, 0, -0.25, { variant: 1, inSolid: true, tall: true }); p(210.4, 8).put('lantern', 0, 0); p(203, -5.6).put('fence', 0, 0, 1.3); p(202.6, 6.6).put('crate', 0, 0, 0.4); p(208.6, -9.8).put('mushroom_glow', 0, 0); p(204.8, -8.4).put('mushroom_glow', 0, 0, 0, { light: false }); p(213.4, 0.2).put('banner_torn', 0, 0, 0.2, { inSolid: true });
}
/** Das große Straßentor, davor die Sperre aus umgeworfenen Wagen. Ringsum stehen die Wagen derer, die nicht mehr durchkamen. */
function block(c: MapCanvas, p: Put) {
  const m = p(236, 1); m.paint(9.4, G.stone, 3.4); for (const [x, z, q] of [[-6.6, 2.4, 2.4], [6.8, -1.4, 2.2], [3.4, 7, 2]] as const) m.paint(q, G.path, 1.2, x, z); for (const [x, z, q] of [[-3.4, 5.6, 1.7], [5.2, 3.2, 1.5], [-5.2, -3.4, 1.6]] as const) m.paint(q, G.moss, 1, x, z);
  const t = p(250.6, 1); c.tint(sdEllipse(t.x, t.z, 15, 4.2, Q), t, 17, SOLID.wall, 0.6); t.put('gatehouse', 0, 0, 0, { variant: 0, inSolid: true, tall: true, onLane: true, scale: 1.1 });
  // Die Sperre: umgeworfene Wagen quer über die Straße, davor Feuerschalen; der letzte Wagen gehörte dem Karrenführer
  const b = p(246.4, 1); for (const [x, z, r, v] of [[-6.4, 1.8, 0.35, 1], [-2.6, 0.2, 0.1, 0], [2.8, 0, -0.1, 1], [6.6, 1.6, -0.4, 0]] as const) b.put('cart', x, z, r, { variant: v, scale: 1.15, inSolid: true, tall: true, onLane: true }); for (const x of [-4.4, 0.2, 4.8]) b.put('fence', x, -1.2, 0, { inSolid: true, onLane: true }); b.put('banner_torn', -4.4, 0.8, 0.1, { inSolid: true }); b.put('banner_torn', 4.8, 0.6, -0.1, { inSolid: true });
  for (const k of [-1, 1]) {
    p(243, 1 + k * 5.4).put('brazier', 0, 0, 0, { onLane: true, light: '#ffb35c' }); p(239.6, 1 + k * 11.8).put('cage', 0, 0, -k * 0.9); p(228, 1 + k * 9.8).put('torch', 0, 0);
    const w = p(234.4, 1 + k * 12.6, k * -1.25); w.put('cart', 0, 0, 0.2 * k, { variant: k < 0 ? 0 : 1, inSolid: true, tall: true, scale: 1.1 }); w.put('fence', 3.2, 0.6, 0.1, { variant: 2, inSolid: true, tall: true }); w.put('fence', -3.2, 0.5, -0.1, { variant: 2, inSolid: true, tall: true }); w.put('skull_pile', 1.8, 1.8);
  }
  p(241, -9.2).put('weapon_rack', 0, 0, 0.6); p(241, 11).put('barrel', 0, 0); p(242.2, 10).put('barrel', 0, 0); p(233, -8.4).put('bones', 0, 0); p(239.4, 8.4).put('bones', 0, 0); c.light(at(237, 1).x, at(237, 1).z, '#ffb35c', 8, 16, 5, 0.06);
}
function cache(c: MapCanvas, p: Put) {
  const m = p(210, -17.5); m.paint(3.4, G.moss, 1.2); const s = p(213, -16.4, -0.2); s.put('tent', 0, -0.4, 0.2, { variant: 2, inSolid: true, tall: true }); p(213, -23.6).put('tree_twisted', 0, 0, 0, { inSolid: true, scale: 1.4 }); p(208, -14.8).put('stump', 0, 0, 0, { scale: 0.8 }); p(206.8, -20.4).put('mushroom_glow', 0, 0); p(211, -14.4).put('sacks', 0, 0, 0.3); p(210.6, -21.8).put('candles', 0, 0, 0, { light: '#ffb35c' }); p(207.4, -18.6).put('pelt_rack', 0, 0, 0.9, { variant: THAWED + 2, inSolid: true }); c.light(m.x, m.z, '#44e6cf', 7, 9, 2, 0.05);
}

/** Bewuchs sammelt sich an den Rändern; die Mitte jedes Ortes bleibt ruhig. */
export function nature(c: MapCanvas) {
  const mid = PLACES.map((p) => ({ ...at(p.u, p.v), r: p.r * 0.62 })), calm = (x: number, z: number) => mid.every((m) => (x - m.x) ** 2 + (z - m.z) ** 2 > m.r * m.r);
  c.speckle(G.grass, G.moss, 9, 0.6, 21); c.speckle(G.grass, G.dirt, 6, 0.8, 22);
  edge(c, 2.8, 0.42, ['tree_pine', 'tree_dead', 'tree_pine', 'tree_twisted', 'bush'], { fill: [SOLID.forest], scale: [0.85, 1.3] }); edge(c, 2.6, 0.5, ['rock', 'rock_large', 'rock'], { fill: [SOLID.cliff], scale: [0.7, 1.1] }); edge(c, 3, 0.35, ['pillar_broken', 'rubble', 'roots', 'bush'], { fill: [SOLID.ruin, SOLID.wall] }); edge(c, 2, 0.5, ['reeds'], { fill: [SOLID.water] });
  scatter(c, 2.2, 0.38, 8, 23, ['fern', 'fern', 'bush', 'fern'], (g, x, z) => (g === G.grass || g === G.moss) && calm(x, z)); scatter(c, 6, 0.24, 14, 24, ['mushroom_glow'], (g, x, z) => g === G.moss && calm(x, z), [0.6, 1]);
  // Vor den Wahrzeichen steht kein Baum
  c.removeProps((q) => TREES.has(q.kind) && CLEAR.some(([u, v, r]) => { const o = at(u, v); return (q.x - o.x) ** 2 + (q.z - o.z) ** 2 < r * r; }));
  lowFront(c); lowNear(c); dim(c, 118);
}
/** Wahrzeichen, die frei zu sehen sein sollen: [u, v, Umkreis] */
const CLEAR: readonly (readonly [number, number, number])[] = [[8.4, 1, 7], [41, 8, 6], [82, 8, 6], [60.6, -9.6, 5], [129, -8, 6], [153, 8, 6], [169, -8, 6], [210, -1.5, 5.4], [246, 1, 12]];
const TREES = new Set<string>(['tree_pine', 'tree_dead', 'tree_twisted', 'bush']);
/** Diese Bauten rücken nicht: Sie stehen genau über der Straße oder in ihrer Achse */
export const PLACED = /^(arch|gatehouse|obelisk|sundial|toll_bar|tower_ruin|statue)$/;
