/** Abläufe beim Kartenbau: Dinge im Zielraum und das Tor auf dem Weg nach vorn. Der Lauf selbst steht in ./beats. */
import { exact } from '../../../core/exact';
import type { PropKind } from '../../../contracts/ids';
import type { QuestSpec } from '../../../contracts/sim';
import { TAU, dist } from '../../../core/math';
import { looksOf } from '../../../data/quests/beats/looks';
import type { TraceKind } from '../../../data/chapters/types';
import { COLLIDE, sdCircle } from '../gen/canvas';
import type { GenRoom } from '../gen/plan';
import type { Stage } from '../gen/stage';
import { facing } from './facing';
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
