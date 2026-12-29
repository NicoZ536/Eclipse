/**
 * Bausatz für handgesetzte Orte: Ein Raum ist eine Liste von Dingen mit festem Platz, nicht eine Streuung am Rand.
 * Zwei Blickrichtungen: `bild` = rechts und vorn im Bild (die Kamera dreht sich nie), `weg` = quer und längs zum Weg durch den Raum, `karte` = nach Osten und Süden, für gemauerte Hallen im Raster.
 * Auf dem Telefon sieht man vom Raum 28 m Breite und 16 m Tiefe: Was den Ort ausmacht, steht höchstens 8 m hinter der Mitte.
 */
import { exact } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import type { PropPlacement } from '../../../../contracts/sim';
import { dist } from '../../../../core/math';
import { COLLIDE, GROUND, SOLID, sdBox, sdCircle, sdEllipse, type MapCanvas, type Pt } from '../canvas';
import type { GenRoom, Plan } from '../plan';
import { Stage, type RoomCtx } from '../stage';
import { fwd } from './ashlands_kit';
import { isFlipped, isFree } from './free_kit';
import type { RoomModule } from './types';

/** [Art, rechts, vorn, Drehung, Größe, Fassung] */
export type Piece = [kind: PropKind, right: number, front: number, rot?: number, scale?: number, variant?: number];
/** [Boden oder Füllung, rechts, vorn, halbe Breite, halbe Tiefe, Rauheit, Drehung]; `rund` = Ellipse */
export type Patch = [fill: number, right: number, front: number, hw: number, hd: number, rough?: number, rot?: number, form?: 'rund'];
/** Teil eines Umrisses in Bildachsen: rechts, vorn, halbe Breite, halbe Tiefe, Drehung; `rund` = Ellipse */
export type Part = [right: number, front: number, hw: number, hd: number, rot?: number, form?: 'rund'];
/** Baustein mit eigenem Umriss; der Bausatz des Gebiets legt ihn an Stelle der üblichen Raumform an */
export interface Ort extends RoomModule { /** Stellen im Bild [rechts, hinten], an denen Großes steht (free_kit) */ hero?: (readonly [number, number])[]; umriss?(c: MapCanvas, r: GenRoom, floor: number): void }
export interface Place {
  /** Umriss des Raums aus mehreren Flächen, immer in Bildachsen; dahinter kommt das Umland zum Vorschein */ umriss?: Part[]; /** wie zerklüftet der Umriss ist, sonst 0,9 */ rau?: number;
  /** Durchbrüche, immer in Bildachsen: Lava, Schacht, Fels oder Mauer quer durch den Raum, auch durch die Mitte. Der Laufweg führt außen herum oder über die Lücke dazwischen. Reicht einer über die Mitte, braucht der Raum `core`. */ riss?: Patch[];
  /** Blickrichtung der Koordinaten */ view?: 'bild' | 'weg' | 'karte';
  /** Beläge, der Reihe nach übereinander */ floor?: Patch[]; /** Unbegehbares im Raum: Mauerblock, Becken, Fels */ mass?: Patch[]; /** zusätzlich geöffnete Flächen: Nebenhof, Rampe, Aussicht */ open?: Patch[];
  /** Der Bausatz des Gebiets spiegelt selbst: Der Ort steht immer so, wie er hier beschrieben ist */ starr?: true;
  /** Dinge; was auf dem Laufweg stünde, entfällt */ set: Piece[]; /** steht auch vorn in voller Höhe */ tall?: Piece[]; /** steht in Mauer, Wasser oder Lava */ far?: Piece[];
  /** Platz des Auftragsziels */ mark?: [number, number]; core?: number; /** was sich nicht als Liste schreiben lässt */ more?(s: Stage, x: RoomCtx): void;
}
/* Ziele mit dem Ablauf „Dieb“: Er rennt eine Runde bei zwei Dritteln des Raumradius. Dort steht nichts, sonst weicht er in den Nachbarraum aus. */
/** Richtung zum Betrachter */ const EYE = Math.PI / 4;
export const stageOf = (x: RoomCtx, view: Place['view'] = 'bild') => x.mid(view === 'bild' ? EYE : view === 'karte' ? 0 : fwd(x));
/** Punkt in Bildachsen: rechts und vorn von der Raummitte */ const inView = (r: Pt, right: number, front: number): Pt => { const k = Math.SQRT1_2; return { x: r.x + (right + front) * k, z: r.z + (front - right) * k }; };
const sdf = (s: Stage, [, r, f, hw, hd, , rot = 0, form]: Patch) => { const p = s.w(r, f); return { p, sd: form ? sdEllipse(p.x, p.z, hw, hd, s.rot + rot) : sdBox(p.x, p.z, hw, hd, s.rot + rot) }; };

/** Abstand eines Punkts zur Mittellinie der Wege, die durch diesen Raum führen */
export function offWay(p: Plan, q: Pt): number { let d = Infinity; for (const l of p.links) for (const o of l.pts) d = Math.min(d, dist(q.x, q.z, o.x, o.z)); return d; }
/** Für e2e/fehlt.mjs: was dem Laufweg weichen musste. Im Spiel immer leer. */ export const skipped: { log: { kind: PropKind; x: number; z: number }[] | null } = { log: null };
/** Setzt ein Ding von Hand: Es darf in die Kampffläche ragen, nie auf den Laufweg */
export function pin(s: Stage, plan: Plan, [kind, r, f, rot = 0, scale = 1, variant]: Piece, o: { tall?: boolean; inSolid?: boolean; /** Radius um die Raummitte, in dem ein Wahrzeichen stehen darf: Der Weg führt dort außen herum */ core?: number } = {}) {
  const q = s.w(r, f); if (!o.inSolid && !(o.core && exact.hypot(r, f) < o.core) && offWay(plan, q) < Math.max(2.5, 1.7 + (COLLIDE[kind] ?? 0) * scale)) { skipped.log?.push({ kind, ...q }); return null; }
  return s.put(kind, r, f, rot, { scale, onLane: true, ...(o.tall ? { tall: true } : {}), ...(o.inSolid ? { inSolid: true } : {}), ...(variant === undefined ? {} : { variant }) });
}
/** Gelände durchbrechen (`wet` falsch) oder seichte Teiche malen: Kleine tiefe Becken sähen aus wie Löcher, darum ist Wasser im Raum begehbar */
function cut(x: RoomCtx, riss: readonly Patch[], wet: boolean) {
  const { c } = x, free = isFree(x.room);
  for (const m of riss) {
    if ((m[0] === SOLID.water) !== wet) continue;
    const { p, sd } = sdf(stageOf(x), m), reach = m[3] + m[4] + 5, middle = x.room.core > 0 && exact.hypot(m[1], m[2]) < 1;
    // Freie Expedition: Wo die Wege laufen, steht erst jetzt fest. Quer durch ein Becken führt keiner, dann entfällt es
    if (free && !middle) { let all = 0, open = 0; c.each(sd, p, reach, 0, (i) => { all++; if (!c.lane[i] && !c.solid[i]) open++; }); if (open < 14 || open < all * 0.62) continue; if (!wet) { c.block(sd, p, reach, m[0], m[5] ?? 0.25); continue; } }
    // Das Ufer weicht vor Tüchern, Zielen und anderem Benutzbaren zurück
    const dry = c.interactables.filter((i) => i.kind !== 'breakable' && dist(i.x, i.z, p.x, p.z) < reach + 2);
    if (wet) c.paint((a, b) => dry.reduce((d, i) => Math.max(d, 1.9 - dist(a, b, i.x, i.z)), sd(a, b) - 1.2), p, reach, GROUND.shallow, 0.4); else { c.keep(sd, p, reach, 0); c.block(sd, p, reach, m[0], m[5] ?? 0.25); }
  }
}
/** Durchbrüche eines Raums, den sonst der Bausatz seines Gebiets einrichtet */
export interface Figur { riss: Patch[]; /** nötig, wenn ein Durchbruch über die Mitte reicht */ core?: number }
/** Raum mit Figur; `figur` ruft ein Bausatz, der den Raum nach `shape` noch einmal öffnet (Höfe im Land im Morgen) */
export interface Geformt extends RoomModule { figur?(x: RoomCtx): void }
/** Ufer eines Teichs: Kisten und anderes Kleinzeug, das die Einrichtung ins Wasser gestellt hat, entfällt; `ufer` steht am Rand */
function shore(x: RoomCtx, riss: readonly Patch[], before: ReadonlySet<PropPlacement>, ufer: readonly PropKind[]) {
  const s = stageOf(x);
  for (const m of riss) {
    if (m[0] !== SOLID.water) continue;
    const { sd } = sdf(s, m); x.c.removeProps((q) => !before.has(q) && q.collide < 0.9 && sd(q.x, q.z) < 0.6);
    for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3; s.put(ufer[i % ufer.length]!, m[1] + exact.cos(a) * (m[3] + 1.1), m[2] + exact.sin(a) * (m[4] + 1.1), a, { scale: 0.7 + (i % 3) * 0.15 }); }
  }
}
/** Gibt vorhandenen Räumen eine Figur: Gelände vor allen Dingen, Teiche erst über dem fertigen Belag */
export function geformt<R extends RoomModule>(rooms: Record<string, R>, figuren: Record<string, Figur> = {}, ufer: readonly PropKind[] = ['rock']): Record<string, R> {
  const made = (m: R, f: Figur): R & Geformt => ({
    ...m, ...(f.core ? { core: f.core } : {}), figur(x) { cut(x, f.riss, false); },
    shape(x) { cut(x, f.riss, false); m.shape?.(x); },
    dress(x) { cut(x, f.riss, true); const before = new Set(x.c.props); m.dress(x); shore(x, f.riss, before, ufer); },
  });
  return Object.fromEntries(Object.entries(rooms).map(([k, m]) => [k, figuren[k] ? made(m, figuren[k]!) : m]));
}
/** Groß genug, um den Ort auszumachen */ const grand = ([kind, , , , scale = 1]: Piece) => (COLLIDE[kind] ?? 0) * scale >= 0.85;
/** Derselbe Ort spiegelverkehrt: rechts und links im Bild vertauscht */
function mirror(o: Place): Place {
  const turn = (l?: Piece[]) => l?.map(([k, r, f, rot = 0, ...more]): Piece => [k, -r, f, -rot, ...more] as Piece), flat = (l?: Patch[]) => l?.map(([g, r, f, hw, hd, rough, rot = 0, form]): Patch => [g, -r, f, hw, hd, rough, -rot, form]);
  return { ...o, set: turn(o.set)!, tall: turn(o.tall), far: turn(o.far), floor: flat(o.floor), mass: flat(o.mass), open: flat(o.open), riss: flat(o.riss) };
}
export function ort(name: string, o: Place): Ort {
  const mark = o.mark; let back: Place | undefined; /** Nur Räume in Bildachsen lassen sich spiegeln */
  const as = (x: RoomCtx) => (!o.starr && isFlipped(x.room) && (o.view ?? 'bild') === 'bild' ? (back ??= mirror(o)) : o);
  return {
    name, ...((o.view ?? 'bild') === 'bild' ? { hero: (o.tall ?? []).filter(grand).map((q) => [q[1], -q[2]] as const) } : {}), ...(o.core ? { core: o.core } : {}),
    ...(o.umriss ? { umriss: (c: MapCanvas, r: GenRoom, floor: number) => { for (const [rt, f, hw, hd, rot = 0, form] of o.umriss!) { const p = inView(r, rt, f); c.carve(form ? sdEllipse(p.x, p.z, hw, hd, EYE + rot) : sdBox(p.x, p.z, hw, hd, EYE + rot, 1), p, hw + hd + 3, floor, o.rau ?? 0.9, r.id + 1); } } } : {}),
    ...(mark ? { mark: (x: RoomCtx) => { const p = stageOf(x, o.view).w(...mark); return new Stage(x.c, x.rng, p.x, p.z, EYE, x.room.id); } } : {}),
    shape(x) {
      const o = as(x), s = stageOf(x, o.view), { c } = x;
      for (const m of o.open ?? []) { const { p, sd } = sdf(s, m); c.carve(sd, p, m[3] + m[4] + 3, m[0], m[5] ?? 0, x.room.id + 1); }
      // Großes höhlt sich seine Nische in Fels und Mauer; fremde Wege und Räume bleiben zu
      for (const [kind, r, f, , scale = 1] of o.tall ?? []) { const q = s.w(r, f), reach = (COLLIDE[kind] ?? 0.5) * scale * 1.2 + 1.3; c.carve(sdCircle(q.x, q.z, reach), q, reach + 2, c.open(x.room.x, x.room.z) ? c.ground[c.idx(x.room.x, x.room.z)]! : GROUND.dirt, 0, x.room.id + 1); }
      for (const m of o.mass ?? []) { const { p, sd } = sdf(s, m); c.block(sd, p, m[3] + m[4] + 3, m[0], m[5] ?? 0); }
      cut(x, o.riss ?? [], false);
      for (const m of o.floor ?? []) { const { p, sd } = sdf(s, m); c.paint(sd, p, m[3] + m[4] + 3, m[0], m[5] ?? 0.4); }
      cut(x, o.riss ?? [], true);
      // Wahrzeichen stehen vor allem anderen: Ziele und Abläufe suchen sich ihren Platz daneben
      // Beim Aufräumen rücken sie nicht (canvas: `held`), das Übrige weicht
      for (const p of o.tall ?? []) if (grand(p)) { const q = pin(s, x.plan, p, { tall: true, ...(o.core ? { core: o.core } : {}) }); if (q) (c.held ??= new Set()).add(q); }
    },
    dress(x) {
      const o = as(x), s = stageOf(x, o.view);
      for (const p of o.far ?? []) pin(s, x.plan, p, { tall: true, inSolid: true });
      for (const p of o.tall ?? []) if (!grand(p)) pin(s, x.plan, p, { tall: true, ...(o.core ? { core: o.core } : {}) });
      for (const p of o.set) pin(s, x.plan, p);
      o.more?.(s, x);
    },
  };
}
/** Reihe gleicher Dinge */
export const reihe = (kind: PropKind, n: number, r0: number, f0: number, r1: number, f1: number, rot = 0, scale = 1, variant?: number): Piece[] => Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) : 0; return variant === undefined ? [kind, r0 + (r1 - r0) * t, f0 + (f1 - f0) * t, rot, scale] : [kind, r0 + (r1 - r0) * t, f0 + (f1 - f0) * t, rot, scale, variant]; });
/** Bühne auf halbem Weg zwischen zwei Räumen (`t` 0..1), vorn = Laufrichtung vom ersten zum zweiten */
export function unterwegs(c: MapCanvas, p: Plan, from: string, to: string, t: number): Stage {
  const a = p.byKey[from]!, b = p.byKey[to]!, l = p.links.find((k) => (k.a === a && k.b === b) || (k.a === b && k.b === a))!, pts = l.a === a ? l.pts : [...l.pts].reverse();
  const gap = pts.filter((q) => [a, b].every((r: GenRoom) => dist(q.x, q.z, r.x, r.z) > r.r)), way = gap.length > 2 ? gap : pts, i = Math.min(way.length - 2, Math.max(1, Math.round(t * (way.length - 1)))), q = way[i]!, u = way[i - 1]!, v = way[i + 1]!;
  return new Stage(c, c.rng, q.x, q.z, exact.atan2(v.x - u.x, v.z - u.z), -1);
}
/** Dinge am Weg. Wo der Weg zu schmal ist, weicht der Rand ein Stück zurück. */
export function amWeg(c: MapCanvas, p: Plan, from: string, to: string, t: number, ...pieces: Piece[]) {
  const s = unterwegs(c, p, from, to, t), floor = c.ground[c.idx(s.x + 0.1, s.z + 0.1)]!;
  for (const q of pieces) { const at = s.w(q[1], q[2]), reach = (COLLIDE[q[0]] ?? 0.3) * (q[4] ?? 1) + 0.7; c.carve(sdCircle(at.x, at.z, reach), at, reach + 2, floor); pin(s, p, q); }
}
/** Bogen gleicher Dinge um die Raummitte, Blick nach innen; Winkel 0 = hinten im Bild, plus = rechts. `kinds` der Reihe nach, `null` lässt eine Lücke */
export const bogen = (kinds: PropKind | readonly (PropKind | null)[], n: number, rad: number, from: number, to: number, scale = 1, /** gestauchte Tiefe */ flat = 1): Piece[] => Array.from({ length: n }, (_, i): Piece | null => {
  const a = from + ((to - from) * i) / Math.max(1, n - 1), k = typeof kinds === 'string' ? kinds : kinds[i % kinds.length]!; return k && [k, exact.sin(a) * rad, -exact.cos(a) * rad * flat, -a, scale, i % 3];
}).filter((p): p is Piece => !!p);
