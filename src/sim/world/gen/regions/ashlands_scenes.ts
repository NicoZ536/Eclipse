/** Geländeformen und Szenen der Aschelande. Vorn (+z) liegt immer die Raummitte. */
import type { PropKind } from '../../../../contracts/ids';
import { TAU, dist, wrapAngle } from '../../../../core/math';
import { GROUND, SOLID, sdBox, sdCircle, sdEllipse, type MapCanvas, type Pt, type Sdf } from '../canvas';
import type { GenRoom, Plan } from '../plan';
import type { RoomCtx, Stage } from '../stage';

const G = GROUND;
const around = (r: GenRoom, ang: number, d: number): Pt => ({ x: r.x + Math.sin(ang) * d, z: r.z + Math.cos(ang) * d });
const sdRing = (at: Pt, r: number, half: number): Sdf => (x, z) => Math.abs(Math.hypot(x - at.x, z - at.z) - r) - half;

// ------------------------------------------------------------ Umland

/** Freie Gegenden zwischen Räumen und Wegen, die weitesten zuerst; `room` = Abstand zum nächsten Rand. */
export function wilds(p: Plan, count: number): (Pt & { room: number })[] {
  const cand: (Pt & { room: number })[] = [], far = (x: number, z: number, q: Pt) => Math.sqrt((q.x - x) ** 2 + (q.z - z) ** 2);
  for (let z = 6; z < p.h; z += 6) for (let x = 6; x < p.w; x += 6) {
    let d = Infinity;
    for (const r of p.rooms) d = Math.min(d, far(x, z, r) - r.r - (r === p.boss ? 9 : 0));
    for (const l of p.links) for (let i = 0; d > 5 && i < l.pts.length; i += 3) d = Math.min(d, far(x, z, l.pts[i]!) - l.width / 2);
    if (d > 5) cand.push({ x, z, room: d });
  }
  cand.sort((a, b) => b.room - a.room);
  const out: typeof cand = [];
  for (const q of cand) if (out.length < count && out.every((o) => dist(o.x, o.z, q.x, q.z) > (o.room + q.room) * 1.15 + 5)) out.push(q);
  return out;
}

/** Lavastrom: fließt vom Krater fort, umgeht Räume und kreuzt Wege möglichst kurz. */
export function lavaStream(c: MapCanvas, p: Plan, ang: number, half: number) {
  const b = p.boss, step = 3, near2 = (half + 3) ** 2; let { x, z } = around(b, ang, b.r + 6), h = ang;
  for (let n = 0; n < 60; n++) {
    let best = h, cost = Infinity;
    for (const t of [-0.45, -0.22, 0, 0.22, 0.45]) {
      const a = h + t; let s = Math.abs(t) * 1.5 + c.noise(x + Math.sin(a) * 9, z + Math.cos(a) * 9, 16, 41) * 7;
      for (const ahead of [6, 13]) {
        const q = { x: x + Math.sin(a) * ahead, z: z + Math.cos(a) * ahead };
        for (const r of p.rooms) { const gap = dist(q.x, q.z, r.x, r.z) - r.r - half - 1; if (gap < 3) s += (3 - gap) * 2.2; }
        for (const l of p.links) for (let i = 0; i < l.pts.length; i += 2) { const o = l.pts[i]!; if ((q.x - o.x) ** 2 + (q.z - o.z) ** 2 < near2) s += 0.8; }
      }
      if (s < cost) { cost = s; best = a; }
    }
    h = best; x += Math.sin(h) * step; z += Math.cos(h) * step;
    if (!c.inside(x, z, -4)) return;
    const r = half * (0.8 + c.noise(x, z, 14, 42) * 0.6); c.tint(sdCircle(x, z, r), { x, z }, r + 2, SOLID.lava, 0.8);
  }
}

/** Großes zusammenhängendes Becken (See, Schlund) mit gelapptem Ufer. */
export function basin(c: MapCanvas, at: Pt, r: number, fill: number) {
  c.tint((x, z) => dist(x, z, at.x, at.z) - r * (0.72 + 0.62 * c.noise(x, z, 15, 45)), at, r * 1.4 + 2, fill, 0.7);
}

/** Grundmauern einer Schmiedestadt: zusammenhängende Bauquartiere im gemeinsamen Raster. */
export function foundations(c: MapCanvas, at: Pt, r: number, rot: number) {
  const cell = 6.5, n = Math.ceil((r * 1.2) / cell), sin = Math.sin(rot), cos = Math.cos(rot);
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const x = at.x + (i * cos + j * sin) * cell, z = at.z + (j * cos - i * sin) * cell;
    if (dist(x, z, at.x, at.z) < r * (0.7 + c.noise(x, z, 14, 46) * 0.5)) c.tint(sdBox(x, z, cell / 2 + 0.3, cell / 2 + 0.3, rot), { x, z }, cell, SOLID.ruin);
  }
}

/** Mehrheitsfilter: nimmt Einzelzellen fremder Füllung aus dem Umland. */
export function calm(c: MapCanvas, rounds = 2) {
  const n = new Uint8Array(8);
  for (let t = 0; t < rounds; t++) {
    const src = c.fill.slice();
    for (let z = 1; z < c.h - 1; z++) for (let x = 1; x < c.w - 1; x++) {
      const i = z * c.w + x; if (!c.solid[i] || (src[i] === src[i - 1] && src[i] === src[i + 1] && src[i] === src[i - c.w] && src[i] === src[i + c.w])) continue;
      n.fill(0); let top = src[i]!;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const j = i + dz * c.w + dx; if (c.solid[j]) n[src[j]!]!++; }
      for (let k = 1; k < 8; k++) if (n[k]! > n[top]!) top = k;
      c.fill[i] = top;
    }
  }
}

/** Glutsaum auf allem Boden, der an Lava grenzt; Straßenbelag bleibt lesbar. */
export function emberShore(c: MapCanvas) {
  for (let z = 3; z < c.h - 3; z++) for (let x = 3; x < c.w - 3; x++) {
    const i = z * c.w + x; if (c.solid[i] || c.ground[i] === G.path) continue;
    const hot = (d: number) => [d, -d, d * c.w, -d * c.w].some((o) => c.solid[i + o] && c.fill[i + o] === SOLID.lava);
    if (hot(1) || (hot(2) && c.noise(x, z, 3, 43) > 0.45)) c.ground[i] = G.ember;
  }
}

/** Ringstufen um den Krater: Basaltbänder queren die Räume als Bögen, dazwischen festgetretene Asche. */
export function terraces(c: MapCanvas, p: Plan) {
  const b = p.boss;
  for (let i = 0; i < c.ground.length; i++) {
    if (c.solid[i] || c.ground[i] !== G.ash || c.owner[i] === b.id + 1) continue;
    const x = i % c.w, z = (i / c.w) | 0, t = (dist(x, z, b.x, b.z) + (c.noise(x, z, 26, 44) - 0.5) * 16) % 15;
    if (c.owner[i] && p.rooms[c.owner[i]! - 1]!.r > 9 && t < 2.8 && c.noise(x, z, 5, 47) > 0.36) c.ground[i] = G.stone; else if (c.noise(x, z, 7, 22) > 0.76) c.ground[i] = G.dirt;
  }
}

/** Widerschein der Lavaflächen entlang begehbarer Ufer. */
export function lavaGlow(c: MapCanvas, max: number) {
  let n = 0;
  for (let z = 5; z < c.h - 5; z += 4) for (let x = 5; x < c.w - 5; x += 4) {
    const i = c.idx(x, z); if (n >= max || !c.solid[i] || c.fill[i] !== SOLID.lava) continue;
    if (![[4, 0], [-4, 0], [0, 4], [0, -4]].some(([dx, dz]) => c.open(x + dx!, z + dz!)) || c.lights.some((l) => dist(l.x, l.z, x, z) < 11)) continue;
    c.light(x + 0.5, z + 0.5, '#ff5a1e', 13, 12, 0.8, 0.2); n++;
  }
}

/** Was aus der Lava ragt: Obsidianinseln, versunkene Rippen, abgerissene Kettenpfähle. */
export function lavaRelics(c: MapCanvas) {
  for (let z = 6; z < c.h - 6; z += 5) for (let x = 6; x < c.w - 6; x += 5) {
    const px = x + c.rng.range(0, 5), pz = z + c.rng.range(0, 5);
    const lava = (dx: number, dz: number) => { const i = c.idx(px + dx, pz + dz); return !!c.solid[i] && c.fill[i] === SOLID.lava; };
    const shore = [0, 1, 2, 3, 4, 5, 6, 7].some((k) => c.open(px + Math.sin(k * 0.785) * 8, pz + Math.cos(k * 0.785) * 8));
    if (!shore || !lava(0, 0) || !lava(2, 0) || !lava(-2, 0) || !lava(0, 2) || !lava(0, -2) || !c.rng.chance(0.55)) continue;
    const kind = c.rng.pick<PropKind>(['obsidian', 'obsidian', 'obsidian', 'rock', 'giant_ribs', 'chain_pillar']);
    c.prop(kind, px, pz, { inSolid: true, scale: kind === 'giant_ribs' ? c.rng.range(1.3, 1.8) : c.rng.range(0.9, 1.4) });
  }
}

// ------------------------------------------------------------ Raumformen

/** Lavaspalte, die vom Rand her in den Raum greift; außen speist sie ein Lavabecken. */
export function fissure(x: RoomCtx, ang: number, tilt = 0, reach = 0.56, half = 1.5) {
  const r = x.room, from = r.r * reach, mid = around(r, ang, (from + r.r + 3) / 2), len = (r.r + 3 - from) / 2, pool = around(r, ang, r.r + 4);
  x.c.tint(sdCircle(pool.x, pool.z, 5.5), pool, 8, SOLID.lava, 1.2);
  x.c.block(sdEllipse(mid.x, mid.z, half, len, ang + tilt), mid, len + 2, SOLID.lava, 0.35);
}

/** Runder Raum wird zur gemauerten Halle: gerade Wände mit gekappten Ecken, Zugänge bleiben breit. */
export function hall(x: RoomCtx, ground: number, rot = x.exits[0]!): number {
  const { c, room: r } = x, half = r.r * 0.86, box = sdBox(r.x, r.z, half, half, rot, r.r * 0.36), reach = r.r + 5;
  const gates = x.plan.links.filter((l) => l.a === r || l.b === r).flatMap((l) => l.pts.filter((q) => dist(q.x, q.z, r.x, r.z) < reach + 4).map((q) => ({ ...q, h: l.width / 2 + 0.2 })));
  c.carve(box, r, reach, ground, 0, r.id + 1);
  const outside: Sdf = (px, pz) => { const d = Math.max(0.01 - box(px, pz), Math.hypot(px - r.x, pz - r.z) - r.r - 3); return d > 0 ? d : gates.reduce((m, q) => Math.max(m, q.h - Math.hypot(px - q.x, pz - q.z)), d); };
  c.block(outside, r, reach, SOLID.ruin); c.paint(box, r, reach, ground);
  return half;
}

/** Umlaufendes Plattenband in der Halle, parallel zu den Wänden */
export function floorFrame(x: RoomCtx, half: number, rot = x.exits[0]!) {
  const r = x.room, box = sdBox(r.x, r.z, half, half, rot, r.r * 0.3); x.c.paint((px, pz) => Math.abs(box(px, pz) + 0.8) - 0.6, r, r.r + 2, G.tile);
}

/** Gerader Gusskanal, der radial aus der Hallenwand läuft. */
export function channel(x: RoomCtx, ang: number, from: number, half = 1.1) {
  const r = x.room, len = (r.r + 1 - from) / 2, p = around(r, ang, from + len); x.c.block(sdBox(p.x, p.z, half, len, ang), p, len + 3, SOLID.lava);
}

/** Lavasichel am Raumrand zwischen den Ausgängen. */
export function crescent(x: RoomCtx, ang: number, span: number) {
  const r = x.room, ring = sdRing(r, r.r, 2.2), arc: Sdf = (px, pz) => Math.max(ring(px, pz), (Math.abs(wrapAngle(Math.atan2(px - r.x, pz - r.z) - ang)) - span) * r.r * 0.8);
  x.c.tint(sdRing(r, r.r + 3, 3.5), r, r.r + 9, SOLID.lava, 1); x.c.block(arc, r, r.r + 4, SOLID.lava, 0.4);
}

/** Sonnenzeichen im Boden: Scheibe, Ring und Strahlen. */
export function sunFloor(x: RoomCtx, disc: number, ring: number, rays: number, off = 0) {
  const { c, room: r } = x, len = (ring - disc) / 2 - 0.6;
  c.paint(sdRing(r, ring, 0.75), r, ring + 2, G.tile); c.paint(sdCircle(r.x, r.z, disc), r, disc + 1, G.tile);
  for (let i = 0; i < rays; i++) { const a = off + (i / rays) * TAU, p = around(r, a, (disc + ring) / 2); c.paint(sdBox(p.x, p.z, 0.6, len, a), p, len + 2, G.stone); }
}

/** Nischen der Kraterarena: gleichmäßig verteilt, Zugänge ausgespart. */
export function niches(x: RoomCtx): number[] {
  return Array.from({ length: 10 }, (_, i) => wrapAngle(x.exits[0]! + ((i + 0.5) / 10) * TAU)).filter((a) => x.exits.every((e) => Math.abs(wrapAngle(e - a)) > 0.5));
}

// ------------------------------------------------------------ Platzierung am echten Raumrand

/** Entfernung von der Raummitte bis zur Wand in Richtung `ang`. */
function wall(x: RoomCtx, ang: number): number { const r = x.room; let d = r.r * 0.55; while (d < r.r * 1.35) { const q = around(r, ang, d + 0.5); if (!x.c.open(q.x, q.z)) break; d += 0.5; } return d; }
/** Szenen auf freie Richtungen verteilen, `margin` Meter vor der Wand. */
export function place(x: RoomCtx, margin: number, ...list: ((s: Stage) => void)[]) {
  for (const f of list) { const a = x.spot(); if (a === undefined) return; f(x.at(a, Math.max(x.room.r * 0.5, Math.min(wall(x, a - 0.2), wall(x, a), wall(x, a + 0.2)) - margin))); }
}
/** Requisiten dicht an der Wand entlang, Ausgänge bleiben offen. */
export function lining(x: RoomCtx, n: number, margin: number, fn: (s: Stage, i: number) => void, gap = 0.4) { x.rim(n, 0, (_, i, a) => fn(x.at(a, wall(x, a) - margin), i), gap); }
/** Drehung der Raummitte, bei der die meisten Punkte [rechts, vorn, Radius] frei sind. */
export function bestAxis(x: RoomCtx, pts: [number, number, number][], solid = false): number {
  let best = 0, most = -1;
  for (let i = 0; i < 24; i++) { const rot = (i / 24) * TAU, s = x.mid(rot), n = pts.filter(([lx, lz, r]) => { const q = s.w(lx, lz); return x.c.clear(q.x, q.z, r, { solid }); }).length; if (n > most) { most = n; best = rot; } }
  return best;
}
/** Großes Wahrzeichen: höhlt sich eine Nische in die Wand und rückt nach hinten, bis der Laufweg frei bleibt. */
function landmark(s: Stage, kind: PropKind, lz: number, size: number, o: { lx?: number; rot?: number; scale?: number; ground?: number } = {}): boolean {
  const c = s.c, id = s.roomId + 1;
  for (const scale of [o.scale ?? 1, (o.scale ?? 1) * 0.85, (o.scale ?? 1) * 0.7]) for (const back of [0, 0.8, 1.6, 2.4]) {
    const r = size * scale, p = s.w(o.lx ?? 0, lz - back), reach = r + 0.8; if (!c.inside(p.x, p.z, reach + 3)) continue;
    // Nische nur in massives Gestein: nie in fremde Wege oder Kammern durchbrechen
    let ok = true; c.each(sdCircle(p.x, p.z, reach + 1.6), p, reach + 2, 0, (i) => { if (!c.solid[i] && c.owner[i] !== id) ok = false; });
    if (ok) { const near = sdCircle(p.x, p.z, reach); c.each(near, p, reach + 1, 0, (i) => { if (c.solid[i]) { c.solid[i] = 0; c.fill[i] = SOLID.none; c.ground[i] = o.ground ?? G.ash; c.owner[i] = id; } }); }
    if (s.put(kind, o.lx ?? 0, lz - back, o.rot ?? 0, { scale })) return true;
  }
  return false;
}

// ------------------------------------------------------------ Szenen
/** gerade verlegter Boden in Bühnenrichtung */
const slab = (s: Stage, hw: number, hd: number, ground: number, lz = 0) => { const p = s.w(0, lz); s.c.paint(sdBox(p.x, p.z, hw, hd, s.rot, 0.8), p, hw + hd + 1, ground); };

/** Reihe von Kettenpfählen der Sonnenkette zwischen zwei lokalen Punkten */
export function chain(s: Stage, from: [number, number], to: [number, number], n: number, scale = 1, inSolid = false) {
  const dx = to[0] - from[0], dz = to[1] - from[1], rot = Math.atan2(dx, dz);
  for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; s.put('chain_pillar', from[0] + dx * t, from[1] + dz * t, rot, { scale, inSolid }); }
}
/** Schmiede, verlassen mitten in der Schicht: Esse, Amboss, Löschfass, fertige Klingen */
export const smithy = (s: Stage) => {
  slab(s, 4, 3.2, G.tile, -1.4); landmark(s, 'forge_ruin', -2.4, 2.4, { ground: G.tile }); s.put('altar', 0, 1, 0, { scale: 0.65 }); s.put('barrel', 1.7, 0.9); s.put('weapon_rack', -3.3, -1, 0.9);
  s.put('crate', 3.2, -1.6); s.put('crate', 3.3, -0.4, 0.5); s.put('urn', -1.4, 0.7); s.put('rubble', -3.3, -2.9);
};
/** Schlackenhalde: ein umgekippter Erzkarren, daneben der, der ihn zog */
export const slagHeap = (s: Stage) => {
  s.paint(3.4, G.dirt); s.put('cart', -1.4, -0.5, 1.1); s.put('rubble', 0.6, -1.4, 0, { scale: 1.3 }); s.put('rubble', 1.9, -2.1); s.put('rock', 2.6, -1); s.put('rock_large', 0.4, -3.4); s.put('lava_vent', 2.5, 0.5, 0, { scale: 0.6 }); s.put('bones', -0.2, 1.1); s.put('crate', -3, -1.8, 0.4);
};
/** Erzlager: sauber gestapelte Barren neben leeren Karren */
export const oreStore = (s: Stage) => {
  slab(s, 3.6, 2.6, G.stone, -1.6); for (const i of [-1, 0, 1]) { s.put('crate', i * 1.2 - 0.6, -3); s.put('crate', i * 1.2 - 0.6, -1.9); }
  s.put('cart', 2.6, -1.7, 0.1); s.put('barrel', -3.1, -2.8); s.put('barrel', -3.1, -1.9); s.put('lantern', -2.9, -0.7); s.put('urn', 1.3, 0.2);
};
/** Raster über den ganzen Raum außer der Kampffläche; Laufwege lassen feste Requisiten von selbst frei. */
export function field(x: RoomCtx, rot: number, sx: number, sz: number, from: number, jitter: number, fn: (s: Stage, lx: number, lz: number, i: number, j: number) => void) {
  const s = x.mid(rot), r = x.room.r, n = Math.ceil((r * 1.15) / Math.min(sx, sz));
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const lx = i * sx + s.rng.range(-jitter, jitter), lz = j * sz + s.rng.range(-jitter, jitter), d = Math.hypot(lx, lz);
    if (d > r * from && d < r * 1.15) fn(s, lx, lz, i, j);
  }
}
/** Fliehende, die die Asche einholte: ein Strom Erstarrter, alle blicken fort vom Krater */
export const fleeing = (x: RoomCtx, away: number, from = 0.45) => field(x, away, 2.3, 2.3, from, 0.45, (s, lx, lz) => {
  if (s.rng.chance(0.34)) return;
  const kind = s.rng.weighted<PropKind>([{ w: 7, v: 'statue' }, { w: 3, v: 'statue_broken' }, { w: 1, v: 'crate' }, { w: 1, v: 'urn' }]);
  s.put(kind, lx, lz, s.rng.range(-0.25, 0.25), { scale: kind === 'crate' || kind === 'urn' ? 1 : s.rng.range(0.6, 0.8) });
});
/** Klingengräber im strengen Raster: jede Waffe steht für den, der sie nicht mehr trägt */
export const bladeField = (x: RoomCtx) => field(x, x.exits[0]!, 2.6, 2.9, 0.46, 0, (s, lx, lz, i, j) => {
  const rack = (i + j * 2) % 5 === 0; s.put(rack ? 'weapon_rack' : 'gravestone', lx, lz); if (!rack && (i * 3 + j) % 7 === 0) s.put('candles', lx, lz + 0.8);
});
/** Brandwald: verkohlte Stämme, dichter zum Rand hin */
export const burntWood = (x: RoomCtx) => field(x, 0, 2.7, 2.7, 0.56, 0.7, (s, lx, lz) => { if (s.rng.chance(Math.hypot(lx, lz) / x.room.r - 0.2)) s.put(s.rng.chance(0.85) ? 'charred_tree' : 'stump', lx, lz, 0, { scale: s.rng.range(0.9, 1.5) }); });
/** Aufgebrochenes Schlotfeld: jeder dritte Kegel atmet noch */
export const ventField = (x: RoomCtx) => field(x, 0.4, 3.4, 3.4, 0.55, 0.6, (s, lx, lz, i, j) => {
  if (s.rng.chance(0.3)) return; const live = (i + j * 2) % 3 === 0, p = s.w(lx, lz); if (live) s.c.paint(sdCircle(p.x, p.z, 1.7), p, 3, G.ember, 0.6);
  s.put(live ? 'lava_vent' : s.rng.pick<PropKind>(['rock', 'rock', 'obsidian']), lx, lz, 0, { scale: s.rng.range(0.7, 1.1) });
});
/** Schlotgruppe mit aufgeworfenem Gestein */
export const vents = (s: Stage) => {
  s.paint(3.4, G.ember, 1.4, 0, -0.8); s.put('lava_vent', 0, -1.2, 0, { scale: 1.3 }); s.put('lava_vent', -2.1, 0.2, 0, { scale: 0.8 }); s.put('lava_vent', 1.9, -0.1, 0, { scale: 0.7 });
  s.put('rock_large', -2.6, -2.6); s.put('rock', 1.7, -2.7); s.put('rock', 3.1, -1.4); s.put('obsidian', 0.3, -3.4, 0, { scale: 1.2 });
};
/** Obsidianfächer: im Aufspritzen erstarrte Glut */
export const obsidianFan = (s: Stage) => {
  s.paint(3.8, G.stone, 1.2); for (let i = -3; i <= 3; i++) { const a = i * 0.42; s.put('obsidian', Math.sin(a) * 3.4, -3.2 + Math.cos(a) * 2.4, a, { scale: 1.45 - Math.abs(i) * 0.2 }); }
  s.put('obsidian', 0, -2.6, 0, { scale: 1.6 }); s.put('bones', 0.9, 0.9);
};
/** Ankerstelle der Sonnenkette mit Gebetsresten */
export const chainAnchor = (s: Stage) => {
  slab(s, 3.2, 2.6, G.tile, -1.4); s.put('chain_pillar', 0, -2, 0, { scale: 1.5 }); chain(s, [-2.9, -2.4], [-2.9, 0.4], 2, 0.8); chain(s, [2.9, -2.4], [2.9, 0.4], 2, 0.8);
  s.put('candles', -1.2, -0.2); s.put('candles', 1.1, -0.1); s.put('rune_stone', 0, 0.6, 0, { scale: 0.7 }); s.put('urn', -1.5, -2.9); s.put('urn', 1.6, -3);
};
/** Ausgebranntes Wohnhaus der Schmiedefamilien */
export const burntHouse = (s: Stage) => {
  slab(s, 3.8, 3.4, G.dirt, -1.6); landmark(s, 'house_ruin', -2.6, 2.8, { ground: G.dirt }); s.put('charred_tree', -3.7, -0.4); s.put('charred_tree', 3.8, -2.6, 0, { scale: 1.2 }); s.put('barrel', 2.5, 0.6); s.put('urn', -1.5, 0.8); s.put('urn', -2, 0.3); s.put('fence', 3.6, 0.6, 1.4); s.put('fence', 3.7, 2, 1.5); s.put('bones', 0.6, 1.2);
};
/** Feuerstelle der Ascheschamanen */
export const shamanFire = (s: Stage) => {
  s.paint(2.8, G.ember, 0.8); s.put('brazier', 0, -0.4, 0, { scale: 1.2 }); s.ring('skull_pile', 5, 2.3, { from: 1.4, to: 4.9 }); s.put('rune_stone', -2.9, -2, 0.5); s.put('rune_stone', 2.9, -2, -0.5); s.put('banner_torn', 0, -3.1); s.put('bones', 1.3, 1); s.put('cage', 3.4, 0, -0.6);
};
/** Verkohltes Wäldchen, ein Stamm liegt quer */
export const charredGrove = (s: Stage) => {
  s.paint(3.6, G.dirt, 1.6); for (const [x, z, k] of [[-2.8, -2, 1.2], [-1, -3.3, 1.4], [1.2, -2.6, 1.1], [3.1, -1.9, 1.3], [-3.4, 0.2, 0.9], [2.6, 0.4, 0.8]] as const) s.put('charred_tree', x, z, s.rng.range(0, TAU), { scale: k });
  s.put('log', -0.4, -1, 1.3); s.put('stump', 1.3, -0.3); s.put('roots', -1.8, 0.4, 0, { collide: 0 });
};
/** Vorposten der Aschewacht über dem Lavastrom */
export const watchpost = (s: Stage) => {
  slab(s, 3.8, 3, G.stone, -1.8); landmark(s, 'tower_ruin', -2.8, 2.6, { lx: -0.6, scale: 0.9, ground: G.stone }); s.put('brazier', 2.3, -0.8); s.put('banner_torn', 2.6, -3); s.put('weapon_rack', -3.6, -0.9, 0.8); s.put('crate', 3.3, -1.9); for (const i of [-1, 0, 1]) s.put('fence', i * 1.5, 0.9); s.put('bones', 1.2, 1.8);
};
/** Riesenrippen, freigelegt von Knochensuchern */
export const ribDig = (s: Stage) => {
  s.paint(4, G.dirt, 1.4); landmark(s, 'giant_ribs', -2.2, 1, { rot: 1.57, scale: 1.7 }); s.put('table', -2.6, 0.2, 0.4); s.put('lantern', -3, -1); s.put('crate', 2.5, 0.1, 0.3); s.put('bones', 0.4, 0.4); s.put('bones', 2.8, -1.7); s.put('skull_pile', -2.8, -2.8);
};
/** Strafpfähle: hier wurden Sklaven der Essen angekettet */
export const chainGang = (s: Stage) => {
  s.paint(3.2, G.dirt); chain(s, [-3, -2.4], [3, -2.4], 3); s.put('cage', -1.5, -0.8, 0.2); s.put('cage', 1.6, -0.9, -0.2); s.put('bones', 0, -1.2); s.put('bones', -2.7, 0.6); s.put('skull_pile', 3, -0.3);
};
/** Lager unter einer Rippe, die mehr Wind abhält als jede Mauer */
export const ribShelter = (s: Stage) => {
  landmark(s, 'giant_ribs', -1.6, 1, { scale: 1.8 }); s.put('tent', -2.9, -0.4, 0.5); s.put('tent', 2.9, -0.4, -0.5); s.put('crate', 1.2, 0.9, 0.3); s.put('lantern', -1.3, 1); s.put('bones', 0.2, -0.2);
};
/** Gussgrube: Formen in Reih und Glied, die letzte Schmelze blieb darin */
export const mouldPit = (s: Stage) => {
  slab(s, 3.6, 2.8, G.tile, -1.4); for (const i of [-1, 0, 1]) { const p = s.w(i * 2.2, -1.6); s.c.paint(sdBox(p.x, p.z, 0.6, 1.7, s.rot), p, 4, G.ember); }
  s.put('chain_pillar', -3.6, -2.6); s.put('chain_pillar', 3.6, -2.6); s.put('crate', -1.1, -3.4); s.put('crate', 1.1, -3.4); s.put('barrel', 3.2, 0.4); s.c.light(s.x, s.z, '#ff6a22', 10, 8, 0.6, 0.2);
};
