/**
 * Handgesetzte Orte im Land im Morgen (docs/befunde/karten-morgen.md). Ein Platz ist ein `ort` (orte_kit) mit zwei Zutaten dieses Gebiets: Der Rand gehört zum Raum (Hausmauer, Hecke, Wasser, Klippe),
 * und jedes Tuch und jeder Laden hat seine feste Stelle im Bild. Alle Angaben in Bildachsen: rechts und vorn von der Raummitte, Drehung 0 blickt zum Betrachter.
 */
import type { PropKind } from '../../../../contracts/ids';
import { exact } from '../../../../core/exact';
import { TAU } from '../../../../core/math';
import { GROUND, SOLID, sdBox, sdEllipse, type MapCanvas, type Pt } from '../canvas';
import type { GenRoom } from '../plan';
import type { RoomCtx, Stage } from '../stage';
import { LANDMARKS } from '../room';
import type { ValeRoom } from './morningland_kit';
import { STEP, hang, isCover, pane } from './morningland_cover';
import { walled } from './morningland_light';
import { offWay, ort, skipped, stageOf, type Part, type Piece, type Place } from './orte_kit';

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
/** Nächste freie Stelle für ein Tuch, nie auf dem Laufweg: Der schwankt mit dem Startwert, darum rückt das Tuch bis zu fünf Meter */
function airy(x: RoomCtx, o: Platz, at: Pt, reach: number): Pt | null {
  const { c, plan } = x, wet = (p: Pt) => [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(([a, b]) => c.ground[c.idx(p.x + a!, p.z + b!)] === GROUND.shallow), goal = target(x, o), ok = (p: Pt, way: number) => !blocks(goal, p) && (way < 2 || !wet(p)) && c.clear(p.x, p.z, reach, { lane: true }) && offWay(plan, p) > way && !c.interactables.some((o) => exact.hypot(o.x - p.x, o.z - p.z) < 3.2);
  for (const way of [2.6, 2.1, 1.9]) { if (ok(at, way)) return at; for (let d = 0.6; d <= 5.4; d += 0.6) for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, p = { x: at.x + exact.sin(a) * d, z: at.z + exact.cos(a) * d }; if (ok(p, way)) return p; } }
  return null;
}
function covers(x: RoomCtx, o: Platz) {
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
  for (const [at, turn] of [...(o.tuch ?? []).map(([r, f, t]) => [s.w(r, f), t] as const), ...spare]) { const p = airy(x, o, at, 1.4); if (!p) { skipped.log?.push({ kind: 'cage', ...at }); continue; } hang(c, p, room.id, turn === undefined ? exact.atan2(room.x - p.x, room.z - p.z) : s.rot + turn); }
}
/** Was sonst nur Zierrat ist, hier aber fest aussieht und im Weg steht: Halbmesser bei Größe 1 */
const FEST: Partial<Record<PropKind, number>> = { woodpile: 0.95, sacks: 0.55, blocks: 0.7, feast: 0.8 };
/** Ein Ort mit eigenem Umriss, Rand und Licht. `cloths: 0`: Der Bausatz hängt nichts dazu. */
export function platz(name: string, o: Platz): ValeRoom {
  const m = ort(name, o.haus ? { ...o, tall: [...o.haus.map(([r, f, turn, k], i): Piece => ['farmhouse', r, f, turn, k, i % 2]), ...o.tall ?? []] } : o), { umriss } = m;
  return { ...m, cloths: 0, ...(umriss ? { umriss(c: MapCanvas, r: GenRoom, floor: number) { if (o.rand) hem(c, r, o.umriss!, ...o.rand); umriss(c, r, floor); } } : {}), shape(x) {
    walled.add(x.room); /* hier stellt der Gebietsbau keinen Blickfang dazu */ const had = x.c.props.length; m.shape?.(x); for (const p of x.c.props.slice(had)) LANDMARKS.add(p); covers(x, o);
    /* Fundstücke liegen nicht im Teich */ const s = stageOf(x); for (const [fill, r, f, hw, hd, , rot = 0] of o.riss ?? []) if (fill === SOLID.water) { const q = s.w(r, f); x.c.keep(sdEllipse(q.x, q.z, hw + 1, hd + 1, s.rot + rot), q, hw + hd + 3); }
  }, dress(x) {
    const had = x.c.props.length; m.dress(x); for (const p of x.c.props.slice(had)) { const r = FEST[p.kind]; if (r && !p.collide) p.collide = r * p.scale; }
    const s = stageOf(x, o.view), high = new Set(o.tall?.map((p) => p[0])); for (const p of x.c.props.slice(had)) if (high.has(p.kind) && o.tall!.some((q) => { const a = s.w(q[1], q[2]); return exact.hypot(a.x - p.x, a.z - p.z) < 0.1; })) LANDMARKS.add(p); } };
}
export const lit = (c: MapCanvas, id: number) => c.interactables.filter((i) => isCover(i) && i.roomId === id).length;

// ------------------------------------------------------------ Dinge in Reihen
/** kleine, immer gleiche Abweichung je Stück: Nichts steht ganz gerade */ const off = (i: number, k: number) => (((i * 37 + k * 53) % 17) / 16 - 0.5) * 2;
/** Stehendes Korn von (r0, f0) bis (r1, f1), in Drillreihen */
export const korn = (r0: number, f0: number, r1: number, f1: number, gap = 0): Piece[] => { const l: Piece[] = []; let n = 0; for (let f = f0; f <= f1; f += 1.45) for (let r = r0; r <= r1; r += 1.75) { n++; if (gap && n % gap === 0) continue; l.push(['wheat', r + off(n, 1) * 0.18, f + off(n, 2) * 0.18, off(n, 3) * 0.12, 1 + off(n, 4) * 0.08, n % 4]); } return l; };
/** Schlafmatten in einer Reihe, jede etwas anders gedreht */
export const matten = (n: number, r0: number, f0: number, r1: number, f1: number, scale = 0.5): Piece[] => Array.from({ length: n }, (_, i): Piece => { const t = n > 1 ? i / (n - 1) : 0; return ['straw_mat', r0 + (r1 - r0) * t, f0 + (f1 - f0) * t, off(i, 1) * 0.5, scale * (1 + off(i, 2) * 0.06), i % 2]; });
/** Zaun oder Mauer aus Stücken von 3,3 m, Fassung `v` */
export const zaun = (r0: number, f0: number, r1: number, f1: number, v = 0, kind: PropKind = 'fence', step = 3.35): Piece[] => { const d = exact.hypot(r1 - r0, f1 - f0), n = Math.max(1, Math.round(d / step)), a = exact.atan2(-(f1 - f0), r1 - r0); return Array.from({ length: n }, (_, i): Piece => { const t = (i + 0.5) / n; return [kind, r0 + (r1 - r0) * t, f0 + (f1 - f0) * t, a, 1, v]; }); };
export type { Piece, Stage };
