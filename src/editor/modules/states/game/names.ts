import * as registry from '../../../../sim/registry';
import type { Actor, LevelMap } from '../../../../contracts/sim';
import { attachPassives } from '../../../../sim/ai/passives';
import type { World } from '../../../../sim/World';
import type { Names } from './graph';

/** Module, deren ausgeführte Werte Akteure in ihrem Speicher tragen (Eigenschaften, Laufweisen). Sie gehören zum Spiel, stehen aber in keinem Register. */
const MODULES = { ...import.meta.glob<Record<string, unknown>>(['../../../../sim/ai/**/*.ts', '../../../../sim/world/*.ts', '../../../../data/quests/*.ts', '../../../../data/enemies/*.ts', '../../../../data/elites.ts'], { eager: true }) };

const isThing = (v: unknown): v is object => (typeof v === 'object' && v !== null) || typeof v === 'function';
/** Trägt es selbst Funktionen? Reine Zahlen und Listen werden mitgesichert, das ist robuster als ein Verweis. */
const acts = (v: object) => typeof v === 'function' || (!Array.isArray(v) && Object.values(v).some((x) => typeof x === 'function'));

let known: { of: Map<object, string>; at: Map<string, object> } | null = null;
/** Verzeichnis aller festen Werte des Spiels: Register mit allem darin, dazu Funktionen und Eigenschaften einzelner Module. */
function index() {
  if (known) return known; const of = new Map<object, string>(), at = new Map<string, object>(), note = (v: object, name: string) => { if (of.has(v)) return false; of.set(v, name); at.set(name, v); return true; };
  const walk = (v: unknown, name: string) => { if (!isThing(v) || ArrayBuffer.isView(v) || !note(v, name) || typeof v === 'function') return; for (const k of Object.keys(v)) walk((v as Record<string, unknown>)[k], `${name}/${k}`); };
  for (const [kind, r] of Object.entries(registry)) if (r instanceof registry.Registry) for (const id of (r as registry.Registry<unknown>).ids()) walk(r.get(id), `${kind}/${id}`);
  for (const [path, m] of Object.entries(MODULES)) { const file = path.replace(/^(\.\.\/)+/, ''); for (const [k, v] of Object.entries(m)) if (isThing(v) && acts(v)) { if (note(v, `${file}#${k}`) && typeof v !== 'function') for (const [f, x] of Object.entries(v)) if (typeof x === 'function') note(x, `${file}#${k}/${f}`); } }
  // Eigenschaften der Gegner stehen dort nur im Innern: einmal an einer Probe ansetzen und ablesen
  for (const [region, id, boss] of [['frostcrown', 'soul_eater', true], ['morningland', 'veil_walker', false], ['woods', registry.Enemies.all().find((e) => e.resist)?.id ?? '', false]] as const) {
    const a = { defId: id, elite: ['x'], boss, mem: {} as Record<string, unknown> }; attachPassives({ state: { spec: { regionId: region }, interactables: [], run: {} }, mem: {}, map: { regionId: region } } as unknown as World, a as unknown as Actor);
    for (const { def } of a.mem.fx as { def: object & { id: string } }[]) walk(def, `passives/${def.id}`);
  }
  return (known = { of, at });
}
/** Nach Änderungen an den Registern (Balancing, neue Inhalte) neu lesen. */
export const forgetNames = () => { known = null; };

const maps = new WeakMap<LevelMap, { of: Map<object, string>; at: Map<string, object> }>();
export const forgetMapNames = (m: LevelMap) => { maps.delete(m); };
function indexMap(m: LevelMap) {
  const old = maps.get(m); if (old) return old; const of = new Map<object, string>(), at = new Map<string, object>();
  const walk = (v: unknown, name: string) => { if (!isThing(v) || of.has(v)) return; of.set(v, name); at.set(name, v); if (ArrayBuffer.isView(v)) return; for (const k of Object.keys(v)) walk((v as Record<string, unknown>)[k], `${name}/${k}`); };
  walk(m, 'map'); const r = { of, at }; maps.set(m, r); return r;
}
/** Feste Namen aus Sicht einer Welt */
export function namesFor(w: World): Names {
  const g = index(), m = indexMap(w.map); return { of: (o) => (o === w ? 'world' : g.of.get(o) ?? m.of.get(o)), find: (n) => (n === 'world' ? w : n === 'map' || n.startsWith('map/') ? m.at.get(n) : g.at.get(n)) };
}
