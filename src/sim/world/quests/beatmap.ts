/** Abläufe beim Kartenbau: Dinge im Zielraum und das Tor auf dem Weg nach vorn. Der Lauf selbst steht in ./beats. */
import type { PropKind } from '../../../contracts/ids';
import type { QuestSpec } from '../../../contracts/sim';
import { TAU, dist } from '../../../core/math';
import { looksOf } from '../../../data/quests/beats/looks';
import { COLLIDE, sdCircle, type MapCanvas } from '../gen/canvas';
import type { GenLink, GenRoom, Plan } from '../gen/plan';
import type { Stage } from '../gen/stage';
import { flood, gateOn, reached, stampGates, walkMask } from '../gen/validate';
import { QuestBeats, beatId, optsOf, type BeatPlan } from './beats';

/** Stellt die Dinge des Ablaufs auf. Gerufen nach dem Ziel selbst und bevor der Raum eingerichtet wird: Requisiten weichen ihnen aus. */
export function placeBeat(q: QuestSpec, region: string, s: Stage, n: number) {
  const id = beatId(q, n), room = s.c.stages.find((r) => (r as GenRoom).id === s.roomId) as GenRoom | undefined; if (!id || !room) return;
  QuestBeats.get(id).place?.({ id, n, opts: optsOf(q, n), looks: looksOf(region), room, s, hunt: q.kind === 'hunt' });
}
/** Ding des Ablaufs. `body` setzt einen festen Körper unter das Bild; ohne ihn läuft man hindurch. */
export function beatThing(p: BeatPlan, role: string, at: { x: number; z: number; rot?: number }, o: { look: PropKind; k?: number; prompt?: string; hold?: number; radius?: number; scale?: number; state?: number; body?: boolean; data?: Record<string, unknown> }) {
  const c = p.s.c, scale = o.scale ?? 1, solid = o.body ? (COLLIDE[o.look] ?? 0) * scale : 0;
  if (o.body) c.prop(o.look, at.x, at.z, { rot: at.rot ?? p.s.rot, scale, tall: true, onLane: true, light: false, hidden: true, variant: 0 });
  return c.thing('beat', at.x, at.z, { rot: at.rot ?? p.s.rot, roomId: p.room.id, radius: o.radius ?? Math.max(0.9, solid + 0.4), prompt: o.prompt ?? '', hold: o.hold ?? 0, state: o.state ?? 0, data: { beat: p.n, role, k: o.k ?? 0, look: o.look, ...(scale !== 1 ? { scale } : null), ...o.data } });
}
/** Bis zu `n` freie Stellen im Raum, gut verteilt: mit Abstand zum Ziel, zueinander und zu den Laufwegen, solange das geht. */
export function spots(p: BeatPlan, n: number, o: { /** Abstand zur Raummitte als Anteil des Radius */ from?: number; to?: number; /** freier Kreis */ clear?: number; /** Abstand zueinander */ gap?: number; /** Abstand zum Ziel */ mark?: number } = {}): { x: number; z: number; rot: number }[] {
  const { c, rng } = p.s, { from = 0.42, to = 0.74, clear = 1.3, gap = 4.5, mark = 4 } = o, out: { x: number; z: number; rot: number }[] = [], base = rng.range(0, TAU);
  for (const loose of [0, 1, 2]) for (let i = 0; i < 30 && out.length < n; i++) { // erst neben den Laufwegen, dann überall, zuletzt enger beieinander
    const a = base + (out.length / n) * TAU + (Math.ceil(i / 2) * (i % 2 ? 1 : -1) * TAU) / 30, k = 1 - loose * 0.25;
    for (const f of [(from + to) / 2, to, from]) {
      const x = p.room.x + Math.sin(a) * p.room.r * f, z = p.room.z + Math.cos(a) * p.room.r * f; if (!c.clear(x, z, clear * k, { lane: loose > 0 })) continue;
      if (dist(x, z, p.s.x, p.s.z) < mark * k || out.some((q) => dist(q.x, q.z, x, z) < gap * k) || c.interactables.some((q) => dist(q.x, q.z, x, z) < q.radius + clear * k)) continue;
      out.push({ x, z, rot: Math.atan2(p.room.x - x, p.room.z - z) }); c.keep(sdCircle(x, z, clear), { x, z }, clear + 2, 2); break;
    }
  }
  return out;
}
/** Tore der Abläufe auf dem Weg nach vorn. Erst wenn das Gelände fertig ist: Dann stimmt ihre Breite. */
export function beatWays(q: QuestSpec, region: string, c: MapCanvas, plan: Plan, marks: GenRoom[], end: GenRoom) {
  const shut = c.gates.filter((g) => g.closed); let mask: Uint8Array | null = null;
  marks.forEach((r, n) => {
    const id = beatId(q, n), way = id ? QuestBeats.get(id).way : undefined; if (!way) return; const opts = optsOf(q, n), looks = looksOf(region), look = typeof way === 'function' ? way({ opts, looks }) : way; if (!look) return;
    const link = firstLink(plan, r, marks[n + 1] ?? end), back = firstLink(plan, r, plan.start); if (!link || link === back) return; const g = gateOn(c, link, r, look, true); if (!g || g.len > 14) return;
    // Nichts, was vorher dran ist, darf dahinter liegen
    mask ??= walkMask(c, 0.5); const seen = flood(stampGates(mask.slice(), c, 0.5, [...shut, g]), c.w, plan.start.x, plan.start.z), needs = [...marks.slice(0, n + 1).map((m) => ({ x: m.x, z: m.z, d: m.core + 3 })), ...c.interactables.filter((i) => (i.kind === 'beat' || i.kind === 'quest') && i.roomId === r.id).map((i) => ({ x: i.x, z: i.z, d: i.radius + 1 }))];
    if (needs.some((o) => !reached(seen, c.w, o.x, o.z, o.d))) return;
    const twin = c.gates.findIndex((o) => o.roomId === r.id && dist(o.x, o.z, g.x, g.z) < 3), at = twin >= 0 ? twin : c.gates.push({ ...g, roomId: undefined }) - 1; if (twin >= 0) Object.assign(c.gates[twin]!, { closed: true, look });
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
