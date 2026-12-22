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

/** Feste Rechenaufgabe (Gleitkomma, Tabellen, Sortieren) als Maß für den Rechner; auf der Entwicklungsmaschine rund 17 ms. */
function reference() {
  const n = 160, f = new Float64Array(n * n), m = new Map<number, number>(); let s = 0;
  for (let k = 0; k < 12; k++) for (let i = 0; i < f.length; i++) { f[i] = Math.hypot(i % n, i / n) + Math.sin(i + k) * f[(i * 7) % f.length]!; if (i % 9 === 0) m.set(i, (m.get((i * 5) % 4000) ?? 0) + 1); s += f[i]!; }
  return s + [...m.values()].map((v) => ({ v })).sort((a, b) => a.v - b.v).length;
}
/** Zeitgrenze in ms für diesen Rechner: Auf langsameren (etwa bei GitHub) gilt sie im selben Verhältnis, nie strenger als angegeben und höchstens dreifach. */
export function budget(ms: number) { const t = Math.min(...Array.from({ length: 6 }, () => cpuMs(1, reference))); return ms * Math.min(3, Math.max(1, t / 17)); }
/** Bester von `n` Durchläufen: misst den Code, nicht Aufwärmen und Nachbarprozesse */
export function bestMs(n: number, fn: (i: number) => void) { return Math.min(...Array.from({ length: n }, (_, i) => cpuMs(1, () => fn(i)))); }
