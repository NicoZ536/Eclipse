/** Geländeformen, Bachlauf und Szenen der Verlorenen Wälder. Vorn (+z) liegt immer die Raummitte. */
import { TAU, dist, wrapAngle } from '../../../../core/math';
import type { PropKind } from '../../../../contracts/ids';
import { BACK, GROUND, SOLID, sdBox, sdCircle, sdEllipse, type MapCanvas, type Pt, type Sdf } from '../canvas';
import type { GenLink, Plan } from '../plan';
import { Stage, type RoomCtx } from '../stage';
import { landmark as mark, wilds } from './shared';

const G = GROUND;
type Mark = Parameters<typeof mark>[4];
const landmark = (s: Stage, kind: PropKind, lz: number, size: number, o: Mark = {}) => mark(s, kind, lz, size, { ground: G.grass, ...o });
export const sdRing = (at: Pt, r: number, half: number): Sdf => (x, z) => Math.abs(Math.hypot(x - at.x, z - at.z) - r) - half;

// ------------------------------------------------------------ Umland

/** Der Totenbach: windet sich quer durch den Wald und weicht den Lichtungen aus (günstigster Weg über ein grobes Raster). */
export function brook(c: MapCanvas, p: Plan): Uint8Array {
  const alongX = Math.abs(p.boss.x - p.start.x) < Math.abs(p.boss.z - p.start.z), len = alongX ? p.w : p.h, wide = alongX ? p.h : p.w, DU = 4, DV = 3, n = Math.ceil(len / DU) + 1, m = Math.floor(wide / DV);
  const at = (i: number, k: number): Pt => (alongX ? { x: i * DU, z: k * DV } : { x: k * DV, z: i * DU }), cost = new Float32Array(n * m), from = new Int16Array(n * m);
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
    const q = at(i, k), mid = Math.abs((k * DV) / wide - 0.5); let v = c.noise(q.x, q.z, 22, 41) * 5 + (mid > 0.32 ? (mid - 0.32) * 60 : 0);
    for (const r of p.rooms) { const o = r.r + (r === p.boss ? 11 : 6.5) - Math.hypot(q.x - r.x, q.z - r.z); if (o > 0) v += o * 4; }
    if (i) { let best = Infinity, b = k; for (let j = Math.max(0, k - 2); j <= Math.min(m - 1, k + 2); j++) { const w = cost[(i - 1) * m + j]! + (j - k) ** 2 * 0.5; if (w < best) { best = w; b = j; } } v += best; from[i * m + k] = b; }
    cost[i * m + k] = v;
  }
  let k = 0; for (let j = 1; j < m; j++) if (cost[(n - 1) * m + j]! < cost[(n - 1) * m + k]!) k = j;
  const raw: Pt[] = []; for (let i = n - 1; i >= 0; i--) { raw.push(at(i, k)); k = from[i * m + k]!; }
  const pts = raw.map((q, i) => { const a = raw[Math.max(0, i - 1)]!, b = raw[Math.min(n - 1, i + 1)]!; return { x: (a.x + 2 * q.x + b.x) / 4, z: (a.z + 2 * q.z + b.z) / 4 }; });
  const mask = new Uint8Array(c.w * c.h);
  for (let i = 1; i < pts.length; i++) for (let t = 0; t < 4; t++) {
    const a = pts[i - 1]!, b = pts[i]!, q = { x: a.x + ((b.x - a.x) * t) / 4, z: a.z + ((b.z - a.z) * t) / 4 }, r = 2 + c.noise(q.x, q.z, 14, 43) * 1.8;
    c.each(sdCircle(q.x, q.z, r), q, r + 1, 0.5, (j) => { mask[j] = 1; if (c.solid[j]) c.fill[j] = SOLID.water; });
  }
  return mask;
}
/** Engt die Wege vor jeder Lichtung ein: Dort sitzen die Dornentore, und zwei Zugänge sollen nicht zu einem Loch verschmelzen. */
export function necks(c: MapCanvas, p: Plan) {
  for (const r of p.rooms) {
    const near = p.links.flatMap((l) => l.pts.map((q, i) => ({ a: q, b: l.pts[i + 1] ?? q, w: l.width / 2 + 0.4 }))).filter((q) => dist(q.a.x, q.a.z, r.x, r.z) < r.r + 14);
    c.each(sdCircle(r.x, r.z, r.r + 7), r, r.r + 8, 0, (i, x, z) => {
      if (c.solid[i] || c.owner[i]) return;
      for (const { a, b, w } of near) { const dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < w) return; }
      c.solid[i] = 1; c.fill[i] = SOLID.forest;
    });
  }
}
/** Wege über den Bach: Hauptwege auf Bohlenbrücken, Nebenwege durch eine Furt. */
export function crossings(c: MapCanvas, p: Plan, water: Uint8Array) {
  const wet = p.links.flatMap((l) => l.pts.filter((q) => water[c.idx(q.x, q.z)] && !c.owner[c.idx(q.x, q.z)]).map((q) => ({ q, l })));
  for (const { q } of wet) for (let z = Math.floor(q.z) - 7; z <= q.z + 7; z++) for (let x = Math.floor(q.x) - 7; x <= q.x + 7; x++) {
    if (!c.inside(x, z)) continue; const i = z * c.w + x; if (!water[i] || c.solid[i] || c.owner[i]) continue;
    let d = Infinity; for (const l of p.links) for (const o of l.pts) d = Math.min(d, dist(o.x, o.z, x + 0.5, z + 0.5) - (l.kind === 'main' ? 2.9 : 3.3)); // Uferböschung: Der Übergang bleibt schmaler als der Weg
    if (d > 0) { c.solid[i] = 1; c.fill[i] = SOLID.water; } else c.ground[i] = G.shallow;
  }
  for (const l of p.links) for (let i = 1; i < l.pts.length - 1; i++) {
    const q = l.pts[i]!, a = l.pts[i - 1]!, b = l.pts[i + 1]!; if (c.owner[c.idx(q.x, q.z)] || ![a, q, b].some((o) => water[c.idx(o.x, o.z)])) continue;
    const s = new Stage(c, c.rng, q.x, q.z, Math.atan2(b.x - a.x, b.z - a.z));
    if (l.kind === 'main') { c.paint(sdBox(q.x, q.z, 2.4, 1.4, s.rot), q, 4, G.wood); for (const k of [-1, 1]) { s.put('bridge_rail', k * 2.5, 0, 1.57, { inSolid: true }); if (!water[c.idx(q.x, q.z)]) s.put('lantern', k * 2.9, 0); } }
    else if (i % 2) for (const k of [-1, 1]) { s.put('rock', k * 2.9, 0.4, 0, { scale: 0.7, inSolid: true, collide: 0 }); s.put('reeds', k * 3.6, -0.5, 0, { inSolid: true }); }
  }
}
/** Orte tief im Wald, die niemand erreicht, die man aber zwischen den Stämmen sieht. */
export function deepWood(c: MapCanvas, p: Plan) {
  const far = { inSolid: true }, off = c.rng.int(0, 3);
  wilds(p, 26).filter((q) => Math.min(q.x, q.z, p.w - q.x, p.h - q.z) > 11).slice(0, 9).forEach((q, n) => {
    const r = Math.min(q.room, 15), s = new Stage(c, c.rng, q.x, q.z, c.rng.range(0, TAU), -1), blob = (sd: Sdf, fill: number, rough: number) => c.tint(sd, q, r + 4, fill, rough);
    if (r < 7.5) { if (n % 3 === 2) { s.put('arch_broken', 0, 0, 0, far); s.put('pillar', -3.4, 0.5, 0.1, far); s.put('pillar_broken', 3.3, 0.8, 0.4, far); } else s.put(n % 3 ? 'tree_giant' : 'rock_large', 0, 0, 0, { ...far, scale: 1.3 }); s.ring('roots', 4, 2.8, far); return; }
    switch ((n + off) % 4) {
      case 0: // Moorauge mit ertrunkenen Bäumen und einer Insel
        blob(sdEllipse(q.x, q.z, r, r * 0.7, s.rot), SOLID.water, 2.2); blob(sdCircle(q.x, q.z, r * 0.24), SOLID.forest, 0.8); s.put('tree_giant', 0, 0, 0, far);
        for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.2, d = r * (0.42 + (i % 3) * 0.1); s.put(i % 3 ? 'tree_dead' : 'reeds', Math.sin(a) * d, Math.cos(a) * d * 0.6, a, { ...far, scale: 1.2 }); } break;
      case 1: // Felsnase mit dem Rest eines Wachturms
        blob(sdEllipse(q.x, q.z, r * 0.95, r * 0.6, s.rot), SOLID.cliff, 2.6); s.put('tower_ruin', 0, 0, 0, far); s.put('wall_ruin', -4, 0.6, 0.2, far); s.put('wall_ruin', 4, 0.4, -0.2, far); s.put('brazier', 0, 3.2, 0, { ...far, light: '#b06bff' }); break;
      case 2: // Kahlschlag um ein versunkenes Kloster
        blob(sdEllipse(q.x, q.z, r * 0.85, r * 0.6, s.rot), SOLID.ruin, 2.4); for (const k of [-1, 1]) for (let i = -1; i <= 1; i++) if (i * k !== 1) s.put(i ? 'pillar_broken' : 'pillar', i * r * 0.36, k * r * 0.24 + i * 0.5, i * 0.2, far); s.put('stairs', -r * 0.2, 0, 1.57, far); s.put('arch_broken', r * 0.42, 0, 1.4, far); s.put('statue_giant', -r * 0.5, 0, 1.57, { ...far, scale: 0.8 }); break;
      default: // Gerippe eines Urtiers am Tümpel
        blob(sdCircle(q.x, q.z, r * 0.5), SOLID.water, 1.6); for (let i = -1; i <= 1; i++) s.put('giant_ribs', 0, i * 3.2, 1.57, { ...far, scale: 1.5 - Math.abs(i) * 0.25 }); s.put('mushroom_glow', 2.6, 0, 0, far); s.put('mushroom_glow', -2.6, 1.4, 0, far);
    }
  });
}

// ------------------------------------------------------------ Geländeformen in Räumen

/** Wassertümpel an der Wand in Richtung `ang`, davor flaches Ufer. */
export function pool(x: RoomCtx, ang: number, r: number, inset = 0.5) {
  const s = x.at(ang, x.room.r - inset); x.c.tint(sdCircle(s.x, s.z, r + 1.6), s, r + 4, SOLID.water, 1); x.c.paint(sdCircle(s.x, s.z, r + 1.5), s, r + 4, G.shallow, 0.8); x.c.block(sdCircle(s.x, s.z, r), s, r + 2, SOLID.water, 0.7); return s;
}
/** Grabhügel: begehbar ist nur der Vorplatz, der Eingang blickt zur Mitte. */
export function barrow(x: RoomCtx, ang: number, k = 1) {
  const s = x.at(ang, x.room.r - 3.2); x.c.paint(sdEllipse(s.x, s.z, 4.4, 3.8, ang), s, 7, G.dirt, 1.2); x.c.block(sdEllipse(s.x, s.z, 3.1 * k, 2.1, ang), s, 6, SOLID.cliff, 0.7);
  const b = x.at(ang, x.room.r + 0.6); x.c.block(sdCircle(b.x, b.z, 3.2 * k), b, 6, SOLID.cliff, 1.2); x.c.tint(sdCircle(b.x, b.z, 5 * k), b, 8, SOLID.cliff, 1.4); // wächst nach hinten in die Böschung
}
/** Achse des Raums: der Zugang, dem gegenüber am meisten Wand liegt. */
export const axis = (x: RoomCtx) => { const free = (e: number) => Math.min(...x.exits.map((o) => Math.abs(wrapAngle(o - e - Math.PI)))); return x.exits.reduce((a, b) => (free(b) > free(a) + 1e-6 ? b : a)); };
/** Heckenring mit Durchlässen; `gaps` = Richtungen der Öffnungen. Laufwege schneiden sich von selbst frei. */
export function hedge(x: RoomCtx, r: number, half: number, gaps: number[], width: number) {
  const ring = sdRing(x.room, r, half); x.c.block((px, pz) => Math.max(ring(px, pz), gaps.some((g) => Math.abs(wrapAngle(Math.atan2(px - x.room.x, pz - x.room.z) - g)) < width) ? 1 : -1), x.room, r + 3, SOLID.forest, 0.35);
}
/** Zeichen des Hirsches: die Schwarze Sonne zwischen zwei Geweihstangen, aufrecht im Bild. Die Stangen sind kahle Erde, kein Pflaster: Sie weisen keinen Weg. Eine Sprosse ist abgebrochen. */
export function antlerSeal(x: RoomCtx) {
  const s = x.mid(BACK), c = x.c;
  for (const k of [-1, 1]) {
    const beam: Pt[] = [[2.6, 4.2], [6, 5.4], [9, 8.4], [8.8, 12]].map(([u, v]) => s.w(k * u!, v!)); c.paintPath(beam, 1, G.dirt, 0.2);
    for (const [i, u, v] of [[1, 4.4, 10], [2, 12.8, 7.6]] as const) if (k > 0 || i !== 2) c.paintPath([beam[i]!, s.w(k * u, v)], 0.75, G.dirt, 0.2);
  }
  // Vorn antworten kurze, ungleiche Strahlen dem Geweih: die Sonne trägt hier Hörner
  for (const [a, len] of [[-1.05, 8.4], [-0.62, 10.6], [-0.2, 8.8], [0.3, 11.4], [1.12, 9.2]] as const) { const u = BACK + Math.PI + a, at = (d: number): Pt => ({ x: x.room.x + Math.sin(u) * d, z: x.room.z + Math.cos(u) * d }); c.paintPath([at(4.4), at((len + 5) / 2)], 1.1, G.stone); c.paintPath([at((len + 5) / 2), at(len)], 0.6, G.stone); }
  c.paint(sdCircle(x.room.x, x.room.z, 5), x.room, 7, G.stone, 0.5); c.paint(sdCircle(x.room.x, x.room.z, 4), x.room, 6, G.ash, 0.3);
}

// ------------------------------------------------------------ Szenen

/** Kammer im Grabhügel: Steine rahmen den Eingang, davor liegt, was die Räuber zurückließen. */
export const barrowMouth = (s: Stage) => { s.paint(2.6, G.dirt, 0.8, 0, 3.2); s.put('arch_broken', 0, 2.4, 0, { inSolid: true, scale: 0.8 }); s.put('rune_stone', -1.7, 2.7, 0.2); s.put('rune_stone', 1.7, 2.7, -0.2); s.put('coffin', 3.7, 1.9, 0.9); s.put('candles', -0.9, 3.1); s.put('bones', -1.4, 4); s.put('urn', -2.9, 2.2); s.put('urn', -3.3, 1.5); };
/** Haus, das der Wald zurücknimmt: Hof, Zaun und eine Laterne, die noch brennt */
export const homestead = (s: Stage) => {
  s.paint(3.6, G.dirt, 1.2, 0, 1); landmark(s, 'house_ruin', -0.6, 2.8, { ground: G.dirt }); s.put('lantern', 1.9, 3.2); s.put('barrel', 3.4, 1.4); s.put('crate', 3.6, 0.4, 0.4); for (const [x, z, a] of [[-3.6, 1.6, 1.4], [-3.3, 3, 1.1], [-2.2, 4, 0.4]] as const) s.put('fence', x, z, a); s.put('stump', -1.6, 2.7, 0, { scale: 0.7 });
};
/** Uralter Baum, aus dessen Fuß eine Quelle tritt */
export const elderTree = (s: Stage) => { s.paint(4, G.moss, 1.2, 0, 1.4); s.paint(1.7, G.shallow, 0.5, 1.6, 2.6); landmark(s, 'tree_giant', -0.4, 2, { scale: 1.2, ground: G.moss }); s.ring('roots', 7, 3.2, { from: -1.7, to: 1.7 }); s.ring('mushroom_glow', 4, 3.9, { from: -1.4, to: 1.4 }); s.put('reeds', 2.8, 3); s.put('fern', -2.6, 2.4); };
/** Der gefallene Riese: ein einziger Stamm, länger als ein Haus */
export const fallenGiant = (s: Stage) => { s.paint(3.4, G.dirt, 1.2, -3.6, 0); for (let i = 0; i < 4; i++) s.put('log', -2.2 + i * 1.9, -0.4 + i * 0.12, 1.57, { scale: 1.35 - i * 0.12 }); s.ring('roots', 5, 1.5, { from: 3.6, to: 5.8 }); s.put('roots', -4, 0.8); s.put('roots', -4.1, -0.9); s.put('mushroom_glow', 0.4, 0.9); s.put('mushroom_glow', 2.2, 1, 0, { light: false }); s.put('fern', -0.8, 1.3); };
/** Stämme in Reih und Glied; die Karren kamen nie zurück */
export const timberYard = (s: Stage) => { s.paint(4, G.dirt, 1); for (let r = 0; r < 3; r++) for (const k of [-1, 1]) s.put('log', k * 0.95 - 1.2, -2.6 + r * 1.3, 1.57, { scale: 0.85 }); landmark(s, 'cart', 0, 1.1, { lx: 2.7, rot: 0.5, ground: G.dirt }); s.put('weapon_rack', -3.6, -1.2, 1.2); s.put('lantern', 1.2, 0.9); };
export const stumps = (s: Stage) => { s.paint(3.6, G.dirt, 1.4); for (let i = 0; i < 8; i++) { const a = i * 2.4, d = 1 + Math.sqrt(i) * 1.15; s.put('stump', Math.sin(a) * d * 1.3, -0.9 + Math.cos(a) * d * 0.8, a, { scale: s.rng.range(0.6, 0.95) }); } s.put('log', 3.6, 0.8, 0.5); s.put('fern', -0.6, 1.2); };
/** Palisade, hinter der sich die letzte Linie hielt */
export const palisade = (s: Stage) => { s.paint(3.6, G.dirt, 1.4, 0, -1); for (let i = -3; i <= 3; i++) s.put('fence', i * 1.35, 1 - Math.abs(i) * 0.35, -i * 0.12); s.put('banner_torn', -2.6, -0.8); s.put('banner_torn', 2.6, -0.8); s.put('weapon_rack', 0, -1.4); s.put('skull_pile', -1.4, -0.4); s.put('bones', 1.3, -0.3); s.put('bones', 0.6, 2.4); s.put('bones', -1.1, 2.8); };
/** Mühle am Wehr: Wasser läuft noch, nur gemahlen wird nichts mehr */
export const mill = (s: Stage) => { s.paint(3.6, G.wood, 0.4, 0, 1.6); landmark(s, 'house_ruin', -0.8, 2.8, { ground: G.dirt }); for (const k of [-1, 0, 1]) s.put('bridge_rail', 3.4, 1.6 + k * 1.8, 1.57); s.put('barrel', -2.8, 2.4); s.put('barrel', -3.4, 1.5); s.put('crate', -2.4, 3.4, 0.4); s.put('lantern', 2.4, 3.2); };
/** Gabenplatz vor dem Hirschpfahl */
export const antlerShrine = (s: Stage) => { s.paint(3.4, G.moss, 1.2); landmark(s, 'giant_ribs', -0.8, 1, { scale: 1.6, ground: G.moss }); s.put('skull_pile', 0, 1); s.put('candles', -1.4, 1.2); s.put('candles', 1.2, 1.5); s.put('urn', -2.3, 0.4); s.put('urn', 2.4, 0); s.put('bones', 0.9, 2); s.put('pillar_broken', 3.2, -0.6, 0.4); };
/** Wachlager mit aufgespanntem Zelt */
export const shelter = (s: Stage) => { s.paint(3, G.dirt); landmark(s, 'tent', -0.6, 1.3, { rot: 0.2 }); s.put('crate', 2.1, -0.6, 0.4); s.put('barrel', 2.6, 0.3); s.put('banner_torn', -2.2, -0.4, 0.2); s.put('bones', 0.8, 1.4); s.put('skull_pile', -1.6, 0.8); s.put('stump', -0.4, 2, 0, { scale: 0.7 }); };
/** Kleine Kapelle, vom Moos geschluckt */
export const mossChapel = (s: Stage) => { s.paint(3, G.stone, 1.4); landmark(s, 'altar', -0.6, 0.9, { ground: G.moss }); s.put('arch_broken', 0, -2.4, 0, { inSolid: true, scale: 0.9 }); s.put('pillar', -2.3, -0.5, 0.2); s.put('pillar_broken', 2.5, -0.2); s.put('coffin', 2.6, 1.6, 0.3); s.put('candles', -1.1, 0.5); s.put('rubble', -2.7, 1.3); s.put('vines', 0.8, 0.9); s.put('roots', -1.5, 0.9); };

// ------------------------------------------------------------ Wegstrecken

export type Track = 'cart' | 'procession' | 'hollow' | 'temple' | 'moss';
/** Seitliche Ausweitungen des Wegs; je eine kleine Begebenheit */
export const GLADES: ((s: Stage) => void)[] = [
  (s) => { s.paint(2.6, G.dirt, 1); s.put('cart', 0, -1.2, 0.7); s.put('crate', 1.7, 0, 0.3); s.put('barrel', -1.8, -0.4); s.put('bones', 0.6, 0.9); },
  (s) => { s.paint(2.4, G.stone, 1.3); s.put('arch_broken', 0, -2.2, 0.1, { inSolid: true, scale: 0.9 }); s.put('statue_broken', -0.4, -1); s.put('candles', 0.9, -0.3); s.put('pillar_broken', 2.2, -1.2, 0.3); s.put('roots', -1.8, -0.4); },
  (s) => { s.paint(2.4, G.stone, 1.3); s.put('stairs', 0, -1.4, 0, { collide: 1.2, scale: 0.9 }); s.put('pillar', -2.1, -1.5, 0.2); s.put('rubble', 2, -0.6); s.put('lantern', 1.5, 0.3); s.put('fern', -1.4, 0.2); },
  (s) => { s.paint(2.6, G.moss, 0.8); s.ring('mushroom_glow', 7, 1.9, { light: false }); s.c.light(s.x, s.z, '#4fd8e8', 8, 8, 0.8); s.put('tree_twisted', 0, -0.4, 0, { scale: 1.2 }); },
  (s) => { s.paint(2.6, G.dirt, 1); s.put('cage', -0.9, -1.4, 0.3); s.put('cage', 1.2, -1.2, -0.4); s.put('skull_pile', 0.2, 0); s.put('banner_torn', 2.3, -0.4); },
  (s) => { s.paint(2.6, G.shallow, 0.8); s.put('well', 0, -1.2); s.put('fern', 1.8, -0.8); s.put('reeds', -1.8, -0.6); s.put('lantern', 1.6, 0.6); },
  (s) => { s.paint(2.6, G.dirt, 0.8); for (const i of [-1, 0, 1]) s.put('gravestone', i * 1.4, -1.4, i * -0.15); s.put('candles', 0, -0.5); s.put('tree_dead', 2.4, -1.6); },
];
/** Freie Stelle neben der Wegmitte, an der eine Ausweitung keine fremden Räume oder Wege anschneidet. */
export function gladeSpot(p: Plan, l: GenLink, side: number): (Pt & { ang: number }) | null {
  const out = l.pts.filter((q) => dist(q.x, q.z, l.a.x, l.a.z) > l.a.r + 7 && dist(q.x, q.z, l.b.x, l.b.z) > l.b.r + 7); if (!out.length) return null;
  const m = l.pts.indexOf(out[out.length >> 1]!), q = l.pts[m]!, a = l.pts[m - 1]!, b = l.pts[m + 1]!, h = Math.atan2(b.x - a.x, b.z - a.z) + side * 1.571, d = l.width / 2 + 2.6, g = { x: q.x + Math.sin(h) * d, z: q.z + Math.cos(h) * d, ang: h + Math.PI };
  if (g.x < 10 || g.z < 10 || g.x > p.w - 10 || g.z > p.h - 10 || p.rooms.some((r) => dist(r.x, r.z, g.x, g.z) < r.r + 10) || p.links.some((o) => o !== l && o.pts.some((e) => dist(e.x, e.z, g.x, g.z) < 9.5))) return null;
  return g;
}
