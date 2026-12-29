/**
 * Bausatz für die Abschnitte der Wüste: Jeder Auftrag beschreibt Umland, Wege, Raumformen und Räume selbst (docs/MISSIONEN.md). Grundrisse: gen/sections/lightsands.ts, die Räume
 * tragen hier dieselben Zeichen. Was überall gilt, macht der Bausatz: Jeder Kampf- und Zielraum bekommt Windsteine und eine Kurbel, der Turm steht, wo der Grundriss ihn hinsetzt.
 */
import { exact } from '../../../../core/exact';
import type { LevelMap, PropPlacement } from '../../../../contracts/sim';
import { TAU, dist } from '../../../../core/math';
import { bodiesOf, bodyDist } from '../../../colliders';
import { SHADES, SHADE_LEN, WALL_SHADE } from '../../beam';
import { BACK, GROUND, SOLID, sdCircle, type MapCanvas, type Pt } from '../canvas';
import { jammed, propSpot, thingSpot } from '../outline';
import type { GenRoom, Plan } from '../plan';
import { Stage, type RoomCtx } from '../stage';
import { calm } from './ashlands_scenes';
import type { Shape } from './ashlands_kit';
import * as L from './lightsands_scenes';
import { isFlipped, isFree, isWhole, reserve } from './free_kit';
import { ort, stageOf, type Ort, type Part, type Patch, type Piece, type Place } from './orte_kit';
import { LANDMARKS } from '../room';
import { flood, gateOn, reached, walkMask } from '../walk';
import type { RegionGen, RoomModule } from './types';

export interface SandRoom extends RoomModule { /** Windsteine im Raum, sonst drei */ stones?: number; /** Mindestabstand der Steine von der Mitte, Anteil des Radius */ share?: number; /** ohne Kurbel: Der Ablauf bringt seine eigene mit, oder hier fällt kein Licht */ crank?: false; /** von Hand gesetzt */ eigen?: true; /** Raumform und Umland, wenn der Ort keinen eigenen Umriss hat (freie Expedition) */ form?: Shape; wand?: number }
export interface SandLook {
  /** was zwischen den Räumen liegt, solange `land` nichts anderes malt; sonst Dünen */ base?: number; /** Boden, sonst Sand */ floor?: number;
  land?(c: MapCanvas, p: Plan): void; /** Raumform je Zeichen, `_` für alle übrigen; sonst vom Wind geformt */ shape?: Record<string, Shape>; route?: RegionGen['route'];
  rooms: Record<string, SandRoom>; /** Szenen am Wegrand; sonst Lampen, Säulen und Spiegel wie im ganzen Gebiet */ wayside?: RegionGen['wayside']; finish?(c: MapCanvas, p: Plan): void;
  /** Dinge am Weg zwischen zwei Räumen, von Hand gesetzt (orte_kit); dann entfallen die zufälligen Buchten und Wegränder */ legs?(c: MapCanvas, p: Plan): void;
  /** Zwischenboss dieses Abschnitts und sein Raum */ mini?: string; /** keine alten Lichtrinnen und Buchten im Umland */ bare?: true;
}
/** Räume mit eigenem Wahrzeichen: Der Bausatz stellt ihnen keinen Blickfang dazu */
export const eigen = new WeakSet<GenRoom>();
const signOf = (p: Plan, r: GenRoom) => Object.keys(p.byKey).find((k) => p.byKey[k] === r)!;
/** Raum: Name, Einrichtung und, wo nötig, Form des Bodens, Zahl der Steine, Platz des Ziels */
export const room = (name: string, dress: (x: RoomCtx) => void, o: Partial<SandRoom> = {}): SandRoom => ({ name, dress, ...o });
/** Von Hand gesetzter Ort (orte_kit) mit den Regeln der Wüste. Erst steht alles, was ihn ausmacht; Windsteine, Kurbel, Ziele und Funde suchen sich danach ihren Platz. Windsteine aus der Liste zählen mit. */
export const raum = (name: string, o: Place, more: Partial<SandRoom> = {}): SandRoom => {
  type Fassung = { o: Place; m: Ort }; const m = ort(name, { ...o, starr: true }), fest: Fassung = { o, m }; let frei: Fassung | null = null, other: Fassung | null = null; const neu = (q: Place): Fassung => ({ o: q, m: ort(name, { ...q, starr: true }) });
  /** Freie Expeditionen bauen Orte auch spiegelverkehrt, und der Turm steht dort woanders: Windsteine sucht immer der Bausatz aus */
  const as = (r: GenRoom, p?: Plan) => (isFlipped(r) ? (other ??= neu(gespiegelt(ohne(o)))) : isFree(r) || (p && isWhole(p)) ? (frei ??= neu(ohne(o))) : fest);
  return {
    ...m, eigen: true, dress() { /* steht schon */ }, ...more, ...(o.umriss ? { umriss(c: MapCanvas, r: GenRoom, floor: number) { as(r).m.umriss!(c, r, floor); } } : {}),
    shape(x) {
      const { o, m } = as(x.room, x.plan), n = x.c.props.length; if (isFree(x.room)) reserve(x); build(x, o, m, n);
      // Kein Windstein rückt dem Ziel auf den Leib
      if (o.mark) { const q = stageOf(x, o.view).w(...o.mark); ziele.set(x.room, q); x.c.keep(sdCircle(q.x, q.z, 2.8), q, 4); }
    },
  };
};
/** Ort, in dem ein Ereignis zuerst seinen Platz sucht: Vorab gibt es nur Boden und Umriss */
export const spaet = (name: string, o: Place, more: Partial<SandRoom> = {}): SandRoom => { const m = ort(name, { ...o, tall: [], set: [], starr: true }); return { ...m, eigen: true, dress(x) { build(x, daneben(x, o), null, x.c.props.length); }, ...more }; };
/** Truhe, Hebel und Leute stehen dort schon: Was in ihnen steckte, rückt im Bild zur Seite, und findet es keinen Platz, entfällt es */
function daneben(x: RoomCtx, o: Place): Place {
  const s = stageOf(x, o.view), spots = x.c.interactables.flatMap((i) => thingSpot(i) ?? []), free = ([kind, r, f, rot = 0, scale = 1, variant = 0]: Piece) => { const q = propSpot({ kind, variant, ...s.w(r, f), rot: s.rot + rot, scale }); return !q || !spots.some((t) => jammed(q, t)); };
  const move = (p: Piece): Piece[] => { for (const d of [0, 1.2, -1.2, 2, -2, 2.8, -2.8]) { const q = [p[0], p[1] + d, ...p.slice(2)] as unknown as Piece; if (free(q)) return [q]; } return []; };
  return { ...o, tall: o.tall?.flatMap(move), set: o.set.flatMap(move) };
}
function build(x: RoomCtx, o: Place, m: Ort | null, n: number) {
  // Einbrüche und Vorsprünge rücken nie in den Laufweg, wo immer er auf dieser Karte liegt
  const ways = () => { if (!o.core) for (const l of x.plan.links) if (l.a === x.room || l.b === x.room) { const pts = l.pts.filter((q) => dist(q.x, q.z, x.room.x, x.room.z) < x.room.r + 14); x.c.carvePath(pts, 2.2, GROUND.sand); x.c.keepPath(pts, 1.6); } };
  const s = stageOf(x, o.view), { c } = x, rest: Ort = m ?? ort('', { ...o, riss: [], mass: [], floor: [], open: [], starr: true });
  for (const p of o.tall ?? []) niche(x, s, p); if (m) { m.shape!(x); ways(); for (const p of o.set) niche(x, s, p); } else { for (const p of o.set) niche(x, s, p); rest.shape!(x); } rest.dress(x);
  for (const p of c.props.slice(n)) {
    if (o.tall?.some((t) => t[0] === p.kind)) LANDMARKS.add(p);
    /* Wehen liegen quer zum Wind, und man geht hindurch */ if (p.kind === 'sand_drift') { p.collide = 0; p.rot = L.WIND; }
    /* eine freistehende Treppe ist fest */ if (p.kind === 'stairs') p.collide = 1.3 * p.scale;
    /* Fassung 3: eine Lampe, die niemand mehr anzündet */ if (p.kind === 'brass_lamp' && p.variant === OUT) { p.variant = 0; c.lights = c.lights.filter((l) => l.x !== p.x || l.z !== p.z); }
  }
  c.removeProps(() => false); // Nachbarschaften neu zählen
}
/** Fassung einer Lampe, die nicht brennt */ export const OUT = 3;
const ohne = (o: Place): Place => ({ ...o, tall: o.tall?.filter((p) => p[0] !== 'wind_stone') });
/** Derselbe Ort, im Bild links und rechts vertauscht. Auf der Karte tauschen dabei Osten und Süden die Rollen. */
function gespiegelt(o: Place): Place {
  const karte = o.view === 'karte', at = (r: number, f: number): [number, number] => (karte ? [f, r] : [-r, f]), thing = ([k, r, f, rot = 0, ...rest]: Piece): Piece => [k, ...at(r, f), karte ? Math.PI / 2 - rot : -rot, ...rest] as Piece;
  const area = ([g, r, f, hw, hd, rough, rot = 0, form]: Patch): Patch => [g, ...at(r, f), karte ? hd : hw, karte ? hw : hd, rough, -rot, form] as Patch, flat = ([g, r, f, hw, hd, rough, rot = 0, form]: Patch): Patch => [g, -r, f, hw, hd, rough, -rot, form] as Patch;
  return { ...o, umriss: o.umriss?.map(([r, f, hw, hd, rot = 0, form]) => [-r, f, hw, hd, -rot, form] as Part), riss: o.riss?.map(flat), floor: o.floor?.map(area), mass: o.mass?.map(area), open: o.open?.map(area), set: o.set.map(thing), tall: o.tall?.map(thing), far: o.far?.map(thing) };
}
/** Was über den Rand ragt, bekommt genau so viel Platz in Düne und Mauer, wie sein Umriss braucht */
function niche(x: RoomCtx, s: Stage, [kind, r, f, rot = 0, scale = 1, variant = 0]: Piece) {
  const { c, room } = x, at = s.w(r, f), t = s.rot + rot, k = exact.cos(t) * scale, n = exact.sin(t) * scale, shape = propSpot({ kind, variant, ...at, rot: t, scale })?.shape, ground = c.ground[c.idx(at.x, at.z)]!; if (!shape) return;
  for (let i = 0; i < shape.xs.length; i++) {
    if (!(shape.bits[i]! & 3)) continue; const px = at.x + shape.xs[i]! * k + shape.zs[i]! * n, pz = at.z + shape.zs[i]! * k - shape.xs[i]! * n;
    for (const dx of [-0.6, 0.6]) for (const dz of [-0.6, 0.6]) { if (!c.inside(px + dx, pz + dz, 4)) continue; const j = c.idx(px + dx, pz + dz); if (c.solid[j] && c.fill[j] !== SOLID.void) { c.solid[j] = 0; c.fill[j] = SOLID.none; c.ground[j] = ground; c.owner[j] = room.id + 1; } }
  }
}
/** Fester Platz des Ziels */ const ziele = new WeakMap<GenRoom, Pt>();
/** Rückt Steine und Kurbel so weit von den Dingen des Orts ab, dass später nichts davon weichen muss */
function apart<T>(x: RoomCtx, by: number, fn: () => T, /** auch von allem Kleinen, sonst nur von Wahrzeichen */ small = true): T {
  const { c } = x, goal = ziele.get(x.room), stand = goal && c.prop('crate', goal.x, goal.z, { rot: 0, variant: 0, collide: 1.5, onLane: true, inSolid: true }), near = x.c.props.filter((p) => p.collide > 0 && p.kind !== 'wind_stone' && (small || LANDMARKS.has(p)) && dist(p.x, p.z, x.room.x, x.room.z) < x.room.r + 6), was = near.map((p) => p.collide); for (const p of near) p.collide = Math.max(p.collide, ...bodiesOf(p).map((b) => b.r + Math.max(dist(b.x, b.z, p.x, p.z), dist(b.x + b.dx, b.z + b.dz, p.x, p.z)))) + by; const loose = small ? [] : c.props.filter((p) => p.collide > 0 && p.kind !== 'wind_stone' && !LANDMARKS.has(p) && p !== stand && dist(p.x, p.z, x.room.x, x.room.z) < x.room.r + 6), kept = loose.map((p) => p.collide); for (const p of loose) p.collide = 0.01; const out = fn();
  near.forEach((p, i) => { p.collide = was[i]!; }); loose.forEach((p, i) => { p.collide = kept[i]!; }); if (stand) c.removeProps((p) => p === stand); return out;
}

/** Regel jedes Kampf- und Zielraums: Windsteine und eine Kurbel, neben allem, was den Ort ausmacht */
export const geregelt = (m: SandRoom): SandRoom => ({ ...m, shape(x) {
  m.shape?.(x); const s = x.room.slot; if (s !== 'fight' && s !== 'key') return; const by = m.eigen ? 1.2 : 0;
  // An den Mündungen schließen Tore: Dort steht nur ein Stein, wenn der Raum sonst keinen Platz hat. Wird es eng, weicht erst das Kleinzeug
  if (m.stones !== 0) for (const [clear, least, small] of [[3.6, 0, true], [3.6, 0, false], [2.6, 0, false], [0, 0, false], [0, -2, false]] as const) {
    const { c, room: r } = x, lane = c.lane.slice(), there = c.props.filter((p) => p.kind === 'wind_stone' && dist(p.x, p.z, r.x, r.z) < r.r + 2).length, want = small ? m.stones ?? 3 : 2; if (there >= want) { if (small) continue; break; }
    if (clear) for (const l of x.plan.links) if (l.a === r || l.b === r) for (const [from, half] of [[0.55, clear], [0.85, clear * 1.5]] as const) c.keepPath(l.pts.filter((q) => { const d = dist(q.x, q.z, r.x, r.z); return d > r.r * from && d < r.r + 8; }), half);
    apart(x, least < 0 ? 0 : by, () => L.stones(x, want, m.share, least), small); c.lane.set(lane);
  }
  if (m.crank !== false && ![by / 2, 0].some((k) => apart(x, k, () => L.crank(x, false)))) L.crank(x);
} });
/** Nach allem anderen: Was flach in Kurbeln ragt, entfällt, und kein Krug hält ein Wahrzeichen für versperrt */
export const ordnen = (c: MapCanvas, p: Plan) => { const barred = gateLines(c, p); spread(c, p, barred); untangle(c, p, barred); unveil(c, p); unblock(c, p); reachable(c, p); };
type Bar = Pt & { rot: number; len: number };
/** Findet das Tor, das ein Ding mit Halbmesser `reach` berühren würde. Die Pfosten stehen etwas weiter außen als die Sperre. */
const barredBy = (gates: readonly Bar[]) => (x: number, z: number, reach: number) => gates.find((g) => {
  const dx = x - g.x, dz = z - g.z, u = exact.cos(g.rot), v = -exact.sin(g.rot), half = g.len / 2 + 0.9, k = Math.max(-half, Math.min(half, dx * u + dz * v));
  return dist(dx, dz, u * k, v * k) < reach;
});
/** Tore entstehen erst nach allem hier, ihre Linie steht aber schon fast fest */
const gateLines = (c: MapCanvas, p: Plan) => barredBy(p.rooms.filter((r) => r.lock).flatMap((r) => p.links.filter((l) => (l.a === r || l.b === r) && l.kind !== 'secret').flatMap((l) => gateOn(c, l, r, 'portcullis', r.slot === 'boss') ?? [])));
/** Zwei Windsteine behält jeder Raum. Steht dieser hier darüber hinaus? */
const spare = (props: readonly PropPlacement[], rooms: readonly (Pt & { r: number })[], p: Pt) => rooms.every((r) => dist(r.x, r.z, p.x, p.z) > r.r + 2 || props.filter((q) => q.kind === 'wind_stone' && dist(q.x, q.z, r.x, r.z) < r.r + 1).length > 2);
/** Musste ein Windstein einem versperrten Weg weichen, steht in seinem Raum nur noch einer: Dann kommt an anderer Stelle einer dazu, wo ringsum genug Platz zum Vorbeigehen bleibt */
function restone(m: LevelMap) {
  const t = m.tower; if (!t) return; const open = (x: number, z: number) => m.solid[Math.floor(z) * m.w + Math.floor(x)] === 0;
  for (const r of m.rooms) {
    if (r.type !== 'combat' && r.type !== 'elite') continue; const left = m.props.filter((p) => p.kind === 'wind_stone' && dist(p.x, p.z, r.x, r.z) < r.r + 1.5); if (left.length !== 1) continue;
    const one = left[0]!, near = m.props.filter((p) => !p.hidden && p.collide > 0 && dist(p.x, p.z, r.x, r.z) < r.r + 6).flatMap(bodiesOf); let best: Pt | null = null, top = -Infinity;
    /* findet sich nichts Gutes, genügt ein kürzerer Schatten */ for (const least of [0.4, 0.15]) for (let d = r.r * 0.4 + 1.2; d < r.r - 1 && (least > 0.2 || !best); d += 0.8) for (let k = 0; k < 32; k++) {
      const a = (k / 32) * TAU, x = r.x + exact.sin(a) * d, z = r.z + exact.cos(a) * d, use = L.shadeUse(open, t, { x, z }); if (use < least || dist(x, z, one.x, one.z) < 4.5) continue;
      // Hinter ihm liegt kein Ausgang, und zwischen ihm und allem anderen kommt jeder hindurch
      if ([-0.4, -0.2, 0, 0.2, 0.4].some((o) => [2, 3.5].some((e) => open(r.x + exact.sin(a + o) * (r.r + e), r.z + exact.cos(a + o) * (r.r + e))))) continue;
      if (near.some((b) => bodyDist(b, x, z) < one.collide + 1.3) || m.gates.some((g) => dist(g.x, g.z, x, z) < g.len / 2 + 2.6) || m.interactables.some((i) => dist(i.x, i.z, x, z) < one.collide + 2)) continue;
      let clear = true; for (let q = 0; q < 12 && clear; q++) clear = open(x + exact.sin((q / 12) * TAU) * (one.collide + 1.2), z + exact.cos((q / 12) * TAU) * (one.collide + 1.2)); if (!clear) continue;
      const score = use * 3 + Math.min(9, dist(x, z, one.x, one.z)) * 0.16; if (score > top) { top = score; best = { x, z }; }
    }
    if (best) m.props = [...m.props, { ...one, x: best.x, z: best.z, rot: one.rot + 1.3 }];
  }
}
/** Letzter Blick auf die fertige Karte: Rückte ein Tor beim Feinschliff doch noch an einen Windstein, entfällt der Stein, und eine Kurbel weicht einen Schritt aus */
export function clearGates(m: LevelMap) {
  const barred = barredBy(m.gates);
  for (const q of [...m.props]) if (q.kind === 'wind_stone' && barred(q.x, q.z, q.collide + 1.3)) {
    const before = m.props, safe = spare(before, m.rooms, q); m.props = before.filter((o) => o !== q); if (safe) continue;
    // Braucht der Raum ihn, muss erst ein anderer Platz gefunden sein
    const n = m.props.length; restone(m); if (m.props.length > n) continue;
    // Sonst rückt er dort, wo er steht, vom Pfosten ab
    let at: Pt | null = null; const near = m.props.filter((p) => !p.hidden && p.collide > 0 && dist(p.x, p.z, q.x, q.z) < 12).flatMap(bodiesOf);
    for (let d = 0.3; d < 3 && !at; d += 0.3) for (let k = 0; k < 24 && !at; k++) {
      const x = q.x + exact.sin((k / 24) * TAU) * d, z = q.z + exact.cos((k / 24) * TAU) * d; if (barred(x, z, q.collide + 0.9) || near.some((b) => bodyDist(b, x, z) < q.collide + 0.5) || m.interactables.some((i) => dist(i.x, i.z, x, z) < q.collide + 1.4)) continue;
      let free = true; for (let e = 0; e < 12 && free; e++) free = m.solid[Math.floor(z + exact.cos((e / 12) * TAU) * q.collide) * m.w + Math.floor(x + exact.sin((e / 12) * TAU) * q.collide)] === 0; if (free) at = { x, z };
    }
    m.props = at ? before.map((o) => (o === q ? { ...q, ...at } : o)) : before;
  }
  const free = (x: number, z: number) => !m.solid[Math.floor(z) * m.w + Math.floor(x)] && !barred(x, z, 1.5) && m.props.every((q) => q.collide <= 0 || dist(q.x, q.z, x, z) > q.collide + 1.1);
  for (const i of m.interactables) {
    if (i.kind !== 'crank' || !barred(i.x, i.z, 1.2)) continue; const { x, z } = i; let ok = false;
    for (let d = 0.4; d <= 3 && !ok; d += 0.4) for (let k = 0; k < 12 && !ok; k++) { const a = (k / 12) * TAU, u = x + exact.sin(a) * d, v = z + exact.cos(a) * d; if (free(u, v)) { i.x = u; i.z = v; ok = true; } }
  }
  restone(m);
}
/** Abläufe stellen ihre Dinge nach der Kurbel auf. Steht ihr etwas zu nah, rückt sie an die nächste freie Stelle im Raum */
function spread(c: MapCanvas, p: Plan, barred: ReturnType<typeof gateLines>) {
  const near = (i: Pt, x: number, z: number, d: number) => c.interactables.some((o) => o !== i && o.kind !== 'breakable' && dist(o.x, o.z, x, z) < d);
  for (const i of c.interactables) {
    if (i.kind !== 'crank' || i.data.event || !(near(i, i.x, i.z, 2.2) || barred(i.x, i.z, 1.4))) continue; const r = p.rooms.find((q) => q.id === i.roomId); let at: Pt | null = null; if (!r) continue;
    for (let d = 1; d < 9 && !at; d += 0.7) for (let k = 0; k < 16 && !at; k++) { const a = (k / 16) * TAU, x = i.x + exact.sin(a) * d, z = i.z + exact.cos(a) * d; if (dist(x, z, r.x, r.z) < r.r - 1.2 && c.clear(x, z, 1.3) && !near(i, x, z, 2.8) && !barred(x, z, 1.8)) at = { x, z }; }
    if (at) { i.x = at.x; i.z = at.z; }
  }
}
export function sands(l: SandLook, whole: RegionGen): RegionGen {
  const floor = l.floor ?? whole.ground, fitted = new Map<string, RoomModule>();
  for (const [k, m] of Object.entries(l.rooms)) fitted.set(k, geregelt(m));
  return {
    ...whole, sections: undefined, base: l.base ?? SOLID.forest, ground: floor, route: l.route ?? 'organic', module: (p, r) => fitted.get(signOf(p, r)), ...(l.mini ? { mini: { ...fitted.get(l.mini)!, boss: whole.mini!.boss } } : { mini: undefined }),
    land(c, p) {
      L.ridges(c); if (!l.bare) L.channels(c, p); const t = L.towerOf(p); c.tint(sdCircle(t.x, t.z, 9), t, 12, SOLID.ruin, 1); l.land?.(c, p); if (p.boss.slot === 'boss') L.headland(c, p); calm(c); if (!l.bare && !l.legs) L.wayBays(c, p, 4);
    },
    room(c, r, x) { const own = fitted.get(signOf(x.plan, r)) as (SandRoom & Partial<Ort>) | undefined; if (own?.eigen) eigen.add(r); if (own?.umriss) return own.umriss(c, r, floor); const s = l.shape?.[signOf(x.plan, r)] ?? (r.slot === 'boss' ? undefined : l.shape?._); if (s) s(c, r, x, floor); else whole.room(c, r, x); },
    wayside(s, k, i, side, half) { if (l.wayside || !l.legs) (l.wayside ?? whole.wayside)(s, k, i, side, half); },
    finish(c, p) { l.legs?.(c, p); whole.finish(c, p); l.finish?.(c, p); ordnen(c, p); },
  };
}

/** Fallenkrüge eines Ablaufs treten hinter Windsteinen hervor, und lose Kisten stecken nicht in großen Dingen */
function unveil(c: MapCanvas, p: Plan) {
  const stones = c.props.filter((q) => q.kind === 'wind_stone'), big = c.props.filter((q) => !q.hidden && q.collide >= 0.7);
  const veiled = (x: number, z: number) => stones.some((s) => { const dx = s.x - x, dz = s.z - z, along = (dx + dz) * 0.7071; return along > -0.4 && along < 4.8 && Math.abs(dx - dz) * 0.7071 < s.collide + 0.7; });
  const alone = (i: Pt, x: number, z: number) => c.interactables.every((o) => o === i || o.data.trail || dist(o.x, o.z, x, z) > (o.data.role === 'trap' ? 4.2 : 2.4));
  for (const i of c.interactables) {
    if (i.data.role !== 'trap' || !veiled(i.x, i.z)) continue; const r = p.rooms.find((q) => q.id === i.roomId); let at: Pt | null = null; if (!r) continue;
    for (let d = 1; d < 9 && !at; d += 0.7) for (let k = 0; k < 16 && !at; k++) { const a = (k / 16) * TAU, x = i.x + exact.sin(a) * d, z = i.z + exact.cos(a) * d; if (dist(x, z, r.x, r.z) < r.r - 1.6 && c.clear(x, z, 1.2) && !veiled(x, z) && alone(i, x, z)) at = { x, z }; }
    if (at) { i.x = at.x; i.z = at.z; }
  }
  c.interactables = c.interactables.filter((i) => i.kind !== 'breakable' || !!i.data.stack || !big.some((q) => dist(q.x, q.z, i.x, i.z) < q.collide + 1.3));
}

/**
 * Dinge der Aufträge sind unantastbar: Stehen sie in einer engen Mündung, räumt die Schlussprüfung vergeblich alles andere weg, und der Raum dahinter bleibt zu.
 * Darum rücken sie hier an die nächste Stelle ihres Raums, an der jeder Raum erreichbar bleibt.
 */
function unblock(c: MapCanvas, p: Plan) {
  const owner = (q: PropPlacement) => c.interactables.find((i) => (i.kind === 'beat' || i.kind === 'quest') && i.data.x === undefined && dist(i.x, i.z, q.x, q.z) < 0.3);
  const fixed = c.props.filter((q) => q.collide > 0 && owner(q)); if (!fixed.length) return;
  const cut = (props: PropPlacement[]) => { const seen = flood(walkMask({ w: c.w, h: c.h, solid: c.solid, props }, 0.6), c.w, p.start.x, p.start.z); return p.rooms.filter((r) => !reached(seen, c.w, r.x, r.z, r.core + 3)).length; };
  const least = cut([]);
  for (let turn = 0; turn < 4 && cut(fixed) > least; turn++) {
    // Übrig bleibt nur, was wirklich zusammen sperrt
    let block = fixed; for (const q of fixed) { const rest = block.filter((o) => o !== q); if (cut(rest) > least) block = rest; }
    const q = block[0]!, i = owner(q)!, room = p.rooms.find((r) => r.id === i.roomId) ?? p.rooms.reduce((a, b) => (dist(b.x, b.z, q.x, q.z) - b.r < dist(a.x, a.z, q.x, q.z) - a.r ? b : a)), { x, z } = q; let ok = false;
    for (let d = 1; d < room.r * 1.6 && !ok; d += 0.8) for (let k = 0; k < 16 && !ok; k++) {
      const a = (k / 16) * TAU, u = x + exact.sin(a) * d, v = z + exact.cos(a) * d; if (dist(u, v, room.x, room.z) > room.r - 1.8 || dist(u, v, room.x, room.z) < room.r * 0.4) continue;
      if (!c.clear(u, v, q.collide + 0.4, { lane: true }) || c.interactables.some((o) => o !== i && !o.data.trail && dist(o.x, o.z, u, v) < 3)) continue; q.x = u; q.z = v; ok = cut(fixed) <= least || (block.length > 1 && cut(block) <= least);
    }
    if (!ok) { q.x = x; q.z = z; return; } i.x = q.x; i.z = q.z;
  }
}

/** Krüge und Funde hinter einem Wahrzeichen: Kommt dort niemand hin, müsste sonst das Wahrzeichen weichen. Krüge entfallen, Funde rücken an die nächste freie Stelle davor. */
function reachable(c: MapCanvas, p: Plan) {
  const seen = flood(walkMask(c, 0.9), c.w, p.start.x, p.start.z), big = c.props.filter((q) => LANDMARKS.has(q) && q.collide >= 0.8);
  const fine = (x: number, z: number) => reached(seen, c.w, x, z, 0.6) && !big.some((q) => { const dx = q.x - x, dz = q.z - z; const d = dx * dx + dz * dz, near = q.collide + 2.4; return d < near * near || (d < 30 && dx + dz > 0.6 && Math.abs(dx - dz) < 5); });
  c.interactables = c.interactables.filter((i) => i.kind !== 'breakable' || !!i.data.stack || fine(i.x, i.z));
  for (const i of c.interactables) {
    if ((i.kind !== 'lore' && i.kind !== 'resource') || i.data.event || fine(i.x, i.z)) continue; let at: Pt | null = null;
    for (let d = 1.5; d < 14 && !at; d += 1) for (let k = 0; k < 16 && !at; k++) { const a = (k / 16) * TAU, x = i.x + exact.sin(a) * d, z = i.z + exact.cos(a) * d; if (c.clear(x, z, 1.4) && fine(x, z) && c.interactables.every((o) => o === i || dist(o.x, o.z, x, z) > 2.4)) at = { x, z }; }
    if (at) { i.x = at.x; i.z = at.z; }
  }
}

/** Zuletzt: Was flach neben Kurbel, Spiegel oder Brunnen liegt und in sie hineinragt, entfällt. Ein Windstein, der zu dicht steht, rückt weg, denn seinen Schatten braucht der Raum. */
function untangle(c: MapCanvas, plan: Plan, barred: ReturnType<typeof gateLines>) {
  const things = c.interactables.flatMap((i) => (i.kind === 'breakable' ? [] : thingSpot(i) ?? []));
  const hit = (p: PropPlacement) => { const s = propSpot(p); return (s ? things.find((t) => jammed(t, s)) : undefined) ?? (p.kind === 'wind_stone' ? barred(p.x, p.z, p.collide + 1.4) : undefined); }, gone = new Set<PropPlacement>();
  for (const p of c.props) {
    if (p.hidden) continue; const t = hit(p); if (!t) continue; if (p.kind !== 'wind_stone') { if (p.collide <= 0) gone.add(p); continue; }
    const { x, z } = p, away = exact.atan2(x - t.x, z - t.z), mid = plan.rooms.find((r) => dist(r.x, r.z, x, z) < r.r + 3), free = () => !hit(p) && !(mid && dist(mid.x, mid.z, p.x, p.z) < mid.r * 0.4 + 1.1) && !(mid && dist(mid.x, mid.z, x, z) < mid.r + 1.5 && dist(mid.x, mid.z, p.x, p.z) > mid.r + 1.3) && !c.lane[c.idx(p.x, p.z)] && c.props.every((o) => o === p || o.collide <= 0 || dist(o.x, o.z, p.x, p.z) > o.collide + p.collide); let ok = false;
    const inGate = !!barred(x, z, p.collide + 1.4);
    for (let d = 0.3; d <= (inGate ? 4.5 : 1.8) && !ok; d += 0.3) for (const turn of inGate ? [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.2, -2.2] : [0, 0.5, -0.5, 1, -1]) { p.x = x + exact.sin(away + turn) * d; p.z = z + exact.cos(away + turn) * d; if ((ok = free())) break; }
    // Kein Platz neben dem Tor: irgendwo im selben Raum, wo man noch vorbeikommt
    if (!ok && inGate && mid) for (let d = mid.r - 1.6; d > mid.r * 0.4 + 1.2 && !ok; d -= 0.8) for (let k = 0; k < 24 && !ok; k++) { const a = (k / 24) * TAU; p.x = mid.x + exact.sin(a) * d; p.z = mid.z + exact.cos(a) * d; ok = !c.solid[c.idx(p.x, p.z)] && free(); }
    if (!ok) { p.x = x; p.z = z; if (inGate && spare(c.props.filter((q) => !gone.has(q)), plan.rooms, p)) gone.add(p); }
  }
  if (gone.size) c.props = c.props.filter((p) => !gone.has(p));
}

/** Wirft dieser Stein seinen Schatten auf den Punkt? Etwas breiter gerechnet als im Spiel, damit der ganze Spiegel frei steht */
function hides(p: Pt & { collide: number }, t: Pt, q: Pt): boolean { const l = dist(p.x, p.z, t.x, t.z) || 1, ux = (p.x - t.x) / l, uz = (p.z - t.z) / l, dx = q.x - p.x, dz = q.z - p.z, along = dx * ux + dz * uz; return along > -0.5 && along < SHADE_LEN + 0.5 && Math.abs(dx * uz - dz * ux) < p.collide + 0.4; }
/** Platz für einen großen Spiegel, der Turmlicht fangen soll: halb hinten im Raum, ohne Wand oder Stein zwischen ihm und dem Turm */
export function sunSpot(x: RoomCtx): Stage {
  const { c, room: r } = x, t = L.towerOf(x.plan), lit = (q: Pt) => { const a = exact.atan2(t.x - q.x, t.z - q.z); for (let k = 0; k <= WALL_SHADE + 1.5; k += 0.5) if (!c.open(q.x + exact.sin(a) * k, q.z + exact.cos(a) * k)) return false; return !c.props.some((p) => SHADES.has(p.kind) && !p.hidden && hides(p, t, q)); };
  let best: Pt | null = null, near = Infinity; for (let d = r.core ? r.core + 1.8 : 1; d < r.r - 3.4; d += 0.6) for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, q = x.at(a, d); if (!c.clear(q.x, q.z, 1.7, { lane: true }) || !lit(q) || c.interactables.some((o) => dist(o.x, o.z, q.x, q.z) < 3.4)) continue; const far = Math.abs(d - r.r * 0.42) - exact.cos(a - BACK) * 1.6; if (far < near) { near = far; best = q; } }
  const q = best ?? x.at(BACK, r.r * 0.3), s = new Stage(c, x.rng, q.x, q.z, BACK + Math.PI, r.id); s.paint(2.4, GROUND.slab, 0.3); s.put('urn', 1.9, 0.4, 0.4, { scale: 0.8 }); s.put('rubble', -2, 0.5, 0, { scale: 0.6 }); return s;
}
export { GROUND as G, SOLID, sdBox } from '../canvas';
export { arch, bowl, court, lake, square } from './ashlands_kit';
export { L };
export * as P from './lightsands_scenes2';
export type { MapCanvas, Plan };
