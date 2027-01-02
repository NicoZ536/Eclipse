/** Abläufe beim Kartenbau: Dinge im Zielraum und das Tor auf dem Weg nach vorn. Der Lauf selbst steht in ./beats. */
import { exact } from '../../../core/exact';
import type { PropKind } from '../../../contracts/ids';
import type { QuestSpec } from '../../../contracts/sim';
import { TAU, dist } from '../../../core/math';
import { looksOf } from '../../../data/quests/beats/looks';
import { questText } from '../../../data/chapters';
import type { TraceKind } from '../../../data/chapters/types';
import { COLLIDE, sdCircle, type MapCanvas } from '../gen/canvas';
import type { GenLink, GenRoom, Plan } from '../gen/plan';
import type { Stage } from '../gen/stage';
import { bars } from '../shared';
import { facing } from './facing';
import { flood, gateOn, reached, stampGates, walkMask } from '../gen/walk';
import { QuestBeats, beatId, optsOf, preyAt, type BeatPlan } from './beats';

/** Stellt die Dinge des Ablaufs auf. Gerufen nach dem Ziel selbst und bevor der Raum eingerichtet wird: Requisiten weichen ihnen aus. */
export function placeBeat(q: QuestSpec, region: string, s: Stage, n: number, tower?: readonly [number, number]) {
  const id = beatId(q, n), room = s.c.stages.find((r) => (r as GenRoom).id === s.roomId) as GenRoom | undefined; if (!id || !room) return;
  // Hereingekommen wird aus dem Nachbarraum, der dem Start am nächsten liegt
  const from = room.links.map((l) => (s.c.stages as GenRoom[]).find((r) => r.id === l)).filter((r): r is GenRoom => !!r && r.type !== 'secret').sort((a, b) => a.depth - b.depth)[0], way = from ? exact.atan2(from.x - room.x, from.z - room.z) : s.rot, entry = { x: room.x + exact.sin(way) * room.r * 0.86, z: room.z + exact.cos(way) * room.r * 0.86 };
  QuestBeats.get(id).place?.({ entry, id, n, kind: q.kind, opts: optsOf(q, n), looks: looksOf(region), room, s, hunt: preyAt(q.kind, n), ...(tower ? { tower: { x: tower[0], z: tower[1] } } : {}) });
}
/** Ding des Ablaufs. `body` setzt einen festen Körper unter das Bild; ohne ihn läuft man hindurch. */
export function beatThing(p: BeatPlan, role: string, at: { x: number; z: number; rot?: number }, o: { look: PropKind; k?: number; prompt?: string; hold?: number; radius?: number; scale?: number; state?: number; body?: boolean; /** Körper einer anderen Requisite, wenn das Bild keine eigene ist */ like?: PropKind; data?: Record<string, unknown> }) {
  at = { ...at, rot: role === 'door' ? at.rot : facing(o.look, at.rot ?? p.s.rot) };
  const c = p.s.c, scale = o.scale ?? 1, kind = o.like ?? o.look, solid = o.body ? (COLLIDE[kind] ?? 0) * scale : 0;
  if (o.body) c.prop(kind, at.x, at.z, { rot: at.rot ?? p.s.rot, scale, tall: true, onLane: true, light: false, hidden: true, variant: 0 });
  return c.thing('beat', at.x, at.z, { rot: at.rot ?? p.s.rot, roomId: p.room.id, radius: o.radius ?? Math.max(0.9, solid + 0.4), prompt: o.prompt ?? '', hold: o.hold ?? 0, state: o.state ?? 0, data: { beat: p.n, role, k: o.k ?? 0, look: o.look, ...(scale !== 1 ? { scale } : null), ...o.data } });
}
/** Bis zu `n` freie Stellen im Raum, gut verteilt: mit Abstand zum Ziel, zueinander und zu den Laufwegen, solange das geht. */
export function spots(p: BeatPlan, n: number, o: { /** Abstand zur Raummitte als Anteil des Radius */ from?: number; to?: number; /** freier Kreis */ clear?: number; /** Abstand zueinander */ gap?: number; /** Abstand zum Ziel */ mark?: number } = {}): { x: number; z: number; rot: number }[] {
  const { c, rng } = p.s, { from = 0.42, to = 0.74, clear = 1.3, gap = 4.5, mark = 4 } = o, out: { x: number; z: number; rot: number }[] = [], base = rng.range(0, TAU);
  for (const loose of [0, 1, 2]) for (let i = 0; i < 30 && out.length < n; i++) { // erst neben den Laufwegen, dann überall, zuletzt enger beieinander
    const a = base + (out.length / n) * TAU + (Math.ceil(i / 2) * (i % 2 ? 1 : -1) * TAU) / 30, k = 1 - loose * 0.25;
    for (const f of [(from + to) / 2, to, from]) {
      const x = p.room.x + exact.sin(a) * p.room.r * f, z = p.room.z + exact.cos(a) * p.room.r * f; if (!c.clear(x, z, clear * k, { lane: loose > 0 })) continue;
      if (dist(x, z, p.s.x, p.s.z) < mark * k || out.some((q) => dist(q.x, q.z, x, z) < gap * k) || c.interactables.some((q) => dist(q.x, q.z, x, z) < q.radius + clear * k)) continue;
      out.push({ x, z, rot: exact.atan2(p.room.x - x, p.room.z - z) }); c.keep(sdCircle(x, z, clear), { x, z }, clear + 2, 2); break;
    }
  }
  return out;
}
/** Sichtbare Spur am Boden entlang der Stützpunkte. `look`: Schritte, Blut oder Glut. Reines Bild, ein einziges Ding, gleich wie lang sie ist. */
export function trail(p: Pick<BeatPlan, 's' | 'n' | 'room'>, pts: { x: number; z: number }[], look: 'steps' | 'glow' = 'steps', trace?: TraceKind) {
  const first = pts[0]!; p.s.c.interactables.push({ kind: 'beat', x: first.x, z: first.z, rot: 0, radius: 0.1, state: 0, prompt: '', hold: 0, roomId: p.room.id, data: { beat: p.n, role: 'trail', k: 0, look: '', trail: look, ...(trace ? { trace } : {}), pts: pts.flatMap((q) => [Math.round(q.x * 10) / 10, Math.round(q.z * 10) / 10]) } });
}
/** So lang ist ein Stück einer langen Spur in Stützpunkten; jedes ist ein eigenes Ding, damit nur gezeichnet wird, was in der Nähe liegt */ const PIECE = 9;
/** Spurensuche und Jagd: Fußspuren vom Start zum ersten Ziel und von Ziel zu Ziel. `after` = Nummer des Ziels, nach dem dieses Stück erscheint (-1 = von Anfang an). */
export function questTrails(q: QuestSpec, c: MapCanvas, plan: Plan, marks: GenRoom[]) {
  if (q.kind !== 'traces' && q.kind !== 'hunt' && q.kind !== 'captain') return; const spot = (r: GenRoom, n: number) => c.interactables.find((i) => i.kind === 'quest' && i.data.n === n) ?? r;
  const track = questText(q.id)?.track; // nur Boden, den man vom Start aus erreicht; möglichst mitten auf dem Weg, notfalls durch jede Lücke
  const ground = (r: number) => flood(walkMask(c, r), c.w, plan.start.x, plan.start.z), wide = ground(1.1), slim = ground(0.55);
  marks.forEach((to, n) => {
    const from = n ? marks[n - 1]! : plan.start, a = n ? spot(from, n - 1) : plan.start, b = spot(to, n), pts = footway(wide, c, a, b, 7) ?? footway(slim, c, a, b, 12); if (!pts) return;
    for (let k = 0; k < pts.length - 1; k += PIECE) { const part = pts.slice(k, k + PIECE + 1), mid = part[part.length >> 1]!; c.interactables.push({ kind: 'beat', x: mid.x, z: mid.z, rot: 0, radius: 0.1, state: 0, prompt: '', hold: 0, roomId: -1, data: { beat: -1, role: 'path', k, look: '', trail: 'steps', ...(track ? { trace: track } : {}), after: n - 1, pts: part.flatMap((p) => [Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10]) } }); }
  });
}
/** Kürzester begehbarer Fußweg im Halbmeterraster, alle 2,5 m ein Punkt, gemittelt gegen das Zickzack des Rasters. Beginnt und endet auf der nächsten freien Stelle. */
function footway(open: Uint8Array, c: MapCanvas, a: { x: number; z: number }, b: { x: number; z: number }, /** so viele Halbmeter neben a und b darf er beginnen und enden */ slack: number): { x: number; z: number }[] | null {
  const W = c.w * 2, cell = (q: { x: number; z: number }) => { const x = Math.floor(q.x * 2), z = Math.floor(q.z * 2); for (let r = 0; r < slack; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dz)) === r && open[(z + dz) * W + x + dx]) return (z + dz) * W + x + dx; return -1; };
  const from = cell(a), to = cell(b); if (from < 0 || to < 0) return null; const prev = new Int32Array(open.length).fill(-1), queue = [to]; prev[to] = to;
  // Rückwärts vom Ziel, schräge Schritte abwechselnd zuerst: So wird die Linie glatter
  for (let k = 0; k < queue.length && prev[from]! < 0; k++) { const i = queue[k]!, turn = ((i % W) + Math.floor(i / W)) % 2; for (const d of turn ? [1, -1, W, -W] : [W, -W, 1, -1]) { const o = i + d; if (o >= 0 && o < open.length && !!open[o] && prev[o]! < 0) { prev[o] = i; queue.push(o); } } }
  if (prev[from]! < 0) return null; const way: { x: number; z: number }[] = []; for (let i = from; ; i = prev[i]!) { way.push({ x: ((i % W) + 0.5) / 2, z: (Math.floor(i / W) + 0.5) / 2 }); if (i === to) break; }
  const out: typeof way = []; for (let k = 0; k < way.length; k += 5) { const near = way.slice(Math.max(0, k - 3), k + 4), x = near.reduce((s, q) => s + q.x, 0) / near.length, z = near.reduce((s, q) => s + q.z, 0) / near.length; out.push(open[Math.floor(z * 2) * W + Math.floor(x * 2)] ? { x, z } : way[k]!); } out.push(way[way.length - 1]!); return out;
}
/** Tore der Abläufe auf dem Weg nach vorn. Erst wenn das Gelände fertig ist: Dann stimmt ihre Breite. */
export function beatWays(q: QuestSpec, region: string, c: MapCanvas, plan: Plan, marks: GenRoom[], end: GenRoom) {
  const shut = c.gates.filter((g) => g.closed); let mask: Uint8Array | null = null;
  marks.forEach((r, n) => {
    const id = beatId(q, n), way = id ? QuestBeats.get(id).way : undefined; if (!way) return; const opts = optsOf(q, n), looks = looksOf(region), look = typeof way === 'function' ? way({ opts, looks }) : way; if (!look) return;
    const link = firstLink(plan, r, marks[n + 1] ?? end), back = firstLink(plan, r, plan.start); if (!link || link.sail || link === back) return; const g = gateOn(c, link, r, look, true); if (!g || g.len > 14) return;
    // Nichts, was vorher dran ist, darf dahinter liegen
    mask ??= walkMask(c, 0.5); const seen = flood(stampGates(mask.slice(), c, 0.5, [...shut, g]), c.w, plan.start.x, plan.start.z), needs = [...marks.slice(0, n + 1).map((m) => ({ x: m.x, z: m.z, d: m.core + 3 })), ...c.interactables.filter((i) => ((i.kind === 'beat' && i.data.look) || i.kind === 'quest') && i.roomId === r.id).map((i) => ({ x: i.x, z: i.z, d: i.radius + 1 }))];
    if (needs.some((o) => !reached(seen, c.w, o.x, o.z, o.d))) return;
    const twin = c.gates.findIndex((o) => bars(o, r.id) && dist(o.x, o.z, g.x, g.z) < (o.also === undefined ? 3 : 6)), at = twin >= 0 ? twin : c.gates.push({ ...g, roomId: undefined }) - 1;
    /* Steht dort ein gemeinsames Tor, gehört es ab jetzt dem Ablauf und weiter dem Nachbarraum */ if (twin >= 0) { const t = c.gates[twin]!; Object.assign(t, { closed: true, look }, t.also === r.id ? { roomId: r.id, also: t.roomId } : {}); }
    c.interactables.push({ kind: 'beat', x: g.x, z: g.z, rot: g.rot, radius: 1.2, state: 0, prompt: '', hold: 0, roomId: r.id, data: { beat: n, role: 'way', k: 0, look: '', gate: at } });
  });
}
/** Erste Verbindung auf dem kürzesten Weg von `a` nach `b` */
function firstLink(p: Plan, a: GenRoom, b: GenRoom): GenLink | null {
  if (a === b) return null; const from = new Map<GenRoom, { l: GenLink | null; d: number }>([[a, { l: null, d: 0 }]]), open = new Set([a]);
  while (open.size) { let r!: GenRoom; for (const o of open) if (!r || from.get(o)!.d < from.get(r)!.d) r = o; open.delete(r); if (r === b) return from.get(r)!.l;
    for (const l of p.links) { const o = l.a === r ? l.b : l.b === r ? l.a : null; if (!o || l.kind === 'secret') continue; const d = from.get(r)!.d + dist(r.x, r.z, o.x, o.z); if (d < (from.get(o)?.d ?? Infinity)) { from.set(o, { l: from.get(r)!.l ?? l, d }); open.add(o); } } }
  return null;
}
