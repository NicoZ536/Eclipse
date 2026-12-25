/**
 * Abläufe der Aufträge auf den Kettengliedern (data/quests/beats): Kurbel, Karren, Fässer, Dieb und so weiter. Hier gibt es keinen Auftrag und keinen eigenen Kartenbau,
 * also stehen die Dinge erst beim Betreten des Glieds da. Einen Umzug mitten in einem Glied gibt es nicht (world/quiet.ts).
 */
import { exact } from '../../../core/exact';
import type { PropKind } from '../../../contracts/ids';
import type { Interactable, MapRoom } from '../../../contracts/sim';
import { TASKS, WARDENS, type Task } from '../../../data/climb';
import { looksOf } from '../../../data/quests/beats/looks';
import { TAU, dist } from '../../../core/math';
import { Rng, hash2 } from '../../../core/rng';
import type { World } from '../../World';
import { isFree } from '../../movement';
import { fightIn } from '../encounters';
import { QuestBeats, startBeat, thingsOf, tickBeat, type Beat } from '../quests/beats';
import type { QuestAim } from '../quests/registry';
import { depthOf } from './tasks';

/** Öfen auf der Kette sind weniger zäh als Brutkerne in einem Auftrag: Hier ist es ein Glied von vielen */ const NEST_HP = 0.75;
type At = { x: number; z: number };
export const linkBeat = (w: World, roomId: number): Beat | null => (w.mem.climb?.beat?.room.id === roomId ? w.mem.climb.beat : null);
const memo = (w: World): (Beat | null)[] => (w.mem.beats ??= w.map.rooms.map(() => null));
/** Räumt die Dinge des letzten Ablaufs in diesem Raum weg */
export function dropLink(w: World, roomId: number) { memo(w)[roomId] = null; w.state.interactables = w.state.interactables.filter((i) => !(i.kind === 'beat' && i.roomId === roomId)); }

interface Put { look: PropKind; k?: number; prompt?: string; hold?: number; radius?: number; rot?: number; data?: Record<string, unknown> }
const put = (w: World, b: Beat, role: string, at: At, o: Put) => w.addInteractable({ kind: 'beat', x: at.x, z: at.z, rot: o.rot ?? exact.atan2(b.room.x - at.x, b.room.z - at.z), radius: o.radius ?? 1.2, state: 0, prompt: o.prompt ?? '', hold: o.hold ?? 0, roomId: b.room.id, data: { beat: b.n, role, k: o.k ?? 0, look: o.look, ...o.data } });
/** Steht hier schon etwas, das man benutzt oder an dem man sich festhält? */
const taken = (w: World, r: MapRoom, at: At, clear: number) => w.state.interactables.some((i: Interactable) => i.roomId === r.id && i.kind !== 'breakable' && dist(i.x, i.z, at.x, at.z) < clear + (i.kind === 'hold_ring' ? 1.6 : i.radius));
/** Gut verteilte freie Stellen im Raum */
function spots(w: World, r: MapRoom, rng: Rng, n: number, from: number, to: number, gap: number, clear = 1.2): At[] {
  const out: At[] = [], base = rng.range(0, TAU);
  for (const loose of [1, 0.75, 0.5]) for (let i = 0; i < 36 && out.length < n; i++) {
    const a = base + (out.length / n) * TAU + (Math.ceil(i / 2) * (i % 2 ? 1 : -1) * TAU) / 36;
    for (const f of [(from + to) / 2, to, from]) { const at = { x: r.x + exact.sin(a) * r.r * f, z: r.z + exact.cos(a) * r.r * f }; if (!isFree(w, at.x, at.z, clear * loose) || taken(w, r, at, clear * loose) || out.some((q) => dist(q.x, q.z, at.x, at.z) < gap * loose)) continue; out.push(at); break; }
  }
  return out;
}
/** Freie Gerade für einen Karren */
function track(w: World, r: MapRoom, rng: Rng, side: number, along?: number) {
  const base = along ?? rng.range(0, TAU);
  for (const far of [0.74, 0.62, 0.5]) for (let i = 0; i < (along === undefined ? 36 : 7) /* die zweite Bahn läuft neben der ersten her */; i++) {
    const a = base + (along === undefined ? (i / 36) * TAU : (Math.ceil(i / 2) * (i % 2 ? 1 : -1) * TAU) / 120), nx = exact.cos(a) * side, nz = -exact.sin(a) * side, at = (d: number) => ({ x: r.x + exact.sin(a) * d + nx, z: r.z + exact.cos(a) * d + nz }), len = r.r * far; let free = true;
    for (let d = -len; free && d <= len; d += 0.8) { const q = at(d); free = isFree(w, q.x, q.z, 1.1) && !taken(w, r, q, 0.7); } if (!free) continue;
    const u = at(len), v = at(-len); return { a, t: { ax: u.x, az: u.z, bx: v.x, bz: v.z } };
  }
  return null;
}
/** Stellt die Dinge auf. false: Hier ist kein Platz dafür, dann wird gekämpft. */
const SETUP: Partial<Record<Task, (w: World, b: Beat, rng: Rng) => boolean>> = {
  nest(w, b, rng) { const l = spots(w, b.room, rng, 2, 0.5, 0.74, 6.5, 1.4); l.forEach((at, k) => put(w, b, 'nest', at, { look: b.opts.look!, k })); return l.length > 1; },
  levers(w, b, rng) { const l = spots(w, b.room, rng, 3, 0.45, 0.74, 6); l.forEach((at, k) => put(w, b, 'lever', at, { look: 'chain_pillar', k, hold: 0.6, data: { arm: true } })); return l.length > 1; },
  winch(w, b, rng) { const [at] = spots(w, b.room, rng, 1, 0.25, 0.55, 5, 1.7); if (at) put(w, b, 'crank', at, { look: 'gearwork', prompt: 'Kurbel drehen', hold: 0.5, radius: 1.5, data: { p: 0, hand: true } }); return !!at; },
  lure(w, b, rng) { const l = spots(w, b.room, rng, 4, 0.3, 0.64, 4.6); l.forEach((at, k) => put(w, b, 'trap', at, { look: 'barrel', k, radius: 1, data: { ring: 2 } })); return l.length > 1; },
  cart(w, b, rng) {
    let along: number | undefined; for (let k = 0; k < 2; k++) {
      const l = track(w, b.room, rng, k ? -2.6 : 2.6, along); if (!l) continue; along = l.a; const { t } = l, len = dist(t.ax, t.az, t.bx, t.bz), rot = exact.atan2(t.bx - t.ax, t.bz - t.az), n = Math.max(1, Math.round(len / 4));
      for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; put(w, b, 'rail', { x: t.ax + (t.bx - t.ax) * u, z: t.az + (t.bz - t.az) * u }, { look: 'rail_track', rot, radius: 0.1, data: { scale: len / n / 4 } }); }
      put(w, b, 'cart', { x: t.ax, z: t.az }, { look: 'ore_cart', k, rot, prompt: b.opts.prompt!, hold: 0.7, radius: 1.5, data: { track: t, goal: true } });
    }
    return along !== undefined;
  },
  quench(w, b, rng) { const l = spots(w, b.room, rng, 3, 0.45, 0.72, 6); l.forEach((at, k) => put(w, b, 'water', at, { look: 'well', k, prompt: 'Wasser ausgießen', hold: 0.7, data: { scale: 0.75 } })); const at = w.freeSpot(b.room.x, b.room.z, 1); put(w, b, 'hot', at, { look: 'chain_link', radius: 0.1 }); return l.length > 1; },
};
/** Bereitet den Ablauf dieses Glieds vor; null, wenn die Aufgabe keiner ist oder der Platz nicht reicht. */
export function openLink(w: World, r: MapRoom, task: Task, height: number, crowd: number, chiefs: number): Beat | null {
  const d = TASKS[task]; dropLink(w, r.id); if (!d.beat || !QuestBeats.find(d.beat)) return null;
  const rng = new Rng(hash2(w.state.spec.seed, 0x11f + height)), b: Beat = { id: d.beat, n: r.id, opts: task === 'duel' ? WARDENS[rng.int(0, WARDENS.length - 1)]! : d.opts ?? {}, looks: looksOf('skychain'), room: { ...r, depth: depthOf(height) }, phase: 'wait', t: 0, step: 0, quarry: 0, mem: {}, deal: { n: 0xdea1 + height * 8, crowd, chiefs } };
  if (!(SETUP[task]?.(w, b, rng) ?? true)) { dropLink(w, r.id); return null; } memo(w)[r.id] = b; startBeat(w, b);
  if (task === 'nest') for (const c of b.mem.cores as { id: number }[]) { const a = w.actor(c.id); if (a) a.hp = a.stats.maxHp = Math.round(a.stats.maxHp * NEST_HP); } return b;
}
/** Ein Takt. Der Kampf darin sperrt den Raum wie jeder andere auf der Kette. */
export function runLink(w: World, b: Beat, dt: number) {
  const f = fightIn(w, b.room.id); if (f) f.lock = true; if (b.phase !== 'run') return; tickBeat(w, b, dt);
  if (b.id !== 'quench' || b.step >= 3 || (b.mem.glow = (b.mem.glow ?? 0) - dt) > 0) return; b.mem.glow = 1.1; const hot = thingsOf(w, b, 'hot')[0]; if (hot) w.emit({ type: 'fx', fx: 'light_burn', x: hot.x, z: hot.z, r: 2.2, element: 'fire' });
}
export const linkAim = (w: World, b: Beat): QuestAim | null => QuestBeats.get(b.id).aim?.(w, b) ?? null;
/** Der Geselle geht bis zum Rastplatz mit */
export function seeOff(w: World) { const l = w.state.actors.filter((a) => a.defId === 'beat_friend' && !a.dead); for (const a of l) { w.emit({ type: 'fx', fx: 'soul_release', x: a.x, z: a.z, r: 1.5, element: 'spirit' }); w.removeActor(a.id); } return l.length > 0; }
