/** Frostkrone: Geländeformen, Feuerschalen und die Räume der Burg. Vorn (+z) liegt immer die Raummitte. */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { TAU, clamp, dist, hypot, wrapAngle } from '../../../../core/math';
import { bodiesOf, bodyDist } from '../../../colliders';
import { BACK, GROUND, SOLID, sdBox, sdCircle, sdEllipse, type MapCanvas, type Pt, type Sdf } from '../canvas';
import type { GenLink, GenRoom, Plan } from '../plan';
import type { RoomCtx, Stage } from '../stage';
import { landmark } from './shared';

const G = GROUND, COLD = { light: false } as const;
export const FRONT = BACK + Math.PI;
export const around = (r: Pt, a: number, d: number): Pt => ({ x: r.x + exact.sin(a) * d, z: r.z + exact.cos(a) * d });
const apart = (a: number, b: number) => Math.abs(wrapAngle(a - b));
/** Verbindungen eines Raums mit der Breite, die frei bleiben muss */
export const mouths = (x: RoomCtx) => x.plan.links.filter((l) => l.a === x.room || l.b === x.room).flatMap((l) => l.pts.filter((q) => dist(q.x, q.z, x.room.x, x.room.z) < x.room.r + 9).map((q) => ({ ...q, h: Math.max(2.3, l.width / 2 - 0.2) })));
/** Alles außerhalb von `inner`, was kein Zugang ist, bis `reach` Meter hinter den Raumrand */
export function beyond(x: RoomCtx, inner: Sdf, reach: number): Sdf {
  const r = x.room, ways = mouths(x);
  return (px, pz) => { const d = Math.max(0.01 - inner(px, pz), hypot(px - r.x, pz - r.z) - r.r - reach); return d > 0 ? d : ways.reduce((m, q) => Math.max(m, q.h - hypot(px - q.x, pz - q.z)), d); };
}

// ------------------------------------------------------------ Umland

/** Eine einzige Schlucht quer durch das Gebirge: Von vielen geraden Zügen gewinnt der, der Räume meidet und Wege kurz kreuzt. */
export function gorge(c: MapCanvas, p: Plan) {
  let best = { x: 0, z: 0, a: 0 }, low = Infinity;
  for (let k = 0; k < 60; k++) {
    const a = c.rng.range(0, Math.PI), o = around({ x: p.w / 2, z: p.h / 2 }, a + Math.PI / 2, c.rng.range(-0.38, 0.38) * p.w); let cost = 0;
    const off = (q: Pt) => Math.abs((q.x - o.x) * exact.cos(a) - (q.z - o.z) * exact.sin(a));
    for (const r of p.rooms) cost += Math.max(0, r.r + 8 - off(r)) * 1.5;
    for (const l of p.links) for (const q of l.trail) if (off(q) < 6) cost += 0.5;
    if (cost < low) { low = cost; best = { ...o, a }; }
  }
  const s = exact.sin(best.a), k = exact.cos(best.a);
  for (let i = 0; i < c.fill.length; i++) {
    const x = i % c.w, z = (i / c.w) | 0, v = (x - best.x) * k - (z - best.z) * s; if (Math.abs(v) > 12) continue;
    if (Math.abs(v + (c.noise(x, z, 24, 43) - 0.5) * 8) < 2.6 + c.noise(x, z, 15, 42) * 4) c.fill[i] = SOLID.void;
  }
}
/** Höhlt eine Bucht ins Gebirge, nie in fremde Wege oder Räume. `id` = Raum + 1, 0 = am Weg */
export function bay(c: MapCanvas, at: Pt, r: number, ground: number, id: number): boolean {
  let ok = c.inside(at.x, at.z, r + 5); c.each(sdCircle(at.x, at.z, r + 3), at, r + 4, 0, (i) => { if (!c.solid[i] && c.owner[i] !== id) ok = false; });
  if (ok) c.carve(sdCircle(at.x, at.z, r), at, r + 3, ground, 0.8, id); return ok;
}

// ------------------------------------------------------------ Raumformen

/** Burghof: gerade Mauern mit gekappten Ecken, dahinter ein Mauerkranz mit Zinnen; Zugänge bleiben breit. */
export function court(x: RoomCtx, ground: number, cut = 0.3, rot = x.exits[0]!): number {
  const { c, room: r } = x, half = r.r * 0.92, box = sdBox(r.x, r.z, half, half, rot, r.r * cut), reach = r.r + 6;
  c.carve(box, r, reach, ground, 0, r.id + 1); const out = beyond(x, box, 4);
  c.block(out, r, reach, SOLID.wall); c.tint((px, pz) => Math.max(out(px, pz), box(px, pz) - 3.4), r, reach, SOLID.wall); return half;
}
/** Gefrorener Teich in Richtung `ang`: blankes Eis im Raum und in einer Bucht dahinter */
export function pond(x: RoomCtx, ang: number, rad: number, at = 0.72): Pt {
  const { c, room: r } = x, p = around(r, ang, r.r * at); bay(c, around(r, ang, r.r + rad * 0.3), rad, G.ice, r.id + 1);
  c.each(sdCircle(p.x, p.z, rad), p, rad + 3, 1, (i) => { if (!c.solid[i] && c.owner[i] === r.id + 1) c.ground[i] = G.ice; }); return p;
}
/** Gletscherspalte, die vom Rand her in den Raum greift */
export function crevasse(x: RoomCtx, ang: number, tilt = 0.25, from = 0.6, half = 1.5) {
  const r = x.room, a = r.r * from, len = (r.r + 4 - a) / 2, m = around(r, ang, a + len); x.c.block(sdEllipse(m.x, m.z, half, len, ang + tilt), m, len + 2, SOLID.void, 0.35);
}
/** Halvars Pass: ein breiter Mittelraum und zwei Bahnen zu den Ausgängen, die sich am ehesten gegenüberliegen. Ringsum stehen die Schneewände. */
export function clearedPass(x: RoomCtx): number {
  const { c, room: r } = x; let a = x.exits[0]!, b = a + Math.PI, wide = 0;
  for (const p of x.exits) for (const q of x.exits) if (apart(p, q) > wide) { wide = apart(p, q); a = p; b = q; }
  const arm = (ang: number): Sdf => { const m = around(r, ang, r.r * 0.6); return sdBox(m.x, m.z, 6.4, r.r * 0.6, ang, 2); }, one = arm(a), two = arm(b), hub = sdCircle(r.x, r.z, r.r * 0.86);
  const open: Sdf = (px, pz) => Math.min(hub(px, pz), one(px, pz), two(px, pz));
  c.carve(open, r, r.r + 2, G.snow, 0.5, r.id + 1); c.block(beyond(x, open, 5), r, r.r + 6, SOLID.cliff, 0.3);
  // Geräumt ist bis aufs Pflaster; nur am Fuß der Wände bleibt Schnee liegen
  for (const e of [a, b]) c.paintPath([r, around(r, e, r.r + 2)], 4.4, G.stone, 0.7); c.paint(sdCircle(r.x, r.z, 7), r, 9, G.stone, 0.9); return a;
}

// ------------------------------------------------------------ Feuerschalen

/** Rundum bleiben zwei Meter frei: Platz für zwei Helden, und kein anderes Objekt streitet um den Knopf. */
const lightBowl = (c: MapCanvas, p: Pt, roomId: number, state = 0, data = {}) => { c.thing('firebowl', p.x, p.z, { prompt: state ? '' : 'Feuer entzünden', hold: 1, radius: 0.9, state, roomId, data }); c.keep(sdCircle(p.x, p.z, 2.1), p, 3); };
const isBowl = (i: { kind: string }) => i.kind === 'firebowl';
/** Stellt `n` Schalen neben Laufwege und Kampffläche, bevorzugt vorn und seitlich: Dort steht nichts Hohes, und die Szenen hinten bleiben heil. */
export function bowls(x: RoomCtx, n: number, state = 0) {
  const { c, room: r } = x, ways = mouths(x), set: number[] = [], least = r.core ? r.core + 2.6 : r.slot === 'start' ? 6 : r.r * 0.4 + 1;
  for (let k = 0; k < n; k++) {
    let best = null as (Pt & { a: number }) | null, top = -Infinity;
    for (let i = 0; i < 40; i++) for (const f of [0.6, 0.68, 0.76]) {
      const a = (i / 40) * TAU, d = Math.max(least, r.r * f), p = around(r, a, d), way = Math.min(...ways.map((q) => dist(q.x, q.z, p.x, p.z))); if (way < 2.7 || !c.clear(p.x, p.z, 1.5, { lane: true })) continue;
      const s = exact.cos(a - FRONT) * (k ? 0.2 : 1) + Math.min(way, 6) * 0.12 - Math.abs(f - 0.68) + (k ? Math.min(...set.map((o) => apart(o, a))) * 1.2 : 0); if (s > top) { top = s; best = { ...p, a }; }
    }
    if (best) { set.push(best.a); lightBowl(c, best, r.id, state); }
  }
}
/** Vier Schalen im Kreuz der Arena, so gedreht, dass keine in einem Zugang steht */
export function arenaBowls(x: RoomCtx) {
  let rot = 0, most = -1; for (let i = 0; i < 24; i++) { const t = (i / 24) * (TAU / 4), gap = Math.min(...[0, 1, 2, 3].flatMap((k) => x.exits.map((e) => apart(e, t + (k * TAU) / 4)))); if (gap > most + 0.01) { most = gap; rot = t; } }
  for (let k = 0; k < 4; k++) lightBowl(x.c, around(x.room, rot + (k * TAU) / 4, x.room.r * 0.62), x.room.id, 0, { arena: true });
}
/** Schale an einem langen Hauptweg oder vor einem abgelegenen Raum, in einer Bucht neben der Fahrbahn */
export function wayBowl(c: MapCanvas, l: GenLink) {
  const end = (r: GenRoom) => { const q = l.pts.reduce((m, o) => (Math.abs(dist(o.x, o.z, r.x, r.z) - r.r) < Math.abs(dist(m.x, m.z, r.x, r.z) - r.r) ? o : m)); return Math.min(Infinity, ...c.interactables.filter((i) => isBowl(i) && i.roomId === r.id).map((i) => dist(i.x, i.z, q.x, q.z))); };
  const run = l.pts.filter((q) => !c.owner[c.idx(q.x, q.z)]), far = (r: GenRoom) => r.slot === 'side' && c.interactables.every((i) => !isBowl(i) || dist(i.x, i.z, r.x, r.z) > 29);
  if (l.kind === 'secret' || run.length < 5 || (l.kind === 'side' && !far(l.a) && !far(l.b)) || end(l.a) + end(l.b) + run.length * 2 < 40) return;
  const mid = run.length >> 1; let best: Pt | null = null, top = -Infinity;
  for (let k = -5; k <= 5; k++) for (const side of [-1, 1]) for (const wide of [3.3, 3.9]) {
    const i = clamp(mid + k, 2, run.length - 3), q = run[i]!, a = run[i - 1]!, b = run[i + 1]!, h = exact.atan2(b.x - a.x, b.z - a.z), p = around(q, h + (side * Math.PI) / 2, wide), near = Math.min(...l.pts.map((o) => dist(o.x, o.z, p.x, p.z))); if (near < 3 || c.interactables.some((o) => dist(o.x, o.z, p.x, p.z) < 5)) continue;
    let ok = c.inside(p.x, p.z, 6); c.each(sdCircle(p.x, p.z, 4), p, 5, 0, (j) => { if (c.owner[j] || (c.solid[j] && c.fill[j] === SOLID.void)) ok = false; }); if (!ok) continue;
    const s = -Math.abs(k) * 0.3 - (p.x + p.z > q.x + q.z ? 1 : 0); if (s > top) { top = s; best = p; }
  }
  if (!best) return; const { x, z } = best; c.each(sdCircle(x, z, 2.3), best, 4, 0, (i) => { if (c.solid[i]) { c.solid[i] = 0; c.fill[i] = SOLID.none; } c.ground[i] = G.stone; }); lightBowl(c, best, -1);
}
/** Zum Schluss: Nichts ragt in eine Schale, nichts Hohes steht zwischen ihr und der Kamera. */
export function clearBowls(c: MapCanvas) {
  const list = c.interactables.filter(isBowl), kept = c.interactables.filter((i) => i.kind === 'event' || i.kind === 'merchant');
  c.removeProps((p) => {
    if (p.collide <= 0 || kept.some((i) => dist(i.x, i.z, p.x, p.z) < 0.3)) return false; const low = p.kind === 'snow_drift' || p.kind === 'rubble' || p.kind === 'firewood' || p.kind === 'urn' || p.kind === 'pillar_broken';
    return list.some((i) => { if (dist(i.x, i.z, p.x, p.z) > 9) return false; const dx = p.x - i.x, dz = p.z - i.z, along = (dx + dz) * 0.7071, side = Math.abs(dx - dz) * 0.7071; return (!low && along > -0.3 && along < 4.2 && side < p.collide + 1) || bodiesOf(p).some((b) => bodyDist(b, i.x, i.z) < 1.25); });
  });
}

// ------------------------------------------------------------ Szenen der Burg
/** gerade verlegter Boden in Bühnenrichtung */
export const slab = (s: Stage, hw: number, hd: number, ground: number, lz = 0) => { const p = s.w(0, lz); s.c.paint(sdBox(p.x, p.z, hw, hd, s.rot, 0.8), p, hw + hd + 1, ground); };
/** Reihe am Rand, der Stücke fehlen; Wehen lehnen halb in der Mauer */
export const row = (s: Stage, kinds: readonly (PropKind | null)[], i: number, scale = 1) => { const k = kinds[i % kinds.length]; if (k && s.rng.chance(0.86)) s.put(k, s.rng.range(-0.3, 0.3), s.rng.range(-0.2, 0.2), s.rng.range(-0.12, 0.12), { inSolid: true, scale: scale * s.rng.range(0.92, 1.1) }); };

/** Gedeckte Tafel: Tische und Bänke stehen gerade, die Kerzen am Ende hat jemand immer wieder angesteckt */
export const feast = (s: Stage) => {
  slab(s, 4.4, 2.6, G.tile, -0.6); for (const i of [-1, 0, 1]) { s.put('table', i * 2.2, -0.8); s.put('log', i * 2.5, -2.5, 0, { scale: 0.8, variant: 0 }); }
  s.put('log', -1.5, 1, 0, { scale: 0.8, variant: 0 }); s.put('log', 1.7, 1.1, 0.06, { scale: 0.8, variant: 0 }); s.put('candles', -3.6, -0.7); s.put('candles', 3.6, -0.8); s.put('urn', 3.7, -1.9); s.put('snow_drift', -3.9, -2.4, 0.4);
};
/** Ehrenplatz am Kopf der Tafel: ein hoher Stuhl für den Fürsten, ein kleiner daneben */
export const headTable = (s: Stage) => {
  slab(s, 4.2, 3, G.tile, -1); landmark(s, 'statue', -2.7, 0.8, { scale: 1.35, ground: G.tile }); s.put('table', -1.1, -0.4); s.put('table', 1.1, -0.4); for (const k of [-1, 1]) { s.put('banner', k * 2.7, -3, 0, { scale: 1.2 }); s.put('candles', k * 2.6, -0.4); } s.put('urn', 3.4, -1.6); s.put('snow_drift', -3.8, -1.4);
};
/** Wehrgang: ein Mauerstück mit Armbrustständern, die Wache stand bis zuletzt */
export const parapet = (s: Stage) => {
  slab(s, 4.6, 2, G.stone, -1.6); for (const k of [-1, 1]) s.put('wall_ruin', k * 2.3, -3, 0, { variant: 0 }); s.put('weapon_rack', -2.4, -1.2); s.put('weapon_rack', 0.4, -1.3, 0.05); s.put('barrel', 2.4, -1.4); s.put('banner', 3.8, -1.7, -0.2); s.put('frozen_traveler', -0.9, 0.6, 0.2); s.put('snow_drift', 4.3, -0.4); s.put('snow_drift', -4.4, -1.6, 0.6, { scale: 0.8 });
};
/** Wachturm mit Feuerholz, das nie nach oben kam */
export const watchTower = (s: Stage) => {
  slab(s, 3.6, 3, G.stone, -1.6); landmark(s, 'tower_ruin', -2.6, 2.6, { lx: -0.8, scale: 0.95, ground: G.stone }); s.put('firewood', 2.6, -1.5, 0.3); s.put('firewood', 2.9, 0, 0.1, { scale: 0.8 }); s.put('crate', -3.8, 0.2, 0.3); s.put('torch', 1.5, 0.8); s.put('snow_drift', -2.4, 1.2, 0.8, { scale: 0.8 });
};
/** Zwinger: je ein Verschlag für einen Hund, dazwischen Pfosten für die Leinen */
export const kennel = (s: Stage) => {
  slab(s, 4.4, 3, G.dirt, -1.2); for (const i of [-1, 0, 1]) s.put('cage', i * 2.6, -2.4, s.rng.range(-0.1, 0.1)); s.put('chain_pillar', -1.3, 0.2, 0, { scale: 0.7 }); s.put('chain_pillar', 1.4, 0.3, 0.5, { scale: 0.7 }); s.put('bones', -2.7, 0, 1); s.put('bones', 0, -0.7); s.put('skull_pile', 3.2, 0.3, 0, { scale: 0.8 }); s.put('barrel', 4.1, -1.1);
};
/** Gespannplatz: der Reserveschlitten, die Hunde sind längst losgelaufen */
export const harness = (s: Stage) => {
  s.paint(3.4, G.dirt, 1.2, 0, -0.6); s.put('sledge', -0.8, -1.4, 0.5); s.put('fence', 2.9, -2.4, -0.3); s.put('fence', -3.9, -1.4, 1.2); s.put('lantern', 1.7, -0.8); s.put('log', 2, 0.9, 0.2, { scale: 0.8 }); s.put('bones', 0.6, 1.2); s.put('snow_drift', 3.8, -0.8);
};
/** Herd der Burgküche: Holz liegt bereit, das Feuer hat Edda mitgenommen */
export const hearth = (s: Stage) => {
  slab(s, 4.2, 3.2, G.tile, -1.4); landmark(s, 'forge_ruin', -2.5, 2.4, { ground: G.tile }); s.put('firewood', 3.4, -1.8, 0.1); s.put('firewood', 3.5, -0.2, 0.2, { scale: 0.8 }); s.put('table', -0.4, 1.3); s.put('urn', -2.2, 1.1); s.put('urn', -2.8, 0.6); s.put('barrel', -3.7, -1.2);
};
/** Vorräte für den Empfang: gestapelt, gezählt, nie geöffnet */
export const larder = (s: Stage) => {
  slab(s, 3.8, 2.6, G.stone, -1.4); for (const i of [-1, 0, 1]) { s.put('barrel', i * 1.05 - 1.7, -3); s.put('barrel', i * 1.05 - 1.7, -2); } for (const i of [0, 1]) for (const k of [0, 1]) s.put('crate', 1.4 + i * 1.2, -3 + k * 1.2, s.rng.range(-0.1, 0.1)); s.put('urn', 3.6, -0.3); s.put('urn', 2.9, 0.2); s.put('snow_drift', -3.4, -0.4, 0.5);
};
/** Altar mit einem Kindersarg, der leer blieb: Man hat Linn hier nie begraben */
export const smallCoffin = (s: Stage) => {
  slab(s, 3.8, 3.2, G.tile, -1.4); landmark(s, 'statue', -2.8, 0.8, { scale: 1.4, ground: G.tile }); s.put('coffin', 0, -0.4, Math.PI / 2, { scale: 0.65 }); for (const k of [-1, 1]) { s.put('candles', k * 1.2, -1.2); s.put('candles', k * 1.5, 0.2, 0, COLD); s.put('banner', k * 2.4, -3.1); s.put('urn', k * 3.1, -1.6); } s.put('snow_drift', 3.7, -2.7, 0.3);
};
/** Bankreihen einer Kapelle */
export const pews = (s: Stage) => { slab(s, 3.8, 3, G.stone, -1); for (const z of [-2.8, -1.3, 0.2]) for (const k of [-1, 1]) if (s.rng.chance(0.9)) s.put('log', k * 1.9, z, 0, { scale: 0.85, variant: 0 }); s.put('candles', 0, -2.8); s.put('snow_drift', -3.6, 0.9, 0.7, { scale: 0.8 }); };
/** Zwei Könige der Burg, einer hat den Kopf in den Schnee verloren */
export const kings = (s: Stage) => { slab(s, 3.6, 2, G.stone, -2); landmark(s, 'statue', -2, 0.8, { lx: -1.9, rot: 0.1, scale: 1.45, ground: G.stone }); s.put('statue_broken', 2, -2, -0.1, { scale: 1.2 }); s.put('ice_spire', 0.1, -3, 0, { scale: 1.2 }); s.put('urn', 0, -1); s.put('snow_drift', 3.8, -1, 0.5); s.put('snow_drift', -3.7, -1.2, 1, { scale: 0.8 }); };
/** Zeughaus: Schaufeln und Spieße der Leute, die mit Halvar geräumt haben */
export const armoury = (s: Stage) => { slab(s, 3.8, 2.6, G.stone, -1.4); for (const i of [-1, 0, 1]) s.put('weapon_rack', i * 2.5, -3); s.put('crate', 3.5, -1.2, 0.2); s.put('crate', 3.4, -0.1, 0.5); s.put('table', -2, -0.6, 0.1); s.put('barrel', -3.7, -1); s.put('candles', 0.4, -1.1, 0, COLD); };
/** Säulenreihen beiderseits der Achse eines Saals; die vorderen sind gestürzt */
export function colonnade(x: RoomCtx, axis: number, off: number, step: number) {
  const s = x.mid(axis), n = Math.floor((x.room.r * 0.8) / step); for (const k of [-1, 1]) for (let i = -n; i <= n; i++) s.put((i * 3 + k + 9) % 5 === 0 ? 'pillar_broken' : 'pillar', k * off, i * step, 0, { scale: 1.15 });
}
