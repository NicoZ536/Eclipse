import type { PropKind } from '../../../contracts/ids';
import type { Gate, LevelMap, MapSpec, PropPlacement } from '../../../contracts/sim';
import { LIGHT } from '../../../sim/world/gen/canvas';
import { type Made, type MadeKind, type SceneData, type Value, type Vec, editsOf, keysFor, stateOf, stationsOf } from '../../shape/scene';
import { bodyProp } from './bodies';
import { type Lock, type Use, buildThing, changedUse, lockOf } from './things';
import { type Encounter, type Plot, type Refit, buildRooms } from './rooms';
import { type Origin, originOf } from './work';
import { roomAt, roomNamed } from './yard';

/** Eigenes Objekt in fertiger Lage, wie Regeln und Bild es brauchen */
export interface Thing { id: string; ref: string; kind: MadeKind; at: Vec; rot: Vec; size: Vec; p: Record<string, Value>; hidden: boolean; /** eigener Name */ name?: string }
export interface Stage {
  things: Thing[]; /** Pfad → Stationen */ paths: Map<string, { x: number; z: number; wait: number }[]>; /** Tor → Stelle in der Liste */ gates: Map<string, number>; /** Herkunft jedes Benutzbaren, in der Reihenfolge der Karte */ uses: string[];
  /** eigene Räume → Nummer */ rooms: Map<string, number>; locks: Lock[]; /** Ding → Auslöser, den es startet */ then: Map<string, string>; /** Raumnummer → eigene Begegnung */ fights: Map<number, Encounter>; /** Name der eigenen Karte */ title?: string;
}
/** Die Szene reist in der Karte selbst mit: Im Spiel baut sie der Kartenhelfer, und auf den Hauptfaden kommt eine Kopie. Neben der Karte Gemerktes ginge dabei verloren. */
type Staged = LevelMap & { packScene?: Stage };
const NONE: Stage = { things: [], paths: new Map(), gates: new Map(), uses: [], rooms: new Map(), locks: [], then: new Map(), fights: new Map() };
export const stageOf = (map: LevelMap): Stage => (map as Staged).packScene ?? NONE;

export const KEYS = { prop: (o: Origin) => keysFor(o.props, (p) => p.kind), light: (o: Origin) => keysFor(o.lights, () => 'light'), gate: (o: Origin) => keysFor(o.gates, (g) => g.look), room: (o: Origin) => keysFor(o.rooms, (r) => r.type), use: (o: Origin) => keysFor(o.interactables, (i) => i.kind) };
const cache = new WeakMap<object, string[]>();
export function keys(kind: keyof typeof KEYS, o: Origin): string[] { const list = kind === 'use' ? o.interactables : o[`${kind}s` as 'props' | 'lights' | 'gates' | 'rooms']; let k = cache.get(list); if (!k) cache.set(list, (k = KEYS[kind](o))); return k; }

/** Herkunft jedes Benutzbaren einer Karte, auch einer unveränderten */
export const usesOf = (map: LevelMap): string[] => (map as Staged).packScene?.uses ?? keys('use', originOf(map)).map((k) => `use:${k}`);

/** Ort, an dem ein verankertes Objekt hängt; fehlt er auf dieser Karte, null */
export function anchorAt(o: Origin, name: string): { x: number; z: number } | null { if (name === 'start') return o.spawn; if (name === 'boss') return o.rooms.find((r) => r.type === 'boss') ?? o.arena; const n = /^r(\d+)$/.exec(name); return n ? o.rooms[Number(n[1])] ?? null : null; }
const RAD = Math.PI / 180, cell = (m: LevelMap, x: number, z: number) => x >= 0 && z >= 0 && x < m.w && z < m.h;
/** Licht einer Requisite steht auf ihr: Es wandert, verschwindet und wächst mit ihr. */
const propLight = (p: PropPlacement) => { const l = LIGHT[p.kind]; return l ? { ...l, x: p.x, z: p.z, range: l.range * Math.sqrt(p.scale), intensity: l.intensity * p.scale } : null; };

export function placeScene(data: Readonly<SceneData>, map: LevelMap, spec: MapSpec, o: Origin): void {
  const e = editsOf(data, spec), touched = new Set([...Object.keys(e.changed), ...Object.keys(e.about)]), state = (ref: string) => stateOf(e, data.layers, ref), has = (prefix: string) => { for (const r of touched) if (r.startsWith(prefix)) return true; return false; };
  /* Unsichtbares, das man benutzen kann, wäre eine Falle: Ausgeblendet heißt hier nicht da */ const away = (ref: string) => { const s = state(ref); return s.off || s.hidden; };
  const spot = (m: Made): Vec | null => { if (!m.anchor || !m.from) return [...m.at]; const a = anchorAt(o, m.anchor); return a && [m.at[0] - m.from[0] + a.x, m.at[1], m.at[2] - m.from[1] + a.z]; };
  // Räume zuerst: Alles andere steht auf ihrem Boden
  const plots: Plot[] = [], fits: Refit[] = []; for (const id of Object.keys(e.made).sort()) { const m = e.made[id]!, ref = `made:${id}`; if (m.kind !== 'room' || away(ref)) continue; const at = spot(m); if (at && at[0] > 4 && at[2] > 4) plots.push({ ref, id, at, yaw: m.rot[1] * RAD, size: m.size, p: m.p, name: e.about[ref]?.name }); }
  if (has('room:')) keys('room', o).forEach((k, index) => { const ref = `room:${k}`, c = e.changed[ref], name = e.about[ref]?.name; if (c || name) fits.push({ ref, index, c: c ?? {}, name }); });
  const built = buildRooms(map, o, plots, fits, (ref) => (typeof ref === 'string' ? stationsOf(e, ref).flatMap((id) => { const at = spot(e.made[id]!); return at ? [{ x: at[0], z: at[2] }] : []; }) : [])), rooms = built.ids;
  // Dinge der Karte
  const dug = plots.length > 0 || fits.length > 0, lit = has('light:') || has('prop:') || dug ? keys('light', o) : null; if (lit) map.lights = o.lights.map((l) => ({ ...l }));
  const drop = new Set<number>();
  if (has('prop:') || dug) { const k = keys('prop', o), out: PropPlacement[] = []; o.props.forEach((from, i) => {
    const ref = `prop:${k[i]}`; if (!touched.has(ref)) { if (dug && built.inside(from.x, from.z, from.collide > 0 ? from.collide * 0.6 : 0)) { const on = o.lights.findIndex((l) => l.x === from.x && l.z === from.z); if (on >= 0) drop.add(on); } else out.push({ ...from }); return; } const s = state(ref), c = e.changed[ref] as Partial<PropPlacement> | undefined, p: PropPlacement = { ...from, ...c }; if (c?.soft === (false as never)) delete p.soft;
    if (c?.scale !== undefined && c.collide === undefined) p.collide = from.collide * (p.scale / (from.scale || 1)); if (s.hidden) p.hidden = true;
    const on = o.lights.findIndex((l) => l.x === from.x && l.z === from.z); if (on >= 0 && LIGHT[from.kind]) { if (s.off || s.hidden) drop.add(on); else { const l = map.lights[on]!; l.x = p.x; l.z = p.z; const g = p.scale / (from.scale || 1); l.intensity *= g; l.range *= Math.sqrt(g); } }
    if (!s.off) out.push(p); }); map.props = [...out, ...built.props]; }
  if (lit) { o.lights.forEach((_, i) => { const ref = `light:${lit[i]}`; if (!touched.has(ref)) return; const s = state(ref); if (s.off || s.hidden) drop.add(i); else Object.assign(map.lights[i]!, e.changed[ref]); }); if (drop.size) map.lights = map.lights.filter((_, i) => !drop.has(i)); map.lights = [...map.lights, ...built.lights]; }
  const locks: Lock[] = [], then: Stage['then'] = new Map(), roomId = (name: Value | undefined) => roomNamed(map, rooms, name)?.id;
  const gateKeys = keys('gate', o), gates = new Map(gateKeys.map((k, i) => [`gate:${k}`, i]));
  /** Tor samt seiner Bedingung. Hat es eine eigene, lassen die Raumkämpfe es in Ruhe. */
  const barred = (ref: string, g: Omit<Gate, 'id'>, c: Record<string, Value>): Omit<Gate, 'id'> => { const { opens, byRoom: _r, bySpawn: _s, byLever: _l, byKey: _k, fight, ...own } = c, out = { ...g, ...(own as Partial<Gate>) }, lock = lockOf(ref, c); if (!opens) return out; delete out.roomId; delete out.also; out.closed = opens !== 'open'; if (lock) locks.push(lock); const at = opens === 'open' ? roomId(fight) : undefined; if (at !== undefined) out.roomId = at; return out; };
  // Tore bleiben an ihrer Stelle in der Liste, denn Schalter und Räume verweisen auf die Nummer; ein entferntes steht offen weit außerhalb
  o.gates.forEach((g, i) => { const ref = `gate:${gateKeys[i]}`; if (!touched.has(ref)) return; map.gates[i] = away(ref) ? { ...g, x: -99, z: -99, len: 0.1, closed: false, look: 'hidden', roomId: undefined, also: undefined } : barred(ref, g, e.changed[ref] ?? {}); });
  const uses: string[] = [], list: Use[] = []; { const k = keys('use', o); o.interactables.forEach((from, i) => { const ref = `use:${k[i]}`; if (built.gone.has(i) && !e.changed[ref]) return; if (touched.has(ref)) { if (away(ref)) return; const { then: next, ...c } = e.changed[ref] ?? {}; if (next) then.set(ref, String(next)); const q = changedUse(from, c); if (c.x !== undefined || c.z !== undefined) q.roomId = roomAt(map, q.x, q.z); list.push(q); } else list.push({ ...from, data: { ...from.data } }); uses.push(ref); }); } for (const q of built.uses) { list.push(q.use); uses.push(q.ref); }
  const more = map.gates.length; map.gates = [...map.gates, ...built.gates.map((q) => q.gate)]; built.gates.forEach((q, n) => gates.set(q.ref, more + n));
  if (e.changed['spot:start']) map.spawn = { ...o.spawn, ...(e.changed['spot:start'] as object) }; if (o.arena && e.changed['spot:arena']) map.arena = { ...o.arena, ...(e.changed['spot:arena'] as object) };

  // Eigene Objekte. Reihenfolge nach Kennung, nicht nach Eintrag: überall gleich
  const things: Thing[] = [], paths: Stage['paths'] = new Map();
  for (const id of Object.keys(e.made).sort()) {
    const m = e.made[id]!, ref = `made:${id}`, s = state(ref); if (s.off || (s.hidden && (m.kind === 'thing' || m.kind === 'gate')) || m.kind === 'room') continue; const at = spot(m); if (!at) continue; const yaw = m.rot[1] * RAD, p = m.p;
    if (m.kind === 'prop') { if (!cell(map, at[0], at[2])) continue; const scale = m.size[0], q: PropPlacement = { kind: String(p.kind) as PropKind, x: at[0], z: at[2], rot: yaw, scale, variant: Number(p.variant), collide: Number(p.collide) * scale, ...(s.hidden ? { hidden: true as const } : {}) }; map.props = [...map.props, q]; const l = p.glow && !s.hidden ? propLight(q) : null; if (l) map.lights = [...map.lights, l]; continue; }
    if (m.kind === 'light' && p.type === 'point') { if (!s.hidden) map.lights = [...map.lights, { x: at[0], z: at[2], y: at[1], color: String(p.color), intensity: Number(p.intensity), range: Number(p.range), flicker: Number(p.flicker) }]; }
    if (m.kind === 'collider') map.props = [...map.props, bodyProp(at, yaw, p.form === 'circle' ? 'circle' : 'box', m.size[0], m.size[2], !!p.cover)];
    if (m.kind === 'shape' && p.solid) { const b = shapeBody(m, at); if (b) map.props = [...map.props, b]; }
    const thing: Thing = { id, ref, kind: m.kind, at, rot: [...m.rot], size: [...m.size], p: { ...p }, hidden: s.hidden, ...(e.about[ref]?.name ? { name: e.about[ref]!.name } : {}) }; things.push(thing);
    if (m.kind === 'gate') { const n = map.gates.length, look = String(p.look) as Gate['look'], len = Number(p.len); map.gates = [...map.gates, barred(ref, { x: at[0], z: at[2], rot: yaw, len, look, closed: false }, { opens: p.opens!, byRoom: p.byRoom!, bySpawn: p.bySpawn!, byLever: p.byLever!, byKey: p.byKey!, fight: p.fight! })]; gates.set(ref, n);
      /* Die Geheimwand zeigt sich selbst; ohne sie sähe man nichts */ if (look === 'hidden' || p.opens === 'search') { const search = p.opens === 'search'; list.push({ kind: 'secret_wall', x: at[0], z: at[2], rot: yaw, radius: 1.3, hold: 0.8, state: 0, prompt: search ? 'Brüchige Stelle untersuchen' : '', roomId: roomAt(map, at[0], at[2]), data: { gate: n, len } }); uses.push(`${ref}#1`); map.gates[n]!.look = 'hidden'; } }
    if (m.kind === 'thing') { if (cell(map, at[0], at[2])) buildThing(map, thing, yaw).forEach((q, n) => { list.push(q); uses.push(n ? `${ref}#${n}` : ref); }); if (p.then) then.set(ref, String(p.then)); const lock = p.what === 'chest' || p.what === 'lever' ? lockOf(ref, p) : null; if (lock) locks.push(lock); }
  }
  map.interactables = list;
  for (const t of things) if (t.kind === 'path') paths.set(t.ref, stationsOf(e, t.ref).flatMap((id) => { const w = things.find((q) => q.id === id); return w ? [{ x: w.at[0], z: w.at[2], wait: Number(w.p.wait) }] : []; }));
  (map as Staged).packScene = { things, paths, gates, uses, rooms, locks, then, fights: built.fights, ...(e.blank ? { title: e.blank.title } : {}) };
}
/** Hält ein Grundkörper Figuren auf? Nur, wo er zwischen Knie und Kopf im Weg ist; geneigte zählen mit ihrem Umkreis. */
export function shapeBody(m: Pick<Made, 'rot' | 'size' | 'p'>, at: Vec): PropPlacement | null {
  const [w, h, d] = m.size, tilt = Math.abs(m.rot[0]) > 8 || Math.abs(m.rot[2]) > 8, tall = tilt ? Math.max(w, h, d) : m.p.form === 'plane' ? 0.02 : h; if (at[1] - tall / 2 > 2 || at[1] + tall / 2 < 0.35) return null; const cover = at[1] + tall / 2 > 1;
  if (tilt) { const r = Math.max(w, d); return bodyProp(at, 0, 'circle', r, r, cover); } const round = m.p.form === 'sphere' || m.p.form === 'cylinder' || m.p.form === 'cone'; return round && Math.abs(w - d) < 0.05 ? bodyProp(at, 0, 'circle', w, w, cover) : bodyProp(at, m.rot[1] * RAD, 'box', w, d, cover);
}
