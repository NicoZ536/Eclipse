import type { PropKind } from '../../../contracts/ids';
import type { Gate, LevelMap, MapSpec, PropPlacement } from '../../../contracts/sim';
import { LIGHT } from '../../../sim/world/gen/canvas';
import { type Made, type MadeKind, type SceneData, type Value, type Vec, editsOf, keysFor, stateOf, stationsOf } from '../../shape/scene';
import { bodyProp } from './bodies';
import type { Origin } from './work';

/** Eigenes Objekt in fertiger Lage, wie Regeln und Bild es brauchen */
export interface Thing { id: string; ref: string; kind: MadeKind; at: Vec; rot: Vec; size: Vec; p: Record<string, Value>; hidden: boolean }
export interface Stage { things: Thing[]; /** Pfad → Stationen */ paths: Map<string, { x: number; z: number; wait: number }[]>; /** Schlüssel eines Tors → Stelle in der Liste */ gates: Map<string, number> }
const stages = new WeakMap<LevelMap, Stage>(), NONE: Stage = { things: [], paths: new Map(), gates: new Map() };
export const stageOf = (map: LevelMap): Stage => stages.get(map) ?? NONE;

export const KEYS = { prop: (o: Origin) => keysFor(o.props, (p) => p.kind), light: (o: Origin) => keysFor(o.lights, () => 'light'), gate: (o: Origin) => keysFor(o.gates, (g) => g.look), room: (o: Origin) => keysFor(o.rooms, (r) => r.type) };
const cache = new WeakMap<object, string[]>();
export function keys(kind: keyof typeof KEYS, o: Origin): string[] { const list = o[`${kind}s` as 'props' | 'lights' | 'gates' | 'rooms']; let k = cache.get(list); if (!k) cache.set(list, (k = KEYS[kind](o))); return k; }

/** Ort, an dem ein verankertes Objekt hängt; fehlt er auf dieser Karte, null */
export function anchorAt(o: Origin, name: string): { x: number; z: number } | null { if (name === 'start') return o.spawn; if (name === 'boss') return o.rooms.find((r) => r.type === 'boss') ?? o.arena; const n = /^r(\d+)$/.exec(name); return n ? o.rooms[Number(n[1])] ?? null : null; }
const RAD = Math.PI / 180, cell = (m: LevelMap, x: number, z: number) => x >= 0 && z >= 0 && x < m.w && z < m.h;
/** Licht einer Requisite steht auf ihr: Es wandert, verschwindet und wächst mit ihr. */
const propLight = (p: PropPlacement) => { const l = LIGHT[p.kind]; return l ? { ...l, x: p.x, z: p.z, range: l.range * Math.sqrt(p.scale), intensity: l.intensity * p.scale } : null; };

export function placeScene(data: Readonly<SceneData>, map: LevelMap, spec: MapSpec, o: Origin): void {
  const e = editsOf(data, spec), touched = new Set([...Object.keys(e.changed), ...Object.keys(e.about)]), state = (ref: string) => stateOf(e, data.layers, ref), has = (prefix: string) => { for (const r of touched) if (r.startsWith(prefix)) return true; return false; };
  // Dinge der Karte
  const lit = has('light:') || has('prop:') ? keys('light', o) : null; if (lit) map.lights = o.lights.map((l) => ({ ...l }));
  const drop = new Set<number>();
  if (has('prop:')) { const k = keys('prop', o), out: PropPlacement[] = []; o.props.forEach((from, i) => {
    const ref = `prop:${k[i]}`; if (!touched.has(ref)) { out.push({ ...from }); return; } const s = state(ref), c = e.changed[ref] as Partial<PropPlacement> | undefined, p: PropPlacement = { ...from, ...c }; if (c?.soft === (false as never)) delete p.soft;
    if (c?.scale !== undefined && c.collide === undefined) p.collide = from.collide * (p.scale / (from.scale || 1)); if (s.hidden) p.hidden = true;
    const on = o.lights.findIndex((l) => l.x === from.x && l.z === from.z); if (on >= 0 && LIGHT[from.kind]) { if (s.off || s.hidden) drop.add(on); else { const l = map.lights[on]!; l.x = p.x; l.z = p.z; const g = p.scale / (from.scale || 1); l.intensity *= g; l.range *= Math.sqrt(g); } }
    if (!s.off) out.push(p); }); map.props = out; }
  if (lit) { o.lights.forEach((_, i) => { const ref = `light:${lit[i]}`; if (!touched.has(ref)) return; const s = state(ref); if (s.off || s.hidden) drop.add(i); else Object.assign(map.lights[i]!, e.changed[ref]); }); if (drop.size) map.lights = map.lights.filter((_, i) => !drop.has(i)); }
  const gateKeys = keys('gate', o), gates = new Map(gateKeys.map((k, i) => [`gate:${k}`, i]));
  // Tore bleiben an ihrer Stelle in der Liste, denn Schalter und Räume verweisen auf die Nummer; ein entferntes steht offen weit außerhalb
  o.gates.forEach((g, i) => { const ref = `gate:${gateKeys[i]}`; if (!touched.has(ref)) return; map.gates[i] = state(ref).off ? { ...g, x: -99, z: -99, len: 0.1, closed: false, look: 'hidden', roomId: undefined, also: undefined } : { ...g, ...(e.changed[ref] as Partial<Gate>) }; });
  if (has('room:')) { const k = keys('room', o); o.rooms.forEach((r, i) => { const c = e.changed[`room:${k[i]}`], a = e.about[`room:${k[i]}`]; if (c || a?.name) map.rooms[i] = { ...r, ...(c as object), ...(a?.name ? { name: a.name } : {}) }; }); }
  if (e.changed['spot:start']) map.spawn = { ...o.spawn, ...(e.changed['spot:start'] as object) }; if (o.arena && e.changed['spot:arena']) map.arena = { ...o.arena, ...(e.changed['spot:arena'] as object) };

  // Eigene Objekte. Reihenfolge nach Kennung, nicht nach Eintrag: überall gleich
  const things: Thing[] = [], paths: Stage['paths'] = new Map(); const spot = (m: Made): Vec | null => { if (!m.anchor || !m.from) return [...m.at]; const a = anchorAt(o, m.anchor); return a && [m.at[0] - m.from[0] + a.x, m.at[1], m.at[2] - m.from[1] + a.z]; };
  for (const id of Object.keys(e.made).sort()) {
    const m = e.made[id]!, ref = `made:${id}`, s = state(ref); if (s.off) continue; const at = spot(m); if (!at) continue; const yaw = m.rot[1] * RAD, p = m.p;
    if (m.kind === 'prop') { if (!cell(map, at[0], at[2])) continue; const scale = m.size[0], q: PropPlacement = { kind: String(p.kind) as PropKind, x: at[0], z: at[2], rot: yaw, scale, variant: Number(p.variant), collide: Number(p.collide) * scale, ...(s.hidden ? { hidden: true as const } : {}) }; map.props = [...map.props, q]; const l = p.glow && !s.hidden ? propLight(q) : null; if (l) map.lights = [...map.lights, l]; continue; }
    if (m.kind === 'light' && p.type === 'point') { if (!s.hidden) map.lights = [...map.lights, { x: at[0], z: at[2], y: at[1], color: String(p.color), intensity: Number(p.intensity), range: Number(p.range), flicker: Number(p.flicker) }]; }
    if (m.kind === 'collider') map.props = [...map.props, bodyProp(at, yaw, p.form === 'circle' ? 'circle' : 'box', m.size[0], m.size[2], !!p.cover)];
    if (m.kind === 'shape' && p.solid) { const b = shapeBody(m, at); if (b) map.props = [...map.props, b]; }
    things.push({ id, ref, kind: m.kind, at, rot: [...m.rot], size: [...m.size], p: { ...p }, hidden: s.hidden });
  }
  for (const t of things) if (t.kind === 'path') paths.set(t.ref, stationsOf(e, t.ref).flatMap((id) => { const w = things.find((q) => q.id === id); return w ? [{ x: w.at[0], z: w.at[2], wait: Number(w.p.wait) }] : []; }));
  stages.set(map, { things, paths, gates });
}
/** Hält ein Grundkörper Figuren auf? Nur, wo er zwischen Knie und Kopf im Weg ist; geneigte zählen mit ihrem Umkreis. */
export function shapeBody(m: Pick<Made, 'rot' | 'size' | 'p'>, at: Vec): PropPlacement | null {
  const [w, h, d] = m.size, tilt = Math.abs(m.rot[0]) > 8 || Math.abs(m.rot[2]) > 8, tall = tilt ? Math.max(w, h, d) : m.p.form === 'plane' ? 0.02 : h; if (at[1] - tall / 2 > 2 || at[1] + tall / 2 < 0.35) return null; const cover = at[1] + tall / 2 > 1;
  if (tilt) { const r = Math.max(w, d); return bodyProp(at, 0, 'circle', r, r, cover); } const round = m.p.form === 'sphere' || m.p.form === 'cylinder' || m.p.form === 'cone'; return round && Math.abs(w - d) < 0.05 ? bodyProp(at, 0, 'circle', w, w, cover) : bodyProp(at, m.rot[1] * RAD, 'box', w, d, cover);
}
