import type { LevelMap, MapSpec } from '../../../contracts/sim';
import type { World } from '../../../sim/World';
import { adoptNav, dropNav } from '../../../sim/ai/nav';
import { dropBodies } from '../../../sim/colliders';
import { adoptTerrain, prepareTerrain, type Terrain } from '../../../sim/world/rescue';

/**
 * Eingriffe in eine Karte. Die Urfassung bleibt erhalten; jede Änderung entsteht neu aus ihr, darum wirkt Zurücknehmen genauso wie Ändern.
 * `scene` und `terrain` teilen sich diese Ablage, denn beide greifen in dieselbe Karte ein.
 */
export type Origin = Pick<LevelMap, 'props' | 'lights' | 'gates' | 'rooms' | 'spawn' | 'arena' | 'solid' | 'fill' | 'ground'>;
type Step = (map: LevelMap, spec: MapSpec, from: Origin) => void;
const steps = new Map<string, Step>(), origins = new WeakMap<LevelMap, Origin>();
export const setStep = (id: string, step: Step) => { steps.set(id, step); };

/** Urfassung der Karte, beim ersten Anfassen gesichert */
export function originOf(map: LevelMap): Origin {
  let o = origins.get(map); if (!o) origins.set(map, (o = { props: map.props.map((p) => ({ ...p })), lights: map.lights.map((l) => ({ ...l })), gates: map.gates.map((g) => ({ ...g })), rooms: map.rooms.map((r) => ({ ...r, tags: [...r.tags], links: [...r.links] })), spawn: { ...map.spawn }, arena: map.arena && { ...map.arena }, solid: map.solid.slice(), fill: map.fill.slice(), ground: map.ground.slice() })); return o;
}
/** Was aus der alten Fassung vorab gerechnet war (Wege, Körper, Begehbarkeit), gilt nicht mehr und entsteht bei Bedarf neu. */
export function refresh(map: LevelMap): void {
  dropBodies(map); adoptNav(map, { base: new Float32Array(0), baseWide: new Float32Array(0), baseSlim: new Float32Array(0), jam: new Uint8Array(0), jamMid: new Uint8Array(0), spot: new Uint8Array(0), spotSlim: new Uint8Array(0) });
  let t: Terrain | null = null; const now = () => (t ??= prepareTerrain(map)); adoptTerrain(map, { get mask() { return now().mask; }, get reach() { return now().reach; }, get wide() { return now().wide; } });
}
/** Ein Schritt auf einer neuen Karte, bevor die Welt daraus entsteht */
export function rework(id: string, map: LevelMap, spec: MapSpec): void { const o = originOf(map); steps.get(id)?.(map, spec, o); refresh(map); }

/** So viele Schritte Ruhe, ehe die Wege neu gerechnet werden: Das kostet rund 100 ms und lohnt nicht nach jedem Zug */ const CALM = 20;
const waiting = new WeakMap<World, number>(), hooked = new WeakSet<World>(), after = new Set<(w: World) => void>();
/** Läuft nach jedem Schritt der Welten, die `hook` angemeldet hat. */
export const onStep = (fn: (w: World) => void) => { after.add(fn); };
export function hook(w: World): void {
  if (hooked.has(w)) return; hooked.add(w); const step = w.step.bind(w);
  w.step = (dt) => { step(dt); const at = waiting.get(w); if (at !== undefined && w.state.tick >= at) { waiting.delete(w); delete w.mem.interiors; dropNav(w); } for (const fn of after) fn(w); };
}
/** Setzt die Karte einer laufenden Welt neu zusammen. Sie bekommt ein neues Kartenobjekt: Alles, was sich Ergebnisse je Karte merkt, rechnet dadurch von selbst neu. */
export function relay(w: World): void {
  const old = w.map, o = originOf(old), next: LevelMap = { ...old, props: o.props.map((p) => ({ ...p })), lights: o.lights.map((l) => ({ ...l })), gates: o.gates.map((g) => ({ ...g })), rooms: o.rooms.map((r) => ({ ...r })), spawn: { ...o.spawn }, arena: o.arena && { ...o.arena }, solid: o.solid.slice(), fill: o.fill.slice(), ground: o.ground.slice() };
  origins.set(next, o); for (const step of steps.values()) step(next, w.state.spec, o); refresh(next);
  next.gates.forEach((g, i) => { const live = w.state.gates[i], was = old.gates[i]; if (!live || !was) return; Object.assign(live, { x: g.x, z: g.z, rot: g.rot, len: g.len, look: g.look, roomId: g.roomId }); if (g.closed !== was.closed && live.closed !== g.closed) { live.closed = g.closed; if (g.look !== 'hidden') w.emit({ type: 'gate', gateId: live.id, closed: g.closed }); } });
  w.map = next; hook(w); waiting.set(w, w.state.tick + CALM);
}
