/**
 * Freie Expeditionen aus fertigen Orten: Jedes Gebiet hält einen großen Vorrat an gezeichneten Räumen bereit, der Startwert mischt ihn.
 * `cast` verteilt sie: Nie zwei Orte derselben Bauart hintereinander, und ein Ort kommt dorthin, wo sein Wahrzeichen nicht in einem Ausgang stünde. Dafür darf er auch spiegelverkehrt gebaut werden.
 * Aufträge haben eigene Karten und gehen hier nicht durch.
 */
import type { PropKind } from '../../../../contracts/ids';
import type { RoomType } from '../../../../contracts/sim';
import { exact } from '../../../../core/exact';
import { hash2, Rng } from '../../../../core/rng';
import { BACK, GROUND, OPENWORK, SOLID, sdCircle, type MapCanvas, type Pt, type Sdf } from '../canvas';
import type { GenRoom, Plan } from '../plan';
import type { RoomCtx } from '../stage';
import type { RoomModule } from './types';

/** Ein Ort im Vorrat. `hero`: Stellen im Bild [rechts, hinten], an denen sein Wahrzeichen steht; ohne Angabe hinten in der Mitte */
export interface Piece { m: RoomModule; /** Bauart: steht nie zweimal hintereinander */ kin: string; hero?: readonly (readonly [number, number])[] }
export interface Pool { start: Piece[]; fight: Piece[]; key: Piece[]; camp: Piece[]; secret: Piece[]; boss?: Piece[]; /** Siegelräume stehen im Vorrat, auch wenn dort ein Zwischenboss wartet (Nebelmeer) */ chief?: true; sides: Partial<Record<RoomType, Piece[]>> }

const FREE = new WeakSet<GenRoom>(), FLIPPED = new WeakSet<GenRoom>(), CASTS = new WeakMap<Plan, Map<GenRoom, RoomModule>>();
/** Raum einer freien Expedition: Ausgänge liegen, wo der Grundriss sie braucht, nicht wo der Ort sie erwartet */ export const isFree = (r: GenRoom) => FREE.has(r);
/** Spiegelverkehrt gebaut (rechts und links im Bild vertauscht) */ export const isFlipped = (r: GenRoom) => FLIPPED.has(r);
/** Ganze Karte mit Boss am Ende; Ausschnitte für alte Aufträge enden an einem Siegelraum */
export const isWhole = (p: Plan) => p.boss.slot === 'boss' && p.start.slot === 'start';
/** Form auf der Karte, im Bild links-rechts gespiegelt um `at`: Auf der Karte tauschen x und z die Rollen */
export const flipped = (at: Pt, f: Sdf): Sdf => (x, z) => f(at.x + z - at.z, at.z + x - at.x);

const HERO: Piece['hero'] = [[0, 7.4], [-5, 6], [5, 6]], D = Math.SQRT1_2;
/** Wie sehr stören die Wege das Wahrzeichen? */
function clash(p: Plan, r: GenRoom, hero: NonNullable<Piece['hero']>, side: number): number {
  let sum = 0; for (const [rt, up] of hero) {
    const x = r.x + (rt * side - up) * D, z = r.z + (-rt * side - up) * D; let near = Infinity;
    for (const l of p.links) if (l.a === r || l.b === r) for (const q of l.pts) near = Math.min(near, (q.x - x) ** 2 + (q.z - z) ** 2);
    sum += near < 4 ? 1 : near < 10 ? 0.5 : near < 18 ? 0.15 : 0;
  }
  return sum / hero.length;
}
/** Siegelraum des Zwischenbosses: der tiefere von beiden (dieselbe Regel wie im Kartenbau) */ export const denOf = (p: Plan) => p.rooms.filter((r) => r.slot === 'key').reduce((a, b) => (b.depth > a.depth ? b : a));
/** Verteilt die Orte auf einen Grundriss. Reiner Zufall aus der Lage der Räume, die der Startwert schon verschoben hat. */
export function cast(p: Plan, pool: Pool, /** auch die Raumgrößen mischen: Bei rechtwinkligen Grundrissen liegen die Räume auf festen Punkten, sonst gäbe es dort nur eine Handvoll Karten */ sizes = false): Map<GenRoom, RoomModule> {
  const known = CASTS.get(p); if (known) return known; const out = new Map<GenRoom, RoomModule>(), kin = new Map<GenRoom, string>(), rng = new Rng(p.rooms.reduce((h, r) => hash2(h, r.x * 1024 + r.z + (sizes ? Math.round(r.r * 4096) * 7919 : 0)), 0x0f4e)); CASTS.set(p, out);
  const decks = new Map<Piece[], Piece[]>(), listOf = (r: GenRoom): Piece[] => (r.slot === 'side' ? pool.sides[r.type] ?? pool.sides.treasure! : pool[r.slot] ?? []);
  for (const r of [...p.rooms].sort((a, b) => a.depth - b.depth || a.id - b.id)) {
    if (!pool.chief && r.tags.some((t) => t.startsWith('mini:'))) continue; // Der Zwischenboss hat seinen eigenen Raum
    const list = listOf(r); if (!list.length) continue; let deck = decks.get(list); if (!deck?.length) decks.set(list, (deck = rng.shuffle([...list])));
    const next = new Set(r.links.map((id) => kin.get(p.rooms[id]!))); let best = 0, low = Infinity, turn = 1;
    // Die vordersten Karten des Stapels: So passt der Ort zum Platz, und die Reihenfolge bleibt trotzdem Zufall
    for (let i = 0; i < Math.min(6, deck.length); i++) { const q = deck[i]!, first = rng.chance(0.5) ? 1 : -1; for (const side of [first, -first]) { const v = clash(p, r, q.hero ?? HERO!, side) + (next.has(q.kin) ? 0.8 : 0) + i * 0.03; if (v < low - 1e-6) { low = v; best = i; turn = side; } } }
    const q = deck.splice(best, 1)[0]!; kin.set(r, q.kin); FREE.add(r); if (turn < 0) FLIPPED.add(r); out.set(r, q.m);
  }
  return out;
}
/** Nebenräume: Truhe, Schrein oder Ereignis kommen an die erste freie Stelle (gen/populate). Dort liegt nie ein Becken oder Loch. */
export function reserve(x: RoomCtx) { if (x.room.slot !== 'side' && x.room.slot !== 'secret') return; const s = x.at(x.spots[0]!, x.room.r - 3.4); x.c.keep(sdCircle(s.x, s.z, 2.4), s, 4); }
/** Helle Spur vom Ausgang bis kurz vor die Raummitte: Der Hauptweg läuft sichtbar durch jeden Ort. */
export function lead(c: MapCanvas, p: Plan, r: GenRoom, main: number, side: number, /** nur auf diesen Belägen, gebaute Böden bleiben ganz */ over: readonly number[], half = 1.5, rough = 0.6, stop = 0.34) {
  const before = c.ground.slice();
  for (const l of p.links) if (l.kind !== 'secret' && (l.a === r || l.b === r)) c.paintPath(l.pts.filter((q) => { const d = Math.sqrt((q.x - r.x) ** 2 + (q.z - r.z) ** 2); return d < r.r * 1.6 && d > Math.max(r.core + 0.6, r.r * stop); }), l.kind === 'main' ? half : half * 0.7, l.kind === 'main' ? main : side, rough);
  for (let i = 0; i < before.length; i++) if (c.ground[i] !== before[i] && !over.includes(before[i]!)) c.ground[i] = before[i]!;
}

/** Was einen Ort trägt: Art und kleinste Größe, ab der es auf dem Telefon mindestens ein Fünftel des Bildes hoch ist */
const TALL: Partial<Record<PropKind, number>> = {
  statue: 1.4, statue_broken: 1.6, statue_giant: 0.7, obelisk: 1, monolith: 1.1, arch: 0.8, arch_broken: 1, pillar: 1.5, chain_pillar: 1.3, house_ruin: 0.7, tower_ruin: 0.7, gatehouse: 0.6, giant_ribs: 0.9, eclipse_shard: 1.3, rift: 1.2, tent: 0.9, sail_tent: 0.9, crane: 0.9, gearwork: 1, stilt_hut: 0.7, smoke_hut: 0.8,
  bell_frame: 1.1, bell_tower: 0.6, crystal_blue: 2, crystal_violet: 2, coral: 2.4, giant_clam: 1.9, mast: 0.9, ship_stern: 0.8, ship_rib: 0.9, sea_stack: 1, apple_tree: 1, tree_pine: 1.5, tree_dead: 1.3, tree_giant: 0.6, ice_spire: 1.7, frozen_fountain: 0.8, telescope: 1, hearth: 1.1, sun_gate: 0.8, boat: 1.4, anchor: 2, pipes: 1.3, bookshelf: 1.1, archive_shelf: 1,
  candle_wall: 1.2, cask: 1.2, giant_skull: 0.8, stairs: 1, well: 1.2, cage: 1.2, haystack: 1, chimney: 0.8, forge_ruin: 0.7, prop_beam: 1.2, drop_hammer: 0.9, figurehead: 1.2, buoy: 1.5, cold_forge: 0.9, greenhouse_wall: 0.9, loom: 1, net_rack: 1.2,
};
const SPOTS: readonly (readonly [number, number])[] = [[-7, 4.4], [7, 4.4], [-4.8, 5.8], [4.8, 5.8], [-8.8, 2], [8.8, 2], [-9.6, -0.6], [9.6, -0.6], [-6, 7.2], [6, 7.2], [0, 6.4]];
/** Stünde hier etwas Hohes zwischen der Kamera und einem Ding zum Benutzen? */
const veils = (c: MapCanvas, x: number, z: number) => c.interactables.some((i) => { if (i.kind === 'breakable') return false; const dx = x - i.x, dz = z - i.z, along = (dx + dz) * D; return along > -0.5 && along < 5 && Math.abs(dx - dz) * D < 2.4; });
/** Ein Bogen braucht eine freie Öffnung: kein Hausrat darunter, keine Mauer darin */
const clear = (c: MapCanvas, x: number, z: number, r: number) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (c.solid[c.idx(x + a * r * 0.6, z + b * r * 0.6)]) return false; return !c.props.some((q) => q.collide > 0 && Math.abs(q.x - x) < r + q.collide && Math.abs(q.z - z) < r + q.collide); };
/** Einrichtung gehört in den Raum, nicht hinter seine Mauer */
const INDOORS = /^(hearth|bookshelf|archive_shelf|bunk|child_bed|table|long_table|feast|loom|bath_tub|bread_oven|wine_press|printing_press|drafting_table|weapon_rack)$/;
const behind = (c: MapCanvas, x: number, z: number) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => { const i = c.idx(x + a!, z + b!); return c.solid[i] && c.fill[i] !== SOLID.void && c.fill[i] !== SOLID.water; });
/** Jeder Ort braucht etwas, woran man ihn erkennt. Stand sein Wahrzeichen einem Ausgang im Weg, kommt eines aus `kinds` an die nächste gute Stelle im Bild. */
export function crown(c: MapCanvas, p: Plan, kinds: readonly (readonly [PropKind, number])[], /** auch ins Wasser oder über den Abgrund; nicht im Nebelmeer, dort hielte das Boot es für eine Klippe */ inSolid = true, /** hat schon eines, das hier nicht als hoch gilt */ has: (r: GenRoom) => boolean = () => false) {
  const used = kinds.map(() => 0); c.removeProps((q) => INDOORS.test(q.kind) && behind(c, q.x, q.z));
  for (const r of p.rooms) {
    if (!FREE.has(r) || has(r)) continue; const seen = c.props.some((q) => { const min = TALL[q.kind]; if (min === undefined || q.scale < min - 0.01) return false; const dx = q.x - r.x, dz = q.z - r.z, rt = (dx - dz) * D, up = (-dx - dz) * D; return Math.abs(rt) < 11 && up > -3 && up < 8.2; }); if (seen) continue;
    const start = (r.id * 5 + (r.x & 7)) % kinds.length, turn = kinds.map((_, i) => (start + i) % kinds.length).sort((a, b) => used[a]! - used[b]!) /* zuerst, was auf dieser Karte noch nicht steht */, first = r.x & 1;
    spot: for (let i = 0; i < SPOTS.length; i++) { const [rt, up] = SPOTS[i ^ (i < 10 ? first : 0)]!, x = r.x + (rt - up) * D, z = r.z + (-rt - up) * D; if (veils(c, x, z)) continue; for (const n of turn) { const [kind, scale] = kinds[n]!; if (kind in OPENWORK && !clear(c, x, z, 2.4 * scale)) continue; if (INDOORS.test(kind) && c.solid[c.idx(x, z)]) continue; if (c.prop(kind, x, z, { rot: BACK + Math.PI - Math.sign(rt) * 0.25, scale, tall: true, inSolid })) { used[n]!++; break spot; } } }
  }
}
/** Flachwasser, das nach dem Malen der Wege nur noch ein schmaler Streifen ist, wird wieder Boden: Sonst sähe es aus wie ein Riss */
export function tidy(c: MapCanvas) {
  const wet = (i: number) => c.ground[i] === GROUND.shallow && !c.solid[i], keep = new Uint8Array(c.w * c.h);
  for (let z = 2; z < c.h - 4; z++) for (let x = 2; x < c.w - 4; x++) { let all = true; for (let b = 0; b < 3 && all; b++) for (let a = 0; a < 3 && all; a++) all = wet((z + b) * c.w + x + a); if (all) for (let b = 0; b < 3; b++) for (let a = 0; a < 3; a++) keep[(z + b) * c.w + x + a] = 1; }
  for (let i = 0; i < keep.length; i++) if (wet(i) && !keep[i] && c.owner[i]) c.ground[i] = GROUND.stone;
}
/** Taschen, die ein Einschnitt bis auf einen Spalt vom Raum trennt, wachsen zu: Dort käme niemand hin, wohl aber ein Rohstoff zu liegen. */
export function plug(c: MapCanvas, r: GenRoom) {
  const id = r.id + 1, k = Math.ceil(r.r * 1.7), x0 = Math.max(3, r.x - k), x1 = Math.min(c.w - 4, r.x + k), z0 = Math.max(3, r.z - k), z1 = Math.min(c.h - 4, r.z + k), W = c.w, seen = new Set<number>(), queue: number[] = [];
  const wide = (i: number) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (c.solid[i + a + b * W]) return false; return true; }, put = (i: number) => { const x = i % W, z = (i / W) | 0; if (x < x0 || x > x1 || z < z0 || z > z1 || seen.has(i) || !wide(i)) return; seen.add(i); queue.push(i); };
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const i = z * W + x; if (c.lane[i] && c.owner[i] === id && (x - r.x) ** 2 + (z - r.z) ** 2 < (r.r * 0.75) ** 2) put(i); }
  for (let n = 0; n < queue.length; n++) for (const d of [1, -1, W, -W]) put(queue[n]! + d);
  if (!seen.size) return; const shut: number[] = [];
  for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const i = z * W + x; if (c.solid[i] || c.owner[i] !== id || c.lane[i]) continue; let near = false; for (let b = -1; b <= 1 && !near; b++) for (let a = -1; a <= 1 && !near; a++) near = seen.has(i + a + b * W); if (!near) shut.push(i); }
  // von außen nach innen: jede Zelle übernimmt, was neben ihr liegt
  for (let left = shut, go = true; go && left.length;) { const rest: number[] = []; for (const i of left) { const j = [1, -1, W, -W].map((d) => i + d).find((o) => c.solid[o] && c.fill[o] !== SOLID.none); if (j === undefined) rest.push(i); else { c.solid[i] = 1; c.fill[i] = c.fill[j]!; } } go = rest.length < left.length; left = rest; }
}
/** Ein Loch, das ans Wasser stößt, läuft voll: Sonst endete die Wasserfläche an der Kante wie abgeschnitten */
export function drown(c: MapCanvas) {
  const seen = new Uint8Array(c.fill.length), near = [1, -1, c.w, -c.w, 2, -2, 2 * c.w, -2 * c.w];
  for (let i = 3 * c.w; i < seen.length - 3 * c.w; i++) {
    if (seen[i] || !c.solid[i] || c.fill[i] !== SOLID.void) continue; const part = [i]; seen[i] = 1; let wet = false;
    for (let k = 0; k < part.length; k++) for (const d of near) { const j = part[k]! + d; if (j < 0 || j >= seen.length || !c.solid[j]) continue; if (c.fill[j] === SOLID.water) wet = true; else if (c.fill[j] === SOLID.void && !seen[j]) { seen[j] = 1; part.push(j); } }
    if (wet) for (const j of part) c.fill[j] = SOLID.water;
  }
}
/** Rinnen, die nur eine Zelle breit auslaufen, sehen zerfranst aus: Sie werden Boden wie daneben */
export function trim(c: MapCanvas) {
  const { w } = c, wet = (i: number) => !!c.solid[i], thin: number[] = [];
  for (let i = 2 * w; i < c.fill.length - 2 * w; i++) if (c.solid[i] && c.fill[i] === SOLID.water && ![0, 1, w, w + 1].some((o) => wet(i - o) && wet(i - o + 1) && wet(i - o + w) && wet(i - o + w + 1))) thin.push(i);
  for (const i of thin) { const j = [1, -1, w, -w].map((d) => i + d).find((k) => !c.solid[k]); if (j === undefined) continue; c.solid[i] = 0; c.ground[i] = c.ground[j]!; if (!c.owner[i]) c.owner[i] = c.owner[j]!; }
}
/** Licht an jeder Mündung eines Hauptwegs, auf der hinteren Seite: So zeigt schon der Blick aus der Raummitte, wo es weitergeht. */
export function lamps(c: MapCanvas, p: Plan, kind: PropKind) {
  for (const l of p.links) if (l.kind === 'main') for (const r of [l.a, l.b]) {
    if (!FREE.has(r)) continue; const pts = l.a === r ? l.pts : [...l.pts].reverse(), i = pts.findIndex((q) => (q.x - r.x) ** 2 + (q.z - r.z) ** 2 > (r.r * 0.92) ** 2); if (i < 1) continue;
    const q = pts[i]!, o = pts[i - 1]!, h = exact.atan2(q.x - o.x, q.z - o.z), nx = exact.cos(h), nz = -exact.sin(h), rear = nx + nz < 0 ? 1 : -1;
    for (const [side, off] of [[rear, 2.2], [rear, 3], [-rear, 2.2], [-rear, 3]] as const) if (c.prop(kind, q.x + nx * side * off, q.z + nz * side * off, { rot: BACK + Math.PI })) break;
  }
}
/** Umland am Hang wie `hang` (heights_kit), nur grob gerechnet: Bei siebzehn Orten auf einer Karte dauert es sonst zu lang. */
export function slope(c: MapCanvas, p: Plan, back: number, wood: number) {
  const spots: { x: number; z: number; r: number }[] = p.rooms.map((r) => ({ x: r.x, z: r.z, r: r.r })), B = 4; for (const l of p.links) for (let i = 0; i < l.pts.length; i += 2) spots.push({ x: l.pts[i]!.x, z: l.pts[i]!.z, r: l.width / 2 });
  for (let bz = 0; bz < c.h; bz += B) for (let bx = 0; bx < c.w; bx += B) {
    let low = Infinity, q = spots[0]!; for (const o of spots) { const d = Math.sqrt((o.x - bx - 2) ** 2 + (o.z - bz - 2) ** 2) - o.r; if (d < low) { low = d; q = o; } }
    for (let z = bz; z < Math.min(c.h, bz + B); z++) for (let x = bx; x < Math.min(c.w, bx + B); x++) c.fill[z * c.w + x] = (x - q.x + z - q.z) * D + (c.noise(x, z, 9, 87) - 0.5) * 6 > 0 ? SOLID.void : c.noise(x, z, 26, 41) > 0.52 ? wood : back;
  }
}
