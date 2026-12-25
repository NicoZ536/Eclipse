/** Wüste am Leuchtturm: Turm, Windsteine, Kurbeln, Raumformen und Dünen. Vorn (+z) liegt immer die Raummitte. */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import type { PropPlacement } from '../../../../contracts/sim';
import { TAU, dist, hypot, wrapAngle } from '../../../../core/math';
import { bodiesOf, bodyDist } from '../../../colliders';
import { CRANK_PROMPT, MIRROR_STEP, SHADE_LEN } from '../../beam';
import { BACK, GROUND, SOLID, sdBox, sdCircle, sdEllipse, type MapCanvas, type Pt, type Sdf } from '../canvas';
import type { GenLink, GenRoom, Plan } from '../plan';
import type { RoomCtx, Stage } from '../stage';
import { FRONT, around, beyond, mouths } from './around';
import { towerOf } from './tower';

const G = GROUND;
export { FRONT, around };
export { towerOf };
const apart = (a: number, b: number) => Math.abs(wrapAngle(a - b));
/** Achse der beiden Ausgänge, die sich am ehesten gegenüberliegen */
export const axis = (x: RoomCtx) => { let best = x.exits[0]!, most = -1; for (const a of x.exits) for (const b of x.exits) { const d = apart(a, b); if (d > most) { most = d; best = a; } } return best; };

// ------------------------------------------------------------ Windsteine, Kurbel, Standspiegel

const isStone = (p: { kind: PropKind }) => p.kind === 'wind_stone';
/** Anteil des Schattens, der auf begehbaren Boden fällt */
export function shadeUse(open: (x: number, z: number) => boolean, t: Pt, s: Pt): number { const a = exact.atan2(s.x - t.x, s.z - t.z); let n = 0; for (let d = 1.5; d < SHADE_LEN; d += 1) if (open(s.x + exact.sin(a) * d, s.z + exact.cos(a) * d)) n++; return n / 8; }
/** Windsteine an die besten Stellen: neben den Wegen, auf der Turmseite, damit ihr Schatten in den Raum fällt, und mit Abstand zueinander. `share` = Mindestabstand von der Mitte. */
export function stones(x: RoomCtx, n: number, share = 0.44) {
  const { c, room: r, plan } = x, t = towerOf(plan), ways = mouths(x), at: Pt[] = [];
  for (const slack of [1, 0.35, 0, -1, -2]) while (at.length < (slack > 0 ? n : 2)) { // zwei stehen immer: notfalls enger, zuletzt halb in der Düne
    let best: Pt | null = null, top = -Infinity;
    for (let i = 0; i < 40; i++) for (let d = Math.max(r.r * share, r.core ? r.core + 3.8 : 0) + 1.2; d < r.r + 1; d += 0.9) {
      const p = around(r, (i / 40) * TAU, d); if (at.some((q) => dist(q.x, q.z, p.x, p.z) < (slack < -1 ? 3.6 : 5) + Math.max(0, slack))) continue;
      if (!c.clear(p.x, p.z, 1.3 + Math.max(0, slack) * 0.9, { solid: slack < 0 }) || ways.some((q) => dist(q.x, q.z, p.x, p.z) < q.h + (slack > 0 ? 1.3 : slack < -1 ? 0.7 : 1.1))) continue;
      const use = shadeUse((a, b) => c.open(a, b), t, p); if (use < 0.4 + Math.max(-1, slack) * 0.1) continue; // teuer, darum zuletzt
      const s = use * 3 + Math.min(9, ...at.map((q) => dist(q.x, q.z, p.x, p.z))) * 0.16 + (((p.x - r.x) * (t.x - r.x) + (p.z - r.z) * (t.z - r.z)) / (dist(r.x, r.z, t.x, t.z) * r.r)) * 0.7 + x.rng.range(0, 0.7); if (s > top) { top = s; best = p; }
    }
    if (!best || !c.prop('wind_stone', best.x, best.z, { tall: true, inSolid: slack < 0, scale: x.rng.range(0.96, 1.18) })) break; at.push(best);
  }
}
const inShade = (rocks: readonly PropPlacement[], t: Pt, p: Pt) => rocks.some((s) => { const a = exact.atan2(s.x - t.x, s.z - t.z), dx = p.x - s.x, dz = p.z - s.z, al = dx * exact.sin(a) + dz * exact.cos(a); return al > 1.6 && al < SHADE_LEN && Math.abs(dx * exact.cos(a) - dz * exact.sin(a)) < 0.9; });
/** verdeckt ein Windstein den Punkt vor der Kamera? */
const masked = (rocks: readonly PropPlacement[], p: Pt) => rocks.some((s) => { const dx = s.x - p.x, dz = s.z - p.z, al = (dx + dz) * 0.7071; return al > -0.5 && al < 5 && Math.abs(dx - dz) * 0.7071 < s.collide + 0.7; });
/** Kurbel am Rand, gern im Schatten eines Steins: Wer dreht, holt das Licht in die Raummitte. */
export function crank(x: RoomCtx) {
  const { c, room: r, plan } = x, t = towerOf(plan), ways = mouths(x), rocks = c.props.filter(isStone); let best: Pt & { a: number } | null = null, top = -Infinity;
  for (const pad of [2.1, 1.35]) if (!best) for (let i = 0; i < 48; i++) for (const e of [2.4, 3.3, 4.3, 5.4]) { // mit Platz zum Drehen, notfalls enger
    const a = (i / 48) * TAU, d = r.r - e, p = around(r, a, d); if (d < r.r * 0.4 + 1 || c.lane[c.idx(p.x, p.z)] === 2) continue; const way = Math.min(...ways.map((q) => dist(q.x, q.z, p.x, p.z) - q.h)); if (way < 0.7) continue;
    const plain = exact.cos(a - FRONT) * 0.5 + Math.min(way, 4) * 0.12 - Math.abs(e - 3.3) * 0.12; if (plain + 1.1 <= top || !c.clear(p.x, p.z, pad, { lane: true }) || masked(rocks, p)) continue; const s = plain + (inShade(rocks, t, p) ? 1.1 : 0); if (s > top) { top = s; best = { ...p, a }; }
  }
  const p = best ?? { ...around(r, FRONT, r.r * 0.6), a: FRONT }; c.thing('crank', p.x, p.z, { rot: p.a + Math.PI, prompt: CRANK_PROMPT, hold: 1, radius: 0.8, roomId: r.id }); c.keep(sdCircle(p.x, p.z, 1.9), p, 3, 2);
}
/** Bossarena: vier zerbrechliche Windsteine im Karree zum Turm, drei Standspiegel am Rand, jeder in ganzen Zügen auf die Mitte zu drehen */
export function arenaStones(x: RoomCtx) {
  const { c, room: r } = x; for (let i = 0; i < 4; i++) { const p = around(r, BACK + Math.PI / 4 + (i * Math.PI) / 2, r.r * 0.55); c.thing('wind_stone', p.x, p.z, { rot: x.rng.range(0, TAU), radius: 1.4, roomId: r.id, data: { r: 1.4, max: 3 } }); }
  let rot = 0, top = -Infinity; for (let i = -10; i <= 10; i++) { const o = i * 0.06, s = Math.min(0.5, ...[0, 1, 2].flatMap((k) => x.exits.map((e) => apart(e, FRONT + o + (k - 1) * 1.75)))) - Math.abs(o) * 0.2; if (s > top) { top = s; rot = o; } }
  for (let k = 0; k < 3; k++) {
    let a = FRONT + rot + (k - 1) * 1.75; for (const o of [0.12, -0.12, 0.24, -0.24, 0.36, -0.36, 0.48, -0.48]) if (x.exits.some((e) => apart(e, a) < 0.3)) a = FRONT + rot + (k - 1) * 1.75 + o;
    const p = around(r, a, r.r - 2.2); c.thing('stand_mirror', p.x, p.z, { rot: wrapAngle(a + Math.PI + MIRROR_STEP * [3, -4, 5][k]!), prompt: 'Spiegel drehen', hold: 0.5, radius: 0.8, roomId: r.id, data: { arena: true } });
  }
}
/** Ihr Körper steht genau unter ihnen und bleibt: Ereignisse, Händler, Ziele und Dinge der Aufträge */
const FIXED = (i: { kind: string }) => i.kind === 'event' || i.kind === 'merchant' || i.kind === 'quest' || i.kind === 'beat';
/** Neben jedem Windstein kommt ein Held vorbei: Was in den Räumen näher rückt, weicht. Sonst würde aus Stein und Karren ein Riegel, und der Stein müsste weg. */
export function aroundStones(c: MapCanvas) {
  const list = c.props.filter((p) => isStone(p) && c.owner[c.idx(p.x, p.z)]), kept = c.interactables.filter(FIXED);
  c.removeProps((p) => p.collide > 0 && !isStone(p) && !c.solid[c.idx(p.x, p.z)] && !kept.some((i) => dist(i.x, i.z, p.x, p.z) < 0.3) && list.some((s) => dist(s.x, s.z, p.x, p.z) < 6 && bodiesOf(p).some((b) => bodyDist(b, s.x, s.z) < s.collide + 1.15)));
}
/** Zum Schluss: Vor Kurbeln und Spiegeln steht nichts Hohes, und niemand bleibt an ihnen hängen. */
export function clearView(c: MapCanvas) {
  const list = c.interactables.filter((i) => i.kind === 'crank' || i.kind === 'stand_mirror'), kept = c.interactables.filter(FIXED), low = new Set<PropKind>(['rock', 'rubble', 'urn', 'crate', 'barrel', 'pillar_broken', 'log', 'coffin', 'table', 'fence']);
  c.removeProps((p) => p.collide > 0 && !isStone(p) && p.kind !== 'lighthouse' && !kept.some((i) => dist(i.x, i.z, p.x, p.z) < 0.3) && list.some((i) => {
    if (dist(i.x, i.z, p.x, p.z) > 9) return false; const dx = p.x - i.x, dz = p.z - i.z, al = (dx + dz) * 0.7071; return (!low.has(p.kind) && al > -0.3 && al < 4.2 && Math.abs(dx - dz) * 0.7071 < p.collide + 0.9) || bodiesOf(p).some((b) => bodyDist(b, i.x, i.z) < 1.1);
  }));
}

// ------------------------------------------------------------ Raumformen

/** Vom Wind geformter Umriss: ein Kreis mit zwei Wellen, gestreckt in Richtung `rot` */
export function windblown(x: RoomCtx, long = 1.08, rot = x.rng.range(0, TAU), wave = 0.1): Sdf {
  const { r, x: cx, z: cz } = x.room, p = x.rng.range(0, TAU), q = x.rng.range(0, TAU), s = exact.sin(rot), k = exact.cos(rot);
  return (px, pz) => { const dx = px - cx, dz = pz - cz, u = (dx * k - dz * s) * long, v = (dx * s + dz * k) / long, a = exact.atan2(u, v); return hypot(u, v) - r * (1 + wave * exact.sin(a * 2 + p) + wave * 0.75 * exact.sin(a * 3 + q)); };
}
/** Gibt dem Raum eine neue Form; ringsum steht `fill`, die Zugänge bleiben breit. */
export function form(x: RoomCtx, sd: Sdf, ground: number, fill: number = SOLID.forest, rough = 0, reach = 4) {
  const { c, room: r } = x; c.carve(sd, r, r.r + reach + 2, ground, rough, r.id + 1); c.block(beyond(x, sd, reach), r, r.r + reach + 2, fill, rough);
}
/** Gebautes: gerade Mauern mit gekappten Ecken; `long` streckt den Hof in Richtung `rot` */
export function hall(x: RoomCtx, ground: number, o: { rot?: number; cut?: number; long?: number; size?: number } = {}): number {
  const { c, room: r } = x, rot = o.rot ?? x.exits[0]!, long = o.long ?? 1, half = r.r * (o.size ?? 0.9), box = sdBox(r.x, r.z, half / long, half * long, rot, r.r * (o.cut ?? 0.3)); form(x, box, ground, SOLID.wall); rim(c, r, beyond(x, box, 4), box); return rot;
}
const rim = (c: MapCanvas, r: GenRoom, out: Sdf, inner: Sdf) => c.tint((px, pz) => Math.max(out(px, pz), inner(px, pz) - 3.2), r, r.r + 7, SOLID.wall);
/** Gruft: ein Kreuz aus zwei Gängen und einer runden Mitte, in die Düne gemauert */
export function cross(x: RoomCtx, ground: number, rot = axis(x), arm = 0.46): number {
  const { c, room: r } = x, w = r.r * arm, a = sdBox(r.x, r.z, w, r.r * 1.06, rot), b = sdBox(r.x, r.z, r.r * 1.06, w, rot), hub = sdCircle(r.x, r.z, r.r * 0.68), sd: Sdf = (px, pz) => Math.min(a(px, pz), b(px, pz), hub(px, pz)); form(x, sd, ground, SOLID.wall); rim(c, r, beyond(x, sd, 4), sd); return rot;
}
/** Hohlweg: lang und schmal zwischen Felswänden, in der Mitte ein wenig weiter */
export function defile(x: RoomCtx, wide = 0.62, long = 1.26): number {
  const r = x.room, a = axis(x), g = sdEllipse(r.x, r.z, r.r * wide, r.r * long, a), bend = around(r, a + Math.PI / 2, r.r * 0.22), h = sdCircle(bend.x, bend.z, r.r * 0.56); form(x, (px, pz) => Math.min(g(px, pz), h(px, pz)), G.sand, SOLID.cliff, 0.9, 5); return a;
}
/** Zungen der Dünen greifen als Sicheln in den Raum, alle in dieselbe Windrichtung gekrümmt; Wege und Raummitte bleiben frei. */
export function tongues(x: RoomCtx, n: number, fill: number = SOLID.forest, deep = 0.62) {
  const r = x.room, free = [...x.spots].filter((a) => x.exits.every((e) => apart(e, a) > 0.5)); for (let i = 0; i < n && free.length > 1; i++) {
    const a = free.splice(x.rng.int(0, free.length - 1), 1)[0]!, m = around(r, a, r.r * 1.12), len = r.r * (1.12 - deep), body = sdEllipse(m.x, m.z, 2.3, len, a + 0.35), bite = around(m, a + 0.35 + Math.PI / 2, 2.4), cut = sdEllipse(bite.x, bite.z, 1.9, len * 0.9, a + 0.35);
    x.c.block((px, pz) => Math.max(body(px, pz), -cut(px, pz)), m, len + 3, fill, 0.35);
  }
}
/** Bucht am Raumrand, in der etwas Platz findet; nie in fremde Wege */
export function alcove(x: RoomCtx, a: number, rad: number, ground: number = G.sand): boolean {
  const { c, room: r } = x, p = around(r, a, r.r + rad * 0.2), id = r.id + 1; if (!c.inside(p.x, p.z, rad + 4)) return false; let ok = true; c.each(sdCircle(p.x, p.z, rad + 2.5), p, rad + 4, 0, (i) => { if (!c.solid[i] && c.owner[i] !== id) ok = false; }); if (ok) c.carve(sdCircle(p.x, p.z, rad), p, rad + 3, ground, 0.8, id); return ok;
}
/** gerade verlegter Boden in Bühnenrichtung */
export const floor = (s: Stage, hw: number, hd: number, ground: number, lz = 0, rough = 0) => { const p = s.w(0, lz); s.c.paint(sdBox(p.x, p.z, hw, hd, s.rot, 0.8), p, hw + hd + 1, ground, rough); };
/** Pflaster in der Raummitte, vom Sand angefressen */
export const paved = (x: RoomCtx, share: number, ground: number = G.slab, rough = 2) => x.mid().paint(x.room.r * share, ground, rough);
/** Sandwehe über dem Pflaster, lang gezogen in Windrichtung */
export const drift = (s: Stage, lx: number, lz: number, k = 1) => { const p = s.w(lx, lz); s.c.paint(sdEllipse(p.x, p.z, 1.1 * k, 2.1 * k, WIND), p, 3 * k + 1, G.sand, 0.5); const m = s.c.props.length; s.put('sand_drift', lx, lz, 0, { collide: 0, scale: Math.min(1.35, 0.55 * k + 0.5) }); /* der Kamm liegt quer zum Wind, die Leeseite zeigt mit ihm; gleich wie die Bühne steht */ for (let i = m; i < s.c.props.length; i++) s.c.props[i]!.rot = WIND; };
/** Der Wind weht überall gleich */ export const WIND = 0.9;
/** Reihe am Rand, der Stücke fehlen */
export const row = (s: Stage, kinds: readonly (PropKind | null)[], i: number, scale = 1) => { const k = kinds[i % kinds.length]; if (k && s.rng.chance(0.86)) s.put(k, s.rng.range(-0.3, 0.3), s.rng.range(-0.2, 0.2), s.rng.range(-0.14, 0.14), { inSolid: true, scale: scale * s.rng.range(0.9, 1.12) }); };

// ------------------------------------------------------------ Umland

/** Dünenzüge quer zum Wind: lange weiche Rücken, dazwischen Täler mit versandeten Resten */
export function ridges(c: MapCanvas) {
  const s = exact.sin(WIND), k = exact.cos(WIND);
  for (let i = 0; i < c.fill.length; i++) { if (!c.solid[i] || c.fill[i] !== SOLID.forest) continue; const x = i % c.w, z = (i / c.w) | 0, u = x * k - z * s, v = x * s + z * k; if (c.noise(u + 400, v * 0.36 + 400, 9, 44) > 0.6) c.fill[i] = SOLID.ruin; }
}
/** Drei alte Lichtrinnen: Mauern, die schnurgerade auf den Turm zulaufen. Wege und Räume sparen sie aus. */
export function channels(c: MapCanvas, p: Plan) {
  const t = towerOf(p), mid = exact.atan2(p.w / 2 - t.x, p.h / 2 - t.z);
  for (const o of [-0.52, 0.02, 0.5]) {
    const a = mid + o + c.rng.range(-0.1, 0.1), far = c.rng.range(120, 190);
    for (let d = 38; d < far; d += 1.5) { const q = around(t, a, d); if (!c.inside(q.x, q.z, 5)) break; if (c.noise(q.x, q.z, 11, 57) > 0.6 || p.rooms.some((r) => dist(q.x, q.z, r.x, r.z) < r.r + 5) || p.links.some((l) => l.pts.some((e) => Math.abs(e.x - q.x) + Math.abs(e.z - q.z) < 7))) continue; for (const k of [-2.2, 2.2]) { const e = around(q, a + Math.PI / 2, k); c.tint(sdBox(e.x, e.z, 0.9, 1.2, a), e, 3, SOLID.wall); } }
  }
}
/** Hinter der Arena öffnet sich das Land: Der Turm steht frei auf flachem Sand, links und rechts Fels. */
export function headland(c: MapCanvas, p: Plan) {
  const b = p.boss, t = towerOf(p); c.tint(sdCircle(b.x, b.z, b.r + 26), b, b.r + 32, SOLID.cliff, 3); c.tint(sdCircle(t.x, t.z, 9), t, 12, SOLID.ruin, 1); c.tint(sdCircle(b.x, b.z, b.r + 3.2), b, b.r + 5, SOLID.wall);
  c.tint((px, pz) => { const a = apart(exact.atan2(px - b.x, pz - b.z), BACK) - 0.34; return Math.max(a * b.r, hypot(px - b.x, pz - b.z) - b.r - 9); }, b, b.r + 10, SOLID.ruin);
}
/** Buchten neben langen Wegen; `bays` merkt sie sich, `dressBays` stellt sie zum Schluss voll. */
const bays = new WeakMap<MapCanvas, (Pt & { r: number; rot: number })[]>();
export function wayBays(c: MapCanvas, p: Plan, most = 8) {
  const out: (Pt & { r: number; rot: number })[] = [], list: GenLink[] = c.rng.shuffle(p.links.filter((l) => l.kind !== 'secret' && l.trail.length > 7));
  for (const l of [...list, ...list]) {
    if (out.length >= most) break; const i = c.rng.int(2, l.trail.length - 3), q = l.trail[i]!, a = l.trail[i - 1]!, b = l.trail[i + 1]!, h = exact.atan2(b.x - a.x, b.z - a.z), side = c.rng.chance(0.5) ? 1 : -1, r = c.rng.range(3.4, 4.8), at = around(q, h + (side * Math.PI) / 2, r + 2.2);
    if (!c.inside(at.x, at.z, r + 5) || p.rooms.some((o) => dist(o.x, o.z, at.x, at.z) < o.r + r + (o === p.boss ? 10 : 5)) || p.links.some((o) => o !== l && o.pts.some((e) => dist(e.x, e.z, at.x, at.z) < r + 6)) || out.some((o) => dist(o.x, o.z, at.x, at.z) < 16)) continue;
    c.carve(sdEllipse(at.x, at.z, r, r * 1.25, h), at, r + 5, G.sand, 1); out.push({ ...at, r, rot: h - (side * Math.PI) / 2 });
  }
  bays.set(c, out);
}
export const bayList = (c: MapCanvas) => bays.get(c) ?? [];
/** Ein Windstein neben langen Wegen, auf der Seite zum Turm: Wer wartet, bis der Strahl vorbei ist, findet dort Schatten. */
export function wayStone(c: MapCanvas, p: Plan, l: GenLink) {
  const t = towerOf(p), run = l.pts.filter((q) => dist(q.x, q.z, l.a.x, l.a.z) > l.a.r + 5.5 && dist(q.x, q.z, l.b.x, l.b.z) > l.b.r + 5.5); if (run.length < 3) return;
  for (const at of run.length > 16 ? [0.28, 0.74] : [0.5]) for (const o of [0, 1, -1, 2, -2]) {
    const i = Math.round((run.length - 1) * at) + o, q = run[i], a = run[i - 1] ?? q, b = run[i + 1] ?? q; if (!q || a === b) continue; const h = exact.atan2(b!.x - a!.x, b!.z - a!.z), side = exact.sin(h + Math.PI / 2) * (t.x - q.x) + exact.cos(h + Math.PI / 2) * (t.z - q.z) > 0 ? 1 : -1, s = around(q, h + (side * Math.PI) / 2, 3), use = shadeUse((x, z) => c.open(x, z), t, s);
    if (use >= 0.4 && c.prop('wind_stone', s.x, s.z, { inSolid: true, tall: true, scale: c.rng.range(0.94, 1.08) })) break;
  }
}

// ------------------------------------------------------------ Boden

/** Die alte Straße: Platten, zwischen denen der Sand steht; Nebenwege sind nur ausgetreten. */
export function streets(c: MapCanvas, p: Plan) {
  for (const l of p.links) if (l.kind !== 'secret') for (const q of l.pts) {
    const main = l.kind === 'main', r = [l.a, l.b].find((o) => dist(q.x, q.z, o.x, o.z) < o.r * 1.1); if (r && dist(q.x, q.z, r.x, r.z) < (r === p.boss ? 14 : r.core ? r.core + 2 : r.r * 0.3)) continue;
    c.each(sdCircle(q.x, q.z, main ? 1.7 : 0.9), q, 4, 0.8, (i) => { if (!c.solid[i] && c.ground[i] === G.sand) c.ground[i] = main ? G.slab : G.path; });
  }
}
/** Sand weht vom Rand her über alles Gebaute; was Ereignisse an Gras, Moos und Schnee mitbringen, verschwindet darunter. */
export function sandblown(c: MapCanvas, p: Plan) {
  const soft = new Set<number>([G.grass, G.moss, G.ash, G.ember, G.shallow, G.snow, G.ice]), hard = new Set<number>([G.slab, G.stone, G.tile, G.path, G.dirt]);
  for (let i = 0; i < c.ground.length; i++) {
    if (c.solid[i]) continue; const g = c.ground[i]!, x = i % c.w, z = (i / c.w) | 0; if (soft.has(g)) { c.ground[i] = G.sand; continue; } if (!hard.has(g)) continue; const r = c.owner[i] ? p.rooms[c.owner[i]! - 1]! : null;
    const u = x * exact.cos(WIND) - z * exact.sin(WIND), v = x * exact.sin(WIND) + z * exact.cos(WIND), n = c.noise(u + 400, v * 0.42 + 400, 3.4, 52) * 0.8 + c.noise(x, z, 1.8, 53) * 0.2;
    if (n > (r ? (r.slot === 'secret' ? 0.92 : r === p.boss ? 1.02 : 1.06) - (dist(x + 0.5, z + 0.5, r.x, r.z) / r.r) * 0.42 : 0.56)) c.ground[i] = G.sand;
  }
}
/** Was anderswo grünt oder friert, steht hier als Stein im Sand. */
export function arid(c: MapCanvas) {
  c.removeProps((q) => ['fern', 'mushroom_glow', 'roots', 'coral', 'vines', 'reeds', 'snow_drift'].includes(q.kind)); for (const q of c.props) if (q.kind === 'bush') { q.kind = 'rock'; q.scale *= 0.5; q.collide = 0; }
}
/** Der Rand wird körperlich: Fels am Fels, Dürres und Knochen auf den Dünen, Schutt an den Mauern. */
export function verge(c: MapCanvas) {
  const kinds: Partial<Record<number, [number, PropKind[], PropKind[]]>> = {
    [SOLID.cliff]: [0.15, ['rock', 'rock_large', 'rock', 'bones', 'pillar_broken'], ['rock', 'rock', 'bones']], [SOLID.forest]: [0.07, ['dead_palm', 'rock', 'bones', 'stump', 'rock'], ['rock', 'bones', 'stump']],
    [SOLID.ruin]: [0.11, ['pillar_broken', 'rubble', 'wall_ruin', 'pillar', 'urn'], ['rubble', 'urn', 'rock']], [SOLID.wall]: [0.07, ['rubble', 'urn', 'pillar_broken', 'barrel'], ['rubble', 'urn']],
  };
  for (let z = 4; z < c.h - 4; z++) for (let x = 4; x < c.w - 4; x++) {
    const i = z * c.w + x; if (c.solid[i]) continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const j = i + dx + dz * c.w, k = c.solid[j] ? kinds[c.fill[j]!] : undefined; if (!k || !c.rng.chance(k[0])) continue; c.prop(c.rng.pick(k[dx + dz > 0 ? 2 : 1]), x + 0.5 + dx * 0.6, z + 0.5 + dz * 0.6, { inSolid: true, scale: c.rng.range(0.7, 1.2), light: false }); }
  }
}
