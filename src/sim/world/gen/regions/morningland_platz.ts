/**
 * Handgesetzte Orte im Land im Morgen (docs/befunde/karten-morgen.md). Ein Platz ist ein `ort` (orte_kit) mit zwei Zutaten dieses Gebiets: Der Rand gehört zum Raum (Hausmauer, Hecke, Wasser, Klippe),
 * und jedes Tuch und jeder Laden hat seine feste Stelle im Bild. Alle Angaben in Bildachsen: rechts und vorn von der Raummitte, Drehung 0 blickt zum Betrachter.
 */
import type { PropKind } from '../../../../contracts/ids';
import { exact } from '../../../../core/exact';
import { TAU } from '../../../../core/math';
import { COLLIDE, GROUND, SOLID, isTall, sdBox, sdCircle, sdEllipse, type MapCanvas, type Pt } from '../canvas';
import type { GenRoom } from '../plan';
import type { RoomCtx, Stage } from '../stage';
import { LANDMARKS } from '../room';
import type { ValeRoom } from './morningland_kit';
import { around } from './around';
import { STEP, hang, isCover, pane } from './morningland_cover';
import { cloths, walled } from './morningland_light';
import { isFlipped } from './free_kit';
import { offWay, ort, skipped, stageOf, type Part, type Patch, type Piece, type Place } from './orte_kit';

export interface Platz extends Place {
  /** Was den Raum einfasst und wie breit, sonst das Umland */ rand?: [fill: number, wide: number];
  /** Tücher: rechts, vorn, Blickrichtung (sonst zur Mitte) */ tuch?: [number, number, number?][];
  /** Bauernhäuser: rechts, vorn, Drehung, Größe, dazu die Läden in der Vorderwand (−1 links, 1 rechts der Tür) */ haus?: [number, number, number, number, ...number[]][];
  /** Läden: Stelle vor der Mauer, dazu die Richtung, in die das Licht fällt. Sie rücken von selbst bis an die Mauer. */ laden?: [number, number, number][];
}
const EYE = Math.PI / 4, K = Math.SQRT1_2;
/** Rand rund um den Umriss: Es ändert sich nur, was dahinter steht */
function hem(c: MapCanvas, r: GenRoom, parts: readonly Part[], fill: number, wide: number) {
  for (const [rt, f, hw, hd, rot = 0, form] of parts) { const p = { x: r.x + (rt + f) * K, z: r.z + (f - rt) * K }; c.tint(form ? sdEllipse(p.x, p.z, hw + wide, hd + wide, EYE + rot) : sdBox(p.x, p.z, hw + wide, hd + wide, EYE + rot, 1), p, hw + hd + wide * 2 + 3, fill, 0.4); }
}
/** Platz des Auftragsziels, wenn der Raum ihn vorgibt */ const target = (x: RoomCtx, o: Platz): Pt | null => (o.mark ? stageOf(x, o.view).w(...o.mark) : null);
/** Stünde das Ziel dem Tuch im Weg oder verdeckte es? */
const blocks = (goal: Pt | null, p: Pt) => { if (!goal) return false; const dx = goal.x - p.x, dz = goal.z - p.z, front = (dx + dz) * K; return exact.hypot(dx, dz) < 3.8 || (front > 0 && front < 4.8 && Math.abs(dx - dz) * K < 2.8); };
/** Hohes zwischen Tuch und Betrachter: Eines von beiden müsste weichen */
const veiled = (c: MapCanvas, p: Pt) => c.props.some((q) => { if (q.collide < 0.3 || !isTall(q.kind)) return false; const dx = q.x - p.x, dz = q.z - p.z, front = (dx + dz) * K; return front > 0 && front < 4.5 && Math.abs(dx - dz) * K < q.collide + 1; });
/** Nächste freie Stelle für ein Tuch, nie auf dem Laufweg: Der schwankt mit dem Startwert, darum rückt das Tuch bis zu fünf Meter */
function airy(x: RoomCtx, o: Platz, at: Pt, reach: number, free = false): Pt | null {
  const { c, plan } = x, wet = (p: Pt) => [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(([a, b]) => c.ground[c.idx(p.x + a!, p.z + b!)] === GROUND.shallow), goal = target(x, o), ok = (p: Pt, way: number, dry: boolean) => !blocks(goal, p) && !(free && (veiled(c, p) || exact.hypot(p.x - x.room.x, p.z - x.room.z) > x.room.r * 0.86)) && (!dry || !wet(p)) && c.clear(p.x, p.z, reach, { lane: true }) && offWay(plan, p) > way && !c.interactables.some((o) => exact.hypot(o.x - p.x, o.z - p.z) < 3.2);
  for (const [way, dry] of [[2.6, true], [2.1, true], [1.9, true], [1.9, false]] as const) { if (ok(at, way, dry)) return at; for (let d = 0.6; d <= 5.4; d += 0.6) for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, p = { x: at.x + exact.sin(a) * d, z: at.z + exact.cos(a) * d }; if (ok(p, way, dry)) return p; } }
  return null;
}
function covers(x: RoomCtx, o: Platz, free = false) {
  const { c, room } = x, s = stageOf(x), /** Läden, die keine Mauer fanden, werden Tücher */ spare: [Pt, number][] = [];
  for (const [r, f, turn, k, ...sides] of o.haus ?? []) for (const side of sides) {
    const at = s.sub(r, f, turn), p = at.w(side * 1.75 * k, 2.5 * k + 0.3), front = at.w(side * 1.75 * k, 2.5 * k + 0.3 + STEP), built = c.props.some((q) => q.kind === 'farmhouse' && exact.hypot(q.x - at.x, q.z - at.z) < 0.5);
    if (built && c.open(p.x, p.z) && c.clear(front.x, front.z, 0.9, { lane: true })) pane(c, p, room.id, at.rot); else { spare.push([front, turn]); skipped.log?.push({ kind: 'cage', ...p }); }
  }
  for (const [r, f, turn] of o.laden ?? []) {
    const at = s.sub(r, f, turn), wallAt = (lz: number) => [-1.3, 0, 1.3].every((lx) => { const q = at.w(lx, lz), i = c.idx(q.x, q.z); return !!c.solid[i] && (c.fill[i] === SOLID.wall || c.fill[i] === SOLID.ruin); }); let set = false;
    for (let lz = 2; lz > -4 && !set; lz -= 0.25) { const p = at.w(0, lz), front = at.w(0, lz + STEP); if (!wallAt(lz - 1.3) || !c.open(p.x, p.z) || !c.clear(front.x, front.z, 1.15, { lane: true })) continue; pane(c, p, room.id, at.rot); set = true; }
    if (!set) { /* Der Weg hat dort die Mauer durchbrochen */ spare.push([at.w(0, 2.6), turn]); skipped.log?.push({ kind: 'cage', ...at.w(0, 0) }); } // im Werkzeug fehlt.mjs als Käfig zu sehen
  }
  for (const [at, turn] of [...(o.tuch ?? []).map(([r, f, t]) => [s.w(r, f), t] as const), ...spare]) { const p = airy(x, o, at, 1.4, free); if (!p) { skipped.log?.push({ kind: 'cage', ...at }); continue; } hang(c, p, room.id, turn === undefined ? exact.atan2(room.x - p.x, room.z - p.z) : s.rot + turn); }
}
/** Was sonst nur Zierrat ist, hier aber fest aussieht und im Weg steht: Halbmesser bei Größe 1 */
const FEST: Partial<Record<PropKind, number>> = { woodpile: 0.95, sacks: 0.55, blocks: 0.7, feast: 0.8 };
/** Ein Ort samt seiner Zeichnung, aus der `frei` ihn noch einmal anders baut */ export interface Hof extends ValeRoom { o: Platz }
interface Free { /** höchstens so viele Lichtplätze */ lights(r: GenRoom): number; before?(x: RoomCtx): void }
function build(name: string, o: Platz, free?: Free): ValeRoom {
  const { riss, ...dry } = o, tall = [...(o.haus ?? []).map(([r, f, turn, k, ...sides], i): Piece => ['farmhouse', r, f, turn, k, /* Fassung 0 hat rechts einen Vorbau, dort passt kein Laden */ sides.includes(1) ? 1 : i % 2]), ...o.tall ?? []];
  const m = ort(name, { ...(free ? dry : o), ...(tall.length ? { tall } : {}) }), { umriss } = m;
  return { ...m, ...(umriss ? { umriss(c: MapCanvas, r: GenRoom, floor: number) { if (o.rand) hem(c, r, o.umriss!, ...o.rand); umriss(c, r, floor); } } : {}), shape(x) {
    walled.add(x.room); /* hier stellt der Gebietsbau keinen Blickfang dazu */ const { c } = x, had = c.props.length, guard = free && hold(x); m.shape?.(x); if (guard) c.removeProps((p) => p === guard); for (const p of c.props.slice(had)) LANDMARKS.add(p);
    if (free) gaps(x, riss ?? []);
    const n = free ? free.lights(x.room) : 9; if (n) covers(x, n < 2 ? { ...o, haus: [], laden: [], tuch: o.tuch?.slice(0, n) } : o, !!free);
    if (free && (x.room.slot === 'fight' || x.room.slot === 'key')) { const k = c.interactables.filter((i) => isCover(i) && i.roomId === x.room.id).length; if (k < 2) cloths(x, 2 - k); }
    /* Fundstücke liegen nicht im Teich */ const s = stageOf(x); for (const [fill, r, f, hw, hd, , rot = 0] of riss ?? []) if (fill === SOLID.water) { const q = s.w(r, f); c.keep(sdEllipse(q.x, q.z, hw + 1, hd + 1, s.rot + rot), q, hw + hd + 3); }
  }, dress(x) {
    free?.before?.(x); const { c } = x, had = c.props.length; m.dress(x); for (const p of c.props.slice(had)) { const r = FEST[p.kind]; if (r && !p.collide) p.collide = r * p.scale; }
    const s = stageOf(x, o.view), high = new Set(tall.map((p) => p[0])); for (const p of c.props.slice(had)) if (high.has(p.kind) && tall.some((q) => { const a = s.w(q[1], q[2]); return exact.hypot(a.x - p.x, a.z - p.z) < 0.1; })) LANDMARKS.add(p);
    if (!free) return; const mine = new Set(c.props.slice(had)), spots = c.interactables.filter((i) => isCover(i) && i.roomId === x.room.id).map((i) => (i.kind === 'sun_cloth' ? i : around(i, i.rot, STEP)));
    /* Kleines vor einem Laden entfällt, bevor das Aufräumen es noch näher schiebt */ c.removeProps((p) => mine.has(p) && p.collide > 0 && !LANDMARKS.has(p) && spots.some((q) => exact.hypot(p.x - q.x, p.z - q.z) < p.collide + 1.8));
    crown(x, tall);
  } };
}
/** Ein Ort mit eigenem Umriss, Rand und Licht */
export const platz = (name: string, o: Platz): Hof => ({ ...build(name, o), o });

// ------------------------------------------------------------ Freie Expeditionen: Die Wege kommen von überall
/** Nebenräume: Truhe, Schrein, Händler oder Ereignis kommen an die erste freie Stelle (gen/populate). Ein unsichtbarer Platzhalter hält sie frei, solange die Wahrzeichen aufgestellt werden. */
function hold(x: RoomCtx) {
  if (x.room.slot !== 'side' && x.room.slot !== 'secret') return null; const { c } = x, s = x.at(x.spots[0]!, x.room.r - 3.4), at = c.ground[c.idx(x.room.x, x.room.z)]!;
  /* Ein Ereignis bringt manchmal ein ganzes Haus mit: Rundherum bleibt Platz zum Gehen */ if (x.room.type === 'event') c.each(sdCircle(s.x, s.z, 5), s, 6, 0.3, (i) => { if (c.solid[i]) { c.solid[i] = 0; c.fill[i] = SOLID.none; c.ground[i] = at; c.owner[i] = x.room.id + 1; } });
  return x.c.prop('urn', s.x, s.z, { hidden: true, collide: 2.4, onLane: true, inSolid: true }); }
/** Durchbrüche weichen den Wegen aus; bliebe nur ein Rest, entfallen sie. Teiche sind seicht, sie dürfen auf den Weg reichen. */
function gaps(x: RoomCtx, riss: readonly Patch[]) {
  const { c, plan, room } = x, s = stageOf(x), side = room.slot === 'side' ? x.at(x.spots[0]!, room.r - 3.4) : null;
  for (const [fill, r, f, hw, hd, rough = 0.25, rot = 0, form] of riss) {
    const p = s.w(r, f), sd = form ? sdEllipse(p.x, p.z, hw, hd, s.rot + rot) : sdBox(p.x, p.z, hw, hd, s.rot + rot), reach = hw + hd + 4;
    if (fill === SOLID.water) { c.paint((a, b) => Math.max(sd(a, b) - 1.2, side ? 3 - exact.hypot(a - side.x, b - side.z) : -9), p, reach, GROUND.shallow, 0.4); continue; }
    const cells: number[] = []; let all = 0; c.each(sd, p, reach, rough, (i, a, b) => { all++; if (offWay(plan, { x: a, z: b }) > 2.8 && !(side && exact.hypot(a - side.x, b - side.z) < 3)) cells.push(i); });
    if (cells.length > all * 0.7) for (const i of cells) { c.lane[i] = 0; c.solid[i] = 1; c.fill[i] = fill; }
  }
}
/** Stand jedes Wahrzeichen einem Weg im Weg, kommt eines an die nächste gute Stelle im Bild */
const CROWNS: readonly Piece[] = [['apple_tree', 0, 0, 0.3, 1.7, 0], ['haystack', 0, 0, 0.2, 1.6, 0], ['statue', 0, 0, 0, 1.6, 1], ['well', 0, 0, 0.2, 1.5, 0], ['tree_twisted', 0, 0, 0.4, 1.1, 1]], SPOTS = [[-6.4, -5], [6.4, -5], [-4.4, -6], [4.4, -6], [0, -6.6], [-8.6, -3], [8.6, -3], [-9, 0.4], [9, 0.4]] as const;
function crown(x: RoomCtx, tall: readonly Piece[]) {
  const { c, plan, room } = x; if (room.slot === 'secret' || c.props.some((q) => tall.some((t) => t[0] === q.kind) && exact.hypot(q.x - room.x, q.z - room.z) < room.r + 3)) return;
  const s = stageOf(x), [kind, , , rot = 0, scale = 1, variant = 0] = CROWNS[(room.id * 3 + (room.x & 7)) % CROWNS.length]!, r0 = (COLLIDE[kind] ?? 0) * scale;
  for (const [r, f] of SPOTS) { const q = s.w(r, f); if (offWay(plan, q) < 2 + r0 || c.interactables.some((i) => { const dx = q.x - i.x, dz = q.z - i.z, front = (dx + dz) * K; return exact.hypot(dx, dz) < 2.4 + r0 || (front > 0 && front < 4.6 && Math.abs(dx - dz) * K < r0 + 1.2); })) continue; const p = s.put(kind, r, f, rot, { scale, variant, tall: true, onLane: true }); if (p) { LANDMARKS.add(p); return; } }
}
const turned = <T extends readonly unknown[]>(l: readonly T[] | undefined, at: number, ...rot: number[]): T[] | undefined => l?.map((q) => q.map((v, i) => (i === at || rot.includes(i) ? -(v as number) || 0 : v)) as unknown as T);
/** Dieselbe Zeichnung spiegelverkehrt: Rechts und links im Bild tauschen */
const mirror = (o: Platz): Platz => ({ ...o, set: turned(o.set, 1, 3)!, umriss: turned(o.umriss, 0, 4), riss: turned(o.riss, 1, 6), floor: turned(o.floor, 1, 6), tall: turned(o.tall, 1, 3), tuch: turned(o.tuch, 0, 2), laden: turned(o.laden, 0, 2), haus: o.haus?.map(([r, f, rot, k, ...l]) => [-r, f, -rot, k, ...l.map((v) => -v)]) });
/** Lichtplätze je Raumart: Rastplatz einer, Kampf- und Siegelräume alle, sonst keiner */ const LIGHTS: Free['lights'] = (r) => (r.slot === 'fight' || r.slot === 'key' ? 4 : r.slot === 'camp' ? 1 : 0);
/** Fassung für freie Expeditionen. `floor`: Boden, den sonst der Auftrag vorgibt; `before`: was vor allen Dingen steht (Gartentor) */
export function frei(h: Hof, floor: number, before?: (x: RoomCtx) => void): { m: ValeRoom; hero?: readonly (readonly [number, number])[] } {
  const o: Platz = { ...h.o, mark: undefined, more: undefined }, free: Free = { lights: LIGHTS, ...(before ? { before } : {}) }, plain = build(h.name, o, free); let back: ValeRoom | undefined; const of = (r: GenRoom) => (isFlipped(r) ? (back ??= build(h.name, mirror(o), free)) : plain);
  const hero = [...(o.haus ?? []).map(([r, f]) => [r, -f] as const), ...(o.tall ?? []).filter(([k, , , , z = 1]) => (COLLIDE[k] ?? 0) * z >= 0.5).map(([, r, f]) => [r, -f] as const)].slice(0, 2); // die beiden ersten zählen: Orte mit vielen Säulen kämen sonst nie an die Reihe
  return { m: { name: h.name, umriss: (c, r) => of(r).umriss?.(c, r, floor), shape: (x) => of(x.room).shape!(x), dress: (x) => of(x.room).dress(x) }, ...(hero.length ? { hero } : {}) };
}

// ------------------------------------------------------------ Dinge in Reihen
/** kleine, immer gleiche Abweichung je Stück: Nichts steht ganz gerade */ const off = (i: number, k: number) => (((i * 37 + k * 53) % 17) / 16 - 0.5) * 2;
/** Stehendes Korn von (r0, f0) bis (r1, f1), in Drillreihen */
export const korn = (r0: number, f0: number, r1: number, f1: number, gap = 0): Piece[] => { const l: Piece[] = []; let n = 0; for (let f = f0; f <= f1; f += 1.45) for (let r = r0; r <= r1; r += 1.75) { n++; if (gap && n % gap === 0) continue; l.push(['wheat', r + off(n, 1) * 0.18, f + off(n, 2) * 0.18, off(n, 3) * 0.12, 1 + off(n, 4) * 0.08, n % 4]); } return l; };
/** Schlafmatten in einer Reihe, jede etwas anders gedreht */
export const matten = (n: number, r0: number, f0: number, r1: number, f1: number, scale = 0.5): Piece[] => Array.from({ length: n }, (_, i): Piece => { const t = n > 1 ? i / (n - 1) : 0; return ['straw_mat', r0 + (r1 - r0) * t, f0 + (f1 - f0) * t, off(i, 1) * 0.5, scale * (1 + off(i, 2) * 0.06), i % 2]; });
/** Zaun oder Mauer aus Stücken von 3,3 m, Fassung `v` */
export const zaun = (r0: number, f0: number, r1: number, f1: number, v = 0, kind: PropKind = 'fence', step = 3.35): Piece[] => { const d = exact.hypot(r1 - r0, f1 - f0), n = Math.max(1, Math.round(d / step)), a = exact.atan2(-(f1 - f0), r1 - r0); return Array.from({ length: n }, (_, i): Piece => { const t = (i + 0.5) / n; return [kind, r0 + (r1 - r0) * t, f0 + (f1 - f0) * t, a, 1, v]; }); };
export type { Piece, Stage };
