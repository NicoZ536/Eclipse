/** Festung und Boden der Aschelande: Mauerzüge im Umland, Hallenmauern, Schwarze Sonne, Straßen und Aschewehen. */
import { exact as Math } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { TAU, dist, wrapAngle, hypot } from '../../../../core/math';
import { BACK, GROUND, SOLID, sdBox, sdCircle, type MapCanvas, type Pt } from '../canvas';
import type { GenRoom, Plan } from '../plan';
import type { RoomCtx, Stage } from '../stage';
import { landmark } from './shared';

const G = GROUND;
/** Liegt der Punkt vor einem Raum (zur Kamera hin)? Dort bleibt die Bühne offen. */
const before = (r: GenRoom, q: Pt, reach: number) => dist(q.x, q.z, r.x, r.z) < r.r + reach && q.x - r.x + q.z - r.z > -r.r * 0.15;

// ------------------------------------------------------------ Mauerzüge im Umland

/** Türme der Mauerringe: `curtain` legt sie fest, `towers` stellt sie zum Schluss auf. */
const spots = new WeakMap<MapCanvas, (Pt & { rot: number })[]>();
/** Zwei geborstene Mauerringe um den Krater, aus geraden Stücken mit Türmen an den Knicken. */
export function curtain(c: MapCanvas, p: Plan) {
  const b = p.boss, out: (Pt & { rot: number })[] = [], ways = p.links.flatMap((l) => l.pts.map((q, i) => { const a = l.pts[i - 1] ?? q, e = l.pts[i + 1] ?? q, h = hypot(e.x - a.x, e.z - a.z) || 1; return { x: q.x, z: q.z, ux: (e.x - a.x) / h, uz: (e.z - a.z) / h }; }));
  for (const [dist0, n] of [[b.r + 21, 9], [b.r + 50, 14]] as const) {
    const off = c.rng.range(0, TAU), v = Array.from({ length: n }, (_, i) => { const a = off + ((i + c.rng.range(-0.2, 0.2)) / n) * TAU, d = dist0 * c.rng.range(0.9, 1.12); return { x: b.x + Math.sin(a) * d, z: b.z + Math.cos(a) * d }; });
    for (let i = 0; i < n; i++) {
      const a = v[i]!, e = v[(i + 1) % n]!, len = dist(a.x, a.z, e.x, e.z), ux = (e.x - a.x) / len, uz = (e.z - a.z) / len, rot = Math.atan2(ux, uz); if (c.rng.chance(0.18)) continue;
      const free = (q: Pt) => c.inside(q.x, q.z, 4) && !p.rooms.some((r) => before(r, q, 6)) && !ways.some((w) => Math.abs(w.x - q.x) + Math.abs(w.z - q.z) < 8 && Math.abs(w.ux * ux + w.uz * uz) > 0.6);
      for (let t = 0; t < len; t += 1.5) { const q = { x: a.x + ux * t, z: a.z + uz * t }; if (free(q) && c.noise(q.x, q.z, 9, 53) < 0.64) c.tint(sdBox(q.x, q.z, 1.8, 1.2, rot), q, 3, SOLID.wall); }
      if (free(a) && !ways.some((w) => dist(w.x, w.z, a.x, a.z) < 9 && a.x - w.x + a.z - w.z > 2)) { c.tint(sdCircle(a.x, a.z, 3.4), a, 5, SOLID.wall, 0.3); out.push({ ...a, rot }); }
    }
  }
  spots.set(c, out);
}
/** Turmstümpfe, soweit sie von begehbarem Boden aus zu sehen sind */
export function towers(c: MapCanvas) {
  for (const q of spots.get(c) ?? []) if (Array.from({ length: 12 }, (_, k) => k * (TAU / 12)).some((a) => c.open(q.x + Math.sin(a) * 11, q.z + Math.cos(a) * 11))) c.prop('tower_ruin', q.x, q.z, { rot: q.rot, inSolid: true, scale: c.rng.range(0.9, 1.15) });
}
/** Feste des Aschefürsten: hinter der Arena steht die letzte Mauer in der Lava. */
export function keep(x: RoomCtx) {
  const { c, room: r } = x, mid = r.r + 6.4;
  c.tint((px, pz) => { const a = Math.abs(wrapAngle(Math.atan2(px - r.x, pz - r.z) - BACK)); return Math.max(Math.abs(hypot(px - r.x, pz - r.z) - mid) - 1.8, (a - 1.05) * mid); }, r, r.r + 10, SOLID.wall, 0.4);
}
export function keepTowers(x: RoomCtx) {
  for (const [k, scale] of [[-1.02, 1.2], [0.12, 1], [0.94, 1.05]] as const) { const a = BACK + k; if (x.exits.every((e) => Math.abs(wrapAngle(e - a)) > 0.32)) x.at(a, x.room.r + 6.4).put('tower_ruin', 0, 0, 0, { inSolid: true, scale }); }
}

// ------------------------------------------------------------ Mauern im Raum

/** Mauerzug von `from` bis `to`: Das Modell ist 4 m lang, die Stöße decken Schutthaufen; vorn im Bild bleibt nur Schutt. */
export function wallRow(s: Stage, from: number, to: number, lz: number, gap = 0.16, inSolid = false) {
  const n = Math.max(1, Math.round((to - from) / 3.9)), step = (to - from) / n;
  for (let i = 0; i < n; i++) {
    const lx = from + step * (i + 0.5), p = s.w(lx, lz), low = s.c.isFront(p.x, p.z), down = s.rng.chance(gap); if (low && s.rng.chance(0.4)) continue;
    if (low || down) for (const k of [-0.24, 0.24]) s.put('rubble', lx + k * step, lz + s.rng.range(-0.2, 0.2), s.rng.range(0, TAU), { inSolid, scale: s.rng.range(0.8, 1) });
    else s.put('wall_ruin', lx, lz + s.rng.range(-0.1, 0.1), s.rng.range(-0.05, 0.05), { inSolid, variant: s.rng.pick([0, 0, 1, 1, 3]), scale: Math.min(1.15, step / 3.8) });
    if (i) s.put('rubble', lx - step / 2, lz + 0.3, s.rng.range(0, TAU), { inSolid, scale: 0.7 });
  }
}
/** Mauerkrone rings um eine Halle (Achteck aus `hall`), Zugänge ausgespart */
export function masonry(x: RoomCtx, half: number, rot = x.exits[0]!) {
  const r = x.room.r;
  for (let k = 0; k < 8; k++) {
    const slant = k % 2 === 1, a = rot + (k * TAU) / 8, d = slant ? (2 * half - r * 0.36) * 0.7071 : half, w = slant ? 1.95 : r * 0.44, n = slant ? 1 : Math.max(1, Math.round(w / 1.95)), step = (2 * w) / n, s = x.at(a, d + 0.2);
    for (let i = 0; i < n; i++) { const lx = -w + step * i, q = s.w(lx + step / 2, 0), at = Math.atan2(q.x - x.room.x, q.z - x.room.z); if (x.exits.every((e) => Math.abs(wrapAngle(e - at)) > 0.4)) wallRow(s, lx, lx + step, 0, 0.14, true); }
  }
}
/** Wehrgang: ein Stück der alten Mauer mit Feuerkorb und leeren Waffenständern */
export const rampart = (s: Stage) => {
  s.paint(3.4, G.dirt, 1.4, 0, -1); wallRow(s, -4.6, 4.6, -2.8); s.put('brazier', -2.6, -0.6); s.put('weapon_rack', 0.4, -0.7, 0.15); s.put('banner_torn', 3, -0.9, -0.2); s.put('crate', -4.2, -0.8, 0.4); s.put('bones', 0, 0.6); s.put('rubble', 4.4, -0.8, 0, { scale: 0.8 });
};
/** Bresche: der Turm steht noch, die Mauer daneben liegt im Hof */
export const breach = (s: Stage) => {
  s.paint(3.8, G.dirt, 1.6, 0.6, -0.8); landmark(s, 'tower_ruin', -2.8, 2.6, { lx: -2.6, scale: 0.95 }); wallRow(s, 1.6, 5.6, -2.8, 0);
  s.put('rubble', 1, -0.9, 0.4, { scale: 1.2 }); s.put('rubble', 2.4, 0.2, 1.2, { scale: 0.8 }); s.put('banner_torn', 2.8, -1.2); s.put('skull_pile', -0.2, 0.7); s.put('bones', 1.7, 1.3); s.put('weapon_rack', 5, -1, -0.5);
};
/** Mauerzug quer durch den hinteren Raum; wo der Weg ihn kreuzt, klafft die Bresche. */
export function crossWall(x: RoomCtx) {
  const r = x.room.r, s = x.at(BACK + x.rng.range(-0.25, 0.25), r * 0.7), gap = x.rng.range(-2.4, 2.4);
  for (const k of [-1, 1]) { const t = s.sub(gap + k * 2.2, 0, -k * 0.16); if (k < 0) wallRow(t, -r * 0.85 + 1, 0, 0, 0.12); else wallRow(t, 0, r * 0.85 - 1, 0, 0.12); }
  s.put('rubble', gap - 1, 1.6, 0.4); s.put('rubble', gap + 1.7, 1.2, 1); s.put('bones', gap + 0.4, 2.4); return s;
}

// ------------------------------------------------------------ Boden

/** Schwarze Sonne als Bodensiegel: dunkle Scheibe, Ring, spitz zulaufende Strahlen; einige sind ausgebrochen. `n` = 0: Vollring (Strahlen malt dort der Renderer). */
export function blackSun(x: RoomCtx, disc: number, reach: number, n: number, dark: number = G.ash) {
  const { c, room: r } = x, off = x.exits[0]! + 0.2, step = TAU / (n || 1), lost = x.rng.int(0, n - 1), rays = Array.from({ length: n }, (_, i) => (i === lost ? 0.25 : (i % 2 ? 0.5 : 1) * x.rng.range(0.86, 1.04)) * (reach - disc - 1.8)), w0 = Math.min(2.1, ((disc + 1.8) * step) / 2);
  c.each(sdCircle(r.x, r.z, reach + 1), r, reach + 2, 0, (i, px, pz) => {
    if (c.solid[i]) return; const d = hypot(px - r.x, pz - r.z); if (d < disc) { c.ground[i] = dark; return; }
    if (c.noise(px, pz, 3, 51) > 0.86) return; if (d < (n ? disc + 1.8 : reach)) { c.ground[i] = G.tile; return; }
    if (!n) return; const a = wrapAngle(Math.atan2(px - r.x, pz - r.z) - off), k = Math.round(a / step), t = (d - disc - 1.8) / rays[((k % n) + n) % n]!;
    if (t < 1 && Math.abs(a - k * step) * d < Math.max(0.6, (1 - t * t) * w0)) c.ground[i] = G.tile;
  });
}
/** Straßen führen durch die Räume bis zur Mitte, also von Ausgang zu Ausgang; gemauerte Plätze behalten ihren Belag. */
export function roads(c: MapCanvas, p: Plan) {
  for (const l of p.links) if (l.kind !== 'secret') for (const r of [l.a, l.b]) for (const q of l.pts) {
    const d = dist(q.x, q.z, r.x, r.z); if (d > r.r * 1.1 || d < (r === p.boss ? 11 : r.core ? r.core + 2.2 : 0)) continue;
    const half = l.kind === 'main' ? 1.6 : 1; c.each(sdCircle(q.x, q.z, half), q, half + 2, 0.6, (i) => { if (!c.solid[i] && (c.ground[i] === G.ash || (l.kind === 'main' && c.ground[i] === G.dirt))) c.ground[i] = l.kind === 'main' ? G.path : G.dirt; });
  }
}
/** Aschewehen: ruhige Mitte, am Rand festgetretener Boden; Platten sind dort gesprungen und verweht. */
export function drifts(c: MapCanvas, p: Plan) {
  for (let i = 0; i < c.ground.length; i++) {
    if (c.solid[i]) continue; const g = c.ground[i], x = i % c.w, z = (i / c.w) | 0, r = c.owner[i] ? p.rooms[c.owner[i]! - 1]! : null, d = r ? dist(x + 0.5, z + 0.5, r.x, r.z) / r.r : 1;
    if (g === G.ash) { if (d > (r === p.boss ? 0.82 : 0.6) && c.noise(x, z, 8, 22) * 0.7 + c.noise(x, z, 2.8, 24) * 0.3 > 0.63) c.ground[i] = G.dirt; }
    else if (r && r !== p.boss && (g === G.stone || g === G.tile) && d > 0.6 && c.noise(x, z, 3.6, 52) > 1.02 - d * 0.42) c.ground[i] = G.ash;
  }
}
/** Niedriges Geröll und Schutt in wechselnden Abständen: Reihen, denen Stücke fehlen */
export const broken = (s: Stage, kinds: readonly (PropKind | null)[], i: number, scale = 1) => { const k = kinds[i % kinds.length]; if (k && s.rng.chance(0.82)) s.put(k, s.rng.range(-0.4, 0.4), s.rng.range(-0.2, 0.3), s.rng.range(-0.15, 0.15), { scale }); };
