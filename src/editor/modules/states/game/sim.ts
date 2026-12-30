import type { LevelMap, MapSpec } from '../../../../contracts/sim';
import { Rng } from '../../../../core/rng';
import { dangersFor } from '../../../../sim/ai/danger';
import { navOf } from '../../../../sim/ai/nav';
import { syncLoose } from '../../../../sim/colliders';
import type { World } from '../../../../sim/World';
import { shadedFrom } from '../../../../sim/world/beam';
import { type Kinds, NO_NAMES, type PackResult, type Packed, build, digest, pack, plain, sum } from './graph';
import { forgetMapNames, namesFor } from './names';

/** Klassen, die im Zustand der Welt vorkommen */ const KINDS: Kinds = { Rng: Rng.prototype };
/** Alles an `World`, was sich im Lauf ändert. Wegenetz und Raster kommen aus eigenen Feldern dazu. */
const FIELDS = ['state', 'rng', 'events', 'inputs', 'mem', 'held', 'bare', 'sight', 'byId', 'nextId'] as const;
type Inner = Record<(typeof FIELDS)[number], unknown> & { mustered: null };
interface NavField { key: number; cls: number; goal: number; gx: number; gz: number; built: number; used: number; version: number; cost: Uint16Array }
interface NavInner { version: number; tick: number; built: number; searched: number; rebuilds: number; reach: number; stood: string; shut: number[]; fields: NavField[]; w: number; h: number; flood(f: NavField): void }
/** Wegenetz: Die Kosten selbst folgen aus Karte, Toren und Ziel, darum genügen die Kopfdaten. */
export interface NavState { version: number; tick: number; built: number; searched: number; rebuilds: number; reach: number; stood: string; shut: number[]; fields: Omit<NavField, 'cost'>[] }
/** Stand einer Welt als reines JSON */
export interface SimPack { graph: Packed; nav: NavState }
/** Stand im Speicher: zusätzlich die Objekte selbst. Solange die Welt lebt, ist damit auch jede Funktion wieder da. */
export interface SimSnap extends SimPack { live: object[]; loose: number[] }

const view = (w: World) => { const o: Record<string, unknown> = {}; for (const f of FIELDS) o[f] = (w as unknown as Inner)[f]; return o; };

export function takeSim(w: World): SimSnap {
  const r: PackResult = pack(view(w), namesFor(w), KINDS), n = navOf(w) as unknown as NavInner;
  return { graph: r.packed, live: r.live, loose: r.loose, nav: { version: n.version, tick: n.tick, built: n.built, searched: n.searched, rebuilds: n.rebuilds, reach: n.reach, stood: n.stood, shut: [...n.shut], fields: n.fields.map(({ cost: _c, ...f }) => f) } };
}
/** Setzt eine Welt auf einen Stand. Gibt Abläufe zurück, die sich hier nicht wiederfinden ließen (leer = alles ist genau wie damals). */
export function putSim(w: World, s: SimPack | SimSnap): string[] {
  // Der erste Eintrag ist nur die Hülle aus `view`; sie wird hier jedes Mal neu gebaut
  const live = 'live' in s ? s.live : undefined, { root, missing } = build(s.graph, namesFor(w), KINDS, live ? { live } : { onto: view(w) }), to = w as unknown as Inner, from = root as Inner;
  for (const f of FIELDS) to[f] = from[f]; to.mustered = null; refresh(w, s.nav); return missing;
}

/** Zwischenspeicher außerhalb des Zustands gehören zu einem Schritt, den es jetzt nicht mehr gibt. */
function refresh(w: World, s: NavState) {
  const { state } = w, tick = state.tick; w.grid.rebuild(state.actors); w.grid.trim(); syncLoose(w.map, state.interactables);
  state.tick = -1; try { dangersFor(w, 'heroes'); shadedFrom(w, 0, 0, 1e9, 1e9); const n = navOf(w) as unknown as NavInner; n.version = 0; n.tick = -2; navOf(w);
    // Standen die Tore beim letzten Abgleich anders, rechnet der nächste Schritt ohnehin alles neu
    const same = n.stood === s.stood && n.shut.join() === s.shut.join(), size = n.w * n.h, spare = n.fields.map((f) => f.cost);
    Object.assign(n, { version: s.version, tick: s.tick, built: s.built, searched: s.searched, reach: s.reach, stood: s.stood, shut: [...s.shut] });
    n.fields = s.fields.map((f) => { const own: NavField = { ...f, cost: spare.pop() ?? new Uint16Array(size) }; if (same && f.version === s.version) n.flood(own); return own; }); n.rebuilds = s.rebuilds; }
  finally { state.tick = tick; }
}

/** Prüfsumme über alles: gleich genau dann, wenn beide Welten ab hier dasselbe tun */
export const simSum = (s: SimPack): string => digest(sum(s.graph) + JSON.stringify(s.nav));
export const simPlain = (s: SimPack): Record<string, unknown> => plain(s.graph) as Record<string, unknown>;

// ---- Karte: gehört zum Zustand, denn ihr Bau kann sich von Fassung zu Fassung ändern

export interface MapPack { spec: MapSpec; graph: Packed; sum: string }
const maps = new WeakMap<LevelMap, MapPack>();
export function takeMap(w: World): MapPack { let p = maps.get(w.map); if (!p) { const graph = pack(w.map, NO_NAMES, {}).packed; maps.set(w.map, (p = { spec: structuredClone(w.state.spec), graph, sum: sum(graph) })); } return p; }
/** Die Karte wurde im Lauf verändert (Szenen-Editor). */ export const forgetMap = (m: LevelMap) => { maps.delete(m); forgetMapNames(m); };
export const putMap = (p: MapPack): LevelMap => { const m = build(p.graph, NO_NAMES, {}).root as LevelMap; maps.set(m, p); return m; };

/** Schnelle Prüfzahl über das, was Eingriffe von außen gewöhnlich ändern. Läuft vor und nach jedem Schritt. */
export function quickSum(w: World): number {
  const s = w.state; let h = (w.rng as unknown as { s: number }).s | 0; const add = (v: number) => { h = (Math.imul(h, 31) + (v * 4096)) | 0; };
  add(s.tick); add((w as unknown as { nextId: number }).nextId); add(s.actors.length);
  for (const a of s.actors) { add(a.id); add(a.x); add(a.z); add(a.facing); add(a.hp); add(a.shield); add(a.energy); add(a.stamina); add(a.ult); add(a.poise); add(a.potions); add(a.level); add(a.radius); add(a.statuses.length); add(+a.dead + 2 * +a.downed); add(a.action ? a.action.t + 1 : 0); const t = a.stats; add(t.maxHp); add(t.power); add(t.armor); add(t.moveSpeed); add(t.attackSpeed); add(t.critChance); add(t.cdr); for (const k in a.cooldowns) add(a.cooldowns[k]!); }
  add(s.zones.length); add(s.projectiles.length); add(s.pickups.length); for (const o of s.interactables) { add(o.id); add(o.x); add(o.z); add(o.state); add(o.radius); } for (const g of s.gates) add(+g.closed);
  const r = s.run; add(r.phase.length); add(r.time); add(r.cleared.length); add(r.quest?.done ?? 0); add(s.mood.eclipse); add(s.mood.arena); for (const k in r.boons) for (const b of r.boons[k]!) add(b.rank); return h;
}
