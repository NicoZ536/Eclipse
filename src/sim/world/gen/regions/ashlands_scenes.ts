/** Geländeformen und Szenen der Aschelande. Vorn (+z) liegt immer die Raummitte. */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { TAU, dist, wrapAngle, hypot } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdBox, sdCircle, sdEllipse, type MapCanvas, type Pt, type Sdf } from '../canvas';
import type { GenRoom, Plan } from '../plan';
import { Stage, type RoomCtx } from '../stage';
import { landmark } from './shared';

const G = GROUND;
const around = (r: GenRoom, ang: number, d: number): Pt => ({ x: r.x + exact.sin(ang) * d, z: r.z + exact.cos(ang) * d });
const sdRing = (at: Pt, r: number, half: number): Sdf => (x, z) => Math.abs(hypot(x - at.x, z - at.z) - r) - half;

// ------------------------------------------------------------ Umland

/** Lavastrom: fließt vom Krater fort, umgeht Räume und kreuzt Wege möglichst kurz. */
export function lavaStream(c: MapCanvas, p: Plan, ang: number, half: number) {
  const b = p.boss, step = 3, near2 = (half + 3) ** 2; let { x, z } = around(b, ang, b.r + 6), h = ang;
  for (let n = 0; n < 60; n++) {
    let best = h, cost = Infinity;
    for (const t of [-0.45, -0.22, 0, 0.22, 0.45]) {
      const a = h + t; let s = Math.abs(t) * 1.5 + c.noise(x + exact.sin(a) * 9, z + exact.cos(a) * 9, 16, 41) * 7;
      for (const ahead of [6, 13]) {
        const q = { x: x + exact.sin(a) * ahead, z: z + exact.cos(a) * ahead };
        for (const r of p.rooms) { const gap = dist(q.x, q.z, r.x, r.z) - r.r - half - 1; if (gap < 3) s += (3 - gap) * 2.2; }
        for (const l of p.links) for (let i = 0; i < l.pts.length; i += 2) { const o = l.pts[i]!; if ((q.x - o.x) ** 2 + (q.z - o.z) ** 2 < near2) s += 0.8; }
      }
      if (s < cost) { cost = s; best = a; }
    }
    h = best; x += exact.sin(h) * step; z += exact.cos(h) * step;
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
  const cell = 6.5, n = Math.ceil((r * 1.2) / cell), sin = exact.sin(rot), cos = exact.cos(rot);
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
    const shore = [0, 1, 2, 3, 4, 5, 6, 7].some((k) => c.open(px + exact.sin(k * 0.785) * 8, pz + exact.cos(k * 0.785) * 8));
    if (!shore || !lava(0, 0) || !lava(2, 0) || !lava(-2, 0) || !lava(0, 2) || !lava(0, -2) || !c.rng.chance(0.55)) continue;
    const drawn = c.rng.pick<PropKind>(['obsidian', 'obsidian', 'obsidian', 'rock', 'giant_ribs', 'chain_pillar']);
    // Höchstens drei Gerippe je Raum, sonst verlieren sie ihre Wirkung
    const full = c.stages.some((r) => dist(px, pz, r.x, r.z) < r.r + 6 && c.props.filter((p) => p.kind === 'giant_ribs' && dist(p.x, p.z, r.x, r.z) < r.r + 6).length >= 3), kind = drawn === 'giant_ribs' && full ? 'obsidian' : drawn;
    c.prop(kind, px, pz, { inSolid: true, scale: kind === 'giant_ribs' ? c.rng.range(1.3, 1.8) : c.rng.range(0.9, 1.4) });
  }
}

// ------------------------------------------------------------ Raumformen

/** Lavaspalte, die vom Rand her in den Raum greift; außen speist sie ein Lavabecken. */
export function fissure(x: RoomCtx, ang: number, tilt = 0, reach = 0.56, half = 1.5) {
  const r = x.room, from = r.r * reach, mid = around(r, ang, (from + r.r + 3) / 2), len = (r.r + 3 - from) / 2, pool = around(r, ang, r.r + 5);
  basin(x.c, pool, 6.5, SOLID.lava);
  x.c.block(sdEllipse(mid.x, mid.z, half, len, ang + tilt), mid, len + 2, SOLID.lava, 0.35);
}

/** Runder Raum wird zur gemauerten Halle: gerade Wände mit gekappten Ecken, Zugänge bleiben breit. */
export function hall(x: RoomCtx, ground: number, rot = x.exits[0]!): number {
  const { c, room: r } = x, half = r.r * 0.9, box = sdBox(r.x, r.z, half, half, rot, r.r * 0.36), reach = r.r + 5;
  const gates = x.plan.links.filter((l) => l.a === r || l.b === r).flatMap((l) => l.pts.filter((q) => dist(q.x, q.z, r.x, r.z) < reach + 4).map((q) => ({ ...q, h: Math.max(2.2, l.width / 2 - 0.4) })));
  c.carve(box, r, reach, ground, 0, r.id + 1);
  const outside: Sdf = (px, pz) => { const d = Math.max(0.01 - box(px, pz), hypot(px - r.x, pz - r.z) - r.r - 3); return d > 0 ? d : gates.reduce((m, q) => Math.max(m, q.h - hypot(px - q.x, pz - q.z)), d); };
  // Hinten und seitlich steht die Festungsmauer, vorn sind nur Grundmauern geblieben
  c.block(outside, r, reach, SOLID.ruin); c.tint((px, pz) => Math.max(outside(px, pz), (px - r.x + pz - r.z) * 0.7071 - r.r * 0.3), r, reach, SOLID.wall); c.paint(box, r, reach, ground);
  return half;
}

/** Gerader Gusskanal, der radial aus der Hallenwand läuft. */
export function channel(x: RoomCtx, ang: number, from: number, half = 1.1) {
  const r = x.room, len = (r.r + 1 - from) / 2, p = around(r, ang, from + len); x.c.block(sdBox(p.x, p.z, half, len, ang), p, len + 3, SOLID.lava);
}

/** Lavasichel am Raumrand zwischen den Ausgängen. */
export function crescent(x: RoomCtx, ang: number, span: number) {
  const r = x.room, ring = sdRing(r, r.r, 2.2), arc: Sdf = (px, pz) => Math.max(ring(px, pz), (Math.abs(wrapAngle(exact.atan2(px - r.x, pz - r.z) - ang)) - span) * r.r * 0.8);
  x.c.tint(sdRing(r, r.r + 3, 3.5), r, r.r + 9, SOLID.lava, 1); x.c.block(arc, r, r.r + 4, SOLID.lava, 0.4);
}

/** Nischen der Kraterarena in ungleichen Abständen, hinten dichter; Zugänge ausgespart. */
export function niches(x: RoomCtx): number[] {
  return [-1.75, -0.98, -0.3, 0.42, 1.12, 1.85, 2.75].map((a) => wrapAngle(BACK + a)).filter((a) => x.exits.every((e) => Math.abs(wrapAngle(e - a)) > 0.5));
}

export { bestAxis, lining, place, wilds } from './shared';

// ------------------------------------------------------------ Szenen
/** gerade verlegter Boden in Bühnenrichtung */
const slab = (s: Stage, hw: number, hd: number, ground: number, lz = 0) => { const p = s.w(0, lz); s.c.paint(sdBox(p.x, p.z, hw, hd, s.rot, 0.8), p, hw + hd + 1, ground); };

/** Reihe von Kettenpfählen der Sonnenkette zwischen zwei lokalen Punkten */
export function chain(s: Stage, from: [number, number], to: [number, number], n: number, scale = 1, inSolid = false) {
  const dx = to[0] - from[0], dz = to[1] - from[1], rot = exact.atan2(dx, dz);
  for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0; s.put('chain_pillar', from[0] + dx * t, from[1] + dz * t, rot, { scale, inSolid }); }
}
/** Schmiede, verlassen mitten in der Schicht: Esse, Amboss, Löschfass, fertige Klingen */
export const smithy = (s: Stage) => {
  slab(s, 4, 3.2, G.tile, -1.4); landmark(s, 'forge_ruin', -2.4, 2.4, { ground: G.tile }); s.put('table', 0.2, 1.4, 0.1); s.put('barrel', 1.9, 1.1); s.put('weapon_rack', -3.3, -1, 0.9);
  s.put('crate', 3.2, -1.6); s.put('crate', 3.3, -0.4, 0.5); s.put('urn', -1.5, 1.2); s.put('rubble', -3.3, -2.9);
};
/** Schlackenhalde: ein umgekippter Erzkarren, daneben der, der ihn zog */
export const slagHeap = (s: Stage) => {
  s.paint(3.4, G.dirt); s.put('cart', -1.9, -0.9, -0.35); s.put('rubble', 0.6, -1.4, 0, { scale: 1.3 }); s.put('rubble', 1.9, -2.1); s.put('rock', 2.6, -1); s.put('rock_large', 0.4, -3.4); s.put('lava_vent', 2.5, 0.5, 0, { scale: 0.6 }); s.put('bones', -1.6, 2.3); s.put('crate', -3.4, -2, 0.4);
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
    const lx = i * sx + s.rng.range(-jitter, jitter), lz = j * sz + s.rng.range(-jitter, jitter), d = hypot(lx, lz);
    if (d > r * from && d < r * 1.15) fn(s, lx, lz, i, j);
  }
}
/** Fliehende, die die Asche einholte: ein Strom Erstarrter, alle blicken fort vom Krater */
export const fleeing = (x: RoomCtx, away: number, from = 0.62) => field(x, away, 2.3, 2.3, from, 0.45, (s, lx, lz) => {
  if (s.rng.chance(0.26)) return;
  const kind = s.rng.weighted<PropKind>([{ w: 9, v: 'statue' }, { w: 2, v: 'statue_broken' }, { w: 1, v: 'crate' }, { w: 1, v: 'urn' }]);
  s.put(kind, lx, lz, s.rng.range(-0.25, 0.25), { scale: kind === 'crate' || kind === 'urn' ? 1 : s.rng.range(0.55, 0.72), tall: true }); // mannshoch, verdeckt auch vorn nichts
});
/** Klingengräber in Reihen, denen Stücke fehlen: jede Waffe steht für den, der sie nicht mehr trägt */
export const bladeField = (x: RoomCtx) => field(x, x.exits[0]!, 2.6, 2.9, 0.62, 0.22, (s, lx, lz, i, j) => {
  if (s.rng.chance(0.16)) return;
  const rack = (i + j * 2) % 5 === 0; s.put(rack ? 'weapon_rack' : 'gravestone', lx, lz); if (!rack && (i * 3 + j) % 7 === 0) s.put('candles', lx, lz + 0.8);
});
/** Brandwald: verkohlte Stämme, dichter zum Rand hin */
export const burntWood = (x: RoomCtx) => field(x, 0, 2.7, 2.7, 0.56, 0.7, (s, lx, lz) => { if (s.rng.chance(hypot(lx, lz) / x.room.r - 0.2)) s.put(s.rng.chance(0.85) ? 'charred_tree' : 'stump', lx, lz, 0, { scale: s.rng.range(0.9, 1.5) }); });
/** Aufgebrochenes Schlotfeld: jeder dritte Kegel atmet noch */
export const ventField = (x: RoomCtx) => field(x, 0.4, 3.4, 3.4, 0.55, 0.6, (s, lx, lz, i, j) => {
  if (s.rng.chance(0.3)) return; const live = (i + j * 2) % 3 === 0, p = s.w(lx, lz);
  const put = s.put(live ? 'lava_vent' : s.rng.pick<PropKind>(['rock', 'rock', 'obsidian']), lx, lz, 0, { scale: s.rng.range(0.7, 1.1) }); if (put && live) s.c.paint(sdCircle(p.x, p.z, 1.3), p, 3, G.ember, 0.6);
});
/** Schlotgruppe mit aufgeworfenem Gestein */
export const vents = (s: Stage) => {
  s.paint(2.6, G.ember, 1.2, 0, -1.6); s.put('lava_vent', 0, -1.2, 0, { scale: 1.3 }); s.put('lava_vent', -2.1, 0.2, 0, { scale: 0.8 }); s.put('lava_vent', 1.9, -0.1, 0, { scale: 0.7 });
  s.put('rock_large', -2.6, -2.6); s.put('rock', 1.7, -2.7); s.put('rock', 3.1, -1.4); s.put('obsidian', 0.3, -3.4, 0, { scale: 1.2 });
};
/** Obsidianfächer: im Aufspritzen erstarrte Glut */
export const obsidianFan = (s: Stage) => {
  s.paint(3.4, G.dirt, 1.4, 0, -1.4); for (let i = -3; i <= 3; i++) { const a = i * 0.42; s.put('obsidian', exact.sin(a) * 3.4, -3.2 + exact.cos(a) * 2.4, a, { scale: 1.45 - Math.abs(i) * 0.2 }); }
  s.put('obsidian', 0, -2.6, 0, { scale: 1.6 }); s.put('bones', 0.9, 0.9);
};
/** Ankerstelle der Sonnenkette mit Gebetsresten */
export const chainAnchor = (s: Stage) => {
  slab(s, 3.2, 2.6, G.tile, -1.4); s.put('chain_pillar', 0, -2, 0, { scale: 1.5 }); chain(s, [-2.9, -2.4], [-2.9, 0.4], 2, 0.8); chain(s, [2.9, -2.4], [2.9, 0.4], 2, 0.8);
  s.put('candles', -1.2, -0.2); s.put('candles', 1.1, -0.1); s.put('rune_stone', 0, 0.6, 0, { scale: 0.7 }); s.put('urn', -1.5, -2.9); s.put('urn', 1.6, -3);
};
/** Ausgebranntes Wohnhaus der Schmiedefamilien */
export const burntHouse = (s: Stage) => {
  slab(s, 3.8, 3.4, G.dirt, -1.6); landmark(s, 'house_ruin', -2.6, 2.8, { ground: G.dirt }); s.put('charred_tree', -4.8, 0.3); s.put('charred_tree', 5, -2.2, 0, { scale: 1.2 }); s.put('barrel', 2.5, 0.9); s.put('urn', -1.5, 0.8); s.put('urn', -2, 0.3); s.put('fence', 4.4, 0.8, 1.4); s.put('bones', 0.6, 1.2);
};
/** Feuerstelle der Ascheschamanen */
export const shamanFire = (s: Stage) => {
  s.paint(3, G.dirt, 1.2, 0, -0.6); s.paint(1.3, G.ember, 0.4, 0, -0.4); s.put('brazier', 0, -0.4, 0, { scale: 1.2 }); s.ring('skull_pile', 5, 2.3, { from: 1.4, to: 4.9 }); s.put('rune_stone', -2.9, -2, 0.5); s.put('rune_stone', 2.9, -2, -0.5); s.put('banner_torn', 0, -3.1); s.put('bones', 1.3, 1); s.put('cage', 3.4, 0, -0.6);
};
/** Verkohltes Wäldchen, ein Stamm liegt quer */
export const charredGrove = (s: Stage) => {
  s.paint(3.6, G.dirt, 1.6); for (const [x, z, k] of [[-2.8, -2, 1.2], [-1, -3.3, 1.4], [1.2, -2.6, 1.1], [3.1, -1.9, 1.3], [-3.4, 0.2, 0.9], [2.6, 0.4, 0.8]] as const) s.put('charred_tree', x, z, s.rng.range(0, TAU), { scale: k });
  s.put('log', -0.4, -1, 1.3); s.put('stump', 1.3, -0.3); s.put('roots', -1.8, 0.4, 0, { collide: 0 });
};
/** Vorposten der Aschewacht über dem Lavastrom */
export const watchpost = (s: Stage) => {
  slab(s, 3.8, 3, G.stone, -1.8); landmark(s, 'tower_ruin', -2.8, 2.6, { lx: -0.6, scale: 0.9, ground: G.stone }); s.put('brazier', 2.3, -0.8); s.put('banner_torn', 2.6, -3); s.put('weapon_rack', -3.6, -0.9, 0.8); s.put('crate', 3.3, -1.9); for (const i of [-1, 1]) s.put('fence', i * 1.6 - 0.5, 1.1); s.put('bones', 1.2, 1.8);
};
/** Riesenrippen, freigelegt von Knochensuchern */
export const ribDig = (s: Stage) => {
  carcass(s, -3.2, 1.4, 0, 0); digSite(s);
};
/** Grabungsplatz der Knochensucher: Werktisch, Licht, sortierte Funde */
export const digSite = (s: Stage) => {
  s.paint(3.4, G.dirt, 1.4, 0, 0.6); s.put('table', -2.4, 1.4, 0.3); s.put('lantern', -3.7, 0.9); s.put('crate', 1.9, 1.3, 0.3); s.put('crate', 3, 0.9, -0.2); s.put('bones', 0.2, 1.8); s.put('skull_pile', 3.2, 2.1);
};
/** Gerippe der Länge nach an der Rückwand. Die Rippen ragen 2,5 m (mal Größe) nach beiden Seiten; der Schädel (Fassung 1) liegt auf der offenen Seite. */
export function carcass(s: Stage, lz: number, scale: number, lx = 0, variant = 1) {
  const c = s.c, room = (k: number) => { let n = 0; for (const [a, b] of [[3, 0], [4, 0.6], [4, -0.6], [2, 1.5]] as const) { const q = s.w(lx + k * a * scale, lz + b * scale); if (c.clear(q.x, q.z, 0.8)) n++; } return n; }, side = room(1) >= room(-1) ? 1 : -1, n = c.props.length;
  if (!landmark(s, 'giant_ribs', lz, 1, { rot: side * 1.57, scale, lx })) return false;
  const rib = c.props[n]!; if (rib.kind !== 'giant_ribs') return false; rib.variant = variant;
  // Schädel und Rippenenden halten Helden auf Abstand
  for (const [t, r] of variant ? [[3.3, 1.1], [1.6, 0.7], [-1.7, 0.7]] : [[2, 0.7], [-2, 0.7]]) { const d = t! * rib.scale; c.prop('bones', rib.x + exact.sin(rib.rot) * d, rib.z + exact.cos(rib.rot) * d, { collide: r! * rib.scale * 0.8, inSolid: true, scale: 0.8 }); }
  return true;
}
/** Nichts wächst durch ein Gerippe: räumt Bäume und Felsen, die der Randbewuchs zwischen die Rippen setzt. */
export function clearRibs(c: MapCanvas) {
  const ribs = c.props.filter((p) => p.kind === 'giant_ribs'), wild = new Set<PropKind>(['charred_tree', 'log', 'rock', 'rock_large', 'obsidian']);
  c.removeProps((p) => wild.has(p.kind) && ribs.some((q) => { const dx = p.x - q.x, dz = p.z - q.z, s = exact.sin(q.rot), k = exact.cos(q.rot), along = (dx * s + dz * k) / q.scale; return Math.abs(dx * k - dz * s) < 2.7 * q.scale && along > -3.6 && along < (q.variant % 2 ? 5 : 3.6); }));
}
/** Der Himmelswal: Schädel, Brustkorb und Schwanz liegen als ein Leib quer hinten im Raum. */
export function whale(x: RoomCtx) {
  const { c, room } = x, r = room.r, k = 1.5, me = room.id + 1; let best = x.at(BACK, r * 0.6), least = Infinity;
  // Lage des Rumpfs suchen: hinten im Bild, neben den Wegen, möglichst frei im Raum, Schädel eher zur Mitte
  for (const o of [0, 0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2]) for (const d of [0.45, 0.6, 0.75]) for (let h = 0; h < 16; h++) {
    const q = around(room, BACK + o, r * d), t = new Stage(c, x.rng, q.x, q.z, (h / 16) * TAU, room.id); let bad = Math.abs(o) * 1.5;
    for (const lz of [-3.6, -1.8, 0, 1.8, 3.6, 5.4, 6.8]) for (const lx of lz < 4 ? [-2.6, 0, 2.6] : [-1.4, 1.4]) { const g = t.w(lx, lz), i = c.idx(g.x, g.z); bad += !c.inside(g.x, g.z, 5) || (c.owner[i] && c.owner[i] !== me) ? 4 : c.lane[i] ? 2.4 : c.solid[i] ? 0.9 : dist(g.x, g.z, room.x, room.z) < r * 0.36 ? 1.2 : 0; }
    const nose = t.w(0, 6), back = t.w(0, -8); bad += (dist(nose.x, nose.z, room.x, room.z) - dist(back.x, back.z, room.x, room.z)) * 0.12;
    if (bad < least && c.clear(q.x, q.z, k + 0.1, { solid: true })) { least = bad; best = t; }
  }
  best.paint(5, G.dirt, 1.6);
  const part = (lx: number, lz: number, turn: number, scale: number, variant: number) => {
    const t = best.sub(lx, lz, turn); if (!t.put('giant_ribs', 0, 0, 0, { scale, variant, inSolid: true, tall: true })) return false;
    for (const [d, q] of variant ? [[3.3, 1.1], [1.6, 0.7], [-1.7, 0.7]] : [[2, 0.7], [-2, 0.7]]) t.put('bones', 0, d! * scale, 0, { collide: q! * scale * 0.8, inSolid: true, scale: 0.8 });
    // Nische im Gestein, damit der Fels den Leib nicht zerschneidet
    for (const d of [-2.4, 0, 2.4]) { const q = t.w(0, d * scale), own = (i: number) => c.owner[i] === me; let ok = true; c.each(sdCircle(q.x, q.z, 2.6 * scale + 1.8), q, 8, 0, (i) => { if (!c.solid[i] && !own(i)) ok = false; }); if (ok) c.each(sdCircle(q.x, q.z, 2.6 * scale), q, 5, 0.3, (i) => { if (c.solid[i] && c.fill[i] !== SOLID.lava) { c.solid[i] = 0; c.fill[i] = SOLID.none; c.ground[i] = G.ash; c.owner[i] = me; } }); }
    return true;
  };
  const bend = x.rng.chance(0.5) ? 1 : -1; if (part(0, 0, 0, k, 1) && part(bend * 0.8, -8.1, -bend * 0.2, 1.15, 0)) part(bend * 2.6, -13.4, -bend * 0.42, 0.75, 0);
}
/** Strafpfähle: hier wurden Sklaven der Essen angekettet */
export const chainGang = (s: Stage) => {
  s.paint(3.2, G.dirt); chain(s, [-3, -2.4], [3, -2.4], 3); s.put('cage', -1.5, -0.8, 0.2); s.put('cage', 1.6, -0.9, -0.2); s.put('bones', 0, -1.2); s.put('bones', -2.7, 0.6); s.put('skull_pile', 3, -0.3);
};
/** Lager unter einer Rippe, die mehr Wind abhält als jede Mauer */
export const ribShelter = (s: Stage) => {
  s.paint(4, G.dirt, 1.4); carcass(s, -2.8, 1.5); s.put('crate', 1.7, 1.6, 0.3); s.put('barrel', 2.7, 1.4); s.put('lantern', -1.9, 1.6); s.put('bones', 0.2, 1.7);
};
/** Zelt und Karren der Rastenden, abseits vom Gerippe */
export const campGear = (s: Stage) => {
  s.paint(3, G.dirt, 1.2); landmark(s, 'tent', -0.6, 1.3, { lx: -1.6, rot: 0.3 }); s.put('cart', 2, -1, 0.25); s.put('barrel', 0.5, -1.4); s.put('barrel', 3.6, -1); s.put('weapon_rack', -3.9, -0.2, 0.4);
};
/** Gussgrube: eine lange Form, die letzte Schmelze blieb darin */
export const mouldPit = (s: Stage) => {
  slab(s, 3.6, 2.8, G.tile, -1.4); { const p = s.w(0, -1.9); s.c.paint(sdBox(p.x, p.z, 2.4, 1, s.rot, 0.6), p, 5, G.ember); }
  s.put('chain_pillar', -3.6, -2.6); s.put('chain_pillar', 3.6, -2.6); s.put('crate', -1.1, -3.4); s.put('crate', 1.1, -3.4); s.put('barrel', 3.2, 0.4); s.c.light(s.x, s.z, '#ff6a22', 10, 8, 0.6, 0.2);
};
/** Ein paar Erstarrte, mitten in der Bewegung */
export const fleeingFew = (s: Stage) => { for (const [x, z, r] of [[-1.8, -1.2, 0.4], [0.2, -2, -0.2], [2, -1, 0.7], [0.9, 0.2, 0.1]] as const) s.put('statue', x, z, r, { scale: s.rng.range(0.58, 0.7), tall: true }); s.put('urn', -0.7, 0.1); };
