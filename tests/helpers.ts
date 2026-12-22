import '../src/sim/content';
import { World } from '../src/sim/World';
import type { PlayerSetup, PlayerInput, MapSpec } from '../src/contracts/sim';
import type { ClassId, RegionId } from '../src/contracts/ids';
import { newCharacter, newProfile } from '../src/meta/profile';
import { buildSetup } from '../src/meta/setup';
export const spec = (regionId: RegionId = 'woods', seed = 42): MapSpec => ({ regionId, seed, difficulty: 'wanderer', buildings: { smithy: 0, archive: 0, sanctuary: 0, market: 0, training: 0, portal: 0 } });
export const setupFor = (c: ClassId = 'guardian', o: Partial<PlayerSetup> = {}): PlayerSetup => ({ ...buildSetup(newProfile(), newCharacter('Test', c)), ...o });
export function world(o: { cls?: ClassId; region?: RegionId; seed?: number; setup?: Partial<PlayerSetup>; empty?: boolean } = {}) {
  const w = new World(spec(o.region, o.seed)); if (o.empty) w.mem.spawned = Object.fromEntries(w.map.rooms.map((r) => [r.id, true]));
  const p = w.addPlayer(setupFor(o.cls, o.setup)); return { w, p };
}
export const input = (w: World, id: number, i: Partial<PlayerInput>) => w.inputs.set(id, { seq: 0, mx: 0, mz: 0, aimX: 0, aimZ: 0, buttons: 0, targetId: 0, ...i });
/** simuliert `sec` Sekunden und sammelt alle Ereignisse */
export function run(w: World, sec: number) { const ev = []; for (let i = 0; i < Math.round(sec * 60); i++) { w.step(); ev.push(...w.drain()); } return ev; }
/** Rechenzeit je Aufruf in ms (Prozessorzeit statt Wanduhr): unempfindlich gegen andere Last auf der Maschine. */
export function cpuMs(n: number, fn: (i: number) => void) { const a = process.cpuUsage(); for (let i = 0; i < n; i++) fn(i); const d = process.cpuUsage(a); return (d.user + d.system) / 1000 / n; }
