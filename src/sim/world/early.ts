/**
 * Alte Gebiete am frühen Morgen (`spec.early`): Über die fertige Karte kommen Tücher, unter die Gegner mischen sich welche aus dem Tal,
 * und der Lauf hat eine Morgenaufgabe. Licht und Sonne regelt ./light. Abgerechnet wird, wenn der Boss des Gebiets fällt.
 */
import { exact as Math } from '../../core/exact';
import type { EnemyId } from '../../contracts/ids';
import type { Interactable, LevelMap, MapRoom, RunState } from '../../contracts/sim';
import { TAU, hypot } from '../../core/math';
import { Rng, hash2 } from '../../core/rng';
import { MORNING } from '../../data/stages';
import { bodiesOf, bodyDist } from '../colliders';
import type { World } from '../World';
import type { Carry } from './carry';
import { dropResource } from './api';
import { thingSpot } from './gen/outline';
import { takenOf } from './gen/room';
import { flood, walkMask } from './gen/validate';
import { covers } from './light';

/** Tücher je Kampf- und je Siegelraum */ const PER_ROOM = { combat: 2, elite: 3 } as const;
/** So lange hat die Gruppe für den Weg zum Boss, in Sekunden */ export const RACE = 540;
/** So viele Verlorene sollen ruhen */ const REST_NEED = 14;
const RES = 2;

/** Hängt Tücher an freie, erreichbare Stellen am Rand der Kampfräume. Die Karte selbst bleibt, wie sie ist. */
export function withCloths(map: LevelMap): LevelMap {
  const rng = new Rng(hash2(map.seed, 0x5a71)), mask = walkMask(map, 1.2), seen = flood(walkMask(map, 0.55), map.w, map.spawn.x, map.spawn.z), out: Omit<Interactable, 'id' | 'progress'>[] = [], stuff = takenOf(map);
  const free = (x: number, z: number) => { const i = Math.floor(z * RES) * map.w * RES + Math.floor(x * RES); return !mask[i] && !!seen[i]; };
  const spot = (r: MapRoom, taken: { x: number; z: number }[]): { x: number; z: number } | null => {
    const turn = rng.range(0, TAU);
    for (const k of [0.62, 0.5, 0.74, 0.38]) for (let i = 0; i < 24; i++) {
      const a = turn + (i / 24) * TAU, x = r.x + Math.sin(a) * r.r * k, z = r.z + Math.cos(a) * r.r * k; if (!free(x, z) || taken.some((t) => hypot(t.x - x, t.z - z) < 7)) continue;
      if (map.interactables.some((o) => hypot(o.x - x, o.z - z) < 2.6) || map.gates.some((g) => hypot(g.x - x, g.z - z) < g.len / 2 + 2) || map.props.some((p) => hypot(p.x - x, p.z - z) < 5 && bodiesOf(p).some((b) => bodyDist(b, x, z) < 1.3)) || stuff.hit(thingSpot({ kind: 'sun_cloth', data: {}, x, z, rot: Math.atan2(r.x - x, r.z - z) })!)) continue; return { x, z };
    }
    return null;
  };
  for (const r of map.rooms) {
    const n = PER_ROOM[r.type as keyof typeof PER_ROOM]; if (!n || r.tags.includes('annex')) continue; const taken: { x: number; z: number }[] = [];
    for (let k = 0; k < n; k++) { const at = spot(r, taken); if (!at) break; taken.push(at); out.push({ kind: 'sun_cloth', x: at.x, z: at.z, rot: Math.atan2(r.x - at.x, r.z - at.z), radius: 0.9, state: 0, prompt: 'Tuch herunterreißen', hold: 0.8, roomId: r.id, data: {} }); }
  }
  return { ...map, interactables: [...map.interactables, ...out] };
}

/** Wer aus dem Tal herüberkommt; die eigenen Gegner des Gebiets bleiben in der Überzahl */
export const EARLY_FOES: { id: EnemyId; w: number }[] = [{ id: 'veil_walker', w: 3 }, { id: 'night_moth', w: 1.5 }, { id: 'candle_snuffer', w: 1 }, { id: 'shutter_guard', w: 0.8 }];
export const withEarlyFoes = <T extends { id: EnemyId; w: number }>(own: readonly T[]) => [...own, ...EARLY_FOES];

type Task = NonNullable<RunState['early']>;
/** Mindestens so stark wie die Helden es brauchen, damit alte Gebiete wieder zählen */
const levelFor = (w: World): number => Math.max(w.mem.level as number, Math.round(w.players.reduce((n, p) => n + p.level, 0) / Math.max(1, w.players.length)) - MORNING.below);
function begin(w: World) {
  w.mem.early = true; w.mem.level = w.mem.earlyLevel = levelFor(w); const task = new Rng(hash2(w.state.run.seed, 0x31e7)).pick(['rest', 'open', 'race'] as const), all = covers(w).length;
  w.state.run.early = { task, need: task === 'rest' ? REST_NEED : task === 'open' ? Math.max(1, Math.ceil(all * 0.6)) : 1, done: 0, complete: false };
}
export function updateEarly(w: World) {
  if (!w.state.spec.early || !w.players.length) return; if (!w.mem.early) begin(w); if (w.state.tick % 15 && !w.state.run.bossDown) return;
  const run = w.state.run, t = run.early!, was = t.complete; if (w.mem.earlyPaid) return;
  const done = t.task === 'rest' ? run.rested ?? 0 : t.task === 'open' ? covers(w).filter((i) => i.state === 1).length : run.bossId ? 1 : 0;
  if (t.task !== 'race' || !w.mem.earlyLate) { t.done = Math.max(t.done, Math.min(t.need, done)); t.complete = t.done >= t.need; }
  if (t.task === 'race' && !t.complete && run.time > RACE && !w.mem.earlyLate) { w.mem.earlyLate = true; for (const p of w.players) w.toast(p.id, 'Die Sonne ist schon aufgegangen. Den Morgenlohn gibt es diesmal nicht.', 'info'); }
  if (t.complete && !was) for (const p of w.players) w.toast(p.id, 'Morgenaufgabe geschafft! Jetzt noch der Boss.', 'good');
  if (run.bossDown) { w.mem.earlyPaid = true; if (t.complete) pay(w, t); }
}
function pay(w: World, _t: Task) { for (const p of w.players) { for (const [res, n] of Object.entries(MORNING.early)) dropResource(w, p.id, res as 'gold', n, p.x, p.z); w.toast(p.id, 'Morgenaufgabe erfüllt', 'epic'); } }
/** Zeile für die Anzeige */
export function earlyLine(run: Pick<RunState, 'early' | 'time'>): { text: string; tone: 'open' | 'done' | 'failed' } | null {
  const t = run.early; if (!t) return null; const left = Math.max(0, RACE - run.time), late = t.task === 'race' && !t.complete && left <= 0;
  const text = t.task === 'rest' ? `Zur Ruhe gelegt: ${t.done} von ${t.need}` : t.task === 'open' ? `Tücher herunter: ${t.done} von ${t.need}` : late ? 'Die Sonne ist schon aufgegangen' : t.complete ? 'Vor der Sonne beim Boss' : `Vor der Sonne beim Boss: ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}`;
  return { text, tone: t.complete ? 'done' : late ? 'failed' : 'open' };
}

/** Umzug: Die Aufgabe folgt aus dem Startwert, ihr Stand aus dem, was geöffnet und zur Ruhe gelegt wurde (lightCarry kommt davor). */
export const earlyCarry: Carry = {
  id: 'early', run: ['early'], mem: ['early', 'earlyLevel', 'earlyLate', 'earlyPaid'],
  give: (w) => (w.state.run.early ? { done: w.state.run.early.done } : null),
  take(w, _a, raw) { if (!w.state.spec.early) return; if (!w.mem.early) begin(w); const r = w.state.run, t = r.early!, most = t.task === 'rest' ? r.rested ?? 0 : t.task === 'open' ? r.opened ?? 0 : 0; t.done = Math.min(t.need, most, Number.isInteger(raw.done) && (raw.done as number) > 0 ? (raw.done as number) : 0); t.complete = t.done >= t.need; },
};
