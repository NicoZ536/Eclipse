/** Valtheris: Ruinenstadt mit Königsstraßen, Höfen, Kanal und einem Riss, der bis zum Thron reicht. */
import { TAU, dist } from '../../../../core/math';
import { GROUND, SOLID, sdBox, sdCircle, type MapCanvas, type Pt } from '../canvas';
import { sample, type GenLink, type GenRoom, type Plan } from '../plan';
import { vaultAngle } from '../populate';
import * as S from '../scenes';
import { RoomCtx } from '../stage';
import { scatter } from './shared';
import type { RegionGen, RoomModule } from './types';
import * as V from './valtheris_scenes';
import { Court, QUARTER, VIOLET } from './valtheris_scenes';

const G = GROUND;
const octDist = (u: number, v: number) => Math.max(Math.abs(u), Math.abs(v), (Math.abs(u) + Math.abs(v)) * 0.7071);
/** Achteck mit gleich langen Seiten */ const OCT = 0.586;
/** Hof mit Belag und steinernem Randstreifen */
const yard = (ground: number, border = 1) => (x: RoomCtx) => new Court(x).pave((_u, _v, wall) => (wall < border ? G.stone : ground));
/** Laufgänge von den Türen zur Mitte */
const aisles = (x: RoomCtx, half: number, ground: number) => { for (const l of x.plan.links) if (l.kind !== 'secret' && (l.a === x.room || l.b === x.room)) street(x.c, bends(l.pts), half, (i) => { if (!x.c.solid[i] && x.c.owner[i] === x.room.id + 1) x.c.ground[i] = ground; }); };
/** Schachbrett aus Platten von `n` Metern */
const checks = (x: RoomCtx, n: number, border: number) => new Court(x).pave((u, v, wall) => (wall < border ? G.stone : (Math.floor(u / n + 100) + Math.floor(v / n + 100)) % 2 ? G.tile : G.stone));
/** Fackeln oder Banner an den Wänden */
const hang = (h: Court, step: number, margin: number, kinds: ('torch' | 'banner' | 'banner_torn' | 'brazier' | 'pillar' | 'pillar_broken' | 'vines')[], light?: string) => h.run(step, 0.7, margin, (s, i, k) => s.put(kinds[(i + k) % kinds.length]!, 0, 0, 0, light ? { light } : {}));

const fights: RoomModule[] = [
  {
    // Hier schworen die Ritter; ihre Statuen knien noch immer vor dem Schwurstein.
    name: 'Platz der Schwüre', core: 1.7,
    shape: (x) => { const h = new Court(x); h.octagon(); h.pave((u, v) => { const d = octDist(u, v); return d < 2.6 ? G.moss : d < 5 ? G.tile : d < 6 ? G.stone : d < 8 ? G.tile : null; }); },
    dress: (x) => {
      const h = new Court(x), r = Math.min(h.hw, h.hd);
      x.mid(x.rng.pick([0, QUARTER])).put('obelisk', 0, 0, 0, { scale: 1.5 }); x.mid().ring('candles', 4, 2.4, { from: 0.4, collide: 0 });
      for (let i = 0; i < 8; i++) { const a = (i + 0.5) * (TAU / 8), s = x.at(a, r - 2.4); s.put(i % 4 === 1 ? 'statue_broken' : 'statue', 0, 0, 0, { scale: 1.15 }); s.put('urn', -1.4, -0.3); s.put(i % 2 ? 'brazier' : 'banner_torn', 1.5, -0.5); x.at(a, 7.6).put('rune_stone', 0, 0); }
    },
  },
  {
    name: 'Garnison der Nachtwache', shape: yard(G.dirt, 2),
    dress: (x) => { const h = new Court(x); h.corners(V.bivouac, V.armoury, V.drill, V.watchPost); const s = h.head(1.4); if (s) { s.put('table', 0, 0); s.put('weapon_rack', -2.2, -0.4); s.put('weapon_rack', 2.2, -0.4); } hang(h, 5, 8.5, ['banner', 'torch']); },
  },
  {
    name: 'Die Verstummte Bibliothek',
    shape: (x) => { yard(G.wood, 2)(x); aisles(x, 2, G.tile); },
    dress: (x) => { const h = new Court(x); h.corners(V.stacks, V.readingRoom, V.stacks, V.fallenShelves); h.run(1.8, 0.85, 1, (s, i) => { if (i % 7 === 6) s.put('candles', 0, 0.2); else s.put('bookshelf', 0, 0); }); },
  },
  {
    name: 'Marktgasse der Tuchweber', core: 1.9, shape: (x) => { yard(G.stone)(x); x.mid().paint(4.6, G.tile, 0); },
    dress: (x) => { const h = new Court(x); x.mid(QUARTER * x.rng.int(0, 3)).put('well', 0, 0, 0, { scale: 1.1 }); h.corners(V.clothStall, V.potterStall, V.wineStall, V.strandedCart); h.run(3.2, 0.8, 8, (s, i) => s.put(i % 3 === 0 ? 'banner_torn' : i % 3 === 1 ? 'crate' : 'barrel', 0, 0)); },
  },
  {
    name: 'Die Gräberterrasse', shape: yard(G.grass, 1),
    dress: (x) => { const h = new Court(x); h.corners(V.tombRows, V.mausoleum, V.tombRows, V.openedGrave); h.run(1.5, 0.5, 8.2, (s) => s.put('fence', 0, 0)); const s = h.head(1.9); if (s) { s.put('statue', 0, 0, 0, { scale: 1.2 }); s.put('brazier', -2, 0.2, 0, { light: VIOLET }); s.put('brazier', 2, 0.2, 0, { light: VIOLET }); } },
  },
  {
    // Die Glocke schlug am Tag der Finsternis dreizehnmal, dann brach der Turm.
    name: 'Der Geborstene Glockenturm', core: 3.6,
    shape: (x) => { yard(G.stone)(x); x.mid().paint(6.2, G.tile, 0); x.mid().paint(3.6, G.moss, 0.6); },
    dress: (x) => {
      const h = new Court(x), fall = x.rng.pick([1, 3, 5, 7]) * (Math.PI / 4); x.mid(fall).put('tower_ruin', 0, 0, 0, { scale: 1.12 });
      const s = x.at(fall, 8.4); s.paint(2.6, G.dirt, 1); s.put('chain_pillar', 0.2, -0.6, 0.5); s.put('wall_ruin', -2, 0.2, 0.6); s.put('wall_ruin', 2.1, -0.4, -0.5); s.put('rubble', 0.4, 1); s.put('rubble', -1, -2, 0.7); s.put('rubble', 1.4, -2.4, 0.2);
      h.corners(V.collapsedHouse, V.heroStatue, V.cloister, V.townhouse); hang(h, 6, 8.5, ['vines', 'torch']);
    },
  },
  {
    name: 'Der Zisternenhof', core: 4.2,
    shape: (x) => { const h = new Court(x), { x: cx, z: cz } = x.room; h.pave((u, v) => { const d = octDist(u, v); return d < 5.6 ? G.stone : d < 7 ? G.tile : null; }); x.c.block(sdBox(cx, cz, 4.2, 4.2, 0, 4.2 * OCT), x.room, 6, SOLID.water); },
    dress: (x) => {
      const h = new Court(x); x.mid(QUARTER).put('statue_broken', 0, 0, 0, { inSolid: true, scale: 1.3 }); for (let i = 0; i < 5; i++) x.at(i * 1.26 + 0.3, 3).put('reeds', 0, 0, 0, { inSolid: true, collide: 0 });
      for (let i = 0; i < 12; i++) x.at((i + 0.5) * (TAU / 12), 7.9).put(i % 5 === 2 ? 'pillar_broken' : 'pillar', 0, 0);
      h.corners(V.orchard, V.fountain, V.orchard, V.cloister); hang(h, 5, 8.5, ['torch', 'vines']);
    },
  },
  {
    // Zwei Häuserzeilen sind samt Bewohnern in der Tiefe verschwunden.
    name: 'Das Eingesunkene Viertel',
    shape: (x) => {
      const h = new Court(x), f = x.rng.pick([1, -1]), { x: cx, z: cz } = x.room; yard(G.dirt, 1)(x);
      for (const k of [1, -1]) { const p = { x: cx + k * h.hw, z: cz + k * f * h.hd }; x.c.paint(sdCircle(p.x, p.z, 9.5), p, 13, G.corrupted, 1.6); h.mask(sdCircle(p.x, p.z, 7.2), SOLID.void, 1.5); }
    },
    dress: (x) => { const h = new Court(x); h.corners(V.collapsedHouse, V.townhouse, V.breach, V.breach); h.run(4, 0.9, 3, (s, i) => s.put(i % 2 ? 'wall_ruin' : 'rubble', 0, 0)); x.rim(10, 8.3, (s, i) => s.put(i % 3 ? 'rubble' : 'crystal_violet', 0, 0, 0, { scale: 0.8 })); },
  },
  {
    name: 'Allee der Hundert Könige',
    shape: (x) => { new Court(x).pave((u, v, wall) => (wall < 1 ? G.stone : Math.abs(u) < 4 ? G.tile : Math.abs(u) < 7.5 ? G.stone : G.grass)); },
    dress: (x) => {
      const h = new Court(x);
      for (const u of [-1, 1]) for (let i = 0; i < 6; i++) { const v = (i - 2.5) * (h.hd - 1.6) / 2.5, s = h.at(u * 5.9, v, -u * QUARTER); if (Math.abs(v) < 3) continue; s.put((i * 5 + u) % 4 === 1 ? 'statue_broken' : 'statue', 0, 0, 0, { scale: 1.1 }); s.put('pillar', 0, -3.2); s.put(i % 2 ? 'bush' : 'urn', 0, -1.7); }
      h.run(4.4, 0.7, 2.5, (s, i) => s.put(i % 2 ? 'brazier' : 'banner', 0, 0));
    },
  },
];

const keys: RoomModule[] = [
  {
    name: 'Gerichtshof der Stummen Richter',
    shape: (x) => { checks(x, 3, 2); x.mid().paint(2.6, G.corrupted, 0.5); },
    dress: (x) => {
      const h = new Court(x), s = h.head(2.2);
      if (s) { s.put('statue', 0, -0.9, 0, { scale: 1.3 }); for (const k of [-1, 1]) { s.put('table', k * 2, 0.5); s.put('statue', k * 3.4, -1, 0); s.put('brazier', k * 3.6, 1.2, 0, { light: VIOLET }); s.put('banner', k * 1.7, -1.7); } s.put('stairs', 0, 1.7); }
      h.corners(s ? V.armoury : V.tribunal, V.dungeonCages, V.benches, V.benches); hang(h, 4.4, 8.4, ['banner', 'pillar']);
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) h.at(a * 4.9, b * 4.9).put('pillar', 0, 0);
    },
  },
  {
    // Der Hofastronom sah die Eclipse kommen. Man ließ ihn die Uhren zerschlagen.
    name: 'Sternwarte des Hofastronomen', core: 2.1,
    shape: (x) => { const h = new Court(x); h.octagon(); h.pave((u, v) => { const d = Math.hypot(u, v); return d < 3 ? G.corrupted : d < 5 ? G.tile : d < 6 ? G.corrupted : d < 9 ? G.tile : G.stone; }); },
    dress: (x) => {
      const h = new Court(x), r = Math.min(h.hw, h.hd); x.mid(QUARTER * x.rng.int(0, 3)).put('monolith', 0, 0, 0, { scale: 1.3 });
      for (let i = 0; i < 12; i++) x.at((i / 12) * TAU, 7.8).put(i % 3 ? 'rune_stone' : 'crystal_violet', 0, 0);
      for (let i = 0; i < 4; i++) { const s = x.at((i + 0.5) * QUARTER, r - 1.7); if (i % 2) { s.put('eclipse_shard', 0, 0); s.put('chain_pillar', -2.2, 0.1); s.put('chain_pillar', 2.2, 0.1); } else { s.put('table', 0, 0.8); s.put('bookshelf', -1.9, 0); s.put('bookshelf', 1.9, 0); s.put('candles', 0, -0.4); } }
    },
  },
  {
    name: 'Gruft der Schwurträger', core: 1.7,
    shape: (x) => { yard(G.stone)(x); const h = new Court(x); h.pave((u, v) => (octDist(u, v) < 4 ? G.tile : null)); x.mid().paint(1.9, G.corrupted, 0.4); },
    dress: (x) => {
      const h = new Court(x); x.mid(QUARTER * x.rng.int(0, 3)).put('altar', 0, 0, 0, { scale: 1.1 }); x.mid(QUARTER / 2).ring('candles', 4, 1.7, { collide: 0, light: VIOLET });
      h.corners(V.crypts, V.crypts, V.crypts, V.openedGrave); const s = h.head(1.6); if (s) { s.put('statue', 0, 0, 0, { scale: 1.4 }); s.put('coffin', -2.2, 0.2, QUARTER); s.put('coffin', 2.2, 0.2, QUARTER); }
      h.run(4, 0.9, 9, (t, i) => t.put(i % 2 ? 'brazier' : 'pillar', 0, 0, 0, { light: VIOLET }));
    },
  },
];

/** Richtung (0..3), die vom Bossraum aus am weitesten von allen Zugängen und Räumen weg liegt. */
function throneSide(x: RoomCtx): number {
  const { room: r, plan: p } = x; let best = 0, score = -Infinity;
  for (let k = 0; k < 4; k++) { const a = k * QUARTER, q = { x: r.x + Math.sin(a) * (r.r + 9), z: r.z + Math.cos(a) * (r.r + 9) }; let s = Math.min(...x.exits.map((e) => 1 - Math.cos(e - a))) * 30; for (const o of p.rooms) if (o !== r) s += Math.min(0, dist(o.x, o.z, q.x, q.z) - o.r - 12); if (s > score) { score = s; best = k; } }
  return best;
}
const boss: RoomModule = {
  name: 'Der Königshof',
  shape: (x) => {
    const { c, room: r } = x, k = throneSide(x), a = k * QUARTER, at = (d: number) => ({ x: r.x + Math.sin(a) * d, z: r.z + Math.cos(a) * d }), n = at(r.r + 1.5);
    c.carve(sdBox(n.x, n.z, 5, 3.5, a), n, 8, G.tile, 0, r.id + 1);
    new Court(x).pave((u, v) => { const d = octDist(u, v); if (d < 3) return G.corrupted; if (d < 4) return G.stone; if (d < 5) return G.corrupted; if (d < 11) return (Math.floor(u / 3 + 60) + Math.floor(v / 3 + 60)) % 2 ? G.tile : G.stone; return d < 12 ? G.corrupted : d < 14 ? G.tile : G.stone; });
  },
  dress: (x) => {
    const r = x.room.r, k = throneSide(x), t = x.at(k * QUARTER, r + 1.9);
    t.put('statue_giant', 0, 0, 0, { scale: 1.05 }); for (const m of [-1, 1]) { t.put('banner', m * 3.3, -0.4, 0, { scale: 1.3 }); t.put('brazier', m * 3.9, 2.6, 0, { scale: 1.2, light: VIOLET }); } t.put('stairs', 0, 3.2);
    const far = (a: number) => x.exits.every((e) => Math.cos(e - a) < 0.93) && Math.cos(a - k * QUARTER) < 0.93;
    // Kettenpfeiler in den Ecken des Achtecks halten, was unter dem Hof liegt
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) * (TAU / 8), s = x.at(a, r - 1.1); s.put('chain_pillar', 0, 0, 0, { scale: 1.2 }); for (const m of [-1, 1]) s.put('banner_torn', m * 1.9, -0.2); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; if (!far(a)) continue; const s = x.at(a, r - 1.7); s.put(i % 3 ? 'statue_broken' : 'statue', 0, 0, 0, { scale: 1.2 }); s.put('brazier', -2.3, -0.2, 0, { light: i % 2 ? VIOLET : '#ffa04e' }); s.put(i % 2 ? 'eclipse_shard' : 'crystal_violet', 2.3, -0.4); }
    x.rim(20, r - 2.8, (s, i) => s.put(i % 4 === 0 ? 'skull_pile' : i % 4 === 2 ? 'rubble' : 'bones', 0, 0, 0, { collide: 0, scale: 0.8 }), 0.35);
  },
};
const start: RoomModule = {
  // Das Tor fiel hinter den letzten Flüchtlingen zu und ist seither nie wieder aufgegangen.
  name: 'Das Königstor',
  shape: (x) => { const { c, room: r } = x, k = opposite(x), a = k * QUARTER, p = { x: r.x + Math.sin(a) * (r.r + 1), z: r.z + Math.cos(a) * (r.r + 1) }; c.carve(sdBox(p.x, p.z, 4, 3, a), p, 7, G.tile, 0, r.id + 1); new Court(x).pave((u, v, _w, now) => (octDist(u, v) < 5 || now === G.tile ? G.tile : null)); },
  dress: (x) => {
    const e = x.exits[0]!, k = opposite(x), r = x.room.r, g = x.at(k * QUARTER, r + 1.6); g.put('gatehouse', 0, -1.7, 0, { inSolid: true }); for (const m of [-1, 1]) { g.put('torch', m * 3.2, 0.4); g.put('rubble', m * 3, 2.2, 0, { scale: 0.8 }); }
    x.at(e, r - 0.6).put('arch_broken', 0, 0, 0, { onLane: true, scale: 1.4 });
    for (const m of [-1, 1]) { const s = x.at(k * QUARTER + Math.PI + m * 0.74, r + 0.6); s.put('statue', 0, 0, 0, { scale: 1.2 }); s.put('brazier', m * 1.8, 0.2); const t = x.at(k * QUARTER + m * 0.78, r + 0.4); t.put(m > 0 ? 'cart' : 'wall_ruin', 0, 0, 0.4); t.put('crate', 1.6, -0.4); t.put('banner_torn', -1.6, 0); }
  },
};
function opposite(x: RoomCtx) { let best = 0, s = 2; for (let k = 0; k < 4; k++) { const v = Math.max(...x.exits.map((e) => Math.cos(e - k * QUARTER))); if (v < s) { s = v; best = k; } } return best; }

// ------------------------------------------------------------ Gelände
/** Freie Schneise quer durch die Stadt: [Achse, Lage]; je weniger Räume sie streift, desto besser. */
function lanes(c: MapCanvas, p: Plan): { alongZ: boolean; at: number; cost: number }[] {
  const out: { alongZ: boolean; at: number; cost: number }[] = [];
  for (const alongZ of [true, false]) for (let at = 18; at < (alongZ ? p.w : p.h) - 18; at++) {
    let cost = Math.abs(at / (alongZ ? p.w : p.h) - 0.5) * 2 + c.rng.range(0, 0.6);
    for (const r of p.rooms) cost += Math.max(0, r.r + 8 - Math.abs((alongZ ? r.x : r.z) - at)) * 2;
    out.push({ alongZ, at, cost });
  }
  return out.sort((a, b) => a.cost - b.cost);
}
function land(c: MapCanvas, p: Plan) {
  layRoads(p);
  const { w, h, boss: b } = p, list = lanes(c, p), canal = list[0]!, rift = list.find((l) => l.alongZ !== canal.alongZ ? l.cost < 4 : Math.abs(l.at - canal.at) > 26) ?? list[1]!;
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
    const i = z * w + x, u = canal.alongZ ? x + 0.5 : z + 0.5, border = Math.min(x, z, w - 1 - x, h - 1 - z);
    // Verwilderte Gärten zwischen den Vierteln, Stadtmauer außen, dann Kanal und Riss; Rauschen nur, wo es etwas entscheidet
    if (border < 5) c.fill[i] = SOLID.wall; else if (c.noise(x, z, 34, 41) > 0.7) c.fill[i] = SOLID.forest;
    if (Math.abs(u - canal.at) < 4) c.fill[i] = SOLID.water;
    const v = (rift.alongZ ? x : z) - rift.at, taper = Math.max(0, Math.abs(rift.alongZ ? z - b.z : x - b.x) - 70) * 0.25;
    if (Math.abs(v) < 14 && Math.abs(v + (c.noise(x, z, 26, 43) - 0.5) * 7) < 5.5 + (c.noise(x, z, 17, 42) - 0.5) * 9 - taper) c.fill[i] = SOLID.void;
    const court = octDist(x + 0.5 - b.x, z + 0.5 - b.z) - b.r; if (court < 4 || (court < 10 && court < 7 + (c.noise(x, z, 9, 44) - 0.5) * 6)) c.fill[i] = SOLID.void;
  }
}

// ------------------------------------------------------------ Straßen
const HALF = { main: 4, side: 3, secret: 2 } as const;
/** halbe Kantenlänge, die ein Hof höchstens einnimmt */ const extent = (r: GenRoom) => (r.slot === 'boss' || r.slot === 'start' || r.slot === 'secret' ? r.r : Math.min(13, r.r * 1.06));
/** Abstand eines Punkts von der Mauer eines Hofs */ const outside = (r: GenRoom, q: Pt) => Math.max(Math.abs(q.x - r.x), Math.abs(q.z - r.z)) - extent(r);
/** Mögliche rechtwinklige Verläufe: gerade Flucht, Versatz mitten zwischen den Höfen, einfacher Knick. */
function courses(a: GenRoom, b: GenRoom, half: number): Pt[][] {
  const out: Pt[][] = [];
  for (const swap of [false, true]) {
    const pt = (u: number, v: number): Pt => (swap ? { x: v, z: u } : { x: u, z: v }), [au, av, bu, bv] = swap ? [a.z, a.x, b.z, b.x] : [a.x, a.z, b.x, b.z], dir = Math.sign(bu - au);
    const from = au + dir * extent(a), to = bu - dir * extent(b), gap = (to - from) * dir;
    if (gap > 3 && Math.abs(av - bv) <= (half < 4 ? 10 : 8)) { const v = Math.round((av + bv) / 2); out.push([pt(au, av), pt(au, v), pt(bu, v), pt(bu, bv)]); }
    if (gap > half * 2 + 3 && Math.abs(av - bv) > 8) for (const o of [0, 4, -4]) { const m = Math.round((from + to) / 2) + o; if (Math.min((m - from) * dir, (to - m) * dir) >= half + 1.5) out.push([pt(au, av), pt(m, av), pt(m, bv), pt(bu, bv)]); }
    out.push([pt(au, av), pt(bu, av), pt(bu, bv)]);
  }
  return out;
}
/** Lage der Siegelkammern: gleiche Suche wie in populate.ts (dort schon vor dem Gelände festgelegt), damit keine Straße sie anschneidet. */
function vaultSpots(p: Plan): Pt[] {
  return p.rooms.filter((r) => r.tags.includes('seal')).map((r) => { const a = vaultAngle(p, r); return a === null ? r : { x: r.x + Math.sin(a) * (r.r + 5.5), z: r.z + Math.cos(a) * (r.r + 5.5) }; });
}
/** Kosten eines Verlaufs im bisherigen Netz; ab HARD stört er ein Tor, einen Hof oder eine Kammer. */
const HARD = 30;
function toll(p: Plan, l: GenLink, line: Pt[], vaults: Pt[]): number {
  const { a, b } = l, half = HALF[l.kind], straight = line.length === 4 && dist(a.x, a.z, line[1]!.x, line[1]!.z) < 5.5 && dist(b.x, b.z, line[2]!.x, line[2]!.z) < 5.5; let cost = line.length * 2;
  for (let k = 1; k < line.length; k++) for (const q of sample([line[k - 1]!, line[k]!], 2)) {
    cost += 0.4; if (Math.min(q.x, q.z, p.w - q.x, p.h - q.z) < half + 6) cost += 40;
    for (const r of p.rooms) { // Straßen laufen nicht an Mauern entlang, auch nicht an den eigenen
      const own = r === a ? k === 1 || straight : r === b && (k === line.length - 1 || straight), o = half + 2 - outside(r, q); if (!own && o > 0) cost += o * 12;
    }
    for (const v of vaults) { const d = Math.max(Math.abs(v.x - q.x), Math.abs(v.z - q.z)) - half - 5; if (d < 0) cost += 60 - d * 10; }
    const door = Math.min(outside(a, q), outside(b, q)); if (door <= 0) continue;
    for (const o of p.links) { // Parallelen kosten wenig, Einmündungen direkt vor einem Tor viel, Geheimgänge bleiben für sich
      if (o === l) continue; let near = Infinity; const wide = half + HALF[o.kind] + 2;
      for (const n of o.trail) near = Math.min(near, Math.max(Math.abs(n.x - q.x), Math.abs(n.z - q.z)));
      if (near < wide) cost += l.kind === 'secret' || o.kind === 'secret' ? 40 : near > 1.5 && door < 5.5 ? 6 : 1.2;
    }
  }
  return cost;
}
/** Legt das Straßennetz fest: gerade Fluchten, Abstand zu fremden Höfen, möglichst wenige Parallelen. */
function layRoads(p: Plan) {
  const vaults = vaultSpots(p), choices = new Map(p.links.map((l) => [l, courses(l.a, l.b, HALF[l.kind])])); let best = Infinity, lines: Pt[][] = [];
  for (const kinds of [['main', 'side', 'secret'], ['side', 'secret', 'main'], ['secret', 'main', 'side']] as const) {
    const order = kinds.flatMap((k) => p.links.filter((l) => l.kind === k)), found = new Map<GenLink, Pt[]>(); let total = 0, worst = 0;
    for (const l of p.links) l.trail = [];
    for (let pass = 0; pass < 3; pass++) {
      total = worst = 0;
      for (const l of order) {
        let low = Infinity; for (const line of choices.get(l)!) { const t = toll(p, l, line, vaults); if (t < low) { low = t; found.set(l, line); } }
        l.trail = sample(found.get(l)!, 2).filter((q) => outside(l.a, q) > 0 && outside(l.b, q) > 0); total += low; worst = Math.max(worst, low - l.trail.length);
      }
    }
    if (total < best) { best = total; lines = p.links.map((l) => found.get(l)!); }
    if (worst < HARD) break;
  }
  p.links.forEach((l, i) => { l.pts = sample(lines[i]!, 2); l.width = HALF[l.kind] * 2; l.trail = l.pts.filter((q) => outside(l.a, q) > 0 && outside(l.b, q) > 0); });
}
/** Eckpunkte eines Straßenzugs */
const bends = (pts: Pt[]): Pt[] => pts.filter((q, i) => { const p = pts[i - 1], n = pts[i + 1]; return !p || !n || Math.abs((q.x - p.x) * (n.z - q.z) - (q.z - p.z) * (n.x - q.x)) > 0.01; });
/** Zellen eines rechtwinkligen Straßenzugs mit scharfen Ecken. */
function street(c: MapCanvas, line: Pt[], half: number, fn: (i: number) => void) {
  for (let k = 1; k < line.length; k++) { const a = line[k - 1]!, b = line[k]!, m = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, hw = Math.abs(a.x - b.x) / 2 + half, hd = Math.abs(a.z - b.z) / 2 + half; c.each(sdBox(m.x, m.z, hw, hd), m, Math.max(hw, hd) + 1, 0, fn); }
}
function link(c: MapCanvas, l: GenLink) {
  const line = bends(l.pts), half = HALF[l.kind], fresh = l.kind === 'secret' ? G.dirt : G.stone;
  street(c, line, half, (i) => { if (c.solid[i]) { c.solid[i] = 0; c.fill[i] = SOLID.none; c.ground[i] = fresh; } });
  // Belag nur außerhalb der Höfe: jeder Hof hat seinen eigenen Boden
  if (l.kind !== 'secret') street(c, line, half - 1, (i) => { if (!c.owner[i] && (l.kind === 'main' || c.ground[i] !== G.tile)) c.ground[i] = l.kind === 'main' ? G.tile : G.path; });
}

// ------------------------------------------------------------ Schlussarbeiten
/** Violette Adern im Pflaster, dichter zum Königshof hin. */
function veins(c: MapCanvas, p: Plan) {
  for (let i = 0; i < c.ground.length; i++) {
    if (c.solid[i] || c.owner[i] === p.boss.id + 1) continue; const x = i % c.w, z = (i / c.w) | 0, d = dist(x, z, p.boss.x, p.boss.z); if (d > 120) continue;
    const n = Math.abs(c.noise(x, z, 15, 51) - 0.5); if (n > 0.12 || c.noise(x, z, 24, 52) < 0.42) continue;
    // auf die Steigung bezogen, damit Adern überall gleich schmal bleiben statt Flecken zu bilden
    const slope = Math.hypot(c.noise(x + 1, z, 15, 51) - c.noise(x - 1, z, 15, 51), c.noise(x, z + 1, 15, 51) - c.noise(x, z - 1, 15, 51)) / 2;
    if (n < slope * (1.1 - d / 200)) c.ground[i] = G.corrupted;
  }
}
/** Ränder werden körperlich: Ranken, Schutt und Mauerreste an Fassaden, Bäume am Garten, Splitter am Riss. Alles dicht am Rand, Straßen bleiben breit. */
function facades(c: MapCanvas) {
  for (let z = 4; z < c.h - 4; z++) for (let x = 4; x < c.w - 4; x++) {
    const i = z * c.w + x; if (c.solid[i]) continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const j = (z + dz) * c.w + x + dx, f = c.fill[j]!; if (!c.solid[j]) continue;
      const street = !c.owner[i], px = x + 0.5 + dx * 0.35, pz = z + 0.5 + dz * 0.35, rot = Math.atan2(-dx, -dz), q = c.rng.next(), size = c.rng.range(0.6, 0.9);
      if (f === SOLID.forest) { if (q < 0.1) c.prop(c.rng.pick(['tree_dead', 'tree_twisted', 'tree_pine', 'bush']), px, pz, { inSolid: true, scale: size + 0.1 }); }
      else if (f === SOLID.void) { if (q < 0.05) c.prop(c.rng.pick(['rubble', 'rock', 'crystal_violet']), px, pz, { inSolid: true, scale: size }); }
      else if (f === SOLID.water) { if (q < 0.08) c.prop('reeds', x + 0.5 + dx, z + 0.5 + dz, { inSolid: true, scale: size + 0.2 }); }
      else if (q < 0.045) c.prop('vines', px, pz, { rot });
      else if (street && q < 0.075) c.prop('rubble', px, pz, { inSolid: true, scale: size });
      else if (street && q < 0.09 && f === SOLID.ruin) c.prop('wall_ruin', x + 0.5 + dx * 0.6, z + 0.5 + dz * 0.6, { rot, inSolid: true, scale: 0.9 });
    }
  }
}
/** Türme der Stadtmauer: Wahrzeichen am Horizont, außerhalb der Wege. */
function ramparts(c: MapCanvas) {
  const put = (x: number, z: number) => { const i = c.idx(x, z); if (c.solid[i] && c.fill[i] === SOLID.wall) c.prop('tower_ruin', x, z, { inSolid: true, rot: 0 }); };
  for (let x = 5; x < c.w; x += (c.w - 10) / 5) { put(x, 5); put(x, c.h - 5); } for (let z = 5 + (c.h - 10) / 5; z < c.h - 10; z += (c.h - 10) / 5) { put(5, z); put(c.w - 5, z); }
}

export const valtheris: RegionGen = {
  route: 'ortho', base: SOLID.ruin, ground: G.stone, gate: 'portcullis', fights, keys, land, link, start, boss,
  room(c, r, ctx) {
    const fresh = new RoomCtx(c, ctx.plan, r, ctx.rng); ctx.exits = fresh.exits; ctx.spots = fresh.spots; // die Straßen liegen seit land() neu
    const { x, z } = r, jitter = () => Math.min(13, Math.round(r.r * c.rng.range(0.94, 1.06))), oct = r.slot === 'boss' || r.type === 'puzzle'; // Rätselkammern bleiben innerhalb r, sonst läge das Siegeltor im Raum
    const hw = oct || r.slot === 'start' || r.slot === 'secret' ? Math.floor(r.r) : r.slot === 'key' ? 13 : jitter(), hd = oct || r.slot === 'start' || r.slot === 'secret' ? hw : r.slot === 'key' ? 13 : jitter(), cut = oct ? hw * OCT : r.slot === 'side' ? 0 : r.slot === 'start' ? 3 : c.rng.pick([0, 0, 2, 3]);
    // Mauerring um den Hof; wo Kanal, Riss oder Garten angrenzen, bleibt der Blick frei
    c.each(sdBox(x, z, hw + 2, hd + 2, 0, cut), r, Math.max(hw, hd) + 4, 0, (i) => { if (c.fill[i] === SOLID.ruin) c.fill[i] = SOLID.wall; });
    c.carve(sdBox(x, z, hw, hd, 0, cut), r, Math.max(hw, hd) + 2, G.stone, 0, r.id + 1);
  },
  camp: {
    name: 'Hof der Zuflucht', shape: (x) => { yard(G.stone)(x); x.mid().paint(4, G.dirt, 0.6); },
    dress: (x) => { const h = new Court(x); h.corners(V.bivouac, V.fountain, V.innCorner, V.orchard); hang(h, 5, 7.6, ['banner', 'vines']); },
  },
  secret: {
    name: 'Kammer der Meineide', shape: (x) => checks(x, 2, 1),
    dress: (x) => { const h = new Court(x); h.run(2.4, 0.8, 1, (s, i) => s.put(i % 2 ? 'urn' : 'pillar_broken', 0, 0)); x.mid().paint(1.6, G.corrupted, 0.5); h.head(1)?.put('statue_broken', 0, 0); x.mid(0.5).ring('candles', 3, 2.6, { collide: 0, light: VIOLET }); },
  },
  sides: {
    treasure: [
      { name: 'Geplündertes Schatzhaus', shape: (x) => checks(x, 2, 1), dress: (x) => { const h = new Court(x); h.corners(V.lootedStrongbox, V.lootedStrongbox, V.collapsedHouse); hang(h, 3.6, 2, ['pillar', 'pillar_broken', 'torch']); } },
      { name: 'Haus des Steuereintreibers', shape: yard(G.wood), dress: (x) => { const h = new Court(x); h.corners(V.innCorner, V.starCharts, V.lootedStrongbox); hang(h, 4, 2.5, ['banner_torn', 'torch', 'vines']); } },
      { name: 'Verwilderter Rosengarten', shape: yard(G.grass, 1), dress: (x) => { const h = new Court(x); h.corners(V.orchard, V.heroStatue, V.orchard); h.run(1.8, 0.8, 2, (s, i) => s.put(i % 4 ? 'bush' : 'pillar_broken', 0, 0)); } },
    ],
    shrine: [{ name: 'Kapelle der Schwurmutter', shape: (x) => { yard(G.tile)(x); x.mid().paint(3.6, G.moss, 0.6); }, dress: (x) => { const h = new Court(x); h.corners(V.chapelCorner, V.chapelCorner, V.cloister); hang(h, 3.2, 2, ['pillar', 'banner_torn', 'vines']); x.mid(QUARTER / 2).ring('candles', 4, 4.4, { collide: 0, light: false }); } }],
    event: [
      { name: 'Stiller Innenhof', shape: yard(G.moss, 2), dress: (x) => { const h = new Court(x); h.corners(V.cloister, V.orchard, V.fountain); hang(h, 4, 2.2, ['pillar', 'vines', 'pillar_broken']); } },
      { name: 'Schenke zum Letzten Eid', shape: yard(G.wood), dress: (x) => { const h = new Court(x); h.corners(V.innCorner, V.innCorner, V.collapsedHouse); hang(h, 4, 2.2, ['torch', 'banner_torn', 'vines']); } },
      { name: 'Der Alte Richtplatz', shape: yard(G.dirt), dress: (x) => { const h = new Court(x); h.corners(V.dungeonCages, V.watchPost, V.dungeonCages); hang(h, 4, 2.5, ['banner_torn', 'torch']); } },
    ],
    merchant: [{ name: 'Karawanenhof', shape: yard(G.stone), dress: (x) => { const h = new Court(x); h.corners(V.strandedCart, V.clothStall, V.wineStall); hang(h, 4, 2.2, ['banner', 'torch']); } }],
    puzzle: [{ name: 'Halle der Zählsteine', shape: (x) => new Court(x).pave((u, v) => (octDist(u, v) < 5 ? G.tile : G.stone)), dress: (x) => { x.rim(8, x.room.r - 1.2, (s, i) => s.put(i % 2 ? 'pillar' : 'rune_stone', 0, 0)); x.rim(5, x.room.r - 1.4, (s) => s.put('torch', 0, 0, 0, { light: VIOLET })); x.scenes(x.room.r - 3.6, S.crypt); } }],
  },
  wayside(s, l, i, side, half) {
    const wing = s.w(side * (half + 1.5), 0), curb = s.w(side * (half + 0.5), 0), f = !s.c.open(curb.x, curb.z) && s.c.solid[s.c.idx(wing.x, wing.z)] ? s.c.fill[s.c.idx(wing.x, wing.z)]! : 0, face = -side * QUARTER;
    if (l.kind === 'secret') { if (i % 2) s.put('candles', side * (half - 0.4), 0, 0, { light: VIOLET, collide: 0 }); return; }
    if (f === SOLID.water || f === SOLID.void) { for (const z of [-2, 0, 2]) s.put('bridge_rail', side * (half - 0.3), z, QUARTER); if (i % 2 && side > 0) s.put('lantern', half - 0.5, 1); return; }
    if (!f) return; // Einmündung: Kreuzungen bleiben offen
    const x = side * (half - 0.9);
    if (l.kind === 'main') s.put((['statue', 'pillar', 'brazier', 'pillar', 'statue_broken', 'pillar_broken'] as const)[i % 6]!, x, 0, face, side > 0 ? {} : { light: false }); // ein Licht je Feuerschalenpaar genügt
    else if (i % 3 === 0) s.put(side > 0 ? 'torch' : 'urn', side * (half - 0.4), 0, face); else if (i % 3 === 1) s.put('urn', side * (half - 0.4), 0); else s.put('banner_torn', side * (half - 0.3), 0, face);
  },
  finish(c, p) {
    veins(c, p);
    c.speckle(G.stone, G.moss, 4.5, 0.77, 21); c.speckle(G.stone, G.grass, 4, 0.76, 22); c.speckle(G.tile, G.stone, 2.4, 0.84, 23); c.speckle(G.tile, G.moss, 4, 0.85, 24); c.speckle(G.path, G.grass, 4, 0.74, 25); c.speckle(G.dirt, G.grass, 5, 0.72, 26);
    facades(c); ramparts(c);
    scatter(c, 3, 0.55, 7, 27, ['fern', 'bush', 'fern', 'fern'], (g) => g === G.grass || g === G.moss, [0.6, 1.1]);
  },
};
