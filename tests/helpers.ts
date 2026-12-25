import '../src/sim/content';
import { World } from '../src/sim/World';
import type { LevelMap, MapRoom, PlayerSetup, PlayerInput, MapSpec } from '../src/contracts/sim';
import { flood, walkMask } from '../src/sim/world/gen/validate';
import { EXPEDITION_REGIONS, type ClassId, type RegionId } from '../src/contracts/ids';
import { newCharacter, newProfile } from '../src/meta/profile';
import { buildSetup } from '../src/meta/setup';
/** Gebiete mit einem Boss am Ende. Die Kette hinauf hat keinen; ihre Regeln prüfen die Tests world.climb.* */
export const BOSSED: RegionId[] = EXPEDITION_REGIONS.filter((r) => r !== 'skychain');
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

/** Verbundene Räume, deren direkter Weg durch Requisiten versperrt ist: Der Fußweg ist viel länger als über das nackte Gelände. Tore gelten als offen. */
export function blockedRoads(m: LevelMap, r = 0.55): string[] {
  const W = m.w * 2, full = walkMask(m, r), bare = walkMask({ ...m, props: [] }, r), out: string[] = [];
  const field = (mask: Uint8Array, o: MapRoom) => { const d = new Int32Array(mask.length).fill(-1), q: number[] = [], put = (i: number, v: number) => { if (i >= 0 && i < d.length && !mask[i] && d[i]! < 0) { d[i] = v; q.push(i); } }; for (const i of core(o)) put(i, 0); for (let k = 0; k < q.length; k++) for (const n of [1, -1, W, -W]) put(q[k]! + n, d[q[k]!]! + 1); return d; };
  const core = (o: MapRoom) => { const l: number[] = [], x = Math.floor(o.x * 2), z = Math.floor(o.z * 2); for (let j = -12; j <= 12; j++) for (let i = -12; i <= 12; i++) if (i * i + j * j <= 144) l.push((z + j) * W + x + i); return l; };
  const to = (d: Int32Array, o: MapRoom) => core(o).reduce((b, i) => (d[i]! >= 0 && (b < 0 || d[i]! < b) ? d[i]! : b), -1);
  /* dazwischen fährt das Boot */ const q = m.sea?.quest, sails = new Set((q?.legs ?? []).flatMap(([a, b]) => [`${q!.rooms[a]},${q!.rooms[b]}`, `${q!.rooms[b]},${q!.rooms[a]}`]));
  for (const a of m.rooms) { const next = m.rooms.filter((b) => b.id > a.id && !sails.has(`${a.id},${b.id}`) && a.links.includes(b.id) && a.type !== 'secret' && b.type !== 'secret'); if (!next.length) continue; const f = field(full, a), g = field(bare, a); for (const b of next) { const x = to(f, b), y = to(g, b); if (x < 0 || x > y * 1.7 + 40) out.push(`${a.name} – ${b.name}: ${x / 2} m statt ${y / 2} m`); } }
  return out;
}
/** Alles, was man auf dieser Karte erreicht: zu Fuß vom Start und, wo eine Bootsstrecke dazwischenliegt, ab jedem Anleger */
export function onFoot(m: LevelMap, r: number): Uint8Array { const mask = walkMask(m, r), seen = flood(mask, m.w, m.spawn.x, m.spawn.z); for (const l of m.sea?.quest ? m.sea.landings : []) flood(mask, m.w, l.x, l.z).forEach((v, i) => { if (v) seen[i] = 1; }); return seen; }
