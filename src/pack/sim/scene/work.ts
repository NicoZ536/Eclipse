import type { LevelMap, MapSpec } from '../../../contracts/sim';
import type { World } from '../../../sim/World';
import { renewNav } from '../../../sim/ai/nav';
import { reshape, rulesOf } from '../../../sim/colliders';
import { adoptTerrain, prepareTerrain, type Terrain } from '../../../sim/world/rescue';

/**
 * Eingriffe in eine Karte. Die Urfassung bleibt erhalten; jede Änderung entsteht neu aus ihr, darum wirkt Zurücknehmen genauso wie Ändern.
 * `scene` und `terrain` teilen sich diese Ablage, denn beide greifen in dieselbe Karte ein.
 */
export type Origin = Pick<LevelMap, 'props' | 'lights' | 'gates' | 'rooms' | 'spawn' | 'arena' | 'solid' | 'fill' | 'ground' | 'interactables' | 'w' | 'h'>;
type Step = (map: LevelMap, spec: MapSpec, from: Origin) => void;
const steps = new Map<string, Step>(), origins = new WeakMap<LevelMap, Origin>(), raws = new WeakMap<LevelMap, Origin>();
export const setStep = (id: string, step: Step) => { steps.set(id, step); };

/** Urfassung der Karte, beim ersten Anfassen gesichert. Auf eigenen Karten ist es die leere Fläche. */
export function originOf(map: LevelMap): Origin { return origins.get(map) ?? rawOf(map); }
const rawOf = (map: LevelMap): Origin => { let o = raws.get(map); if (!o) raws.set(map, (o = copyOf(map))); return o; };
/** Legt unter die Karte eine andere Urfassung (eigene leere Karten); null = die gewürfelte */ let floor: (spec: MapSpec, map: LevelMap) => Origin | null = () => null;
export const setFloor = (fn: typeof floor) => { floor = fn; };
const copyOf = (m: Origin): Origin => ({ w: m.w, h: m.h, props: m.props.map((p) => ({ ...p })), lights: m.lights.map((l) => ({ ...l })), gates: m.gates.map((g) => ({ ...g })), rooms: m.rooms.map((r) => ({ ...r, tags: [...r.tags], links: [...r.links] })), interactables: m.interactables.map((i) => ({ ...i, data: { ...i.data } })), spawn: { ...m.spawn }, arena: m.arena && { ...m.arena }, solid: m.solid.slice(), fill: m.fill.slice(), ground: m.ground.slice() });
/** Reihenfolge der Schritte: Räume und Dinge zuerst, dann Körper und Lichter geänderter Gegenstände, das gemalte Gelände hat das letzte Wort */ const ORDER = ['scene', 'objects', 'terrain'];
const assemble = (map: LevelMap, spec: MapSpec, o: Origin) => { for (const id of ORDER) steps.get(id)?.(map, spec, o); };
/** Was aus der alten Fassung vorab gerechnet war (Wege, Körper, Begehbarkeit), gilt nicht mehr und entsteht bei Bedarf neu. */
export function refresh(map: LevelMap, like = map): void {
  /* Regeln je Art (Abschnitt `physics`) ziehen von der alten Fassung mit um */ reshape(map, rulesOf(like)); renewNav(map);
  let t: Terrain | null = null; const now = () => (t ??= prepareTerrain(map)); adoptTerrain(map, { get mask() { return now().mask; }, get reach() { return now().reach; }, get wide() { return now().wide; } });
}
/** Setzt eine neue Karte zusammen, bevor die Welt daraus entsteht. Jeder Abschnitt fragt danach, gerechnet wird einmal. */
export function rework(map: LevelMap, spec: MapSpec): void { if (ready.has(map)) return; ready.add(map); const raw = rawOf(map), own = floor(spec, map), o = own ?? raw; if (own) for (const k of ['tower', 'sea', 'early', 'scene', 'folk'] as const) delete map[k]; origins.set(map, o); Object.assign(map, copyOf(o)); assemble(map, spec, o); refresh(map); }
const ready = new WeakSet<LevelMap>();

/** So viele Schritte Ruhe, ehe die Wege neu gerechnet werden: Das kostet rund 100 ms und lohnt nicht nach jedem Zug */ const CALM = 20;
const waiting = new WeakMap<World, number>(), hooked = new WeakSet<World>(), after = new Set<(w: World) => void>();
/** Läuft nach jedem Schritt der Welten, die `hook` angemeldet hat. */
export const onStep = (fn: (w: World) => void) => { after.add(fn); };
export function hook(w: World): void {
  if (hooked.has(w)) return; hooked.add(w); const step = w.step.bind(w);
  w.step = (dt) => { step(dt); const at = waiting.get(w); if (at !== undefined && w.state.tick >= at) { waiting.delete(w); delete w.mem.interiors; renewNav(w.map, w); } for (const fn of after) fn(w); };
}
/** Setzt die Karte einer laufenden Welt neu zusammen. Sie bekommt ein neues Kartenobjekt: Alles, was sich Ergebnisse je Karte merkt, rechnet dadurch von selbst neu. */
export function relay(w: World): void {
  const old = w.map, o = floor(w.state.spec, old) ?? rawOf(old), next: LevelMap = { ...old, ...copyOf(o) };
  raws.set(next, rawOf(old)); origins.set(next, o); assemble(next, w.state.spec, o); refresh(next, old); w.map = next;
  for (const fn of joined) fn(w, old, next); hook(w); waiting.set(w, w.state.tick + CALM);
}
/** Gibt der laufenden Karte eine neue Urfassung (gezeichnete Gebiete) und setzt alles Übrige wieder darauf */
export function rebase(w: World, fresh: LevelMap): void { raws.set(w.map, rawOf(fresh)); relay(w); }
const joined = new Set<(w: World, old: LevelMap, next: LevelMap) => void>();
/** Gleicht den Zustand der laufenden Welt an die neue Karte an (Tore, Benutzbares) */
export const onRelay = (fn: (w: World, old: LevelMap, next: LevelMap) => void) => { joined.add(fn); };
